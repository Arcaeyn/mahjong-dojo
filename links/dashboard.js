// The traffic dashboard (mahjongdojo.app/dashboard). Reads the visit log from the Google Sheet through waitlist/apps-script.gs.
import { ENDPOINT } from '../waitlist/config.js';

const $ = id => document.getElementById(id);
const SITE = 'mahjongdojo.app';
const PW_KEY = 'mj.dash.password', VIEW_KEY = 'mj.dash.view';
const HOUR = 36e5;

// Each group keeps its color whatever is on screen.
const GROUPS = [
  { id: 'tiktok', name: 'TikTok', color: 'var(--s1)' },
  { id: 'instagram', name: 'Instagram', color: 'var(--s2)' },
  { id: 'direct', name: 'Unknown app or typed in', color: 'var(--s3)' },
  { id: 'people', name: 'People’s links', color: 'var(--s4)' },
  { id: 'other', name: 'Everything else', color: 'var(--s0)' },
];
const NAMES = { tiktok: 'TikTok', instagram: 'Instagram', direct: 'Unknown app or typed in', youtube: 'YouTube', facebook: 'Facebook', google: 'Google', waitlist: 'Old waitlist link', invite: 'Old invite links' };
const LINKS = { tiktok: '/tt', instagram: '' };

let view = { range: 7, metric: 'visits', source: '' };
try { view = { ...view, ...JSON.parse(localStorage.getItem(VIEW_KEY)) }; } catch { /* first visit */ }
let rows = [];    // { t: start of the hour (ms), page, source, n }
let people = [];  // { slug, name }

/* ---------- data ---------- */

async function call(body) {
  const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ ...body, password: localStorage.getItem(PW_KEY) || '' }) });
  const d = await r.json();
  if (d.ok || d.error === 'taken' || d.error === 'bad_link') return d;
  // The script from before the dashboard treats this as a signup without an email.
  if (d.error === 'bad_email') throw new Error('The Google Sheet’s script needs its update first. See “Traffic dashboard” in waitlist/README.md.');
  throw Object.assign(new Error('That password isn’t right.'), { login: true });
}

// "l.instagram.com", "ig-story" and "instagram" are all Instagram.
function sourceOf(raw) {
  if (people.some(p => p.slug === raw)) return raw;
  if (/tiktok/.test(raw) || raw === 'tt') return 'tiktok';
  if (/instagram|^ig(-|_|$)/.test(raw)) return 'instagram';
  if (/youtube|youtu\.be|^yt$/.test(raw)) return 'youtube';
  if (/facebook|^fb/.test(raw)) return 'facebook';
  if (/(^|\.)google\./.test(raw)) return 'google';
  return raw || 'direct';
}
const groupOf = s => people.some(p => p.slug === s) ? 'people' : ['tiktok', 'instagram', 'direct'].includes(s) ? s : 'other';
const nameOf = s => people.find(p => p.slug === s)?.name || NAMES[s] || s;

const isVisit = p => p === 'appstore' || p === 'open';
const isClick = p => p !== 'open';
const counts = (r, metric = view.metric) => metric === 'visits' ? isVisit(r.page) : isClick(r.page);
const sum = list => list.reduce((a, r) => a + r.n, 0);

async function load() {
  $('data').classList.add('loading');
  $('app-msg').textContent = '';
  try {
    const d = await call({ type: 'dash' });
    people = d.links;
    rows = d.visits.map(([h, page, source, n]) => ({ t: h * HOUR, page, source: sourceOf(source), n }));
    $('login').hidden = true; $('app').hidden = false;
    render();
  } catch (e) {
    if (e.login) { localStorage.removeItem(PW_KEY); showLogin(e.message); }
    else {
      const msg = e instanceof TypeError || e instanceof SyntaxError ? 'Couldn’t reach the Google Sheet. Check your connection and try again.' : e.message;
      if ($('app').hidden) showLogin(msg); else $('app-msg').textContent = msg;
    }
  }
  $('data').classList.remove('loading');
}

function showLogin(msg = '') {
  $('app').hidden = true; $('login').hidden = false;
  $('login-msg').textContent = msg;
  $('password').focus();
}

