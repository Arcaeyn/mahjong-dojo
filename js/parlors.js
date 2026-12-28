// Play tab: climb the parlors (port of PlayView.swift). One big parlor card at a time (swipe up and
// down), your points on top, and the whole climb on the "Parlor path" sheet.
import { h } from './dom.js';
import { icon, pointsIcon, boltIcon } from './icons.js';
import { sfx, haptic, shake } from './fx.js';
import { sheet, sheetHead, progressBar } from './ui.js';
import { mascotEl } from './mascot.js';
import { VENUES, isOpen, nextVenue, rankFor } from './venues.js';
import { emblemSVG, venueBadge, avatarStack, burstSVG, BLOSSOM_BG } from './venueart.js';
import { EARNED_SETS } from './tilesets.js';
import { setPreview, nextSetStrip } from './tilescreens.js';
import * as S from './state.js';
import { P, save } from './state.js';

const fullPref = { get: () => localStorage.getItem('mj.playFull') === '1', set: v => localStorage.setItem('mj.playFull', v ? '1' : '0') };
export const coachPref = { get: () => localStorage.getItem('mj.coach') !== '0', set: v => localStorage.setItem('mj.coach', v ? '1' : '0') };

function arenaCard(v) {
  const open = isOpen(v, P.rating), next = nextVenue(v);
  const card = h('div', 'arena-card' + (open ? '' : ' locked'));
  card.style.setProperty('--pc', v.color);
  card.style.setProperty('--blossoms', BLOSSOM_BG);
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', `Parlor ${v.tier}: ${v.name}. ${open ? 'Open' : `Locked until ${v.minRating} points`}. ${v.tagline}`);
  card.append(h('div', 'ac-top', `<div class="ac-row"><small>PARLOR ${v.tier}</small><span class="ac-skill">Skill ${[1, 2, 3, 4, 5].map(k => `<i class="${k <= v.skill ? 'on' : ''}"></i>`).join('')}</span></div><b>${v.name}</b><p>${v.tagline}</p>`));
  card.append(h('div', 'ac-mid', `<div class="ac-art">${burstSVG()}<i class="ac-disc"></i>${emblemSVG(v, 200, !open)}</div>`));
  const bot = h('div', 'ac-bot', `<div class="ac-who">${avatarStack(v.regulars, 30)}<span><b>${v.regulars.map(r => r.name).join(', ')}</b><small>${open ? `“${v.hello}”` : 'Regulars'}</small></span></div>`);
  if (!open) bot.append(h('div', 'ac-lock', `${icon('lock', 14)}<span>Unlocks at</span>${pointsIcon(16)}<b>${v.minRating}</b><span class="grow"></span><small>${Math.max(0, v.minRating - P.rating)} to go</small>`));
  else if (next) {
    bot.append(h('div', 'ac-next', `<span>${P.rating >= next.minRating ? `${next.name} unlocked` : `${next.minRating - P.rating} points to ${next.name}`}</span><span class="grow"></span>${pointsIcon(14)}<b>${next.minRating}</b>`));
    bot.append(progressBar((P.rating - v.minRating) / Math.max(1, next.minRating - v.minRating), '#FFB3C9', 9));
  } else bot.append(h('div', 'ac-next', '<span>The grandest parlor. Every win here counts double for bragging rights.</span>'));
  card.append(bot);
  return card;
}

