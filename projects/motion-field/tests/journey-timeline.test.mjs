import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleJourneyPose, normalizeJourneyProgress } from '../src/journey-timeline.js';

const stops = [
  { p: 0, camera: [10, 3.8, 22], target: [0, .2, 1], ship: [1.6, .5, 5.5] },
  { p: .18, camera: [5, 2, 14], target: [0, 0, -5], ship: [0, 0, -.5] },
  { p: .38, camera: [1.1, 2.2, -1], target: [0, 0, -17], ship: [.1, 0, -8] },
  { p: .62, camera: [-.7, 2.0, -47], target: [0, 0, -65], ship: [-.8, .2, -55] },
  { p: .80, camera: [3, 2.4, -85], target: [0, 0, -106], ship: [0, 0, -94] },
  { p: 1, camera: [12, 5, -104], target: [0, 0, -128], ship: [0, .2, -119] },
];
const roles = ['camera', 'target', 'ship'];
const distance = (a, b) => Math.hypot(...a.map((value, index) => value - b[index]));
const close = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test('scroll progress uses the element start and usable viewport travel, and clamps both ends', () => {
  assert.equal(normalizeJourneyProgress(200, 200, 2600, 600), 0);
  assert.equal(normalizeJourneyProgress(1200, 200, 2600, 600), .5);
  assert.equal(normalizeJourneyProgress(2200, 200, 2600, 600), 1);
  assert.equal(normalizeJourneyProgress(-100, 200, 2600, 600), 0);
  assert.equal(normalizeJourneyProgress(6000, 200, 2600, 600), 1);
});

test('unmeasured, nonfinite or non-scrollable layouts have a safe initial progress', () => {
  for (const args of [
    [100, 0, 600, 600], [100, 0, 500, 600], [100, 0, 0, 600], [100, 0, 2000, 0],
    [NaN, 0, 2000, 600], [100, NaN, 2000, 600], [100, 0, Infinity, 600], [100, 0, 2000, NaN],
  ]) assert.equal(normalizeJourneyProgress(...args), 0);
});

test('the supplied opening, gate, corridor and arrival poses remain exact', () => {
  for (const stop of stops) {
    const pose = sampleJourneyPose(stop.p);
    for (const role of roles) pose[role].forEach((value, axis) => close(value, stop[role][axis]));
  }
});

test('reversing the scroll returns exactly the same pose without history or wall-clock state', () => {
  const before = sampleJourneyPose(.47);
  for (const p of [.8, 1, .6, .2, 0]) sampleJourneyPose(p);
  assert.deepEqual(sampleJourneyPose(.47), before);
  const scrollBack = normalizeJourneyProgress(940, 0, 2600, 600);
  assert.deepEqual(sampleJourneyPose(scrollBack), before);
  before.camera[0] = 999;
  before.ship[1] = 999;
  assert.notEqual(sampleJourneyPose(.47).camera[0], 999);
  assert.notEqual(sampleJourneyPose(.47).ship[1], 999);
});

test('every sampled pose is finite with a valid view direction and modest roll', () => {
  for (let i = 0; i <= 1000; i++) {
    const pose = sampleJourneyPose(i / 1000);
    for (const role of roles) assert.ok(pose[role].every(Number.isFinite));
    assert.ok(distance(pose.camera, pose.target) > 1, `camera and view target collide at ${i / 1000}`);
    assert.ok(distance(pose.camera, pose.ship) > 1, `camera and observer collide at ${i / 1000}`);
    assert.ok(Number.isFinite(pose.roll) && Math.abs(pose.roll) <= .03);
  }
});

test('camera, target and observer positions retain continuous tangents at internal stops', () => {
  const step = 1e-6;
  for (const { p } of stops.slice(1, -1)) {
    const left = sampleJourneyPose(p - step), centre = sampleJourneyPose(p), right = sampleJourneyPose(p + step);
    for (const role of roles) for (let axis = 0; axis < 3; axis++) {
      const arriving = (centre[role][axis] - left[role][axis]) / step;
      const leaving = (right[role][axis] - centre[role][axis]) / step;
      close(arriving, leaving, .02);
    }
  }
});

test('interpolation stays within each segment bounds instead of overshooting a camera stop', () => {
  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i], to = stops[i + 1];
    for (let sample = 0; sample <= 40; sample++) {
      const pose = sampleJourneyPose(from.p + (to.p - from.p) * sample / 40);
      for (const role of roles) for (let axis = 0; axis < 3; axis++) {
        const minimum = Math.min(from[role][axis], to[role][axis]);
        const maximum = Math.max(from[role][axis], to[role][axis]);
        assert.ok(pose[role][axis] >= minimum - 1e-10 && pose[role][axis] <= maximum + 1e-10);
      }
    }
  }
});

test('progress and chapter boundaries stay deterministic for direct links and reverse traversal', () => {
  assert.deepEqual(sampleJourneyPose(NaN), sampleJourneyPose(0));
  assert.deepEqual(sampleJourneyPose(undefined), sampleJourneyPose(0));
  assert.deepEqual(sampleJourneyPose(-100), sampleJourneyPose(0));
  assert.deepEqual(sampleJourneyPose(Infinity), sampleJourneyPose(1));
  assert.deepEqual(sampleJourneyPose(100), sampleJourneyPose(1));
  for (const [p, stage] of [[0, 0], [.19999, 0], [.2, 1], [.43999, 1], [.44, 2], [.77999, 2], [.78, 3], [1, 3]]) {
    assert.equal(sampleJourneyPose(p).stage, stage);
  }
});
