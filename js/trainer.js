// Card trainer: learn the American card one section at a time (port of CardTrainer.swift).
// Teach walks through each line in plain words, Recall quizzes it, and progress is saved per line.
// Everything is built from the practice card in card.js, so it never makes up lines of its own.
import { h } from './dom.js';
import { icon, boltIcon } from './icons.js';
import { sfx, haptic, confetti, pop } from './fx.js';
import { progressBar } from './ui.js';
import { mascotEl } from './mascot.js';
import { tileEl } from './tiles.js';
import { PRACTICE_CARD, CARD_FAMILIES, CARD_SUIT_COLORS, cardLineEl, handTiles, jokerableSlots, tileCount } from './card.js';
import * as S from './state.js';

const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const colored = g => g.suit != null && /[0-9D]/.test(g.text);
const same = (a, b) => a.text === b.text && a.suit === b.suit;
/** The line's shape with suit letters renamed in order of first use, so the same hand in other colors compares equal. */
const canonical = groups => { const o = new Map(); return groups.map(g => { if (g.suit == null) return g.text; if (!o.has(g.suit)) o.set(g.suit, o.size); return g.text + o.get(g.suit); }).join(' '); };
const SHAPES = new Set(PRACTICE_CARD.map(x => canonical(x.groups)));
const suitCount = hd => new Set(hd.groups.filter(g => g.suit != null).map(g => g.suit)).size;

// ---------- plain words ----------
function describe(g) {
  const c = g.text[0], n = g.text.length, kind = ['', 'Single', 'Pair', 'Pung', 'Kong', 'Quint'][n];
  if (kind && new Set(g.text).size === 1) {
    const what = { F: n === 1 ? 'Flower' : 'Flowers', D: n === 1 ? 'Dragon' : 'Dragons', N: 'North', E: 'East', W: 'West', S: 'South', 0: 'Soaps' }[c] || c + 's';
    return `${kind} of ${what}`;
  }
  if (g.text === 'NEWS') return 'N E W S: one of each wind';
  const spaced = [...g.text].join(' ');
  return g.text.includes('0') ? `${spaced} as singles (Soap is the 0)` : `${spaced} as singles`;
}
const suitLine = hd => ['No numbered suits: honors and Flowers only.', 'Every colored group is in the same suit.', 'Two suits: each color is a different suit.', 'All three suits: each color is a different suit.'][Math.min(3, suitCount(hd))];
const scoreLine = hd => hd.concealed ? `C${hd.value}: concealed. Build it yourself; you may only call a discard for Mah Jongg. Worth ${hd.value}.` : `X${hd.value}: exposed. You may call discards to finish groups. Worth ${hd.value}.`;
function jokerLine(hd) {
  const n = jokerableSlots(hd);
  if (!n) return 'No Jokers: this line is all pairs and singles.';
  if (n === tileCount(hd)) return 'Every group has 3 or more tiles, so Jokers can stand in for any of them.';
  return `Jokers can fill up to ${n} of the 14 tiles, in groups of 3 or more. Never in a pair or single.`;
}
const groupHTML = g => `<span class="cg" style="color:${colored(g) ? CARD_SUIT_COLORS[Math.min(2, g.suit)] : 'var(--ink)'}">${g.text}</span>`;

// ---------- sessions ----------
const weakest = () => PRACTICE_CARD.map((x, i) => [x, i]).sort((a, b) => S.cardScore(a[0]) - S.cardScore(b[0]) || a[1] - b[1]).map(x => x[0]).filter(x => S.cardScore(x) < S.RECALL_MAX);
const sectionHands = f => PRACTICE_CARD.filter(x => x.family === f);
/** The first section with lines still to learn, or a review of the weakest lines once all are learned. */
export function nextCardSession() {
  for (const f of CARD_FAMILIES) { const hands = sectionHands(f); if (S.cardLearned(hands) < hands.length) return { title: f, hands, teach: true }; }
  const weak = weakest();
  return { title: 'Review', hands: (weak.length ? weak : PRACTICE_CARD).slice(0, 6), teach: false };
}

