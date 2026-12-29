// The dashboard (mahjongdojo.app/dashboard). Visits come from the Google Sheet, and downloads, sales and money from Apple and
// RevenueCat, all through waitlist/apps-script.gs. metrics.js does the math, viz.js and chart.js draw. Add ?demo for sample numbers.
import { ENDPOINT } from '../waitlist/config.js';
import { el, svg, fmt, hourName, midnight, dayColumns, chart } from './chart.js';
import { pct, usd, flow, moneyFlow, planFlow, monthMap, heatmap, spark, meter } from './viz.js';
import { badge } from './logos.js';
import * as M from './metrics.js';

const $ = id => document.getElementById(id);
const SITE = 'mahjongdojo.app', DEMO = new URLSearchParams(location.search).has('demo');
const PW_KEY = 'mj.dash.password', VIEW_KEY = 'mj.dash.view2', DATA_KEY = 'mj.dash.data';
const APPLE_EVERY = 6 * M.HOUR; // ask for Apple's new reports when the last look was longer ago

const ICONS = {
  link: 'M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 0 1 4 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 0 1-4-4L5 7.5', page: 'M4 2.5h5l3 3v8H4zM9 2.5v3h3M6 8.5h4M6 11h4',
  done: 'M3.5 8.5l3 3 6-7', back: 'M10 3.5L5.5 8l4.500 4.500', next: 'M6 3.5L10.500 8 6 12.500', refresh: 'M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3',
};
const icon = name => svg('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));

let view = { range: 0, page: '', flow: 'all', table: 'all', sort: 'usd', traffic: 'visits' };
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
  const cash = moneyParts(now, list, from, to);
  renderMonth();
  renderBubbles(now, from, to, cash);
  const ch = channels(), by = M.stepsBy(m, ch.of, from, to), shown = ch.creators ? ofCreators(steps, by) : steps;
  details = k => k === 'money' ? cash.box() : { box: stepBox(shown, +k, ch, by) };
  renderFlow(now, list, shown, from, to);
  renderPlans(from, to);
  renderPages(list, now);
  renderDays(to);
  renderHeat(from, to);
  reopen();
}

function renderNote() {
  const late = m.apple.on && !m.store.length, old = m.rc.on && m.script < 5;
  const text = m.apple.error || m.rc.error || (old ? 'Update the Google Sheet’s script to see free trials and plans.' : late ? 'Apple’s first reports take 1 to 2 days. Until then, numbers for each page are estimates.'
    : !m.rc.on ? 'Connect RevenueCat to see downloads and revenue.' : !m.apple.on ? 'Connect Apple to see which page each download came from.' : '');
  $('note').hidden = !text || DEMO;
  const sample = el('a', { class: 'quiet', href: '?demo' }, 'See a sample');
  $('note').replaceChildren(el('span', {}, text), ...(m.ready ? [] : [sample]), ...(late && !old && !m.apple.error ? [] : [connectButton(old ? 'Update' : 'Connect')]));
}

/** Revenue before and after Apple's fee as text, and what draws where it goes (nothing when there's no revenue). */
function moneyParts(now, list, from, to) {
  const page = view.page && now, money = isSoon(from, to) ? null : now.usd, g = M.beforeFee(m, from, to);
  if (!(money > 0)) return { before: money === 0 ? '$0' : '–', after: money === 0 ? '$0' : '–', box: null };
  const s = page ? { cut: page.cut || 0, keep: page.keep || 0, guess: !M.isSure(page, 'usd') } : M.split(list, money);
  const rough = page && s.guess, t = guess => guess ? '~' : '', paid = money * g.ratio, before = t(rough || !g.sure) + usd(paid), after = t(rough) + usd(money);
  return { before, after, box: () => {
    const exact = el('button', { class: 'quiet', type: 'button', title: 'Before the fee is worked out with Apple’s 15% small business rate. Update the Google Sheet’s script to get RevenueCat’s own number.' }, 'Make it exact');
    exact.addEventListener('click', openConnect);
    const box = el('div', { class: 'card pop wide', role: 'dialog', 'aria-label': 'Where revenue goes' }, card('Where it goes', ...(m.rc.on && m.script < 4 && !DEMO ? [exact] : [])));
    return { box, draw: () => moneyFlow(box, {
      before: { name: 'Raw revenue', text: before }, after: { name: 'After Apple’s fee', text: after },
      ends: [{ id: 'keep', name: 'You keep', text: t(s.guess) + usd(s.keep), color: 'var(--accent)', n: Math.max(0, s.keep) },
        { id: 'cut', name: `Creators ${M.CREATOR_CUT * 100}%`, text: t(s.guess) + usd(s.cut), color: 'var(--s4)', n: s.cut },
        { id: 'fee', name: g.sure ? 'Apple and tax' : 'Apple 15%', text: t(rough || !g.sure) + usd(paid - money), color: 'var(--silver)', n: paid - money }].filter(e => e.n > 0),
    }) };
  } };
}

