// Turns content/learn/*.md into plain, fast, crawlable pages at /learn/..., plus a guide index, sitemap.xml and robots.txt.
// The markdown is a small, safe subset: ## headings, paragraphs, - and 1. lists, **bold**, *italic*, [links](/url) and *notes*.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Illustrations reuse the game's own doodle art (js/clicker-art.js draws everything as SVG).
globalThis.window = globalThis;
const require = createRequire(import.meta.url);
require('../js/clicker-core.js'); require('../js/clicker-art.js');
const ART = globalThis.ART;
/** 'bulby', 'idea:5', 'mom', 'cfo', 'jesus', 'investor:shark', 'real:cafe', 'icon:piggy' or any hire id like 'granny'. */
function character(name) {
  const [kind, id] = name.split(':');
  const fn = id == null ? (kind === 'bulby' ? ART.bulby : ART[kind] && typeof ART[kind] === 'function' ? ART[kind] : ART.sprite[kind])
    : kind === 'idea' ? ART.idea[Number(id)] : kind === 'investor' ? ART.investor[id] : kind === 'real' ? ART.real[id] : kind === 'icon' ? ART.icon[id] : null;
  if (typeof fn !== 'function') throw new Error(`Unknown character "${name}"`);
  return fn();
}
/** [[pic scene=garage chars=granny,robot | Caption]] -> an illustrated figure. */
function picture(spec) {
  const m = /^\[\[pic scene=(\w+) chars=([\w:,]+) \| (.+)\]\]$/.exec(spec.trim());
  if (!m) throw new Error(`Bad picture: ${spec}`);
  const [, scene, chars, caption] = m;
  if (!ART.scene[scene]) throw new Error(`Unknown scene "${scene}"`);
  const people = chars.split(',').map((c) => `<span class="${/^(bulby|idea:)/.test(c) ? 'big' : ''}">${character(c)}</span>`).join('');
  return `<figure class="pic"><div class="stagepic" aria-hidden="true"><div class="bg">${ART.scene[scene]()}</div><div class="chars">${people}</div></div><figcaption>${inline(caption)}</figcaption></figure>`;
}

const SITE = 'https://howtostartup.party';
/** '2026-12-11' -> '11 December 2026'. */
const niceDate = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`Bad date "${iso}"`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (t) => esc(t)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, url) => `<a href="${url.replace(/"/g, '')}">${txt}</a>`);

