const stops = [
  { p: 0, camera: [10, 3.8, 22], target: [0, .2, 1], ship: [1.6, .5, 5.5] },
  { p: .18, camera: [5, 2, 14], target: [0, 0, -5], ship: [0, 0, -.5] },
  { p: .38, camera: [1.1, 2.2, -1], target: [0, 0, -17], ship: [.1, 0, -8] },
  { p: .62, camera: [-.7, 2.0, -47], target: [0, 0, -65], ship: [-.8, .2, -55] },
  { p: .80, camera: [3, 2.4, -85], target: [0, 0, -106], ship: [0, 0, -94] },
  { p: 1, camera: [12, 5, -104], target: [0, 0, -128], ship: [0, .2, -119] },
];
const intervals = stops.slice(1).map((stop, index) => stop.p - stops[index].p);
const roles = ['camera', 'target', 'ship'];

function clampProgress(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function endpointTangent(hereInterval, nextInterval, hereSlope, nextSlope) {
  const tangent = ((2 * hereInterval + nextInterval) * hereSlope - hereInterval * nextSlope) / (hereInterval + nextInterval);
  if (Math.sign(tangent) !== Math.sign(hereSlope)) return 0;
  if (Math.sign(hereSlope) !== Math.sign(nextSlope) && Math.abs(tangent) > 3 * Math.abs(hereSlope)) return 3 * hereSlope;
  return tangent;
}

// Shape-preserving cubic Hermite slopes: C1 at stops, without unwanted camera overshoot.
function tangents(values) {
  const slopes = intervals.map((length, index) => (values[index + 1] - values[index]) / length);
  const result = [endpointTangent(intervals[0], intervals[1], slopes[0], slopes[1])];
  for (let index = 1; index < values.length - 1; index++) {
    const previous = slopes[index - 1], next = slopes[index];
    if (previous === 0 || next === 0 || Math.sign(previous) !== Math.sign(next)) {
      result.push(0);
    } else {
      const previousInterval = intervals[index - 1], nextInterval = intervals[index];
      const previousWeight = 2 * nextInterval + previousInterval;
      const nextWeight = nextInterval + 2 * previousInterval;
      result.push((previousWeight + nextWeight) / (previousWeight / previous + nextWeight / next));
    }
  }
  const last = slopes.length - 1;
  result.push(endpointTangent(intervals[last], intervals[last - 1], slopes[last], slopes[last - 1]));
  return result;
}

const tracks = Object.fromEntries(roles.map(role => [role, [0, 1, 2].map(axis => {
  const values = stops.map(stop => stop[role][axis]);
  return { values, tangents: tangents(values) };
})]));

function interpolate(track, segment, t) {
  const t2 = t * t, t3 = t2 * t, length = intervals[segment];
  return (2 * t3 - 3 * t2 + 1) * track.values[segment]
    + (t3 - 2 * t2 + t) * length * track.tangents[segment]
    + (-2 * t3 + 3 * t2) * track.values[segment + 1]
    + (t3 - t2) * length * track.tangents[segment + 1];
}

/** Map document scroll to the portion of the journey that can cross the viewport. */
export function normalizeJourneyProgress(scrollTop, start, height, viewportHeight) {
  if (![scrollTop, start, height, viewportHeight].every(Number.isFinite) || height <= 0 || viewportHeight <= 0) return 0;
  const travel = height - viewportHeight;
  if (travel <= 0) return 0;
  return clampProgress((scrollTop - start) / travel);
}

/** Sample a complete pose directly from progress; reversing or re-entering needs no clock reset. */
export function sampleJourneyPose(value) {
  const p = clampProgress(value);
  let segment = 0;
  while (segment < intervals.length - 1 && p > stops[segment + 1].p) segment++;
  const t = (p - stops[segment].p) / intervals[segment];
  const pose = Object.fromEntries(roles.map(role => [role, tracks[role].map(track => interpolate(track, segment, t))]));
  pose.roll = 0;
  pose.stage = p < .20 ? 0 : p < .44 ? 1 : p < .78 ? 2 : 3;
  return pose;
}
