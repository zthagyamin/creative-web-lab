import * as THREE from 'three';
import { motion as reduced } from './motion.js';
import './space-v2.css';

export function mountSpace(root) {
  root.innerHTML=`<section class="orbit" aria-labelledby="orbit-title"><div class="orbit-stage"></div><div class="orbit-vignette" aria-hidden="true"></div><div class="orbit-heading"><p>AN EXHIBITION BEYOND DISTANCE <span>002 / IMMERSIVE STUDY</span></p><h1 id="orbit-title">静默轨道<span>Silent Orbit</span></h1><div class="orbit-heading-line"></div><p class="orbit-intro">穿过幽暗的观测空间，<br>接近那些仍在缓慢运动的形体。</p></div><div class="orbit-location" aria-live="polite"><span>LOCATION / 当前位置</span><strong>入口观测台</strong><p>三件结构漂浮在同一个空间中。</p></div><div class="orbit-controls"><div class="orbit-exhibits"><span class="orbit-label">选择观察点 / OBSERVATION</span><div class="orbit-buttons"><button data-place="0" aria-pressed="false"><b>01</b><span>裂隙</span></button><button data-place="1" aria-pressed="false"><b>02</b><span>核心</span></button><button data-place="2" aria-pressed="false"><b>03</b><span>折光</span></button><button data-place="home" aria-pressed="true"><b>↖</b><span>入口</span></button></div></div><div class="orbit-guide"><span>DRAG TO LOOK</span><strong>拖拽环视 <i>·</i> W / S 前后移动</strong><div class="orbit-move"><button data-move="forward" aria-label="向前移动">↑</button><button data-move="back" aria-label="向后移动">↓</button></div></div></div></section>`;
  const stage=root.querySelector('.orbit-stage'),section=root.querySelector('.orbit'),location=root.querySelector('.orbit-location'),controls=root.querySelector('.orbit-controls'),heading=root.querySelector('.orbit-heading');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{controls.hidden=true;heading.hidden=true;location.hidden=true;const pause=root.closest('.experiment')?.querySelector('.motion-toggle');if(pause)pause.hidden=true;stage.innerHTML='<p class="orbit-error" role="status">此设备暂时无法显示空间，请返回选择其他实验。</p>';return ()=>{};}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.domElement.className='orbit-canvas';stage.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#070c18');scene.fog=new THREE.FogExp2('#080e1d',.024);
  const camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(0,1.1,16);
  scene.add(new THREE.HemisphereLight('#c4d2ff','#090a1c',.85));
  const key=new THREE.DirectionalLight('#f0f3ff',3);key.position.set(-4,8,8);scene.add(key);
  const edge=new THREE.DirectionalLight('#698efc',3);edge.position.set(8,4,-7);scene.add(edge);
  const pools=[[-5,1,1],[0,2,-5],[5,2,0]];pools.forEach((p,i)=>{const light=new THREE.PointLight(i===1?'#98b4ff':'#6a8cdb',i===1?90:60,18);light.position.set(...p);scene.add(light);});
  const stone=new THREE.MeshStandardMaterial({color:'#141f37',roughness:.55,metalness:.42});
  const stoneDark=new THREE.MeshStandardMaterial({color:'#0d1424',roughness:.76,metalness:.24});
  const steel=new THREE.MeshStandardMaterial({color:'#bac6df',roughness:.22,metalness:.85});
  const bright=new THREE.MeshStandardMaterial({color:'#e9efff',roughness:.25,metalness:.65,emissive:'#252f56',emissiveIntensity:.3});
  const dimLine=new THREE.MeshBasicMaterial({color:'#91a8dc',transparent:true,opacity:.22});
  const luminous=new THREE.MeshBasicMaterial({color:'#b8ccff',transparent:true,opacity:.75});
  const violetLight=new THREE.PointLight('#b889ff',120,27);violetLight.position.set(-8,5,-10);scene.add(violetLight);
  const iceLight=new THREE.PointLight('#99c5ff',115,30);iceLight.position.set(8,1,-13);scene.add(iceLight);
  // A distant, partly eclipsed world establishes scale behind the exhibition.
  const horizon=new THREE.Group();
  const planetMaterial=new THREE.ShaderMaterial({vertexShader:`varying vec3 vNormal; varying vec3 vPosition; void main(){vNormal=normalize(normalMatrix*normal);vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec3 vNormal; varying vec3 vPosition; void main(){float rim=pow(1.0-abs(vNormal.z),2.4);float bands=sin(vPosition.y*.95+sin(vPosition.x*.4)*1.8)*.5+.5;vec3 base=mix(vec3(.018,.027,.072),vec3(.09,.105,.22),bands*.65);vec3 color=base+vec3(.30,.29,.58)*rim;gl_FragColor=vec4(color,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  const planet=new THREE.Mesh(new THREE.SphereGeometry(11.5,64,48),planetMaterial);
  horizon.add(planet);
  for(let i=0;i<3;i++){
    const orbit=new THREE.Mesh(new THREE.TorusGeometry(12.15+i*.22,.018+(i===0?.014:0),8,180),new THREE.MeshBasicMaterial({color:i===0?'#d9c8ff':'#869edb',transparent:true,opacity:i===0?.65:.2}));
    orbit.rotation.set(.25,.2,-.32);horizon.add(orbit);
  }
  horizon.position.set(3.7,3.2,-27);scene.add(horizon);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(38,128),stoneDark);floor.rotation.x=-Math.PI/2;floor.position.y=-3.0;scene.add(floor);
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(13,13.4,.35,96),stone);platform.position.y=-3;scene.add(platform);
  for(const radius of [4.8,9.8,12.7]){const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.018,8,180),dimLine);ring.rotation.x=Math.PI/2;ring.position.y=-2.8;scene.add(ring);}
  // Arches and offset piers create foreground, middle distance, and a legible far end.
  const arches=new THREE.Group();
  for(let i=0;i<5;i++){
    const z=5-i*5.2;const frame=new THREE.Mesh(new THREE.TorusGeometry(8.6,.10,8,96,Math.PI),stone);frame.position.set(0,-1.2,z);arches.add(frame);
    for(const side of [-1,1]){const pier=new THREE.Mesh(new THREE.BoxGeometry(.24,5.5,.34),stone);pier.position.set(side*8.6,-.95,z);arches.add(pier);const rail=new THREE.Mesh(new THREE.BoxGeometry(.035,4.5,.36),dimLine);rail.position.set(side*8.45,-.7,z);arches.add(rail);}
  }scene.add(arches);
  // Uneven suspended fins give the empty upper volume a foreground and depth.
  const ribs=new THREE.Group();
  for(let i=0;i<22;i++){
    const side=i%2?1:-1, z=7-Math.floor(i/2)*3.15;
    const fin=new THREE.Mesh(new THREE.BoxGeometry(.16,2.5+(i%4)*.65,.9+(i%3)*.35),stoneDark);
    fin.position.set(side*(7.5+(i%3)*.45),3.8+(i%3)*.38,z);fin.rotation.z=side*(.18+(i%4)*.07);ribs.add(fin);
    const edgeLine=new THREE.Mesh(new THREE.BoxGeometry(.025,1.7+(i%4)*.5,.03),dimLine);
    edgeLine.position.set(side*(7.4+(i%3)*.45),3.7+(i%3)*.38,z+.48);edgeLine.rotation.z=fin.rotation.z;ribs.add(edgeLine);
  }scene.add(ribs);
  const farRing=new THREE.Mesh(new THREE.TorusGeometry(3.5,.035,8,128),dimLine);farRing.position.set(0,1,-19);scene.add(farRing);
  const farCore=new THREE.Mesh(new THREE.CircleGeometry(.3,32),luminous);farCore.position.set(0,1,-19.05);scene.add(farCore);
  const works=[];
  const fracture=new THREE.Group();
  for(let i=0;i<34;i++){const a=i*2.399;const blade=new THREE.Mesh(new THREE.BoxGeometry(.07+.035*(i%3),1.05+(i%5)*.33,.2+(i%3)*.1),i%5===0?bright:steel);blade.position.set(Math.sin(a)*(1.05+(i%5)*.22),Math.cos(a)*(1.0+(i%3)*.22),Math.sin(a*1.4)*.8);blade.rotation.set(i*.23,a*.5,i*.31);fracture.add(blade);}
  const fractureHalo=new THREE.Mesh(new THREE.TorusGeometry(2.05,.012,6,128),dimLine);fractureHalo.rotation.set(.6,.7,.3);fracture.add(fractureHalo);
  fracture.position.set(-5,0,-2);scene.add(fracture);works.push(fracture);
  const core=new THREE.Group();const knot=new THREE.Mesh(new THREE.TorusKnotGeometry(1.15,.14,220,16,2,5),steel);core.add(knot);
  const heart=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,3),bright);core.add(heart);
  const coreShell=new THREE.Mesh(new THREE.IcosahedronGeometry(.77,1),new THREE.MeshBasicMaterial({color:'#c9c3ff',wireframe:true,transparent:true,opacity:.24}));core.add(coreShell);
  for(let i=0;i<3;i++){const halo=new THREE.Mesh(new THREE.TorusGeometry(1.9+i*.12,.016,8,128),dimLine);halo.rotation.set(.7+i*.48,.35+i*.6,.1);core.add(halo);}
  core.position.set(0,.15,-6);scene.add(core);works.push(core);
  const refraction=new THREE.Group();
  for(let i=0;i<17;i++){const g=new THREE.PlaneGeometry(.12+(i%3)*.035,3.1+(i%4)*.15,1,32);const a=g.attributes.position;for(let j=0;j<a.count;j++){const y=a.getY(j);a.setZ(j,Math.sin(y*.9+i*.4)*.48);a.setX(j,a.getX(j)+Math.sin(y*.65+i*.26)*.28);}g.computeVertexNormals();const ribbon=new THREE.Mesh(g,i%4===0?bright:steel);ribbon.material.side=THREE.DoubleSide;ribbon.rotation.z=(i-8)*.085;ribbon.rotation.y=(i-8)*.09;ribbon.position.x=(i-8)*.10;refraction.add(ribbon);}
  refraction.position.set(5,0,-2);scene.add(refraction);works.push(refraction);
  works.forEach((o)=>{const plinth=new THREE.Group();plinth.position.set(o.position.x,-2.78,o.position.z);const disc=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.85,.16,64),stone);plinth.add(disc);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.52,.015,8,100),luminous);ring.rotation.x=Math.PI/2;ring.position.y=.1;plinth.add(ring);scene.add(plinth);});
  const particles=[];for(let i=0;i<1100;i++)particles.push(Math.sin(i*82.17)*25,Math.sin(i*17.43)*11+1,Math.sin(i*43.71)*30-14);
  const particleGeometry=new THREE.BufferGeometry();particleGeometry.setAttribute('position',new THREE.Float32BufferAttribute(particles,3));const particulate=new THREE.Points(particleGeometry,new THREE.PointsMaterial({color:'#aebfe8',size:.035,transparent:true,opacity:.38}));scene.add(particulate);
  const names=[['裂隙 / FRACTURE','银色碎片围绕空心缓慢旋转。'],['核心 / CORE','一条连续的环带穿过自己的轨迹。'],['折光 / REFRACTION','薄片在不同角度映出不同的光。']];
  const actions=[...root.querySelectorAll('[data-place]')],moves=[...root.querySelectorAll('[data-move]')];
  const targetPos=camera.position.clone(),currentRot={yaw:0,pitch:-.06},targetRot={...currentRot};let frame=0,previous=0,time=0,drag=null,free=false;
  function orientation(){const cp=Math.cos(currentRot.pitch);const direction=new THREE.Vector3(Math.sin(currentRot.yaw)*cp,Math.sin(currentRot.pitch),-Math.cos(currentRot.yaw)*cp);camera.lookAt(camera.position.clone().add(direction));}
  function paint(){orientation();renderer.render(scene,camera);}
  function resize(){if(drag)blur();const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<600?57:45;camera.updateProjectionMatrix();if(reduced.matches)paint();}
  function setFree(){if(free)return;free=true;targetPos.copy(camera.position);Object.assign(targetRot,currentRot);section.classList.add('is-detail');actions.forEach(b=>b.setAttribute('aria-pressed','false'));location.innerHTML='<span>LOCATION / 当前位置</span><strong>自由探索</strong><p>继续环视，或选择一个观察点。</p>';}
  function move(distance){setFree();if(reduced.matches){targetPos.copy(camera.position);Object.assign(targetRot,currentRot);}targetPos.x=THREE.MathUtils.clamp(targetPos.x+Math.sin(targetRot.yaw)*distance,-9,9);targetPos.z=THREE.MathUtils.clamp(targetPos.z-Math.cos(targetRot.yaw)*distance,-.5,19);if(reduced.matches){camera.position.copy(targetPos);paint();}}
  function choose(which){free=false;const home=which==='home';section.classList.toggle('is-detail',!home);actions.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.place===which)));if(home){targetPos.set(0,1.1,16);targetRot.yaw=0;targetRot.pitch=-.06;location.innerHTML='<span>DESTINATION / 目标位置</span><strong>入口观测台</strong><p>三件结构漂浮在同一个空间中。</p>';}else{const index=Number(which),o=works[index];targetPos.set(o.position.x,1.0,o.position.z+5.9);targetRot.yaw=0;targetRot.pitch=-.08;location.innerHTML=`<span>DESTINATION / 观察目标</span><strong>${names[index][0]}</strong><p>${names[index][1]}</p>`;}if(reduced.matches){camera.position.copy(targetPos);Object.assign(currentRot,targetRot);paint();}}
  function update(ms){const dt=previous?Math.min((ms-previous)/1000,.05):0;previous=ms;time+=dt;const k=1-Math.exp(-4.5*dt);camera.position.lerp(targetPos,k);currentRot.yaw+=(targetRot.yaw-currentRot.yaw)*k;currentRot.pitch+=(targetRot.pitch-currentRot.pitch)*k;fracture.rotation.y+=dt*.10;knot.rotation.z+=dt*.11;heart.rotation.y-=dt*.08;coreShell.rotation.y+=dt*.035;refraction.rotation.y=Math.sin(time*.35)*.18;particulate.rotation.y+=dt*.004;horizon.rotation.y+=dt*.006;works.forEach((o,i)=>o.position.y=(i===1?.15:0)+Math.sin(time*.6+i)*.1);paint();frame=requestAnimationFrame(update);}
  function motion(){cancelAnimationFrame(frame);previous=0;if(reduced.matches)paint();else frame=requestAnimationFrame(update);}
  function down(e){if(e.button!==0||drag||e.isPrimary===false)return;if(reduced.matches)Object.assign(targetRot,currentRot);drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);renderer.domElement.classList.add('dragging');}
  function pointer(e){if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(dx||dy)setFree();targetRot.yaw-=dx*.004;targetRot.pitch=THREE.MathUtils.clamp(targetRot.pitch+dy*.003,-.65,.55);drag.x=e.clientX;drag.y=e.clientY;if(reduced.matches){Object.assign(currentRot,targetRot);paint();}}
  function end(e){if(drag&&e.pointerId===drag.id){drag=null;renderer.domElement.classList.remove('dragging');}}
  function blur(){if(!drag)return;const id=drag.id;drag=null;renderer.domElement.classList.remove('dragging');if(renderer.domElement.hasPointerCapture?.(id))renderer.domElement.releasePointerCapture(id);}
  function keyboard(e){if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target.isContentEditable)return;if(['w','W','ArrowUp'].includes(e.key)){e.preventDefault();move(.6);}else if(['s','S','ArrowDown'].includes(e.key)){e.preventDefault();move(-.6);}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setFree();if(reduced.matches)Object.assign(targetRot,currentRot);targetRot.yaw+=e.key==='ArrowLeft'?-.12:.12;if(reduced.matches){Object.assign(currentRot,targetRot);paint();}}}
  function wheel(e){e.preventDefault();move(Math.sign(e.deltaY)*.45);}
  actions.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.place)));moves.forEach(b=>b.addEventListener('click',()=>move(b.dataset.move==='forward'?.8:-.8)));
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',pointer);renderer.domElement.addEventListener('pointerup',end);renderer.domElement.addEventListener('pointercancel',end);renderer.domElement.addEventListener('lostpointercapture',end);renderer.domElement.addEventListener('wheel',wheel,{passive:false});window.addEventListener('resize',resize);window.addEventListener('keydown',keyboard);window.addEventListener('blur',blur);reduced.addEventListener('change',motion);resize();motion();
  return ()=>{blur();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('keydown',keyboard);window.removeEventListener('blur',blur);reduced.removeEventListener('change',motion);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());});renderer.dispose();};
}
