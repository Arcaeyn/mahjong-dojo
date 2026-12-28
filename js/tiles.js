// Tile model + SVG art.
// Types 0-33: 0-8 man (characters), 9-17 pin (dots), 18-26 sou (bamboo),
// 27-30 winds E S W N, 31-33 dragons white green red, 34 Flower, 35 Joker (American).

import { activeSet, setNamed, setActive, installTileDefs, backMotif, themeDot, themeOneBam, themeFlower, themeJoker } from './tilesets.js';

export const HONOR_CHARS = ['東', '南', '西', '北', '白', '發', '中'];
export const HONOR_NAMES = ['East Wind', 'South Wind', 'West Wind', 'North Wind', 'White Dragon', 'Green Dragon', 'Red Dragon'];
const MAN_CHARS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const SUIT_NAMES = ['Characters', 'Dots', 'Bamboo'];

export const FLOWER = 34, JOKER = 35;
export function tileName(t) {
  if (t < 27) return `${(t % 9) + 1} ${SUIT_NAMES[Math.floor(t / 9)]}`;
  if (t === 34) return 'Flower';
  if (t === 35) return 'Joker';
  return HONOR_NAMES[t - 27];
}
/** American Mah Jongg names: "3 Bam", "5 Crak", "Soap", "Flower", "Joker". */
export function americanName(t) {
  if (t < 27) return `${(t % 9) + 1} ${['Crak', 'Dot', 'Bam'][Math.floor(t / 9)]}`;
  return ['East', 'South', 'West', 'North', 'Soap', 'Green Dragon', 'Red Dragon', 'Flower', 'Joker'][t - 27];
}
export function shortName(t) {
  if (t < 27) return `${(t % 9) + 1}${'mps'[Math.floor(t / 9)]}`;
  return ['E', 'S', 'W', 'N', 'Wh', 'Gr', 'Rd', 'F', 'J'][t - 27];
}
/** Notation that keeps tile order: [1, 31, 1, 5] -> "2m5z2m6m". */
export const seqNotation = types => types.map(t => t < 27 ? `${t % 9 + 1}${'mps'[Math.floor(t / 9)]}` : `${t - 26}z`).join('');

// "123m 0p 11z" -> [[{t,red},...], ...] (space separated groups). 0 = red five.
export function parse(str) {
  const groups = [];
  for (const part of String(str).trim().split(/\s+/)) {
    if (!part) continue;
    const g = [];
    let digits = '';
    for (const ch of part) {
      if (/[0-9]/.test(ch)) { digits += ch; continue; }
      const base = { m: 0, p: 9, s: 18, z: 27 }[ch];
      for (const d of digits) {
        const n = +d;
        if (ch === 'z') g.push({ t: 27 + n - 1, red: false });
        else g.push({ t: base + (n === 0 ? 4 : n - 1), red: n === 0 });
      }
      digits = '';
    }
    groups.push(g);
  }
  return groups;
}
export const parseFlat = s => parse(s).flat();
export const parseTypes = s => parseFlat(s).map(x => x.t);

// ---------- SVG art ----------
// Colors come from the tile set being drawn (see tilesets.js); useSet() points these at it.
let INK, RED, GREEN, BLUE, IVORY, PIN_COL, SET;
function useSet(set) {
  if (SET === set) return;
  SET = set; INK = set.ink; RED = set.red; GREEN = set.green; BLUE = set.blue; IVORY = set.faceBottom;
  PIN_COL = {
    1: [RED], 2: [GREEN, BLUE], 3: [BLUE, RED, GREEN], 4: [BLUE, GREEN, GREEN, BLUE],
    5: [BLUE, GREEN, RED, GREEN, BLUE], 6: [GREEN, GREEN, RED, RED, RED, RED],
    7: [GREEN, GREEN, GREEN, RED, RED, RED, RED], 8: Array(8).fill(BLUE),
    9: [BLUE, BLUE, BLUE, RED, RED, RED, GREEN, GREEN, GREEN],
  };
}
const CJK = `'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Songti SC',serif`;

