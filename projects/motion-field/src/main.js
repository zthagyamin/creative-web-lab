import './style.css';
import { mountField } from './field-v2.js';
import { mountStory } from './story.js';
import { motion } from './motion.js';

const app = document.querySelector('#app');
let dispose = () => {};
let generation = 0;
let previousExperiment = null;
let showingCatalogue = false;
const projects = [
  { key: 'field', number: '01', tag: 'GENERATIVE / 生成', title: '引力谱系', en: 'GRAVITY STUDY', desc: '拨动一组轨迹，让线、光与形态重新聚合。', meta: '拖拽 / 方向键' },
  { key: 'space', number: '02', tag: 'JOURNEY / 镜头旅程', title: '越过静默', en: 'BEYOND THE SILENCE', desc: '滚动控制观测器，穿过光门和航道，抵达远方。', meta: '滚动 / 章节' },
  { key: 'story', number: '03', tag: 'NARRATIVE / 叙事', title: '信号之后', en: 'AFTER THE SIGNAL', desc: '沿着一条光线，读完一段关于抵达的旅程。', meta: '滚动 / 章节' },
];
const mount = { field: mountField, story: mountStory };

function render() {
  const current = ++generation;
  dispose(); dispose = () => {};
  const key = location.hash.slice(1);
  const project = projects.find((item) => item.key === key);
  if (!project) {
    showingCatalogue = true;
    document.title = '运动场 | Motion Field';
    app.innerHTML = `<main class="home"><header class="home-header"><a class="mark" href="#" aria-label="运动场首页">M<span>↗</span>F</a><span>AN INTERACTIVE STUDY<br>OF MOTION & MEANING</span><span class="edition">独立实验 / 2026</span></header><section class="home-intro"><div><p class="eyebrow">THREE STUDIES / 三个实验</p><h1>让画面<br><em>开始呼吸。</em></h1></div><p class="intro-copy">运动不只是装饰。它可以是一种材料、一段旅程，也可以是一座等待探索的空间。<br><br><span>选择一个实验，进入体验。</span></p></section><nav class="project-list" aria-label="选择实验">${projects.map((p) => `<a class="project" href="#${p.key}"><span class="number">${p.number}</span><div class="project-title"><small>${p.tag}</small><strong>${p.title}</strong><span>${p.en}</span></div><p>${p.desc}</p><span class="project-meta">${p.meta}</span><span class="arrow" aria-hidden="true">↗</span></a>`).join('')}</nav><footer class="home-footer"><span>THE MOTION FIELD LAB</span><span>为探索而作 / MADE TO EXPLORE</span><span>01 — 03</span></footer></main>`;
    if(previousExperiment){const returnLink=app.querySelector(`.project[href="#${previousExperiment}"]`);previousExperiment=null;returnLink?.focus();}
    return;
  }
  if(showingCatalogue){window.scrollTo(0,0);showingCatalogue=false;}
  previousExperiment = key;
  document.title = `${project.title} | 运动场`;
  app.innerHTML = `<div class="experiment experiment--${key}"><header class="exp-header"><a class="back" href="#" aria-label="返回实验列表"><span aria-hidden="true">↖</span> <span>返回实验列表</span></a><span class="exp-id">MOTION FIELD / ${project.number}</span><button class="motion-toggle" aria-label="暂停动态" aria-pressed="${motion.paused}">${motion.paused?'恢复动态':'暂停动态'}</button></header><main id="stage"></main></div>`;
  const toggle = document.querySelector('.motion-toggle');
  function updateToggle(){toggle.textContent=motion.systemReduced?'系统已减少动态':motion.paused?'恢复动态':'暂停动态';toggle.disabled=motion.systemReduced;toggle.setAttribute('aria-label',motion.systemReduced?'系统已减少动态':'暂停动态');toggle.setAttribute('aria-pressed',String(motion.paused));}
  toggle.addEventListener('click',()=>motion.toggle());
  motion.addEventListener('change',updateToggle); updateToggle();
  const disposeHeader = () => motion.removeEventListener('change',updateToggle);
  dispose = disposeHeader;
  const stage = document.querySelector('#stage');
  if (key === 'space') {
    stage.setAttribute('aria-busy', 'true');
    import('./journey.js').then(({ mountSpace }) => {
      if (current !== generation) return;
      stage.removeAttribute('aria-busy');
      const disposeStage = mountSpace(stage) || (() => {});
      dispose = () => {disposeStage();disposeHeader();};
    }).catch(() => { if (current === generation) { stage.removeAttribute('aria-busy'); stage.innerHTML = '<p class="load-error">空间暂时无法加载，请返回后重试。</p>'; } });
  } else {const disposeStage=mount[key](stage) || (() => {});dispose=()=>{disposeStage();disposeHeader();};}
}
window.addEventListener('hashchange', render);
render();
