// Tile sets: cute color schemes for every tile in the app (port of TileSets.swift + TileThemes.swift).
// Each set keeps strong contrast on the face, gets its own pattern on the back, and swaps the Dots,
// 1 Bam, Flower and Joker for its own motif. Everything is drawn in the 60x80 tile design space.

export const CLASSIC = 'classic', GIFT = 'sakura', CHRISTMAS = 'holly';
const STORE = 'mj.tileSet';

const S = (id, name, blurb, unlock, giftNote, face, sym, back, motif) => ({
  id, name, blurb, unlock, giftNote,
  faceTop: face[0], faceBottom: face[1], faceEdge: face[2], side: face[3], depth: face[4],
  ink: sym[0], red: sym[1], green: sym[2], blue: sym[3], label: sym[4],
  backTop: back[0], backBottom: back[1], backLine: back[2], motif,
});

export const TILE_SETS = [
  S('classic', 'Classic Jade', "The dojo's own: ivory and jade.", null, null,
    ['#FFFDF6', '#FDF8EC', '#EFE5CF', '#D9CDB2', '#127A60'], ['#1D2A44', '#C8372D', '#17845A', '#2357A6', '#8A8170'], ['#26A07F', '#1A8268', '#5CC3A5'], 'none'),
  S('sakura', 'Sakura', 'Blush pink with cherry blossoms on the back.', null, 'Welcome gift',
    ['#FFF8FA', '#FFEDF2', '#F7D3DE', '#F0C9D5', '#E07A9B'], ['#4A2440', '#D62F63', '#2F8F66', '#4E5FC2', '#B07D90'], ['#F7A8C0', '#E57D9F', '#FFD6E2'], 'blossom'),
  S('macaron', 'Mint Macaron', 'Pistachio cream with polka-dot backs.', 125, null,
    ['#F9FFFB', '#EAF8F0', '#CDEBDC', '#C5E6D6', '#5DBE9E'], ['#1F3A33', '#DB4A5F', '#1C8064', '#3471BA', '#6E9688'], ['#9BE0C6', '#6CC6A7', '#D8F5EA'], 'dot'),
  S('lavender', 'Lavender Dream', 'Soft lilac with little stars.', 350, null,
    ['#FBF9FF', '#F1ECFF', '#DDD3F6', '#D6CBF0', '#8F74D4'], ['#33255E', '#D23C70', '#24826A', '#5846C4', '#8C7FB3'], ['#B9A5F0', '#8E74D6', '#E6DDFF'], 'star'),
  S('honey', 'Honey Bee', 'Buttery yellow with tiny hearts.', 575, null,
    ['#FFFDF2', '#FFF4D2', '#F4E1A6', '#EED69A', '#E0A22E'], ['#3F2C10', '#CF3F2A', '#3F8C36', '#2A62A6', '#A88B4E'], ['#FFD36B', '#F0AE33', '#FFEBB0'], 'heart'),
  S('moonlight', 'Moonlight', 'Pearl faces, midnight backs and golden moons.', 850, null,
    ['#FCFDFF', '#EEF2FA', '#D5DDEE', '#C9D2E6', '#2B3A6E'], ['#1B2347', '#C73552', '#1F7F66', '#2F4FB0', '#7C86A6'], ['#3E4F8C', '#26335F', '#F3D27A'], 'moon'),
  S('holly', 'Holly Jolly', 'Ornaments, a little tree and snowflake backs.', null, '12 Days of Christmas',
    ['#FFFDF7', '#FBF5E8', '#EADFC8', '#E4D6BA', '#B3262E'], ['#1F2A3A', '#C8202F', '#1E7A4C', '#245E9E', '#9A8A6E'], ['#D8343C', '#A61E28', '#FFFFFF'], 'snowflake'),
];

export const setNamed = id => TILE_SETS.find(s => s.id === id) || TILE_SETS[0];
export const EARNED_SETS = TILE_SETS.filter(s => s.unlock != null).sort((a, b) => a.unlock - b.unlock);
/** The next set you'd earn with points, if any are left. */
export const nextSet = (rating, owned) =>
  EARNED_SETS.find(s => !owned.has(s.id) && s.unlock > rating) || EARNED_SETS.find(s => !owned.has(s.id)) || null;

let active = setNamed(localStorage.getItem(STORE));
export const activeSet = () => active;
export function setActive(id) { active = setNamed(id); localStorage.setItem(STORE, active.id); }

