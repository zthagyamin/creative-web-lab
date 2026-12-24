import { motion as reduced } from './motion.js';
import './field-v2.css';

export function mountField(root) {
  root.innerHTML=`<section class="gravity" aria-labelledby="gravity-title"><canvas class="gravity-canvas" aria-hidden="true"></canvas><div class="gravity-grain" aria-hidden="true"></div><div class="gravity-heading"><p class="gravity-kicker">A STUDY IN INVISIBLE FORCES <span>01 — 03</span></p><h1 id="gravity-title">引力<span>谱系</span></h1><p class="gravity-description">看不见的力量，让散落的轨迹<br>重新找到彼此。</p><div class="gravity-rule"></div><p class="gravity-instruction">拖动改变视角 <i>／</i> 用方向键微调</p></div><div class="gravity-measure" aria-hidden="true"><span>FIELD / 001</span><span>FORM IS NEVER STILL</span></div><div class="gravity-control"><div class="gravity-options"><span class="gravity-options-label">选择形态 <small>FORM</small></span><div class="gravity-buttons"><button data-form="0" aria-pressed="true"><span>01</span> 漂浮</button><button data-form="1" aria-pressed="false"><span>02</span> 交织</button><button data-form="2" aria-pressed="false"><span>03</span> 散逸</button></div></div><div class="gravity-state" aria-live="polite"><span>NOW OBSERVING</span><strong>漂浮 / DRIFT</strong></div><button class="gravity-reset" type="button">复位视角 <span>↗</span></button></div></section>`;
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const buttons=[...root.querySelectorAll('[data-form]')],status=root.querySelector('.gravity-state strong');
  let w=0,h=0,dpr=1,frame=0,previous=0,time=0,drag=null,form=0;
  const target={yaw:-.36,pitch:.25},view={...target};
  const modes=[{name:'漂浮 / DRIFT',speed:.15,warp:.17,flare:.16},{name:'交织 / ENTWINE',speed:.23,warp:.32,flare:.35},{name:'散逸 / DISPERSAL',speed:.10,warp:.48,flare:.62}];
  const shape={speed:modes[0].speed,warp:modes[0].warp,flare:modes[0].flare};
  const influence={angle:0,strength:0,target:0};
  const samples=Array.from({length:161},(_,i)=>{const a=i/160*Math.PI*2;return {a,c:Math.cos(a),s:Math.sin(a),s2:Math.sin(a*2),c2:Math.cos(a*2),s3:Math.sin(a*3),c3:Math.cos(a*3)};});
  let transform={cy:1,sy:0,cp:1,sp:0,scale:1,cx:0,cy2:0};
  const dust=Array.from({length:88},(_,i)=>({x:((i*73+31)%101)/101,y:((i*47+7)%103)/103,r:i%11===0?1.3:.55,a:.08+(i%5)*.035}));
  function resize(){if(drag)blur();w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(reduced.matches)draw();}
  function project(x,y,z){const t=transform;const xx=x*t.cy-z*t.sy,zz=x*t.sy+z*t.cy,yy=y*t.cp-zz*t.sp,depth=y*t.sp+zz*t.cp;const perspective=3.7/(3.7-depth*.35);return [t.cx+xx*t.scale*perspective,t.cy2+yy*t.scale*perspective,depth];}
  function draw(){
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#090911';ctx.fillRect(0,0,w,h);
    const centerX=w*(w<700?.52:.65),centerY=h*(w<700?.59:.52),radius=Math.min(w*.55,h*.46);
    const mist=ctx.createRadialGradient(centerX,centerY,radius*.03,centerX,centerY,radius*1.25);mist.addColorStop(0,'rgba(115,72,155,.20)');mist.addColorStop(.45,'rgba(69,48,111,.12)');mist.addColorStop(1,'rgba(9,9,17,0)');ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
    for(const p of dust){ctx.fillStyle=`rgba(223,216,245,${p.a})`;ctx.beginPath();ctx.arc(p.x*w,p.y*h,p.r,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle='rgba(188,178,222,.08)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(centerX-radius*1.18,centerY);ctx.lineTo(centerX+radius*1.18,centerY);ctx.moveTo(centerX,centerY-radius*1.15);ctx.lineTo(centerX,centerY+radius*1.15);ctx.stroke();
    transform={cy:Math.cos(view.yaw),sy:Math.sin(view.yaw),cp:Math.cos(view.pitch),sp:Math.sin(view.pitch),scale:Math.min(w*.37,h*.4),cx:centerX,cy2:centerY};
    const mode=shape;const paths=[];const localInfluence=samples.map(p=>Math.exp(-Math.pow(Math.sin((p.a-influence.angle)/2)*4,2))*influence.strength);
    for(let layer=0;layer<3;layer++)for(let line=0;line<24;line++){
      const points=[],u=line/23,phase=layer*2.13+u*1.6;const p3=phase+time*mode.speed,p2=phase+time*.12,s3=Math.sin(p3),c3=Math.cos(p3),s2=Math.sin(p2),c2=Math.cos(p2);let depth=0;
      for(let j=0;j<samples.length;j++){
        const sample=samples[j];const wave=(sample.s3*c3+sample.c3*s3)*mode.warp+localInfluence[j];
        const r=.78+u*.33+wave*.34;let x=sample.c*r,y=sample.s*r,z=(sample.s2*c2+sample.c2*s2)*(.12+mode.flare*.35);
        if(layer===1){const t=y;y=z*1.8;z=t*.8;}else if(layer===2){const t=x;x=z*1.75;z=t*.8;}
        const p=project(x,y,z);points.push(p);depth+=p[2];
      }
      paths.push({points,depth:depth/points.length,layer,line});
    }
    paths.sort((a,b)=>a.depth-b.depth);
    for(const path of paths){const alpha=.08+(path.depth+1.4)*.075+(path.line%8===0?.11:0);ctx.strokeStyle=path.layer===1?`rgba(198,160,236,${Math.max(.04,Math.min(.5,alpha))})`:`rgba(225,222,247,${Math.max(.04,Math.min(.42,alpha))})`;ctx.lineWidth=path.line%8===0?1.05:.55;ctx.beginPath();path.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();}
    const glow=ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,radius*.17);glow.addColorStop(0,'rgba(246,237,255,.9)');glow.addColorStop(.1,'rgba(219,174,255,.35)');glow.addColorStop(1,'rgba(135,92,197,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(centerX,centerY,radius*.17,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(247,242,255,.9)';ctx.beginPath();ctx.arc(centerX,centerY,1.6,0,Math.PI*2);ctx.fill();
  }
  function render(ms){const dt=previous?Math.min((ms-previous)/1000,.05):0;previous=ms;time+=dt;const a=1-Math.exp(-7*dt),soft=1-Math.exp(-2.8*dt);view.yaw+=(target.yaw-view.yaw)*a;view.pitch+=(target.pitch-view.pitch)*a;for(const prop of ['speed','warp','flare'])shape[prop]+=(modes[form][prop]-shape[prop])*soft;influence.strength+=(influence.target-influence.strength)*soft;draw();frame=requestAnimationFrame(render);}
  function paint({viewChanged=false,shapeChanged=false,influenceChanged=false}={}){if(!reduced.matches)return;if(viewChanged){view.yaw=target.yaw;view.pitch=target.pitch;}if(shapeChanged)for(const prop of ['speed','warp','flare'])shape[prop]=modes[form][prop];if(influenceChanged)influence.strength=influence.target;draw();}
  function motion(){cancelAnimationFrame(frame);previous=0;if(reduced.matches)draw();else frame=requestAnimationFrame(render);}
  function choose(i){form=i;buttons.forEach((b,index)=>b.setAttribute('aria-pressed',String(index===i)));status.textContent=modes[i].name;paint({shapeChanged:true});}
  function pointAngle(e){return Math.atan2(e.clientY-h*(w<700?.59:.52),e.clientX-w*(w<700?.52:.65));}
  function down(e){if(e.button!==0||drag||e.isPrimary===false)return;if(reduced.matches){target.yaw=view.yaw;target.pitch=view.pitch;}drag={id:e.pointerId,x:e.clientX,y:e.clientY};influence.angle=pointAngle(e);influence.target=.22;canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');paint({influenceChanged:true});}
  function move(e){if(!drag||e.pointerId!==drag.id)return;target.yaw+=(e.clientX-drag.x)*.008;target.pitch=Math.max(-1.1,Math.min(1.1,target.pitch+(e.clientY-drag.y)*.006));influence.angle=pointAngle(e);influence.target=.28;drag.x=e.clientX;drag.y=e.clientY;paint({viewChanged:true,influenceChanged:true});}
  function end(e){if(drag&&e.pointerId===drag.id){drag=null;influence.target=0;canvas.classList.remove('dragging');paint({influenceChanged:true});}}
  function blur(){if(!drag)return;const id=drag.id;drag=null;influence.target=0;canvas.classList.remove('dragging');if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);paint({influenceChanged:true});}
  function key(e){if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target.isContentEditable||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(reduced.matches){target.yaw=view.yaw;target.pitch=view.pitch;}target.yaw+=(e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0);target.pitch=Math.max(-1.1,Math.min(1.1,target.pitch+(e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0)));paint({viewChanged:true});}
  function reset(){target.yaw=-.36;target.pitch=.25;status.textContent=modes[form].name+' · 视角已复位';paint({viewChanged:true});}
  buttons.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));root.querySelector('.gravity-reset').addEventListener('click',reset);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);window.addEventListener('resize',resize);window.addEventListener('keydown',key);window.addEventListener('blur',blur);reduced.addEventListener('change',motion);resize();motion();
  return ()=>{blur();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('keydown',key);window.removeEventListener('blur',blur);reduced.removeEventListener('change',motion);};
}
