# Progress

Per-feature detail and evidence: [feature_list.json](feature_list.json). Why each choice: [DECISIONS.md](DECISIONS.md). This file holds only the current state and the next step.

## State (2026-12-08)

- feat-001 done: harness (AGENTS.md, docs/, scripts/check.sh) and public repo TheKoTech/userscripts; original scripts unchanged at the repo root. scripts/check.sh passes.
- Note: the user's global gitignore ignores `**/AGENTS.md`; it is force-added here, so edits to it are tracked normally.
- Workstation: Node 24.19, `gh` logged in as TheKoTech, Chromium and Playwright browsers in `~/.cache/ms-playwright`.

## Next step

feat-002: build the baseline output fixtures from the original scripts before touching their code ([refactor-plan.md](refactor-plan.md), "Verification before release").
