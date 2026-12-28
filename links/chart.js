// Small helpers, the column chart and the copy button shared by dashboard.js and creator.js.

export const HOUR = 36e5;

export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
export function svg(tag, attrs = {}, ...kids) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
const plain = n => n.toLocaleString();
export const fmt = plain;
export const hourName = h => new Date(2026, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });
export const dayName = d => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
export function midnight(daysAgo) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - daysAgo); return d; }

/** 24 columns, one per hour of the day in the viewer's time zone. rows are { t, n, group }. */
export function hourColumns(rows) {
  const cols = Array.from({ length: 24 }, (_, h) => ({ label: hourName(h), full: `${hourName(h)} to ${hourName((h + 1) % 24)}`, v: {} }));
  for (const r of rows) add(cols[new Date(r.t).getHours()], r);
  return cols;
}
export const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ');

/** One column per day for the last `range` days (per week for more than 60), and which of them get a label. */
export function dayColumns(rows, range) {
  const start = midnight(range - 1), step = range > 60 ? 7 : 1, n = Math.ceil(range / step), every = n <= 7 ? 1 : Math.ceil(n / 5);
  const cols = Array.from({ length: n }, (_, i) => {
    const a = new Date(start); a.setDate(a.getDate() + i * step);
    const b = new Date(a); b.setDate(b.getDate() + step - 1);
    return { label: range === 7 ? a.toLocaleDateString([], { weekday: 'short' }) : dayName(a), full: step === 1 ? a.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) : `${dayName(a)} to ${dayName(new Date(Math.min(b, Date.now())))}`, v: {} };
  });
  for (const r of rows) {
    const d = new Date(r.t); d.setHours(0, 0, 0, 0);
    const c = cols[Math.floor(Math.round((d - start) / (24 * HOUR)) / step)];
    if (c) add(c, r);
  }
  return { cols, ticks: cols.map((_, i) => i).filter(i => i % every === 0), unit: step === 7 ? 'Week' : 'Day' };
}

function add(col, r) { col.v[r.group] = (col.v[r.group] || 0) + r.n; }

/**
 * Stacked columns, one color per group, with a tooltip and a table of the same numbers.
 * mini leaves out the scale and the table, for a small spot. groups are { id, name, color }; what is the thing counted ("visits"); legend shows the color key; show writes a number (as dollars, say).
 */
export function chart(card, { title, sub = '', unit, cols, ticks, groups, what, legend = true, mini = false, show: fmt = plain }) {
  groups = groups.filter(g => cols.some(c => c.v[g.id]));
  card.replaceChildren(el('h2', {}, title), ...(sub ? [el('p', { class: 'sub' }, sub)] : []));
  if (!groups.length) { card.append(el('p', { class: 'msg' }, `No ${what} in this time yet.`)); return; }
  if (legend) card.append(el('div', { class: 'legend' }, ...groups.map(g => el('span', {}, el('i', { style: `background:${g.color}` }), g.name))));

  const totals = cols.map(c => groups.reduce((a, g) => a + (c.v[g.id] || 0), 0));
  const max = Math.max(...totals);
  const rough = max / 4, mag = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map(m => m * mag).find(s => s >= rough)), top = mini ? max : Math.ceil(max / step) * step;

  const plot = el('div', { class: 'plot' });
  card.append(plot);
  const W = plot.clientWidth || 640, H = mini ? 104 : 200, left = mini ? 0 : 14 + 7 * fmt(top).length, base = H - 24, head = 18;
  const y = v => base - v / top * (base - head), band = (W - left) / cols.length, w = Math.min(24, Math.max(3, band * .68));
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': title });
  if (mini) s.append(svg('line', { x1: 0, x2: W, y1: base, y2: base, stroke: 'var(--axis)' }));
  else for (let v = 0; v <= top; v += step) {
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
    const open = () => {
      tip.replaceChildren(el('div', {}, el('span', {}, c.full)), ...(parts.length ? parts.slice().reverse().map(q => el('div', {}, el('i', { style: `background:${q.color}` }), el('b', {}, fmt(c.v[q.id])), el('span', {}, q.name))) : [el('div', {}, el('b', {}, '0'), el('span', {}, what))]));
      if (parts.length > 1) tip.append(el('div', {}, el('i'), el('b', {}, fmt(totals[i])), el('span', {}, 'in total')));
      tip.hidden = false;
      const k = plot.clientWidth / W, tw = tip.offsetWidth, px = mid * k;
      tip.style.top = '0px';
      tip.style.left = Math.max(0, px + 14 + tw > plot.clientWidth ? px - tw - 14 : px + 14) + 'px';
    };
    const hide = () => { tip.hidden = true; };
    g.addEventListener('pointerenter', open); g.addEventListener('focus', open);
    g.addEventListener('pointerleave', hide); g.addEventListener('blur', hide);
    if (ticks.includes(i)) s.append(svg('text', { x: mid, y: H - 6, 'text-anchor': 'middle' }, c.label));
    s.append(g);
  });
  plot.append(s, tip);
  if (mini) return;

  const head2 = el('tr', {}, el('th', {}, unit), ...groups.map(g => el('th', {}, g.name)), el('th', {}, 'Total'));
  card.append(el('details', {}, el('summary', {}, 'Table'), el('div', { class: 'scroll' }, el('table', {}, head2,
    ...cols.map((c, i) => el('tr', {}, el('td', {}, c.full), ...groups.map(g => el('td', {}, fmt(c.v[g.id] || 0))), el('td', {}, fmt(totals[i]))))))));
}

/** A button that copies a link. It shows the link itself unless given a label. */
export function copyButton(link, label = link) {
  const b = el('button', { class: 'copy', type: 'button', title: 'Copy link' }, label);
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('https://' + link); b.textContent = 'Copied'; } catch { prompt('Copy this link', 'https://' + link); }
    setTimeout(() => { b.textContent = label; }, 1200);
  });
  return b;
}
