// Labs page: the Physics / Computer-AI tabs, and starting each lab.
// Open /labs#ai to land on the Computer/AI tab, /labs#sensor for the phone sensor.

import { initPendulumLab } from "./pendulum-sim.js";
import { initAskCikgu } from "./ask-cikgu.js";
import { t } from "./i18n.js";

const tabs = [...document.querySelectorAll('[role="tab"]')];

function select(tab, focus = false) {
  tabs.forEach((other) => {
    const on = other === tab;
    other.setAttribute("aria-selected", String(on));
    other.tabIndex = on ? 0 : -1;
    document.getElementById(other.getAttribute("aria-controls")).hidden = !on;
  });
  if (focus) tab.focus();
  const sensorMode = document.getElementById("mode-sensor").getAttribute("aria-pressed") === "true";
  history.replaceState(null, "", tab.id === "tab-ai" ? "#ai" : sensorMode ? "#sensor" : location.pathname);
  // A hidden canvas has no size; redraw the pendulum when its tab is shown again.
  window.dispatchEvent(new Event("resize"));
  if (tab.id === "tab-ai") {
    startMlLab();
    pendulum.pause();
    sensorLab?.then((lab) => lab.stop()); // stop a phone measurement left running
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

// ---------- Pendulum: Simulation / Phone sensor switch ----------
// The sensor code is only loaded the first time "Phone sensor" is chosen.
const modeButtons = { sim: document.getElementById("mode-sim"), sensor: document.getElementById("mode-sensor") };
const fallback = document.getElementById("sensor-fallback");
let sensorLab = null;

function setMode(mode) {
  for (const [name, btn] of Object.entries(modeButtons)) btn.setAttribute("aria-pressed", String(name === mode));
  document.getElementById("pend-sim").hidden = mode !== "sim";
  document.getElementById("pend-sensor").hidden = mode !== "sensor";
  history.replaceState(null, "", mode === "sensor" ? "#sensor" : location.pathname);
  if (mode === "sensor") {
    fallback.hidden = true;
    pendulum.pause();
    startSensorLab();
  } else {
    sensorLab?.then((lab) => lab.stop());
  }
  window.dispatchEvent(new Event("resize")); // canvases that were hidden need a redraw
}

function startSensorLab() {
  sensorLab ??= import("./pendulum-sensor.js").then(({ initSensorMode }) => {
    const lab = initSensorMode({
      // No gyroscope (e.g. a laptop) or no HTTPS: say so, and go back to the simulation.
      onUnavailable(messageKey) {
        setMode("sim");
        fallback.dataset.i18n = messageKey;
        fallback.textContent = t(messageKey);
        fallback.hidden = false;
      },
      // "Try it in the simulation": the same length and swing angle, in the simulation.
      onTrySim({ L, amplitudeDeg }) {
        setMode("sim");
        pendulum.tryValues({ L, angleDeg: amplitudeDeg });
        document.getElementById("pend-canvas").scrollIntoView({ block: "center" });
      },
    });
    initAskCikgu({
      button: document.getElementById("btn-ask-sensor"),
      lab: "pendulum_sensor",
      getContext: lab.getContext,
      suggestions: ["pend.q_explain", "sen.q_g", "sen.q_better"],
    });
    return lab;
  });
}

modeButtons.sim.addEventListener("click", () => setMode("sim"));
modeButtons.sensor.addEventListener("click", () => setMode("sensor"));

// Open /labs#ai for the Computer/AI tab, /labs#sensor for the phone sensor.
if (location.hash === "#ai") select(document.getElementById("tab-ai"));
else if (location.hash === "#sensor") setMode("sensor");