/** A calendar of revenue, one month at a time. */
let back = 0;
function renderMonth() {
  const today = new Date(), at = new Date(today.getFullYear(), today.getMonth() - back, 1), next = new Date(at.getFullYear(), at.getMonth() + 1, 1), days = {};
  for (const x of M.moneyRows(m, '', at.getTime(), next.getTime())) { const d = new Date(x.t).getDate(); days[d] = (days[d] || 0) + x.n; }
  const sum = Object.values(days).reduce((a, n) => a + n, 0), older = m.first < at.getTime();
  const turn = (name, by, on) => { const b = el('button', { class: 'icon', type: 'button', 'aria-label': name, title: name, ...(on ? {} : { disabled: '' }) }, icon(by > 0 ? 'back' : 'next')); b.addEventListener('click', () => { back += by; renderMonth(); }); return b; };
  $('month').replaceChildren(card(at.toLocaleDateString([], { month: 'long' }), el('b', {}, m.ready ? usd(sum) : '–'), el('span', { class: 'turns' }, turn('Month before', 1, older), turn('Month after', -1, back > 0))));
  monthMap($('month'), { year: at.getFullYear(), month: at.getMonth(), days, last: back ? 31 : today.getDate() });
}

/** Small key numbers. MRR, ARR, subscribers and today are for the whole app right now, the rest follow the dates and page picked. */
function renderBubbles(now, from, to, cash) {
  const n = m.rc.now || {}, has = v => v !== undefined && v !== null, day = m.ready ? M.stats(m, '', midnight(0).getTime(), midnight(-1).getTime()).usd : null, money = isSoon(from, to) ? null : now.usd;
  const each = (k, sure) => money !== null && now[k] > 0 ? (sure ? '' : '~') + usd(money / now[k]) : '–', sure = k => M.isSure(now, 'usd') && M.isSure(now, k);
  $('bubbles').replaceChildren(...[
    ['Raw revenue', cash.before, 'What people paid, before Apple’s fee. Press to see where it goes.', cash.box],
    ['After Apple’s fee', cash.after, 'What’s left for you and your creators'],
    ['MRR', has(n.mrr) ? usd(n.mrr) : '–', 'Monthly recurring revenue: every subscription as if it were paid by the month. From RevenueCat.'],
    ['ARR', has(n.mrr) ? usd(n.mrr * 12) : '–', 'MRR times 12'],
    ['Subscribers', has(n.active_subscriptions) ? fmt(n.active_subscriptions) : '–', 'Paying right now'],
    ['Today', m.by === 'apple' || day === null ? '–' : day ? usd(day) : '$0', 'Revenue today, after Apple’s fee'],
    ['Per customer', each('paid', sure('paid')), 'Revenue after Apple’s fee for each person who paid, in the dates picked'],
    ['Per download', each('dl', sure('dl')), 'Revenue after Apple’s fee for each download, in the dates picked'],
  ].map(([name, v, title, more]) => {
    const box = el(more ? 'button' : 'div', { class: 'card bubble', title, ...(more ? { type: 'button', 'data-open': 'money', 'aria-expanded': 'false' } : {}) }, el('span', {}, name), el('b', {}, v));
    if (more) box.addEventListener('click', () => openPop(box));
    return box;
  }));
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
  flow($('flow'), { stages, sources, best: best?.id, onRate: openPop, onPick: id => { if (id === 'creators') { view.flow = 'creators'; render(); } else if (view.page) pick(view.page); else if (list.some(p => p.page === id)) pick(id); } });
}