/* ---------- small helpers ---------- */

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
function svg(tag, attrs = {}, ...kids) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
const fmt = n => n.toLocaleString();
const hourName = h => new Date(2026, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });
const dayName = d => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
function midnight(daysAgo) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - daysAgo); return d; }

/* ---------- page ---------- */

function render() {
  try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch { /* fine */ }
  for (const id of ['range', 'metric']) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v) === String(view[id])));

  const known = [...new Set(['tiktok', 'instagram', 'direct', ...people.map(p => p.slug), ...rows.map(r => r.source)])];
  if (!known.includes(view.source)) view.source = '';
  $('source').replaceChildren(new Option('All sources', ''), ...known.map(s => new Option(nameOf(s), s)));
  $('source').value = view.source;

  const start = midnight(view.range - 1), shift = view.range * 24 * HOUR, now = Date.now();
  const inSource = rows.filter(r => !view.source || r.source === view.source);
  const current = inSource.filter(r => r.t >= start);
  const before = inSource.filter(r => r.t >= start - shift && r.t < now - shift);
  const shown = current.filter(r => counts(r));

  renderTiles(current, before, shown);
  renderHours(shown);
  renderDays(shown, start);
  renderSources(view.source ? [view.source] : known, current);
}

function renderTiles(current, before, shown) {
  const was = view.range === 1 ? 'by this time yesterday' : `in the ${view.range} days before`;
  const total = metric => ({ now: sum(current.filter(r => counts(r, metric))), was: sum(before.filter(r => counts(r, metric))) });
  const v = total('visits'), c = total('clicks');
  const what = view.metric === 'visits' ? 'visits' : 'clicks';
  const byHour = Array(24).fill(0), bySource = {};
  for (const r of shown) { byHour[new Date(r.t).getHours()] += r.n; bySource[r.source] = (bySource[r.source] || 0) + r.n; }
  const best = byHour.indexOf(Math.max(...byHour)), top = Object.entries(bySource).sort((a, b) => b[1] - a[1])[0];
  const tile = (label, value, note) => el('div', { class: 'card' }, el('div', { class: 'tile-l' }, label), el('div', { class: 'tile-v' }, value), el('div', { class: 'tile-d' }, note));
  $('tiles').replaceChildren(
    tile('Visits', fmt(v.now), `${fmt(v.was)} ${was}`),
    tile('App Store clicks', fmt(c.now), `${fmt(c.was)} ${was}`),
    tile('Busiest hour', shown.length ? hourName(best) : '–', shown.length ? `${fmt(byHour[best])} ${what}` : ''),
    tile('Top source', top ? nameOf(top[0]) : '–', top ? `${fmt(top[1])} ${what}` : ''));
}

function renderHours(shown) {
  const cols = Array.from({ length: 24 }, (_, h) => ({ label: hourName(h), full: `${hourName(h)} to ${hourName((h + 1) % 24)}`, v: {} }));
  for (const r of shown) add(cols[new Date(r.t).getHours()], r);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ');
  chart($('hours'), 'By time of day', `All ${view.range === 1 ? 'of today' : view.range + ' days'} added together, in your time zone (${zone})`, 'Hour', cols, [0, 6, 12, 18]);
}

function renderDays(shown, start) {
  $('days').hidden = view.range === 1;
  if (view.range === 1) return;
  const step = view.range === 90 ? 7 : 1, n = Math.ceil(view.range / step);
  const cols = Array.from({ length: n }, (_, i) => {
    const a = new Date(start); a.setDate(a.getDate() + i * step);
    const b = new Date(a); b.setDate(b.getDate() + step - 1);
    return { label: view.range === 7 ? a.toLocaleDateString([], { weekday: 'short' }) : dayName(a), full: step === 1 ? a.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) : `${dayName(a)} to ${dayName(new Date(Math.min(b, Date.now())))}`, v: {} };
  });
  for (const r of shown) {
    const d = new Date(r.t); d.setHours(0, 0, 0, 0);
    const c = cols[Math.floor(Math.round((d - start) / (24 * HOUR)) / step)];
    if (c) add(c, r);
  }
  const every = Math.ceil(n / 5);
  chart($('days'), step === 7 ? 'By week' : 'By day', '', step === 7 ? 'Week' : 'Day', cols, view.range === 7 ? cols.map((_, i) => i) : cols.map((_, i) => i).filter(i => i % every === 0));
}

