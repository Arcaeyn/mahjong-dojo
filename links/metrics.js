// The numbers behind the dashboard: which page a visit or download belongs to, what each page earned, and where people drop off.
// No page code in here, so tests/dashboard.test.mjs can run it.

export const DAY = 864e5, HOUR = 36e5;
export const CREATOR_CUT = .5;   // creators get half of what's left after Apple's fee
export const APPLE_FEE = .15;     // Apple's small business rate, used until RevenueCat's own number is there
export const APP_STORE = 'appstore', UNNAMED = 'unnamed';

// Each group keeps its color whatever is on screen.
export const GROUPS = [
  { id: 'tiktok', name: 'TikTok', color: 'var(--tiktok)' },
  { id: 'instagram', name: 'Instagram', color: 'var(--instagram)' },
  { id: 'website', name: 'Website', color: 'var(--s3)' },
  { id: 'creators', name: 'Creators', color: 'var(--s4)' },
  { id: APP_STORE, name: 'App Store search', color: 'var(--s1)' },
  { id: 'other', name: 'Other', color: 'var(--s0)' },
];
const NAMES = { tiktok: 'TikTok', instagram: 'Instagram', website: 'Website', youtube: 'YouTube', facebook: 'Facebook', waitlist: 'Old waitlist', invite: 'Old invites',
  [APP_STORE]: 'App Store search', [UNNAMED]: 'Not from a link' };
export const OWN_LINKS = { tiktok: '/tt', instagram: '/ig', website: '', youtube: '/yt', facebook: '/fb' };

