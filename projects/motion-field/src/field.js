import { motion as reduced } from './motion.js';
export function mountField(root) {
  root.innerHTML = `<div class="field-stage"><canvas class="stage-canvas" aria-hidden="true"></canvas><div class="field-copy"><p class="eyebrow">STUDY 01 / GENERATIVE MOTION</p><h1>形之场</h1><p>移动指针，轻轻扰动这些线。<br>也可以用方向键改变形态。</p></div><div class="field-controls"><div><label for="density">线的密度 / DENSITY <output id="density-value">64</output></label><input id="density" type="range" min="30" max="100" value="64"></div><button class="quiet-btn" id="field-reset">重置形态 ↺</button><div class="field-status" aria-live="polite">移动指针<br>改变场的方向</div></div></div>`;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const density = root.querySelector('#density');
  const value = root.querySelector('#density-value');
  const status = root.querySelector('.field-status');
  let w = 0, h = 0, frame = 0, time = 0, previous = 0;
  const target = { x: .55, y: .5 }, point = { ...target };
  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced.matches) draw();
  }
  function draw() {
    ctx.clearRect(0,0,w,h);
    const centerX = w * (w < 700 ? .62 : .64), centerY = h*(w < 700 ? .58 : .53);
    const radius = Math.min(w*.39,h*.43);
    const count = Number(density.value);
    ctx.lineWidth = .8;
    for (let i=0;i<count;i++) {
      const u = i/(count-1), phase = u*Math.PI*2;
      const local = time*.18 + phase;
      const twist = (point.x-.5)*1.3 + Math.sin(local)*.12;
      ctx.strokeStyle = i%4===0 ? 'rgba(157,58,34,.68)' : 'rgba(42,60,50,.30)';
      ctx.beginPath();
      for (let j=0;j<=110;j++) {
        const t=j/110, a=t*Math.PI*2;
        const weave = Math.sin(a*3+phase*2+time*.25)*(.06+.12*point.y);
        const x=centerX + Math.cos(a+twist*Math.sin(a))*radius*(.47+.36*u) + Math.sin(a*2+phase)*radius*weave;
        const y=centerY + Math.sin(a)*radius*(.39+.35*u) + Math.cos(a*3+phase)*radius*weave*.65;
        if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.stroke();
    }
    ctx.strokeStyle='rgba(44,55,48,.35)';ctx.beginPath();ctx.arc(centerX,centerY,radius*.065,0,Math.PI*2);ctx.stroke();
  }
  function loop(ms) {
    const dt=previous?Math.min((ms-previous)/1000,.05):0; time+=dt; previous=ms;
    const response=1-Math.exp(-5.6*dt);point.x += (target.x-point.x)*response; point.y += (target.y-point.y)*response;
    draw(); frame=requestAnimationFrame(loop);
  }
  function paint(){if(reduced.matches){point.x=target.x;point.y=target.y;draw();}}
  function move(e){target.x=Math.max(0,Math.min(1,e.clientX/w));target.y=Math.max(0,Math.min(1,e.clientY/h));paint();}
  function key(e){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.target instanceof HTMLInputElement)return;e.preventDefault();target.x=Math.max(0,Math.min(1,target.x+(e.key==='ArrowRight'?.08:e.key==='ArrowLeft'?-.08:0)));target.y=Math.max(0,Math.min(1,target.y+(e.key==='ArrowDown'?.08:e.key==='ArrowUp'?-.08:0)));status.textContent='形态已调整';paint();}
  function change(){value.value=density.value;paint();}
  function reset(){target.x=.55;target.y=.5;density.value='64';value.value='64';status.textContent='形态已重置';paint();}
  function motion(){cancelAnimationFrame(frame);previous=0;if(reduced.matches)paint();else frame=requestAnimationFrame(loop);}
  window.addEventListener('resize',resize);window.addEventListener('keydown',key);canvas.addEventListener('pointermove',move);density.addEventListener('input',change);root.querySelector('#field-reset').addEventListener('click',reset);reduced.addEventListener('change',motion);resize();motion();
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('keydown',key);canvas.removeEventListener('pointermove',move);reduced.removeEventListener('change',motion);};
}
