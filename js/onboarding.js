// The long onboarding, ported from OnboardingView.swift + OnboardingPages.swift.
// (The iOS notification page is left out: browsers can't deliver a reminder once the tab is closed.)
// 0 splash, 1 intro, 2 style, 3 why, 4 level, 5 heard from, 6 goal, 7 time, 8 commit, 9 building, 10 plan
import { h } from './dom.js';
import { tileEl } from './tiles.js';
import { sfx, haptic, pop, confetti } from './fx.js';
import { icon, tilesIcon, flameIcon, levelIcon, alarmIcon, phoneTileIcon } from './icons.js';
import { mascotEl, speechBubble, mascotSays } from './mascot.js';
import { P, save, hourLabel } from './state.js';
import { unitsFor } from './lessons.js';

const PAGES = 11, BUILDING = 9;

const MOTIVATIONS = [
  ['friends', 'Play with friends', 'people3', 'jade'],
  ['club', 'Join a club or game night', 'building', 'blue'],
  ['mind', 'Keep my mind sharp', 'brain', 'purple'],
  ['family', 'Carry on a family tradition', 'house', 'red'],
  ['win', 'Win more games', 'trophy', 'gold'],
  ['fun', 'Just for fun', 'sparkle', 'flame'],
];
const HEARD = [
  ['Facebook', 'facebook', 'fb'], ['Instagram', 'camera', 'ig'], ['A friend or family member', 'people', 'jade'],
  ['App Store', 'search', 'blue'], ['TikTok', 'note', 'tt'], ['Somewhere else', 'dots', 'muted'],
];
const LEVELS = [['I\'m brand new', 'Never touched a tile', 1], ['I know the basics', 'I know sets and pairs', 2], ['I play already', 'I want strategy and yaku', 3]];
const GOALS = [['Casual', 10, '3 min / day'], ['Regular', 20, '6 min / day'], ['Serious', 30, '10 min / day'], ['Intense', 50, '15 min / day']];
export const TIMES = [
  ['Morning', 'With my coffee, around 9 am', 'sunrise', 'gold', 9],
  ['Midday', 'On a lunch break, around noon', 'sun', 'flame', 12],
  ['Evening', 'After dinner, around 7 pm', 'sunset', 'red', 19],
  ['Night', 'Winding down, around 9 pm', 'moon', 'purple', 21],
];
const timeName = hr => (TIMES.find(t => t[4] === hr) || TIMES[2])[0];
const minutes = goal => ({ 10: 3, 20: 6, 30: 10, 50: 15 })[goal] || 6;
const LEVEL_NAMES = ['Brand new', 'Knows the basics', 'Plays already'];
const daysToFirstGame = (goal, exp) => Math.max(3, (({ 10: 21, 20: 14, 30: 10, 50: 7 })[goal] || 14) - exp * 4);
const variantTitle = v => v === 'american' ? 'American Mah Jongg' : 'Japanese Riichi';

