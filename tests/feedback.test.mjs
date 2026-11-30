import test from 'node:test';
import assert from 'node:assert';
import { validateFeedback, feedbackEmail } from '../worker/feedback.js';

test('feedback is validated, anonymous by default, and becomes a safe plain-text email', () => {
  assert.ok(validateFeedback({ message: 'hi' }).error, 'too short');
  assert.ok(validateFeedback({ message: 'Great game!', contact: 'not-an-email' }).error);
  assert.ok(validateFeedback({ message: 'Great game!', contact: 'a@b.com\r\nBcc: evil@x.com' }).error, 'no header injection through the contact field');
  const { entry } = validateFeedback({ type: 'idea', message: '  Add dragons\r\nthat breathe\u0007 confetti 🐉  ', stats: { Place: 'Mars Colony', Day: 32, '<b>': 'x' } });
  assert.equal(entry.type, 'idea'); assert.equal(entry.contact, '');
  assert.equal(entry.message, 'Add dragons\nthat breathe confetti 🐉');
  assert.ok(entry.stats.includes('Place: Mars Colony') && !entry.stats.includes('<'));
  assert.equal(validateFeedback({ type: 'nonsense', message: 'hello there' }).entry.type, 'other');

  const raw = feedbackEmail(entry, { to: 'owner@example.com', id: 7, at: Date.UTC(2026, 10, 30) });
  const cut = raw.indexOf('\r\n\r\n'), head = raw.slice(0, cut), body = raw.slice(cut + 4);
  const headers = head.split('\r\n');
  assert.ok(headers.includes('From: How to Startup <feedback@howtostartup.party>'));
  assert.ok(headers.includes('To: <owner@example.com>'));
  assert.ok(headers.some((h) => h.startsWith('Subject: =?UTF-8?B?')), 'emoji subject is encoded');
  assert.ok(!headers.some((h) => h.startsWith('Reply-To')), 'no reply address when anonymous');
  assert.ok(body.includes('Sent anonymously') && body.includes('Add dragons') && body.includes('Feedback #7'));
  assert.ok(!/\b(ip|address):/i.test(raw.replace('feedback@howtostartup.party', '')), 'nothing identifying is added');

  const named = validateFeedback({ type: 'bug', message: 'Line one\nBcc: evil@x.com', contact: 'fan@example.com' }).entry;
  const raw2 = feedbackEmail(named, { to: 'owner@example.com', id: 8 });
  const h2 = raw2.split('\r\n\r\n')[0].split('\r\n');
  assert.ok(h2.includes('Reply-To: <fan@example.com>'));
  assert.ok(!h2.some((h) => h.startsWith('Bcc')), 'message text can never become a header');
  assert.ok(h2.find((h) => h.startsWith('Subject')).includes('Bug: Line one Bcc: evil@x.com'));
});
