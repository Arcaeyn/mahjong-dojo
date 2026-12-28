// The dashboard's own charts: the flow from visit to payment, the week heatmap, meters and small trend lines.
import { el, svg, fmt, hourName } from './chart.js';
import { badge } from './logos.js';
import { power } from './power.js';

export const pct = r => r === null || r === undefined ? '–' : (r * 100).toFixed(r < .0995 ? 1 : 0) + '%';
export const usd = n => n === null || n === undefined ? '–' : (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(undefined, Math.abs(n) < 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });

/** One tooltip per plot. rows are [value, name, color]. */
export function tipFor(plot) {
  const tip = el('div', { class: 'tip', hidden: '' });
  plot.append(tip);
  return {
    show(x, y, title, rows) {
      tip.replaceChildren(el('div', {}, el('span', {}, title)), ...rows.map(([v, name, color]) => el('div', {}, ...(color ? [el('i', { style: `background:${color}` })] : []), el('b', {}, v), el('span', {}, name))));
      tip.hidden = false;
      tip.style.left = Math.max(0, x + 14 + tip.offsetWidth > plot.clientWidth ? x - tip.offsetWidth - 14 : x + 14) + 'px';
      tip.style.top = Math.max(0, y - tip.offsetHeight / 2) + 'px';
    },
    hide() { tip.hidden = true; },
  };
}

/**
 * People moving through the stages. Each channel comes in from its own logo on the left and leaves the screen on the right. What fades out is people leaving.
 * stages: [{ name, value, text, more: [nodes], rate, state }] (rate is the share that comes from the stage before), sources: [{ id, name, color, person, v: [per stage], sure: [per stage] }]. value null = not connected yet.
 * Parts that aren't sure (shared out, not counted per channel) are drawn fainter.
 * best is the id of the channel with the strongest ripples. power.js draws the light.
 */
export function flow(box, { stages, sources, best, onPick }) {
  const W = box.clientWidth || 700, small = W < 900, edge = small ? 16 : 32, head = small ? 112 : 144, gap = small ? 10 : 16, node = 6, dot = small ? 32 : 40, slot = dot + 8;
  const bx = small ? edge + dot / 2 : 156, first = small ? 60 : Math.round(Math.max(232, W * .18));
  const label = small ? Math.floor((W - edge - first - 3 * 8) / 4) : Math.round(Math.min(184, (W - edge - first - 3 * 72) / 4)); // room for the rates between the widgets
  const known = stages.filter(s => s.value !== null).length, list = sources.filter(s => s.v.slice(0, known).some(n => n > 0));
  const begins = list.map(q => q.v.findIndex(n => n > 0)), here = list.filter((_, j) => !begins[j]), late = list.length - here.length;
  const plotH = Math.max(small ? 224 : 344, here.length * (slot + gap)), floor = head + plotH, H = floor + 32 + late * slot;
  const x = i => Math.round(first + i * (W - edge - label - first) / (stages.length - 1));

  // One scale for the whole picture: the biggest that fits the logos' column and every stage.
  const thick = (n, k) => n > 0 ? Math.max(2.5, n * k) : 0, sum = a => a.reduce((x, y) => x + y, 0), spaces = n => gap * Math.max(0, n - 1);
  const fits = k => sum(here.map(q => Math.max(slot, thick(q.v[0], k)))) + spaces(here.length) <= plotH && stages.slice(0, known).every((_, i) => { const on = list.filter(q => q.v[i] > 0); return sum(on.map(q => thick(q.v[i], k))) + spaces(on.length) <= plotH; });
  let k = plotH / Math.max(1, ...list.flatMap(q => q.v));
  while (!fits(k) && k > 1e-6) k *= .97;
  const column = (tall) => { let y = head + (plotH - sum(tall) - spaces(tall.filter(Boolean).length)) / 2; return tall.map(h => { const o = { y, h }; if (h) y += h + gap; return o; }); };
  const at = stages.map((_, i) => column(list.map(q => i < known ? thick(q.v[i], k) : 0)));
  const doors = column(list.map((q, j) => begins[j] ? 0 : Math.max(slot, (thick(q.v[0], k) + slot) / 2)));

  const plot = el('div', { class: 'plot flow' + (small ? ' small' : ''), style: `height:${H}px` }), tip = tipFor(plot);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': 'From visit to payment' });
  const band = (x0, y0, h0, x1, y1, h1) => { const mid = (x0 + x1) / 2; return `M${x0} ${y0}C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}V${y1 + h1}C${mid} ${y1 + h1} ${mid} ${y0 + h0} ${x0} ${y0 + h0}Z`; };

  let waiting = 0, forward = () => {};
  const light = [];
  list.forEach((q, j) => {
    const g = svg('g', { class: 'ribbon' + (q.id === best ? ' best' : ''), tabindex: 0, role: 'button', 'aria-label': `${q.name}: ${stages.slice(0, known).map((st, i) => `${fmt(Math.round(q.v[i]))} ${st.name.toLowerCase()}`).join(', ')}` });
    const b0 = begins[j], start = at[b0][j], dx = b0 ? x(b0) - (small ? 40 : 88) : bx, dy = b0 ? floor + 8 + slot * waiting++ + dot / 2 : doors[j].y + doors[j].h / 2;
    const mouth = Math.min(start.h, dot * .75); // each wave grows out of its logo
    const parts = { stay: '', guess: '' }, put = (i, d) => { parts[q.sure?.[i] === false ? 'guess' : 'stay'] += d; };
    const lit = { id: q.id, color: q.color, best: q.id === best, x: dx, stops: [{ x: dx, y: dy - dot / 2, h: dot, round: dot / 2 }], segs: [] };
    const run = (i, x0, y0, h0, x1, y1, h1) => { put(i, band(x0, y0, h0, x1, y1, h1)); lit.segs.push({ x0, y0, h0, x1, y1, h1, sure: q.sure?.[i] !== false }); };
    light.push(lit);
    run(b0, dx, dy - mouth / 2, mouth, x(b0), start.y, start.h);
    const nodes = [];
    for (let i = b0; i < known; i++) {
      const a = at[i][j], b = at[i + 1]?.[j], x0 = x(i) + node;
      if (!a.h) continue;
      nodes.push(svg('rect', { x: x(i), y: a.y, width: node, height: a.h, rx: Math.min(3, a.h / 2), fill: q.color }));
      lit.stops.push({ x: x(i) + node / 2, y: a.y, h: a.h });
      if (i === stages.length - 1) run(i, x0, a.y, a.h, W, a.y, a.h);
      if (i + 1 >= known) continue;
      const stay = Math.min(a.h, b.h);
      if (b.h) run(i + 1, x0, a.y, stay, x(i + 1), b.y, b.h);
      if (a.h - stay > .5) lit.segs.push({ x0, y0: a.y + stay, h0: a.h - stay, x1: x0 + (x(i + 1) - x0) * .6, y1: a.y + stay, h1: a.h - stay, sure: true, leaves: true });
    }
    for (const [kind, d] of Object.entries(parts)) if (d) g.append(svg('path', { class: kind, fill: q.color, d }));
    g.append(...nodes, badge(q, dot, { x: dx - dot / 2, y: dy - dot / 2 }));
    if (!small) g.append(svg('text', { class: 'who', x: b0 ? dx - 32 : edge, y: b0 ? dy + 5 : dy - 3, 'text-anchor': b0 ? 'end' : 'start' }, q.name), ...(b0 ? [] : [svg('text', { x: edge, y: dy + 15 }, fmt(q.v[0]))]));
    const show = e => {
      const r = plot.getBoundingClientRect();
      tip.show(e.clientX ? e.clientX - r.left : W * .3, e.clientY ? e.clientY - r.top : H / 2, q.name, stages.slice(0, known).map((st, i) => [(q.sure?.[i] === false ? '~' : '') + fmt(Math.round(q.v[i])), st.name.toLowerCase(), q.color]));
    };
    g.addEventListener('pointermove', show); g.addEventListener('focus', show);
    for (const on of ['pointerenter', 'focus']) g.addEventListener(on, () => forward(q.id));
    for (const off of ['pointerleave', 'blur']) g.addEventListener(off, () => { tip.hide(); forward(null); });
    if (onPick) { g.addEventListener('click', () => onPick(q.id)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(q.id); } }); }
    s.append(g);
  });

  plot.prepend(s, ...stages.map((st, i) => el('div', { class: 'at' + (i < known ? '' : ' off'), style: `left:${x(i)}px;width:${label}px` }, el('span', {}, st.name), el('b', {}, st.text), ...(st.more || []))),
    ...stages.flatMap((st, i) => i && st.rate ? [el('div', { class: 'turn ' + (st.state || ''), title: `${stages[i - 1].name} → ${st.name}`, style: `left:${x(i - 1) + label}px;width:${x(i) - x(i - 1) - label}px` }, el('b', {}, st.rate))] : []));
  if (small) box.append(el('div', { class: 'legend' }, ...list.map(q => el('span', {}, el('i', { style: `background:${q.color}` }), q.name))));
  box.append(plot);
  forward = power(plot, { W, H, sources: light });
}