/** Fills the Play tab. launch(opts) starts a rated game: { venue, full, coach }. */
export function parlorsTab(body, { launch, rerender }) {
  S.unlockEarnedSets();   // points earned before tile sets existed still count
  const am = P.variant === 'american';
  const wrap = h('div', 'parlors');
  const head = h('div', 'pl-head', '<h1 class="page-title">Parlors</h1><span class="grow"></span>');
  const pill = h('button', 'points-pill', `${pointsIcon(24)}<b>${P.rating}</b>${icon('chevron-right', 12)}`);
  pill.dataset.tour = 'road';
  pill.setAttribute('aria-label', `${P.rating} points. Parlor path`);
  pill.onclick = () => { sfx.select(); parlorPath(i => scrollToArena(i, true)); };
  head.append(pill);

  const stage = h('div', 'arena-stage'); stage.dataset.tour = 'arena';
  const pager = h('div', 'arena-pager'), dots = h('div', 'arena-dots');
  const order = [...VENUES].reverse();                       // the Garage is at the bottom of the climb
  order.forEach(v => { const page = h('div', 'arena-page'); page.append(arenaCard(v)); pager.append(page); dots.append(h('i')); });
  stage.append(pager, dots);

  let index = VENUES.indexOf(S.selectedVenue());
  const play = h('button', 'chunky gold tall play-btn'); play.dataset.tour = 'playButton';
  const sync = () => {
    const v = VENUES[index], open = isOpen(v, P.rating);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', VENUES.length - 1 - i === index));
    play.className = 'chunky tall play-btn ' + (open ? 'gold' : 'disabled');
    play.disabled = !open;
    play.innerHTML = open ? `${avatarStack(v.regulars, 26)}<span>Play at ${v.name.replace('The ', '')}</span>` : `${icon('lock', 18)}<span>Reach ${v.minRating} to unlock</span>`;
  };
  const scrollToArena = (i, smooth) => pager.scrollTo({ top: (VENUES.length - 1 - i) * pager.clientHeight, behavior: smooth ? 'smooth' : 'instant' });
  let ready = false;
  pager.addEventListener('scroll', () => {
    if (!ready || !pager.clientHeight) return;
    const i = VENUES.length - 1 - Math.round(pager.scrollTop / pager.clientHeight);
    if (i === index || !VENUES[i]) return;
    index = i; sfx.tick(); sync();
    if (isOpen(VENUES[i], P.rating)) { P.venueID = VENUES[i].id; save(); }
  }, { passive: true });
  new ResizeObserver(() => { if (pager.isConnected && pager.clientHeight) { ready = false; scrollToArena(index, false); setTimeout(() => { ready = true; }, 60); } }).observe(pager);

  const row = h('div', 'pl-row'), len = h('div', 'length-pick');
  const seg = (full, title, sub) => {
    const b = h('button', fullPref.get() === full ? 'on' : '', `<b>${title}</b><small>${sub}</small>`);
    b.onclick = () => { sfx.select(); haptic.tap(); fullPref.set(full); [...len.children].forEach(x => x.classList.toggle('on', x === b)); };
    len.append(b);
  };
  seg(false, 'Quick hand', am ? '10 min' : '3 min');
  seg(true, am ? 'Full game' : 'East round', am ? '4 hands' : '4+ hands');
  const coach = h('button', 'coach-pill');
  const syncCoach = () => {
    const on = coachPref.get();
    coach.classList.toggle('on', on); coach.innerHTML = `${icon('cap', 17)}${on ? 'Coach' : 'No coach'}`;
    coach.setAttribute('aria-pressed', String(on));
  };
  coach.onclick = () => { sfx.select(); haptic.tap(); coachPref.set(!coachPref.get()); syncCoach(); };
  syncCoach();
  row.append(len, coach);
  play.onclick = () => { sfx.select(); launch({ venue: VENUES[index], full: fullPref.get(), coach: coachPref.get() }); };
  sync();
  wrap.append(head, nextSetStrip(rerender), stage, row, play);
  body.append(wrap);
}

