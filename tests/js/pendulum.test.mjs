// Tests for the pendulum physics (spec section 9, acceptance test 2).
// Run from the project folder:  node --test tests/js/

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  exactPeriod, rk4Step, simulatePeriod, theoryPeriod, PeriodMeter, STEP,
} from "../../public/js/pendulum-physics.js";

const close = (actual, expected, tolerance, msg) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${msg}: got ${actual}, expected ${expected} ± ${tolerance}`);

test("small angle: measured period matches 2π√(L/g)", () => {
  const measured = simulatePeriod(1, 9.81, 5);
  close(measured, theoryPeriod(1, 9.81), 0.005 * theoryPeriod(1, 9.81), "L=1 m, 5°");
});

test("simulation matches the exact large-angle period", () => {
  for (const deg of [20, 45, 60]) {
    const exact = exactPeriod(1, 9.81, (deg * Math.PI) / 180);
    close(simulatePeriod(1, 9.81, deg), exact, 0.002, `${deg}°`);
  }
});

test("doubling L raises the period by about √2", () => {
  const ratio = simulatePeriod(1.0, 9.81, 20) / simulatePeriod(0.5, 9.81, 20);
  close(ratio, Math.SQRT2, 0.01, "T(1.0 m) / T(0.5 m)");
});

test("mass does not change the period", () => {
  // Mass is not an input to the physics at all; this documents that on purpose.
  assert.equal(rk4Step.length, 4); // (state, dt, g, L): no mass parameter
  assert.equal(simulatePeriod(1, 9.81, 20), simulatePeriod(1, 9.81, 20));
});

test("Moon gravity gives a longer period (about × 2.46)", () => {
  const earth = simulatePeriod(1, 9.81, 20);
  const moon = simulatePeriod(1, 1.62, 20);
  assert.ok(moon > earth);
  close(moon / earth, Math.sqrt(9.81 / 1.62), 0.01, "Moon / Earth");
});

test("large angles drift above the small-angle theory", () => {
  const T0 = theoryPeriod(1, 9.81);
  const drift5 = simulatePeriod(1, 9.81, 5) / T0 - 1;
  const drift60 = simulatePeriod(1, 9.81, 60) / T0 - 1;
  assert.ok(drift5 < 0.001, `5° drift ${drift5}`);
  assert.ok(drift60 > 0.06 && drift60 < 0.08, `60° drift ${drift60}`); // exact: +7.3%
});

test("RK4 keeps the energy steady over many swings", () => {
  const g = 9.81, L = 1;
  const energy = (s) => 0.5 * L * L * s.omega ** 2 + g * L * (1 - Math.cos(s.theta));
  let s = { theta: 1, omega: 0 };
  const start = energy(s);
  for (let i = 0; i < 60 / STEP; i++) s = rk4Step(s, STEP, g, L); // 60 seconds
  close(energy(s), start, start * 1e-6, "energy after 60 s");
});

test("PeriodMeter waits for two crossings and interpolates", () => {
  const meter = new PeriodMeter();
  assert.equal(meter.period, null);
  // sin wave with period 2 s, sampled every 0.3 s (crossings fall between samples)
  for (let t = 0; t <= 6; t += 0.3) meter.add(t, Math.sin(Math.PI * t - 0.5));
  close(meter.period, 2, 0.01, "sine period");
});

test("formatPercent never shows -0.0%", async () => {
  const { formatPercent } = await import("../../public/js/pendulum-physics.js");
  assert.equal(formatPercent(-0.04), "0.0%");
  assert.equal(formatPercent(2.34), "+2.3%");
  assert.equal(formatPercent(-5.06), "-5.1%");
});
