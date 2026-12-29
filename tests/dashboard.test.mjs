// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { google, apple, appleKey, revenueCat } from './fake-google.mjs';
import * as M from '../links/metrics.js';
import { demo } from '../links/demo.js';

const tsv = (head, ...rows) => [head, ...rows].map(r => r.join('\t')).join('\n') + '\n';
const DL = ['Date', 'App Name', 'Download Type', 'Source Type', 'Campaign', 'Counts'], DLS = DL.filter(c => c !== 'Campaign');
const BUY = ['Date', 'Purchase Type', 'Source Type', 'Campaign', 'Purchases', 'Proceeds in USD', 'Sales in USD', 'Paying Users'];
const EV = ['Event Date', 'Event Sub Type', 'Event Grouping', 'App Download Source Type', 'Campaign', 'Counts'];
const files = {
  'App Downloads Standard|DAILY': [
    { date: '2026-12-21', text: tsv(DLS, ['2026-12-20', 'x', 'First-time Download', 'App referrer', 1]) }, // replaced by the next one
    { date: '2026-12-22', text: tsv(DLS, ['2026-12-20', 'x', 'First-time Download', 'App referrer', 40], ['2026-12-20', 'x', 'First-time Download', 'App Store search', 10], ['2026-12-20', 'x', 'Redownload', 'App referrer', 99]) }],
  'App Downloads Detailed|DAILY': [{ date: '2026-12-22', text: tsv(DL, ['2026-12-20', 'x', 'First-time Download', 'App referrer', 'sarah', 6], ['2026-12-20', 'x', 'First-time Download', 'App referrer', '', 9], ['2026-12-20', 'x', 'First-time Download', 'App referrer', '=EVIL()', 5]) }],
  'App Downloads Detailed|WEEKLY': [{ date: '2026-12-22', text: tsv(DL, ['2026-12-14', 'x', 'First-time Download', 'App referrer', 'Sarah', 20]) }],
  'App Store Purchases Standard|DAILY': [{ date: '2026-12-22', text: tsv(BUY.filter(c => c !== 'Campaign'), ['2026-12-20', 'In-app purchases', 'App referrer', 3, 74.5, 104.97, 3]) }],
  'Subscription Event Standard|DAILY': [{ date: '2026-12-22', text: tsv(EV.filter(c => c !== 'Campaign'), ['2026-12-20', 'Free Trial Starts', 'Offer Starts', 'App referrer', 8], ['2026-12-20', 'Full Price from Free Trial', 'Paid Subscriptions from Offers', 'App referrer', 2],
    ['2026-12-20', 'Full Price Subscription Starts', 'Paid Subscription Starts', 'App referrer', 1], ['2026-12-20', 'Entered Billing Retry from Free Trial', 'Entered Billing Issue', 'App referrer', 7]) }],
};

function connected() {
  const key = appleKey(), g = google({ http: apple({ key, files }) });
  g.owner({ type: 'link', slug: 'sarah', name: 'Sarah' });
  const d = g.owner({ type: 'connect', service: 'apple', issuer: '69a6de70-0000-47e3-e053-5b8c7c11a4d1', kid: 'ABC1234567', p8: key.p8 });
  return { g, d };
}

test('Apple: signs in, asks for reports, and saves them once', () => {
  const { g, d } = connected();
  assert.equal(d.ok, true, d.message);
  assert.equal(g.triggers.length, 1);
  const { apple: a } = g.owner({ type: 'sync' });
  assert.equal(a.error, '');
  const sum = (level, period, metric) => a.rows.filter(r => r[0] === level && r[1] === period && r[4] === metric).reduce((x, r) => x + r[5], 0);
  assert.equal(sum('all', 'D', 'dl'), 50);
  assert.equal(sum('campaign', 'D', 'dl'), 11);
  assert.deepEqual([sum('all', 'D', 'usd'), sum('all', 'D', 'paid')], [74.5, 3]);
  const again = g.owner({ type: 'sync' }).apple;
  assert.equal(again.rows.length, a.rows.length);
  assert.ok(!JSON.stringify(again).includes('PRIVATE KEY'));
});

test('a creator’s page uses Apple’s count, and shows no money', () => {
  const { g } = connected();
  g.owner({ type: 'sync' });
  const page = g.post({ type: 'creator', key: g.owner({ type: 'dash' }).links[0].key });
  assert.equal(page.downloads, 20);
  assert.ok(!('apple' in page) && !('rc' in page) && !JSON.stringify(page).includes('usd'));
});

