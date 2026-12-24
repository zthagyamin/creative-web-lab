const system = matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
const listeners = new Set();
function notify(){listeners.forEach(listener=>listener());}
system.addEventListener('change',notify);

export const motion = {
  get matches(){ return system.matches || paused; },
  get systemReduced(){ return system.matches; },
  get paused(){ return paused; },
  toggle(){ paused = !paused; notify(); },
  addEventListener(type,listener){ if(type==='change')listeners.add(listener); },
  removeEventListener(type,listener){ if(type==='change')listeners.delete(listener); },
};
