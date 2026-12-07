// Pendulum Lab, phone sensor mode: the phone (in a plastic bag) is the pendulum bob.
// We read the gyroscope through the `devicemotion` event, find the steady swinging by
// ourselves (no countdown), and turn the period into the student's own value of g.
// The maths is in sensor-signal.js and pendulum-physics.js (tested with node).
//
// Needs HTTPS (or localhost). On iPhone, Safari asks for permission, and
// DeviceMotionEvent.requestPermission() must be called straight from a tap.

import { t, getLang, onLangChange } from "./i18n.js";
import { theoryPeriod, exactPeriod, gravityFrom, fitGravity, formatPercent } from "./pendulum-physics.js";
import { AXES, analyse, pickAxis, makeAngleTracker, percentDiff } from "./sensor-signal.js";

const G = 9.81;
const DEG = Math.PI / 180;
const TARGET_SWINGS = 10;    // stop by itself after this many steady swings
const MAX_SECONDS = 90;      // ...or after a minute and a half
const CHECK_SENSOR_MS = 2000; // no gyroscope reading by then = no sensor
const GRAPH_SECONDS = 8;
const RUNS_KEY = "ck-pend-runs";
const MAX_RUNS = 12;
const COLORS = { accent: "#0f766e", line: "#d9e2df", text: "#52606d", rod: "#1f2933", ghost: "#9fb3ad", theory: "#9a3412" };

/**
 * Sets up the sensor panel.
 * - onUnavailable(messageKey): this device has no usable sensor; go back to the simulation.
 * - onTrySim({L, amplitudeDeg}): open the simulation with the student's own numbers.
 * Returns { getContext, stop }.
 */
