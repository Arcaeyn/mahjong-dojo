// American Mah Jongg card lines.
// The web app ships an ORIGINAL practice card. It is not the National Mah Jongg League card:
// buy the real card each year at nationalmahjonggleague.org.
//
// Pattern notation: groups separated by spaces. A trailing a/b/c is the suit "color"
// (same letter = same suit, different letters = different suits). F Flower, N E W S winds,
// D dragon (matches its group's suit: Crak→Red, Dot→Soap, Bam→Green), 0 = Soap used as zero.

import { h } from './dom.js';

export const CARD_SUIT_COLORS = ['#1E8A4C', '#D2332F', '#2357A6'];

export function parseHand(pattern, { family = '', concealed = false, value = 25 } = {}) {
  const groups = pattern.trim().split(/\s+/).map(tok => {
    let text = tok, suit = null;
    const last = tok[tok.length - 1];
    if ('abc'.includes(last)) { suit = 'abc'.indexOf(last); text = tok.slice(0, -1); }
    else if (/[0-9D]/.test(tok)) suit = 0;
    return { text, suit };
  });
  const id = family + '|' + groups.map(g => g.text + (g.suit == null ? '' : g.suit)).join(' ');
  return { id, family, groups, concealed, value };
}

/** Inline form used in lessons: "FF 2222a 4444a 6666a|X|25". */
export function inlineHand(s) {
  const p = s.split('|').map(x => x.trim());
  return parseHand(p[0], { concealed: p[1] === 'C', value: p[2] ? +p[2] : 25 });
}

export const tileCount = hand => hand.groups.reduce((a, g) => a + g.text.length, 0);
export const hasSingles = hand => hand.family.toLowerCase().includes('singles');

/** Concrete tile types, given which real suit each letter maps to (0 Crak, 1 Dot, 2 Bam). */
export function handTiles(hand, suits = [0, 2, 1]) {
  const out = [];
  for (const g of hand.groups) {
    const suit = suits[Math.min(2, g.suit ?? 0)];
    for (const ch of g.text) {
      if (ch === 'F') out.push(34);
      else if (ch === 'N') out.push(30);
      else if (ch === 'E') out.push(27);
      else if (ch === 'W') out.push(29);
      else if (ch === 'S') out.push(28);
      else if (ch === '0') out.push(31);
      else if (ch === 'D') out.push([33, 31, 32][suit]);
      else if (/[1-9]/.test(ch)) out.push(suit * 9 + (+ch) - 1);
    }
  }
  return out;
}

/** Tiles that a Joker could legally stand in for: groups of 3+ identical tiles. */
export const jokerableSlots = hand => hand.groups.reduce((a, g) => a + (g.text.length >= 3 && new Set(g.text).size === 1 ? g.text.length : 0), 0);

export function randomSuits() {
  const a = [0, 1, 2];
  for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- the practice card (original hands, 14 tiles each) ----------
const LINES = [
  ['2468', 'FF 2222a 4444a 6666a', 'X', 25],
  ['2468', 'FF 2222a 4444b 6666c', 'X', 25],
  ['2468', '222a 4444a 666a 8888a', 'X', 25],
  ['2468', '22a 444a 66a 888a DDDDa', 'X', 25],
  ['2468', '2468a 2468b 222c 888c', 'X', 30],
  ['Like Numbers', 'FF 5555a 5555b 5555c', 'X', 25],
  ['Like Numbers', '1111a 111b 1111c FFF', 'X', 30],
  ['Consecutive Run', '11a 222a 3333a 444a 55a', 'X', 25],
  ['Consecutive Run', 'FF 4444a 5555b 6666c', 'X', 25],
  ['Consecutive Run', '111a 222b 3333c DDDDc', 'X', 25],
  ['13579', '11a 333a 5555a 777a 99a', 'X', 25],
  ['13579', '111a 3333b 555c 7777a', 'X', 25],
  ['13579', 'FF 1111a 9999a 33b 55b', 'X', 30],
  ['369', '333a 666a 9999a DDDDa', 'X', 25],
  ['369', '333a 666a 9999b DDDDb', 'X', 25],
  ['369', 'FF 3333a 6666b 9999c', 'X', 25],
  ['Winds & Dragons', 'NNN EEEE WWWW SSS', 'X', 25],
  ['Winds & Dragons', 'NN EEE WWW SS DDDD', 'X', 30],
  ['Winds & Dragons', 'FF DDDDa DDDDb DDDDc', 'X', 25],
  ['Quints', '11111a 22222b 3333c', 'X', 40],
  ['Quints', 'FF 55555a 55555b 22c', 'X', 45],
  ['Singles & Pairs', 'FF 11a 22a 33b 44b 55c DDc', 'C', 50],
  ['Singles & Pairs', 'NN EE WW SS 22a 44b 66c', 'C', 50],
];

export const PRACTICE_CARD = LINES
  .map(([family, p, xc, v]) => parseHand(p, { family, concealed: xc === 'C', value: v }))
  .filter(hd => tileCount(hd) === 14);
export const CARD_FAMILIES = [...new Set(PRACTICE_CARD.map(x => x.family))];
export const CARD_TITLE = 'Practice card';

// ---------- rendering ----------

function groupColor(g) {
  if (g.suit == null || !/[0-9D]/.test(g.text)) return 'var(--ink)';
  return CARD_SUIT_COLORS[Math.min(2, g.suit)];
}

/** A line that looks like a line on the yearly card. opts: { showFamily, compact, plain, dark } */
export function cardLineEl(hand, { showFamily = false, compact = false, plain = false, dark = false } = {}) {
  const el = h('div', 'card-line' + (compact ? ' compact' : '') + (plain ? ' plain' : '') + (dark ? ' dark' : ''));
  const left = h('div', 'cl-left');
  if (showFamily) left.append(h('div', 'cl-family', hand.family.toUpperCase()));
  const gs = h('div', 'cl-groups');
  for (const g of hand.groups) {
    const s = h('span', 'cl-g', g.text);
    s.style.color = dark && groupColor(g) !== 'var(--ink)' ? ['#7BE3A6', '#FF8A80', '#8FB8FF'][Math.min(2, g.suit)] : dark ? '#fff' : groupColor(g);
    gs.append(s);
  }
  left.append(gs);
  const chars = hand.groups.reduce((a, g) => a + g.text.length, 0) + hand.groups.length;
  gs.style.setProperty('--chars', chars);
  const val = h('div', 'cl-val' + (hand.concealed ? ' c' : ''), `${hand.concealed ? 'C' : 'X'}${hand.value}`);
  el.append(left, val);
  el.setAttribute('aria-label', hand.groups.map(g => g.text).join(' ') + (hand.concealed ? ', concealed, ' : ', exposed, ') + hand.value + ' points');
  return el;
}
