// Runs on every page: fills in the text, highlights the current tab,
// wires up the BM / EN toggle, registers the service worker, shows an offline notice.

import { applyI18n, getLang, setLang, onLangChange, t } from "./i18n.js";

// Highlight the tab for this page. "/labs" and "/labs.html" both count.
function markCurrentTab() {
  const path = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/") || "/";
  document.querySelectorAll(".tabbar a").forEach((link) => {
    const target = new URL(link.href).pathname;
    if (target === path) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

// Show which language button is active.
function updateToggle() {
  document.querySelectorAll(".lang-toggle button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.lang === getLang()));
  });
}

// The page title has its own key, set on <body data-title="...">.
function updateTitle() {
  const key = document.body.dataset.title;
  if (key) document.title = t(key);
}

function setupLanguage() {
  document.querySelectorAll(".lang-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => setLang(btn.dataset.lang));
  });
  onLangChange(() => { updateToggle(); updateTitle(); });
  applyI18n();
  updateToggle();
  updateTitle();
}

// A small banner when the phone loses its connection.
function setupOfflineNotice() {
  const banner = document.getElementById("offline-banner");
  if (!banner) return;
  const update = () => { banner.hidden = navigator.onLine; };
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  update();
}

// The service worker caches the site so it works offline after the first visit.
function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("Service worker:", err));
    });
  }
}

markCurrentTab();
setupLanguage();
setupOfflineNotice();
registerServiceWorker();
