// "Pip": the dojo's mascot. An ivory mahjong tile with a jade back, a red training headband,
// and a face that reacts. Pure SVG + CSS animation (see .pip rules in style.css).
// Moods: happy, cheer, think, sad, wave, sleepy, write. Pip wears whatever is picked in the
// wardrobe (events.js); pass { look: { hat, neck } } to show a specific outfit instead.

import { h } from './dom.js';
import { sfx } from './fx.js';
import { currentLook } from './events.js';

const INK = '#243041';
let uid = 0;

function arm(left, mood) {
  const x = left ? 14 : 86;
  let cls = 'pip-arm ' + (left ? 'l' : 'r');
  let angle = left ? 28 : -28;
  if (mood === 'cheer') angle = left ? 150 : -150;
  else if (mood === 'wave' && !left) angle = -140;
  else if (mood === 'sad') angle = left ? 10 : -10;
  else if (mood === 'think' && !left) angle = -120;
  else if (mood === 'write') angle = left ? -42 : 48;   // holds the pad, scribbles
  return `<g transform="translate(${x} 66)"><g class="${cls}" style="--a:${angle}deg"><rect x="-5" y="-2" width="10" height="26" rx="5" fill="var(--jade-d-fixed)"/></g></g>`;
}

function eyes(mood) {
  return [37, 63].map(x => {
    if (mood === 'cheer') return `<path d="M${x - 6} 53.5Q${x} 41 ${x + 6} 53.5" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
    const sleepy = mood === 'sleepy';
    return `<g class="pip-eye${sleepy ? ' sleepy' : ''}" style="transform-origin:${x}px 50px"><ellipse cx="${x}" cy="50" rx="5" ry="6.5" fill="${INK}"/>${sleepy ? '' : `<circle cx="${x + 1.8}" cy="47.4" r="1.8" fill="#fff"/>`}</g>`;
  }).join('');
}

function mouth(mood) {
  switch (mood) {
    case 'cheer':
      return `<path d="M42 58H58Q50 77 42 58Z" fill="${INK}"/><path d="M45.5 63.5H54.5Q50 71 45.5 63.5Z" fill="#FF6B7D"/>`;
    case 'sad':
      return `<path d="M44 66Q50 56.4 56 66" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    case 'think': case 'sleepy':
      return `<rect x="46.5" y="61.5" width="7" height="3" rx="1.5" fill="${INK}"/>`;
    case 'write':   // concentrating: tongue poking out
      return `<rect x="46" y="61.7" width="8" height="2.6" rx="1.3" fill="${INK}"/><rect x="50.5" y="63" width="4" height="4" rx="2" fill="#FF6B7D"/>`;
    default:
      return `<path d="M43 60Q50 69.6 57 60" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  }
}

// ---------- clothes, in Pip's 100x125 design units ----------
const C = { red: '#E5484D', redD: '#B93338', gold: '#F5B100', goldD: '#C98C00', jade: '#14A37F', jadeD: '#0E7C60', blue: '#2F7BE0', purple: '#8C5CF6', fur: '#FFFDF8', furD: '#E6E1D6' };
const dot = (x, y, r, f, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`;
const stroke = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const range = k => Array.from({ length: k }, (_, i) => i);
function star(x, y, r, f) {
  return `<polygon fill="${f}" points="${range(10).map(i => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ')}"/>`;
}
const twinkle = (x, y, r) => `<path class="pip-twinkle" fill="#fff" style="transform-origin:${x}px ${y}px" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;

function hatSVG(id, uidStr) {
  switch (id) {
    case 'santa': case 'goldSanta': {
      const g = id === 'goldSanta';
      return `<path d="M15 22C18 4 36 -16 60 -16C80 -16 92 -4 97 12C94 14 88 16 85 22Z" fill="${g ? C.gold : C.red}"/><path d="M62 -12C80 -10 90 0 95 10C86 6 78 6 70 6Z" fill="${g ? C.goldD : C.redD}" opacity=".55"/>` +
        `<g class="pip-pom">${dot(97, 13, 7, C.fur)}${dot(99, 15, 3.5, C.furD, .6)}</g><rect x="11" y="15" width="78" height="12" rx="6" fill="${C.fur}"/>${range(7).map(i => dot(17 + i * 11, 22.2, 2.2, C.furD, .55)).join('')}` +
        (g ? twinkle(36, -4, 4.4) + twinkle(72, -10, 3.2) : '');
    }
    case 'elfHat':
      return `<path d="M17 22C22 0 18 -20 30 -30C52 -18 76 0 83 22Z" fill="${C.jade}"/><path d="M30 -30C52 -18 76 0 83 22H66C62 0 44 -18 30 -30Z" fill="${C.jadeD}" opacity=".5"/>` + stroke('M30 -30Q22 -38 16 -30', C.jade, 5) +
        `<g class="pip-pom">${dot(14, -26, 4.5, C.gold)}${dot(14, -24.5, 1.3, C.goldD)}</g><path fill="${C.red}" d="M12 16${range(9).map(i => `L${12 + i * 9.5 + (i === 8 ? 0 : 4.75)} ${i % 2 ? 22 : 28}`).join('')}L88 16Z"/>`;
    case 'antlers':
      return [-1, 1].map(k => {
        const x = 50 + k * 20, d = `M${x} 18C${x + k * 2} 4 ${x + k * 2} -12 ${x + k * 12} -22M${x + k * 3} 2Q${x + k * 10} 4 ${x + k * 16} -4M${x + k * 6} -10Q${x + k} -16 ${x + k * 2} -24`;
        return stroke(d, '#8A5A2B', 5.5) + `<g opacity=".5">${stroke(d, '#B07A43', 1.6)}</g>`;
      }).join('') + stroke('M14 22Q50 8 86 22', '#6E4420', 4);
    case 'beanie':
      return `<clipPath id="${uidStr}b"><path d="M13 24C12 -14 88 -14 87 24Z"/></clipPath><path d="M13 24C12 -14 88 -14 87 24Z" fill="${C.red}"/><g clip-path="url(#${uidStr}b)"><rect y="-2" width="100" height="3.2" fill="#fff" opacity=".9"/><rect y="6" width="100" height="3.2" fill="#fff" opacity=".9"/></g>` +
        `<rect x="11" y="15" width="78" height="12" rx="5" fill="${C.redD}"/>${range(9).map(i => `<rect x="${14 + i * 8.4}" y="16.500" width="2" height="9" fill="rgba(0,0,0,.12)"/>`).join('')}<g class="pip-pom">${dot(50, -6, 9, C.fur)}${dot(53, -3, 4, C.furD, .7)}</g>`;
    case 'topHat':
      return `<rect x="30" y="-20" width="40" height="40" rx="3" fill="#1F2730"/><rect x="30" y="6" width="40" height="7" fill="${C.red}"/><rect x="16" y="17" width="68" height="7" rx="3.5" fill="#1F2730"/><rect x="33" y="-18" width="5" height="22" fill="#fff" opacity=".08"/>` +
        [[-4, -30], [5, 30]].map(([dx, r]) => `<ellipse rx="5" ry="2.2" fill="${C.jadeD}" transform="translate(${60 + dx} 8) rotate(${r})"/>`).join('') + dot(59, 9.5, 1.8, C.red) + dot(62.5, 10.5, 1.8, C.red) + dot(60.5, 6.5, 1.8, C.red) + dot(59.5, 9, .6, '#fff', .8);
    case 'earmuffs':
      return stroke('M13 40C10 -6 90 -6 87 40', C.purple, 5) + [11, 89].map(x => [[0, 0], [-3, -4], [3, -4], [-3, 4], [3, 4]].map(([a, b]) => dot(x + a, 42 + b, 6, C.fur)).join('') + dot(x, 42, 4, '#F3D7F2')).join('');
    case 'starBopper':
      return stroke('M16 22Q50 6 84 22', C.blue, 4) + `<g class="pip-bop">${stroke('M50 14' + range(6).map(i => `L${50 + (i % 2 ? -2.5 : 2.5)} ${(14 - (i + 1) * 3.6).toFixed(1)}`).join(''), '#9AA6B5', 1.4)}${star(50, -14, 10, C.gold)}${star(50, -14, 5, '#FFE58A')}</g>`;
    default: return '';
  }
}

function neckSVG(id, uidStr) {
  switch (id) {
    case 'candyScarf': case 'greenScarf': case 'tinselScarf': {
      const [base, stripe] = { candyScarf: ['#fff', C.red], greenScarf: [C.jade, C.jadeD], tinselScarf: [C.gold, '#FFE58A'] }[id];
      const shapes = '<path d="M22 76H31L29 101L19 100Z"/><rect x="9" y="70" width="82" height="10" rx="5"/>';
      const deco = id === 'tinselScarf'
        ? range(14).map(i => dot((10 + i * 6.2).toFixed(1), i % 2 ? 77 : 73, 1.1, '#fff', .9)).join('') + range(4).map(i => dot(24 + (i % 2) * 3, 82 + i * 5, 1.1, '#fff', .9)).join('')
        : range(13).map(i => { const x = -10 + i * 9; return `<path fill="${stripe}" d="M${x} 64H${x + 4}L${x + 20} 104H${x + 16}Z"/>`; }).join('');
      return `<clipPath id="${uidStr}n">${shapes}</clipPath><g fill="${base}">${shapes}</g><g clip-path="url(#${uidStr}n)">${deco}</g>` + range(4).map(i => stroke(`M${20 + i * 3} 100V104`, stripe, 1.2)).join('');
    }
    case 'bellCollar':
      return `<rect x="11" y="71" width="78" height="6" rx="3" fill="${C.red}"/><g class="pip-pom">${dot(50, 81, 5.2, C.gold)}<rect x="45.5" y="80.5" width="9" height="1.2" fill="${C.goldD}"/>${dot(50, 83.5, 1.3, '#6E4C00')}${dot(48, 79, 1.2, '#fff', .7)}</g>`;
    case 'hollyBow':
      return `<path fill="${C.jadeD}" d="M50 76L38 70V82ZM50 76L62 70V82Z"/>${dot(48.5, 75, 2.2, C.red)}${dot(51.5, 75, 2.2, C.red)}${dot(50, 78, 2.2, C.red)}${dot(48, 74.3, .7, '#fff', .8)}`;
    default: return '';
  }
}

/** A little notepad Pip holds while writing: lines appear one by one, the pencil scribbles along. */
const notepad = () => `<g transform="translate(40 88) rotate(-10)"><rect x="-15" y="-11" width="30" height="24" rx="2.5" fill="rgba(0,0,0,.12)"/><rect x="-15" y="-12" width="30" height="24" rx="2.5" fill="#fff" stroke="#C9CED6" stroke-width=".8"/>
    <path d="M-15 -8V-9.5A2.5 2.5 0 0 1 -12.500 -12H12.500A2.500 2.500 0 0 1 15 -9.500V-8Z" fill="${C.red}"/>${range(3).map(i => `<rect class="pip-line l${i}" x="-10.500" y="${(-3.5 + i * 4.8).toFixed(1)}" width="20" height="1.6" rx=".8" fill="#5B6B82"/>`).join('')}</g>
  <g class="pip-pencil"><g transform="translate(31 82) rotate(-35)"><rect x="-1.8" y="-18.2" width="3.6" height="2.6" fill="#FF9AA8"/><rect x="-1.800" y="-15.600" width="3.600" height="1.200" fill="#C0C6CF"/><rect x="-1.800" y="-14.400" width="3.600" height="11" fill="${C.gold}"/><path d="M-1.800 -3.400H1.800L0 0Z" fill="#F3D9B1"/><path d="M-.7 -1.300H.7L0 0Z" fill="${INK}"/></g></g>`;

export function mascotSVG(mood = 'happy', size = 120, { look = null } = {}) {
  const { hat, neck } = look || currentLook();
  const id = 'pip' + (++uid);
  const brows = mood === 'sad'
    ? `<rect x="32.5" y="38.8" width="9" height="2.4" rx="1.2" fill="${INK}" transform="rotate(-18 37 40)"/><rect x="58.5" y="38.8" width="9" height="2.4" rx="1.2" fill="${INK}" transform="rotate(18 63 40)"/>`
    : '';
  const extra = mood === 'sleepy' ? `<text class="pip-z" x="86" y="18" font-family="var(--font)" font-weight="900" font-size="14" fill="var(--blue)" opacity=".7">z</text>` : '';
  return `<svg class="pip-svg" viewBox="0 0 100 125" width="${size}" height="${size * 1.25}" overflow="visible" aria-hidden="true">
  <defs>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#F8F0DC"/></linearGradient>
    <clipPath id="${id}c"><rect x="12" y="15" width="76" height="86" rx="17"/></clipPath>
  </defs>
  <ellipse class="pip-shadow" cx="50" cy="119" rx="31" ry="4.5" fill="rgba(0,0,0,.10)"/>
  <g class="pip-body">
    <g class="pip-sway">
      <rect x="27" y="107.5" width="18" height="9" rx="4.5" fill="var(--jade-d-fixed)"/>
      <rect x="55" y="107.5" width="18" height="9" rx="4.5" fill="var(--jade-d-fixed)"/>
      ${arm(true, mood)}${arm(false, mood)}
      <rect x="12" y="18" width="76" height="92" rx="18" fill="var(--jade-d-fixed)"/>
      <rect x="12" y="16" width="76" height="90" rx="18" fill="#D9CDB2"/>
      <rect x="12" y="15" width="76" height="86" rx="17" fill="url(#${id}f)"/>
      <g clip-path="url(#${id}c)"><rect x="0" y="21.5" width="100" height="11" fill="#E5484D"/><rect x="0" y="23.5" width="100" height="2" fill="rgba(255,255,255,.22)"/></g>
      <circle cx="89" cy="27" r="4.5" fill="#B93338"/>
      <path class="pip-tail" d="M88 22.6Q97 18 106 21L103.3 29Q97 27 88 27.4Z" fill="#E5484D"/>
      <g transform="rotate(28 95 33)"><path class="pip-tail b" d="M87 31Q95 27 103 30L100.6 37Q95 35 87 35Z" fill="#B93338"/></g>
      ${mood === 'write' ? `<g transform="translate(0 2.5)">${eyes(mood)}</g>` : eyes(mood)}${brows}
      <ellipse cx="27" cy="60" rx="5" ry="3" fill="rgba(255,143,160,.45)"/><ellipse cx="73" cy="60" rx="5" ry="3" fill="rgba(255,143,160,.45)"/>
      ${mouth(mood)}
      <circle cx="50" cy="87" r="6.5" fill="rgba(229,72,77,.9)"/><circle cx="50" cy="87" r="4.5" fill="#FDF8EC"/><circle cx="50" cy="87" r="2.75" fill="rgba(229,72,77,.9)"/>
      ${neck ? neckSVG(neck, id) : ''}${hat ? `<g class="pip-hat">${hatSVG(hat, id)}</g>` : ''}${mood === 'write' ? notepad() : ''}
    </g>
  </g>
  ${extra}
</svg>`;
}

/** A Pip element. */
export function mascotEl(mood = 'happy', size = 120, opts = {}) {
  const el = h('div', `mascot mood-${mood}`, mascotSVG(mood, size, opts));
  if (!opts.look) el._pip = [mood, size];
  el.style.width = size + 'px';
  el.style.height = size * 1.25 + 'px';
  return el;
}

/** After an outfit change: every Pip on screen puts on the new clothes. */
export function redressPips() {
  document.querySelectorAll('.mascot').forEach(el => { if (el._pip) el.innerHTML = mascotSVG(...el._pip); });
}

/** Speech bubble with an optional typewriter reveal. tail: 'left' | 'bottom' | 'none'. */
export function speechBubble(text, { typewriter = true, tail = 'left' } = {}) {
  const el = h('div', `bubble tail-${tail}`);
  const ghost = h('span', 'bubble-ghost', text);   // reserves the final size
  const live = h('span', 'bubble-live', typewriter ? '' : text);
  el.append(ghost, live);
  if (typewriter && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let i = 0;
    const chars = [...text];
    const step = () => {
      if (!el.isConnected && i > 0) return;
      i++;
      live.textContent = chars.slice(0, i).join('');
      if (i % 4 === 0) sfx.tick();
      if (i < chars.length) setTimeout(step, 18);
    };
    setTimeout(step, 60);
  } else live.textContent = text;
  return el;
}

/** Pip beside a speech bubble (used at the top of onboarding pages). */
export function mascotSays(text, mood = 'happy') {
  const row = h('div', 'mascot-says');
  let pip = mascotEl(mood, 84), timer = null;
  row.append(pip, speechBubble(text));
  const show = m => { const next = mascotEl(m, 84); pip.replaceWith(next); pip = next; };
  /** Pip jots something down on the notepad (the player just picked an answer). */
  row.jot = () => { if (!timer) show('write'); clearTimeout(timer); timer = setTimeout(() => { timer = null; show(mood); }, 1700); };
  return row;
}
