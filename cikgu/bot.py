"""Telegram handlers: commands, text questions, voice notes, photos and button taps.

`handle_update` is the single entry point. Local polling (scripts/poll.py) calls it
now, and the Vercel webhook will call it in a later step, so both behave the same.
"""

import logging

from cikgu import config, quiz, store, telegram, tutor

log = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Texts and buttons
# ---------------------------------------------------------------------------

WELCOME = (
    "Selamat datang ke Cikgu STEM! 👋\n"
    "Tanya apa-apa soalan STEM atau IT: pengaturcaraan, matematik, fizik, kejuruteraan.\n\n"
    "Welcome to Cikgu STEM! 👋\n"
    "Ask me any STEM or IT question: programming, maths, physics, engineering.\n\n"
    "Taip soalan, hantar nota suara, atau ambil gambar soalan.\n"
    "Type a question, send a voice note, or snap a photo of a question.\n\n"
    "Pilih bahasa / Choose your language:"
)

HELP = (
    "Hantar soalan sebagai teks, nota suara atau gambar.\n"
    "Send your question as text, a voice note or a photo.\n\n"
    "/start - mula semula / start again\n"
    "/language - tukar bahasa / change language\n"
    "/lite - jawapan pendek, jimat data / short answers, saves data\n"
    "/quiz - kuiz 3 soalan tentang topik terakhir / 3-question quiz on your last topic\n"
    "/progress - kemajuan anda / your progress\n"
    "/help - bantuan / help"
)

LITE_ON = (
    "Mod lite: HIDUP. Jawapan lebih pendek, tanpa butang tambahan. Taip /lite untuk tutup.\n"
    "Lite mode: ON. Shorter answers, no extra buttons. Send /lite again to turn it off."
)

LITE_OFF = (
    "Mod lite: TUTUP. Jawapan biasa dengan butang.\n"
    "Lite mode: OFF. Normal answers with buttons."
)

UNSUPPORTED = (
    "Cikgu boleh baca teks, nota suara dan gambar sahaja.\n"
    "Cikgu can read text, voice notes and photos only."
)

VOICE_TOO_LONG = (
    f"Nota suara terlalu panjang. Sila hantar kurang daripada "
    f"{config.MAX_VOICE_SECONDS // 60} minit.\n"
    f"That voice note is too long. Please keep it under "
    f"{config.MAX_VOICE_SECONDS // 60} minutes."
)

FILE_TOO_BIG = (
    "Fail terlalu besar. Sila hantar gambar yang lebih kecil.\n"
    "That file is too big. Please send a smaller photo."
)

DOWNLOAD_FAILED = (
    "Maaf, Cikgu tak dapat buka fail itu. Cuba hantar sekali lagi.\n"
    "Sorry, Cikgu couldn't open that file. Please try sending it again."
)

ERROR = (
    "Maaf, Cikgu sibuk sekarang. Cuba lagi sebentar lagi.\n"
    "Sorry, Cikgu is busy right now. Please try again in a moment."
)

NO_TOPIC = {
    "bm": "Tanya satu soalan dahulu, kemudian Cikgu boleh buat kuiz tentang topik itu.",
    "en": "Ask a question first, then Cikgu can quiz you on that topic.",
}

QUIZ_FAILED = {
    "bm": "Maaf, Cikgu tak dapat sediakan kuiz sekarang. Cuba lagi sebentar lagi.",
    "en": "Sorry, Cikgu couldn't prepare a quiz right now. Please try again in a moment.",
}

PROGRESS_TEXTS = {
    "bm": {
        "empty": "Belum ada topik lagi. Tanya soalan pertama anda!",
        "title": "📊 Kemajuan anda ({count} topik)",
        "line": "• {name}: ditanya {asked}x, {score}",
        "score": "kuiz terakhir {score}/{total}",
        "no_quiz": "belum dikuiz",
        "revise": "Cadangan ulang kaji: {name}",
        "try_quiz": "Cuba kuiz tentang: {name} (taip /quiz selepas bertanya)",
        "great": "Bagus! Semua kuiz anda markah penuh. Teruskan!",
    },
    "en": {
        "empty": "No topics yet. Ask your first question!",
        "title": "📊 Your progress ({count} topics)",
        "line": "• {name}: asked {asked}x, {score}",
        "score": "last quiz {score}/{total}",
        "no_quiz": "not quizzed yet",
        "revise": "Suggested revision: {name}",
        "try_quiz": "Try a quiz on: {name} (send /quiz after asking about it)",
        "great": "Great! Full marks on all your quizzes. Keep going!",
    },
}

