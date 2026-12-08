// ==UserScript==
// @name         Confluence Copy as Markdown
// @namespace    c2m
// @version      3
// @match        https://wiki.maxim-team.ru/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==
(() => {
  // How the copy buttons look and read. Edit freely: STYLES is added to the page as one <style>.
  const STYLES = `
    .c2m-s {
      margin-left: .5em;
      padding: 2px 4px;
      border: 0;
      background: none;
      cursor: pointer;
      color: var(--ds-icon-subtle, #6b778c);
      vertical-align: middle;
      line-height: 0;
    }
    .c2m-s svg, #c2m svg { width: 14px; height: 14px; }
    .c2m-s.c2m-ok { color: #14866d; }
    .c2m-s.c2m-fail { color: #d33; }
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
    'P DIV UL OL PRE TABLE DL BLOCKQUOTE H1 H2 H3 H4 H5 H6 FIGURE HR'.split(' '),
  );
  // Confluence's own buttons, the tablesorter header clone, the TOC and our buttons.
  const SKIP =
    '.copy-heading-link-container,thead.tableFloatingHeader,.toc-macro,.c2m-s,style,script,meta,.hidden,.aui-icon:not([data-emoji-fallback])';
  const HEADINGS = 'h1,h2,h3,h4,h5,h6';
  // Depth of table cells around the element being rendered.
  let cellDepth = 0;

  // Wraps text in a marker, keeping surrounding whitespace outside it.
  const wrapEmphasis = (text, marker) => {
    const parts = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return parts[2] ? parts[1] + marker + parts[2] + marker + parts[3] : text;
  };

  // Escapes `<` that would start an HTML tag.
  const escapeTags = (text) => text.replace(/<(?=[A-Za-z\/!?])/g, '\\<');

  const renderInline = (node) => {
    if (node.nodeType == 3) return escapeTags(node.textContent.replace(/\s+/g, ' '));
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
    if (tag == 'S' || tag == 'DEL' || tag == 'STRIKE') return wrapEmphasis(children(), '~~');
    if (tag == 'IMG') {
      if (node.classList.contains('emoticon'))
        return node.getAttribute('data-emoji-fallback') || node.alt || '';
      const src = node.getAttribute('data-image-src') || node.getAttribute('src');
      return src ? `![${node.alt || ''}](${new URL(src, location.href).href})` : '';
    }
    if (node.classList.contains('status-macro')) return '`' + node.textContent.trim() + '`';
    if (tag == 'A') {
      const text = children().trim();
      if (!text) return '';
      const href = node.getAttribute('href');
      if (!href || href == '#' || href.startsWith('javascript:')) return text;
      if (node.classList.contains('confluence-userlink')) return '@' + text;
      return `[${text}](${node.href})`;
    }
    return children();
  };

  // Heading text without Confluence's link button.
  const headingText = (heading) => {
    const copy = heading.cloneNode(true);
    copy.querySelectorAll(SKIP).forEach((element) => element.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const renderHeading = (heading) => '#'.repeat(+heading.tagName[1]) + ' ' + headingText(heading);

  // Inside a table cell, items use `• ` and a two-space indent.
  const renderList = (list) =>
    [...list.children]
      .filter((item) => item.tagName == 'LI')
      .map((item, i) => {
        const marker = cellDepth ? '• ' : list.tagName == 'OL' ? `${i + 1}. ` : '- ';
        return (
          marker +
          renderChildren(item)
            .join('\n')
            .replace(/\n/g, '\n' + (cellDepth ? '  ' : ' '.repeat(marker.length)))
        );
      })
      .join('\n');

  // Table with rowspan and colspan spread over a grid; the tablesorter header clone is skipped.
  const renderTable = (table) => {
    const rows = [...table.rows].filter(
      (row) => row.closest('table') == table && !row.closest(SKIP),
    );
    const grid = [];
    let hasHeader = false;
    rows.forEach((row, y) => {
      grid[y] = grid[y] || [];
      let x = 0;
      for (const cell of row.cells) {
        while (grid[y][x] != null) x++;
        cellDepth++;
        const text = renderChildren(cell)
          .join('<br>')
          .replace(/\n/g, '<br>')
          .replace(/(  )?<br>/g, '<br>')
          .replace(/(<br>)+/g, '<br>')
          .replace(/\|/g, '\\|');
        cellDepth--;
        const rowSpan = +cell.rowSpan || 1,
          colSpan = +cell.colSpan || 1;
        for (let dy = 0; dy < rowSpan; dy++)
          for (let dx = 0; dx < colSpan; dx++)
            (grid[y + dy] = grid[y + dy] || [])[x + dx] = dy || dx ? '' : text;
        x += colSpan;
      }
      if (y == 0) hasHeader = [...row.cells].every((cell) => cell.tagName == 'TH');
    });
    for (let y = grid.length - 1; y > 0; y--) if (grid[y].every((text) => !text)) grid.splice(y, 1);
    if (!grid.length) return '';
    const width = Math.max(...grid.map((row) => row.length)),
      line = (row) =>
        '| ' + Array.from({ length: width }, (_, i) => row[i] ?? '').join(' | ') + ' |';
    const separator = line(Array(width).fill('---'));
    return hasHeader
      ? [line(grid[0]), separator, ...grid.slice(1).map(line)].join('\n')
      : [line(Array(width).fill('')), separator, ...grid.map(line)].join('\n');
  };

  const fence = (code, language) => {
    const marker = code.includes('```') ? '~~~~' : '```';
    return marker + (language || '') + '\n' + code + '\n' + marker;
  };

  // Code macro: SyntaxHighlighter lines, the newer `[data-code-lang] > code` block, or a plain pre.
  const renderCodePanel = (panel) => {
    const highlighter = panel.querySelector('.syntaxhighlighter');
    let code,
      language = '';
    if (highlighter) {
      code = [...highlighter.querySelectorAll('.code .line')]
        .map((line) => line.textContent)
        .join('\n');
      language =
        [...highlighter.classList].find(
          (name) => !['syntaxhighlighter', 'nogutter', 'collapsed', 'printing'].includes(name),
        ) || '';
    } else if (panel.querySelector('[data-code-lang]>code')) {
      const block = panel.querySelector('[data-code-lang]>code');
      code = block.textContent.replace(/ /g, ' ').replace(/\n$/, '');
      language = block.parentElement.dataset.codeLang;
    } else {
      const pre = panel.querySelector('pre');
      code = pre ? pre.textContent.replace(/\n$/, '') : '';
      const brush = ((pre && pre.getAttribute('data-syntaxhighlighter-params')) || '').match(
        /brush:\s*([\w+#-]+)/,
      );
      if (brush) language = brush[1];
    }
    if (language == 'text' || language == 'none' || language == 'plain') language = '';
    const header = panel.querySelector(':scope>.codeHeader');
    return (
      header && header.textContent.trim() ? ['**' + header.textContent.trim() + '**'] : []
    ).concat(fence(code, language));
  };

  const ALERT_TYPES = { information: 'NOTE', tip: 'TIP', note: 'WARNING', warning: 'CAUTION' };
  const alertBody = (blocks, type) => (type ? '[!' + type + ']\n' : '') + blocks.join('\n\n');
  const quote = (text) => text.replace(/^/gm, '> ');

  // Markdown blocks for one block element.
  const renderBlock = (element) => {
    const tag = element.tagName,
      classes = element.classList;
    if (/^H[1-6]$/.test(tag))
      return cellDepth ? ['**' + headingText(element) + '**'] : [renderHeading(element)];
    if (tag == 'P') {
      const text = renderInline(element).trim();
      return text ? [text] : [];
    }
    if (tag == 'UL' || tag == 'OL') return [renderList(element)];
    if (tag == 'TABLE')
      return cellDepth ? [renderChildren(element).join(' ')] : [renderTable(element)];
    if (tag == 'HR') return ['---'];
    if (tag == 'PRE') return [fence(element.textContent.replace(/\n$/, ''), '')];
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
    if (tag == 'BLOCKQUOTE') return [quote(renderChildren(element).join('\n\n'))];
    if (tag == 'DIV') {
      if (classes.contains('code') && classes.contains('panel')) return renderCodePanel(element);
      if (classes.contains('preformatted')) {
        const pre = element.querySelector('pre');
        return pre ? [fence(pre.textContent.replace(/\n$/, ''), '')] : [];
      }
      if (classes.contains('confluence-information-macro')) {
        const kind = [...classes]
          .map((name) => name.replace('confluence-information-macro-', ''))
          .find((name) => ALERT_TYPES[name]);
        const title = element.querySelector(':scope>.title');
        const body = element.querySelector('.confluence-information-macro-body') || element;
        return [
          quote(
            alertBody(
              (title ? ['**' + title.textContent.trim() + '**'] : []).concat(renderChildren(body)),
              cellDepth ? '' : ALERT_TYPES[kind],
            ),
          ),
        ];
      }
      if (classes.contains('expand-container')) {
        const title = element.querySelector('.expand-control-text'),
          body = element.querySelector('.expand-content');
        return (title ? ['**' + title.textContent.trim() + '**'] : []).concat(
          body ? renderChildren(body) : [],
        );
      }
      if (classes.contains('panel') && !classes.contains('code')) {
        const header = element.querySelector(':scope>.panelHeader'),
          body = element.querySelector(':scope>.panelContent') || element;
        return [
          quote(
            alertBody(
              (header && header.textContent.trim()
                ? ['**' + header.textContent.trim() + '**']
                : []
              ).concat(renderChildren(body)),
            ),
          ),
        ];
      }
    }
    return renderChildren(element);
  };

  // Markdown blocks for an element's children: inline runs are joined into one block.
  const renderChildren = (parent) => {
    const blocks = [];
    let inline = '';
    const flushInline = () => {
      const text = inline.replace(/^(\s|  \n)+|(\s|  \n)+$/g, '');
      if (text) blocks.push(text);
      inline = '';
    };
    for (const child of parent.childNodes) {
      if (child.nodeType == 1 && child.matches(SKIP)) continue;
      if (child.nodeType == 1 && BLOCK_TAGS.has(child.tagName)) {
        flushInline();
        blocks.push(...renderBlock(child));
      } else inline += renderInline(child);
    }
    flushInline();
    return blocks;
  };

  const contentRoot = () =>
    document.querySelector('#main-content.wiki-content') || document.querySelector('.wiki-content');
  const pageUrl = () => location.href.split('#')[0];

  const pageMarkdown = () => {
    const content = contentRoot();
    if (!content) return '';
    const title = (document.querySelector('#title-text') || {}).textContent || document.title;
    return (
      ['# ' + title.trim(), 'Source: ' + pageUrl(), ...renderChildren(content)].join('\n\n') + '\n'
    );
  };

  // The heading and its following siblings, up to the next heading of equal or higher rank,
  // whether bare or nested in a sibling.
  const sectionMarkdown = (heading) => {
    const level = +heading.tagName[1],
      section = document.createElement('div');
    let element = heading;
    while (element) {
      if (element != heading) {
        if (/^H[1-6]$/.test(element.tagName) && +element.tagName[1] <= level) break;
        const nested =
          element.querySelector &&
          [...element.querySelectorAll(HEADINGS)].find((inner) => +inner.tagName[1] <= level);
        if (nested) break;
      }
      section.appendChild(element.cloneNode(true));
      element = element.nextElementSibling;
    }
    return (
      [
        'Source: ' + pageUrl() + (heading.id ? '#' + heading.id : ''),
        ...renderChildren(section),
      ].join('\n\n') + '\n'
    );
  };

  try {
    unsafeWindow.c2m = pageMarkdown;
    unsafeWindow.c2mSection = sectionMarkdown;
  } catch {}
  const content = contentRoot();
  if (!content || document.getElementById('c2m')) return;

  const copyText = async (text) =>
    typeof GM_setClipboard == 'function'
      ? GM_setClipboard(text, 'text')
      : await navigator.clipboard.writeText(text);

  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLES }));

  const flash = (button, ok) => {
    const name = ok ? 'c2m-ok' : 'c2m-fail';
    button.classList.add(name);
    setTimeout(() => button.classList.remove(name), FLASH_MS);
  };

  content.querySelectorAll(HEADINGS).forEach((heading) => {
    if (heading.closest('table')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.title = TOOLTIP;
    button.className = 'c2m-s';
    button.innerHTML = COPY_ICON;
    button.onclick = async (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await copyText(sectionMarkdown(heading));
        flash(button, 1);
      } catch {
        flash(button, 0);
      }
    };
    heading.appendChild(button);
  });

  const pageButton = document.createElement('a');
  pageButton.id = 'c2m';
  pageButton.href = '#';
  pageButton.className = 'aui-button aui-button-subtle';
  pageButton.innerHTML = '<span>' + COPY_ICON + ' <span class="c2m-t">' + LABEL + '</span></span>';
  const label = () => pageButton.querySelector('.c2m-t');
  pageButton.onclick = async (event) => {
    event.preventDefault();
    const markdown = pageMarkdown();
    try {
      await copyText(markdown);
      label().textContent = COPIED(markdown.length);
    } catch {
      label().textContent = FAILED;
    }
    setTimeout(() => (label().textContent = LABEL), LABEL_MS);
  };
  const menuBar = document.querySelector('#navigation .ajs-menu-bar');
  if (menuBar) {
    const item = document.createElement('li');
    item.className = 'ajs-button normal';
    item.appendChild(pageButton);
    menuBar.prepend(item);
  } else {
    const title = document.querySelector('#title-text');
    (title || content).insertAdjacentElement(title ? 'afterend' : 'beforebegin', pageButton);
  }
})();
