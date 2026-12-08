# Technical decisions

Agent-made technical choices; the user may override any of them. Entry format: what was chosen, why, what was rejected. Newest first.

## 2026-12-08: harness and publishing

- **Gate: `scripts/check.sh` runs `node --check`** on each `.js` file. The scripts have no build or dependencies, so a syntax check is the only cheap static gate. Rejected: ESLint/Prettier (an npm toolchain for two files).
- **Output tests come next, as their own feature** (feat-002): Playwright on the workstation serves the saved pages under their canonical URLs and records `a2m()` and section-copy strings, per [refactor-plan.md](refactor-plan.md). Rejected: building them into the harness step (the harness should land first and small).
- **Public GitHub repo `TheKoTech/userscripts`**, no license (user's choice). Public because Violentmonkey `@require` and install links fetch raw.githubusercontent.com without credentials. Rejected: private repo (raw URLs need a token).
- **`reference/` gitignored**: saved third-party pages, same rule as the picker's `docs/sample-*.html`.
