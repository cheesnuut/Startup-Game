// Copies ONLY the playable game files into dist/, which is what Cloudflare publishes.
// (Keeps tests, docs, config and git history off the public website.)
import { rmSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { buildLearn } from './build-learn.mjs';

const out = 'dist';
const include = ['index.html', 'privacy.html', 'ads.txt', 'js', 'og.jpg', 'apple-touch-icon.png', 'icon.svg', 'classic/index.html', 'classic/js', 'classic/css'];
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const p of include) {
  if (!existsSync(p)) throw new Error(`Missing ${p}`);
  cpSync(p, `${out}/${p}`, { recursive: true });
}
const guides = buildLearn(out);
console.log(`Built ${out}/ with: ${include.join(', ')}, ${guides.length} guides in learn/, sitemap.xml and robots.txt`);
