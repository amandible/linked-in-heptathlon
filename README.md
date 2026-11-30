# LinkedIn Octathlon

Adds up the times for LinkedIn's eight daily puzzles (Sumbreak, Wend, Patches, Zip,
Mini Sudoku, Tango, Queens, Crossclimb) into one daily "octathlon" score, with a leaderboard
for friends. (It began as a heptathlon, before Sumbreak; the repo and site address keep the
old name.)

## How it works

1. Each person has their own bookmarklet (Firefox) or Chrome extension, containing a private
   key that identifies them.
2. Clicked on any linkedin.com page while logged in, it fetches each game page
   (the same as opening them) and reads today's edition and solve time from each.
3. It then opens the octathlon site with those times in the URL fragment; the site
   saves them to the database (Neon Postgres) through a small API on Vercel, and shows
   the leaderboard.

Nobody's LinkedIn credentials ever leave their own browser.

Run the bookmarklet after finishing the day's games: in-progress games aren't detected.
Running it again later is harmless; a re-submitted game replaces its earlier time.

**Browser support:** the bookmarklet works in Firefox. Chrome (and likely other Chromium
browsers) applies LinkedIn's Content Security Policy to bookmarklets, which blocks them on
linkedin.com, so Chrome users get a small extension instead: a toolbar button that runs the
same code. It's installed unpacked (Developer mode → Load unpacked), with only the
`activeTab` and `scripting` permissions. iPhone Safari may run the bookmarklet but hasn't been
tested yet; `add-player` writes setup steps for it.

## Scoring

- A day's octathlon total is the sum of every game's time. Playing them all is optional: a
  skipped puzzle counts as the average time of everyone who played it that day (a
  placeholder, shown in italics, so it can change as more people submit). A puzzle nobody
  played that day is left out of every total.
- The leaderboard ranks totals fastest first.
- A time is green when it beat players ranked higher overall that day on that puzzle; the
  more of them it beat, the greener (one scale for the whole board). Only their real times
  count, not placeholders, and ties don't count. Slower times aren't marked.
- Games are listed in LinkedIn's order (`lib/games.js`).
- Personal comparisons, shown for whoever last submitted from this browser. These use only
  real times: a total change appears only when both days have every game. Each comparison
  is one row showing the change from that day to today (green = faster today); clicking the
  row switches it to that day's actual times.
  - vs. last week: the same weekday a week earlier. The meaningful comparison, because
    puzzle difficulty varies by weekday.
  - vs. yesterday: puzzles get steadily harder through the week, so this is a rough read
    on form. Monday vs. Sunday means little.
- Each result is dated by its puzzle edition, not by when it was submitted: every game
  publishes one edition per day (anchors in `lib/games.js`).
- Sumbreak started in late November 2026. Days before it are scored without it (nobody
  played it), and a comparison with such a day has no total change.

## Setup

- Vercel project linked (`npx vercel link`), with `DATABASE_URL` (Neon, pooled
  connection string) set for Production and Preview.
- `.env.local` holds `DATABASE_URL` for local scripts. It's added by hand, because the
  Vercel variable is a secret and can't be pulled; so don't run `vercel env pull`,
  which would overwrite it.
- Create the tables once: `node --env-file=.env.local scripts/db-setup.js`

## Managing players

```
node --env-file=.env.local scripts/add-player.js <name> <site-url>
node --env-file=.env.local scripts/new-key.js <name> <site-url>
node --env-file=.env.local scripts/remove-player.js <name>
```

`add-player` writes the player's bookmarklet to `tmp/bookmarklet-<name>.txt`, iPhone setup
steps to `tmp/iphone-<name>.txt`, and their Chrome extension to the folder `tmp/extension-<name>/`. The database keeps only a hash of the
key, so these are the only copies: give the player what they need, then delete them.
- Firefox: they make a bookmark with the file's contents as the URL.
- iPhone (Safari, untested): send `tmp/iphone-<name>.txt` as one message, then the
  bookmarklet as a message of its own, so they can long-press and copy it whole.
- Chrome: zip the folder and send it; its `README.txt` tells them what it does and how to
  install it.

`new-key` gives an existing player a new key and fresh files, keeping their results; their
old bookmarklet or extension stops working. Use it when one is lost, or out of date: the game
list is built into each bookmarklet and extension, so when LinkedIn adds a game, everyone
needs new ones.

### Adding a game

Run `scripts/probe-linkedin-times.js` (with the new slug added) in the console on
linkedin.com: it shows each game's page format, title, edition and time. If the new game
uses a known format, add it to `GAMES` in `lib/games.js` with today's edition as its
anchor, then give every player a new key.

## Code

- `index.html`: the site (leaderboard and personal comparisons), using `lib/` modules directly.
- `api/submit.js`, `api/results.js`: Vercel functions; logic is in `lib/api.js`.
- `lib/games.js`: the game list, and edition → date.
- `lib/extract.js`: reads `{ edition, seconds }` from a game page's HTML. LinkedIn uses
  two page formats; see `test/fixtures/README.md`.
- `lib/scoring.js`: daily totals, leaderboard, day-over-day and week-over-week deltas.
- `lib/db.js`: schema and queries.
- `lib/bookmarklet.js`: builds a bookmarklet around `lib/extract.js`.
- `lib/extension.js`: builds the Chrome extension (manifest, a background script that injects
  the bookmarklet's code on click, and a README for the player).
- `lib/player-files.js`: writes a player's bookmarklet, iPhone steps and extension to `tmp/`
  (used by `add-player` and `new-key`).
- `scripts/dev.js`: run the site locally (`node --env-file=.env.local scripts/dev.js 3000`).
  Note it uses the real database.
- `scripts/render-page.js`: prints what the page shows for a player, as text, using a running
  local server or a JSON file of made-up results. A quick check without a browser.
- `scripts/probe-linkedin-times.js`: paste into the DevTools console on linkedin.com to
  check that extraction still works against live pages, or to look at a new game's page.

## Tests

```
npm test
```

Uses Node's built-in test runner. API tests use an in-memory fake database.