test('only the owner can connect, sync or read', () => {
  const { g } = connected();
  for (const type of ['dash', 'sync', 'connect', 'link', 'downloads']) assert.equal(g.post({ type, password: 'wrong' }).error, 'password');
  assert.equal(g.post({ type: 'constructor' }).error, 'bad_email');
});

test('Apple: a bad key says so and saves nothing', () => {
  const g = google({ http: apple({ key: appleKey(), files }) });
  const send = p8 => g.owner({ type: 'connect', service: 'apple', issuer: '69a6de70-0000-47e3-e053-5b8c7c11a4d1', kid: 'ABC1234567', p8 });
  assert.match(send(appleKey().p8).message, /didn’t accept/);
  assert.match(send('hello').message, /isn’t an App Store Connect key/);
  assert.equal(g.owner({ type: 'dash' }).apple.on, false);
});

test('RevenueCat: reads both kinds of chart, and one refused part leaves the rest', () => {
  const t = Math.floor(Date.UTC(2026, 11, 20) / 1000);
  const http = url => {
    if (/\/projects$/.test(url)) return { body: { items: [{ id: 'proj1' }] } };
    if (/overview/.test(url)) return { body: { metrics: [{ id: 'mrr', value: 120 }] } };
    if (/benchmarks/.test(url)) return { code: 403, body: { message: 'no' } };
    if (/charts\/revenue/.test(url)) return { body: { values: [{ cohort: t, measure: 0, value: /"revenue_type":"proceeds"/.test(decodeURIComponent(url)) ? 29.7 : 34.99 }, { cohort: t, measure: 1, value: 1 }] } };
    if (/actives_new/.test(url)) return { body: { values: [[t, 4]] } };
    return { code: 403, body: { message: 'not allowed' } };
  };
  const { rc } = google({ http }).owner({ type: 'connect', service: 'revenuecat', key: 'sk_test' });
  assert.deepEqual(rc.days, [['2026-12-20', { usd: 29.7, gross: 34.99, paid: 4 }]]);
  assert.equal(rc.now.mrr, 120);
  assert.match(rc.error, /not allowed/);
});

function young() {
  const now = new Date(2026, 11, 27, 15).getTime(), g = google({ http: revenueCat({ now }) }), H = 36e5;
  g.owner({ type: 'link', slug: 'sarah', name: 'Sarah' });
  const d = g.owner({ type: 'connect', service: 'revenuecat', key: 'sk_test' });
  // Links were counted for the last 2 days only. One test click long before doesn't count as the start.
  d.visits = [[(now - 9 * M.DAY) / H, 'appstore', 'direct', 1], ...[1, 0].flatMap(ago => [['tiktok', 300], ['sarah', 100]].map(([src, n]) => [Math.floor((now - ago * M.DAY) / H), 'appstore', src, n]))];
  return { d, now, from: new Date(2026, 11, 14).getTime(), week: new Date(2026, 11, 21).getTime(), to: new Date(2026, 11, 28).getTime() };
}

test('RevenueCat: everyone who paid counts, not only trial conversions', () => {
  const { d, now, from, week, to } = young(), m = M.model(d, now);
  assert.equal(d.v, 5); assert.equal(m.by, 'rc');
  assert.deepEqual([M.stats(m, '', from, to).dl, M.stats(m, '', from, to).paid], [960, 9]);
  assert.equal(M.stats(m, '', week, to).paid, 6);
});

test('trials and plans: every way in, and what became of the trials', () => {
  const { d, now, from, week, to } = young(), m = M.model(d, now), p = M.plans(m, from, to);
  assert.equal(d.rc.error, ''); assert.deepEqual(d.rc.has, ['trials', 'plans']);
  assert.deepEqual(p.paths.map(q => [q.id, q.n, q.usd]), [['yearly', 3, 30], ['offer', 2, 20], ['weekly', 1, 10]]); // the price test's twin counts as yearly
  assert.deepEqual([p.trial.n, p.trial.kept, p.trial.ended, p.trial.pending], [10, 3, 4, 3]);
  assert.equal(p.trial.rate, 3 / 7); // running trials don't pull it down
  assert.deepEqual([p.dl, p.picked, p.paid], [960, 16, 9]);
  const short = M.plans(m, week, to);
  assert.deepEqual([short.trial.n, short.trial.kept, short.picked], [6, 2, 9]);
});