const STATE = { below: 'Below typical', above: 'Above typical', par: 'On par', early: 'Too early', guess: 'Estimate', plain: '', none: '' };
const shortDay = t => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
/** What's behind the rate between two stages: how each channel does, and what to fix. */
function stepBox(steps, i, ch, by) {
  const s = steps[i], fix = M.worst(steps);
  const rate = rateText(s), rows = by[i], known = rows.filter(r => r.sure);
  const box = el('div', { class: 'card step pop ' + s.state, role: 'dialog', 'aria-label': `${STAGES[i][0]} to ${STAGES[i + 1][0]}` }, el('div', { class: 'top' }, el('h2', {}, `${STAGES[i][0]} → ${STAGES[i + 1][0]}`), ...(STATE[s.state] ? [el('span', { class: 'chip ' + s.state }, s === fix ? 'Fix first' : STATE[s.state])] : [])),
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
  if (s.id === 'paid') for (const k of (m.rc.ranks || []).filter(k => /conversion to pay/i.test(k.name))) { const [lo, hi] = k.bucket.split('-').map(Number); box.append(el('p', { class: 'dim' }, `${lo >= 50 ? `Top ${100 - lo}%` : `Bottom ${hi}%`} of ${k.category || 'similar'} apps on RevenueCat${k.sure ? '' : ', with little data yet'}.`)); }
  return box;
}

/** Opens details under the rate or widget that was pressed. Pressing it again, Escape or anywhere else closes it. */
let details = null, open = null;
const opener = () => document.querySelector('[data-open][aria-expanded=true]');
function closePop() { open = null; document.querySelector('.pop')?.remove(); opener()?.setAttribute('aria-expanded', 'false'); }
function openPop(button) {
  const again = open === button.dataset.open;
  closePop();
  if (again) return;
  open = button.dataset.open;
  const home = button.closest('.flow, .bubbles'), { box, draw } = details(open), at = button.getBoundingClientRect(), all = home.getBoundingClientRect();
  const edge = home.matches('.bubbles') ? 0 : home.clientWidth < 760 ? 16 : 32, wide = Math.min(draw ? 520 : 384, home.clientWidth - edge * 2), mid = at.left + at.width / 2 - all.left;
  const left = Math.max(edge, Math.min(home.clientWidth - edge - wide, mid - wide / 2));
  box.style.cssText = `left:${left}px;top:${at.bottom - all.top + 12}px;width:${wide}px;--from:${mid - left}px`;
  button.setAttribute('aria-expanded', 'true');
  home.append(box);
  draw?.();
}
/** Stays open when new numbers come in. */
function reopen() { const b = open !== null && document.querySelector(`[data-open="${open}"]`); open = null; if (b) openPop(b); else closePop(); }
document.addEventListener('click', e => { if (open !== null && !e.target.closest('.pop, [data-open]')) closePop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open !== null) { const b = opener(); closePop(); b?.focus(); } });

