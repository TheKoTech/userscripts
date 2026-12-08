# Technical decisions

Agent-made technical choices; the user may override any of them. Entry format: what was chosen, why, what was rejected. Newest first.

## 2026-12-08 Button settings at the top of each script (feat-008)

- **Constants as the first lines inside the IIFE**, not above it: the output test injects each script as a classic `<script>`, where top-level `const` would become page globals.
- **`STYLES`, not `CSS`**: a constant named `CSS` hides the browser's `CSS` object, and Fluxer calls `CSS.escape`.
- **`<style>` via `document.head.append`**, no `GM_addStyle`: no `@grant` change. ArchWiki and docs.fluxer.com send no CSP; the work Confluence is unchecked (user verifies on next use). Rejected: `GM_addStyle` (new grant).
- **Host tweaks as classes** (`a2m-row`, `a2m-header`) and flash as classes (`a2m-ok`/`a2m-fail`, `c2m-ok`/`c2m-fail`). ArchWiki's Codex button colours outrank a single class, so its flash rules are scoped `#mw-content-text`.
- **Icon size in CSS only**; the SVG has no `width`/`height` and is identical in all three files. One copy per script, no shared `@require` file (user agreed; see the no-shared-helper entry).
- **Verified by computed styles**: a one-off local script loaded each saved page with its CSS and compared the buttons, icons and changed host elements before and after; all equal except noise also seen old-vs-old (Confluence column width, ArchWiki colour transition).

## 2026-12-08 No shared helper; Confluence fixtures by canonical link

- **No `markdown-shared.js` / `@require`.** Revises the layout entry below. What all three entries share is about ten lines (whitespace-aware emphasis, clipboard write); ArchWiki and Fluxer also share about 35 lines of list, table and definition-list rendering, which Confluence does differently. A published helper pinned by SHA would add a second file to every install, a two-commit release for any helper change, and a harness path for it. That costs more than the duplicate lines. Rejected: the pinned `@require` helper (previous plan), a bundler. Revisit if a fourth Markdown script appears.
- **Confluence fixtures found by `<link rel="canonical">`** in `reference/*.html`, named `confluence-<page id>` locally. The published test holds no work-wiki address or page id. Rejected: listing the URLs in `test/capture.mjs`.
- **Per-fixture `hooks`** (page hook, page button, section button, optional section hook) instead of a second test.
- **New Confluence code block** (`[data-code-lang] > code`): `textContent`, NBSP to space, `data-code-lang` as the fence language, like the brush name of the older macros.
- Removed the SyntaxHighlighter `replace(/ /g, ' ')`: it replaced a space with a space, so output is unchanged.

## 2026-12-08 Markdown script layout and distribution

Keep the three entries and their one plain JavaScript helper together in `markdown/` so they appear together in the explorer and leave room for unrelated scripts. This replaces the per-site folders and separate shared directory. Each entry loads the same published helper by commit SHA. A bundler or configurable renderer would add maintenance while each site still needs its own DOM traversal rules. See the [refactor plan](refactor-plan.md) for the split and release sequence.

## 2026-12-08: formatting and names (feat-003)

- **Prettier** (`.prettierrc.json`: width 100, single quotes) formats the JavaScript; `scripts/check.sh` runs `prettier --check` on `*.js`/`*.mjs` only. It changes layout, never code, so it was safe as the first refactor step. Rejected: Markdown/JSON in the check (it pads tables into very wide rows), ESLint (no rule we need yet).
- **Names**: the plan's renames (`renderInline`, `renderChildren`, `renderBlock`, `pageMarkdown`, `sectionMarkdown`) plus every other one-letter helper and constant (`renderList`, `renderTable`, `fenceLanguage`, `SKIP`, `BLOCK_TAGS`…), with short comments on the non-obvious ones. Logic unchanged; `unsafeWindow.a2m` kept.
- **`@version 1`** on each entry script: an integer, bumped by one per release.

## 2026-12-08: output test (feat-002)

- **`test/capture.mjs` with `playwright-core` and the system Chromium** (`/usr/bin/chromium`, `CHROMIUM` overrides). Each saved page is served at its real URL through `page.route`; every other request is aborted, so runs are offline and repeatable. Violentmonkey is stood in for by `GM_setClipboard` recording copies and `unsafeWindow = window`; scripts are injected after `load` in `@require` order. Rejected: the `playwright` package (would download its own ~150 MB Chromium), `file://` pages (wrong URL, outside `@match`), a local HTTP server (routing does the same without a port).
- **Expected output lives in `reference/expected/`**, gitignored: it is the third-party page text in Markdown, same rule as the pages. `scripts/check.sh` runs the test only when that folder exists.
- **ArchWiki snapshot fetched once** into `reference/archwiki-systemd.html` (Systemd: filename/code pairs, tables, nested sections, categories) rather than saved by hand; the live page is only read when the file is missing.

## 2026-12-08: harness and publishing

- **Gate: `scripts/check.sh` runs `node --check`** on each `.js` file. The scripts have no build or dependencies, so a syntax check is the only cheap static gate. Rejected: ESLint/Prettier (an npm toolchain for two files).
- **Public GitHub repo `TheKoTech/userscripts`**, no license (user's choice). Public because Violentmonkey `@require` and install links fetch raw.githubusercontent.com without credentials. Rejected: private repo (raw URLs need a token).
- **`reference/` gitignored**: saved third-party pages, same rule as the picker's `docs/sample-*.html`.
