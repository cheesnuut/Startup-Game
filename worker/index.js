// The Hall of Fame for How to Startup.
// Cloudflare serves the game files as static assets. Anything under /api/ comes here instead.
// Scores live in one Durable Object with a small SQLite table, so there is no separate database to set up.
import { DurableObject } from 'cloudflare:workers';
import { validateFeedback, feedbackEmail, FEEDBACK_FROM } from './feedback.js';
import { isBlockedName } from './names.js';

const ENDINGS = ['ipo', 'acquired', 'profitable', 'retired', 'legend'];
const LIST_SIZE = 50;
const COOLDOWN_MS = 15000;    // one submission per visitor every 15 seconds
const FEEDBACK_COOLDOWN_MS = 60000; // one feedback message per visitor per minute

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
  if (isBlockedName(player) || isBlockedName(company)) return { error: 'Please pick another name.' };
  if (!ENDINGS.includes(ending)) return { error: 'Only wins can join the Hall of Fame.' };
  if (!Number.isFinite(payout) || payout < 0) return { error: 'That payout looks wrong.' }; // no upper limit: any real number goes
  if (!Number.isFinite(earned) || earned < 0) return { error: 'That total looks wrong.' };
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
    // One-off clean-up: remove the entry that was added by hand for a player who later submitted their own.
    this.sql.exec("DELETE FROM scores WHERE run_id LIKE 'manual-kkb-%'");
    // Feedback is kept here too, so nothing is lost if email isn't set up yet. No IP or visitor id is stored with it.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, type TEXT NOT NULL, message TEXT NOT NULL,
      contact TEXT NOT NULL DEFAULT '', stats TEXT NOT NULL DEFAULT '', emailed INTEGER NOT NULL DEFAULT 0)`);
  }

  /** Short cooldown per (hashed) visitor, shared rule for every kind of submission. */
  throttle(key, ms) {
    const now = Date.now(), seen = this.sql.exec('SELECT at FROM visitors WHERE key = ?', key).toArray()[0];
    if (seen && now - seen.at < ms) return false;
    this.sql.exec('INSERT INTO visitors (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at', key, now);
    return true;
  }

  addFeedback(entry, visitor) {
    if (!this.throttle('fb:' + visitor, FEEDBACK_COOLDOWN_MS)) return { error: 'Thanks! Give it a minute before sending more.', status: 429 };
    const at = Date.now();
    const id = this.sql.exec('INSERT INTO feedback (at, type, message, contact, stats) VALUES (?, ?, ?, ?, ?) RETURNING id', at, entry.type, entry.message, entry.contact, entry.stats).one().id;
    return { id, at };
  }
  /** Up to `n` stored messages that haven't been emailed yet (oldest first). */
  unsent(n) { return this.sql.exec('SELECT * FROM feedback WHERE emailed = 0 ORDER BY id LIMIT ?', n).toArray(); }
  markEmailed(id) { this.sql.exec('UPDATE feedback SET emailed = 1 WHERE id = ?', id); }
  /** Last email outcome, so problems can be diagnosed without reading Cloudflare logs. */
  setEmailStatus(text) {
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    this.sql.exec('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', 'email', `${new Date().toISOString()} ${text}`.slice(0, 400));
  }
  emailStatus() {
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    const last = this.sql.exec('SELECT value FROM meta WHERE key = ?', 'email').toArray()[0];
    return { waiting: this.sql.exec('SELECT COUNT(*) AS n FROM feedback WHERE emailed = 0').one().n, last: last ? last.value : 'no email attempted yet' };
  }

  top(limit) {
    // Read a few extra rows so the list stays full after hiding any rude names added before the filter existed.
    const rows = this.sql.exec('SELECT player, company, ending, payout, days, at FROM scores ORDER BY payout DESC, at ASC LIMIT ?', limit + 20).toArray()
      .filter((r) => !isBlockedName(r.player) && !isBlockedName(r.company)).slice(0, limit);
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

/** A short hash of the visitor's address, used only for rate limits (the address itself is never stored). */
async function visitorKey(request) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hts:' + ip));
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** POST /api/feedback: store it, then email it (and anything stored earlier that hasn't been emailed yet). */
async function feedback(request, env) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (Number(request.headers.get('content-length') || 0) > 6000) return json({ error: 'That message is too long.' }, 413);
  let body; try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const v = validateFeedback(body);
  if (v.error) return json({ error: v.error }, 400);
  const store = env.HALL.get(env.HALL.idFromName('hall-of-fame'));
  const saved = await store.addFeedback(v.entry, await visitorKey(request));
  if (saved.error) return json({ error: saved.error }, saved.status);
  // Email needs Email Routing on the domain, a verified destination, the FEEDBACK_EMAIL binding and the FEEDBACK_TO secret.
  if (env.FEEDBACK_EMAIL && env.FEEDBACK_TO) {
    try {
      const { EmailMessage } = await import('cloudflare:email');
      for (const row of await store.unsent(5)) {
        const raw = feedbackEmail(row, { to: env.FEEDBACK_TO, id: row.id, at: row.at });
        await env.FEEDBACK_EMAIL.send(new EmailMessage(FEEDBACK_FROM, env.FEEDBACK_TO, raw));
        await store.markEmailed(row.id);
      }
      await store.setEmailStatus('sent OK');
    } catch (err) {
      const msg = String(err && err.message || err);
      console.log('feedback email failed (kept in storage):', msg);
      await store.setEmailStatus(`failed: ${msg}`);
    }
  } else {
    await store.setEmailStatus(`not sent: ${!env.FEEDBACK_EMAIL ? 'email sender binding missing' : 'FEEDBACK_TO secret missing'}`);
  }
  return json({ ok: true });
}

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Classic mode was retired: send old links to the game.
    if (url.pathname === '/classic' || url.pathname.startsWith('/classic/')) return Response.redirect(url.origin + '/', 301);
    if (url.pathname === '/api/feedback') return feedback(request, env);
    if (url.pathname === '/api/feedback/status') {
      // Safe to show: only whether things are configured, never the address itself.
      const st = await env.HALL.get(env.HALL.idFromName('hall-of-fame')).emailStatus();
      // Setting names only (never values), to spot typos like a trailing space in a secret's name.
      const settings = Object.keys(env).filter((k) => !['ASSETS', 'HALL'].includes(k)).sort();
      return json({ emailSender: !!env.FEEDBACK_EMAIL, destinationSecret: !!env.FEEDBACK_TO, settingNames: settings, waitingToSend: st.waiting, lastAttempt: st.last });
    }
    if (url.pathname !== '/api/hall') return url.pathname.startsWith('/api/') ? json({ error: 'Not found.' }, 404) : env.ASSETS.fetch(request);
    const hall = env.HALL.get(env.HALL.idFromName('hall-of-fame'));
    if (request.method === 'GET') return json(await hall.top(LIST_SIZE));
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    if (Number(request.headers.get('content-length') || 0) > 2000) return json({ error: 'Too big.' }, 413);
    let body; try { body = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
    const v = validate(body);
    if (v.error) return json({ error: v.error }, 400);
    // Rate-limit by a hash of the visitor's address (the address itself is never stored).
    const { status, ...r } = await hall.add(v.entry, await visitorKey(request));
    return json(r, r.error ? status : 200);
  },
};
