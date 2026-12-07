"""Point Telegram at the Vercel deployment (or check/remove the webhook).

Usage (from the project folder, virtual environment active):
    python scripts/set_webhook.py https://your-project.vercel.app   # set it
    python scripts/set_webhook.py --info                             # check it
    python scripts/set_webhook.py --delete                           # remove it
    python scripts/set_webhook.py --commands                         # update the command menu

Reads TELEGRAM_BOT_TOKEN and WEBHOOK_SECRET from your local .env.
WEBHOOK_SECRET must be the same value you added in Vercel's environment variables.

Remember: polling (scripts/poll.py) deletes the webhook. After polling locally,
run this script again to switch Telegram back to Vercel.
"""

import re
import sys
from pathlib import Path

# Let "import cikgu" work when this file is run directly.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from cikgu import bot, config, telegram  # noqa: E402

USAGE = __doc__.split("Reads")[0].strip()


def show_info() -> None:
    info = telegram.call("getWebhookInfo") or {}
    print("Webhook URL:     ", info.get("url") or "(none: Telegram is not sending to a webhook)")
    print("Pending updates: ", info.get("pending_update_count", 0))
    if info.get("last_error_message"):
        print("Last error:      ", info["last_error_message"])


def set_webhook(base_url: str) -> None:
    secret = config.WEBHOOK_SECRET
    # Telegram allows 1-256 characters: letters, digits, "_" and "-".
    if not secret or not re.fullmatch(r"[A-Za-z0-9_-]{1,256}", secret):
        sys.exit("WEBHOOK_SECRET in .env is missing or has invalid characters.\n"
                 'Make one with: python -c "import secrets; print(secrets.token_urlsafe(32))"')
    if not base_url.startswith("https://"):
        sys.exit("The URL must start with https:// (Telegram only sends to HTTPS).")

    url = base_url.rstrip("/") + "/api/webhook"
    ok = telegram.call(
        "setWebhook",
        url=url,
        secret_token=secret,
        allowed_updates=["message", "callback_query"],
        drop_pending_updates=True,  # skip messages sent while the bot was offline
    )
    if not ok:
        sys.exit("Telegram refused the webhook. See the error above.")
    print(f"Webhook set to {url}")
    show_info()
    set_commands()


def set_commands() -> None:
    """The command menu next to the message box: English by default, BM for Malay phones."""
    for language, commands in bot.COMMAND_MENU.items():
        menu = [{"command": c, "description": d} for c, d in commands]
        ok = telegram.call("setMyCommands", commands=menu,
                           language_code=None if language == "en" else language)
        print(f"Command menu ({language}):", "updated" if ok else "FAILED, see the error above")


def main() -> None:
    config.telegram_token()  # clear error if the token is missing
    args = sys.argv[1:]
    if args == ["--info"]:
        show_info()
    elif args == ["--commands"]:
        set_commands()
    elif args == ["--delete"]:
        telegram.delete_webhook()
        print("Webhook deleted. You can now use scripts/poll.py.")
    elif len(args) == 1 and not args[0].startswith("--"):
        set_webhook(args[0])
    else:
        print(USAGE)


if __name__ == "__main__":
    main()
