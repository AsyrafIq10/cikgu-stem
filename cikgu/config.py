"""Configuration: every setting comes from environment variables.

Locally these are loaded from a `.env` file (see `.env.example`).
On Vercel they come from Project Settings -> Environment Variables.
Secrets are never written in code.
"""

import os

from dotenv import load_dotenv

# Load .env if it exists. On Vercel there is no .env file, so this does nothing there.
load_dotenv()


def _first_env(*names: str) -> str | None:
    """Return the value of the first environment variable that is set."""
    for name in names:
        value = os.getenv(name)
        if value:
            return value
    return None


def _required(value: str | None, names: str) -> str:
    if not value:
        raise RuntimeError(f"Missing environment variable: {names}. See .env.example.")
    return value


# --- Telegram ---
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
# Used later by the Vercel webhook to check requests really come from Telegram.
WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET")

# --- Gemini ---
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
# Main model, and a lighter model used for the one retry when the main model
# is busy or slow. Both were checked against the API on 2026-12-06; override in .env.
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
GEMINI_FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite")
# Keep this well below the Vercel function time limit (set in a later step).
GEMINI_TIMEOUT_SECONDS = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "25"))

# --- Upstash Redis ---
# The Upstash console shows UPSTASH_REDIS_REST_URL / _TOKEN.
# The Vercel Marketplace integration may create KV_REST_API_URL / _TOKEN instead.
# We accept either; check the real names in Vercel after adding the integration.
REDIS_URL = _first_env("UPSTASH_REDIS_REST_URL", "KV_REST_API_URL")
REDIS_TOKEN = _first_env("UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_TOKEN")

# --- Behaviour ---
HISTORY_TURNS = 6                  # remember the last ~6 turns per user
HISTORY_TTL_SECONDS = 24 * 3600    # forget the conversation after 24 hours
SEEN_TTL_SECONDS = 10 * 60         # remember update_ids for 10 minutes (dedupe)
QUIZ_TTL_SECONDS = 60 * 60         # an unfinished quiz expires after 1 hour
MAX_REPLY_CHARS = 1000             # low-bandwidth target for normal replies
MAX_VOICE_SECONDS = 120            # longer voice notes are slow and costly to process
MAX_FILE_BYTES = 10 * 1024 * 1024  # skip photos/files above 10 MB


def telegram_token() -> str:
    return _required(TELEGRAM_BOT_TOKEN, "TELEGRAM_BOT_TOKEN")


def gemini_key() -> str:
    return _required(GEMINI_API_KEY, "GEMINI_API_KEY")


def redis_credentials() -> tuple[str, str]:
    url = _required(REDIS_URL, "UPSTASH_REDIS_REST_URL (or KV_REST_API_URL)")
    token = _required(REDIS_TOKEN, "UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_TOKEN)")
    return url, token
