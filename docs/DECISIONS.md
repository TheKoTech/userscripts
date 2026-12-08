# Technical decisions

Agent-made technical choices; the user may override any of them. Entry format: what was chosen, why, what was rejected. Newest first.

## 2026-12-08: output test (feat-002)

- **`test/capture.mjs` with `playwright-core` and the system Chromium** (`/usr/bin/chromium`, `CHROMIUM` overrides). Each saved page is served at its real URL through `page.route`; every other request is aborted, so runs are offline and repeatable. Violentmonkey is stood in for by `GM_setClipboard` recording copies and `unsafeWindow = window`; scripts are injected after `load` in `@require` order. Rejected: the `playwright` package (would download its own ~150 MB Chromium), `file://` pages (wrong URL, outside `@match`), a local HTTP server (routing does the same without a port).
- **Expected output lives in `reference/expected/`**, gitignored: it is the third-party page text in Markdown, same rule as the pages. `scripts/check.sh` runs the test only when that folder exists.
- **ArchWiki snapshot fetched once** into `reference/archwiki-systemd.html` (Systemd: filename/code pairs, tables, nested sections, categories) rather than saved by hand; the live page is only read when the file is missing.

## 2026-12-08: harness and publishing

- **Gate: `scripts/check.sh` runs `node --check`** on each `.js` file. The scripts have no build or dependencies, so a syntax check is the only cheap static gate. Rejected: ESLint/Prettier (an npm toolchain for two files).
- **Public GitHub repo `TheKoTech/userscripts`**, no license (user's choice). Public because Violentmonkey `@require` and install links fetch raw.githubusercontent.com without credentials. Rejected: private repo (raw URLs need a token).
- **`reference/` gitignored**: saved third-party pages, same rule as the picker's `docs/sample-*.html`.