function markdown(src) {
  const out = []; let list = null, para = [];
  const flushPara = () => { if (para.length) { const t = para.join(' '); out.push(/^\*[^*].*\*$/.test(t) ? `<p class="note">${inline(t.slice(1, -1))}</p>` : `<p>${inline(t)}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
  for (const raw of src.split('\n')) {
    const line = raw.trimEnd();
    let m;
    if (line.startsWith('[[pic ')) { flushPara(); flushList(); out.push(picture(line)); continue; }
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if ((m = /^(#{2,3}) (.+)$/.exec(line))) { flushPara(); flushList(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if ((m = /^- (.+)$/.exec(line))) { flushPara(); if (!list || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = /^\d+\. (.+)$/.exec(line))) { flushPara(); if (!list || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    flushList(); para.push(line.trim());
  }
  flushPara(); flushList();
  return out.join('\n');
}

function readGuides(dir) {
  return readdirSync(dir).filter((f) => /^\d+-[a-z0-9-]+\.md$/.test(f)).sort().map((f) => {
    const text = readFileSync(`${dir}/${f}`, 'utf8');
    const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
    if (!m) throw new Error(`${f}: missing front matter`);
    const meta = Object.fromEntries(m[1].split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
    for (const k of ['title', 'short', 'description', 'game', 'icon']) if (!meta[k]) throw new Error(`${f}: missing ${k}`);
    const body = m[2].trim();
    return { ...meta, slug: f.replace(/^\d+-/, '').replace(/\.md$/, ''), body, html: markdown(body), minutes: Math.max(2, Math.round(body.split(/\s+/).length / 200)) };
  });
}

const CSS = `
:root{--sky:#7fd6ff;--sun:#ffd23f;--pink:#ff4f9a;--ink:#161616;--paper:#fffaf0;--muted:#6b5f86;--soft:#fff6cc}
*{box-sizing:border-box}
body{margin:0;background:var(--sky);color:var(--ink);font:18px/1.65 Nunito,ui-rounded,system-ui,sans-serif}
a{color:#c41d63}
.bar{display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--sun);border-bottom:3px solid var(--ink);position:sticky;top:0;z-index:5}
.bar .brand{display:flex;align-items:center;gap:8px;font:700 19px Fredoka,system-ui,sans-serif;color:var(--ink);text-decoration:none;flex:1}
.bar .brand img{width:30px;height:30px}
.play{background:var(--pink);color:#fff;border:3px solid var(--ink);border-radius:99px;padding:4px 14px;font:700 15px Fredoka,system-ui,sans-serif;text-decoration:none;box-shadow:0 3px 0 var(--ink);white-space:nowrap}
.adbar{display:flex;align-items:center;justify-content:center;gap:6px;height:54px;padding:2px 0;background:#fff8e1;border-bottom:3px solid var(--ink)}
.adbar[hidden]{display:none}.adlabel{font:600 10px Nunito,sans-serif;color:var(--muted);text-transform:uppercase}.adslot{width:320px;height:50px;max-width:calc(100% - 40px);overflow:hidden}
main{max-width:760px;margin:18px auto 30px;padding:0 12px}
article,.card{background:var(--paper);border:3px solid var(--ink);border-radius:20px;box-shadow:0 5px 0 var(--ink);padding:20px 24px}
.crumbs{font-size:14px;color:var(--muted);margin:0 0 6px}.crumbs a{color:var(--muted)}
h1{font:700 clamp(26px,5vw,36px)/1.15 Fredoka,system-ui,sans-serif;margin:0 0 6px}
h2{font:700 23px/1.25 Fredoka,system-ui,sans-serif;margin:28px 0 6px}
h3{font:700 19px/1.3 Fredoka,system-ui,sans-serif;margin:20px 0 4px}
.meta{color:var(--muted);font-size:15px;margin:0 0 14px}
.lede{font-size:19px}
ul,ol{padding-left:24px}li{margin:4px 0}
.note{font-size:15px;color:var(--muted);border-top:2px dashed #d9cfee;padding-top:10px;margin-top:22px}
.game{background:var(--soft);border:2px dashed var(--ink);border-radius:14px;padding:12px 16px;margin:24px 0 6px;font-size:16px}
.game b{font-family:Fredoka,system-ui,sans-serif}
.nav{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;margin:18px 0}
.nav a{flex:1 1 240px;background:#fff;border:3px solid var(--ink);border-radius:14px;padding:10px 14px;text-decoration:none;color:var(--ink);box-shadow:0 3px 0 var(--ink);font-size:16px}
.nav small{display:block;color:var(--muted);font-size:13px}
.pic{margin:18px 0}
.stagepic{position:relative;height:200px;border:3px solid var(--ink);border-radius:16px;overflow:hidden;background:#fff}
.stagepic .bg{position:absolute;inset:0}.stagepic .bg svg{width:100%;height:100%;display:block}
.stagepic .chars{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;align-items:flex-end;gap:6px;padding:0 8px}
.stagepic .chars span{width:72px;flex:none}.stagepic .chars span.big{width:104px}
.stagepic .chars svg{width:100%;height:auto;display:block}
.pic figcaption{font-size:15px;color:var(--muted);text-align:center;margin-top:6px;line-height:1.4}
@media (max-width:600px){.stagepic{height:170px}.stagepic .chars span{width:56px}.stagepic .chars span.big{width:84px}}
.guides{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:8px}
.guides a{display:block;background:#fff;border:3px solid var(--ink);border-radius:14px;padding:12px 16px;text-decoration:none;color:var(--ink);box-shadow:0 3px 0 var(--ink)}
.guides a{display:grid;grid-template-columns:56px 1fr;column-gap:12px;align-items:center}.guides .gi{grid-row:span 2;width:56px}.guides .gi svg{width:100%;height:auto;display:block}
.guides b{font-family:Fredoka,system-ui,sans-serif;font-size:19px}.guides span{display:block;color:var(--muted);font-size:15px;line-height:1.45;margin-top:2px}
footer{max-width:760px;margin:0 auto 30px;padding:0 14px;font-size:14px;color:#1d3b4d;text-align:center}footer nav{margin-bottom:6px;font-size:15px;line-height:1.9}
footer a{color:#1d3b4d}
@media (max-width:600px){.bar .sub{display:none}.bar .brand{font-size:17px}body{font-size:17px}article,.card{padding:16px 16px}.bar{padding:6px 10px}}
`;

/** The links every page shows at the bottom (the game's homepage shows the same set). */
export const SITE_LINKS = [['/', 'Play the game'], ['/how-to-play', 'How to play'], ['/learn/', 'Guides'], ['/glossary', 'Glossary'], ['/about', 'About'], ['/contact', 'Contact'], ['/privacy', 'Privacy policy']]
  .map(([href, label]) => `<a href="${href}">${label}</a>`).join(' · ');

const page = ({ title, description, path, body }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="article"><meta property="og:site_name" content="How to Startup">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffd23f">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5359439544212007" crossorigin="anonymous"></script>
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@600;800&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<header class="bar"><a class="brand" href="/learn/"><img src="/icon.svg" alt="">How to Startup<span class="sub"> · Learn</span></a><a class="play" href="/">Play the game</a></header>
<aside class="adbar" id="adbar" hidden aria-label="Advertisement"><span class="adlabel">Ad</span><div class="adslot"></div></aside>
<main>
${body}
</main>
<footer><nav aria-label="Site">${SITE_LINKS}</nav>General information to help you get started, not legal, tax or financial advice.</footer>
<script src="/js/ads-config.js"></script>
<script src="/js/ads.js"></script>
</body>
</html>
`;

/** Site pages (About, How to play, Contact, Glossary) from content/pages/*.md, served at /<name>. */
function buildPages(out, dir) {
  return readdirSync(dir).filter((f) => /^[a-z0-9-]+\.md$/.test(f)).sort().map((f) => {
    const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(`${dir}/${f}`, 'utf8'));
    if (!m) throw new Error(`${f}: missing front matter`);
    const meta = Object.fromEntries(m[1].split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
    for (const k of ['title', 'description']) if (!meta[k]) throw new Error(`${f}: missing ${k}`);
    const slug = f.replace(/\.md$/, ''), html = markdown(m[2].trim());
    const body = `<article>\n<h1>${esc(meta.title)}</h1>\n${html.replace('<p>', '<p class="lede">')}\n</article>`;
    writeFileSync(`${out}/${slug}.html`, page({ title: `${meta.title} · How to Startup`, description: meta.description, path: `/${slug}`, body }));
    return { ...meta, slug, words: m[2].split(/\s+/).length };
  });
}

export function buildLearn(out, dir = 'content/learn', pagesDir = 'content/pages') {
  const pages = buildPages(out, pagesDir);
  const guides = readGuides(dir);
  mkdirSync(`${out}/learn`, { recursive: true });
  guides.forEach((g, i) => {
    const prev = guides[i - 1], next = guides[i + 1];
    const nav = `<nav class="nav" aria-label="More guides">${prev ? `<a href="/learn/${prev.slug}"><small>Previous</small>${esc(prev.short)}</a>` : ''}${next ? `<a href="/learn/${next.slug}"><small>Next</small>${esc(next.short)}</a>` : `<a href="/learn/"><small>Done!</small>See all guides</a>`}</nav>`;
    const body = `<article>
<p class="crumbs"><a href="/learn/">Learn</a> · Guide ${i + 1} of ${guides.length}</p>
<h1>${esc(g.title)}</h1>
<p class="meta">${g.author ? `By ${esc(g.author)} · ` : ''}${g.updated ? `Updated <time datetime="${esc(g.updated)}">${niceDate(g.updated)}</time> · ` : ''}${g.minutes} minute read · Plain English, no jargon</p>
${g.html.replace('<p>', '<p class="lede">')}
<div class="game"><b>Try it in the game:</b> ${inline(g.game)} <a href="/">Play How to Startup</a></div>
</article>
${nav}`;
    writeFileSync(`${out}/learn/${g.slug}.html`, page({ title: `${g.title} · How to Startup`, description: g.description, path: `/learn/${g.slug}`, body }));
  });
  const index = `<div class="card">
<h1>Learn how to start a startup</h1>
<p class="lede">Plain-English guides for anyone curious about starting a business. No jargon, no hype: just the steps real founders take, from finding an idea to hiring a team, with worked examples and checklists.</p>
<p>Start at the top and work down, or jump to whatever you need. Each guide takes about five minutes to read.</p>
<ol class="guides">${guides.map((g) => `<li><a href="/learn/${g.slug}">${g.icon ? `<i class="gi" aria-hidden="true">${character(g.icon)}</i>` : ''}<b>${esc(g.short)}</b><span>${esc(g.description)}</span></a></li>`).join('')}</ol>
<div class="game"><b>Want to practise first?</b> How to Startup is a free, silly game where you grow a pretend company from your bedroom to the moon. It's a fun way to feel how bills, hiring, investors and growth fit together. <a href="/">Play the game</a></div>
</div>`;
  writeFileSync(`${out}/learn/index.html`, page({ title: 'Learn how to start a startup · How to Startup', description: 'Free plain-English guides to starting a startup: finding an idea, talking to customers, building a first version, money, registering, first customers, raising money and hiring.', path: '/learn/', body: index }));
  const urls = ['/', '/learn/', ...guides.map((g) => `/learn/${g.slug}`), ...pages.map((p) => `/${p.slug}`), '/privacy'];
  const lastmod = Object.fromEntries(guides.filter((g) => g.updated).map((g) => [`/learn/${g.slug}`, g.updated]));
  writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc>${lastmod[u] ? `<lastmod>${lastmod[u]}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return guides;
}
