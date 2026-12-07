// Tests for tap timing, using made-up taps with human reaction-time errors.
import { test } from "node:test";
import assert from "node:assert/strict";
import { periodsFromTaps, acceptTap, MIN_GAP } from "../../public/js/tap-timing.js";
import { theoryPeriod, formatPercent } from "../../public/js/pendulum-physics.js";

// A fixed pseudo-random sequence, so the tests always give the same result.
function noise(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647 - 0.5;
  };
}

/** Taps for `n` periods of length T, each off by up to ±`jitter` seconds (reaction time). */
function fakeTaps(T, n, jitter = 0.08) {
  const rand = noise(5);
  const taps = [];
  for (let i = 0; i <= n; i++) taps.push(3 + i * T + 0.25 + jitter * 2 * rand()); // 0.25 s reaction delay
  return taps;
}

test("10 swings of a 0.5 m pendulum land within 2% of theory", () => {
  const T = theoryPeriod(0.5, 9.81);
  const result = periodsFromTaps(fakeTaps(T, 10));
  assert.equal(result.periods.length, 10);
  assert.equal(result.ignored, 0);
  const diff = ((result.period - T) / T) * 100;
  assert.ok(Math.abs(diff) < 2, `diff ${formatPercent(diff)}`);
  assert.ok(result.spread > 0);
});

test("a missed tap (2 × T) is ignored", () => {
  const T = 1.4;
  const taps = fakeTaps(T, 10, 0.02);
  taps.splice(5, 1); // the student missed one pass
  const result = periodsFromTaps(taps);
  assert.equal(result.ignored, 1);
  assert.equal(result.periods.length, 8);
  assert.ok(Math.abs(result.period - T) < 0.03);
});

test("an extra tap in the middle is ignored", () => {
  const T = 2.0;
  const taps = fakeTaps(T, 6, 0.02);
  taps.splice(3, 0, taps[2] + 1.0); // tapped at the opposite pass by mistake
  const result = periodsFromTaps(taps);
  assert.equal(result.ignored, 2); // splits one period into two half-periods
  assert.ok(Math.abs(result.period - T) < 0.03);
});

test("double taps are refused, and one tap gives no period yet", () => {
  assert.equal(acceptTap(null, 5), true);
  assert.equal(acceptTap(5, 5 + MIN_GAP / 2), false);
  assert.equal(acceptTap(5, 5 + 1.4), true);
  assert.equal(periodsFromTaps([]).period, null);
  assert.equal(periodsFromTaps([3]).period, null);
  assert.equal(periodsFromTaps([3, 4.4]).period, 1.4000000000000004);
});
