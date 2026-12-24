import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup({webglFails=false}={}) {
  const frames=new Map(),windowEvents={},captures=[];let frameId=0,listener,lastCamera=null,renderer;
  class Vec {constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}copy(v){return this.set(v.x,v.y,v.z);}clone(){return new Vec(this.x,this.y,this.z);}add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z);}lerp(v,k){return this.set(this.x+(v.x-this.x)*k,this.y+(v.y-this.y)*k,this.z+(v.z-this.z)*k);}}
  class Obj {constructor(){this.position=new Vec();this.rotation=new Vec();this.children=[];}add(o){this.children.push(o);}traverse(fn){fn(this);this.children.forEach(c=>c.traverse?c.traverse(fn):fn(c));}}
  class Camera extends Obj {lookAt(){}updateProjectionMatrix(){}}
  class Geometry {constructor(){this.attributes={position:{count:0}};}setAttribute(){ }computeVertexNormals(){}dispose(){}}
  class Material {dispose(){}}
  class Mesh extends Obj {constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
  class Renderer {constructor(){if(webglFails)throw new Error('WebGL unavailable');renderer=this;this.domElement={events:{},classList:{add(){},remove(){}},addEventListener(type,fn){this.events[type]=fn;},setPointerCapture(id){captures.push(id);}};}setPixelRatio(){}setSize(){}render(_scene,camera){lastCamera={x:camera.position.x,y:camera.position.y,z:camera.position.z};}dispose(){}}
  const THREE={Vector3:Vec,Scene:Obj,Group:Obj,PerspectiveCamera:Camera,WebGLRenderer:Renderer,Color:class{},FogExp2:class{},HemisphereLight:Obj,DirectionalLight:Obj,PointLight:Obj,Mesh,Points:Mesh,BufferGeometry:Geometry,Float32BufferAttribute:class{},CircleGeometry:Geometry,SphereGeometry:Geometry,CylinderGeometry:Geometry,TorusGeometry:Geometry,BoxGeometry:Geometry,TorusKnotGeometry:Geometry,IcosahedronGeometry:Geometry,PlaneGeometry:Geometry,ShaderMaterial:Material,MeshStandardMaterial:Material,MeshBasicMaterial:Material,PointsMaterial:Material,MathUtils:{clamp:(x,min,max)=>Math.max(min,Math.min(max,x))}};
  const actions=['0','1','2','home'].map(place=>({dataset:{place},setAttribute(){},addEventListener(type,fn){if(type==='click')this.click=fn;}}));
  const moves=['forward','back'].map(move=>({dataset:{move},addEventListener(type,fn){if(type==='click')this.click=fn;}}));
  const stage={clientWidth:1280,clientHeight:720,append(){},innerHTML:''},section={classList:{toggle(){},add(){}}},location={innerHTML:'',hidden:false},controls={hidden:false},heading={hidden:false},pause={hidden:false};
  const root={set innerHTML(_html){},closest(){return {querySelector(){return pause;}};},querySelector(sel){return ({'.orbit-stage':stage,'.orbit':section,'.orbit-location':location,'.orbit-controls':controls,'.orbit-heading':heading})[sel];},querySelectorAll(sel){return sel==='[data-place]'?actions:moves;}};
  const motion={paused:false,systemReduced:false,get matches(){return this.paused||this.systemReduced;},addEventListener(_t,fn){listener=fn;},removeEventListener(){},toggle(){this.paused=!this.paused;listener();}};
  const context={THREE,reduced:motion,Math,devicePixelRatio:1,HTMLInputElement:class{},HTMLTextAreaElement:class{},window:{addEventListener(type,fn){windowEvents[type]=fn;},removeEventListener(){}},requestAnimationFrame(fn){const id=++frameId;frames.set(id,fn);return id;},cancelAnimationFrame(id){frames.delete(id);}};
  const source=readFileSync(new URL('../src/space-v2.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'').replace('export function mountSpace','function mountSpace');
  const mount=vm.runInNewContext(`${source}\nmountSpace`,context);const dispose=mount(root);
  function tick(ms){const entry=[...frames.entries()].at(-1);assert.ok(entry,'animation frame should be scheduled');frames.delete(entry[0]);entry[1](ms);}
  return {actions,moves,motion,captures,windowEvents,stage,controls,heading,location,pause,renderer,tick,get camera(){return lastCamera;},dispose};
}

test('pausing motion preserves the in-flight camera position',()=>{
  const scene=setup();scene.tick(1000);scene.actions[1].click();scene.tick(1016);
  const before={...scene.camera};scene.motion.toggle();
  assert.deepEqual(scene.camera,before,'pause must not snap the camera to its destination');
  scene.motion.toggle();scene.tick(2000);
  assert.deepEqual(scene.camera,before,'the first resumed frame preserves the current position');
  scene.dispose();
});

test('unavailable WebGL leaves no enabled controls for an absent scene',()=>{
  const scene=setup({webglFails:true});
  assert.equal(scene.controls.hidden,true);
  assert.equal(scene.heading.hidden,true);
  assert.equal(scene.location.hidden,true);
  assert.equal(scene.pause.hidden,true);
  assert.match(scene.stage.innerHTML,/无法显示空间/);
  scene.dispose();
});

test('a new movement while paused starts at the visible camera position',()=>{
  const scene=setup();scene.tick(1000);scene.actions[1].click();scene.tick(1016);scene.motion.toggle();
  const before=scene.camera.z;scene.moves[0].click();
  assert.ok(Math.abs(scene.camera.z-(before-.8))<1e-9);
  assert.match(scene.location.innerHTML,/自由探索/);
  scene.dispose();
});

test('a second pointer cannot take over an existing space drag',()=>{
  const scene=setup();const events=scene.renderer.domElement.events;
  events.pointerdown({button:0,pointerId:1,isPrimary:true,clientX:700,clientY:300});
  events.pointerdown({button:0,pointerId:2,isPrimary:false,clientX:500,clientY:300});
  assert.deepEqual(scene.captures,[1]);
  scene.dispose();
});

test('losing focus releases space drag ownership',()=>{
  const scene=setup();const events=scene.renderer.domElement.events;
  events.pointerdown({button:0,pointerId:1,isPrimary:true,clientX:700,clientY:300});
  scene.windowEvents.blur();
  events.pointerdown({button:0,pointerId:2,isPrimary:true,clientX:500,clientY:300});
  assert.deepEqual(scene.captures,[1,2]);
  scene.dispose();
});

test('resizing cancels a space drag before a new gesture starts',()=>{
  const scene=setup();const events=scene.renderer.domElement.events;
  events.pointerdown({button:0,pointerId:1,isPrimary:true,clientX:700,clientY:300});
  scene.windowEvents.resize();
  events.pointerdown({button:0,pointerId:2,isPrimary:true,clientX:500,clientY:300});
  assert.deepEqual(scene.captures,[1,2]);
  scene.dispose();
});
