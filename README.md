# CikguKamek STEM

A learning platform for rural university students, in **Bahasa Malaysia and English**:
- a **website** (`public/`): interactive labs, a notes library and a Telegram guide.
  Plain HTML/CSS/JS, works offline after the first visit;
- a **Telegram tutor bot** (`cikgu/`, `app.py`) that answers step by step using Gemini.

Status: bot done (Phases 1–3). Website done (platform spec section 11, steps 1–7): Home, the Pendulum Lab
(simulation), the Sound Lab (microphone + tone generator), the Computer/AI Lab (images and spam filter), Ask Cikgu, the Library and the Telegram guide.
Lighthouse (mobile, local server): 99–100 for Performance, Accessibility, Best Practices and SEO on
every page. Home is about 132 KB uncompressed (the local server does not compress; Vercel does).

Look: a "lab notebook" style (graph-paper background, dark-ink outlines, chunky cards and buttons with a
hard shadow that press down when tapped). System fonts only, nothing extra to download.
Canvas colours live in `public/js/theme.js` so the drawings match `style.css`.

## Website
| Route | Page |
|---|---|
| `/` | Home: title, a pendulum you can drag, the four labs (with "labs tried" progress), a quick challenge, Library and Telegram links, about |
| `/labs` | Interactive Labs: Pendulum Lab (Physics), Sound Lab (`/labs#sound`), and Computer/AI with two labs: image recognition (`/labs#ai`) and a spam filter (`/labs#spam`) |
| `/library` | Library: browse and search student books, open one (`/library#book=<id>`), make your own |
| `/telegram` | Telegram guide: Open button + QR code, 5 steps as phone mockups, sample chat, commands |

- **BM / EN** toggle in the header, saved in the browser (`localStorage`). All text is in `public/js/i18n.js`.
- Bottom tab bar on phones, top navigation on desktop. Designed at 360px wide.
- **Offline:** a service worker (`public/sw.js`) saves the pages, CSS and JS on the first visit.
  When you change any of those files, raise `VERSION` in `sw.js` so phones fetch the new copies.
- **Pendulum Lab:** solves θ'' = −(g/L)·sin θ with RK4 (1 ms steps), measures the period from
  zero-crossings, compares it with 2π√(L/g), and explains the drift at large angles.
  "Try this" buttons run two-step experiments (double L → ×√2, change mass → ×1.00, Moon → ×2.46).
- **Sound Lab** (`public/js/sound-lab.js`, maths in `sound-signal.js`, `/labs#sound`): turn on the
  microphone and hum, whistle or play a note. It shows the live waveform (oscilloscope), the spectrum
  and the loudness, and reads the frequency, the nearest note, the period and the wavelength
  λ = v/f. The speed of sound comes from the air temperature (v = 331.3 + 0.606·T); λ is calculated,
  not measured. The pitch is found by normalised autocorrelation (McLeod method), so a hum with
  strong overtones still reads its fundamental. **Freeze** holds the graphs and numbers.
  A **tone generator** (100–2000 Hz, sine/triangle/square, volume) can add a second tone a few Hz
  higher to hear **beats** (|f₁ − f₂| per second). With the microphone off the graphs show the tone
  directly, so it also works on a computer with no microphone. The microphone sound never goes to
  the speaker and nothing is uploaded.
  **Tube experiment** (`public/js/sound-tube.js`): blow across a straight-sided tube with water at
  the bottom; type the air column L and width d, press "Use the reading" to copy the measured f,
  and save the run (kept in the browser, up to 12). The table gives v = 4f(L + 0.3d) for each run;
  with two or more lengths 5 cm apart, a graph of 1/f against L gives v = 4 ÷ slope and the end
  correction e = intercept ÷ slope, compared with the theory at the air temperature.
  **Microphone needs HTTPS or localhost:** it works on `http://localhost:8000` and on the Vercel site,
  but not on `http://<your-PC-IP>:8000` from a phone.
- **Spam filter lab** (`public/js/spam-lab.js`, maths and starter messages in `spam-filter.js`,
  `/labs#spam`; a switch at the top of the Computer/AI tab chooses Images or Spam filter): students label
  messages as spam or not spam (or load 32 Malaysian-style examples in BM and EN), press Train, and test
  new messages. A Naive Bayes classifier counts, for every word, how many spam and normal messages
  contain it; links count as one word. The result shows the spam chance, each word coloured by which way
  it pushed (grey = never seen), the starting point from the share of spam in the data, and the
  strongest clues the model learned. Four experiments: too little data, unbalanced data, misspelt words
  that get past it until retrained, and a false positive ("free"). Messages are kept only in the
  browser (localStorage), never uploaded.
