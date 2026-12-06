"""Offline tests for Phase 3: quiz and /progress. No real API calls.

Run with:  python -m pytest
"""

import json

import pytest

from cikgu import bot, quiz, tutor
from tests.test_phase1 import FakeStore, use_fake_gemini


def make_questions():
    return [
        {"question": f"Q{n}?", "options": ["w", "x", "y", "z"], "correct_index": n % 4,
         "explanation": f"Because {n}.", "concept": f"concept {n}"}
        for n in range(3)
    ]


class QuizStore(FakeStore):
    """FakeStore plus the topic and quiz helpers added in Phase 3."""

    def __init__(self):
        super().__init__()
        self.topic_data, self.quizzes = {}, {}

    def record_topic(self, user_id, name):
        super().record_topic(user_id, name)
        topic = self.topic_data.setdefault(name, {"name": name, "asked": 0, "last_score": None})
        topic["asked"] += 1
        self.get_user(user_id)["last_topic"] = name

    def set_quiz_score(self, user_id, name, score):
        self.topic_data.setdefault(name, {"name": name, "asked": 0, "last_score": None})
        self.topic_data[name]["last_score"] = score

    def get_topics(self, user_id):
        return list(self.topic_data.values())

    def save_quiz(self, user_id, state):
        self.quizzes[user_id] = json.loads(json.dumps(state))  # copy, like Redis would

    def get_quiz(self, user_id):
        state = self.quizzes.get(user_id)
        return json.loads(json.dumps(state)) if state else None

    def delete_quiz(self, user_id):
        self.quizzes.pop(user_id, None)


@pytest.fixture
def fakes(monkeypatch):
    store = QuizStore()
    sent = []
    monkeypatch.setattr(bot, "store", store)
    monkeypatch.setattr(bot.telegram, "send_message",
                        lambda chat_id, text, buttons=None: sent.append((text, buttons)))
    for name in ("send_chat_action", "answer_callback_query", "remove_buttons"):
        monkeypatch.setattr(bot.telegram, name, lambda *a, **k: None)
    monkeypatch.setattr(bot.quiz, "generate", lambda topic, history, language: make_questions())
    return store, sent


def tap(update_id, data, message_id=100):
    return {"update_id": update_id, "callback_query": {
        "id": f"cb{update_id}", "data": data, "from": {"id": 42},
        "message": {"message_id": message_id, "chat": {"id": 42}}}}


def command(update_id, text):
    return {"update_id": update_id,
            "message": {"chat": {"id": 42}, "from": {"id": 42}, "text": text}}


# --- Quiz flow --------------------------------------------------------------

def test_quiz_needs_a_topic_first(fakes):
    _, sent = fakes
    bot.handle_update(tap(1, "quiz"))
    assert sent == [(bot.NO_TOPIC["en"], None)]


def test_full_quiz_scores_and_suggests_revision(fakes):
    store, sent = fakes
    store.record_topic(42, "Ohm's law")

    bot.handle_update(tap(1, "quiz"))
    text, buttons = sent[-1]
    assert text.startswith("Quiz: Ohm's law\nQuestion 1/3\nQ0?")
    assert [b["callback_data"] for b in buttons[0]] == ["qa:0:0", "qa:0:1", "qa:0:2", "qa:0:3"]

    bot.handle_update(tap(2, "qa:0:0"))  # correct (correct_index 0)
    assert sent[-1][0].startswith("✅ Correct!\nBecause 0.")
    assert "Question 2/3" in sent[-1][0]

    bot.handle_update(tap(3, "qa:1:3"))  # wrong (correct_index 1)
    assert sent[-1][0].startswith("❌ Not quite. The correct answer is B) x")

    bot.handle_update(tap(4, "qa:2:2"))  # correct (correct_index 2)
    final_text, final_buttons = sent[-1]
    assert "Your score: 2/3" in final_text
    assert "Topic to revise: concept 1" in final_text
    assert final_buttons is None

    assert store.topic_data["Ohm's law"]["last_score"] == 2
    assert store.get_quiz(42) is None  # finished quiz is removed


def test_tap_on_old_question_is_ignored(fakes):
    store, sent = fakes
    store.record_topic(42, "recursion")
    bot.handle_update(tap(1, "quiz"))
    bot.handle_update(tap(2, "qa:0:0"))
    count = len(sent)
    bot.handle_update(tap(3, "qa:0:1"))  # second tap on question 1
    assert len(sent) == count
    assert store.get_quiz(42)["index"] == 1


def test_quiz_command_and_bm_texts(fakes):
    store, sent = fakes
    store.set_language(42, "bm")
    store.record_topic(42, "Hukum Ohm")
    bot.handle_update(command(1, "/quiz"))
    assert sent[-1][0].startswith("Kuiz: Hukum Ohm\nSoalan 1/3")


def test_quiz_generation_failure_is_friendly(fakes, monkeypatch):
    store, sent = fakes
    store.record_topic(42, "recursion")

    def fail(*args):
        raise quiz.QuizError("bad")

    monkeypatch.setattr(bot.quiz, "generate", fail)
    bot.handle_update(tap(1, "quiz"))
    assert sent == [(bot.QUIZ_FAILED["en"], None)]
    assert store.get_quiz(42) is None


# --- quiz.generate validation ----------------------------------------------

def test_generate_keeps_three_valid_questions(monkeypatch):
    bad = {"question": "Broken?", "options": ["only", "three", "options"], "correct_index": 0,
           "explanation": "", "concept": ""}
    out = json.dumps({"questions": [bad] + make_questions() + make_questions()})
    use_fake_gemini(monkeypatch, [out])
    questions = quiz.generate("recursion", [], "en")
    assert len(questions) == 3
    assert all(len(q["options"]) == 4 for q in questions)


def test_generate_rejects_too_few_questions(monkeypatch):
    use_fake_gemini(monkeypatch, [json.dumps({"questions": make_questions()[:2]})])
    with pytest.raises(quiz.QuizError):
        quiz.generate("recursion", [], "en")


# --- /progress --------------------------------------------------------------

def test_progress_empty():
    assert bot.progress_text([], "bm") == bot.PROGRESS_TEXTS["bm"]["empty"]


def test_progress_suggests_weakest_quizzed_topic():
    topics = [
        {"name": "recursion", "asked": 4, "last_score": 3},
        {"name": "Ohm's law", "asked": 2, "last_score": 1},
        {"name": "TCP vs UDP", "asked": 1, "last_score": None},
    ]
    text = bot.progress_text(topics, "en")
    assert text.splitlines()[0] == "📊 Your progress (3 topics)"
    assert "• recursion: asked 4x, last quiz 3/3" in text
    assert "• TCP vs UDP: asked 1x, not quizzed yet" in text
    assert text.endswith("Suggested revision: Ohm's law")


def test_progress_suggests_quiz_when_nothing_is_weak():
    topics = [{"name": "recursion", "asked": 2, "last_score": None}]
    assert "Try a quiz on: recursion" in bot.progress_text(topics, "en")


def test_progress_command_uses_saved_topics(fakes):
    store, sent = fakes
    store.record_topic(42, "recursion")
    bot.handle_update(command(1, "/progress"))
    assert "recursion: asked 1x" in sent[-1][0]
