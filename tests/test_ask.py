"""Offline tests for the website's Ask Cikgu endpoint (POST /api/ask). No real API calls.

Run with:  python -m pytest
"""

import pytest
from fastapi.testclient import TestClient

import app as webapp
from cikgu import tutor

GOOD = {
    "lab": "pendulum",
    "language": "en",
    "question": "Why does it differ from theory?",
    "context": {"length": "1.00 m", "starting_angle": "40°", "measured_period": "2.068 s"},
}


@pytest.fixture
def setup(monkeypatch):
    """A test client with Gemini and Redis replaced by fakes we can inspect."""
    calls = {"ask": [], "limit_keys": []}

    def fake_ask_lab(lab, context, question, language):
        calls["ask"].append((lab, context, question, language))
        return "Your period is longer than theory because the angle is large."

    def fake_over_limit(key, limit, window):
        calls["limit_keys"].append(key)
        return False

    monkeypatch.setattr(webapp.tutor, "ask_lab", fake_ask_lab)
    monkeypatch.setattr(webapp.store, "over_limit", fake_over_limit)
    monkeypatch.setattr(webapp.config, "WEBHOOK_SECRET", "test-secret")
    return TestClient(webapp.app), calls, monkeypatch


def test_answer(setup):
    client, calls, _ = setup
    reply = client.post("/api/ask", json=GOOD)
    assert reply.status_code == 200
    assert reply.json() == {"answer": "Your period is longer than theory because the angle is large.",
                            "language": "en"}
    assert calls["ask"] == [("pendulum", GOOD["context"], GOOD["question"], "en")]


def test_question_is_optional(setup):
    client, calls, _ = setup
    body = {k: v for k, v in GOOD.items() if k != "question"}
    assert client.post("/api/ask", json={**body, "language": "bm"}).status_code == 200
    assert calls["ask"][0][2] == "" and calls["ask"][0][3] == "bm"


def test_rate_limited(setup):
    client, calls, monkeypatch = setup
    monkeypatch.setattr(webapp.store, "over_limit", lambda key, limit, window: True)
    reply = client.post("/api/ask", json=GOOD)
    assert reply.status_code == 429
    assert reply.json() == {"error": "rate_limited"}
    assert calls["ask"] == []  # Gemini is never called


def test_gemini_failure_is_friendly(setup):
    client, _, monkeypatch = setup

    def broken(*args):
        raise tutor.TutorError("timeout")

    monkeypatch.setattr(webapp.tutor, "ask_lab", broken)
    reply = client.post("/api/ask", json=GOOD)
    assert reply.status_code == 503
    assert reply.json() == {"error": "busy"}


def test_redis_failure_still_answers(setup):
    client, _, monkeypatch = setup

    def redis_down(*args):
        raise ConnectionError("redis down")

    monkeypatch.setattr(webapp.store, "over_limit", redis_down)
    assert client.post("/api/ask", json=GOOD).status_code == 200


@pytest.mark.parametrize("change", [
    {"lab": "chemistry"},                                   # unknown lab
    {"language": "fr"},                                     # unknown language
    {"question": "x" * 301},                                # question too long
    {"context": {f"k{i}": "v" for i in range(21)}},         # too many items
    {"context": {"k" * 41: "v"}},                           # name too long
    {"context": {"note": "v" * 81}},                        # value too long
    {"context": {"nested": {"a": 1}}},                      # only plain values
])
def test_bad_requests_are_rejected(setup, change):
    client, calls, _ = setup
    assert client.post("/api/ask", json={**GOOD, **change}).status_code == 422
    assert calls["ask"] == []


def test_ip_is_hashed_never_stored(setup):
    client, calls, _ = setup
    client.post("/api/ask", json=GOOD, headers={"x-forwarded-for": "203.0.113.7, 10.0.0.1"})
    client.post("/api/ask", json=GOOD, headers={"x-forwarded-for": "198.51.100.9"})
    keys = calls["limit_keys"]
    assert keys and not any("203.0.113.7" in key or "198.51.100.9" in key for key in keys)
    # Same visitor -> same counter; different visitors -> different counters.
    minute_keys = [key for key in keys if key.startswith("rl:ask:min:")]
    assert len(minute_keys) == 2 and minute_keys[0] != minute_keys[1]
    assert any(key.startswith("rl:ask:all:") for key in keys)  # site-wide daily cap


def test_lab_prompt_uses_the_numbers(monkeypatch):
    seen = {}

    class Reply:
        answer = "ok"

    def fake_generate(contents, language, lite):
        seen["contents"], seen["language"] = contents, language
        return Reply()

    monkeypatch.setattr(tutor, "_generate", fake_generate)
    assert tutor.ask_lab("pendulum", {"length": "1.00 m"}, "", "bm") == "ok"
    text = str(seen["contents"])
    assert "Pendulum Lab" in text and "length: 1.00 m" in text and tutor.DEFAULT_LAB_QUESTION in text
    assert seen["language"] == "bm"


def test_spam_is_a_lab(setup):
    client, calls, _ = setup
    body = {**GOOD, "context": {"spam_chance": "85% (spam)", "words_never_seen_in_training": "5 of 5"}, "lab": "spam"}
    assert client.post("/api/ask", json=body).status_code == 200
    assert calls["ask"][0][0] == "spam"
    assert "Naive Bayes" in tutor.LAB_NAMES["spam"]


def test_sound_is_a_lab(setup):
    client, calls, _ = setup
    body = {**GOOD, "context": {"measured_frequency": "440.2 Hz", "wavelength_calculated": "79.4 cm"}, "lab": "sound"}
    assert client.post("/api/ask", json=body).status_code == 200
    assert calls["ask"][0][0] == "sound"
    assert "λ = v/f" in tutor.LAB_NAMES["sound"]
    assert "1/f against L" in tutor.LAB_NAMES["sound"]