// ---------- shared gradients (one hidden svg, so tiles never depend on another tile being visible) ----------
export function installTileDefs() {
  if (typeof document === 'undefined' || document.getElementById('tile-defs')) return;
  const el = document.createElement('div');
  el.id = 'tile-defs';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  el.innerHTML = '<svg width="0" height="0"><defs>' + TILE_SETS.map(s =>
    `<linearGradient id="tb-${s.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.backTop}"/><stop offset="1" stop-color="${s.backBottom}"/></linearGradient>` +
    `<linearGradient id="tf-${s.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.faceTop}"/><stop offset="1" stop-color="${s.faceBottom}"/></linearGradient>`).join('') +
    '<clipPath id="tile-bee"><ellipse cx="30" cy="44" rx="15" ry="18"/></clipPath></defs></svg>';
  document.body.prepend(el);
}

// ---------- shapes ----------
const n = v => +v.toFixed(2);
const circ = (x, y, r, f, o) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}/>`;
const ell = (x, y, rx, ry, f, o) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}/>`;
const path = (d, f, o) => `<path d="${d}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}/>`;
const line = (d, c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}" ${extra}/>`;
const rrect = (x, y, w, hh, r, f) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(hh)}" rx="${n(r)}" fill="${f}"/>`;
const at = (x, y, rad, body) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rad * 180 / Math.PI)})">${body}</g>`;
const ROUND = 'stroke-linecap="round"';

export function starPath(x, y, r, points = 5, inner = 0.45) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = i * Math.PI / points - Math.PI / 2, rr = i % 2 === 0 ? r : r * inner;
    d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * rr)} ${n(y + Math.sin(a) * rr)}`;
  }
  return d + 'Z';
}
export const heartPath = (x, y, r) =>
  `M${n(x)} ${n(y + r * .9)}C${n(x - r * 1.4)} ${n(y)} ${n(x - r * .6)} ${n(y - r * 1.2)} ${n(x)} ${n(y - r * .35)}C${n(x + r * .6)} ${n(y - r * 1.2)} ${n(x + r * 1.4)} ${n(y)} ${n(x)} ${n(y + r * .9)}Z`;
function hexPath(x, y, r) {
  let d = '';
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`; }
  return d + 'Z';
}
/** Circle (x,y,r) with circle (bx,by,br) bitten out of it. */
function crescent(x, y, r, bx, by, br) {
  const dx = bx - x, dy = by - y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  const a = (r * r - br * br + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, r * r - a * a));
  const mx = x + ux * a, my = y + uy * a;
  const p1 = [mx - uy * hh, my + ux * hh], p2 = [mx + uy * hh, my - ux * hh];
  return `M${n(p1[0])} ${n(p1[1])}A${n(r)} ${n(r)} 0 ${a > 0 ? 1 : 0} 1 ${n(p2[0])} ${n(p2[1])}A${n(br)} ${n(br)} 0 ${d - a < 0 ? 1 : 0} 0 ${n(p1[0])} ${n(p1[1])}Z`;
}
function blossom(x, y, r, petal, center, notch = null) {
  let s = '', dots = '';
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * 2 * Math.PI - Math.PI / 2;
    s += circ(x + Math.cos(a) * r * .52, y + Math.sin(a) * r * .52, r * .5, petal);
    if (notch) dots += circ(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .14, notch);
  }
  return s + dots + circ(x, y, r * .3, center);
}