// ---------- the whole climb ----------
function roadCard(v, here, pick) {
  const open = isOpen(v, P.rating);
  const row = h('div', 'road-row' + (open ? ' open' : '') + (here ? ' here' : ''), `<div class="road-track"><i></i><b>${v.tier}</b></div>`);
  const b = h('button', 'road-card', `<span class="rc-art" style="background:${v.skyTop}40">${venueBadge(v, 80, !open)}</span><span class="grow"><small>PARLOR ${v.tier}</small><b>${v.name}</b>${here ? '<i class="rc-here">You\'re here</i>' : open ? '<i class="rc-open">Unlocked</i>' : `<i class="rc-need">${pointsIcon(16)} ${v.minRating} to unlock</i>`}</span>`);
  b.onclick = () => { if (!open) { sfx.bad(); haptic.error(); shake(b); } else { sfx.select(); pick(VENUES.indexOf(v)); } };
  row.append(b);
  return row;
}
/** The stretch of road between two parlors: a marker every 50 points, tile sets, and you. */
function roadStretch(lo, hi, start) {
  const H = start ? 90 : 190, span = Math.max(1, hi - lo), r = P.rating, fill = Math.min(1, Math.max(0, (r - lo) / span));
  const y = t => H * (1 - (t - lo) / span);
  const el = h('div', 'road-seg', `<i class="rs-line"></i><i class="rs-fill" style="height:${H * fill}px"></i>`);
  el.style.height = H + 'px';
  for (let t = (Math.floor(lo / 50) + 1) * 50; t < hi; t += 50) el.append(h('span', 'rs-tick' + (r >= t ? ' on' : ''), `<i></i>${t}`)), el.lastChild.style.top = y(t) + 'px';
  for (const set of EARNED_SETS.filter(s => s.unlock > lo && s.unlock <= hi)) {
    const c = h('span', 'rs-set' + (r >= set.unlock ? ' on' : '')); c.append(setPreview(set, 16), h('b', '', set.name)); c.style.top = y(set.unlock) + 'px'; el.append(c);
  }
  if (r >= lo && r < hi) { const you = h('span', 'rs-you'); you.append(mascotEl('wave', 36), h('b', '', `You · ${r}`)); you.style.top = Math.max(0, H * (1 - fill) - 26) + 'px'; el.append(you); }
  if (start) el.append(h('span', 'rs-start', 'START'));
  return el;
}
export function parlorPath(onPick) {
  sheet((sh, close) => {
    sh.classList.add('tall', 'road');
    sh.append(sheetHead('Parlor path', `${pointsIcon(18)} ${P.rating} points`, close));
    const road = h('div', 'road-list'); let hereEl = null;
    const here = VENUES.filter(v => isOpen(v, P.rating)).length - 1;
    for (let i = VENUES.length - 1; i >= 0; i--) {
      if (i < VENUES.length - 1) road.append(roadStretch(VENUES[i].minRating, VENUES[i + 1].minRating, false));
      const c = roadCard(VENUES[i], i === here, k => { close(); onPick(k); });
      if (i === here) hereEl = c;
      road.append(c);
    }
    road.append(roadStretch(0, 1, true));
    road.lastChild.querySelectorAll('.rs-you,.rs-tick').forEach(x => x.remove());
    road.lastChild.querySelector('.rs-fill').style.height = '100%';
    sh.append(road);
    setTimeout(() => hereEl.scrollIntoView({ block: 'center' }), 20);
  });
}

// ---------- after a rated game ----------
let toastEl = null;
export function playToast(host, { delta, unlocked, bonus, set }) {
  toastEl?.remove();
  const el = toastEl = h('div', 'play-toast lip-card', `<div class="pt-row"><b class="pt-delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${delta >= 0 ? '+' : ''}${delta}</b><span class="grow"><small>Parlor points</small><b>Now ${P.rating} · ${rankFor(P.rating)}</b></span>${bonus ? `<span class="pt-xp">${boltIcon(true, 16)}+${bonus}</span>` : ''}</div>`);
  el.setAttribute('role', 'status');
  if (unlocked) el.append(h('div', 'pt-row', `${venueBadge(unlocked, 44)}<span class="grow"><small class="gold">NEW PARLOR UNLOCKED</small><b>${unlocked.name}</b></span>`));
  if (set) { const r = h('div', 'pt-row'); r.append(setPreview(set, 26), h('span', 'grow', `<small class="pink">NEW TILE SET</small><b>${set.name} · Profile to wear it</b>`)); el.append(r); }
  host.append(el);
  const big = unlocked || set;
  if (big) { sfx.levelUp(); haptic.success(); }
  el.animate([{ transform: 'translateY(-130%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)' });
  const bye = () => { if (!el.isConnected) return; el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-130%)', opacity: 0 }], { duration: 260 }).onfinish = () => el.remove(); };
  el.onclick = bye;
  setTimeout(bye, big ? 5000 : 3200);
}
