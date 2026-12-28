// Practice tab: the daily hand and drills, as cards (port of PracticeView.swift).
import { h } from './dom.js';
import { icon, flameIcon } from './icons.js';
import { sfx, pop } from './fx.js';
import { progressBar } from './ui.js';
import { mascotEl } from './mascot.js';
import { tileEl } from './tiles.js';
import { TRAINERS, unitsFor } from './lessons.js';
import { PRACTICE_CARD } from './card.js';
import { bestVenue, seededRandom, daySeed, SALT } from './venues.js';
import { venueBadge } from './venueart.js';
import * as S from './state.js';
import { P } from './state.js';

const unitDrill = id => (unitsFor('american').concat(unitsFor('riichi')).find(u => u.id === id) || {}).practice;
const DRILLS = {
  american: () => [
    [TRAINERS.charleston, 'Charleston', 'Pass the right 3', [34, 27, 33], 'var(--purple)'],
    [TRAINERS.jokers, 'Jokers', 'Build legal groups', [35, 4, 35], 'var(--red)'],
    [unitDrill('a2'), 'Card reading', 'Match tiles to lines', [10, 12, 14], 'var(--blue)'],
    [unitDrill('a1'), 'Tile reading', 'Name every tile fast', [22, 4, 31], 'var(--jade)'],
    [unitDrill('a4'), 'Jokers & lines', 'Mixed review', [35, 30, 33], 'var(--flame)'],
    [unitDrill('a3'), 'Charleston mix', 'Random hands', [34, 34, 29], '#2E4A7D'],
  ],
  riichi: () => [
    [TRAINERS.discard, 'Discards', 'Best tile to toss', [3, 4, 5], 'var(--blue)'],
    [TRAINERS.waits, 'Waits', 'Find winning tiles', [14, 15, 16], 'var(--red)'],
    [unitDrill('u1'), 'Tile reading', 'Name every tile fast', [22, 13, 4], 'var(--jade)'],
    [unitDrill('u2'), 'Shapes & waits', 'Read the shape', [10, 11, 12], 'var(--purple)'],
    [unitDrill('u3'), 'Honors & dora', 'Winds and dragons', [27, 32, 33], 'var(--flame)'],
    [unitDrill('u4'), 'Discard drills', 'Speed rounds', [0, 8, 9], '#2E4A7D'],
  ],
};

function fan(tiles, step, spread, lift) {
  const el = h('div', 'mini-fan'), mid = (tiles.length - 1) / 2;
  tiles.forEach((t, i) => {
    const k = i - mid, e = tileEl(t, { noLabel: true });
    e.style.transform = `translate(${k * spread}px, ${Math.abs(k) * lift}px) rotate(${k * step}deg)`;
    el.append(e);
  });
  return el;
}

function dailyCard(launchDaily) {
  const done = S.dailyDoneToday(), venue = bestVenue(P.rating), streak = S.dailyStreak();
  const card = h('div', 'daily-card lip-card'); card.dataset.tour = 'dailyCard';
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase();
  const top = h('div', 'dc-top', `<span class="dc-date">${icon('calendar', 13)}${date}</span><b>Daily Hands</b><p>One new deal a day.<br>Same tiles for everyone.</p>`);
  const r = seededRandom(daySeed(S.dayKey(), SALT.fan));
  const f = fan(Array.from({ length: 5 }, () => Math.floor(r() * 34)), 11, 22, 5);
  f.append(mascotEl('wave', 46)); top.append(f);
  const btn = h('button', 'chunky ' + (done ? 'secondary' : 'gold'), done ? `${icon('refresh', 18)} Play it again` : `${icon('play', 18)} Play today's hand`);
  btn.onclick = () => { sfx.select(); launchDaily(); };
  const bot = h('div', 'dc-bot', `<div class="dc-week">${S.dailyWeek().map(d => `<span class="${d.done ? 'done' : ''}${d.isToday ? ' today' : ''}${d.future ? ' future' : ''}"><i>${d.done ? icon('check', 15) : ''}</i>${d.label}</span>`).join('')}</div>
    <div class="dc-at">${venueBadge(venue, 38)}<span class="grow"><b>At ${venue.name}</b><small>${streak > 0 ? `${streak}-day streak · +20 XP bonus` : "+20 XP bonus for today's hand"}</small></span>${streak > 0 ? flameIcon(true, 26) : ''}</div>`);
  bot.append(btn);
  if (done) bot.append(h('p', 'dc-done', 'Done for today. A new deal is ready tomorrow.'));
  card.append(top, bot);
  return card;
}

function cardDrill(openCard) {
  const n = S.cardLearned(PRACTICE_CARD), all = PRACTICE_CARD.length;
  const b = h('button', 'card-drill', `<span class="cd-art">${[-1, 0, 1].map(k => `<i style="--k:${k}"><u></u><u></u><u></u></i>`).join('')}</span>`);
  const mid = h('span', 'grow', `<b>Learn the card</b><small>${n} of ${all} lines learned</small>`);
  mid.append(progressBar(n / all, '#fff', 8));
  b.append(mid, h('span', 'cd-play', icon('play', 20)));
  b.setAttribute('aria-label', `Learn the card drill: ${n} of ${all} lines learned`);
  b.onclick = () => { sfx.select(); openCard(); };
  return b;
}

export function practiceTab(body, { runLesson, launchDaily, openCard }) {
  const am = P.variant === 'american';
  const w = h('div', 'practice', '<div><h1 class="page-title">Practice</h1><p class="page-sub">A hand a day and drills for every skill.</p></div>');
  const daily = dailyCard(launchDaily);
  w.append(daily, h('div', 'sec-row', `<h2>Drills</h2><span class="grow"></span>${P.trainerSolved > 0 ? `<small>${P.trainerSolved} solved</small>` : ''}`));
  const pops = [daily];
  if (am) { const c = cardDrill(openCard); c.dataset.tour = 'drills'; w.append(c); pops.push(c); }
  const grid = h('div', 'drill-grid'); if (!am) grid.dataset.tour = 'drills';
  for (const [lesson, title, sub, tiles, tint] of DRILLS[P.variant]()) {
    const b = h('button', 'drill lip-card'), art = h('span', 'dr-art');
    art.style.background = tint; art.append(fan(tiles, 9, 24, 4));
    b.append(art, h('span', 'dr-txt', `<b>${title}</b><small>${sub}</small>`));
    b.onclick = () => { sfx.select(); runLesson(lesson, { endless: true }); };
    grid.append(b); pops.push(b);
  }
  w.append(grid);
  if (P.handsPlayed > 0) w.append(h('p', 'page-foot', `${P.handsPlayed} hand${P.handsPlayed === 1 ? '' : 's'} played · ${P.handsWon} won`));
  body.append(w);
  pops.forEach((x, i) => pop(x, i * 40));
}
