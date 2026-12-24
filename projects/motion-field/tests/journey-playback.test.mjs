import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createJourneyPlayback,
  updateJourneyTarget,
  setJourneyReduced,
  advanceJourneyPlayback,
} from '../src/journey-playback.js';

const close = (actual, expected, message = '') => assert.ok(Math.abs(actual - expected) < 1e-10, `${message}: ${actual} != ${expected}`);

function restoredAt(target = .5, anchor = .59) {
  const state = createJourneyPlayback();
  updateJourneyTarget(state, target, anchor);
  setJourneyReduced(state, true, anchor);
  setJourneyReduced(state, false, anchor);
  return state;
}

test('ordinary scrolling maps directly without adding a tracking animation', () => {
  const state = createJourneyPlayback();
  assert.deepEqual(state, { target: 0, display: 0, reduced: false, offset: 0, elapsed: 0, transitioning: false });
  assert.equal(updateJourneyTarget(state, .5, .59), state);
  assert.equal(state.display, .5);
  updateJourneyTarget(state, .2, .27);
  assert.equal(state.display, .2);
  assert.equal(state.transitioning, false);
});

test('reduced motion holds a meaningful shot while raw progress stays current', () => {
  const state = createJourneyPlayback();
  updateJourneyTarget(state, .5, .59);
  setJourneyReduced(state, true, .59);
  assert.equal(state.target, .5);
  assert.equal(state.display, .59);
  updateJourneyTarget(state, .53, .59);
  assert.equal(state.target, .53);
  assert.equal(state.display, .59);
  updateJourneyTarget(state, .82, 1);
  assert.equal(state.display, 1);
  assert.equal(state.transitioning, false);
});

test('restoring motion preserves the visible shot including a zero-delta first frame', () => {
  const state = restoredAt();
  assert.equal(state.target, .5);
  assert.equal(state.display, .59);
  close(state.offset, .09);
  assert.equal(state.transitioning, true);
  const before = { ...state };
  advanceJourneyPlayback(state, 0);
  assert.deepEqual(state, before);
});

test('the handoff reaches the raw target in finite time from either side', () => {
  for (const [target, anchor] of [[.5, .59], [.35, .27]]) {
    const state = restoredAt(target, anchor);
    advanceJourneyPlayback(state, .275);
    assert.ok(state.display > Math.min(target, anchor) && state.display < Math.max(target, anchor));
    close(state.display, (target + anchor) / 2);
    advanceJourneyPlayback(state, .275);
    assert.equal(state.display, target);
    assert.equal(state.transitioning, false);
    assert.equal(state.offset, 0);
    assert.equal(state.elapsed, .55);
  }
});

test('new scroll input during handoff applies its delta without restarting the handoff', () => {
  const state = restoredAt();
  advanceJourneyPlayback(state, .2);
  const before = state.display, elapsed = state.elapsed;
  updateJourneyTarget(state, .54, .59);
  close(state.display - before, .04, 'input retains control relative to the visible shot');
  assert.equal(state.elapsed, elapsed);
  advanceJourneyPlayback(state, .35);
  assert.equal(state.display, .54);
  assert.equal(state.transitioning, false);
});

test('split and combined elapsed time describe the same handoff state', () => {
  const split = restoredAt(), combined = restoredAt();
  for (let i = 0; i < 30; i++) advanceJourneyPlayback(split, .01);
  advanceJourneyPlayback(combined, .3);
  close(split.elapsed, combined.elapsed);
  close(split.display, combined.display);
  close(split.offset, combined.offset);
  assert.equal(split.transitioning, combined.transitioning);
});

test('repeated mode notifications do not reset a running handoff', () => {
  const state = restoredAt();
  advanceJourneyPlayback(state, .2);
  const before = { ...state };
  setJourneyReduced(state, false, .59);
  assert.deepEqual(state, before);
  advanceJourneyPlayback(state, .35);
  assert.equal(state.display, .5);
  assert.equal(state.transitioning, false);
});

test('re-entering reduced motion cancels the old handoff and the next restoration starts there', () => {
  const state = restoredAt();
  advanceJourneyPlayback(state, .2);
  setJourneyReduced(state, true, .59);
  assert.equal(state.display, .59);
  assert.equal(state.offset, 0);
  assert.equal(state.transitioning, false);
  const reduced = { ...state };
  advanceJourneyPlayback(state, .4);
  assert.deepEqual(state, reduced);
  setJourneyReduced(state, false, .59);
  assert.equal(state.display, .59);
  advanceJourneyPlayback(state, 1);
  assert.equal(state.display, .5);
});

test('invalid time cannot advance or poison the state and progress stays bounded', () => {
  const state = restoredAt();
  const before = { ...state };
  for (const delta of [0, -1, NaN, Infinity, undefined]) {
    advanceJourneyPlayback(state, delta);
    assert.deepEqual(state, before);
  }
  for (const progress of [-10, 10, NaN, undefined, Infinity, -Infinity]) {
    updateJourneyTarget(state, progress, NaN);
    assert.ok(Number.isFinite(state.target));
    assert.ok(Number.isFinite(state.display));
    assert.ok(state.target >= 0 && state.target <= 1);
    assert.ok(state.display >= 0 && state.display <= 1);
  }
});

test('an absent reduced-motion anchor falls back to the current valid target', () => {
  const state = createJourneyPlayback();
  updateJourneyTarget(state, .4, .27);
  setJourneyReduced(state, true, NaN);
  assert.equal(state.display, .4);
  updateJourneyTarget(state, .5, undefined);
  assert.equal(state.display, .5);
  setJourneyReduced(state, false);
  advanceJourneyPlayback(state, .55);
  assert.equal(state.display, .5);
  assert.equal(state.transitioning, false);
});