// Where each step's typical rate comes from. "Education" is the app's App Store category.
const RC = 'https://www.revenuecat.com/state-of-subscription-apps';
export const PAID_BENCH = { bench: .031, who: 'Education median on iPhone, within 35 days of the download', source: RC };
export const TRIAL_BENCH = { bench: .24, who: 'Yearly plans with a trial of 4 days or less, all apps', source: 'https://www.revenuecat.com/blog/growth/free-trial-length' };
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
export function model(d, now = Date.now()) {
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
  // RevenueCat counts days in UTC, so in the evening its "today" can be tomorrow here.
  const today = new Date(now).setHours(0, 0, 0, 0);
  const live = (d.rc?.days || []).flatMap(([day, v]) => { const from = Math.min(date(day), today); return Object.entries(v).map(([metric, n]) => ({ from, to: plus(from, 1), metric, n })); });
  // RevenueCat sees every download and payment, so its totals lead. Apple's reports only help split them by page.
  const by = live.length ? 'rc' : store.length ? 'apple' : '';
  const days = by === 'rc' ? live : store, min = (list, k) => list.reduce((a, r) => Math.min(a, r[k]), Infinity);
  // Links were counted from the first day with a real number of clicks. A few test clicks before that don't start the clock.
  const clicks = {};
  for (const r of visits) if (isClick(r.kind)) { const t = new Date(r.t).setHours(0, 0, 0, 0); clicks[t] = (clicks[t] || 0) + r.n; }
  const busiest = Math.max(0, ...Object.values(clicks)), tracked = Math.min(...Object.keys(clicks).filter(t => clicks[t] >= busiest * .05).map(Number));
  return { people, visits, store, named, live, by, days, ready: by !== '', through: days.reduce((a, r) => Math.max(a, r.to), 0), tracked,
    first: min(days, 'from'), start: Math.min(min(days, 'from'), min(visits, 't')), apple: d.apple || { on: false }, rc: d.rc || { on: false }, script: d.v || 1 };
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
const sumOf = (rows, metric, from, to, test = () => true) => total(rows.filter(r => r.metric === metric && within(r, from, to) && test(r)));
const METRICS = ['dl', 'paid', 'usd'];

/** A total for all pages. */
function totalOf(m, metric, from, to) {
  const n = sumOf(m.days, metric, from, to);
  if (m.by !== 'rc' || metric !== 'paid') return n;
  // Since launch, at least everyone subscribed right now has paid.
  if (from <= m.first && to >= m.through) return Math.max(n, m.rc.now?.active_subscriptions || 0);
  return m.script < 3 ? null : n; // the script before this only counted trial conversions
}

/** Everything about one page ('' for all of them) from one time to another. Downloads, paid and revenue are null while unknown. */
export function stats(m, page, from, to) {
  const v = m.visits.filter(r => (!page || r.page === page) && r.t >= from && r.t < to);
  const out = { page, visits: total(v.filter(r => isVisit(r.kind))), clicks: total(v.filter(r => isClick(r.kind))) };
  const get = !m.ready ? null
    : !page ? k => totalOf(m, k, from, to)
    : m.by === 'rc' ? null
    : page === APP_STORE ? k => sumOf(m.store, k, from, to, r => isSearch(r.channel))
    : k => namedSum(m, page, k, from, to);
  for (const k of METRICS) out[k] = !get ? null : get(k);
  return out;
}

const isLink = channel => /referr/.test(channel), isSearch = channel => /search|browse/.test(channel);

/** Apple's numbers by page. Apple names a link only where it brought 5 or more people, so the links' named numbers come up short of
 * what all links brought together, which Apple does tell. The rest is shared out: downloads by App Store clicks, everything after by downloads. */
function fromApple(m, list, from, to) {
  const sum = (k, test) => sumOf(m.store, k, from, to, r => test(r.channel));
  for (const p of list) for (const k of METRICS) p[k] = namedSum(m, p.page, k, from, to);
  for (const k of METRICS) {
    const by = k === 'dl' ? 'clicks' : 'dl', weight = list.reduce((a, p) => a + p[by], 0);
    const rest = weight ? Math.max(0, sum(k, isLink) - list.reduce((a, p) => a + p[k], 0)) : 0;
    for (const p of list) { const named = p[k]; p[k] += rest * p[by] / (weight || 1); p.sure[k] = p[k] ? named / p[k] : 1; }
  }
  const search = { page: APP_STORE, visits: 0, clicks: 0, sure: {} }, unknown = { page: UNNAMED, visits: 0, clicks: 0, sure: {} };
  for (const k of METRICS) { search[k] = sum(k, isSearch); unknown[k] = sum(k, c => !isLink(c) && !isSearch(c)); }
  list.push(search, unknown);
}

/** Without Apple's reports: downloads since links were first counted, shared by App Store clicks and never more than were clicked.
 * The others didn't come from a link we know of. Paid and revenue follow the downloads. */
function fromClicks(m, list, all, from, to) {
  const since = Math.max(from, m.tracked), clicks = {};
  for (const p of list) clicks[p.page] = since < to ? stats(m, p.page, since, to).clicks : 0;
  const sum = Object.values(clicks).reduce((a, n) => a + n, 0), linked = Math.min(sum, since < to ? totalOf(m, 'dl', since, to) : 0);
  for (const p of list) p.dl = sum ? linked * clicks[p.page] / sum : 0;
  list.push({ page: UNNAMED, visits: 0, clicks: 0, sure: {}, dl: all.dl - linked });
  for (const p of list) for (const k of METRICS) {
    if (k !== 'dl') p[k] = all[k] === null ? null : all.dl ? all[k] * p.dl / all.dl : p.page === UNNAMED ? all[k] : 0;
    p.sure[k] = p[k] ? 0 : 1;
  }
}

/**
 * Every page's stats, adding up to the totals. sure[k] is the part of a number that Apple named (1 = all of it).
 */
export function pages(m, from, to) {
  const known = [...new Set(['tiktok', 'instagram', 'website', ...m.people.map(p => p.slug), ...m.visits.map(r => r.page), ...m.named.map(r => r.page)])];
  const list = known.map(p => ({ ...stats(m, p, from, to), sure: {} }));
  if (m.ready) {
    const all = stats(m, '', from, to), apple = Object.fromEntries(METRICS.map(k => [k, sumOf(m.store, k, from, to)]));
    // Apple runs a few days behind. Use its split once it covers at least half of the downloads.
    if (m.by === 'apple' || (apple.dl > 0 && apple.dl >= all.dl / 2)) {
      fromApple(m, list, from, to);
      if (m.by === 'rc') for (const k of METRICS) {
        const up = apple[k] > 0 ? all[k] / apple[k] : 0, share = all.dl ? all[k] / list.reduce((a, p) => a + p.dl, 0) : 0;
        for (const p of list) {
          if (all[k] === null) { p[k] = null; p.sure[k] = 1; }
          else if (up) { p[k] *= up; p.sure[k] = (p.sure[k] ?? 1) * Math.min(1, 1 / up); }
          else { p[k] = p.dl * share; p.sure[k] = p[k] ? 0 : 1; } // Apple has no buyers yet: follow the downloads
        }
      }
    } else fromClicks(m, list, all, from, to);
  }
  const shown = list.filter(p => p.page !== UNNAMED || METRICS.some(k => p[k] > 0));
  for (const p of shown) {
    p.group = groupOf(p.page, m.people); p.name = nameOf(p.page, m.people); p.creator = p.group === 'creators';
    p.cut = p.usd === null ? null : p.creator ? Math.max(0, p.usd) * CREATOR_CUT : 0;
    p.keep = p.usd === null ? null : p.usd - p.cut;
  }
  return shown;
}
/** Whether a page's number is mostly Apple's own, rather than shared out. */
export const isSure = (p, k) => (p.sure?.[k] ?? 1) >= .8;

/** What people paid for every dollar left after Apple's fee. Only sure once the sheet's script sends both (version 4). */
export function beforeFee(m, from, to) {
  const paid = sumOf(m.days, 'gross', from, to), left = sumOf(m.days, 'usd', from, to);
  return paid > 0 && left > 0 && paid >= left ? { ratio: paid / left, sure: true } : { ratio: 1 / (1 - APPLE_FEE), sure: false };
}

/**
 * How people start and what comes of it: the free trial, or paying right away for one of the plans. For the whole app, from RevenueCat.
 * Trials are counted on the day they started, with what has become of them since, so trials = kept + ended + pending.
 * null when RevenueCat or the script can't tell. Trials or plans alone can be missing too (trial: null, or a single path called "direct").
 */
export function plans(m, from, to) {
  if (m.by !== 'rc' || m.script < 5) return null;
  const get = k => sumOf(m.days, k, from, to), has = k => (m.rc.has || []).includes(k), direct = get('direct');
  const paths = has('plans') ? ['yearly', 'offer', 'weekly'].map(id => ({ id, n: get('direct_' + id), usd: get('usd_' + id) })) : [];
  const rest = direct - paths.reduce((a, p) => a + p.n, 0);
  if (!paths.length || rest > 0) paths.push({ id: paths.length ? 'rest' : 'direct', n: Math.max(0, rest), usd: null });
  const trial = has('trials') ? { n: get('kept') + get('ended') + get('pending'), kept: get('kept'), ended: get('ended'), pending: get('pending') } : null;
  const now = paths.reduce((a, p) => a + p.n, 0), dl = totalOf(m, 'dl', from, to), done = trial ? trial.kept + trial.ended : 0;
  // Only trials that are over say how many people pay. The ones still running could go either way.
  if (trial) Object.assign(trial, { done, rate: done ? trial.kept / done : null, state: judge(trial.kept, done, TRIAL_BENCH.bench) });
  return { dl, paths, trial, picked: now + (trial?.n || 0), paid: now + (trial?.kept || 0) };
}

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
  // Alone, Apple is a few days behind. Only compare the days both sides have.
  const end = m.by === 'apple' ? Math.min(to, m.through) : to, memo = {};
  const get = (a, b) => memo[a + '-' + b] ||= (page && m.ready && pages(m, a, b).find(p => p.page === page)) || stats(m, page, a, b);
  const usd = get(from, end).usd, days = Math.max(1, (end - Math.max(from, m.first)) / DAY);
  return STEPS.map(s => {
    let a = null, b = null, sure = true, since = 0, extra = false;
    if (s.id === 'click') { const x = get(from, to); [a, b] = [x.visits, Math.min(x.clicks, x.visits)]; }
    else if (s.id === 'paid') { const x = get(from, end); [a, b] = [x.dl, x.paid]; sure = isSure(x, 'dl') && isSure(x, 'paid'); }
    else {
      // The app was out before links were counted, so only compare the days that have both.
      const start = Math.max(from, m.tracked);
      if (start > from) since = m.tracked;
      if (m.ready && start < end) {
        const x = get(start, end); [a, b] = [x.clicks, x.dl]; sure = isSure(x, 'dl');
        // People who found the app in App Store search never clicked a link. Only Apple can tell them apart.
        if (!page) {
          const links = pages(m, start, end).filter(p => p.page !== APP_STORE && p.page !== UNNAMED);
          if (m.by === 'apple' || links.some(p => p.sure.dl > 0 && p.dl > 0)) b = links.reduce((n, p) => n + p.dl, 0); else extra = true;
        }
      }
    }
    if (page === APP_STORE && s.id !== 'paid') a = null;
    const known = a !== null && b !== null && a > 0, rate = known ? b / a : null;
    let state = !known ? 'none' : sure ? judge(Math.min(b, a), a, s.bench) : 'guess';
    if (extra && state !== 'below' && known) state = 'plain'; // App Store search is in there, so it can't be called good
    // What reaching the typical rate would add in 30 days, with everything after this step staying the same.
    // The typical paid rate gives people 35 days, so a newer app can't be promised that money yet.
    const young = s.id === 'paid' && end - m.first < 35 * DAY;
    const worth = state === 'below' && !young && b > 0 && usd > 0 ? usd * (s.bench / rate - 1) * 30 / days : null;
    return { ...s, a, b, sure, rate, state, worth, since: known ? since : 0, extra: known && extra, lost: known ? Math.max(0, a - b) : null };
  });
}

