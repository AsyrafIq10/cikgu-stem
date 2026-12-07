// Labs page: the Physics / Sound / Computer-AI tabs, and starting each lab.
// Open /labs#sound, /labs#ai or /labs#spam to land on that tab (and AI lab).

import { initPendulumLab } from "./pendulum-sim.js";
import { initAskCikgu } from "./ask-cikgu.js";
import { markTried } from "./progress.js";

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
  const hash = tab.id === "tab-ai" && aiMode === "spam" ? "#spam" : HASHES[tab.id];
  history.replaceState(null, "", hash || location.pathname);
  // A hidden canvas has no size; redraw when its tab is shown again.
  window.dispatchEvent(new Event("resize"));

  if (tab.id !== "tab-physics") pendulum.pause();
  if (tab.id === "tab-sound") startSoundLab();
  else soundLab?.then((lab) => lab.pause()); // microphone and tones off when leaving
  if (tab.id === "tab-physics") markTried("pendulum");
  if (tab.id === "tab-ai") startAiMode();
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

// The Computer/AI tab has two labs: Images (camera) and Spam filter (text).
let aiMode = "images";
const modeButtons = { images: document.getElementById("mode-images"), spam: document.getElementById("mode-spam") };

function setAiMode(mode) {
  aiMode = mode;
  setAiModeView();
  history.replaceState(null, "", mode === "spam" ? "#spam" : "#ai");
  window.dispatchEvent(new Event("resize"));
  startAiMode();
}

function startAiMode() {
  markTried(aiMode); // "images" or "spam", for the progress on Home
  if (aiMode === "spam") {
    mlLab?.then((lab) => lab.pause()); // camera off
    startSpamLab();
  } else {
    startMlLab();
  }
}

for (const [name, btn] of Object.entries(modeButtons)) btn.addEventListener("click", () => setAiMode(name));

let spamLab = null;
function startSpamLab() {
  spamLab ??= import("./spam-lab.js").then(({ initSpamLab }) => {
    const lab = initSpamLab();
    initAskCikgu({
      button: document.getElementById("btn-ask-spam"),
      lab: "spam",
      getContext: lab.getContext,
      suggestions: ["spam.q_explain", "spam.q_wrong", "spam.q_real"],
    });
    return lab;
  });
}

let soundLab = null;
function startSoundLab() {
  markTried("sound");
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

if (location.hash === "#spam") {
  aiMode = "spam";
  setAiModeView();
}
const start = location.hash === "#spam" ? document.getElementById("tab-ai") : tabs.find((tab) => HASHES[tab.id] === location.hash);
if (start) select(start);
else markTried("pendulum"); // the Physics tab is open by default

/** Show the right AI lab without starting anything (used on page load). */
function setAiModeView() {
  for (const [name, btn] of Object.entries(modeButtons)) btn.setAttribute("aria-pressed", String(name === aiMode));
  document.getElementById("ai-images").hidden = aiMode !== "images";
  document.getElementById("ai-spam").hidden = aiMode !== "spam";
}