/** Visits by weekday and hour. grid[day][hour], Sunday first. */
export function heatmap(box, grid, what) {
  const max = Math.max(1, ...grid.flat()), plot = el('div', { class: 'plot heat', role: 'group' }), tip = tipFor(plot);
  const dayOf = (d, style) => new Date(2026, 1, 1 + d).toLocaleDateString([], { weekday: style }); // 1 Feb 2026 is a Sunday
  grid.forEach((row, d) => {
    plot.append(el('span', { class: 'lab' }, dayOf(d, 'short')));
    row.forEach((n, h) => {
      const c = el('i', { style: `--v:${n ? Math.round(12 + 88 * n / max) : 0}%`, 'aria-label': `${dayOf(d, 'long')} ${hourName(h)}: ${fmt(n)} ${what}`, role: 'img' });
      c.addEventListener('pointerenter', () => tip.show(c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2, `${dayOf(d, 'long')}, ${hourName(h)}`, [[fmt(n), what]]));
      c.addEventListener('pointerleave', tip.hide);
      plot.append(c);
    });
  });
  plot.append(el('span'), ...Array.from({ length: 24 }, (_, h) => el('span', { class: 'hour' }, h % 6 ? '' : hourName(h))));
  box.append(plot);
}

/** The small trend line under a headline number. */
export function spark(values) {
  const max = Math.max(...values, 1), W = 100, H = 26, X = i => 2 + i * (W - 4) / (values.length - 1), Y = v => H - 3 - v / max * (H - 6);
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  return svg('svg', { class: 'spark', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svg('path', { d: `${line}L${X(values.length - 1)} ${H}L${X(0)} ${H}Z`, fill: 'currentColor', opacity: .12 }), svg('path', { d: line, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }));
}

/** A bar for a rate, with a mark at the typical rate. */
export function meter(rate, bench, { max, tone = '' }) {
  const w = v => Math.min(100, v / max * 100) + '%';
  return el('div', { class: `meter ${tone}` }, el('i', { style: `width:${w(rate || 0)}` }), ...(bench ? [el('b', { style: `left:${w(bench)}` })] : []));
}
