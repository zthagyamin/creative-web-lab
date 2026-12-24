const targets = {
  observe: { focus: 0, energy: 0 },
  near: { focus: 1, energy: .25 },
  signal: { focus: 1, energy: 1 },
};

const smoothstep = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

function responsePulse(age) {
  if (age <= 0 || age >= 3) return 0;
  return age <= 1 ? smoothstep(age) : 1 - smoothstep((age - 1) / 2);
}

export function createSignalMotion() {
  return { phase: 'observe', time: 0, age: 0, focus: 0, energy: 0, pulse: 0, reduced: false };
}

/** Retarget the existing pose; only explicit reduced motion completes it immediately. */
export function setSignalPhase(state, phase, reduced = false) {
  const target = targets[phase];
  if (!target) throw new RangeError(`Unknown signal phase: ${phase}`);
  if (state.phase !== phase) {
    state.phase = phase;
    state.age = 0;
    state.pulse = 0;
  }
  state.reduced = Boolean(reduced);
  if (state.reduced) {
    state.focus = target.focus;
    state.energy = target.energy;
    state.pulse = 0;
  }
  return state;
}

/** Advance only by supplied seconds. Paused callers omit this call or supply zero. */
export function advanceSignalMotion(state, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return state;
  const target = targets[state.phase];
  state.time += dt;
  state.age += dt;
  if (state.reduced) {
    state.focus = target.focus;
    state.energy = target.energy;
    state.pulse = 0;
    return state;
  }
  // Exponential approach composes over time, so frame count does not alter the pose.
  state.focus = target.focus + (state.focus - target.focus) * Math.exp(-2.8 * dt);
  state.energy = target.energy + (state.energy - target.energy) * Math.exp(-2.5 * dt);
  state.pulse = state.phase === 'signal' ? responsePulse(state.age) : 0;
  return state;
}
