// Tests for the Sound Lab maths, using made-up microphone samples.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  detectPitch, noteName, speedOfSound, wavelength, beatFrequency, decibels, makeSmoother,
  closedTubeFrequency, speedFromTube, fitLine, speedFromTubes,
} from "../../public/js/sound-signal.js";

const RATE = 48000;
const SIZE = 2048; // what the lab analyses each time (about 43 ms)

// A fixed pseudo-random sequence, so the tests always give the same result.
function noise(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647 - 0.5;
  };
}

/** `parts` are [frequency, amplitude] pairs added together, plus a little noise. */
function tone(parts, noiseLevel = 0.01) {
  const rand = noise(9);
  const out = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    const t = i / RATE;
    out[i] = parts.reduce((sum, [f, a]) => sum + a * Math.sin(2 * Math.PI * f * t), 0) + noiseLevel * rand();
  }
  return out;
}

const close = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test("a pure tone (tuning fork, whistle) within 0.5 Hz", () => {
  for (const f of [110, 256, 440, 523.25, 1000, 1760]) close(detectPitch(tone([[f, 0.3]]), RATE).frequency, f, 0.5);
});

test("a hum with strong overtones reads the fundamental, not an overtone", () => {
  // 150 Hz hum whose 2nd and 3rd harmonics are louder than the fundamental itself.
  const hum = tone([[150, 0.1], [300, 0.25], [450, 0.2], [600, 0.1]]);
  close(detectPitch(hum, RATE).frequency, 150, 1);
});

test("silence and noise give no pitch", () => {
  assert.equal(detectPitch(new Float32Array(SIZE), RATE).frequency, null);
  const rand = noise(4);
  const hiss = Float32Array.from({ length: SIZE }, () => 0.3 * rand());
  const result = detectPitch(hiss, RATE);
  assert.equal(result.frequency, null);
  assert.ok(result.level > 0.05); // loud, but not a pitch
});

test("works at 44.1 kHz too (many phones)", () => {
  const rand = noise(2);
  const samples = Float32Array.from({ length: SIZE }, (_, i) => 0.2 * Math.sin((2 * Math.PI * 330 * i) / 44100) + 0.01 * rand());
  close(detectPitch(samples, 44100).frequency, 330, 0.5);
});

test("note names", () => {
  assert.deepEqual(noteName(440), { name: "A4", cents: 0 });
  assert.deepEqual(noteName(261.63), { name: "C4", cents: 0 });
  assert.equal(noteName(452).name, "A4");
  assert.ok(noteName(452).cents > 40);
  assert.equal(noteName(110).name, "A2");
});

test("speed of sound, wavelength, beats, decibels", () => {
  close(speedOfSound(0), 331.3, 0.01);
  close(speedOfSound(30), 349.5, 0.1); // a warm Malaysian classroom
  close(wavelength(343, 343), 1, 1e-9);
  close(wavelength(speedOfSound(20), 440), 0.78, 0.01);
  assert.equal(beatFrequency(440, 443), 3);
  assert.equal(decibels(1), 0);
  close(decibels(0.1), -20, 1e-9);
});

test("the smoother ignores one odd reading", () => {
  const smooth = makeSmoother(5);
  [440, 441, 880, 440].forEach((v) => smooth(v));
  close(smooth(439), 440, 1);
  assert.equal(smooth(null), null);
});

test("closed tube: f = v / 4(L + 0.3d), and back again", () => {
  close(closedTubeFrequency(340, 0.25), 340, 1e-9);           // λ/4 = 25 cm -> λ = 1 m
  close(closedTubeFrequency(340, 0.25, 0.05), 340 / 1.06, 1e-9); // + 1.5 cm end correction
  close(speedFromTube(340 / 1.06, 0.25, 0.05), 340, 1e-9);
});

test("fitLine finds a straight line and how good it is", () => {
  const fit = fitLine([[0, 1], [1, 3], [2, 5]]);
  close(fit.slope, 2, 1e-12);
  close(fit.intercept, 1, 1e-12);
  close(fit.r2, 1, 1e-12);
  assert.equal(fitLine([[1, 1]]), null);
  assert.equal(fitLine([[1, 1], [1, 2]]), null);
});

test("speed of sound from the 1/f against L graph, with end correction", () => {
  // Made-up runs from a 4 cm wide tube at v = 349.5 m/s (e = 1.2 cm), with small errors.
  const v = 349.5;
  const runs = [0.1, 0.15, 0.2, 0.3].map((L, i) => ({
    length: L,
    frequency: closedTubeFrequency(v, L, 0.04) * [1.005, 0.997, 1.002, 0.998][i],
  }));
  const result = speedFromTubes(runs);
  close(result.speed, v, 5);
  close(result.endCorrection, 0.012, 0.004);
  assert.ok(result.r2 > 0.99);
});

test("speedFromTubes says what is missing", () => {
  assert.equal(speedFromTubes([{ length: 0.2, frequency: 400 }]).error, "need_two");
  assert.equal(speedFromTubes([{ length: 0.2, frequency: 400 }, { length: 0.22, frequency: 370 }]).error, "spread");
  assert.equal(speedFromTubes([{ length: 0.1, frequency: 400 }, { length: 0.3, frequency: 800 }]).error, "slope");
});
