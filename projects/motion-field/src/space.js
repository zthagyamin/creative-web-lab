import * as THREE from 'three';
import { motion as reduced } from './motion.js';

export function mountSpace(root) {
  root.innerHTML=`<div class="space-stage"><div class="space-copy"><p class="eyebrow">STUDY 02 / SPATIAL MOTION</p><h1>Echo Room.</h1><p>一座没有边界的房间。选择一件结构，靠近，再回到空间。</p></div><div class="space-caption" aria-live="polite">三件结构静静漂浮在你面前。</div><div class="space-panel"><div class="space-readout">DRAG TO LOOK / 拖拽环视<br>← → / 旋转视角</div><div class="space-actions"><button class="quiet-btn" data-place="0">01 / 环</button><button class="quiet-btn" data-place="1">02 / 核</button><button class="quiet-btn" data-place="2">03 / 羽</button><button class="quiet-btn" data-place="home">总览 ↺</button></div></div></div>`;
  const stage=root.querySelector('.space-stage'), caption=root.querySelector('.space-caption');
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0b1517');scene.fog=new THREE.FogExp2('#0b1517',.023);
  const camera=new THREE.PerspectiveCamera(43,1,.1,100);camera.position.set(0,1,14);
  let renderer;
  try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});} catch {caption.textContent='当前设备无法启动 3D；可返回选择其他实验。';return ()=>{};}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#0b1517');renderer.domElement.className='stage-canvas';stage.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#d1ffeb','#1a3732',2));
  const light=new THREE.DirectionalLight('#e3f6d2',2.6);light.position.set(1,5,9);scene.add(light);
  const warm=new THREE.PointLight('#d7834a',35,30);warm.position.set(-4,1,4);scene.add(warm);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(26,96),new THREE.MeshStandardMaterial({color:'#142b2b',roughness:.67,metalness:.25}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.5;scene.add(floor);
  const architecture=new THREE.Group();
  const stone=new THREE.MeshStandardMaterial({color:'#294343',roughness:.76,metalness:.22});
  const darkStone=new THREE.MeshStandardMaterial({color:'#122527',roughness:.84,metalness:.18});
  const accent=new THREE.MeshBasicMaterial({color:'#82b3a1',transparent:true,opacity:.28});
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(11.3,11.8,.3,96),darkStone);platform.position.y=-2.48;architecture.add(platform);
  for(const radius of [7.9,10.9]){const line=new THREE.Mesh(new THREE.TorusGeometry(radius,.015,8,160),accent);line.rotation.x=Math.PI/2;line.position.y=-2.31;architecture.add(line);}
  for(let i=0;i<18;i++){
    const angle=i*Math.PI*2/18, radius=14.5;
    const column=new THREE.Mesh(new THREE.BoxGeometry(.32,6,.38),stone);
    column.position.set(Math.sin(angle)*radius,.55,Math.cos(angle)*radius);column.rotation.y=angle;architecture.add(column);
    const glint=new THREE.Mesh(new THREE.BoxGeometry(.025,4.5,.41),accent);glint.position.set(column.position.x,.5,column.position.z);glint.rotation.y=angle;architecture.add(glint);
  }
  scene.add(architecture);
  const ringMat=new THREE.MeshStandardMaterial({color:'#bbd8c8',metalness:.65,roughness:.24});
  const copper=new THREE.MeshStandardMaterial({color:'#d68b5d',metalness:.6,roughness:.3});
  const pale=new THREE.MeshStandardMaterial({color:'#dde8d8',metalness:.35,roughness:.3,side:THREE.DoubleSide});
  const objects=[];
  const first=new THREE.Group();for(let i=0;i<3;i++){let mesh=new THREE.Mesh(new THREE.TorusGeometry(1.45+i*.22,.034,12,100),ringMat);mesh.rotation.x=i*.52;mesh.rotation.y=i*.64;first.add(mesh);}first.position.set(-4,0,0);scene.add(first);objects.push(first);
  const second=new THREE.Group();second.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.05,1),copper));const cage=new THREE.Mesh(new THREE.IcosahedronGeometry(1.75,1),new THREE.MeshBasicMaterial({color:'#daab80',wireframe:true,transparent:true,opacity:.32}));second.add(cage);second.position.set(0,0,-2);scene.add(second);objects.push(second);
  const third=new THREE.Group();for(let i=0;i<11;i++){let blade=new THREE.Mesh(new THREE.PlaneGeometry(.12,3.2),pale);blade.rotation.z=(i-5)*.13;blade.position.x=(i-5)*.19;blade.position.z=Math.abs(i-5)*-.08;third.add(blade);}third.rotation.y=-.35;third.position.set(4,0,0);scene.add(third);objects.push(third);
  objects.forEach((o,i)=>{
    const pedestal=new THREE.Group();pedestal.position.set(o.position.x,-2.3,o.position.z);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(1.65,1.8,.19,64),stone);pedestal.add(base);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.018,8,80),accent);ring.rotation.x=Math.PI/2;ring.position.y=.11;pedestal.add(ring);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.06,.14,.5,16),stone);stem.position.y=.3;pedestal.add(stem);
    scene.add(pedestal);
  });
  const starGeo=new THREE.BufferGeometry();const pts=[];for(let i=0;i<300;i++)pts.push((Math.sin(i*77.31)*.5+.5)*45-22,(Math.sin(i*19.78)*.5+.5)*18-2,(Math.sin(i*45.17)*.5+.5)*40-22);starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:'#a8cabc',size:.035,transparent:true,opacity:.6})));
  const names=['环：层层旋转的轨迹，围出一处空心。','核：一个温暖的核心被几何网格包围。','羽：薄片聚合成一片缓慢舒展的羽翼。'];
  const aim=new THREE.Vector3(0,0,-.7),targetAim=aim.clone(),targetPos=camera.position.clone();let dragging=false,lastX=0,frame=0,clock=0,prev=0;
  function choose(n){stage.classList.toggle('is-detail',n!=='home');actions.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.place===n)));if(n==='home'){targetPos.set(0,1,14);targetAim.set(0,0,-.7);caption.textContent='三件结构静静漂浮在你面前。';}else{let o=objects[Number(n)];targetPos.set(o.position.x,1,o.position.z+6);targetAim.copy(o.position);caption.textContent=names[Number(n)];}if(reduced.matches){camera.position.copy(targetPos);aim.copy(targetAim);paint();}}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(reduced.matches)paint();}
  function paint(){camera.lookAt(aim);renderer.render(scene,camera);}
  function loop(ms){const dt=prev?Math.min((ms-prev)/1000,.05):0;clock+=dt;prev=ms;const response=1-Math.exp(-3.7*dt);camera.position.lerp(targetPos,response);aim.lerp(targetAim,response);objects.forEach((o,i)=>{o.rotation.y+=dt*.12*(i===1?-1:1);o.position.y=Math.sin(clock*.55+i)*.12;});paint();frame=requestAnimationFrame(loop);}
  function motion(){cancelAnimationFrame(frame);prev=0;if(reduced.matches){camera.position.copy(targetPos);aim.copy(targetAim);paint();}else frame=requestAnimationFrame(loop);}
  function down(e){dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);}
  function move(e){if(!dragging)return;targetAim.x=THREE.MathUtils.clamp(targetAim.x-(e.clientX-lastX)*.012,-8,8);lastX=e.clientX;if(reduced.matches){aim.copy(targetAim);paint();}}
  function up(){dragging=false;}
  function key(e){if(e.target instanceof HTMLButtonElement)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();targetAim.x=THREE.MathUtils.clamp(targetAim.x+(e.key==='ArrowLeft'?-.6:.6),-8,8);if(reduced.matches){aim.copy(targetAim);paint();}}}
  const actions=[...root.querySelectorAll('[data-place]')];actions.forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.place==='home'));b.addEventListener('click',()=>choose(b.dataset.place));});
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);renderer.domElement.addEventListener('lostpointercapture',up);window.addEventListener('resize',resize);window.addEventListener('keydown',key);reduced.addEventListener('change',motion);resize();motion();
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('keydown',key);reduced.removeEventListener('change',motion);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});renderer.dispose();};
}
