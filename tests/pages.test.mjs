// The site pages AdSense reviewers (and people) look for exist, have real content, and are linked from everywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildLearn } from '../scripts/build-learn.mjs';

test('About, How to play, Contact and Glossary pages are built, linked and in the sitemap', () => {
  const out = mkdtempSync(join(tmpdir(), 'hts-'));
  const guides = buildLearn(out);
  const words = (f) => readFileSync(join(out, f), 'utf8').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  for (const [page, min] of [['about', 250], ['how-to-play', 600], ['contact', 150], ['glossary', 500]]) {
    assert.ok(words(`${page}.html`) >= min, `${page} has real content`);
    assert.ok(readFileSync(join(out, 'sitemap.xml'), 'utf8').includes(`/${page}</loc>`), `${page} in the sitemap`);
  }
  const guidePage = readFileSync(join(out, `learn/${guides[0].slug}.html`), 'utf8');
  for (const href of ['/about', '/contact', '/how-to-play', '/glossary', '/privacy']) assert.ok(guidePage.includes(`href="${href}"`), `guides link to ${href}`);
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const href of ['about', 'contact', 'how-to-play', 'glossary', 'privacy', 'learn/']) assert.ok(home.includes(`href="${href}"`), `homepage links to ${href}`);
  assert.ok(guides.length >= 15, 'at least 15 guides');
  const ui = readFileSync(new URL('../js/clicker-ui.js', import.meta.url), 'utf8');
  for (const g of guides) assert.ok(ui.includes(`['${g.slug}',`), `${g.slug} is in the in-game menu`);
});
