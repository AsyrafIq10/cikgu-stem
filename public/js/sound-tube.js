// Sound Lab experiment: the speed of sound from a resonance tube.
// The student measures the note of a tube (water at the bottom, open at the top) at several
// air-column lengths L. Each run is saved in the browser; a graph of 1/f against L is a
// straight line with slope 4/v, so the slope gives the speed of sound.
// The maths is in sound-signal.js (tested with node).

import { t, onLangChange } from "./i18n.js";
import { closedTubeFrequency, speedFromTube, speedFromTubes, END_FACTOR } from "./sound-signal.js";
import { formatPercent } from "./pendulum-physics.js";
import { COLORS as THEME, MONO } from "./theme.js";


const STORE_KEY = "ck-sound-runs";
const MAX_RUNS = 12;
const LIMITS = { L: [1, 200], d: [0, 20], f: [50, 3000] }; // cm, cm, Hz
const COLORS = { point: THEME.sun, fit: THEME.coral, axis: THEME.muted, grid: THEME.grid, ink: THEME.ink };

/**
 * Sets up the tube experiment.
 *   getPitch(): the Sound Lab's current steady pitch in Hz, or null
 *   getSpeed(): the speed of sound at the air temperature typed in (m/s)
 *   getTemp():  that temperature (°C)
 * Returns { refresh, draw, getContext }: refresh() whenever the pitch or temperature changes.
 */
