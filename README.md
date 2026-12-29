# Bookstore

Finish books to unlock a budget for new ones.

**Live app: https://prestonthomas-cmd.github.io/bookstore/**

## How it works

- **Reading now.** Keep up to two books in progress, each showing the money waiting when you finish. Finish one or set it aside to make room.
- **I read today.** One tap on days you read. The goal is 4 days a week, and it earns points, not money.
- **Next up.** A single slot for the book you're saving for.
- **Unlock money.** Each finished book unlocks $3 per 100 pages, plus $2 if you already owned it. The page amount grows 25% with each further book you finish in the same month.
- **$50 a month at most.** Unspent money rolls over. Record what you spend and it comes off your balance.
- **Levels and decorations.** Books earn points, and each new level adds a decoration to your shelf. Keeping a monthly streak earns extra points, and books past the $50 limit earn double.
- **Badges.** For finishing 1, 10, 25 and 50 books, and for 2, 3, 6 and 12 months in a row.
- **Export.** "Export my books" downloads your list as a CSV for any spreadsheet app.

Your books are saved in your browser (localStorage) and never sent anywhere. Use "Download backup" and "Restore backup" to keep a copy or move to another device.

## Development

A static site with no build step or dependencies.

```bash
npm start        # serves at http://localhost:8000
npm test         # runs the unit tests
```

- `js/rules.js`: payouts, levels, badges, CSV and backup checks. Change reward amounts here.
- `js/decor.js`: shelf decoration drawings
- `js/app.js`: storage, forms and rendering
- `tests/rules.test.js`: unit tests for the rules

## Deployment

Pushing to `main` runs the tests and deploys to GitHub Pages. In the repository's Settings > Pages, set the source to "GitHub Actions" once before the first deploy.

The Literata font is bundled under the SIL Open Font License (`fonts/LICENSE`).