LANGUAGE_SET = {
    "bm": "Baik! Cikgu akan jawab dalam Bahasa Malaysia.",
    "en": "Got it! Cikgu will reply in English.",
    "auto": "OK! Cikgu akan ikut bahasa anda. / Cikgu will reply in the language you write in.",
}

LANGUAGE_BUTTONS = [[
    {"text": "Bahasa Malaysia", "callback_data": "lang:bm"},
    {"text": "English", "callback_data": "lang:en"},
    {"text": "Auto", "callback_data": "lang:auto"},
]]

BUTTON_LABELS = {
    "bm": {"simpler": "Terangkan lebih mudah", "example": "Beri contoh",
           "quiz": "Kuiz saya", "solution": "Tunjuk jawapan penuh"},
    "en": {"simpler": "Explain simpler", "example": "Give example",
           "quiz": "Quiz me", "solution": "Show solution"},
}


def answer_buttons(language: str, needs_solution: bool, lite: bool) -> list[list[dict]] | None:
    """Inline buttons shown under each answer."""
    labels = BUTTON_LABELS[language]
    rows = []
    if needs_solution:
        rows.append([{"text": labels["solution"], "callback_data": "solution"}])
    if not lite:  # lite mode: no extra buttons, to save data
        rows.append([
            {"text": labels[action], "callback_data": action}
            for action in ("simpler", "example", "quiz")
        ])
    return rows or None


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def handle_update(update: dict) -> None:
    """Process one Telegram update. Never raises, so the webhook can always return 200."""
    try:
        update_id = update.get("update_id")
        # Telegram may resend an update. Ignore it if we already handled it.
        if update_id is not None and not store.mark_seen(update_id):
            log.info("Skipping duplicate update %s", update_id)
            return

        if "message" in update:
            handle_message(update["message"])
        elif "callback_query" in update:
            handle_callback(update["callback_query"])
    except Exception:  # noqa: BLE001 - one bad update must not stop the bot
        log.exception("Error while handling update")


# ---------------------------------------------------------------------------
# Messages
# ---------------------------------------------------------------------------

def handle_message(message: dict) -> None:
    chat_id = message["chat"]["id"]
    user_id = message["from"]["id"]
    text = (message.get("text") or "").strip()
    caption = (message.get("caption") or "").strip()
    document = message.get("document") or {}

    if text.startswith("/"):
        handle_command(chat_id, user_id, text)
    elif text:
        handle_question(chat_id, user_id, text)
    elif "voice" in message:
        voice = message["voice"]
        if voice.get("duration", 0) > config.MAX_VOICE_SECONDS:
            telegram.send_message(chat_id, VOICE_TOO_LONG)
            return
        handle_media(chat_id, user_id, "voice", voice,
                     voice.get("mime_type", "audio/ogg"), caption)
    elif "photo" in message:
        # Telegram sends several sizes, smallest first. The largest is easiest to read.
        handle_media(chat_id, user_id, "photo", message["photo"][-1], "image/jpeg", caption)
    elif document.get("mime_type", "").startswith("image/"):
        # A photo sent "as a file" (uncompressed) arrives as a document.
        handle_media(chat_id, user_id, "photo", document, document["mime_type"], caption)
    else:
        telegram.send_message(chat_id, UNSUPPORTED)


def handle_command(chat_id: int, user_id: int, text: str) -> None:
    # "/start@CikguBot hello" -> "/start"
    command = text.split()[0].split("@")[0].lower()

    if command == "/start":
        store.get_user(user_id)  # creates the user record on first contact
        telegram.send_message(chat_id, WELCOME, LANGUAGE_BUTTONS)
    elif command == "/language":
        telegram.send_message(chat_id, "Pilih bahasa / Choose your language:", LANGUAGE_BUTTONS)
    elif command == "/lite":
        # Toggle: on becomes off, off becomes on. Saved in Redis, so it survives restarts.
        turn_on = store.get_user(user_id).get("lite_mode") != "1"
        store.set_lite_mode(user_id, turn_on)
        telegram.send_message(chat_id, LITE_ON if turn_on else LITE_OFF)
    elif command == "/quiz":
        start_quiz(chat_id, user_id)
    elif command == "/progress":
        show_progress(chat_id, user_id)
    else:
        telegram.send_message(chat_id, HELP)


