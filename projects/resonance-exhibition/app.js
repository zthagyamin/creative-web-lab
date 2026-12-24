import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { RGBELoader } from './vendor/RGBELoader.js';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {animate}=window.Motion;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const state={loaded:false,inspect:false,paused:reduce.matches,chapter:0,view:'whole',cold:false,transition:null,returnFocus:null};
const stage=$('#stage'), status=$('#load-status');
let renderer, scene, camera, object, pmrem, particles, frame=0, last=performance.now(), time=0, fieldTime=0;
const pose={x:3.5,y:1.6,z:5.9,tx:0,ty:0,tz:0,rot:-.22};
const lightState={cold:0}, pointer={x:0,y:0}, impulse={value:0};
let scrollProgress=0, dragAngle=0, dragStart=null, interactionUntil=0;
const basePositions=new Float32Array(4800*3), positions=new Float32Array(4800*3);
let redLight, fillLight, modelPivot;
const viewData={whole:{x:3.5,y:1.8,z:5.6,tx:0,ty:0,tz:0,rot:-.22,title:'器物全貌',description:'留意网孔与按键，光如何经过不同表面。'},front:{x:0,y:.25,z:5.7,tx:0,ty:0,tz:0,rot:0,title:'面对声音',description:'按键、显示窗与网孔。正面，是声音与人的交界。'},detail:{x:1.25,y:.7,z:2.7,tx:.15,ty:.22,tz:.12,rot:-.06,title:'在细节里停留',description:'贴近器物表面，观察细小的纹理与反光。'}};
function duration(n){return reduce.matches ? .01 : n}
function onPose(){if(!camera)return;camera.position.set(pose.x,pose.y,pose.z);camera.lookAt(pose.tx,pose.ty,pose.tz);if(modelPivot)modelPivot.rotation.y=pose.rot+dragAngle;}
function setView(name){
  if(!state.loaded)return;
  state.view=name;state.transition?.stop();dragAngle=0;
  const target={...viewData[name]}, start={...pose};
  if(innerWidth<=760){target.z*=name==='detail'?1.5:1.75;target.x*=.7;target.ty+=.38;}
  $$('.view-tabs button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.view===name));b.querySelector('i').style.transform='scaleX(0)'});
  $('#view-title').textContent=target.title;$('#view-description').textContent=target.description;
  $('#camera-status').textContent='镜头移动中';
  const line=$(`[data-view="${name}"] i`);
  state.transition=animate(0,1,{duration:duration(name==='detail'?1.15:.95),ease:[.22,1,.36,1],onUpdate:p=>{for(const k of Object.keys(pose))pose[k]=start[k]+(target[k]-start[k])*p;line.style.transform=`scaleX(${p})`;onPose();},onComplete:()=>{$('#camera-status').textContent='镜头已抵达';state.transition=null;}});
}
function openInspection(e){
  if(!state.loaded)return;
  state.returnFocus=e.currentTarget;state.inspect=true;$('#inspector').hidden=false;document.body.classList.add('inspecting');document.body.style.overflow='hidden';$('#page').inert=true;
  animate('#inspector',{opacity:[0,1]},{duration:duration(.35)});setView('whole');$('#close').focus({preventScroll:true});
}
function closeInspection(){
  state.transition?.stop();state.transition=null;state.inspect=false;dragStart=null;dragAngle=0;$('#inspector').hidden=true;document.body.classList.remove('inspecting');document.body.style.overflow='';$('#page').inert=false;updateScroll();state.returnFocus?.focus({preventScroll:true});
}
$$('.enter').forEach(b=>b.addEventListener('click',openInspection));$('#close').addEventListener('click',closeInspection);
$$('.view-tabs button').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$('#ambient').setAttribute('aria-pressed',String(state.paused));document.body.classList.toggle('paused',state.paused);$('#ambient span:last-child').textContent=state.paused?'继续环境':'暂停环境';
$('#ambient').addEventListener('click',()=>{state.paused=!state.paused;document.body.classList.toggle('paused',state.paused);$('#ambient').setAttribute('aria-pressed',String(state.paused));$('#ambient span:last-child').textContent=state.paused?'继续环境':'暂停环境';});
let lightMotion;
$('#light').addEventListener('click',()=>{state.cold=!state.cold;$('#light').setAttribute('aria-pressed',String(state.cold));$('#light span:last-child').textContent=state.cold?'切换至暖光':'切换至冷光';lightMotion?.stop();lightMotion=animate(lightState,{cold:state.cold?1:0},{duration:duration(.85),ease:'easeInOut'});});
let pulseMotion;
function pulse(){impulse.value=1.8;pulseMotion?.stop();pulseMotion=animate(impulse,{value:0},{duration:duration(2.2),ease:'easeOut'});animate('#pulse .arrow',{rotate:[0,80,0]},{duration:duration(.5)});}
$('#pulse').addEventListener('click',pulse);
const drag=$('#drag-area');
drag.addEventListener('pointerdown',e=>{state.transition?.stop();state.transition=null;dragStart={x:e.clientX,angle:dragAngle};drag.setPointerCapture(e.pointerId);$('#camera-status').textContent='正在手动观察';});
drag.addEventListener('pointermove',e=>{if(!dragStart)return;dragAngle=dragStart.angle+(e.clientX-dragStart.x)*.008;onPose();});
function endDrag(){if(dragStart){dragStart=null;$('#camera-status').textContent='手动视角 · 可选镜头复位';}}
drag.addEventListener('pointerup',endDrag);drag.addEventListener('pointercancel',endDrag);drag.addEventListener('lostpointercapture',endDrag);
drag.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();state.transition?.stop();state.transition=null;dragAngle+=(e.key==='ArrowLeft'?-.12:.12);onPose();$('#camera-status').textContent='手动视角 · 可选镜头复位';}});
document.addEventListener('keydown',e=>{if(!state.inspect)return;if(e.key==='Escape')closeInspection();if(e.key==='Tab'){const controls=$$('#inspector button,#inspector [tabindex="0"]');const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
window.addEventListener('pointermove',e=>{pointer.x=e.clientX/innerWidth*2-1;pointer.y=-(e.clientY/innerHeight*2-1);if(state.chapter===2)interactionUntil=performance.now()+1200;},{passive:true});
$('#field').addEventListener('pointerdown',e=>{if(!e.target.closest('button,a'))pulse();});
const sections=$$('.chapter');
function updateScroll(){
  const h=innerHeight;
  scrollProgress=Math.max(0,Math.min(2,(scrollY)/(h*1.02)));
  let closest=0, distance=Infinity;sections.forEach((s,i)=>{const d=Math.abs(s.getBoundingClientRect().top+h*.15);if(d<distance){distance=d;closest=i}});
  if(closest!==state.chapter){state.chapter=closest;$$('.chapter-nav a').forEach((a,i)=>{a.classList.toggle('active',i===closest);if(i===closest)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});}
}
window.addEventListener('scroll',updateScroll,{passive:true});updateScroll();
function layout(){
  if(!renderer)return;
  renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();updateScroll();
}
window.addEventListener('resize',layout);
reduce.addEventListener('change',()=>{state.paused=reduce.matches;$('#ambient').setAttribute('aria-pressed',String(state.paused));$('#ambient span:last-child').textContent=state.paused?'继续环境':'暂停环境';document.body.classList.toggle('paused',state.paused);});
document.addEventListener('visibilitychange',()=>{last=performance.now()});
async function init(){
  try{
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setClearColor(0x101114);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.65;stage.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();status.textContent='图形连接暂时中断，请刷新重新进入。';$$('.enter').forEach(b=>b.disabled=true);});
    scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x101114,.025);camera=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.05,80);layout();
    scene.add(new THREE.HemisphereLight(0xc3d5ef,0x302323,1.6));
    const key=new THREE.DirectionalLight(0xffe3c2,4);key.position.set(-3,5,5);scene.add(key);
    fillLight=new THREE.DirectionalLight(0x97c5ff,2.5);fillLight.position.set(4,1,2);scene.add(fillLight);
    redLight=new THREE.PointLight(0xff3927,24,15,2);redLight.position.set(-3,.5,-1);scene.add(redLight);
    const rim=new THREE.DirectionalLight(0xe2efff,3.5);rim.position.set(1,4,-4);scene.add(rim);
    pmrem=new THREE.PMREMGenerator(renderer);
    new RGBELoader().load('./assets/sky.hdr',texture=>{const env=pmrem.fromEquirectangular(texture);scene.environment=env.texture;texture.dispose();pmrem.dispose();},undefined,()=>{status.textContent='环境贴图不可用，已使用展厅灯光。'});
    const ringGroup=new THREE.Group();ringGroup.position.y=-1.24;
    for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.75+i*.22,.004,6,180),new THREE.MeshBasicMaterial({color:0x75808c,transparent:true,opacity:.2-i*.04}));ring.rotation.x=Math.PI/2;ringGroup.add(ring)}scene.add(ringGroup);
    const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.9,64),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.26}));shadow.name='ground-shadow';shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.28;shadow.scale.y=.65;scene.add(shadow);
    modelPivot=new THREE.Group();scene.add(modelPivot);
    const gltf=await new GLTFLoader().loadAsync('./assets/BoomBox.glb');object=gltf.scene;
    const box=new THREE.Box3().setFromObject(object),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    object.position.sub(center);const wrapper=new THREE.Group();wrapper.add(object);wrapper.scale.setScalar(2.3/Math.max(size.x,size.y,size.z));modelPivot.add(wrapper);
    object.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=1.3;if(o.material.emissive)o.material.emissiveIntensity=.55;}});
    const colors=new Float32Array(4800*3);
    for(let i=0;i<4800;i++){const a=i/4800*Math.PI*42, r=1.25+((i*0.618033)%1)*1.5, y=(i/4800-.5)*3.9;const p=i*3;basePositions[p]=Math.cos(a)*r;basePositions[p+1]=y;basePositions[p+2]=Math.sin(a)*r*.7;const c=new THREE.Color(i%7===0?0xef4936:0xabb9cc);c.toArray(colors,p)}
    positions.set(basePositions);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending,uniforms:{uOpacity:{value:0}},vertexShader:'varying vec3 vColor;void main(){vColor=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(28./-mv.z,1.5,5.);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec3 vColor;uniform float uOpacity;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d);gl_FragColor=vec4(vColor,a*uOpacity);}' });
    particles=new THREE.Points(geometry,mat);scene.add(particles);
    state.loaded=true;$$('.enter').forEach(b=>{b.disabled=false;if(b.classList.contains('primary'))b.querySelector('span').textContent='观察器物'});status.textContent='实时展品已就绪';
    animate('.hero-copy',{opacity:[0,1],y:[18,0]},{duration:duration(.9),ease:[.22,1,.36,1]});
    render(performance.now());
  }catch(error){console.error(error);status.textContent='展品加载失败，请刷新重试。文字与来源仍可阅读。';stage.classList.add('failed');}
}
function render(now){
  frame=requestAnimationFrame(render);if(document.hidden){last=now;return;}
  const dt=Math.min((now-last)/1000,.04);last=now;if(!state.paused){time+=dt;fieldTime+=dt;}
  const mobile=innerWidth<=760;
  if(!state.inspect){
    const section1=$('#object').getBoundingClientRect(), section2=$('#field').getBoundingClientRect();
    const p=THREE.MathUtils.clamp(1-section1.top/innerHeight,0,1), f=THREE.MathUtils.clamp(1-section2.top/innerHeight,0,1);
    const target={x:THREE.MathUtils.lerp(mobile?2.3:3.2,mobile?-1.8:-2.5,p),y:THREE.MathUtils.lerp(1.8,.8,p),z:THREE.MathUtils.lerp(mobile?10.5:7.1,mobile?10:5.7,p),tx:mobile?0:-1.35,ty:mobile?(p<.5?.8:1.7):.1,tz:0,rot:-.2+p*.4};
    target.x=THREE.MathUtils.lerp(target.x,0,f);target.y=THREE.MathUtils.lerp(target.y,.3,f);target.z=THREE.MathUtils.lerp(target.z,mobile?9:7.5,f);target.tx=THREE.MathUtils.lerp(target.tx,0,f);target.ty=THREE.MathUtils.lerp(target.ty,0,f);
    for(const k of Object.keys(pose))pose[k]=THREE.MathUtils.lerp(pose[k],target[k],Math.min(dt*5,1));
    modelPivot.visible=f<.98;modelPivot.scale.setScalar(1-f*.72);modelPivot.position.y=Math.sin(time*.55)*.055;
    particles.material.uniforms.uOpacity.value=f*.78;particles.visible=f>.01;ringOpacity(f);
  }else{modelPivot.visible=true;modelPivot.scale.setScalar(1);modelPivot.position.y=0;particles.visible=false;ringOpacity(0)}
  if(!state.transition)onPose();
  fillLight.color.setRGB(.58+.42*lightState.cold,.75+.1*lightState.cold,1);redLight.intensity=24*(1-lightState.cold)+4;scene.environmentIntensity=1;
  if(particles.visible){
    const active=now<interactionUntil?1:0;
    for(let i=0;i<4800;i++){const j=i*3,x=basePositions[j],y=basePositions[j+1],z=basePositions[j+2];const a=fieldTime*.17, ca=Math.cos(a),sa=Math.sin(a),wave=Math.sin(y*3-fieldTime*1.8+i*.008)*.13;const push=impulse.value*Math.sin(y*2-fieldTime*2)*.65;positions[j]=(x*ca-z*sa)*(1+wave+push*.3)+pointer.x*.15*active;positions[j+1]=y+Math.sin(fieldTime+i*.05)*.035+pointer.y*.2*active;positions[j+2]=(x*sa+z*ca)*(1+wave+push*.3);}
    particles.geometry.attributes.position.needsUpdate=true;particles.rotation.z=Math.sin(fieldTime*.15)*.12;particles.position.x=mobile?.2:1.1;
  }
  renderer.render(scene,camera);
}
function ringOpacity(f){scene.children.forEach(o=>{if((o.type==='Group'&&o!==modelPivot)||o.name==='ground-shadow')o.visible=f<.6;});}
init();
