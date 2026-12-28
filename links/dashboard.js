// The dashboard (mahjongdojo.app/dashboard). Visits come from the Google Sheet, and downloads, sales and money from Apple and
// RevenueCat, all through waitlist/apps-script.gs. metrics.js does the math, viz.js and chart.js draw. Add ?demo for sample numbers.
import { ENDPOINT } from '../waitlist/config.js';
import { el, svg, fmt, hourName, midnight, dayColumns, chart } from './chart.js';
import { pct, usd, flow, heatmap, spark, meter } from './viz.js';
import { badge } from './logos.js';
import * as M from './metrics.js';

const $ = id => document.getElementById(id);
const SITE = 'mahjongdojo.app', DEMO = new URLSearchParams(location.search).has('demo');
const PW_KEY = 'mj.dash.password', VIEW_KEY = 'mj.dash.view2', DATA_KEY = 'mj.dash.data';
const APPLE_EVERY = 6 * M.HOUR; // ask for Apple's new reports when the last look was longer ago

const ICONS = {
  link: 'M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 0 1 4 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 0 1-4-4L5 7.5', page: 'M4 2.5h5l3 3v8H4zM9 2.5v3h3M6 8.5h4M6 11h4',
  done: 'M3.5 8.5l3 3 6-7', refresh: 'M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3',
};
const icon = name => svg('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));

let view = { range: 0, page: '', flow: 'all', table: 'all', sort: 'usd' };
try { view = { ...view, ...JSON.parse(localStorage.getItem(VIEW_KEY)) }; } catch { /* first visit */ }
let m = null;
/** Days on screen. 0 means since the start. */
const span = () => view.range || Math.min(181, Math.max(7, Number.isFinite(m.start) ? Math.round((midnight(0) - new Date(m.start).setHours(0, 0, 0, 0)) / M.DAY) + 1 : 7));

/* ---------- data ---------- */

async function call(body) {
  const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ ...body, password: localStorage.getItem(PW_KEY) || '' }) });
  const d = await r.json();
  if (d.ok || ['taken', 'bad_link', 'bad_number', 'connect'].includes(d.error)) return d;
  // A script from before this kind of request treats it as a signup without an email.
  if (d.error === 'bad_email') throw new Error('Update the Google Sheet’s script first. See Connections.');
  throw Object.assign(new Error('That password isn’t right.'), { login: true });
}

function take(d) {
  m = M.model(d);
  try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); } catch { /* too big or blocked: it just loads slower next time */ }
  $('login').hidden = true; $('app').hidden = false;
  render();
}

async function load(quiet) {
  if (DEMO) { m = M.model((await import('./demo.js')).demo()); $('app').hidden = false; $('sample').hidden = false; $('logout').hidden = true; render(); return; }
  if (quiet !== true) $('data').classList.add('loading');
  $('app-msg').textContent = '';
  try {
    const d = await call({ type: 'dash' });
    take(d);
    if (d.apple?.on && Date.now() - (d.apple.synced || 0) > APPLE_EVERY) call({ type: 'sync' }).then(n => { if (n.ok && !$('app').hidden) take(n); }).catch(() => { /* it also runs by itself every day */ });
  } catch (e) {
    if (e.login) { forget(); showLogin(e.message); }
    else {
      const text = e instanceof TypeError || e instanceof SyntaxError ? 'Couldn’t reach the Google Sheet. Try again in a minute.' : e.message;
      if ($('app').hidden) showLogin(text); else $('app-msg').textContent = text;
    }
  }
  $('data').classList.remove('loading');
}

function forget() { m = null; for (const k of [PW_KEY, DATA_KEY]) localStorage.removeItem(k); }
function showLogin(text = '') { $('app').hidden = true; $('login').hidden = false; $('login-msg').textContent = text; $('password').focus(); }

/* ---------- page ---------- */

