// Drawn art for the parlors: badges that get fancier as you climb, and round portraits of the
// regulars (port of ArenaEmblem.swift + VenueArt.swift). Everything is plain SVG.
import { VENUES } from './venues.js';

const n = v => +v.toFixed(2);
const TAU = Math.PI * 2;

// ---------- badges ----------
const METAL = [
  { light: '#FBF1F3', mid: '#DCC3CB', dark: '#A48791', inner: '#86AE9A', innerDark: '#5E8A75' }, // pearl
  { light: '#FAD6C8', mid: '#E3A08A', dark: '#A9614F', inner: '#4F9C9A', innerDark: '#357573' }, // rose gold
  { light: '#F7F8FA', mid: '#C6CDD6', dark: '#858F9B', inner: '#D0607F', innerDark: '#9E3D5A' }, // silver
  { light: '#FFE7A6', mid: '#EFC04A', dark: '#AA7F1E', inner: '#5C9C8E', innerDark: '#3D7468' }, // gold
  { light: '#FFEFC7', mid: '#E9C77A', dark: '#A6823A', inner: '#8B6CC9', innerDark: '#6248A0' }, // champagne
];
const SYMBOL_COLOR = ['#D9577A', '#E07A5F', '#3E8E6E', '#C9487A', '#7A5CC8'];
const KIND = ['hexagon', 'round', 'shield', 'crest', 'jewel'];

/** Badge outline centered on 0,0. */
function shapePath(kind, w, h) {
  const x = -w / 2, y = -h / 2;
  const p = (a, b) => `${n(x + w * a)} ${n(y + h * b)}`;
  switch (kind) {
    case 'round': return `M${p(0, .5)}A${n(w / 2)} ${n(h / 2)} 0 1 1 ${p(1, .5)}A${n(w / 2)} ${n(h / 2)} 0 1 1 ${p(0, .5)}Z`;
    case 'hexagon': return `M${p(.5, 0)}L${p(1, .25)}L${p(1, .75)}L${p(.5, 1)}L${p(0, .75)}L${p(0, .25)}Z`;
    case 'shield': return `M${p(.12, 0)}L${p(.88, 0)}Q${p(1, 0)} ${p(1, .12)}L${p(1, .45)}Q${p(1, .82)} ${p(.5, 1)}Q${p(0, .82)} ${p(0, .45)}L${p(0, .12)}Q${p(0, 0)} ${p(.12, 0)}Z`;
    case 'crest': return `M${p(0, .06)}L${p(.25, .12)}L${p(.5, 0)}L${p(.75, .12)}L${p(1, .06)}L${p(1, .48)}Q${p(1, .84)} ${p(.5, 1)}Q${p(0, .84)} ${p(0, .48)}Z`;
    default: return `M${p(.3, 0)}L${p(.7, 0)}L${p(1, .26)}L${p(1, .62)}L${p(.5, 1)}L${p(0, .62)}L${p(0, .26)}Z`;
  }
}

/** A teardrop petal pointing up from 0,0. */
export const petalPath = (w, len) =>
  `M0 0C${n(-w * .65)} ${n(-len * .45)} ${n(-w * .5)} ${n(-len)} 0 ${n(-len)}C${n(w * .5)} ${n(-len)} ${n(w * .65)} ${n(-len * .45)} 0 0Z`;

function blossom(x, y, s, color) {
  let out = '';
  for (let k = 0; k < 5; k++) out += `<ellipse cx="0" cy="${n(-s * .24)}" rx="${n(s * .21)}" ry="${n(s * .25)}" fill="${color}" transform="rotate(${k * 72})"/>`;
  return `<g transform="translate(${n(x)} ${n(y)})"><circle r="${n(s * .5)}" cy="${n(s * .04)}" fill="rgba(0,0,0,.12)"/>${out}<circle r="${n(s * .16)}" fill="#F6C744"/></g>`;
}

function rosette(petals, color, edge, s) {
  let out = '';
  for (let k = 0; k < petals; k++) {
    const a = k / petals * 360 + 180 / petals, d = petalPath(s * .24, s * .5);
    out += `<g transform="rotate(${n(a)})"><path d="${d}" fill="${edge}" transform="translate(0 ${n(s * .015)})"/><path d="${d}" fill="${color}"${k % 2 ? ' opacity=".9"' : ''}/></g>`;
  }
  return out;
}

