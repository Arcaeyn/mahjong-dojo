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
// time the dashboard is opened. Change that cell to change the password.
// The "Links" tab lists the links made for people. "Private key" opens that person's own page (mahjongdojo.app/creator#KEY).
// Delete a row to turn off their page and take them off the dashboard. Clear a key to replace it with a new one.
const LINK_HEADERS = ['Link', 'Name', 'Added', 'Downloads', 'Downloads updated', 'Private key'];
const DASH_SHEET = 'Dashboard', LINKS_SHEET = 'Links';
const DASH_DAYS = 181;
// Names a person's link can't use: pages on the site, and the platforms' own links (see links/links.js).
const RESERVED = ['tt', 'ig', 'yt', 'fb', 'tiktok', 'instagram', 'youtube', 'facebook', 'website', 'direct', 'invite', 'waitlist',
  'gift', 'play', 'privacy', 'dashboard', 'creator', 'creators', 'links', 'index', 'css', 'js', 'fonts', 'icon', 'cname', 'readme', '404'];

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
  if (!sh) { sh = ss.insertSheet(LINKS_SHEET); sh.appendRow(LINK_HEADERS); sh.setFrozenRows(1); return sh; }
  // Adds columns that are new since the tab was made.
  const head = sh.getRange(1, 1, 1, LINK_HEADERS.length).getValues()[0];
  LINK_HEADERS.forEach((h, i) => { if (!head[i]) sh.getRange(1, i + 1).setValue(h); });
  return sh;
}

function newKey_() { return Utilities.getUuid().replace(/-/g, ''); }

// Everyone's links. "downloads" is the number typed in from App Store Connect, or null.
function links_() {
  const sh = linksSheet_(), n = sh.getLastRow() - 1, out = [];
  if (n > 0) sh.getRange(2, 1, n, LINK_HEADERS.length).getValues().forEach((r, i) => {
    if (!r[0]) return;
    let key = String(r[5]).trim();
    if (!key) { key = newKey_(); sh.getRange(i + 2, 6).setValue("'" + key); }
    out.push({ slug: String(r[0]).toLowerCase(), name: String(r[1]), key, row: i + 2, added: new Date(r[2]).getTime() || null,
      downloads: r[3] === '' ? null : Number(r[3]) || 0, updated: r[4] ? new Date(r[4]).getTime() : null });
  });
  return out;
}

// Visits added up per hour, page and source as [hour, page, source, count], for one source or all of them.
// hour = hours since 1970, UTC; the web pages turn it into local time.
function visits_(from, source) {
  const vs = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(VISITS_SHEET), sums = {};
  if (vs && vs.getLastRow() > 1) vs.getRange(2, 1, vs.getLastRow() - 1, 3).getValues().forEach(r => {
    const t = new Date(r[0]).getTime(), src = String(r[2]).toLowerCase();
    if (!(t >= from) || !/^(appstore|open|tap|hop)$/.test(r[1]) || (source && src !== source)) return;
    const k = JSON.stringify([Math.floor(t / 36e5), r[1], src]);
    sums[k] = (sums[k] || 0) + 1;
  });
  return Object.keys(sums).map(k => JSON.parse(k).concat(sums[k]));
}

// Everything the owner's dashboard shows. v tells the page what this script sends: from 3 on, everyone who paid and not only trial conversions; from 4 on, revenue before Apple's fee too; from 5 on, trials and plans.
function dashboard_() {
  return { ok: true, v: 5, visits: visits_(Date.now() - DASH_DAYS * 864e5), links: links_(), apple: appleData_(), rc: revenueCat_() };
}

// One creator's own page: only their link's numbers, since the start.
function creatorPage_(key) {
  key = String(key || '').trim();
  const me = key.length >= 20 && links_().find(l => l.key === key);
  if (!me) return { ok: false, error: 'key' };
  // Apple's own count, once it's connected and higher than the number typed in by hand.
  const apple = appleDownloads_(me.slug);
  if (apple.count > (me.downloads || 0)) { me.downloads = apple.count; me.updated = apple.updated; }
  return { ok: true, slug: me.slug, name: me.name, added: me.added, downloads: me.downloads, updated: me.updated, visits: visits_(0, me.slug) };
}

