import test from 'node:test';
import assert from 'node:assert/strict';
import { nextSignalState } from '../src/signal-state.js';

test('the signal can be approached, awakened and returned to observation', () => {
  let state = 'observe';
  state = nextSignalState(state, 'approach');
  assert.equal(state, 'near');
  state = nextSignalState(state, 'awaken');
  assert.equal(state, 'signal');
  state = nextSignalState(state, 'return');
  assert.equal(state, 'observe');
});

test('awakening is unavailable until the signal has been approached', () => {
  assert.equal(nextSignalState('observe', 'awaken'), 'observe');
  assert.equal(nextSignalState('near', 'return'), 'observe');
  assert.equal(nextSignalState('signal', 'approach'), 'signal');
});
