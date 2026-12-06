// "Pip": the dojo's mascot. An ivory mahjong tile with a jade back, a red training headband,
// and a face that reacts. Pure SVG + CSS animation (see .pip rules in style.css).
// Moods: happy, cheer, think, sad, wave, sleepy. Pass { hat: true } for a Christmas hat.

import { h } from './dom.js';
import { sfx } from './fx.js';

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
    default:
      return `<path d="M43 60Q50 69.6 57 60" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  }
}

export function mascotSVG(mood = 'happy', size = 120, { hat = false } = {}) {
  const id = 'pip' + (++uid);
  const brows = mood === 'sad'
    ? `<rect x="32.5" y="38.8" width="9" height="2.4" rx="1.2" fill="${INK}" transform="rotate(-18 37 40)"/><rect x="58.5" y="38.8" width="9" height="2.4" rx="1.2" fill="${INK}" transform="rotate(18 63 40)"/>`
    : '';
  const extra = mood === 'think'
    ? `<g class="pip-dots">${[0, 1, 2].map(i => `<circle cx="${84 + i * 8}" cy="10" r="2.6" fill="var(--faint)" style="animation-delay:${i * 0.14}s"/>`).join('')}</g>`
    : mood === 'sleepy' ? `<text class="pip-z" x="86" y="18" font-family="var(--font)" font-weight="900" font-size="14" fill="var(--blue)" opacity=".7">z</text>` : '';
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
      ${hat ? `<g class="pip-hat"><path d="M17 15C21-10 48-26 72-21C86-18 94-7 97 6L89 8C86 0 81-6 75-7C80 1 83 8 83 15Z" fill="#E5484D"/><path d="M30 2C38-12 54-19 68-18" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4" stroke-linecap="round"/><rect x="10" y="7" width="80" height="14" rx="7" fill="#FFFFFF"/><rect x="10" y="15" width="80" height="6" rx="3" fill="#E9ECEF"/><circle cx="94" cy="9" r="7" fill="#FFFFFF"/><circle cx="96" cy="11" r="3.5" fill="#E9ECEF"/></g>` : ''}
      ${eyes(mood)}${brows}
      <ellipse cx="27" cy="60" rx="5" ry="3" fill="rgba(255,143,160,.45)"/><ellipse cx="73" cy="60" rx="5" ry="3" fill="rgba(255,143,160,.45)"/>
      ${mouth(mood)}
      <circle cx="50" cy="87" r="6.5" fill="rgba(229,72,77,.9)"/><circle cx="50" cy="87" r="4.5" fill="#FDF8EC"/><circle cx="50" cy="87" r="2.75" fill="rgba(229,72,77,.9)"/>
    </g>
  </g>
  ${extra}
</svg>`;
}

/** A Pip element. */
export function mascotEl(mood = 'happy', size = 120) {
  const el = h('div', `mascot mood-${mood}`, mascotSVG(mood, size));
  el.style.width = size + 'px';
  el.style.height = size * 1.25 + 'px';
  return el;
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
  row.append(mascotEl(mood, 84), speechBubble(text));
  return row;
}
