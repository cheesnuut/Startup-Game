// Copies ONLY the playable game files into dist/, which is what Cloudflare publishes.
// (Keeps tests, docs, config and git history off the public website.)
import { rmSync, mkdirSync, cpSync, existsSync } from 'node:fs';

const out = 'dist';
const include = ['index.html', 'privacy.html', 'js', 'og.jpg', 'apple-touch-icon.png', 'icon.svg', 'classic/index.html', 'classic/js', 'classic/css'];
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const p of include) {
  if (!existsSync(p)) throw new Error(`Missing ${p}`);
  cpSync(p, `${out}/${p}`, { recursive: true });
}
console.log(`Built ${out}/ with: ${include.join(', ')}`);
