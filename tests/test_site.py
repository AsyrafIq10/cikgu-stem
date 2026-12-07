"""Checks on the static website files (no browser needed).

Run with:  python -m pytest
"""

import re
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"


def test_telegram_page_links_to_the_same_bot_as_the_qr():
    from scripts.make_qr import BOT_USERNAME, URL

    page = (PUBLIC / "telegram.html").read_text(encoding="utf-8")
    assert f'href="{URL}"' in page
    assert f"@{BOT_USERNAME}" in page
    assert (PUBLIC / "img" / "telegram-qr.svg").read_text(encoding="utf-8").count(URL) == 1  # in <title>


def test_every_i18n_key_used_in_html_exists():
    strings = (PUBLIC / "js" / "i18n.js").read_text(encoding="utf-8")
    defined = set(re.findall(r'^\s*"([\w.]+)":\s*\{', strings, flags=re.M))
    for page in PUBLIC.glob("*.html"):
        used = re.findall(r'data-i18n(?:-aria|-placeholder|-alt)?="([\w.]+)"', page.read_text(encoding="utf-8"))
        missing = sorted(set(used) - defined)
        assert not missing, f"{page.name}: {missing}"


def test_service_worker_files_exist():
    sw = (PUBLIC / "sw.js").read_text(encoding="utf-8")
    shell = re.search(r"const SHELL = \[(.*?)\];", sw, flags=re.S).group(1)
    for path in re.findall(r'"(/[^"]*)"', shell):
        if path in ("/", "/labs", "/library", "/telegram"):
            path = "/index.html" if path == "/" else f"{path}.html"
        assert (PUBLIC / path.lstrip("/")).is_file(), path
