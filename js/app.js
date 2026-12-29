"use strict";

const KEY = "bookstore";
const $ = (id) => document.getElementById(id);
const SPINES = ["#8c3b32", "#2f5d62", "#8a6220", "#4a5a3a", "#3d4a6b", "#7a4a63", "#a65b34", "#e0d2b2"];

let state = { version: 1, books: [], purchases: [] };
let editingId = null;
let lastAddedId = null;

/* ---------- Storage ---------- */

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    state = raw ? Rules.parseState(JSON.parse(raw)) : { version: 1, books: [], purchases: [] };
  } catch (error) {
    // Keep the unreadable copy so a later save can't destroy it.
    try { if (raw) localStorage.setItem(KEY + "-unreadable", raw); } catch {}
    showAlert("Your saved books couldn't be read. If you have a backup, restore it below.");
  }
}

// Saves the new state first and only then uses it, so the screen never shows unsaved data.
function commit(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    showAlert("That change couldn't be saved. Your browser may be blocking storage or out of space.");
    return false;
  }
  state = next;
  $("alert").hidden = true;
  render();
  return true;
}

function showAlert(text) {
  $("alert").textContent = text;
  $("alert").hidden = false;
}

/* ---------- Helpers ---------- */

function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const summary = (books = state.books) => Rules.summarize(books, state.purchases, today());
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const showDate = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function hash(text) {
  let h = 7;
  for (const c of text) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h;
}

function spineColor(book) {
  return SPINES[hash(book.id) % SPINES.length];
}

function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = el("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function confirmAction(title, text, action, onConfirm) {
  $("confirm-title").textContent = title;
  $("confirm-text").textContent = text;
  $("confirm-ok").textContent = action;
  $("confirm-ok").onclick = () => {
    $("confirm-dialog").close();
    onConfirm();
  };
  $("confirm-dialog").showModal();
}

/* ---------- Rendering ---------- */

function render() {
  const s = summary();
  $("balance").textContent = Rules.dollars(s.balance);
  $("month-line").textContent =
    s.month.unlocked >= Rules.MONTHLY_CAP
      ? "You've unlocked all $50 this month. More books earn double points."
      : `${Rules.dollars(s.month.unlocked)} of $50 unlocked this month`;
  $("total-unlocked").textContent = Rules.dollars(s.unlocked);
  $("total-spent").textContent = Rules.dollars(s.spent);
  $("total-left").textContent = Rules.dollars(s.balance);

  renderShelf(s);
  renderRecord(s);
  renderPurchases();
}

function renderShelf(s) {
  const shelf = $("shelf");
  shelf.replaceChildren();
  $("shelf-empty").hidden = s.entries.length > 0;
  $("export-csv").hidden = s.entries.length === 0;
  for (const { book, payout, levelBefore, levelAfter } of s.entries) {
    const item = el("li");
    const spine = el("button", "spine");
    spine.type = "button";
    const color = spineColor(book);
    spine.style.setProperty("--spine", color);
    if (color === "#e0d2b2") spine.classList.add("light");
    const width = Math.round(Math.min(74, Math.max(30, 18 + book.pages / 14)));
    spine.style.width = width + "px";
    if (width >= 42) spine.classList.add("wide"); // room for a two-line title
    spine.style.height = 136 + (hash(book.title) % 5) * 9 + "px";
    if (book.id === lastAddedId) spine.classList.add("arriving");
    spine.title = book.title;
    spine.setAttribute("aria-label", `${book.title}, finished ${showDate(book.finished)}, unlocked ${Rules.dollars(payout)}. Edit`);
    spine.append(el("span", "", book.title));
    spine.addEventListener("click", () => openBook(book));
    item.append(spine);
    shelf.append(item);

    for (let level = levelBefore + 1; level <= levelAfter; level++) {
      const { decor, decorName } = Rules.LEVELS[level];
      const piece = el("li", "decor");
      piece.title = decorName;
      piece.append(decorSvg(decor), el("span", "sr-only", decorName));
      shelf.append(piece);
    }
  }
  lastAddedId = null;
}

