"""Local development: run the bot with long polling (no public URL needed).

Usage (from the project folder, with the virtual environment active):
    python scripts/poll.py

Stop with Ctrl+C. Polling and a webhook cannot run at the same time, so this
script deletes any webhook first. Set the webhook again after you finish.
"""

import logging
import sys
from pathlib import Path

# Let "import cikgu" work when this file is run directly.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from cikgu import bot, config, telegram  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
# httpx logs every request URL, which includes the bot token. Keep it quiet.
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger("poll")


def main() -> None:
    # Fail early with a clear message if something is missing in .env.
    config.telegram_token()
    config.gemini_key()
    config.redis_credentials()

    telegram.delete_webhook()
    me = telegram.call("getMe") or {}
    log.info("Polling as @%s. Press Ctrl+C to stop.", me.get("username", "?"))

    offset = None
    while True:
        try:
            updates = telegram.get_updates(offset=offset, timeout=30)
        except KeyboardInterrupt:
            break
        for update in updates:
            # Moving the offset past this update tells Telegram we have it.
            offset = update["update_id"] + 1
            bot.handle_update(update)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    log.info("Stopped.")
