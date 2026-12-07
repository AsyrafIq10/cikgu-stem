// Tests for the Library page helpers. Run: node --test "tests/js/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import { checkFile, formatSize, downloadUrl, randomToken, bookIdFromHash, MAX_FILE_BYTES } from "../../public/js/lib-helpers.js";

test("only PDF/PNG/JPG up to 4 MB", () => {
  assert.equal(checkFile({ name: "notes.pdf", type: "application/pdf", size: 1000 }), null);
  assert.equal(checkFile({ name: "photo.JPEG", type: "", size: 1000 }), null);
  assert.equal(checkFile({ name: "virus.exe", type: "application/x-msdownload", size: 1000 }), "bad_type");
  assert.equal(checkFile({ name: "slides.pptx", type: "", size: 1000 }), "bad_type");
  assert.equal(checkFile({ name: "big.pdf", type: "application/pdf", size: MAX_FILE_BYTES + 1 }), "too_large");
  assert.equal(checkFile({ name: "empty.png", type: "image/png", size: 0 }), "empty_file");
});

test("sizes read nicely", () => {
  assert.equal(formatSize(500), "500 B");
  assert.equal(formatSize(1536), "1.5 KB");
  assert.equal(formatSize(2 * 1024 * 1024), "2.0 MB");
});

test("download links", () => {
  assert.equal(downloadUrl("https://x.public.blob.vercel-storage.com/a.pdf"), "https://x.public.blob.vercel-storage.com/a.pdf?download=1");
  assert.equal(downloadUrl("/local-blob/a.pdf"), "/local-blob/a.pdf");
});

test("tokens are URL-safe and long enough for the server", () => {
  const token = randomToken(new Uint8Array(32).map((_, i) => i * 8));
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
});

test("book id from the address", () => {
  assert.equal(bookIdFromHash("#book=seed-physics"), "seed-physics");
  assert.equal(bookIdFromHash("#book=<script>"), null);
  assert.equal(bookIdFromHash(""), null);
});
