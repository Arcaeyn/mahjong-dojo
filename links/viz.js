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
 * best is the id of the channel with the strongest ripples. power.js draws the light. onRate(button) runs when a rate is pressed, and its data-open says which.
 */
export function flow(box, { stages, sources, best, onPick, onRate }) {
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

  const rate = (i, st) => { const b = el('button', { type: 'button', 'data-open': i - 1, 'aria-expanded': 'false', 'aria-label': `${stages[i - 1].name} to ${st.name}: ${st.rate}. Show details` }, st.rate); b.addEventListener('click', () => onRate(b)); return b; };
  plot.prepend(s, ...stages.map((st, i) => el('div', { class: 'at' + (i < known ? '' : ' off'), style: `left:${x(i)}px;width:${label}px` }, el('span', {}, st.name), el('b', {}, st.text), ...(st.more || []))),
    ...stages.flatMap((st, i) => i && st.rate ? [el('div', { class: 'turn ' + (st.state || ''), title: `${stages[i - 1].name} → ${st.name}`, style: `left:${x(i - 1) + label}px;width:${x(i) - x(i - 1) - label}px` }, rate(i, st))] : []));
  if (small) box.append(el('div', { class: 'legend' }, ...list.map(q => el('span', {}, el('i', { style: `background:${q.color}` }), q.name))));
  box.append(plot);
  forward = power(plot, { W, H, sources: light });
}

/**
 * Where the money goes, in the same light: what people paid, what's left after Apple, and who gets it.
 * before and after are { name, text }, ends are { id, name, text, color, n } from top to bottom. The one called "fee" leaves first.
 */
export function moneyFlow(box, { before, after, ends }) {
  const plot = el('div', { class: 'plot flow money' });
  box.append(plot);
  const W = plot.clientWidth || 560, H = 204, top = 76, room = H - top, label = W < 420 ? 100 : 124, x2 = Math.round(W * .44), x3 = W - label - 12, node = 4;
  const k = 60 / ends.reduce((a, e) => a + e.n, 0), h = ends.map(e => Math.max(2.5, e.n * k)), all = h.reduce((a, n) => a + n, 0), mid = top + room / 2;
  plot.style.height = `${H}px`;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': [before, after, ...ends].map(e => `${e.name}: ${e.text}`).join(', ') });
  const kept = ends.reduce((a, e, i) => a + (e.id === 'fee' ? 0 : h[i]), 0);
  let y0 = mid - all / 2, y1 = mid - 8 - kept / 2;
  const light = ends.map((e, i) => {
    const row = top + room * (i + .5) / ends.length, a = y0, fee = e.id === 'fee', b = fee ? mid + kept / 2 + 8 : y1;
    y0 += h[i]; if (!fee) y1 += h[i];
    const seg = (xa, ya, xb, yb) => ({ x0: xa, y0: ya, h0: h[i], x1: xb, y1: yb, h1: h[i], sure: true });
    s.append(svg('rect', { x: 0, y: a, width: node, height: h[i], fill: e.color }), ...(fee ? [] : [svg('rect', { x: x2, y: b, width: node, height: h[i], fill: e.color })]), svg('rect', { x: x3, y: row - h[i] / 2, width: node, height: h[i], rx: 2, fill: e.color }));
    return { id: e.id, color: e.color, best: i === 0, x: 0, segs: [seg(node, a, x2, b), seg(x2 + (fee ? 0 : node), b, x3, row - h[i] / 2)], stops: [{ x: x3 + 2, y: row - h[i] / 2, h: h[i] }, ...(i ? [] : [{ x: 2, y: mid - all / 2, h: all }, { x: x2 + 2, y: mid - 8 - kept / 2, h: kept }])] };
  });
  const say = (e, x, y, kind) => el('div', { class: 'leg ' + kind, style: `left:${x}px;top:${y}px`, ...(e.title ? { title: e.title } : {}) }, el('span', {}, e.name), el('b', {}, e.text));
  plot.append(s, say(before, 0, 0, 'main'), say(after, x2, 0, 'main'), ...ends.map((e, i) => say(e, x3 + 14, top + room * (i + .5) / ends.length - 20, 'end')));
  power(plot, { W, H, sources: light, wave: 18 });
}

/**
 * From picking a plan to paying: one bar on the left, a row for each way in, and what came of it on the right. Nothing crosses when the
 * way in that splits up (the trial) is last. start is { name, text }, paths are { id, name, short, text, title, color, parts: [{ to, n }] }, ends are { id, name, text, title }.
 */
