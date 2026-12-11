// node --test tests/: the Learn guides build, have real content, and every internal link resolves.
import test from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { buildLearn } from '../scripts/build-learn.mjs';

test('the Learn guides build into real pages with working links', () => {
  const out = mkdtempSync(`${tmpdir()}/learn-`);
  const guides = buildLearn(out);
  assert.ok(guides.length >= 8, 'at least eight guides');
  const pages = new Set(['/', '/learn/', '/privacy', ...guides.map((g) => `/learn/${g.slug}`)]);
  for (const p of ['about', 'contact', 'how-to-play', 'glossary']) { assert.ok(existsSync(`${out}/${p}.html`), `${p} page built`); pages.add(`/${p}`); }
  for (const g of guides) {
    const words = g.body.split(/\s+/).length;
    assert.ok(words >= 700 && words <= 1600, `${g.slug} is a full guide but still readable (${words} words)`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(g.updated || ''), `${g.slug} has an updated date`);
    assert.ok(g.html.includes('class="pic"'), `${g.slug} has an illustration`);
    const html = readFileSync(`${out}/learn/${g.slug}.html`, 'utf8');
    assert.ok(html.includes(`<link rel="canonical" href="https://howtostartup.party/learn/${g.slug}">`));
    assert.ok(!/claude|anthropic/i.test(html));
    for (const [, href] of html.matchAll(/href="(\/[^"#]*)"/g)) {
      if (/\.(svg|png|jpg|css|js)$/.test(href)) continue;
      assert.ok(pages.has(href), `${g.slug} links to ${href}, which doesn't exist`);
    }
  }
  for (const p of ['about', 'contact', 'how-to-play', 'glossary']) {
    const html = readFileSync(`${out}/${p}.html`, 'utf8');
    for (const [, href] of html.matchAll(/href="(\/[^"#]*)"/g)) if (!/\.(svg|png|jpg|css|js)$/.test(href)) assert.ok(pages.has(href), `${p} links to ${href}, which doesn't exist`);
  }
  assert.ok(existsSync(`${out}/learn/index.html`) && existsSync(`${out}/sitemap.xml`) && existsSync(`${out}/robots.txt`));
  const ui = readFileSync(new URL('../js/clicker-ui.js', import.meta.url), 'utf8');
  for (const g of guides) assert.ok(ui.includes(`['${g.slug}',`), `the in-game menu lists ${g.slug}`);
  assert.ok(readdirSync(`${out}/learn`).length === guides.length + 1);
});
