// Turns the phone's gyroscope readings into a pendulum period.
// Pure functions (no browser APIs), so they can be tested with node:
//     node --test "tests/js/*.test.mjs"
//
// Why the gyroscope: when the phone swings, its rotation rate around the axis
// perpendicular to the swing plane is the pendulum's angular velocity dθ/dt.
// That goes + then − once per period. Acceleration magnitude peaks twice per
// swing (at both ends), which would give half the period, so we don't use it.

export const AXES = ["alpha", "beta", "gamma"]; // rotationRate fields (degrees per second)
export const MIN_PERIOD = 0.4;  // s; faster than this is shaking, not swinging
export const MAX_PERIOD = 6;    // s; a 9 m string; slower than this is not a swing
const MIN_AMPLITUDE = 3;        // deg/s; below this the phone is basically still

/** The axis that moves the most: the one perpendicular to the swing plane. */
export function pickAxis(samples) {
  let best = AXES[0];
  let bestSpread = -1;
  for (const axis of AXES) {
    const spread = std(samples.map((s) => s[axis]));
    if (spread > bestSpread) [best, bestSpread] = [axis, spread];
  }
  return best;
}

/**
 * Times (in seconds) when the signal crosses zero going upwards (− to +).
 * Two guards against noise:
 * - Hysteresis: after a crossing, the signal must fall below −threshold
 *   before the next crossing counts, so wobbles near zero aren't counted twice.
 * - The signal is smoothed over 3 samples and its offset (gyro bias) removed.
 * `values` and `times` are arrays of the same length.
 */
export function upwardCrossings(times, values) {
  if (values.length < 5) return [];
  const offset = mean(values);
  const x = smooth(values.map((v) => v - offset));
  const threshold = Math.max(MIN_AMPLITUDE, 0.25 * percentile(x.map(Math.abs), 0.9));
  const crossings = [];
  let armed = false; // true once the signal has gone clearly negative
  for (let i = 1; i < x.length; i++) {
    if (x[i] < -threshold) armed = true;
    if (armed && x[i - 1] < 0 && x[i] >= 0) {
      const frac = -x[i - 1] / (x[i] - x[i - 1]);
      crossings.push(times[i - 1] + frac * (times[i] - times[i - 1]));
      armed = false;
    }
  }
  return crossings;
}

/**
 * The full analysis. `samples` are {t (seconds), alpha, beta, gamma}.
 * Returns {axis, swings, period, spread, periods}:
 * - the first swing is discarded (the release is never clean),
 * - periods outside 0.4–6 s are ignored,
 * - periods more than 20% away from the median are ignored (a bump or a catch),
 * - `period` is the average of the rest (null if none), `spread` their standard deviation.
 */
export function analyse(samples) {
  const empty = { axis: null, swings: 0, period: null, spread: null, periods: [] };
  if (samples.length < 5) return empty;
  // Try every axis and keep the one with the most steady swings. Usually that is also
  // the axis that moves most, but a phone on one string can also twist slowly around
  // the string, and that twist must not be mistaken for the swing.
  let best = { ...empty, axis: pickAxis(samples) };
  for (const axis of AXES) {
    const result = analyseAxis(samples, axis);
    if (result.swings > best.swings) best = result;
  }
  return best;
}

function analyseAxis(samples, axis) {
  const none = { axis, swings: 0, period: null, spread: null, periods: [] };
  const values = samples.map((s) => s[axis]);
  if (std(values) < MIN_AMPLITUDE / 2) return none;

  const crossings = upwardCrossings(samples.map((s) => s.t), values);
  const all = [];
  for (let i = 1; i < crossings.length; i++) all.push(crossings[i] - crossings[i - 1]);
  const plausible = all.slice(1).filter((p) => p >= MIN_PERIOD && p <= MAX_PERIOD);
  if (!plausible.length) return none;

  const mid = median(plausible);
  const periods = plausible.filter((p) => Math.abs(p - mid) <= 0.2 * mid);
  return { axis, swings: periods.length, period: mean(periods), spread: std(periods), periods };
}

/** Percentage difference from theory, e.g. +2.3. */
export function percentDiff(measured, theory) {
  return ((measured - theory) / theory) * 100;
}

// ---------- small statistics helpers ----------
function mean(a) {
  return a.reduce((sum, v) => sum + v, 0) / a.length;
}
function std(a) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((sum, v) => sum + (v - m) ** 2, 0) / a.length);
}
function median(a) {
  return percentile(a, 0.5);
}
function percentile(a, p) {
  const sorted = [...a].sort((x, y) => x - y);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}
function smooth(a) {
  return a.map((_, i) => (a[Math.max(0, i - 1)] + a[i] + a[Math.min(a.length - 1, i + 1)]) / 3);
}