// ---------- backs ----------
export function backMotif(set) {
  const c = set.backLine;
  const bl = (x, y, r) => {
    let s = '';
    for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * Math.PI - Math.PI / 2; s += circ(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .45, c); }
    return s + circ(x, y, r * .3, '#F6C744');
  };
  const st = (x, y, r) => path(starPath(x, y, r), c);
  switch (set.motif) {
    case 'blossom': return bl(30, 37, 11) + bl(15, 16, 5) + bl(46, 58, 5) + bl(46, 16, 3.5) + bl(14, 58, 3.5);
    case 'dot': {
      let s = '';
      [13, 25, 37, 49, 61].forEach((y, i) => { for (let x = i % 2 === 0 ? 15 : 21; x <= 46; x += 12) s += circ(x, y, 2.6, c); });
      return s;
    }
    case 'star': return st(30, 37, 10) + st(15, 17, 4.5) + st(45, 57, 4.5) + st(46, 18, 3) + st(14, 57, 3);
    case 'heart': return path(heartPath(30, 38, 10), c) + path(heartPath(15, 17, 4.2), c) + path(heartPath(45, 58, 4.2), c);
    case 'snowflake': {
      const flake = (x, y, r) => {
        let d = '';
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * 2 * Math.PI, bx = x + Math.cos(a) * r * .6, by = y + Math.sin(a) * r * .6;
          d += `M${n(x)} ${n(y)}L${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`;
          for (const q of [-.6, .6]) d += `M${n(bx)} ${n(by)}L${n(bx + Math.cos(a + q) * r * .32)} ${n(by + Math.sin(a + q) * r * .32)}`;
        }
        return line(d, c, Math.max(1, r * .14), ROUND);
      };
      return flake(30, 37, 12) + flake(15, 16, 5) + flake(46, 58, 5) + flake(46, 16, 3.5) + flake(14, 58, 3.5);
    }
    case 'moon': return path(crescent(30, 36, 11, 30 + 11 * .55, 36 - 11 * .15, 11), c) + st(46, 16, 3.5) + st(15, 58, 3.5) + st(44, 58, 2.5) + st(16, 17, 2.5);
    default: return '';
  }
}

// ---------- themed faces (null = keep the classic art) ----------
export function themeDot(x, y, r, col, set) {
  const ivory = set.faceBottom;
  switch (set.id) {
    case 'sakura': return blossom(x, y, r * 1.02, col, '#F6C744');
    case 'macaron':
      return ell(x, y - r * .42, r * .95, r * .55, col) + ell(x, y + r * .42, r * .95, r * .55, col) +
        rrect(x - r * .9, y - r * .17, r * 1.8, r * .34, r * .17, '#FFF4E0') + ell(x - r * .35, y - r * .6, r * .28, r * .13, '#fff', .45);
    case 'lavender':
      return `<circle cx="${x}" cy="${y}" r="${n(r * .86)}" fill="none" stroke="${col}" stroke-width="${n(r * .26)}"/>` + path(starPath(x, y, r * .62, 4, .32), col);
    case 'honey': return path(hexPath(x, y, r * 1.02), col) + path(hexPath(x, y, r * .66), ivory) + path(hexPath(x, y, r * .38), col);
    case 'holly':
      return circ(x, y + r * .1, r * .9, col) + rrect(x - r * .28, y - r * .98, r * .56, r * .3, r * .08, '#E5B23A') +
        `<circle cx="${x}" cy="${n(y - r * 1.06)}" r="${n(r * .14)}" fill="none" stroke="#E5B23A" stroke-width="${n(Math.max(.8, r * .09))}"/>` +
        ell(x - r * .32, y - r * .18, r * .2, r * .3, '#fff', .5);
    case 'moonlight':
      return circ(x, y, r, col) + circ(x, y, r * .76, ivory) + path(crescent(x, y, r * .58, x + r * .3, y - r * .2, r * .5), col);
    default: return null;
  }
}