function coin(x, y, r, col) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.74}" fill="${IVORY}"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${col}"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.2}" fill="${IVORY}"/>`;
}
function stick(x, y, h, col) {
  const top = y - h / 2;
  return `<rect x="${x - 3.6}" y="${top}" width="7.2" height="${h}" rx="3.6" fill="${col}"/>` +
    `<rect x="${x - 4.6}" y="${y - 1.3}" width="9.2" height="2.6" rx="1.3" fill="${col}"/>` +
    `<rect x="${x - 4.2}" y="${top}" width="8.4" height="2.2" rx="1.1" fill="${col}"/>` +
    `<rect x="${x - 4.2}" y="${top + h - 2.2}" width="8.4" height="2.2" rx="1.1" fill="${col}"/>` +
    `<line x1="${x}" y1="${top + 3}" x2="${x}" y2="${top + h - 3}" stroke="${IVORY}" stroke-width="1" opacity=".55"/>`;
}

const PIN = {
  1: [[30, 37, 17]],
  2: [[30, 19, 10.5], [30, 55, 10.5]],
  3: [[14, 15, 9], [30, 37, 9], [46, 59, 9]],
  4: [[18, 20, 9.5], [42, 20, 9.5], [18, 54, 9.5], [42, 54, 9.5]],
  5: [[17, 17, 8.5], [43, 17, 8.5], [30, 37, 8.5], [17, 57, 8.5], [43, 57, 8.5]],
  6: [[19, 14, 8], [41, 14, 8], [19, 39, 8], [41, 39, 8], [19, 60, 8], [41, 60, 8]],
  7: [[13, 11, 6.8], [30, 19, 6.8], [47, 27, 6.8], [19, 44, 6.8], [41, 44, 6.8], [19, 62, 6.8], [41, 62, 6.8]],
  8: [[19, 11, 6.8], [41, 11, 6.8], [19, 28, 6.8], [41, 28, 6.8], [19, 46, 6.8], [41, 46, 6.8], [19, 63, 6.8], [41, 63, 6.8]],
  9: [[14, 14, 7.3], [30, 14, 7.3], [46, 14, 7.3], [14, 37, 7.3], [30, 37, 7.3], [46, 37, 7.3], [14, 60, 7.3], [30, 60, 7.3], [46, 60, 7.3]],
};
const SOU = {
  2: [[30, 20, 26], [30, 55, 26]],
  3: [[30, 20, 26], [19, 55, 26], [41, 55, 26]],
  4: [[19, 20, 26], [41, 20, 26], [19, 55, 26], [41, 55, 26]],
  5: [[16, 20, 26], [44, 20, 26], [30, 37, 26], [16, 55, 26], [44, 55, 26]],
  6: [[14, 20, 26], [30, 20, 26], [46, 20, 26], [14, 55, 26], [30, 55, 26], [46, 55, 26]],
  7: [[30, 12, 17], [14, 38, 19], [30, 38, 19], [46, 38, 19], [14, 61, 19], [30, 61, 19], [46, 61, 19]],
  8: [[9, 20, 26], [23, 20, 26], [37, 20, 26], [51, 20, 26], [9, 55, 26], [23, 55, 26], [37, 55, 26], [51, 55, 26]],
  9: [[14, 13, 19], [30, 13, 19], [46, 13, 19], [14, 37, 19], [30, 37, 19], [46, 37, 19], [14, 61, 19], [30, 61, 19], [46, 61, 19]],
};
const SOU_RED = { 5: [2], 7: [0], 9: [1, 4, 7] };

