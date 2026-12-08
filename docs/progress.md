# Progress

Per-feature detail and evidence: [feature_list.json](feature_list.json). Why each choice: [DECISIONS.md](DECISIONS.md). This file holds only the current state and the next step.

## State (2026-12-08)

- feat-001 done: harness and public repo TheKoTech/userscripts; original scripts unchanged at the repo root.
- feat-002 done: output test `test/capture.mjs` with recorded output from the original ArchWiki and Fluxer scripts in `reference/expected/` (gitignored, local to the workstation). `scripts/check.sh` passes (node --check + output test).
- feat-003 done for ArchWiki and Fluxer: `archwiki/archwiki.user.js`, `fluxer/fluxer.user.js`, formatted and renamed, `@version 1`; output unchanged.
- Confluence script added by the user 2026-12-08, committed (public is fine, user) and part of the refactor (user). feat-006 waits for the user to save a Confluence page into `reference/`; until then only `node --check` covers it, so it stays at the repo root, unformatted (in `.prettierignore`).
- feat-007 done: Fluxer docs moved to docs.fluxer.com (redesign, still Starlight): new `@match`, tab labels copied as plain bold text, `@version 2`; new fixture `fluxer-docker` (has tabs). Not yet tried on the live site.
- Known, unchanged (user's call): a list item with several paragraphs joins them with one newline, so renderers merge them.
- Note: the user's global gitignore ignores `**/AGENTS.md`; it is force-added here, so edits to it are tracked normally.
- Workstation: Node 24.19, `gh` logged in as TheKoTech, system Chromium 158 (used by the test).

## Next step

1. User: save one or two representative Confluence pages (Save page as → complete) into `reference/` on the workstation; then feat-006.
2. feat-004 (shared `markdown.js`) waits for feat-006, so the shared helpers are chosen from all three scripts at once.
