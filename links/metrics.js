// The numbers behind the dashboard: which page a visit or download belongs to, what each page earned, and where people drop off.
// No page code in here, so tests/dashboard.test.mjs can run it.

export const DAY = 864e5, HOUR = 36e5;
export const CREATOR_CUT = .5;   // creators get half of what's left after Apple's fee
export const APP_STORE = 'appstore', UNNAMED = 'unnamed';

// Each group keeps its color whatever is on screen.
export const GROUPS = [
  { id: 'tiktok', name: 'TikTok', color: 'var(--s1)' },
  { id: 'instagram', name: 'Instagram', color: 'var(--s2)' },
  { id: 'website', name: 'Website', color: 'var(--s3)' },
  { id: 'creators', name: 'Creators', color: 'var(--s4)' },
  { id: APP_STORE, name: 'App Store search', color: 'var(--s5)' },
  { id: 'other', name: 'Other', color: 'var(--s0)' },
];
const NAMES = { tiktok: 'TikTok', instagram: 'Instagram', website: 'Website', youtube: 'YouTube', facebook: 'Facebook', waitlist: 'Old waitlist', invite: 'Old invites',
  [APP_STORE]: 'App Store search', [UNNAMED]: 'Unknown' };
export const OWN_LINKS = { tiktok: '/tt', instagram: '/ig', website: '', youtube: '/yt', facebook: '/fb' };

// Where each step's typical rate comes from. "Education" is the app's App Store category.
const RC = 'https://www.revenuecat.com/state-of-subscription-apps';
export const PAID_BENCH = { bench: .031, who: 'Education median on iPhone, within 35 days of the download', source: RC };
export const STEPS = [
  { id: 'click', from: 'visits', to: 'clicks', name: 'Visit → App Store', fix: 'Make “Open in browser” the main step on the TikTok page.' },
  { id: 'download', from: 'clicks', to: 'dl', name: 'App Store → Download', bench: .168, who: 'Education average, US', source: 'https://adapty.io/blog/app-store-conversion-rate/', fix: 'Test the first three screenshots and the icon.' },
  { id: 'paid', from: 'dl', to: 'paid', name: 'Download → Paid', ...PAID_BENCH, fix: 'Test the paywall people see right after onboarding.' },
];

/** Which page a visit's source or an Apple campaign belongs to. Both go through here, so their numbers line up. */
export function pageOf(raw, people) {
  raw = String(raw || '').toLowerCase().trim();
  if (people.some(p => p.slug === raw)) return raw;
  if (/tiktok/.test(raw) || raw === 'tt') return 'tiktok';
  if (/instagram|^ig(-|_|$)/.test(raw)) return 'instagram';
  if (raw === 'yt') return 'youtube';
  if (raw === 'fb') return 'facebook';
  // The home page: typed in, or opened from another website. Apple calls it "Mahjong Dojo Website".
  if (!raw || raw === 'direct' || raw.includes('.') || raw === 'website' || raw === 'mahjong dojo website') return 'website';
  return raw;
}
export const groupOf = (page, people) => people.some(p => p.slug === page) ? 'creators' : GROUPS.some(g => g.id === page) ? page : 'other';
export const nameOf = (page, people) => people.find(p => p.slug === page)?.name || NAMES[page] || page;

const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const plus = (t, days) => { const d = new Date(t); d.setDate(d.getDate() + days); return d.getTime(); };
const total = list => list.reduce((a, r) => a + r.n, 0);

/** The script's reply, sorted out. */
export function model(d) {
  const people = d.links || [];
  const visits = d.visits.map(([h, kind, source, n]) => ({ t: h * HOUR, kind, page: pageOf(source, people), n }));
  const store = [], named = [];
  for (const [level, period, day, name, metric, n] of d.apple?.rows || []) {
    const from = date(day);
    if (level === 'all') store.push({ from, to: plus(from, 1), channel: name.toLowerCase(), metric, n });
    else {
      const to = period === 'D' ? plus(from, 1) : period === 'W' ? plus(from, 7) : new Date(new Date(from).getFullYear(), new Date(from).getMonth() + 1, 1).getTime();
      named.push({ from, to, period, page: pageOf(name, people), metric, n });
    }
  }
  const live = (d.rc?.days || []).flatMap(([day, v]) => Object.entries(v).map(([metric, n]) => ({ from: date(day), to: plus(date(day), 1), metric, n })));
  // Apple's numbers lead, because they can be split by page. RevenueCat fills in until Apple's arrive.
  const by = store.length ? 'apple' : live.length ? 'rc' : '';
  const days = by === 'apple' ? store : live;
  return { people, visits, store, named, live, by, days, ready: by !== '', through: days.reduce((a, r) => Math.max(a, r.to), 0),
    apple: d.apple || { on: false }, rc: d.rc || { on: false }, script: d.v || 1 };
}

