import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createWorld} from './world.mjs';
import {WORKS,START,nearestWork,moveObserver,clamp} from './data.mjs';
import {followPose as pose,exploreTarget} from './navigation.mjs';
import {NavigationIntent} from './navigation-intent.mjs';
import {findSurfaceAnchor,readSurfaceAnchor} from './surface-anchor.mjs';
import './style.css';
import './controls-r3.css';
const $=id=>document.getElementById(id),canvas=$('world');
const SINGLE=false;
const works=SINGLE?WORKS.slice(0,1):WORKS;
let renderer,world;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.outputColorSpace=T.SRGBColorSpace;world=createWorld(renderer,{single:SINGLE});}
catch(error){$('failure').hidden=false;$('fallback-works').innerHTML=WORKS.map(w=>`<section><h3>${w.n} ${w.name}</h3><p>${w.statement}</p><p>${w.body}</p></section>`).join('');console.error(error);throw error;}
const camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,.1,220);camera.position.set(-9,9.5,15);camera.lookAt(-18,3,0);
const controls=new OrbitControls(camera,canvas);controls.target.set(-18,3,0);controls.update();controls.enabled=false;controls.enableDamping=true;controls.dampingFactor=.08;controls.enablePan=false;controls.minDistance=5;controls.maxDistance=19;controls.minPolarAngle=.35;controls.maxPolarAngle=Math.PI*.73;
const player={...START},velocity={x:0,z:0},keys=new Set(),responses={stone:0,fold:0,breath:0};
const navIntent=new NavigationIntent();
const state={partFocusPending:false,partAnchor:null,partReturn:null,readingLeft:innerWidth-400,hoverId:null,workMotion:true,mode:'intro',yaw:0,pitch:.4,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,selected:null,nearest:null,transition:null,viewShift:0,saved:null,detail:false,pressed:false,dialog:null};
let activeTime=0,last=performance.now(),hudTime=0;
const actionTimes={stone:0,fold:0,breath:0};const cursor={down:false,moved:false,x:0,y:0};const temp=new T.Vector3(),look=new T.Vector3(),forward=new T.Vector3(),viewMatrix=new T.Matrix4(),viewQuaternion=new T.Quaternion();
function setMode(mode){state.partFocusPending=false;state.hoverId=null;canvas.classList.remove('over-work');state.mode=mode;document.body.dataset.mode=mode;$('response-dock').hidden=mode!=='focus';if(mode!=='focus'){$('detail').hidden=true;$('detail-alt').hidden=true;$('detail-back').hidden=true;}document.querySelector('.opening-caption').hidden=mode!=='intro';$('footer-left').textContent=mode==='focus'?'拖动环顾 · 滚轮近看':'三件装置，一个开放的重力场。';$('intro').inert=mode!=='intro';document.querySelector('.explore-ui').inert=!['world','travel'].includes(mode);keys.clear();velocity.x=velocity.z=0;$('near').hidden=true;}
function motionButton(){$('motion').setAttribute('aria-pressed',String(state.motion));$('environment-status').textContent=state.motion?'开':'关';}
motionButton();document.querySelector('.explore-ui').inert=true;
$('index').innerHTML=works.map(w=>`<li><button data-id="${w.id}" aria-label="前往${w.name}"><span class="work-number">${w.n}</span><span class="work-name">${w.name}</span><span class="work-arrow" aria-hidden="true">↗</span></button></li>`).join('');
$('index').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)travel(works.find(w=>w.id===b.dataset.id));});
function focusCanvas(){canvas.focus({preventScroll:true});}
function animateTo(pos,target,{duration=1.6,shift=0,done=()=>{},playerTo=null}={}){
 const q=new T.Quaternion(),m=new T.Matrix4().lookAt(pos,target,new T.Vector3(0,1,0));q.setFromRotationMatrix(m);
 state.transition={from:camera.position.clone(),to:pos.clone(),qFrom:camera.quaternion.clone(),qTo:q,fromShift:state.viewShift,toShift:shift,elapsed:0,duration:state.motion?duration:.05,done,playerFrom:{...player},playerTo};
}
function followPose(){return pose(player,state.yaw,state.pitch);}
function enter(){if(state.mode!=='intro')return;setMode('travel');$('status').textContent='进入展场';animateTo(followPose(),exploreTarget(player,state.yaw),{duration:2.2,done(){setMode('world');$('status').textContent='入口 / 自由探索';focusCanvas();}});}
function travel(w){if(!w||state.dialog)return;if(state.mode==='intro')$('enter').blur();controls.enabled=false;$('reading').hidden=true;state.selected=null;state.saved=null;state.yaw=.18;state.pitch=.42;navIntent.begin(w.id);setMode('travel');$('status').textContent='正在前往 / '+w.name;
 const arrival={x:w.pos[0]+1,z:w.pos[2]+8.7};const previous={...player};Object.assign(player,arrival);const desired=followPose();Object.assign(player,previous);
 animateTo(desired,exploreTarget(arrival,state.yaw),{duration:Math.min(1.9,.8+Math.hypot(player.x-arrival.x,player.z-arrival.z)*.035),playerTo:arrival,done(){const open=navIntent.arrive(w.id);setMode('world');$('status').textContent=w.name+' / 已抵达';focusCanvas();if(open)inspect(w);}});
}
function inspect(w){
 if(state.mode==='travel'&&navIntent.destination){navIntent.request();$('status').textContent='抵达后近看 / '+works.find(a=>a.id===navIntent.destination).name;return;}
 if(!w||!['world','intro'].includes(state.mode))return;
 if(state.mode==='intro'){enter();return;}if(state.mode==='travel')return;
 state.saved={player:{...player},camera:camera.position.clone(),quaternion:camera.quaternion.clone(),yaw:state.yaw,pitch:state.pitch,viewShift:state.viewShift};
 state.selected=w;state.detail=false;state.partReturn=null;state.partAnchor=findSurfaceAnchor(world.arts.find(a=>a.id===w.id).group,new T.Vector3(...w.detailOffset));state.pressed=false;state.workMotion=state.motion;updateWorkMotion();setMode('focus');controls.enabled=false;controls.minDistance=5;$('react').disabled=true;$('detail').disabled=true;
 $('work-serial').textContent=w.n+' / THE WEIGHTLESS COLLECTION';$('work-title').textContent=w.name;$('work-en').textContent=w.en;$('work-statement').textContent=w.statement;$('work-body').textContent=w.body;$('work-facts').innerHTML=`<dt>表面</dt><dd>${w.material}</dd><dt>运动</dt><dd>${w.movement}</dd>`;$('response-label').textContent=w.react.replace(/^按住[，,]/,'').replace(/\s*↗$/,'');$('react').setAttribute('aria-label',w.react.replace(/\s*↗$/,''));$('react').setAttribute('aria-describedby','interaction-note');$('detail-label').textContent=w.detail.replace(/^查看细节：/,'').replace(/\s*↗$/,'');$('detail').setAttribute('aria-label','近看'+w.name+'的'+$('detail-label').textContent);$('detail-alt').setAttribute('aria-label','近看'+w.name+'的'+$('detail-label').textContent);$('interaction-note').textContent=w.note;$('reading').hidden=false;$('reading').scrollTop=0;state.readingLeft=$('reading').getBoundingClientRect().left;
 const center=new T.Vector3(w.pos[0],4.6,w.pos[2]);animateTo(center.clone().add(new T.Vector3(5.8,1.4,10.8)),center,{duration:1.3,shift:innerWidth>760?.14:.18,done(){controls.target.copy(center);controls.update();controls.enabled=true;$('react').disabled=false;$('detail').disabled=false;$('react').focus({preventScroll:true});}});
}
function leave(){if(state.mode!=='focus'||!state.saved)return;controls.enabled=false;state.pressed=false;$('reading').hidden=true;const saved=state.saved;state.selected=null;state.detail=false;setMode('return');
 state.transition={from:camera.position.clone(),to:saved.camera.clone(),qFrom:camera.quaternion.clone(),qTo:saved.quaternion.clone(),fromShift:state.viewShift,toShift:saved.viewShift,elapsed:0,duration:state.motion?1.05:.05,done(){Object.assign(player,saved.player);state.yaw=saved.yaw;state.pitch=saved.pitch;state.saved=null;setMode('world');focusCanvas();}};
}
function reset(){if(state.dialog)return;navIntent.cancel();controls.enabled=false;$('reading').hidden=true;state.selected=null;state.saved=null;state.pressed=false;state.yaw=0;state.pitch=.4;const old={...player};Object.assign(player,START);const pos=followPose();Object.assign(player,old);setMode('travel');animateTo(pos,exploreTarget(START,state.yaw),{playerTo:START,done(){setMode('world');$('status').textContent='入口 / 自由探索';focusCanvas();}});}
function partPoint(){
 return readSurfaceAnchor(state.partAnchor)||new T.Vector3(state.selected.pos[0],4.6,state.selected.pos[2]).add(new T.Vector3(...state.selected.detailOffset));
}
function detail(){
 if(!state.selected||(state.transition&&!state.detail))return;
 const w=state.selected;controls.enabled=false;
 if(!state.detail){
  state.partReturn={position:camera.position.clone(),quaternion:camera.quaternion.clone(),target:controls.target.clone()};state.detail=true;
  const target=partPoint(),direction=camera.position.clone().sub(target).normalize();
  controls.minDistance=2.8;animateTo(target.clone().addScaledVector(direction,5.6),target,{duration:1.05,shift:state.viewShift,done(){controls.target.copy(target);controls.update();controls.enabled=true;state.partFocusPending=true;}});
 }else{
  const back=state.partReturn;state.detail=false;controls.minDistance=5;
  animateTo(back.position,back.target,{duration:.9,shift:state.viewShift,done(){controls.target.copy(back.target);controls.update();controls.enabled=true;state.partFocusPending=true;}});state.transition.qTo.copy(back.quaternion);
 }
 $('detail-back').hidden=!state.detail;
}
function updateWorkMotion(){
 const b=$('play-work'),name=state.selected?.name||'装置';b.dataset.playing=String(state.workMotion);b.setAttribute('aria-label',(state.workMotion?'暂停':'播放')+name+'的自动运动');b.title=(state.workMotion?'暂停':'播放')+name+'的自动运动';$('work-motion-status').textContent=state.workMotion?'自动运动中':'自动已暂停';
}
function takeControl(){
 navIntent.cancel();state.transition=null;state.yaw=Math.atan2(camera.position.x-player.x,camera.position.z-player.z);state.pitch=clamp(Math.asin(clamp((camera.position.y-2.4)/10.5,-1,1)),.18,.8);setMode('world');focusCanvas();
}
function openDialog(id){state.pressed=false;keys.clear();velocity.x=velocity.z=0;state.dialog=id;controls.enabled=false;$(id).showModal();}
function closeDialog(id){$(id).close();state.dialog=null;controls.enabled=state.mode==='focus'&&!state.transition;if(state.mode!=='intro')focusCanvas();}
for(const id of ['notes','instructions'])$(id).addEventListener('close',()=>{state.dialog=null;controls.enabled=state.mode==='focus'&&!state.transition;keys.clear();});
$('enter').onclick=enter;$('home').onclick=reset;$('near').onclick=()=>inspect(state.nearest);$('close-reading').onclick=leave;$('detail').onclick=detail;$('detail-alt').onclick=detail;$('detail-back').onclick=detail;$('motion').onclick=()=>{state.motion=!state.motion;if(!state.motion){state.workMotion=false;updateWorkMotion();}motionButton();};$('play-work').onclick=()=>{state.workMotion=!state.workMotion;updateWorkMotion();};$('about').onclick=()=>openDialog('notes');$('help').onclick=()=>openDialog('instructions');$('close-notes').onclick=()=>closeDialog('notes');$('notes-return').onclick=()=>closeDialog('notes');$('close-help').onclick=()=>closeDialog('instructions');
$('react').addEventListener('pointerdown',e=>{if(state.transition)return;state.pressed=true;$('react').setPointerCapture(e.pointerId);});for(const event of ['pointerup','pointercancel','lostpointercapture'])$('react').addEventListener(event,()=>state.pressed=false);
$('react').addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();state.pressed=true;}});$('react').addEventListener('keyup',()=>state.pressed=false);$('react').addEventListener('blur',()=>state.pressed=false);
window.addEventListener('keydown',e=>{
 if(state.dialog)return;
 if(e.code==='Escape'){if(state.mode==='focus'){e.preventDefault();leave();}else if(state.mode==='travel'){e.preventDefault();takeControl();}return;}
 if(e.code==='KeyE'&&!e.repeat&&['travel','world'].includes(state.mode)){e.preventDefault();if(state.mode==='travel')inspect(null);else if(state.nearest)inspect(state.nearest);return;}
 if(e.code==='KeyR'&&!e.repeat&&state.mode!=='intro'){e.preventDefault();reset();return;}
 if(e.code==='Space'&&state.mode==='focus'&&!state.transition&&!e.target.closest('button,a,input,textarea,select,dialog')){e.preventDefault();state.pressed=true;return;}
 const moving=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code);
 if(moving&&state.mode==='travel')takeControl();
 else if(e.target.closest('button,a,input,textarea,select,dialog'))return;
 if((moving||e.code==='Space')&&state.mode==='world'){e.preventDefault();keys.add(e.code);}
 if(e.repeat)return;if(e.code==='Enter'&&state.mode==='intro')enter();if(e.code==='Slash')openDialog('instructions');
});window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')state.pressed=false;});window.addEventListener('blur',()=>{keys.clear();state.pressed=false;cursor.down=false;});
document.addEventListener('visibilitychange',()=>{last=performance.now();keys.clear();state.pressed=false;});
const raycaster=new T.Raycaster();
function pickWork(x,y){const r=canvas.getBoundingClientRect();raycaster.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),camera);const hit=raycaster.intersectObjects(world.arts.map(a=>a.pick))[0];return hit?.object.userData.id||null;}
canvas.addEventListener('pointerleave',()=>{state.hoverId=null;canvas.classList.remove('over-work');});
canvas.addEventListener('pointerdown',e=>{if(state.dialog)return;focusCanvas();cursor.down=true;cursor.moved=false;cursor.x=e.clientX;cursor.y=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');});
canvas.addEventListener('pointermove',e=>{if(!cursor.down){if(state.mode==='world'&&!state.dialog){state.hoverId=pickWork(e.clientX,e.clientY);canvas.classList.toggle('over-work',!!state.hoverId);}return;}if(state.mode!=='world'||state.dialog)return;const dx=e.clientX-cursor.x,dy=e.clientY-cursor.y;if(Math.abs(dx)+Math.abs(dy)>2)cursor.moved=true;state.yaw-=dx*.0032;state.pitch=clamp(state.pitch+dy*.0024,.18,.8);cursor.x=e.clientX;cursor.y=e.clientY;});
canvas.addEventListener('pointerup',e=>{canvas.classList.remove('dragging');if(cursor.down&&!cursor.moved&&state.mode==='world'){const rect=canvas.getBoundingClientRect();raycaster.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hits=raycaster.intersectObjects(world.arts.map(a=>a.pick));if(hits[0]){const w=works.find(w=>w.id===hits[0].object.userData.id);if(Math.hypot(player.x-w.pos[0],player.z-w.pos[2])<13)inspect(w);else travel(w);}}cursor.down=false;});canvas.addEventListener('pointercancel',()=>{cursor.down=false;keys.clear();canvas.classList.remove('dragging');});
function resize(){if(state.mode==='intro'){if(innerWidth<760){camera.position.set(-4,15,28);controls.target.set(-13,0,-2);}else{camera.position.set(-9,9.5,15);controls.target.set(-18,3,0);}controls.update();}renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<1100?49:45;camera.updateProjectionMatrix();applyShift();if(state.mode==='focus')state.readingLeft=$('reading').getBoundingClientRect().left;}function applyShift(){if(state.viewShift>0)camera.setViewOffset(innerWidth,innerHeight,innerWidth*state.viewShift,0,innerWidth,innerHeight);else camera.clearViewOffset();}
window.addEventListener('resize',resize);resize();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('failure').hidden=false;$('failure').querySelector('p').textContent='图形连接已中断。重试后可重新进入展场。';keys.clear();});
const frameSamples=[];
function frame(now){requestAnimationFrame(frame);if(document.hidden){last=now;return;}const rawDt=(now-last)/1000,dt=Math.min(rawDt,.05);last=now;if(state.mode==='world'&&!state.dialog){frameSamples.push(rawDt*1000);if(frameSamples.length>300)frameSamples.shift();}
 const paused=state.dialog||state.mode==='focus';if(state.motion&&!paused)activeTime+=dt;
 let speed=0;if(state.mode==='world'&&!state.dialog){camera.getWorldDirection(forward);const movementYaw=Math.atan2(-forward.x,-forward.z);speed=moveObserver(player,velocity,keys,movementYaw,dt);temp.copy(followPose());camera.position.lerp(temp,1-Math.exp(-12*dt));viewMatrix.lookAt(camera.position,exploreTarget(player,state.yaw),new T.Vector3(0,1,0));viewQuaternion.setFromRotationMatrix(viewMatrix);camera.quaternion.slerp(viewQuaternion,1-Math.exp(-16*dt));}
 if(state.transition&&!state.dialog){const tr=state.transition;tr.elapsed+=dt;const p=clamp(tr.elapsed/tr.duration,0,1),t=p*p*(3-2*p);camera.position.lerpVectors(tr.from,tr.to,t);camera.quaternion.slerpQuaternions(tr.qFrom,tr.qTo,t);state.viewShift=T.MathUtils.lerp(tr.fromShift,tr.toShift,t);applyShift();if(tr.playerTo){player.x=T.MathUtils.lerp(tr.playerFrom.x,tr.playerTo.x,t);player.z=T.MathUtils.lerp(tr.playerFrom.z,tr.playerTo.z,t);}if(p===1){state.transition=null;tr.done();}}
 if(controls.enabled&&!state.dialog)controls.update();
 const nearest=nearestWork(player.x,player.z,works);state.nearest=nearest.distance<12?nearest.work:null;
 const actionId=state.selected?.id||(state.nearest?.id);if(state.selected&&!state.dialog){actionTimes[state.selected.id]+=dt*((state.workMotion?.65:0)+(state.pressed?1:0));}for(const w of works){const target=actionId===w.id&&(state.pressed||(keys.has('Space')&&state.mode==='world'))?1:0;responses[w.id]+= (target-responses[w.id])*(1-Math.exp(-dt*(target?3.5:1.8)));}
 world.update(activeTime,responses,player,speed,actionTimes,{dt,velocity,yaw:state.yaw,nearId:state.nearest?.id,hoverId:state.hoverId,focusId:state.selected?.id,drivenId:actionId});world.observer.rotation.y=state.yaw;
 camera.updateMatrixWorld();
 const candidate=state.mode==='world'&&!state.dialog&&state.nearest;
 if(candidate){look.set(candidate.pos[0]+3.5,3.8,candidate.pos[2]+.5).project(camera);const onScreen=look.z>-1&&look.z<1&&look.x>-.96&&look.x<.96;$('near').hidden=!onScreen;if(onScreen){$('near').style.left=clamp((look.x*.5+.5)*innerWidth-20,innerWidth<760?20:260,innerWidth-195)+'px';$('near').style.top=clamp((-look.y*.5+.5)*innerHeight-31,130,innerHeight-170)+'px';}}else $('near').hidden=true;
 $('react').style.setProperty('--charge',String(state.selected?responses[state.selected.id]:0));$('react').dataset.active=String(state.pressed);
 if(state.mode==='focus'&&state.selected){
  const ready=!state.transition&&!state.detail;let visible=false;
  if(ready&&state.partAnchor){
   const point=partPoint(),screen=point.clone().project(camera),x=(screen.x*.5+.5)*innerWidth,y=(-screen.y*.5+.5)*innerHeight;
   visible=screen.z>-1&&screen.z<1&&x>45&&x+140<state.readingLeft-22&&y>140&&y<innerHeight-200;
   if(visible){const direction=point.clone().sub(camera.position),distance=direction.length();raycaster.set(camera.position,direction.normalize());const art=world.arts.find(a=>a.id===state.selected.id),hit=raycaster.intersectObject(art.group,true)[0];if(hit&&hit.distance<distance-.18)visible=false;}
   if(visible){$('detail').style.left=x-16+'px';$('detail').style.top=y-22+'px';}
  }
  $('detail').hidden=!visible;$('detail-alt').hidden=!ready||visible;$('detail-back').hidden=!state.detail;canvas.dataset.detail=String(state.detail);
  if(state.partFocusPending&&!state.transition){const target=state.detail?$('detail-back'):(visible?$('detail'):$('detail-alt'));if(!target.hidden&&!target.disabled){target.focus({preventScroll:true});state.partFocusPending=false;}}
 }

 canvas.dataset.artTime=String(state.selected?activeTime+actionTimes[state.selected.id]:activeTime);
 if(now-hudTime>120){hudTime=now;canvas.dataset.mode=state.mode;canvas.dataset.pose=JSON.stringify({player:{...player},position:camera.position.toArray(),rotation:camera.quaternion.toArray()});canvas.dataset.response=JSON.stringify(responses);if(frameSamples.length>60){const sample=frameSamples.slice().sort((a,b)=>a-b);canvas.dataset.performance=JSON.stringify({samples:sample.length,medianMs:sample[Math.floor(sample.length*.5)],p95Ms:sample[Math.floor(sample.length*.95)],drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles});}$('coordinates').textContent=`X ${player.x.toFixed(1)} · Z ${player.z.toFixed(1)}`;const show=state.mode==='world'&&!state.dialog&&state.nearest;if(show){$('near-text').textContent=state.nearest.n+' / '+state.nearest.name;$('near').setAttribute('aria-label','近看'+state.nearest.name);}if(state.mode==='world'){const text=state.nearest?'近处 / '+state.nearest.name:'展场 / 自由探索';if($('status').textContent!==text)$('status').textContent=text;}for(const b of $('index').querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.id===state.nearest?.id));}
 renderer.render(world.scene,camera);
}
requestAnimationFrame(frame);
window.addEventListener('pagehide',()=>{renderer.dispose();world.environment.dispose();world.scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});controls.dispose();},{once:true});