export function initTubeExperiment({ getPitch, getSpeed, getTemp }) {
  const el = (id) => document.getElementById(id);
  const inputs = { L: el("tube-l"), d: el("tube-d"), f: el("tube-f") };
  const useBtn = el("tube-use");
  const msg = el("tube-msg");
  const canvas = el("tube-graph");
  let runs = load();
  let msgKey = "";
  let msgVars = {};

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(saved) ? saved.filter(valid).slice(-MAX_RUNS) : [];
    } catch {
      return []; // storage blocked or broken: start empty
    }
  }

  function store() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(runs)); } catch { /* private mode: keep in memory */ }
  }

  function valid(run) {
    return run && ["L", "d", "f"].every((k) => Number.isFinite(run[k]) && run[k] >= LIMITS[k][0] && run[k] <= LIMITS[k][1]);
  }

  /** The values typed in, as numbers (NaN if empty). */
  function typed() {
    return { L: parseFloat(inputs.L.value), d: parseFloat(inputs.d.value), f: parseFloat(inputs.f.value) };
  }

  function say(key, vars = {}) {
    msgKey = key;
    msgVars = vars;
    msg.textContent = key ? t(key, vars) : "";
  }

  // ---------- Buttons ----------
  useBtn.addEventListener("click", () => {
    const pitch = getPitch();
    if (!pitch) return;
    inputs.f.value = pitch.toFixed(1);
    say("");
    refresh();
  });

  el("tube-save").addEventListener("click", () => {
    const run = typed();
    if (!valid(run)) return say("tube.bad");
    runs.push(run);
    if (runs.length > MAX_RUNS) runs.shift();
    store();
    inputs.f.value = ""; // ready for the next length
    say("tube.saved", { n: runs.length });
    render();
  });

  el("tube-clear").addEventListener("click", () => {
    if (!runs.length || !confirm(t("tube.clear_confirm"))) return;
    runs = [];
    store();
    say("");
    render();
  });

  el("tube-rows").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-run]");
    if (!btn) return;
    runs.splice(Number(btn.dataset.run), 1);
    store();
    say("");
    render();
  });

  for (const input of Object.values(inputs)) input.addEventListener("input", refresh);

  // ---------- Showing it ----------
  /** The light updates: the "Use" button and the theory line. Cheap, so it can run often. */
  function refresh() {
    useBtn.disabled = !getPitch();
    const { L, d } = typed();
    const theory = el("tube-theory");
    if (Number.isFinite(L) && L > 0) {
      const f = closedTubeFrequency(getSpeed(), L / 100, (Number.isFinite(d) ? d : 0) / 100);
      theory.textContent = t("tube.theory", { T: getTemp(), f: f.toFixed(0) });
    } else {
      theory.textContent = "";
    }
  }

  /** The table, the graph and the result. */
  function render() {
    const rows = el("tube-rows");
    rows.replaceChildren();
    if (!runs.length) {
      const tr = rows.insertRow();
      const td = tr.insertCell();
      td.colSpan = 5;
      td.className = "muted";
      td.textContent = t("tube.none");
    }
    runs.forEach((run, i) => {
      const tr = rows.insertRow();
      const v = speedFromTube(run.f, run.L / 100, run.d / 100);
      for (const text of [i + 1, run.L.toFixed(1), run.f.toFixed(1), `${v.toFixed(0)} m/s`]) tr.insertCell().textContent = text;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tube-del";
      btn.dataset.run = i;
      btn.textContent = "×";
      btn.setAttribute("aria-label", t("tube.del", { n: i + 1 }));
      tr.insertCell().append(btn);
    });
    el("tube-clear").disabled = !runs.length;

    const result = graphResult();
    const out = el("tube-result");
    if (result.error) {
      out.textContent = runs.length ? t(`tube.err_${result.error}`) : "";
    } else {
      const vt = getSpeed();
      out.textContent = t("tube.result", {
        v: result.speed.toFixed(0),
        T: getTemp(),
        vt: vt.toFixed(1),
        diff: formatPercent(((result.speed - vt) / vt) * 100),
        e: (result.endCorrection * 100).toFixed(1),
        et: (END_FACTOR * averageWidth()).toFixed(1),
      });
    }
    draw();
    refresh();
  }

  function graphResult() {
    return speedFromTubes(runs.map((r) => ({ length: r.L / 100, frequency: r.f })));
  }

  function averageWidth() {
    return runs.reduce((s, r) => s + r.d, 0) / runs.length;
  }

  /** 1/f (ms) up the side, L (cm) along the bottom, and the best straight line. */
  function draw() {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return; // hidden
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.font = `11px ${MONO}`;
    const pad = { left: 40, right: 10, top: 12, bottom: 30 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const xMax = niceMax(Math.max(30, ...runs.map((r) => r.L)) * 1.1);
    const yMax = niceMax(Math.max(2, ...runs.map((r) => 1000 / r.f)) * 1.1);
    const X = (cm) => pad.left + (cm / xMax) * pw;
    const Y = (ms) => pad.top + ph - (ms / yMax) * ph;

    // Grid and axis numbers
    ctx.lineWidth = 1;
    ctx.fillStyle = COLORS.axis;
    for (let i = 0; i <= 4; i++) {
      const xv = (xMax * i) / 4;
      const yv = (yMax * i) / 4;
      ctx.strokeStyle = COLORS.grid;
      ctx.beginPath();
      ctx.moveTo(X(xv), pad.top); ctx.lineTo(X(xv), pad.top + ph);
      ctx.moveTo(pad.left, Y(yv)); ctx.lineTo(pad.left + pw, Y(yv));
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText(trim(xv), X(xv), h - pad.bottom + 14);
      ctx.textAlign = "right";
      ctx.fillText(trim(yv), pad.left - 4, Y(yv) + 4);
    }
    ctx.textAlign = "center";
    ctx.fillText(t("tube.axis_l"), pad.left + pw / 2, h - 3);
    ctx.save();
    ctx.translate(11, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(t("tube.axis_f"), 0, 0);
    ctx.restore();

    // The best line, drawn across the whole graph
    const result = graphResult();
    if (!result.error) {
      const yAt = (cm) => 1000 * (result.slope * (cm / 100) + result.intercept); // ms
      ctx.strokeStyle = COLORS.fit;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(X(0), Y(yAt(0)));
      ctx.lineTo(X(xMax), Y(yAt(xMax)));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // The runs
    ctx.fillStyle = COLORS.point;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    for (const run of runs) {
      ctx.beginPath();
      ctx.arc(X(run.L), Y(1000 / run.f), 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
    if (!runs.length) {
      ctx.fillStyle = COLORS.axis;
      ctx.textAlign = "center";
      ctx.fillText(t("tube.none"), pad.left + pw / 2, pad.top + ph / 2);
    }
    ctx.textAlign = "start";
  }

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const items = [{ label: t("tube.runs"), key: "tube_runs_saved", value: String(runs.length) }];
    if (runs.length) {
      items.push({
        label: t("tube.ctx_runs"),
        key: "tube_runs_L_cm_d_cm_f_Hz",
        value: runs.map((r) => `L ${r.L} cm, d ${r.d} cm, f ${r.f.toFixed(0)} Hz`).join("; "),
      });
      const result = graphResult();
      if (!result.error) {
        items.push(
          { label: t("tube.ctx_v"), key: "speed_of_sound_from_graph_slope", value: `${result.speed.toFixed(0)} m/s` },
          { label: t("tube.ctx_e"), key: "end_correction_from_graph", value: `${(result.endCorrection * 100).toFixed(1)} cm` },
          { label: t("tube.ctx_r2"), key: "how_straight_the_line_is_0_to_1", value: result.r2.toFixed(3) },
        );
      }
    }
    return items;
  }

  render();
  window.addEventListener("resize", draw);
  onLangChange(() => {
    say(msgKey, msgVars);
    render();
  });
  return { refresh, render, getContext };
}

/** A round number just above `value` for the end of an axis (1, 2, 2.5, 5 or 10 × 10ⁿ). */
function niceMax(value) {
  const step = 10 ** Math.floor(Math.log10(value));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= value) return m * step;
  return 10 * step;
}

function trim(n) {
  return Number(n.toFixed(2)).toString();
}
