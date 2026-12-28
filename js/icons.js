// Vector icons (no emoji). Two kinds:
//  - icon(name, size): simple glyphs drawn with currentColor, 24×24 viewBox.
//  - brand icons (flame, bolt, star, torii, ...): duotone art matching the iOS design system.

const svg = (vb, body, size, cls = '') =>
  `<svg class="ic ${cls}" viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;

const S = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const F = 'fill="currentColor"';

const GLYPHS = {
  x: `<path ${S} d="M6 6l12 12M18 6L6 18"/>`,
  check: `<path ${S} stroke-width="3.2" d="M5 12.5l4.5 4.5L19 7.5"/>`,
  'chevron-down': `<path ${S} d="M6 9l6 6 6-6"/>`,
  'chevron-left': `<path ${S} d="M15 5l-7 7 7 7"/>`,
  'chevron-right': `<path ${S} d="M9 5l7 7-7 7"/>`,
  'arrow-left': `<path ${S} d="M19 12H5M11 6l-6 6 6 6"/>`,
  'arrow-right': `<path ${S} d="M5 12h14M13 6l6 6-6 6"/>`,
  'arrow-up': `<path ${S} d="M12 19V5M6 11l6-6 6 6"/>`,
  'arrow-down': `<path ${S} d="M12 5v14M6 13l6 6 6-6"/>`,
  swap: `<path ${S} d="M4 8h14l-4-4M20 16H6l4 4"/>`,
  cycle: `<path ${S} d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path ${S} d="M4 3.5V8h4.5M20 20.5V16h-4.5"/>`,
  undo: `<path ${S} d="M9 14L4 9l5-5"/><path ${S} d="M4 9h10a6 6 0 0 1 0 12h-3"/>`,
  refresh: `<path ${S} d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path ${S} d="M20 3.5v5h-5"/>`,
  play: `<path ${F} d="M7 4.8v14.4c0 .8.9 1.3 1.6.9l11.3-7.2c.6-.4.6-1.4 0-1.8L8.6 3.9C7.9 3.5 7 4 7 4.8z"/>`,
  bolt: `<path ${F} d="M13.5 2L4 13.5h6.5L9.5 22 20 9.5h-6.6z"/>`,
  flag: `<path ${F} d="M5 3h1.8v18H5z"/><path ${F} d="M7.5 4h11l-2.6 4.5L18.5 13h-11z"/>`,
  cap: `<path ${F} d="M12 3L1 8.5 12 14l9-4.5V16h2V8.5z"/><path ${F} d="M5.5 12.2v4c0 1.8 3 3.3 6.5 3.3s6.5-1.5 6.5-3.3v-4L12 15.5z"/>`,
  cards: `<rect x="7" y="3" width="13" height="16" rx="2.5" ${F} opacity=".45"/><rect x="4" y="6" width="13" height="16" rx="2.5" ${F}/>`,
  lock: `<rect x="4.5" y="10.5" width="15" height="11" rx="3" ${F}/><path ${S} stroke-width="2.8" d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>`,
  gear: `<path ${F} fill-rule="evenodd" d="M10.3 2h3.4l.5 2.6c.6.2 1.2.5 1.8.9l2.5-.9 1.7 2.9-2 1.8c.1.7.1 1.3 0 2l2 1.8-1.7 2.9-2.5-.9c-.6.4-1.2.7-1.8.9l-.5 2.6h-3.4l-.5-2.6a7 7 0 0 1-1.8-.9l-2.5.9-1.7-2.9 2-1.8a7 7 0 0 1 0-2l-2-1.8 1.7-2.9 2.5.9c.6-.4 1.2-.7 1.8-.9zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" transform="translate(0 1)"/>`,
  bell: `<path ${F} d="M12 2.5a6 6 0 0 0-6 6v4.2L4 16.5h16l-2-3.8V8.5a6 6 0 0 0-6-6z"/><path ${F} d="M9.3 18.5a2.7 2.7 0 0 0 5.4 0z"/>`,
  trophy: `<path ${F} d="M7 3h10v6a5 5 0 0 1-10 0z"/><path ${S} stroke-width="2.2" d="M7 5H3.5v1.5A3.5 3.5 0 0 0 7 10M17 5h3.5v1.5A3.5 3.5 0 0 1 17 10"/><path ${F} d="M10.6 13.5h2.8V17h-2.8z"/><rect x="7" y="17" width="10" height="4" rx="1.4" ${F}/>`,
  lightbulb: `<path ${F} d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/><rect x="8.5" y="18.3" width="7" height="2.2" rx="1.1" ${F}/><rect x="9.8" y="21" width="4.4" height="1.6" rx=".8" ${F}/>`,
  sparkle: `<path ${F} d="M12 2c.6 4.8 2.6 7.6 8 10-5.4 2.4-7.4 5.2-8 10-.6-4.8-2.6-7.6-8-10 5.4-2.4 7.4-5.2 8-10z"/>`,
  warn: `<path ${F} d="M10.3 3.4a2 2 0 0 1 3.4 0l8.4 14.6a2 2 0 0 1-1.7 3H3.6a2 2 0 0 1-1.7-3z"/><path stroke="#fff" stroke-width="2.4" stroke-linecap="round" d="M12 9v5"/><circle cx="12" cy="17.4" r="1.4" fill="#fff"/>`,
  hand: `<path ${F} d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10V4a1.5 1.5 0 0 1 3 0v6V5.5a1.5 1.5 0 0 1 3 0V12V8.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-.6a7 7 0 0 1-5.6-2.8L3.3 14a1.6 1.6 0 0 1 2.4-2.1L8 14z"/>`,
  tap: `<circle cx="12" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2" opacity=".45"/><path ${F} d="M10.5 8.5a1.5 1.5 0 0 1 3 0v4.2l3.6.6a2.4 2.4 0 0 1 2 2.6l-.5 4A2.4 2.4 0 0 1 16.2 22h-4.6a2.4 2.4 0 0 1-2-1.1l-3-4.6a1.5 1.5 0 0 1 2.3-1.9l1.6 1.5z"/>`,
  target: `<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="2" ${F}/>`,
  grid: `<rect x="3" y="3" width="8" height="8" rx="2" ${F}/><rect x="13" y="3" width="8" height="8" rx="2" ${F}/><rect x="3" y="13" width="8" height="8" rx="2" ${F}/><rect x="13" y="13" width="8" height="8" rx="2" ${F}/>`,
  star: `<path ${F} d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/>`,
  coins: `<rect x="2.5" y="6" width="19" height="12" rx="3" ${F}/><circle cx="12" cy="12" r="3.2" fill="#fff" opacity=".85"/>`,
  stop: `<path ${F} d="M8.3 2h7.4L22 8.3v7.4L15.7 22H8.3L2 15.7V8.3z"/><path stroke="#fff" stroke-width="2.4" stroke-linecap="round" d="M12 7v6"/><circle cx="12" cy="16.6" r="1.4" fill="#fff"/>`,
  seal: `<path ${F} d="M12 1.8l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 20.2 9.6 18.4l-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M8 11l2.8 2.8L16 8.6"/>`,
  nosign: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.6"/><path ${S} d="M5.8 5.8l12.4 12.4"/>`,
  calendar: `<rect x="3" y="5" width="18" height="16" rx="3" ${F}/><rect x="3" y="5" width="18" height="5" rx="2" ${F} opacity=".6"/><path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M8 3v4M16 3v4"/><rect x="6.5" y="13" width="3" height="3" rx=".8" fill="#fff"/><rect x="11" y="13" width="3" height="3" rx=".8" fill="#fff"/>`,
  people: `<circle cx="9" cy="7.5" r="3.5" ${F}/><path ${F} d="M2.5 19a6.5 6.5 0 0 1 13 0v1h-13z"/><circle cx="17" cy="8.5" r="2.8" ${F} opacity=".7"/><path ${F} opacity=".7" d="M16.5 13.2A5.2 5.2 0 0 1 22 18.5v1.5h-5v-1a8 8 0 0 0-1.8-5z"/>`,
  people3: `<circle cx="12" cy="6.5" r="3.2" ${F}/><path ${F} d="M6.5 18a5.5 5.5 0 0 1 11 0v1.5h-11z"/><circle cx="5" cy="9" r="2.4" ${F} opacity=".7"/><circle cx="19" cy="9" r="2.4" ${F} opacity=".7"/><path ${F} opacity=".7" d="M1 18a4 4 0 0 1 5.3-3.8A7 7 0 0 0 5 18.5V19H1zM23 18a4 4 0 0 0-5.3-3.8A7 7 0 0 1 19 18.5V19h4z"/>`,
  building: `<path ${F} d="M12 2L2 7.5h20z"/><rect x="2.5" y="19" width="19" height="2.5" rx="1" ${F}/><rect x="4.5" y="9.5" width="2.8" height="8" rx="1" ${F}/><rect x="10.6" y="9.5" width="2.8" height="8" rx="1" ${F}/><rect x="16.7" y="9.5" width="2.8" height="8" rx="1" ${F}/>`,
  brain: `<path ${F} d="M9 3a3.2 3.2 0 0 0-3.2 2.6A3.4 3.4 0 0 0 3.5 9a3.4 3.4 0 0 0 .4 5.6A3.5 3.5 0 0 0 7.5 19a3 3 0 0 0 4.5 1.5V4.2A3.2 3.2 0 0 0 9 3zM15 3a3.2 3.2 0 0 1 3.2 2.6A3.4 3.4 0 0 1 20.5 9a3.4 3.4 0 0 1-.4 5.6A3.5 3.5 0 0 1 16.5 19 3 3 0 0 1 12 20.5V4.2A3.2 3.2 0 0 1 15 3z"/>`,
  house: `<path ${F} d="M12 2.5l10 8.5h-3v10h-5v-6h-4v6H5V11H2z"/>`,
  facebook: `<path ${F} d="M14 22v-8h2.7l.4-3.2H14V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H8V14h2.7v8z"/>`,
  camera: `<path ${F} d="M8.5 4h7l1.6 2.5H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2h2.9z"/><circle cx="12" cy="13" r="3.8" fill="#fff" opacity=".9"/><circle cx="12" cy="13" r="2.2" ${F}/>`,
  search: `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path ${S} stroke-width="3" d="M15.5 15.5L21 21"/>`,
  note: `<path ${F} d="M19 2.5v12.3a3.3 3.3 0 1 1-2-3V7.2l-7 1.6v8a3.3 3.3 0 1 1-2-3V5.3z"/>`,
  dots: `<circle cx="5" cy="12" r="2.4" ${F}/><circle cx="12" cy="12" r="2.4" ${F}/><circle cx="19" cy="12" r="2.4" ${F}/>`,
  sunrise: `<path ${F} d="M5 17a7 7 0 0 1 14 0z"/><path ${S} stroke-width="2.2" d="M12 3v4M4.2 9.2l2 2M19.8 9.2l-2 2M2 20h20"/>`,
  sun: `<circle cx="12" cy="12" r="4.8" ${F}/><path ${S} stroke-width="2.2" d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>`,
  sunset: `<path ${F} d="M5 16a7 7 0 0 1 14 0z"/><path ${S} stroke-width="2.2" d="M2 19h20M7 22h10M12 3v3.5"/><path ${S} stroke-width="2.2" d="M9.5 5L12 7.5 14.5 5"/>`,
  moon: `<path ${F} d="M14.5 2.5a9.5 9.5 0 1 0 7 15.6A8 8 0 0 1 14.5 2.5z"/><path ${F} d="M18 3l.7 1.6 1.6.7-1.6.7L18 7.6l-.7-1.6-1.6-.7 1.6-.7z"/>`,
  phone: `<rect x="6" y="2" width="12" height="20" rx="3" ${F}/><rect x="10" y="18.5" width="4" height="1.4" rx=".7" fill="#fff"/>`,
  chart: `<rect x="3" y="13" width="4.2" height="8" rx="1.3" ${F}/><rect x="9.9" y="8" width="4.2" height="13" rx="1.3" ${F}/><rect x="16.8" y="3" width="4.2" height="18" rx="1.3" ${F}/>`,
  heart: `<path ${F} d="M12 21s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.8 12 21 12 21z"/>`,
  face: `<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="8.8" cy="10" r="1.5" ${F}/><circle cx="15.2" cy="10" r="1.5" ${F}/><path ${S} stroke-width="2.2" d="M8 15c2.4 2.2 5.6 2.2 8 0"/>`,
  'face-meh': `<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3 2.4"/><circle cx="8.8" cy="10" r="1.5" ${F}/><circle cx="15.2" cy="10" r="1.5" ${F}/><path ${S} stroke-width="2.2" d="M8.5 15.5h7"/>`,
  stack: `<path ${F} d="M12 2l10 5-10 5L2 7z"/><path ${F} opacity=".7" d="M4.5 10.8L12 14.5l7.5-3.7L22 12l-10 5-10-5z"/><path ${F} opacity=".45" d="M4.5 15.8L12 19.5l7.5-3.7L22 17l-10 5-10-5z"/>`,
  crown: `<path ${F} d="M2 7.5l5.5 4.5L12 4l4.5 8L22 7.5l-2 11.5H4z"/>`,
  share: `<path ${S} d="M12 15V3M7 8l5-5 5 5"/><path ${S} d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>`,
  book: `<path ${F} d="M11 5.6C8.6 3.9 5.4 3.5 2.6 4.2 2.2 4.3 2 4.6 2 5v13.4c0 .5.5.9 1 .8 2.8-.5 5.6 0 8 1.6zM13 5.6c2.4-1.7 5.6-2.1 8.4-1.4.4.1.6.4.6.8v13.4c0 .5-.5.9-1 .8-2.8-.5-5.6 0-8 1.6z"/>`,
  gift: `<rect x="2.5" y="7" width="19" height="4.6" rx="1.4" ${F}/><path ${F} d="M4 13h7v8.5H5.5A1.5 1.5 0 0 1 4 20zM13 13h7v7a1.5 1.5 0 0 1-1.5 1.5H13z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M12 6.5C10.5 2.5 6.5 1.5 6 4c-.4 2 3 2.6 6 2.5zM12 6.5C13.5 2.5 17.5 1.5 18 4c.4 2-3 2.6-6 2.5z"/>`,
  eye: `<path ${F} fill-rule="evenodd" d="M12 5C6.5 5 2.8 9.2 1.5 12c1.3 2.8 5 7 10.5 7s9.2-4.2 10.5-7C21.2 9.2 17.5 5 12 5zm0 2.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4z"/><circle cx="12" cy="12" r="2.2" ${F}/>`,
  palette: `<path ${F} fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19c1.4 0 2.2-1 2.2-2.1 0-1.300-.9-1.700-.9-2.800 0-1 .8-1.700 1.800-1.700H17a4.500 4.500 0 0 0 4.500-4.500C21.500 6 17.200 2.500 12 2.500zM6.800 13.200a1.600 1.600 0 1 1 0-3.200 1.600 1.600 0 0 1 0 3.200zm2.700-4.500a1.600 1.600 0 1 1 0-3.200 1.600 1.600 0 0 1 0 3.200zm5 0a1.600 1.600 0 1 1 0-3.200 1.600 1.600 0 0 1 0 3.200z"/>`,
  pin: `<path ${F} d="M8 2.500h8a1 1 0 0 1 .6 1.800L15.300 5.300l.6 5 2.600 2.300c.7.600.2 1.800-.7 1.800H13v6l-1 1.800-1-1.800v-6H6.200c-.9 0-1.400-1.200-.7-1.800l2.600-2.300.6-5-1.300-1A1 1 0 0 1 8 2.500z"/>`,
  'pin-off': `<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M8.300 3.500h7.400l-1.500 1.300.7 6 2.700 2.500H6.400l2.700-2.500.7-6z"/><path stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="M12 14v6.500"/>`,
  plus: `<path ${S} d="M12 5v14M5 12h14"/>`,
  minus: `<path ${S} d="M5 12h14"/>`,
  pencil: `<path ${F} d="M15.500 3.500l5 5L8.500 20.500l-5.800 1 .9-5.900z"/>`,
};

