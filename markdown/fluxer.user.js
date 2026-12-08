// ==UserScript==
// @name         Fluxer Docs Copy as Markdown
// @namespace    a2m
// @version      3
// @match        https://docs.fluxer.com/*
// @match        https://docs.fluxer.app/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==
(() => {
  // How the copy buttons look and read. Edit freely: STYLES is added to the page as one <style>.
  const STYLES = `
    .a2m-header { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem 1rem; }
    #a2m {
      margin: 0 0 0 auto;
      padding: .3rem .75rem;
      border: 1px solid var(--sl-color-gray-5);
      border-radius: .5rem;
      background: none;
      color: var(--sl-color-gray-2);
      font-size: var(--sl-text-sm);
      cursor: pointer;
      flex: none;
    }
    .a2m-s {
      display: inline-flex;
      vertical-align: middle;
      margin: 0 0 0 .4em;
      padding: .15em;
      border: 0;
      border-radius: .25rem;
      background: none;
      color: var(--sl-color-gray-3);
      cursor: pointer;
    }
    .a2m-s svg { width: .7em; height: .7em; }
    .a2m-s.a2m-ok { color: var(--sl-color-green); }
    .a2m-s.a2m-fail { color: var(--sl-color-red); }
  `;
  const LABEL = 'Copy as markdown';
  const TOOLTIP = 'Copy section as markdown';
  const COPIED = (chars) => `Copied ${chars} chars`;
  const FAILED = 'Copy failed';
  const COPY_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  // How long the success or failure colour and the changed label stay, in milliseconds.
  const FLASH_MS = 1500;
  const LABEL_MS = 2000;

  const BLOCK_TAGS = new Set(
    'P DIV UL OL PRE TABLE DL BLOCKQUOTE H1 H2 H3 H4 H5 H6 FIGURE HR ASIDE DETAILS SUMMARY SECTION STARLIGHT-TABS FLX-ROUTE-HEADER'.split(
      ' ',
    ),
  );
  const SKIP = '.sl-anchor-link,.sr-only,.a2m-s,svg,button,style,script,link,meta';
  const HEADINGS = 'h1,h2,h3,h4,h5,h6';

  // Wraps text in a marker, keeping surrounding whitespace outside it.
  const wrapEmphasis = (text, marker) => {
    const parts = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return parts[2] ? parts[1] + marker + parts[2] + marker + parts[3] : text;
  };

  const renderInline = (node) => {
    if (node.nodeType == 3) return node.textContent.replace(/\s+/g, ' ');
    if (node.nodeType != 1 || node.matches(SKIP)) return '';
    const tag = node.tagName,
      children = () => [...node.childNodes].map(renderInline).join('');
    if (tag == 'BR') return '  \n';
    if (tag == 'CODE' || tag == 'KBD' || tag == 'TT') {
      const code = node.textContent.replace(/\s+/g, ' ').trim();
      if (!code) return '';
      return code.includes('`') ? '`` ' + code + ' ``' : '`' + code + '`';
    }
    if (tag == 'B' || tag == 'STRONG') return wrapEmphasis(children(), '**');
    if (tag == 'I' || tag == 'EM') return wrapEmphasis(children(), '*');
    if (tag == 'DEL' || tag == 'S') return wrapEmphasis(children(), '~~');
    if (tag == 'SUP' || tag == 'SUB') {
      const text = children().trim(),
        name = tag.toLowerCase();
      return text ? `<${name}>${text}</${name}>` : '';
    }
    if (tag == 'A') {
      const text = children().trim();
      if (!text) return '';
      return node.getAttribute('href') ? `[${text}](${node.href})` : text;
    }
    if (tag == 'IMG') return node.getAttribute('src') ? `![${node.alt || ''}](${node.src})` : '';
    if (tag == 'INPUT' && node.type == 'checkbox') return node.checked ? '[x] ' : '[ ] ';
    return children();
  };

  // Expressive Code language names mapped to fence languages ('' means none).
  const FENCE_LANGUAGES = {
    plaintext: '',
    text: '',
    txt: '',
    ansi: '',
    bash: 'sh',
    shell: 'sh',
    shellscript: 'sh',
    zsh: 'sh',
  };

  const renderCode = (element) => {
    const pre = element.tagName == 'PRE' ? element : element.querySelector('pre');
    if (!pre) return [];
    const lines = [...pre.querySelectorAll('.ec-line')],
      code = (
        lines.length
          ? lines.map((line) => (line.querySelector('.code') || line).textContent).join('\n')
          : pre.textContent
      ).replace(/\n$/, '');
    const caption = element.querySelector('figcaption .title'),
      filename = caption ? caption.textContent.replace(/\s+/g, ' ').trim() : '';
    let language = (pre.dataset.language || '').toLowerCase();
    if (language in FENCE_LANGUAGES) language = FENCE_LANGUAGES[language];
    if (!language && element.querySelector('.is-terminal')) language = 'sh';
    const fence = /^```/m.test(code) ? '````' : '```';
    return [fence + [language, filename].filter(Boolean).join(' ') + '\n' + code + '\n' + fence];
  };

  const renderHeading = (heading) =>
    '#'.repeat(+heading.tagName[1]) + ' ' + renderInline(heading).trim();

  const renderList = (list) =>
    [...list.children]
      .filter((item) => item.tagName == 'LI')
      .map((item, i) => {
        const marker = list.tagName == 'OL' ? `${i + 1}. ` : '- ';
        return (
          marker +
          renderChildren(item)
            .join('\n')
            .replace(/\n/g, '\n' + ' '.repeat(marker.length))
        );
      })
      .join('\n');

  const renderTable = (table) => {
    const rows = [...table.rows].map((row) =>
      [...row.cells].map((cell) =>
        renderChildren(cell).join('<br>').replace(/\n/g, '<br>').replace(/\|/g, '\\|'),
      ),
    );
    if (!rows.length) return '';
    const width = Math.max(...rows.map((row) => row.length)),
      line = (row) => '| ' + [...row, ...Array(width - row.length).fill('')].join(' | ') + ' |';
    return [line(rows[0]), line(Array(width).fill('---')), ...rows.slice(1).map(line)].join('\n');
  };

  // API route header: `METHOD /path` — capabilities.
  const renderRoute = (header) => {
    const route = [...header.querySelectorAll('.route-method,.route-path')]
        .map((part) => part.textContent.trim())
        .join(' '),
      capabilities = [...header.querySelectorAll('.route-capability')]
        .map(renderInline)
        .filter(Boolean);
    return route
      ? ['`' + route + '`' + (capabilities.length ? ' — ' + capabilities.join(', ') : '')]
      : [];
  };

  const ALERT_TYPES = { note: 'NOTE', tip: 'TIP', caution: 'WARNING', danger: 'CAUTION' };

  // Starlight aside as a GitHub alert; a custom title follows the alert type.
  const renderAside = (aside) => {
    const kind = (aside.className.match(/starlight-aside--(\w+)/) || [])[1],
      titleElement = aside.querySelector('.starlight-aside__title'),
      title = titleElement ? renderInline(titleElement).trim() : '';
    const header =
      '[!' +
      (ALERT_TYPES[kind] || 'NOTE') +
      ']' +
      (title && title.toLowerCase() != kind ? '\n**' + title + '**' : '');
    return [
      [header, ...renderChildren(aside.querySelector('.starlight-aside__content') || aside)]
        .join('\n\n')
        .replace(/^/gm, '> '),
    ];
  };

  // Every panel of these tabs, hidden ones included, each after its bold tab label.
  const renderTabs = (tabs) =>
    [...tabs.querySelectorAll('[role=tabpanel]')]
      .filter((panel) => panel.closest('starlight-tabs') == tabs)
      .flatMap((panel) => {
        const labelId = panel.getAttribute('aria-labelledby'),
          tab = labelId && tabs.querySelector('#' + CSS.escape(labelId));
        // The tab is a link to its panel: keep only its text.
        const label = tab ? [...tab.childNodes].map(renderInline).join('').trim() : '';
        return [...(label ? ['**' + label + '**'] : []), ...renderChildren(panel)];
      });

  // Markdown blocks for one block element.
  const renderBlock = (element) => {
    const tag = element.tagName,
      classes = element.classList;
    if (/^H[1-6]$/.test(tag)) return [renderHeading(element)];
    if (tag == 'DIV' && classes.contains('sl-heading-wrapper')) {
      const heading = element.querySelector(HEADINGS);
      return heading ? [renderHeading(heading)] : [];
    }
    if (
      classes.contains('expressive-code') ||
      tag == 'PRE' ||
      (tag == 'FIGURE' && element.querySelector('pre'))
    )
      return renderCode(element);
    if (tag == 'P') {
      const text = renderInline(element).trim();
      return text ? [text] : [];
    }
    if (tag == 'UL' || tag == 'OL') return [renderList(element)];
    if (tag == 'TABLE') return [renderTable(element)];
    if (tag == 'HR') return ['---'];
    if (tag == 'DL')
      return [
        [...element.children]
          .map((item) =>
            item.tagName == 'DT'
              ? '**' + renderInline(item).trim() + '**'
              : ': ' + renderChildren(item).join(' '),
          )
          .join('\n'),
      ];
    if (tag == 'FLX-ROUTE-HEADER') return renderRoute(element);
    if (tag == 'ASIDE' && classes.contains('starlight-aside')) return renderAside(element);
    if (tag == 'STARLIGHT-TABS') return renderTabs(element);
    if (tag == 'SUMMARY') {
      const text = renderInline(element).trim();
      return text ? ['**' + text + '**'] : [];
    }
    if (tag == 'BLOCKQUOTE' || tag == 'ASIDE')
      return [renderChildren(element).join('\n\n').replace(/^/gm, '> ')];
    return renderChildren(element);
  };

  // Markdown blocks for an element's children: inline runs are joined into one block.
  const renderChildren = (parent) => {
    const blocks = [];
    let inline = '';
    const flushInline = () => {
      const text = inline.trim();
      if (text) blocks.push(text);
      inline = '';
    };
    for (const child of parent.childNodes) {
      if (child.nodeType == 1 && BLOCK_TAGS.has(child.tagName) && !child.matches(SKIP)) {
        flushInline();
        blocks.push(...renderBlock(child));
      } else inline += renderInline(child);
    }
    flushInline();
    return blocks;
  };

  const pageUrl = () => location.href.split('#')[0];

  const pageMarkdown = () => {
    const content = document.querySelector('.sl-markdown-content'),
      title = document.querySelector('main h1');
    if (!content || !title) return '';
    return (
      ['# ' + title.textContent.trim(), 'Source: ' + pageUrl(), ...renderChildren(content)].join(
        '\n\n',
      ) + '\n'
    );
  };

  try {
    unsafeWindow.a2m = pageMarkdown;
  } catch {}
  if (!document.querySelector('.sl-markdown-content') || document.getElementById('a2m')) return;

  const copyText = async (text) =>
    typeof GM_setClipboard == 'function'
      ? GM_setClipboard(text, 'text')
      : await navigator.clipboard.writeText(text);

  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLES }));

  // Heading level of a bare heading or a heading wrapper; 9 for anything else.
  const headingLevel = (element) => {
    if (element.nodeType != 1) return 9;
    const heading = element.matches(HEADINGS)
      ? element
      : element.classList.contains('sl-heading-wrapper')
        ? element.querySelector(HEADINGS)
        : null;
    return heading ? +heading.tagName[1] : 9;
  };

  // The heading (or its wrapper) and its following siblings, up to the next heading of equal or higher rank.
  const sectionMarkdown = (start) => {
    const heading = start.matches(HEADINGS) ? start : start.querySelector(HEADINGS),
      level = +heading.tagName[1],
      section = document.createElement('div');
    let element = start;
    while (element) {
      if (element != start && headingLevel(element) <= level) break;
      section.appendChild(element.cloneNode(true));
      element = element.nextElementSibling;
    }
    return (
      ['Source: ' + pageUrl() + '#' + heading.id, ...renderChildren(section)].join('\n\n') + '\n'
    );
  };

  const flash = (button, ok) => {
    const name = ok ? 'a2m-ok' : 'a2m-fail';
    button.classList.add(name);
    setTimeout(() => button.classList.remove(name), FLASH_MS);
  };

  document
    .querySelectorAll(
      '.sl-markdown-content .sl-heading-wrapper, .sl-markdown-content :is(h1,h2,h3,h4,h5,h6):not(.sl-heading-wrapper *)',
    )
    .forEach((start) => {
      const heading = start.matches(HEADINGS) ? start : start.querySelector(HEADINGS);
      if (!heading || !heading.id) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.title = TOOLTIP;
      button.className = 'a2m-s';
      button.innerHTML = COPY_ICON;
      button.onclick = async () => {
        try {
          await copyText(sectionMarkdown(start));
          flash(button, 1);
        } catch {
          flash(button, 0);
        }
      };
      start == heading ? heading.append(button) : start.append(button);
    });

  const title = document.querySelector('main h1');
  if (!title) return;
  const pageButton = document.createElement('button');
  pageButton.id = 'a2m';
  pageButton.type = 'button';
  pageButton.textContent = LABEL;
  pageButton.onclick = async () => {
    const markdown = pageMarkdown();
    try {
      await copyText(markdown);
      pageButton.textContent = COPIED(markdown.length);
    } catch {
      pageButton.textContent = FAILED;
    }
    setTimeout(() => (pageButton.textContent = LABEL), LABEL_MS);
  };
  title.parentElement.classList.add('a2m-header');
  title.after(pageButton);
})();
