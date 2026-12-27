// The dashboard's own charts: the flow from visit to payment, the week heatmap, meters and small trend lines.
import { el, svg, fmt, hourName } from './chart.js';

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
 * People moving through the stages, one ribbon per source. What fades out is people leaving.
 * stages: [{ name, value }], sources: [{ id, name, color, v: [per stage] }]. value null = not connected yet.
 */
export function flow(box, { stages, sources, onPick }) {
  const W = box.clientWidth || 700, small = W < 560, H = small ? 300 : 372, head = 58, foot = 26, node = small ? 8 : 12;
  const known = stages.filter(s => s.value !== null).length, plotH = H - head - foot, gap = 5;
  const list = sources.filter(s => s.v.slice(0, known).some(n => n > 0));
  const plot = el('div', { class: 'plot flow' }), tip = tipFor(plot);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': 'From visit to payment' });
  const defs = svg('defs'); s.append(defs);
  const x = i => i * (W - (small ? 46 : 84)) / (stages.length - 1);
  const tallest = Math.max(1, ...stages.slice(0, known).map((_, i) => list.reduce((a, q) => a + q.v[i], 0)));
  const k = (plotH - gap * Math.max(0, list.length - 1)) / tallest, thick = n => n > 0 ? Math.max(2.5, n * k) : 0;

  // Where each source sits in each column.
  const at = stages.map((_, i) => { const tall = list.reduce((a, q) => a + (i < known && q.v[i] > 0 ? thick(q.v[i]) + gap : 0), -gap); let y = head + Math.max(0, (plotH - tall) / 2); return list.map(q => { const h = i < known ? thick(q.v[i]) : 0, o = { y, h }; if (h) y += h + gap; return o; }); });

  list.forEach((q, j) => {
    const g = svg('g', { class: 'ribbon', tabindex: 0, role: 'button', 'aria-label': `${q.name}: ${stages.slice(0, known).map((st, i) => `${fmt(Math.round(q.v[i]))} ${st.name.toLowerCase()}`).join(', ')}` });
    const fade = svg('linearGradient', { id: `fade-${j}` }, svg('stop', { offset: 0, 'stop-color': q.color, 'stop-opacity': .3 }), svg('stop', { offset: 1, 'stop-color': q.color, 'stop-opacity': 0 }));
    defs.append(fade);
    for (let i = 0; i < known; i++) {
      const a = at[i][j], b = at[i + 1]?.[j];
      if (!a.h) continue;
      if (i + 1 < known) {
        const x0 = x(i) + node, x1 = x(i + 1), mid = (x0 + x1) / 2, stay = Math.min(a.h, b.h);
        if (b.h) g.append(svg('path', { class: 'stay', fill: q.color, d: `M${x0} ${a.y}C${mid} ${a.y} ${mid} ${b.y} ${x1} ${b.y}V${b.y + b.h}C${mid} ${b.y + b.h} ${mid} ${a.y + stay} ${x0} ${a.y + stay}Z` }));
        if (a.h - stay > .5) g.append(svg('rect', { x: x0, y: a.y + stay, width: (x1 - x0) * .42, height: a.h - stay, fill: `url(#fade-${j})` }));
      }
      g.append(svg('rect', { x: x(i), y: a.y, width: node, height: a.h, rx: Math.min(3, a.h / 2), fill: q.color }));
    }
    const show = e => {
      const r = plot.getBoundingClientRect();
      tip.show(e.clientX ? e.clientX - r.left : W * .3, e.clientY ? e.clientY - r.top : H / 2, q.name, stages.slice(0, known).map((st, i) => [fmt(Math.round(q.v[i])), st.name.toLowerCase() + (i && q.v[i - 1] > 0 && q.v[i] <= q.v[i - 1] ? ` (${pct(q.v[i] / q.v[i - 1])})` : ''), q.color]));
    };
    g.addEventListener('pointermove', show); g.addEventListener('focus', show);
    g.addEventListener('pointerleave', tip.hide); g.addEventListener('blur', tip.hide);
    if (onPick) { g.addEventListener('click', () => onPick(q.id)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(q.id); } }); }
    s.append(g);
  });

  stages.forEach((st, i) => {
    const off = i >= known;
    s.append(svg('text', { x: x(i), y: 13 }, st.name), svg('text', { x: x(i), y: 39, class: 'big' + (off ? ' off' : '') }, off ? '–' : fmt(st.value)));
    if (off) s.append(svg('rect', { x: x(i), y: head + plotH * (.32 + .05 * (i - known)), width: node, height: plotH * (.36 - .1 * (i - known)), rx: 3, class: 'ghost' }));
    if (i && !off && st.lost > 0) {
      const mid = (x(i - 1) + node + x(i)) / 2;
      s.append(svg('text', { x: mid, y: H - 6, 'text-anchor': 'middle' }, small ? `−${fmt(st.lost)}` : `${fmt(st.lost)} left`));
    }
  });
  plot.prepend(s);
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
    svg('path', { d: `${line}L${X(values.length - 1)} ${H}L${X(0)} ${H}Z`, fill: 'var(--s1)', opacity: .1 }), svg('path', { d: line, fill: 'none', stroke: 'var(--s1)', 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }));
}

/** A bar for a rate, with a mark at the typical rate. */
export function meter(rate, bench, { max, tone = '' }) {
  const w = v => Math.min(100, v / max * 100) + '%';
  return el('div', { class: `meter ${tone}` }, el('i', { style: `width:${w(rate || 0)}` }), ...(bench ? [el('b', { style: `left:${w(bench)}` })] : []));
}