function laurels(w, h, bl) {
  let out = '';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const ang = k / 4 * 1.6 - .2;
      out += `<ellipse rx="${n(w * .04)}" ry="${n(h * .08)}" fill="#7FAE8C" transform="translate(${n(side * w * .42 * Math.cos(ang))} ${n(h * .38 * Math.sin(ang) - h * .06)}) rotate(${side * (30 + k * 18)})"/>`;
    }
    if (bl) for (const ang of [.15, .95]) out += blossom(side * w * .46 * Math.cos(ang), h * .4 * Math.sin(ang) - h * .06, w * .1, bl);
  }
  return out;
}

/** What's on the badge's tile, drawn in a 24-unit box centered on 0,0. */
const SYMBOL = [
  // heart
  c => `<path fill="${c}" d="M0 10.5S-10.5 4.2-10.5-3A5.7 5.7 0 0 1 0-6.2 5.7 5.7 0 0 1 10.5-3C10.5 4.2 0 10.5 0 10.5Z"/>`,
  // birthday cake
  c => `<g fill="${c}"><path d="M-10 2.5Q-10-2.5-6-2.5H6Q10-2.5 10 2.5Q7.5 5 5 2.5 2.5 5 0 2.5-2.5 5-5 2.5-7.5 5-10 2.5Z"/><path d="M-10 5.2Q-7.5 7-5 5 -2.5 7 0 5 2.5 7 5 5 7.5 7 10 5.2V10H-10Z"/><rect x="-6" y="-7" width="2" height="4"/><rect x="-1" y="-7" width="2" height="4"/><rect x="4" y="-7" width="2" height="4"/><circle cx="-5" cy="-9" r="1.5"/><circle cy="-9" r="1.5"/><circle cx="5" cy="-9" r="1.5"/></g>`,
  // tea cup
  c => `<g fill="${c}"><path d="M-9-5H6V0Q6 6-1.5 6T-9 0Z"/><rect x="-11" y="7.5" width="19" height="2.6" rx="1.3"/></g><path d="M6-3.4H8A2.8 2.8 0 0 1 8 2.4H5.4" fill="none" stroke="${c}" stroke-width="2"/>`,
  // camellia
  c => `<g fill="${c}">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="-6" rx="4.2" ry="5.2" transform="rotate(${a})"/>`).join('')}</g><circle r="3.6" fill="#FFF8E8"/><circle r="2" fill="${c}"/>`,
  // sparkles
  c => { const s = (x, y, r) => `<path fill="${c}" transform="translate(${x} ${y})" d="M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z"/>`; return s(-2, 2, 9.5) + s(7, -6, 5) + s(7, 8, 3.4); },
];

let uid = 0;
/** A parlor's badge. `size` is the badge itself; the drawing is a little wider for its ornaments. */
export function emblemSVG(venue, size = 200, locked = false) {
  const tier = venue.tier, m = METAL[tier - 1], kind = KIND[tier - 1], s = 100, id = 'em' + (++uid);
  const col = SYMBOL_COLOR[tier - 1];
  const rim = shapePath(kind, s * .86, s * .92), face = shapePath(kind, s * .66, s * .72);
  const big = tier >= 5 ? s * 1.3 : s * 1.18;
  let rays = '';
  for (let k = 0; k < 12; k++) {
    const a0 = k / 12 * TAU, a1 = a0 + Math.PI / 12;
    rays += `M0 0L${n(Math.cos(a0) * 72)} ${n(Math.sin(a0) * 72)}L${n(Math.cos(a1) * 72)} ${n(Math.sin(a1) * 72)}Z`;
  }
  const crown = 'M-21 -6.5L-9.7 .7 0 -13 9.7 .7 21 -6.5 17 13H-17Z';
  const w = s * 1.5, h = s * (tier >= 5 ? 1.45 : tier === 4 ? 1.2 : 1.05), top = tier >= 5 ? -s * .78 : -h / 2;
  return `<svg class="emblem${locked ? ' locked' : ''}" viewBox="${-w / 2} ${n(top)} ${w} ${n(h)}" width="${n(size * w / s)}" height="${n(size * h / s)}" aria-hidden="true">
  <defs><clipPath id="${id}t"><rect x="-50" y="-50" width="100" height="50"/></clipPath><clipPath id="${id}f"><path d="${face}"/></clipPath></defs>
  <g class="em-art">
    ${tier >= 4 ? rosette(tier >= 5 ? 12 : 10, tier >= 5 ? '#C9B3F2' : '#F7B9C8', tier >= 5 ? '#9A80D6' : '#E08AA2', big) : ''}
    ${tier === 2 || tier === 3 ? `<g transform="translate(0 6)">${laurels(s * 1.22, s * .9, tier === 3 ? '#F4A3B8' : null)}</g>` : ''}
    <path d="${rim}" fill="${m.dark}" transform="translate(0 3.5)"/><path d="${rim}" fill="${m.mid}"/>
    <g clip-path="url(#${id}t)"><path d="${rim}" fill="${m.light}" opacity=".55"/></g>
    <path d="${shapePath(kind, s * .7, s * .76)}" fill="${m.innerDark}" transform="translate(0 1.5)"/><path d="${face}" fill="${m.inner}"/>
    <g clip-path="url(#${id}f)"><path d="${rays}" fill="#fff" opacity=".09"/></g>
    <g transform="rotate(-6)">
      <rect x="-17" y="-17" width="34" height="44" rx="5" fill="rgba(0,0,0,.16)"/>
      <rect x="-17" y="-19" width="34" height="44" rx="5" fill="#2F9A72"/><rect x="-17" y="-21.5" width="34" height="43" rx="5" fill="#FFF8E8"/>
      <rect x="-13.6" y="-18" width="27.2" height="36" rx="3.2" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width=".9"/>
      <g transform="scale(.86)">${SYMBOL[tier - 1](col)}</g>
    </g>
    ${tier >= 3 ? [-1, 1].map(k => blossom(k * 36, -5, 12, tier >= 5 ? '#B79CF5' : tier === 4 ? '#F48FB1' : '#FFFFFF')).join('') : ''}
    ${tier >= 5 ? `<g transform="translate(0 -52)"><path d="${crown}" fill="${m.dark}" transform="translate(0 1.6)"/><path d="${crown}" fill="${m.mid}"/><circle cy="4.7" r="3.1" fill="#F06292"/>${[[-20, -8], [0, -14], [20, -8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#fff"/>`).join('')}</g>` : ''}
    <ellipse rx="11" ry="4" fill="#fff" opacity=".28" transform="translate(-20 -30) rotate(-30)"/>
  </g>
  ${locked ? `<g transform="translate(0 2)"><circle r="13.6" cy="1" fill="rgba(0,0,0,.14)"/><circle r="13" fill="#fff"/><rect x="-5" y="-1.4" width="10" height="7.4" rx="1.8" fill="#243041"/><path d="M-3 -1V-3A3 3 0 0 1 3 -3V-1" fill="none" stroke="#243041" stroke-width="1.8"/></g>` : ''}
</svg>`;
}
/** Small badge for lists and chips. */
export const venueBadge = (venue, size = 44, locked = false) =>
  `<span class="venue-badge" style="width:${size}px;height:${size}px">${emblemSVG(venue, size * .9 / (venue.tier >= 4 ? 1.25 : 1), locked)}</span>`;

