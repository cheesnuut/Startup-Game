// Feedback from players: validation and the plain-text email it becomes. Pure functions (no Cloudflare APIs), so they're easy to test.
export const FEEDBACK_TYPES = { bug: 'Bug', idea: 'Idea', love: 'Love it', other: 'Other' };
export const FEEDBACK_FROM = 'feedback@howtostartup.party';

/** Keep line breaks, drop other control characters, trim, cap the length. */
const cleanText = (v, max) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
const EMAIL_RE = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;

/** Returns { entry } or { error }. Contact is optional: without it the message is fully anonymous. */
export function validateFeedback(body) {
  if (!body || typeof body !== 'object') return { error: 'Bad request.' };
  const type = FEEDBACK_TYPES[body.type] ? body.type : 'other';
  const message = cleanText(body.message, 2000);
  if (message.length < 3) return { error: 'Please write a little more.' };
  const contact = cleanText(body.contact, 120).replace(/\s/g, '');
  if (contact && !EMAIL_RE.test(contact)) return { error: 'That email address doesn\'t look right. Leave it empty to stay anonymous.' };
  let stats = '';
  if (body.stats && typeof body.stats === 'object') {
    stats = Object.entries(body.stats).slice(0, 12)
      .map(([k, v]) => `${cleanText(k, 20).replace(/[^\w ]/g, '')}: ${cleanText(v, 40).replace(/\n/g, ' ')}`).join('\n').slice(0, 600);
  }
  return { entry: { type, message, contact, stats } };
}

/** RFC 2047 encoded-word, so subjects with emoji or accents survive. */
const encodeHeader = (t) => /^[\x20-\x7e]*$/.test(t) ? t : `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(t)))}?=`;
const oneLine = (t) => String(t).replace(/[\r\n]+/g, ' ').trim();

/** Builds the raw email (plain text) for one piece of feedback. */
export function feedbackEmail(entry, { to, id, at = Date.now() }) {
  const label = FEEDBACK_TYPES[entry.type] || 'Other';
  const first = oneLine(entry.message).slice(0, 60);
  const subject = `[How to Startup] ${label}: ${first}${entry.message.length > 60 ? '…' : ''}`;
  const body = [
    `New ${label.toLowerCase()} feedback from a player of How to Startup.`,
    '',
    entry.message,
    '',
    '---',
    entry.contact ? `They'd like a reply: ${entry.contact}` : 'Sent anonymously (no contact details).',
    entry.stats ? `\nTheir game progress:\n${entry.stats}` : '',
    `\nFeedback #${id} · ${new Date(at).toUTCString()}`,
  ].join('\n');
  const headers = [
    `From: How to Startup <${FEEDBACK_FROM}>`,
    `To: <${oneLine(to)}>`,
    `Subject: ${encodeHeader(oneLine(subject))}`,
    entry.contact ? `Reply-To: <${oneLine(entry.contact)}>` : null,
    `Message-ID: <feedback-${id}-${at}@howtostartup.party>`,
    `Date: ${new Date(at).toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
  ].filter(Boolean);
  return `${headers.join('\r\n')}\r\n\r\n${body.replace(/\r?\n/g, '\r\n')}\r\n`;
}
