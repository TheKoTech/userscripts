# Progress

Per-feature detail and evidence: [feature_list.json](feature_list.json). Why each choice: [DECISIONS.md](DECISIONS.md). This file holds only the current state and the next step.

## State (2026-12-08)

- feat-001 done: harness and public repo TheKoTech/userscripts; original scripts unchanged at the repo root.
- feat-002 done: output test `test/capture.mjs` with recorded output from the original ArchWiki and Fluxer scripts in `reference/expected/` (gitignored, local to the workstation). `scripts/check.sh` passes (node --check + output test).
- Confluence script added by the user 2026-12-08, committed (public is fine, user) and part of the refactor (user). feat-006 waits for the user to save a Confluence page into `reference/`; until then only `node --check` covers it, so feat-003 leaves it in place.
- Test gap: no saved page with Starlight tabs.
- Note: the user's global gitignore ignores `**/AGENTS.md`; it is force-added here, so edits to it are tracked normally.
- Workstation: Node 24.19, `gh` logged in as TheKoTech, system Chromium 158 (used by the test).

## Next step

feat-003 for ArchWiki and Fluxer: move to `archwiki/archwiki.user.js` and `fluxer/fluxer.user.js`, format, rename (refactor-plan.md), add `@version`; update `fixtures[].scripts` in `test/capture.mjs`; output must match unchanged.
