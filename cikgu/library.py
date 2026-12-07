"""Library: subject "books" made by students, with files (PDF/PNG/JPG) and text notes.

No login. The browser makes a random device ID and edit token (kept in localStorage) and sends
them with requests. We store only hashes of them; the token proves who may edit or delete a book.

Redis keys (spec section 4):
    book:{id}          JSON  title, subject, lang, description, owner (nickname),
                             owner_device (hash), token_hash, created
    books:index        zset  book id -> created time (newest first)
    book:{id}:files    hash  material id -> JSON {id, kind: "file"|"note", name, url, size, type,
                             created, text (notes only)}. A hash instead of the spec's list, so one
                             material can be deleted by id.
    book:{id}:text     hash  material id -> text pulled out of a PDF (for "Ask Cikgu about this book")
    report:{id}        hash  count, last_reason, last_at
"""

import hashlib
import io
import json
import logging
import re
import secrets
import time

from cikgu import blobstore, store

log = logging.getLogger(__name__)

SUBJECTS = ["physics", "maths", "programming", "electronics", "chemistry", "biology",
            "engineering", "other"]
LANGS = ["bm", "en"]
MAX_FILE_BYTES = 4 * 1024 * 1024   # Vercel Functions accept at most 4.5 MB per request
MAX_FILES = 10                     # files per book
MAX_NOTES = 20                     # text notes per book
MAX_NOTE_CHARS = 5000
MAX_TEXT_CHARS = 20000             # text kept per PDF for Ask Cikgu
MAX_PDF_PAGES = 40
HIDE_AFTER_REPORTS = 3             # books with this many reports leave the public list
MAX_LIST = 200

# Real file types come from the first bytes ("magic numbers"), not the name the browser sends.
FILE_TYPES = {
    "application/pdf": (b"%PDF-", ".pdf"),
    "image/png": (b"\x89PNG\r\n\x1a\n", ".png"),
    "image/jpeg": (b"\xff\xd8\xff", ".jpg"),
}

TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{32,128}$")


class LibraryError(Exception):
    """A problem the student can fix. `code` becomes {"error": code} with `status`."""

    def __init__(self, code: str, status: int = 400):
        super().__init__(code)
        self.code = code
        self.status = status


# ---------- Small helpers ----------

def sha256(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def new_id() -> str:
    return secrets.token_urlsafe(8)


def valid_token(token: str | None) -> bool:
    return bool(token and TOKEN_RE.match(token))


def detect_type(data: bytes) -> str | None:
    """'application/pdf', 'image/png', 'image/jpeg' or None."""
    for mime, (magic, _) in FILE_TYPES.items():
        if data.startswith(magic):
            return mime
    return None


def clean_filename(name: str, mime: str) -> str:
    """A safe display name ending in the right extension, e.g. 'Ohm notes.pdf'."""
    stem = re.sub(r"\.[A-Za-z0-9]{1,5}$", "", name or "").strip()
    stem = re.sub(r"[^\w .()-]", "_", stem)[:70].strip(" .") or "file"
    return stem + FILE_TYPES[mime][1]


def extract_pdf_text(data: bytes) -> str:
    """Text from the first pages of a PDF ("" if it has none, e.g. a scan)."""
    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data))
        parts = []
        for page in reader.pages[:MAX_PDF_PAGES]:
            parts.append(page.extract_text() or "")
            if sum(len(p) for p in parts) > MAX_TEXT_CHARS:
                break
        text = re.sub(r"[ \t]+", " ", "\n".join(parts))
        return re.sub(r"\n{3,}", "\n\n", text).strip()[:MAX_TEXT_CHARS]
    except Exception:  # noqa: BLE001 - a broken PDF is still a valid upload, just without text
        log.warning("Could not read text from a PDF", exc_info=True)
        return ""


# ---------- Books ----------

def _get_raw(book_id: str) -> dict:
    raw = store.r().get(f"book:{book_id}") if re.fullmatch(r"[\w-]{6,20}", book_id) else None
    if not raw:
        raise LibraryError("not_found", 404)
    return json.loads(raw)


def _public(book: dict) -> dict:
    """What the browser may see (no hashes)."""
    return {k: v for k, v in book.items() if k not in ("token_hash", "owner_device")}


def is_owner(book: dict, token: str | None) -> bool:
    return valid_token(token) and secrets.compare_digest(book["token_hash"], sha256(token))


def require_owner(book_id: str, token: str | None) -> dict:
    book = _get_raw(book_id)
    if not is_owner(book, token):
        raise LibraryError("forbidden", 403)
    return book


def create_book(fields: dict, nickname: str, device_id: str, token: str) -> dict:
    if not valid_token(token) or not valid_token(device_id):
        raise LibraryError("bad_identity")
    book = {
        "id": new_id(),
        **fields,
        "owner": nickname,
        "owner_device": sha256(device_id)[:16],
        "token_hash": sha256(token),
        "created": int(time.time()),
    }
    store.r().set(f"book:{book['id']}", json.dumps(book))
    store.r().zadd("books:index", {book["id"]: book["created"]})
    return _public(book)


def update_book(book_id: str, token: str | None, fields: dict) -> dict:
    book = require_owner(book_id, token)
    book.update(fields)
    store.r().set(f"book:{book_id}", json.dumps(book))
    return _public(book)