const card = (title, ...side) => el('div', { class: 'top' }, el('h2', {}, title), ...side);
const colorOf = page => M.GROUPS.find(g => g.id === M.groupOf(page, m.people)).color;
const pick = page => { view.page = view.page === page ? '' : page; render(); };
function seg(key, options) {
  const s = el('div', { class: 'seg', role: 'group' }, ...options.map(([v, name]) => el('button', { type: 'button', 'aria-pressed': String(view[key] === v) }, name)));
  [...s.children].forEach((b, i) => b.addEventListener('click', () => { view[key] = options[i][0]; render(); }));
  return s;
}
function copyIcon(name, label, link) {
  const b = el('button', { class: 'icon', type: 'button', title: label, 'aria-label': label }, icon(name));
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('https://' + link); b.replaceChildren(icon('done')); setTimeout(() => b.replaceChildren(icon(name)), 1200); } catch { prompt(label, 'https://' + link); }
  });
  return b;
}
const connectButton = (text = 'Connect') => { const b = el('button', { class: 'soft', type: 'button' }, text); b.addEventListener('click', openConnect); return b; };
const empty = text => el('div', { class: 'empty' }, text);

function render() {
  try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch { /* fine */ }
  $('range').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === view.range)));
  const from = midnight(span() - 1).getTime(), to = midnight(-1).getTime();
  const list = M.pages(m, from, to);
  const names = [...new Set([...list.map(p => p.page).filter(p => p !== M.UNNAMED), ...m.people.map(p => p.slug)])];
  if (!names.includes(view.page)) view.page = '';
  $('page').replaceChildren(new Option('All pages', ''), ...names.map(p => new Option(M.nameOf(p, m.people), p)));
  $('page').value = view.page;

  const now = (view.page && list.find(p => p.page === view.page)) || M.stats(m, view.page, from, to), steps = M.steps(m, view.page, from, to);
  renderNote();
  renderLead(now, list, from, to);
  const ch = channels(), by = M.stepsBy(m, ch.of, from, to), shown = ch.creators ? ofCreators(steps, by) : steps;
  renderFlow(now, list, shown, from, to);
  renderSteps(shown, ch, by);
  renderPages(list, now);
  renderMoney(from, to, now);
  renderDays(from, to);
  renderHeat(from, to);
  renderLive();
}

function renderNote() {
  const late = m.apple.on && !m.store.length, old = m.rc.on && m.script < 3;
  const text = m.apple.error || m.rc.error || (old ? 'Update the Google Sheet’s script to count everyone who paid.' : late ? 'Apple’s first reports take 1 to 2 days. Until then, numbers for each page are estimates.'
    : !m.rc.on ? 'Connect RevenueCat to see downloads and revenue.' : !m.apple.on ? 'Connect Apple to see which page each download came from.' : '');
  $('note').hidden = !text || DEMO;
  const sample = el('a', { class: 'quiet', href: '?demo' }, 'See a sample');
  $('note').replaceChildren(el('span', {}, text), ...(m.ready ? [] : [sample]), ...(late && !old && !m.apple.error ? [] : [connectButton(old ? 'Update' : 'Connect')]));
}

/** The one big number and how it splits. */
function renderLead(now, list, from, to) {
  const page = view.page && now, money = isSoon(from, to) ? null : now.usd;
  const s = page ? { cut: page.cut || 0, keep: page.keep || 0, guess: !M.isSure(page, 'usd') } : M.split(list, now.usd || 0);
  const tilde = s.guess ? '~' : '';
  $('total').replaceChildren(el('h2', {}, 'Revenue after Apple’s fee'), el('div', { class: 'huge' }, (page && !M.isSure(page, 'usd') ? '~' : '') + usd(money)));
  if (money > 0) $('total').append(el('div', { class: 'keep' }, el('i', { style: `flex:${Math.max(0, s.keep)};background:var(--accent)` }), ...(s.cut > 0 ? [el('i', { style: `flex:${s.cut};background:var(--s4)` })] : [])));
  if (money !== null) $('total').append(el('div', { class: 'keys' }, el('span', {}, el('i', { style: 'background:var(--accent)' }), 'You keep ', el('b', {}, tilde + usd(s.keep))), ...(s.cut > 0 ? [el('span', {}, el('i', { style: 'background:var(--s4)' }), `Creators ${M.CREATOR_CUT * 100}% `, el('b', {}, tilde + usd(s.cut)))] : [])));
}