// ---------- portraits ----------
const LINE = '#2A2320';
const cap = (depth, x, y, w, h, fill) => `<path fill="${fill}" d="M${x} ${y + h}C${x} ${n(y - h * .4)} ${x + w} ${n(y - h * .4)} ${x + w} ${y + h}Q${x + w / 2} ${n(y + h - h * depth)} ${x} ${y + h}Z"/>`;

function hairOnTop(r) {
  const f = r.hairColor;
  switch (r.hair) {
    case 'bun': return `<circle cx="50" cy="18" r="11" fill="${f}" stroke="${LINE}" stroke-width="2"/>` + cap(.42, 25, 18, 50, 30, f);
    case 'short': return cap(.35, 25, 18, 50, 26, f);
    case 'quiff': return cap(.35, 25, 18, 50, 26, f) + `<ellipse rx="15" ry="8" fill="${f}" transform="translate(44 22) rotate(-14)"/>`;
    case 'curly': return Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return `<circle cx="${n(50 - Math.cos(a) * 24)}" cy="${n(36 - Math.sin(a) * 17)}" r="8.5" fill="${f}"/>`; }).join('');
    case 'bald': return `<rect x="24" y="38" width="8" height="16" rx="4" fill="${f}"/><rect x="68" y="38" width="8" height="16" rx="4" fill="${f}"/>`;
    default: return cap(.5, 24, 17, 52, 30, f);
  }
}
const arc = x => `<path d="M${x - 4} 51Q${x} 43 ${x + 4} 51" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>`;
const eye = x => `<circle cx="${x}" cy="49" r="2.5" fill="${LINE}"/>`;

