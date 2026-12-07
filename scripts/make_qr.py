"""Make the QR code on the Telegram guide page (public/img/telegram-qr.svg).

Run it again only if the bot's username changes:
    python scripts/make_qr.py

We draw the QR once here (a small SVG file) instead of loading a QR library in
every visitor's browser. Needs segno (in requirements-dev.txt).
"""

from pathlib import Path

import segno

BOT_USERNAME = "CikguSTEM_bot"  # also in public/telegram.html (the "Open in Telegram" link)
URL = f"https://t.me/{BOT_USERNAME}"
OUT = Path(__file__).resolve().parent.parent / "public" / "img" / "telegram-qr.svg"


def main() -> None:
    qr = segno.make(URL, error="m")
    # dark = our dark text colour; no width/height so CSS can size it.
    qr.save(OUT, kind="svg", scale=1, border=2, dark="#1f2933", light="#ffffff",
            xmldecl=False, svgns=True, omitsize=True, title=f"QR code: {URL}")
    print(f"Wrote {OUT} ({OUT.stat().st_size} bytes) for {URL}")


if __name__ == "__main__":
    main()