export function icon(name, size = 20, cls = '') {
  return svg('0 0 24 24', GLYPHS[name] || '', size, cls);
}

// ---------- brand icons (duotone) ----------

export function flameIcon(active = true, size = 24) {
  const id = 'fl' + (active ? 'a' : 'i');
  const body = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${active
    ? '<stop offset="0" stop-color="#FFB300"/><stop offset=".55" stop-color="#FF8A00"/><stop offset="1" stop-color="#FF5A1F"/>'
    : '<stop offset="0" stop-color="var(--locked-d)"/><stop offset="1" stop-color="var(--locked-d)"/>'}</linearGradient></defs>
    <path fill="url(#${id})" d="M41 0C50.8 22 80.4 34 78.7 62 78.7 86 62.3 100 41 100 19.7 100 3.3 86 3.3 62 3.3 46 11.5 38 21.3 30 22.1 38 24.6 44 29.5 46 29.5 24 34.4 10 41 0Z"/>
    <path transform="translate(41 98) scale(.78) translate(-41 -98)" fill="${active ? '#FFE07A' : 'var(--locked)'}" d="M41 46C45 56 58 62 57 76 57 88 50 96 41 96 32 96 25 88 25 76 25 68 29 64 33 60 33.5 64 35 67 37 68 37 58 38.5 52 41 46Z"/>`;
  return `<svg class="ic" viewBox="0 0 82 100" width="${size * 0.82}" height="${size}" aria-hidden="true">${body}</svg>`;
}

export function boltIcon(active = true, size = 22) {
  const id = 'bo' + (active ? 'a' : 'i');
  return `<svg class="ic" viewBox="0 0 72 100" width="${size * 0.72}" height="${size}" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${active ? '<stop offset="0" stop-color="#FFD23F"/><stop offset="1" stop-color="#F5B100"/>' : '<stop offset="0" stop-color="var(--locked-d)"/><stop offset="1" stop-color="var(--locked-d)"/>'}</linearGradient></defs>
    <path fill="url(#${id})" stroke="${active ? 'rgba(201,140,0,.35)' : 'none'}" stroke-width="2" stroke-linejoin="round" d="M44.6 0 5.8 58H33.1L24.5 100 66.2 40H38.9Z"/></svg>`;
}

export function starIcon(filled = true, size = 20) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 === 0 ? 50 : 24;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
  }
  const p = pts.join(' ');
  return `<svg class="ic star-ic" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <polygon points="${p}" fill="${filled ? 'var(--gold)' : 'var(--locked)'}"/>
    ${filled ? `<polygon points="${p}" fill="#FFE27A" transform="translate(19.5 21.5) scale(.45)"/>` : ''}</svg>`;
}

/** Practice tab: a target with an arrow in it. */
export function targetIcon(active = true, size = 28) {
  const ring = active ? 'var(--red)' : 'var(--locked-d)', face = active ? '#FFFBEF' : '#F1F2F4', arrow = active ? 'var(--jade-d)' : 'var(--locked-d)';
  return `<svg class="ic" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="14" cy="14" r="12" fill="${ring}"/><circle cx="14" cy="14" r="8.5" fill="${face}"/><circle cx="14" cy="14" r="5.25" fill="${ring}"/><circle cx="14" cy="14" r="2.25" fill="${active ? 'var(--gold)' : face}"/>
    <path d="M16.6 11.4L24.700 3.300" stroke="${arrow}" stroke-width="2.400" stroke-linecap="round"/><path fill="${arrow}" d="M14.300 13.700L15.500 9.300 18.700 12.500Z"/></svg>`;
}

/** A gold medal with a tile on it: the icon for parlor points. */
export function pointsIcon(size = 30) {
  return `<svg class="ic points-ic" viewBox="0 0 30 31.500" width="${size}" height="${size * 1.05}" aria-hidden="true">
    <circle cx="15" cy="16.500" r="15" fill="var(--gold-d)"/><circle cx="15" cy="15" r="15" fill="var(--gold)"/><circle cx="15" cy="15" r="11.500" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.800"/>
    <rect x="9.600" y="8" width="10.800" height="13.800" rx="1.800" fill="#FFF8E8"/><path fill="var(--red)" d="M15 11.300l1.100 2.300 2.500.3-1.800 1.700.4 2.500-2.200-1.200-2.200 1.200.4-2.500-1.800-1.700 2.500-.3z"/></svg>`;
}

export function toriiIcon(active = true, size = 28) {
  const red = active ? 'var(--red)' : 'var(--locked-d)', dark = active ? 'var(--red-d)' : '#A9B0BA';
  return `<svg class="ic" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true">
    <path fill="${dark}" d="M0 1Q14 6.4 28 1L26.3 7Q14 9.4 1.7 7Z"/>
    <rect x="3" y="8.8" width="22" height="3.4" rx="1" fill="${red}"/>
    <rect x="5.5" y="7" width="4" height="20" rx="1" fill="${red}"/><rect x="18.5" y="7" width="4" height="20" rx="1" fill="${red}"/>
    <rect x="12.8" y="6" width="2.4" height="4" rx="1" fill="${dark}"/>
    <rect x="4.5" y="25.8" width="6" height="2.4" rx="1.2" fill="${dark}"/><rect x="17.5" y="25.8" width="6" height="2.4" rx="1.2" fill="${dark}"/></svg>`;
}

export function tilesIcon(active = true, size = 28) {
  const back = active ? 'var(--jade)' : 'var(--locked-d)', face = active ? '#FFFBEF' : '#F1F2F4', mark = active ? 'var(--red)' : 'var(--locked-d)';
  return `<svg class="ic" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true">
    <rect x="3.5" y="6.5" width="13" height="17" rx="3.5" fill="${back}" transform="rotate(-12 10 15)"/>
    <g transform="rotate(8 17.5 13.5)">
      <rect x="10.75" y="6.35" width="13.5" height="17.5" rx="3.5" fill="${active ? '#D9CDB2' : 'var(--locked)'}"/>
      <rect x="10.75" y="4.75" width="13.5" height="17.5" rx="3.5" fill="${face}" stroke="${active ? '#E5D9BC' : 'var(--locked)'}" stroke-width="1.2"/>
      <circle cx="17.5" cy="13.5" r="3.75" fill="${mark}"/><circle cx="17.5" cy="13.5" r="2.5" fill="${face}"/><circle cx="17.5" cy="13.5" r="1.3" fill="${mark}"/>
    </g></svg>`;
}

export function scrollIcon(active = true, size = 28, mono = false) {
  const paper = mono ? 'rgba(255,255,255,.95)' : active ? '#FFF1CF' : '#F1F2F4';
  const rod = mono ? 'rgba(255,255,255,.75)' : active ? '#B0702A' : 'var(--locked-d)';
  const ink = mono ? 'rgba(0,0,0,.25)' : active ? 'var(--blue)' : 'var(--locked-d)';
  return `<svg class="ic" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true">
    <rect x="5" y="4" width="18" height="20" rx="2" fill="${paper}" stroke="${mono ? 'none' : active ? '#EBCF8E' : 'var(--locked)'}" stroke-width="1.2"/>
    <rect x="9" y="8.5" width="10" height="2" rx="1" fill="${ink}"/><rect x="8" y="13" width="12" height="2" rx="1" fill="${ink}" opacity=".55"/><rect x="8" y="17.5" width="12" height="2" rx="1" fill="${ink}" opacity=".55"/>
    <rect x="2.5" y="2" width="23" height="4" rx="2" fill="${rod}"/><rect x="2.5" y="22" width="23" height="4" rx="2" fill="${rod}"/></svg>`;
}

export function profileIcon(active = true, size = 28) {
  const main = active ? 'var(--purple)' : 'var(--locked-d)';
  return `<svg class="ic" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true">
    <clipPath id="pc${active ? 1 : 0}"><circle cx="14" cy="14" r="13"/></clipPath>
    <g clip-path="url(#pc${active ? 1 : 0})"><circle cx="14" cy="14" r="13" fill="${active ? '#EDE5FE' : 'var(--locked)'}"/>
    <circle cx="14" cy="10.5" r="4.5" fill="${main}"/><rect x="6" y="16" width="16" height="10" rx="5" fill="${main}"/></g></svg>`;
}

export function crownIcon(color = '#fff', size = 30) {
  return `<svg class="ic" viewBox="0 0 30 22" width="${size}" height="${size * 22 / 30}" aria-hidden="true">
    <path fill="${color}" stroke="rgba(0,0,0,.12)" d="M0 5.5L8.1 12.1 15 0 21.9 12.1 30 5.5 27 22H3Z"/></svg>`;
}

export function gemIcon(active = true, size = 24) {
  const main = active ? 'var(--jade)' : 'var(--locked-d)', light = active ? '#6FE0BD' : 'var(--locked)';
  return `<svg class="ic" viewBox="0 0 24 20.6" width="${size}" height="${size * 0.86}" aria-hidden="true">
    <path fill="${main}" d="M5.3 0H18.7L24 6.6 12 20.6 0 6.6Z"/><path fill="${light}" d="M5.3 0 12 6.6 18.7 0Z"/><path fill="${light}" opacity=".55" d="M0 6.6H12V20.6Z"/></svg>`;
}

// ---------- belts ----------

export const BELTS = [
  { name: 'White belt', minXP: 0, color: '#E9ECEF' }, { name: 'Yellow belt', minXP: 100, color: '#F5C518' },
  { name: 'Orange belt', minXP: 250, color: '#FF8A00' }, { name: 'Green belt', minXP: 500, color: '#14A37F' },
  { name: 'Blue belt', minXP: 900, color: '#2F7BE0' }, { name: 'Brown belt', minXP: 1400, color: '#8B5A2B' },
  { name: 'Black belt', minXP: 2000, color: '#1F2329' },
];
export const beltFor = xp => [...BELTS].reverse().find(b => xp >= b.minXP) || BELTS[0];
export const nextBelt = b => BELTS.find(x => x.minXP > b.minXP) || null;

export function beltIcon(belt, size = 44) {
  const c = belt.color, k = 'rgba(0,0,0,.16)';
  return `<svg class="ic" viewBox="0 0 44 33" width="${size}" height="${size * 0.75}" aria-hidden="true">
    <g transform="translate(22 16.5)">
      <rect x="-3.5" y="2" width="5.7" height="18.5" rx="2.85" fill="${c}" stroke="${k}" transform="rotate(18)"/>
      <rect x="-2.2" y="2" width="5.7" height="18.5" rx="2.85" fill="${c}" stroke="${k}" transform="rotate(-18)"/>
      <rect x="-22" y="-5.7" width="44" height="11.4" rx="5.7" fill="${c}" stroke="${k}"/>
      <rect x="-5.7" y="-6.6" width="11.4" height="13.2" rx="2.6" fill="${c}" stroke="rgba(0,0,0,.2)"/>
    </g></svg>`;
}

// ---------- unit banner glyphs (white art on the colored banner) ----------

export function unitIcon(id, size = 36, shade = 'rgba(0,0,0,.18)') {
  const w = (b, vb = '0 0 40 40') => `<svg class="ic" viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true">${b}</svg>`;
  const tri = (x, y, rot, fill) => `<path d="M-4 -3.5H4L0 3.5Z" fill="${fill}" transform="translate(${x} ${y}) rotate(${rot})"/>`;
  switch (id) {
    case 'u1': case 'a1':
      return w([-1, 0, 1].map((k, i) => `<g transform="translate(${20 + k * 8} ${21 + Math.abs(k) * 1.5}) rotate(${k * 16} 0 10)">
        <rect x="-7.5" y="-8" width="15" height="20" rx="4" fill="${shade}"/><rect x="-7.5" y="-10" width="15" height="20" rx="4" fill="#fff"/>
        <circle cx="0" cy="0" r="3" fill="${['var(--red)', 'var(--blue)', 'var(--jade)'][i]}"/></g>`).join(''));
    case 'a2':
      return w(`<g transform="rotate(-6 20 20)"><rect x="7" y="5" width="30" height="34" rx="5" fill="${shade}"/><rect x="5" y="3" width="30" height="34" rx="5" fill="#fff"/>
        ${[[10, 6], [7, 9], [9, 5], [6, 9]].map(([a, b], i) => `<rect x="9" y="${9 + i * 7}" width="${a}" height="3" rx="1.5" fill="${['#1E8A4C', '#D2332F', '#2357A6', '#1E8A4C'][i]}"/><rect x="${11 + a}" y="${9 + i * 7}" width="${b}" height="3" rx="1.5" fill="${['#D2332F', '#2357A6', '#1E8A4C', '#2357A6'][i]}"/>`).join('')}</g>`);
    case 'a3':
      return w(`<path d="M7.2 14.5A14 14 0 0 1 28.5 8.1" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M32.8 25.5A14 14 0 0 1 11.5 31.9" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
        ${tri(33, 12, -70, '#fff')}${tri(7, 28, 110, '#fff')}<rect x="14" y="12" width="12" height="16" rx="3" fill="#fff"/><circle cx="20" cy="20" r="2.5" fill="var(--red)"/>`);
    case 'u2':
      return w(`<g transform="translate(4 3)"><path d="M6.4 0H25.6Q25.6 18.6 16 19.8 6.4 18.6 6.4 0Z" fill="${shade}" transform="translate(0 2)"/>
        <path d="M6.4 0H25.6Q25.6 18.6 16 19.8 6.4 18.6 6.4 0Z" fill="#fff"/><ellipse cx="4.8" cy="6.8" rx="4.8" ry="4.8" fill="none" stroke="#fff" stroke-width="2.4"/><ellipse cx="27.2" cy="6.8" rx="4.8" ry="4.8" fill="none" stroke="#fff" stroke-width="2.4"/>
        <rect x="13.8" y="18.5" width="4.5" height="8" fill="#fff"/><rect x="7.7" y="27" width="16.6" height="6.8" rx="2" fill="#fff"/>
        <path fill="var(--gold)" d="M16 4l1.6 3.2 3.5.5-2.5 2.4.6 3.5L16 11.9l-3.2 1.7.6-3.5-2.5-2.4 3.5-.5z"/></g>`);
    case 'u3':
      return w(`<g transform="translate(2 6)"><path d="M18 3.9Q9 -1 0 1.7V25.8Q9 23 18 28 27 23 36 25.8V1.7Q27 -1 18 3.9Z" fill="${shade}" transform="translate(0 2)"/>
        <path d="M18 3.9Q9 -1 0 1.7V25.8Q9 23 18 28 27 23 36 25.8V1.7Q27 -1 18 3.9Z" fill="#fff"/><rect x="17.25" y="4" width="1.5" height="22" fill="${shade}"/>
        ${[0, 1, 2].map(i => `<rect x="6" y="${9 + i * 5}" width="8" height="2" rx="1" fill="var(--red)" opacity=".7"/><rect x="22" y="${9 + i * 5}" width="8" height="2" rx="1" fill="var(--blue)" opacity=".7"/>`).join('')}</g>`);
    case 'u5': case 'a5':
      return w(`<g transform="translate(3 3)">${[10, 16, 22, 30].map((hh, i) => `<rect x="${i * 9}" y="${34 - hh}" width="6" height="${hh}" rx="2" fill="#fff"/><rect x="${i * 9}" y="${34 - hh}" width="6" height="4" rx="2" fill="${['var(--jade)', 'var(--blue)', 'var(--gold)', 'var(--red)'][i]}"/>`).join('')}
        <path d="M2 22L30 2" stroke="var(--gold)" stroke-width="2.6" stroke-linecap="round"/>${tri(30, 2, 145, 'var(--gold)')}</g>`);
    case 'u6': case 'a6':
      return w(`<g transform="translate(2 9)"><path d="M0 11Q18 -1 36 11 18 23 0 11Z" fill="${shade}" transform="translate(0 2)"/><path d="M0 11Q18 -1 36 11 18 23 0 11Z" fill="#fff"/>
        <circle cx="18" cy="11" r="7.5" fill="var(--blue)"/><circle cx="18" cy="11" r="3.5" fill="#1D2A44"/><circle cx="20.5" cy="8.5" r="1.5" fill="#fff"/></g>`);
    default:
      return w(`<circle cx="20" cy="20" r="16" fill="#fff"/><circle cx="20" cy="20" r="11.5" fill="var(--red)"/><circle cx="20" cy="20" r="7" fill="#fff"/><circle cx="20" cy="20" r="3" fill="var(--red)"/>
        <rect x="19" y="10.5" width="20" height="3" rx="1.5" fill="rgba(0,0,0,.36)" transform="rotate(-40 29 12)"/>${tri(37, 5, 50, 'var(--gold)')}`);
  }
}