const isVisit = k => k === 'appstore' || k === 'open', isClick = k => k !== 'open';
const within = (r, from, to) => r.from >= from && r.to <= to;

/** One of Apple's numbers for a page. Daily, weekly and monthly reports each leave out groups under 5 people, so all are at
    or under the real number (give or take Apple's noise) and the biggest is the closest. */
function namedSum(m, page, metric, from, to) {
  const sums = { D: 0, W: 0, M: 0 };
  for (const r of m.named) if (r.page === page && r.metric === metric && within(r, from, to)) sums[r.period] += r.n;
  return Math.max(0, ...Object.values(sums));
}
const daySum = (m, metric, from, to, test = () => true) => total(m.days.filter(r => r.metric === metric && within(r, from, to) && test(r)));
const METRICS = ['dl', 'paid', 'usd'];

/** Everything about one page ('' for all of them) from one time to another. Apple's and RevenueCat's numbers are null while unknown. */
export function stats(m, page, from, to) {
  const v = m.visits.filter(r => (!page || r.page === page) && r.t >= from && r.t < to);
  const out = { page, visits: total(v.filter(r => isVisit(r.kind))), clicks: total(v.filter(r => isClick(r.kind))) };
  const get = !m.ready ? null
    : !page ? k => daySum(m, k, from, to)
    : m.by !== 'apple' ? null
    : page === APP_STORE ? k => daySum(m, k, from, to, r => isSearch(r.channel))
    : k => namedSum(m, page, k, from, to);
  for (const k of METRICS) out[k] = !get ? null : get(k);
  return out;
}

const isLink = channel => /referr/.test(channel), isSearch = channel => /search|browse/.test(channel);

/**
 * Every page's stats. Apple names a link only where it brought 5 or more people, so the links' named numbers come up short of what
 * all links brought together, which Apple does tell. The rest is shared out: downloads by App Store clicks, everything after by downloads.
 * sure[k] is the part of a number that Apple named (1 = all of it).
 */
export function pages(m, from, to) {
  const known = [...new Set(['tiktok', 'instagram', 'website', ...m.people.map(p => p.slug), ...m.visits.map(r => r.page), ...m.named.map(r => r.page)])];
  const list = known.map(p => ({ ...stats(m, p, from, to), sure: {} }));
  if (m.by === 'apple') {
    const sum = (k, test) => daySum(m, k, from, to, r => test(r.channel));
    for (const k of METRICS) {
      const by = k === 'dl' ? 'clicks' : 'dl', weight = list.reduce((a, p) => a + p[by], 0);
      const rest = weight ? Math.max(0, sum(k, isLink) - list.reduce((a, p) => a + p[k], 0)) : 0;
      for (const p of list) { const named = p[k]; p[k] += rest * p[by] / (weight || 1); p.sure[k] = p[k] ? named / p[k] : 1; }
    }
    const unknown = { page: UNNAMED, visits: 0, clicks: 0, sure: {} };
    for (const k of METRICS) unknown[k] = sum(k, c => !isLink(c) && !isSearch(c));
    list.push({ ...stats(m, APP_STORE, from, to), sure: {} });
    if (METRICS.some(k => unknown[k] > 0)) list.push(unknown);
  }
  for (const p of list) {
    p.group = groupOf(p.page, m.people); p.name = nameOf(p.page, m.people); p.creator = p.group === 'creators';
    p.cut = p.usd === null ? null : p.creator ? Math.max(0, p.usd) * CREATOR_CUT : 0;
    p.keep = p.usd === null ? null : p.usd - p.cut;
  }
  return list;
}
/** Whether a page's number is mostly Apple's own, rather than shared out. */
export const isSure = (p, k) => (p.sure?.[k] ?? 1) >= .8;

