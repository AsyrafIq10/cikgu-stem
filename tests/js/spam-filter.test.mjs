// Tests for the spam filter lab's Naive Bayes classifier and its experiments.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  words, train, classify, wordWeight, topWords, verdict, trainingCheck, cleanMessage,
  LINK, STARTER, EXPERIMENTS, MAX_TEXT,
} from "../../public/js/spam-filter.js";

const pick = (indexes) => indexes.map((i) => STARTER[i]);

test("words: lower case, each once, links become one word", () => {
  assert.deepEqual(words("Klik KLIK http://a.xyz/x sekarang!!"), ["klik", LINK, "sekarang"]);
  assert.deepEqual(words("Tahniah, RM5000!"), ["tahniah", "rm5000"]);
  assert.deepEqual(words(""), []);
});

test("a word seen only in spam pushes towards spam; unseen words count for nothing", () => {
  const model = train([{ text: "menang hadiah", spam: true }, { text: "kelas esok", spam: false }]);
  assert.ok(wordWeight(model, "menang") > 0);
  assert.ok(wordWeight(model, "kelas") < 0);
  assert.equal(wordWeight(model, "zebra"), 0);
});

test("trained on the starter set it sorts clear messages correctly", () => {
  const model = train(STARTER);
  assert.equal(verdict(classify(model, "Tahniah anda menang hadiah, klik http://x.xyz").spamChance), "spam");
  assert.equal(verdict(classify(model, "Jom pergi perpustakaan petang esok").spamChance), "normal");
  // Leave one out: train without a message, then test it. Most should still be right.
  let right = 0;
  STARTER.forEach((m, i) => {
    const without = train(STARTER.filter((_, j) => j !== i));
    if ((classify(without, m.text).spamChance >= 0.5) === m.spam) right++;
  });
  assert.ok(right >= 27, `only ${right}/32 right`);
});

test("experiment: too little data is unsure, full data is sure", () => {
  const { pick: p, test: text } = EXPERIMENTS.few;
  assert.equal(verdict(classify(train(pick(p)), text).spamChance), "unsure");
  assert.equal(verdict(classify(train(STARTER), text).spamChance), "spam");
});

test("experiment: unbalanced data calls a normal message spam", () => {
  const { pick: p, test: text } = EXPERIMENTS.unbalanced;
  assert.equal(verdict(classify(train(pick(p)), text).spamChance), "spam");
  assert.equal(verdict(classify(train(STARTER), text).spamChance), "normal");
});

test("experiment: misspelt words get past, until one example is added", () => {
  const { test: text } = EXPERIMENTS.trick;
  const before = classify(train(STARTER), text);
  assert.ok(before.words.every((w) => !w.known));
  assert.equal(verdict(before.spamChance), "unsure");
  const after = train([...STARTER, { text, spam: true }]);
  assert.equal(verdict(classify(after, "W0N RM1000 PR1ZE, CL41M N0W").spamChance), "spam");
});

test("experiment: an innocent message with a spammy word is not sure", () => {
  const result = classify(train(STARTER), EXPERIMENTS.both.test);
  assert.equal(verdict(result.spamChance), "unsure");
  assert.ok(result.words.find((w) => w.word === "free").weight > 0);
});

test("top words, training checks and tidying", () => {
  const top = topWords(train(STARTER));
  assert.ok(top.spam.some((w) => w.word === LINK));
  assert.ok(top.normal.some((w) => w.word === "sekolah"));
  assert.equal(trainingCheck([{ text: "a", spam: true }]).problem, "need_normal");
  assert.equal(trainingCheck([]).problem, "need_spam");
  const check = trainingCheck(pick(EXPERIMENTS.unbalanced.pick));
  assert.equal(check.ok, true);
  assert.equal(check.unbalanced, true);
  assert.equal(check.few, true);
  assert.equal(cleanMessage("  hi \n there "), "hi there");
  assert.equal(cleanMessage("x".repeat(999)).length, MAX_TEXT);
});
