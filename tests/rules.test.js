const test = require("node:test");
const assert = require("node:assert");
const Rules = require("../js/rules.js");

let n = 0;
const book = (finished, extra = {}) => ({
  id: "b" + ++n, title: "Book " + n, pages: 300, owned: true, note: "", finished, added: n, ...extra,
});
const sum = (books, purchases = [], today = "2027-01-31") => Rules.summarize(books, purchases, today);
const payouts = (s) => s.entries.map((e) => e.payout);

test("payouts escalate within a month and stop at $50", () => {
  const s = sum([1, 2, 3, 4, 5].map((d) => book("2027-01-0" + d)));
  assert.deepStrictEqual(payouts(s), [1100, 1325, 1550, 1025, 0]);
  assert.strictEqual(s.month.unlocked, 5000);
});

test("one huge book can't pass the cap", () => {
  assert.strictEqual(sum([book("2027-01-01", { pages: 9999 })]).unlocked, 5000);
});

test("books you didn't own miss only the $2 bonus", () => {
  assert.deepStrictEqual(payouts(sum([book("2027-01-01", { owned: false })])), [900]);
});

test("multiplier and cap reset each month, and unspent money rolls over", () => {
  const s = sum([book("2026-12-31"), book("2027-01-01")], [{ id: "p", cents: 1500, date: "2027-01-02" }]);
  assert.deepStrictEqual(payouts(s), [1100, 1100]);
  assert.strictEqual(s.balance, 700);
  assert.strictEqual(s.month.unlocked, 1100);
});

test("order of entry doesn't matter, only finish date", () => {
  const a = book("2027-01-01", { pages: 100 });
  const b = book("2027-01-09", { pages: 500 });
  assert.deepStrictEqual(sum([b, a]), sum([a, b]));
});

test("streaks cross the new year, survive the current month, then lapse", () => {
  const books = [book("2026-11-05"), book("2026-12-05"), book("2027-01-05")];
  assert.strictEqual(sum(books, [], "2027-01-31").streak, 3);
  assert.strictEqual(sum(books, [], "2027-02-28").streak, 3);
  const lapsed = sum(books, [], "2027-03-01");
  assert.strictEqual(lapsed.streak, 0);
  assert.ok(lapsed.badges.includes("streak-3"));
});

test("points: 100 a book, 50 for keeping a streak, double past the cap", () => {
  const big = { pages: 9999 };
  const s = sum([book("2026-12-01"), book("2027-01-01", big), book("2027-01-02")]);
  assert.deepStrictEqual(s.entries.map((e) => e.points), [100, 150, 200]);
});

test("parses dollar amounts exactly", () => {
  assert.strictEqual(Rules.parseDollars("$19.99"), 1999);
  assert.strictEqual(Rules.parseDollars("14.5"), 1450);
  assert.strictEqual(Rules.parseDollars(".75"), 75);
  for (const bad of ["", "0", "-5", "abc", "1.234", "."]) assert.strictEqual(Rules.parseDollars(bad), null);
});

test("CSV quotes commas, quotes and line breaks", () => {
  const csv = Rules.toCsv(sum([book("2027-01-01", { title: 'Eats, "Shoots"', note: "a\nb" })]).entries);
  assert.strictEqual(
    csv,
    'Title,Finished,Pages,Already owned,Unlocked ($),Note\r\n"Eats, ""Shoots""",2027-01-01,300,Yes,11.00,"a\nb"\r\n'
  );
});

test("a backup survives a round trip and bad files are refused", () => {
  const state = { version: 1, books: [book("2027-01-01")], purchases: [{ id: "p", cents: 500, date: "2027-01-02" }] };
  assert.deepStrictEqual(Rules.parseState(JSON.parse(JSON.stringify(state))), state);
  for (const bad of [null, {}, { books: [{}], purchases: [] }, { books: [book("2027-02-31")], purchases: [] }]) {
    assert.throws(() => Rules.parseState(bad));
  }
});
