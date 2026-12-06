# Cikgu STEM

A lightweight STEM/IT tutor for Malaysian university students, on Telegram.
It answers in **Bahasa Malaysia or English**, step by step, using Gemini.

Status: **Phases 1–3 done (runs locally)**. Vercel deployment comes next.

## What works now
- `/start`: bilingual welcome and language buttons (Bahasa Malaysia / English / Auto)
- `/language`: change language; `/help`: list commands
- Text questions get a short, step-by-step answer in the right language
  (BM answers show English terms in brackets, e.g. "rintangan (resistance)")
- Problems get a hint first, with a **Show solution** button for the full working
- Buttons under each answer: **Explain simpler**, **Give example**, **Quiz me**
- **Voice notes** (up to 2 minutes): the bot shows a one-line transcript, then answers in the language you spoke
- **Photos** of a question, notes or code: the bot reads the image and answers (hint first for problems).
  Images sent as a file work too, up to 10 MB.
- `/lite`: turns lite mode on or off (shorter answers, no extra buttons). Saved per user in Redis.
- **Quiz me** (or `/quiz`): 3 multiple-choice questions on your latest topic, tapped as A–D.
  Feedback after each answer, then a score and one topic to revise.
- `/progress`: topics you asked about, how often, your last quiz score, and what to revise next
- Short memory of the last 6 turns (24 h) so follow-ups work
- Duplicate Telegram updates are ignored (Redis `seen:{update_id}`)

## Project layout
```
cikgu/
  config.py     environment variables
  telegram.py   small httpx wrapper for the Telegram Bot API
  tutor.py      Gemini calls, system prompt, BM/English detection
  quiz.py       quiz generation, feedback and scoring
  store.py      Upstash Redis helpers (users, history, topics, quizzes, dedupe)
  bot.py        handlers: commands, text, voice, photos, buttons, quiz, progress
scripts/
  poll.py       run the bot locally with long polling
tests/          offline tests (no real API calls)
```

## What you need
1. **Python 3.11+**
2. **A Telegram bot token**: message [@BotFather](https://t.me/BotFather), send `/newbot`, follow the steps.
3. **A Gemini API key**: [Google AI Studio](https://aistudio.google.com/apikey) -> Create API key.
4. **An Upstash Redis database** (free): [console.upstash.com](https://console.upstash.com) -> Create database.
   On the database page, copy the **REST URL** and **REST token**.
   (Later, on Vercel, you will connect Upstash through the Marketplace instead.)

## Run it locally (Windows PowerShell)
All commands run inside the `cikgu-stem` folder.

1. Create and activate a virtual environment (an isolated place for this project's packages):
   ```powershell
   python -m venv .venv
   ```
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
   If PowerShell blocks the script, run this once, then try again:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```

2. Install the packages (`requirements-dev.txt` adds pytest on top of the app's packages):
   ```powershell
   pip install -r requirements-dev.txt
   ```

3. Create your `.env` from the example, then open it and fill in the values:
   ```powershell
   Copy-Item .env.example .env
   ```
   `WEBHOOK_SECRET` is not needed yet.

4. Run the offline tests (they use fakes, so no keys are needed):
   ```powershell
   python -m pytest
   ```

5. Start the bot:
   ```powershell
   python scripts/poll.py
   ```
   You should see `Polling as @YourBotName`. Open the bot in Telegram and try it.
   Press `Ctrl+C` to stop.

Note: polling deletes any webhook that is set, because Telegram allows only one of
the two at a time. Once the bot is on Vercel, set the webhook again after polling.

## Things to try
- `/start`, then tap **Auto**
- `What is recursion?` -> English answer
- `Terangkan hukum Ohm` -> BM answer with English terms in brackets
- `A 12 V solar panel drives 2 A through a lamp. Find the resistance.` -> hint first, then tap **Show solution**
- Tap **Explain simpler** or **Give example** under any answer
- `Siapa menang bola semalam?` -> polite redirect back to study topics
- Voice note in BM, e.g. "Apa itu pemboleh ubah dalam pengaturcaraan?" -> transcript line plus a BM answer
- Photo of a handwritten physics problem -> hint first, then tap **Show solution**
- `/lite`, ask something, then `/lite` again to turn it off
- Tap **Quiz me** under an answer, answer all 3 questions, then send `/progress`

## Configuration
| Variable | Purpose |
|---|---|
| `TELEGRAM_BOT_TOKEN` | from @BotFather |
| `GEMINI_API_KEY` | from Google AI Studio |
| `GEMINI_MODEL` | optional, default `gemini-3.5-flash` |
| `GEMINI_FALLBACK_MODEL` | optional, used for the one retry, default `gemini-3.5-flash-lite` |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash REST credentials (`KV_REST_API_URL` / `KV_REST_API_TOKEN` also accepted) |
| `WEBHOOK_SECRET` | used later by the Vercel webhook |

Privacy: only the Telegram numeric ID is stored. No names or phone numbers.
