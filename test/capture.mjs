// Output test: loads saved pages under their real URLs, runs the userscripts on them
// and compares what they copy (the page hook, a2m() or c2m(), and every section button) with the expected
// strings in reference/expected/. Pages and expected output are third-party
// content, so both live in the gitignored reference/ folder.
//
//   npm test                 compare
//   npm run test:update      record the current output as expected
//   CHROMIUM=/path npm test  another Chromium (default /usr/bin/chromium)
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
const ref = join(root, 'reference');

// Hook and button names per script family; `section` is the per-heading hook, if any.
const A2M = { page: 'a2m', pageButton: '#a2m', sectionButton: '.a2m-s' };
const C2M = { page: 'c2m', pageButton: '#c2m', sectionButton: '.c2m-s', section: 'c2mSection' };

// `scripts` are injected in order, like @require then the entry script.
// `download`: fetched once into `file` when missing (no snapshot was saved by hand).
const fixtures = [
  {
    name: 'archwiki-systemd',
    url: 'https://wiki.archlinux.org/title/Systemd',
    file: 'archwiki-systemd.html',
    download: true,
    scripts: ['markdown/archwiki.user.js'],
    hooks: A2M,
  },
  {
    name: 'archwiki-dual-boot',
    url: 'https://wiki.archlinux.org/title/Dual_boot_with_Windows',
    file: 'Dual boot with Windows - ArchWiki.html',
    scripts: ['markdown/archwiki.user.js'],
    hooks: A2M,
  },
  {
    name: 'fluxer-kubernetes',
    url: 'https://docs.fluxer.app/operator/kubernetes/',
    file: 'Kubernetes _ Fluxer API - kubernetes.html',
    scripts: ['markdown/fluxer.user.js'],
    hooks: A2M,
  },
  {
    name: 'fluxer-authentication',
    url: 'https://docs.fluxer.app/http-api/authentication/',
    file: 'Kubernetes _ Fluxer API - authentication.html',
    scripts: ['markdown/fluxer.user.js'],
    hooks: A2M,
  },
  {
    // After the 2026-12 redesign and the move to docs.fluxer.com; has Starlight tabs.
    name: 'fluxer-docker',
    url: 'https://docs.fluxer.com/operator/docker/',
    file: 'Docker _ Fluxer docs.html',
    scripts: ['markdown/fluxer.user.js'],
    hooks: A2M,
  },
];

// Saved Confluence pages (work wiki) are found by their canonical link, so no page address
// or identifier is written in this published file.
for (const file of (await readdir(ref)).filter((f) => f.endsWith('.html')).sort()) {
  const url = (await readFile(join(ref, file), 'utf8')).match(
    /<link rel="canonical" href="(https:\/\/wiki\.maxim-team\.ru\/[^"]+)"/,
  )?.[1];
  if (url)
    fixtures.push({
      name: 'confluence-' + url.match(/\/pages\/(\d+)/)[1],
      url,
      file,
      scripts: ['markdown/confluence.user.js'],
      hooks: C2M,
    });
}

// Stands in for Violentmonkey: GM_setClipboard records each copy, unsafeWindow is the page.
const stub = () => {
  window.__copies = [];
  window.GM_setClipboard = (text) => window.__copies.push(text);
  window.unsafeWindow = window;
};