const isSoon = (from, to) => m.by === 'apple' && (m.ready ? Math.min(to, m.through) : to) <= from; // "Today" before Apple has counted it
/** What a stage's pane says: the number, how it changed and its last two weeks. */
function stageInfo(now, key, from, to) {
  const visit = key === 'visits' || key === 'clicks', a = from, b = visit ? Date.now() : m.ready ? Math.min(to, m.through) : to;
  const v = (isSoon(from, to) && !visit) || (visit && view.page === M.APP_STORE) ? null : now[key];
  const partial = view.page && (m.by === 'rc' || view.page !== M.APP_STORE) && !visit; // a single page has no trustworthy days, so no trend
  const more = [], d = el('span', { class: 'd' });
  // Compare the same number of days: visits up to this minute, Apple's numbers up to their last day.
  if (view.range && v !== null && !partial && b > a) {
    const cur = M.stats(m, view.page, a, b)[key], was = M.stats(m, view.page, midnight(view.range * 2 - 1).getTime(), b - view.range * M.DAY)[key];
    if (was) {
      const c = Math.round((cur / was - 1) * 100);
      d.className = 'd ' + (c > 0 ? 'up' : c < 0 ? 'down' : ''); d.textContent = `${c > 0 ? '↑' : c < 0 ? '↓' : ''} ${Math.abs(c)}%`;
      d.title = `${fmt(Math.round(was))} in the ${view.range === 1 ? 'day' : view.range + ' days'} before`;
    }
  }
  more.push(d);
  if (v !== null && !partial && !(key === 'paid' && m.by === 'rc' && m.script < 3)) more.push(spark(M.dailies(m, view.page, key, visit ? midnight(0).getTime() : Math.min(to, m.through))));
  return { text: v === null ? '–' : (M.isSure(now, key) ? '' : '~') + fmt(Math.round(v)), more };
}

const STAGES = [['Visits', 'visits'], ['App Store', 'clicks'], ['Downloads', 'dl'], ['Paid', 'paid']];
/** The channels on screen, and which one a page belongs to. */
function channels() {
  // Creators keep their own color by the order they were added. The sixth and later share gray.
  const mine = m.people.map(p => p.slug), slot = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
  if (view.page) return { list: [{ id: view.page, name: M.nameOf(view.page, m.people), color: colorOf(view.page), person: mine.includes(view.page) }], of: p => p.page === view.page ? p.page : '' };
  if (view.flow === 'creators' && mine.length) return { creators: true, of: p => !p.creator ? '' : mine.indexOf(p.page) > 4 ? 'rest' : p.page,
    list: [...mine.slice(0, 5).map((s, i) => ({ id: s, name: M.nameOf(s, m.people), color: slot[i], person: true })), { id: 'rest', name: 'Other creators', color: 'var(--s0)' }] };
  return { list: M.GROUPS.map(g => ({ ...g })), of: p => p.group };
}

/** With creators on screen, each step's rate is theirs too, not everyone's. */
const ofCreators = (steps, by) => steps.map((s, i) => {
  const a = by[i].reduce((n, r) => n + r.a, 0), b = by[i].reduce((n, r) => n + r.b, 0), sure = by[i].filter(r => r.sure).reduce((n, r) => n + r.a, 0) >= .8 * a;
  return { ...s, a, b, sure, rate: a ? b / a : null, state: !a ? 'none' : sure ? M.judge(Math.min(a, b), a, s.bench) : 'guess', lost: a ? Math.max(0, a - b) : null, worth: null, extra: false };
});
const rateText = s => s.rate === null ? '–' : s.rate > 1 ? 'Over 100%' : (s.sure ? '' : '~') + pct(s.rate);

