// Mahjong Dojo waitlist: saves signups to this Google Sheet.
// Paste this whole file into Extensions > Apps Script of a new Google Sheet, then
// Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).

const SHEET_NAME = 'Signups';
const FREE_SPOTS = 100;

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['Signed up', 'Email', 'Name', 'Position', 'First 100', 'Source', 'Phone']);
    sh.setFrozenRows(1);
  }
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

// GET: how many people have signed up (for the "spots left" bar).
function doGet() {
  return json_({ ok: true, count: count_(sheet_()) });
}

// POST: add a signup. Body is JSON: { email, name, source, website }.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    let d = {};
    try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { d = {}; }
    if (d.website) return json_({ ok: true, position: 0 }); // hidden field only bots fill in

    const email = String(d.email || '').trim().toLowerCase().slice(0, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, error: 'bad_email' });

    const sh = sheet_();
    if (!sh.getRange(1, 7).getValue()) sh.getRange(1, 7).setValue('Phone');
    const n = count_(sh);
    if (n > 0) {
      const emails = sh.getRange(2, 2, n, 1).getValues();
      for (let i = 0; i < n; i++) {
        if (String(emails[i][0]).toLowerCase() === email) return json_({ ok: true, position: i + 1, already: true, count: n });
      }
    }
    const pos = n + 1;
    sh.appendRow([new Date(), clean_(email, 200), clean_(d.name, 80), pos, pos <= FREE_SPOTS ? 'YES' : '', clean_(d.source, 80), clean_(d.phone, 30)]);
    return json_({ ok: true, position: pos, count: pos });
  } finally {
    lock.releaseLock();
  }
}
