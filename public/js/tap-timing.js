// Tap timing: turns the student's taps into a pendulum period.
// Pure functions (no browser APIs), so they can be tested with node:
//     node --test "tests/js/*.test.mjs"
//
// The student taps each time the swinging object passes the middle going the SAME
// way (e.g. left to right). The time between two such taps is one full period.

export const TARGET_SWINGS = 10; // average this many periods, then stop
export const MIN_GAP = 0.25;     // s; two taps closer than this = one accidental double tap
const KEEP_WITHIN = 0.25;        // ignore a period more than 25% away from the median

/**
 * `taps` are tap times in seconds. Returns:
 * - periods: the time between taps that look right,
 * - ignored: how many were left out (a missed tap gives about 2 × T, an extra tap much less),
 * - period:  their average (null until there is one), spread: their standard deviation.
 */
export function periodsFromTaps(taps) {
  const gaps = [];
  for (let i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
  const real = gaps.filter((g) => g >= MIN_GAP);
  if (!real.length) return { periods: [], ignored: 0, period: null, spread: null };

  const mid = median(real);
  const periods = real.filter((g) => Math.abs(g - mid) <= KEEP_WITHIN * mid);
  return { periods, ignored: real.length - periods.length, period: mean(periods), spread: std(periods) };
}

/** True if a new tap at time `t` should count (not a double tap right after `last`). */
export function acceptTap(last, t) {
  return last === null || t - last >= MIN_GAP;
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
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}