function renderFlow(now, list, steps, from, to) {
  const ch = channels(), part = p => list.filter(q => ch.of(q) === p), add = (rows, k) => rows.reduce((a, p) => a + (p[k] || 0), 0);
  const sources = ch.list.map(c => { const rows = part(c.id); return { ...c, usd: add(rows, 'usd'), guess: rows.some(p => !M.isSure(p, 'usd')), sure: STAGES.map(([, k], i) => i < 2 || rows.reduce((a, p) => a + (p[k] || 0) * (p.sure[k] ?? 1), 0) >= .8 * add(rows, k)), v: STAGES.map(([, k]) => k === 'clicks' ? Math.min(add(rows, k), add(rows, 'visits')) : add(rows, k)) }; });
  const stages = STAGES.map(([name, k], i) => {
    const value = i < 2 || (m.ready && now[k] !== null) ? Math.round(sources.reduce((a, s) => a + s.v[i], 0)) : null;
    const s = steps[i - 1];
    return { name, value, rate: s && (s.rate > 1 ? '100%+' : rateText(s)), state: s?.state, ...(ch.creators ? { text: value === null ? '–' : (list.filter(ch.of).every(p => M.isSure(p, k)) ? '' : '~') + fmt(value) } : stageInfo(now, k, from, to)) };
  });
  // Gray is usually just people who didn't come from a link.
  const other = sources.find(s => s.id === 'other');
  if (other && part('other').filter(p => STAGES.some(([, k]) => p[k] > 0)).every(p => p.page === M.UNNAMED)) other.name = M.nameOf(M.UNNAMED, m.people);
  const used = sources.filter(s => s.v.some(n => n > 0));
  // The channel doing best is the one bringing the most money, or the most clicks until Apple can tell whose money it is.
  const rivals = used.filter(s => s.v[0] > 0 && s.id !== 'other'), rich = m.store.length > 0 && rivals.some(s => s.usd > 0), best = rivals.length > 1 ? rivals.reduce((a, s) => (rich ? s.usd > a.usd : s.v[1] > a.v[1]) ? s : a) : null;
  $('flow').replaceChildren(el('div', { class: 'flowbar' }, el('h2', {}, view.page ? M.nameOf(view.page, m.people) : ch.creators ? 'Creators' : 'Channels'),
    ...(best ? [el('span', { class: 'top-one' }, badge(best, 24), `${best.name}: most ${rich ? 'revenue' : 'clicks'}, `, el('b', {}, rich ? (best.guess ? '~' : '') + usd(best.usd) : fmt(best.v[1])))] : []), el('span', { class: 'grow' }),
    ...(m.people.length && !view.page ? [seg('flow', [['all', 'All channels'], ['creators', 'Creators']])] : [])));
  if (!used.length) { $('flow').append(empty('No visits yet')); return; }
  flow($('flow'), { stages, sources, best: best?.id, onPick: id => { if (id === 'creators') { view.flow = 'creators'; render(); } else if (view.page) pick(view.page); else if (list.some(p => p.page === id)) pick(id); } });
}

const STATE = { below: 'Below typical', above: 'Above typical', par: 'On par', early: 'Too early', guess: 'Estimate', plain: '', none: '' };
const shortDay = t => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
/** Each step between two stages: its rate, how each channel does, and what to fix. */
function renderSteps(steps, ch, by) {
  const fix = M.worst(steps);
  $('steps').replaceChildren(...steps.map((s, i) => {
    const rate = rateText(s), rows = by[i], known = rows.filter(r => r.sure);
    const box = el('div', { class: 'card step ' + s.state }, el('div', { class: 'top' }, el('h2', {}, `${STAGES[i][0]} → ${STAGES[i + 1][0]}`), ...(STATE[s.state] ? [el('span', { class: 'chip ' + s.state }, s === fix ? 'Fix first' : STATE[s.state])] : [])),
      el('div', { class: 'r' }, el('b', {}, rate), ...(s.bench ? [el('a', { href: s.source, target: '_blank', rel: 'noopener', title: s.who }, `Typical ${pct(s.bench)}`)] : []), el('span', { class: 'grow' }), ...(s.lost ? [el('span', { class: 'dim' }, `${fmt(Math.round(s.lost))} left`)] : [])));
    if (known.length) {
      const max = Math.max(s.bench || 0, ...known.map(r => Math.min(1, r.rate)), .001), full = Math.min(1, max * 1.05);
      box.append(el('div', { class: 'by' }, ...rows.map(r => {
        const c = ch.list.find(c => c.id === r.id), m = meter(r.sure ? Math.min(1, r.rate) : 0, s.bench, { max: full }); m.style.setProperty('--c', r.state === 'early' ? 'var(--s0)' : c.color);
        return el('div', { class: 'q', title: r.sure ? `${fmt(Math.round(r.b))} of ${fmt(Math.round(r.a))}${r.state === 'early' ? '. Too early to tell.' : ''}` : 'Apple hides groups under 5 people' }, badge(c, 24), el('span', {}, c.name), m, el('b', {}, r.sure ? pct(Math.min(1, r.rate)) : '–'));
      })));
    } else if (s.id !== 'click' && rows.length) box.append(el('div', { class: 'wait' }, el('span', {}, m.apple.on ? m.store.length ? 'Too few people for Apple to name channels yet.' : 'Channels appear with Apple’s first report.' : 'Connect Apple to compare channels.'), ...(m.apple.on || DEMO ? [] : [connectButton()])));
    if (s.rate !== null && (s.since || s.extra)) box.append(el('p', { class: 'dim' }, [s.since && `Since ${shortDay(s.since)}, when links were first counted.`, s.extra && 'Includes App Store search.'].filter(Boolean).join(' ')));
    if (s.state === 'below' || (s.id === 'click' && s.rate !== null && s.a >= 50 && s.rate < .6)) box.append(el('p', {}, s.fix + ' ', ...(s.worth >= 1 ? [el('b', { title: 'If this step reached the typical rate and the rest stayed the same' }, `+${usd(Math.round(s.worth))} a month`)] : [])));
    return box;
  }));
}

