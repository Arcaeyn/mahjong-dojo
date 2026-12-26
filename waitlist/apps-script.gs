// Mahjong Dojo waitlist: saves signups to this Google Sheet.
// Paste this whole file into Extensions > Apps Script of a new Google Sheet, then
// Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
// After changing this file: Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.
//
// Reward rules:
//   Signups 1-100 (founders): 3 months free right away.
//   Signups 101-500: 1 free month, unlocked once 3 friends sign up with their invite link.
//   Signups after 500: saved to the list, no free months.
//   Gift page (mahjongdojo.app/gift) signups: 1 free month right away, no friends needed, whatever their position.
// Reward = YES and "Free months" show who gets what.

const SHEET_NAME = 'Signups';
const FOUNDER_SPOTS = 100, FOUNDER_MONTHS = 3;
const PROMO_SPOTS = 500, PROMO_MONTHS = 1;
const FRIENDS_NEEDED = 3;
const HEADERS = ['Signed up', 'Email', 'Name', 'Position', 'First 100', 'Source', 'Phone', 'Invite code', 'Invited by', 'Friends joined', 'Reward', 'Free months', 'Page'];
// Columns (1-based)
const C = { email: 2, pos: 4, first: 5, code: 8, by: 9, friends: 10, reward: 11, months: 12, page: 13 };
// A/B test: one row per first visit, with the page version ('new' or 'old') the visitor saw.
const VISITS_SHEET = 'AB test visits';
// Dashboard (mahjongdojo.app/dashboard). The password is in cell B1 of the "Dashboard" tab, which is made the first
// time the dashboard is opened. Change that cell to change the password. The "Links" tab lists the links made for people;
// delete a row to take a link off the dashboard.
const DASH_SHEET = 'Dashboard', LINKS_SHEET = 'Links';
const DASH_DAYS = 181;
// Names a person's link can't use: pages on the site, and the platforms' own links (see links/links.js).
const RESERVED = ['tt', 'ig', 'yt', 'fb', 'tiktok', 'instagram', 'youtube', 'facebook', 'website', 'direct', 'invite', 'waitlist',
  'gift', 'play', 'privacy', 'dashboard', 'links', 'index', 'css', 'js', 'fonts', 'icon', 'cname', 'readme', '404'];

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

function status_(row) {
  const pos = Number(row[C.pos - 1]) || 0;
  const friends = Number(row[C.friends - 1]) || 0;
  let tier = pos > 0 && pos <= FOUNDER_SPOTS ? 'founder' : pos > 0 && pos <= PROMO_SPOTS ? 'promo' : 'none';
  // Reward = YES without 3 friends means they claimed it on the gift page (mahjongdojo.app/gift).
  const rewarded = !!row[C.reward - 1];
  const gift = tier !== 'founder' && rewarded && friends < FRIENDS_NEEDED;
  if (gift) tier = 'promo';
  const unlocked = tier === 'founder' || rewarded || (tier === 'promo' && friends >= FRIENDS_NEEDED);
  return { position: pos, code: String(row[C.code - 1]), friends, tier,
    needed: tier === 'promo' ? FRIENDS_NEEDED : 0,
    months: Number(row[C.months - 1]) || (tier === 'founder' ? FOUNDER_MONTHS : tier === 'promo' ? PROMO_MONTHS : 0),
    freeSpot: tier === 'founder', unlocked, gift };
}

// A/B test results: visits and new signups for each page version.
function abStats_() {
  const out = {};
  const add = (page, key) => { page = String(page || ''); if (!page) return; out[page] = out[page] || { visits: 0, signups: 0 }; out[page][key]++; };
  const vs = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(VISITS_SHEET);
  if (vs && vs.getLastRow() > 1) vs.getRange(2, 2, vs.getLastRow() - 1, 1).getValues().forEach(r => add(r[0], 'visits'));
  rows_(sheet_()).forEach(r => add(r[C.page - 1], 'signups'));
  Object.keys(out).forEach(k => { out[k].rate = out[k].visits ? Math.round(out[k].signups / out[k].visits * 1000) / 10 : 0; });
  return out;
}

function passwordOk_(given) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(DASH_SHEET);
  if (!sh) {
    let pw = '';
    for (let i = 0; i < 12; i++) pw += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    sh = ss.insertSheet(DASH_SHEET);
    sh.appendRow(['Dashboard password', pw]);
  }
  const pw = String(sh.getRange(1, 2).getValue()).trim();
  return !!pw && String(given || '').trim() === pw;
}

function linksSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(LINKS_SHEET);
  if (!sh) { sh = ss.insertSheet(LINKS_SHEET); sh.appendRow(['Link', 'Name', 'Added']); sh.setFrozenRows(1); }
  return sh;
}

function links_() {
  const sh = linksSheet_(), n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, 2).getValues().filter(r => r[0]).map(r => ({ slug: String(r[0]), name: String(r[1]) })) : [];
}

// Everything the dashboard shows: visits added up per hour, page and source as [hour, page, source, count]
// (hour = hours since 1970, UTC; the dashboard turns it into local time), plus the links made for people.
function dashboard_() {
  const vs = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(VISITS_SHEET);
  const from = Date.now() - DASH_DAYS * 864e5, sums = {};
  if (vs && vs.getLastRow() > 1) vs.getRange(2, 1, vs.getLastRow() - 1, 3).getValues().forEach(r => {
    const t = new Date(r[0]).getTime();
    if (!(t >= from) || !/^(appstore|open|tap|hop)$/.test(r[1])) return;
    const k = JSON.stringify([Math.floor(t / 36e5), r[1], String(r[2]).toLowerCase()]);
    sums[k] = (sums[k] || 0) + 1;
  });
  return { ok: true, visits: Object.keys(sums).map(k => JSON.parse(k).concat(sums[k])), links: links_() };
}

