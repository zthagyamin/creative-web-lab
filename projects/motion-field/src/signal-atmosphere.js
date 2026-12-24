import * as THREE from 'three';

const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.0,a=.5;for(int i=0;i<4;i++){v+=a*noise2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
`;

export function createSignalAtmosphere(scene) {
  const uniforms = { uTime:{value:0}, uEnergy:{value:0}, uPulse:{value:0}, uAge:{value:0} };
  const veilMaterial = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 vUv;uniform float uTime,uEnergy,uPulse,uAge;${noise}
    void main(){
      vec2 p=(vUv-.5)*vec2(4.8,3.0);float t=uTime*.045;
      vec2 flow=vec2(fbm(p+vec2(t,0.0)),fbm(p+vec2(5.0,-t)));
      float cloud=fbm(p*1.8+flow*1.6+vec2(t*.5,-t*.35));
      float filament=pow(1.0-abs(sin(p.x*1.5+flow.y*3.0+p.y*.6)),7.0);
      float distance=length((vUv-vec2(.53,.5))*vec2(1.5,1.0));
      float wave=exp(-pow((distance-uAge*.19)*14.0,2.0))*uPulse;
      float edges=smoothstep(0.0,.2,vUv.x)*(1.0-smoothstep(.8,1.0,vUv.x))*smoothstep(0.0,.2,vUv.y)*(1.0-smoothstep(.8,1.0,vUv.y));
      vec3 color=mix(vec3(.09,.13,.32),vec3(.35,.23,.62),cloud);
      color+=vec3(.36,.41,.68)*wave+vec3(.14,.12,.25)*filament*uEnergy;
      float alpha=(max(0.0,cloud-.28)*.48+filament*.035+wave*.22)*edges;
      gl_FragColor=vec4(color,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(34,22),veilMaterial); veil.position.set(1,0,-7);scene.add(veil);

  const positions=[],seeds=[],sizes=[];
  for(let i=0;i<1800;i++){
    const seed=Math.sin(i*83.177)*43758.5453;
    positions.push(Math.sin(i*37.91)*11,Math.sin(i*13.37)*6,Math.sin(i*71.13)*9-2);
    seeds.push(seed-Math.floor(seed));sizes.push(.7+(i%7)*.18);
  }
  const dustGeometry=new THREE.BufferGeometry();
  dustGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  dustGeometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));
  dustGeometry.setAttribute('aSize',new THREE.Float32BufferAttribute(sizes,1));
  const dustMaterial=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float aSeed,aSize;uniform float uTime,uEnergy,uPulse,uAge;varying float vLight;
    void main(){vec3 p=position;
      float speed=.07+aSeed*.08;
      p.y=mod(p.y+6.0+uTime*speed,12.0)-6.0;
      p.x+=sin(uTime*.14+p.y*.35+aSeed*6.28)*(.3+uEnergy*.4);
      p.z+=cos(uTime*.09+aSeed*6.28)*.5;
      vec3 outward=p-vec3(1.35,0.,0.);float radius=length(outward);
      float wave=exp(-pow((radius-uAge*3.2)*.6,2.0))*uPulse;
      p+=normalize(outward+vec3(.001))*wave*1.15;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(aSize*(17.0+uEnergy*5.0)/max(1.0,-mv.z),.65,4.5);
      vLight=.28+aSeed*.3+wave*.7;
    }`,
    fragmentShader:`varying float vLight;void main(){float d=length(gl_PointCoord-.5);float alpha=exp(-d*d*20.0)*vLight;gl_FragColor=vec4(vec3(.68,.72,1.0),alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const dust=new THREE.Points(dustGeometry,dustMaterial);scene.add(dust);
  return { update(time,energy,pulse,age){uniforms.uTime.value=time;uniforms.uEnergy.value=energy;uniforms.uPulse.value=pulse;uniforms.uAge.value=age;} };
}

export function createSignalRibbons(parent) {
  const uniforms={uTime:{value:0},uEnergy:{value:0},uPulse:{value:0},uAge:{value:99}};
  const ribbons=new THREE.Group();
  for(let i=0;i<3;i++){
    const material=new THREE.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      vertexShader:`varying vec2 vUv;uniform float uTime,uEnergy,uPulse;
      void main(){vUv=uv;vec3 p=position;p.x+=sin(p.y*1.8+uTime*(.7+uEnergy))* (.08+uEnergy*.16);p.z+=cos(p.y*1.1+uTime*.6)*.10;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float uTime,uEnergy,uPulse;
      void main(){float edge=pow(1.-abs(vUv.x-.5)*2.,1.6);float end=smoothstep(0.,.18,vUv.y)*(1.-smoothstep(.82,1.,vUv.y));float travel=pow(.5+.5*sin(vUv.y*16.-uTime*(2.+uEnergy*5.)),4.);float a=edge*end*(.22+uEnergy*.50+travel*.28+uPulse*.2);gl_FragColor=vec4(mix(vec3(.43,.48,1.),vec3(.87,.78,1.),travel),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    const ribbon=new THREE.Mesh(new THREE.PlaneGeometry(.11+i*.035,7.5,1,64),material);
    ribbon.rotation.y=i*Math.PI/3;ribbons.add(ribbon);
  }
  const waveMaterial=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float uAge,uTime,uPulse;
    void main(){vec2 p=vUv-.5;float a=atan(p.y,p.x);float radius=length(p*vec2(1.,1.22));float waveRadius=.025+uAge*.145;float distortion=sin(a*7.+uTime*.5)*.005;float band=exp(-pow((radius-waveRadius+distortion)*100.,2.));float afterglow=exp(-pow((radius-waveRadius)*18.,2.))*.14;float brightness=(band+afterglow)*uPulse*.65;gl_FragColor=vec4(vec3(.62,.52,1.),brightness);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const wave=new THREE.Mesh(new THREE.PlaneGeometry(17,17),waveMaterial);wave.position.z=-.7;ribbons.add(wave);
  parent.add(ribbons);
  return { update(time,energy,pulse,age){uniforms.uTime.value=time;uniforms.uEnergy.value=energy;uniforms.uPulse.value=pulse;uniforms.uAge.value=age;ribbons.scale.x=1+energy*.45;} };
}