- **Computer/AI Lab** (`public/js/ml-lab.js`): the student makes 2–3 classes, each with a short
  name and a description of which photos belong in it (shown again next to the prediction, so
  everyone knows what is being tested), adds up to 20 photos per class (hold-to-capture from the
  camera, or the gallery; on a phone a button switches between the back and front camera,
  so a selfie can be tested live), presses Train, then tests with the camera or a photo and sees confidence bars. Everything runs in the browser; no photo is uploaded.
  MobileNet v1 (width 0.25) turns each photo into 256 features; a KNN classifier (k = 5) stores them.
  Nothing heavy loads until the student presses **Download (2.2 MB)**:
  TensorFlow.js 4.22 from jsDelivr (pinned versions with integrity hashes, about 300 KB) and the
  model from `public/models/mobilenet_v1_025/` (1.9 MB, self-hosted because TF Hub now redirects to
  short-lived Kaggle links that can't be cached). The service worker keeps both, so the lab works offline.
- **Library:** students make subject books (title, subject, BM/EN, description) and add PDF/PNG/JPG
  files (up to 4 MB each, 10 per book) and text notes. No login: the phone keeps a random device ID
  and edit token in `localStorage`; the server stores only their hashes, and only that phone can edit
  or delete its books. Files are checked by their real bytes, not just the name. Each book has
  **Report** (3 reports hide it from the list) and **Ask Cikgu about this book**, which reads the
  notes and the text of its PDFs (pulled out with `pypdf` at upload time) and names the files it used.
  Files go to **Vercel Blob** (public store); locally, to `.local-blob/` unless `.env` has a
  `BLOB_READ_WRITE_TOKEN`. The 4 MB cap is because Vercel Functions accept at most 4.5 MB per request.
- **Telegram guide:** links to `@CikguSTEM_bot`. The QR code is a 1 KB SVG drawn once by
  `scripts/make_qr.py` (no QR library in the browser). If the bot username changes, update
  `BOT_USERNAME` there and the link in `telegram.html`, then run `python scripts/make_qr.py`.
- **Ask Cikgu** (button in each lab): a panel that shows the lab's current numbers, then sends them
  with a question to `POST /api/ask`. Gemini answers in BM or English (the toggle), under ~150 words.
  Limits per visitor: 5 questions/minute and 40/day; 300/day for the whole site
  (change with `ASK_PER_MINUTE`, `ASK_PER_DAY`, `ASK_SITE_PER_DAY`). Visitors are counted by a
  keyed hash of their IP; the IP itself is never stored.

Run the website locally (pages + all `/api` routes, using the keys in your `.env`):
```powershell
pip install -r requirements-dev.txt
python scripts/serve.py
```
Then open http://localhost:8000. Press `Ctrl+C` to stop. The first line is only needed once
(it installs `uvicorn`, the local web server).
Because of the offline cache, a change may only appear on the second reload; in Chrome DevTools,
Application -> Service workers -> "Update on reload" avoids this while developing.

## Telegram bot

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
- `/check`: is this message a scam? Send `/check` and then the message (typed, forwarded, or a
  screenshot), or `/check <text>`, or reply to a message with `/check`. A forwarded message is always
  checked, never answered as a question. The reply gives a verdict (likely scam / suspicious / looks
  normal), the warning signs, what to do, and the NSRC hotline 997. **The message is never stored or
  logged**: it goes to Gemini once (marked as untrusted, so instructions hidden in a scam are ignored)
  and is not added to the chat history; Redis only keeps a 5-minute "waiting for a message" flag.
  `python scripts/set_webhook.py --commands` updates the command menu in Telegram (BM and EN); setting
  the webhook does this too.
- Short memory of the last 6 turns (24 h) so follow-ups work
- Duplicate Telegram updates are ignored (Redis `seen:{update_id}`)

## Project layout
```
public/         the website (HTML, css/, js/, icons/, img/, models/, sw.js, manifest.webmanifest)
app.py          FastAPI app for Vercel (POST /api/webhook, POST /api/ask, GET /api/health)
vercel.json     Vercel settings (clean URLs, function duration, files to leave out, sw.js caching)
cikgu/
  config.py     environment variables
  telegram.py   small httpx wrapper for the Telegram Bot API
  tutor.py      Gemini calls, system prompt, BM/English detection
  quiz.py       quiz generation, feedback and scoring
  store.py      Upstash Redis helpers (users, history, topics, quizzes, dedupe)
  bot.py        handlers: commands, text, voice, photos, buttons, quiz, progress
  library.py    Library books, files, notes, reports (Redis) + PDF text
  library_api.py  /api/books... routes and input checks
  blobstore.py  file storage: Vercel Blob, or .local-blob/ when developing
  web.py        shared by website routes: hashed visitor ID, rate limits
scripts/
  poll.py       run the bot locally with long polling
  set_webhook.py  point Telegram at the Vercel URL (or --info / --delete)
  serve.py      run the website locally: public/ with clean URLs + the /api routes
  make_qr.py    redraw public/img/telegram-qr.svg (only if the bot username changes)
  seed_library.py  add (or --remove) 3 sample Library books
tests/          offline tests (no real API calls); tests/js/ for the website (node --test)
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
   The website's physics tests need Node.js 18 or newer:
   ```powershell
   node --test "tests/js/*.test.mjs"
   ```

5. Start the bot:
   ```powershell
   python scripts/poll.py
   ```
   You should see `Polling as @YourBotName`. Open the bot in Telegram and try it.
   Press `Ctrl+C` to stop.

Note: polling deletes any webhook that is set, because Telegram allows only one of
the two at a time. Once the bot is on Vercel, set the webhook again after polling.

## Deploy to Vercel
Vercel runs `app.py` as a serverless function. Telegram sends each message to
`https://<your-project>.vercel.app/api/webhook`, with a secret header that proves it is Telegram.

1. **Make a webhook secret** and put it in your `.env` as `WEBHOOK_SECRET=...`:
   ```powershell
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```
2. **Push the code to GitHub**: create an empty private repo on github.com, then `git remote add origin <repo URL>` and `git push -u origin master`.
3. **Import the repo in Vercel**: [vercel.com/new](https://vercel.com/new) -> pick the repo.
   Vercel should detect FastAPI from `app.py` and `requirements.txt`. Don't deploy yet if it asks for env vars first.
4. **Add environment variables** (Project -> Settings -> Environment Variables), same values as your `.env`:
   `TELEGRAM_BOT_TOKEN`, `GEMINI_API_KEY`, `WEBHOOK_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
   Adding the Upstash values by hand reuses the database you already have, so your progress carries over.
   (If you use the Upstash integration from the Vercel Marketplace instead, check which variable names it
   created: the code accepts `UPSTASH_REDIS_REST_URL`/`_TOKEN` or `KV_REST_API_URL`/`_TOKEN`.)
5. **Create the Library's file storage**: in the project, open **Storage** -> **Create** ->
   **Blob**, choose **Public** access (it can't be changed later), and connect it to this project
   for Production (and Preview if you want). No token to copy: the function finds the store
   through `BLOB_STORE_ID` and Vercel's built-in OIDC login. Then redeploy.
   Add the sample books once from your PC: `python scripts/seed_library.py`
   (it writes to the Upstash database in your `.env`; `--remove` takes them out again).
6. **Deploy**, then open `https://<your-project>.vercel.app/api/health`. You should see `{"name":"Cikgu STEM","status":"ok"}`.
   The website is at `https://<your-project>.vercel.app/`.
   Use the main production address, not a preview URL: preview URLs may ask for a Vercel login, which Telegram can't do.
7. **Stop the local bot** (`Ctrl+C` in the terminal running `poll.py`), then point Telegram at Vercel:
   ```powershell
   python scripts/set_webhook.py https://<your-project>.vercel.app
   ```
   Check it any time with `python scripts/set_webhook.py --info`.
8. **Test from your phone.** If something fails, open the project in Vercel -> **Logs**.

Switching back to local development: `poll.py` deletes the webhook automatically. When you are done,
run `set_webhook.py` again to give Telegram back to Vercel. Environment-variable changes in Vercel
only apply after a redeploy.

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
| `GEMINI_MODEL` | optional, default `gemini-3.5-flash-lite` (fast; the bigger Flash model allows only 20 requests/day on the free tier) |
| `GEMINI_FALLBACK_MODEL` | optional, model for the one retry, default: same as `GEMINI_MODEL` |
| `GEMINI_TIMEOUT_SECONDS` | optional, per attempt, default `12` |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash REST credentials (`KV_REST_API_URL` / `KV_REST_API_TOKEN` also accepted) |
| `WEBHOOK_SECRET` | secret Telegram sends with each webhook call (letters, digits, `_`, `-`) |

Privacy: only the Telegram numeric ID is stored. No names or phone numbers.