def handle_question(chat_id: int, user_id: int, text: str) -> None:
    telegram.send_chat_action(chat_id)  # show "typing…" straight away

    user = store.get_user(user_id)
    language = tutor.choose_language(user.get("language", "auto"), text)
    lite = user.get("lite_mode") == "1"
    history = store.get_history(user_id)

    try:
        reply = tutor.ask(text, history, language, lite)
    except tutor.TutorError:
        telegram.send_message(chat_id, ERROR)
        return

    store.add_turn(user_id, "user", text)
    store.add_turn(user_id, "model", reply.answer)
    store.record_topic(user_id, reply.topic)

    telegram.send_message(
        chat_id, reply.answer, answer_buttons(language, reply.needs_solution, lite)
    )


def handle_media(chat_id: int, user_id: int, kind: str, file: dict,
                 mime_type: str, caption: str) -> None:
    """Answer a voice note (kind="voice") or a photo of a question (kind="photo")."""
    if file.get("file_size", 0) > config.MAX_FILE_BYTES:
        telegram.send_message(chat_id, FILE_TOO_BIG)
        return

    telegram.send_chat_action(chat_id)
    data = telegram.download(file["file_id"])
    if not data:
        telegram.send_message(chat_id, DOWNLOAD_FAILED)
        return

    user = store.get_user(user_id)
    lite = user.get("lite_mode") == "1"
    history = store.get_history(user_id)

    try:
        reply = tutor.ask_media(kind, data, mime_type, caption, history,
                                user.get("language", "auto"), lite)
    except tutor.TutorError:
        telegram.send_message(chat_id, ERROR)
        return

    # Save what the student said/wrote as text, so follow-up buttons have context.
    label = "Voice note" if kind == "voice" else "Photo"
    student_text = reply.student_input or caption or "(unclear)"
    store.add_turn(user_id, "user", f"[{label}] {student_text}")
    store.add_turn(user_id, "model", reply.answer)
    store.record_topic(user_id, reply.topic)

    text = reply.answer
    if kind == "voice" and reply.student_input:
        # One-line transcript so the student can check Cikgu heard them correctly.
        transcript = reply.student_input.replace("\n", " ")
        if len(transcript) > 200:
            transcript = transcript[:199] + "…"
        text = f"🎤 \"{transcript}\"\n\n{text}"

    telegram.send_message(
        chat_id, text, answer_buttons(reply.language, reply.needs_solution, lite)
    )


# ---------------------------------------------------------------------------
# Button taps
# ---------------------------------------------------------------------------

def handle_callback(query: dict) -> None:
    data = query.get("data", "")
    user_id = query["from"]["id"]
    message = query.get("message") or {}
    chat_id = message.get("chat", {}).get("id")

    # Always answer the callback, otherwise the button keeps spinning.
    telegram.answer_callback_query(query["id"])
    if chat_id is None:
        return

    if data.startswith("lang:"):
        language = data.split(":", 1)[1]
        if language in LANGUAGE_SET:
            store.set_language(user_id, language)
            telegram.remove_buttons(chat_id, message["message_id"])
            telegram.send_message(chat_id, LANGUAGE_SET[language])
        return

    if data == "quiz":
        start_quiz(chat_id, user_id)
    elif data.startswith("qa:"):
        handle_quiz_answer(chat_id, user_id, message["message_id"], data)
    elif data in tutor.FOLLOW_UPS:
        handle_follow_up(chat_id, user_id, data)


def conversation_language(user: dict, history: list[dict]) -> str:
    """The saved language, or the language of the student's last real question.

    Our own English button instructions are also saved as user turns, so skip them.
    """
    instructions = set(tutor.FOLLOW_UPS.values())
    last_question = next(
        (t["text"] for t in reversed(history)
         if t["role"] == "user" and t["text"] not in instructions),
        "",
    )
    return tutor.choose_language(user.get("language", "auto"), last_question)