// ---------- recall questions ----------
/** Hide one group and offer it among groups that would NOT make any real line on the card. */
function missingGroup(hd) {
  const gi = Math.floor(Math.random() * hd.groups.length), right = hd.groups[gi];
  if (hd.groups.length < 2) return null;
  const all = PRACTICE_CARD.flatMap(x => x.groups);
  const pool = [...(colored(right) ? [0, 1, 2].filter(s => s !== right.suit).map(s => ({ text: right.text, suit: s })) : []), ...shuffled(all.filter(g => g.text.length === right.text.length)), ...shuffled(all)];
  const picks = [];
  for (const g of pool) {
    if (picks.length === 3) break;
    if (same(g, right) || picks.some(x => same(x, g))) continue;
    const swapped = hd.groups.map((x, k) => k === gi ? g : x);
    if (swapped.reduce((a, x) => a + x.text.length, 0) === 14 && SHAPES.has(canonical(swapped))) continue;
    picks.push(g);
  }
  if (!picks.length) return null;
  const options = shuffled([...picks, right]);
  return { hand: hd, gi, options, answer: options.indexOf(right) };
}
const scoreLabel = hd => `${hd.concealed ? 'C' : 'X'}${hd.value}`;
function scoring(hd) {
  const right = scoreLabel(hd), wrong = shuffled([...new Set(PRACTICE_CARD.map(scoreLabel))].filter(x => x !== right)).slice(0, 3), options = shuffled([...wrong, right]);
  return { hand: hd, gi: null, options, answer: options.indexOf(right) };
}
/** One "missing group" question per line, plus scoring questions for up to two lines. */
const questionsFor = hands => shuffled([...hands.map(missingGroup).filter(Boolean), ...shuffled(hands).slice(0, 2).map(scoring)]);

// ---------- Guide tab ----------
const TINTS = [['var(--blue-l)', 'var(--blue)'], ['var(--gold-l)', 'var(--gold-d)'], ['var(--jade-l)', 'var(--jade-d)'], ['#FDE2E3', 'var(--red)'], ['#EDE5FF', 'var(--purple)'], ['#FFE8D6', 'var(--flame)']];
/** Progress, sections and review. open(session) starts the trainer. */
export function cardTrainerHome(open) {
  const all = PRACTICE_CARD, n = S.cardLearned(all), el = h('div', 'card-home');
  const R = 25.5, C = 2 * Math.PI * R;
  const go = h('button', 'card-start', `<span class="cs-ring"><svg viewBox="0 0 58 58" width="58" height="58" aria-hidden="true"><circle cx="29" cy="29" r="${R}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="7"/><circle cx="29" cy="29" r="${R}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - n / all.length)}" transform="rotate(-90 29 29)"${n ? '' : ' opacity="0"'}/></svg><b>${n}</b></span>
    <span class="grow"><b>${n} of ${all.length} lines learned</b><small>${n === 0 ? 'Tap to start learning the card' : n < all.length ? 'Tap to keep going' : 'Tap to review the whole card'}</small></span><span class="cs-play">${icon('play', 24)}</span>`);
  go.dataset.tour = 'cardStart';
  go.onclick = () => { sfx.select(); haptic.tap(); open(nextCardSession()); };
  el.append(go);
  if ((n > 0 && n < all.length) || all.some(x => S.cardScore(x) > 0 && S.cardScore(x) < S.RECALL_MAX)) {
    const rv = h('button', 'chunky secondary review-btn', `${icon('cycle', 18)} Review my weakest lines`);
    rv.onclick = () => { sfx.select(); open({ title: 'Review', hands: weakest().slice(0, 6), teach: false }); };
    el.append(rv);
  }
  el.append(h('div', 'list-head', 'SECTIONS'));
  const list = h('div', 'grouped');
  CARD_FAMILIES.forEach((f, i) => {
    const hands = sectionHands(f), k = S.cardLearned(hands), done = k === hands.length, [bg, fg] = TINTS[i % TINTS.length];
    const b = h('button', 'card-section' + (done ? ' done' : ''), `<span class="sn" style="background:${done ? 'var(--gold)' : bg};color:${done ? '#fff' : fg}">${done ? icon('star', 18) : i + 1}</span>`);
    const mid = h('span', 'grow', `<span class="sn-row"><b>${f}</b><small>${k}/${hands.length}</small></span>`);
    mid.append(progressBar(k / hands.length, done ? 'gold' : fg, 9));
    b.append(mid, h('span', 'chev', icon('chevron-right', 16)));
    b.setAttribute('aria-label', `${f}, ${k} of ${hands.length} lines learned`);
    b.onclick = () => { sfx.select(); haptic.tap(); open({ title: f, hands, teach: true }); };
    list.append(b);
  });
  el.append(list);
  return el;
}

