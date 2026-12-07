// Small pure helpers for the Library page (no browser APIs, so they can be tested with node).
// The server checks all of this again; these checks just give a quick, friendly message.

export const SUBJECTS = ["physics", "maths", "programming", "electronics", "chemistry", "biology", "engineering", "other"];
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_FILES = 10;
const TYPES = { "application/pdf": ".pdf", "image/png": ".png", "image/jpeg": ".jpg" };

/** null if the file looks fine, else an error code: "bad_type", "too_large" or "empty_file". */
export function checkFile({ name = "", type = "", size = 0 }) {
  const ext = (name.match(/\.[a-z0-9]+$/i)?.[0] || "").toLowerCase();
  const typeOk = type in TYPES || [".pdf", ".png", ".jpg", ".jpeg"].includes(ext);
  if (!typeOk) return "bad_type";
  if (size === 0) return "empty_file";
  if (size > MAX_FILE_BYTES) return "too_large";
  return null;
}

/** 1536 -> "1.5 KB", 2097152 -> "2.0 MB". */
export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Vercel Blob gives a download (not a preview) when ?download=1 is added. */
export function downloadUrl(url) {
  return url.startsWith("https://") ? `${url}${url.includes("?") ? "&" : "?"}download=1` : url;
}

/** A random string for the device ID and edit token (URL-safe base64, 43 characters). */
export function randomToken(bytes) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** "#book=abc" -> "abc" (or null). */
export function bookIdFromHash(hash) {
  const match = /^#book=([\w-]{6,20})$/.exec(hash || "");
  return match ? match[1] : null;
}