/** Daily goal ring. */
export function goalRing(progress, size = 28, lw = 5) {
  const r = (size - lw) / 2, c = 2 * Math.PI * r, done = progress >= 1;
  return `<svg class="ic goal-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${lw}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${done ? 'var(--gold)' : 'var(--jade)'}" stroke-width="${lw}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, progress))}" transform="rotate(-90 ${size / 2} ${size / 2})" style="transition:stroke-dashoffset .6s var(--spring)"/>
    ${done ? `<path d="M${size * 0.3} ${size * 0.52}l${size * 0.14} ${size * 0.14} ${size * 0.26}-${size * 0.3}" fill="none" stroke="var(--gold)" stroke-width="${size * 0.11}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`;
}

// ---------- the onboarding plan (PlanIcons.swift), on a 28-point grid ----------
const plan = (size, body) => `<svg class="plan-ic" width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true">${body}</svg>`;
/** Level: three rising bars with a star on the tallest. */
export const levelIcon = (size = 28) => plan(size, [0, 1, 2].map(i => { const ht = 8 + i * 6, x = 3 + i * 8, y = 25 - ht; return `<rect x="${x}" y="${y + 1.4}" width="6.5" height="${ht}" rx="2.5" fill="var(--purple)" opacity=".55"/><rect x="${x}" y="${y}" width="6.5" height="${ht}" rx="2.5" fill="${i === 2 ? 'var(--purple)' : '#B59CF0'}"/>`; }).join('')
  + '<path fill="var(--gold)" d="M22.300-.6l1.300 2.600 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z"/>');
