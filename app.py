"""FastAPI app for Vercel: Telegram sends every update to POST /api/webhook.

Vercel finds this file automatically: it looks for `app.py` in the project root
with a FastAPI instance named `app`, and routes every request to it.
(Checked in the Vercel FastAPI docs, December 2026.)

For local testing use scripts/poll.py, which needs no public URL.
tests/test_webhook.py checks this file without a server.
"""

import logging
import secrets

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool

from cikgu import bot, config

config.setup_logging()
log = logging.getLogger("webhook")

app = FastAPI(title="Cikgu STEM", docs_url=None, redoc_url=None)


@app.get("/")
def home() -> dict:
    """A simple check that the deployment is up (open the Vercel URL in a browser)."""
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
