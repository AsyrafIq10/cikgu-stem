"""Offline tests for Phase 2: voice notes, photos and /lite. No real API calls.

Run with:  python -m pytest
"""

import json

import pytest

from cikgu import bot, config, tutor
from tests.test_phase1 import FakeStore, use_fake_gemini


@pytest.fixture
def fakes(monkeypatch):
    store = FakeStore()
    sent, downloads, media_calls = [], [], []
    monkeypatch.setattr(bot, "store", store)
    monkeypatch.setattr(bot.telegram, "send_message",
                        lambda chat_id, text, buttons=None: sent.append((text, buttons)))
    monkeypatch.setattr(bot.telegram, "send_chat_action", lambda *a, **k: None)

    def fake_download(file_id):
        downloads.append(file_id)
        return b"fake-bytes"

    monkeypatch.setattr(bot.telegram, "download", fake_download)

    def fake_ask_media(kind, data, mime_type, caption, history, preference, lite):
        media_calls.append({"kind": kind, "mime": mime_type, "caption": caption,
                            "preference": preference, "lite": lite})
        if kind == "voice":
            return tutor.TutorReply("Hukum Ohm ialah ...", needs_solution=False,
                                    topic="Ohm's law", language="bm",
                                    student_input="Terangkan hukum Ohm")
        return tutor.TutorReply("Hint: use V = I x R ...", needs_solution=True,
                                topic="Ohm's law", language="en",
                                student_input="Find R if V = 12 V and I = 2 A")

    monkeypatch.setattr(bot.tutor, "ask_media", fake_ask_media)
    return store, sent, downloads, media_calls


def message_update(update_id, **fields):
    message = {"chat": {"id": 42}, "from": {"id": 42}, **fields}
    return {"update_id": update_id, "message": message}


# --- Voice notes ------------------------------------------------------------

def test_voice_note_shows_transcript_and_answers_in_bm(fakes):
    store, sent, downloads, calls = fakes
    bot.handle_update(message_update(1, voice={"file_id": "v1", "duration": 5,
                                               "mime_type": "audio/ogg"}))
    assert downloads == ["v1"]
    assert calls[0]["kind"] == "voice" and calls[0]["mime"] == "audio/ogg"
    text, buttons = sent[0]
    assert text.startswith('🎤 "Terangkan hukum Ohm"')
    assert buttons[-1][0]["text"] == "Terangkan lebih mudah"  # BM labels from reply.language
    assert store.get_history(42)[0]["text"] == "[Voice note] Terangkan hukum Ohm"
    assert store.topics == ["Ohm's law"]


def test_long_voice_note_is_rejected_without_downloading(fakes):
    _, sent, downloads, calls = fakes
    bot.handle_update(message_update(2, voice={"file_id": "v2",
                                               "duration": config.MAX_VOICE_SECONDS + 1}))
    assert downloads == [] and calls == []
    assert sent == [(bot.VOICE_TOO_LONG, None)]


# --- Photos -----------------------------------------------------------------

def test_photo_uses_largest_size_and_offers_solution(fakes):
    store, sent, downloads, calls = fakes
    photo = [{"file_id": "small", "file_size": 1000}, {"file_id": "large", "file_size": 90000}]
    bot.handle_update(message_update(3, photo=photo, caption="tolong"))
    assert downloads == ["large"]
    assert calls[0]["mime"] == "image/jpeg" and calls[0]["caption"] == "tolong"
    text, buttons = sent[0]
    assert not text.startswith("🎤")  # transcript line is for voice only
    assert buttons[0][0]["callback_data"] == "solution"
    assert store.get_history(42)[0]["text"] == "[Photo] Find R if V = 12 V and I = 2 A"


def test_image_sent_as_file_is_treated_as_photo(fakes):
    _, _, downloads, calls = fakes
    document = {"file_id": "doc1", "mime_type": "image/png", "file_size": 5000}
    bot.handle_update(message_update(4, document=document))
    assert downloads == ["doc1"] and calls[0]["mime"] == "image/png"


def test_too_big_photo_is_rejected(fakes):
    _, sent, downloads, _ = fakes
    photo = [{"file_id": "huge", "file_size": config.MAX_FILE_BYTES + 1}]
    bot.handle_update(message_update(5, photo=photo))
    assert downloads == []
    assert sent == [(bot.FILE_TOO_BIG, None)]


def test_failed_download_sends_friendly_message(fakes, monkeypatch):
    _, sent, _, calls = fakes
    monkeypatch.setattr(bot.telegram, "download", lambda file_id: None)
    bot.handle_update(message_update(6, voice={"file_id": "v3", "duration": 3}))
    assert calls == []
    assert sent == [(bot.DOWNLOAD_FAILED, None)]


def test_sticker_gets_unsupported_message(fakes):
    _, sent, _, _ = fakes
    bot.handle_update(message_update(7, sticker={"file_id": "s1"}))
    assert sent == [(bot.UNSUPPORTED, None)]


# --- Lite mode --------------------------------------------------------------

def test_lite_toggles_and_is_used_for_answers(fakes):
    store, sent, _, calls = fakes
    bot.handle_update(message_update(8, text="/lite"))
    assert store.get_user(42)["lite_mode"] == "1"
    assert sent[-1][0] == bot.LITE_ON

    bot.handle_update(message_update(9, voice={"file_id": "v4", "duration": 3}))
    assert calls[-1]["lite"] is True
    assert sent[-1][1] is None  # no buttons in lite mode for a non-problem answer

    bot.handle_update(message_update(10, text="/lite"))
    assert store.get_user(42)["lite_mode"] == "0"
    assert sent[-1][0] == bot.LITE_OFF


# --- tutor.ask_media --------------------------------------------------------

def test_ask_media_reads_language_and_transcript_from_gemini(monkeypatch):
    out = json.dumps({"answer": "Hukum Ohm ...", "needs_solution": False, "topic": "Ohm's law",
                      "student_input": "Terangkan hukum Ohm", "language": "bm"})
    models = use_fake_gemini(monkeypatch, [out])
    reply = tutor.ask_media("voice", b"ogg", "audio/ogg", "", [], "auto")
    assert models.calls == 1
    assert reply.language == "bm"
    assert reply.student_input == "Terangkan hukum Ohm"


def test_ask_media_honours_saved_language(monkeypatch):
    # Even if Gemini returns no language field, a saved "en" preference wins.
    out = json.dumps({"answer": "Ohm's law ...", "needs_solution": False, "topic": "x",
                      "student_input": "..."})
    use_fake_gemini(monkeypatch, [out])
    reply = tutor.ask_media("photo", b"jpg", "image/jpeg", "", [], "en")
    assert reply.language == "en"
