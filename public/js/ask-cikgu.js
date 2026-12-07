// "Ask Cikgu" panel, shared by every lab.
//
//   initAskCikgu({ button, lab: "pendulum", getContext, suggestions: ["key", ...] })
//
// getContext() returns the lab's current numbers as a list of
//   { label: "<shown to the student>", key: "<sent to Cikgu>", value: "1.00 m" }.
// The panel shows exactly what will be sent, sends it to POST /api/ask with the
// current language, and shows the answer as plain text.

import { t, getLang, applyI18n, onLangChange } from "./i18n.js";
import { postJSON } from "./api.js";

const COOLDOWN_MS = 4000; // small client-side pause between questions (the server also limits)
const ERROR_CODES = ["offline", "timeout", "network", "rate_limited", "bad_request", "busy"];

export function initAskCikgu({ button, lab, getContext, suggestions = [] }) {
  const dialog = buildDialog(suggestions);
  document.body.append(dialog);
  applyI18n(dialog);

  const $ = (sel) => dialog.querySelector(sel);
  const contextList = $(".ask-context");
  const question = $("#ask-question");
  const sendBtn = $("#ask-send");
  const answer = $("#ask-answer");
  let busy = false;

  function showContext() {
    contextList.replaceChildren(
      ...getContext().map(({ label, value }) => {
        const li = document.createElement("li");
        const name = document.createElement("span");
        name.textContent = `${label}: `;
        const val = document.createElement("strong");
        val.textContent = value;
        li.append(name, val);
        return li;
      })
    );
  }

  function setAnswer(text, kind = "") {
    answer.textContent = text;
    answer.className = `ask-answer ${kind}`.trim();
    answer.hidden = !text;
  }

  async function send(text) {
    if (busy) return;
    busy = true;
    sendBtn.disabled = true;
    setAnswer(t("ask.thinking"), "loading");

    const context = Object.fromEntries(getContext().map(({ key, value }) => [key, value]));
    try {
      const reply = await postJSON("/api/ask", { lab, language: getLang(), question: text, context });
      setAnswer(reply.answer);
    } catch (err) {
      const code = ERROR_CODES.includes(err.code) ? err.code : "busy";
      setAnswer(t(`ask.error.${code}`), "error");
    }
    // A short pause before the next question.
    setTimeout(() => { busy = false; sendBtn.disabled = false; }, COOLDOWN_MS);
  }

  button.addEventListener("click", () => {
    showContext();
    if (!navigator.onLine) setAnswer(t("ask.error.offline"), "error");
    else if (answer.classList.contains("error")) setAnswer(""); // clear an old error
    dialog.showModal();
  });

  dialog.querySelectorAll("[data-suggest]").forEach((chip) => {
    chip.addEventListener("click", () => {
      question.value = t(chip.dataset.suggest);
      send(question.value);
    });
  });

  $("form.ask-form").addEventListener("submit", (e) => {
    e.preventDefault();
    send(question.value.trim());
  });

  // Labels in the "Cikgu will see" list follow the language toggle.
  onLangChange(() => { if (dialog.open) showContext(); });

  $(".ask-close").addEventListener("click", () => dialog.close());
  // Close when tapping the dark area outside the panel.
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
}

function buildDialog(suggestions) {
  const dialog = document.createElement("dialog");
  dialog.className = "ask-dialog";
  dialog.setAttribute("aria-labelledby", "ask-title");
  const chips = suggestions
    .map((key) => `<button type="button" class="chip" data-suggest="${key}" data-i18n="${key}"></button>`)
    .join("");
  // Static markup only: all text is filled in by applyI18n via data-i18n keys.
  dialog.innerHTML = `
    <div class="ask-panel">
      <div class="ask-head">
        <h2 id="ask-title" data-i18n="ask.title"></h2>
        <button type="button" class="icon-btn ask-close" data-i18n-aria="ask.close">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <p class="small muted" data-i18n="ask.sees"></p>
      <ul class="ask-context small"></ul>
      <div class="chips">${chips}</div>
      <form class="ask-form">
        <label for="ask-question" class="small" data-i18n="ask.label"></label>
        <textarea id="ask-question" rows="2" maxlength="300" data-i18n-placeholder="ask.placeholder"></textarea>
        <button type="submit" class="btn" id="ask-send" data-i18n="ask.send"></button>
      </form>
      <div id="ask-answer" class="ask-answer" aria-live="polite" hidden></div>
      <p class="small muted" data-i18n="ask.disclaimer"></p>
    </div>`;
  return dialog;
}