// Saves a creator's download count from App Store Connect (blank clears it).
function setDownloads_(slug, value) {
  value = String(value == null ? '' : value).trim();
  if (!/^\d{0,9}$/.test(value)) return { ok: false, error: 'bad_number' };
  const me = links_().find(l => l.slug === slug);
  if (!me) return { ok: false, error: 'bad_link' };
  linksSheet_().getRange(me.row, 4, 1, 2).setValues([value === '' ? ['', ''] : [Number(value), new Date()]]);
  return { ok: true, links: links_() };
}

function addLink_(slug, name) {
  slug = String(slug || '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(slug)) return { ok: false, error: 'bad_link' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (RESERVED.indexOf(slug) >= 0 || links_().some(l => l.slug === slug)) return { ok: false, error: 'taken' };
    // The ' keeps an all-number name like 0123 as text.
    linksSheet_().appendRow(["'" + slug, clean_(name, 60) || slug, new Date(), '', '', "'" + newKey_()]);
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
// { type: 'link', password, slug, name } to make a link, and { type: 'downloads', password, slug, value } to save a download count.
// { type: 'connect', password, service, ... } saves the Apple or RevenueCat key, and { type: 'sync', password } fetches Apple's new reports.
// A creator's page sends { type: 'creator', key }.
// Feedback from the app (Settings > Send feedback): saved to the "App feedback" tab, then emailed to you.
// Gmail lets a script send about 100 emails a day, so past FEEDBACK_EMAILS in a day it only goes to the tab.
const FEEDBACK_SHEET = 'App feedback', FEEDBACK_EMAILS = 60, FEEDBACK_ROWS = 500;
function feedback_(v) {
  const message = String(v.message || '').trim().slice(0, 3000);
  if (!message) return { ok: false, error: 'empty' };
  const kind = v.kind === 'idea' ? 'Idea' : 'Something is wrong';
  const reply = String(v.replyTo || '').trim().slice(0, 200), replyTo = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(reply) ? reply : '';
  const app = String(v.app || '').slice(0, 20), ios = String(v.ios || '').slice(0, 20);
  // The same message again (a double send, or junk on repeat): it's already saved.
  const cache = CacheService.getScriptCache(), key = 'fb' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, kind + message + reply).join('').slice(0, 200);
  if (cache.get(key)) return { ok: true };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let today = 0;
  try {
    // Count today's messages, so nobody can flood the sheet or your inbox.
    const p = props_(), day = new Date().toISOString().slice(0, 10), was = String(p.getProperty('feedbackToday') || '').split('|');
    today = (was[0] === day ? Number(was[1]) || 0 : 0) + 1;
    if (today > FEEDBACK_ROWS) return { ok: false, error: 'busy' };
    p.setProperty('feedbackToday', day + '|' + today);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(FEEDBACK_SHEET);
    if (!sh) { sh = ss.insertSheet(FEEDBACK_SHEET); sh.appendRow(['Time', 'Type', 'Message', 'Reply to', 'App version', 'iOS']); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), kind, clean_(message, 3000), clean_(reply, 200), "'" + app, "'" + ios]);
  } finally {
    lock.releaseLock();
  }
  cache.put(key, '1', 21600);
  // It's saved, so the player gets a thank-you even if the email can't go out.
  if (today <= FEEDBACK_EMAILS) try { mailFeedback_(kind, message, replyTo, app, ios); } catch (err) { Logger.log(err); }
  return { ok: true };
}
function mailFeedback_(kind, message, replyTo, app, ios) {
  const mail = { to: Session.getEffectiveUser().getEmail(), name: 'Mahjong Dojo', subject: 'Mahjong Dojo feedback: ' + kind,
    body: message + '\n\n--\n' + (replyTo ? 'Reply to: ' + replyTo : 'No reply address given.') + '\nApp ' + app + ', iOS ' + ios };
  if (replyTo) mail.replyTo = replyTo;
  MailApp.sendEmail(mail);
}
// Run this once from the editor: Google asks for permission to send email, then a test lands in your inbox.
function testFeedbackEmail() { mailFeedback_('Test', 'Feedback from the app will arrive like this.', '', '1.3', '18'); }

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
  if (v.type === 'creator') return json_(creatorPage_(v.key));
  if (v.type === 'feedback') return json_(feedback_(v));
  const OWNER = { dash: dashboard_, link: () => addLink_(v.slug, v.name), downloads: () => setDownloads_(v.slug, v.value),
    connect: () => connect_(v), sync: () => { syncApple(); return dashboard_(); } };
  if (Object.prototype.hasOwnProperty.call(OWNER, v.type)) {
    if (!passwordOk_(v.password)) return json_({ ok: false, error: 'password' });
    return json_(OWNER[v.type]());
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

/* ---------- Apple and RevenueCat (downloads, sales and revenue for the dashboard) ---------- */
//
// Keys are pasted into the dashboard's Connections window and kept in this script's properties
// (Project settings > Script properties). They're never sent back to the web page.
//
// Apple: App Store Connect's Analytics Reports. The "Detailed" reports name the campaign (our link) behind each download
// and sale, but leave out rows with fewer than 5 people. The "Standard" reports have everything, without names.
// Both are saved in the "Apple data" tab, once a day.

const APP_ID = '6841078554';
const APPLE_SHEET = 'Apple data';
const APPLE_HEADERS = ['Report', 'Level', 'Period', 'Date', 'Name', 'Metric', 'Value', 'Processed'];
const APPLE_REPORTS = [
  { id: 'downloads', name: /^app( store)? downloads? (standard|detailed)$/i },
  { id: 'purchases', name: /^app store purchases? (standard|detailed)$/i },
  { id: 'events', name: /subscription events? (standard|detailed)$/i },
];
const SYNC_MS = 4 * 60 * 1000; // Google stops a script after 6 minutes; what's left is fetched next time

// Run this once from the editor after pasting a new version (pick "setup" at the top, then Run), so Google asks for permission.
function setup() {
  UrlFetchApp.fetch('https://api.appstoreconnect.apple.com/', { muteHttpExceptions: true });
  if (props_().getProperty('ASC_P8')) dailySync_();
  Logger.log('Ready. Now deploy: Deploy > Manage deployments > Edit > New version.');
}

function props_() { return PropertiesService.getScriptProperties(); }

function dailySync_() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncApple'))
    ScriptApp.newTrigger('syncApple').timeBased().everyDays(1).atHour(6).create();
}

