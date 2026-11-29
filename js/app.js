import { UNITS, ALL_LESSONS, YAKU_GUIDE } from './lessons.js';
import { renderStep, SELF_DRIVEN, h, autoFit } from './steps.js';
import { tileEl, tileRow, parseFlat, settings as tileSettings, clearTileCache } from './tiles.js';
import { sfx, setMuted, buzz, pop, confetti, sleep, countUp } from './fx.js';
import { Game } from './game.js';

const app = document.getElementById('app');

// ---------- progress ----------
const KEY = 'mj.progress.v1';
const state = Object.assign({ done: {}, xp: 0, streak: 0, lastDay: null, unlockAll: false, labels: true, tab: 'learn' }, JSON.parse(localStorage.getItem(KEY) || '{}'));
tileSettings.labels = state.labels;
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const today = () => new Date().toISOString().slice(0, 10);
function bumpStreak() {
  const t = today();
  if (state.lastDay === t) return;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  state.streak = state.lastDay === y ? state.streak + 1 : 1;
  state.lastDay = t;
}
const isUnlocked = idx => state.unlockAll || idx === 0 || !!state.done[ALL_LESSONS[idx - 1].id] || !!state.done[ALL_LESSONS[idx].id];

// ---------- screens ----------
function setScreen(el, dir = 'fwd') {
  const old = app.querySelector('.screen.active');
  el.classList.add('screen', 'active');
  app.append(el);
  el.animate([{ transform: `translateX(${dir === 'fwd' ? 40 : -40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  if (old) {
    old.classList.remove('active');
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = () => old.remove();
  }
}

// ---------- home ----------
function home(justDone = null) {
  const scr = h('div', 'home');
  const top = h('header', 'home-top');
  top.innerHTML = `<div class="brand"><span class="logo">🀄</span>Mahjong Dojo</div>
    <div class="stats"><span class="stat" title="Day streak">🔥 ${state.streak}</span><span class="stat" title="XP">⭐ ${state.xp}</span><button class="icon-btn gear" aria-label="Settings">⚙︎</button></div>`;
  top.querySelector('.gear').addEventListener('click', () => settingsSheet());
  const body = h('div', 'home-body');
  const tabs = h('nav', 'tabbar');
  const TABS = [['learn', '🧭', 'Learn'], ['play', '🀄', 'Play'], ['guide', '📖', 'Guide']];
  for (const [k, ic, lab] of TABS) {
    const b = h('button', 'tab' + (state.tab === k ? ' on' : ''), `<span class="ti">${ic}</span><span>${lab}</span>`);
    b.addEventListener('click', () => { state.tab = k; save(); sfx.select(); tabs.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); renderTab(); });
    tabs.append(b);
  }
  scr.append(top, body, tabs);
  const renderTab = () => {
    body.innerHTML = '';
    body.scrollTop = 0;
    if (state.tab === 'learn') learnTab(body, justDone);
    else if (state.tab === 'play') playTab(body);
    else guideTab(body);
    justDone = null;
  };
  renderTab();
  setScreen(scr, 'back');
}

function learnTab(body, justDone) {
  let gidx = 0;
  const currentIdx = ALL_LESSONS.findIndex((l, i) => !state.done[l.id] && isUnlocked(i));
  let currentEl = null;
  for (const u of UNITS) {
    const unit = h('section', 'unit');
    const doneN = u.lessons.filter(l => state.done[l.id]).length;
    const banner = h('div', 'unit-banner', `<div><small>UNIT ${UNITS.indexOf(u) + 1}</small><b>${u.title}</b></div><span>${doneN}/${u.lessons.length}</span>`);
    banner.style.background = u.color;
    unit.append(banner);
    const path = h('div', 'path');
    u.lessons.forEach((l, k) => {
      const idx = gidx++;
      const unlocked = isUnlocked(idx);
      const stars = state.done[l.id] || 0;
      const isCur = idx === currentIdx;
      const node = h('button', 'node' + (stars ? ' done' : '') + (unlocked ? '' : ' locked') + (isCur ? ' current' : ''));
      node.style.setProperty('--off', `${Math.sin(k * 1.25) * 70}px`);
      node.style.setProperty('--uc', u.color);
      const disc = h('div', 'node-disc');
      const ic = parseFlat(l.icon)[0];
      disc.append(unlocked ? tileEl(ic.t, { red: ic.red, size: 'nd' }) : h('span', 'lock', '🔒'));
      node.append(disc);
      node.append(h('div', 'node-label', l.title));
      if (stars) node.append(h('div', 'node-stars', '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>'));
      if (isCur) node.append(h('div', 'start-bubble', idx === 0 ? 'START' : 'NEXT'));
      node.addEventListener('click', () => {
        if (!unlocked) { sfx.bad(); node.animate([{ transform: 'translateX(var(--off)) rotate(0)' }, { transform: 'translateX(var(--off)) rotate(-6deg)' }, { transform: 'translateX(var(--off)) rotate(6deg)' }, { transform: 'translateX(var(--off)) rotate(0)' }], { duration: 300 }); return; }
        sfx.select(); buzz(8);
        runLesson(l);
      });
      path.append(node);
      if (isCur) currentEl = node;
      if (justDone && l.id === justDone) node.classList.add('just-done');
    });
    unit.append(path);
    body.append(unit);
  }
  const allDone = ALL_LESSONS.every(l => state.done[l.id]);
  const end = h('div', 'path-end', allDone ? '🏆 Course complete! Head to <b>Play</b>.' : 'Finish the course to become a Riichi player.');
  body.append(end);
  body.querySelectorAll('.node').forEach((n, i) => pop(n, i * 25));
  if (currentEl) setTimeout(() => currentEl.scrollIntoView({ block: 'center', behavior: justDone ? 'smooth' : 'auto' }), justDone ? 350 : 0);
}

function playTab(body) {
  const wrap = h('div', 'play');
  wrap.append(h('h2', 'sec-title', 'Play'));
  const coachRow = h('label', 'toggle-row', `<span>🎓 Coach mode<small>Hints, safe tiles, warnings</small></span><input type="checkbox" ${state.coach !== false ? 'checked' : ''}>`);
  coachRow.querySelector('input').addEventListener('change', e => { state.coach = e.target.checked; save(); sfx.select(); });
  const card = (icon, title, sub, fn, cls = '') => {
    const c = h('button', 'play-card ' + cls, `<span class="pc-ic">${icon}</span><span class="pc-txt"><b>${title}</b><small>${sub}</small></span><span class="pc-go">›</span>`);
    c.addEventListener('click', () => { sfx.select(); buzz(8); fn(); });
    return c;
  };
  wrap.append(
    card('🀄', 'Quick hand', 'One hand vs. 3 bots · ~3 min', () => launchGame({ mode: 'single', coach: state.coach !== false }).then(() => home())),
    card('🌅', 'East round', 'A full short game · ~15 min', () => launchGame({ mode: 'east', coach: state.coach !== false }).then(() => home()), 'feature'),
    coachRow,
  );
  wrap.append(h('h2', 'sec-title', 'Trainers'));
  wrap.append(
    card('🎯', 'Discard trainer', 'Endless "best discard" puzzles', () => runTrainer('discard')),
    card('👂', 'Wait trainer', 'Spot every winning tile', () => runTrainer('waits')),
  );
  body.append(wrap);
  wrap.querySelectorAll('.play-card, .toggle-row').forEach((c, i) => pop(c, i * 50));
}

function guideTab(body) {
  const wrap = h('div', 'guide');
  wrap.append(h('h2', 'sec-title', 'Cheat sheet'));
  const basics = h('div', 'g-card');
  basics.innerHTML = `<b>A turn</b><p>Draw → (Tsumo?) → discard. Others may Ron, Pon, or Chi (left player only) your discard.</p>
    <b>To win</b><p>4 sets + 1 pair (or 7 pairs) <em>and</em> at least one yaku. Not furiten for Ron.</p>
    <b>2025 rules</b><p>Kiriage mangan (4h30fu, 3h60fu = 8,000). Double-wind pair = 2 fu. Riichi needs ≥1 tile left in the wall.</p>`;
  wrap.append(basics);
  for (const g of YAKU_GUIDE) {
    wrap.append(h('h3', 'g-group', g.group));
    for (const y of g.items) {
      const row = h('details', 'yaku-item');
      row.innerHTML = `<summary><span>${y.name}${y.closed ? ' <i class="closed">closed</i>' : ''}</span><b>${y.han}</b></summary><p>${y.desc}</p>`;
      if (y.tiles) row.append(tileRow(y.tiles, { size: 'xs' }));
      row.addEventListener('toggle', () => { if (row.open) { sfx.select(); row.querySelectorAll('.tile').forEach((t, i) => pop(t, i * 20)); } });
      wrap.append(row);
    }
  }
  body.append(wrap);
}

function settingsSheet() {
  sfx.select();
  const ov = h('div', 'sheet-ov');
  const sh = h('div', 'sheet');
  sh.innerHTML = `<div class="grab"></div><h3>Settings</h3>`;
  const tog = (label, sub, val, fn) => {
    const r = h('label', 'toggle-row', `<span>${label}<small>${sub}</small></span><input type="checkbox" ${val ? 'checked' : ''}>`);
    r.querySelector('input').addEventListener('change', e => { fn(e.target.checked); sfx.select(); });
    sh.append(r);
  };
  tog('🔊 Sound', 'Tile clacks and chimes', !sfx.muted, v => setMuted(!v));
  tog('🔢 Beginner labels', 'Small numbers in tile corners', state.labels, v => { state.labels = v; tileSettings.labels = v; clearTileCache(); save(); });
  tog('🔓 Unlock all lessons', 'Skip ahead if you know the basics', state.unlockAll, v => { state.unlockAll = v; save(); });
  const reset = h('button', 'ghost-btn danger', 'Reset progress');
  reset.addEventListener('click', () => { if (confirm('Reset all progress?')) { Object.assign(state, { done: {}, xp: 0, streak: 0, lastDay: null }); save(); close(); } });
  const done = h('button', 'big-btn', 'Done');
  sh.append(reset, done);
  ov.append(sh);
  app.append(ov);
  sh.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' });
  const close = () => { ov.remove(); home(); };
  done.addEventListener('click', close);
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
}

// ---------- lesson runner ----------
function runLesson(lesson, { trainer = null } = {}) {
  const scr = h('div', 'lesson');
  const top = h('header', 'lesson-top');
  const x = h('button', 'icon-btn', '✕');
  const bar = h('div', 'pbar'); const fill = h('div', 'pfill'); bar.append(fill);
  const counter = h('div', 'trainer-count');
  top.append(x, bar);
  if (trainer) top.append(counter);
  const body = h('div', 'lesson-body');
  const foot = h('footer', 'lesson-foot');
  const fb = h('div', 'feedback');
  const btn = h('button', 'big-btn', 'Check');
  foot.append(fb, btn);
  scr.append(top, body, foot);
  autoFit(body);
  setScreen(scr);

  const steps = trainer ? null : lesson.steps;
  let idx = 0, mistakes = 0, graded = 0, mode = 'check', current = null, streak = 0, solved = 0;
  x.addEventListener('click', () => { sfx.select(); home(); });

  const show = () => {
    const s = trainer ? trainer() : steps[idx];
    body.innerHTML = '';
    const host = h('div', 'step');
    body.append(host);
    fb.className = 'feedback'; fb.innerHTML = '';
    foot.className = 'lesson-foot';
    fill.style.width = trainer ? `${Math.min(100, (solved % 10) * 10)}%` : `${(idx / steps.length) * 100}%`;
    if (trainer) counter.innerHTML = `🔥 ${streak}`;
    const ctl = {
      ready: b => { if (mode === 'check') btn.disabled = !b; },
      finish: res => onResult(res),
      launchGame: o => launchGame(o, true),
    };
    current = renderStep(s, host, ctl);
    if (SELF_DRIVEN.has(s.type)) { mode = 'wait'; btn.disabled = true; btn.textContent = 'Continue'; }
    else if (!current) { mode = 'continue'; btn.disabled = false; btn.textContent = 'Continue'; }
    else { mode = 'check'; btn.disabled = true; btn.textContent = 'Check'; }
    host.animate([{ transform: 'translateX(36px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const onResult = res => {
    if (res.ok !== null) graded++;
    if (res.ok === false) mistakes++;
    if (trainer) { if (res.ok) { streak++; solved++; } else streak = 0; counter.innerHTML = `🔥 ${streak}`; }
    const kind = res.ok === true ? 'good' : res.ok === false ? 'bad' : 'meh';
    foot.className = 'lesson-foot ' + kind;
    fb.className = 'feedback show ' + kind;
    const head = res.ok === true ? pick(['Nice!', 'Correct!', 'Great!', 'Exactly!', 'Nailed it!']) : res.ok === false ? 'Not quite' : 'Keep going';
    fb.innerHTML = `<b>${res.ok === true ? '✓' : res.ok === false ? '✕' : '•'} ${head}</b><span>${res.msg || ''}</span>`;
    fb.animate([{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    if (res.ok === true) { sfx.good(); buzz(12); } else if (res.ok === false) { sfx.bad(); buzz([20, 40, 20]); }
    mode = 'continue'; btn.disabled = false; btn.textContent = 'Continue';
  };
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    if (mode === 'check' && current) { onResult(current.check()); return; }
    if (mode === 'continue') {
      sfx.select();
      if (trainer) { show(); return; }
      idx++;
      if (idx >= steps.length) complete(); else show();
    }
  });
  const complete = () => {
    fill.style.width = '100%';
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    const xp = 10 + stars * 5;
    const prev = state.done[lesson.id] || 0;
    state.done[lesson.id] = Math.max(prev, stars);
    state.xp += xp;
    bumpStreak();
    save();
    body.innerHTML = '';
    foot.className = 'lesson-foot';
    fb.className = 'feedback';
    const c = h('div', 'complete');
    c.innerHTML = `<div class="cmp-badge">${tileEl(parseFlat(lesson.icon)[0].t, { size: 'lg', red: parseFlat(lesson.icon)[0].red }).outerHTML}</div>
      <h2>Lesson complete!</h2><p>${lesson.title}</p>
      <div class="cmp-stars">${[0, 1, 2].map(i => `<span class="star ${i < stars ? 'on' : ''}">★</span>`).join('')}</div>
      <div class="cmp-xp">+<b>0</b> XP</div>`;
    body.append(c);
    sfx.done();
    confetti(c.querySelector('.cmp-badge'), 46);
    c.querySelector('.cmp-badge').animate([{ transform: 'scale(.3) rotate(-20deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(4deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'ease-out' });
    c.querySelectorAll('.star').forEach((s, i) => {
      s.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.4)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 420, delay: 450 + i * 220, fill: 'backwards', easing: 'ease-out' });
      if (i < stars) setTimeout(() => sfx.good(), 450 + i * 220);
    });
    setTimeout(() => countUp(c.querySelector('.cmp-xp b'), xp, { duration: 500 }), 1100);
    btn.textContent = 'Continue'; btn.disabled = false; mode = 'done';
    btn.onclick = () => { sfx.select(); home(lesson.id); };
  };
  show();
}
const pick = a => a[Math.floor(Math.random() * a.length)];

function runTrainer(kind) {
  const titles = { discard: ['Best discard?', 'Which tile goes?', 'Your move'], waits: ['What wins?', 'Find the waits', 'Ready! On what?'] };
  runLesson({ id: 'trainer-' + kind, title: kind, icon: '1z', steps: [] }, {
    trainer: () => ({ type: kind, random: true, title: pick(titles[kind]) }),
  });
}

async function launchGame(opts, overlayOnly = false) {
  const scr = h('div', 'game-screen');
  app.append(scr);
  scr.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const g = new Game(scr, opts);
  const res = await g.run();
  await new Promise(r => { scr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = r; });
  scr.remove();
  if (!overlayOnly && res) { state.xp += 20; bumpStreak(); save(); }
  return res;
}

// unlock audio on first touch (iOS)
window.addEventListener('pointerdown', () => sfx.tick && null, { once: true });
home();