/**
 * Each step's rate for each channel, best first. keyOf says which channel a page belongs to ('' leaves it out).
 * sure is false while the number is only RevenueCat's total shared out by clicks, which would give every channel the same rate.
 */
export function stepsBy(m, keyOf, from, to) {
  const end = m.by === 'apple' ? Math.min(to, m.through) : to, memo = {};
  return STEPS.map(s => {
    const a = s.id === 'download' ? Math.max(from, m.tracked) : from, b = s.id === 'click' ? to : end, sums = {};
    if (!(a < b) || (s.id !== 'click' && !m.ready)) return [];
    for (const p of memo[a + '-' + b] ||= pages(m, a, b)) {
      const id = p.page === UNNAMED ? '' : keyOf(p);
      if (!id || (p.page === APP_STORE && s.id !== 'paid')) continue;
      const q = sums[id] ||= { id, a: 0, b: 0, named: [0, 0] }, hit = s.id === 'click' ? Math.min(p.clicks, p.visits) : p[s.to];
      q.a += p[s.from] || 0; q.b += hit || 0;
      q.named[0] += (p[s.from] || 0) * (p.sure[s.from] ?? 1); q.named[1] += (hit || 0) * (s.id === 'click' ? 1 : p.sure[s.to] ?? 1);
    }
    return Object.values(sums).filter(q => q.a > 0).map(q => {
      const sure = q.named[0] >= .8 * q.a && q.named[1] >= .8 * q.b;
      return { id: q.id, a: q.a, b: q.b, sure, rate: q.b / q.a, low: range95(Math.min(q.a, q.b), q.a)[0], state: sure ? judge(Math.min(q.a, q.b), q.a, s.bench) : 'guess' };
    // Ranked by the rate we can be sure of, so 1 buyer out of 2 doesn't come first.
    }).sort((x, y) => y.sure - x.sure || y.low - x.low);
  });
}

/** The step to fix first: the one furthest under its typical rate. */
export const worst = list => list.filter(s => s.state === 'below').sort((a, b) => a.rate / a.bench - b.rate / b.bench)[0] || null;

/** Rows for the day charts: visits (or App Store clicks) by group, or money in. */
export const visitRows = (m, page, from, to, clicks = false) => m.visits.filter(r => (clicks ? isClick : isVisit)(r.kind) && r.t >= from && r.t < to && (!page || r.page === page)).map(r => ({ t: r.t, n: r.n, group: groupOf(r.page, m.people) }));
export function moneyRows(m, page, from, to) {
  const rows = !page ? m.days : page === APP_STORE ? m.store.filter(r => isSearch(r.channel)) : m.named.filter(r => r.page === page && r.period === 'D');
  return rows.filter(r => r.metric === 'usd' && within(r, from, to)).map(r => ({ t: r.from, n: r.n, group: 'usd' }));
}
/** The last n days of one number, for the small lines under the headline figures. */
export function dailies(m, page, metric, to, n = 14) {
  return Array.from({ length: n }, (_, i) => { const a = plus(to, i - n); return stats(m, page, a, plus(a, 1))[metric] || 0; });
}