function connect_(v) {
  const p = props_();
  try {
    if (v.service === 'revenuecat') {
      CacheService.getScriptCache().remove('rc5');
      if (v.off) { ['RC_KEY', 'RC_PROJECT'].forEach(k => p.deleteProperty(k)); return dashboard_(); }
      const key = String(v.key || '').trim();
      if (!/^sk_/.test(key)) throw new Error('That needs to be a secret key. It starts with sk_.');
      const project = (rcGet_('/projects', key).items || [])[0];
      if (!project) throw new Error('RevenueCat didn’t list a project for this key.');
      rcGet_(`/projects/${project.id}/metrics/overview`, key);
      p.setProperties({ RC_KEY: key, RC_PROJECT: project.id });
      return dashboard_();
    }
    if (v.service === 'apple') {
      if (v.off) {
        ['ASC_ISSUER', 'ASC_KID', 'ASC_P8'].forEach(k => p.deleteProperty(k));
        ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'syncApple') ScriptApp.deleteTrigger(t); });
        return dashboard_();
      }
      const k = { issuer: String(v.issuer || '').trim(), kid: String(v.kid || '').trim(), p8: String(v.p8 || '').trim() };
      if (!/^[0-9a-f-]{36}$/i.test(k.issuer) || !/^[A-Z0-9]{8,14}$/i.test(k.kid)) throw new Error('Check the Issuer ID and Key ID.');
      const token = jwt_(k);
      ascGet_(`/v1/apps/${APP_ID}?fields[apps]=name`, token);
      requestReports_(token);
      p.setProperties({ ASC_ISSUER: k.issuer, ASC_KID: k.kid, ASC_P8: k.p8 });
      p.deleteProperty('ASC_ERROR');
      dailySync_();
      return dashboard_();
    }
    return { ok: false, error: 'connect', message: 'Unknown service.' };
  } catch (err) { return { ok: false, error: 'connect', message: String(err.message || err).slice(0, 300) }; }
}

function appleSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(APPLE_SHEET);
  if (!sh) {
    sh = ss.insertSheet(APPLE_SHEET); sh.appendRow(APPLE_HEADERS); sh.setFrozenRows(1);
  }
  return sh;
}

function saveApple_(rows) {
  const sh = appleSheet_(), wide = APPLE_HEADERS.length, more = rows.length + 1 - sh.getMaxRows();
  if (more > 0) sh.insertRowsAfter(sh.getMaxRows(), more);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, wide).clearContent();
  // Text, so dates and campaign names stay as they are.
  if (rows.length) sh.getRange(2, 1, rows.length, wide).setNumberFormat('@').setValues(rows);
}

function appleRows_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APPLE_SHEET), n = sh ? sh.getLastRow() - 1 : 0;
  return n > 0 ? sh.getRange(2, 1, n, APPLE_HEADERS.length).getValues() : [];
}

function appleData_() {
  const p = props_();
  if (!p.getProperty('ASC_P8')) return { on: false };
  return { on: true, synced: Number(p.getProperty('ASC_SYNCED')) || null, error: p.getProperty('ASC_ERROR') || '',
    rows: appleRows_().map(r => [r[1], r[2], r[3], r[4], r[5], Number(r[6]) || 0]) };
}

// A link's downloads since the start. Daily, weekly and monthly rows cover the same downloads, and each leaves out small groups, so take the biggest.
function appleDownloads_(slug) {
  const sums = {};
  appleRows_().forEach(r => { if (r[1] === 'campaign' && r[5] === 'dl' && String(r[4]).toLowerCase() === slug) sums[r[2]] = (sums[r[2]] || 0) + Number(r[6]); });
  return { count: Math.max(0, ...Object.keys(sums).map(k => sums[k])), updated: Number(props_().getProperty('ASC_SYNCED')) || null };
}

// Asks Apple to start making reports: daily from now on, plus one set with everything so far. The first ones take 1 to 2 days.
function requestReports_(token) {
  const list = () => ascAll_(`/v1/apps/${APP_ID}/analyticsReportRequests?limit=50`, token);
  const usable = (all, type) => all.some(r => r.attributes.accessType === type && !(type === 'ONGOING' && r.attributes.stoppedDueToInactivity));
  const have = list(), missing = ['ONGOING', 'ONE_TIME_SNAPSHOT'].filter(t => !usable(have, t));
  missing.forEach(accessType => ascGet_('/v1/analyticsReportRequests', token, { data: { type: 'analyticsReportRequests', attributes: { accessType },
    relationships: { app: { data: { type: 'apps', id: APP_ID } } } } }));
  return missing.length ? list() : have;
}

