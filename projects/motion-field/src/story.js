import { motion as reduced } from './motion.js';
export function mountStory(root) {
  const chapters=[
    ['01 / THE QUIET','信号消失之后','有一束光，仍在向远处旅行。没有人知道它会在哪里停下。'],
    ['02 / THE DISTANCE','穿过寂静','距离并不总是空白。有时，它让微弱的事物慢慢浮现。'],
    ['03 / THE RETURN','抵达，并不是终点','当光落在另一处，一段新的故事才刚刚开始。'],
  ];
  root.innerHTML=`<canvas class="story-canvas" aria-hidden="true"></canvas><nav class="story-progress" aria-label="故事章节">${chapters.map((c,i)=>`<button aria-label="前往第 ${i+1} 章：${c[1]}" ${i===0?'aria-current="true"':''}></button>`).join('')}</nav><div class="story-sections">${chapters.map((c,i)=>`<section class="story-chapter" id="chapter-${i}"><div><small>${c[0]}</small><${i?'h2':'h1'}>${c[1]}</${i?'h2':'h1'}><p>${c[2]}</p>${i===2?'<a class="story-end" href="#">返回实验列表 ↖</a>':''}</div>${i===0?'<span class="story-hint">SCROLL TO FOLLOW THE LIGHT ↓</span>':''}</section>`).join('')}</div>`;
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'), sections=[...root.querySelectorAll('.story-chapter')],buttons=[...root.querySelectorAll('.story-progress button')];
  let w=0,h=0,frame=0,progress=0,shown=0,last=0,blend=1,currentGeometry=null,frozenGeometry=null,resumeFrom=null;
  const stars=Array.from({length:100},(_,i)=>({x:((i*73)%101)/101,y:((i*47)%97)/97,r:(i%9===0?1.4:.55),a:.2+(i%5)*.09}));
  function resize(){w=canvas.clientWidth;h=canvas.clientHeight;let d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);scroll();if(!reduced.matches)draw();}
  function geometry(p){return {x:.78-.08*p-.48*Math.sin(Math.PI*p),y:.55+.1*Math.sin(p*5),r:.09+.07*Math.sin(p*Math.PI)};}
  function quietGeometry(){return {x:.5,y:.14,r:.045};}
  function draw(){ctx.clearRect(0,0,w,h);ctx.fillStyle='#101416';ctx.fillRect(0,0,w,h);for(const s of stars){ctx.fillStyle=`rgba(235,223,202,${s.a})`;ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill();}
    const target=geometry(shown);let g;
    if(reduced.matches)g=reduced.systemReduced?quietGeometry():(frozenGeometry||target);
    else if(resumeFrom&&blend<1)g={x:resumeFrom.x+(target.x-resumeFrom.x)*blend,y:resumeFrom.y+(target.y-resumeFrom.y)*blend,r:resumeFrom.r+(target.r-resumeFrom.r)*blend};
    else g=target;
    currentGeometry={...g};const x=w*g.x,y=h*g.y,rad=Math.min(w,h)*g.r;const glow=ctx.createRadialGradient(x,y,0,x,y,rad*3);glow.addColorStop(0,'rgba(255,224,166,.9)');glow.addColorStop(.13,'rgba(228,120,65,.4)');glow.addColorStop(1,'rgba(228,120,65,0)');ctx.fillStyle=glow;ctx.fillRect(x-rad*3,y-rad*3,rad*6,rad*6);
    ctx.strokeStyle='rgba(232,173,119,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y,rad*2.3,rad*.44,-.28,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#f5e6ca';ctx.beginPath();ctx.arc(x,y,rad*.18,0,Math.PI*2);ctx.fill();}
  function scroll(){const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);progress=Math.max(0,Math.min(1,scrollY/max));let idx=Math.min(2,Math.max(0,Math.round(scrollY/innerHeight)));buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===idx)));if(reduced.matches){shown=progress;draw();}}
  function loop(ms){const dt=last?Math.min((ms-last)/1000,.05):0;last=ms;shown+=(progress-shown)*(1-Math.exp(-3.4*dt));blend+=(1-blend)*(1-Math.exp(-4*dt));draw();frame=requestAnimationFrame(loop);}
  function motion(){const visible=currentGeometry?{...currentGeometry}:geometry(shown);cancelAnimationFrame(frame);last=0;root.closest?.('.experiment')?.classList.toggle('story-reduced',reduced.matches);if(reduced.matches){frozenGeometry=reduced.systemReduced?quietGeometry():visible;shown=progress;draw();}else{resumeFrom=visible;blend=0;frame=requestAnimationFrame(loop);}}
  buttons.forEach((b,i)=>b.addEventListener('click',()=>sections[i].scrollIntoView({behavior:reduced.matches?'auto':'smooth'})));
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',resize);reduced.addEventListener('change',motion);resize();scroll();motion();
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',scroll);window.removeEventListener('resize',resize);reduced.removeEventListener('change',motion);window.scrollTo(0,0);};
}
