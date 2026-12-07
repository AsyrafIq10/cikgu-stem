// Small helper for calling our backend (/api/...).
// Every failure becomes an ApiError with a short `code`, so pages can show a friendly,
// translated message. Network problems: offline, timeout, network. From the server: its
// {"error": "<code>"} if it sent one (e.g. rate_limited, forbidden, too_large), otherwise
// bad_request (400/422) or busy.

export class ApiError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

/**
 * Call the API and return the JSON reply.
 * options: { json: object to send, body: raw body (e.g. a File), headers, timeoutMs }
 */
export async function apiRequest(method, path, { json, body, headers = {}, timeoutMs = 30000 } = {}) {
  if (!navigator.onLine) throw new ApiError("offline");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
      body: json !== undefined ? JSON.stringify(json) : body,
      signal: controller.signal,
    });
  } catch (err) {
    throw new ApiError(err.name === "AbortError" ? "timeout" : navigator.onLine ? "network" : "offline");
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  if (typeof data.error === "string") throw new ApiError(data.error, response.status);
  if (response.status === 429) throw new ApiError("rate_limited", 429);
  if (response.status === 400 || response.status === 422) throw new ApiError("bad_request", response.status);
  throw new ApiError("busy", response.status);
}

/** POST JSON and return the JSON reply. */
export function postJSON(path, body, timeoutMs = 30000) {
  return apiRequest("POST", path, { json: body, timeoutMs });
}