async function capture(browser, fixture) {
  const path = join(ref, fixture.file);
  if (!existsSync(path)) {
    if (!fixture.download) throw new Error(`missing ${path}`);
    const response = await fetch(fixture.url);
    if (!response.ok) throw new Error(`${fixture.url}: HTTP ${response.status}`);
    await writeFile(path, await response.text());
    console.log(`saved ${fixture.url} to ${path}`);
  }
  const page = await browser.newPage();
  // Only the saved document loads; every other request is refused, so runs are offline and repeatable.
  await page.route('**/*', (route) =>
    route.request().url() === fixture.url
      ? route.fulfill({ path, contentType: 'text/html' })
      : route.abort(),
  );
  await page.addInitScript(stub);
  await page.goto(fixture.url, { waitUntil: 'load' });
  // A page saved with the userscript installed holds its dead buttons: remove them first.
  await page.evaluate(
    ({ pageButton, sectionButton }) =>
      document.querySelectorAll(`${pageButton},${sectionButton}`).forEach((b) => b.remove()),
    fixture.hooks,
  );
  for (const script of fixture.scripts) await page.addScriptTag({ path: join(root, script) });

  const { hooks } = fixture;
  const files = { 'page.md': await page.evaluate((hook) => window[hook](), hooks.page) };
  const pageButtons = await page.locator(hooks.pageButton).count();
  if (pageButtons !== 1) throw new Error(`${fixture.name}: ${pageButtons} page buttons`);
  const buttons = page.locator(hooks.sectionButton);
  const sectionButtons = await buttons.count();
  for (let i = 0; i < sectionButtons; i++) {
    await buttons.nth(i).evaluate((b) => b.click());
    const text = await page.evaluate(() => window.__copies.at(-1));
    // The section hook, called on the button's heading, returns the same string.
    if (
      hooks.section &&
      (await buttons
        .nth(i)
        .evaluate((b, hook) => window[hook](b.closest('h1,h2,h3,h4,h5,h6')), hooks.section)) !==
        text
    )
      throw new Error(`${fixture.name}: section button ${i + 1} and ${hooks.section}() differ`);
    const id = decodeURIComponent(text.match(/^Source: [^#\n]*(?:#(.*))?/)[1] ?? '');
    files[`section-${String(i + 1).padStart(3, '0')}-${id.replace(/[^\w.-]+/g, '_')}.md`] = text;
  }
  // The whole-page button copies the same string as the page hook.
  await page.locator(hooks.pageButton).evaluate((b) => b.click());
  if ((await page.evaluate(() => window.__copies.at(-1))) !== files['page.md'])
    throw new Error(`${fixture.name}: page button and ${hooks.page}() differ`);
  await page.close();
  return files;
}

const update = process.argv.includes('--update');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
});
let failed = false;
try {
  for (const fixture of fixtures) {
    const files = await capture(browser, fixture);
    const dir = join(ref, 'expected', fixture.name);
    if (update) {
      await rm(dir, { recursive: true, force: true });
      await mkdir(dir, { recursive: true });
      for (const [name, text] of Object.entries(files)) await writeFile(join(dir, name), text);
      console.log(`${fixture.name}: recorded ${Object.keys(files).length} outputs`);
      continue;
    }
    const expected = existsSync(dir) ? (await readdir(dir)).sort() : [];
    const actual = Object.keys(files).sort();
    const problems = [];
    const list = (names) =>
      names.slice(0, 5).join(', ') + (names.length > 5 ? `, … (${names.length})` : '');
    const missing = expected.filter((n) => !actual.includes(n));
    const extra = actual.filter((n) => !expected.includes(n));
    if (missing.length) problems.push(`missing outputs: ${list(missing)}`);
    if (extra.length) problems.push(`unexpected outputs: ${list(extra)}`);
    for (const name of actual.filter((n) => expected.includes(n))) {
      const want = await readFile(join(dir, name), 'utf8');
      if (want === files[name]) continue;
      const a = want.split('\n'),
        b = files[name].split('\n');
      const line = a.findIndex((l, i) => l !== b[i]);
      problems.push(
        `${name}, line ${line + 1}:\n  expected ${JSON.stringify(a[line])}\n  got      ${JSON.stringify(b[line])}`,
      );
    }
    if (problems.length) failed = true;
    console.log(
      problems.length
        ? `${fixture.name}: FAIL\n${problems.join('\n')}`
        : `${fixture.name}: ${actual.length} outputs match`,
    );
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
