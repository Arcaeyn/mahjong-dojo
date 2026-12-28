// The bubbles beside the first lesson, the 12 Days of Christmas sheet and Pip's wardrobe
// (port of EventBubbles.swift).
import { h } from './dom.js';
import { icon } from './icons.js';
import { sfx, haptic, confetti, pop } from './fx.js';
import { sheet } from './ui.js';
import { mascotEl, redressPips } from './mascot.js';
import { tileEl } from './tiles.js';
import { setPreview } from './tilescreens.js';
import * as E from './events.js';
import { dailyDoneToday } from './state.js';

/** A wrapped present drawn with shapes. */
const giftBox = (size, ribbon = 'var(--gold)', box = 'var(--red)') => `<svg class="ic" viewBox="0 0 30 30" width="${size}" height="${size}" aria-hidden="true"><rect x="3" y="11.500" width="24" height="17" rx="3" fill="${box}"/><rect x="1" y="6.500" width="28" height="7" rx="3" fill="${box}"/><rect x="1" y="6.500" width="28" height="7" rx="3" fill="#fff" opacity=".12"/>
  <rect x="12.500" y="6" width="5" height="22.500" fill="${ribbon}"/><rect x="1" y="8.800" width="28" height="2.500" fill="${ribbon}"/><ellipse cx="10.500" cy="4" rx="4.500" ry="3" fill="${ribbon}" transform="rotate(25 10.500 4)"/><ellipse cx="19.500" cy="4" rx="4.500" ry="3" fill="${ribbon}" transform="rotate(-25 19.500 4)"/><circle cx="15" cy="5" r="2.300" fill="${ribbon}"/></svg>`;
const snow = (k, color) => `<span class="snow" aria-hidden="true">${Array.from({ length: k }, (_, i) => `<i style="left:${(i * 61.8) % 100}%;--s:${2.4 + (i % 3) * 1.2}px;background:${color};animation-duration:${(14 + (i % 3) * 5) / 2}s;animation-delay:${-(i * 1.618) % 12}s"></i>`).join('')}</span>`;

/** Daily Hands on top, the holiday gift under it. */
export function eventBubbles({ launchDaily, openXmas }) {
  const el = h('div', 'event-bubbles'); el.dataset.tour = 'bubbles';
  const done = dailyDoneToday();
  const d = h('button', 'ev-bubble daily' + (done ? ' done' : ''), done ? icon('check', 26) : '<span class="ev-tiles"></span>');
  if (!done) { d.firstChild.append(tileEl(4, { noLabel: true }), tileEl(33, { noLabel: true })); d.insertAdjacentHTML('beforeend', '<i class="ev-dot"></i>'); }
  d.insertAdjacentHTML('beforeend', '<em>DAILY</em>');
  d.setAttribute('aria-label', done ? 'Daily Hands: played today' : "Daily Hands: play today's hand");
  d.onclick = e => { e.stopPropagation(); sfx.select(); haptic.tap(); launchDaily(); };
  el.append(d);
  if (E.xmasActive()) {
    const ready = E.giftReady(), n = E.giftsOpened();
    const x = h('button', 'ev-bubble xmas' + (ready ? ' ready' : ''), `${snow(7, 'rgba(47,123,224,.35)')}${giftBox(30)}${ready ? '<i class="ev-dot"></i>' : ''}<em>${n}/12</em>`);
    x.setAttribute('aria-label', `12 Days of Christmas: ${n} of 12 gifts opened${ready ? ', a gift is ready' : ''}`);
    x.onclick = e => { e.stopPropagation(); sfx.select(); haptic.tap(); openXmas(); };
    el.append(x);
  }
  return el;
}

/** Pick Pip's hat and neckwear from what's been unwrapped. */
function wardrobePicker() {
  const el = h('div', 'wardrobe');
  const render = () => {
    el.innerHTML = '<h2>Dress Pip</h2>';
    const look = E.currentLook();
    for (const [title, slot] of [['Hats', 'hat'], ['Scarves & more', 'neck']]) {
      const items = Object.keys(E.PIP_ITEMS).filter(k => E.itemSlot(k) === slot && E.ownsItem(k));
      el.append(h('div', 'list-head', title.toUpperCase()));
      if (!items.length) { el.append(h('p', 'wd-empty', slot === 'neck' ? 'Unwrap gifts to find scarves and more.' : 'Unwrap gifts to find hats.')); continue; }
      const row = h('div', 'wd-row');
      for (const id of [null, ...items]) {
        const c = h('button', 'wd-chip lip-card' + (look[slot] === id ? ' sel' : ''));
        const art = h('span', 'wd-art ' + slot);
        if (id) art.append(mascotEl('happy', slot === 'hat' ? 34 : 42, { look: { hat: null, neck: null, [slot]: id } })); else art.innerHTML = icon('nosign', 26);
        c.append(art, h('small', '', id ? E.itemName(id) : 'None'));
        c.onclick = () => { sfx.select(); haptic.tap(); const x = row.scrollLeft; E.wear(id, slot); redressPips(); render(); el.querySelectorAll('.wd-row')[slot === 'hat' || el.querySelectorAll('.wd-row').length < 2 ? 0 : 1].scrollLeft = x; };
        row.append(c);
      }
      el.append(row);
    }
  };
  render();
  el.refresh = render;
  return el;
}

