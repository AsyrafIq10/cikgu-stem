// Tests for the phone-sensor analysis, using made-up gyroscope data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, pickAxis, steadyRun, makeAngleTracker, percentDiff } from "../../public/js/sensor-signal.js";
import { theoryPeriod, exactPeriod, gravityFrom, fitGravity } from "../../public/js/pendulum-physics.js";

const DEG = Math.PI / 180;

// A fixed pseudo-random sequence, so the tests always give the same result.
function noise(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647 - 0.5;
  };
}

/**
 * Fake gyroscope readings (60 per second) of a phone in a bag swinging with period T and
 * amplitude θ₀ (degrees), on `axis`. Before `start` seconds the student is handling it
 * (random jerks); after `stop` they catch it (more jerks). Plus noise and a bias.
 */
function fakeSwing({ period, amplitude = 15, axis = "gamma", start = 4, stop = 22, end = 26, seed = 7, decay = 60 }) {
  const rand = noise(seed);
  const samples = [];
  for (let t = 0; t < end; t += 1 / 60) {
    let swing;
    if (t < start || t > stop) swing = 150 * rand() + 80 * Math.sin(9 * t + 3 * rand()); // handling
    else {
      const tt = t - start;
      const amp = amplitude * Math.exp(-tt / decay); // air slowly damps the swing
      swing = amp * ((2 * Math.PI) / period) * Math.cos((2 * Math.PI * tt) / period); // dθ/dt in deg/s
    }
    const sample = { t, alpha: 4 * rand(), beta: 4 * rand(), gamma: 4 * rand() };
    sample[axis] += swing + 1.5;
    samples.push(sample);
  }
  return samples;
}

test("finds the steady swinging between messy handling, within 1%", () => {
  const T = theoryPeriod(0.4, 9.81); // a phone in a bag held 40 cm below the hand
  const result = analyse(fakeSwing({ period: T }));
  assert.equal(result.axis, "gamma");
  assert.ok(result.swings >= 10, `swings ${result.swings}`);
  assert.ok(Math.abs(percentDiff(result.period, T)) < 1, `period ${result.period} vs ${T}`);
  assert.ok(result.startTime > 3.5 && result.startTime < 6, `start ${result.startTime}`);
});

test("measures the amplitude from the peak rotation rate", () => {
  const T = 1.3;
  const result = analyse(fakeSwing({ period: T, amplitude: 20, decay: Infinity }));
  assert.ok(Math.abs(result.amplitudeDeg - 20) < 2.5, `amplitude ${result.amplitudeDeg}`);
});

test("a slow twist of the bag is not mistaken for the swing", () => {
  const T = 1.27;
  const samples = fakeSwing({ period: T, axis: "beta", amplitude: 12 });
  samples.forEach((s) => { s.gamma += 120 * Math.sin((2 * Math.PI * s.t) / 5); });
  assert.equal(pickAxis(samples), "gamma"); // the twist moves most...
  const result = analyse(samples);
  assert.equal(result.axis, "beta");        // ...but the swing is on beta
  assert.ok(Math.abs(percentDiff(result.period, T)) < 1);
});

test("steadyRun picks the longest run of agreeing periods", () => {
  //               handling     | steady swings ...              | catch
  const periods = [0.6, 2.9, 0.5, 1.40, 1.42, 1.41, 1.43, 1.40, 0.7, 3.0];
  assert.deepEqual(steadyRun(periods), { start: 3, end: 8 });
  assert.deepEqual(steadyRun([]), { start: 0, end: 0 });
  assert.deepEqual(steadyRun([0.1, 9]), { start: 0, end: 0 }); // nothing possible
});

test("a phone lying still gives no period", () => {
  const rand = noise(3);
  const still = [];
  for (let t = 0; t < 10; t += 1 / 60) still.push({ t, alpha: rand(), beta: rand(), gamma: rand() });
  assert.equal(analyse(still).period, null);
  assert.equal(analyse([]).period, null);
});

test("the angle tracker follows the swing without drifting away", () => {
  const T = 1.4;
  const track = makeAngleTracker();
  let maxLate = 0;
  let meanLate = 0;
  let n = 0;
  for (let t = 0; t < 30; t += 1 / 60) {
    const rate = 15 * ((2 * Math.PI) / T) * Math.cos((2 * Math.PI * t) / T) + 3; // +3 deg/s bias
    const angle = track(t, rate);
    if (t > 20) { maxLate = Math.max(maxLate, Math.abs(angle)); meanLate += angle; n++; }
  }
  assert.ok(maxLate > 13 && maxLate < 19, `swing ${maxLate}`);
  assert.ok(Math.abs(meanLate / n) < 2, `drift ${meanLate / n}`);
});

test("gravity from one run and from a T² vs L line", () => {
  assert.ok(Math.abs(gravityFrom(1, theoryPeriod(1, 9.81)) - 9.81) < 1e-9);
  const runs = [0.3, 0.5, 0.8].map((L) => ({ L, T: theoryPeriod(L, 9.79) * (1 + (L - 0.5) * 0.004) }));
  const fit = fitGravity(runs);
  assert.ok(Math.abs(fit.g - 9.79) < 0.05, `g ${fit.g}`);
  assert.equal(fitGravity(runs.slice(0, 1)), null);
  assert.equal(fitGravity([{ L: 0.5, T: 1.4 }, { L: 0.52, T: 1.45 }]), null); // lengths too close
});

test("exact period at the measured amplitude is a bit longer than small-angle theory", () => {
  assert.ok(exactPeriod(0.5, 9.81, 20 * DEG) > theoryPeriod(0.5, 9.81) * 1.007);
});
