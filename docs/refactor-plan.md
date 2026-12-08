# Markdown userscripts

Group the installable files by what they do. Each site has its own entry point.

```text
markdown/
  archwiki.user.js
  confluence.user.js
  fluxer.user.js
  markdown-shared.js
```

## 1. Capture the Confluence baseline

Extend `test/capture.mjs` to run the original Confluence script on all five saved pages at their original URLs. Compare the page button with `unsafeWindow.c2m()` and each section button with `unsafeWindow.c2mSection(heading)`. Save the exact strings locally under `reference/expected/`. A page with zero section headings still gets a whole-page check. Keep snapshots, expected Markdown and internal page identifiers out of published artifacts where possible.

## 2. Restore the missing code examples

Nine titled Confluence panels contain code that the current converter emits as empty fenced blocks. Read their code bodies with line breaks intact. Compare against the original baseline before recording the corrected output. Review every changed page and section, including the titles, code text and fences. All unrelated text must match. This is the only approved clipboard change.

## 3. Group the scripts and extract shared code

Move the three entries to `markdown/`. Update the fixture paths and remove the Confluence formatting exclusion. Format Confluence and expand its internal names. Run `scripts/check.sh` after the move, rename pass and extraction to catch the step responsible for any output difference.

Move whitespace-aware emphasis and clipboard writing to `markdown-shared.js`. ArchWiki and Fluxer can also reuse heading, list, table and definition-list rendering by passing their existing inline or child renderers. Confluence keeps its plain-text headings, cell-specific list markers and table grid for merged cells and floating headers.

Keep site selectors, code panels, section boundaries, button placement and feedback in each entry. Preserve the metadata that identifies each install and its public hooks. The fixture harness already accepts a list of scripts in load order. Inject the helper first and compare every page and section byte for byte with the post-fix baseline.

## 4. Publish the helper and pin the entries

Publish the completed helper before publishing any entry that depends on it. Put the same single line in each entry, substituting the published helper commit’s full SHA:

```js
// @require https://raw.githubusercontent.com/TheKoTech/userscripts/<full-commit-sha>/markdown/markdown-shared.js
```

Bump each adopting entry’s version. In the README, link to the three raw entry files on `master` and document the two-commit release sequence for future helper changes. The old paths can be retired because the scripts are unused. Run the fixture suite, then smoke-test each raw install in Violentmonkey with the user, including whole-page and section copies.
