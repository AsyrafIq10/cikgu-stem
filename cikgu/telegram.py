"""Thin wrapper around the Telegram Bot API using httpx.

We call the HTTP API directly instead of using python-telegram-bot,
because it is small and works well in serverless functions.
Docs: https://core.telegram.org/bots/api
"""

import logging

import httpx

from cikgu import config

log = logging.getLogger(__name__)

# Telegram rejects messages longer than 4096 characters.
TELEGRAM_MAX_CHARS = 4096

_client: httpx.Client | None = None


def _http() -> httpx.Client:
    """Reuse one HTTP client (faster than opening a new connection each call)."""
    global _client
    if _client is None:
        # Long polling waits up to 30 s, so allow a bit more than that.
        _client = httpx.Client(timeout=40)
    return _client


def call(method: str, **params) -> dict | list | bool | None:
    """Call a Bot API method and return its `result`. Logs and returns None on error."""
    url = f"https://api.telegram.org/bot{config.telegram_token()}/{method}"
    # Drop parameters that are None so we don't send "null" to Telegram.
    payload = {k: v for k, v in params.items() if v is not None}
    try:
        response = _http().post(url, json=payload)
        data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        log.error("Telegram %s failed: %s", method, exc)
        return None
    if not data.get("ok"):
        log.error("Telegram %s error: %s", method, data.get("description"))
        return None
    return data.get("result")


# --- Helpers for the methods we use ---

def send_message(chat_id: int, text: str, buttons: list[list[dict]] | None = None):
    """Send plain text, optionally with inline buttons.

    `buttons` is a list of rows; each button is {"text": ..., "callback_data": ...}.
    """
    if len(text) > TELEGRAM_MAX_CHARS:
        text = text[: TELEGRAM_MAX_CHARS - 1] + "…"
    markup = {"inline_keyboard": buttons} if buttons else None
    return call("sendMessage", chat_id=chat_id, text=text, reply_markup=markup)


def send_chat_action(chat_id: int, action: str = "typing"):
    """Show "typing…" in the chat while we wait for Gemini."""
    return call("sendChatAction", chat_id=chat_id, action=action)


def answer_callback_query(callback_query_id: str, text: str | None = None):
    """Stop the loading spinner on a button the user tapped."""
    return call("answerCallbackQuery", callback_query_id=callback_query_id, text=text)


def remove_buttons(chat_id: int, message_id: int):
    """Remove inline buttons from a message (e.g. after a choice is made)."""
    return call("editMessageReplyMarkup", chat_id=chat_id, message_id=message_id,
                reply_markup={"inline_keyboard": []})


def get_file(file_id: str) -> dict | None:
    """Get file info (including `file_path`) for a voice note or photo."""
    return call("getFile", file_id=file_id)


def download_file(file_path: str) -> bytes:
    """Download a file using the `file_path` returned by get_file."""
    url = f"https://api.telegram.org/file/bot{config.telegram_token()}/{file_path}"
    response = _http().get(url)
    response.raise_for_status()
    return response.content


def download(file_id: str) -> bytes | None:
    """Download a voice note or photo by its file_id. Returns None if it fails."""
    info = get_file(file_id)
    if not info or "file_path" not in info:
        return None
    try:
        return download_file(info["file_path"])
    except httpx.HTTPError as exc:
        log.error("Telegram file download failed: %s", exc)
        return None


def get_updates(offset: int | None = None, timeout: int = 30) -> list[dict]:
    """Long polling: wait up to `timeout` seconds for new updates (local dev only)."""
    result = call("getUpdates", offset=offset, timeout=timeout,
                  allowed_updates=["message", "callback_query"])
    return result or []


def delete_webhook():
    """Polling does not work while a webhook is set, so poll.py removes it first."""
    return call("deleteWebhook")
