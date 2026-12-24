export function nextSignalState(state, action) {
  if (action === 'return') return 'observe';
  if (state === 'observe' && action === 'approach') return 'near';
  if (state === 'near' && action === 'awaken') return 'signal';
  return state;
}
