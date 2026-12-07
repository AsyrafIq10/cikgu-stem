// Turns the phone's gyroscope readings into pendulum results.
// Pure functions (no browser APIs), so they can be tested with node:
//     node --test "tests/js/*.test.mjs"
//
// Why the gyroscope: when the phone swings, its rotation rate around the axis
// perpendicular to the swing plane is the pendulum's angular velocity dθ/dt.
// That goes + then − once per period. (Acceleration magnitude peaks twice per
// swing, at both ends, which would give half the period, so we don't use it.)

export const AXES = ["alpha", "beta", "gamma"]; // rotationRate fields (degrees per second)
export const MIN_PERIOD = 0.4;  // s; faster than this is shaking, not swinging
export const MAX_PERIOD = 6;    // s; slower than this is not a swing
const MIN_AMPLITUDE = 3;        // deg/s; below this the phone is basically still
const STEADY = 0.15;            // swings in a steady run are within 15% of each other

/** The axis that moves the most (used for the live drawing before swings are found). */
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
 * The offset (gyro bias) is removed and the signal smoothed over 3 samples. Hysteresis:
 * after a crossing, the signal must fall below −threshold before the next one counts,
 * so wobbles near zero aren't counted twice.
 */
export function upwardCrossings(times, values) {
  if (values.length < 5) return [];
  const offset = mean(values);
  const x = smooth(values.map((v) => v - offset));
  const threshold = Math.max(MIN_AMPLITUDE, 0.25 * percentile(x.map(Math.abs), 0.9));
  const crossings = [];
  let armed = false;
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
 * The longest run of back-to-back periods that agree with each other (within 15%).
 * This finds the real swinging and skips the handling before it (picking the phone up,
 * letting go) and after it (catching it), so no countdown is needed.
 * Returns {start, end} indexes into `periods` (end exclusive).
 */
export function steadyRun(periods) {
  const possible = (p) => p >= MIN_PERIOD && p <= MAX_PERIOD;
  let best = { start: 0, end: 0 };
  let start = 0; // the current run is periods[start .. i)
  let sum = 0;
  for (let i = 0; i < periods.length; i++) {
    const p = periods[i];
    const n = i - start;
    const fits = possible(p) && (n === 0 || Math.abs(p - sum / n) <= STEADY * (sum / n));
    if (fits) {
      sum += p;
      continue;
    }
    if (n > best.end - best.start) best = { start, end: i };
    // Begin a new run with this period (or after it, if it can't be a swing at all).
    start = possible(p) ? i : i + 1;
    sum = possible(p) ? p : 0;
  }
  if (periods.length - start > best.end - best.start) best = { start, end: periods.length };
  return best;
}

/**
 * The full analysis. `samples` are {t (seconds), alpha, beta, gamma} from the gyroscope.
 * Tries all three axes and keeps the one with the most steady swings (a phone in a bag can
 * also twist slowly, and that twist must not be mistaken for the swing). Returns:
 * - axis, swings (how many periods were averaged), period (s), spread (s),
 * - amplitudeDeg: how far it swung each side, from the peak rotation rate:
 *   for a swing θ(t) = θ₀·sin(2πt/T), the fastest turning rate is θ₀·2π/T.
 * - startTime: when the steady swinging began (for the graph).
 * The first period of the steady run is dropped: the release is never clean.
 */
export function analyse(samples) {
  const empty = { axis: pickAxis(samples), swings: 0, period: null, spread: null, amplitudeDeg: null, startTime: null, periods: [] };
  if (samples.length < 5) return empty;
  let best = empty;
  for (const axis of AXES) {
    const result = analyseAxis(samples, axis);
    if (result.swings > best.swings) best = result;
  }
  return best;
}

function analyseAxis(samples, axis) {
  const none = { axis, swings: 0, period: null, spread: null, amplitudeDeg: null, startTime: null, periods: [] };
  const values = samples.map((s) => s[axis]);
  if (std(values) < MIN_AMPLITUDE / 2) return none;
  const times = samples.map((s) => s.t);

  const crossings = upwardCrossings(times, values);
  const all = [];
  for (let i = 1; i < crossings.length; i++) all.push(crossings[i] - crossings[i - 1]);
  const run = steadyRun(all);
  const first = run.start + 1; // drop the first swing of the run
  const periods = all.slice(first, run.end);
  if (!periods.length) return none;

  const period = mean(periods);
  // Peak rotation rate in each counted swing → amplitude.
  const offset = mean(values);
  const peaks = [];
  for (let k = first; k < run.end; k++) {
    let peak = 0;
    for (let i = 0; i < times.length; i++) {
      if (times[i] >= crossings[k] && times[i] < crossings[k + 1]) peak = Math.max(peak, Math.abs(values[i] - offset));
    }
    peaks.push(peak);
  }
  const amplitudeDeg = (median(peaks) * period) / (2 * Math.PI);
  return { axis, swings: periods.length, period, spread: std(periods), amplitudeDeg, startTime: crossings[run.start], periods };
}

/**
 * Turning the rotation rate into an angle for the live drawing: subtract a slowly
 * updated bias, then add up rate × time, letting old error fade away (time constant ~3 s)
 * so the drawing never drifts off to one side.
 */
export function makeAngleTracker() {
  let bias = 0;
  let angle = 0;
  let last = null;
  return function update(t, rate) {
    const dt = last === null ? 0 : Math.min(0.1, t - last);
    last = t;
    bias += (rate - bias) * Math.min(1, dt / 6); // bias follows the average over ~6 s
    angle = angle * Math.exp(-dt / 3) + (rate - bias) * dt;
    return angle;
  };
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
