"""Library API routes (/api/books...). The logic is in library.py; this file checks input.

    GET    /api/books?q=&subject=          list books (newest first)
    POST   /api/books                      create a book
    GET    /api/books/{id}                 one book with its materials
    PATCH  /api/books/{id}                 edit (owner only)
    DELETE /api/books/{id}                 delete with all files (owner only)
    POST   /api/books/{id}/files           upload one PDF/PNG/JPG, raw body, max 4 MB (owner only)
    POST   /api/books/{id}/notes           add a text note (owner only)
    DELETE /api/books/{id}/files/{mid}     remove a file or note (owner only)
    POST   /api/books/{id}/report          report a book
    POST   /api/books/{id}/ask             Ask Cikgu about this book

"Owner" = the request carries the edit token (X-Edit-Token header) of the device that made it.
Errors come back as {"error": "<code>"} so the page can show a friendly, translated message.
"""

from typing import Literal
from urllib.parse import unquote

from fastapi import APIRouter, FastAPI, Header, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator

from cikgu import blobstore, library, tutor, web

router = APIRouter(prefix="/api/books")

CREATES_PER_DAY = 10
UPLOADS_PER_DAY = 40
REPORTS_PER_DAY = 10

Subject = Literal["physics", "maths", "programming", "electronics", "chemistry", "biology",
                  "engineering", "other"]
Lang = Literal["bm", "en"]


def _tidy(value: str) -> str:
    return " ".join(value.split())  # trim, and no line breaks or repeated spaces


class BookFields(BaseModel):
    title: str = Field(min_length=3, max_length=80)
    subject: Subject
    lang: Lang
    description: str = Field(default="", max_length=300)

    @field_validator("title", "description", mode="before")
    @classmethod
    def tidy(cls, value):
        return _tidy(value) if isinstance(value, str) else value


class BookCreate(BookFields):
    nickname: str = Field(min_length=2, max_length=24)

    @field_validator("nickname", mode="before")
    @classmethod
    def tidy_nickname(cls, value):
        return _tidy(value) if isinstance(value, str) else value


class BookUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=80)
    subject: Subject | None = None
    lang: Lang | None = None
    description: str | None = Field(default=None, max_length=300)

    @field_validator("title", "description", mode="before")
    @classmethod
    def tidy(cls, value):
        return _tidy(value) if isinstance(value, str) else value


class NoteIn(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    text: str = Field(min_length=1, max_length=library.MAX_NOTE_CHARS)

    @field_validator("title", mode="before")
    @classmethod
    def tidy(cls, value):
        return _tidy(value) if isinstance(value, str) else value


class ReportIn(BaseModel):
    reason: str = Field(default="", max_length=200)


class BookQuestion(BaseModel):
    question: str = Field(min_length=1, max_length=300)
    language: Lang


def _error(code: str, status: int) -> JSONResponse:
    return JSONResponse({"error": code}, status_code=status)


# ---------- Books ----------

@router.get("")
def list_books(q: str = "", subject: str = ""):
    return {"books": library.list_books(q[:80], subject if subject in library.SUBJECTS else "")}


@router.post("", status_code=201)
def create_book(body: BookCreate, request: Request,
                x_device_id: str | None = Header(default=None),
                x_edit_token: str | None = Header(default=None)):
    if web.daily_limited("book", web.client_id(request), CREATES_PER_DAY):
        return _error("rate_limited", 429)
    fields = body.model_dump(exclude={"nickname"})
    return library.create_book(fields, body.nickname, x_device_id or "", x_edit_token or "")


@router.get("/{book_id}")
def get_book(book_id: str, x_edit_token: str | None = Header(default=None)):
    return library.get_book(book_id, x_edit_token)


@router.patch("/{book_id}")
def update_book(book_id: str, body: BookUpdate, x_edit_token: str | None = Header(default=None)):
    return library.update_book(book_id, x_edit_token, body.model_dump(exclude_none=True))


@router.delete("/{book_id}")
def delete_book(book_id: str, x_edit_token: str | None = Header(default=None)):
    library.delete_book(book_id, x_edit_token)
    return {"ok": True}


# ---------- Materials ----------

@router.post("/{book_id}/files", status_code=201)
async def upload_file(book_id: str, request: Request,
                      x_edit_token: str | None = Header(default=None),
                      x_file_name: str | None = Header(default=None),
                      content_length: int | None = Header(default=None)):
    """The browser sends the file itself as the request body (no form encoding),
    with its name in the X-File-Name header (URL-encoded, so any language works)."""
    # Refuse big files before reading them.
    if content_length is not None and content_length > library.MAX_FILE_BYTES:
        return _error("too_large", 413)
    if web.daily_limited("upload", web.client_id(request), UPLOADS_PER_DAY):
        return _error("rate_limited", 429)
    data = await request.body()
    name = unquote(x_file_name or "file")[:200]
    return await run_in_threadpool(library.add_file, book_id, x_edit_token, name, data)


@router.post("/{book_id}/notes", status_code=201)
def add_note(book_id: str, body: NoteIn, x_edit_token: str | None = Header(default=None)):
    return library.add_note(book_id, x_edit_token, body.title, body.text)


@router.delete("/{book_id}/files/{material_id}")
def delete_material(book_id: str, material_id: str, x_edit_token: str | None = Header(default=None)):
    library.delete_material(book_id, x_edit_token, material_id)
    return {"ok": True}


# ---------- Report and Ask ----------

@router.post("/{book_id}/report")
def report_book(book_id: str, body: ReportIn, request: Request):
    if web.daily_limited("report", web.client_id(request), REPORTS_PER_DAY):
        return _error("rate_limited", 429)
    library.report_book(book_id, _tidy(body.reason))
    return {"ok": True}


@router.post("/{book_id}/ask")
def ask_book(book_id: str, body: BookQuestion, request: Request):
    if web.ask_limited(web.client_id(request)):
        return _error("rate_limited", 429)
    book, sources = library.book_sources(book_id, tutor.BOOK_TEXT_LIMIT)
    try:
        answer = tutor.ask_book(book, sources, body.question, body.language)
    except tutor.TutorError:
        return _error("busy", 503)
    if not answer:
        return _error("busy", 503)
    return {"answer": answer, "sources": [name for name, _ in sources], "language": body.language}


def setup(app: FastAPI) -> None:
    """Add the routes and turn library errors into {"error": code} replies."""
    app.include_router(router)

    @app.exception_handler(library.LibraryError)
    async def library_error(_request, exc: library.LibraryError):
        return _error(exc.code, exc.status)

    @app.exception_handler(blobstore.BlobUnavailable)
    async def storage_error(_request, _exc):
        return _error("storage_unavailable", 503)
