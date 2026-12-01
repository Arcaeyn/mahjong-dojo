// Lesson step renderers. Each returns { check() -> {ok, msg} } for checkable steps,
// or null for info steps. Self-driven steps call ctl.finish(result).
import { tileEl, tileRow, parse, parseFlat, tileName, shortName, americanName, seqNotation } from './tiles.js';
import * as E from './engine.js';
import { sfx, buzz, pop, shake, sleep, confetti, haptic } from './fx.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { mascotEl } from './mascot.js';
import { inlineHand, cardLineEl, PRACTICE_CARD, handTiles, hasSingles, jokerableSlots, randomSuits } from './card.js';
import { setupArt } from './art.js';
export { h };
// The lesson runner sets this so quizzes name tiles in the current variant's terms.
export const stepEnv = { variant: 'american' };
const tname = t => stepEnv.variant === 'american' ? americanName(t) : tileName(t);
const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const names = ts => ts.map(shortName).join(' ');

function header(s, host) {
  if (s.title) host.append(h('h2', 'st-title', s.title));
  if (s.text) host.append(h('p', 'st-text', s.text));
}
export function dealIn(root, base = 0) {
  const tiles = root.querySelectorAll('.tile');
  tiles.forEach((t, i) => pop(t, base + i * 32));
  const n = Math.min(4, tiles.length);
  for (let i = 0; i < n; i++) setTimeout(() => sfx.tick(), base + i * 90);
}

function tilesFromSpec(spec) {
  return parseFlat(spec);
}

// Simple selectable tile strip. items: [{t, red}]
function strip(items, { size = 'md', multi = false, max = 99, onChange, cls = '', noLabel = false } = {}) {
  const row = h('div', 'tile-row pickable ' + cls);
  const sel = new Set();
  const els = items.map((x, i) => {
    const el = tileEl(x.t, { red: x.red, size, noLabel });
    el.tabIndex = 0;
    el.addEventListener('click', () => {
      if (row.classList.contains('locked')) return;
      if (sel.has(i)) { sel.delete(i); el.classList.remove('sel'); }
      else {
        if (!multi) { sel.forEach(j => els[j].classList.remove('sel')); sel.clear(); }
        if (sel.size >= max) return;
        sel.add(i); el.classList.add('sel');
      }
      sfx.select(); buzz(6);
      onChange && onChange(sel);
    });
    row.append(el);
    return el;
  });
  return { row, sel, els, lock: () => row.classList.add('locked') };
}

const R = {};

R.info = (s, host) => {
  header(s, host);
  const stage = h('div', 'stage');
  if (s.art) stage.append(setupArt(s.art));
  if (s.card) s.card.forEach((c, i) => { const el = cardLineEl(inlineHand(c)); stage.append(el); pop(el, i * 80); });
  if (s.rows) for (const r of s.rows) {
    const line = h('div', 'row-labeled');
    if (r.label) line.append(h('div', 'row-label', r.label));
    line.append(tileRow(r.tiles, { size: r.size || s.size || 'sm' }));
    stage.append(line);
  }
  if (s.tiles) stage.append(tileRow(s.tiles, { size: s.size || 'lg' }));
  if (s.flow) {
    const f = h('div', 'flow');
    s.flow.forEach((x, i) => {
      if (i) f.append(h('div', 'flow-arrow', x.arrow || '→'));
      const c = h('div', 'flow-item' + (x.glow ? ' glow' : ''));
      c.append(tileRow(x.tiles, { size: x.size || s.size || 'md' }));
      if (x.label) c.append(h('div', 'flow-label', x.label));
      f.append(c);
    });
    stage.append(f);
  }
  if (s.table) {
    const t = h('div', 'mini-table');
    for (const [a, b, hl] of s.table) {
      const r = h('div', 'mt-row' + (hl ? ' hl' : ''));
      r.append(h('span', '', a), h('b', '', b));
      t.append(r);
    }
    stage.append(t);
    t.querySelectorAll('.mt-row').forEach((r, i) => pop(r, i * 60));
  }
  if (s.bullets) {
    const ul = h('div', 'bullets');
    s.bullets.forEach((b, i) => { const li = h('div', 'bullet', `<span class="bn">${i + 1}</span><span>${b}</span>`); ul.append(li); pop(li, 120 + i * 90); });
    stage.append(ul);
  }
  if (s.note) { const n = h('div', 'note', `${icon('lightbulb', 18)}<span>${s.note}</span>`); stage.append(n); pop(n, 350); }
  if (!s.rows && !s.tiles && !s.flow && !s.table && !s.bullets && !s.card && !s.art) { const m = mascotEl('happy', 120); m.classList.add('info-pip'); stage.append(m); pop(m, 100); }
  host.append(stage);
  dealIn(stage);
  sfx.tick();
  return null;
};

