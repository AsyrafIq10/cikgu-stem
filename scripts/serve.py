"""Run the whole website locally, the way Vercel does: static pages + /api routes.

Usage (from the project folder, with the venv active):
    python scripts/serve.py            # http://localhost:8000
    python scripts/serve.py 8080       # another port

- Pages come from public/, with Vercel's "cleanUrls": /labs serves labs.html
  and /labs.html redirects to /labs.
- /api/... (ask, books, health, webhook) come from app.py (the same FastAPI app
  Vercel runs), so Ask Cikgu and the Library work locally. It reads your keys from .env.
- Library files go to Vercel Blob if .env has BLOB_READ_WRITE_TOKEN, else to .local-blob/.
- Service workers need HTTPS or localhost, so open http://localhost:<port>, not your IP.

Needs uvicorn (in requirements-dev.txt): pip install -r requirements-dev.txt
"""

import mimetypes
import os
import sys
from pathlib import Path

import uvicorn
from starlette.responses import RedirectResponse
from starlette.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
sys.path.insert(0, str(ROOT))  # so "import app" finds app.py

# Library uploads: without a BLOB_READ_WRITE_TOKEN in .env, save files in .local-blob/
# (served at /local-blob/...) instead of Vercel Blob. See cikgu/blobstore.py.
LOCAL_BLOB = ROOT / ".local-blob"
os.environ.setdefault("CIKGU_LOCAL_BLOB_DIR", str(LOCAL_BLOB))

from app import app  # noqa: E402  (import after fixing sys.path)

# On Windows the registry sometimes maps .js to text/plain,
# and browsers refuse to run ES modules served with the wrong type.
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("application/manifest+json", ".webmanifest")


class CleanStaticFiles(StaticFiles):
    """Static files with Vercel-style clean URLs and the sw.js cache header."""

    async def get_response(self, path, scope):
        if path.endswith(".html"):
            # /labs.html -> 308 -> /labs (and /index.html -> /)
            clean = "/" + path[: -len(".html")]
            clean = clean[: -len("index")] if clean.endswith("/index") else clean
            query = scope.get("query_string", b"").decode()
            return RedirectResponse(clean + (f"?{query}" if query else ""), status_code=308)
        if path not in ("", ".") and not Path(path).suffix and (PUBLIC / f"{path}.html").is_file():
            path = f"{path}.html"  # /labs -> labs.html
        response = await super().get_response(path, scope)
        # Like Vercel's default for static files (and vercel.json for sw.js): the browser
        # always checks for a newer copy, so an edited file shows up on the next reload.
        response.headers["Cache-Control"] = "public, max-age=0, must-revalidate"
        return response


# The /api routes in app.py are matched first; everything else is a static file.
LOCAL_BLOB.mkdir(exist_ok=True)
app.mount("/local-blob", StaticFiles(directory=LOCAL_BLOB), name="local-blob")
app.mount("/", CleanStaticFiles(directory=PUBLIC, html=True), name="public")


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"Website + API at http://localhost:{port}  (Ctrl+C to stop)")
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="info")


if __name__ == "__main__":
    main()
