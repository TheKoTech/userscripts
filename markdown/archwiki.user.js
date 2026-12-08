// ==UserScript==
// @name         ArchWiki Copy as Markdown
// @namespace    a2m
// @version      2
// @match        https://wiki.archlinux.org/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==
(() => {
  // How the copy buttons look and read. Edit freely: STYLES is added to the page as one <style>.
  const STYLES = `
    .a2m-row { display: flex; align-items: center; }
    .a2m-s { margin: 0 auto 0 .75em; min-width: 0; padding: 4px 6px; flex: none; }
    .a2m-s svg { width: 18px; height: 18px; }
    #mw-content-text .a2m-ok { color: #14866d; }
    #mw-content-text .a2m-fail { color: #d33; }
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
  const SKIP = '.mw-editsection,style,script,meta,.mw-cite-backlink';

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
    if (tag == 'A') {
      const text = children().trim();
      if (!text) return '';
      return node.getAttribute('href') ? `[${text}](${node.href})` : text;
    }
    if (tag == 'IMG') return node.alt || '';
    return children();
  };

  const LANGUAGE_BY_EXTENSION = {
    sh: 'sh',
    bash: 'sh',
    zsh: 'sh',
    py: 'python',
    js: 'js',
    json: 'json',
    yml: 'yaml',
    yaml: 'yaml',
    xml: 'xml',
    html: 'html',
    css: 'css',
    toml: 'toml',
    c: 'c',
    h: 'c',
    lua: 'lua',
    conf: 'ini',
    ini: 'ini',
    service: 'ini',
    timer: 'ini',
    socket: 'ini',
    mount: 'ini',
    target: 'ini',
    path: 'ini',
    network: 'ini',
    netdev: 'ini',
    link: 'ini',
    rules: 'ini',
    vmx: 'ini',
  };

  // Fence language from a shebang, the filename's extension, or a shell prompt.
  const fenceLanguage = (code, filename) => {
    if (/^#!.*\b(ba|z|da)?sh\b/.test(code)) return 'sh';
    if (/^#!.*python/.test(code)) return 'python';
    const extension = filename.match(/\.([A-Za-z0-9]+)$/);
    if (extension && LANGUAGE_BY_EXTENSION[extension[1].toLowerCase()])
      return LANGUAGE_BY_EXTENSION[extension[1].toLowerCase()];
    if (!filename && /^[$#] \S/.test(code)) return 'sh';
    return '';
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

  // Markdown blocks for one block element.
  const renderBlock = (element) => {
    const tag = element.tagName;
    if (/^H[1-6]$/.test(tag)) return [renderHeading(element)];
    if (tag == 'DIV' && element.classList.contains('mw-heading')) {
      const heading = element.querySelector('h1,h2,h3,h4,h5,h6');
      return heading ? [renderHeading(heading)] : [];
    }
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
    if (
      tag == 'BLOCKQUOTE' ||
      (tag == 'DIV' && element.classList.contains('archwiki-template-box'))
    )
      return [renderChildren(element).join('\n\n').replace(/^/gm, '> ')];
    return renderChildren(element);
  };

  // Markdown blocks for an element's children: inline runs are joined into one block.
  const renderChildren = (parent) => {
    const blocks = [];
    let inline = '',
      // A `pre` styled `border-bottom: none` holds the filename of the code block after it.
      pendingFilename = null;
    const flushInline = () => {
      const text = inline.trim();
      if (text) blocks.push(text);
      inline = '';
    };
    for (const child of parent.childNodes) {
      if (child.nodeType == 1 && BLOCK_TAGS.has(child.tagName) && !child.matches(SKIP)) {
        flushInline();
        if (child.tagName == 'PRE') {
          const code = child.textContent.replace(/\n$/, '');
          if (/border-bottom:\s*none/.test(child.getAttribute('style') || '')) {
            pendingFilename = code;
            continue;
          }
          const filename =
            pendingFilename != null ? pendingFilename.replace(/\s+/g, ' ').trim() : '';
          blocks.push(
            '```' +
              [fenceLanguage(code, filename), filename].filter(Boolean).join(' ') +
              '\n' +
              code +
              '\n```',
          );
          pendingFilename = null;
          continue;
        }
        blocks.push(...renderBlock(child));
      } else inline += renderInline(child);
    }
    flushInline();
    return blocks;
  };

  const pageMarkdown = () => {
    const content = document.getElementById('mw-content-text'),
      title = document.getElementById('firstHeading');
    if (!content || !title) return '';
    const categories = [...document.querySelectorAll('#mw-normal-catlinks li a')].map(
      (link) => link.textContent,
    );
    return (
      [
        '# ' + title.textContent.trim(),
        'Source: ' + location.href.split('#')[0],
        ...renderChildren(content),
        categories.length ? 'Categories: ' + categories.join(', ') : '',
      ]
        .filter(Boolean)
        .join('\n\n') + '\n'
    );
  };

  try {
    unsafeWindow.a2m = pageMarkdown;
  } catch {}
  if (
    !document.querySelector('#mw-content-text .mw-parser-output') ||
    document.getElementById('a2m')
  )
    return;

  const copyText = async (text) =>
    typeof GM_setClipboard == 'function'
      ? GM_setClipboard(text, 'text')
      : await navigator.clipboard.writeText(text);

  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLES }));

  // The heading wrapper and its following siblings, up to the next heading of equal or higher rank.
  const sectionMarkdown = (wrapper) => {
    const heading = wrapper.querySelector('h1,h2,h3,h4,h5,h6'),
      level = +heading.tagName[1],
      section = document.createElement('div');
    let element = wrapper;
    while (element) {
      if (element != wrapper && element.classList && element.classList.contains('mw-heading')) {
        const next = element.querySelector('h1,h2,h3,h4,h5,h6');
        if (next && +next.tagName[1] <= level) break;
      }
      section.appendChild(element.cloneNode(true));
      element = element.nextElementSibling;
    }
    return (
      [
        'Source: ' + location.href.split('#')[0] + '#' + heading.id,
        ...renderChildren(section),
      ].join('\n\n') + '\n'
    );
  };

  const flash = (button, ok) => {
    const name = ok ? 'a2m-ok' : 'a2m-fail';
    button.classList.add(name);
    setTimeout(() => button.classList.remove(name), FLASH_MS);
  };

  document.querySelectorAll('#mw-content-text .mw-heading').forEach((wrapper) => {
    const heading = wrapper.querySelector('h1,h2,h3,h4,h5,h6');
    if (!heading) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.title = TOOLTIP;
    button.className = 'a2m-s cdx-button cdx-button--weight-quiet cdx-button--icon-only';
    button.innerHTML = COPY_ICON;
    button.onclick = async () => {
      try {
        await copyText(sectionMarkdown(wrapper));
        flash(button, 1);
      } catch {
        flash(button, 0);
      }
    };
    wrapper.classList.add('a2m-row');
    heading.after(button);
  });

  const pageButton = document.createElement('button');
  pageButton.id = 'a2m';
  pageButton.type = 'button';
  pageButton.className = 'cdx-button cdx-button--weight-quiet cdx-button--action-progressive';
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
  const languageButton = document.getElementById('p-lang-btn'),
    title = document.getElementById('firstHeading');
  languageButton ? languageButton.before(pageButton) : title && title.after(pageButton);
})();
