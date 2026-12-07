"""FastAPI app for Vercel.

- POST /api/webhook: Telegram sends every bot update here.
- POST /api/ask: the website's "Ask Cikgu" panel (lab questions).
- /api/books...: the Library (cikgu/library_api.py).
- GET /api/health: a simple "is it up?" check.
The static website lives in public/ and is served by the Vercel CDN, not by this app.

Vercel finds this file automatically: it looks for `app.py` in the project root
with a FastAPI instance named `app`, and routes every request to it.
(Checked in the Vercel FastAPI docs, December 2026.)

Local testing: scripts/poll.py for the bot; scripts/serve.py for the website plus /api.
tests/test_webhook.py and tests/test_ask.py check this file without a server.
"""

import logging
import secrets
from typing import Literal

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator

from cikgu import bot, config, library_api, store, tutor, web

config.setup_logging()
log = logging.getLogger("webhook")

app = FastAPI(title="Cikgu STEM", docs_url=None, redoc_url=None)
library_api.setup(app)  # /api/books... (the Library)


@app.get("/api/health")
def health() -> dict:
    """A simple check that the Python function is up.

    The website itself (/, /labs, ...) is static, in public/, served by Vercel's CDN.
    """
    return {"name": "Cikgu STEM", "status": "ok"}


@app.post("/api/webhook")
async def webhook(
    request: Request,
    x_telegram_bot_api_secret_token: str | None = Header(default=None),
) -> dict:
    """Receive one Telegram update.

    Telegram sends our secret in the X-Telegram-Bot-Api-Secret-Token header
    (we set it with scripts/set_webhook.py). Anything without it is rejected.
    """
    expected = config.WEBHOOK_SECRET
    if not expected:
        # Fail closed: without a secret configured we can't tell Telegram from anyone else.
        log.error("WEBHOOK_SECRET is not set; rejecting webhook call")
        raise HTTPException(status_code=401)
    if not secrets.compare_digest(x_telegram_bot_api_secret_token or "", expected):
        raise HTTPException(status_code=401)

    try:
        update = await request.json()
    except ValueError:
        return {"ok": True}  # not JSON: nothing to do, but don't make Telegram retry

    # handle_update is ordinary (blocking) code, so run it in a worker thread.
    # That keeps this async server free to accept other requests meanwhile.
    # It never raises: Gemini or Telegram problems become a friendly message
    # to the student, and we always answer Telegram with 200.
    await run_in_threadpool(bot.handle_update, update)
    return {"ok": True}


# ---------------------------------------------------------------------------
# Website: Ask Cikgu
# ---------------------------------------------------------------------------

ContextValue = str | int | float | bool


class AskRequest(BaseModel):
    """What the Ask Cikgu panel sends: which lab, the language, an optional
    question, and a short summary of the lab's current numbers."""

    lab: Literal["pendulum", "pendulum_sensor", "ml"]
    language: Literal["bm", "en"]
    question: str = Field(default="", max_length=300)
    context: dict[str, ContextValue] = Field(default_factory=dict)

    @field_validator("context")
    @classmethod
    def small_context(cls, value: dict[str, ContextValue]) -> dict[str, ContextValue]:
        # Keep what we forward to Gemini small and plain.
        if len(value) > 20:
            raise ValueError("too many context items")
        for name, item in value.items():
            if len(name) > 40 or (isinstance(item, str) and len(item) > 80):
                raise ValueError("context item too long")
        return value


# Shared with the Library routes (cikgu/web.py).
_client_id = web.client_id
_rate_limited = web.ask_limited


@app.post("/api/ask")
def ask(body: AskRequest, request: Request):
    """Answer a question about the student's current lab result.

    A normal (not async) function: FastAPI runs it in a worker thread,
    which suits the blocking Gemini and Redis calls.
    Errors come back as {"error": "<code>"} so the page can show a friendly message.
    """
    if _rate_limited(_client_id(request)):
        return JSONResponse({"error": "rate_limited"}, status_code=429)
    try:
        answer = tutor.ask_lab(body.lab, body.context, body.question, body.language)
    except tutor.TutorError:
        return JSONResponse({"error": "busy"}, status_code=503)
    if not answer:
        return JSONResponse({"error": "busy"}, status_code=503)
    return {"answer": answer, "language": body.language}
