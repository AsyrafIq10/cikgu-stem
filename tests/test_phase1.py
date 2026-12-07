"""Offline tests for Phase 1 (text tutor). No Telegram, Gemini or Redis calls are made.

Run with:  python -m pytest
"""

import json

import httpx
import pytest

from cikgu import bot, tutor


# --- Language logic --------------------------------------------------------

@pytest.mark.parametrize("text, expected", [
    ("What is recursion and how does it work?", "en"),
    ("Terangkan hukum Ohm", "bm"),
    ("Apakah maksud pecutan dalam fizik?", "bm"),
    ("Boleh terangkan apa itu linked list dan bagaimana ia berfungsi?", "bm"),
    ("Can you explain the difference between TCP and UDP?", "en"),
])
def test_detect_language(text, expected):
    assert tutor.detect_language(text) == expected


def test_saved_preference_wins_over_detection():
    assert tutor.choose_language("en", "Terangkan hukum Ohm") == "en"
    assert tutor.choose_language("bm", "What is recursion?") == "bm"
    assert tutor.choose_language("auto", "Terangkan hukum Ohm") == "bm"


# --- Buttons ---------------------------------------------------------------

def test_answer_buttons_normal_and_lite():
    normal = bot.answer_buttons("en", needs_solution=True, lite=False)
    assert normal[0][0]["callback_data"] == "solution"
    assert [b["callback_data"] for b in normal[1]] == ["simpler", "example", "quiz"]

    lite = bot.answer_buttons("bm", needs_solution=False, lite=True)
    assert lite is None


# --- Update handling with fakes -------------------------------------------

class FakeStore:
    """In-memory stand-in for cikgu.store."""

    def __init__(self):
        self.seen, self.users, self.history, self.topics = set(), {}, {}, []

    def mark_seen(self, update_id):
        if update_id in self.seen:
            return False
        self.seen.add(update_id)
        return True

    def get_user(self, user_id):
        return self.users.setdefault(user_id, {"language": "auto", "lite_mode": "0"})

    def set_language(self, user_id, language):
        self.get_user(user_id)["language"] = language

    def set_lite_mode(self, user_id, on):
        self.get_user(user_id)["lite_mode"] = "1" if on else "0"

    def add_turn(self, user_id, role, text):
        self.history.setdefault(user_id, []).append({"role": role, "text": text})

    def get_history(self, user_id):
        return list(self.history.get(user_id, []))

    def record_topic(self, user_id, name):
        self.topics.append(name)

    # /check: only a waiting flag, never the message
    checking = None

    def set_check_pending(self, user_id):
        self.checking = set(self.checking or ()) | {user_id}

    def take_check_pending(self, user_id):
        waiting = user_id in (self.checking or ())
        self.checking = set(self.checking or ()) - {user_id}
        return waiting


@pytest.fixture
def fakes(monkeypatch):
    store = FakeStore()
    sent = []
    monkeypatch.setattr(bot, "store", store)
    monkeypatch.setattr(bot.telegram, "send_message",
                        lambda chat_id, text, buttons=None: sent.append((text, buttons)))
    monkeypatch.setattr(bot.telegram, "send_chat_action", lambda *a, **k: None)
    monkeypatch.setattr(bot.telegram, "answer_callback_query", lambda *a, **k: None)
    monkeypatch.setattr(bot.telegram, "remove_buttons", lambda *a, **k: None)
    return store, sent


def text_update(update_id, text, user_id=42):
    return {"update_id": update_id,
            "message": {"chat": {"id": user_id}, "from": {"id": user_id}, "text": text}}


def test_question_is_answered_once_even_if_telegram_retries(fakes, monkeypatch):
    store, sent = fakes
    calls = []

    def fake_ask(question, history, language, lite):
        calls.append(language)
        return tutor.TutorReply("Hukum Ohm: V = I x R ...", needs_solution=False, topic="Ohm's law")

    monkeypatch.setattr(bot.tutor, "ask", fake_ask)

    update = text_update(1, "Terangkan hukum Ohm")
    bot.handle_update(update)
    bot.handle_update(update)  # Telegram retry: must be ignored

    assert calls == ["bm"]
    assert len(sent) == 1
    assert sent[0][1][0][0]["text"] == "Terangkan lebih mudah"  # BM button labels
    assert store.topics == ["Ohm's law"]
    assert len(store.get_history(42)) == 2


def test_gemini_failure_sends_friendly_error(fakes, monkeypatch):
    _, sent = fakes

    def boom(*args):
        raise tutor.TutorError("timeout")

    monkeypatch.setattr(bot.tutor, "ask", boom)
    bot.handle_update(text_update(2, "What is recursion?"))
    assert sent == [(bot.ERROR, None)]


def test_language_button_saves_preference(fakes):
    store, sent = fakes
    bot.handle_update({"update_id": 3, "callback_query": {
        "id": "cb1", "data": "lang:bm", "from": {"id": 42},
        "message": {"message_id": 10, "chat": {"id": 42}}}})
    assert store.get_user(42)["language"] == "bm"
    assert sent[0][0] == bot.LANGUAGE_SET["bm"]


def test_follow_up_keeps_language_of_original_question(fakes, monkeypatch):
    store, sent = fakes
    store.add_turn(42, "user", "Terangkan hukum Ohm")
    store.add_turn(42, "model", "...")
    store.add_turn(42, "user", tutor.FOLLOW_UPS["simpler"])  # English instruction
    store.add_turn(42, "model", "...")
    seen_languages = []

    def fake_follow_up(action, history, language, lite):
        seen_languages.append(language)
        return tutor.TutorReply("Contoh: ...")

    monkeypatch.setattr(bot.tutor, "follow_up", fake_follow_up)
    bot.handle_update({"update_id": 4, "callback_query": {
        "id": "cb2", "data": "example", "from": {"id": 42},
        "message": {"message_id": 11, "chat": {"id": 42}}}})
    assert seen_languages == ["bm"]


# --- Gemini retry ----------------------------------------------------------

class FakeModels:
    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.calls = 0

    def generate_content(self, **kwargs):
        self.calls += 1
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return type("Response", (), {"text": outcome})()


def use_fake_gemini(monkeypatch, outcomes):
    models = FakeModels(outcomes)
    client = type("Client", (), {"models": models})()
    monkeypatch.setattr(tutor, "_gemini", lambda: client)
    return models


def test_gemini_retries_once_after_timeout(monkeypatch):
    ok = json.dumps({"answer": "Recursion is ...", "needs_solution": False, "topic": "recursion"})
    models = use_fake_gemini(monkeypatch, [httpx.ReadTimeout("slow"), ok])
    reply = tutor.ask("What is recursion?", [], "en")
    assert models.calls == 2
    assert reply.topic == "recursion"


def test_gemini_gives_up_after_second_failure(monkeypatch):
    models = use_fake_gemini(monkeypatch, [httpx.ReadTimeout("a"), httpx.ReadTimeout("b")])
    with pytest.raises(tutor.TutorError):
        tutor.ask("What is recursion?", [], "en")
    assert models.calls == 2
