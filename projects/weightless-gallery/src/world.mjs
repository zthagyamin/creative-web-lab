import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {WORKS} from './data.mjs';
function mesh(g,m,parent,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function noiseTexture(){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),data=ctx.createImageData(512,512);let seed=12491;for(let i=0;i<data.data.length;i+=4){seed=(1664525*seed+1013904223)>>>0;const v=145+((seed>>>20)%100);data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255;}ctx.putImageData(data,0,0);const texture=new T.CanvasTexture(c);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(4,4);return texture;}
function label(text,sub){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.clearRect(0,0,1024,256);ctx.fillStyle='#4f5b48';ctx.font='400 70px "Microsoft YaHei"';ctx.fillText(text,20,98);ctx.font='22px Arial';ctx.fillText(sub,24,157);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const plane=new T.Mesh(new T.PlaneGeometry(4.6,1.15),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));plane.rotation.x=-Math.PI/2;return plane;}
// Layered mineral bands and fine grain stay at a consistent scale on every cut.
function mineralTexture(){
 const size=512,c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d'),data=ctx.createImageData(size,size);let seed=8309;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  seed=(1664525*seed+1013904223)>>>0;
  const strata=Math.sin(x*.044+y*.062+Math.sin(y*.018)*2.4)+Math.sin(x*.13-y*.025)*.28;
  const vein=Math.pow(Math.max(0,Math.sin(x*.018+y*.027+Math.sin(x*.013)*1.7)),18);
  const v=172+strata*5+vein*8+((seed>>>22)-512)*.012,k=(y*size+x)*4;
  data.data[k]=v*.98;data.data[k+1]=v;data.data[k+2]=v*.95;data.data[k+3]=255;
 }
 ctx.putImageData(data,0,0);const texture=new T.CanvasTexture(c);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(.8,.8);return texture;
}
function stone(parent,texture){
 const group=new T.Group();parent.add(group);group.position.y=4.8;group.rotation.y=-.24;
 const colorMap=texture.clone();colorMap.colorSpace=T.SRGBColorSpace;colorMap.needsUpdate=true;
 const material=new T.MeshStandardMaterial({color:'#8a8c80',roughness:.92,bumpMap:texture,bumpScale:.009,map:colorMap});
 const pieces=[];for(let i=0;i<11;i++){
  const a=i/11*Math.PI*2+.033,b=(i+1)/11*Math.PI*2-.033,mid=(a+b)/2;
  const ro=3.1+(i%3)*.08,ri=1.92+(i%2)*.06;
  const shape=new T.Shape();shape.absarc(0,0,ro,a,b,false);shape.lineTo(ri*Math.cos(b),ri*Math.sin(b));shape.absarc(0,0,ri,b,a,true);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:1.12+(i%3)*.13,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:.085,bevelThickness:.065,curveSegments:5});g.translate(0,0,-.65);
  const p=mesh(g,material,group);p.rotation.x=Math.sin(i*4)*.035;p.rotation.y=Math.cos(i*3)*.045;pieces.push({p,mid,base:p.rotation.clone()});
 }
 return {group,update(time,response){group.position.y=4.8+Math.sin(time*.42)*.11;const open=1-Math.pow(1-response,1.65);for(let i=0;i<pieces.length;i++){const {p,mid,base}=pieces[i],spread=.04+open*.76;p.position.set(Math.cos(mid)*spread,Math.sin(mid)*spread,Math.sin(time*.5+i)*.055+open*Math.sin(i*2.7)*.35);p.rotation.x=base.x+Math.sin(time*.35+i)*.018+open*Math.sin(i)*.06;p.rotation.z=open*Math.sin(i*2)*.045;}}};
}
class FoldCurve extends T.Curve{getPoint(t,target=new T.Vector3()){const a=t*2*Math.PI;return target.set(2.5*Math.sin(a)+.8*Math.sin(2*a),2.5*Math.cos(a)-.8*Math.cos(2*a),1.35*Math.sin(3*a));}}
function ribbon(parent){
 const group=new T.Group();parent.add(group);group.position.y=4.9;group.rotation.z=.24;group.rotation.y=.24;
 const s=new T.Shape(),w=.58,h=.08,r=.04;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
 const rawGeometry=new T.ExtrudeGeometry(s,{steps:300,bevelEnabled:false,extrudePath:new FoldCurve(),curveSegments:3});rawGeometry.deleteAttribute('normal');const geometry=mergeVertices(rawGeometry);geometry.computeVertexNormals();rawGeometry.dispose();
 const m=new T.MeshPhysicalMaterial({color:'#c3c9c4',metalness:1,roughness:.25,anisotropy:.6,anisotropyRotation:.4,clearcoat:.55,clearcoatRoughness:.18});mesh(geometry,m,group);
 const edge=new T.MeshPhysicalMaterial({color:'#d8e0df',metalness:1,roughness:.12});
 const thin=mesh(new T.TubeGeometry(new FoldCurve(),280,.026,6,true),edge,group);thin.scale.set(1.01,1.01,1.01);
 return {group,update(time,response){group.rotation.y=.24+Math.sin(time*.13)*.12+response*.3;group.position.y=4.9+Math.sin(time*.44+2)*.1;}};
}
function membrane(parent){
 const group=new T.Group();group.position.y=4.8;parent.add(group);const surfaces=[];
 for(let i=0;i<3;i++){
  const g=new T.SphereGeometry(2.95,72,44,.18,Math.PI*1.6,.2,Math.PI*.83);
  const a=g.attributes.position,base=new Float32Array(a.array);
  const mat=new T.MeshPhysicalMaterial({color:i===1?'#dc765b':'#cc5c40',roughness:.55,metalness:0,side:T.DoubleSide,sheen:1,sheenRoughness:.7,sheenColor:new T.Color('#f0c2a0'),clearcoat:.12});
  const m=mesh(g,mat,group);m.rotation.set(.25+i*.5,i*2.09,.28);m.scale.set(1,.85,.5);surfaces.push({m,g,a,base,i});
 }
 let previousTime=NaN,previousResponse=NaN,normalTime=NaN,normalResponse=NaN;
 return {group,update(time,response){
  if(time===previousTime&&response===previousResponse)return;
  previousTime=time;previousResponse=response;
  const refreshNormals=!Number.isFinite(normalTime)||Math.abs(time-normalTime)>1/30||Math.abs(response-normalResponse)>.025;
  for(const {m,g,a,base,i} of surfaces){for(let j=0;j<a.count;j++){const x=base[j*3],y=base[j*3+1],z=base[j*3+2];const edge=.55+.45*Math.min(1,Math.abs(y)/2.4);const wave=Math.sin(y*2.8+x*.6-time*.8+i)*(.10+response*.24)*edge;a.setXYZ(j,x*(1+.035*Math.sin(time*.7+i)),y+wave*.65,z+wave+Math.sin(x*3.1+time*.45)*.055);}a.needsUpdate=true;if(refreshNormals)g.computeVertexNormals();m.rotation.z=.28+Math.sin(time*.4+i)*.045;}
  if(refreshNormals){normalTime=time;normalResponse=response;}
  group.position.y=4.8+Math.sin(time*.35)*.1;
 }};
}
export function createWorld(renderer,{single=false}={}){
 const scene=new T.Scene();scene.background=new T.Color('#e5e5df');scene.fog=new T.FogExp2('#e5e5df',.008);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.66;room.dispose();pmrem.dispose();
 const ambient=new T.HemisphereLight('#e6ece4','#626959',.88);scene.add(ambient);
 const sun=new T.DirectionalLight('#fff2d9',3.1);sun.position.set(-24,31,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-42,right:42,top:35,bottom:-35,near:1,far:110});sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
 const fill=new T.DirectionalLight('#d7e3ec',.85);fill.position.set(25,12,-20);scene.add(fill);
 const texture=noiseTexture(),mineral=mineralTexture();
 const floorMat=new T.MeshStandardMaterial({color:'#a6ada4',roughness:.98,bumpMap:texture,bumpScale:.025});
 // The lower datum receives cast shadows; the visitor and all display islands float above it.
 const ground=mesh(new T.PlaneGeometry(500,500),floorMat,scene,0,-8.5,0);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 const concrete=new T.MeshStandardMaterial({color:'#d5d6ce',roughness:.9,bumpMap:texture,bumpScale:.024});
 const edgeMat=new T.MeshStandardMaterial({color:'#858f80',roughness:.83});
 const underside=new T.MeshStandardMaterial({color:'#697565',roughness:.86,metalness:.12});
 const railMat=new T.MeshStandardMaterial({color:'#b6b49a',roughness:.48,metalness:.65});
 const wallShape=new T.Shape();wallShape.absarc(0,0,40,.13,Math.PI*.94);wallShape.absarc(0,0,39.5,Math.PI*.94,.13,true);wallShape.closePath();
 const wall=mesh(new T.ExtrudeGeometry(wallShape,{depth:15,bevelEnabled:false,curveSegments:72}),new T.MeshStandardMaterial({color:'#d1d6cb',roughness:1}),scene,1,-8.5,-12);wall.rotation.x=-Math.PI/2;
 // Sparse architectural fins reveal the height between the islands and the lower floor.
 for(const [x,z,angle] of [[-29,-17,.3],[28,-20,-.35],[-31,9,.16],[30,12,-.2]]){
  const fin=mesh(new T.BoxGeometry(.52,12,4.5),concrete,scene,x,-2.5,z);fin.rotation.y=angle;
  const cap=mesh(new T.BoxGeometry(1.6,.22,5.1),edgeMat,scene,x,3.61,z);cap.rotation.y=angle;
 }
 for(const [x,z,len] of [[-24,-25,16],[22,-29,13],[-31,8,10]]){
  const slab=mesh(new T.BoxGeometry(len,.38,2.3),concrete,scene,x,12.5,z);slab.rotation.y=.27;
  for(const side of [-1,1]){const cable=mesh(new T.CylinderGeometry(.022,.022,13,6),railMat,scene,x+side*(len*.37),19.2,z-side*.3);cable.castShadow=false;}
 }
 const active=single?WORKS.slice(0,1):WORKS,arts=[];
 for(let i=0;i<active.length;i++){
  const w=active[i],anchor=new T.Group();anchor.position.set(...w.pos);scene.add(anchor);
  mesh(new T.CylinderGeometry(7,7.1,.42,96),concrete,anchor,0,.04,0);
  mesh(new T.CylinderGeometry(6.86,6.15,.72,80),underside,anchor,0,-.53,0);
  mesh(new T.CylinderGeometry(5.65,5.65,.14,80),railMat,anchor,0,-.99,0);
  mesh(new T.CylinderGeometry(5.5,4.9,.3,80),underside,anchor,0,-1.22,0);
  // Recessed undercroft ribs remain discrete, rather than filling the void with a new floor.
  const ribs=new T.InstancedMesh(new T.BoxGeometry(.12,.9,4.7),edgeMat,6),ribPose=new T.Object3D();
  ribs.castShadow=true;ribs.receiveShadow=true;anchor.add(ribs);
  for(let k=0;k<6;k++){const angle=k*Math.PI/3;ribPose.position.set(Math.sin(angle)*2.45,-1.18,Math.cos(angle)*2.45);ribPose.rotation.y=angle;ribPose.updateMatrix();ribs.setMatrixAt(k,ribPose.matrix);}
  ribs.instanceMatrix.needsUpdate=true;
  mesh(new T.CylinderGeometry(5.2,5.24,.14,96),edgeMat,anchor,0,.32,0);
  mesh(new T.CylinderGeometry(5.13,5.13,.12,96),concrete,anchor,0,.44,0);
  const inset=new T.Mesh(new T.RingGeometry(6.72,6.745,96),new T.MeshBasicMaterial({color:'#888f7b',side:T.DoubleSide}));inset.rotation.x=-Math.PI/2;inset.position.y=.26;anchor.add(inset);
  const plaque=label(w.n+'  '+w.name,w.en.toUpperCase());plaque.position.set(-2.25,.265,5.38);anchor.add(plaque);
  const art=i===0?stone(anchor,mineral):i===1?ribbon(anchor):membrane(anchor);art.id=w.id;art.anchor=anchor;arts.push(art);
  const pick=mesh(new T.SphereGeometry(3.8,12,8),new T.MeshBasicMaterial({visible:false}),anchor,0,4.8,0);pick.userData.id=w.id;art.pick=pick;
  const beacon=mesh(new T.CylinderGeometry(.045,.045,1,10),new T.MeshStandardMaterial({color:'#ad4a29',roughness:.4}),anchor,5.8,.9,2.2);
  const beaconTip=mesh(new T.SphereGeometry(.11,12,8),new T.MeshBasicMaterial({color:'#ac4c27'}),anchor,5.8,1.46,2.2);art.beacon=beaconTip;
  const signalMat=new T.MeshStandardMaterial({color:'#a59b74',metalness:.5,roughness:.4,emissive:'#bf986b',emissiveIntensity:.12});
  const signal=new T.Mesh(new T.RingGeometry(6.79,6.86,96,1,Math.PI*.1,Math.PI*1.65),signalMat);signal.rotation.x=-Math.PI/2;signal.position.y=.266;anchor.add(signal);
  const responseMat=new T.MeshBasicMaterial({color:i===2?'#be7955':'#a2a68c',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const responseRing=new T.Mesh(new T.RingGeometry(4.35,4.39,96),responseMat);responseRing.rotation.x=-Math.PI/2;responseRing.position.y=.508;anchor.add(responseRing);
  const light=new T.SpotLight(i===2?'#ffd6ad':'#fff4df',0,24,.8,.85,2);light.position.set(-4,8,4);light.target.position.set(0,4.8,0);anchor.add(light,light.target);
  const underlight=new T.PointLight('#c6ccb4',10,12,2);underlight.position.set(0,-2.2,0);anchor.add(underlight);
  art.spatial={signal,responseRing,light,underlight,near:0};
 }
 // Narrow suspended links connect the curatorial islands, with air visible on both sides.
 for(let j=0;j<active.length-1;j++){
  const a=new T.Vector3(...active[j].pos),b=new T.Vector3(...active[j+1].pos),dir=b.clone().sub(a).normalize();
  const start=a.addScaledVector(dir,6.9),end=b.addScaledVector(dir,-6.9),mid=start.clone().lerp(end,.5);mid.z+=1.7;
  start.y=end.y=mid.y=-.5;
  const curve=new T.QuadraticBezierCurve3(start,mid,end);
  const link=mesh(new T.TubeGeometry(curve,36,.3,4,false),concrete,scene);
  // The tube is flattened around its centre line by geometry, so its elevation is retained.
  const p=link.geometry.attributes.position;for(let k=0;k<p.count;k++)p.setY(k,-.5+(p.getY(k)+.5)*.28);p.needsUpdate=true;link.geometry.computeVertexNormals();
  const seam=mesh(new T.TubeGeometry(curve,36,.025,5,false),railMat,scene,0,.1,0);seam.castShadow=false;
 }
 const observer=new T.Group();scene.add(observer);
 const rig=new T.Group();observer.add(rig);
 const shell=mesh(new T.SphereGeometry(.52,40,24),new T.MeshPhysicalMaterial({color:'#a74c2a',roughness:.29,metalness:.72,clearcoat:.4}),rig);
 const band=mesh(new T.TorusGeometry(.53,.025,8,64),new T.MeshStandardMaterial({color:'#e9b98b',metalness:.9,roughness:.25}),rig);band.rotation.x=Math.PI/2;
 const lens=mesh(new T.SphereGeometry(.15,24,16),new T.MeshStandardMaterial({color:'#26372f',roughness:.12,metalness:.9}),rig,0,0,-.47);lens.scale.z=.4;
 const rim=mesh(new T.TorusGeometry(.159,.018,8,32),railMat,rig,0,0,-.49);rim.castShadow=false;
 const thrustMat=new T.MeshStandardMaterial({color:'#dfb07c',emissive:'#c27b38',emissiveIntensity:.15,roughness:.55});
 const thrusters=[];for(let k=0;k<3;k++){const a=k*Math.PI*2/3;mesh(new T.CylinderGeometry(.085,.1,.12,12),underside,rig,Math.sin(a)*.29,-.43,Math.cos(a)*.29);const jet=mesh(new T.ConeGeometry(.055,.22,10),thrustMat,rig,Math.sin(a)*.29,-.57,Math.cos(a)*.29);jet.rotation.z=Math.PI;jet.castShadow=false;jet.receiveShadow=false;thrusters.push(jet);}
 const halo=new T.Mesh(new T.RingGeometry(.6,.62,64),new T.MeshBasicMaterial({color:'#a85b36',transparent:true,opacity:.35,side:T.DoubleSide}));halo.rotation.x=-Math.PI/2;halo.position.y=-.78;observer.add(halo);
 const direction=new T.Mesh(new T.ConeGeometry(.085,.24,3),new T.MeshBasicMaterial({color:'#9d5938'}));direction.rotation.x=-Math.PI/2;direction.position.set(0,-.78,-.72);observer.add(direction);direction.castShadow=false;
 return {scene,observer,arts,environment:env,update(time,responses,position,speed,actionTimes={},meta={}){
  const dt=Number.isFinite(meta.dt)?Math.max(0,Math.min(meta.dt,.1)):1/60,blend=1-Math.exp(-dt*9);
  const yaw=Number.isFinite(meta.yaw)?meta.yaw:observer.rotation.y,vx=meta.velocity?.x||0,vz=meta.velocity?.z||0;
  const localX=Math.cos(yaw)*vx-Math.sin(yaw)*vz,localZ=Math.sin(yaw)*vx+Math.cos(yaw)*vz;
  rig.rotation.x+=(-localZ*.025-rig.rotation.x)*blend;rig.rotation.z+=(-localX*.03-rig.rotation.z)*blend;
  shell.rotation.z=Math.sin(time)*.012;
  observer.position.set(position.x,1.3+Math.sin(time*1.4)*.07,position.z);
  const effort=Math.min(1,Math.max(0,speed)/7.2);thrustMat.emissiveIntensity=.12+effort*.8;
  for(const jet of thrusters){jet.scale.y=.4+effort*.9;jet.position.y=-.47-.11*jet.scale.y;}
  halo.material.opacity=.16+effort*.2;halo.scale.setScalar(1+effort*.12);
  for(const art of arts){
   const response=responses[art.id]||0;art.update(time+(actionTimes[art.id]||0),response);
   const s=art.spatial,distance=Math.hypot(position.x-art.anchor.position.x,position.z-art.anchor.position.z);
   const vicinity=Math.max(0,Math.min(1,(12-distance)/7));
   const indicated=[meta.nearId,meta.hoverId,meta.focusId,meta.drivenId].includes(art.id)?1:0;
   s.near+=(Math.max(vicinity,indicated)-s.near)*blend;
   s.signal.material.emissiveIntensity=.08+s.near*.55+response*.65;
   s.responseRing.visible=response>.002;s.responseRing.material.opacity=response*.5;s.responseRing.scale.setScalar(1+response*.14);
   s.underlight.intensity=10+s.near*10+response*14;
   s.light.intensity=16+s.near*25+response*(art.id==='fold'?110:45);
   art.beacon.scale.setScalar(1+s.near*.35+response*.3);
   if(art.id==='fold'){const sweep=response*1.65;s.light.position.set(-5*Math.cos(sweep),7.8,5*Math.sin(sweep)+2);}
   if(art.id==='breath')s.responseRing.scale.setScalar(1+response*.08+Math.sin(time*.8)*response*.04);
  }
 }}
}
