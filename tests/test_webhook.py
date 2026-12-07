"""Offline tests for the Vercel webhook (app.py). No real API calls.

Run with:  python -m pytest
"""

import pytest
from fastapi.testclient import TestClient

import app as webapp

SECRET = "test-secret_123"


@pytest.fixture
def client(monkeypatch):
    handled = []
    monkeypatch.setattr(webapp.config, "WEBHOOK_SECRET", SECRET)
    monkeypatch.setattr(webapp.bot, "handle_update", handled.append)
    return TestClient(webapp.app), handled


UPDATE = {"update_id": 1, "message": {"chat": {"id": 1}, "from": {"id": 1}, "text": "hi"}}


def test_health_check(client):
    c, _ = client
    assert c.get("/api/health").json() == {"name": "Cikgu STEM", "status": "ok"}


def test_correct_secret_is_handled(client):
    c, handled = client
    response = c.post("/api/webhook", json=UPDATE,
                      headers={"X-Telegram-Bot-Api-Secret-Token": SECRET})
    assert response.status_code == 200
    assert handled == [UPDATE]


@pytest.mark.parametrize("headers", [{}, {"X-Telegram-Bot-Api-Secret-Token": "wrong"}])
def test_missing_or_wrong_secret_is_rejected(client, headers):
    c, handled = client
    response = c.post("/api/webhook", json=UPDATE, headers=headers)
    assert response.status_code == 401
    assert handled == []


def test_rejects_everything_when_secret_not_configured(client, monkeypatch):
    c, handled = client
    monkeypatch.setattr(webapp.config, "WEBHOOK_SECRET", None)
    response = c.post("/api/webhook", json=UPDATE,
                      headers={"X-Telegram-Bot-Api-Secret-Token": ""})
    assert response.status_code == 401
    assert handled == []


def test_bad_json_still_returns_200(client):
    c, handled = client
    response = c.post("/api/webhook", content=b"not json",
                      headers={"X-Telegram-Bot-Api-Secret-Token": SECRET})
    assert response.status_code == 200
    assert handled == []
