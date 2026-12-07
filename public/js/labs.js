// Labs page: the Physics / Computer-AI tabs, and starting each lab.
// Open /labs#ai to land on the Computer/AI tab.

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
  history.replaceState(null, "", tab.id === "tab-ai" ? "#ai" : location.pathname);
  // A hidden canvas has no size; redraw the pendulum when its tab is shown again.
  window.dispatchEvent(new Event("resize"));
  if (tab.id === "tab-ai") startMlLab();
  else mlLab?.then((lab) => lab.pause()); // turn the camera off when leaving the AI tab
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

if (location.hash === "#ai") select(document.getElementById("tab-ai"));

const pendulum = initPendulumLab();
initAskCikgu({
  button: document.getElementById("btn-ask"),
  lab: "pendulum",
  getContext: pendulum.getContext,
  suggestions: ["pend.q_explain", "pend.q_diff", "pend.q_double"],
});
