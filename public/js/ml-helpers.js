// Small pure helpers for the Computer/AI lab (no browser APIs, so they can be tested with node).

export const MIN_CLASSES = 2;
export const MAX_CLASSES = 3;
export const GOOD_EXAMPLES = 10;   // advise at least this many per class
export const MAX_EXAMPLES = 20;    // per class: enough to learn, quick to collect, light on cheap phones
export const K = 5;                // neighbours that vote in KNN
export const MAX_NAME = 20;        // characters in a class name
export const MAX_DESC = 80;        // characters in a class description

/**
 * Can we train yet? classes: [{ name, count }].
 * Returns { ok, problem, few }: problem is "need_two" (fewer than 2 classes with photos)
 * or "empty" (a class has no photos); `few` lists classes with fewer than GOOD_EXAMPLES.
 */
export function trainingCheck(classes) {
  const withPhotos = classes.filter((c) => c.count > 0);
  if (withPhotos.length < MIN_CLASSES) return { ok: false, problem: "need_two", few: [] };
  if (withPhotos.length < classes.length) return { ok: false, problem: "empty", few: [] };
  const few = classes.filter((c) => c.count < GOOD_EXAMPLES).map((c) => c.name);
  return { ok: true, problem: null, few };
}

/** k can't be more than the number of stored examples. */
export function chooseK(totalExamples) {
  return Math.max(1, Math.min(K, totalExamples));
}

/**
 * Turn the KNN result into rows for the bars, highest first.
 * names: ["pen", "book"]; confidences: { "0": 0.8, "1": 0.2 } (keyed by class index).
 */
export function rankConfidences(names, confidences) {
  return names
    .map((name, i) => ({ name, index: i, value: Number(confidences?.[i] ?? confidences?.[String(i)] ?? 0) }))
    .sort((a, b) => b.value - a.value);
}

/** "pen 80%, book 20%" (short, for Ask Cikgu). */
export function confidenceSummary(rows) {
  return rows.map((r) => `${r.name} ${Math.round(r.value * 100)}%`).join(", ");
}

/** A class name: trimmed, shortened, or the default if empty. */
export function cleanName(name, fallback) {
  const clean = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
  return clean || fallback;
}

/** A class description ("which photos go here"): trimmed and shortened; may be empty. */
export function cleanDescription(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_DESC);
}

/**
 * The square in the middle of a w×h picture (camera frames are rarely square).
 * Returns { sx, sy, size } for canvas drawImage.
 */
export function centerSquare(w, h) {
  const size = Math.min(w, h);
  return { sx: Math.round((w - size) / 2), sy: Math.round((h - size) / 2), size };
}