/** Wardrobe on its own, from Profile. */
export function wardrobeSheet() {
  sfx.select(); haptic.tap();
  sheet(sh => { const top = h('div', 'wd-top'); top.append(mascotEl('wave', 78)); sh.append(top, wardrobePicker()); });
}

export function christmasSheet({ startLesson, onClose }) {
  sheet((sh, close) => {
    sh.classList.add('tall', 'xmas-sheet');
    const head = h('div', 'xm-head', `${snow(26, 'rgba(255,255,255,.75)')}<svg class="xm-lights" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18Q200 46 400 18" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.500"/></svg>${Array.from({ length: 11 }, (_, i) => { const t = (i + .5) / 11; return `<i class="xm-bulb" style="left:${t * 100}%;top:${18 + 56 * t * (1 - t)}px;background:${['var(--gold)', 'var(--jade)', 'var(--blue)', '#FF9AA8'][i % 4]}"></i>`; }).join('')}`);
    const hero = h('div', 'xm-hero'); hero.append(mascotEl(E.giftReady() ? 'wave' : 'happy', 96));
    head.append(hero, h('b', '', '12 Days of Christmas'), h('p', '', 'Unwrap a gift each day you practice: outfits for Pip and a Christmas tile set.'));
    const status = h('div', 'xm-status'), cal = h('div', 'xm-cal'), wd = wardrobePicker();
    sh.append(head, status, cal, wd, h('p', 'xm-foot', 'The event runs from December 14 to January 6. Everything you unwrap is yours to keep.'));
    const info = (text, ic, tint) => h('div', 'xm-info lip-card', `<span class="t-${tint}">${icon(ic, 22)}</span><b>${text}</b>`);
    const render = () => {
      const n = E.giftsOpened(), ready = E.giftReady();
      status.innerHTML = '';
      if (ready) {
        const b = h('button', 'chunky danger', `${icon('gift', 20)} Unwrap gift ${n + 1}`);
        b.onclick = open; status.append(b);
      } else if (n >= E.GIFTS.length) status.append(info('All 12 gifts unwrapped. Pip is the best-dressed tile in the dojo!', 'sparkle', 'gold'));
      else if (E.openedGiftToday()) status.append(info(`Gift ${n + 1} unlocks tomorrow when you practice.`, 'moon', 'purple'));
      else {
        const b = h('button', 'chunky primary', 'Start a lesson'); b.onclick = () => { sfx.select(); close(); startLesson(); };
        status.append(info(`Finish a lesson, trainer or game today to unwrap gift ${n + 1}.`, 'gift', 'red'), b);
      }
      cal.innerHTML = '';
      E.GIFTS.forEach((g, i) => {
        const opened = i < n, next = i === n && ready, box = h('div', 'xm-day' + (opened ? ' open' : next ? ' next' : '')), art = h('span', 'xd-art');
        if (opened) art.append(E.giftTiles(g) ? setPreview(E.giftTiles(g), 22) : mascotEl('happy', 40, { look: { hat: null, neck: null, [E.itemSlot(g)]: g } }));
        else art.innerHTML = giftBox(34, next ? 'var(--gold)' : 'var(--faint)', next ? 'var(--red)' : 'var(--line-d)');
        box.append(art, h('small', '', `Day ${i + 1}`));
        box.setAttribute('role', 'img'); box.setAttribute('aria-label', `Day ${i + 1}: ${opened ? E.giftName(g) : 'wrapped'}`);
        cal.append(box);
      });
    };
    const open = () => {
      const g = E.openGift(); if (!g) return;
      sfx.levelUp(); haptic.success(); redressPips(); render(); wd.refresh();
      const set = E.giftTiles(g), ov = h('div', 'popup-ov'), p = h('div', 'popup reveal', `<small class="red">${set ? 'NEW TILE SET' : 'NEW FOR PIP'}</small>`), art = h('div', 'rv-art');
      if (set) [13, 18, 34, 35].forEach(t => art.append(tileEl(t, { noLabel: true, set: set.id }))); else art.append(mascotEl('cheer', 110));
      const yay = h('button', 'chunky primary', 'Yay!');
      p.append(art, h('h3', '', E.giftName(g)), h('p', '', set ? 'Every tile in the app is dressed for Christmas now. Switch sets any time in Profile.' : "Pip's wearing it now. Change outfits any time below."), yay);
      const bye = () => { sfx.select(); ov.remove(); };
      yay.onclick = bye; ov.onclick = e => { if (e.target === ov) bye(); };
      ov.append(p); sh.parentElement.append(ov); pop(p); confetti(art, 40);
    };
    render();
  }, { onClose });
}