R.pick = (s, host, ctl) => {
  header(s, host);
  const items = tilesFromSpec(s.tiles);
  const st = strip(items, { multi: true, size: s.size || 'md', onChange: sel => ctl.ready(sel.size > 0), cls: 'wrap' });
  host.append(h('div', 'stage').appendChild(st.row).parentNode);
  dealIn(st.row);
  return {
    check() {
      st.lock();
      let ok = true;
      items.forEach((x, i) => {
        const want = s.match(x.t, x.red), got = st.sel.has(i);
        if (want && got) st.els[i].classList.add('right');
        else if (want && !got) { st.els[i].classList.add('missed'); ok = false; }
        else if (!want && got) { st.els[i].classList.add('wrong'); ok = false; }
      });
      return { ok, msg: ok ? s.good || 'Exactly right.' : s.explain || 'The highlighted tiles were the answer.' };
    },
  };
};

R.choice = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  if (s.card) stage.append(cardLineEl(inlineHand(s.card)));
  if (s.tiles) stage.append(tileRow(s.tiles, { size: s.size || 'md' }));
  if (s.context) {
    const c = h('div', 'context-row');
    c.append(mascotEl('think', 52), h('div', 'bubble tail-left context', s.context));
    stage.append(c); pop(c, 50);
  }
  const opts = h('div', 'options' + (s.options.some(o => o.tiles) ? ' tile-options' : ''));
  let chosen = -1;
  const btns = s.options.map((o, i) => {
    const b = h('button', 'option');
    if (o.tiles) b.append(tileRow(o.tiles, { size: 'md' }));
    if (o.label) b.append(h('span', 'opt-label', o.label));
    b.addEventListener('click', () => {
      if (opts.classList.contains('locked')) return;
      btns.forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); chosen = i; sfx.select(); buzz(6);
      ctl.ready(true);
    });
    opts.append(b);
    pop(b, 150 + i * 60);
    return b;
  });
  stage.append(opts);
  host.append(stage);
  dealIn(stage);
  return {
    check() {
      opts.classList.add('locked');
      const ok = chosen === s.answer;
      btns[s.answer].classList.add('right');
      if (!ok) btns[chosen].classList.add('wrong');
      return { ok, msg: s.explain || (ok ? 'Correct.' : 'Not quite.') };
    },
  };
};

R.set = (s, host, ctl) => {
  header(s, host);
  const items = tilesFromSpec(s.tiles);
  const st = strip(items, { multi: true, max: 3, size: 'md', onChange: sel => ctl.ready(sel.size === 3), cls: 'wrap' });
  const stage = h('div', 'stage'); stage.append(st.row); host.append(stage);
  dealIn(st.row);
  return {
    check() {
      st.lock();
      const picked = [...st.sel].map(i => items[i].t);
      const kind = E.isSet(picked);
      const ok = kind && (s.need === 'any' || s.need === kind);
      [...st.sel].forEach(i => st.els[i].classList.add(ok ? 'right' : 'wrong'));
      if (ok) return { ok, msg: kind === 'sequence' ? 'A sequence: 3 in a row, same suit.' : 'A triplet: 3 identical tiles.' };
      return { ok, msg: s.explain || (kind ? `That's a ${kind}, but we wanted a ${s.need}.` : 'Those three don\'t form a set.') };
    },
  };
};

// Arrange 14 tiles into 4 sets + pair.
R.group = (s, host, ctl) => {
  header(s, host);
  const items = tilesFromSpec(s.tiles).sort((a, b) => a.t - b.t);
  const stage = h('div', 'stage');
  const slots = h('div', 'group-slots');
  const slotEls = [];
  for (let i = 0; i < 5; i++) { const sl = h('div', 'slot' + (i === 4 ? ' pair' : ''), `<span>${i === 4 ? 'pair' : 'set'}</span>`); slots.append(sl); slotEls.push(sl); }
  const pool = h('div', 'tile-row pickable wrap');
  const resetBtn = h('button', 'chunky ghost small', `${icon('refresh', 16)} Reset`);
  stage.append(slots, pool, resetBtn);
  host.append(stage);
  let used, sel, setCount, els;
  const build = () => {
    pool.innerHTML = ''; used = new Set(); sel = []; setCount = 0;
    slotEls.forEach((sl, i) => { sl.innerHTML = `<span>${i === 4 ? 'pair' : 'set'}</span>`; sl.classList.remove('filled'); });
    els = items.map((x, i) => {
      const el = tileEl(x.t, { red: x.red, size: 'md' });
      el.addEventListener('click', () => tap(i));
      pool.append(el);
      return el;
    });
    dealIn(pool);
  };
  const commit = (idxs, slot) => {
    const target = slotEls[slot];
    target.innerHTML = '';
    target.classList.add('filled');
    idxs.forEach((i, k) => {
      used.add(i);
      const t = tileEl(items[i].t, { red: items[i].red, size: 'sm' });
      target.append(t); pop(t, k * 50);
      els[i].classList.add('gone');
    });
    sfx.clack(); buzz(12);
  };
  const tap = i => {
    if (used.has(i)) return;
    const k = sel.indexOf(i);
    if (k >= 0) { sel.splice(k, 1); els[i].classList.remove('sel'); sfx.select(); return; }
    sel.push(i); els[i].classList.add('sel'); sfx.select(); buzz(5);
    const left = items.length - used.size;
    if (left === 2 && sel.length === 2) {
      const [a, b] = sel.map(j => items[j].t);
      sel.forEach(j => els[j].classList.remove('sel'));
      if (a === b) { commit(sel, 4); sel = []; done(); }
      else { shake(pool); sfx.bad(); sel = []; }
      return;
    }
    if (sel.length === 3) {
      const kind = E.isSet(sel.map(j => items[j].t));
      sel.forEach(j => els[j].classList.remove('sel'));
      if (kind && setCount < 4) { commit(sel, setCount); setCount++; }
      else { sel.forEach(j => shake(els[j])); sfx.bad(); }
      sel = [];
    }
  };
  const done = () => {
    resetBtn.style.visibility = 'hidden';
    confetti(slots, 18);
    ctl.finish({ ok: true, msg: s.good || '4 sets + 1 pair. That\'s a winning hand!' });
  };
  resetBtn.addEventListener('click', () => { sfx.select(); build(); });
  build();
  return null;
};