def delete_book(book_id: str, token: str | None) -> None:
    require_owner(book_id, token)
    urls = [m["url"] for m in _materials(book_id) if m.get("url")]
    blobstore.delete(urls)
    store.r().delete(f"book:{book_id}", f"book:{book_id}:files", f"book:{book_id}:text", f"report:{book_id}")
    store.r().zrem("books:index", book_id)


def _materials(book_id: str) -> list[dict]:
    data = store.r().hgetall(f"book:{book_id}:files") or {}
    return sorted((json.loads(v) for v in data.values()), key=lambda m: m["created"])


def get_book(book_id: str, token: str | None = None) -> dict:
    book = _get_raw(book_id)
    materials = _materials(book_id)
    text_ids = set((store.r().hgetall(f"book:{book_id}:text") or {}).keys())
    for m in materials:
        m["has_text"] = m["kind"] == "note" or m["id"] in text_ids
    return {**_public(book), "materials": materials, "mine": is_owner(book, token)}


def list_books(query: str = "", subject: str = "") -> list[dict]:
    """Newest first. Search looks in the title, description and owner nickname."""
    ids = store.r().zrange("books:index", 0, MAX_LIST - 1, rev=True) or []
    if not ids:
        return []
    raws = store.r().mget(*[f"book:{i}" for i in ids])
    # One round trip for all counts (Upstash is HTTP: many small calls would be slow).
    pipe = store.r().pipeline()
    for book_id in ids:
        pipe.hlen(f"book:{book_id}:files")
        pipe.hget(f"report:{book_id}", "count")
    results = pipe.exec()
    counts = {i: int(results[2 * n] or 0) for n, i in enumerate(ids)}
    reports = {i: int(results[2 * n + 1] or 0) for n, i in enumerate(ids)}
    q = query.strip().lower()
    books = []
    for raw in raws:
        if not raw:
            continue
        book = json.loads(raw)
        if reports.get(book["id"], 0) >= HIDE_AFTER_REPORTS:
            continue  # hidden until someone checks it
        if subject and book["subject"] != subject:
            continue
        if q and q not in f"{book['title']} {book['description']} {book['owner']}".lower():
            continue
        books.append({**_public(book), "material_count": counts.get(book["id"], 0)})
    return books


# ---------- Materials ----------

def add_file(book_id: str, token: str | None, filename: str, data: bytes) -> dict:
    require_owner(book_id, token)
    if not data:
        raise LibraryError("empty_file")
    if len(data) > MAX_FILE_BYTES:
        raise LibraryError("too_large", 413)
    mime = detect_type(data)
    if mime is None:
        raise LibraryError("bad_type", 415)
    materials = _materials(book_id)
    if sum(m["kind"] == "file" for m in materials) >= MAX_FILES:
        raise LibraryError("too_many_files")

    name = clean_filename(filename, mime)
    material_id = new_id()
    url = blobstore.put(f"library/{book_id}/{name}", data, mime)
    material = {"id": material_id, "kind": "file", "name": name, "url": url, "size": len(data),
                "type": mime, "created": int(time.time())}
    store.r().hset(f"book:{book_id}:files", material_id, json.dumps(material))
    if mime == "application/pdf":
        text = extract_pdf_text(data)
        if text:
            store.r().hset(f"book:{book_id}:text", material_id, text)
    return material


def add_note(book_id: str, token: str | None, title: str, text: str) -> dict:
    require_owner(book_id, token)
    if sum(m["kind"] == "note" for m in _materials(book_id)) >= MAX_NOTES:
        raise LibraryError("too_many_notes")
    material = {"id": new_id(), "kind": "note", "name": title, "text": text, "size": len(text),
                "type": "text/plain", "created": int(time.time())}
    store.r().hset(f"book:{book_id}:files", material["id"], json.dumps(material))
    return material


def delete_material(book_id: str, token: str | None, material_id: str) -> None:
    require_owner(book_id, token)
    raw = store.r().hget(f"book:{book_id}:files", material_id)
    if not raw:
        raise LibraryError("not_found", 404)
    material = json.loads(raw)
    if material.get("url"):
        blobstore.delete([material["url"]])
    store.r().hdel(f"book:{book_id}:files", material_id)
    store.r().hdel(f"book:{book_id}:text", material_id)


# ---------- Reports ----------

def report_book(book_id: str, reason: str) -> None:
    _get_raw(book_id)  # 404 if it doesn't exist
    key = f"report:{book_id}"
    store.r().hincrby(key, "count", 1)
    store.r().hset(key, values={"last_reason": reason or "-", "last_at": str(int(time.time()))})


# ---------- Text for "Ask Cikgu about this book" ----------

def book_sources(book_id: str, limit_chars: int) -> tuple[dict, list[tuple[str, str]]]:
    """The book and [(material name, text), ...] fitting in `limit_chars`, notes first."""
    book = _get_raw(book_id)
    materials = _materials(book_id)
    texts = store.r().hgetall(f"book:{book_id}:text") or {}
    sources, used = [], 0
    ordered = [m for m in materials if m["kind"] == "note"] + [m for m in materials if m["kind"] == "file"]
    for m in ordered:
        text = m.get("text") if m["kind"] == "note" else texts.get(m["id"])
        if not text or used >= limit_chars:
            continue
        piece = text[: limit_chars - used]
        sources.append((m["name"], piece))
        used += len(piece)
    return _public(book), sources
