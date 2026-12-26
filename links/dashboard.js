// The traffic dashboard (mahjongdojo.app/dashboard). Reads the visit log from the Google Sheet through waitlist/apps-script.gs.
import { ENDPOINT } from '../waitlist/config.js';
import { HOUR, el, fmt, hourName, midnight, zone, hourColumns, dayColumns, chart, copyButton } from './chart.js';

const $ = id => document.getElementById(id);
const SITE = 'mahjongdojo.app';
const PW_KEY = 'mj.dash.password', VIEW_KEY = 'mj.dash.view';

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
let people = [];  // { slug, name, key, downloads }

/* ---------- data ---------- */

async function call(body) {
  const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ ...body, password: localStorage.getItem(PW_KEY) || '' }) });
  const d = await r.json();
  if (d.ok || ['taken', 'bad_link', 'bad_number'].includes(d.error)) return d;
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
  renderCharts(shown.map(r => ({ ...r, group: groupOf(r.source) })));
  renderSources(view.source ? [view.source] : known, current);
  renderCreators(current);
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

function renderCharts(shown) {
  const name = view.metric === 'visits' ? 'Visits' : 'App Store clicks', what = view.metric === 'visits' ? 'visits' : 'App Store clicks';
  const groups = view.source ? GROUPS.map(g => ({ ...g, name: nameOf(view.source) })) : GROUPS;
  const shared = { groups, what, legend: !view.source };
  chart($('hours'), { ...shared, title: `${name} by time of day`, sub: `All ${view.range === 1 ? 'of today' : view.range + ' days'} added together, in your time zone (${zone()})`, unit: 'Hour', cols: hourColumns(shown), ticks: [0, 6, 12, 18] });
  $('days').hidden = view.range === 1;
  if (view.range > 1) {
    const d = dayColumns(shown, view.range);
    chart($('days'), { ...shared, ...d, title: `${name} by ${d.unit.toLowerCase()}` });
  }
}

function renderCreators(list) {
  const shown = people.filter(p => !view.source || p.slug === view.source);
  if (!shown.length) { $('creators').replaceChildren(el('tr', {}, el('td', { class: 'dim' }, people.length ? 'Not a creator link.' : 'No creators yet. Make a link below.'))); return; }
  // The sheet's script is from before creator pages.
  if (!shown[0].key) { $('creators').replaceChildren(el('tr', {}, el('td', { class: 'dim' }, 'Update the Google Sheet’s script to turn on creator pages.'))); return; }
  const n = (s, test) => sum(list.filter(r => r.source === s && test(r.page)));
  $('creators').replaceChildren(
    el('tr', {}, el('th', {}, 'Creator'), el('th', {}, 'Visits'), el('th', {}, 'App Store clicks'), el('th', {}, 'Downloads so far'), el('th', {}, 'Private page')),
    ...shown.map(p => {
      const box = el('input', { class: 'dl', inputmode: 'numeric', 'aria-label': `Downloads for ${p.name}`, placeholder: '–', value: p.downloads ?? '' });
      box.addEventListener('change', async () => {
        box.disabled = true; $('creators-msg').textContent = '';
        try {
          const d = await call({ type: 'downloads', slug: p.slug, value: box.value.replace(/[,\s]/g, '') });
          if (d.ok) people = d.links; else throw new Error('Downloads need to be a whole number.');
        } catch (e) { $('creators-msg').textContent = e.message; }
        box.value = people.find(q => q.slug === p.slug)?.downloads ?? '';
        box.disabled = false;
      });
      return el('tr', {}, el('td', { class: 'who' }, p.name, copyButton(`${SITE}/${p.slug}`)), el('td', {}, fmt(n(p.slug, isVisit))), el('td', {}, fmt(n(p.slug, isClick))),
        el('td', {}, box), el('td', {}, copyButton(`${SITE}/creator#${p.key}`, 'Copy page link')));
    }));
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
      say('Ready: ', 'good');
      const key = people.find(p => p.slug === slug)?.key;
      $('new-msg').append(copyButton(`${SITE}/${slug}`), ...(key ? [' ', copyButton(`${SITE}/creator#${key}`, 'Copy their private page')] : []));
    } else say(d.error === 'taken' ? `${SITE}/${slug} is already used. Try another name.` : 'That name won’t work in a link. Try another.', 'bad');
  } catch (err) { say(err.message, 'bad'); }
  b.disabled = false;
});

let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width && !$('app').hidden) { width = innerWidth; render(); } });

if (localStorage.getItem(PW_KEY)) load(); else showLogin();
