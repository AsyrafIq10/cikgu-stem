// Spam filter lab (Computer/AI tab): students collect example messages, train a
// Naive Bayes classifier and see which words it learned to trust. Runs in the browser;
// the messages are kept only in this browser (localStorage), never uploaded.
// The maths and the starter messages are in spam-filter.js (tested with node).

import { t, onLangChange } from "./i18n.js";
import {
  train, classify, topWords, verdict, trainingCheck, cleanMessage,
  STARTER, EXPERIMENTS, MAX_MESSAGES,
} from "./spam-filter.js";

const STORE_KEY = "ck-spam-data";

/** Sets up the Spam filter lab. Returns { getContext, pause }. */
export function initSpamLab() {
  const el = (id) => document.getElementById(id);
  const input = el("spam-input");
  const testBox = el("spam-test");
  const resultBox = el("spam-result");

  let data = load();          // [{text, spam}]
  let model = null;           // trained model, or null until Train is pressed
  let last = null;            // {text, result} of the last check
  let experiment = null;      // name of the last experiment loaded
  const msgs = { data: null, train: null }; // {key, vars} so they can be re-translated

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(saved)
        ? saved.filter((m) => typeof m?.text === "string" && typeof m.spam === "boolean").slice(0, MAX_MESSAGES)
        : [];
    } catch {
      return [];
    }
  }
  function store() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* private mode: memory only */ }
  }

  function say(which, key, vars = {}) {
    msgs[which] = key ? { key, vars } : null;
    el(`spam-${which === "data" ? "data" : "train"}-msg`).textContent = key ? t(key, vars) : "";
  }

  // ---------- 1. Data ----------
  function add(spam) {
    const text = cleanMessage(input.value);
    if (!text) return say("data", "spam.type_first");
    if (data.length >= MAX_MESSAGES) return say("data", "spam.full", { max: MAX_MESSAGES });
    if (data.some((m) => m.text.toLowerCase() === text.toLowerCase() && m.spam === spam)) return say("data", "spam.duplicate");
    data.push({ text, spam });
    input.value = "";
    say("data", spam ? "spam.added_spam" : "spam.added_normal", { n: data.filter((m) => m.spam === spam).length });
    dataChanged();
  }
  el("spam-add-spam").addEventListener("click", () => add(true));
  el("spam-add-normal").addEventListener("click", () => add(false));

  el("spam-starter").addEventListener("click", () => {
    if (hasOwnMessages() && !confirm(t("spam.replace_confirm"))) return;
    data = STARTER.map((m) => ({ ...m }));
    experiment = null;
    say("data", "spam.starter_loaded", { n: data.length });
    dataChanged();
  });

  el("spam-clear").addEventListener("click", () => {
    if (!data.length || !confirm(t("spam.clear_confirm"))) return;
    data = [];
    experiment = null;
    say("data", null);
    dataChanged();
  });

  for (const kind of ["spam", "normal"]) {
    el(`spam-list-${kind}`).addEventListener("click", (e) => {
      const btn = e.target.closest("[data-index]");
      if (!btn) return;
      data.splice(Number(btn.dataset.index), 1);
      say("data", null);
      dataChanged();
    });
  }

  /** Did the student type any messages of their own (that loading would throw away)? */
  function hasOwnMessages() {
    return data.some((m) => !STARTER.some((s) => s.text === m.text));
  }

  /** New data means the old model is out of date: train again. */
  function dataChanged() {
    store();
    say("train", model ? "spam.retrain" : null); // also clears an old "add a message first"
    model = null;
    renderLists();
    renderTop();
    renderResult();
  }

  function renderLists() {
    for (const [kind, spam] of [["spam", true], ["normal", false]]) {
      const list = el(`spam-list-${kind}`);
      const items = data.map((m, i) => ({ ...m, i })).filter((m) => m.spam === spam);
      el(`spam-n-${kind}`).textContent = items.length;
      list.replaceChildren(...items.map(({ text, i }) => {
        const li = document.createElement("li");
        const span = document.createElement("span");
        span.textContent = text;
        const del = document.createElement("button");
        del.type = "button";
        del.className = "spam-del";
        del.dataset.index = i;
        del.textContent = "×";
        del.setAttribute("aria-label", t("spam.delete", { text: text.slice(0, 40) }));
        li.append(span, del);
        return li;
      }));
      if (!items.length) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent = t("spam.list_empty");
        list.append(li);
      }
    }
  }

  // ---------- 2. Train ----------
  el("spam-train").addEventListener("click", () => {
    trainNow();
    if (cleanMessage(testBox.value)) check(); // show how the answer changed
  });

  function trainNow() {
    const c = trainingCheck(data);
    if (!c.ok) {
      model = null;
      return say("train", `spam.problem_${c.problem}`);
    }
    model = train(data);
    const warn = c.unbalanced ? " " + t("spam.warn_unbalanced") : c.few ? " " + t("spam.warn_few") : "";
    say("train", "spam.trained", { spam: c.spam, normal: c.normal, words: model.counts.size, warn });
    msgs.train.unbalanced = c.unbalanced;
    msgs.train.few = c.few;
    renderTop();
  }

  // ---------- 3. Test ----------
  el("spam-check").addEventListener("click", check);

  function check() {
    const text = cleanMessage(testBox.value);
    if (!text) {
      last = null;
      return renderResult();
    }
    last = { text, result: model ? classify(model, text) : null };
    renderResult();
  }

  function renderResult() {
    if (!last) {
      resultBox.hidden = true;
      return;
    }
    resultBox.hidden = false;
    const verdictEl = el("spam-verdict");
    if (!model || !last.result) {
      verdictEl.className = "spam-verdict";
      verdictEl.textContent = t("spam.train_first");
      el("spam-meter-fill").style.width = "0%";
      el("spam-words").replaceChildren();
      el("spam-explain").textContent = "";
      return;
    }
    const { spamChance, prior, words } = last.result;
    const kind = verdict(spamChance);
    const pct = Math.round(spamChance * 100);
    verdictEl.className = `spam-verdict is-${kind}`;
    verdictEl.textContent = t(`spam.v_${kind}`, { pct });
    el("spam-meter-fill").style.width = `${pct}%`;

    el("spam-words").replaceChildren(...words.map(({ word, weight, known }) => {
      const span = document.createElement("span");
      span.textContent = word;
      if (!known) {
        span.className = "unknown";
        span.title = t("spam.w_unknown");
      } else {
        const strength = 0.12 + 0.5 * Math.min(1, Math.abs(weight) / 2.5);
        span.style.background = weight > 0 ? `rgba(220, 38, 38, ${strength})` : `rgba(22, 163, 74, ${strength})`;
        span.title = t(weight > 0 ? "spam.w_spam" : "spam.w_normal", { x: Math.exp(Math.abs(weight)).toFixed(1) });
      }
      return span;
    }));

    el("spam-explain").textContent = explain(prior, words);
  }

  /** One or two sentences on why: the starting point, the strongest clues, the unknown words. */
  function explain(prior, words) {
    const known = words.filter((w) => w.known && w.weight !== 0);
    const spamClues = known.filter((w) => w.weight > 0).sort((a, b) => b.weight - a.weight).slice(0, 3).map((w) => w.word);
    const normalClues = known.filter((w) => w.weight < 0).sort((a, b) => a.weight - b.weight).slice(0, 3).map((w) => w.word);
    const unknown = words.filter((w) => !w.known).length;
    const parts = [t("spam.explain_start", {
      pct: Math.round(100 / (1 + Math.exp(-prior))),
      s: model.spam,
      n: model.spam + model.normal,
    })];
    if (spamClues.length) parts.push(t("spam.explain_spam", { words: spamClues.join(", ") }));
    if (normalClues.length) parts.push(t("spam.explain_normal", { words: normalClues.join(", ") }));
    if (unknown) parts.push(t("spam.explain_unknown", { n: unknown, total: words.length }));
    return parts.join(" ");
  }

  // ---------- What the model learned ----------
  function renderTop() {
    const top = model ? topWords(model) : { spam: [], normal: [] };
    for (const kind of ["spam", "normal"]) {
      const list = el(`spam-top-${kind}`);
      list.replaceChildren(...top[kind].map(({ word, weight }) => {
        const li = document.createElement("li");
        const ratio = document.createElement("span");
        ratio.className = "ratio";
        ratio.textContent = ` ×${Math.exp(Math.abs(weight)).toFixed(1)}`;
        li.append(word, ratio);
        return li;
      }));
      if (!top[kind].length) {
        const li = document.createElement("li");
        li.className = "muted";
        li.textContent = t(model ? "spam.top_none" : "spam.top_untrained");
        list.append(li);
      }
    }
  }

  // ---------- Experiments ----------
  document.querySelectorAll("[data-exp]").forEach((btn) => btn.addEventListener("click", () => {
    const name = btn.dataset.exp;
    const exp = EXPERIMENTS[name];
    if (hasOwnMessages() && !confirm(t("spam.replace_confirm"))) return;
    experiment = name;
    data = exp.pick.map((i) => ({ ...STARTER[i] }));
    store();
    renderLists();
    say("data", "spam.exp_loaded", { n: data.length });
    trainNow();
    testBox.value = exp.test;
    input.value = name === "trick" ? exp.test : ""; // ready to "Add as spam"
    check();
    showNote();
    el("spam-result").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }));

  function showNote() {
    const note = el("spam-exp-note");
    note.hidden = !experiment;
    if (experiment) note.textContent = t(`spam.note_${experiment}`);
  }

  // ---------- Language change and start ----------
  onLangChange(() => {
    for (const which of ["data", "train"]) {
      const m = msgs[which];
      if (!m) continue;
      if (which === "train" && m.key === "spam.trained") {
        m.vars.warn = m.unbalanced ? " " + t("spam.warn_unbalanced") : m.few ? " " + t("spam.warn_few") : "";
      }
      el(`spam-${which}-msg`).textContent = t(m.key, m.vars);
    }
    renderLists();
    renderTop();
    renderResult();
    showNote();
  });

  renderLists();
  renderTop();
  if (!data.length) say("data", "spam.start_hint");

  // ---------- For "Ask Cikgu" ----------
  function getContext() {
    const spam = data.filter((m) => m.spam).length;
    const items = [
      { label: t("spam.ctx_model"), key: "model", value: "Naive Bayes word counts (Laplace smoothing)" },
      { label: t("spam.list_spam"), key: "spam_examples", value: String(spam) },
      { label: t("spam.list_normal"), key: "normal_examples", value: String(data.length - spam) },
      { label: t("spam.ctx_trained"), key: "trained", value: t(model ? "pend.yes" : "pend.no") },
    ];
    if (experiment) items.push({ label: t("spam.ctx_experiment"), key: "experiment", value: t(`spam.exp_${experiment}`) });
    if (model) {
      const top = topWords(model, 4);
      items.push(
        { label: t("spam.top_spam"), key: "top_spam_words", value: top.spam.map((w) => w.word).join(", ") || "-" },
        { label: t("spam.top_normal"), key: "top_normal_words", value: top.normal.map((w) => w.word).join(", ") || "-" },
      );
    }
    if (last?.result) {
      const { spamChance, prior, words } = last.result;
      items.push(
        { label: t("spam.test_label"), key: "tested_message", value: last.text.slice(0, 160) },
        { label: t("spam.ctx_result"), key: "spam_chance", value: `${Math.round(spamChance * 100)}% (${verdict(spamChance)})` },
        { label: t("spam.ctx_prior"), key: "starting_point_before_reading_words", value: `${Math.round(100 / (1 + Math.exp(-prior)))}% spam` },
        { label: t("spam.ctx_unknown"), key: "words_never_seen_in_training", value: `${words.filter((w) => !w.known).length} of ${words.length}` },
      );
    }
    return items;
  }

  return { getContext, pause: () => {} };
}