function handStrip(types, opts) {
  return strip(types.map(t => ({ t, red: false })), Object.assign({ size: 'hand', cls: 'hand-strip' }, opts));
}

R.discard = (s, host, ctl) => {
  header(s, host);
  const types = !s.tiles ? E.randomHand(3, 1) : tilesFromSpec(s.tiles).map(x => x.t).sort((a, b) => a - b);
  const stage = h('div', 'stage');
  const sh = E.shanten(E.counts(types));
  stage.append(h('div', 'meter-line', sh <= 0 ? 'Ready after the right discard' : `${sh} away from ready`));
  const st = handStrip(types, { onChange: sel => ctl.ready(sel.size === 1) });
  stage.append(st.row);
  const info = h('div', 'ukeire');
  stage.append(info);
  host.append(stage);
  dealIn(st.row);
  return {
    check() {
      st.lock();
      const i = [...st.sel][0];
      const pickT = types[i];
      const an = E.discardAnalysis(E.counts(types));
      const best = an[0];
      const mine = an.find(a => a.t === pickT);
      const ok = mine.shanten === best.shanten && mine.total >= best.total;
      const bestTs = an.filter(a => a.shanten === best.shanten && a.total === best.total).map(a => a.t);
      st.els.forEach((el, k) => { if (bestTs.includes(types[k])) el.classList.add('right'); });
      if (!ok) st.els[i].classList.add('wrong');
      const accept = best.tiles.map(x => x.t);
      info.innerHTML = '';
      const lab = h('div', 'uk-label', `Discard ${shortName(best.t)} → <b>${best.total}</b> tiles help:`);
      info.append(lab, tileRow(accept.map(shortNameToNotation).join(' '), { size: 'xs', cls: 'uk-row' }));
      dealIn(info);
      const worse = mine.shanten > best.shanten ? 'it moves you further from ready' : `only ${mine.total} tiles help after that`;
      return { ok, msg: ok ? `Best choice: ${best.total} tiles improve your hand.` : `Better: ${tileName(best.t)}. With your pick, ${worse}.` };
    },
  };
};
function shortNameToNotation(t) {
  if (t < 27) return `${(t % 9) + 1}${'mps'[Math.floor(t / 9)]}`;
  return `${t - 26}z`;
}
export const toNotation = ts => ts.map(shortNameToNotation).join('');

R.waits = (s, host, ctl) => {
  header(s, host);
  const types = !s.tiles ? E.randomTenpai() : tilesFromSpec(s.tiles).map(x => x.t);
  const stage = h('div', 'stage');
  stage.append(tileRow(toNotation(types), { size: 'hand', cls: 'hand-strip' }));
  stage.append(h('div', 'picker-label', 'Tap every tile that wins'));
  const picker = h('div', 'picker');
  const chosen = new Set();
  const answer = E.waits(E.counts(types));
  const suits = new Set(types.map(E.suitOf));
  const rows = [0, 1, 2].filter(x => suits.has(x) || answer.some(a => E.suitOf(a) === x));
  const cells = {};
  for (const r of rows) {
    const line = h('div', 'picker-row');
    for (let n = 0; n < 9; n++) {
      const t = r * 9 + n;
      const el = tileEl(t, { size: 'pk' });
      el.addEventListener('click', () => {
        if (picker.classList.contains('locked')) return;
        if (chosen.has(t)) { chosen.delete(t); el.classList.remove('sel'); } else { chosen.add(t); el.classList.add('sel'); }
        sfx.select(); buzz(5); ctl.ready(chosen.size > 0);
      });
      cells[t] = el; line.append(el);
    }
    picker.append(line);
  }
  if (types.some(E.isHonor) || answer.some(E.isHonor)) {
    const line = h('div', 'picker-row');
    for (let t = 27; t < 34; t++) {
      const el = tileEl(t, { size: 'pk' });
      el.addEventListener('click', () => {
        if (picker.classList.contains('locked')) return;
        if (chosen.has(t)) { chosen.delete(t); el.classList.remove('sel'); } else { chosen.add(t); el.classList.add('sel'); }
        sfx.select(); ctl.ready(chosen.size > 0);
      });
      cells[t] = el; line.append(el);
    }
    picker.append(line);
  }
  stage.append(picker);
  host.append(stage);
  dealIn(stage);
  return {
    check() {
      picker.classList.add('locked');
      let ok = answer.length === chosen.size && answer.every(t => chosen.has(t));
      for (const t of answer) cells[t] && cells[t].classList.add(chosen.has(t) ? 'right' : 'missed');
      for (const t of chosen) if (!answer.includes(t)) cells[t].classList.add('wrong');
      const list = answer.map(tileName).join(', ');
      return { ok, msg: ok ? (answer.length > 2 ? `Nice: a ${answer.length}-way wait!` : `Right: ${list}.`) : `It wins on: ${list}.` };
    },
  };
};

