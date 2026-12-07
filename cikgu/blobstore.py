"""File storage for the Library: Vercel Blob (public store) on Vercel, a local folder when developing.

On Vercel the Blob SDK finds its credentials by itself (OIDC + BLOB_STORE_ID, added when you
connect the Blob store to the project). Locally it uses BLOB_READ_WRITE_TOKEN from .env if you
add one. Without any token, `python scripts/serve.py` sets CIKGU_LOCAL_BLOB_DIR so uploads go to
a local folder instead, served at /local-blob/... (handy for testing; nothing leaves your PC).

Requests to Vercel Functions are limited to 4.5 MB, so files are capped at 4 MB (see library.py).
"""

import logging
import os
import re
from pathlib import Path

log = logging.getLogger(__name__)

LOCAL_PREFIX = "/local-blob/"


class BlobUnavailable(Exception):
    """No storage is configured (no Blob store connected and no local folder)."""


def _local_dir() -> Path | None:
    value = os.getenv("CIKGU_LOCAL_BLOB_DIR")
    # Use the local folder only when there is no real Blob token in .env.
    if value and not os.getenv("BLOB_READ_WRITE_TOKEN"):
        return Path(value)
    return None


def put(pathname: str, data: bytes, content_type: str) -> str:
    """Save `data` and return its public URL. A random suffix makes the URL unguessable."""
    local = _local_dir()
    if local is not None:
        safe = re.sub(r"[^A-Za-z0-9._/-]", "_", pathname)
        target = local / f"{os.urandom(6).hex()}-{safe.replace('/', '_')}"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return LOCAL_PREFIX + target.name

    from vercel.blob import sync as blob  # imported here so tests don't need credentials

    try:
        result = blob.put_blob(pathname, data, access="public", content_type=content_type,
                               add_random_suffix=True)
    except blob.BlobCredentialsError as err:
        raise BlobUnavailable(str(err)) from err
    return result.url


def delete(urls: list[str]) -> None:
    """Delete files. Never raises: a leftover file is better than a failed delete for the student."""
    if not urls:
        return
    local = _local_dir()
    try:
        if local is not None:
            for url in urls:
                if url.startswith(LOCAL_PREFIX):
                    (local / Path(url).name).unlink(missing_ok=True)
            return
        from vercel.blob import sync as blob

        blob.delete_blob([u for u in urls if u.startswith("https://")])
    except Exception:  # noqa: BLE001
        log.exception("Could not delete %d blob(s)", len(urls))