function bird() {
  return `<g>
    <path d="M14 50 Q6 40 10 28 Q16 38 22 42 Z" fill="${RED}"/>
    <path d="M16 54 Q8 50 6 42 Q14 46 22 46 Z" fill="${BLUE}"/>
    <ellipse cx="30" cy="44" rx="13" ry="10" fill="${GREEN}"/>
    <path d="M24 42 Q30 34 38 40" stroke="${IVORY}" stroke-width="1.6" fill="none"/>
    <circle cx="40" cy="27" r="6.5" fill="${GREEN}"/>
    <rect x="36" y="30" width="6" height="10" fill="${GREEN}"/>
    <path d="M46 26 L53 28 L46 30 Z" fill="${RED}"/>
    <path d="M38 21 Q40 13 45 15 Q41 17 41 22 Z" fill="${RED}"/>
    <circle cx="41.5" cy="26" r="1.5" fill="${IVORY}"/>
    <line x1="27" y1="53" x2="25" y2="63" stroke="${RED}" stroke-width="2"/>
    <line x1="33" y1="53" x2="35" y2="63" stroke="${RED}" stroke-width="2"/>
  </g>`;
}

function flower() {
  let p = '';
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5 - Math.PI / 2;
    p += `<circle cx="${(30 + Math.cos(a) * 9).toFixed(2)}" cy="${(28 + Math.sin(a) * 9).toFixed(2)}" r="7" fill="#e0577a"/>`;
  }
  return `<path d="M30 40 Q34 54 28 66" stroke="${GREEN}" stroke-width="2.4" fill="none"/>` +
    `<path d="M31 56 Q40 58 44 50 Q36 48 31 56 Z" fill="${GREEN}"/>` + p +
    `<circle cx="30" cy="28" r="6" fill="#f2b632"/><circle cx="30" cy="28" r="2.5" fill="#d98a12"/>`;
}
function joker() {
  let pts = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 === 0 ? 15 : 6.5;
    pts.push(`${(30 + Math.cos(a) * r).toFixed(2)},${(27 + Math.sin(a) * r).toFixed(2)}`);
  }
  return (themeJoker(SET) || `<polygon points="${pts.join(' ')}" fill="${RED}"/>`) +
    `<text x="30" y="58.5" font-family="ui-rounded,'Nunito',system-ui,sans-serif" font-size="13.5" font-weight="900" text-anchor="middle" fill="${BLUE}">JOKER</text>` +
    `<line x1="14" y1="62" x2="46" y2="62" stroke="${GREEN}" stroke-width="2"/>`;
}

function inner(t, red) {
  if (t === 34) return themeFlower(SET) || flower();
  if (t === 35) return joker();
  if (t < 9) {
    const n = t + 1;
    return `<text x="30" y="31" font-family="${CJK}" font-size="25" font-weight="700" text-anchor="middle" fill="${red ? RED : INK}">${MAN_CHARS[n - 1]}</text>` +
      `<text x="30" y="64" font-family="${CJK}" font-size="25" font-weight="700" text-anchor="middle" fill="${RED}">萬</text>`;
  }
  if (t < 18) {
    const n = t - 8;
    return PIN[n].map(([x, y, r], i) => { const col = red ? RED : PIN_COL[n][i]; return themeDot(x, y, r, col, SET) ?? coin(x, y, r, col); }).join('');
  }
  if (t < 27) {
    const n = t - 17;
    if (n === 1) return themeOneBam(SET) || bird();
    const reds = SOU_RED[n] || [];
    return SOU[n].map(([x, y, h], i) => stick(x, y, h, red || reds.includes(i) ? RED : GREEN)).join('');
  }
  const k = t - 27;
  if (k === 4) {
    return `<rect x="13" y="15" width="34" height="45" rx="3" fill="none" stroke="${BLUE}" stroke-width="3"/>` +
      `<rect x="18" y="20" width="24" height="35" rx="2" fill="none" stroke="${BLUE}" stroke-width="1.2"/>`;
  }
  const col = k === 5 ? GREEN : k === 6 ? RED : INK;
  return `<text x="30" y="52" font-family="${CJK}" font-size="40" font-weight="700" text-anchor="middle" fill="${col}">${HONOR_CHARS[k]}</text>`;
}

