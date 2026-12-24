import * as THREE from 'three';
import { motion } from './motion.js';
import { nextSignalState } from './signal-state.js';
import { createSignalMotion, setSignalPhase, advanceSignalMotion } from './signal-motion.js';
import { createSignalAtmosphere, createSignalRibbons } from './signal-atmosphere.js';
import './space-v3.css';

const story = {
  observe: { phase: '01 / 发现', label: '远处有一个信号', text: '观测站早已沉寂，\n只有一道未知的光仍在回应。', status: '信号微弱 · 等待接近', action: '接近信号', verb: 'approach' },
  near: { phase: '02 / 接近', label: '它似乎察觉了你', text: '碎片围绕着微弱的光。\n尝试唤醒，看看它会如何回应。', status: '目标已锁定 · 信号增强', action: '唤醒信号', verb: 'awaken' },
  signal: { phase: '03 / 回应', label: '信号正在回应', text: '光从裂隙深处升起，\n有什么，正穿过这片寂静。', status: '信号蓄能 · 正在回应', action: '返回观测', verb: 'return' },
};

export function mountSpace(root) {
  root.innerHTML = `<section class="signal-world" data-state="observe" aria-labelledby="signal-title">
    <div class="signal-backdrop" aria-hidden="true"></div><div class="signal-canvas"></div><div class="signal-aura" aria-hidden="true"></div>
    <div class="signal-shade" aria-hidden="true"></div><div class="signal-grain" aria-hidden="true"></div>
    <div class="signal-side-mark" aria-hidden="true">ANOMALY / 037<br>DEEP SPACE OBSERVATION</div>
    <div class="signal-copy">
      <p class="signal-kicker"><span class="signal-indicator"></span> OBSERVATORY 037 <span class="signal-phase">01 / 发现</span></p>
      <h1 id="signal-title">静默<span>轨道</span></h1><p class="signal-english">THE SILENT SIGNAL</p>
      <div class="signal-story" aria-live="polite"><h2>远处有一个信号</h2><p>观测站早已沉寂，<br>只有一道未知的光仍在回应。</p></div>
      <div class="signal-actions"><button class="signal-primary" type="button"><span>接近信号</span><b aria-hidden="true">↗</b></button><button class="signal-return" type="button" hidden>返回观测</button></div>
    </div>
    <div class="signal-bottom"><div><span>LIVE OBSERVATION</span><strong class="signal-status" aria-live="polite">信号微弱 · 等待接近</strong></div><div class="signal-hint"><span>ROTATE THE SIGNAL</span><strong>拖动画面，旋转信号</strong></div><div class="signal-index" aria-hidden="true">037 <i>/</i> ∞</div></div>
  </section>`;
  const section = root.querySelector('.signal-world');
  const stage = root.querySelector('.signal-canvas');
  const backdrop = root.querySelector('.signal-backdrop');
  const aura = root.querySelector('.signal-aura');
  const primary = root.querySelector('.signal-primary');
  const back = root.querySelector('.signal-return');
  const heading = root.querySelector('.signal-story h2');
  const copy = root.querySelector('.signal-story p');
  const phase = root.querySelector('.signal-phase');
  const status = root.querySelector('.signal-status');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch {
    section.classList.add('signal-unavailable');
    heading.textContent = '信号暂时无法显示';
    copy.textContent = '当前设备无法加载实时场景，请返回实验列表。';
    primary.hidden = true; back.hidden = true;
    const toggle = root.closest('.experiment')?.querySelector('.motion-toggle'); if (toggle) toggle.hidden = true;
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'signal-renderer';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, .1, 100);
  camera.position.set(0, 0, 13);
  const ambient = new THREE.HemisphereLight('#c8d5ff', '#0a0d24', 1.05); scene.add(ambient);
  const key = new THREE.DirectionalLight('#e9ecff', 3.2); key.position.set(-4, 5, 7); scene.add(key);
  const rim = new THREE.DirectionalLight('#a382ff', 4); rim.position.set(5, -2, -4); scene.add(rim);
  const glow = new THREE.PointLight('#ae9cff', 26, 15); glow.position.set(0, 0, 2); scene.add(glow);
  const signal = new THREE.Group(); signal.position.set(1.35, -.1, 0); scene.add(signal);
  const dark = new THREE.MeshStandardMaterial({ color: '#151b2d', metalness: .82, roughness: .27 });
  const silver = new THREE.MeshStandardMaterial({ color: '#b6c5e7', metalness: .78, roughness: .25 });
  const purple = new THREE.MeshStandardMaterial({ color: '#9088dc', metalness: .6, roughness: .25, emissive: '#383066', emissiveIntensity: .7 });
  const light = new THREE.MeshBasicMaterial({ color: '#d9d2ff', transparent: true, opacity: .85 });
  // Uneven beveled fragments surround one vertical source. The negative space is intentional.
  const shape = new THREE.Shape();
  shape.moveTo(-.20, -2.35); shape.lineTo(.08, -2.1); shape.lineTo(.35, -.25); shape.lineTo(.14, 1.85);
  shape.lineTo(-.06, 2.55); shape.lineTo(-.29, 1.7); shape.lineTo(-.39, -.4); shape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(shape, { depth: .14, bevelEnabled: true, bevelThickness: .05, bevelSize: .035, bevelSegments: 2, steps: 1 });
  const blades = [];
  for (let i = 0; i < 9; i++) {
    const angle = i * Math.PI * 2 / 9;
    const blade = new THREE.Mesh(bladeGeometry, i % 3 === 0 ? silver : i % 3 === 1 ? dark : purple);
    const radius = .64 + (i % 3) * .19;
    blade.position.set(Math.cos(angle) * radius, (i % 3 - 1) * .22, Math.sin(angle) * radius);
    blade.rotation.set(.08 * Math.sin(angle), angle + .28, .12 * Math.cos(angle));
    blade.scale.set(.9 + (i % 3) * .14, .78 + (i % 4) * .10, 1);
    blade.userData.home = blade.position.clone(); blade.userData.angle = angle;
    signal.add(blade); blades.push(blade);
  }
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.52, 0), light);
  core.scale.set(.65, 2.8, .65); signal.add(core);
  const ribbons = createSignalRibbons(signal);
  const atmosphere = createSignalAtmosphere(scene);
  const lineMaterial = new THREE.LineBasicMaterial({ color: '#bcc5ff', transparent: true, opacity: .25 });
  const linePoints = [];
  for (let i = 0; i < 36; i++) {
    const y = -2.8 + i * .16;
    linePoints.push(new THREE.Vector3(-.25 - (i % 5) * .13, y, .15), new THREE.Vector3(.25 + (i % 7) * .16, y, .15));
  }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePoints), lineMaterial); signal.add(lines);
  const rayPoints = [];
  for (let i = 0; i < 26; i++) {
    const angle = i * 2.399, extent = 2.6 + (i % 5) * .5;
    rayPoints.push(new THREE.Vector3(Math.cos(angle) * .7, Math.sin(angle) * 1.4, -.1), new THREE.Vector3(Math.cos(angle) * extent, Math.sin(angle) * extent * .75, -.1));
  }
  const rayMaterial = new THREE.LineBasicMaterial({ color: '#d4c8ff', transparent: true, opacity: 0, depthWrite: false });
  const rays = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayPoints), rayMaterial); signal.add(rays);
  let state = 'observe', frame = 0, previous = 0, drag = null, baseY = -.1, settled = false;
  let pointerX = 0, pointerY = 0, currentX = 0, currentY = 0;
  let visualPulse = 0, visualCharge = 0, waveAge = 99;
  const movement = createSignalMotion();
  function paint() {
    const { time, focus, energy, age } = movement;
    const pulse = visualPulse, charge = visualCharge;
    camera.position.set(.42 * focus, .10 * focus, 13 - focus * 2.6);
    camera.lookAt(.08 * focus, .02 * focus, 0);
    signal.rotation.y = currentX * .65 + Math.sin(time * .25) * .08;
    signal.rotation.x = currentY * .25;
    signal.position.y = baseY + Math.sin(time * .55) * .09;
    blades.forEach((blade, i) => {
      const a = blade.userData.angle;
      const opening = energy * 1.35 + pulse * .20 - charge;
      blade.position.copy(blade.userData.home);
      blade.position.x += Math.cos(a) * opening;
      blade.position.z += Math.sin(a) * opening;
      blade.position.y += Math.sin(a * 2) * energy * .15;
      blade.rotation.z = .12 * Math.cos(a) + Math.sin(time * .4 + i) * .025 + Math.cos(a) * energy * .12;
      blade.rotation.y = a + .28 + Math.sin(a) * energy * .25;
    });
    core.scale.set(.45 + energy * .32 + pulse * .16, 2.8 + energy * .5, .45 + energy * .32);
    core.rotation.y = time * .12;
    light.opacity = .6 + energy * .25 + pulse * .15;
    lineMaterial.opacity = .13 + energy * .22; rayMaterial.opacity = pulse * .68 + energy * .08;
    glow.intensity = 20 + energy * 40 + pulse * 75;
    atmosphere.update(time, energy, pulse, waveAge);
    ribbons.update(time, energy, pulse, waveAge);
    backdrop.style.transform = `scale(${1 + focus * .07 + Math.sin(time * .14) * .006}) translate(${currentX * -2}px,${currentY * -2}px)`;
    backdrop.style.filter = `brightness(${1 - focus * .1 + energy * .12 + pulse * .08})`;
    aura.style.opacity = String(energy * .4 + pulse * .6);
    if (state === 'signal' && !settled && (age >= 3.2 || movement.reduced)) {
      settled = true; heading.textContent = '信号已经苏醒';
      copy.textContent = '光穿过裂隙，\n这一刻，寂静有了回声。';
      status.textContent = '信号已回应 · 可以返回';
    }
    renderer.render(scene, camera);
  }
  function applyImmediate() {
    setSignalPhase(movement, state, true); currentX = pointerX; currentY = pointerY;
    visualPulse = 0; visualCharge = 0; waveAge = 99;
    paint();
  }
  function select(action) {
    const next = nextSignalState(state, action); if (next === state) return;
    state = next; settled = false; const content = story[state]; section.dataset.state = state;
    phase.textContent = content.phase; heading.textContent = content.label;
    copy.textContent = content.text; status.textContent = content.status;
    primary.querySelector('span').textContent = content.action; primary.dataset.action = content.verb;
    back.hidden = state !== 'near'; back.disabled = state !== 'near';
    if (state === 'observe') { pointerX = 0; pointerY = 0; }
    setSignalPhase(movement, state, motion.matches);
    if (motion.matches) applyImmediate();
  }
  primary.dataset.action = 'approach';
  function onPrimary() { select(primary.dataset.action); }
  function onReturn() { select('return'); primary.focus({preventScroll:true}); }
  function resize() {
    if (drag) release();
    const width = stage.clientWidth, height = stage.clientHeight;
    renderer.setSize(width, height, false); camera.aspect = width / height;
    camera.fov = width < 700 ? 49 : 39;
    signal.position.x = width < 700 ? 0 : 1.35;
    baseY = width < 700 ? 1.8 : -.1; signal.position.y = baseY;
    signal.scale.setScalar(width < 700 ? .6 : 1);
    camera.updateProjectionMatrix(); if (motion.matches) paint();
  }
  function update(ms) {
    const dt = previous ? Math.min((ms - previous) / 1000, .05) : 0; previous = ms;
    advanceSignalMotion(movement, dt);
    if (state === 'signal' && !movement.reduced) {
      visualPulse = movement.pulse; waveAge = movement.age;
      visualCharge = Math.sin(Math.min(movement.age / .65, 1) * Math.PI) * .5;
    } else {
      visualPulse *= Math.exp(-5 * dt); visualCharge *= Math.exp(-7 * dt); waveAge += dt;
    }
    const smooth = 1 - Math.exp(-10 * dt);
    currentX += (pointerX - currentX) * smooth; currentY += (pointerY - currentY) * smooth;
    paint(); frame = requestAnimationFrame(update);
  }
  function motionChange() { cancelAnimationFrame(frame); previous = 0; section.dataset.paused = String(motion.matches); if (motion.matches) paint(); else frame = requestAnimationFrame(update); }
  function down(event) {
    if (event.button !== 0 || drag || event.isPrimary === false) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture(event.pointerId); renderer.domElement.classList.add('is-dragging');
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    pointerX = THREE.MathUtils.clamp(pointerX + (event.clientX - drag.x) / 400, -1, 1);
    pointerY = THREE.MathUtils.clamp(pointerY + (event.clientY - drag.y) / 400, -1, 1);
    drag.x = event.clientX; drag.y = event.clientY;
    currentX = pointerX; currentY = pointerY;
    if (motion.matches) paint();
  }
  function end(event) { if (drag && event.pointerId === drag.id) { drag = null; renderer.domElement.classList.remove('is-dragging'); } }
  function release() { if (!drag) return; const id = drag.id; drag = null; renderer.domElement.classList.remove('is-dragging'); if (renderer.domElement.hasPointerCapture?.(id)) renderer.domElement.releasePointerCapture(id); }
  function keydown(event) { if (event.key === 'Escape' && state !== 'observe') { event.preventDefault(); onReturn(); } }
  primary.addEventListener('click', onPrimary); back.addEventListener('click', onReturn);
  renderer.domElement.addEventListener('pointerdown', down); renderer.domElement.addEventListener('pointermove', move);
  renderer.domElement.addEventListener('pointerup', end); renderer.domElement.addEventListener('pointercancel', end);
  renderer.domElement.addEventListener('lostpointercapture', end);
  window.addEventListener('resize', resize); window.addEventListener('blur', release); window.addEventListener('keydown', keydown);
  motion.addEventListener('change', motionChange); resize(); motionChange();
  return () => {
    release(); cancelAnimationFrame(frame); window.removeEventListener('resize', resize); window.removeEventListener('blur', release); window.removeEventListener('keydown', keydown);
    motion.removeEventListener('change', motionChange); primary.removeEventListener('click', onPrimary); back.removeEventListener('click', onReturn);
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => { if (object.geometry) geometries.add(object.geometry); if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => materials.add(material)); });
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); renderer.dispose();
  };
}