R.safe = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  const riv = h('div', 'opp-river');
  riv.append(h('div', 'river-label', `${s.who || 'Opponent'}'s discards <span class="riichi-tag">RIICHI</span>`));
  const rr = h('div', 'tile-row river-row');
  tilesFromSpec(s.river).forEach((x, i) => rr.append(tileEl(x.t, { red: x.red, size: 'sm', side: i === s.riichiAt })));
  riv.append(rr);
  stage.append(riv);
  stage.append(h('div', 'picker-label', 'Your hand: pick the safest discard'));
  const items = tilesFromSpec(s.tiles);
  const st = strip(items, { size: 'hand', cls: 'hand-strip', onChange: sel => ctl.ready(sel.size === 1) });
  stage.append(st.row);
  host.append(stage);
  dealIn(stage);
  const ans = new Set(parseFlat(s.answer).map(x => x.t));
  return {
    check() {
      st.lock();
      const i = [...st.sel][0];
      const ok = ans.has(items[i].t);
      st.els.forEach((el, k) => { if (ans.has(items[k].t)) el.classList.add('right'); });
      if (!ok) st.els[i].classList.add('wrong');
      return { ok, msg: s.explain };
    },
  };
};

// Solo draw/discard mini game.
R.drill = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage drill');
  host.append(stage);
  const run = () => {
    stage.innerHTML = '';
    // build start hand at target shanten
    let wall, hand;
    for (let k = 0; k < 400; k++) {
      wall = E.shuffle(E.wallTypes());
      hand = wall.splice(0, 13).sort((a, b) => a - b);
      const sh = E.shanten(E.counts(hand));
      if (sh === s.start) break;
    }
    let drawsLeft = s.draws;
    let drawn = null;
    let selIdx = -1;
    let finished = false;
    const meter = h('div', 'shanten-meter');
    const counter = h('div', 'draw-counter');
    const top = h('div', 'drill-top'); top.append(meter, counter);
    const handRow = h('div', 'tile-row hand-row');
    const btns = h('div', 'drill-btns');
    const hintBtn = h('button', 'chunky ghost small', `${icon('lightbulb', 16)} Hint`);
    const tsumoBtn = h('button', 'chunky danger small pulse hidden', 'Tsumo!');
    btns.append(hintBtn, tsumoBtn);
    const coach = h('div', 'coach-line', 'Tap a tile, then tap again to discard.');
    const pond = h('div', 'pond');
    stage.append(top, pond, coach, handRow, btns);

    const updateMeter = () => {
      const c = E.counts(hand);
      const sh = E.shanten(c);
      const steps = [3, 2, 1, 0];
      meter.innerHTML = steps.map(n => `<span class="pip ${sh <= n ? 'on' : ''}"></span>`).join('') +
        `<em>${sh <= 0 ? (sh < 0 ? 'Complete!' : 'Ready (tenpai)!') : sh + ' away from ready'}</em>`;
      counter.textContent = `${drawsLeft} draws left`;
      return sh;
    };
    const render = (animateLast = false) => {
      handRow.innerHTML = '';
      hand.forEach((t, i) => {
        const el = tileEl(t, { size: 'hand' });
        el.addEventListener('click', () => tapTile(i, el));
        handRow.append(el);
      });
      if (drawn != null) {
        const el = tileEl(drawn, { size: 'hand', cls: 'drawn' });
        el.addEventListener('click', () => tapTile(-2, el));
        handRow.append(el);
        if (animateLast) el.animate([{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1,.4,1)' });
      }
      selIdx = -1;
    };
    const draw = () => {
      if (drawsLeft <= 0) return fail();
      drawn = wall.shift(); drawsLeft--;
      sfx.draw();
      render(true);
      const full = [...hand, drawn];
      const sh = E.shanten(E.counts(full));
      updateMeter();
      if (sh === -1) {
        tsumoBtn.classList.remove('hidden');
        coach.textContent = 'You drew your winning tile!';
        if (s.goal === 'tenpai') return succeed();
      } else tsumoBtn.classList.add('hidden');
    };
    const tapTile = (i, el) => {
      if (finished || drawn == null) return;
      if (selIdx !== i) {
        handRow.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
        el.classList.add('sel'); selIdx = i; sfx.select(); buzz(5);
        return;
      }
      // discard
      const t = i === -2 ? drawn : hand[i];
      if (i !== -2) { hand.splice(i, 1); hand.push(drawn); }
      hand.sort((a, b) => a - b);
      drawn = null;
      sfx.clack(); buzz(10);
      el.animate([{ transform: 'translateY(-10px)' }, { transform: 'translateY(-60px) scale(.6)', opacity: 0 }], { duration: 180 });
      setTimeout(() => {
        render();
        const sh = updateMeter();
        coach.textContent = `Discarded ${tileName(t)}.`;
        const pt = tileEl(t, { size: 'xs' }); pond.append(pt);
        pt.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1,.4,1)' });
        if (s.goal === 'tenpai' && sh === 0) return succeed();
        setTimeout(draw, 240);
      }, 150);
    };
    const succeed = () => {
      if (finished) return;
      finished = true;
      const w = E.waits(E.counts(hand));
      coach.innerHTML = s.goal === 'tenpai' ? `Ready! Waiting on <b>${w.map(tileName).join(', ')}</b>.` : 'Tsumo! You won the hand.';
      sfx.win(); confetti(handRow, 30);
      handRow.querySelectorAll('.tile').forEach((el, k) => el.animate([{ transform: 'none' }, { transform: 'translateY(-8px)' }, { transform: 'none' }], { duration: 360, delay: k * 25 }));
      ctl.finish({ ok: true, msg: s.goal === 'tenpai' ? 'You reached tenpai.' : 'Self-drawn win!' });
    };
    const fail = () => {
      finished = true;
      coach.textContent = 'Out of draws. The wall can be cruel.';
      const again = h('button', 'chunky ghost small', `${icon('refresh', 16)} Try again`);
      again.addEventListener('click', () => { sfx.select(); run(); });
      btns.innerHTML = ''; btns.append(again);
      ctl.finish({ ok: null, msg: 'No worries: luck matters too. Try again or move on.' });
    };
    hintBtn.addEventListener('click', () => {
      if (drawn == null || finished) return;
      const full = [...hand, drawn];
      const an = E.discardAnalysis(E.counts(full));
      const bestT = an[0].t;
      const els = [...handRow.querySelectorAll('.tile')];
      const idx = full.findIndex(t => t === bestT);
      const el = idx === full.length - 1 ? els[els.length - 1] : els[hand.indexOf(bestT)];
      el && el.classList.add('hint');
      coach.textContent = `Try ${tileName(bestT)}: ${an[0].total} tiles would help after.`;
      sfx.select();
    });
    tsumoBtn.addEventListener('click', () => {
      hand.push(drawn); drawn = null; hand.sort((a, b) => a - b); render(); succeed();
      tsumoBtn.classList.add('hidden');
    });
    render(); updateMeter(); dealIn(handRow);
    setTimeout(draw, 600);
  };
  run();
  return null;
};

