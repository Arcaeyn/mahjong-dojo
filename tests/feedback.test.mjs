// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { google } from './fake-google.mjs';

const make = () => google({ http: () => ({ code: 404 }) });
const idea = { type: 'feedback', kind: 'idea', message: 'A dark table', replyTo: 'sam@example.com', app: '1.3 (24)', ios: '18.2' };

test('Feedback: saved to its tab and emailed, with a reply address', () => {
  const g = make();
  assert.deepEqual(g.post(idea), { ok: true });
  assert.deepEqual([...g.sheets['App feedback'].rows[1]].slice(1), ['Idea', 'A dark table', 'sam@example.com', '1.3 (24)', '18.2']);
  assert.equal(g.mail[0].to, 'owner@example.com');
  assert.equal(g.mail[0].replyTo, 'sam@example.com');
  assert.match(g.mail[0].body, /A dark table/);
  assert.equal(g.sheets.Signups, undefined, 'must not touch the waitlist');
});

test('Feedback: empty messages, formulas and bad reply addresses', () => {
  const g = make();
  assert.equal(g.post({ ...idea, message: '  ' }).ok, false);
  g.post({ ...idea, kind: 'x', message: '=IMPORTDATA("http://x")', replyTo: 'a@b.co,c@d.co' });
  const row = g.sheets['App feedback'].rows[1];
  assert.equal(row[1], 'Something is wrong');
  assert.equal(row[3], 'a@b.co,c@d.co', 'kept as typed, so you can still work it out');
  assert.equal(g.mail[0].replyTo, undefined);
});

test('Feedback: a flood stops filling the inbox, then the sheet', () => {
  const g = make();
  let last;
  for (let i = 0; i < 520; i++) last = g.post({ ...idea, message: 'Idea ' + i });
  assert.equal(g.mail.length, 60);
  assert.equal(g.sheets['App feedback'].rows.length, 501);
  assert.equal(last.ok, false);
});

test('Feedback: the same message twice is saved once', () => {
  const g = make();
  g.post(idea); assert.deepEqual(g.post(idea), { ok: true });
  assert.equal(g.sheets['App feedback'].rows.length, 2);
  assert.equal(g.mail.length, 1);
});

test('Feedback: still a thank-you when the email fails', () => {
  const g = make(); g.mail.broken = true;
  assert.deepEqual(g.post(idea), { ok: true });
  assert.equal(g.sheets['App feedback'].rows.length, 2);
});
