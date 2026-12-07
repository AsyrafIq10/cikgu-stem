// Labs page: the Physics / Computer-AI tabs, and starting each lab.
// Open /labs#ai to land on the Computer/AI tab, /labs#tap for tap timing.

import { initPendulumLab } from "./pendulum-sim.js";
import { initAskCikgu } from "./ask-cikgu.js";

const tabs = [...document.querySelectorAll('[role="tab"]')];

function select(tab, focus = false) {
  tabs.forEach((other) => {
    const on = other === tab;
    other.setAttribute("aria-selected", String(on));
    other.tabIndex = on ? 0 : -1;
    document.getElementById(other.getAttribute("aria-controls")).hidden = !on;
  });
  if (focus) tab.focus();
  const tapMode = document.getElementById("mode-tap").getAttribute("aria-pressed") === "true";
  history.replaceState(null, "", tab.id === "tab-ai" ? "#ai" : tapMode ? "#tap" : location.pathname);
  // A hidden canvas has no size; redraw the pendulum when its tab is shown again.
  window.dispatchEvent(new Event("resize"));
  if (tab.id === "tab-ai") {
    startMlLab();
    pendulum.pause();
  } else {
    mlLab?.then((lab) => lab.pause()); // turn the camera off when leaving the AI tab
  }
}

// The AI lab's code is only loaded when its tab is first opened
// (TensorFlow.js itself waits until the student presses Download).
let mlLab = null;
function startMlLab() {
  mlLab ??= import("./ml-lab.js").then(({ initMlLab }) => {
    const lab = initMlLab();
    initAskCikgu({
      button: document.getElementById("btn-ask-ml"),
      lab: "ml",
      getContext: lab.getContext,
      suggestions: ["ai.q_explain", "ai.q_wrong", "ai.q_better"],
    });
    return lab;
  });
}

tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => select(tab));
  // Arrow keys move between tabs (standard tab keyboard pattern).
  tab.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    select(next, true);
  });
});

const pendulum = initPendulumLab();
initAskCikgu({
  button: document.getElementById("btn-ask"),
  lab: "pendulum",
  getContext: pendulum.getContext,
  suggestions: ["pend.q_explain", "pend.q_diff", "pend.q_double"],
});

// ---------- Pendulum: Simulation / Tap timing switch ----------
// The tap-timing code is only loaded the first time "Tap timing" is chosen.
const modeButtons = { sim: document.getElementById("mode-sim"), tap: document.getElementById("mode-tap") };
let tapLab = null;

function setMode(mode) {
  for (const [name, btn] of Object.entries(modeButtons)) btn.setAttribute("aria-pressed", String(name === mode));
  document.getElementById("pend-sim").hidden = mode !== "sim";
  document.getElementById("pend-tap").hidden = mode !== "tap";
  history.replaceState(null, "", mode === "tap" ? "#tap" : location.pathname);
  if (mode === "tap") {
    pendulum.pause();
    startTapLab();
  }
  window.dispatchEvent(new Event("resize")); // canvases that were hidden need a redraw
}

function startTapLab() {
  tapLab ??= import("./pendulum-tap.js").then(({ initTapMode }) => {
    const lab = initTapMode();
    initAskCikgu({
      button: document.getElementById("btn-ask-tap"),
      lab: "pendulum_tap",
      getContext: lab.getContext,
      suggestions: ["pend.q_explain", "pend.q_diff", "tap.q_better"],
    });
    return lab;
  });
}

modeButtons.sim.addEventListener("click", () => setMode("sim"));
modeButtons.tap.addEventListener("click", () => setMode("tap"));

// Open /labs#ai for the Computer/AI tab, /labs#tap for tap timing.
if (location.hash === "#ai") select(document.getElementById("tab-ai"));
else if (location.hash === "#tap") setMode("tap");