R.game = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  const b = h('button', 'chunky primary', `${icon('play', 18)} Start the hand`);
  b.addEventListener('click', async () => {
    sfx.select();
    const am = stepEnv.variant === 'american';
    const res = await ctl.launchGame(am ? { variant: 'american', hands: 1, coach: true } : { mode: 'single', coach: true });
    ctl.finish({ ok: true, msg: res && res.msg ? res.msg : am ? 'You played a full hand of American Mah Jongg!' : 'You played a full hand of Riichi!' });
    b.innerHTML = `${icon('refresh', 18)} Play again`;
  });
  const promo = h('div', 'game-promo');
  [31, 33, 32].forEach((t, i) => promo.append(tileEl(t, { cls: 'gp' + i })));
  stage.append(promo, b);
  if (s.bullets) {
    const ul = h('div', 'bullets');
    s.bullets.forEach(x => ul.append(h('div', 'bullet', x)));
    stage.append(ul);
  }
  host.append(stage);
  return null;
};


// ---------- tile reading (both variants) ----------

function poolTypes(pool) {
  let ts = { suits: [...Array(27).keys()], honors: [27, 28, 29, 30, 31, 32, 33], specials: [31, 32, 33, 34, 35], all: [...Array(34).keys()] }[pool] || [];
  if (stepEnv.variant === 'american' && (pool === 'all' || pool === 'specials')) ts = ts.concat([34, 35]);
  if (stepEnv.variant === 'riichi') ts = ts.filter(t => t < 34);
  return [...new Set(ts)].sort((a, b) => a - b);
}
function distractors(t, pool, count) {
  let similar = [];
  if (t < 27) {
    const n = t % 9, su = Math.floor(t / 9);
    similar = [0, 1, 2].filter(x => x !== su).map(x => x * 9 + n).concat([n - 1, n + 1, n + 2].filter(x => x >= 0 && x < 9).map(x => su * 9 + x));
  } else for (let x = 27; x < 36; x++) if (x !== t) similar.push(x);
  const out = [];
  for (const x of shuffled(similar)) if (pool.includes(x) && x !== t && !out.includes(x) && out.length < count) out.push(x);
  for (const x of shuffled(pool)) if (x !== t && !out.includes(x) && out.length < count) out.push(x);
  return out;
}
function hintFor(t) {
  if (t < 9) return stepEnv.variant === 'american' ? 'Craks have the red 萬 underneath; the top character is the number.' : 'Characters have the red 萬 underneath; the top character is the number.';
  if (t < 18) return 'Dots: count the circles.';
  if (t === 18) return stepEnv.variant === 'american' ? 'The bird is always 1 Bam.' : 'The bird is always 1 Bamboo.';
  if (t < 27) return stepEnv.variant === 'american' ? 'Bams: count the sticks.' : 'Bamboo: count the sticks.';
  if (t < 31) return 'Winds show the compass letter in the corner.';
  if (t === 31) return stepEnv.variant === 'american' ? 'The blank frame is Soap, the White Dragon.' : 'The blank frame is the White Dragon.';
  if (t === 32) return '發 in green: the Green Dragon.';
  if (t === 33) return '中 in red: the Red Dragon.';
  if (t === 34) return 'All Flowers count as the same tile.';
  return 'Jokers have the star.';
}

