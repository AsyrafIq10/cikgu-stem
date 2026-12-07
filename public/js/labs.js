// Labs page: the Physics / Sound / Computer-AI tabs, and starting each lab.
// Open /labs#sound or /labs#ai to land on that tab.

import { initPendulumLab } from "./pendulum-sim.js";
import { initAskCikgu } from "./ask-cikgu.js";

const tabs = [...document.querySelectorAll('[role="tab"]')];
const HASHES = { "tab-sound": "#sound", "tab-ai": "#ai" };

function select(tab, focus = false) {
  tabs.forEach((other) => {
    const on = other === tab;
    other.setAttribute("aria-selected", String(on));
    other.tabIndex = on ? 0 : -1;
    document.getElementById(other.getAttribute("aria-controls")).hidden = !on;
  });
  if (focus) tab.focus();
  history.replaceState(null, "", HASHES[tab.id] || location.pathname);
  // A hidden canvas has no size; redraw when its tab is shown again.
  window.dispatchEvent(new Event("resize"));

  if (tab.id !== "tab-physics") pendulum.pause();
  if (tab.id === "tab-sound") startSoundLab();
  else soundLab?.then((lab) => lab.pause()); // microphone and tones off when leaving
  if (tab.id === "tab-ai") startMlLab();
  else mlLab?.then((lab) => lab.pause());    // camera off when leaving
}

// Each extra lab's code is only loaded when its tab is first opened.
// (TensorFlow.js itself waits until the student presses Download.)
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

let soundLab = null;
function startSoundLab() {
  soundLab ??= import("./sound-lab.js").then(({ initSoundLab }) => {
    const lab = initSoundLab();
    initAskCikgu({
      button: document.getElementById("btn-ask-sound"),
      lab: "sound",
      getContext: lab.getContext,
      suggestions: ["snd.q_explain", "snd.q_wavelength", "snd.q_beats", "snd.q_tube"],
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

const start = tabs.find((tab) => HASHES[tab.id] === location.hash);
if (start) select(start);
