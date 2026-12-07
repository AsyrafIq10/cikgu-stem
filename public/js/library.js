// Library page: browse books, open one, create/edit your own, upload files and notes,
// report a book, and Ask Cikgu about it. Needs a connection (the list comes from /api/books).
//
// No login: this phone keeps a random device ID and edit token in localStorage and sends
// them with requests. The server stores only hashes; the token proves which books are yours.
// Views: the list, or one book at /library#book=<id> (so the browser Back button works).

import { t, getLang, onLangChange } from "./i18n.js";
import { apiRequest, postJSON } from "./api.js";
import { SUBJECTS, MAX_FILES, checkFile, formatSize, downloadUrl, randomToken, bookIdFromHash } from "./lib-helpers.js";

const el = (id) => document.getElementById(id);
const ASK_COOLDOWN_MS = 4000;

// ---------- Identity (this device) ----------
function stored(key) {
  let value = localStorage.getItem(key);
  if (!value) {
    value = randomToken(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(key, value);
  }
  return value;
}
const ids = () => ({ "X-Device-Id": stored("ck-device"), "X-Edit-Token": stored("ck-token") });

/** A translated message for an ApiError code (falls back to a general one). */
function errorText(err) {
  const key = `lib.err.${err.code}`;
  const text = t(key);
  return text === key ? t("lib.err.general") : text;
}

function node(tag, props = {}, ...children) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children.filter((c) => c !== null && c !== undefined));
  return n;
}

// ---------- Subjects (both dropdowns) ----------
function fillSubjects() {
  const filter = el("lib-subject");
  const chosen = filter.value;
  filter.replaceChildren(node("option", { value: "", textContent: t("lib.all_subjects") }),
    ...SUBJECTS.map((s) => node("option", { value: s, textContent: t(`lib.s_${s}`) })));
  filter.value = chosen;
  const form = el("lib-form-subject");
  const formChosen = form.value || "physics";
  form.replaceChildren(...SUBJECTS.map((s) => node("option", { value: s, textContent: t(`lib.s_${s}`) })));
  form.value = formChosen;
}

// ---------- List view ----------
let books = [];
let searchTimer = null;

async function loadList() {
  const status = el("lib-status");
  status.textContent = t("lib.loading");
  const params = new URLSearchParams({ q: el("lib-q").value.trim(), subject: el("lib-subject").value });
  try {
    books = (await apiRequest("GET", `/api/books?${params}`)).books;
    renderList();
  } catch (err) {
    el("lib-books").replaceChildren();
    el("lib-empty").hidden = true;
    status.classList.remove("sr-only");
    status.textContent = err.code === "offline" ? t("lib.offline") : errorText(err);
  }
}

function renderList() {
  const status = el("lib-status");
  status.textContent = books.length ? t("lib.count", { n: books.length }) : t("lib.none");
  status.classList.toggle("sr-only", !books.length); // the empty card below shows the same text
  el("lib-empty").hidden = books.length > 0;
  el("lib-books").replaceChildren(...books.map((b) => node("li", {},
    node("a", { className: `lib-card s-${b.subject}`, href: `#book=${b.id}` },
      node("span", { className: "eyebrow", textContent: t(`lib.s_${b.subject}`) }),
      node("strong", { className: "lib-card-title", textContent: b.title }),
      b.description ? node("span", { className: "small", textContent: b.description }) : null,
      node("span", { className: "small muted", textContent: t("lib.card_meta", {
        owner: b.owner, lang: b.lang === "bm" ? "BM" : "EN", n: b.material_count }) }),
    ))));
}

el("lib-search").addEventListener("submit", (e) => { e.preventDefault(); loadList(); });
el("lib-q").addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadList, 350); });
el("lib-subject").addEventListener("change", loadList);

// ---------- One book ----------
let book = null; // the open book (with materials and "mine")

async function openBook(id) {
  el("lib-list-view").hidden = true;
  el("lib-book-view").hidden = false;
  el("bk-answer").hidden = true;
  el("bk-question").value = "";
  el("bk-upload-msg").textContent = "";
  el("bk-title").textContent = t("lib.loading");
  el("bk-materials").replaceChildren();
  try {
    book = await apiRequest("GET", `/api/books/${id}`, { headers: ids() });
    renderBook();
  } catch (err) {
    book = null;
    el("bk-title").textContent = err.code === "not_found" ? t("lib.err.not_found") : errorText(err);
    ["bk-subject", "bk-meta", "bk-desc"].forEach((k) => { el(k).textContent = ""; });
    el("bk-owner-tools").hidden = el("bk-add").hidden = true;
  }
  window.scrollTo(0, 0);
}

