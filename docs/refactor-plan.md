# Markdown userscripts

Group the installable files by what they do. Each site has its own self-contained entry point.

```text
markdown/
  archwiki.user.js
  confluence.user.js
  fluxer.user.js
```

## 1. Capture the Confluence baseline — done

`test/capture.mjs` finds saved Confluence pages in `reference/` by their canonical link, so no page address or identifier is written in the published test. Each fixture names its hooks and buttons. For Confluence the test checks the page button against `c2m()`, and each section button against `c2mSection(heading)`. Recorded from the original script: five pages, 32 sections.

## 2. Restore the missing code examples — done

The nine empty panels are Confluence's newer code block, `span[data-code-lang] > code` with no `pre`. The converter reads its `textContent` (line breaks intact, non-breaking spaces as spaces) and uses `data-code-lang` as the fence language (`shell` on these panels). Diffed against the original baseline: only the nine code bodies and their fence language changed.

## 3. Group the scripts — done

The three entries are in `markdown/`. Confluence is formatted, its names expanded and comments in English, with output byte-identical. No shared helper: see DECISIONS.md.

## 4. Release

`README.md` links the raw files on `master`. Confluence is `@version 2` (output change). ArchWiki and Fluxer code is unchanged by the move, so their versions stay. Remaining: smoke-test each raw install in Violentmonkey with the user, including whole-page and section copies (Fluxer also on the live docs.fluxer.com).
