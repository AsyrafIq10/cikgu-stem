// Tests for the phone-sensor period analysis, using made-up gyroscope data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, pickAxis, upwardCrossings, percentDiff } from "../../public/js/sensor-signal.js";
import { theoryPeriod } from "../../public/js/pendulum-physics.js";

// A fixed pseudo-random sequence, so the tests always give the same result.
function noise(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647 - 0.5;
  };
}

/**
 * Fake gyroscope readings of a swinging phone: the swing axis (`axis`) carries the
 * angular velocity, the others only noise. 60 samples per second, a bias offset,
 * slow damping and a messy first second (the student letting go).
 */
function fakeSwing({ period, seconds = 25, axis = "gamma", amplitude = 80, noiseLevel = 4, bias = 1.5 }) {
  const rand = noise(7);
  const samples = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const decay = Math.exp(-t / 60);
    let swing = -amplitude * decay * Math.sin((2 * Math.PI * t) / period);
    if (t < 1) swing += 60 * Math.sin(17 * t) * rand(); // the release wobble
    const sample = { t, alpha: noiseLevel * rand(), beta: noiseLevel * rand(), gamma: noiseLevel * rand() };
    sample[axis] += swing + bias;
    samples.push(sample);
  }
  return samples;
}

test("picks the axis that swings", () => {
  assert.equal(pickAxis(fakeSwing({ period: 1.4, axis: "beta" })), "beta");
  assert.equal(pickAxis(fakeSwing({ period: 1.4, axis: "alpha" })), "alpha");
});

test("measures the period of a 0.5 m pendulum within 1%", () => {
  const T = theoryPeriod(0.5, 9.81); // about 1.42 s
  const result = analyse(fakeSwing({ period: T }));
  assert.equal(result.axis, "gamma");
  assert.ok(result.swings >= 10, `swings ${result.swings}`);
  assert.ok(Math.abs(percentDiff(result.period, T)) < 1, `period ${result.period} vs ${T}`);
});

test("measures a long 2 m pendulum too", () => {
  const T = theoryPeriod(2, 9.81); // about 2.84 s
  const result = analyse(fakeSwing({ period: T, seconds: 40 }));
  assert.ok(Math.abs(percentDiff(result.period, T)) < 1);
});

test("noise near zero is not counted as extra swings", () => {
  const T = 1.5;
  const result = analyse(fakeSwing({ period: T, noiseLevel: 12 }));
  assert.ok(Math.abs(percentDiff(result.period, T)) < 2);
  assert.ok(result.periods.every((p) => p > 1.2 && p < 1.8));
});

test("the first swing is thrown away", () => {
  const times = [];
  const values = [];
  for (let t = 0; t < 10; t += 0.01) {
    times.push(t);
    values.push(-50 * Math.sin(2 * Math.PI * t)); // 50 deg/s, period 1 s, crossings at 0.5, 1.5, ...
  }
  const crossings = upwardCrossings(times, values);
  assert.ok(Math.abs(crossings[0] - 0.5) < 0.01);
  const samples = times.map((t, i) => ({ t, alpha: 0, beta: 0, gamma: values[i] }));
  const result = analyse(samples);
  assert.equal(result.swings, crossings.length - 2); // n crossings = n−1 periods, minus the first
});

test("a slow twist around the string is not mistaken for the swing", () => {
  const T = 1.42;
  const samples = fakeSwing({ period: T, axis: "beta", amplitude: 50 });
  // The phone also twists around the string: bigger, but slow (every 5 s).
  samples.forEach((s) => { s.gamma += 120 * Math.sin((2 * Math.PI * s.t) / 5); });
  assert.equal(pickAxis(samples), "gamma"); // moves most...
  const result = analyse(samples);
  assert.equal(result.axis, "beta");        // ...but the swing is on beta
  assert.ok(Math.abs(percentDiff(result.period, T)) < 1);
});

test("a phone lying still gives no period", () => {
  const rand = noise(3);
  const still = [];
  for (let t = 0; t < 10; t += 1 / 60) still.push({ t, alpha: rand(), beta: rand(), gamma: rand() });
  assert.equal(analyse(still).period, null);
  assert.equal(analyse([]).period, null);
});

test("percentDiff", () => {
  assert.equal(percentDiff(1.05, 1), 5.000000000000004);
  assert.ok(percentDiff(0.9, 1) < 0);
});