/** A friendly round portrait of one of the regulars. mood: happy | wink | focused */
export function avatarHTML(r, size = 60, { ring = true, mood = 'happy' } = {}) {
  const behind = r.hair === 'long' ? `<rect x="21" y="24" width="58" height="64" rx="22" fill="${r.hairColor}"/>` : r.hair === 'bob' ? `<rect x="20" y="23" width="60" height="50" rx="20" fill="${r.hairColor}"/>` : '';
  const below = r.extra === 'pearls' ? Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return `<circle cx="${n(50 - Math.cos(a) * 14)}" cy="${n(80 + Math.sin(a) * 5)}" r="2.75" fill="#fff" stroke="${LINE}" stroke-opacity=".5" stroke-width=".8"/>`; }).join('')
    : r.extra === 'bowtie' ? '<path fill="#E5484D" d="M50 83L41 78.5V87.5ZM50 83L59 78.5V87.5Z"/>' : '';
  const above = r.extra === 'glasses' ? `<g fill="none" stroke="${LINE}" stroke-width="2"><circle cx="41" cy="49" r="7"/><circle cx="59" cy="49" r="7"/><path d="M48 48H52"/></g>`
    : r.extra === 'cap' ? `<rect x="24" y="16" width="52" height="22" rx="11" fill="#E5484D" stroke="${LINE}" stroke-width="2"/><rect x="45" y="32.5" width="34" height="7" rx="3.5" fill="#B93338"/>`
      : r.extra === 'headband' ? '<rect x="26" y="31" width="48" height="6" rx="3" fill="#E5484D"/>'
        : r.extra === 'earrings' ? '<circle cx="27" cy="60" r="3" fill="#F5B100"/><circle cx="73" cy="60" r="3" fill="#F5B100"/>' : '';
  const eyes = mood === 'happy' ? arc(41) + arc(59) : mood === 'wink' ? eye(41) + arc(59) : eye(41) + eye(59);
  return `<span class="avatar${ring ? ' ring' : ''}" style="width:${size}px;height:${size}px;--av:${size}px;background:${r.backdrop}" role="img" aria-label="${r.name}"><svg viewBox="0 0 100 100" aria-hidden="true">${behind}
    <ellipse cx="50" cy="100" rx="41" ry="25" fill="${r.shirt}" stroke="${LINE}" stroke-width="2.4"/><circle cx="50" cy="74" r="8" fill="${r.skin}"/>${below}
    <ellipse cx="50" cy="48" rx="23" ry="26" fill="${r.skin}" stroke="${LINE}" stroke-width="2.4"/>${hairOnTop(r)}${eyes}
    <circle cx="36" cy="58" r="4" fill="#F08A8A" opacity=".45"/><circle cx="64" cy="58" r="4" fill="#F08A8A" opacity=".45"/>
    <path d="M43.5 58Q50 70 56.5 58" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>${above}</svg></span>`;
}
/** A row of overlapping portraits. */
export const avatarStack = (regs, size = 30) => `<span class="avatar-stack" style="--ov:${n(-size * .32)}px">${regs.map(r => avatarHTML(r, size)).join('')}</span>`;

// ---------- card backgrounds ----------
/** Big soft petals radiating from the center, behind the badge. */
export function burstSVG() {
  let d = '';
  for (let k = 0; k < 14; k++) d += `<path d="${petalPath(32, 100)}" transform="rotate(${n(k / 14 * 360)})"/>`;
  return `<svg class="burst" viewBox="-100 -100 200 200" fill="#fff" aria-hidden="true">${d}</svg>`;
}
/** Little five-petal flowers scattered over a card, as a CSS background. */
export const BLOSSOM_BG = (() => {
  const fl = (x, y, s) => Array.from({ length: 5 }, (_, k) => { const a = k / 5 * TAU; return `<circle cx="${n(x + Math.cos(a) * s * .55)}" cy="${n(y + Math.sin(a) * s * .55)}" r="${n(s * .32)}"/>`; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="162" height="86.4" fill="#fff" fill-opacity=".09">${[0, 1, 2].map(i => fl(18 + i * 54, 20, i === 0 ? 12 : 8)).join('')}${[0, 1, 2].map(i => fl(45 + i * 54, 63.2, i === 1 ? 12 : 8)).join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();
export { VENUES };
