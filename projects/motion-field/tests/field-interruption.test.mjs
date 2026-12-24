import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function setup() {
  const events={},windowEvents={},frames=new Map(),captures=[];let nextFrame=0,sum=0,listener;
  const ctx={setTransform(){},clearRect(){sum=0;},fillRect(){},beginPath(){},arc(){},fill(){},stroke(){},moveTo(x,y){sum+=x+y;},lineTo(x,y){sum+=x+y;},createRadialGradient(){return {addColorStop(){}};}};
  const canvas={clientWidth:1280,clientHeight:720,getContext(){return ctx;},classList:{add(){},remove(){}},addEventListener(type,fn){events[type]=fn;},setPointerCapture(id){captures.push(id);}};
  const buttons=Array.from({length:3},()=>({setAttribute(){},addEventListener(type,fn){if(type==='click')this.click=fn;}}));
  const reset={addEventListener(){}},status={textContent:''};
  const root={set innerHTML(_html){},querySelector(sel){return sel==='canvas'?canvas:sel==='.gravity-reset'?reset:status;},querySelectorAll(){return buttons;}};
  const motion={paused:false,systemReduced:false,get matches(){return this.paused||this.systemReduced;},addEventListener(_t,fn){listener=fn;},removeEventListener(){},toggle(){this.paused=!this.paused;listener();}};
  const context={console,Math,devicePixelRatio:1,reduced:motion,HTMLInputElement:class{},HTMLTextAreaElement:class{},window:{addEventListener(type,fn){windowEvents[type]=fn;},removeEventListener(){}},requestAnimationFrame(fn){const id=++nextFrame;frames.set(id,fn);return id;},cancelAnimationFrame(id){frames.delete(id);}};
  const source=readFileSync(new URL('../src/field-v2.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'').replace('export function mountField','function mountField');
  const mount=vm.runInNewContext(`${source}\nmountField`,context);const dispose=mount(root);
  function tick(ms){const entry=[...frames.entries()].at(-1);assert.ok(entry,'animation frame should be scheduled');frames.delete(entry[0]);entry[1](ms);}
  return {events,windowEvents,buttons,motion,captures,tick,get imageSignature(){return sum;},dispose};
}

test('pausing motion does not snap an in-progress shape to its final state',()=>{
  const scene=setup();scene.tick(1000);scene.buttons[2].click();scene.tick(1016);
  const before=scene.imageSignature;scene.motion.toggle();
  assert.ok(Math.abs(scene.imageSignature-before)<1e-6,'pause must preserve the last visible shape');
  scene.motion.toggle();scene.tick(2000);
  assert.ok(Math.abs(scene.imageSignature-before)<1e-6,'the first resumed frame must preserve the same shape');
  scene.tick(2016);
  assert.notEqual(scene.imageSignature,before,'the pending transition can continue after resume');
  scene.dispose();
});

test('a second pointer cannot take over an existing drag',()=>{
  const scene=setup();
  scene.events.pointerdown({button:0,pointerId:1,isPrimary:true,clientX:700,clientY:300});
  scene.events.pointerdown({button:0,pointerId:2,isPrimary:false,clientX:500,clientY:300});
  assert.deepEqual(scene.captures,[1]);
  scene.dispose();
});

test('losing window focus releases drag ownership for the next gesture',()=>{
  const scene=setup();
  scene.events.pointerdown({button:0,pointerId:1,isPrimary:true,clientX:700,clientY:300});
  scene.windowEvents.blur();
  scene.events.pointerdown({button:0,pointerId:2,isPrimary:true,clientX:500,clientY:300});
  assert.deepEqual(scene.captures,[1,2]);
  scene.dispose();
});

test('resizing cancels an active drag before a new gesture starts',()=>{
  const scene=setup();
  scene.events.pointerdown({button:0,pointerId:1,isPrimary:true,clientX:700,clientY:300});
  scene.windowEvents.resize();
  scene.events.pointerdown({button:0,pointerId:2,isPrimary:true,clientX:500,clientY:300});
  assert.deepEqual(scene.captures,[1,2]);
  scene.dispose();
});
