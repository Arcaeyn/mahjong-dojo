// A creator's own page: mahjongdojo.app/creator#KEY. The key is in the "Links" tab of the Google Sheet.
// It's after the #, so browsers don't send it to the web host.
import { ENDPOINT } from '../waitlist/config.js';
import { HOUR, el, fmt, dayName, midnight, zone, hourColumns, dayColumns, chart, copyButton } from './chart.js';

const $ = id => document.getElementById(id);
const GROUPS = [{ id: 'v', name: 'visits', color: 'var(--s1)' }];
let range = 7, visits = [];

async function load() {
  $('data').classList.add('loading');
  let d;
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ type: 'creator', key: location.hash.slice(1) }) });
    d = await r.json();
  } catch { d = { error: 'offline' }; }
  $('data').classList.remove('loading');
  if (!d.ok) {
    $('msg').textContent = d.error === 'key' ? 'This link doesn’t work anymore. Ask Mahjong Dojo for a new one.' : 'Couldn’t load your numbers. Try again in a minute.';
    $('msg').hidden = false; $('refresh').hidden = d.error === 'key';
    if (d.error === 'key') $('data').hidden = true;
    return;
  }
  $('msg').hidden = true; $('data').hidden = false; $('refresh').hidden = false;
  $('title').textContent = d.name;
  $('link').replaceChildren('Your link', copyButton(`mahjongdojo.app/${d.slug}`));
  visits = d.visits.filter(v => v[1] === 'appstore' || v[1] === 'open').map(([h, , , n]) => ({ t: h * HOUR, n, group: 'v' }));
  const sum = list => list.reduce((a, r) => a + r.n, 0);
  const clicks = d.visits.filter(v => v[1] !== 'open').reduce((a, v) => a + v[3], 0);
  const today = sum(visits.filter(v => v.t >= midnight(0)));
  const tile = (label, value, note) => el('div', { class: 'card' }, el('div', { class: 'tile-l' }, label), el('div', { class: 'tile-v' }, value), el('div', { class: 'tile-d' }, note));
  $('tiles').replaceChildren(
    tile('Visits so far', fmt(sum(visits)), `${fmt(today)} today`),
    tile('App Store clicks', fmt(clicks), ''),
    tile('Downloads so far', d.downloads === null ? '–' : fmt(d.downloads), d.downloads === null ? 'Not added yet' : d.updated ? `As of ${dayName(new Date(d.updated))}` : ''));
  render();
}

function render() {
  $('range').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === range)));
  const shown = visits.filter(v => v.t >= midnight(range - 1)), shared = { groups: GROUPS, what: 'visits', legend: false };
  const d = dayColumns(shown, range);
  chart($('days'), { ...shared, ...d, title: `Visits by ${d.unit.toLowerCase()}` });
  chart($('hours'), { ...shared, title: 'Visits by time of day', sub: `All ${range} days added together, in your time zone (${zone()})`, unit: 'Hour', cols: hourColumns(shown), ticks: [0, 6, 12, 18] });
}

$('range').addEventListener('click', e => { if (e.target.dataset?.v) { range = Number(e.target.dataset.v); render(); } });
$('refresh').addEventListener('click', load);
addEventListener('hashchange', load);
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width && !$('data').hidden) { width = innerWidth; render(); } });
load();
