// Mahjong Dojo waitlist: saves signups to this Google Sheet.
// Paste this whole file into Extensions > Apps Script of a new Google Sheet, then
// Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
// After changing this file: Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.
// The first time you use email confirmation, also run setup() once (see the bottom of this file).
//
// Reward rules:
//   Signups 1-100 (founders): 3 months free right away.
//   Signups 101-500: 1 free month, unlocked once 3 friends sign up with their invite link
//                    AND confirm their email (so made-up emails don't count).
//   Signups after 500: saved to the list, no free months.
// Reward = YES and "Free months" show who gets what.

const SHEET_NAME = 'Signups';
const FOUNDER_SPOTS = 100, FOUNDER_MONTHS = 3;
const PROMO_SPOTS = 500, PROMO_MONTHS = 1;
const FRIENDS_NEEDED = 3;
const SITE = 'https://mahjongdojo.app/waitlist/';
const HEADERS = ['Signed up', 'Email', 'Name', 'Position', 'First 100', 'Source', 'Phone', 'Invite code', 'Invited by',
  'Friends joined', 'Reward', 'Free months', 'Email confirmed', 'Confirm token', 'Confirm email sent'];
// Columns (1-based)
const C = { email: 2, name: 3, pos: 4, first: 5, code: 8, by: 9, friends: 10, reward: 11, months: 12,
  verified: 13, token: 14, sent: 15 };

// Throwaway and placeholder email domains that are never accepted.
const BLOCKED_DOMAINS = new Set(['example.com', 'example.org', 'example.net', 'test.com', 'email.com', 'mailinator.com',
  'guerrillamail.com', 'sharklasers.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'tempmailo.com',
  'yopmail.com', 'trashmail.com', 'getnada.com', 'dispostable.com', 'maildrop.cc', 'throwawaymail.com',
  'fakeinbox.com', 'mailnesia.com', 'emailondeck.com', 'mohmal.com', 'minuteinbox.com', 'burnermail.io']);

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  // Adds any missing header names (for sheets made with an older version of this script).
  const head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  HEADERS.forEach((h, i) => { if (!head[i]) sh.getRange(1, i + 1).setValue(h); });
  return sh;
}