function add(col, r) { const g = groupOf(r.source); col.v[g] = (col.v[g] || 0) + r.n; }

/** Stacked columns, one color per group, with a tooltip and a table of the same numbers. */
function chart(card, title, sub, unit, cols, ticks) {
  const groups = GROUPS.filter(g => cols.some(c => c.v[g.id]));
  const what = view.metric === 'visits' ? 'visits' : 'App Store clicks';
  card.replaceChildren(el('h2', {}, `${view.metric === 'visits' ? 'Visits' : 'App Store clicks'} ${title.toLowerCase()}`), el('p', { class: 'sub' }, sub));
  if (!groups.length) { card.append(el('p', { class: 'msg' }, `No ${what} in this time yet.`)); return; }
  if (groups.length > 1 || !view.source) card.append(el('div', { class: 'legend' }, ...groups.map(g => el('span', {}, el('i', { style: `background:${g.color}` }), g.name))));

  const totals = cols.map(c => groups.reduce((a, g) => a + (c.v[g.id] || 0), 0));
  const max = Math.max(...totals);
  const rough = max / 4, mag = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map(m => m * mag).find(s => s >= rough)), top = Math.ceil(max / step) * step;

  const plot = el('div', { class: 'plot' });
  card.append(plot);
  const W = plot.clientWidth || 640, H = 200, left = 14 + 7.5 * fmt(top).length, base = H - 24, head = 18;
  const y = v => base - v / top * (base - head), band = (W - left) / cols.length, w = Math.min(24, Math.max(3, band * .68));
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': title });
  for (let v = 0; v <= top; v += step) {
    s.append(svg('line', { x1: left, x2: W, y1: y(v), y2: y(v), stroke: v ? 'var(--grid)' : 'var(--axis)' }), svg('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v)));
  }
  const tip = el('div', { class: 'tip', hidden: '' });
  cols.forEach((c, i) => {
    const mid = left + band * (i + .5), x = mid - w / 2;
    const g = svg('g', { class: 'col', tabindex: 0, role: 'img', 'aria-label': `${c.full}: ${fmt(totals[i])} ${what}` });
    let sofar = 0;
    const parts = groups.filter(q => c.v[q.id]);
    parts.forEach((q, k) => {
      const last = k === parts.length - 1, y0 = y(sofar), y1 = y(sofar += c.v[q.id]);
      const h = Math.max(1, y0 - y1 - (last ? 0 : 2)), yt = y0 - h, r = last ? Math.min(4, h, w / 2) : 0;
      g.append(svg('path', { fill: q.color, d: `M${x} ${y0}V${yt + r}Q${x} ${yt} ${x + r} ${yt}H${x + w - r}Q${x + w} ${yt} ${x + w} ${yt + r}V${y0}Z` }));
    });
    if (totals[i] === max && totals.indexOf(max) === i) g.append(svg('text', { x: mid, y: y(max) - 6, 'text-anchor': 'middle', style: 'fill:var(--ink);font-weight:600' }, fmt(max)));
    g.append(svg('rect', { class: 'hit', x: left + band * i, y: head - 18, width: band, height: base - head + 18 }));
    const show = () => {
      tip.replaceChildren(el('div', {}, el('span', {}, c.full)), ...(parts.length ? parts.slice().reverse().map(q => el('div', {}, el('i', { style: `background:${q.color}` }), el('b', {}, fmt(c.v[q.id])), el('span', {}, view.source ? nameOf(view.source) : q.name))) : [el('div', {}, el('b', {}, '0'), el('span', {}, what))]));
      if (parts.length > 1) tip.append(el('div', {}, el('i'), el('b', {}, fmt(totals[i])), el('span', {}, 'in total')));
      tip.hidden = false;
      const k = plot.clientWidth / W, tw = tip.offsetWidth, px = mid * k;
      tip.style.top = '0px';
      tip.style.left = Math.max(0, px + 14 + tw > plot.clientWidth ? px - tw - 14 : px + 14) + 'px';
    };
    const hide = () => { tip.hidden = true; };
    g.addEventListener('pointerenter', show); g.addEventListener('focus', show);
    g.addEventListener('pointerleave', hide); g.addEventListener('blur', hide);
    if (ticks.includes(i)) s.append(svg('text', { x: mid, y: H - 6, 'text-anchor': 'middle' }, c.label));
    s.append(g);
  });
  plot.append(s, tip);

  const head2 = el('tr', {}, el('th', {}, unit), ...groups.map(g => el('th', {}, g.name)), el('th', {}, 'Total'));
  card.append(el('details', {}, el('summary', {}, 'Show as a table'), el('div', { class: 'scroll' }, el('table', {}, head2,
    ...cols.map((c, i) => el('tr', {}, el('td', {}, c.full), ...groups.map(g => el('td', {}, fmt(c.v[g.id] || 0))), el('td', {}, fmt(totals[i]))))))));
}

function renderSources(known, list) {
  const n = (s, test) => sum(list.filter(r => r.source === s && test(r.page)));
  const table = known.map(s => ({ s, visits: n(s, isVisit), clicks: n(s, isClick), open: n(s, p => p === 'open'), tap: n(s, p => p === 'tap'), hop: n(s, p => p === 'hop') }))
    .filter(r => r.visits || r.clicks || r.s in LINKS || groupOf(r.s) === 'people')
    .sort((a, b) => b.visits - a.visits || b.clicks - a.clicks);
  const dim = (r, v) => el('td', r.open || v ? {} : { class: 'dim' }, r.open || v ? fmt(v) : '–');
  $('sources').replaceChildren(
    el('tr', {}, el('th', {}, 'Source'), el('th', {}, 'Visits'), el('th', {}, 'App Store clicks'), el('th', {}, 'Saw the TikTok page'), el('th', {}, 'Tapped the button'), el('th', {}, 'Opened in browser')),
    ...table.map(r => {
      const path = r.s in LINKS ? LINKS[r.s] : groupOf(r.s) === 'people' ? '/' + r.s : null;
      return el('tr', {}, el('td', { class: 'who' }, nameOf(r.s), ...(path === null ? [] : [copyButton(SITE + path)])),
        el('td', {}, fmt(r.visits)), el('td', {}, fmt(r.clicks)), dim(r, r.open), dim(r, r.tap), dim(r, r.hop));
    }));
}

function copyButton(link) {
  const b = el('button', { class: 'copy', type: 'button', title: 'Copy link' }, link);
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('https://' + link); b.textContent = 'Copied'; } catch { prompt('Copy this link', 'https://' + link); }
    setTimeout(() => { b.textContent = link; }, 1200);
  });
  return b;
}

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
$('logout').addEventListener('click', () => { localStorage.removeItem(PW_KEY); $('password').value = ''; showLogin(); });
$('refresh').addEventListener('click', load);
for (const id of ['range', 'metric']) $(id).addEventListener('click', e => {
  const v = e.target.dataset?.v;
  if (v) { view[id] = id === 'range' ? Number(v) : v; render(); }
});
$('source').addEventListener('change', e => { view.source = e.target.value; render(); });

const say = (text, kind = '') => { $('new-msg').textContent = text; $('new-msg').className = 'msg ' + kind; };
$('new-name').addEventListener('input', e => { const s = slugify(e.target.value); say(s ? `${SITE}/${s}` : ''); });
$('new-link').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('new-name').value.trim(), slug = slugify(name), b = e.target.querySelector('button');
  if (!slug) { say('Use at least one letter or number.', 'bad'); return; }
  b.disabled = true;
  try {
    const d = await call({ type: 'link', slug, name });
    if (d.ok) {
      people = d.links; $('new-name').value = '';
      render();
      say('Ready: ', 'good'); $('new-msg').append(copyButton(`${SITE}/${slug}`));
    } else say(d.error === 'taken' ? `${SITE}/${slug} is already used. Try another name.` : 'That name won’t work in a link. Try another.', 'bad');
  } catch (err) { say(err.message, 'bad'); }
  b.disabled = false;
});

let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width && !$('app').hidden) { width = innerWidth; render(); } });

if (localStorage.getItem(PW_KEY)) load(); else showLogin();
