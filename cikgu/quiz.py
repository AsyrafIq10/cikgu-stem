"""Quiz: generate 3 multiple-choice questions, give feedback, and score them.

The quiz state is a plain dict, saved in Redis between button taps
(each tap may run on a fresh serverless instance):

    {
        "topic": "Ohm's law",
        "language": "bm",
        "questions": [{"question", "options", "correct_index", "explanation", "concept"}, ...],
        "index": 0,          # which question the student is on
        "score": 0,
        "missed": [],        # concepts of questions answered wrongly
    }

This file only builds and updates that dict and its texts. bot.py handles
Telegram and Redis.
"""

import json
import logging

from cikgu import tutor

log = logging.getLogger(__name__)

QUIZ_LENGTH = 3
LETTERS = "ABCD"

QUIZ_PROMPT = """You write short multiple-choice quizzes for Malaysian university students \
in STEM and IT. Write exactly 3 questions on the given topic, at university level, \
based on what was discussed in the conversation if there is any.

Rules:
- Each question has exactly 4 options. Exactly one is correct.
- Keep each question under 35 words and each option under 12 words. Plain text, no Markdown, \
no LaTeX. Write maths inline, e.g. V = I x R.
- Do not put letters like "A)" in the options. Vary the position of the correct answer.
- "explanation": one or two short sentences saying why the correct answer is right.
- "concept": the specific idea the question tests, 1 to 4 words.
- Wrong options should be common mistakes, not silly answers.
- When writing in Bahasa Malaysia, put the English technical term in brackets after the \
BM term the first time it appears, e.g. "rintangan (resistance)"."""

QUIZ_SCHEMA = {
    "type": "object",
    "properties": {
        "questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "question": {"type": "string"},
                    "options": {"type": "array", "items": {"type": "string"}},
                    "correct_index": {"type": "integer"},
                    "explanation": {"type": "string"},
                    "concept": {"type": "string"},
                },
                "required": ["question", "options", "correct_index", "explanation", "concept"],
            },
        },
    },
    "required": ["questions"],
}

TEXTS = {
    "bm": {
        "title": "Kuiz: {topic}",
        "question": "Soalan {n}/{total}",
        "correct": "✅ Betul!",
        "wrong": "❌ Kurang tepat. Jawapan betul: {letter}) {option}",
        "score": "Markah anda: {score}/{total}",
        "revise": "Topik untuk diulang kaji: {concept}",
        "perfect": "Hebat, semua betul! Cuba topik yang lebih mencabar seterusnya.",
    },
    "en": {
        "title": "Quiz: {topic}",
        "question": "Question {n}/{total}",
        "correct": "✅ Correct!",
        "wrong": "❌ Not quite. The correct answer is {letter}) {option}",
        "score": "Your score: {score}/{total}",
        "revise": "Topic to revise: {concept}",
        "perfect": "Excellent, all correct! Try a more challenging topic next.",
    },
}


class QuizError(Exception):
    """Gemini returned something we can't use as a quiz."""


# ---------------------------------------------------------------------------
# Generating
# ---------------------------------------------------------------------------

def _clean(questions: list) -> list[dict]:
    """Keep only well-formed questions; raise QuizError if fewer than 3 remain."""
    good = []
    for q in questions:
        options = [str(o).strip() for o in q.get("options", []) if str(o).strip()]
        index = q.get("correct_index")
        if (q.get("question") and len(options) == 4
                and isinstance(index, int) and 0 <= index < 4):
            good.append({
                "question": q["question"].strip(),
                "options": options,
                "correct_index": index,
                "explanation": (q.get("explanation") or "").strip(),
                "concept": (q.get("concept") or "").strip(),
            })
    if len(good) < QUIZ_LENGTH:
        raise QuizError(f"only {len(good)} usable questions")
    return good[:QUIZ_LENGTH]


def generate(topic: str, history: list[dict], language: str) -> list[dict]:
    """Ask Gemini for 3 questions on `topic`. Raises tutor.TutorError or QuizError."""
    instruction = f"{QUIZ_PROMPT}\n\nWrite the quiz in {tutor.LANGUAGE_NAMES[language]}."
    request = f"Write the quiz now. Topic: {topic}"
    text = tutor.call_json(tutor.build_contents(history, request), instruction,
                           QUIZ_SCHEMA, temperature=0.7)
    try:
        data = json.loads(text)
    except json.JSONDecodeError as exc:
        raise QuizError("quiz was not valid JSON") from exc
    return _clean(data.get("questions") or [])


def new_state(topic: str, language: str, questions: list[dict]) -> dict:
    return {"topic": topic, "language": language, "questions": questions,
            "index": 0, "score": 0, "missed": []}


# ---------------------------------------------------------------------------
# Showing and answering
# ---------------------------------------------------------------------------

def question_message(state: dict) -> tuple[str, list[list[dict]]]:
    """Text and A-D buttons for the current question.

    The options are written in the message, and the buttons show only letters,
    so long options never get cut off on small screens.
    The callback data "qa:<index>:<choice>" lets us ignore taps on old questions.
    """
    t = TEXTS[state["language"]]
    i = state["index"]
    q = state["questions"][i]
    lines = []
    if i == 0:
        lines.append(t["title"].format(topic=state["topic"]))
    lines.append(t["question"].format(n=i + 1, total=QUIZ_LENGTH))
    lines.append(q["question"])
    lines.append("")
    lines += [f"{LETTERS[k]}) {opt}" for k, opt in enumerate(q["options"])]
    buttons = [[{"text": LETTERS[k], "callback_data": f"qa:{i}:{k}"} for k in range(4)]]
    return "\n".join(lines), buttons


def answer(state: dict, choice: int) -> str:
    """Mark the current question, move to the next one, and return the feedback text."""
    t = TEXTS[state["language"]]
    q = state["questions"][state["index"]]
    correct = q["correct_index"]
    if choice == correct:
        state["score"] += 1
        feedback = t["correct"]
    else:
        state["missed"].append(q["concept"] or state["topic"])
        feedback = t["wrong"].format(letter=LETTERS[correct], option=q["options"][correct])
    if q["explanation"]:
        feedback += f"\n{q['explanation']}"
    state["index"] += 1
    return feedback


def is_finished(state: dict) -> bool:
    return state["index"] >= QUIZ_LENGTH


def summary(state: dict) -> str:
    """Final score and one topic to revise (the first concept the student missed)."""
    t = TEXTS[state["language"]]
    lines = [t["score"].format(score=state["score"], total=QUIZ_LENGTH)]
    if state["missed"]:
        lines.append(t["revise"].format(concept=state["missed"][0]))
    else:
        lines.append(t["perfect"])
    return "\n".join(lines)