function optionGrid(labels, ctl, { cols = 2 } = {}) {
  const grid = h('div', 'options grid' + cols);
  let chosen = -1;
  const btns = labels.map((l, i) => {
    const b = h('button', 'option', `<span class="opt-label">${l}</span>`);
    b.addEventListener('click', () => {
      if (grid.classList.contains('locked')) return;
      btns.forEach(x => x.classList.remove('sel')); b.classList.add('sel'); chosen = i;
      sfx.select(); haptic.tap(); ctl.ready(true);
    });
    grid.append(b); pop(b, 80 + i * 50);
    return b;
  });
  return { grid, btns, get chosen() { return chosen; }, lock: () => grid.classList.add('locked') };
}

R.quiz = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  const pool = poolTypes(s.pool);
  const target = pickOne(pool);
  const opts = shuffled(distractors(target, pool, 3).concat([target]));
  const big = tileEl(target, { noLabel: true, cls: 'quiz-tile' });
  stage.append(big); pop(big);
  const g = optionGrid(opts.map(tname), ctl);
  stage.append(g.grid);
  host.append(stage);
  return {
    check() {
      g.lock();
      const ok = opts[g.chosen] === target;
      g.btns[opts.indexOf(target)].classList.add('right');
      if (!ok) g.btns[g.chosen].classList.add('wrong');
      return { ok, msg: ok ? hintFor(target) : `That's the ${tname(target)}. ${hintFor(target)}` };
    },
  };
};

R.find = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  const pool = poolTypes(s.pool);
  const target = pickOne(pool);
  const items = shuffled(distractors(target, pool, 5).concat([target]));
  stage.append(h('div', 'find-pill', `<span>Tap the</span><b>${tname(target)}</b>`));
  const st = strip(items.map(t => ({ t, red: false })), { size: 'find', noLabel: true, cls: 'wrap', onChange: sel => ctl.ready(sel.size === 1) });
  stage.append(st.row);
  host.append(stage);
  dealIn(st.row);
  return {
    check() {
      st.lock();
      const i = [...st.sel][0];
      const ok = items[i] === target;
      items.forEach((t, k) => { if (t === target) st.els[k].classList.add('right'); });
      if (!ok) st.els[i].classList.add('wrong');
      return { ok, msg: ok ? `That's the ${tname(target)}.` : `You picked the ${tname(items[i])}. The ${tname(target)} is outlined.` };
    },
  };
};

// ---------- American ----------

const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const sameMultiset = (a, b) => a.length === b.length && a.slice().sort((x, y) => x - y).join() === b.slice().sort((x, y) => x - y).join();

R.cardMatch = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  const options = PRACTICE_CARD.filter(hd => hd.groups.some(g => g.suit != null));
  const hand = pickOne(options);
  const suits = randomSuits();
  let gs = hand.groups.map(g => handTiles({ groups: [g] }, suits));
  let matches = Math.random() < 0.5, why = '';
  if (!matches) {
    const numbered = gs.map((g, i) => g.some(t => t < 27) ? i : -1).filter(i => i >= 0);
    if (numbered.length) {
      const gi = pickOne(numbered), g = gs[gi];
      if (Math.random() < 0.5) {
        const first = g.find(t => t < 27);
        const ns = pickOne([0, 1, 2].filter(x => x !== Math.floor(first / 9)));
        gs[gi] = g.map(t => t < 27 ? ns * 9 + t % 9 : t);
        why = `The ${americanName(gs[gi].find(t => t < 27))} group is in the wrong suit for its color.`;
      } else {
        gs[gi] = g.map(t => t < 27 ? (t % 9 === 8 ? t - 1 : t + 1) : t);
        why = 'One group has the wrong number: check each group against the card.';
      }
      const flat = gs.flat();
      if (PERMS.some(p => sameMultiset(flat, handTiles(hand, p)))) matches = true;
    } else matches = true;
  }
  stage.append(cardLineEl(hand));
  // Only 4 copies of each tile exist, so a quint is always shown with a Joker in it.
  const shown = gs.map(g => g.length === 5 && new Set(g).size === 1 ? g.slice(0, 4).concat([35]) : g);
  stage.append(tileRow(shown.map(seqNotation).join(' '), { size: 'cm' }));
  const g = optionGrid(['Matches', "Doesn't match"], ctl);
  stage.append(g.grid);
  host.append(stage);
  dealIn(stage);
  return {
    check() {
      g.lock();
      const pickedMatch = g.chosen === 0;
      const ok = pickedMatch === matches;
      g.btns[matches ? 0 : 1].classList.add('right');
      if (!ok) g.btns[g.chosen].classList.add('wrong');
      return { ok, msg: matches ? 'Every group fits: right counts, right numbers, and the colors map to different suits.' : why };
    },
  };
};