export function planFlow(box, { start, paths, ends }) {
  const plot = el('div', { class: 'plot flow plans' });
  box.append(plot);
  const W = plot.clientWidth || 900, small = W < 640, label = small ? 76 : 148, head = 44, gap = small ? 14 : 18, node = 4, x1 = Math.round((W - label) / 2), x2 = W - label;
  const k = (small ? 90 : 120) / Math.max(1, paths.reduce((a, p) => a + p.parts.reduce((b, q) => b + q.n, 0), 0)), tall = n => n > 0 ? Math.max(2.5, n * k) : 0;
  const strands = paths.flatMap(p => p.parts.filter(q => q.n > 0).map(q => ({ id: `${p.id}-${q.to}`, from: p.id, to: q.to, color: q.color || p.color, faint: q.faint, h: tall(q.n) })));
  const thick = test => strands.filter(test).reduce((a, s) => a + s.h, 0);
  const stack = list => list.reduce((a, r) => a + head + Math.max(4, r.h) + gap, -gap);
  const rows = paths.map(p => ({ ...p, h: thick(s => s.from === p.id) })), outs = ends.map(e => ({ ...e, h: thick(s => s.to === e.id) })), all = thick(() => true);
  const H = Math.max(stack(rows), stack(outs), head + all) + 8;
  const place = list => { let y = (H - 8 - stack(list)) / 2; for (const r of list) { r.y = y + head; r.fill = r.y; y += head + Math.max(4, r.h) + gap; } };
  place(rows); place(outs);
  const first = (H - 8 - head - all) / 2 + head;
  plot.style.height = `${H}px`;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': [start, ...paths, ...ends].map(e => `${e.name}: ${e.text}`).join(', ') });
  const bar = (x, y, h, fill) => s.append(svg('rect', { x, y, width: node, height: h, rx: Math.min(2, h / 2), fill }));
  let y0 = first;
  const light = strands.map((t, i) => {
    const row = rows.find(r => r.id === t.from), out = outs.find(o => o.id === t.to), a = y0, b = row.fill, c = out.fill;
    y0 += t.h; row.fill += t.h; out.fill += t.h;
    bar(0, a, t.h, t.color); bar(x1, b, t.h, t.color); bar(x2, c, t.h, t.color);
    const seg = (xa, ya, xb, yb) => ({ x0: xa, y0: ya, h0: t.h, x1: xb, y1: yb, h1: t.h, sure: !t.faint });
    // Level under each label, so the light never runs through the words.
    return { id: t.id, color: t.color, best: i === 0, x: 0, segs: [seg(node, a, label, a), seg(label, a, x1, b), seg(x1 + node, b, x1 + label, b), seg(x1 + label, b, x2, c), seg(x2 + node, c, W, c)], stops: [{ x: x1 + 2, y: b, h: t.h }, { x: x2 + 2, y: c, h: t.h }] };
  });
  for (const r of [...rows, ...outs]) if (!r.h) bar(rows.includes(r) ? x1 : x2, r.y, 4, 'var(--axis)');
  const say = (e, x, y) => el('div', { class: 'leg end' + (e.text === '0' ? ' none' : ''), style: `left:${x}px;top:${y - head}px`, ...(e.title ? { title: e.title } : {}) }, el('span', {}, small && e.short || e.name), el('b', {}, e.text, ...(e.share && !small ? [el('small', {}, e.share)] : [])));
  plot.append(s, say(start, 0, first), ...rows.map(r => say(r, x1, r.y)), ...outs.map(o => say(o, x2, o.y)));
  if (light.length) power(plot, { W, H, sources: light, wave: 14 });
}

/** One month of days, darker to brighter by money, from the month's worst day to its best. days is { 1: 12.5, ... }, last is the last day that has happened. */
export function monthMap(box, { year, month, days, last }) {
  const first = new Date(year, month, 1).getDay(), count = new Date(year, month + 1, 0).getDate(), sold = Object.values(days).filter(n => n > 0), max = Math.max(1, ...sold), low = sold.length > 3 ? Math.min(...sold) * .9 : 0;
  const plot = el('div', { class: 'plot month' }), tip = tipFor(plot);
  for (let d = 0; d < 7; d++) plot.append(el('span', {}, new Date(2026, 1, 1 + d).toLocaleDateString([], { weekday: 'narrow' }))); // 1 Feb 2026 is a Sunday
  for (let d = 1; d <= count; d++) {
    const n = Math.max(0, days[d] || 0), v = n ? (n - low) / (max - low) : 0, name = new Date(year, month, d).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
    const c = el('i', { class: d > last ? 'later' : v > .6 ? 'hot' : '', style: `--v:${n ? Math.round(12 + 88 * Math.max(0, v)) : 0}%${d === 1 ? `;grid-column:${first + 1}` : ''}`, role: 'img', 'aria-label': `${name}: ${usd(n)}` }, String(d));
    if (d <= last) { c.addEventListener('pointerenter', () => tip.show(c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2, name, [[usd(n), 'after Apple’s fee']])); c.addEventListener('pointerleave', tip.hide); }
    plot.append(c);
  }
  box.append(plot);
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