function renderBook() {
  el("bk-subject").textContent = t(`lib.s_${book.subject}`);
  el("bk-title").textContent = book.title;
  el("bk-meta").textContent = t("lib.book_meta", {
    owner: book.owner, lang: book.lang === "bm" ? "Bahasa Malaysia" : "English",
    date: new Date(book.created * 1000).toLocaleDateString(getLang() === "bm" ? "ms-MY" : "en-GB"),
  });
  el("bk-desc").textContent = book.description;
  el("bk-owner-tools").hidden = el("bk-add").hidden = !book.mine;
  el("bk-empty").hidden = book.materials.length > 0;
  el("bk-materials").replaceChildren(...book.materials.map(renderMaterial));
  document.title = `${book.title} · CikguKamek STEM`;
}

function renderMaterial(m) {
  const remove = book.mine
    ? node("button", { type: "button", className: "btn secondary small-btn", textContent: t("lib.remove"),
      onclick: () => removeMaterial(m) })
    : null;
  if (m.kind === "note") {
    return node("li", { className: "lib-material" },
      node("details", {},
        node("summary", {}, node("span", { className: "lib-icon", textContent: "📝", ariaHidden: "true" }), ` ${m.name}`),
        node("pre", { className: "lib-note", textContent: m.text })),
      remove);
  }
  const isImage = m.type.startsWith("image/");
  return node("li", { className: "lib-material" },
    isImage ? node("img", { className: "lib-thumb", src: m.url, alt: "", loading: "lazy" })
      : node("span", { className: "lib-icon", textContent: "PDF", ariaHidden: "true" }),
    node("div", { className: "lib-material-main" },
      node("a", { href: m.url, target: "_blank", rel: "noopener", textContent: m.name }),
      node("span", { className: "small muted", textContent: ` · ${formatSize(m.size)}` })),
    node("a", { className: "btn secondary small-btn", href: downloadUrl(m.url), download: m.name,
      textContent: t("lib.download") }),
    remove);
}

async function removeMaterial(m) {
  if (!confirm(t("lib.confirm_remove", { name: m.name }))) return;
  try {
    await apiRequest("DELETE", `/api/books/${book.id}/files/${m.id}`, { headers: ids() });
    await openBook(book.id);
  } catch (err) {
    alert(errorText(err));
  }
}

el("lib-back").addEventListener("click", () => { location.hash = ""; });

// ---------- Upload files ----------
el("bk-pick").addEventListener("click", () => el("bk-file").click());
el("bk-file").addEventListener("change", async () => {
  const files = [...el("bk-file").files];
  el("bk-file").value = "";
  const msg = el("bk-upload-msg");
  const room = MAX_FILES - book.materials.filter((m) => m.kind === "file").length;
  if (files.length > room) {
    msg.textContent = t("lib.err.too_many_files");
    return;
  }
  const problems = []; // one line per file that could not be added
  for (const [i, file] of files.entries()) {
    const problem = checkFile(file);
    if (problem) {
      problems.push(`${file.name}: ${t(`lib.err.${problem}`)}`);
      continue;
    }
    msg.textContent = t("lib.uploading", { i: i + 1, n: files.length, name: file.name });
    try {
      await apiRequest("POST", `/api/books/${book.id}/files`, {
        body: file,
        headers: { ...ids(), "X-File-Name": encodeURIComponent(file.name),
          "Content-Type": file.type || "application/octet-stream" },
        timeoutMs: 120000, // slow connections
      });
    } catch (err) {
      problems.push(`${file.name}: ${errorText(err)}`);
    }
  }
  await openBook(book.id); // (this clears the message, so set it afterwards)
  el("bk-upload-msg").textContent = problems.length ? problems.join("\n") : t("lib.uploaded");
});

// ---------- Notes ----------
el("bk-note-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = el("bk-note-msg");
  try {
    await postJSONWithIds(`/api/books/${book.id}/notes`, {
      title: el("bk-note-title").value, text: el("bk-note-text").value });
    el("bk-note-title").value = el("bk-note-text").value = "";
    await openBook(book.id);
    msg.textContent = t("lib.note_saved");
  } catch (err) {
    msg.textContent = errorText(err);
  }
});

function postJSONWithIds(path, json) {
  return apiRequest("POST", path, { json, headers: ids() });
}