export function themeOneBam(set) {
  switch (set.id) {
    case 'sakura':
      return line('M12 64Q22 30 48 14', '#7A4B3A', 3.2, ROUND) + line('M21 40Q32 36 44 44', '#7A4B3A', 2.2, ROUND) +
        at(30, 26, -.6, ell(0, 0, 6, 2.6, set.green)) + at(36, 52, .5, ell(0, 0, 6, 2.6, set.green)) +
        blossom(46, 16, 9, '#DC4E7A', '#F6C744', set.faceBottom) + blossom(44, 44, 7.5, '#F48FB1', '#F6C744', set.faceBottom) + blossom(20, 30, 6.5, '#F8B4C9', '#F6C744', set.faceBottom);
    case 'macaron':
      return path('M14 44H46L41 66H19Z', set.green) +
        [20, 25, 30, 35, 40].map(x => line(`M${x} 45L${x + (x < 30 ? 1 : x > 30 ? -1 : 0)} 65`, 'rgba(255,255,255,.5)', 1.4)).join('') +
        [[19, 40, 8], [41, 40, 8], [30, 38, 10], [24, 30, 8], [36, 30, 8], [30, 23, 7]].map(([a, b, r]) => circ(a, b, r, '#F7A8C0')).join('') +
        ell(26, 26, 4, 2, '#fff', .5) + line('M30 14Q31 8 36 6', set.green, 1.6) + circ(30, 15, 4.6, set.red) + circ(28.5, 13.5, 1.3, '#fff', .7);
    case 'lavender':
      return [-1, 1].map(s => at(30 + s * 11, 28, s * .35, ell(0, 0, 11, 14, set.blue) + ell(0, 1, 5.5, 7, '#C9B8F5')) +
          at(30 + s * 9, 50, -s * .4, ell(0, 0, 8, 10, '#D95985') + circ(0, 1, 3, set.faceBottom))).join('') +
        rrect(28, 22, 4, 36, 2, set.ink) + circ(30, 19, 3.6, set.ink) +
        [-1, 1].map(s => line(`M30 17Q${30 + s * 2} 8 ${30 + s * 9} 6`, set.ink, 1.3) + circ(30 + s * 9, 6, 1.6, set.ink)).join('');
    case 'honey':
      return [[22, -.5], [38, .5]].map(([x, a]) => at(x, 24, a, '<ellipse rx="8" ry="12" fill="#D8EEF8" stroke="#9CC7DC" stroke-width="1.2"/>')).join('') +
        ell(30, 44, 15, 18, '#F6C230') + `<g clip-path="url(#tile-bee)"><rect x="10" y="38" width="40" height="5" fill="${set.ink}"/><rect x="10" y="49" width="40" height="5" fill="${set.ink}"/></g>` +
        path('M27 61L30 68L33 61Z', set.ink) + circ(30, 27, 8, set.ink) + circ(27, 26, 1.8, '#fff') + circ(33, 26, 1.8, '#fff') + circ(25.5, 30, 1.6, set.red, .6) + circ(34.5, 30, 1.6, set.red, .6);
    case 'holly':
      return '<rect x="26.5" y="58" width="7" height="9" fill="#7A4B2A"/>' +
        [[0, 18, 12], [1, 28, 17], [2, 38, 22]].map(([k, top, w]) => path(`M30 ${top}L${30 + w} ${top + 22}H${30 - w}Z`, k % 2 === 0 ? set.green : '#2A9461')).join('') +
        line('M17 46Q30 56 43 50', '#E5B23A', 1.6) +
        [[24, 36, set.red], [36, 42, set.blue], [22, 54, set.blue], [39, 56, set.red], [31, 28, '#E5B23A']].map(([a, b, c]) => circ(a, b, 2.4, c)).join('') +
        path(starPath(30, 14, 6.5), '#F3C744');
    case 'moonlight':
      return ell(30, 44, 17, 21, set.depth) + ell(30, 50, 10, 13, '#E9DDBF') +
        [0, 1, 2].map(k => { const y = 44 + k * 6; return line(`M25 ${y}L27.5 ${y + 2.5}L30 ${y}L32.5 ${y + 2.5}L35 ${y}`, set.depth, 1, 'opacity=".5"'); }).join('') +
        [-1, 1].map(s => path(`M${30 + s * 8} 26L${30 + s * 15} 16V30Z`, set.depth) + circ(30 + s * 7, 33, 7, '#fff') + circ(30 + s * 7, 33, 3.6, '#F3C744') + circ(30 + s * 7, 33, 2, set.ink)).join('') +
        path('M27.5 38H32.5L30 43Z', '#F3B23C') + path(starPath(48, 12, 3.4), '#F3C744');
    default: return null;
  }
}

