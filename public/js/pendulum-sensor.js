// Pendulum Lab, real pendulum mode: the student's phone is the pendulum bob.
// We read the gyroscope through the `devicemotion` event and time the swings.
// The maths is in sensor-signal.js (tested with node); this file is the page side.
//
// Needs HTTPS (or localhost). On iPhone, Safari asks for permission, and
// DeviceMotionEvent.requestPermission() must be called straight from a tap.

import { t, onLangChange } from "./i18n.js";
import { theoryPeriod, formatPercent } from "./pendulum-physics.js";
import { analyse, pickAxis, percentDiff } from "./sensor-signal.js";

const G = 9.81;
const COUNTDOWN = 5;        // seconds to let the phone hang still before recording
const TARGET_SWINGS = 10;   // stop by itself after this many good swings
const MAX_SECONDS = 60;     // ...or after a minute
const CHECK_SENSOR_MS = 2000; // no gyroscope reading by then = no sensor
const GRAPH_SECONDS = 10;
const COLORS = { accent: "#0f766e", line: "#d9e2df", text: "#52606d" };

/**
 * Sets up the sensor panel. `onUnavailable(messageKey)` is called when this phone
 * has no usable sensor, so the page can go back to the simulation.
 * Returns { getContext, stop }.
 */
export function initSensorMode({ onUnavailable }) {
  const el = (id) => document.getElementById(id);
  const lengthInput = el("in-sensor-length");
  const startBtn = el("sen-start");
  const stopBtn = el("sen-stop");
  const status = el("sen-status");
  const graph = el("sen-graph");

  let phase = "idle";   // idle → countdown → recording → done
  let samples = [];     // {t, alpha, beta, gamma} while recording
  let result = null;    // latest analyse() result
  let L = readLength();
  let sawSensor = false;
  let timers = [];
  let audio = null;
  let wakeLock = null;
  let statusKey = "sen.ready";
  let statusVars = {};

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
    if (phase !== "recording") return;
    // event.timeStamp is in milliseconds since the page loaded.
    samples.push({ t: event.timeStamp / 1000, alpha: r.alpha, beta: r.beta, gamma: r.gamma });
  }

  async function askPermission() {
    // iPhone/iPad: an explicit permission prompt. Android: nothing to ask.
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
    // Make the beeper now: browsers only allow sound that starts from a tap.
    audio ??= makeAudio();
    if (!(await askPermission())) {
      setStatus("sen.denied");
      return;
    }

    clearTimers();
    samples = [];
    result = null;
    sawSensor = false;
    window.addEventListener("devicemotion", onMotion);
    await keepScreenOn(true);
    setPhase("countdown");
    updateReadouts();

    // Count down 5, 4, 3, 2, 1 while the phone settles.
    for (let i = 0; i < COUNTDOWN; i++) {
      timers.push(setTimeout(() => setStatus("sen.countdown", { n: COUNTDOWN - i }), i * 1000));
    }
    // No gyroscope readings at all after 2 s: this device has no (usable) sensor.
    timers.push(setTimeout(() => {
      if (!sawSensor) {
        finish(false);
        onUnavailable("sen.no_sensor");
      }
    }, CHECK_SENSOR_MS));
    timers.push(setTimeout(startRecording, COUNTDOWN * 1000));
  });

  stopBtn.addEventListener("click", () => finish(true));

  function startRecording() {
    if (phase !== "countdown") return;
    samples = [];
    setPhase("recording");
    setStatus("sen.recording", { n: TARGET_SWINGS });
    beep(880, 150);
    timers.push(setInterval(checkProgress, 500));
    timers.push(setTimeout(() => finish(true), MAX_SECONDS * 1000));
    requestAnimationFrame(drawLoop);
  }

  function checkProgress() {
    result = analyse(samples);
    updateReadouts();
    if (result.swings >= TARGET_SWINGS) finish(true);
  }

  /** Stop listening. `showResult` false = cancelled (no message about the result). */
  function finish(showResult) {
    if (phase !== "countdown" && phase !== "recording") return;
    const recorded = phase === "recording" && showResult;
    clearTimers();
    window.removeEventListener("devicemotion", onMotion);
    keepScreenOn(false);
    setPhase(recorded ? "done" : "idle");
    if (!recorded) {
      setStatus("sen.ready"); // cancelled, or stopped during the countdown
      return;
    }
    result = analyse(samples);
    updateReadouts();
    draw();
    if (result.period === null) {
      setStatus("sen.no_swings");
      beep(330, 400);
    } else {
      setStatus(result.swings < 3 ? "sen.done_few" : "sen.done", { n: result.swings });
      beep(880, 120);
      setTimeout(() => beep(1175, 180), 180);
    }
  }

  function setPhase(next) {
    phase = next;
    const busy = phase === "countdown" || phase === "recording";
    startBtn.hidden = busy;
    stopBtn.hidden = !busy;
    lengthInput.disabled = busy;
    startBtn.dataset.i18n = phase === "done" ? "sen.again" : "pend.start";
    startBtn.textContent = t(startBtn.dataset.i18n);
  }

  function clearTimers() {
    timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    timers = [];
  }

  // ---------- Readouts ----------
  function updateReadouts() {
    const theory = L ? theoryPeriod(L, G) : null;
    el("sen-theory").textContent = theory ? `${theory.toFixed(3)} s` : "–";
    el("sen-swings").textContent = String(result?.swings ?? 0);
    if (result?.period && theory) {
      const diff = percentDiff(result.period, theory);
      el("sen-measured").textContent = `${result.period.toFixed(3)} s`;
      el("sen-diff").textContent = formatPercent(diff);
    } else {
      el("sen-measured").textContent = phase === "recording" ? t("pend.measuring") : "–";
      el("sen-diff").textContent = "–";
    }
  }

  lengthInput.addEventListener("input", () => {
    const value = readLength();
    if (value !== null) L = value;
    updateReadouts();
  });

  // ---------- Live graph ----------
  function drawLoop() {
    draw();
    if (phase === "recording") requestAnimationFrame(drawLoop);
  }

  function draw() {
    const ratio = window.devicePixelRatio || 1;
    const w = graph.clientWidth;
    const h = graph.clientHeight;
    if (!w || !h) return; // hidden
    if (graph.width !== Math.round(w * ratio)) graph.width = Math.round(w * ratio);
    if (graph.height !== Math.round(h * ratio)) graph.height = Math.round(h * ratio);
    const ctx = graph.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pad = { left: 8, right: 8, top: 8, bottom: 20 };
    const plotH = h - pad.top - pad.bottom;
    const mid = pad.top + plotH / 2;
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, mid);
    ctx.lineTo(w - pad.right, mid);
    ctx.stroke();

    const end = samples.length ? samples[samples.length - 1].t : 0;
    const recent = samples.filter((s) => s.t >= end - GRAPH_SECONDS);
    ctx.fillStyle = COLORS.text;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(t("sen.graph_axis", { s: GRAPH_SECONDS }), w - pad.right, h - 5);
    ctx.textAlign = "start";
    if (recent.length < 2) return;

    // Plot the axis that is swinging (the one the analysis used, once it has found swings).
    const axis = result?.swings ? result.axis : pickAxis(recent);
    const peak = Math.max(30, ...recent.map((s) => Math.abs(s[axis])));
    const x = (tt) => pad.left + ((tt - (end - GRAPH_SECONDS)) / GRAPH_SECONDS) * (w - pad.left - pad.right);
    const y = (v) => mid - (v / peak) * (plotH / 2);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    recent.forEach((s, i) => (i ? ctx.lineTo(x(s.t), y(s[axis])) : ctx.moveTo(x(s.t), y(s[axis]))));
    ctx.stroke();
  }

  window.addEventListener("resize", draw);

  // ---------- Sound and screen ----------
  // The phone is swinging, so the student can't read the screen: beep instead.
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
    draw();
  });

  updateReadouts();
  draw();

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const theory = L ? theoryPeriod(L, G) : null;
    const items = [
      { label: t("pend.mode_label"), key: "mode", value: t("pend.mode_sensor") },
      { label: t("pend.length"), key: "length", value: L ? `${L.toFixed(2)} m` : "–" },
      { label: t("pend.theory"), key: "theory_period_small_angle", value: theory ? `${theory.toFixed(3)} s` : "–" },
    ];
    if (result?.period && theory) {
      const diff = percentDiff(result.period, theory);
      items.push(
        { label: t("pend.measured"), key: "measured_period", value: `${result.period.toFixed(3)} s` },
        { label: t("pend.diff"), key: "difference_from_theory", value: formatPercent(diff) },
        { label: t("sen.swings"), key: "swings_averaged", value: String(result.swings) },
        { label: t("sen.spread"), key: "spread_between_swings", value: `±${result.spread.toFixed(3)} s` },
      );
    } else {
      items.push({ label: t("pend.measured"), key: "measured_period", value: t("pend.not_measured") });
    }
    return items;
  }

  return { getContext, stop: () => finish(false) };
}