// ---------- Create / edit ----------
const formDialog = el("lib-form-dialog");
let editing = false;

function openForm(edit) {
  editing = edit;
  const nick = localStorage.getItem("ck-nick") || "";
  el("lib-form-title").textContent = t(edit ? "lib.edit_title" : "lib.new_title");
  el("lib-nick-field").hidden = edit;
  el("lib-nick").required = !edit;
  el("lib-nick").value = nick;
  el("lib-title").value = edit ? book.title : "";
  el("lib-form-subject").value = edit ? book.subject : "physics";
  el("lib-desc").value = edit ? book.description : "";
  document.querySelector(`input[name="lib-lang"][value="${edit ? book.lang : getLang()}"]`).checked = true;
  el("lib-form-msg").textContent = "";
  formDialog.showModal();
}

el("lib-new").addEventListener("click", () => openForm(false));
el("lib-empty-new").addEventListener("click", () => openForm(false));
el("bk-edit").addEventListener("click", () => openForm(true));

el("lib-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fields = {
    title: el("lib-title").value,
    subject: el("lib-form-subject").value,
    lang: document.querySelector('input[name="lib-lang"]:checked').value,
    description: el("lib-desc").value,
  };
  const save = el("lib-form-save");
  save.disabled = true;
  try {
    if (editing) {
      await apiRequest("PATCH", `/api/books/${book.id}`, { json: fields, headers: ids() });
      formDialog.close();
      await openBook(book.id);
    } else {
      const nickname = el("lib-nick").value.trim();
      localStorage.setItem("ck-nick", nickname);
      const created = await postJSONWithIds("/api/books", { ...fields, nickname });
      formDialog.close();
      location.hash = `book=${created.id}`;
    }
  } catch (err) {
    el("lib-form-msg").textContent = err.code === "bad_request" ? t("lib.err.form") : errorText(err);
  } finally {
    save.disabled = false;
  }
});

el("bk-delete").addEventListener("click", async () => {
  if (!confirm(t("lib.confirm_delete", { title: book.title }))) return;
  try {
    await apiRequest("DELETE", `/api/books/${book.id}`, { headers: ids() });
    location.hash = "";
  } catch (err) {
    alert(errorText(err));
  }
});

// ---------- Report ----------
const reportDialog = el("lib-report-dialog");
el("bk-report").addEventListener("click", () => {
  el("lib-report-msg").textContent = "";
  reportDialog.showModal();
});
el("lib-report-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await postJSON(`/api/books/${book.id}/report`, { reason: el("lib-report-reason").value });
    el("lib-report-msg").textContent = t("lib.reported");
    setTimeout(() => reportDialog.close(), 1500);
  } catch (err) {
    el("lib-report-msg").textContent = errorText(err);
  }
});

// Close buttons and tapping outside close the dialogs.
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelector("[data-close]")?.addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
});

// ---------- Ask Cikgu about this book ----------
let asking = false;
el("bk-ask-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (asking || !book) return;
  asking = true;
  el("bk-ask-send").disabled = true;
  const answer = el("bk-answer");
  answer.hidden = false;
  answer.className = "ask-answer loading";
  answer.textContent = t("ask.thinking");
  try {
    const reply = await postJSON(`/api/books/${book.id}/ask`, {
      question: el("bk-question").value.trim(), language: getLang() });
    answer.className = "ask-answer";
    answer.textContent = reply.answer;
    if (reply.sources?.length) { // which materials Cikgu was given
      answer.append(node("span", { className: "lib-sources small muted",
        textContent: t("lib.sources", { names: reply.sources.join(", ") }) }));
    }
  } catch (err) {
    answer.className = "ask-answer error";
    const key = `ask.error.${err.code}`;
    answer.textContent = t(key) === key ? t("ask.error.busy") : t(key);
  }
  setTimeout(() => { asking = false; el("bk-ask-send").disabled = false; }, ASK_COOLDOWN_MS);
});

// ---------- Views ----------
function route() {
  const id = bookIdFromHash(location.hash);
  if (id) return openBook(id);
  book = null;
  el("lib-book-view").hidden = true;
  el("lib-list-view").hidden = false;
  document.title = t("library.doc_title");
  loadList();
}

window.addEventListener("hashchange", route);
window.addEventListener("online", () => { if (!book) loadList(); });
onLangChange(() => {
  fillSubjects();
  if (book) renderBook();
  else if (books.length) renderList();
});

fillSubjects();
route();