/** Practice time: a little alarm clock. */
export const alarmIcon = (size = 28) => plan(size, [-1, 1].map(s => `<circle cx="${14 + s * 7.5}" cy="4.500" r="3.500" fill="var(--gold)"/><rect x="${12.9 + s * 7}" y="22.500" width="2.200" height="5" rx="1.100" fill="var(--red-d)" transform="rotate(${-s * 35} ${14 + s * 7} 25)"/>`).join('')
  + '<circle cx="14" cy="16.200" r="10.500" fill="var(--red-d)"/><circle cx="14" cy="15" r="10.500" fill="var(--red)"/><circle cx="14" cy="15" r="7.500" fill="#FFFBEF"/><path d="M14 15V10M14 15l3.800 2.200" stroke="#243041" stroke-width="2" stroke-linecap="round"/><circle cx="14" cy="15" r="1.300" fill="var(--gold)"/>');
/** No set needed: a phone with a tile on its screen. */
export const phoneTileIcon = (size = 28) => plan(size, '<rect x="6" y="2.500" width="16" height="25" rx="4.500" fill="#1F2A3A"/><rect x="6" y="1.500" width="16" height="25" rx="4.500" fill="#243041"/><rect x="7.750" y="4" width="12.500" height="20" rx="2.600" fill="var(--jade)"/><rect x="11.750" y="4.900" width="4.500" height="1.400" rx=".7" fill="#243041"/><g transform="rotate(-8 14 15.500)"><rect x="10.250" y="11.300" width="7.500" height="10" rx="1.600" fill="#D9CDB2"/><rect x="10.250" y="10.500" width="7.500" height="10" rx="1.600" fill="#FFFBEF"/><circle cx="14" cy="15.500" r="2.200" fill="var(--red)"/><circle cx="14" cy="15.500" r="1.300" fill="#FFFBEF"/></g>');
