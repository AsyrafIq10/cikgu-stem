// Tests for the "labs tried" record that Home shows as progress.
import { test } from "node:test";
import assert from "node:assert/strict";

const memory = new Map();
globalThis.localStorage = {
  getItem: (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => memory.set(k, String(v)),
};
const { triedLabs, markTried, LABS } = await import("../../public/js/progress.js");

test("each lab is recorded once, unknown names and bad data are ignored", () => {
  assert.deepEqual(triedLabs(), []);
  markTried("sound");
  markTried("sound");
  markTried("nonsense");
  markTried("spam");
  assert.deepEqual(triedLabs(), ["sound", "spam"]);
  memory.set("ck-labs-tried", "not json");
  assert.deepEqual(triedLabs(), []);
  memory.set("ck-labs-tried", JSON.stringify(["pendulum", 5, "x"]));
  assert.deepEqual(triedLabs(), ["pendulum"]);
  assert.equal(LABS.length, 4);
});