function addLink_(slug, name) {
  slug = String(slug || '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(slug)) return { ok: false, error: 'bad_link' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (RESERVED.indexOf(slug) >= 0 || links_().some(l => l.slug === slug)) return { ok: false, error: 'taken' };
    // The ' keeps an all-number name like 0123 as text.
    linksSheet_().appendRow(["'" + slug, clean_(name, 60) || slug, new Date()]);
    return { ok: true, links: links_() };
  } finally { lock.releaseLock(); }
}

// GET: signup count (for the "spots left" bar). With ?code=XXXXXX it also returns that person's invite status.
// With ?ab=1 it also returns the A/B test results.
function doGet(e) {
  if (e && e.parameter && e.parameter.ab) return json_({ ok: true, ab: abStats_() });
  const sh = sheet_();
  const out = { ok: true, count: count_(sh) };
  const code = cleanCode_(e && e.parameter && e.parameter.code);
  if (code) {
    const row = rows_(sh).find(r => String(r[C.code - 1]) === code);
    if (row) Object.assign(out, status_(row));
  }
  return json_(out);
}

// POST: add a signup. Body is JSON: { email, name, phone, source, invite, website, variant }.
// Visits are { type: 'visit', variant, source }. The dashboard sends { type: 'dash', password } to read the numbers
// and { type: 'link', password, slug, name } to make a link.
function doPost(e) {
  let v = {};
  try { v = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { v = {}; }
  if (v.type === 'visit') {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let vs = ss.getSheetByName(VISITS_SHEET);
    if (!vs) { vs = ss.insertSheet(VISITS_SHEET); vs.appendRow(['Time', 'Page', 'Source']); vs.setFrozenRows(1); }
    // The ' keeps names like "jan-5" from turning into dates.
    vs.appendRow([new Date(), clean_(v.variant, 10), "'" + String(v.source || '').trim().slice(0, 80)]);
    return json_({ ok: true });
  }
  if (v.type === 'dash' || v.type === 'link') {
    if (!passwordOk_(v.password)) return json_({ ok: false, error: 'password' });
    return json_(v.type === 'dash' ? dashboard_() : addLink_(v.slug, v.name));
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    let d = {};
    try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { d = {}; }
    if (d.website) return json_({ ok: true, position: 0 }); // hidden field only bots fill in

    const email = String(d.email || '').trim().toLowerCase().slice(0, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, error: 'bad_email' });

    const sh = sheet_();
    const rows = rows_(sh);
    const n = rows.length;

    // Already signed up: return their spot and invite code (making a code if their row has none).
    for (let i = 0; i < n; i++) {
      if (String(rows[i][C.email - 1]).toLowerCase() === email) {
        if (!rows[i][C.code - 1]) {
          rows[i][C.code - 1] = newCode_(rows);
          sh.getRange(i + 2, C.code).setValue(rows[i][C.code - 1]);
        }
        // Claimed on the gift page: give them the free month now, if they don't have a reward yet.
        if (d.gift && !rows[i][C.reward - 1]) {
          rows[i][C.reward - 1] = 'YES';
          rows[i][C.months - 1] = PROMO_MONTHS;
          sh.getRange(i + 2, C.reward, 1, 2).setValues([['YES', PROMO_MONTHS]]);
        }
        return json_(Object.assign({ ok: true, already: true, count: n }, status_(rows[i])));
      }
    }

    // Credit the friend who invited them.
    const invite = cleanCode_(d.invite);
    let invitedBy = '';
    if (invite) {
      const j = rows.findIndex(r => String(r[C.code - 1]) === invite);
      if (j >= 0) {
        invitedBy = invite;
        const friends = (Number(rows[j][C.friends - 1]) || 0) + 1;
        sh.getRange(j + 2, C.friends).setValue(friends);
        const pos = Number(rows[j][C.pos - 1]) || 0;
        if (pos > FOUNDER_SPOTS && pos <= PROMO_SPOTS && friends >= FRIENDS_NEEDED && !rows[j][C.reward - 1]) {
          sh.getRange(j + 2, C.reward, 1, 2).setValues([['YES', PROMO_MONTHS]]);
        }
      }
    }

    const pos = n + 1;
    const code = newCode_(rows);
    const founder = pos <= FOUNDER_SPOTS;
    // Gift page signups (d.gift) get Reward = YES and 1 free month right away.
    const rewarded = founder || !!d.gift;
    const months = founder ? FOUNDER_MONTHS : d.gift ? PROMO_MONTHS : '';
    const row = [new Date(), clean_(email, 200), clean_(d.name, 80), pos, founder ? 'YES' : '',
      clean_(d.source, 80), clean_(d.phone, 30), code, invitedBy, 0, rewarded ? 'YES' : '', months, clean_(d.variant, 10)];
    sh.appendRow(row);
    return json_(Object.assign({ ok: true, count: pos }, status_(row)));
  } finally {
    lock.releaseLock();
  }
}

// One-time fix: run this once from the Apps Script editor (pick "fixOldRewards" in the
// function menu at the top, then click Run). Anyone past #100 who already unlocked a reward
// under the old rule gets "Free months" = 1, the same as everyone else after the first 100.
function fixOldRewards() {
  const sh = sheet_();
  const rows = rows_(sh);
  let fixed = 0;
  rows.forEach((r, i) => {
    const pos = Number(r[C.pos - 1]) || 0;
    if (r[C.reward - 1] && !r[C.months - 1]) {
      sh.getRange(i + 2, C.months).setValue(pos <= FOUNDER_SPOTS ? FOUNDER_MONTHS : PROMO_MONTHS);
      fixed++;
    }
  });
  Logger.log('Filled in Free months for ' + fixed + ' rows.');
}
