// Small helper for calling our backend (/api/...).
// Every failure becomes an ApiError with a short `code`, so pages can show a
// friendly, translated message: offline, timeout, rate_limited, busy, bad_request, network.

export class ApiError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** POST JSON and return the JSON reply. Gives up after `timeoutMs`. */
export async function postJSON(path, body, timeoutMs = 30000) {
  if (!navigator.onLine) throw new ApiError("offline");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    throw new ApiError(err.name === "AbortError" ? "timeout" : navigator.onLine ? "network" : "offline");
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  if (response.status === 429) throw new ApiError("rate_limited");
  if (response.status === 400 || response.status === 422) throw new ApiError("bad_request");
  throw new ApiError(data.error === "rate_limited" ? "rate_limited" : "busy");
}
