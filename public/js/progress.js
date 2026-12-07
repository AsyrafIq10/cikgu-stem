// Which labs this student has opened, so Home can show "2 of 4 labs tried".
// Kept only in this browser (localStorage); nothing is sent anywhere.

const KEY = "ck-labs-tried";
export const LABS = ["pendulum", "sound", "images", "spam"];

/** The labs opened so far, in the order they were first opened. */
export function triedLabs() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((lab) => LABS.includes(lab)) : [];
  } catch {
    return [];
  }
}

/** Remember that a lab was opened (does nothing for an unknown name). */
export function markTried(lab) {
  if (!LABS.includes(lab)) return;
  const tried = triedLabs();
  if (tried.includes(lab)) return;
  tried.push(lab);
  try { localStorage.setItem(KEY, JSON.stringify(tried)); } catch { /* private mode: not saved */ }
}