/** What creators are owed in total, and what's left. */
export function split(list, usd) {
  const cut = list.reduce((a, p) => a + (p.cut || 0), 0);
  return { cut, keep: usd - cut, guess: list.some(p => p.creator && !isSure(p, 'usd')) };
}

/** 95% range for a rate (Wilson), so a page with 2 buyers out of 3 doesn't look like a winner. */
export function range95(hits, n) {
  if (!n) return [0, 1];
  const z = 1.96, p = Math.min(1, hits / n), a = p + z * z / (2 * n), b = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)), c = 1 + z * z / n;
  return [Math.max(0, (a - b) / c), Math.min(1, (a + b) / c)];
}

export function judge(hits, n, bench) {
  if (!n) return 'none';
  if (!bench) return 'plain';
  const [lo, hi] = range95(hits, n);
  return hi < bench ? 'below' : lo > bench ? 'above' : n * bench < 5 ? 'early' : 'par';
}

/** Each step of the way from a visit to a payment, for all pages or one, against the typical rate. */
export function steps(m, page, from, to) {
  // Apple is a few days behind. Only compare the days both sides have.
  const end = m.ready ? Math.min(to, m.through) : to;
  const one = page && page !== APP_STORE && m.by === 'apple', memo = {};
  const get = (a, b) => memo[a + '-' + b] ||= one ? pages(m, a, b).find(p => p.page === page) || stats(m, page, a, b) : stats(m, page, a, b);
  const usd = get(from, to).usd, days = Math.max(1, (end - from) / DAY);
  return STEPS.map(s => {
    let a, b, sure = true;
    if (s.id === 'click') { const x = get(from, to); [a, b] = [x.visits, Math.min(x.clicks, x.visits)]; }
    else {
      const x = get(from, end);
      [a, b] = [x[s.from], x[s.to]]; sure = isSure(x, s.from) && isSure(x, s.to);
      // Downloads from App Store search never clicked a link, so they don't count towards the links' rate.
      if (s.id === 'download' && !page && m.by === 'apple' && b !== null) b = total(m.days.filter(r => r.metric === 'dl' && within(r, from, end) && isLink(r.channel)));
    }
    if (page === APP_STORE && s.id !== 'paid') a = null;
    // RevenueCat's new people include those from App Store search, who never clicked a link.
    if (m.by === 'rc' && s.id === 'download') a = null;
    const known = a !== null && b !== null && a > 0, rate = known ? Math.min(1, b / a) : null, state = !known ? 'none' : sure ? judge(b, a, s.bench) : 'early';
    // What reaching the typical rate would add in 30 days, with everything after this step staying the same.
    const worth = state === 'below' && b > 0 && usd > 0 ? usd * (s.bench / rate - 1) * 30 / days : null;
    return { ...s, a, b, sure, rate, state, worth, lost: known ? Math.max(0, a - b) : null };
  });
}

/** The step to fix first: the one furthest under its typical rate. */
export const worst = list => list.filter(s => s.state === 'below').sort((a, b) => a.rate / a.bench - b.rate / b.bench)[0] || null;

/** All links together. Apple always counts these in full, however small each one is. */
export const allLinks = (m, from, to) => { const n = k => daySum(m, k, from, to, r => isLink(r.channel || '')); return { page: '', name: 'All links', group: '', dl: n('dl'), paid: n('paid'), sure: {} }; };

/** Rows for the day chart: visits by group, or money in. */
export const visitRows = (m, page, from, to) => m.visits.filter(r => isVisit(r.kind) && r.t >= from && r.t < to && (!page || r.page === page)).map(r => ({ t: r.t, n: r.n, group: groupOf(r.page, m.people) }));
export function moneyRows(m, page, from, to) {
  const rows = page && page !== APP_STORE ? m.named.filter(r => r.page === page && r.period === 'D') : m.days.filter(r => !page || /search|browse/.test(r.channel || ''));
  return rows.filter(r => r.metric === 'usd' && within(r, from, to)).map(r => ({ t: r.from, n: r.n, group: 'usd' }));
}
/** The last n days of one number, for the small lines under the headline figures. */
export function dailies(m, page, metric, to, n = 14) {
  return Array.from({ length: n }, (_, i) => { const a = plus(to, i - n); return stats(m, page, a, plus(a, 1))[metric] || 0; });
}
