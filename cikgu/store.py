"""Redis helpers (Upstash REST client).

Upstash talks to Redis over HTTPS, so there is no long-lived connection,
which suits serverless functions. Keys follow section 5 of the spec:

    user:{id}     hash  language, lite_mode, created_at, last_active, last_topic
    topics:{id}   hash  topic slug -> JSON {name, asked, last_score}
    hist:{id}     list  last ~6 turns as JSON, with TTL
    quiz:{id}     JSON  current quiz (questions, index, score), with TTL
    seen:{update} flag  short TTL, used to ignore Telegram retries
    rl:ask:...    count short TTL, rate limits for the website's Ask Cikgu (hashed IP only)

(`last_topic` is an addition to the spec: it remembers what "Quiz me" should quiz.)

Only the Telegram numeric ID is stored. No names or phone numbers.
"""

import json
import re
import time

from upstash_redis import Redis

from cikgu import config

_redis: Redis | None = None


def r() -> Redis:
    """Create the Redis client on first use (so importing this file needs no env vars)."""
    global _redis
    if _redis is None:
        url, token = config.redis_credentials()
        _redis = Redis(url=url, token=token)
    return _redis


# --- Dedupe ---

def mark_seen(update_id: int) -> bool:
    """Return True the first time we see this update_id, False for a retry.

    SET with nx=True only succeeds if the key does not exist yet, so this is atomic.
    """
    result = r().set(f"seen:{update_id}", "1", nx=True, ex=config.SEEN_TTL_SECONDS)
    return bool(result)


# --- Rate limiting (website "Ask Cikgu") ---

def over_limit(key: str, limit: int, window_seconds: int) -> bool:
    """Count one request under `key`; return True if this goes over `limit`.

    The counter starts when the first request arrives and resets after
    `window_seconds`. Example: over_limit("rl:ask:min:abc", 5, 60).
    """
    count = r().incr(key)
    if count == 1:
        r().expire(key, window_seconds)
    return count > limit


# --- User settings ---

def get_user(user_id: int) -> dict:
    """Return the user's settings, creating the record on first contact."""
    key = f"user:{user_id}"
    data = r().hgetall(key) or {}
    now = str(int(time.time()))
    if not data:
        data = {"language": "auto", "lite_mode": "0", "created_at": now}
    data["last_active"] = now
    r().hset(key, values=data)
    return data


def set_language(user_id: int, language: str) -> None:
    """language is "bm", "en" or "auto"."""
    r().hset(f"user:{user_id}", "language", language)


def set_lite_mode(user_id: int, on: bool) -> None:
    r().hset(f"user:{user_id}", "lite_mode", "1" if on else "0")


# --- Conversation history ---

def add_turn(user_id: int, role: str, text: str) -> None:
    """Save one turn ("user" or "model") and keep only the most recent ones."""
    key = f"hist:{user_id}"
    r().rpush(key, json.dumps({"role": role, "text": text}))
    r().ltrim(key, -config.HISTORY_TURNS * 2, -1)  # each turn = question + answer
    r().expire(key, config.HISTORY_TTL_SECONDS)


def get_history(user_id: int) -> list[dict]:
    """Oldest first: [{"role": "user", "text": ...}, {"role": "model", ...}, ...]."""
    items = r().lrange(f"hist:{user_id}", 0, -1) or []
    return [json.loads(item) for item in items]


# --- Topics (used by "Quiz me" and /progress) ---

def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:50] or "general"


def record_topic(user_id: int, name: str) -> None:
    """Increase the "times asked" counter for a topic and remember it as the latest."""
    if not name:
        return
    _update_topic(user_id, name, lambda topic: topic.update(asked=topic["asked"] + 1))
    r().hset(f"user:{user_id}", "last_topic", name)


def set_quiz_score(user_id: int, name: str, score: int) -> None:
    """Save the latest quiz score for a topic."""
    _update_topic(user_id, name, lambda topic: topic.update(last_score=score))


def _update_topic(user_id: int, name: str, change) -> None:
    """Load a topic (or start a new one), apply `change` to it, and save it."""
    key, slug = f"topics:{user_id}", slugify(name)
    raw = r().hget(key, slug)
    topic = json.loads(raw) if raw else {"name": name, "asked": 0, "last_score": None}
    change(topic)
    r().hset(key, slug, json.dumps(topic))


def get_topics(user_id: int) -> list[dict]:
    """All topics for a user: [{"name", "asked", "last_score"}, ...]."""
    data = r().hgetall(f"topics:{user_id}") or {}
    return [json.loads(value) for value in data.values()]


# --- Quiz state ---

def save_quiz(user_id: int, state: dict) -> None:
    r().set(f"quiz:{user_id}", json.dumps(state), ex=config.QUIZ_TTL_SECONDS)


def get_quiz(user_id: int) -> dict | None:
    raw = r().get(f"quiz:{user_id}")
    return json.loads(raw) if raw else None


def delete_quiz(user_id: int) -> None:
    r().delete(f"quiz:{user_id}")


# --- /check: waiting for a message to check ---
# Only a "1" flag is stored, never the message itself.

def set_check_pending(user_id: int) -> None:
    r().set(f"check:{user_id}", "1", ex=config.CHECK_TTL_SECONDS)


def take_check_pending(user_id: int) -> bool:
    """True if the student sent /check and we are waiting for their message (clears the flag)."""
    return bool(r().delete(f"check:{user_id}"))  # delete returns how many keys it removed