const PATHS = { yearly: ['Yearly, full price', 'Full price', 'var(--s3)'], offer: ['Yearly, 50% off', '50% off', 'var(--s4)'], weekly: ['Weekly', 'Weekly', 'var(--s5)'], rest: ['Another plan', 'Other', 'var(--s0)'], direct: ['Paid right away', 'Paid now', 'var(--s3)'] };
/** From a download to a payment: who took the free trial, who paid right away and for which plan, and what became of the trials. */
function renderPlans(from, to) {
  const p = M.plans(m, from, to), box = $('plans'), t = p?.trial, share = n => n > 0 ? pct(n / p.picked) : '';
  box.replaceChildren(card('Trials and plans', ...(view.page ? [el('span', { class: 'dim' }, 'All pages')] : [])));
  if (!p) { box.append(el('div', { class: 'empty' }, m.rc.on ? 'Update the Google Sheet’s script to see this. ' : 'Connect RevenueCat to see this. ', connectButton(m.rc.on ? 'Update' : 'Connect'))); return; }
  if (!p.picked) { box.append(empty('Nobody has started a trial or a plan in these dates')); return; }
  const fact = (name, v, title, ...more) => el('div', { title }, el('span', {}, name), el('b', {}, v), ...more);
  box.append(el('div', { class: 'facts' },
    fact('Download → trial or plan', p.dl ? pct(Math.min(1, p.picked / p.dl)) : '–', `${fmt(p.picked)} of ${fmt(p.dl)} downloads`),
    ...(t ? [fact('Took the free trial', share(t.n) || '0%', `${fmt(t.n)} of ${fmt(p.picked)} who picked something`),
      fact('Trial → paid', pct(t.rate), t.done ? `${fmt(t.kept)} of ${fmt(t.done)} finished trials. Trials still running aren’t counted yet.` : 'No trial has finished yet',
        el('a', { href: M.TRIAL_BENCH.source, target: '_blank', rel: 'noopener', title: M.TRIAL_BENCH.who }, `Typical ${pct(M.TRIAL_BENCH.bench)}`), ...(STATE[t.state] ? [el('span', { class: 'chip ' + t.state }, STATE[t.state])] : []))] : [])));
  planFlow(box, {
    start: { name: 'Picked a plan', short: 'Picked', text: fmt(p.picked), title: 'Started the free trial or paid' },
    paths: [...p.paths.map(q => ({ id: q.id, name: PATHS[q.id][0], short: PATHS[q.id][1], color: PATHS[q.id][2], text: fmt(q.n), share: share(q.n), title: 'Paid right away, without a trial', parts: [{ to: 'paid', n: q.n }] })),
      ...(t ? [{ id: 'trial', name: 'Free trial', color: 'var(--s1)', text: fmt(t.n), share: share(t.n), title: '3 days free, then the yearly plan', parts: [{ to: 'paid', n: t.kept }, { to: 'pending', n: t.pending, faint: true }, { to: 'ended', n: t.ended, color: 'var(--s0)' }] }] : [])],
    ends: [{ id: 'paid', name: 'Paid', text: fmt(p.paid), share: share(p.paid), title: 'Of the people who picked a plan in these dates. The Paid number above counts payments made in these dates, so it can differ by a few days of trials.' },
      ...(t ? [{ id: 'pending', name: 'Still in trial', short: 'In trial', text: fmt(t.pending), share: share(t.pending) }, { id: 'ended', name: 'Trial ended, didn’t pay', short: 'Didn’t pay', text: fmt(t.ended), share: share(t.ended) }] : [])],
  });
  const money = p.paths.filter(q => q.usd !== null), sum = money.reduce((a, q) => a + Math.max(0, q.usd), 0);
  if (sum > 0) box.append(el('div', { class: 'byplan', title: 'After Apple’s fee, renewals included' }, el('span', { class: 'dim' }, 'Revenue by plan'),
    ...money.map(q => el('span', {}, el('i', { style: `background:${PATHS[q.id][2]}` }), q.id === 'yearly' ? 'Yearly, with trials' : PATHS[q.id][0], ' ', el('b', {}, usd(q.usd))))));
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

/** Visits or App Store clicks, always one column a day and never fewer than 30 days, so the trend shows. */
function renderDays(to) {
  const days = Math.max(30, span()), clicks = view.traffic === 'clicks', what = clicks ? 'App Store clicks' : 'visits';
  const rows = M.visitRows(m, view.page, midnight(days - 1).getTime(), to, clicks), sum = rows.reduce((a, r) => a + r.n, 0);
  chart($('days'), { ...dayColumns(rows, days, 1), title: 'Traffic by day', groups: M.GROUPS, what, legend: !view.page });
  const top = card('Traffic by day', el('span', { class: 'dim' }, `${fmt(sum)} in ${days} days`), seg('traffic', [['visits', 'Visits'], ['clicks', 'App Store clicks']]));
  $('days').querySelector('h2').replaceWith(top);
}
function renderHeat(from, to) {
  // A single day says nothing about the week.
  const rows = M.visitRows(m, view.page, span() < 7 ? midnight(6).getTime() : from, to), grid = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of rows) { const d = new Date(r.t); grid[d.getDay()][d.getHours()] += r.n; }
  const max = Math.max(...grid.flat()), d = grid.findIndex(row => row.includes(max));
  $('heat').replaceChildren(card('Best time to post', ...(max ? [el('span', { class: 'dim' }, `Busiest: ${new Date(2026, 1, 1 + d).toLocaleDateString([], { weekday: 'long' })}, ${hourName(grid[d].indexOf(max))}`)] : [])));
  heatmap($('heat'), grid, 'visits');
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
  if (m.script < 5) {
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

// The edge of each glass card catches the light near the pointer.
let lit = 0;
addEventListener('pointermove', e => { if (lit || e.pointerType === 'touch') return; lit = requestAnimationFrame(() => { lit = 0; for (const c of document.querySelectorAll('.card, .at')) { const b = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - b.left}px`); c.style.setProperty('--my', `${e.clientY - b.top}px`); } }); }, { passive: true });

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
