"""Helpers shared by the website's API routes: visitor IDs and rate limits."""

import hashlib
import hmac
import logging
import time

from fastapi import Request

from cikgu import config, store

log = logging.getLogger(__name__)


def client_id(request: Request) -> str:
    """A hash of the visitor's IP address (we never store the IP itself).

    On Vercel, the first address in X-Forwarded-For is the visitor.
    The hash is keyed with a server secret so it can't be reversed by guessing IPs.
    """
    forwarded = request.headers.get("x-forwarded-for", "")
    ip = forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")
    key = (config.WEBHOOK_SECRET or "cikgu-local").encode()
    return hmac.new(key, ip.encode(), hashlib.sha256).hexdigest()[:16]


def limited(rules: list[tuple[str, int, int]]) -> bool:
    """True if any (key, limit, window_seconds) rule is over its limit.
    If Redis is down, don't block students."""
    try:
        return any(store.over_limit(key, limit, window) for key, limit, window in rules)
    except Exception:  # noqa: BLE001 - rate limiting must never break the feature
        log.exception("Rate limiter failed; allowing the request")
        return False


def ask_limited(client: str) -> bool:
    """Gemini questions (labs and books share these limits): a few a minute and a daily cap
    per visitor, plus a site-wide daily cap that protects the free Gemini quota."""
    day = time.strftime("%Y%m%d", time.gmtime())
    return limited([
        (f"rl:ask:min:{client}", config.ASK_PER_MINUTE, 60),
        (f"rl:ask:day:{client}:{day}", config.ASK_PER_DAY, 86400),
        (f"rl:ask:all:{day}", config.ASK_SITE_PER_DAY, 86400),
    ])


def daily_limited(action: str, client: str, limit: int) -> bool:
    """A simple per-visitor daily cap, e.g. daily_limited("upload", client, 30)."""
    day = time.strftime("%Y%m%d", time.gmtime())
    return limited([(f"rl:{action}:{client}:{day}", limit, 86400)])
