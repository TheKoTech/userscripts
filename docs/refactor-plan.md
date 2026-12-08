# Handoff for the ArchWiki and Fluxer Docs Markdown userscripts

Keep two independently installable scripts. First capture what each copies today, then make the code readable and move proven duplicates into one plain JavaScript file. The picker has a working example of the distribution model in `integrations/tenor/tenor.user.js`, `integrations/shared/mdp.js`, and the “Live editing” section of its guide. [Picker integration guide](https://github.com/TheKoTech/me-dio-picker/blob/master/integrations/README.md)

## Starting point

The attached Bay repo is `scripts`. The two sources are `ArchWiki-copy-as-markdown.js` and `FluxerDocs-copy-as-markdown.js`. Both install at `document-idle`, add whole-page and section copy buttons, and expose `unsafeWindow.a2m` as a callable whole-page converter. It returns a string without writing to the clipboard. Preserve that hook when renaming internal functions.

The untracked `reference/` directory contains saved Fluxer pages and their downloaded assets. Despite their similar filenames, the page headings are **Kubernetes** and **Authentication resource**. Their canonical paths are `/operator/kubernetes/` and `/http-api/authentication/`. (2026-12-08: Fluxer moved to `docs.fluxer.com`; `Docker _ Fluxer docs.html`, `/operator/docker/`, is the redesigned layout.) Use these as local inputs. Stage the intended source and documentation explicitly for publication. There is no ArchWiki snapshot in this checkout.

## Where to split the code

| Proposed file | Responsibility |
|---|---|
| `shared/markdown.js` | Whitespace-aware emphasis, common inline formatting, heading/list/table and definition-list rendering, and clipboard writing. Own the generic sibling walk for section copying if the caller supplies heading detection. |
| `archwiki/archwiki.user.js` | MediaWiki DOM, categories, file-caption and language inference, article and section selection, Codex button styles and placement. |
| `fluxer/fluxer.user.js` | Starlight DOM, Expressive Code, tabs, admonitions, API route headers, article and section selection, button styles and placement. |
| `README.md` | Two raw installation links, supported sites, local editing and dependency-pin release procedure. |

Begin with a formatting-only pass. Rename `I` to `renderInline`, `K` to `renderChildren`, `D` to `renderBlock`, `M` to `pageMarkdown`, and `S` to `sectionMarkdown`. The current `H`, `L` and `T` implementations are identical. List items and table cells call back into the site's child renderer, so preserve that recursion when moving them. A shared `renderTable(table, renderChildren)` is enough. Expose helpers under one userscript-scoped name such as `var markdownTools = (() => { … })()`, following the picker's `var mdp` example. Reserve the page-global name `a2m` for its existing callable. Plain files plus `@require` need no bundler.

| Behavior | ArchWiki | Fluxer Docs |
|---|---|---|
| Article | Title from `#firstHeading`, body from `#mw-content-text`, categories appended from `#mw-normal-catlinks`. | Title from `main h1`, body from `.sl-markdown-content`. |
| Inline output | Images contribute alt text. MediaWiki edit links and citation backlinks are skipped. | Images produce Markdown image links. Checkboxes, strikethrough, superscripts and subscripts have explicit renderers. Heading anchors and injected controls are skipped. |
| Code | A styled `pre` with `border-bottom: none` supplies the filename for the following code block. The pending filename lives inside one child traversal. Shebangs, extensions and shell prompts influence the fence language. | Expressive Code uses `.ec-line .code`, caption titles and language metadata. Terminal blocks can infer `sh`. Content beginning a line with triple backticks triggers a four-backtick fence. |
| Other blocks | MediaWiki heading wrappers and template boxes have special handling. | Include all owned tab panels, including hidden ones. Preserve tab labels, route method/path and capabilities, aside severity and details summaries. |
| Section boundary | Walk siblings from the selected `.mw-heading`. Stop at the next wrapped heading of equal or higher rank. | Recognize both bare headings and `.sl-heading-wrapper`. Only headings with an ID get a section button. |

Both section renderers clone the selected heading and following siblings, include nested subsections, and prefix the result with a fragment-specific source URL. Whole-page copies strip the fragment and put the title first. Preserve blank lines, the final newline, resolved link URLs, table pipe escaping and nested-list indentation. These are observable clipboard output.

## Violentmonkey development and release

1. Preserve the existing names **ArchWiki Copy as Markdown** and **Fluxer Docs Copy as Markdown**, and namespace **a2m**. Together these identify an existing installation even when the file is renamed. Preserve each current HTTPS match, `@run-at document-idle`, `@grant GM_setClipboard` and `@grant unsafeWindow`. The clipboard helper already falls back to `navigator.clipboard.writeText`. The picker’s endpoint grants and connection settings belong to its own feature. Add a numeric `@version` to each entry point for update checks. [Violentmonkey metadata](https://violentmonkey.github.io/api/metadata-block/)
2. During development, open the local entry script in Violentmonkey and enable **Track external edits**. On Firefox keep the local file tab open. On Chrome drag the file onto the extension dashboard. For the shared file, serve the library directory on the browser’s workstation, e.g. `python3 -m http.server 8000 --bind 127.0.0.1 --directory shared` from the scripts repo. Temporarily use `// @require http://127.0.0.1:8000/markdown.js`. Violentmonkey refuses local-file requires and caches required code at installation. After editing the helper, reinstall the entry and reload the target page. Reloading the site alone can leave the old helper running. [Violentmonkey metadata](https://violentmonkey.github.io/api/metadata-block/#require)
3. The repository is the public `TheKoTech/userscripts` with no license (decided 2026-12-08). Commit the reviewed shared file and make that commit available on GitHub through the authorized push workflow.
4. In a subsequent commit, set each consumer’s dependency to `// @require https://raw.githubusercontent.com/TheKoTech/userscripts/FULL_COMMIT_SHA/shared/markdown.js`. The SHA belongs to the already published library commit. Violentmonkey executes the required code before the entry script. Publish the entry scripts and link to their raw **branch** URLs in the README so installations can discover newer entry versions. **Install from URL** supplies the download URL. For a later library change, publish the library first, update the SHA and bump the version in each adopting entry, then publish those entries. [Violentmonkey update metadata](https://violentmonkey.github.io/api/metadata-block/#downloadurl)

## Verification before release

- Before editing, run the originals on representative pages and save exact expected strings from `a2m()` and from section-button clicks. Repeat after formatting and after extraction against the same DOM and URL. A local `file://` snapshot falls outside both HTTPS match rules and changes the source URL and relative links. For a fixture harness, serve the saved HTML under its canonical URL using a browser test route and inject the scripts explicitly. Stub `GM_setClipboard` to capture the section payload. A live ArchWiki article with categories, nested sections and a filename/code pair fills the fixture gap.
- Compare complete strings, including trailing whitespace. Exercise a nested section followed by a same-level sibling, a table with pipes, and the site-specific cases above. Confirm button placement, one set of controls, copy feedback and the actual clipboard on each live site. The display label’s character count alone cannot detect formatting changes.
- Through the workstation, run `node --check` separately on each final JavaScript file. Smoke-test both raw entry URLs in Violentmonkey with the local server stopped. Verify the pinned helper loads and both copy actions work. This handoff is based on source inspection. Browser behavior and the proposed release have yet to be exercised.
