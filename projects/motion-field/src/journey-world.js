import * as THREE from 'three';

function arcGeometry(inner, outer, angle, depth) {
  const shape=new THREE.Shape();
  shape.absarc(0,0,outer,0,angle,false);
  shape.lineTo(Math.cos(angle)*inner,Math.sin(angle)*inner);
  shape.absarc(0,0,inner,angle,0,true);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:3,curveSegments:28});
  geometry.translate(0,0,-depth/2);return geometry;
}

export function createJourneyWorld(scene) {
  const silver=new THREE.MeshStandardMaterial({color:'#aab6cf',metalness:.88,roughness:.24});
  const graphite=new THREE.MeshStandardMaterial({color:'#12182d',metalness:.75,roughness:.31});
  const violet=new THREE.MeshStandardMaterial({color:'#766cbd',metalness:.72,roughness:.29});
  const light=new THREE.MeshStandardMaterial({color:'#b8d0ff',emissive:'#98b4ff',emissiveIntensity:1.45,metalness:.1,roughness:.4});
  const tunnelLight=new THREE.MeshStandardMaterial({color:'#7e8cb7',emissive:'#4b5c9e',emissiveIntensity:.65,metalness:.2,roughness:.4});
  const dimLight=new THREE.MeshBasicMaterial({color:'#737bcd',transparent:true,opacity:.3});
  const gateway=new THREE.Group();gateway.position.z=-10;scene.add(gateway);
  const sectorGeometry=arcGeometry(5.0,6.35,Math.PI*.28,.7);
  const edgeGeometry=arcGeometry(4.93,4.99,Math.PI*.28,.10);
  const petals=[];
  for(let i=0;i<6;i++){
    const part=new THREE.Group();part.rotation.z=i*Math.PI/3;
    part.add(new THREE.Mesh(sectorGeometry,i%3===0?violet:silver));
    const edge=new THREE.Mesh(edgeGeometry,light);edge.position.z=.42;part.add(edge);
    const finGeometry=new THREE.BoxGeometry(.06,.65,.22);
    for(let j=0;j<9;j++){
      const angle=.04+j*.094;
      const fin=new THREE.Mesh(finGeometry,graphite);fin.position.set(Math.cos(angle)*5.72,Math.sin(angle)*5.72,.5);fin.rotation.z=angle-Math.PI/2;part.add(fin);
    }
    part.userData.angle=i*Math.PI/3+.44;gateway.add(part);petals.push(part);
  }

  const tunnel=new THREE.Group();scene.add(tunnel);
  const ribGeometry=new THREE.BoxGeometry(.18,3.7,.48);
  const ribs=new THREE.InstancedMesh(ribGeometry,graphite,18*6);
  const tickGeometry=new THREE.BoxGeometry(.045,2.8,.06);
  const ticks=new THREE.InstancedMesh(tickGeometry,tunnelLight,18*6);
  const transform=new THREE.Object3D();
  let instance=0;
  for(let n=0;n<18;n++){
    const z=-18-n*4.3+Math.sin(n*.7)*.6,twist=n*.105,radius=5.9+Math.sin(n*.55)*.45;
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3+twist;
      transform.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,z);
      transform.rotation.set(0,0,angle);transform.updateMatrix();ribs.setMatrixAt(instance,transform.matrix);
      transform.position.set(Math.cos(angle)*(radius-.16),Math.sin(angle)*(radius-.16),z+.3);transform.updateMatrix();ticks.setMatrixAt(instance,transform.matrix);instance++;
    }
    const points=[];
    for(let i=0;i<=6;i++){const a=i*Math.PI/3+twist;points.push(new THREE.Vector3(Math.cos(a)*6.15,Math.sin(a)*6.15,z));}
    const outline=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:n%3===0?'#a998ec':'#4f659c',transparent:true,opacity:.22}));tunnel.add(outline);
  }
  tunnel.add(ribs,ticks);
  // A single thread binds the approach, passage and arrival to the same route.
  const threadCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(1.4,-1.6,10),new THREE.Vector3(0,-1.1,-8),new THREE.Vector3(.7,-1.2,-40),new THREE.Vector3(-.3,-1.0,-75),new THREE.Vector3(0,-.9,-128)]);
  const thread=new THREE.Mesh(new THREE.TubeGeometry(threadCurve,180,.018,5,false),light);scene.add(thread);

  const ship=new THREE.Group();ship.scale.setScalar(1.25);scene.add(ship);
  const hullShape=new THREE.Shape();hullShape.moveTo(0,1.30);hullShape.lineTo(.62,-.5);hullShape.lineTo(.26,-.98);hullShape.lineTo(-.26,-.98);hullShape.lineTo(-.62,-.5);hullShape.closePath();
  const hullGeometry=new THREE.ExtrudeGeometry(hullShape,{depth:.2,bevelEnabled:true,bevelSize:.11,bevelThickness:.1,bevelSegments:3});
  hullGeometry.rotateX(-Math.PI/2);
  const hull=new THREE.Mesh(hullGeometry,silver);ship.add(hull);
  const glass=new THREE.Mesh(new THREE.OctahedronGeometry(.42,1),new THREE.MeshPhysicalMaterial({color:'#141b3d',metalness:.65,roughness:.1,clearcoat:1}));
  glass.scale.set(.72,.3,1.25);glass.position.set(0,.25,-.24);ship.add(glass);
  const wingGeometry=new THREE.BoxGeometry(.12,.065,1.16);
  for(const side of [-1,1]){
    const wing=new THREE.Mesh(wingGeometry,graphite);wing.position.set(side*.62,.04,.05);wing.rotation.y=side*.24;ship.add(wing);
    const seam=new THREE.Mesh(new THREE.BoxGeometry(.025,.045,.78),light);seam.position.set(side*.63,.09,.11);seam.rotation.y=side*.24;ship.add(seam);
  }
  const engine=new THREE.Group();
  for(const side of [-1,1]){
    const casing=new THREE.Mesh(new THREE.BoxGeometry(.23,.16,.38),graphite);casing.position.set(side*.23,.04,.84);engine.add(casing);
    const slot=new THREE.Mesh(new THREE.BoxGeometry(.12,.055,.025),light);slot.position.set(side*.23,.04,1.04);engine.add(slot);
  }
  ship.add(engine);
  const spine=new THREE.Mesh(new THREE.BoxGeometry(.075,.24,.7),graphite);spine.position.set(0,.22,.2);ship.add(spine);
  const shipLamp=new THREE.PointLight('#a9beff',4,4);shipLamp.position.set(0,.3,.4);ship.add(shipLamp);

  const destination=new THREE.Group();destination.position.set(0,0,-128);scene.add(destination);
  const shardShape=new THREE.Shape();shardShape.moveTo(-.3,-2);shardShape.lineTo(.35,-1.1);shardShape.lineTo(.47,1.6);shardShape.lineTo(-.06,3.2);shardShape.lineTo(-.5,1);shardShape.closePath();
  const shardGeometry=new THREE.ExtrudeGeometry(shardShape,{depth:.3,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2});
  const shards=[];
  for(let i=0;i<44;i++){
    const a=i*.43,r=2.6+i*.25;
    const shard=new THREE.Mesh(shardGeometry,i%3===0?violet:i%3===1?silver:graphite);
    shard.position.set(Math.cos(a)*r,Math.sin(a)*r*.65,Math.sin(i*5.19)*5.5);
    shard.rotation.set(.15*Math.sin(i),a*.2,(i%2?1:-1)*.15);
    const scale=.5+(i%7)*.16;shard.scale.set(scale,scale,scale);shard.userData.baseY=shard.position.y;destination.add(shard);shards.push(shard);
  }
  const seed=new THREE.Mesh(new THREE.OctahedronGeometry(1.5,0),light);seed.scale.set(.58,1.8,.58);destination.add(seed);

  const stars=[];
  for(let i=0;i<1700;i++)stars.push(Math.sin(i*78.233)*36,Math.sin(i*27.491)*26,-160+(Math.sin(i*95.9)+1)*100);
  const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
  const starfield=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:'#aab9e6',size:.032,transparent:true,opacity:.65,depthWrite:false}));scene.add(starfield);
  const skyUniforms={uTime:{value:0}};
  const skyMaterial=new THREE.ShaderMaterial({uniforms:skyUniforms,depthWrite:false,toneMapped:false,side:THREE.BackSide,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;uniform float uTime;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=vUv*vec2(6.,4.);float a=n(p+n(p*1.7+uTime*.008)*1.5);float b=n(p*3.2+vec2(-uTime*.01,1.));float cloud=pow(a,2.)*.7+b*.12;vec3 c=mix(vec3(.002,.003,.012),vec3(.035,.021,.095),cloud);c+=vec3(.025,.035,.08)*exp(-length((vUv-vec2(.53,.55))*3.));gl_FragColor=vec4(c,1.);}`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(220,48,24),skyMaterial);sky.position.z=-60;scene.add(sky);
  return { ship, update(progress,time){
    const openness=THREE.MathUtils.smoothstep(progress,.16,.38);
    petals.forEach(part=>{const angle=part.userData.angle;part.position.set(Math.cos(angle)*openness*.65,Math.sin(angle)*openness*.65,0);});
    gateway.rotation.z=Math.sin(time*.08)*.035;
    engine.scale.z=.99+Math.sin(time*7)*.01;
    shards.forEach((shard,i)=>{shard.position.y=shard.userData.baseY+Math.sin(time*.25+i)*.13;});
    seed.rotation.y=time*.09;skyUniforms.uTime.value=time;
  }};
}
