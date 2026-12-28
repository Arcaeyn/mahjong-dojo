// Tile set screens: the picker, the Profile card, the "next tile set" strip on Parlors and the
// welcome gift that hands out Sakura after the tour (port of TileSetViews.swift).
import { h } from './dom.js';
import { icon, pointsIcon } from './icons.js';
import { sfx, haptic, confetti, pop, shake } from './fx.js';
import { sheet, sheetHead } from './ui.js';
import { mascotEl } from './mascot.js';
import { tileEl } from './tiles.js';
import { TILE_SETS, GIFT, activeSet, nextSet } from './tilesets.js';
import * as S from './state.js';
import { P } from './state.js';

/** Three tiles fanned out: the back, the 1 Bam and the 5 Dot of a set. */
export function setPreview(set, w = 40) {
  const el = h('span', 'set-preview');
  el.style.setProperty('--pw', w + 'px');
  el.append(tileEl(0, { back: true, set: set.id }), tileEl(18, { noLabel: true, set: set.id }), tileEl(13, { noLabel: true, set: set.id }));
  return el;
}

/** Every set, what it costs in parlor points, and which one you're wearing. */
export function tileSetsSheet(onClose) {
  sfx.select();
  sheet((sh, close) => {
    sh.classList.add('tall');
    const grid = h('div', 'set-grid');
    sh.append(sheetHead('Tile sets', 'Win in the parlors to unlock more.', close), grid);
    const render = () => {
      grid.innerHTML = '';
      const owned = S.ownedSets();
      for (const set of TILE_SETS) {
        const own = owned.has(set.id), on = activeSet().id === set.id;
        const c = h('button', 'set-cell lip-card' + (on ? ' on' : '') + (own ? '' : ' locked'));
        const art = h('div', 'sc-art'); art.append(setPreview(set, 40));
        if (!own) art.append(h('span', 'sc-lock', icon('lock', 15)));
        c.append(art, h('b', '', set.name), h('span', 'sc-state', on ? `<i class="wearing">${icon('check', 12)} Wearing</i>` : own ? '<i class="use">Tap to use</i>'
          : set.unlock != null ? `${pointsIcon(14)} ${set.unlock} points` : `${icon('gift', 13)} ${set.giftNote}`));
        c.setAttribute('aria-label', `${set.name}. ${on ? 'Wearing' : own ? 'Owned' : set.unlock != null ? `Unlocks at ${set.unlock} points` : set.giftNote}`);
        c.onclick = () => {
          if (!own) { sfx.bad(); haptic.error(); shake(c); return; }
          sfx.select(); haptic.tap(); S.equipSet(set.id); render();
        };
        grid.append(c);
      }
    };
    render();
  }, { onClose });
}

/** Profile card: the set you're wearing and how many you have. */
export function tileSetsCard(rerender) {
  const b = h('button', 'lip-card sets-card'), set = activeSet();
  b.append(setPreview(set, 30), h('span', 'grow', `<b>Tile sets</b><small>${set.name} · ${S.ownedSets().size} of ${TILE_SETS.length} unlocked</small>`), h('span', 'chev', icon('chevron-right', 16)));
  b.onclick = () => tileSetsSheet(rerender);
  return b;
}

/** Slim strip on Parlors: the next tile set and how many points until it's yours. */
export function nextSetStrip(rerender) {
  const next = nextSet(P.rating, S.ownedSets());
  const b = h('button', 'next-set');
  b.append(setPreview(next || activeSet(), 18));
  b.insertAdjacentHTML('beforeend', (next
    ? `<span class="grow"><small>Next tile set</small><b>${next.name}</b></span><span class="ns-pts">${pointsIcon(15)}<b>${next.unlock}</b> · ${Math.max(0, next.unlock - P.rating)} to go</span>`
    : '<span class="grow"><b>Every tile set unlocked</b></span><span class="ns-change">Change</span>') + `<span class="chev">${icon('chevron-right', 13)}</span>`);
  b.onclick = () => tileSetsSheet(rerender);
  return b;
}

const PINK_BOX = `<svg class="gift-box" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="13" y="54" width="94" height="67" rx="10" fill="#C94F78"/><rect x="13" y="50" width="94" height="67" rx="10" fill="#F27BA0"/>
  <rect x="6" y="36" width="108" height="24" rx="7" fill="#FF97B8"/><rect x="52" y="36" width="16" height="81" fill="#F6C744"/><g fill="none" stroke="#F6C744" stroke-width="7"><ellipse cx="44" cy="25" rx="15" ry="10" transform="rotate(25 44 25)"/><ellipse cx="76" cy="25" rx="15" ry="10" transform="rotate(-25 76 25)"/></g><circle cx="60" cy="29" r="6" fill="#E5A92C"/></svg>`;

/** "A gift just for you": opens once, after the tour, and puts Sakura on every tile. */
export function giftPopup(host, onDone) {
  const ov = h('div', 'popup-ov gift-popup');
  const card = h('div', 'popup');
  const title = h('h3', '', 'A gift just for you'), text = h('p', '', 'Thanks for joining the dojo. Pip picked out something special.');
  const art = h('div', 'gp-art', PINK_BOX), pip = h('div', 'gp-pip');
  pip.append(mascotEl('happy', 46), h('b', '', 'Go on, open it!'));
  const btn = h('button', 'chunky gold', 'Open my gift');
  card.append(title, text, art, pip, btn);
  ov.append(card); host.append(ov);
  ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); pop(card);
  let opened = false;
  btn.onclick = () => {
    if (opened) { sfx.select(); ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => { ov.remove(); onDone && onDone(); }; return; }
    opened = true;
    sfx.levelUp(); haptic.success();
    S.claimTileGift();
    title.textContent = 'Sakura tiles are yours!';
    text.textContent = 'Every tile in the app now wears cherry blossoms. Win in the parlors to unlock four more sets.';
    art.innerHTML = '';
    [0, 9, 18, 27, 33].forEach((t, i) => { const e = tileEl(t, { noLabel: true, set: GIFT }); art.append(e); pop(e, i * 60); });
    pip.innerHTML = ''; pip.append(mascotEl('cheer', 46), h('b', '', 'Change sets anytime in Profile.'));
    btn.className = 'chunky primary'; btn.textContent = "Let's go";
    confetti(art, 34);
  };
}