export function initSensorMode({ onUnavailable, onTrySim }) {
  const el = (id) => document.getElementById(id);
  const lengthInput = el("in-sensor-length");
  const startBtn = el("sen-start");
  const stopBtn = el("sen-stop");
  const status = el("sen-status");
  const anim = el("sen-anim");
  const graph = el("sen-graph");
  const fitCanvas = el("sen-fit");

  let phase = "idle";      // idle → listening → done
  let samples = [];        // {t, alpha, beta, gamma} while listening
  let result = null;       // latest analyse() result
  let L = readLength();
  let sawSensor = false;
  let timers = [];
  let audio = null;
  let wakeLock = null;
  let trackers = null;     // one angle tracker per axis, for the live drawing
  let angles = [];         // {t, deg} for the live graph
  let displayAxis = "gamma";
  let lastSwings = 0;
  let statusKey = "sen.ready";
  let statusVars = {};
  let runs = loadRuns();

  function readLength() {
    const value = parseFloat(lengthInput.value);
    return value >= 0.1 && value <= 3 ? value : null;
  }

  function setStatus(key, vars = {}) {
    statusKey = key;
    statusVars = vars;
    status.textContent = t(key, vars);
  }

  // ---------- Sensor events ----------
  function onMotion(event) {
    const r = event.rotationRate;
    if (!r || r.alpha === null || r.beta === null || r.gamma === null) return;
    sawSensor = true;
    if (phase !== "listening") return;
    const time = event.timeStamp / 1000; // ms since page load → s
    const sample = { t: time, alpha: r.alpha, beta: r.beta, gamma: r.gamma };
    samples.push(sample);
    // The live drawing: turn each axis's rotation rate into an angle; show the swinging one.
    const now = {};
    for (const axis of AXES) now[axis] = trackers[axis](time, sample[axis]);
    angles.push({ t: time, deg: now[displayAxis] });
    while (angles.length && angles[0].t < time - GRAPH_SECONDS) angles.shift();
  }

  async function askPermission() {
    // iPhone/iPad (and some new browsers): an explicit permission prompt.
    if (typeof DeviceMotionEvent.requestPermission !== "function") return true;
    try {
      return (await DeviceMotionEvent.requestPermission()) === "granted";
    } catch {
      return false;
    }
  }

  // ---------- Start / stop ----------
  startBtn.addEventListener("click", async () => {
    L = readLength();
    if (L === null) {
      setStatus("sen.bad_length");
      lengthInput.focus();
      return;
    }
    if (!window.isSecureContext || typeof DeviceMotionEvent === "undefined") {
      onUnavailable("sen.unavailable");
      return;
    }
    audio ??= makeAudio(); // browsers only allow sound that starts from a tap
    if (!(await askPermission())) {
      setStatus("sen.denied");
      return;
    }

    clearTimers();
    samples = [];
    angles = [];
    result = null;
    lastSwings = 0;
    sawSensor = false;
    trackers = Object.fromEntries(AXES.map((axis) => [axis, makeAngleTracker()]));
    window.addEventListener("devicemotion", onMotion);
    await keepScreenOn(true);
    setPhase("listening");
    setStatus("sen.listening");
    updateReadouts();

    timers.push(setTimeout(() => {
      if (!sawSensor) {
        finish(false);
        onUnavailable("sen.no_sensor");
      }
    }, CHECK_SENSOR_MS));
    timers.push(setInterval(checkProgress, 400));
    timers.push(setTimeout(() => finish(true), MAX_SECONDS * 1000));
    requestAnimationFrame(drawLoop);
  });

  stopBtn.addEventListener("click", () => finish(true));

  function checkProgress() {
    result = analyse(samples);
    if (result.swings) displayAxis = result.axis;
    else if (samples.length > 30) displayAxis = pickAxis(samples.slice(-180)); // last ~3 s
    if (result.swings > lastSwings) {
      beep(1320, 40); // one tick per new swing, so the student needn't look at the screen
      lastSwings = result.swings;
    }
    if (result.swings) setStatus("sen.progress", { n: result.swings, total: TARGET_SWINGS });
    updateReadouts();
    if (result.swings >= TARGET_SWINGS) finish(true);
  }

  /** Stop listening. `showResult` false = cancelled (no message about the result). */
  function finish(showResult) {
    if (phase !== "listening") return;
    clearTimers();
    window.removeEventListener("devicemotion", onMotion);
    keepScreenOn(false);
    if (showResult) result = analyse(samples);
    const ok = showResult && result?.period;
    setPhase(ok ? "done" : "idle");
    updateReadouts();
    draw();
    if (!showResult) {
      setStatus("sen.ready");
      return;
    }
    if (!ok) {
      setStatus("sen.no_swings");
      beep(330, 400);
      return;
    }
    const g = gravityFrom(L, result.period);
    saveRun({ L, T: result.period, amp: result.amplitudeDeg, g });
    setStatus(result.swings < 4 ? "sen.done_few" : "sen.done", { n: result.swings });
    beep(880, 120);
    setTimeout(() => beep(1175, 180), 180);
    say(t("sen.say", { T: result.period.toFixed(2), g: g.toFixed(1) }));
  }

  function setPhase(next) {
    phase = next;
    const busy = phase === "listening";
    startBtn.hidden = busy;
    stopBtn.hidden = !busy;
    lengthInput.disabled = busy;
    el("sen-to-sim").disabled = !(result?.period && !busy);
    startBtn.dataset.i18n = phase === "done" ? "sen.again" : "pend.start";
    startBtn.textContent = t(startBtn.dataset.i18n);
  }

  function clearTimers() {
    timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    timers = [];
  }

  el("sen-to-sim").addEventListener("click", () => {
    if (result?.period) onTrySim({ L, amplitudeDeg: result.amplitudeDeg });
  });

  lengthInput.addEventListener("input", () => {
    const value = readLength();
    if (value !== null && phase !== "done") L = value;
    updateReadouts();
    draw();
  });

  // ---------- Readouts ----------
  function updateReadouts() {
    const theory = L ? theoryPeriod(L, G) : null;
    el("sen-theory").textContent = theory ? `${theory.toFixed(3)} s` : "–";
    const r = result?.period ? result : null;
    const exact = r && L ? exactPeriod(L, G, r.amplitudeDeg * DEG) : null;
    el("sen-measured").textContent = r ? `${r.period.toFixed(3)} s` : phase === "listening" ? t("pend.measuring") : "–";
    el("sen-exact").textContent = exact ? `${exact.toFixed(3)} s` : "–";
    el("sen-diff").textContent = exact ? formatPercent(percentDiff(r.period, exact)) : "–";
    el("sen-amp").textContent = r ? `${r.amplitudeDeg.toFixed(0)}°` : "–";
    el("sen-g").textContent = r && L ? `${gravityFrom(L, r.period).toFixed(2)} m/s²` : "–";
  }

  // ---------- Saved runs and the T² vs L graph ----------
  function loadRuns() {
    try {
      const saved = JSON.parse(localStorage.getItem(RUNS_KEY) || "[]");
      return Array.isArray(saved) ? saved.filter((r) => r.L > 0 && r.T > 0).slice(-MAX_RUNS) : [];
    } catch {
      return [];
    }
  }

  function saveRun(run) {
    runs = [...runs, run].slice(-MAX_RUNS);
    localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
    renderRuns();
  }

  el("sen-clear").addEventListener("click", () => {
    runs = [];
    localStorage.removeItem(RUNS_KEY);
    renderRuns();
  });

  function renderRuns() {
    const body = el("sen-runs");
    body.replaceChildren(...runs.map((r) => {
      const row = document.createElement("tr");
      for (const text of [`${r.L.toFixed(2)} m`, `${r.T.toFixed(3)} s`, `${(r.amp ?? 0).toFixed(0)}°`, `${r.g.toFixed(2)}`]) {
        const cell = document.createElement("td");
        cell.textContent = text;
        row.append(cell);
      }
      return row;
    }));
    if (!runs.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.className = "muted";
      cell.textContent = t("sen.no_runs");
      row.append(cell);
      body.append(row);
    }
    el("sen-clear").hidden = !runs.length;
    const fit = fitGravity(runs);
    el("sen-fit-result").textContent = fit
      ? t("sen.fit_result", { g: fit.g.toFixed(2), diff: formatPercent(percentDiff(fit.g, G)) })
      : t(runs.length ? "sen.fit_more" : "sen.fit_none");
    drawFit(fit);
  }

  function drawFit(fit) {
    const c = prepare(fitCanvas);
    if (!c) return;
    const { ctx, w, h } = c;
    const pad = { left: 40, right: 10, top: 10, bottom: 22 };
    const maxL = Math.max(1, ...runs.map((r) => r.L)) * 1.1;
    const maxT2 = Math.max(4 * Math.PI ** 2 * maxL / G, ...runs.map((r) => r.T ** 2)) * 1.1;
    const x = (v) => pad.left + (v / maxL) * (w - pad.left - pad.right);
    const y = (v) => h - pad.bottom - (v / maxT2) * (h - pad.top - pad.bottom);

    axes(ctx, pad, w, h);
    ctx.fillStyle = COLORS.text;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("L (m)", (pad.left + w) / 2, h - 4);
    for (const v of [0.5, 1, 1.5, 2, 2.5, 3].filter((v) => v < maxL)) ctx.fillText(String(v), x(v), h - pad.bottom + 12);
    ctx.save();
    ctx.translate(11, (pad.top + h - pad.bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("T² (s²)", 0, 0);
    ctx.restore();

    // Theory line (g = 9.81), dashed; the student's best-fit line, solid.
    const line = (slope, color, dash) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x(0), y(0));
      ctx.lineTo(x(maxL), y(slope * maxL));
      ctx.stroke();
      ctx.setLineDash([]);
    };
    line((4 * Math.PI ** 2) / G, COLORS.theory, [6, 4]);
    if (fit) line(fit.slope, COLORS.accent, []);
    ctx.fillStyle = COLORS.accent;
    for (const r of runs) {
      ctx.beginPath();
      ctx.arc(x(r.L), y(r.T ** 2), 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  // ---------- Live drawing: a pendulum that copies the phone, and the angle graph ----------
  function drawLoop() {
    draw();
    if (phase === "listening") requestAnimationFrame(drawLoop);
  }

  function draw() {
    drawAnim();
    drawGraph();
  }

  function drawAnim() {
    const c = prepare(anim);
    if (!c) return;
    const { ctx, w, h } = c;
    const angle = (angles.length ? angles[angles.length - 1].deg : 0) * DEG;
    const pivot = { x: w / 2, y: h * 0.12 };
    const len = Math.min(h * 0.62, (h * 0.62) * ((L ?? 0.4) / 0.6)); // 60 cm fills the space
    const bob = { x: pivot.x + len * Math.sin(angle), y: pivot.y + len * Math.cos(angle) };

    // Hand (the pivot)
    ctx.fillStyle = COLORS.line;
    ctx.beginPath();
    ctx.ellipse(pivot.x, pivot.y - 8, 22, 12, 0, 0, 2 * Math.PI);
    ctx.fill();
    // Dashed lines at the measured swing angle
    if (result?.amplitudeDeg) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = COLORS.ghost;
      ctx.lineWidth = 1;
      for (const sign of [1, -1]) {
        const a = sign * result.amplitudeDeg * DEG;
        ctx.beginPath();
        ctx.moveTo(pivot.x, pivot.y);
        ctx.lineTo(pivot.x + len * Math.sin(a), pivot.y + len * Math.cos(a));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    // Bag handles and the phone, tilted with the swing
    ctx.strokeStyle = COLORS.rod;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(bob.x, bob.y);
    ctx.stroke();
    ctx.save();
    ctx.translate(bob.x, bob.y);
    ctx.rotate(-angle);
    ctx.fillStyle = COLORS.accent;
    roundRect(ctx, -13, -4, 26, 46, 5);
    ctx.fill();
    ctx.fillStyle = "#e6f4f1";
    roundRect(ctx, -10, 1, 20, 34, 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = COLORS.text;
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(`θ = ${(angle / DEG).toFixed(0)}°`, 10, h - 10);
    if (phase === "listening") {
      ctx.textAlign = "right";
      ctx.fillStyle = COLORS.accent;
      ctx.fillText(`● ${t("sen.live")}`, w - 10, 20);
      ctx.textAlign = "start";
    }
  }

  function drawGraph() {
    const c = prepare(graph);
    if (!c) return;
    const { ctx, w, h } = c;
    const pad = { left: 34, right: 8, top: 8, bottom: 18 };
    axes(ctx, pad, w, h, true);
    const end = angles.length ? angles[angles.length - 1].t : 0;
    const peak = Math.max(20, ...angles.map((a) => Math.abs(a.deg)));
    const maxDeg = Math.ceil(peak / 10) * 10;
    const x = (tt) => pad.left + ((tt - (end - GRAPH_SECONDS)) / GRAPH_SECONDS) * (w - pad.left - pad.right);
    const y = (deg) => pad.top + (h - pad.top - pad.bottom) / 2 - (deg / maxDeg) * ((h - pad.top - pad.bottom) / 2);
    ctx.fillStyle = COLORS.text;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${maxDeg}°`, pad.left - 4, y(maxDeg) + 8);
    ctx.fillText("0°", pad.left - 4, y(0) + 4);
    ctx.fillText(`−${maxDeg}°`, pad.left - 4, y(-maxDeg));
    ctx.fillText(t("sen.graph_axis", { s: GRAPH_SECONDS }), w - pad.right, h - 4);
    ctx.textAlign = "start";
    if (angles.length < 2) return;
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    angles.forEach((a, i) => (i ? ctx.lineTo(x(a.t), y(a.deg)) : ctx.moveTo(x(a.t), y(a.deg))));
    ctx.stroke();
  }

  // Size a canvas for sharp lines; returns null while it is hidden.
  function prepare(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return null;
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function axes(ctx, pad, w, h, middle = false) {
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const baseY = middle ? (pad.top + h - pad.bottom) / 2 : h - pad.bottom;
    ctx.moveTo(pad.left, baseY);
    ctx.lineTo(w - pad.right, baseY);
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, h - pad.bottom);
    ctx.stroke();
  }

  window.addEventListener("resize", () => { draw(); drawFit(fitGravity(runs)); });

  // ---------- Sound, voice and screen ----------
  function makeAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    ctx.resume?.();
    return ctx;
  }

  function beep(freq, ms) {
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  }

  // Read the result aloud in the page language, if the phone has a voice for it.
  function say(text) {
    if (!el("sen-speak").checked || !("speechSynthesis" in window)) return;
    const want = getLang() === "bm" ? "ms" : "en";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(want));
    if (!voice && want === "ms") return; // no Malay voice: the beeps and the screen are enough
    const speech = new SpeechSynthesisUtterance(text);
    if (voice) speech.voice = voice;
    speech.lang = voice?.lang || "en-US";
    speechSynthesis.speak(speech);
  }

  // Stop the screen from going dark mid-measurement (where the browser supports it).
  async function keepScreenOn(on) {
    try {
      if (on && "wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
      else if (!on && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch {
      wakeLock = null; // not allowed (e.g. battery saver); the measurement still works
    }
  }

  onLangChange(() => {
    setStatus(statusKey, statusVars);
    startBtn.textContent = t(startBtn.dataset.i18n);
    updateReadouts();
    renderRuns();
    draw();
  });

  setStatus("sen.ready");
  updateReadouts();
  renderRuns();
  draw();
  if ("speechSynthesis" in window) speechSynthesis.getVoices(); // Chrome loads the voice list lazily

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const theory = L ? theoryPeriod(L, G) : null;
    const items = [
      { label: t("pend.mode_label"), key: "mode", value: t("pend.mode_sensor") },
      { label: t("pend.length"), key: "length", value: L ? `${L.toFixed(2)} m` : "–" },
      { label: t("pend.theory"), key: "theory_period_small_angle", value: theory ? `${theory.toFixed(3)} s` : "–" },
    ];
    if (result?.period && L) {
      const exact = exactPeriod(L, G, result.amplitudeDeg * DEG);
      items.push(
        { label: t("pend.measured"), key: "measured_period", value: `${result.period.toFixed(3)} s` },
        { label: t("sen.amplitude"), key: "swing_amplitude", value: `${result.amplitudeDeg.toFixed(0)}°` },
        { label: t("sen.exact"), key: "theory_period_at_that_amplitude", value: `${exact.toFixed(3)} s` },
        { label: t("sen.diff_exact"), key: "difference_from_amplitude_theory", value: formatPercent(percentDiff(result.period, exact)) },
        { label: t("sen.g"), key: "measured_g", value: `${gravityFrom(L, result.period).toFixed(2)} m/s²` },
        { label: t("sen.swings"), key: "swings_averaged", value: String(result.swings) },
      );
    } else {
      items.push({ label: t("pend.measured"), key: "measured_period", value: t("pend.not_measured") });
    }
    const fit = fitGravity(runs);
    if (fit) items.push({ label: t("sen.fit_label_short"), key: "g_from_T2_vs_L_graph", value: `${fit.g.toFixed(2)} m/s² (${runs.length} runs)` });
    return items;
  }

  return { getContext, stop: () => finish(false) };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
