// Spam filter maths: a Naive Bayes text classifier, the same idea early email spam filters used.
// Pure functions (no browser APIs), so they can be tested with node:
//     node --test "tests/js/*.test.mjs"
//
// How it learns: for every word, count how many spam messages and how many normal
// messages contain it. A word seen mostly in spam ("tahniah", "klik", a link) pushes a new
// message towards spam; a word seen mostly in normal messages pushes it the other way.
// A word it has never seen counts for nothing, which is why spammers misspell words.

export const LINK = "🔗link"; // every web address becomes this one "word"
export const GOOD_EXAMPLES = 5; // advise at least this many messages of each kind
export const MAX_TEXT = 300;    // characters in one message
export const MAX_MESSAGES = 60; // in the whole dataset (keeps the page light)

/** "Klik http://x.xyz SEKARANG!!" -> ["klik", "🔗link", "sekarang"] (each word once). */
export function words(text) {
  const found = String(text).toLowerCase().match(/https?:\/\/\S+|www\.\S+|[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(found.map((w) => (/^(https?:\/\/|www\.)/.test(w) ? LINK : w)))];
}

/**
 * Learn from examples [{text, spam: true|false}].
 * Returns the model: how many messages of each kind, and per word how many of each contain it.
 */
export function train(examples) {
  const model = { spam: 0, normal: 0, counts: new Map() }; // counts: word -> {spam, normal}
  for (const { text, spam } of examples) {
    model[spam ? "spam" : "normal"]++;
    for (const w of words(text)) {
      const c = model.counts.get(w) ?? { spam: 0, normal: 0 };
      c[spam ? "spam" : "normal"]++;
      model.counts.set(w, c);
    }
  }
  return model;
}

/** Can we train? Needs at least one message of each kind; `few` warns about too little data. */
export function trainingCheck(examples) {
  const spam = examples.filter((e) => e.spam).length;
  const normal = examples.length - spam;
  if (!spam || !normal) return { ok: false, problem: spam ? "need_normal" : "need_spam", spam, normal };
  return { ok: true, few: spam < GOOD_EXAMPLES || normal < GOOD_EXAMPLES, unbalanced: Math.max(spam, normal) >= 3 * Math.min(spam, normal), spam, normal };
}

/**
 * How strongly one word points to spam: log( P(word | spam) / P(word | normal) ).
 * Positive = spam-like, negative = normal-like, 0 = never seen.
 * The +1 / +2 ("Laplace smoothing") stops a word seen only once from counting as certain.
 */
export function wordWeight(model, word) {
  const c = model.counts.get(word);
  if (!c) return 0;
  const pSpam = (c.spam + 1) / (model.spam + 2);
  const pNormal = (c.normal + 1) / (model.normal + 2);
  return Math.log(pSpam / pNormal);
}

/**
 * Classify a message. Returns {spamChance (0–1), prior, words: [{word, weight, known}]}.
 * Start from how common spam is in the training data (the prior), then add each word's weight.
 */
export function classify(model, text) {
  const prior = Math.log((model.spam + 1) / (model.normal + 1));
  const list = words(text).map((word) => ({ word, weight: wordWeight(model, word), known: model.counts.has(word) }));
  const score = prior + list.reduce((sum, w) => sum + w.weight, 0);
  return { spamChance: 1 / (1 + Math.exp(-score)), prior, words: list };
}

/** The words the model trusts most for each side (seen in at least 2 messages). */
export function topWords(model, n = 6) {
  const all = [...model.counts.entries()]
    .filter(([, c]) => c.spam + c.normal >= 2)
    .map(([word, c]) => ({ word, weight: wordWeight(model, word), ...c }));
  return {
    spam: all.filter((w) => w.weight > 0).sort((a, b) => b.weight - a.weight).slice(0, n),
    normal: all.filter((w) => w.weight < 0).sort((a, b) => a.weight - b.weight).slice(0, n),
  };
}

/** "Spam", "Not sure" or "Not spam", from the spam chance. */
export function verdict(spamChance) {
  if (spamChance >= 0.7) return "spam";
  if (spamChance <= 0.3) return "normal";
  return "unsure";
}

/** Tidy a typed message: one line, trimmed, not too long. Empty if nothing useful. */
export function cleanMessage(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
}

// ---------- Starter data ----------
// Made-up messages in the style Malaysian students really get. The links are fake (.xyz).
export const STARTER = [
  // Spam
  { spam: true, text: "Your parcel is on hold. Pay RM2.50 delivery fee now: http://parcel-track.xyz/my" },
  { spam: true, text: "Tahniah! Anda menang RM5000. Klik link untuk tuntut hadiah: http://hadiah-raya.xyz" },
  { spam: true, text: "URGENT: Your bank account will be blocked today. Send your TAC number to verify now" },
  { spam: true, text: "LHDN: Anda layak bayaran balik cukai RM850. Isi maklumat bank di http://cukai-balik.xyz" },
  { spam: true, text: "Part time job! Earn RM300 a day from home, just like videos. WhatsApp now" },
  { spam: true, text: "Kerja sambilan, gaji RM250 sehari. Tiada pengalaman diperlukan. Daftar segera!" },
  { spam: true, text: "Congratulations! You won a free iPhone. Claim your prize now before midnight" },
  { spam: true, text: "Akaun bank anda telah dibekukan. Berikan nombor TAC kepada pegawai kami segera" },
  { spam: true, text: "Limited offer!!! Free gift for the first 100 customers. Click now http://free-gift.xyz" },
  { spam: true, text: "Pinjaman segera tanpa dokumen. Lulus dalam 1 jam. Hubungi kami sekarang" },
  { spam: true, text: "This is the police. You are involved in a money laundering case. Transfer your savings now" },
  { spam: true, text: "Your video account is suspended. Update your card details: http://billing-update.xyz" },
  { spam: true, text: "Menang besar! Main sekarang dan dapat bonus percuma 100%. Klik http://menang-besar.xyz" },
  { spam: true, text: "You have been selected for a cash reward. Reply YES to claim your prize now" },
  { spam: true, text: "Pakej percutian murah RM999 sahaja! Tempat terhad, bayar deposit segera" },
  { spam: true, text: "Final warning: your phone number will be cut today. Press 1 to talk to an officer now" },
  // Not spam
  { spam: false, text: "Class tomorrow starts at 8am, please bring your science textbook" },
  { spam: false, text: "Mak, saya balik lewat hari ini sebab ada latihan bola" },
  { spam: false, text: "Can you send me the notes for chapter 5?" },
  { spam: false, text: "Jangan lupa hantar kerja rumah matematik esok" },
  { spam: false, text: "Your order from the school bookshop is ready for pickup at the counter" },
  { spam: false, text: "Mesyuarat PIBG pada hari Sabtu jam 9 pagi di dewan sekolah" },
  { spam: false, text: "Happy birthday! See you at dinner tonight" },
  { spam: false, text: "Cikgu, boleh saya tanya soalan fizik tentang bandul?" },
  { spam: false, text: "The library will be closed on Friday for cleaning" },
  { spam: false, text: "Ayah, tolong ambil saya di sekolah pukul 2 petang" },
  { spam: false, text: "Thanks for helping me with the project today" },
  { spam: false, text: "Kelas tambahan Kimia dibatalkan minggu ini" },
  { spam: false, text: "Your exam results are on the school website. Log in with your student ID" },
  { spam: false, text: "Jom makan nasi lemak lepas sekolah?" },
  { spam: false, text: "Reminder: sports day is next Wednesday, wear your house colour shirt" },
  { spam: false, text: "Terima kasih atas hadiah hari jadi, saya suka sangat!" },
];

/**
 * Ready-made experiments. Each picks some of the starter messages (by index) and a test
 * message that shows one idea about machine learning.
 */
export const EXPERIMENTS = {
  few: { pick: [0, 1, 16, 17], test: "Akaun anda disekat. Hantar nombor TAC sekarang" },
  unbalanced: { pick: [...Array(16).keys(), 16, 17], test: "Jom pergi perpustakaan petang esok" },
  trick: { pick: [...Array(32).keys()], test: "C0NGRATS!! U W0N PR1ZE. CL41M N0W" },
  both: { pick: [...Array(32).keys()], test: "Free extra class for SPM students this Saturday" },
};