// Fetches Apple's new reports into the "Apple data" tab. Runs once a day by itself, and when the dashboard is opened with old numbers.
function syncApple() {
  const p = props_();
  if (!p.getProperty('ASC_P8')) return;
  // Not the script lock: signups and new links wait for that one.
  const lock = LockService.getUserLock();
  if (!lock.tryLock(500)) return;
  const started = Date.now();
  try {
    const token = jwt_({ issuer: p.getProperty('ASC_ISSUER'), kid: p.getProperty('ASC_KID'), p8: p.getProperty('ASC_P8') });
    const seen = JSON.parse(p.getProperty('ASC_SEEN') || '{}'), todo = [];
    requestReports_(token).forEach(req => {
      if (req.attributes.stoppedDueToInactivity) return;
      ascAll_(`/v1/analyticsReportRequests/${req.id}/reports?limit=200`, token).forEach(rep => {
        const kind = APPLE_REPORTS.find(k => k.name.test(rep.attributes.name));
        if (!kind) return;
        const level = /detailed$/i.test(rep.attributes.name) ? 'campaign' : 'all';
        (level === 'all' ? ['DAILY'] : ['DAILY', 'WEEKLY', 'MONTHLY']).forEach(period =>
          ascAll_(`/v1/analyticsReports/${rep.id}/instances?filter[granularity]=${period}&limit=200`, token).forEach(i => {
            const key = `${rep.id}|${period}`, processed = i.attributes.processingDate;
            if (!seen[key] || processed > seen[key]) todo.push({ key, kind: kind.id, level, period: period[0], processed, id: i.id });
          }));
      });
    });
    todo.sort((a, b) => a.processed < b.processed ? -1 : a.processed > b.processed ? 1 : 0);

    // The tab as { "downloads|all|D|2026-12-20": rows }. A newer report replaces an older one for the same dates.
    const book = {};
    appleRows_().forEach(r => { const k = r.slice(0, 4).join('|'); (book[k] = book[k] || []).push(r); });
    const before = Object.assign({}, seen);
    let done = 0, failed = null;
    for (const t of todo) {
      if (Date.now() - started > SYNC_MS) break;
      const fresh = {};
      try { ascAll_(`/v1/analyticsReportInstances/${t.id}/segments?limit=200`, token).forEach(s => readReport_(fetchReport_(s.attributes.url), t, fresh)); }
      catch (err) { failed = err; break; }
      Object.keys(fresh).forEach(k => { if (!book[k] || String(book[k][0][7]) <= t.processed) book[k] = fresh[k]; });
      seen[t.key] = t.processed;
      done++;
    }
    // Stopped early: fetch the rest of that day again next time.
    todo.slice(done).forEach(t => { if (seen[t.key] >= t.processed) { if (before[t.key]) seen[t.key] = before[t.key]; else delete seen[t.key]; } });
    if (done) {
      saveApple_([].concat(...Object.keys(book).sort().map(k => book[k])));
      p.setProperty('ASC_SEEN', JSON.stringify(seen));
    }
    if (failed) throw failed;
    p.setProperty('ASC_SYNCED', String(Date.now()));
    p.deleteProperty('ASC_ERROR');
  } catch (err) {
    p.setProperty('ASC_ERROR', String(err.message || err).slice(0, 300));
  } finally { lock.releaseLock(); }
}

function fetchReport_(url) {
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Apple’s report download failed (' + r.getResponseCode() + ').');
  return Utilities.ungzip(r.getBlob().setContentType('application/x-gzip')).getDataAsString();
}

// Adds up one report file by date, name (campaign or source type) and metric, into out.
function readReport_(text, t, out) {
  const lines = text.split(/\r?\n/).filter(l => l), head = (lines.shift() || '').split('\t').map(h => h.trim().toLowerCase());
  const col = (...names) => names.map(n => head.indexOf(n)).find(i => i >= 0);
  const at = { date: col('date', 'event date'), name: t.level === 'campaign' ? col('campaign') : col('source type', 'app download source type'),
    type: col('download type', 'event sub type'), group: col('event grouping'), n: col('counts', 'purchases'), usd: col('proceeds in usd'), payers: col('paying users') };
  if (at.date === undefined || at.n === undefined || (t.level === 'campaign' && at.name === undefined)) throw new Error('Apple changed the columns of its ' + t.kind + ' report.');
  const sums = {};
  lines.forEach(line => {
    const c = line.split('\t'), date = c[at.date], name = at.name === undefined ? '' : String(c[at.name] || '').trim();
    if (t.level === 'campaign' && (!name || /^(null|n\/a)$/i.test(name))) return;
    const add = (metric, v) => { v = Number(v) || 0; if (v) { const k = JSON.stringify([date, name, metric]); sums[k] = (sums[k] || 0) + v; } };
    if (t.kind === 'downloads') { if (/^first/i.test(c[at.type])) add('dl', c[at.n]); }
    else if (t.kind === 'purchases') { add('buys', c[at.n]); add('usd', c[at.usd]); add('payers', c[at.payers]); }
    // New payers: subscriptions that began, plus offers (like a free month from a code) that turned into one.
    else if (/^paid subscription starts|^paid subscriptions from offers/i.test(c[at.group]) || /^paid offer starts/i.test(c[at.type])) add('paid', c[at.n]);
  });
  Object.keys(sums).forEach(k => {
    const [date, name, metric] = JSON.parse(k), key = [t.kind, t.level, t.period, date].join('|');
    (out[key] = out[key] || []).push([t.kind, t.level, t.period, date, clean_(name, 80), metric, Math.round(sums[k] * 100) / 100, t.processed]);
  });
}