function label(t) {
  let s = '';
  if (t < 27) s = String((t % 9) + 1);
  else if (t < 31) s = 'ESWN'[t - 27];
  else return '';
  return `<text x="4.5" y="11.5" font-family="ui-rounded,'Nunito',system-ui,sans-serif" font-size="10.5" font-weight="800" fill="${SET.label}">${s}</text>`;
}

const cache = new Map();
export const settings = { labels: true, american: false };

export function tileSVG(t, red = false, back = false, noLabel = false, setId = null) {
  const set = setId ? setNamed(setId) : activeSet();
  const lab = settings.labels && !noLabel && t < 31;
  const key = set.id + '|' + (back ? 'back' : `${t}|${red ? 1 : 0}|${lab ? 1 : 0}`);
  if (cache.has(key)) return cache.get(key);
  installTileDefs();
  useSet(set);
  let body;
  if (back) {
    body = `<rect x="0" y="0" width="60" height="74" rx="8" fill="url(#tb-${set.id})"/>` +
      `<rect x="4" y="4" width="52" height="66" rx="6" fill="none" stroke="${set.backLine}" stroke-width="1.5"/>` + backMotif(set);
  } else {
    const art = inner(t, red);
    body = `<rect x="0" y="0" width="60" height="74" rx="8" fill="url(#tf-${set.id})"/>` +
      `<rect x="1.5" y="1.5" width="57" height="71" rx="7" fill="none" stroke="${set.faceEdge}" stroke-width="1.5"/>` +
      (lab ? `<g transform="translate(5 7.5) scale(.85)">${art}</g>` : art) +
      (red ? `<circle cx="53" cy="8" r="3" fill="${RED}"/>` : '') + (lab ? label(t) : '');
  }
  const svg = `<svg viewBox="0 0 60 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    `<rect x="0" y="5" width="60" height="75" rx="8" fill="${set.depth}"/>` +
    `<rect x="0" y="3" width="60" height="74" rx="8" fill="${set.side}"/>` + body + `</svg>`;
  cache.set(key, svg);
  return svg;
}
/** Switch the whole app to another tile set; tiles already on screen are redrawn in place. */
export function wearTileSet(id) {
  setActive(id);
  document.querySelectorAll('.tile:not([data-set])').forEach(el => {
    if (el._draw) el.innerHTML = tileSVG(...el._draw);
  });
}
export function clearTileCache() { cache.clear(); }

// Create a tile element. opts: {red, back, side, size, cls, noLabel, set}
export function tileEl(t, opts = {}) {
  const el = document.createElement('div');
  el.className = 'tile' + (opts.side ? ' side' : '') + (opts.size ? ' ' + opts.size : '') + (opts.cls ? ' ' + opts.cls : '');
  el._draw = [t, !!opts.red, !!opts.back, !!opts.noLabel, opts.set || null];
  if (opts.set) el.dataset.set = opts.set;
  el.innerHTML = tileSVG(...el._draw);
  el.dataset.t = t;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', opts.back ? 'face-down tile' : (settings.american ? americanName(t) : tileName(t)) + (opts.red ? ' (red five)' : ''));
  return el;
}

// Render notation into a row element with groups spaced apart.
export function tileRow(notation, opts = {}) {
  const row = document.createElement('div');
  row.className = 'tile-row' + (opts.cls ? ' ' + opts.cls : '');
  for (const g of parse(notation)) {
    const grp = document.createElement('div');
    grp.className = 'tile-group';
    for (const x of g) grp.appendChild(tileEl(x.t, { red: x.red, size: opts.size, noLabel: opts.noLabel }));
    row.appendChild(grp);
  }
  return row;
}
