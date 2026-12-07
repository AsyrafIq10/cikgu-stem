"""Add 3 sample books to the Library, so the demo is never empty.

Usage (from the project folder, with .env filled in):
    python scripts/seed_library.py            # add the sample books (skips ones already there)
    python scripts/seed_library.py --remove   # remove them again

It writes to the Upstash Redis in your .env (the same one the live site uses).
Each book gets text notes, and the Physics book also gets a small PDF (stored in Vercel Blob
if BLOB_READ_WRITE_TOKEN is in .env, otherwise it is skipped). Sample books have no edit
token on any device, so nobody can edit them from the website; remove them with --remove.
"""

import json
import secrets
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from cikgu import blobstore, library, store  # noqa: E402

SEED_PREFIX = "seed-"  # fixed ids, so running the script twice doesn't make duplicates

BOOKS = [
    {
        "id": "seed-physics",
        "title": "Fizik Asas: Elektrik dan Hukum Ohm",
        "subject": "physics", "lang": "bm",
        "description": "Nota ringkas tentang arus, voltan, rintangan dan hukum Ohm, dengan contoh.",
        "notes": [
            ("Hukum Ohm (Ohm's law)",
             "Arus (current) I yang melalui konduktor berkadar terus dengan voltan (voltage) V.\n"
             "V = I × R, dengan R = rintangan (resistance) dalam ohm (Ω).\n"
             "Contoh: bateri 9 V dengan perintang 3 Ω memberi I = 9 ÷ 3 = 3 A."),
            ("Litar siri dan selari",
             "Siri: R = R1 + R2 + ..., arus sama di semua perintang.\n"
             "Selari: 1/R = 1/R1 + 1/R2 + ..., voltan sama di semua cabang."),
        ],
        "pdf": ("Ringkasan Elektrik.pdf", [
            "Ringkasan Elektrik (Electricity summary)",
            "Cas (charge) Q diukur dalam coulomb (C). Arus I = Q / t.",
            "Kuasa (power) P = V x I, dalam watt (W).",
            "Tenaga (energy) E = P x t, dalam joule (J).",
            "Hukum Ohm: V = I x R.",
        ]),
    },
    {
        "id": "seed-python",
        "title": "Python for Beginners: Loops and Lists",
        "subject": "programming", "lang": "en",
        "description": "Short examples of for loops, while loops and lists, with common mistakes.",
        "notes": [
            ("for loops",
             "for i in range(5):\n    print(i)   # prints 0 to 4\n\n"
             "range(start, stop, step) stops BEFORE stop. range(1, 6) gives 1, 2, 3, 4, 5."),
            ("Lists",
             "marks = [70, 85, 90]\nmarks.append(60)\nprint(len(marks))  # 4\n"
             "print(sum(marks) / len(marks))  # average\n"
             "Common mistake: marks[4] when the list has 4 items (the last index is 3)."),
        ],
    },
    {
        "id": "seed-maths",
        "title": "Kalkulus: Pembezaan Asas",
        "subject": "maths", "lang": "bm",
        "description": "Peraturan asas pembezaan (differentiation) dengan contoh langkah demi langkah.",
        "notes": [
            ("Peraturan kuasa (power rule)",
             "Jika y = x^n, maka dy/dx = n·x^(n−1).\n"
             "Contoh: y = 3x^4 → dy/dx = 12x^3."),
            ("Peraturan rantai (chain rule)",
             "Jika y = f(g(x)), maka dy/dx = f'(g(x)) · g'(x).\n"
             "Contoh: y = (2x + 1)^3 → dy/dx = 3(2x + 1)^2 · 2 = 6(2x + 1)^2."),
        ],
    },
]


def simple_pdf(lines: list[str]) -> bytes:
    """A tiny valid one-page PDF with plain text lines (no extra library needed)."""
    def esc(text: str) -> str:
        return text.encode("latin-1", "replace").decode("latin-1").replace("\\", "\\\\") \
            .replace("(", "\\(").replace(")", "\\)")

    stream = "BT /F1 14 Tf 50 780 Td 20 TL\n" + "".join(f"({esc(line)}) Tj T*\n" for line in lines) + "ET"
    objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        f"<< /Length {len(stream.encode('latin-1'))} >>\nstream\n{stream}\nendstream",
    ]
    out = b"%PDF-1.4\n"
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n".encode("latin-1")
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode()
    out += "".join(f"{o:010d} 00000 n \n" for o in offsets).encode()
    out += f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return out


def add(book: dict) -> None:
    r = store.r()
    if r.get(f"book:{book['id']}"):
        print(f"  {book['id']}: already there, skipped")
        return
    created = int(time.time())
    record = {k: book[k] for k in ("id", "title", "subject", "lang", "description")}
    record.update(owner="CikguKamek", owner_device="seed",
                  token_hash=library.sha256(secrets.token_urlsafe(32)),  # token thrown away
                  created=created)
    r.set(f"book:{book['id']}", json.dumps(record))
    r.zadd("books:index", {book["id"]: created})
    for n, (title, text) in enumerate(book["notes"]):
        mid = f"{book['id']}-n{n}"
        r.hset(f"book:{book['id']}:files", mid, json.dumps(
            {"id": mid, "kind": "note", "name": title, "text": text, "size": len(text),
             "type": "text/plain", "created": created + n}))
    if "pdf" in book:
        name, lines = book["pdf"]
        data = simple_pdf(lines)
        try:
            url = blobstore.put(f"library/{book['id']}/{name}", data, "application/pdf")
        except blobstore.BlobUnavailable:
            print("  (no Blob storage configured: PDF skipped, notes added)")
        else:
            mid = f"{book['id']}-pdf"
            r.hset(f"book:{book['id']}:files", mid, json.dumps(
                {"id": mid, "kind": "file", "name": name, "url": url, "size": len(data),
                 "type": "application/pdf", "created": created + 10}))
            r.hset(f"book:{book['id']}:text", mid, library.extract_pdf_text(data))
    print(f"  {book['id']}: added")


def remove(book: dict) -> None:
    r = store.r()
    files = r.hgetall(f"book:{book['id']}:files") or {}
    blobstore.delete([json.loads(v).get("url") for v in files.values() if json.loads(v).get("url")])
    r.delete(f"book:{book['id']}", f"book:{book['id']}:files", f"book:{book['id']}:text",
             f"report:{book['id']}")
    r.zrem("books:index", book["id"])
    print(f"  {book['id']}: removed")


def main() -> None:
    action = remove if "--remove" in sys.argv else add
    print("Removing sample books:" if action is remove else "Adding sample books:")
    for book in BOOKS:
        action(book)


if __name__ == "__main__":
    main()
