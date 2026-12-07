// Home page: a small pendulum you can drag, a quick challenge, and lab progress.
// Everything runs in the browser; nothing is sent anywhere.

import { t, onLangChange } from "./i18n.js";
import { rk4Step, theoryPeriod, STEP } from "./pendulum-physics.js";
import { triedLabs, LABS } from "./progress.js";

const G = 9.81;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------------------
// 1. The pendulum toy
// ---------------------------------------------------------------------------
function initToy() {
  const canvas = document.getElementById("toy-canvas");
  const slider = document.getElementById("toy-length");
  if (!canvas || !slider) return;
  const ctx = canvas.getContext("2d");
  const out = { l: document.getElementById("toy-l"), t: document.getElementById("toy-t"), n: document.getElementById("toy-n") };

  const MAX_ANGLE = (75 * Math.PI) / 180;
  const DAMPING = 0.04; // a little air resistance, so it settles and the animation can stop
  let L = Number(slider.value) / 100;            // metres
  let state = { theta: reduceMotion ? 0 : 0.4, omega: 0 };
  let dragging = false;
  let swings = 0;
  let running = false;
  let visible = true;
  let last = 0;
  const trail = [];

  // Canvas size follows its CSS size (sharp on high-density screens).
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 480;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(w * 0.75 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function geometry() {
    const cssW = canvas.clientWidth || 480;
    const cssH = cssW * 0.75;
    const pivot = { x: cssW / 2, y: cssH * 0.09 };
    const scale = cssH * 0.8; // pixels per metre (1 m fills most of the height)
    return { cssW, cssH, pivot, scale };
  }

  function bobPosition(g) {
    const r = L * g.scale;
    return { x: g.pivot.x + r * Math.sin(state.theta), y: g.pivot.y + r * Math.cos(state.theta) };
  }

  function draw() {
    const g = geometry();
    const { cssW, cssH, pivot } = g;
    ctx.clearRect(0, 0, cssW, cssH);

    // ceiling
    ctx.fillStyle = "#102a27";
    ctx.fillRect(pivot.x - 60, pivot.y - 8, 120, 8);
    ctx.strokeStyle = "#102a27";
    ctx.lineWidth = 1.5;
    for (let x = pivot.x - 56; x < pivot.x + 60; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, pivot.y - 8);
      ctx.lineTo(x + 6, pivot.y - 16);
      ctx.stroke();
    }

    // dashed arc the ball moves along, and the vertical line
    const r = L * g.scale;
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = "rgba(16, 42, 39, .35)";
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, r, Math.PI / 2 - MAX_ANGLE, Math.PI / 2 + MAX_ANGLE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(pivot.x, pivot.y + r + 18);
    ctx.stroke();
    ctx.setLineDash([]);

    // fading trail
    trail.forEach((p, i) => {
      ctx.fillStyle = `rgba(226, 88, 62, ${(i / trail.length) * 0.35})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // string and ball (with a hard shadow, like the cards)
    const bob = bobPosition(g);
    ctx.strokeStyle = "#102a27";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(bob.x, bob.y);
    ctx.stroke();
    const R = Math.max(12, cssW * 0.035);
    ctx.fillStyle = "#102a27";
    ctx.beginPath();
    ctx.arc(bob.x + 3, bob.y + 3, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dragging ? "#ffc928" : "#f2b705";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bob.x, bob.y, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // angle label
    ctx.fillStyle = "#102a27";
    ctx.font = "700 14px ui-monospace, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`θ = ${Math.round((state.theta * 180) / Math.PI)}°`, 10, cssH - 12);
  }

  function readouts() {
    out.l.textContent = `${L.toFixed(2)} m`;
    out.t.textContent = `${theoryPeriod(L, G).toFixed(2)} s`;
    out.n.textContent = String(swings);
  }

  // Physics in 1 ms RK4 steps (same maths as the Physics lab), one frame at a time.
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!dragging) {
      const before = state.theta;
      for (let i = 0; i < Math.round(dt / STEP); i++) {
        state = rk4Step(state, STEP, G, L);
        state.omega *= 1 - DAMPING * STEP;
      }
      if (before < 0 && state.theta >= 0) { swings++; readouts(); } // one full swing per − to + crossing
    }
    const g = geometry();
    trail.push(bobPosition(g));
    if (trail.length > 18) trail.shift();
    draw();
    // Stop when it has settled (saves battery); dragging or the buttons start it again.
    if (!dragging && Math.abs(state.theta) < 0.003 && Math.abs(state.omega) < 0.01) {
      running = false;
      trail.length = 0;
      draw();
      return;
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (running || !visible || document.hidden) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // Drag anywhere on the canvas: the ball follows the angle of the pointer.
  function angleFrom(e) {
    const rect = canvas.getBoundingClientRect();
    const { pivot } = geometry();
    const x = e.clientX - rect.left - pivot.x;
    const y = e.clientY - rect.top - pivot.y;
    return Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.atan2(x, Math.max(y, 1))));
  }
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    state = { theta: angleFrom(e), omega: 0 };
    trail.length = 0;
    start();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (dragging) state = { theta: angleFrom(e), omega: 0 };
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    swings = 0;
    readouts();
    start();
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  slider.addEventListener("input", () => {
    L = Number(slider.value) / 100;
    trail.length = 0;
    readouts();
    draw();
  });

  // A keyboard way to start it swinging (the canvas itself needs a pointer).
  document.getElementById("toy-push")?.addEventListener("click", () => {
    state = { theta: 0.5, omega: 0 };
    swings = 0;
    trail.length = 0;
    readouts();
    start();
  });

  // Only animate while the toy is on screen and the tab is visible.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else running = false;
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else start();
  });
  window.addEventListener("resize", resize);

  resize();
  readouts();
  if (!reduceMotion) start();
}

// ---------------------------------------------------------------------------
// 2. Quick challenge: tap an answer, see why, jump to the lab that shows it
// ---------------------------------------------------------------------------
const QUESTIONS = [
  { id: "q1", answer: 2, go: "/labs" },
  { id: "q2", answer: 0, go: "/labs#sound" },
  { id: "q3", answer: 1, go: "/labs#spam" },
  { id: "q4", answer: 0, go: "/labs#ai" },
];

function initQuiz() {
  const box = document.getElementById("quiz-options");
  if (!box) return;
  const qEl = document.getElementById("quiz-q");
  const countEl = document.getElementById("quiz-count");
  const feedback = document.getElementById("quiz-feedback");
  const next = document.getElementById("quiz-next");
  let index = 0;
  let chosen = null;

  function render() {
    const q = QUESTIONS[index];
    countEl.textContent = t("home.quiz_count", { n: index + 1, total: QUESTIONS.length });
    qEl.textContent = t(`home.${q.id}`);
    box.replaceChildren(...["a", "b", "c"].map((letter, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.i = i;
      const badge = document.createElement("span");
      badge.className = "letter";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = letter.toUpperCase();
      btn.append(badge, t(`home.${q.id}_${letter}`));
      if (chosen !== null) {
        // aria-disabled (not disabled) keeps keyboard focus on the button just pressed
        btn.setAttribute("aria-disabled", "true");
        if (i === q.answer) btn.classList.add("right");
        else if (i === chosen) btn.classList.add("wrong");
      }
      return btn;
    }));

    feedback.hidden = chosen === null;
    next.hidden = chosen === null;
    if (chosen !== null) {
      const right = chosen === q.answer;
      const head = document.createElement("strong");
      head.textContent = t(right ? "home.quiz_right" : "home.quiz_wrong");
      const why = document.createElement("span");
      why.textContent = `${t(`home.${q.id}_why`)} `;
      const link = document.createElement("a");
      link.href = q.go;
      link.textContent = t(`home.${q.id}_go`);
      feedback.replaceChildren(head, why, link);
    }
  }

  box.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || chosen !== null) return;
    chosen = Number(btn.dataset.i);
    render();
    box.querySelector(`[data-i="${chosen}"]`)?.focus();
    feedback.classList.remove("pop");
    void feedback.offsetWidth; // restart the little "pop"
    feedback.classList.add("pop");
  });

  next.addEventListener("click", () => {
    index = (index + 1) % QUESTIONS.length;
    chosen = null;
    render();
    box.querySelector("button")?.focus();
  });

  onLangChange(render);
  render();
}

// ---------------------------------------------------------------------------
// 3. Lab progress: "2 of 4 labs tried" and a badge on each lab opened
// ---------------------------------------------------------------------------
function renderProgress() {
  const tried = triedLabs();
  const text = document.getElementById("lab-progress-text");
  const bar = document.getElementById("lab-progress-bar");
  if (!text) return;
  text.textContent = t("home.progress", { n: tried.length, total: LABS.length });
  bar.style.width = `${(tried.length / LABS.length) * 100}%`;
  document.querySelectorAll(".lab-card[data-lab]").forEach((card) => {
    card.querySelector(".done")?.remove();
    if (tried.includes(card.dataset.lab)) {
      const badge = document.createElement("span");
      badge.className = "done";
      badge.textContent = t("home.tried");
      card.append(badge);
    }
  });
}

initToy();
initQuiz();
renderProgress();
onLangChange(renderProgress);
// Coming back with the browser's Back button can show a cached page: refresh the badges.
window.addEventListener("pageshow", renderProgress);