const COLUMNS = [['visits', 'Visits'], ['clicks', 'Clicks'], ['dl', 'Downloads'], ['paid', 'Paid'], ['rate', 'Paid rate'], ['usd', 'Revenue'], ['cut', 'Creator’s half'], ['keep', 'You keep']];
function renderPages(list, now) {
  const rate = p => p.dl && p.paid !== null && p.page !== M.UNNAMED && M.isSure(p, 'paid') && M.isSure(p, 'dl') ? p.paid / p.dl : null, value = (p, k) => k === 'rate' ? rate(p) : p[k];
  const rows = list.filter(p => (view.table === 'creators' ? p.creator : view.table === 'mine' ? !p.creator : true) && (!view.page || p.page === view.page) && (p.visits || p.clicks || p.dl || p.usd || p.creator))
    .sort((a, b) => (value(b, view.sort) ?? -1) - (value(a, view.sort) ?? -1) || b.visits - a.visits);
  const money = (p, k) => p[k] === null || (k === 'cut' && !p.creator) ? '–' : ((k === 'usd' || !p.page ? p.sure?.[k] ?? 1 : p.sure?.usd ?? 1) >= .8 ? '' : '~') + usd(p[k]);
  const cell = (p, k) => {
    if (k === 'rate') return pct(rate(p));
    if (['usd', 'cut', 'keep'].includes(k)) return money(p, k);
    if (p[k] === null) return '–';
    if ((p.page === M.APP_STORE || p.page === M.UNNAMED) && (k === 'visits' || k === 'clicks')) return '–';
    return (M.isSure(p, k) ? '' : '~') + fmt(Math.round(p[k]));
  };
  const head = COLUMNS.map(([k, name]) => { const b = el('button', { type: 'button' }, name); b.addEventListener('click', () => { view.sort = k; render(); }); return el('th', view.sort === k ? { 'aria-sort': 'descending' } : {}, b); });
  const body = rows.map(p => {
    const person = m.people.find(q => q.slug === p.page), path = person ? '/' + p.page : M.OWN_LINKS[p.page];
    const name = el('button', { class: 'name', type: 'button' }, p.name); name.addEventListener('click', () => p.page !== M.UNNAMED && pick(p.page));
    const who = el('div', { class: 'who' }, el('i', { style: `background:${colorOf(p.page)}` }), name, ...(path === undefined ? [] : [copyIcon('link', `Copy ${SITE}${path}`, SITE + path)]), ...(person?.key ? [copyIcon('page', 'Copy their private page', `${SITE}/creator#${person.key}`)] : []));
    return el('tr', {}, el('td', {}, who), ...COLUMNS.map(([k]) => el('td', {}, k === 'dl' && person && !m.apple.on && !DEMO ? downloadsBox(person, m.ready ? cell(p, k) : '–') : cell(p, k))));
  });
  const sum = k => rows.reduce((a, p) => a + (p[k] || 0), 0), all = { page: '', creator: true, sure: {}, visits: sum('visits'), clicks: sum('clicks') };
  for (const k of ['dl', 'paid', 'usd', 'cut', 'keep']) all[k] = m.ready && rows.every(p => p[k] !== null) ? sum(k) : null;
  if (rows.some(p => p.creator && !M.isSure(p, 'usd'))) all.sure = { cut: 0, keep: 0 };
  $('pages').replaceChildren(card('Pages', ...(rows.some(p => Object.values(p.sure).some(x => x < .8)) ? [el('span', { class: 'dim', title: 'RevenueCat’s totals, split by each page’s App Store clicks. Apple’s reports make this exact for links that bring 5 or more people.' }, '~ estimated')] : []), seg('table', [['all', 'All'], ['creators', 'Creators'], ['mine', 'Yours']])),
    rows.length ? el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Page'), ...head)), el('tbody', {}, ...body), ...(rows.length > 1 ? [el('tfoot', {}, el('tr', {}, el('td', {}, 'Total'), ...COLUMNS.map(([k]) => el('td', {}, cell(all, k)))))] : [])))
      : empty(view.table === 'creators' ? 'No creators yet. Make a link to add one.' : 'No visits yet'));
}

