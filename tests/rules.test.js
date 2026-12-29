const test = require("node:test");
const assert = require("node:assert");
const Rules = require("../js/rules.js");

let n = 0;
const book = (finished, extra = {}) => ({
  id: "b" + ++n, title: "Book " + n, pages: 300, owned: true, note: "", finished, added: n, ...extra,
});
const sum = (books, purchases = [], today = "2027-01-31", days = []) =>
  Rules.summarize({ ...Rules.emptyState(), books, purchases, days }, today);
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

test("weeks run Monday to Sunday, across the new year", () => {
  const week = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  for (const day of week) assert.deepStrictEqual(Rules.weekOf(day), week);
  assert.strictEqual(Rules.weekOf("2027-01-04")[0], "2027-01-04");
});

test("reading days earn 5 points, and the 4th in a week earns 15 more, once", () => {
  const days = (...list) => sum([], [], "2027-01-10", list.map((d) => "2027-01-0" + d)).points;
  assert.strictEqual(days(4, 5, 6), 15);
  assert.strictEqual(days(4, 5, 6, 7), 35);
  assert.strictEqual(days(4, 5, 6, 7, 8), 40);
  assert.strictEqual(days(1, 2, 3, 4), 20); // split over two weeks
});

test("reading days never unlock money", () => {
  assert.strictEqual(sum([], [], "2027-01-10", ["2027-01-04", "2027-01-05"]).unlocked, 0);
});

test("a decoration sits where it was earned", () => {
  const days = ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-18", "2027-01-19", "2027-01-20", "2027-01-21"];
  const s = sum([book("2027-01-25")], [], "2027-01-31", days); // 105 points before the book
  assert.deepStrictEqual(s.shelf.map((x) => x.level || "book"), [1, "book"]);
});

test("a backup survives a round trip and bad files are refused", () => {
  const state = {
    version: 2, books: [book("2027-01-01")], purchases: [{ id: "p", cents: 500, date: "2027-01-02" }],
    reading: [{ id: "r", title: "Dune", pages: 600, owned: false, started: "2027-01-03" }],
    next: { title: "Emma", cents: 1299 }, days: ["2027-01-03", "2027-01-04"],
  };
  assert.deepStrictEqual(Rules.parseState(JSON.parse(JSON.stringify(state))), state);
  const empty = { books: [], purchases: [] };
  for (const bad of [
    null, {}, { books: [{}], purchases: [] }, { books: [book("2027-02-31")], purchases: [] },
    { ...empty, days: ["soon"] }, { ...empty, reading: [{ id: "r", title: "Dune" }] }, { ...empty, next: { title: "", cents: 1 } },
    { ...empty, next: { title: "Emma", cents: -1 } },
  ]) assert.throws(() => Rules.parseState(bad));
});

test("data saved by the first version still loads", () => {
  const old = { version: 1, books: [book("2027-01-01")], purchases: [] };
  assert.deepStrictEqual(Rules.parseState(old), { ...Rules.emptyState(), books: old.books });
});
