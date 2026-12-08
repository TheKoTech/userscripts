# scripts

Tiny personal Violentmonkey userscripts. Today: **ArchWiki Copy as Markdown**, **Fluxer Docs Copy as Markdown** (namespace `a2m`, `unsafeWindow.a2m()`) and **Confluence Copy as Markdown** for the user's work wiki (namespace `c2m`, `unsafeWindow.c2m()` and `c2mSection(heading)`). Each copies a whole page or one section as Markdown; the hooks return Markdown without touching the clipboard. Published at `github.com/TheKoTech/userscripts` (public so raw URLs install without login). No license, by the user's choice.

This is a Bay-synced repository: load the `workstation` skill. Node, Git, `gh` and browsers run on the workstation through `workstation.exec` / `workstation.git`, never on the server copy.

## Start here

1. `workstation.info`, then `git log --oneline -5`.
2. Read [docs/progress.md](docs/progress.md) (current state, next step) and [docs/feature_list.json](docs/feature_list.json) (status and evidence). One feature at a time.
3. Current work: the refactor in [docs/refactor-plan.md](docs/refactor-plan.md). Technical choices: [docs/DECISIONS.md](docs/DECISIONS.md).

## Who decides

Control: delegated

Follow the `plan-workflow` skill. The user owns behavior (what gets copied, buttons, sites); the agent owns code. Record technical choices in `docs/DECISIONS.md`.

Interview the user with the `grilling` skill for every open behavior question (specs, buttons, output changes) and wait for answers before planning.

## Working rules

- Clipboard output is the contract: blank lines, final newline, link URLs, table escaping, list indentation. Any change to it needs the user's OK.
- Keep each userscript independently installable. Keep its `@name`, `@namespace`, `@match`, `@grant` and `@run-at` lines; they identify existing installs.
- Plain JavaScript, no bundler, no npm dependencies in the shipped scripts.
- `reference/` holds saved third-party pages: local test input only, gitignored, never published.

## Verification

Run `scripts/check.sh` through `workstation.exec` and fix failures before claiming done. It runs `node --check` on every `.js` file outside `reference/`, then the output test `test/capture.mjs`: each script runs on saved pages and every copy must match `reference/expected/` exactly. Re-record (`npm run test:update`) only for an output change the user approved. Record what ran and its result in `docs/feature_list.json` `evidence`.

## Git

Work on `master`, English Conventional Commits (`feat: …`, `fix: …`, `chore: …`). Once checks pass, commit and push to `origin master` without asking.

## End of session

Update `docs/progress.md` (state, checks, exact next step) and `docs/feature_list.json`; commit and push if checks pass. `~/.agents/projects/scripts/HANDOFF.md` only points here.