// Until Apple is connected, creators' downloads are typed in from App Store Connect.
function downloadsBox(p, guess) {
  const box = el('input', { class: 'dl', inputmode: 'numeric', 'aria-label': `Downloads so far for ${p.name}`, title: 'Downloads so far, from App Store Connect', placeholder: guess, value: p.downloads ?? '' });
  box.addEventListener('change', async () => {
    box.disabled = true; $('app-msg').textContent = '';
    try {
      const d = await call({ type: 'downloads', slug: p.slug, value: box.value.replace(/[,\s]/g, '') });
      if (d.ok) m.people = d.links; else throw new Error('Downloads need to be a whole number.');
    } catch (e) { $('app-msg').textContent = e.message; }
    box.value = m.people.find(q => q.slug === p.slug)?.downloads ?? '';
    box.disabled = false;
  });
  return box;
}

function renderMoney(from, to, now) {
  const rows = M.moneyRows(m, view.page, from, to), whole = !view.page || rows.reduce((a, r) => a + r.n, 0) >= .8 * now.usd;
  if (!m.ready || view.range === 1) { $('money').replaceChildren(card('By day'), m.ready ? empty('Pick 7 days or more') : el('div', { class: 'empty' }, connectButton())); return; }
  if (view.page && (!rows.length || !whole)) { $('money').replaceChildren(card('By day'), empty('Only known for all pages')); return; }
  const d = dayColumns(rows, span());
  d.cols.forEach(c => { if (c.v.usd < 0) c.v.usd = 0; });
  chart($('money'), { ...d, title: `By ${d.unit.toLowerCase()}`, mini: true, groups: [{ id: 'usd', name: 'Revenue', color: 'var(--accent)' }], what: 'revenue', legend: false, show: n => '$' + fmt(Math.round(n)) });
}

function renderDays(from, to) {
  const rows = M.visitRows(m, view.page, from, to), groups = M.GROUPS;
  if (view.range === 1) {
    const cols = Array.from({ length: 24 }, (_, h) => ({ label: hourName(h), full: hourName(h), v: {} }));
    for (const r of rows) { const v = cols[new Date(r.t).getHours()].v; v[r.group] = (v[r.group] || 0) + r.n; }
    chart($('days'), { title: 'Visits today', unit: 'Hour', cols, ticks: [0, 6, 12, 18], groups, what: 'visits', legend: !view.page });
  } else chart($('days'), { ...dayColumns(rows, span()), title: 'Visits', groups, what: 'visits', legend: !view.page });
}

function renderHeat(from, to) {
  // A single day says nothing about the week.
  const rows = M.visitRows(m, view.page, span() < 7 ? midnight(6).getTime() : from, to), grid = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of rows) { const d = new Date(r.t); grid[d.getDay()][d.getHours()] += r.n; }
  const max = Math.max(...grid.flat()), d = grid.findIndex(row => row.includes(max));
  $('heat').replaceChildren(card('Best time to post', ...(max ? [el('span', { class: 'dim' }, `Busiest: ${new Date(2026, 1, 1 + d).toLocaleDateString([], { weekday: 'long' })}, ${hourName(grid[d].indexOf(max))}`)] : [])));
  heatmap($('heat'), grid, 'visits');
}