// GET, or POST with a body. path can be a full link (Apple's "next" links are).
function ascGet_(path, token, body) {
  const r = UrlFetchApp.fetch(/^https:/.test(path) ? path : 'https://api.appstoreconnect.apple.com' + path.replace(/\[/g, '%5B').replace(/\]/g, '%5D'), Object.assign(
    { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true }, body ? { method: 'post', contentType: 'application/json', payload: JSON.stringify(body) } : {}));
  const code = r.getResponseCode();
  if (code === 401) throw new Error('Apple didn’t accept the key. Check the Issuer ID, Key ID and file.');
  if (code === 403) throw new Error('This Apple key can’t start reports. Make one with Admin access.');
  let d = {};
  try { d = JSON.parse(r.getContentText()); } catch (err) { /* handled below */ }
  if (code >= 300) throw new Error('Apple: ' + ((d.errors && d.errors[0] && (d.errors[0].detail || d.errors[0].title)) || 'error ' + code));
  return d;
}

function ascAll_(path, token) {
  let out = [];
  for (let next = path, i = 0; next && i < 20; i++) { const d = ascGet_(next, token); out = out.concat(d.data || []); next = d.links && d.links.next; }
  return out;
}

/* Apple's sign-in token needs an ES256 signature, which Apps Script can't make by itself. This is the standard P-256 math.
   BigInt(...) instead of 1n, because the script editor doesn't accept the short form everywhere. */
