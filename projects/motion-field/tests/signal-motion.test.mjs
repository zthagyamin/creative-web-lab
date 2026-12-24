import test from 'node:test';
import assert from 'node:assert/strict';
import { createSignalMotion, setSignalPhase, advanceSignalMotion } from '../src/signal-motion.js';

function close(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${message}: ${actual} vs ${expected}`);
}

test('a focused approach has the same pose and cue for split or combined elapsed time', () => {
  const split = createSignalMotion(), combined = createSignalMotion();
  setSignalPhase(split, 'signal');
  setSignalPhase(combined, 'signal');
  for (let i = 0; i < 120; i++) advanceSignalMotion(split, .01);
  advanceSignalMotion(combined, 1.2);
  for (const field of ['time', 'age', 'focus', 'energy', 'pulse']) close(split[field], combined[field], field);
  assert.ok(combined.focus > 0 && combined.focus < 1);
  assert.ok(combined.energy > 0 && combined.energy < 1);
});

test('retargeting an in-flight approach and response keeps the visible values continuous', () => {
  const state = createSignalMotion();
  setSignalPhase(state, 'near');
  advanceSignalMotion(state, .25);
  const beforeReturn = { focus: state.focus, energy: state.energy, time: state.time };
  setSignalPhase(state, 'observe');
  assert.equal(state.focus, beforeReturn.focus);
  assert.equal(state.energy, beforeReturn.energy);
  assert.equal(state.time, beforeReturn.time);
  assert.equal(state.age, 0);
  advanceSignalMotion(state, .1);
  assert.ok(state.focus < beforeReturn.focus);
  assert.ok(state.energy < beforeReturn.energy);
  const beforeResponse = { focus: state.focus, energy: state.energy };
  setSignalPhase(state, 'signal');
  assert.equal(state.focus, beforeResponse.focus);
  assert.equal(state.energy, beforeResponse.energy);
  advanceSignalMotion(state, .1);
  assert.ok(state.focus > beforeResponse.focus);
  assert.ok(state.energy > beforeResponse.energy);
});

test('the response cue peaks once and then settles instead of repeating indefinitely', () => {
  const state = createSignalMotion();
  setSignalPhase(state, 'signal');
  assert.equal(state.pulse, 0);
  advanceSignalMotion(state, 1);
  assert.equal(state.pulse, 1);
  advanceSignalMotion(state, 1);
  assert.ok(state.pulse > 0 && state.pulse < 1);
  advanceSignalMotion(state, 1);
  assert.equal(state.pulse, 0);
  advanceSignalMotion(state, 5);
  assert.equal(state.pulse, 0);
});

test('supplying no elapsed time preserves a paused in-flight pose and cue', () => {
  const state = createSignalMotion();
  setSignalPhase(state, 'signal');
  advanceSignalMotion(state, .45);
  const before = { ...state };
  advanceSignalMotion(state, 0);
  assert.deepEqual(state, before);
  advanceSignalMotion(state, .1);
  close(state.time, .55, 'only the supplied time advances');
  assert.ok(state.pulse > before.pulse);
});

test('reduced motion reaches the same semantic outcome immediately without a pulse', () => {
  const state = createSignalMotion();
  setSignalPhase(state, 'near', true);
  assert.equal(state.focus, 1);
  assert.equal(state.energy, .25);
  assert.equal(state.pulse, 0);
  setSignalPhase(state, 'signal', true);
  assert.equal(state.focus, 1);
  assert.equal(state.energy, 1);
  advanceSignalMotion(state, 1);
  assert.equal(state.pulse, 0);
  assert.equal(state.energy, 1);
  setSignalPhase(state, 'observe', true);
  assert.equal(state.focus, 0);
  assert.equal(state.energy, 0);
  assert.equal(state.pulse, 0);
});

test('a repeated phase does not restart its pulse or discard elapsed time', () => {
  const state = createSignalMotion();
  setSignalPhase(state, 'signal');
  advanceSignalMotion(state, 1.5);
  const before = { ...state };
  setSignalPhase(state, 'signal');
  assert.deepEqual(state, before);
});

test('invalid elapsed values cannot reverse or poison the scene clock', () => {
  const state = createSignalMotion();
  setSignalPhase(state, 'near');
  advanceSignalMotion(state, .2);
  const before = { ...state };
  for (const delta of [-1, NaN, Infinity, undefined]) advanceSignalMotion(state, delta);
  assert.deepEqual(state, before);
});
