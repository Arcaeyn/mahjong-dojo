// Lesson step renderers. Each returns { check() -> {ok, msg} } for checkable steps,
// or null for info steps. Self-driven steps call ctl.finish(result).
import { tileEl, tileRow, parse, parseFlat, tileName, shortName } from './tiles.js';
import * as E from './engine.js';
import { sfx, buzz, pop, shake, sleep, confetti } from './fx.js';

export const h = (tag, cls, html) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html != null) el.innerHTML = html;
  return el;
};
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
function strip(items, { size = 'md', multi = false, max = 99, onChange, cls = '' } = {}) {
  const row = h('div', 'tile-row pickable ' + cls);
  const sel = new Set();
  const els = items.map((x, i) => {
    const el = tileEl(x.t, { red: x.red, size });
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
    s.bullets.forEach((b, i) => { const li = h('div', 'bullet', b); ul.append(li); pop(li, 120 + i * 90); });
    stage.append(ul);
  }
  if (s.note) stage.append(h('div', 'note', s.note));
  host.append(stage);
  dealIn(stage);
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
  if (s.tiles) stage.append(tileRow(s.tiles, { size: s.size || 'md' }));
  if (s.context) stage.append(h('div', 'context', s.context));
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
  const resetBtn = h('button', 'ghost-btn', '↺ Reset');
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
  const types = s.random ? E.randomHand(3, 1) : tilesFromSpec(s.tiles).map(x => x.t).sort((a, b) => a - b);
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
  const types = s.random ? E.randomTenpai() : tilesFromSpec(s.tiles).map(x => x.t);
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
    const hintBtn = h('button', 'ghost-btn', '💡 Hint');
    const tsumoBtn = h('button', 'action-btn win hidden', 'Tsumo!');
    btns.append(hintBtn, tsumoBtn);
    const coach = h('div', 'coach-line', 'Tap a tile, then tap again to discard.');
    stage.append(top, coach, handRow, btns);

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
      const again = h('button', 'ghost-btn', '↺ Try again');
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
  const b = h('button', 'big-btn', '▶ Start the hand');
  b.addEventListener('click', async () => {
    sfx.select();
    const res = await ctl.launchGame({ mode: 'single', coach: true });
    ctl.finish({ ok: true, msg: res && res.msg ? res.msg : 'You played a full hand of Riichi!' });
    b.textContent = '↺ Play again';
  });
  stage.append(h('div', 'game-promo', '🀄'), b);
  if (s.bullets) {
    const ul = h('div', 'bullets');
    s.bullets.forEach(x => ul.append(h('div', 'bullet', x)));
    stage.append(ul);
  }
  host.append(stage);
  return null;
};

export function renderStep(step, host, ctl) {
  return R[step.type](step, host, ctl);
}
export const SELF_DRIVEN = new Set(['group', 'drill', 'game']);
export { names };

// Shrink any tile row that is wider than the space it has, so whole hands stay visible on narrow phones.
export function fitRows(root) {
  const bs = getComputedStyle(root);
  const bodyW = root.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
  root.querySelectorAll('.tile-row:not(.wrap)').forEach(row => {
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