// ---------- the trainer (full screen) ----------
const fact = (ic, tint, text) => `<div class="tr-fact"><span class="rr-ic t-${tint}">${icon(ic, 16)}</span><p>${text}</p></div>`;

/** Fills a full-screen element with a session. onClose runs when the player leaves. */
export function runCardTrainer(scr, session, onClose) {
  const { hands, title, teach } = session, qs = questionsFor(hands), before = S.cardLearned(hands), base = teach ? hands.length : 0, total = base + qs.length;
  scr.className += ' lesson card-trainer';
  const top = h('header', 'lesson-top'), x = h('button', 'icon-btn', icon('x', 22)), bar = progressBar(0), skip = h('button', 'tr-skip', 'Skip');
  x.setAttribute('aria-label', 'Close'); x.onclick = () => { sfx.select(); onClose(); };
  top.append(x, bar, skip);
  const body = h('div', 'lesson-body'), foot = h('footer', 'lesson-foot');
  scr.append(top, body, foot);
  let correct = 0;
  const page = (el, prog, showSkip = false) => {
    body.innerHTML = ''; foot.innerHTML = ''; foot.className = 'lesson-foot'; body.append(el); body.scrollTop = 0; bar.set(prog); skip.style.display = showSkip ? '' : 'none';
    el.animate([{ transform: 'translateX(36px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const button = (label, kind, fn) => { const b = h('button', 'chunky ' + kind, label); b.onclick = fn; foot.append(b); return b; };
  skip.onclick = () => { sfx.select(); recall(0); };

  const teachLine = i => {
    const hd = hands[i], el = h('div', 'tr-page', `<div class="tr-head"><small>${title.toUpperCase()}</small><h2>Line ${i + 1} of ${hands.length}</h2></div>`);
    el.append(cardLineEl(hd));
    el.append(h('div', 'tr-groups', hd.groups.map(g => `<div>${groupHTML(g)}<span>${describe(g)}</span></div>`).join('')));
    el.append(h('div', 'tr-facts', fact('palette', 'purple', suitLine(hd)) + fact(hd.concealed ? 'lock' : 'eye', hd.concealed ? 'red' : 'blue', scoreLine(hd)) + fact('star', 'gold', jokerLine(hd)) +
      (hd.groups.some(g => g.text.includes('D') && g.suit != null) ? fact('seal', 'red', 'Dragons go with a suit: Craks take Red, Bams take Green and Dots take Soap.') : '')));
    const ex = h('div', 'tr-build', `<div class="list-head">${suitCount(hd) ? 'ONE WAY TO BUILD IT' : 'THE TILES'}</div>`), row = h('div', 'tr-tiles');
    // green Bams, red Craks and blue Dots, so each color's dragon looks right
    for (const g of hd.groups) { const s = h('span', 'tile-group'); handTiles({ groups: [g] }, [2, 0, 1]).forEach(t => s.append(tileEl(t))); row.append(s); }
    ex.append(row);
    if (suitCount(hd)) ex.append(h('p', '', 'Here green is Bams, red is Craks and blue is Dots. Any suits work, as long as each color is a different suit.'));
    el.append(ex);
    page(el, i / total, qs.length > 0);
    const last = i === hands.length - 1;
    button(last ? (qs.length ? 'Start recall' : 'Finish') : 'Next line', 'primary', () => { sfx.select(); haptic.tap(); last ? recall(0) : teachLine(i + 1); });
  };

  const recall = i => {
    if (i >= qs.length) { finish(); return; }
    const q = qs[i], hd = q.hand, el = h('div', 'tr-page', `<div class="tr-head"><small>${hd.family.toUpperCase()}</small><h2 class="q">${q.gi != null ? 'Which group completes this line?' : 'How is this line scored?'}</h2></div>`);
    const small = hd.groups.length >= 5 || tileCount(hd) + hd.groups.length > 17;
    const line = h('div', 'tr-line' + (small ? ' small' : ''), `<span class="tl-groups">${hd.groups.map((g, k) => k === q.gi ? `<span class="tl-gap" style="--n:${g.text.length}">?</span>` : groupHTML(g)).join('')}</span>${q.gi != null ? `<b class="cl-val${hd.concealed ? ' c' : ''}">${scoreLabel(hd)}</b>` : ''}`);
    const opts = h('div', 'tr-opts');
    let chosen = null, checked = false;
    const btns = q.options.map((o, k) => {
      const b = h('button', 'tr-opt lip-card', q.gi != null ? groupHTML(o) : `<span class="cg" style="color:${o[0] === 'C' ? 'var(--red)' : 'var(--ink)'}">${o}</span>`);
      b.setAttribute('aria-label', q.gi != null ? describe(o) : o);
      b.onclick = () => { if (checked) return; sfx.select(); chosen = k; btns.forEach((y, j) => y.classList.toggle('sel', j === k)); go.disabled = false; go.className = 'chunky primary'; };
      opts.append(b); return b;
    });
    el.append(line, opts);
    page(el, (base + i) / total);
    const go = button('Check', 'disabled', () => {
      checked = true;
      const ok = chosen === q.answer;
      if (ok) { correct++; sfx.good(); haptic.success(); } else { sfx.bad(); haptic.error(); }
      S.recordRecall(hd, ok);
      btns.forEach((b, k) => { b.classList.remove('sel'); if (k === q.answer) { b.classList.add('ok'); b.insertAdjacentHTML('beforeend', icon('check', 22)); } else if (k === chosen) { b.classList.add('no'); b.insertAdjacentHTML('beforeend', icon('x', 22)); } });
      if (q.gi != null) { const gap = line.querySelector('.tl-gap'); gap.innerHTML = groupHTML(q.options[q.answer]); pop(gap); }
      bar.set((base + i + 1) / total);
      const g = q.gi != null && hd.groups[q.gi];
      const msg = q.gi != null ? (ok ? "That's the line." : `It's ${g.text} in that color: ${describe(g).toLowerCase()}.`) : ok ? 'Right.' : scoreLine(hd);
      foot.innerHTML = ''; foot.className = 'lesson-foot ' + (ok ? 'good' : 'bad');
      const fb = h('div', 'feedback show ' + (ok ? 'good' : 'bad'), `<div class="fb-txt"><div class="fb-head"><span class="fb-badge">${icon(ok ? 'check' : 'x', 16)}</span><b>${ok ? 'Nice!' : 'Not quite'}</b></div><span>${msg}</span></div>`);
      fb.setAttribute('role', 'status');
      foot.append(fb);
      button('Continue', ok ? 'primary' : 'danger', () => { sfx.select(); recall(i + 1); });
    });
    go.disabled = true;
  };

  const finish = () => {
    const xp = correct * 2; if (xp) S.award(xp);
    sfx.done(); haptic.success();
    const n = S.cardLearned(hands), gained = Math.max(0, n - before), perfect = qs.length && correct === qs.length;
    const el = h('div', 'tr-page tr-done'); el.append(mascotEl(perfect ? 'cheer' : 'wave', 110), h('h2', '', title));
    if (qs.length) el.append(h('p', 'tr-score', `${correct} of ${qs.length} right`));
    const box = h('div', 'tr-learned', `<div class="sn-row"><b>Lines learned</b><small>${n} of ${hands.length}</small></div>`);
    box.append(progressBar(n / hands.length, n === hands.length ? 'gold' : 'jade'));
    if (gained) box.append(h('small', 'up', `+${gained} newly learned`)); else if (n < hands.length) box.append(h('small', '', 'Recall a line right twice to learn it.'));
    el.append(box);
    if (xp) el.append(h('p', 'tr-xp', `${boltIcon(true, 20)} +${xp} XP`));
    page(el, 1);
    if (perfect) confetti(el.firstChild, 40);
    button('Done', 'primary', () => { sfx.select(); onClose(); });
  };
  teach ? teachLine(0) : recall(0);
}
