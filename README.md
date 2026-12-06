<h1 align="center">messengerF — Telegram → WhatsApp Bridge</h1>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-blue.svg?cacheSeconds=2592000" />
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-1.58-2EAD33.svg?logo=playwright" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6.svg?logo=typescript&logoColor=white" />
  <img alt="License: ISC" src="https://img.shields.io/badge/License-ISC-yellow.svg" />
</p>

> A keyword-driven bridge that watches a Telegram Web chat, matches incoming messages against configurable trigger lists, and automatically forwards them to the right WhatsApp Web chats — while journaling matched messages to Excel and CSV.

Built on **Playwright** driving real browser sessions (Telegram Web + WhatsApp Web) inside a single persistent context, so you log in once and the bridge keeps running unattended.

---

## Features

- **Telegram monitoring** — polls a target Telegram Web chat every 15 seconds and scrapes new message bubbles, preserving formatting (line breaks, emojis) and normalizing whitespace/NBSP.
- **Deterministic deduplication** — each message gets a lightweight `time::hash` id so the same message is never processed or forwarded twice across restarts.
- **Keyword routing** — messages are matched against multiple trigger lists; each list maps to a specific WhatsApp recipient, so one message can fan out to several chats at once.
- **Structured journaling** — messages matching the main trigger are parsed (date, type, route) and appended to both an Excel workbook (`exceljs`) and a CSV file, with an emergency text fallback if the workbook is locked.
- **Unattended, self-restarting runtime** — runs in cycles with periodic browser restarts to keep long sessions stable, using a persistent user-data dir so Telegram/WhatsApp logins survive restarts.
- **Resilient locators** — Telegram/WhatsApp Web markup changes often, so page objects favor stable layout anchors over brittle class names.

## How it works

```
┌─────────────┐     poll + scrape      ┌──────────────┐    match triggers    ┌──────────────┐
│ Telegram Web │ ─────────────────────▶ │  monitor.ts  │ ───────────────────▶ │ WhatsApp Web │
│   (source)   │    new messages        │  (bridge)    │   route by keyword   │ (recipients) │
└─────────────┘                         └──────┬───────┘                      └──────────────┘
                                               │ journal (main trigger)
                                               ▼
                                     test-results/alpha_logs.xlsx + .csv
```

1. `scripts/monitor.ts` launches a persistent Chromium context and opens Telegram Web and WhatsApp Web, waiting until both are logged in.
2. It selects the configured Telegram chat and reads the latest message bubbles via the `Telegram` page object.
3. On the first scan, existing messages are marked as seen (primed) so only genuinely new messages are acted on.
4. Each new message is matched against the trigger lists in `utils/triggers.ts`:
   - a **main** match → parsed and logged to Excel + CSV,
   - any **recipient** match → forwarded to the mapped WhatsApp chat via the `Whatsapp` page object.
5. The loop polls on an interval and restarts the browser periodically; the whole run is bounded by a total duration.

## Tech stack

| Area           | Tools                                             |
| -------------- | ------------------------------------------------- |
| Automation     | Playwright (`chromium.launchPersistentContext`)   |
| Language       | TypeScript, run via `tsx`                         |
| Reporting/logs | ExcelJS (`.xlsx`), custom CSV logger              |
| Package mgr    | pnpm                                              |
| Docs           | TypeDoc (published to `docs/` for GitHub Pages)   |
| CI             | GitHub Actions (`.github/workflows/playwright.yml`) |

## Prerequisites

- **Node.js** (LTS) and **pnpm**
- Active **Telegram** and **WhatsApp** accounts (you authenticate interactively on first run)

## Install

```sh
pnpm install
pnpm exec playwright install chromium
```

## Configuration

All routing and keywords live in **`utils/triggers.ts`**. Replace the placeholder values with your own:

```ts
export const dataSet = {
  // Logged to Excel/CSV when matched
  mainTriggerArr: ["your_keyword", "another_keyword"],

  // Each list routes a matched message to the WhatsApp chat below it
  firstCorpTriggerArr:   ["..."],
  sevenCorpTriggerArr:   ["..."],
  nineCorpTriggerArr:    ["..."],
  elevenCorpTriggerArr:  ["..."],
  nineteenCorpTriggerArr:["..."],

  // Source Telegram chat (exact title as shown in Telegram Web)
  telegramGroup: "My Source Channel",

  // Destination WhatsApp chats (exact titles as shown in WhatsApp Web)
  whatsappFirstCorp:    "Recipient A",
  whatsappSevenCorp:    "Recipient B",
  whatsappNineCorp:     "Recipient C",
  whatsappElevenCorp:   "Recipient D",
  whatsappNineteenCorp: "Recipient E",
};
```

Keyword matching is case-insensitive, Unicode-aware, and regex-safe (triggers are escaped and matched longest-first in `utils/escapeRegExp.ts`).

Runtime constants (total duration, restart interval, poll interval) are set at the top of `scripts/monitor.ts`.

## Usage

Run the bridge:

```sh
pnpm run monitor
```

On first launch, a browser window opens — log in to **Telegram Web** and **WhatsApp Web** (QR scan). The session is saved to `.browser-session/`, so subsequent runs reuse it without re-login. The bridge then scans, routes, and logs automatically until the configured duration elapses.

Run the Playwright test variant:

```sh
pnpm test
```

## Output

Journaled messages are written to `test-results/`:

- `alpha_logs.xlsx` — a `Journal` worksheet with Message Date, Type, Route, and Log Time
- `alpha_logs.csv` — the same records in CSV, plus a raw preview column

## Project structure

```
messengerF/
├── pages/                 # Playwright page objects
│   ├── app.ts             # Composes Telegram + WhatsApp pages
│   ├── appComponent.ts    # Base page component
│   ├── telegram.ts        # Login, chat select, message scraping
│   └── whatsapp.ts        # Login, search chat, send message
├── scripts/
│   └── monitor.ts         # Long-running bridge entry point
├── utils/
│   ├── triggers.ts        # Keywords + routing map (edit this)
│   ├── escapeRegExp.ts    # Safe keyword matcher
│   ├── excel.logger.ts    # Excel journal writer
│   └── csv.logger.ts      # CSV journal writer
├── tests/
│   └── example.spec.ts    # Test-runner variant of the bridge
├── docs/                  # TypeDoc output (GitHub Pages)
├── playwright.config.ts
└── package.json
```

## Notes & caveats

- **Single worker only.** The persistent `userDataDir` can be used by one browser at a time, so the Playwright config pins `workers: 1`.
- **Web UIs change.** Telegram and WhatsApp Web update their markup frequently; locators in the page objects may need occasional adjustment.
- **Session files are private.** `.browser-session/` holds authenticated sessions and is git-ignored — never commit it.
- **Responsible use.** Automating Telegram/WhatsApp Web is intended here for personal routing of your own messages. Check each platform's Terms of Service before use, and only forward content you are authorized to share.

## Author

👤 **Ivan Kovalyov** ([@IvanKovalyovQX](https://github.com/IvanKovalyovQX))

## License

ISC