export function themeFlower(set) {
  switch (set.id) {
    case 'sakura': {
      let s = blossom(30, 36, 21, '#F48FB1', '#FFF1C2', set.faceBottom);
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * 2 * Math.PI - Math.PI / 2 + Math.PI / 5, x = 30 + Math.cos(a) * 9, y = 36 + Math.sin(a) * 9;
        s += line(`M30 36L${n(x)} ${n(y)}`, set.red, 1.2) + circ(x, y, 1.8, '#E5A92C');
      }
      return s;
    }
    case 'macaron':
      return line('M30 40V68', set.green, 2.6) +
        [-1, 1].map(s => path(`M30 66Q${30 + s * 16} 62 ${30 + s * 15} 44Q${30 + s * 4} 50 30 58Z`, set.green)).join('') +
        path('M18 18L24 26L30 14L36 26L42 18Q44 42 30 44Q16 42 18 18Z', set.red) + ell(25, 30, 2.5, 6, '#fff', .35);
    case 'lavender':
      return [[22, -.18], [30, 0], [38, .18]].map(([x, t]) => at(x, 66, t, line('M0 0V-48', set.green, 1.8) + [0, 1, 2, 3, 4, 5, 6].map(k => {
        const y = -28 - k * 4, a = k % 2 === 0 ? set.blue : '#9B84E0', b = k % 2 === 0 ? '#9B84E0' : set.blue;
        return ell(-2.4, y, 2.4, 3, a) + ell(2.4, y - 2, 2.4, 3, b);
      }).join(''))).join('') + line('M22 50Q30 56 38 50', set.red, 2.4);
    case 'honey': {
      let petals = '';
      for (let k = 0; k < 14; k++) petals += at(30, 32, k / 14 * 2 * Math.PI, ell(0, -14, 3.6, 7.5, k % 2 === 0 ? '#F6C230' : '#F0A92A'));
      return line('M30 50V70', set.green, 2.6) + path('M30 64Q42 66 44 56Q36 56 30 64Z', set.green) + petals + circ(30, 32, 9, '#7A4B22') +
        [[-3, -3], [3, -3], [0, 0], [-3, 3], [3, 3]].map(([a, b]) => circ(30 + a, 32 + b, 1.1, '#4A2C10')).join('');
    }
    case 'holly': {
      let s = '';
      for (let k = 0; k < 8; k++) s += at(30, 34, k / 8 * 2 * Math.PI, path('M0 0Q-8 -10 0 -22Q8 -10 0 0Z', k % 2 === 0 ? set.red : '#E04A55') + line('M0 -3V-18', 'rgba(0,0,0,.12)', .8));
      return s + [[-2.5, -2], [2.5, -2], [0, 2.5], [-3, 2], [3, 2]].map(([a, b]) => circ(30 + a, 34 + b, 1.7, '#F3C744')).join('') +
        [-1, 1].map(q => at(30 + q * 11, 62, q * .5, ell(0, 0, 9, 4, set.green))).join('') + circ(28, 60, 2.6, set.red) + circ(32, 60, 2.6, set.red);
    }
    case 'moonlight':
      return path(crescent(28, 38, 20, 37, 31, 17), '#F3C744') + path(starPath(42, 50, 5.5), '#F3C744') + path(starPath(46, 22, 4), set.blue) + path(starPath(36, 62, 3), set.blue) + circ(18, 16, 1.6, set.blue);
    default: return null;
  }
}

export function themeJoker(set) {
  switch (set.id) {
    case 'sakura': return path(heartPath(30, 27, 15), set.red) + ell(24, 21, 3.5, 2.2, '#fff', .45);
    case 'macaron': return rrect(14, 12, 32, 13, 6.5, '#F7A8C0') + rrect(16, 24, 28, 5, 2.5, '#FFF4E0') + rrect(14, 28, 32, 13, 6.5, '#F7A8C0') + ell(21, 16, 3.5, 1.6, '#fff', .5);
    case 'lavender': return path(starPath(30, 27, 17, 4, .3), set.blue) + path(starPath(44, 13, 5, 4, .3), set.red) + path(starPath(16, 38, 4, 4, .3), set.red);
    case 'honey':
      return rrect(16, 16, 28, 26, 10, '#F0AE33') + rrect(18, 10, 24, 7, 3, set.red) + path('M20 17H40V21Q37 24 34 22Q31 30 28 27Q24 20 20 21Z', '#FFD36B') + ell(22, 32, 2, 5, '#fff', .35);
    case 'holly': {
      const cane = 'M34 44V18A7 7 0 0 0 20 18';
      return line(cane, set.red, 6, ROUND) + line(cane, '#fff', 6, 'stroke-dasharray="3 4"') + ell(40, 32, 6, 3, set.green) + ell(44, 28, 6, 3, set.green) + circ(40, 28, 2.2, set.red);
    }
    case 'moonlight':
      return [[0, 2.4], [1, 1.6], [2, 1]].map(([k, w]) => line(`M10 ${40 - k * 4}L26 ${30 - k * 4}`, '#F3C744', w, ROUND + ' opacity=".75"')).join('') + path(starPath(34, 24, 14), '#F3C744');
    default: return null;
  }
}
