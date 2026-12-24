const handoffDuration = .55;

function progress(value, fallback = 0) {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function remainingOffset(state) {
  const t = Math.min(1, state.elapsed / handoffDuration);
  const blend = t * t * (3 - 2 * t);
  return state.offset * (1 - blend);
}

export function createJourneyPlayback() {
  return { target: 0, display: 0, reduced: false, offset: 0, elapsed: 0, transitioning: false };
}

/** Direct input retains its delta while any restore offset finishes independently. */
export function updateJourneyTarget(state, value, quietAnchor) {
  state.target = progress(value);
  if (state.reduced) state.display = progress(quietAnchor, state.target);
  else state.display = progress(state.target + (state.transitioning ? remainingOffset(state) : 0));
  return state;
}

/** Restore from the visible shot; repeated notifications must not restart the handoff. */
export function setJourneyReduced(state, reduced, quietAnchor) {
  const next = Boolean(reduced);
  if (next === state.reduced) return state;
  state.reduced = next;
  state.elapsed = 0;
  if (next) {
    state.display = progress(quietAnchor, state.target);
    state.offset = 0;
    state.transitioning = false;
  } else {
    state.offset = state.display - state.target;
    state.transitioning = true;
  }
  return state;
}

/** Call for a finite camera handoff even if the environment clock is manually paused. */
export function advanceJourneyPlayback(state, dt) {
  if (!Number.isFinite(dt) || dt <= 0 || state.reduced || !state.transitioning) return state;
  state.elapsed = Math.min(handoffDuration, state.elapsed + dt);
  if (state.elapsed >= handoffDuration) {
    state.display = state.target;
    state.offset = 0;
    state.transitioning = false;
  } else {
    state.display = progress(state.target + remainingOffset(state));
  }
  return state;
}