function count_(sh) { return Math.max(0, sh.getLastRow() - 1); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Stops "=..." style text from running as a formula in the sheet.
function clean_(s, max) {
  s = String(s || '').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// All rows as arrays (row i is sheet row i + 2).
function rows_(sh) {
  const n = count_(sh);
  return n ? sh.getRange(2, 1, n, HEADERS.length).getValues() : [];
}

// The inbox an address really goes to: drops "+anything", and dots in Gmail addresses,
// so you+1@gmail.com and y.o.u@gmail.com count as the same person as you@gmail.com.
function normEmail_(e) {
  e = String(e || '').trim().toLowerCase().replace(/^'/, '');
  const at = e.lastIndexOf('@');
  if (at < 1) return e;
  let local = e.slice(0, at).split('+')[0];
  let domain = e.slice(at + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return local + '@' + domain;
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
function newCode_(rows) {
  const used = new Set(rows.map(r => String(r[C.code - 1])));
  for (;;) {
    let c = '';
    for (let i = 0; i < 6; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    if (!used.has(c)) return c;
  }
}

function cleanCode_(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }
function isVerified_(r) { return String(r[C.verified - 1]) === 'YES'; }

// Friends who joined with this code: confirmed ones count, the rest are waiting.
function friendCounts_(rows, code) {
  let confirmed = 0, waiting = 0;
  if (code) rows.forEach(r => { if (String(r[C.by - 1]) === code) { if (isVerified_(r)) confirmed++; else waiting++; } });
  return { confirmed, waiting };
}

function status_(row, rows) {
  const pos = Number(row[C.pos - 1]) || 0;
  const code = String(row[C.code - 1]);
  const f = friendCounts_(rows, code);
  const tier = pos > 0 && pos <= FOUNDER_SPOTS ? 'founder' : pos > 0 && pos <= PROMO_SPOTS ? 'promo' : 'none';
  const unlocked = tier === 'founder' || (tier === 'promo' && (f.confirmed >= FRIENDS_NEEDED || String(row[C.reward - 1]) === 'YES'));
  return { position: pos, code, friends: f.confirmed, waiting: f.waiting, tier,
    needed: tier === 'promo' ? FRIENDS_NEEDED : 0,
    months: tier === 'founder' ? FOUNDER_MONTHS : tier === 'promo' ? PROMO_MONTHS : 0,
    freeSpot: tier === 'founder', unlocked,
    // This person joined through a friend's link and still has to confirm their email.
    mustConfirm: !!row[C.by - 1] && !isVerified_(row) };
}

// Re-counts a referrer's confirmed friends and unlocks their free month at 3.
function recount_(sh, rows, code) {
  const j = rows.findIndex(r => String(r[C.code - 1]) === code);
  if (j < 0) return;
  const f = friendCounts_(rows, code);
  sh.getRange(j + 2, C.friends).setValue(f.confirmed);
  rows[j][C.friends - 1] = f.confirmed;
  const pos = Number(rows[j][C.pos - 1]) || 0;
  if (pos > FOUNDER_SPOTS && pos <= PROMO_SPOTS && f.confirmed >= FRIENDS_NEEDED && !rows[j][C.reward - 1]) {
    sh.getRange(j + 2, C.reward, 1, 2).setValues([['YES', PROMO_MONTHS]]);
    rows[j][C.reward - 1] = 'YES';
  }
}

// ---------- confirmation email ----------
function sendConfirm_(sh, i, row) {
  if (MailApp.getRemainingDailyQuota() < 2) return false; // Google's daily email limit; sendPending() retries later
  const link = SITE + 'verify.html?t=' + encodeURIComponent(row[C.token - 1]);
  const name = String(row[C.name - 1] || '').replace(/^'/, '').trim();
  const hi = name ? 'Hi ' + name + '!' : 'Hi!';
  const html =
    '<div style="background:#EAF7F2;padding:28px 12px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;">' +
    '<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:24px;padding:28px 26px;text-align:center;color:#243041;">' +
    '<img src="' + SITE + 'email/pip-cheer.png" width="110" alt="" style="display:block;margin:0 auto 6px;width:110px;height:auto;">' +
    '<h1 style="margin:0 0 10px;font-size:26px;font-weight:900;">' + hi + ' Confirm your email</h1>' +
    '<p style="margin:0 0 22px;font-size:16px;line-height:1.5;color:#5b6575;">Tap the button to confirm your spot on the Mahjong Dojo launch list. ' +
    'This also gives the friend who invited you credit for your signup.</p>' +
    '<a href="' + link + '" style="display:block;background:#14A37F;border-bottom:5px solid #0E7C60;border-radius:16px;padding:16px 10px 13px;' +
    'font-size:18px;font-weight:900;color:#fff;text-decoration:none;">Confirm my email</a>' +
    '<p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#7A8494;">If you didn\'t sign up for Mahjong Dojo, you can ignore this email.</p>' +
    '</div></div>';
  MailApp.sendEmail({
    to: String(row[C.email - 1]).replace(/^'/, ''),
    subject: 'Confirm your email for Mahjong Dojo',
    body: hi + '\n\nConfirm your spot on the Mahjong Dojo launch list (and give your friend credit) here:\n' + link,
    htmlBody: html,
    name: 'Mahjong Dojo',
  });
  sh.getRange(i + 2, C.sent).setValue(new Date());
  return true;
}

// Sends confirmation emails that couldn't go out yet. Runs every 15 minutes once setup() is done.
function sendPending() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const sh = sheet_();
    const rows = rows_(sh);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r[C.by - 1] && !isVerified_(r) && r[C.token - 1] && !r[C.sent - 1]) {
        if (!sendConfirm_(sh, i, r)) break;
      }
    }
  } finally {
    lock.releaseLock();
  }
}

// ---------- web app ----------
// GET: signup count (for the progress bar).
//   ?code=XXXXXX   also returns that person's invite status.
//   ?verify=TOKEN  confirms an email (from the link in the confirmation email).
//   ?resend=XXXXXX sends the confirmation email again.
function doGet(e) {
  const p = (e && e.parameter) || {};
  const sh = sheet_();
  if (p.verify) return json_(verify_(sh, String(p.verify).slice(0, 80)));
  const out = { ok: true, count: count_(sh) };
  const code = cleanCode_(p.code || p.resend);
  if (code) {
    const rows = rows_(sh);
    const i = rows.findIndex(r => String(r[C.code - 1]) === code);
    if (i >= 0) {
      if (p.resend && status_(rows[i], rows).mustConfirm) {
        const last = rows[i][C.sent - 1] ? new Date(rows[i][C.sent - 1]).getTime() : 0;
        if (Date.now() - last > 2 * 60 * 1000) out.resent = sendConfirm_(sh, i, rows[i]);
        else out.resent = 'wait';
      }
      Object.assign(out, status_(rows[i], rows));
    }
  }
  return json_(out);
}

function verify_(sh, token) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const rows = rows_(sh);
    const i = token ? rows.findIndex(r => String(r[C.token - 1]) === token) : -1;
    if (i < 0) return { ok: false, error: 'bad_token' };
    const already = isVerified_(rows[i]);
    if (!already) {
      sh.getRange(i + 2, C.verified).setValue('YES');
      rows[i][C.verified - 1] = 'YES';
      if (rows[i][C.by - 1]) recount_(sh, rows, String(rows[i][C.by - 1]));
    }
    return Object.assign({ ok: true, verified: true, already, count: rows.length }, status_(rows[i], rows));
  } finally {
    lock.releaseLock();
  }
}

// POST: add a signup. Body is JSON: { email, name, phone, source, invite, website }.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    let d = {};
    try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { d = {}; }
    if (d.website) return json_({ ok: true, position: 0 }); // hidden field only bots fill in

    const email = String(d.email || '').trim().toLowerCase().slice(0, 200);
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return json_({ ok: false, error: 'bad_email' });
    const norm = normEmail_(email);
    if (BLOCKED_DOMAINS.has(norm.split('@')[1])) return json_({ ok: false, error: 'bad_email' });

    const sh = sheet_();
    const rows = rows_(sh);
    const n = rows.length;

    // Already signed up (including +tags and Gmail dots): return their spot and invite code.
    for (let i = 0; i < n; i++) {
      if (normEmail_(rows[i][C.email - 1]) === norm) {
        if (!rows[i][C.code - 1]) {
          rows[i][C.code - 1] = newCode_(rows);
          sh.getRange(i + 2, C.code).setValue(rows[i][C.code - 1]);
        }
        return json_(Object.assign({ ok: true, already: true, count: n }, status_(rows[i], rows)));
      }
    }

    // Who invited them. The friend only gets credit once this person confirms their email.
    const invite = cleanCode_(d.invite);
    let invitedBy = '';
    if (invite) {
      const j = rows.findIndex(r => String(r[C.code - 1]) === invite);
      if (j >= 0 && normEmail_(rows[j][C.email - 1]) !== norm) invitedBy = invite;
    }

    const pos = n + 1;
    const code = newCode_(rows);
    const founder = pos <= FOUNDER_SPOTS;
    const token = invitedBy ? Utilities.getUuid() : '';
    const row = [new Date(), clean_(email, 200), clean_(d.name, 80), pos, founder ? 'YES' : '',
      clean_(d.source, 80), clean_(d.phone, 30), code, invitedBy, 0, founder ? 'YES' : '', founder ? FOUNDER_MONTHS : '',
      '', token, ''];
    sh.appendRow(row);
    rows.push(row);
    let sent = false;
    if (invitedBy) { try { sent = sendConfirm_(sh, rows.length - 1, row); } catch (err) { sent = false; } }
    return json_(Object.assign({ ok: true, count: pos, confirmSent: sent }, status_(row, rows)));
  } finally {
    lock.releaseLock();
  }
}

