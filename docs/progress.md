# Progress

Per-feature detail and evidence: [feature_list.json](feature_list.json). Why each choice: [DECISIONS.md](DECISIONS.md). This file holds only the current state and the next step.

## State (2026-12-08)

- feat-001, feat-002, feat-003, feat-007 done (harness, output test, ArchWiki/Fluxer formatting, Fluxer redesign).
- feat-006 done: the output test covers the five saved Confluence pages (found by canonical link; 32 sections, each checked against `c2mSection`). The nine empty code panels are fixed: only their bodies and `shell` fence language changed.
- feat-004 done: all three entries live in `markdown/` (`archwiki.user.js`, `fluxer.user.js`, `confluence.user.js`). Confluence is formatted and renamed, `@version 2`. The shared `@require` helper was dropped (DECISIONS.md). `scripts/check.sh` passes: 292 outputs match.
- feat-005 in progress: `README.md` has raw install links.
- Known, unchanged (user's call): a list item with several paragraphs joins them with one newline, so renderers merge them.
- Note: the user's global gitignore ignores `**/AGENTS.md`; it is force-added here, so edits to it are tracked normally.
- `reference/baseline-original/` (local, gitignored) holds the output before the code-panel fix; delete it when no longer needed.
- Workstation: Node 24.19, `gh` logged in as TheKoTech, system Chromium 158 (used by the test).

## Next step

Smoke-test with the user: reinstall each script from the README's raw links in Violentmonkey (old `archwiki/`, `fluxer/` and root Confluence paths are gone), then copy a whole page and one section on each site, including the commit-conventions Confluence page and live docs.fluxer.com. Then mark feat-005 done.