function renderRecord(s) {
  const level = Rules.LEVELS[s.level];
  const next = Rules.LEVELS[s.level + 1];
  $("level-name").textContent = `Level ${s.level + 1}: ${level.name}`;
  $("level-progress").max = next ? next.points - level.points : 1;
  $("level-progress").value = next ? s.points - level.points : 1;
  $("level-next").textContent = next
    ? `${next.points - s.points} points to level ${s.level + 2}, which adds a ${next.decorName.toLowerCase()} to your shelf.`
    : `You've reached the top level with ${s.points} points.`;
  $("streak-line").textContent =
    s.streak > 1 ? `${s.streak} months in a row with a finished book.`
    : s.streak === 1 ? "Your streak is at 1 month. Finish a book every month to keep it going."
    : "Finish a book this month to start a streak.";

  $("badges").replaceChildren(...Rules.BADGES.map((badge) => {
    const earned = s.badges.includes(badge.id);
    const item = el("li", earned ? "badge earned-badge" : "badge");
    const seal = el("span", "seal", badge.goal);
    seal.setAttribute("aria-hidden", "true");
    const words = el("div");
    words.append(el("strong", "", badge.name), el("span", "", earned ? "Earned" : badge.how));
    item.append(seal, words);
    return item;
  }));
}

function renderPurchases() {
  $("purchases-empty").hidden = state.purchases.length > 0;
  $("purchases").replaceChildren(...[...state.purchases].reverse().map((purchase) => {
    const item = el("li");
    const remove = el("button", "text-button", "Remove");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${Rules.dollars(purchase.cents)} purchase from ${showDate(purchase.date)}`);
    remove.addEventListener("click", () =>
      confirmAction("Remove this purchase?", `${Rules.dollars(purchase.cents)} goes back into your book money.`, "Remove purchase", () =>
        commit({ ...state, purchases: state.purchases.filter((p) => p.id !== purchase.id) })
      )
    );
    item.append(el("span", "", showDate(purchase.date)), el("span", "amount", Rules.dollars(purchase.cents)), remove);
    return item;
  }));
}

/* ---------- Adding and editing books ---------- */

function openBook(book) {
  editingId = book ? book.id : null;
  $("book-dialog-title").textContent = book ? "Edit book" : "I finished a book";
  $("book-save").textContent = book ? "Save changes" : "Add to shelf";
  $("book-remove").hidden = !book;
  $("book-title").value = book ? book.title : "";
  $("book-pages").value = book ? book.pages : "";
  $("book-date").value = book ? book.finished : today();
  $("book-date").max = today();
  $("book-owned").checked = book ? book.owned : true;
  $("book-note").value = book ? book.note : "";
  $("book-error").textContent = "";
  updatePreview();
  $("book-dialog").showModal();
}

function readPages() {
  const text = $("book-pages").value.trim();
  const pages = /^\d{1,4}$/.test(text) ? Number(text) : 0;
  return pages > 0 ? pages : null;
}

function draftBook() {
  const old = state.books.find((b) => b.id === editingId);
  return {
    id: old ? old.id : newId(),
    title: $("book-title").value.trim(),
    pages: readPages(),
    owned: $("book-owned").checked,
    note: $("book-note").value.trim(),
    finished: $("book-date").value,
    added: old ? old.added : Date.now(),
  };
}

const withBook = (book) => [...state.books.filter((b) => b.id !== book.id), book];

function updatePreview() {
  const book = draftBook();
  let text = "";
  if (book.pages && Rules.isDate(book.finished)) {
    const after = summary(withBook(book));
    const change = after.unlocked - summary().unlocked;
    if (editingId) text = `This book unlocks ${Rules.dollars(after.entries.find((e) => e.book.id === book.id).payout)}.`;
    else if (change > 0) text = `This unlocks ${Rules.dollars(change)}.`;
    else text = "That month's $50 is already unlocked, so this earns double points.";
  }
  $("book-preview").textContent = text;
}

function fail(errorId, fieldId, message) {
  $(errorId).textContent = message;
  $(fieldId).focus();
}

$("book-form").addEventListener("input", updatePreview);
$("book-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const book = draftBook();
  if (!book.title) return fail("book-error", "book-title", "Enter the book's title.");
  if (!book.pages) return fail("book-error", "book-pages", "Enter the number of pages, from 1 to 9999.");
  if (!Rules.isDate(book.finished)) return fail("book-error", "book-date", "Enter the date you finished it.");
  if (book.finished > today()) return fail("book-error", "book-date", "The finish date can't be in the future.");

  const adding = !editingId;
  const before = summary();
  if (adding) lastAddedId = book.id;
  $("book-dialog").close();
  if (commit({ ...state, books: withBook(book) }) && adding) celebrate(book, before, summary());
});

$("book-remove").addEventListener("click", () => {
  const book = state.books.find((b) => b.id === editingId);
  const books = state.books.filter((b) => b.id !== book.id);
  const lost = summary().unlocked - summary(books).unlocked;
  $("book-dialog").close();
  confirmAction(
    `Remove ${book.title}?`,
    lost > 0 ? `This takes back the ${Rules.dollars(lost)} it unlocked.` : "This won't change your book money.",
    "Remove book",
    () => commit({ ...state, books })
  );
});

function celebrate(book, before, after) {
  const change = after.unlocked - before.unlocked;
  const points = after.points - before.points;
  $("unlock-cover").style.setProperty("--spine", spineColor(book));
  $("unlock-page").textContent = change > 0 ? Rules.dollars(change) : `+${points}`;
  $("unlock-title").textContent = change > 0 ? `${Rules.dollars(change)} unlocked` : `${points} points earned`;
  $("unlock-text").textContent =
    `You finished ${book.title}. ` +
    (change > 0 ? `You have ${Rules.dollars(after.balance)} to spend on books.` : "That month's $50 was already unlocked, so you earned double points.");

  const earned = [];
  for (let level = before.level + 1; level <= after.level; level++) {
    const { name, decor, decorName } = Rules.LEVELS[level];
    const item = el("li");
    item.append(decorSvg(decor), el("span", "", `Level ${level + 1}: ${name}. ${decorName} added to your shelf.`));
    earned.push(item);
  }
  for (const badge of Rules.BADGES) {
    if (!after.badges.includes(badge.id) || before.badges.includes(badge.id)) continue;
    const item = el("li");
    item.append(el("span", "seal", badge.goal), el("span", "", `New badge: ${badge.name}`));
    earned.push(item);
  }
  $("unlock-earned").replaceChildren(...earned);
  $("unlock-dialog").showModal();
}

/* ---------- Purchases ---------- */

$("add-purchase").addEventListener("click", () => {
  const { balance } = summary();
  $("purchase-available").textContent =
    balance > 0 ? `You have ${Rules.dollars(balance)} to spend.` : "You have nothing to spend yet. Finish a book to unlock some.";
  $("purchase-amount").value = "";
  $("purchase-error").textContent = "";
  $("purchase-dialog").showModal();
});

$("purchase-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const cents = Rules.parseDollars($("purchase-amount").value);
  const { balance } = summary();
  if (!cents) return fail("purchase-error", "purchase-amount", "Enter an amount, such as 14.99.");
  if (cents > balance) {
    return fail("purchase-error", "purchase-amount", `That's ${Rules.dollars(cents - Math.max(0, balance))} more than you've unlocked.`);
  }
  $("purchase-dialog").close();
  commit({ ...state, purchases: [...state.purchases, { id: newId(), cents, date: today() }] });
});

/* ---------- Export, backup and restore ---------- */

$("export-csv").addEventListener("click", () =>
  // The leading mark tells Excel the file is UTF-8, so accented titles display correctly.
  download(`my-books-${today()}.csv`, "text/csv;charset=utf-8", "\ufeff" + Rules.toCsv(summary().entries))
);
$("backup").addEventListener("click", () =>
  download(`bookstore-backup-${today()}.json`, "application/json", JSON.stringify(state, null, 2))
);
$("restore").addEventListener("click", () => $("restore-file").click());
$("restore-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  let restored;
  try {
    restored = Rules.parseState(JSON.parse(await file.text()));
  } catch {
    showAlert("That file isn't a Bookstore backup, so nothing was changed.");
    $("alert").scrollIntoView({ block: "center" });
    return;
  }
  confirmAction(
    "Restore this backup?",
    `It has ${plural(restored.books.length, "book")} and ${plural(restored.purchases.length, "purchase")}. It replaces the ${plural(state.books.length, "book")} saved here now.`,
    "Restore backup",
    () => commit(restored)
  );
});

/* ---------- Start ---------- */

$("add-book").addEventListener("click", () => openBook(null));
for (const button of document.querySelectorAll("[data-close]")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}
window.addEventListener("storage", (event) => {
  if (event.key === KEY) { load(); render(); }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) render(); // the month may have changed since the page was opened
});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

load();
render();
