import { YAKU_GUIDE, TRAINERS, unitsFor } from './lessons.js';
import { renderStep, SELF_DRIVEN, autoFit, stepEnv } from './steps.js';
import { tileEl, tileRow, parseFlat, settings as tileSettings, clearTileCache } from './tiles.js';
import { sfx, setMuted, haptic, haptics, pop, confetti, sleep, countUp, shake } from './fx.js';
import { h } from './dom.js';
import { icon, flameIcon, boltIcon, starIcon, toriiIcon, tilesIcon, scrollIcon, profileIcon, crownIcon, beltIcon, beltFor, nextBelt, unitIcon, goalRing } from './icons.js';
import { mascotEl } from './mascot.js';
import { PRACTICE_CARD, CARD_FAMILIES, CARD_TITLE, cardLineEl } from './card.js';
import * as S from './state.js';
import { P, save } from './state.js';
import { runOnboarding } from './onboarding.js';
import { sheet, confirmSheet } from './ui.js';

const app = document.getElementById('app');
const ISSUES = 'https://github.com/Arcaeyn/mahjong-dojo/issues/new';
// Set this once the iOS app has a public App Store listing; "Love it!" will then link there.
const APP_STORE_URL = '';

// ---------- appearance ----------
export function applyTheme() {
  const t = localStorage.getItem('mj.theme') || '0';
  const dark = t === '2' || (t === '0' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#121C21' : '#FFFFFF');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
applyTheme();
tileSettings.labels = localStorage.getItem('mj.labels') !== '0';
const syncVariant = () => { tileSettings.american = P.variant === 'american'; stepEnv.variant = P.variant; };
syncVariant();

// ---------- screens ----------
function setScreen(el, dir = 'fwd') {
  const old = [...app.querySelectorAll(':scope > .screen.active')];
  el.classList.add('screen', 'active');
  app.append(el);
  if (dir !== 'none') el.animate([{ transform: `translateX(${dir === 'fwd' ? 40 : dir === 'back' ? -40 : 0}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
  for (const o of old) {
    o.classList.remove('active');
    o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = () => o.remove();
  }
}

// ---------- root ----------
function root() {
  syncVariant();
  if (!P.onboarded) {
    const scr = h('div', 'onboard-screen');
    setScreen(scr, 'none');
    runOnboarding(scr, {
      enableReminders,
      onFinish: () => {
        P.onboarded = true; save(); syncVariant();
        sfx.levelUp(); haptic.success();
        home();
        const idx = S.startIndex();
        setTimeout(() => runLesson(S.lessons()[idx]), 450);
      },
    });
    return;
  }
  home();
}

// ---------- home / tabs ----------
let currentTab = P.tab || 'learn';
function home(justDone = null) {
  syncVariant();
  const scr = h('div', 'home');
  const body = h('div', 'home-body');
  const bar = h('nav', 'tabbar');
  const TABS = [['learn', toriiIcon, 'Learn'], ['play', tilesIcon, 'Play'], ['guide', scrollIcon, 'Guide'], ['profile', profileIcon, 'Profile']];
  const renderBar = () => {
    bar.innerHTML = '';
    for (const [k, ic, lab] of TABS) {
      const b = h('button', 'tab' + (currentTab === k ? ' on' : ''), `<span class="ti">${ic(currentTab === k, 28)}</span><span class="tl">${lab}</span>`);
      b.setAttribute('aria-label', lab);
      b.addEventListener('click', () => {
        if (currentTab === k) return;
        currentTab = k; P.tab = k; save(); sfx.select(); haptic.tap();
        renderBar(); renderTab();
        bar.querySelector('.tab.on').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.2,1.4,.4,1)' });
      });
      bar.append(b);
    }
  };
  const renderTab = () => {
    body.innerHTML = '';
    body.className = 'home-body tab-' + currentTab;
    const tab = h('div', 'tab-page');
    body.append(tab);
    if (currentTab !== 'play') tab.append(statsBar(() => { renderBar(); renderTab(); }));
    const scroll = h('div', 'tab-scroll');
    tab.append(scroll);
    if (currentTab === 'learn') learnTab(scroll, justDone);
    else if (currentTab === 'play') { tab.prepend(statsBar(() => { renderBar(); renderTab(); })); playTab(scroll); }
    else if (currentTab === 'guide') guideTab(scroll);
    else profileTab(scroll, () => { renderBar(); renderTab(); });
    justDone = null;
  };
  scr.append(h('div', 'dojo-bg'), body, bar);
  renderBar(); renderTab();
  setScreen(scr, 'back');
  maybeAskEnjoy();
}

// ---------- stats bar ----------
function statsBar(rerender) {
  const bar = h('header', 'stats-bar');
  const sw = h('button', 'course-switch', `${tileEl(P.variant === 'american' ? 35 : 33, { noLabel: true, cls: 'cs-tile' }).outerHTML}<span>${P.variant === 'american' ? 'American' : 'Riichi'}</span>${icon('chevron-down', 12)}`);
  sw.setAttribute('aria-label', `Course: ${variantTitle(P.variant)}. Tap to switch.`);
  sw.addEventListener('click', () => {
    sfx.select();
    const menu = h('div', 'menu');
    for (const v of ['american', 'riichi']) {
      const it = h('button', 'menu-item' + (P.variant === v ? ' on' : ''), `${P.variant === v ? icon('check', 16) : '<span class="sp"></span>'}<span>${variantTitle(v)}</span>`);
      it.addEventListener('click', e => { e.stopPropagation(); menu.remove(); setVariant(v, rerender); });
      menu.append(it);
    }
    bar.append(menu);
    menu.animate([{ opacity: 0, transform: 'scale(.9) translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    setTimeout(() => document.addEventListener('click', function off(e) { if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', off); } }), 0);
  });
  const lit = S.practicedToday();
  const streak = h('button', 'stat streak' + (lit ? ' lit' : ''), `${flameIcon(lit, 24)}<b>${P.streak}</b>`);
  streak.setAttribute('aria-label', `${P.streak} day streak`);
  const xp = h('button', 'stat xp', `${boltIcon(true, 22)}<b>${P.xp}</b>`);
  xp.setAttribute('aria-label', `${P.xp} XP`);
  const goal = h('button', 'stat goal', goalRing(S.goalProgress(), 28));
  goal.setAttribute('aria-label', `Daily goal ${Math.round(S.goalProgress() * 100)} percent`);
  streak.onclick = () => statInfo('streak'); xp.onclick = () => statInfo('xp'); goal.onclick = () => statInfo('goal');
  bar.append(sw, h('span', 'grow'), streak, h('span', 'grow'), xp, h('span', 'grow'), goal);
  return bar;
}
const variantTitle = v => v === 'american' ? 'American Mah Jongg' : 'Japanese Riichi';

function setVariant(v, rerender) {
  if (v === P.variant) return;
  sfx.select(); haptic.tap();
  P.variant = v; save(); syncVariant();
  rerender && rerender();
}

function statInfo(kind) {
  sfx.select(); haptic.tap();
  sheet(sh => {
    const b = beltFor(P.xp), n = nextBelt(b);
    const art = kind === 'streak' ? flameIcon(true, 70) : kind === 'xp' ? boltIcon(true, 64) : goalRing(S.goalProgress(), 64, 9);
    const title = kind === 'streak' ? (P.streak === 1 ? '1 day streak' : `${P.streak} day streak`) : kind === 'xp' ? `${P.xp} XP · ${b.name}` : `${S.todayXP()} of ${P.dailyGoal} XP today`;
    const text = kind === 'streak' ? 'Finish at least one lesson a day to keep your streak going. Miss a day and it starts over.'
      : kind === 'xp' ? 'You earn XP from lessons (up to 25), trainers and games. XP fills your daily goal and moves you up the belt ranks.'
        : `Your daily goal is ${P.dailyGoal} XP. Change it in Settings.`;
    sh.append(h('div', 'info-art', art), h('h3', 'sheet-title', title), h('p', 'sheet-text', text));
    if (kind === 'xp') {
      sh.append(beltProgress(P.xp));
      sh.append(h('p', 'sheet-small', n ? `${n.minXP - P.xp} XP to ${n.name}` : "You've reached the top belt!"));
    }
    pop(sh.querySelector('.info-art'));
  }, { cls: 'center' });
}

function beltProgress(xp) {
  const b = beltFor(xp), n = nextBelt(b);
  const el = h('div', 'belt-progress');
  el.innerHTML = beltIcon(b, 40);
  if (n) {
    const bar = progressBar((xp - b.minXP) / (n.minXP - b.minXP), 'gold', 14);
    el.append(bar);
    el.insertAdjacentHTML('beforeend', `<span class="next">${beltIcon(n, 40)}</span>`);
  }
  return el;
}

function progressBar(v, tint = 'jade', height = 16) {
  const bar = h('div', 'pbar ' + tint);
  bar.style.height = height + 'px';
  const fill = h('div', 'pfill');
  bar.append(fill);
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${Math.max(0, Math.min(1, v)) * 100}%`; }));
  return bar;
}

// ---------- learn ----------
const PATH = [0, -48, -72, -48, 0, 48, 72, 48];
function learnTab(body, justDone) {
  const units = S.units(), all = S.lessons();
  const cur = S.currentIndex();
  const curUnit = all[cur]?.unit?.id;
  let currentEl = null, gi = 0, openPop = null;
  const closePop = () => { if (openPop) { openPop.parentElement?.classList.remove('open'); openPop.closest('.unit')?.classList.remove('open'); openPop.remove(); openPop = null; } };
  body.addEventListener('click', e => { if (openPop && !e.target.closest('.node, .lesson-pop')) closePop(); });
  units.forEach((u, ui) => {
    if (u.advanced && (ui === 0 || !units[ui - 1].advanced)) {
      body.append(h('div', 'adv-header', `<div class="adv-line"><i></i><span>${icon('crown', 18)}</span><i></i></div><b>ADVANCED STRATEGY</b><small>Beyond the rules: how strong players think</small>`));
    }
    const sec = h('section', `unit pal-${u.palette}`);
    const banner = h('div', 'unit-banner');
    banner.innerHTML = `<div class="ub-ic">${unitIcon(u.id, 36)}</div><div class="ub-txt"><small>UNIT ${ui + 1}</small><b>${u.title}</b></div>`;
    const gbtn = h('button', 'ub-guide', scrollIcon(true, 26, true));
    gbtn.setAttribute('aria-label', 'Unit guide');
    gbtn.onclick = () => { sfx.select(); unitGuide(u); };
    banner.append(gbtn);
    sec.append(banner);
    const path = h('div', 'path');
    const base = gi;
    u.lessons.forEach((l, k) => {
      const idx = gi++;
      const unlocked = S.isUnlocked(idx), st = S.stars(l.id), done = st > 0, isCur = idx === cur;
      const x = PATH[k % PATH.length];
      const node = h('div', 'node' + (unlocked ? '' : ' locked') + (isCur ? ' current' : '') + (done ? ' done' : ''));
      node.style.setProperty('--x', x + 'px');
      const disc = h('button', 'node-disc');
      disc.setAttribute('aria-label', l.title + (unlocked ? '' : ', locked'));
      if (!unlocked) disc.innerHTML = `<span class="ni lock">${icon('lock', 24)}</span>`;
      else if (done && !isCur) disc.innerHTML = `<span class="ni">${crownIcon('#fff', 30)}</span>`;
      else { const ic = parseFlat(l.icon)[0]; const t = tileEl(ic.t, { red: ic.red, noLabel: true, cls: 'node-tile' }); disc.innerHTML = '<span class="ni"></span>'; disc.firstChild.append(t); }
      node.append(disc);
      node.append(h('div', 'node-stars', done ? [0, 1, 2].map(i => starIcon(i < st, 15)).join('') : ''));
      if (isCur) node.append(h('div', 'start-bubble', idx === 0 ? 'START' : 'NEXT'));
      disc.addEventListener('click', e => {
        e.stopPropagation();
        if (!unlocked) { sfx.bad(); haptic.error(); shake(disc); }
        else sfx.select();
        const was = openPop && openPop.dataset.id === l.id;
        closePop();
        if (was) return;
        openPop = lessonPopover(l, idx, all.length, unlocked, done, x);
        node.append(openPop); node.classList.add('open'); sec.classList.add('open');
        openPop.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' });
        setTimeout(() => openPop && openPop.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
      });
      path.append(node);
      if (isCur) currentEl = node;
      if (justDone === l.id) node.classList.add('just-done');
    });
    // practice island beside the 3rd lesson, on the open side of the curve
    if (u.practice) {
      const k = Math.min(2, u.lessons.length - 1);
      const nx = PATH[k];
      const isl = practiceIsland(u.practice, S.isUnlocked(base));
      isl.style.setProperty('--ix', (nx <= 0 ? nx + 156 : nx - 156) + 'px');
      isl.style.setProperty('--iy', (34 + k * 143 + 4) + 'px');
      path.append(isl);
    }
    const pip = mascotEl(u.id === curUnit ? 'wave' : 'sleepy', 78);
    pip.classList.add('path-pip');
    pip.style.setProperty('--px', (PATH[1] <= 0 ? 112 : -112) + 'px');
    path.append(pip);
    sec.append(path);
    body.append(sec);
  });
  body.append(h('div', 'path-end', `<div class="pe-ic">${icon('trophy', 40)}</div><b>Dojo master</b><small>Finish every lesson to earn your black belt.</small>`));
  body.querySelectorAll('.node').forEach((n, i) => pop(n, Math.min(i, 12) * 25));
  if (currentEl) setTimeout(() => currentEl.scrollIntoView({ block: 'center', behavior: justDone ? 'smooth' : 'auto' }), justDone ? 350 : 30);
}

function lessonPopover(l, idx, total, unlocked, done, x) {
  const p = h('div', 'lesson-pop' + (unlocked ? '' : ' locked'));
  p.dataset.id = l.id;
  p.style.setProperty('--ax', x + 'px');
  p.innerHTML = `<i class="arrow"></i><b>${l.title}</b><small>${unlocked ? `Lesson ${idx + 1} of ${total} · ${l.steps.length} steps` : 'Finish the lesson before this one to unlock it.'}</small>`;
  const btn = h('button', 'chunky ' + (unlocked ? 'white' : 'disabled'), unlocked ? `${done ? 'Practice again' : 'Start'} <span class="xp-tag">+${done ? 5 : 15} XP</span>` : 'Locked');
  if (unlocked) btn.onclick = e => { e.stopPropagation(); sfx.select(); runLesson(l); };
  else btn.disabled = true;
  p.append(btn);
  p.addEventListener('click', e => e.stopPropagation());
  return p;
}

function practiceIsland(lesson, unlocked) {
  const b = h('button', 'island' + (unlocked ? '' : ' locked'));
  const ic = parseFlat(lesson.icon)[0];
  b.innerHTML = `<div class="is-art"><i class="is-shadow"></i><i class="is-grass"></i><div class="is-ball">${unlocked ? tileEl(ic.t, { red: ic.red, noLabel: true, cls: 'is-tile' }).outerHTML + `<span class="is-spark">${icon('sparkle', 12)}</span>` : icon('lock', 18)}</div></div><b>PRACTICE</b><small>${lesson.title}</small>`;
  b.setAttribute('aria-label', 'Practice: ' + lesson.title);
  b.onclick = e => { e.stopPropagation(); if (unlocked) { sfx.select(); runLesson(lesson, { endless: true }); } else { sfx.bad(); haptic.error(); shake(b); } };
  return b;
}

function unitGuide(u) {
  sheet(sh => {
    sh.classList.add('tall', `pal-${u.palette}`);
    sh.append(h('h3', 'sheet-title left', u.title), h('p', 'sheet-text left', u.subtitle));
    for (const l of u.lessons) {
      const c = h('div', 'guide-card');
      c.append(h('b', 'gc-title', l.title));
      for (const s of l.steps.filter(s => s.type === 'info')) c.append(h('div', 'gc-row', `<b>${s.title}</b>${s.text ? `<span>${s.text}</span>` : ''}`));
      sh.append(c);
    }
  });
}

// ---------- play ----------
function playTab(body) {
  const am = P.variant === 'american';
  let full = false;
  const coachOn = () => localStorage.getItem('mj.coach') !== '0';
  const wrap = h('div', 'play');
  const head = h('div', 'play-head');
  const kind = h('small', '', 'QUICK HAND');
  head.append(kind, h('b', '', am ? 'American Mah Jongg' : 'Japanese Riichi'), h('span', '', am ? 'Charleston, Jokers & Mah Jongg vs. 3 bots' : 'Riichi, calls & real scoring vs. 3 bots'));
  const fan = h('div', 'tile-fan');
  const fanTiles = am ? [35, 22, 31, 34, 13, 33, 35] : [0, 13, 22, 31, 33, 27, 4];
  fanTiles.forEach((t, i) => { const k = i - (fanTiles.length - 1) / 2; const el = tileEl(t, { noLabel: true }); el.style.setProperty('--k', k); fan.append(el); });
  const fp = mascotEl('wave', 64); fp.classList.add('fan-pip'); fan.append(fp);
  const pills = h('div', 'felt-pills');
  const pill = (title, sub, ic, isFull) => {
    const b = h('button', 'felt-pill', `${icon(ic, 16)}<span><b>${title}</b><small>${sub}</small></span>`);
    b.onclick = () => { sfx.select(); haptic.tap(); full = isFull; sync(); };
    return b;
  };
  const p1 = pill('Quick hand', am ? 'About 10 min' : 'About 3 min', 'bolt', false);
  const p2 = pill(am ? 'Full game' : 'East round', am ? '4 hands' : '4+ hands', 'flag', true);
  pills.append(p1, p2);
  const sync = () => { p1.classList.toggle('on', !full); p2.classList.toggle('on', full); kind.textContent = full ? (am ? 'FULL GAME' : 'EAST ROUND') : 'QUICK HAND'; };
  sync();
  const deal = h('button', 'chunky gold tall', `${icon('play', 18)} Deal me in`);
  deal.onclick = () => {
    sfx.select();
    const opts = am ? { variant: 'american', hands: full ? 4 : 1, coach: coachOn() } : { mode: full ? 'east' : 'single', coach: coachOn() };
    launchGame(opts).then(() => home());
  };
  const coach = h('label', 'felt-toggle', `<span class="ft-ic">${icon('cap', 18)}</span><span class="ft-txt"><b>Coach mode</b><small>${am ? 'Closest hands, discard hints, call advice' : 'Discard hints, safe tiles, warnings'}</small></span>`);
  coach.append(toggleInput(coachOn(), v => { localStorage.setItem('mj.coach', v ? '1' : '0'); }));
  const practice = h('div', 'felt-practice', '<small>PRACTICE</small>');
  const row = h('div', 'ft-row');
  const trainer = (title, sub, t, lesson) => {
    const b = h('button', 'felt-trainer', `${tileEl(t, { noLabel: true, cls: 'tr-tile' }).outerHTML}<span><b>${title}</b><small>${sub}</small></span>`);
    b.onclick = () => { sfx.select(); runLesson(lesson, { endless: true }); };
    return b;
  };
  if (am) row.append(trainer('Charleston', 'Pass the right 3', 34, TRAINERS.charleston), trainer('Jokers', 'Build groups', 35, TRAINERS.jokers));
  else row.append(trainer('Discards', 'Best tile to toss', 3, TRAINERS.discard), trainer('Waits', 'Find winning tiles', 14, TRAINERS.waits));
  practice.append(row);
  wrap.append(head, fan, pills, deal, coach, practice);
  if (P.handsPlayed > 0) wrap.append(h('div', 'play-foot', `${P.handsPlayed} hand${P.handsPlayed === 1 ? '' : 's'} played · ${P.handsWon} won`));
  body.append(wrap);
  [head, fan, pills, deal, coach, practice].forEach((x, i) => pop(x, i * 50));
}

function toggleInput(val, onChange) {
  const sw = h('span', 'switch' + (val ? ' on' : ''));
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-checked', String(val));
  sw.tabIndex = 0;
  sw.append(h('i'));
  const flip = e => {
    e && e.preventDefault();
    val = !val; sw.classList.toggle('on', val); sw.setAttribute('aria-checked', String(val));
    sfx.select(); haptic.tap(); onChange(val);
  };
  sw.addEventListener('click', flip);
  sw.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') flip(e); });
  return sw;
}

// ---------- guide ----------
let guideSel = 0, guideFam = null;
function guideTab(body) {
  const am = P.variant === 'american';
  const wrap = h('div', 'guide');
  wrap.append(h('h1', 'page-title', 'Guide'));
  const titles = am ? ['Rules', 'The card'] : ['Basics', 'Yaku'];
  const seg = segmented(titles, guideSel, i => { guideSel = i; render(); });
  wrap.append(seg);
  const content = h('div', 'guide-content');
  wrap.append(content);
  body.append(wrap);
  const render = () => {
    content.innerHTML = '';
    if (am && guideSel === 0) content.append(rulesList(AM_RULES));
    else if (am) content.append(cardList());
    else if (guideSel === 0) content.append(rulesList(RI_RULES));
    else content.append(yakuList());
    content.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  };
  render();
}

function segmented(titles, sel, onPick) {
  const seg = h('div', 'segmented');
  const btns = titles.map((t, i) => {
    const b = h('button', i === sel ? 'on' : '', t);
    b.onclick = () => { if (i === sel) return; sel = i; sfx.select(); btns.forEach((x, k) => x.classList.toggle('on', k === i)); onPick(i); };
    seg.append(b);
    return b;
  });
  return seg;
}

const AM_RULES = [
  ['target', 'jade', 'The goal', 'Collect 14 tiles that match one line on the card exactly, then call “Mah Jongg!”'],
  ['grid', 'blue', 'The tiles', '152 tiles: Craks, Bams and Dots 1–9, winds, dragons, 8 Flowers and 8 Jokers.'],
  ['star', 'red', 'Jokers', 'Stand in for any tile in a group of 3 or more. Never in a pair or a single.'],
  ['swap', 'purple', 'The Charleston', 'Before play, pass 3 tiles right, across, then left. An optional second round goes left, across, right.'],
  ['hand', 'gold', 'Calling', 'Call any discard to finish a pung, kong or quint, then show it face up. Pairs and singles only for Mah Jongg.'],
  ['cycle', 'jade', 'Joker swap', "On your turn, trade a real tile for a Joker in anyone's shown group."],
  ['coins', 'blue', 'Paying', 'Discarder pays 2×, others 1×. Self-drawn: everyone pays 2×. No Jokers at all: double.'],
  ['stop', 'red', 'Dead hands & wall games', 'Shown groups that fit no line make your hand dead. If the wall runs out, nobody wins.'],
];
const RI_RULES = [
  ['target', 'jade', 'The goal', '4 sets (runs or triplets) + 1 pair = 14 tiles. Seven pairs also wins.'],
  ['cycle', 'blue', 'Your turn', 'Draw 1, discard 1. You always end your turn with 13.'],
  ['hand', 'gold', 'Calls', 'Pon from anyone, Chi only from your left, Ron to win on any discard.'],
  ['seal', 'red', 'You need a yaku', "A winning shape alone isn't enough. Riichi, All Simples or a dragon triplet are the easy ones."],
  ['flag', 'purple', 'Riichi', 'Closed and ready? Bet 1,000 points for a guaranteed yaku. Your hand then locks.'],
  ['sparkle', 'gold', 'Dora', 'The tile after the indicator is worth +1 han. Red fives too.'],
  ['nosign', 'red', 'Furiten', "If a tile you're waiting on is in your own discards, you can't Ron. Tsumo still works."],
  ['calendar', 'blue', '2025 rules', 'Kiriage mangan · double-wind pair = 2 fu · riichi with 1+ tile left in the wall.'],
];
function rulesList(rows) {
  const g = h('div', 'grouped');
  rows.forEach(([ic, tint, title, text], i) => {
    const r = h('div', 'rule-row', `<span class="rr-ic t-${tint}">${icon(ic, 18)}</span><span class="rr-txt"><b>${title}</b><span>${text}</span></span>`);
    g.append(r); pop(r, i * 30);
  });
  return g;
}

function cardList() {
  const w = h('div', 'card-list');
  w.append(h('p', 'muted-line', `${CARD_TITLE} · ${PRACTICE_CARD.length} hands`));
  w.append(h('p', 'card-note', `${icon('lightbulb', 16)}<span>These are original practice hands, not the official card. To play for real, buy the National Mah Jongg League card each spring at nationalmahjonggleague.org.</span>`));
  const chips = h('div', 'chips');
  const list = h('div', '');
  const render = () => {
    list.innerHTML = '';
    for (const f of guideFam ? [guideFam] : CARD_FAMILIES) {
      list.append(h('div', 'list-head', f.toUpperCase()));
      const g = h('div', 'grouped');
      PRACTICE_CARD.filter(x => x.family === f).forEach(hd => g.append(cardLineEl(hd, { compact: true, plain: true })));
      list.append(g);
    }
  };
  const chip = (f, label) => {
    const c = h('button', 'chip' + (guideFam === f ? ' on' : ''), label);
    c.onclick = () => { sfx.select(); guideFam = f; chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); render(); };
    chips.append(c);
  };
  chip(null, 'All');
  CARD_FAMILIES.forEach(f => chip(f, f));
  w.append(chips, list);
  render();
  return w;
}

function yakuList() {
  const w = h('div', 'yaku-list');
  for (const g of YAKU_GUIDE) {
    w.append(h('div', 'list-head', g.group.toUpperCase()));
    const box = h('div', 'grouped');
    for (const y of g.items) {
      const row = h('button', 'yaku-row');
      row.innerHTML = `<span class="yr-top"><b>${y.name}</b>${y.closed ? '<i class="closed">CLOSED</i>' : ''}<span class="grow"></span><em class="${y.han === '★' ? 'star' : ''}">${y.han}</em>${icon('chevron-down', 14)}</span>`;
      const det = h('div', 'yr-det hidden');
      det.append(h('p', '', y.desc));
      if (y.tiles) det.append(tileRow(y.tiles, { size: 'xs' }));
      row.append(det);
      row.onclick = () => {
        sfx.select();
        const open = det.classList.contains('hidden');
        box.querySelectorAll('.yr-det').forEach(d => d.classList.add('hidden'));
        box.querySelectorAll('.yaku-row').forEach(d => d.classList.remove('open'));
        if (open) { det.classList.remove('hidden'); row.classList.add('open'); det.querySelectorAll('.tile').forEach((t, i) => pop(t, i * 20)); }
      };
      box.append(row);
    }
    w.append(box);
  }
  return w;
}

// ---------- profile ----------
function profileTab(body, rerender) {
  const w = h('div', 'profile');
  const b = beltFor(P.xp), n = nextBelt(b);
  const top = h('div', 'prof-top');
  top.append(mascotEl('happy', 70));
  top.append(h('div', 'prof-name', `<b>${b.name}</b><span>${variantTitle(P.variant)} · ${P.lessonsCompleted} lesson${P.lessonsCompleted === 1 ? '' : 's'}</span>`));
  const gear = h('button', 'round-btn', icon('gear', 22));
  gear.setAttribute('aria-label', 'Settings');
  gear.onclick = () => settingsSheet(rerender);
  top.append(gear);
  const beltCard = h('div', 'lip-card', '<b class="card-h">Belt progress</b>');
  beltCard.append(beltProgress(P.xp), h('p', 'muted-line', n ? `${n.minXP - P.xp} XP to ${n.name}` : 'Top rank reached. Respect.'));
  const grid = h('div', 'stat-grid');
  const tile = (art, v, l) => h('div', 'stat-tile lip-card', `<span class="st-ic">${art}</span><span><b>${v}</b><small>${l}</small></span>`);
  grid.append(tile(flameIcon(true, 26), P.streak, 'Day streak'), tile(boltIcon(true, 24), P.xp, 'Total XP'),
    tile(starIcon(true, 24), P.perfectLessons, 'Perfect lessons'), tile(`<span class="t-gold">${icon('trophy', 22)}</span>`, P.longestStreak, 'Best streak'));
  const week = h('div', 'lip-card week');
  const days = S.weekXP(), maxV = Math.max(P.dailyGoal, ...days.map(d => d.xp), 1);
  days.forEach((d, i) => {
    const col = h('div', 'wk-col', `<small>${d.xp > 0 ? d.xp : ''}</small><i class="${d.xp >= P.dailyGoal ? 'goal' : d.isToday ? 'today' : ''}"></i><b class="${d.isToday ? 'today' : ''}">${d.label}</b>`);
    week.append(col);
    const bar = col.querySelector('i');
    setTimeout(() => { bar.style.height = Math.max(6, 110 * d.xp / maxV) + 'px'; }, 60 + i * 50);
  });
  const set = h('button', 'lip-card row-btn', `${icon('gear', 20)}<b>Settings</b><span class="grow"></span>${icon('chevron-right', 16)}`);
  set.onclick = () => settingsSheet(rerender);
  const fb = h('button', 'lip-card row-btn', `${icon('heart', 20)}<b>Send feedback</b><span class="grow"></span>${icon('chevron-right', 16)}`);
  fb.onclick = () => enjoySheet('feedback');
  w.append(top, beltCard, h('h2', 'sec-h', 'Statistics'), grid, h('h2', 'sec-h', 'This week'), week, set, fb);
  body.append(w);
  [top, beltCard, grid, week, set, fb].forEach((x, i) => pop(x, i * 40));
}

// ---------- settings ----------
function settingsSheet(rerender) {
  sfx.select();
  let changed = false; // eslint-disable-line no-unused-vars
  sheet((sh, close) => {
    sh.classList.add('tall', 'settings');
    const head = h('div', 'sheet-head', '<h3>Settings</h3>');
    const done = h('button', 'link-btn strong', 'Done');
    done.onclick = () => { sfx.select(); close(); };
    head.append(done);
    sh.append(head);
    const section = (title, footer) => { const s = h('div', 'set-section'); if (title) s.append(h('div', 'set-title', title)); const g = h('div', 'grouped'); s.append(g); if (footer) s.append(h('div', 'set-foot', footer)); sh.append(s); return g; };
    const row = (label, ctrl, sub) => { const r = h('div', 'set-row', `<span class="sr-l">${label}${sub ? `<small>${sub}</small>` : ''}</span>`); r.append(ctrl); return r; };

    const course = section('Course');
    course.append(row('Mahjong style', segmented(['American', 'Riichi'], P.variant === 'american' ? 0 : 1, i => { P.variant = i === 0 ? 'american' : 'riichi'; save(); syncVariant(); changed = true; })));
    const goalSel = h('select', 'set-select');
    [10, 20, 30, 50].forEach(g => goalSel.append(new Option(`${g} XP`, g, false, P.dailyGoal === g)));
    goalSel.onchange = () => { P.dailyGoal = +goalSel.value; save(); changed = true; sfx.select(); };
    course.append(row('Daily goal', goalSel));

    const look = section('Appearance');
    const th = +(localStorage.getItem('mj.theme') || 0);
    look.append(row('Theme', segmented(['System', 'Light', 'Dark'], th, i => { localStorage.setItem('mj.theme', String(i)); applyTheme(); })));
    look.append(row('Tile corner numbers', toggleInput(tileSettings.labels, v => { tileSettings.labels = v; localStorage.setItem('mj.labels', v ? '1' : '0'); clearTileCache(); changed = true; })));

    const feel = section('Sound & feel', haptics.supported ? '' : "This browser doesn't support vibration, so haptics have no effect here.");
    feel.append(row('Sound effects', toggleInput(!sfx.muted, v => setMuted(!v))));
    feel.append(row('Haptics', toggleInput(haptics.enabled, v => { haptics.set(v); haptic.tap(); })));

    const remFoot = h('span', '', reminderFooter());
    const rem = section('Reminders');
    sh.lastChild.append(h('div', 'set-foot'));
    sh.lastChild.lastChild.append(remFoot);
    rem.append(row('Daily reminder', toggleInput(P.remindersOn, async v => {
      if (v) { P.remindersOn = await enableReminders(); } else P.remindersOn = false;
      save(); remFoot.textContent = reminderFooter();
    })));
    const hourSel = h('select', 'set-select');
    [[9, 'Morning'], [12, 'Midday'], [19, 'Evening'], [21, 'Night']].forEach(([hr, n]) => hourSel.append(new Option(`${n} · ${S.hourLabel(hr)}`, hr, false, P.reminderHour === hr)));
    hourSel.onchange = () => { P.reminderHour = +hourSel.value; save(); remFoot.textContent = reminderFooter(); sfx.select(); };
    rem.append(row('Reminder time', hourSel));

    const prog = section('Progress');
    prog.append(row('Unlock all lessons', toggleInput(P.unlockAll, v => { P.unlockAll = v; save(); changed = true; }), 'Skip ahead if you know the basics'));
    const reset = h('button', 'set-danger', 'Reset progress');
    reset.onclick = async () => {
      if (await confirmSheet({ title: 'Reset all progress?', text: 'Your stars, XP and streak go back to zero.', ok: 'Reset' })) { S.resetProgress(); changed = true; close(); }
    };
    prog.append(reset);

    const about = section('', 'Rules: American Mah Jongg (NMJL style) and Japanese Riichi (EMA 2025 / WRC 2025). Mahjong Dojo on the web is free.');
    const fb = h('a', 'set-link', `Send feedback ${icon('chevron-right', 14)}`); fb.href = ISSUES; fb.target = '_blank'; fb.rel = 'noopener';
    const pv = h('a', 'set-link', `Privacy Policy ${icon('chevron-right', 14)}`); pv.href = 'privacy.html';
    about.append(fb, pv);
  }, { onClose: () => { if (rerender) rerender(); else home(); } });
}

function reminderFooter() {
  if (!('Notification' in window)) return "This browser can't show notifications.";
  if (!P.remindersOn) return `A gentle nudge at ${S.hourLabel(P.reminderHour)} if you haven't practiced. Works while Mahjong Dojo is open in a tab.`;
  return `On: a nudge at ${S.hourLabel(P.reminderHour)} if you haven't practiced. Browsers only deliver it while Mahjong Dojo is open in a tab.`;
}

export async function enableReminders() {
  if (!('Notification' in window)) return false;
  let perm = Notification.permission;
  if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; } }
  return perm === 'granted';
}