function renderLive() {
  const r = m.rc, n = r.now || {}, show = [['MRR', n.mrr, usd], ['Subscribers', n.active_subscriptions, fmt], ['New, 28 days', n.new_customers, fmt]];
  $('live').replaceChildren(card('Right now', ...(r.on ? [el('span', { class: 'dim' }, 'RevenueCat')] : [])));
  if (!r.on) { $('live').append(el('div', { class: 'empty' }, connectButton())); return; }
  $('live').append(el('div', { class: 'nums' }, ...show.map(([name, v, f]) => el('div', {}, el('b', {}, v === undefined || v === null ? '–' : f(Math.round(v))), el('span', {}, name)))));
  const ranks = (r.ranks || []).filter(k => !/trial/i.test(k.name));
  if (ranks.length) $('live').append(el('div', { class: 'ranks' }, ...ranks.slice(0, 5).map(k => {
    const [lo, hi] = k.bucket.split('-').map(Number);
    return el('div', { title: `Against ${k.category || 'similar'} apps${k.sure ? '' : '. Not much data yet.'}` }, el('span', { class: 'dim' }, k.name), el('span', {}, lo >= 50 ? `Top ${100 - lo}%` : `Bottom ${hi}%`));
  })));
}

/* ---------- windows ---------- */

const field = attrs => el('input', { autocomplete: 'off', spellcheck: 'false', required: '', ...attrs });
function service({ name, on, note, steps, inputs, send }) {
  const say = el('p', { class: 'msg bad', role: 'alert' }), box = el('div', { class: 'svc' }, el('h3', {}, name, el('span', { class: 'chip' + (on ? ' above' : '') }, on ? 'Connected' : 'Off')));
  const run = async (b, body) => {
    b.disabled = true; say.textContent = '';
    try { const d = await call(body); if (!d.ok) throw new Error(d.message || 'That didn’t work.'); take(d); fillConnect(); }
    catch (e) { say.textContent = e.message; b.disabled = false; }
  };
  if (on) {
    const off = el('button', { class: 'quiet', type: 'button' }, 'Disconnect');
    off.addEventListener('click', () => { if (confirm(`Disconnect ${name}?`)) run(off, { type: 'connect', service: send.service, off: true }); });
    box.append(el('p', { class: 'msg' }, note), off, say);
  } else {
    const b = el('button', { class: 'go' }, 'Connect'), form = el('form', {}, ...inputs, b);
    form.addEventListener('submit', async e => { e.preventDefault(); run(b, { type: 'connect', service: send.service, ...await send.values() }); });
    box.append(el('ol', {}, ...steps.map(parts => el('li', {}, ...parts))), form, say);
  }
  return box;
}

