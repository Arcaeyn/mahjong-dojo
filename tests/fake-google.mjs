// Runs waitlist/apps-script.gs outside Google: a pretend sheet, and pretend Apple and RevenueCat servers.
import { readFileSync } from 'node:fs';
import { createHash, createHmac, generateKeyPairSync, randomUUID, verify } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import vm from 'node:vm';

const signed = buf => [...buf].map(b => b > 127 ? b - 256 : b), buffer = x => typeof x === 'string' ? Buffer.from(x) : Buffer.from(x.map(b => (b + 256) % 256));

class Sheet {
  constructor() { this.rows = []; this.max = 1000; }
  getLastRow() { return this.rows.length; }
  getMaxRows() { return this.max; }
  insertRowsAfter(_, n) { this.max += n; }
  appendRow(r) { this.rows.push(r.map(v => typeof v === 'string' ? v.replace(/^'/, '') : v)); }
  setFrozenRows() {}
  getRange(row, col, n = 1, w = 1) {
    if (row + n - 1 > this.max) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
    const s = this, range = {
      getValue: () => s.rows[row - 1]?.[col - 1] ?? '',
      getValues: () => Array.from({ length: n }, (_, i) => Array.from({ length: w }, (_, j) => s.rows[row - 1 + i]?.[col - 1 + j] ?? '')),
      setValue: v => range.setValues([[v]]),
      setValues: v => { v.forEach((r, i) => r.forEach((x, j) => { (s.rows[row - 1 + i] ||= [])[col - 1 + j] = typeof x === 'string' ? x.replace(/^'/, '') : x; })); return range; },
      setNumberFormat: () => range,
      clearContent: () => { s.rows.splice(row - 1, n); return range; },
    };
    return range;
  }
}

/** opts.http(url, options) answers { code, body } for Apple's and RevenueCat's servers. */
export function google({ http, password = 'test' }) {
  const sheets = { Dashboard: new Sheet() }, props = {}, triggers = [], cache = {}, mail = [];
  sheets.Dashboard.appendRow(['Dashboard password', password]);
  const response = ({ code = 200, body = {} }) => ({
    getResponseCode: () => code, getContentText: () => typeof body === 'string' ? body : JSON.stringify(body), getBlob: () => ({ setContentType: () => body }),
  });
  const lock = { waitLock() {}, tryLock: () => true, releaseLock() {} };
  const world = {
    console, Date, JSON, Math, Object, String, Number, Array, Set, BigInt, RegExp, Error, encodeURIComponent, isNaN,
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new Sheet()) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, setProperties: o => Object.assign(props, o), deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock },
    ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger: t => triggers.splice(triggers.indexOf(t), 1),
      newTrigger: f => { const t = { getHandlerFunction: () => f, timeBased: () => t, everyDays: () => t, atHour: () => t, create: () => triggers.push(t) }; return t; } },
    ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => s }) },
    Logger: { log() {} },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    MailApp: { sendEmail: m => { if (mail.broken) throw new Error('quota'); mail.push(m); } },
    UrlFetchApp: { fetch: (url, o = {}) => response(http(url, o)) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 1 }, getUuid: randomUUID, computeDigest: (_, x) => signed(createHash('sha256').update(buffer(x)).digest()),
      computeHmacSha256Signature: (v, k) => signed(createHmac('sha256', buffer(k)).update(buffer(v)).digest()),
      base64Decode: s => signed(Buffer.from(s, 'base64')), base64EncodeWebSafe: x => buffer(x).toString('base64url'),
      ungzip: b => ({ getDataAsString: () => gunzipSync(b).toString() }), formatDate: d => d.toISOString().slice(0, 10),
    },
  };
  vm.createContext(world);
  vm.runInContext(readFileSync(new URL('../waitlist/apps-script.gs', import.meta.url), 'utf8'), world);
  const post = body => JSON.parse(world.doPost({ postData: { contents: JSON.stringify(body) } }));
  return { world, sheets, props, triggers, mail, post, owner: body => post({ password, ...body }) };
}

export function appleKey() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { p8: privateKey.export({ type: 'pkcs8', format: 'pem' }), check: token => {
    const [h, p, s] = token.split('.');
    return verify('sha256', Buffer.from(`${h}.${p}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'));
  } };
}

/** A pretend App Store Connect. files: { "App Downloads Detailed|DAILY": [{ date, text }] }. Requests are made on the first POST. */
export function apple({ key, files }) {
  const requests = [], names = [...new Set(Object.keys(files).map(k => k.split('|')[0]))];
  return (url, o) => {
    if (url.startsWith('https://files/')) { const [k, i] = decodeURIComponent(url.slice(14)).split('#'); return { body: gzipSync(files[k][i].text) }; }
    if (!key.check(o.headers.Authorization.slice(7))) return { code: 401 };
    const path = decodeURIComponent(url.replace('https://api.appstoreconnect.apple.com', '')), list = data => ({ body: { data, links: {} } });
    if (o.method === 'post') { const a = JSON.parse(o.payload).data.attributes; requests.push({ id: a.accessType, attributes: { ...a, stoppedDueToInactivity: false } }); return { code: 201, body: { data: {} } }; }
    if (/analyticsReportRequests\?/.test(path)) return list(requests);
    if (/\/ONGOING\/reports/.test(path)) return list(names.map(n => ({ id: n, attributes: { name: n } })));
    if (/\/ONE_TIME_SNAPSHOT\/reports/.test(path)) return list([]);
    let hit = /analyticsReports\/(.+)\/instances\?filter\[granularity\]=(\w+)/.exec(path);
    if (hit) return list((files[`${hit[1]}|${hit[2]}`] || []).map((f, i) => ({ id: `${hit[1]}|${hit[2]}#${i}`, attributes: { processingDate: f.date } })));
    hit = /analyticsReportInstances\/(.+)\/segments/.exec(path);
    if (hit) return list([{ attributes: { url: 'https://files/' + encodeURIComponent(hit[1]) } }]);
    return { body: { data: { id: '6841078554' } } };
  };
}

/** A pretend RevenueCat for an app that came out `age` days ago: 80 downloads a day and 9 subscribers, 2 of them from trials. */
export function revenueCat({ age = 12, now = Date.now() } = {}) {
  const day = i => (Math.floor(now / 864e5) - i) * 86400, days = Array.from({ length: age }, (_, i) => age - 1 - i);
  const names = ['Trial Conversions', 'Intro Offers', 'Direct Subscriptions', 'Product Changes', 'Resubscriptions'];
  const paid = [[1, 0, 2], [2, 2, 2], [4, 2, 1], [6, 0, 1], [9, 2, 3], [9, 3, 5], [9, 4, 5]]; // [days ago, measure, people]
  // 10 trials: 3 turned into a payment, 4 ended and 3 are still running. [days ago, started, converted, expired, pending]
  const trials = [[9, 4, 1, 3, 0], [4, 3, 2, 1, 0], [1, 3, 0, 0, 3]];
  // Who paid right away, by product. The price test's twin of the yearly plan ends in .d.
  const direct = { p1: [[2, 1], [9, 1]], p2: [[9, 1]], p3: [[4, 1], [9, 1]], p4: [[2, 1]] };
  const products = [['p1', 'com.arcaeyn.mahjongdojo.pro.yearly'], ['p2', 'com.arcaeyn.mahjongdojo.pro.yearly.d'], ['p3', 'com.arcaeyn.mahjongdojo.pro.yearly.offer'], ['p4', 'com.arcaeyn.mahjongdojo.pro.weekly'], ['p5', 'com.arcaeyn.mahjongdojo.pro.lifetime']];
  return url => {
    if (/\/projects$/.test(url)) return { body: { items: [{ id: 'proj1' }] } };
    if (/overview/.test(url)) return { body: { metrics: [{ id: 'mrr', value: 31 }, { id: 'active_subscriptions', value: 9 }, { id: 'new_customers', value: 80 * age }] } };
    if (/benchmarks/.test(url)) return { code: 403, body: { message: 'no' } };
    const chart = (measures, values) => ({ body: { measures: measures.map(display_name => ({ display_name })), values } });
    if (/actives_new\/options/.test(url)) return { body: { filters: [{ id: 'product_duration', options: [{ id: 'P1W', display_name: 'Weekly' }] }, { id: 'product', options: products.map(([id, display_name]) => ({ id, display_name })) }] } };
    if (/trial_conversion_rate/.test(url)) return chart(['Trial Starts', 'Conversions', 'Expirations', 'Pending', 'Completed Trials', 'Conversion Rate'], days.flatMap(i => { const [, n = 0, a = 0, b = 0, c = 0] = trials.find(t => t[0] === i) || []; return [n, a, b, c, a + b, n ? a / n : 0].map((value, measure) => ({ cohort: day(i), measure, value })); }));
    const only = JSON.parse(new URL(url).searchParams.get('filters') || 'null')?.[0];
    if (only && only.name !== 'product') return { code: 400, body: { message: 'Unsupported filter' } };
    const sold = i => only.values.flatMap(p => direct[p]).filter(([ago]) => ago === i).reduce((a, [, n]) => a + n, 0);
    if (only && /actives_new/.test(url)) return chart(names, days.flatMap(i => names.map((_, measure) => ({ cohort: day(i), measure, value: measure === 2 ? sold(i) : measure === 3 ? 7 : 0 }))));
    if (only && /charts\/revenue/.test(url)) return chart(['Revenue'], days.map(i => ({ cohort: day(i), measure: 0, value: sold(i) * 10 })));
    if (/actives_new/.test(url)) return chart(names, days.flatMap(i => names.map((_, measure) => ({ cohort: day(i), measure, value: paid.find(p => p[0] === i && p[1] === measure)?.[2] || 0 }))));
    if (/customers_new/.test(url)) return chart(['New Customers'], days.map(i => ({ cohort: day(i), measure: 0, value: 80 })));
    if (/charts\/revenue/.test(url)) return chart(['Revenue', 'Transactions'], days.flatMap(i => [{ cohort: day(i), measure: 0, value: [1, 2, 4, 6, 9].includes(i) ? (/proceeds/.test(url) ? 24.7 : 30) : 0 }, { cohort: day(i), measure: 1, value: 1 }]));
    return { code: 401 };
  };
}