R.order = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage order');
  const doneList = h('div', 'order-done');
  const label = h('div', 'picker-label', 'Tap what comes first');
  const left = h('div', 'order-left');
  stage.append(doneList, label, left);
  host.append(stage);
  let order = shuffled(s.items);
  if (order.join('|') === s.items.join('|')) order.reverse();
  let n = 0, mistakes = 0;
  order.forEach((txt, i) => {
    const b = h('button', 'option order-item', `<span class="opt-label">${txt}</span>`);
    b.addEventListener('click', () => {
      if (n >= s.items.length) return;
      if (txt === s.items[n]) {
        sfx.clack(); haptic.tap();
        b.remove();
        const row = h('div', 'order-row', `<span class="on">${n + 1}</span><span>${txt}</span>`);
        doneList.append(row); pop(row);
        n++;
        label.textContent = 'What comes next?';
        if (n === s.items.length) {
          label.remove();
          ctl.finish({ ok: true, msg: mistakes === 0 ? 'Perfect order.' : `Got it, with ${mistakes} slip${mistakes === 1 ? '' : 's'}. Worth one more read.` });
        }
      } else { mistakes++; sfx.bad(); haptic.error(); shake(b); }
    });
    left.append(b); pop(b, 80 + i * 50);
  });
  return null;
};

const NEED = { pair: 2, pung: 3, kong: 4, quint: 5 };
R.amGroup = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  let items, goal;
  if (s.tiles && s.need) { items = tilesFromSpec(s.tiles); goal = s.need; }
  else {
    goal = pickOne(Object.keys(NEED));
    const target = Math.floor(Math.random() * 27);
    const naturals = { pair: 2, pung: 1 + Math.floor(Math.random() * 2), kong: 2 + Math.floor(Math.random() * 2), quint: 3 + Math.floor(Math.random() * 2) }[goal];
    const jokers = goal === 'pair' ? 1 : NEED[goal] - naturals;
    const pool = Array(naturals).fill(target).concat(Array(jokers).fill(35));
    const n = target % 9, su = Math.floor(target / 9);
    pool.push(su * 9 + (n === 8 ? n - 1 : n + 1), ((su + 1) % 3) * 9 + n, pickOne([27, 28, 29, 30, 31, 32, 33, 34]));
    items = shuffled(pool).map(t => ({ t, red: false }));
    stage.append(h('div', 'find-pill', `<span>Make a ${goal}:</span><b>${NEED[goal]} tiles</b>`));
  }
  const count = NEED[goal];
  const slots = h('div', 'slots-row');
  const slotEls = [];
  for (let i = 0; i < count; i++) { const sl = h('div', 'tslot'); slots.append(sl); slotEls.push(sl); }
  const pool = h('div', 'tile-row pickable wrap');
  const clear = h('button', 'chunky ghost small hidden', `${icon('undo', 16)} Clear`);
  stage.append(slots, pool, clear);
  host.append(stage);
  let sel = [], locked = false;
  const els = items.map((x, i) => {
    const el = tileEl(x.t, { red: x.red, size: 'md' });
    el.addEventListener('click', () => {
      if (locked || sel.includes(i) || sel.length >= count) return;
      sfx.clack(); haptic.tap();
      sel.push(i); el.classList.add('gone');
      const t = tileEl(x.t, { red: x.red, size: 'slot' }); slotEls[sel.length - 1].append(t); pop(t);
      clear.classList.remove('hidden');
      ctl.ready(sel.length === count);
    });
    pool.append(el);
    return el;
  });
  clear.addEventListener('click', () => {
    if (locked) return; sfx.select();
    sel.forEach(i => els[i].classList.remove('gone')); sel = [];
    slotEls.forEach(sl => sl.innerHTML = ''); clear.classList.add('hidden'); ctl.ready(false);
  });
  dealIn(pool);
  return {
    check() {
      locked = true; clear.classList.add('hidden');
      const picked = sel.map(i => items[i].t);
      const jokers = picked.filter(t => t === 35).length;
      const real = new Set(picked.filter(t => t !== 35));
      let ok = false, msg;
      if (real.size > 1) msg = `Every tile in a ${goal} must be the same (Jokers aside).`;
      else if (real.size === 0) msg = 'You need at least one real tile, not just Jokers.';
      else if (goal === 'pair' && jokers > 0) msg = "Jokers can't go in a pair. A pair needs two real tiles.";
      else {
        ok = true;
        const name = americanName([...real][0]);
        msg = jokers > 0 ? `A ${goal} of ${name} with ${jokers} Joker${jokers > 1 ? 's' : ''}.` : `A ${goal} of ${name}.`;
      }
      slotEls.forEach(sl => sl.firstChild && sl.firstChild.classList.add(ok ? 'right' : 'wrong'));
      return { ok, msg };
    },
  };
};

