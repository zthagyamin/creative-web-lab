import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { motion } from './motion.js';
import { sampleJourneyPose, normalizeJourneyProgress } from './journey-timeline.js';
import { createJourneyPlayback, updateJourneyTarget, setJourneyReduced, advanceJourneyPlayback } from './journey-playback.js';
import { createJourneyWorld } from './journey-world.js';
import './journey.css';

const chapters=[
  {label:'启程',title:'越过<br>静默',body:'一道微弱的信号，<br>通向未曾抵达的地方。',at:0},
  {label:'光门',title:'未知，<br>在另一侧。',body:'沿着那道光，靠近。<br>让视线穿过第一道门。',at:.27},
  {label:'航道',title:'让光<br>带路。',body:'结构从身侧掠过，<br>远方逐渐有了轮廓。',at:.59},
  {label:'抵达',title:'穿过之后，<br>世界继续。',body:'抵达并非终点。<br>停在这里，看一会儿远方。',at:1},
];

export function mountSpace(root){
  root.innerHTML=`<section class="journey" aria-label="越过静默：滚动镜头旅程">
    <div class="journey-screen"><div class="journey-stage"></div><div class="journey-shade" aria-hidden="true"></div>
      <div class="journey-copy" aria-live="polite"><p class="journey-chapter">启程</p><h1>越过<br>静默</h1><p class="journey-description">一道微弱的信号，<br>通向未曾抵达的地方。</p><button class="journey-replay" hidden>重新启航 <span aria-hidden="true">↗</span></button></div>
      <nav class="journey-navigation" aria-label="旅程章节">${chapters.map((chapter,i)=>`<button type="button" data-chapter="${i}" aria-label="前往${chapter.label}" ${i===0?'aria-current="step"':''}><span class="journey-nav-line" aria-hidden="true"></span><span>${chapter.label}</span></button>`).join('')}</nav>
      <div class="journey-footer"><span class="journey-scroll-hint">向下滚动，进入航道 <b aria-hidden="true">↓</b></span><span class="journey-position">启程</span></div>
    </div><div class="journey-distance" aria-hidden="true"></div>
  </section>`;
  const section=root.querySelector('.journey'),stage=root.querySelector('.journey-stage'),copy=root.querySelector('.journey-copy');
  const title=copy.querySelector('h1'),description=copy.querySelector('.journey-description'),chapterLabel=copy.querySelector('.journey-chapter');
  const replay=copy.querySelector('.journey-replay'),position=root.querySelector('.journey-position'),hint=root.querySelector('.journey-scroll-hint');
  const buttons=[...root.querySelectorAll('[data-chapter]')];
  const pause=root.closest('.experiment')?.querySelector('.motion-toggle');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{
    stage.innerHTML='<p class="journey-error">当前设备暂时无法显示实时旅程。请返回实验列表。</p>';
    copy.hidden=true;buttons.forEach(button=>button.hidden=true);hint.hidden=true;if(pause)pause.hidden=true;
    root.querySelector('.journey-distance').style.height='100vh';return()=>{};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  stage.append(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
  const scene=new THREE.Scene();scene.background=new THREE.Color('#030512');scene.fog=new THREE.FogExp2('#030512',.013);
  const camera=new THREE.PerspectiveCamera(45,1,.15,600);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;scene.environmentIntensity=.42;room.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#a9baff','#050616',.6));
  const key=new THREE.DirectionalLight('#ecf0ff',1.8);key.position.set(-12,15,18);scene.add(key);
  const rim=new THREE.DirectionalLight('#8b71ff',2.3);rim.position.set(8,-5,-20);scene.add(rim);
  for(const z of [-8,-36,-68,-100,-126]){const lamp=new THREE.PointLight(z===-126?'#c5acff':'#889fff',180,35,2);lamp.position.set(z===-126?0:2.8,2,z);scene.add(lamp);}
  const world=createJourneyWorld(scene);
  const composer=new EffectComposer(renderer),renderPass=new RenderPass(scene,camera);
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.28,.4,1.2),output=new OutputPass();composer.addPass(renderPass);composer.addPass(bloom);composer.addPass(output);
  let progress=0,currentChapter=-1,frame=0,previous=0,time=0,disposed=false,range=1,start=0;
  const playback=createJourneyPlayback();
  function updateChapter(index){
    if(index===currentChapter)return;currentChapter=index;const chapter=chapters[index];
    title.innerHTML=chapter.title;description.innerHTML=chapter.body;chapterLabel.textContent=chapter.label;position.textContent=chapter.label;
    section.dataset.chapter=String(index);replay.hidden=index!==3;hint.innerHTML=index===3?'向上滚动，可以重返途中':'继续向下，或向上回看 <b aria-hidden="true">↓</b>';
    buttons.forEach((button,i)=>{if(i===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
  }
  function render(){
    if(disposed)return;
    const livePose=sampleJourneyPose(progress);updateChapter(livePose.stage);
    updateJourneyTarget(playback,progress,chapters[livePose.stage].at);
    const p=playback.display;
    const pose=sampleJourneyPose(p);
    camera.position.fromArray(pose.camera);camera.lookAt(...pose.target);camera.rotateZ(pose.roll);
    world.ship.position.fromArray(pose.ship);world.ship.rotation.set(0,Math.sin(time*.3)*.06,-pose.roll*2);
    world.update(p,time);composer.render();
    section.style.setProperty('--journey-progress',String(progress));
    section.dataset.renderProgress=String(p);
  }
  function measure(){
    const width=stage.clientWidth,height=stage.clientHeight;
    renderer.setSize(width,height,false);composer.setSize(width,height);camera.aspect=width/height;camera.fov=width<700?58:45;camera.updateProjectionMatrix();
    start=section.getBoundingClientRect().top+window.scrollY;range=section.offsetHeight-window.innerHeight;
    readProgress();
  }
  function readProgress(){progress=normalizeJourneyProgress(window.scrollY,start,section.offsetHeight,window.innerHeight);if(!frame)render();}
  function loop(ms){
    frame=0;if(disposed||document.hidden||(motion.matches&&!playback.transitioning))return;
    const dt=previous?Math.min((ms-previous)/1000,.05):0;previous=ms;
    if(!motion.matches)time+=dt;
    advanceJourneyPlayback(playback,dt);render();
    if(!motion.matches||playback.transitioning)frame=requestAnimationFrame(loop);
  }
  function motionChanged(){
    cancelAnimationFrame(frame);frame=0;previous=0;
    setJourneyReduced(playback,motion.systemReduced,chapters[sampleJourneyPose(progress).stage].at);
    section.dataset.quiet=String(motion.matches);
    if(pause&&!motion.systemReduced){pause.textContent=motion.paused?'恢复环境动态':'暂停环境动态';pause.setAttribute('aria-label','暂停环境动态');}
    render();
    if((!motion.matches||playback.transitioning)&&!document.hidden)frame=requestAnimationFrame(loop);
  }
  function navigate(index){
    const destination=start+chapters[index].at*Math.max(0,range);
    window.scrollTo({top:destination,behavior:motion.matches?'auto':'smooth'});
  }
  function restart(){navigate(0);buttons[0].focus({preventScroll:true});}
  const clickHandlers=buttons.map((button,i)=>{const handler=()=>navigate(i);button.addEventListener('click',handler);return handler;});
  function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0;}else{readProgress();motionChanged();}}
  replay.addEventListener('click',restart);window.addEventListener('scroll',readProgress,{passive:true});window.addEventListener('resize',measure);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',motionChanged);
  measure();render();motionChanged();
  return()=>{
    disposed=true;cancelAnimationFrame(frame);window.removeEventListener('scroll',readProgress);window.removeEventListener('resize',measure);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',motionChanged);replay.removeEventListener('click',restart);buttons.forEach((button,i)=>button.removeEventListener('click',clickHandlers[i]));
    const geometries=new Set(),materials=new Set();scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>materials.add(material));if(object.isInstancedMesh)object.dispose();});
    geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());environment.dispose();bloom.dispose();output.dispose();composer.dispose();renderer.dispose();
  };
}
