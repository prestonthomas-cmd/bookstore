// Pure reward rules. Money is in whole cents. Everything is recalculated from
// the list of books, so editing or removing a book always gives a correct total.
(function (root) {
  "use strict";

  const MONTHLY_CAP = 5000;
  const CENTS_PER_PAGE = 3; // $3 per 100 pages
  const STEP = 0.25; // each further book in a month is worth 25% more
  const OWNED_BONUS = 200;
  const BOOK_POINTS = 100;
  const STREAK_POINTS = 50; // first book of a month that continues a streak

  const LEVELS = [
    { points: 0, name: "Browser" },
    { points: 100, name: "Page Turner", decor: "fern", decorName: "Potted fern" },
    { points: 300, name: "Regular", decor: "candle", decorName: "Candle" },
    { points: 600, name: "Bookworm", decor: "teacup", decorName: "Cup of tea" },
    { points: 1000, name: "Night Reader", decor: "lamp", decorName: "Reading lamp" },
    { points: 1500, name: "Collector", decor: "clock", decorName: "Mantel clock" },
    { points: 2200, name: "Curator", decor: "globe", decorName: "Globe" },
    { points: 3000, name: "Librarian", decor: "bookend", decorName: "Brass bookend" },
    { points: 4000, name: "Scholar", decor: "ship", decorName: "Model ship" },
    { points: 5500, name: "Keeper of the Shelves", decor: "cat", decorName: "Sleeping cat" },
  ];

  const BADGES = [
    { id: "books-1", name: "First Chapter", kind: "books", goal: 1, how: "Finish your first book" },
    { id: "books-10", name: "Ten Down", kind: "books", goal: 10, how: "Finish 10 books" },
    { id: "books-25", name: "Full Shelf", kind: "books", goal: 25, how: "Finish 25 books" },
    { id: "books-50", name: "Private Library", kind: "books", goal: 50, how: "Finish 50 books" },
    { id: "streak-2", name: "Back Again", kind: "streak", goal: 2, how: "Finish a book 2 months in a row" },
    { id: "streak-3", name: "Good Habit", kind: "streak", goal: 3, how: "Finish a book 3 months in a row" },
    { id: "streak-6", name: "Half a Year", kind: "streak", goal: 6, how: "Finish a book 6 months in a row" },
    { id: "streak-12", name: "Year of Reading", kind: "streak", goal: 12, how: "Finish a book 12 months in a row" },
  ];

  const monthOf = (date) => date.slice(0, 7);
  const monthIndex = (month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

  function levelFor(points) {
    let i = 0;
    while (i + 1 < LEVELS.length && points >= LEVELS[i + 1].points) i++;
    return i;
  }

  // nth is 0 for the first book finished in a month.
  function fullPayout(pages, owned, nth) {
    return Math.round(pages * CENTS_PER_PAGE * (1 + STEP * nth)) + (owned ? OWNED_BONUS : 0);
  }

  function summarize(books, purchases, today) {
    const sorted = [...books].sort(
      (a, b) => a.finished.localeCompare(b.finished) || a.added - b.added
    );
    const months = new Map(); // month -> { count, unlocked, streak }
    let points = 0;
    let unlocked = 0;
    let bestStreak = 0;
    let previous = null;

    const entries = sorted.map((book) => {
      const key = monthOf(book.finished);
      let month = months.get(key);
      let earned = BOOK_POINTS;
      if (!month) {
        const continues = previous && monthIndex(key) - monthIndex(previous) === 1;
        month = { count: 0, unlocked: 0, streak: continues ? months.get(previous).streak + 1 : 1 };
        months.set(key, month);
        bestStreak = Math.max(bestStreak, month.streak);
        previous = key;
        if (continues) earned += STREAK_POINTS;
      }
      const room = MONTHLY_CAP - month.unlocked;
      const payout = Math.min(room, fullPayout(book.pages, book.owned, month.count));
      if (room === 0) earned *= 2;
      const levelBefore = levelFor(points);
      month.count++;
      month.unlocked += payout;
      unlocked += payout;
      points += earned;
      return { book, payout, points: earned, levelBefore, levelAfter: levelFor(points) };
    });

    const thisMonth = months.get(monthOf(today)) || { count: 0, unlocked: 0 };
    // A streak stays alive until a whole month passes without a book.
    const alive = previous && monthIndex(monthOf(today)) - monthIndex(previous) <= 1;
    const spent = purchases.reduce((sum, p) => sum + p.cents, 0);

    return {
      entries,
      unlocked,
      spent,
      balance: unlocked - spent,
      points,
      level: levelFor(points),
      streak: alive ? months.get(previous).streak : 0,
      month: { count: thisMonth.count, unlocked: thisMonth.unlocked },
      badges: BADGES.filter((b) => (b.kind === "books" ? sorted.length : bestStreak) >= b.goal).map((b) => b.id),
    };
  }

  const dollars = (cents) =>
    (cents < 0 ? "-$" : "$") + (Math.abs(cents) / 100).toFixed(2);

  // Accepts "14", "14.5", "$14.50". Returns cents, or null when it isn't a positive amount.
  function parseDollars(text) {
    const match = /^\$?\s*(\d{1,6})?(?:\.(\d{1,2}))?$/.exec(String(text).trim().replace(/,/g, ""));
    if (!match) return null;
    const cents = Number(match[1] || 0) * 100 + Number((match[2] || "").padEnd(2, "0"));
    return cents > 0 ? cents : null;
  }

  function toCsv(entries) {
    const cell = (value) => {
      const text = String(value);
      return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    };
    const rows = [["Title", "Finished", "Pages", "Already owned", "Unlocked ($)", "Note"]];
    for (const { book, payout } of entries) {
      rows.push([
        book.title, book.finished, book.pages, book.owned ? "Yes" : "No",
        (payout / 100).toFixed(2), book.note,
      ]);
    }
    return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
  }

  function isDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return !isNaN(date) && date.toISOString().slice(0, 10) === value;
  }

  // Checks saved data or a backup file. Throws if anything in it is unusable.
  function parseState(data) {
    if (!data || !Array.isArray(data.books) || !Array.isArray(data.purchases)) {
      throw new Error("Not a Bookstore backup");
    }
    const ids = new Set();
    const checkId = (id) => {
      if (typeof id !== "string" || !id || ids.has(id)) throw new Error("Bad id");
      ids.add(id);
      return id;
    };
    return {
      version: 1,
      books: data.books.map((b) => {
        if (
          !b || typeof b.title !== "string" || !b.title.trim() || !isDate(b.finished) ||
          !Number.isInteger(b.pages) || b.pages < 1 || b.pages > 9999 || !Number.isFinite(b.added)
        ) throw new Error("Bad book");
        return {
          id: checkId(b.id), title: b.title, pages: b.pages, owned: b.owned === true,
          note: typeof b.note === "string" ? b.note : "", finished: b.finished, added: b.added,
        };
      }),
      purchases: data.purchases.map((p) => {
        if (!p || !Number.isInteger(p.cents) || p.cents < 1 || !isDate(p.date)) throw new Error("Bad purchase");
        return { id: checkId(p.id), cents: p.cents, date: p.date };
      }),
    };
  }

  const Rules = { MONTHLY_CAP, LEVELS, BADGES, summarize, dollars, parseDollars, toCsv, isDate, parseState };
  if (typeof module !== "undefined") module.exports = Rules;
  else root.Rules = Rules;
})(this);
