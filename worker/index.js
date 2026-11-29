// The Hall of Fame for How to Startup.
// Cloudflare serves the game files as static assets. Anything under /api/ comes here instead.
// Scores live in one Durable Object with a small SQLite table, so there is no separate database to set up.
import { DurableObject } from 'cloudflare:workers';

const ENDINGS = ['ipo', 'acquired', 'profitable', 'retired'];
const MAX_PAYOUT = 1e21;      // well above anything the game can produce
const LIST_SIZE = 50;
const COOLDOWN_MS = 15000;    // one submission per visitor every 15 seconds

/** Plain text only: trim, collapse spaces, drop control characters and angle brackets. */
function clean(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Check a submission. Returns { entry } or { error }. */
export function validate(body) {
  if (!body || typeof body !== 'object') return { error: 'Bad request.' };
  const player = clean(body.player, 20), company = clean(body.company, 28);
  const ending = String(body.ending || ''), payout = Number(body.payout), days = Math.floor(Number(body.days));
  const earned = Number(body.earned), runId = String(body.runId || '');
  if (!player) return { error: 'Please enter your name.' };
  if (!company) return { error: 'Missing company name.' };
  if (!ENDINGS.includes(ending)) return { error: 'Only wins can join the Hall of Fame.' };
  if (!Number.isFinite(payout) || payout < 0 || payout > MAX_PAYOUT) return { error: 'That payout looks wrong.' };
  if (!Number.isFinite(earned) || earned < 0 || earned > MAX_PAYOUT) return { error: 'That total looks wrong.' };
  if (!Number.isFinite(days) || days < 1 || days > 1e6) return { error: 'That day count looks wrong.' };
  if (!/^[a-z0-9-]{8,60}$/.test(runId)) return { error: 'Missing run id.' };
  return { entry: { player, company, ending, payout, days, earned, runId } };
}

export class HallOfFame extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scores (
      run_id TEXT PRIMARY KEY, player TEXT NOT NULL, company TEXT NOT NULL, ending TEXT NOT NULL,
      payout REAL NOT NULL, days INTEGER NOT NULL, earned REAL NOT NULL, at INTEGER NOT NULL)`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS scores_payout ON scores (payout DESC)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS visitors (key TEXT PRIMARY KEY, at INTEGER NOT NULL)');
  }

  top(limit) {
    const rows = this.sql.exec('SELECT player, company, ending, payout, days, at FROM scores ORDER BY payout DESC, at ASC LIMIT ?', limit).toArray();
    const total = this.sql.exec('SELECT COUNT(*) AS n FROM scores').one().n;
    return { entries: rows, total };
  }

  add(entry, visitor) {
    const now = Date.now();
    const seen = this.sql.exec('SELECT at FROM visitors WHERE key = ?', visitor).toArray()[0];
    if (seen && now - seen.at < COOLDOWN_MS) return { error: 'Slow down a little, then try again.', status: 429 };
    this.sql.exec('INSERT INTO visitors (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at', visitor, now);
    if (Math.random() < 0.02) this.sql.exec('DELETE FROM visitors WHERE at < ?', now - 3600e3);
    const existing = this.sql.exec('SELECT payout FROM scores WHERE run_id = ?', entry.runId).toArray()[0];
    if (existing) return { error: 'This company is already in the Hall of Fame.', status: 409 };
    this.sql.exec('INSERT INTO scores (run_id, player, company, ending, payout, days, earned, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      entry.runId, entry.player, entry.company, entry.ending, entry.payout, entry.days, entry.earned, now);
    const rank = this.sql.exec('SELECT COUNT(*) AS n FROM scores WHERE payout > ?', entry.payout).one().n + 1;
    return { rank, ...this.top(LIST_SIZE) };
  }
}

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/hall') return url.pathname.startsWith('/api/') ? json({ error: 'Not found.' }, 404) : env.ASSETS.fetch(request);
    const hall = env.HALL.get(env.HALL.idFromName('hall-of-fame'));
    if (request.method === 'GET') return json(await hall.top(LIST_SIZE));
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    if (Number(request.headers.get('content-length') || 0) > 2000) return json({ error: 'Too big.' }, 413);
    let body; try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
    const v = validate(body);
    if (v.error) return json({ error: v.error }, 400);
    // Rate-limit by a hash of the visitor's address (the address itself is never stored).
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hts:' + ip));
    const visitor = [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
    const { status, ...r } = await hall.add(v.entry, visitor);
    return json(r, r.error ? status : 200);
  },
};
