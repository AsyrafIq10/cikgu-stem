// Pendulum physics, with no drawing code, so it can be tested on its own:
//     node --test tests/js/
//
// Equation of motion for a simple pendulum (no friction):
//     θ'' = −(g / L) · sin θ
// Mass does not appear: it cancels out (more mass = more weight, but also more inertia).

export const STEP = 0.001; // seconds per integration step (1 ms)

/** Small-angle theory: T = 2π√(L/g). */
export function theoryPeriod(L, g) {
  return 2 * Math.PI * Math.sqrt(L / g);
}

/**
 * Exact period for any starting angle (radians), using the
 * arithmetic-geometric mean: T = T₀ / AGM(1, cos(θ₀/2)).
 * Used to check the simulation and to explain the large-angle drift.
 */
export function exactPeriod(L, g, theta0) {
  let a = 1;
  let b = Math.cos(theta0 / 2);
  for (let i = 0; i < 20 && Math.abs(a - b) > 1e-15; i++) {
    [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  }
  return theoryPeriod(L, g) / a;
}

/**
 * One RK4 step. `state` is {theta, omega} (radians, radians/second).
 * RK4 samples the slope four times per step, so it stays accurate and keeps
 * the swing from slowly growing or shrinking like a simple Euler step would.
 */
export function rk4Step(state, dt, g, L) {
  const k = g / L;
  const accel = (theta) => -k * Math.sin(theta);

  const a1 = state.omega;
  const b1 = accel(state.theta);
  const a2 = state.omega + (dt / 2) * b1;
  const b2 = accel(state.theta + (dt / 2) * a1);
  const a3 = state.omega + (dt / 2) * b2;
  const b3 = accel(state.theta + (dt / 2) * a2);
  const a4 = state.omega + dt * b3;
  const b4 = accel(state.theta + dt * a3);

  return {
    theta: state.theta + (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4),
    omega: state.omega + (dt / 6) * (b1 + 2 * b2 + 2 * b3 + b4),
  };
}

/**
 * Measures the period from the simulated angle, like a stopwatch would:
 * the time between two zero-crossings in the same direction (− to +).
 * Crossing times are interpolated between steps for accuracy.
 */
export class PeriodMeter {
  constructor(average = 3) {
    this.average = average; // average the last few periods
    this.crossings = [];
    this.prev = null;       // previous {t, theta}
  }

  /** Feed one sample. Returns true when a new crossing was found. */
  add(t, theta) {
    let found = false;
    if (this.prev && this.prev.theta < 0 && theta >= 0) {
      const frac = -this.prev.theta / (theta - this.prev.theta);
      this.crossings.push(this.prev.t + frac * (t - this.prev.t));
      if (this.crossings.length > this.average + 1) this.crossings.shift();
      found = true;
    }
    this.prev = { t, theta };
    return found;
  }

  /** Average period in seconds, or null until two crossings have been seen. */
  get period() {
    const c = this.crossings;
    if (c.length < 2) return null;
    return (c[c.length - 1] - c[0]) / (c.length - 1);
  }
}

/**
 * Run the simulation without drawing and return the measured period.
 * theta0Deg is in degrees. Used by the tests (and handy in the console).
 */
export function simulatePeriod(L, g, theta0Deg, swings = 3) {
  let state = { theta: (theta0Deg * Math.PI) / 180, omega: 0 };
  const meter = new PeriodMeter(swings);
  const maxTime = exactPeriod(L, g, state.theta) * (swings + 2);
  for (let t = 0; t < maxTime; t += STEP) {
    state = rk4Step(state, STEP, g, L);
    meter.add(t + STEP, state.theta);
    if (meter.crossings.length > swings) break;
  }
  return meter.period;
}

/** A percentage with its sign and one decimal: 2.34 -> "+2.3%", -0.04 -> "0.0%" (never "-0.0%"). */
export function formatPercent(value) {
  const shown = value.toFixed(1);
  if (Number(shown) === 0) return "0.0%";
  return `${value > 0 ? "+" : ""}${shown}%`;
}

