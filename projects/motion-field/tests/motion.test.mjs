import test from 'node:test';
import assert from 'node:assert/strict';

test('system preference and explicit pause both propagate, without overriding each other', async () => {
  let onSystemChange;
  const system = {matches:false, addEventListener(type,fn){ if(type==='change')onSystemChange=fn; }};
  globalThis.matchMedia = () => system;
  const {motion} = await import('../src/motion.js');
  const states=[];
  const listener=()=>states.push({reduced:motion.matches,system:motion.systemReduced,paused:motion.paused});
  motion.addEventListener('change',listener);
  assert.equal(motion.matches,false);
  motion.toggle();
  assert.equal(motion.matches,true);
  system.matches=true;onSystemChange();
  motion.toggle();
  assert.equal(motion.matches,true,'system preference remains in force after explicit resume');
  system.matches=false;onSystemChange();
  assert.equal(motion.matches,false);
  assert.deepEqual(states.map(s=>s.reduced),[true,true,true,false]);
  motion.removeEventListener('change',listener);
  motion.toggle();
  assert.equal(states.length,4,'unsubscribed owners are not notified');
});