export function runOnboarding(root, { onFinish, enableReminders }) {
  const st = { page: 0, variant: 'american', motivations: new Set(), experience: null, heardFrom: null, goal: 20, hour: 19, committed: false, hasSet: null };
  let forward = true;

  const saveAnswers = () => {
    P.variant = st.variant; P.experience = st.experience ?? 0; P.dailyGoal = st.goal ?? 20;
    P.motivations = [...st.motivations].sort(); P.heardFrom = st.heardFrom; P.reminderHour = st.hour ?? 19;
    save();
  };
  const go = p => { sfx.select(); forward = p > st.page; if (p >= BUILDING) saveAnswers(); st.page = p; render(); };
  const back = () => { sfx.select(); forward = false; st.page = Math.max(0, st.page === BUILDING + 1 ? BUILDING - 1 : st.page - 1); render(); };
  const canContinue = () => ({ 3: st.motivations.size > 0, 4: st.experience != null, 5: st.heardFrom != null, 6: st.goal != null, 7: st.hour != null, 8: st.committed })[st.page] ?? true;

  let footBtn = null;
  const refreshFoot = () => {
    if (!footBtn) return;
    if (st.page === PAGES - 1) return;
    const ok = canContinue();
    footBtn.disabled = !ok;
    footBtn.className = 'chunky ' + (ok ? 'primary' : 'disabled');
    footBtn.textContent = st.page === 8 && !st.committed ? 'Hold the circle to commit' : 'Continue';
  };

  // Pip writes your answer down on the notepad.
  const jot = () => { const m = [...root.querySelectorAll('.mascot-says')].pop(); if (m && m.jot) m.jot(); };

  function render() {
    const old = root.firstElementChild;
    const scr = h('div', 'ob-page-wrap');
    if (st.page === 0) scr.append(splash());
    else {
      scr.classList.add('ob');
      scr.append(h('div', 'dojo-bg'));
      if (st.page !== BUILDING) {
        const head = h('div', 'ob-head');
        const b = h('button', 'icon-btn', icon('chevron-left', 22));
        b.setAttribute('aria-label', 'Back');
        b.onclick = back;
        const bar = h('div', 'pbar jade'); const fill = h('div', 'pfill'); bar.append(fill);
        fill.style.width = `${((st.page - (forward ? 1 : -1)) / (PAGES - 1)) * 100}%`;
        requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${(st.page / (PAGES - 1)) * 100}%`; }));
        head.append(b, bar);
        scr.append(head);
      }
      const body = h('div', 'ob-body');
      body.append(pageContent());
      scr.append(body);
      if (st.page !== BUILDING) {
        const foot = h('div', 'ob-foot');
        footBtn = h('button', 'chunky primary');
        if (st.page === PAGES - 1) { footBtn.textContent = 'Get my plan'; footBtn.onclick = finish; }
        else footBtn.onclick = () => { if (canContinue()) go(st.page + 1); };
        foot.append(footBtn);
        scr.append(foot);
        refreshFoot();
      } else footBtn = null;
    }
    root.append(scr);
    if (old) {
      if (old.classList.contains('ob') && scr.classList.contains('ob')) {
        const ob = old.querySelector('.ob-body');
        old.querySelector('.ob-head')?.remove(); old.querySelector('.ob-foot')?.remove(); old.querySelector('.dojo-bg')?.remove();
        old.classList.add('leaving');
        ob && ob.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${forward ? -60 : 60}px)`, opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
        setTimeout(() => old.remove(), 220);
      } else {
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = () => old.remove();
      }
    }
    const ob = scr.querySelector('.ob-body');
    if (ob) ob.animate([{ transform: `translateX(${forward ? 60 : -60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  function finish() {
    sfx.levelUp(); haptic.success();
    saveAnswers();
    onFinish();
  }

  // ---------- pages ----------
  function pageContent() {
    switch (st.page) {
      case 1: return intro();
      case 2: return stylePage();
      case 3: return multiPage();
      case 4: return levelPage();
      case 5: return heardPage();
      case 6: return goalPage();
      case 7: return timePage();
      case 8: return commitPage();
      case 9: return buildingPage();
      default: return planPage();
    }
  }

  function splash() {
    const s = h('div', 'splash');
    const fall = h('div', 'falling');
    const types = [0, 4, 8, 9, 13, 17, 18, 22, 26, 27, 28, 31, 32, 33];
    for (let i = 0; i < 20; i++) {
      const depth = 0.35 + Math.random() * 0.65;
      const t = tileEl(types[i % types.length], { noLabel: true });
      t.style.setProperty('--w', (18 + depth * 26) + 'px');
      t.style.left = (2 + Math.random() * 96) + '%';
      t.style.opacity = (0.25 + depth * 0.45).toFixed(2);
      t.style.filter = `blur(${((1 - depth) * 2.2).toFixed(1)}px)`;
      t.style.animationDuration = (1 / (0.035 + depth * 0.05)).toFixed(1) + 's';
      t.style.animationDelay = (-Math.random() * 25).toFixed(1) + 's';
      t.style.setProperty('--spin', ((Math.random() - 0.5) * 80).toFixed(0) + 'deg');
      fall.append(t);
    }
    const mid = h('div', 'splash-mid');
    const hero = h('div', 'splash-hero');
    hero.append(h('i', 'ring r1'), h('i', 'ring r2'));
    let pip = mascotEl('cheer', 150);
    hero.append(pip);
    const title = h('h1', 'splash-title', [...'Mahjong Dojo'].map((c, i) => `<span style="animation-delay:${0.7 + i * 0.035}s">${c === ' ' ? '&nbsp;' : c}</span>`).join(''));
    const tag = h('p', 'splash-tag', 'Learn mahjong, one tile at a time.');
    mid.append(hero, title, tag);
    const btns = h('div', 'splash-btns');
    const start = h('button', 'chunky white', 'Get started');
    start.onclick = () => go(1);
    btns.append(start, h('small', '', 'No account needed · Free on the web'));
    s.append(fall, mid, btns);
    setTimeout(() => sfx.whoosh(), 250);
    setTimeout(() => { const w = mascotEl('wave', 150); pip.replaceWith(w); pip = w; }, 1500);
    return s;
  }

  function intro() {
    const c = h('div', 'ob-intro');
    c.append(mascotEl('wave', 170), speechBubble("Hi, I'm Pip! I'll teach you mahjong. First, a few quick questions so I can build your plan.", { tail: 'bottom' }));
    pop(c);
    return c;
  }

  function stylePage() {
    const c = h('div', 'ob-col');
    c.append(mascotSays('Which mahjong do you want to learn?', 'think'));
    const list = h('div', 'ob-list');
    const opt = (v, title, sub, tiles, rec) => {
      const b = h('button', 'lip-card opt-card' + (st.variant === v ? ' sel' : ''));
      const fan = h('div', 'mini-fan');
      tiles.forEach(t => fan.append(tileEl(t, { noLabel: true })));
      b.append(fan, h('div', 'oc-txt', `${rec ? '<i class="rec">RECOMMENDED</i>' : ''}<b>${title}</b><small>${sub}</small>`));
      b.onclick = () => { sfx.select(); haptic.tap(); st.variant = v; jot(); list.querySelectorAll('.opt-card').forEach(x => x.classList.toggle('sel', x === b)); };
      return b;
    };
    list.append(opt('american', 'American Mah Jongg', 'Jokers, the Charleston and the yearly card. The most popular style in the US.', [35, 34, 31], true),
      opt('riichi', 'Japanese Riichi', 'Riichi, yaku and fast strategy. Popular in Japan and online.', [33, 27, 4], false),
      h('p', 'ob-hint', 'You can switch any time in Profile.'));
    list.querySelectorAll(':scope > *').forEach((x, i) => pop(x, 200 + i * 70));
    c.append(list);
    return c;
  }

  function optionRow(ic, tint, title, sub, selected, multi, onTap) {
    const b = h('button', 'lip-card opt-row' + (selected ? ' sel' : ''));
    b.innerHTML = `<span class="or-ic t-bg-${tint}">${icon(ic, 19)}</span><span class="or-txt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${multi ? `<span class="or-check">${icon('check', 16)}</span>` : ''}`;
    b.onclick = () => { sfx.select(); haptic.tap(); onTap(b); jot(); refreshFoot(); };
    return b;
  }

  function multiPage() {
    const c = h('div', 'ob-col');
    c.append(mascotSays('Why do you want to learn? Pick all that fit.', 'think'));
    const list = h('div', 'ob-list');
    MOTIVATIONS.forEach(([id, title, ic, tint], i) => {
      const r = optionRow(ic, tint, title, null, st.motivations.has(id), true, b => {
        if (st.motivations.has(id)) st.motivations.delete(id); else st.motivations.add(id);
        b.classList.toggle('sel', st.motivations.has(id));
      });
      list.append(r); pop(r, 150 + i * 50);
    });
    c.append(list);
    return c;
  }

  function singleList(items, isSel, set) {
    const list = h('div', 'ob-list');
    items.forEach((it, i) => {
      const r = optionRow(it.ic, it.tint, it.title, it.sub, isSel(it), false, b => { set(it); list.querySelectorAll('.opt-row').forEach(x => x.classList.toggle('sel', x === b)); });
      list.append(r); pop(r, 150 + i * 55);
    });
    return list;
  }

  function levelPage() {
    const c = h('div', 'ob-col');
    c.append(mascotSays('How much mahjong do you know?', 'think'));
    const list = h('div', 'ob-list');
    LEVELS.forEach(([title, sub, lvl], i) => {
      const b = h('button', 'lip-card opt-row' + (st.experience === i ? ' sel' : ''));
      b.innerHTML = `<span class="level-bars">${[1, 2, 3].map(k => `<i class="${k <= lvl ? 'on' : ''}" style="height:${8 + k * 7}px"></i>`).join('')}</span><span class="or-txt"><b>${title}</b><small>${sub}</small></span>`;
      b.onclick = () => { sfx.select(); haptic.tap(); st.experience = i; jot(); list.querySelectorAll('.opt-row').forEach(x => x.classList.toggle('sel', x === b)); refreshFoot(); };
      list.append(b); pop(b, 200 + i * 70);
    });
    c.append(list);
    return c;
  }

  function heardPage() {
    const c = h('div', 'ob-col');
    c.append(mascotSays('How did you hear about Mahjong Dojo?'));
    c.append(singleList(HEARD.map(([title, ic, tint]) => ({ title, ic, tint })), it => st.heardFrom === it.title, it => { st.heardFrom = it.title; }));
    return c;
  }

  function goalPage() {
    const c = h('div', 'ob-col');
    c.append(mascotSays('Pick a daily goal. You can change it later.'));
    const box = h('div', 'goal-list');
    GOALS.forEach(([name, g, sub]) => {
      const b = h('button', 'goal-row' + (st.goal === g ? ' sel' : ''), `<b>${name}</b><span>${sub}</span>`);
      b.onclick = () => { sfx.select(); haptic.tap(); st.goal = g; jot(); box.querySelectorAll('.goal-row').forEach(x => x.classList.toggle('sel', x === b)); refreshFoot(); };
      box.append(b);
    });
    pop(box, 200);
    c.append(box);
    return c;
  }

  function timePage() {
    const c = h('div', 'ob-col');
    c.append(mascotSays("When's the best time for your daily lesson?", 'think'));
    c.append(singleList(TIMES.map(([title, sub, ic, tint, hour]) => ({ title, sub, ic, tint, hour })), it => st.hour === it.hour, it => { st.hour = it.hour; }));
    return c;
  }

  function commitPage() {
    const c = h('div', 'ob-col center');
    const says = h('div', '');
    const setSays = () => { says.innerHTML = ''; says.append(mascotSays(st.committed ? "That's the spirit! See you at the dojo every day." : 'People who commit to a daily habit learn much faster. Ready?', st.committed ? 'cheer' : 'happy')); };
    setSays();
    const pledge = h('p', 'pledge', `I commit to practicing <b>${minutes(st.goal)} minutes a day</b> to learn ${variantTitle(st.variant)}.`);
    const R = 88, C = 2 * Math.PI * R;
    const circle = h('button', 'commit' + (st.committed ? ' done' : ''));
    circle.setAttribute('aria-label', 'Press and hold to commit');
    circle.innerHTML = `<svg viewBox="0 0 190 190"><circle cx="95" cy="95" r="${R}" fill="none" stroke="var(--line)" stroke-width="14"/><circle class="cm-fill" cx="95" cy="95" r="${R}" fill="none" stroke="var(--jade)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${st.committed ? 0 : C}" transform="rotate(-90 95 95)"/></svg><span class="cm-in">${icon(st.committed ? 'check' : 'tap', 54)}</span>`;
    const label = h('div', 'commit-label', st.committed ? 'Committed' : 'Press and hold');
    const fillEl = circle.querySelector('.cm-fill');
    let timer = null, anim = null;
    const startHold = e => {
      e.preventDefault();
      if (st.committed) return;
      haptic.tap(); circle.classList.add('holding');
      anim = fillEl.animate([{ strokeDashoffset: C }, { strokeDashoffset: 0 }], { duration: 1400, easing: 'linear', fill: 'forwards' });
      timer = setTimeout(commit, 1400);
    };
    const endHold = () => {
      if (st.committed) return;
      circle.classList.remove('holding');
      clearTimeout(timer);
      if (anim) { anim.cancel(); anim = null; }
    };
    const commit = () => {
      st.committed = true;
      sfx.levelUp(); haptic.success();
      circle.classList.remove('holding'); circle.classList.add('done');
      fillEl.setAttribute('stroke-dashoffset', 0);
      circle.querySelector('.cm-in').innerHTML = icon('check', 54);
      circle.querySelector('.cm-in').animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
      label.textContent = 'Committed';
      confetti(circle, 36);
      setSays(); refreshFoot();
    };
    circle.addEventListener('pointerdown', startHold);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => circle.addEventListener(ev, endHold));
    circle.addEventListener('contextmenu', e => e.preventDefault());
    circle.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !st.committed) { e.preventDefault(); commit(); } });
    c.append(says, pledge, circle, label);
    pop(pledge, 200); pop(circle, 300);
    return c;
  }

  function buildingPage() {
    const c = h('div', 'ob-col center building');
    const STEPS = ['Reading your answers', 'Matching lessons to your level', 'Choosing your practice hands', 'Setting your daily goal', 'Scheduling your reminders', 'Finishing your plan'];
    const R = 92, C = 2 * Math.PI * R;
    const ring = h('div', 'build-ring');
    ring.innerHTML = `<svg viewBox="0 0 200 200"><defs><linearGradient id="bg-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--jade)"/><stop offset=".5" stop-color="#7CC6A8"/><stop offset="1" stop-color="var(--jade)"/></linearGradient></defs><circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--line)" stroke-width="16"/><circle class="br-fill" cx="100" cy="100" r="${R}" fill="none" stroke="url(#bg-g)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 100 100)"/></svg>`;
    const mid = h('div', 'br-mid');
    const pctEl = h('b', '', '0%');
    let pip = mascotEl('write', 54);
    mid.append(pctEl, pip);
    ring.append(mid);
    const list = h('div', 'build-steps');
    const rows = STEPS.map(s => { const r = h('div', 'bs-row', `<span class="bs-ic"><i class="circle"></i></span><span>${s}</span>`); list.append(r); return r; });
    c.append(h('h2', 'page-title', 'Building your plan'), ring, list);
    const fill = ring.querySelector('.br-fill');
    let pct = 0, asking = false, alive = true;
    const update = () => {
      pctEl.textContent = pct + '%';
      if (pct === 50) { const m = mascotEl('think', 54); pip.replaceWith(m); pip = m; }
      fill.setAttribute('stroke-dashoffset', C * (1 - pct / 100));
      rows.forEach((r, i) => {
        const done = pct >= Math.floor((i + 1) * 100 / STEPS.length), active = !done && pct >= Math.floor(i * 100 / STEPS.length);
        const was = r.dataset.s;
        const now = done ? 'done' : active ? 'active' : 'idle';
        if (was === now) return;
        r.dataset.s = now; r.className = 'bs-row ' + now;
        r.querySelector('.bs-ic').innerHTML = done ? icon('check', 14) : active ? '<i class="spin"></i>' : '<i class="circle"></i>';
        if (done) pop(r.querySelector('.bs-ic'));
      });
    };
    const ask = () => new Promise(res => {
      asking = true;
      const ov = h('div', 'ob-modal-ov');
      const m = h('div', 'ob-modal', '<small>QUICK QUESTION</small><b>Do you have a mahjong set at home?</b>');
      const row = h('div', 'two-btns');
      const no = h('button', 'chunky secondary', 'Not yet'), yes = h('button', 'chunky primary', 'Yes, I do');
      const ans = v => { sfx.select(); st.hasSet = v; ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).onfinish = () => ov.remove(); asking = false; res(); };
      no.onclick = () => ans(false); yes.onclick = () => ans(true);
      row.append(no, yes); m.append(row); ov.append(m);
      c.append(ov);
      ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      m.animate([{ transform: 'scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    });
    (async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      while (pct < 100) {
        await sleep([23, 47, 78, 91].includes(pct) ? 380 : 20 + Math.random() * 28);
        if (!c.isConnected && pct > 0) { alive = false; return; }
        pct++; update();
        if (pct % 17 === 0) sfx.tick();
        if (pct === 62 && st.hasSet == null) await ask();
      }
      sfx.done(); haptic.success();
      await sleep(550);
      if (alive && c.isConnected) go(10);
    })();
    return c;
  }

  function planPage() {
    const c = h('div', 'ob-col plan');
    c.append(mascotSays("Your plan is ready! Here's how we'll get you playing.", 'cheer'));
    const days = daysToFirstGame(st.goal, st.experience ?? 0);
    const date = new Date(Date.now() + days * 864e5).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
    const proj = h('div', 'lip-card proj', `<small>You'll play your first full game by</small><b>${date}</b>`);
    proj.append(projectionChart());
    const chips = h('div', 'plan-chips');
    const chip = (ic, tint, label, value) => h('div', 'lip-card plan-chip', `<span class="pc-ic" style="background:color-mix(in srgb, var(--${tint}) 14%, transparent)">${ic}</span><span><small>${label}</small><b>${value}</b></span>`);
    chips.append(chip(tilesIcon(true, 26), 'jade', 'Style', st.variant === 'american' ? 'American' : 'Riichi'), chip(levelIcon(24), 'purple', 'Level', LEVEL_NAMES[Math.min(st.experience ?? 0, 2)]),
      chip(flameIcon(true, 22), 'flame', 'Daily goal', `${minutes(st.goal)} min a day`), chip(alarmIcon(25), 'red', 'Practice time', timeName(st.hour)));
    c.append(proj, chips);
    if (st.hasSet === false) c.append(h('div', 'lip-card plan-note', `<span>${phoneTileIcon(30)}</span><span>No set needed. You'll play every game right here against friendly bots.</span>`));
    c.append(h('h2', 'sec-h', 'Your path'));
    const path = h('div', 'plan-path');
    unitsFor(st.variant).forEach((u, i) => {
      const skipped = (st.experience === 1 && i === 0) || (st.experience === 2 && i < 2);
      const r = h('div', `lip-card pp-row pal-${u.palette}` + (skipped ? ' skipped' : ''), `<span class="pp-n">${skipped ? icon('check', 18) : i + 1}</span><span><b>${u.title}</b><small>${skipped ? 'Skipped, revisit any time' : u.subtitle}</small></span>`);
      path.append(r); pop(r, 450 + i * 60);
    });
    c.append(path);
    const rem = h('div', 'lip-card plan-rem', `<span class="t-gold">${icon('bell', 22)}</span><span><b>Daily reminder</b><small>At ${hourLabel(st.hour)}, while Mahjong Dojo is open in a tab</small></span>`);
    const sw = h('span', 'switch' + (P.remindersOn ? ' on' : ''), '<i></i>');
    sw.setAttribute('role', 'switch');
    sw.onclick = async () => {
      sfx.select();
      const on = !P.remindersOn;
      P.remindersOn = on ? await enableReminders() : false;
      save();
      sw.classList.toggle('on', P.remindersOn);
    };
    rem.append(sw);
    if ('Notification' in window) c.append(rem);
    [proj, chips].forEach((x, i) => pop(x, 150 + i * 150));
    return c;
  }

  function projectionChart() {
    const W = 300, H = 118;
    const pts = [[0.04, 0.92], [0.34, 0.66], [0.63, 0.34], [0.96, 0.08]].map(([x, y]) => [x * W, y * H]);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2; d += ` C${mx} ${a[1]} ${mx} ${b[1]} ${b[0]} ${b[1]}`; }
    const labels = ['Today', 'Tiles', 'First hand', 'Full game'];
    const el = h('div', 'proj-chart');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H + 22}" preserveAspectRatio="none"><defs><linearGradient id="pj" x1="0" x2="1"><stop offset="0" stop-color="var(--gold)"/><stop offset="1" stop-color="var(--jade)"/></linearGradient></defs>
      <path class="pj-line" d="${d}" fill="none" stroke="url(#pj)" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
      ${pts.map((p, i) => `<circle class="pj-dot" style="animation-delay:${0.3 + i * 0.45}s" cx="${p[0]}" cy="${p[1]}" r="6.5" fill="${i === 3 ? 'var(--jade)' : 'var(--card)'}" stroke="${i === 3 ? 'var(--jade-d)' : 'var(--jade)'}" stroke-width="3"/>`).join('')}
      ${labels.map((l, i) => `<text x="${Math.min(Math.max(pts[i][0], 22), W - 30)}" y="${H + 16}" text-anchor="middle" class="pj-label${i === 3 ? ' last' : ''}">${l}</text>`).join('')}</svg>`;
    return el;
  }

  render();
}