// While the page is open: one nudge a day at the chosen hour if there's been no practice.
setInterval(() => {
  if (!P.remindersOn || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date(), key = 'mj.reminded';
  if (now.getHours() < (P.reminderHour ?? 19) || S.practicedToday() || localStorage.getItem(key) === S.dayKey()) return;
  localStorage.setItem(key, S.dayKey());
  try { new Notification('Pip is waiting at the dojo', { body: 'A 3-minute lesson keeps your streak alive.', icon: 'icon.svg' }); } catch (e) { /* some browsers need a service worker */ }
}, 60000);

// ---------- enjoy prompt ----------
function maybeAskEnjoy() {
  if (!P.onboarded || P.reviewAsked || P.lessonsCompleted < 3) return;
  setTimeout(() => {
    if (!app.querySelector('.home.active') || app.querySelector('.sheet-ov, .game-screen')) return;
    P.reviewAsked = true; save();
    enjoySheet('ask');
  }, 900);
}

function enjoySheet(start = 'ask') {
  sheet((sh, close) => {
    sh.classList.add('center', 'enjoy');
    const stage = h('div', 'enjoy-stage');
    sh.append(stage);
    const show = which => {
      stage.innerHTML = '';
      if (which === 'ask') {
        stage.append(mascotEl('happy', 96), h('h3', 'sheet-title', 'How are you enjoying Mahjong Dojo?'));
        const faces = h('div', 'faces');
        const face = (label, ic, tint, fn) => { const b = h('button', 'face-btn lip-card', `<span class="t-${tint}">${icon(ic, 30)}</span><b>${label}</b>`); b.onclick = () => { sfx.select(); haptic.tap(); fn(); }; faces.append(b); };
        face('Not really', 'face-meh', 'muted', () => show('feedback'));
        face("It's okay", 'face', 'gold', () => show('feedback'));
        face('Love it!', 'heart', 'red', () => show('love'));
        const later = h('button', 'link-btn', 'Not now'); later.onclick = () => { sfx.select(); close(); };
        stage.append(faces, later);
      } else if (which === 'feedback') {
        stage.append(h('h3', 'sheet-title', 'Thanks for telling us'), h('p', 'sheet-text', 'What would make it better? Pip reads every note.'));
        const ta = h('textarea', 'feedback-text'); ta.rows = 4; ta.placeholder = 'Too hard, too slow, a bug, a lesson you want…';
        const send = h('button', 'chunky primary', 'Send feedback');
        send.onclick = () => {
          sfx.select();
          const t = ta.value.trim();
          if (t) window.open(`${ISSUES}?title=${encodeURIComponent('Feedback')}&body=${encodeURIComponent(t)}`, '_blank', 'noopener');
          show('thanks');
        };
        const skip = h('button', 'link-btn', 'Skip'); skip.onclick = () => { sfx.select(); show('thanks'); };
        stage.append(ta, send, skip);
        setTimeout(() => ta.focus(), 300);
      } else if (which === 'love') {
        stage.append(mascotEl('cheer', 96), h('h3', 'sheet-title', 'That makes Pip so happy!'));
        stage.append(h('p', 'sheet-text', APP_STORE_URL ? 'Mahjong Dojo is on the App Store too. A rating there helps other players find it.' : 'Thank you for learning with us. Tell a friend who wants to play!'));
        if (APP_STORE_URL) { const a = h('a', 'chunky primary', 'Rate on the App Store'); a.href = APP_STORE_URL; a.target = '_blank'; a.rel = 'noopener'; stage.append(a); }
        const back = h('button', APP_STORE_URL ? 'link-btn' : 'chunky primary', 'Back to the dojo'); back.onclick = () => { sfx.select(); close(); };
        stage.append(back);
        sfx.levelUp(); confetti(stage, 30);
      } else {
        stage.append(mascotEl('cheer', 96), h('h3', 'sheet-title', 'Thank you for the feedback!'), h('p', 'sheet-text', "We'll keep making Mahjong Dojo better."));
        const back = h('button', 'chunky primary', 'Back to the dojo'); back.onclick = () => { sfx.select(); close(); };
        stage.append(back);
      }
      stage.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
    };
    show(start);
  });
}

// ---------- lesson runner ----------
const PRAISE = ['Nice!', 'Great!', 'Correct!', 'Excellent!', 'You got it!'];
const pickOne = a => a[Math.floor(Math.random() * a.length)];

const AM_IDS = new Set(unitsFor('american').flatMap(u => u.lessons.concat(u.practice ? [u.practice] : [])).map(l => l.id).concat(['trainer-charleston', 'trainer-jokers']));
function runLesson(lesson, { endless = lesson.id.startsWith('trainer-') || lesson.id.startsWith('practice-') } = {}) {
  syncVariant();
  // A lesson always speaks its own course's language (Crak vs. Characters), whatever course is selected.
  const lv = AM_IDS.has(lesson.id) ? 'american' : 'riichi';
  stepEnv.variant = lv; tileSettings.american = lv === 'american';
  const scr = h('div', 'lesson');
  scr.append(h('div', 'dojo-bg soft'));
  const top = h('header', 'lesson-top');
  const x = h('button', 'icon-btn', icon('x', 22));
  x.setAttribute('aria-label', 'Close lesson');
  const barWrap = h('div', 'pbar-wrap');
  const bar = h('div', 'pbar jade'); const fill = h('div', 'pfill'); bar.append(fill); barWrap.append(bar);
  const counter = h('div', 'trainer-count');
  top.append(x, barWrap);
  if (endless) top.append(counter);
  const body = h('div', 'lesson-body');
  const foot = h('footer', 'lesson-foot');
  const fb = h('div', 'feedback');
  const btn = h('button', 'chunky primary', 'Check');
  foot.append(fb, btn);
  scr.append(top, body, foot);
  autoFit(body);
  setScreen(scr);

  let queue = endless ? [pickOne(lesson.steps)] : lesson.steps.slice();
  const requeued = new Set();
  let idx = 0, mistakes = 0, graded = 0, mode = 'check', current = null, inRow = 0, solved = 0, result = null;
  const startedAt = Date.now();

  x.addEventListener('click', async () => {
    sfx.select();
    if (endless || (idx === 0 && !result)) { home(); return; }
    if (await quitSheet()) home();
  });

  const setBtn = (label, kind, disabled = false) => { btn.textContent = label; btn.className = 'chunky ' + kind; btn.disabled = disabled; };
  const progress = () => {
    fill.style.width = endless ? `${(solved % 10) * 10}%` : `${(idx / queue.length) * 100}%`;
    bar.classList.toggle('gold', inRow >= 3);
    if (endless) counter.innerHTML = `${flameIcon(inRow > 0, 20)}<b class="${inRow > 0 ? 'lit' : ''}">${inRow}</b>`;
  };

  const show = () => {
    const s = queue[idx];
    result = null;
    body.innerHTML = '';
    const host = h('div', 'step');
    body.append(host);
    fb.className = 'feedback'; fb.innerHTML = '';
    foot.className = 'lesson-foot';
    progress();
    const ctl = {
      ready: b => { if (mode === 'check') { btn.disabled = !b; btn.className = 'chunky ' + (b ? 'primary' : 'disabled'); } },
      finish: res => onResult(res),
      launchGame: o => launchGame(o, true),
    };
    current = renderStep(s, host, ctl);
    if (SELF_DRIVEN.has(s.type)) { mode = 'wait'; setBtn('Continue', 'disabled', true); }
    else if (!current) { mode = 'continue'; setBtn('Continue', 'primary'); }
    else { mode = 'check'; setBtn('Check', 'disabled', true); }
    host.animate([{ transform: 'translateX(36px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    body.scrollTop = 0;
  };

  const combo = n => {
    const b = h('div', 'combo', `${n} IN A ROW`);
    barWrap.append(b);
    b.animate([{ transform: 'translateY(10px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    setTimeout(() => { b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).onfinish = () => b.remove(); }, 1600);
  };

  const onResult = res => {
    result = res;
    const s = queue[idx];
    if (res.ok === true) {
      sfx.good(); haptic.success(); graded++; inRow++; solved++;
      if (inRow >= 3 && (inRow === 3 || inRow % 5 === 0)) combo(inRow);
    } else if (res.ok === false) {
      sfx.bad(); haptic.error(); graded++; mistakes++; inRow = 0;
      // Missed questions come back once at the end (not drills/sorting).
      if (!endless && !SELF_DRIVEN.has(s.type) && !requeued.has(s)) {
        const copy = { ...s };
        requeued.add(s); requeued.add(copy);
        queue.push(copy);
      }
    } else sfx.select();
    const kind = res.ok === true ? 'good' : res.ok === false ? 'bad' : 'meh';
    foot.className = 'lesson-foot ' + kind;
    fb.className = 'feedback show ' + kind;
    const head = res.ok === true ? pickOne(PRAISE) : res.ok === false ? 'Not quite' : 'Keep going';
    fb.innerHTML = `<div class="fb-txt"><div class="fb-head"><span class="fb-badge">${icon(res.ok === true ? 'check' : res.ok === false ? 'x' : 'lightbulb', 16)}</span><b>${head}</b></div><span>${res.msg || ''}</span></div>`;
    const m = mascotEl(res.ok === true ? 'cheer' : res.ok === false ? 'sad' : 'think', 54);
    fb.append(m);
    fb.animate([{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    mode = 'continue';
    setBtn('Continue', res.ok === false ? 'danger' : res.ok == null ? 'gold' : 'primary');
    progress();
  };

  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    if (mode === 'check' && current) { onResult(current.check()); return; }
    if (mode === 'continue') {
      sfx.select();
      if (endless) {
        if (result && result.ok === true) { P.trainerSolved++; S.award(2); }
        queue = [pickOne(lesson.steps)]; idx = 0; show(); return;
      }
      if (idx + 1 >= queue.length) { complete(); return; }
      idx++; show();
    }
  });

  const complete = () => {
    const st = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    const wasDone = S.isDone(lesson.id);
    const xp = wasDone ? 5 : 10 + st * 5;
    const accuracy = graded === 0 ? 100 : Math.max(0, Math.round((graded - mistakes) / graded * 100));
    const reward = S.completeLesson(lesson.id, st, xp);
    sfx.done(); haptic.success();
    completionScreen({ title: lesson.title, xp, accuracy, seconds: Math.round((Date.now() - startedAt) / 1000), stars: st, reward }, () => home(lesson.id));
  };
  show();
}

function quitSheet() {
  return confirmSheet({ title: "Wait, don't go!", text: "You'll lose your progress in this lesson.", ok: 'End lesson', cancel: 'Keep learning', mood: 'sad' })
    ;
}

function completionScreen(sum, onDone) {
  const scr = h('div', 'complete-screen');
  scr.append(h('div', 'dojo-bg soft'));
  const c = h('div', 'complete');
  const hero = h('div', 'cmp-hero');
  hero.append(h('i', 'cmp-sun'), h('i', 'cmp-rays'), mascotEl('cheer', 140));
  const starsEl = h('div', 'cmp-stars', [0, 1, 2].map(i => `<span class="cs s${i}">${starIcon(i < sum.stars, i === 1 ? 50 : 40)}</span>`).join(''));
  const title = h('h2', '', sum.stars === 3 ? 'Perfect lesson!' : 'Lesson complete!');
  const sub = h('p', '', sum.title);
  const stats = h('div', 'cmp-stats');
  const card = (t, color, val) => h('div', `cmp-card c-${color}`, `<small>${t}</small><b>${val}</b>`);
  const time = `${Math.floor(sum.seconds / 60)}:${String(sum.seconds % 60).padStart(2, '0')}`;
  const c1 = card('TOTAL XP', 'gold', '0'), c2 = card(sum.accuracy >= 90 ? 'AMAZING' : 'ACCURACY', 'jade', '0%'), c3 = card('SPEEDY', 'blue', time);
  stats.append(c1, c2, c3);
  const btn = h('button', 'chunky primary', 'Continue');
  btn.style.opacity = 0;
  stats.style.opacity = 0;
  c.append(hero, starsEl, title, sub, stats);
  const foot = h('div', 'cmp-foot'); foot.append(btn);
  scr.append(c, foot);
  setScreen(scr);
  confetti(hero, 46);
  hero.querySelector('.cmp-sun').animate([{ transform: 'scale(.3)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' });
  starsEl.querySelectorAll('.cs').forEach((s, i) => {
    s.animate([{ transform: 'scale(.01) rotate(-90deg)' }, { transform: 'scale(1.15) rotate(6deg)', offset: 0.7 }, { transform: 'none' }], { duration: 450, delay: 260 * (i + 1), fill: 'backwards', easing: 'ease-out' });
    if (i < sum.stars) setTimeout(() => { sfx.good(); haptic.tap(); }, 260 * (i + 1));
  });
  [title, sub].forEach((e, i) => pop(e, 300 + i * 50));
  setTimeout(() => {
    stats.style.opacity = 1; btn.style.opacity = 1;
    [c1, c2, c3].forEach((e, i) => pop(e, i * 120));
    pop(btn, 300);
    countUp(c1.querySelector('b'), sum.xp, { duration: 600 });
    countUp(c2.querySelector('b'), sum.accuracy, { duration: 600, fmt: v => v + '%' });
  }, 1050);
  btn.onclick = () => { sfx.select(); if (sum.reward.streakExtended) streakScreen(sum.reward.newStreak, onDone); else onDone(); };
}

function streakScreen(streak, onDone) {
  const scr = h('div', 'complete-screen streak-screen');
  const c = h('div', 'complete');
  const hero = h('div', 'cmp-hero');
  hero.append(h('i', 'cmp-sun flame'), h('div', 'big-flame', flameIcon(true, 150)));
  const num = h('div', 'streak-num', String(Math.max(0, streak - 1)));
  const lab = h('h2', 'flame-t', streak === 1 ? 'day streak started!' : 'day streak!');
  const dots = h('div', 'week-dots');
  for (let i = 0; i < 7; i++) dots.append(h('span', 'wd'));
  c.append(hero, num, lab, dots, h('p', '', 'Practice every day to keep it burning.'));
  const btn = h('button', 'chunky flame', 'Continue');
  const foot = h('div', 'cmp-foot'); foot.append(btn);
  scr.append(c, foot);
  setScreen(scr);
  sfx.levelUp(); haptic.heavy();
  hero.querySelector('.cmp-sun').animate([{ transform: 'scale(.2)' }, { transform: 'scale(1)' }], { duration: 550, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  hero.querySelector('.big-flame').animate([{ transform: 'scale(.1)' }, { transform: 'scale(1)' }], { duration: 550, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  setTimeout(() => { num.textContent = streak; num.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'cubic-bezier(.2,1.4,.4,1)' }); haptic.success(); }, 450);
  const target = Math.min(7, Math.max(1, streak % 7 === 0 ? 7 : streak % 7));
  for (let i = 0; i < target; i++) setTimeout(() => { const d = dots.children[i]; d.classList.add('lit'); d.innerHTML = icon('check', 13); pop(d); }, 600 + i * 90);
  btn.onclick = () => { sfx.select(); onDone(); };
}

// ---------- games ----------
async function launchGame(opts, fromLesson = false) {
  const scr = h('div', 'game-screen');
  app.append(scr);
  scr.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  let g;
  if (opts.variant === 'american') {
    const { AmericanGame } = await import('./american-game.js');
    g = new AmericanGame(scr, { hands: opts.hands || 1, coach: opts.coach !== false });
  } else {
    const { Game } = await import('./game.js');
    g = new Game(scr, opts);
  }
  const res = await g.run();
  await new Promise(r => { scr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = r; });
  scr.remove();
  if (res && res.msg) {
    const won = res.msg.startsWith('You won');
    const pts = parseInt(res.msg.replace(/[^0-9]/g, ''), 10) || 0;
    S.recordHand(won, won ? pts : 0);
    if (!fromLesson) S.award(won ? 15 : 8);
  }
  return res;
}

// ---------- boot ----------
S.rollStreak();
document.addEventListener('visibilitychange', () => { if (!document.hidden) S.rollStreak(); });
// Debug helpers for testing: ?reset=1 clears progress; ?lesson=<id> opens a lesson.
const qs = new URLSearchParams(location.search);
if (qs.get('reset') === '1') { localStorage.clear(); history.replaceState(null, '', location.pathname); location.reload(); }
root();
if (qs.get('lesson') && P.onboarded) {
  const all = unitsFor('american').concat(unitsFor('riichi')).flatMap(u => u.lessons.concat(u.practice ? [u.practice] : [])).concat(Object.values(TRAINERS));
  const l = all.find(x => x.id === qs.get('lesson'));
  if (l) runLesson(l);
}
