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

// ---------- the practice card (original hands, 14 tiles each; same lines as the iOS app's MahjongCard.txt) ----------
const LINES = [
  ['Year', 'FFFF 2026a 222b 666c', 'X', 25],
  ['Year', '2026a 2026b 666c DDDa', 'X', 30],
  ['2468', '22a 444a 66a 888a DDDDa', 'X', 25],
  ['2468', 'FF 222a 444a 666b 888b', 'X', 25],
  ['2468', '2222a 44a 66a 8888b DDb', 'X', 25],
  ['2468', '222a 888a 4444b 6666c', 'X', 25],
  ['2468', 'FF 22a 44a 666b 888b DDc', 'X', 30],
  ['Like Numbers', 'FFFF 3333a 333b 333c', 'X', 25],
  ['Like Numbers', 'FFF 4444a 4444b 444c', 'X', 25],
  ['Like Numbers', '55a 55b 55c NNNN SSSS', 'X', 30],
  ['Quints', 'FFFF 55555a 55555b', 'X', 45],
  ['Quints', 'NNNNN 22222a DDDDb', 'X', 40],
  ['Quints', '77777a 88888a 9999a', 'X', 45],
  ['Consecutive Run', '111a 2222a 333a 4444a', 'X', 25],
  ['Consecutive Run', 'FFF 333a 4444a 5555a', 'X', 25],
  ['Consecutive Run', '55a 66a 777b 888b 9999c', 'X', 25],
  ['Consecutive Run', '1111a 22a 3333b 44b DDc', 'X', 25],
  ['Consecutive Run', '222a 333a 444b 555b NN', 'X', 25],
  ['13579', '111a 333a 5555a DDDDa', 'X', 25],
  ['13579', 'FFF 1111a 333b 5555c', 'X', 25],
  ['13579', '77a 99a 777b 999b DDDDc', 'X', 25],
  ['13579', '11a 55a 99a 1111b 9999b', 'X', 25],
  ['13579', 'NNN 3333a 5555a SSS', 'X', 30],
  ['Winds & Dragons', 'NNNN SSSS DDDa DDDb', 'X', 25],
  ['Winds & Dragons', 'EEEE WWWW DDa DDb DDc', 'X', 25],
  ['Winds & Dragons', 'FFFF NNN EEE DDDDa', 'X', 25],
  ['Winds & Dragons', 'NEWS NNN SSS DDDDa', 'X', 30],
  ['369', '3333a 666a 999a DDDDb', 'X', 25],
  ['369', 'FF 333a 666b 999c DDDa', 'X', 25],
  ['369', '33a 66a 99a 3333b 9999c', 'X', 25],
  ['369', 'FFFF 3333a 6666b 99c', 'X', 30],
  ['Singles & Pairs', '11a 33a 55a 77a 99a NN SS', 'C', 50],
  ['Singles & Pairs', '22a 44a 66a 88a 22b 44b DDc', 'C', 50],
  ['Singles & Pairs', 'NN EE WW SS DDa DDb DDc', 'C', 50],
  ['Singles & Pairs', 'FF 33a 66a 99a 33b 66b 99b', 'C', 50],
];

export const PRACTICE_CARD = LINES
  .map(([family, p, xc, v]) => parseHand(p, { family, concealed: xc === 'C', value: v }))
  .filter(hd => tileCount(hd) === 14);
export const CARD_FAMILIES = [...new Set(PRACTICE_CARD.map(x => x.family))];
export const CARD_TITLE = 'Dojo practice card';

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