test('trials and plans: parts RevenueCat can’t tell are left out, not shown as zero', () => {
  const { d, now, from, to } = young(), get = has => M.plans(M.model({ ...d, rc: { ...d.rc, has } }, now), from, to);
  assert.deepEqual(get(['trials']).paths, [{ id: 'direct', n: 6, usd: null }]);
  assert.equal(get(['plans']).trial, null);
  assert.equal(M.plans(M.model({ ...d, v: 4 }, now), from, to), null);
  // A failing trial chart says so, and everything else still works.
  const rc = revenueCat({ now }), g = google({ http: url => /trial_conversion_rate/.test(url) ? { body: { measures: [{ display_name: 'Rate' }], values: [] } } : rc(url) });
  const broken = g.owner({ type: 'connect', service: 'revenuecat', key: 'sk_test' }).rc;
  assert.match(broken.error, /trial chart.*Rate/); assert.deepEqual(broken.has, ['plans']); assert.equal(M.plans(M.model({ ...d, rc: broken }, now), from, to).picked, 6);
});

test('sample numbers: trials and plans add up', () => {
  const now = new Date(2026, 11, 27, 15).getTime(), p = M.plans(M.model(demo(now)), 0, now + M.DAY);
  assert.ok(p.trial.n > 0 && p.trial.pending > 0 && p.paths.every(q => q.n > 0 && q.usd > 0));
  assert.equal(p.paid, p.trial.kept + p.paths.reduce((a, q) => a + q.n, 0));
});

test('downloads and paid show before Apple’s reports, and pages add up', () => {
  const { d, now, from, to } = young(), m = M.model(d, now), [, download, paid] = M.steps(m, '', from, to), list = M.pages(m, from, to), all = M.stats(m, '', from, to);
  assert.deepEqual([download.a, download.b, download.rate], [800, 160, .2]);
  assert.equal(download.since, new Date(2026, 11, 26).getTime());
  assert.equal(download.extra, true); assert.notEqual(download.state, 'above');
  assert.equal(paid.rate, 9 / 960);
  for (const k of ['dl', 'paid', 'usd']) assert.ok(Math.abs(list.reduce((a, p) => a + p[k], 0) - all[k]) < .01, k);
  const sarah = list.find(p => p.page === 'sarah');
  assert.ok(Math.abs(sarah.dl - 40) < .01 && !M.isSure(sarah, 'dl') && !M.isSure(sarah, 'usd'));
  assert.ok(Math.abs(list.find(p => p.page === M.UNNAMED).dl - 800) < .01);
});

test('with the script before this, paid is at least today’s subscribers, and unknown for shorter dates', () => {
  const { d, now, from, week, to } = young(), m = M.model({ ...d, v: 2, rc: { ...d.rc, days: d.rc.days.map(([k, v]) => [k, { ...v, paid: v.paid ? 1 : 0 }]) } }, now);
  assert.equal(M.stats(m, '', from, to).paid, 9);
  assert.equal(M.stats(m, '', week, to).paid, null);
  assert.ok(M.pages(m, week, to).every(p => p.paid === null));
});

test('revenue before Apple’s fee: RevenueCat’s number, or 15% with an older script', () => {
  const { d, now, from, to } = young(), sent = M.beforeFee(M.model(d, now), from, to);
  assert.ok(sent.sure && Math.abs(sent.ratio - 30 / 24.7) < 1e-9);
  const old = M.beforeFee(M.model({ ...d, v: 3, rc: { ...d.rc, days: d.rc.days.map(([k, { gross, ...v }]) => [k, v]) } }, now), from, to);
  assert.ok(!old.sure && Math.abs(old.ratio - 1 / .85) < 1e-9);
});

test('visits and App Store clicks are counted apart', () => {
  const now = new Date(2026, 11, 27, 15).getTime(), h = Math.floor(now / 36e5), base = young().d;
  const m = M.model({ ...base, visits: [[h, 'open', 'tiktok', 10], [h, 'tap', 'tiktok', 4], [h, 'appstore', 'direct', 3]] }, now), n = c => M.visitRows(m, '', 0, now + 36e5, c).reduce((a, r) => a + r.n, 0);
  assert.deepEqual([n(false), n(true)], [13, 7]);
});