def handle_follow_up(chat_id: int, user_id: int, action: str) -> None:
    history = store.get_history(user_id)
    if not history:
        telegram.send_message(
            chat_id,
            "Sesi lama sudah tamat. Sila tanya semula.\n"
            "That conversation has expired. Please ask your question again.",
        )
        return

    telegram.send_chat_action(chat_id)
    user = store.get_user(user_id)
    lite = user.get("lite_mode") == "1"
    language = conversation_language(user, history)

    try:
        reply = tutor.follow_up(action, history, language, lite)
    except tutor.TutorError:
        telegram.send_message(chat_id, ERROR)
        return

    store.add_turn(user_id, "user", tutor.FOLLOW_UPS[action])
    store.add_turn(user_id, "model", reply.answer)

    # After the full solution there is nothing left to reveal.
    needs_solution = reply.needs_solution and action != "solution"
    telegram.send_message(chat_id, reply.answer, answer_buttons(language, needs_solution, lite))


# ---------------------------------------------------------------------------
# Quiz
# ---------------------------------------------------------------------------

def start_quiz(chat_id: int, user_id: int) -> None:
    """Make a 3-question quiz on the student's latest topic and show question 1."""
    user = store.get_user(user_id)
    history = store.get_history(user_id)
    language = conversation_language(user, history)
    topic = user.get("last_topic")
    if not topic:
        telegram.send_message(chat_id, NO_TOPIC[language])
        return

    telegram.send_chat_action(chat_id)
    try:
        questions = quiz.generate(topic, history, language)
    except (tutor.TutorError, quiz.QuizError) as exc:
        log.warning("Quiz generation failed: %s", exc)
        telegram.send_message(chat_id, QUIZ_FAILED[language])
        return

    state = quiz.new_state(topic, language, questions)
    store.save_quiz(user_id, state)  # replaces any unfinished quiz
    text, buttons = quiz.question_message(state)
    telegram.send_message(chat_id, text, buttons)


def handle_quiz_answer(chat_id: int, user_id: int, message_id: int, data: str) -> None:
    """Handle a tap on A/B/C/D. Callback data is "qa:<question index>:<choice>"."""
    # Remove the A-D buttons from the tapped question so it can't be answered twice.
    telegram.remove_buttons(chat_id, message_id)

    try:
        _, index, choice = data.split(":")
        index, choice = int(index), int(choice)
    except ValueError:
        return

    state = store.get_quiz(user_id)
    if not state or state["index"] != index:
        return  # quiz expired, or a tap on an old question: ignore it

    feedback = quiz.answer(state, choice)

    if quiz.is_finished(state):
        store.set_quiz_score(user_id, state["topic"], state["score"])
        store.delete_quiz(user_id)
        telegram.send_message(chat_id, f"{feedback}\n\n{quiz.summary(state)}")
        return

    store.save_quiz(user_id, state)
    text, buttons = quiz.question_message(state)
    telegram.send_message(chat_id, f"{feedback}\n\n{text}", buttons)


# ---------------------------------------------------------------------------
# Progress
# ---------------------------------------------------------------------------

def progress_text(topics: list[dict], language: str) -> str:
    """Short summary of topics asked and quiz scores, plus one suggestion."""
    t = PROGRESS_TEXTS[language]
    if not topics:
        return t["empty"]

    # Most-asked topics first; show at most 5 to keep the message small.
    topics = sorted(topics, key=lambda x: x["asked"], reverse=True)
    lines = [t["title"].format(count=len(topics))]
    for topic in topics[:5]:
        if topic["last_score"] is None:
            score = t["no_quiz"]
        else:
            score = t["score"].format(score=topic["last_score"], total=quiz.QUIZ_LENGTH)
        lines.append(t["line"].format(name=topic["name"], asked=topic["asked"], score=score))

    # Suggestion: the weakest quizzed topic; otherwise the most-asked unquizzed one.
    quizzed = [x for x in topics if x["last_score"] is not None]
    weak = [x for x in quizzed if x["last_score"] < quiz.QUIZ_LENGTH]
    not_quizzed = [x for x in topics if x["last_score"] is None]
    lines.append("")
    if weak:
        lines.append(t["revise"].format(name=min(weak, key=lambda x: x["last_score"])["name"]))
    elif not_quizzed:
        lines.append(t["try_quiz"].format(name=not_quizzed[0]["name"]))
    else:
        lines.append(t["great"])
    return "\n".join(lines)


def show_progress(chat_id: int, user_id: int) -> None:
    user = store.get_user(user_id)
    language = conversation_language(user, store.get_history(user_id))
    telegram.send_message(chat_id, progress_text(store.get_topics(user_id), language))
