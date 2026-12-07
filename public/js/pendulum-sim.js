// Pendulum Lab (simulation mode): animation, live graph, controls and period readouts.
// The physics itself is in pendulum-physics.js.

import { t, onLangChange } from "./i18n.js";
import { STEP, theoryPeriod, rk4Step, PeriodMeter, formatPercent } from "./pendulum-physics.js";

const DEG = Math.PI / 180;
const GRAPH_SECONDS = 10;    // the graph shows the last 10 s
const SAMPLE_EVERY = 0.02;   // add a graph point every 20 ms
const MAX_FRAME = 0.05;      // never simulate more than 50 ms per frame (e.g. after a tab switch)
const LARGE_ANGLE = 15;      // degrees: above this, explain the drift from theory
const COLORS = { accent: "#0f766e", line: "#d9e2df", text: "#52606d", rod: "#1f2933", ghost: "#9fb3ad" };

export function initPendulumLab() {
  const el = (id) => document.getElementById(id);
  const inputs = {
    length: el("in-length"), mass: el("in-mass"), angle: el("in-angle"),
    gravity: el("in-gravity"), customG: el("in-custom-g"),
  };
  const simCanvas = el("pend-canvas");
  const graphCanvas = el("pend-graph");
  const runBtn = el("btn-run");

  // ---------- State ----------
  let params = readParams();
  let state, time, meter, samples, nextSample;
  let running = false;
  let lastFrame = null;
  let before = null;        // period measured before the last change, for "Before → now"
  let lastMeasured = null;  // latest measured period with the current settings
  let pendingTry = null;    // second half of a "Try this" experiment

  function readParams() {
    const choice = inputs.gravity.value;
    const g = choice === "custom" ? clamp(parseFloat(inputs.customG.value) || 9.81, 0.5, 30) : parseFloat(choice);
    return {
      L: parseFloat(inputs.length.value),
      m: parseFloat(inputs.mass.value),
      theta0: parseFloat(inputs.angle.value),
      g,
    };
  }

  function resetSim() {
    state = { theta: params.theta0 * DEG, omega: 0 };
    time = 0;
    meter = new PeriodMeter();
    samples = [{ t: 0, theta: state.theta }];
    nextSample = SAMPLE_EVERY;
    lastMeasured = null;
    updateReadouts();
    draw();
  }

  // ---------- Controls ----------
  function onParamsChanged() {
    // Keep the old measurement so we can show "Before → now" after the change.
    if (lastMeasured) before = lastMeasured;
    params = readParams();
    updateLabels();
    resetSim();
  }

  function updateLabels() {
    el("val-length").textContent = `${params.L.toFixed(2)} m`;
    el("val-mass").textContent = `${params.m.toFixed(1)} kg`;
    el("val-angle").textContent = `${params.theta0}°`;
    el("custom-g-field").hidden = inputs.gravity.value !== "custom";
  }

  for (const input of [inputs.length, inputs.mass, inputs.angle]) input.addEventListener("input", onParamsChanged);
  inputs.gravity.addEventListener("change", onParamsChanged);
  inputs.customG.addEventListener("change", onParamsChanged);

  function setRunning(on) {
    running = on;
    lastFrame = null;
    runBtn.dataset.i18n = on ? "pend.pause" : "pend.start";
    runBtn.textContent = t(runBtn.dataset.i18n);
    if (on) requestAnimationFrame(frame);
  }

  runBtn.addEventListener("click", () => setRunning(!running));
  el("btn-reset").addEventListener("click", () => { before = null; pendingTry = null; resetSim(); });

  // "Try this": start from a standard setup, change one thing, measure,
  // then make the second change, so only one variable differs between the two runs.
  function standardSetup() {
    inputs.length.value = "1";
    inputs.mass.value = "0.5";
    inputs.angle.value = "20";
    inputs.gravity.value = "9.81";
  }
  const TRIES = {
    length: { first: () => { inputs.length.value = "0.5"; }, second: () => { inputs.length.value = "1"; } },
    mass: { first: () => {}, second: () => { inputs.mass.value = "2"; } },
    moon: { first: () => {}, second: () => { inputs.gravity.value = "1.62"; } },
  };
  document.querySelectorAll("[data-try]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const experiment = TRIES[btn.dataset.try];
      before = null;
      standardSetup();
      experiment.first();
      params = readParams();
      updateLabels();
      resetSim();
      pendingTry = experiment.second;
      setRunning(true);
      simCanvas.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    });
  });

  // ---------- Simulation loop ----------
  function frame(now) {
    if (!running) return;
    const elapsed = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, MAX_FRAME);
    lastFrame = now;

    const steps = Math.round(elapsed / STEP);
    for (let i = 0; i < steps; i++) {
      state = rk4Step(state, STEP, params.g, params.L);
      time += STEP;
      if (meter.add(time, state.theta)) onCrossing();
      if (time >= nextSample) {
        samples.push({ t: time, theta: state.theta });
        nextSample += SAMPLE_EVERY;
      }
    }
    // Forget graph points older than the visible window.
    while (samples.length && samples[0].t < time - GRAPH_SECONDS) samples.shift();

    draw();
    requestAnimationFrame(frame);
  }

  function onCrossing() {
    if (meter.period === null) return;
    lastMeasured = meter.period;
    updateReadouts();
    // Wait for two full periods so the average is steady, then run the second half of a "Try this".
    if (pendingTry && meter.crossings.length >= 3) {
      const second = pendingTry;
      pendingTry = null;
      second();
      onParamsChanged();
    }
  }

  // ---------- Readouts ----------
  function updateReadouts() {
    const theory = theoryPeriod(params.L, params.g);
    el("out-theory").textContent = `${theory.toFixed(3)} s`;
    if (lastMeasured) {
      el("out-measured").textContent = `${lastMeasured.toFixed(3)} s`;
      const diff = ((lastMeasured - theory) / theory) * 100;
      el("out-diff").textContent = formatPercent(diff);
    } else {
      el("out-measured").textContent = t("pend.measuring");
      el("out-diff").textContent = "–";
    }
    el("out-drift").textContent = t(params.theta0 > LARGE_ANGLE ? "pend.drift_large" : "pend.drift_small");
    el("out-compare").textContent = before && lastMeasured
      ? t("pend.compare", { before: before.toFixed(3), after: lastMeasured.toFixed(3), ratio: (lastMeasured / before).toFixed(2) })
      : "";
  }

  // ---------- Drawing ----------
  // Size a canvas for sharp lines on high-density phone screens; returns CSS-pixel size.
  function prepare(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawPendulum() {
    const { ctx, w, h } = prepare(simCanvas);
    const pivot = { x: w / 2, y: h * 0.1 };
    const scale = (h * 0.78) / 2; // 2 m (the longest rope) fills most of the height
    const len = params.L * scale;
    const bobR = 8 + 10 * Math.sqrt(params.m / 2); // a heavier bob is drawn bigger

    // Ceiling
    ctx.fillStyle = COLORS.line;
    ctx.fillRect(pivot.x - 60, pivot.y - 6, 120, 6);

    // Dashed line at the starting angle, for reference
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = COLORS.ghost;
    ctx.lineWidth = 1;
    for (const sign of [1, -1]) {
      const a = sign * params.theta0 * DEG;
      ctx.beginPath();
      ctx.moveTo(pivot.x, pivot.y);
      ctx.lineTo(pivot.x + len * Math.sin(a), pivot.y + len * Math.cos(a));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Rod and bob
    const bob = { x: pivot.x + len * Math.sin(state.theta), y: pivot.y + len * Math.cos(state.theta) };
    ctx.strokeStyle = COLORS.rod;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(bob.x, bob.y);
    ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(bob.x, bob.y, bobR, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, 4, 0, 2 * Math.PI);
    ctx.fillStyle = COLORS.rod;
    ctx.fill();

    // Live numbers in the corner
    ctx.fillStyle = COLORS.text;
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(`t = ${time.toFixed(1)} s`, 10, h - 28);
    ctx.fillText(`θ = ${(state.theta / DEG).toFixed(1)}°`, 10, h - 10);
  }

  function drawGraph() {
    const { ctx, w, h } = prepare(graphCanvas);
    const pad = { left: 34, right: 8, top: 8, bottom: 20 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const maxDeg = Math.ceil((params.theta0 + 5) / 10) * 10;
    const t0 = Math.max(0, time - GRAPH_SECONDS);
    const x = (tt) => pad.left + ((tt - t0) / GRAPH_SECONDS) * plotW;
    const y = (deg) => pad.top + plotH / 2 - (deg / maxDeg) * (plotH / 2);

    // Axes, zero line and labels
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y(0)); ctx.lineTo(w - pad.right, y(0));
    ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, h - pad.bottom);
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${maxDeg}°`, pad.left - 4, y(maxDeg) + 8);
    ctx.fillText("0°", pad.left - 4, y(0) + 4);
    ctx.fillText(`−${maxDeg}°`, pad.left - 4, y(-maxDeg));
    ctx.fillText(`t = ${t0.toFixed(0)}–${(t0 + GRAPH_SECONDS).toFixed(0)} s`, w - pad.right, h - 5);
    ctx.textAlign = "start";

    // The angle curve
    if (samples.length > 1) {
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      samples.forEach((s, i) => {
        const px = x(s.t);
        const py = y(s.theta / DEG);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
  }

  function draw() {
    drawPendulum();
    drawGraph();
  }

  // Redraw when the screen size changes (e.g. phone rotated) or language changes.
  window.addEventListener("resize", draw);
  onLangChange(() => {
    runBtn.textContent = t(runBtn.dataset.i18n);
    updateReadouts();
  });

  updateLabels();
  resetSim();

  // ---------- For "Ask Cikgu" ----------
  // The lab's current numbers: `label` is shown to the student, `key` and `value`
  // are sent to Cikgu (keys in English so the prompt reads the same in both languages).
  function getContext() {
    const theory = theoryPeriod(params.L, params.g);
    const items = [
      { label: t("pend.length"), key: "length", value: `${params.L.toFixed(2)} m` },
      { label: t("pend.mass"), key: "mass", value: `${params.m.toFixed(1)} kg` },
      { label: t("pend.angle"), key: "starting_angle", value: `${params.theta0}°` },
      { label: t("pend.gravity"), key: "gravity", value: `${params.g.toFixed(2)} m/s²` },
      { label: t("pend.theory"), key: "theory_period_small_angle", value: `${theory.toFixed(3)} s` },
    ];
    if (lastMeasured) {
      const diff = ((lastMeasured - theory) / theory) * 100;
      items.push(
        { label: t("pend.measured"), key: "measured_period", value: `${lastMeasured.toFixed(3)} s` },
        { label: t("pend.diff"), key: "difference_from_theory", value: formatPercent(diff) },
      );
    } else {
      items.push({ label: t("pend.measured"), key: "measured_period", value: t("pend.not_measured") });
    }
    if (before && lastMeasured) {
      items.push({ label: t("pend.before"), key: "period_before_last_change", value: `${before.toFixed(3)} s` });
    }
    items.push({ label: t("pend.running"), key: "simulation_running", value: t(running ? "pend.yes" : "pend.no") });
    return items;
  }

  /** Load a length and starting angle (e.g. from the phone sensor) and start swinging. */
  function tryValues({ L, angleDeg }) {
    before = null;
    pendingTry = null;
    inputs.length.value = String(clamp(Math.round(L / 0.05) * 0.05, 0.2, 2).toFixed(2));
    inputs.angle.value = String(clamp(Math.round(angleDeg), 5, 60));
    inputs.gravity.value = "9.81";
    params = readParams();
    updateLabels();
    resetSim();
    setRunning(true);
  }

  return { getContext, pause: () => setRunning(false), tryValues };
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