test('visits and campaigns land on the same page', () => {
  const people = [{ slug: 'sarah', name: 'Sarah' }];
  for (const [raw, page] of [['tt', 'tiktok'], ['l.instagram.com', 'instagram'], ['Sarah', 'sarah'], ['direct', 'website'], ['www.google.com', 'website'], ['Mahjong Dojo Website', 'website'], ['newsletter', 'newsletter']])
    assert.equal(M.pageOf(raw, people), page, raw);
});

test('pages add up to the totals, and creators get half', () => {
  const now = new Date(2026, 11, 27, 15).getTime(), m = M.model(demo(now)), to = new Date(2026, 11, 28).getTime(), from = new Date(2026, 10, 28).getTime();
  const all = M.stats(m, '', from, to), list = M.pages(m, from, to), s = M.split(list, all.usd);
  assert.ok(all.usd > 0 && s.cut > 0);
  assert.ok(Math.abs(s.keep + s.cut - all.usd) < .01);
  for (const p of list) assert.equal(p.cut, p.creator ? p.usd / 2 : 0);
  for (const k of ['visits', 'dl', 'paid', 'usd']) { const sum = list.reduce((a, p) => a + p[k], 0); assert.ok(Math.abs(sum - all[k]) / all[k] < .03, `${k}: ${sum} of ${all[k]}`); }
});

test('what Apple hides is shared out, marked, and never ranked or called a problem', () => {
  const { g } = connected();
  const m = M.model(g.owner({ type: 'sync' })), from = new Date(2026, 11, 14).getTime(), to = new Date(2026, 11, 27).getTime();
  const p = M.pages(m, from, to).find(x => x.page === 'sarah');
  assert.ok(p.usd > 0 && p.usd <= 74.5);
  assert.equal(M.isSure(p, 'usd'), false);
  assert.ok(M.steps(m, 'sarah', from, to).every(s => s.state !== 'below'));
});

test('a step is only called a problem when the numbers are sure', () => {
  assert.equal(M.judge(0, 10, .065), 'early');
  assert.equal(M.judge(10, 1000, .065), 'below');
  assert.equal(M.judge(65, 1000, .065), 'par');
  assert.equal(M.judge(120, 1000, .065), 'above');
  assert.equal(M.judge(0, 0, .065), 'none');
});

test('works with the script that’s live today', () => {
  const m = M.model({ ok: true, visits: [[Math.floor(Date.now() / 36e5), 'open', 'tiktok', 3], [Math.floor(Date.now() / 36e5), 'tap', 'tiktok', 1]], links: [] });
  const from = Date.now() - M.DAY, to = Date.now() + M.DAY, s = M.steps(m, '', from, to);
  assert.equal(M.stats(m, '', from, to).dl, null);
  assert.equal(s[0].rate, 1 / 3);
  assert.deepEqual(s.slice(1).map(x => x.state), ['none', 'none']);
});

test('every link carries its own Apple campaign, and that campaign comes back to the same page', async () => {
  const { appStoreLink } = await import('../waitlist/appstore.js');
  const people = [{ slug: 'sarah', name: 'Sarah' }, { slug: 'mei', name: 'Mei' }], seen = new Set();
  for (const page of ['tiktok', 'instagram', 'youtube', 'facebook', 'website', 'sarah', 'mei']) {
    const q = new URL(appStoreLink(page)).searchParams;
    assert.ok(q.get('pt'), 'has the provider token');
    seen.add(q.get('ct'));
    assert.equal(M.pageOf(q.get('ct'), people), page);
  }
  assert.equal(seen.size, 7);
});

test('channels only get a rate of their own once Apple names them', () => {
  const now = Date.now(), d = demo(now), of = p => p.group;
  const [click, download, paid] = M.stepsBy(M.model(d, now), of, now - 90 * M.DAY, now + M.DAY);
  assert.equal(click.length, 4);
  assert.ok(download.filter(r => r.sure).length >= 3);
  assert.ok(new Set(download.filter(r => r.sure).map(r => r.rate.toFixed(3))).size > 1);
  assert.ok(paid.some(r => r.id === M.APP_STORE) && !download.some(r => r.id === M.APP_STORE));
  const before = M.stepsBy(M.model({ ...d, apple: { on: true, rows: [] } }, now), of, now - 90 * M.DAY, now + M.DAY);
  assert.ok(before[0].every(r => r.sure));
  assert.ok(before[1].length && before[1].every(r => !r.sure) && before[2].every(r => !r.sure));
});