const b = text => el('b', {}, text), a = (text, href) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
function fillConnect() {
  const body = $('connect-body');
  const update = [];
  if (m.script < 3) {
    const copy = el('button', { class: 'go', type: 'button' }, 'Copy the script');
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(await (await fetch('waitlist/apps-script.gs', { cache: 'no-cache' })).text()); copy.textContent = 'Copied'; } catch { copy.textContent = 'Couldn’t copy. Try again.'; }
    });
    update.push(el('div', { class: 'svc' }, el('h3', {}, 'Update the Google Sheet'), el('ol', {},
      el('li', {}, 'In the sheet: ', b('Extensions → Apps Script'), '. Replace everything with the script.'),
      el('li', {}, 'Pick ', b('setup'), ' at the top, press ', b('Run'), ' and allow access.'),
      el('li', {}, b('Deploy → Manage deployments → Edit → New version → Deploy.')),
      el('li', {}, 'Come back and refresh.')), copy));
    if (m.script < 2) { body.replaceChildren(...update); return; } // it can't save keys yet
  }
  const key = field({ type: 'password', placeholder: 'sk_…', 'aria-label': 'RevenueCat secret key' });
  const issuer = field({ placeholder: 'Issuer ID', 'aria-label': 'Issuer ID' }), kid = field({ placeholder: 'Key ID', 'aria-label': 'Key ID' }), file = field({ type: 'file', accept: '.p8', 'aria-label': 'Key file' });
  body.replaceChildren(...update,
    service({ name: 'Apple', on: m.apple.on, note: m.apple.error || (m.apple.synced ? `Updated ${new Date(m.apple.synced).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Waiting for the first reports'),
      steps: [[a('Open App Store Connect keys', 'https://appstoreconnect.apple.com/access/integrations/api')], ['Make a ', b('Team key'), ' with ', b('Admin'), ' access.'], ['Download the file, and copy both IDs here.']],
      inputs: [issuer, kid, file], send: { service: 'apple', values: async () => ({ issuer: issuer.value, kid: kid.value, p8: await file.files[0].text() }) } }),
    service({ name: 'RevenueCat', on: m.rc.on, note: m.rc.error || 'Refreshes every 15 minutes',
      steps: [[a('Open RevenueCat', 'https://app.revenuecat.com'), ', then ', b('API keys → New secret key'), '.'], ['Choose ', b('V2'), '. Set ', b('Charts metrics'), ' and ', b('Project configuration'), ' to Read only.']],
      inputs: [key], send: { service: 'revenuecat', values: async () => ({ key: key.value }) } }));
}
function openConnect() { if (DEMO) { location.href = location.pathname; return; } fillConnect(); $('connect').showModal(); }

/* ---------- controls ---------- */

const slugify = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9_]+/g, '-').replace(/^[-_]+|-+$/g, '').slice(0, 40);

$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  localStorage.setItem(PW_KEY, $('password').value.trim());
  const b = e.target.querySelector('button');
  b.disabled = true; $('login-msg').textContent = '';
  await load();
  b.disabled = false;
});
$('logout').addEventListener('click', () => { forget(); $('password').value = ''; $('connect').close(); showLogin(); });
$('refresh').append(icon('refresh')); $('refresh').setAttribute('aria-label', 'Refresh');
$('refresh').addEventListener('click', load);
$('range').addEventListener('click', e => { if (e.target.dataset?.v) { view.range = Number(e.target.dataset.v); render(); } });
$('page').addEventListener('change', e => { view.page = e.target.value; render(); });
$('open-connect').addEventListener('click', openConnect);
$('open-new').addEventListener('click', () => { say(''); $('new').showModal(); $('new-name').focus(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });

const say = (text, kind = '') => { $('new-msg').textContent = text; $('new-msg').className = 'msg ' + kind; };
$('new-name').addEventListener('input', e => { const s = slugify(e.target.value); say(s ? `${SITE}/${s}` : ''); });
$('new-link').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('new-name').value.trim(), slug = slugify(name), b = e.target.querySelector('button');
  if (!slug) { say('Use at least one letter or number.', 'bad'); return; }
  if (DEMO) { say('Not in the sample.', 'bad'); return; }
  b.disabled = true;
  try {
    const d = await call({ type: 'link', slug, name });
    if (d.ok) {
      m.people = d.links; $('new-name').value = '';
      render();
      say(`${SITE}/${slug} `, 'good');
      const key = d.links.find(p => p.slug === slug)?.key;
      $('new-msg').append(copyIcon('link', 'Copy link', `${SITE}/${slug}`), ...(key ? [copyIcon('page', 'Copy their private page', `${SITE}/creator#${key}`)] : []));
    } else say(d.error === 'taken' ? `${SITE}/${slug} is taken. Try another name.` : 'That name won’t work in a link.', 'bad');
  } catch (err) { say(err.message, 'bad'); }
  b.disabled = false;
});

// New numbers every 5 minutes while the page is open, unless something is being typed.
setInterval(() => { if (!DEMO && m && !document.hidden && !$('app').hidden && !document.querySelector('dialog[open]') && document.activeElement?.tagName !== 'INPUT') load(true); }, 5 * 60 * 1000);

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (m && !$('app').hidden) render(); }); // the light is drawn for one or the other

let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width && m && !$('app').hidden) { width = innerWidth; render(); } });

if (DEMO) load();
else if (localStorage.getItem(PW_KEY)) {
  // Show the last numbers right away, then the new ones.
  try { const d = JSON.parse(localStorage.getItem(DATA_KEY)); if (d) { m = M.model(d); $('app').hidden = false; render(); } } catch { /* load() fills it in */ }
  load();
} else showLogin();