const DIR_ICON = { right: 'arrow-right', left: 'arrow-left', across: 'arrow-up' };
R.charleston = (s, host, ctl) => {
  header(s, host);
  const stage = h('div', 'stage');
  let items, target, dir = s.direction || 'right';
  const keepCounts = {};
  if (s.hand) {
    items = tilesFromSpec(s.hand);
    for (const x of tilesFromSpec(s.keep || '')) keepCounts[x.t] = (keepCounts[x.t] || 0) + 1;
    target = s.card ? inlineHand(s.card) : null;
  } else {
    const hd = pickOne(PRACTICE_CARD.filter(x => !hasSingles(x)));
    target = hd;
    dir = pickOne(['right', 'across', 'left']);
    let need = shuffled(handTiles(hd, randomSuits()));
    const keepN = 8 + Math.floor(Math.random() * 2);
    const kept = need.slice(0, keepN);
    if (jokerableSlots(hd) > 0 && Math.random() < 0.5) kept[Math.floor(Math.random() * kept.length)] = 35;
    { const seen = {}; kept.forEach((t, i) => { seen[t] = (seen[t] || 0) + 1; if (t !== 35 && seen[t] > 4) kept[i] = 35; }); }
    const targetTypes = new Set(PERMS.flatMap(p => handTiles(hd, p)));
    const fillers = [];
    for (let tries = 0; kept.length + fillers.length < 13 && tries < 500; tries++) {
      const t = Math.floor(Math.random() * 35);
      if (!targetTypes.has(t) && !fillers.includes(t)) fillers.push(t);
    }
    for (const t of kept) keepCounts[t] = (keepCounts[t] || 0) + 1;
    keepCounts[35] = 99;
    items = kept.concat(fillers).sort((a, b) => a - b).map(t => ({ t, red: false }));
  }
  if (target) {
    const box = h('div', 'target-box', '<div class="picker-label">Your target</div>');
    box.append(cardLineEl(target));
    stage.append(box);
  }
  stage.append(h('div', 'find-pill dir', `${icon(DIR_ICON[dir], 18)}<b>Pass 3 ${dir}</b>`));
  const st = strip(items, { size: 'hand', cls: 'hand-strip', multi: true, max: 3, onChange: sel => ctl.ready(sel.size === 3) });
  stage.append(st.row);
  host.append(stage);
  dealIn(st.row);
  return {
    check() {
      st.lock();
      const have = {}, picked = {};
      items.forEach(x => have[x.t] = (have[x.t] || 0) + 1);
      [...st.sel].forEach(i => picked[items[i].t] = (picked[items[i].t] || 0) + 1);
      const passedJoker = !!picked[35];
      const bad = new Set();
      for (const t in picked) if ((have[t] || 0) - picked[t] < Math.min(have[t] || 0, keepCounts[t] || 0)) bad.add(+t);
      const ok = !passedJoker && bad.size === 0;
      [...st.sel].forEach(i => st.els[i].classList.add(bad.has(items[i].t) || items[i].t === 35 ? 'wrong' : 'right'));
      if (ok) {
        sfx.whoosh();
        const dx = dir === 'left' ? -320 : dir === 'right' ? 320 : 0, dy = dir === 'across' ? -320 : 0;
        [...st.sel].forEach(i => st.els[i].animate([{ transform: 'translateY(-10px)' }, { transform: `translate(${dx}px, ${dy - 10}px) scale(.7)`, opacity: 0 }], { duration: 480, delay: 150, easing: 'ease-in', fill: 'forwards' }));
      }
      return { ok, msg: passedJoker ? 'Never pass a Joker. Keep them for your hand.' : !ok ? `You passed a tile your hand needs: ${[...bad].map(americanName).join(', ')}.` : 'Clean pass: none of those fit your hand.' };
    },
  };
};

export function renderStep(step, host, ctl) {
  return R[step.type](step, host, ctl);
}
export const SELF_DRIVEN = new Set(['group', 'drill', 'game', 'order']);
export { names };

// Shrink any tile row that is wider than the space it has, so whole hands stay visible on narrow phones.
export function fitRows(root) {
  const bs = getComputedStyle(root);
  const bodyW = root.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
  root.querySelectorAll('.tile-row:not(.wrap):not(.hand-strip)').forEach(row => {
    if (row.parentElement.closest('.tile-row:not(.wrap)')) return;
    row.style.zoom = ''; row.classList.remove('tight');
    let inset = 0, p = row.parentElement;
    for (; p && p !== root; p = p.parentElement) {
      const cs = getComputedStyle(p);
      inset += parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
    }
    const ps = getComputedStyle(row.parentElement);
    const parentW = row.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    const avail = Math.min(bodyW - inset, parentW);
    const measure = () => { const w = row.style.width; row.style.width = 'max-content'; const n = row.getBoundingClientRect().width; row.style.width = w; return n; };
    let natural = measure();
    if (natural > avail + 0.5 && row.querySelector('.tile-group')) { row.classList.add('tight'); natural = measure(); }
    if (natural > avail + 0.5) row.style.zoom = String(Math.floor((avail / natural) * 1000) / 1000);
  });
}

// Keep rows fitted as the step re-renders (drills, sorting) or the screen resizes.
export function autoFit(root) {
  let queued = false;
  const run = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; fitRows(root); }, 0); };
  new MutationObserver(muts => { if (muts.some(m => m.type === 'childList')) run(); }).observe(root, { childList: true, subtree: true });
  new ResizeObserver(run).observe(root);
  run();
}
