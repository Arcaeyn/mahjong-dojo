// Drawn table-setup scenes for lessons, on a felt panel with a wooden rim.
import { h } from './dom.js';
import { tileEl } from './tiles.js';
import { icon } from './icons.js';

const back = (w, cls = '') => { const t = tileEl(0, { back: true, cls: 'art-back ' + cls }); t.style.setProperty('--w', w + 'px'); return t; };
const face = (t, w) => { const el = tileEl(t, { noLabel: true }); el.style.setProperty('--w', w + 'px'); return el; };
const row = (cls, kids) => { const r = h('div', cls); kids.forEach(k => r.append(k)); return r; };
const cap = txt => h('div', 'art-cap', txt);

function wallRow(n, label) {
  const top = row('art-row', Array.from({ length: n }, () => back(26)));
  const bottom = row('art-row under', Array.from({ length: n }, () => back(26)));
  const stack = h('div', 'art-stack'); stack.append(bottom, top);
  return [stack, cap(label)];
}

export function setupArt(kind) {
  const el = h('div', 'setup-art felt-panel' + (kind === 'square' ? ' tall' : ''));
  const inner = h('div', 'art-inner');
  el.append(inner);
  const add = (...k) => k.flat().forEach(x => inner.append(x));
  switch (kind) {
    case 'wash': {
      const pile = h('div', 'art-wash');
      for (let i = 0; i < 16; i++) {
        const b = back(30);
        b.style.transform = `translate(${(i * 37) % 200 - 100}px, ${(i * 53) % 110 - 55}px) rotate(${(i * 47) % 180 - 90}deg)`;
        pile.append(b);
      }
      pile.append(h('div', 'art-wash-ic', icon('cycle', 54)));
      add(pile);
      break;
    }
    case 'wall': add(wallRow(9, 'Each player: 19 stacks long, 2 high')); break;
    case 'wall17': add(wallRow(9, 'Each player: 17 stacks long, 2 high')); break;
    case 'square': {
      const sq = h('div', 'art-square');
      ['b', 't', 'r', 'l'].forEach(side => sq.append(row('art-wall ' + side, Array.from({ length: 12 }, () => back(12)))));
      ['You', 'Right', 'Across', 'Left'].forEach((n, i) => sq.append(h('div', 'art-seat s' + i, n)));
      sq.append(h('div', 'art-mid', 'Walls pushed<br>together'));
      add(sq);
      break;
    }
    case 'dice': {
      const dice = h('div', 'art-dice');
      dice.append(h('div', 'die d4', '<i></i><i></i><i></i><i></i>'), h('div', 'die d3', '<i></i><i></i><i></i>'));
      const r = row('art-row', Array.from({ length: 9 }, (_, i) => back(22, i >= 7 ? 'split' : '')));
      add(dice, r, cap('East rolls, counts stacks, and splits the wall'));
      break;
    }
    case 'deal': {
      const wall = row('art-row', Array.from({ length: 8 }, (_, i) => back(24, i < 2 ? 'taken' : '')));
      const groups = row('art-groups', [0, 1, 2].map(() => row('art-row', Array.from({ length: 4 }, () => back(18)))));
      add(wall, h('div', 'art-arrow', icon('arrow-down', 22)), groups, cap('4 tiles at a time, 3 rounds, then 1 more'));
      break;
    }
    case 'rack': {
      const ex = h('div', 'art-exposed');
      ex.append(row('art-row', [22, 22, 22].map(t => face(t, 22))), row('art-row', [31, 31, 35].map(t => face(t, 22))));
      const rack = h('div', 'art-rack');
      rack.append(row('art-row', [1, 1, 3, 4, 13, 13, 13, 21, 21, 34, 35].map(t => face(t, 24))), h('div', 'art-rack-wood'));
      add(ex, h('div', 'art-small', 'exposures on top, face up'), rack, h('div', 'art-small', 'your tiles stand on the rack, facing you'));
      break;
    }
    case 'discards': {
      add(row('art-row wrap', [4, 22, 30, 9, 17, 33, 2, 25, 28, 14, 6].map(t => face(t, 24))), cap('Discards go face up in the middle. Say each one out loud.'));
      break;
    }
    case 'deadWall': {
      const top = row('art-row', Array.from({ length: 7 }, (_, i) => i === 2 ? face(12, 26) : back(26)));
      const bottom = row('art-row under', Array.from({ length: 7 }, () => back(26)));
      const stack = h('div', 'art-stack'); stack.append(bottom, top);
      add(stack, cap('Dead wall: 7 stacks set aside. Flip the 3rd top tile: the dora indicator.'));
      break;
    }
  }
  return el;
}
