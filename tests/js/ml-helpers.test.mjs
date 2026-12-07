// Tests for the Computer/AI lab helpers. Run: node --test "tests/js/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import {
  trainingCheck, chooseK, rankConfidences, confidenceSummary, cleanName, centerSquare, K, MAX_NAME,
} from "../../public/js/ml-helpers.js";

test("training needs photos in at least two classes, and none empty", () => {
  assert.equal(trainingCheck([{ name: "a", count: 5 }, { name: "b", count: 0 }]).problem, "need_two");
  assert.equal(trainingCheck([{ name: "a", count: 5 }, { name: "b", count: 5 }, { name: "c", count: 0 }]).problem, "empty");
  const ok = trainingCheck([{ name: "pen", count: 12 }, { name: "book", count: 3 }]);
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.few, ["book"]); // fewer than 10 examples: warn about overfitting
});

test("k is never more than the number of examples", () => {
  assert.equal(chooseK(2), 2);
  assert.equal(chooseK(100), K);
  assert.equal(chooseK(0), 1);
});

test("confidences are ranked and summarised", () => {
  const rows = rankConfidences(["pen", "book", "hand"], { 0: 0.2, 1: 0.8 });
  assert.deepEqual(rows.map((r) => r.name), ["book", "pen", "hand"]);
  assert.equal(rows[2].value, 0); // a class with no votes shows 0%
  assert.equal(confidenceSummary(rows), "book 80%, pen 20%, hand 0%");
});

test("class names are tidied, shortened, or defaulted", () => {
  assert.equal(cleanName("  pen   cap ", "Class 1"), "pen cap");
  assert.equal(cleanName("", "Class 1"), "Class 1");
  assert.equal(cleanName("x".repeat(50), "C").length, MAX_NAME);
});

test("centre square of a camera frame", () => {
  assert.deepEqual(centerSquare(640, 480), { sx: 80, sy: 0, size: 480 });
  assert.deepEqual(centerSquare(300, 400), { sx: 0, sy: 50, size: 300 });
});
