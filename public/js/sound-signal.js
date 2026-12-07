// Sound Lab maths: pitch detection, wavelength, notes and beats.
// Pure functions (no browser APIs), so they can be tested with node:
//     node --test "tests/js/*.test.mjs"

export const MIN_HZ = 70;    // lowest pitch we look for (a low hum)
export const MAX_HZ = 2000;  // highest (a high whistle)
const QUIET_RMS = 0.005;     // below this the microphone is hearing (almost) nothing
const CLEAR = 0.8;           // how alike the waveform must be from one period to the next

/** Speed of sound in air at T °C (m/s). About 331 m/s at 0 °C, +0.6 m/s per degree. */
export function speedOfSound(tempC) {
  return 331.3 + 0.606 * tempC;
}

/** Wavelength λ = v / f (m). */
export function wavelength(v, f) {
  return v / f;
}

/** Two tones close together "beat" (get louder and quieter) |f₁ − f₂| times per second. */
export function beatFrequency(f1, f2) {
  return Math.abs(f1 - f2);
}

/** Root-mean-square size of the samples (how loud, on a 0–1 scale). */
export function rms(samples) {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}

/** Loudness in decibels relative to the loudest possible signal (0 dB). Not calibrated. */
export function decibels(level) {
  return level > 0 ? 20 * Math.log10(level) : -Infinity;
}

const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** The nearest musical note: 440 → {name: "A4", cents: 0}. Cents: how far off (100 cents = one note). */
export function noteName(f) {
  const midi = 69 + 12 * Math.log2(f / 440);
  const nearest = Math.round(midi);
  return {
    name: `${NOTES[((nearest % 12) + 12) % 12]}${Math.floor(nearest / 12) - 1}`,
    cents: Math.round((midi - nearest) * 100),
  };
}

/**
 * Finds the pitch of a sound: how many times per second the waveform repeats.
 *
 * Method (normalised autocorrelation, as in the McLeod pitch method): slide a copy of the
 * wave along itself; when it is shifted by exactly one period, the copy lines up with the
 * original again. We look for the first strong "lines up again" peak. This is better than
 * taking the biggest bar of the spectrum: a hum has strong overtones (2f, 3f, ...), and the
 * biggest bar is often an overtone, which would read 2 or 3 times too high.
 *
 * Returns {frequency (Hz) or null, clarity (0–1), level (rms)}.
 */
export function detectPitch(samples, sampleRate) {
  const level = rms(samples);
  if (level < QUIET_RMS) return { frequency: null, clarity: 0, level };

  const n = samples.length;
  let mean = 0;
  for (const s of samples) mean += s;
  mean /= n;
  const x = Float32Array.from(samples, (s) => s - mean);

  const minLag = Math.max(2, Math.floor(sampleRate / MAX_HZ));
  const maxLag = Math.min(n - 2, Math.ceil(sampleRate / MIN_HZ));
  // nsdf[τ] is +1 when the wave shifted by τ matches perfectly, −1 when it is upside down.
  const nsdf = new Float32Array(maxLag + 2);
  for (let tau = 0; tau <= maxLag + 1; tau++) {
    let acf = 0;
    let energy = 0;
    for (let i = 0; i + tau < n; i++) {
      acf += x[i] * x[i + tau];
      energy += x[i] * x[i] + x[i + tau] * x[i + tau];
    }
    nsdf[tau] = energy > 0 ? (2 * acf) / energy : 0;
  }

  // The highest point of each positive hump after the curve first goes negative.
  const peaks = [];
  let tau = 1;
  while (tau <= maxLag && nsdf[tau] > 0) tau++; // skip the hump around τ = 0
  let best = -1;
  for (; tau <= maxLag; tau++) {
    if (nsdf[tau] > 0) {
      if (best < 0 || nsdf[tau] > nsdf[best]) best = tau;
    } else if (best >= 0) {
      peaks.push(best);
      best = -1;
    }
  }
  if (best >= 0) peaks.push(best);
  const usable = peaks.filter((p) => p >= minLag); // above MAX_HZ is not a hum or whistle
  if (!usable.length) return { frequency: null, clarity: 0, level };

  // Take the FIRST peak that is nearly as high as the highest one (the fundamental),
  // not simply the highest (which might be two periods along).
  const top = Math.max(...usable.map((p) => nsdf[p]));
  const pick = usable.find((p) => nsdf[p] >= 0.9 * top);
  const clarity = nsdf[pick];
  if (clarity < CLEAR) return { frequency: null, clarity, level };

  // Fit a parabola through the peak and its neighbours for a lag between samples.
  const [a, b, c] = [nsdf[pick - 1], nsdf[pick], nsdf[pick + 1]];
  const shift = (a - c) / (2 * (a - 2 * b + c)) || 0;
  return { frequency: sampleRate / (pick + shift), clarity, level };
}

/**
 * Steadies a jumpy reading: the median of the last few values.
 * Returns a function: feed it each new reading (or null), get the steady value back.
 */
export function makeSmoother(size = 5) {
  const recent = [];
  return function add(value) {
    if (value === null) {
      recent.length = 0;
      return null;
    }
    recent.push(value);
    if (recent.length > size) recent.shift();
    const sorted = [...recent].sort((p, q) => p - q);
    return sorted[Math.floor(sorted.length / 2)];
  };
}

// ---------- Resonance tube experiment ----------

/**
 * End correction: the air "sticks out" a little past the open end of a tube, so the
 * vibrating air column is longer than the ruler says, by about 0.3 × the tube's diameter.
 */
export const END_FACTOR = 0.3;

/**
 * The lowest note of a tube closed at one end (water at the bottom, open at the top).
 * A quarter of a wavelength fits in the tube: f = v / 4(L + e). Lengths in metres.
 */
export function closedTubeFrequency(v, length, diameter = 0) {
  return v / (4 * (length + END_FACTOR * diameter));
}

/** The speed of sound from one tube: v = 4f(L + e). */
export function speedFromTube(frequency, length, diameter = 0) {
  return 4 * frequency * (length + END_FACTOR * diameter);
}

/**
 * The best straight line y = slope·x + intercept through [x, y] points (least squares).
 * r2 (0–1) says how well the points lie on the line. Returns null if it cannot be drawn.
 */
export function fitLine(points) {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((s, [x]) => s + x, 0) / n;
  const my = points.reduce((s, [, y]) => s + y, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of points) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
    syy += (y - my) ** 2;
  }
  if (sxx === 0) return null; // all at the same x: no slope
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : 1 };
}

export const MIN_LENGTH_SPREAD = 0.05; // the lengths must differ by at least 5 cm

/**
 * The speed of sound from several tube runs [{length (m), frequency (Hz)}], by a graph.
 * Since f = v / 4(L + e):   1/f = (4/v)·L + 4e/v
 * so 1/f against L is a straight line with slope 4/v; v = 4 / slope, and the line also
 * gives the end correction e = intercept / slope (which a ruler cannot measure).
 * Returns {speed, endCorrection, r2, slope, intercept} or {error: "need_two" | "spread" | "slope"}.
 */
export function speedFromTubes(runs) {
  if (runs.length < 2) return { error: "need_two" };
  const lengths = runs.map((r) => r.length);
  if (Math.max(...lengths) - Math.min(...lengths) < MIN_LENGTH_SPREAD) return { error: "spread" };
  const fit = fitLine(runs.map((r) => [r.length, 1 / r.frequency]));
  if (!fit || fit.slope <= 0) return { error: "slope" }; // a longer tube must give a lower note
  return { speed: 4 / fit.slope, endCorrection: fit.intercept / fit.slope, ...fit };
}