// ---------- run once ----------
// setup(): pick "setup" in the function menu at the top of the editor and click Run, once.
//  - Turns on the 15-minute job that sends any confirmation emails that are waiting.
//  - Asks everyone who already joined through a friend's link to confirm their email.
//  - Re-counts every friend count so only confirmed friends count. A free month past #100
//    that relied on unconfirmed friends goes back on hold until those friends confirm.
function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendPending').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendPending').timeBased().everyMinutes(15).create();

  const sh = sheet_();
  const rows = rows_(sh);
  rows.forEach((r, i) => {
    if (r[C.by - 1] && !isVerified_(r) && !r[C.token - 1]) {
      r[C.token - 1] = Utilities.getUuid();
      sh.getRange(i + 2, C.token).setValue(r[C.token - 1]);
    }
  });
  let onHold = 0;
  const counts = rows.map(r => {
    const f = friendCounts_(rows, String(r[C.code - 1]));
    const pos = Number(r[C.pos - 1]) || 0;
    if (pos > FOUNDER_SPOTS && r[C.reward - 1] && f.confirmed < FRIENDS_NEEDED) {
      r[C.reward - 1] = ''; r[C.months - 1] = ''; onHold++;
    }
    return [f.confirmed, r[C.reward - 1], r[C.months - 1]];
  });
  if (rows.length) sh.getRange(2, C.friends, rows.length, 3).setValues(counts);
  Logger.log('Setup done. Free months put back on hold: ' + onHold + '. Confirmation emails will now go out.');
  sendPending();
}
