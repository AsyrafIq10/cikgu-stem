// Pendulum Lab, tap timing: the student swings a real object on a string and taps
// each time it passes the middle going the same way. Works on any phone or laptop,
// with no sensors or permissions. The maths is in tap-timing.js (tested with node).

import { t, onLangChange } from "./i18n.js";
import { theoryPeriod, formatPercent } from "./pendulum-physics.js";
import { periodsFromTaps, acceptTap, TARGET_SWINGS } from "./tap-timing.js";

const G = 9.81;
const COLORS = { accent: "#0f766e", line: "#d9e2df", text: "#52606d", theory: "#9a3412" };

/** Sets up the tap-timing panel. Returns { getContext }. */
export function initTapMode() {
  const el = (id) => document.getElementById(id);
  const pad = el("tap-pad");
  const lengthInput = el("in-tap-length");
  const status = el("tap-status");
  const graph = el("tap-graph");

  let taps = [];        // tap times in seconds
  let result = periodsFromTaps([]);
  let done = false;
  let L = readLength();

  function readLength() {
    const value = parseFloat(lengthInput.value);
    return value >= 0.1 && value <= 3 ? value : null;
  }

  // ---------- Tapping ----------
  // pointerdown fires the moment the finger touches (a click waits for it to lift),
  // so the timing is as close as possible to when the student saw the object pass.
  pad.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    tap(event.timeStamp / 1000);
  });
  // Keyboard (Enter/Space) and screen readers send a click with no pointer: count those too.
  pad.addEventListener("click", (event) => {
    if (event.detail === 0) tap(event.timeStamp / 1000);
  });

  function tap(time) {
    if (done) return;
    if (L === null) {
      showStatus("tap.bad_length");
      lengthInput.focus();
      return;
    }
    if (!acceptTap(taps.at(-1) ?? null, time)) return; // a double tap
    taps.push(time);
    navigator.vibrate?.(15);
    pad.classList.remove("flash");
    void pad.offsetWidth; // restart the flash animation
    pad.classList.add("flash");

    result = periodsFromTaps(taps);
    done = result.periods.length >= TARGET_SWINGS;
    pad.disabled = done;
    update();
  }

  el("tap-reset").addEventListener("click", reset);

  function reset() {
    taps = [];
    result = periodsFromTaps([]);
    done = false;
    pad.disabled = false;
    update();
  }

  lengthInput.addEventListener("input", () => {
    L = readLength();
    update();
  });

  // ---------- Readouts ----------
  function showStatus(key, vars) {
    status.textContent = t(key, vars);
  }

  function update() {
    const theory = L ? theoryPeriod(L, G) : null;
    el("tap-theory").textContent = theory ? `${theory.toFixed(3)} s` : "–";
    el("tap-swings").textContent = String(result.periods.length);
    if (result.period && theory) {
      el("tap-measured").textContent = `${result.period.toFixed(3)} s`;
      el("tap-diff").textContent = formatPercent(((result.period - theory) / theory) * 100);
    } else {
      el("tap-measured").textContent = "–";
      el("tap-diff").textContent = "–";
    }

    const left = TARGET_SWINGS - result.periods.length;
    const ignored = result.ignored ? " " + t("tap.ignored", { n: result.ignored }) : "";
    if (!taps.length) showStatus(L === null ? "tap.bad_length" : "tap.ready");
    else if (done) status.textContent = t("tap.done", { n: result.periods.length }) + ignored;
    else if (taps.length === 1) showStatus("tap.started", { n: left });
    else status.textContent = t("tap.progress", { n: left }) + ignored;
    draw();
  }

  // ---------- Dot chart: each timed swing against theory ----------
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

    const theory = L ? theoryPeriod(L, G) : null;
    const values = [...result.periods, ...(theory ? [theory] : [])];
    ctx.fillStyle = COLORS.text;
    ctx.font = "11px system-ui, sans-serif";
    if (!values.length) return;

    // Vertical scale: theory ± 15%, wider if a swing falls outside.
    const centre = theory ?? result.period;
    const range = Math.max(0.15 * centre, ...values.map((v) => Math.abs(v - centre) * 1.2));
    const pad = { left: 46, right: 10, top: 10, bottom: 18 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const y = (v) => pad.top + plotH / 2 - ((v - centre) / range) * (plotH / 2);
    const x = (i) => pad.left + ((i + 0.5) / TARGET_SWINGS) * plotW;

    ctx.textAlign = "right";
    for (const v of [centre - range, centre, centre + range]) ctx.fillText(`${v.toFixed(2)} s`, pad.left - 6, y(v) + 4);
    ctx.textAlign = "center";
    for (let i = 0; i < TARGET_SWINGS; i++) ctx.fillText(String(i + 1), x(i), h - 4);

    const line = (v, color, dash) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pad.left, y(v));
      ctx.lineTo(w - pad.right, y(v));
      ctx.stroke();
      ctx.setLineDash([]);
    };
    if (theory) line(theory, COLORS.theory, [6, 4]);
    if (result.period) line(result.period, COLORS.accent, []);

    ctx.fillStyle = COLORS.accent;
    result.periods.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(x(i), y(p), 5, 0, 2 * Math.PI);
      ctx.fill();
    });
  }

  window.addEventListener("resize", draw);
  onLangChange(update);
  update();

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const theory = L ? theoryPeriod(L, G) : null;
    const items = [
      { label: t("pend.mode_label"), key: "mode", value: t("pend.mode_tap") },
      { label: t("pend.length"), key: "length", value: L ? `${L.toFixed(2)} m` : "–" },
      { label: t("pend.theory"), key: "theory_period_small_angle", value: theory ? `${theory.toFixed(3)} s` : "–" },
    ];
    if (result.period && theory) {
      items.push(
        { label: t("pend.measured"), key: "measured_average_period", value: `${result.period.toFixed(3)} s` },
        { label: t("pend.diff"), key: "difference_from_theory", value: formatPercent(((result.period - theory) / theory) * 100) },
        { label: t("tap.swings"), key: "swings_timed", value: String(result.periods.length) },
        { label: t("tap.spread"), key: "spread_between_swings", value: `±${result.spread.toFixed(3)} s` },
        { label: t("tap.ignored_label"), key: "taps_left_out", value: String(result.ignored) },
      );
    } else {
      items.push({ label: t("pend.measured"), key: "measured_average_period", value: t("pend.not_measured") });
    }
    return items;
  }

  return { getContext };
}