const B = x => BigInt(x), B0 = B(0), B1 = B(1), B2 = B(2), B3 = B(3);
const P256 = { p: B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n: B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  g: [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')] };
const mod_ = (a, m) => { const r = a % m; return r < B0 ? r + m : r; };
function inverse_(a, m) {
  let [r0, r1, s0, s1] = [m, mod_(a, m), B0, B1];
  while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  return mod_(s0, m);
}
function addPoints_(a, b) {
  if (!a) return b;
  if (!b) return a;
  const p = P256.p;
  if (a[0] === b[0] && mod_(a[1] + b[1], p) === B0) return null;
  const m = a[0] === b[0] ? mod_((B3 * a[0] * a[0] - B3) * inverse_(B2 * a[1], p), p) : mod_((b[1] - a[1]) * inverse_(b[0] - a[0], p), p);
  const x = mod_(m * m - a[0] - b[0], p);
  return [x, mod_(m * (a[0] - x) - a[1], p)];
}
function timesG_(k) {
  let out = null;
  for (let q = P256.g; k; k >>= B1, q = addPoints_(q, q)) if (k & B1) out = addPoints_(out, q);
  return out;
}
const hex_ = bytes => bytes.map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
const bytes_ = hex => hex.match(/../g).map(h => { const b = parseInt(h, 16); return b > 127 ? b - 256 : b; });
const web64_ = x => Utilities.base64EncodeWebSafe(x).replace(/=+$/, '');

function sign_(text, secretHex) {
  const hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text), d = B('0x' + secretHex), n = P256.n;
  for (;;) {
    // A fresh secret number for every signature, made from the key, the message and a random ID.
    const seed = hash.concat(bytes_(Utilities.getUuid().replace(/-/g, '')));
    const k = mod_(B('0x' + hex_(Utilities.computeHmacSha256Signature(seed, bytes_(secretHex)))), n);
    if (!k) continue;
    const r = mod_(timesG_(k)[0], n), s = mod_(inverse_(k, n) * (B('0x' + hex_(hash)) + r * d), n);
    if (r && s) return bytes_(r.toString(16).padStart(64, '0') + s.toString(16).padStart(64, '0'));
  }
}

function jwt_(k) {
  let der = '';
  try { der = hex_(Utilities.base64Decode(k.p8.replace(/-----[^-]+-----/g, '').replace(/\s/g, ''))); } catch (err) { /* handled below */ }
  const secret = (/0201010420([0-9a-f]{64})/.exec(der) || [])[1];
  if (!secret) throw new Error('That file isn’t an App Store Connect key. It’s named AuthKey_….p8.');
  const now = Math.floor(Date.now() / 1000);
  const text = web64_(JSON.stringify({ alg: 'ES256', kid: k.kid, typ: 'JWT' })) + '.' +
    web64_(JSON.stringify({ iss: k.issuer, iat: now - 30, exp: now + 1080, aud: 'appstoreconnect-v1' }));
  return text + '.' + web64_(sign_(text, secret));
}

function rcGet_(path, key) {
  const r = UrlFetchApp.fetch('https://api.revenuecat.com/v2' + path, { headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true });
  const code = r.getResponseCode();
  let d = {};
  try { d = JSON.parse(r.getContentText()); } catch (err) { /* handled below */ }
  if (code === 401) throw new Error('RevenueCat didn’t accept the key.');
  if (code >= 300) throw new Error('RevenueCat: ' + (d.message || 'error ' + code));
  return d;
}

// One RevenueCat chart, by day. A chart can hold several measures, and rcSum_ adds up the ones asked for.
function rcChart_(name, key, project, extra) {
  const day = t => Utilities.formatDate(new Date(t), 'UTC', 'yyyy-MM-dd');
  return rcGet_(`/projects/${project}/charts/${name}?resolution=0&currency=USD&start_date=${day(Date.now() - DASH_DAYS * 864e5)}&end_date=${day(Date.now())}${extra || ''}`, key);
}
const rcNames_ = d => (d.measures || []).map(m => String((m && (m.display_name || m.name || m.id)) || ''));
// { "2026-12-20": value } for the measures picked. pick gets their names and returns their positions. Without it, the first one.
function rcSum_(d, pick) {
  const use = pick ? pick(rcNames_(d)) : [0], out = {};
  (d.values || []).forEach(v => {
    // Real-time charts send { cohort, measure, value }, older ones [time, value, value...].
    const list = Array.isArray(v) ? v.slice(1).map((n, m) => [v[0], m, n]) : [[v.cohort, v.measure || 0, v.value]];
    list.forEach(([t, m, n]) => { if (use.indexOf(m) >= 0 && typeof t === 'number') { const k = Utilities.formatDate(new Date(t * 1000), 'UTC', 'yyyy-MM-dd'); out[k] = (out[k] || 0) + (Number(n) || 0); } });
  });
  return out;
}

// "Paid Subscriptions" is split into trial conversions, intro offers, direct subscriptions, product changes and resubscriptions.
// The first three are people paying for the first time. If the names change, a total is used, or else the first three.
function newPayers_(names) {
  const at = test => names.map((n, i) => test.test(n) ? i : -1).filter(i => i >= 0);
  const first = at(/trial conversion|intro|direct/i);
  if (first.length) return first;
  const all = at(/^(new )?paid subscriptions$|^total$/i);
  return all.length ? all.slice(0, 1) : [0, 1, 2];
}

// People who paid right away, without a trial.
function directPayers_(names) {
  const at = names.map((n, i) => /intro|direct/i.test(n) ? i : -1).filter(i => i >= 0);
  return at.length ? at : [1, 2];
}

// What became of the trials that started each day. The names are RevenueCat's own, from its Trial Conversion Rate chart.
const TRIAL_NAMES = { trials: /^(trial starts|trials started|started trials|new trials|trials)$/i, kept: /^(conversions|converted|converted trials|trial conversions)$/i,
  ended: /^(expirations|expired|expired trials)$/i, pending: /^(pending|pending trials)$/i };
function trials_(d) {
  const names = rcNames_(d), out = {};
  Object.keys(TRIAL_NAMES).forEach(k => {
    const i = names.findIndex(n => TRIAL_NAMES[k].test(n.trim()));
    if (i < 0) throw new Error('RevenueCat changed its trial chart. It has: ' + names.join(', '));
    out[k] = rcSum_(d, () => [i]);
  });
  return out;
}

// The plans in the app. The price test's twins (their product IDs end in .d) count as the same plan.
const PLANS = ['yearly', 'offer', 'weekly'];
function planOf_(text) { return /lifetime/i.test(text) ? '' : /offer|discount/i.test(text) ? 'offer' : /week/i.test(text) ? 'weekly' : /year|annual/i.test(text) ? 'yearly' : ''; }
// The filter that leaves only one plan's products in a chart: { yearly: '&filters=...' }. Its name and the products come from RevenueCat.
function planFilters_(chart, key, project) {
  const all = rcGet_(`/projects/${project}/charts/${chart}/options`, key).filters || [], plans = {};
  const plan = o => planOf_(o.id + ' ' + o.display_name), products = f => (f.options || []).filter(plan);
  const exact = all.filter(f => /^product(_id|_identifier)?$/i.test(f.id)), close = all.filter(f => /product/i.test(f.id) && !/duration|categor|type/i.test(f.id));
  const f = exact.concat(close).find(f => products(f).length);
  if (!f) throw new Error('RevenueCat didn\u2019t list the plans.');
  products(f).forEach(o => { const k = plan(o); (plans[k] = plans[k] || []).push(o.id); });
  Object.keys(plans).forEach(k => { plans[k] = '&filters=' + encodeURIComponent(JSON.stringify([{ name: f.id, values: plans[k] }])); });
  return plans;
}

function revenueCat_() {
  const p = props_(), key = p.getProperty('RC_KEY'), project = p.getProperty('RC_PROJECT');
  if (!key) return { on: false };
  const cache = CacheService.getScriptCache(), saved = cache.get('rc5');
  if (saved) return JSON.parse(saved);
  const out = { on: true, error: '', at: Date.now(), days: [], now: {}, ranks: [], has: [] };
  // One part failing (say, a permission the key doesn't have) leaves the others working.
  const attempt = (f, other) => { try { return f(); } catch (err) { out.error = out.error || String(err.message || err).slice(0, 300); return other; } };
  const chart = (name, extra) => attempt(() => rcChart_(name, key, project, extra), {}), PROCEEDS = '&selectors=' + encodeURIComponent('{"revenue_type":"proceeds"}');
  // Revenue twice: what's left after tax and Apple's fee, and what people paid (the chart's own default).
  const started = chart('actives_new');
  const parts = { usd: rcSum_(chart('revenue', PROCEEDS)), gross: rcSum_(chart('revenue')), paid: rcSum_(started, newPayers_), dl: rcSum_(chart('customers_new')) };
  // Trials and plans. has says which of them arrived, so the page can tell "none" from "don't know".
  const more = { direct: rcSum_(started, directPayers_) };
  attempt(() => { Object.assign(more, trials_(rcChart_('trial_conversion_rate', key, project))); out.has.push('trials'); });
  attempt(() => {
    const filters = planFilters_('actives_new', key, project), got = {};
    PLANS.filter(k => filters[k]).forEach(k => {
      got['direct_' + k] = rcSum_(rcChart_('actives_new', key, project, filters[k]), directPayers_);
      got['usd_' + k] = rcSum_(rcChart_('revenue', key, project, PROCEEDS + filters[k]));
    });
    Object.assign(more, got); out.has.push('plans');
  });
  // Days with none are left out, to keep the reply small.
  Object.keys(more).forEach(k => { parts[k] = {}; Object.keys(more[k]).forEach(d => { if (more[k][d]) parts[k][d] = more[k][d]; }); });
  const days = {};
  Object.keys(parts).forEach(m => Object.keys(parts[m]).forEach(d => { (days[d] = days[d] || {})[m] = parts[m][d]; }));
  out.days = Object.keys(days).sort().map(d => [d, days[d]]);
  attempt(() => rcGet_(`/projects/${project}/metrics/overview`, key).metrics.forEach(m => { out.now[m.id] = m.value; }));
  try {
    out.ranks = rcGet_(`/projects/${project}/benchmarks`, key).metrics.filter(m => m.percentile_bucket && m.store === 'app_store')
      .map(m => ({ name: m.metric_display_name, bucket: m.percentile_bucket, sure: m.is_eligible_for_benchmarking, category: m.comparison_category }));
  } catch (err) { /* ranks are a bonus, and need their own permission */ }
  cache.put('rc5', JSON.stringify(out), out.error ? 60 : 900);
  return out;
}
