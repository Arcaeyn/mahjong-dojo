// Full 4-player riichi game vs. 3 bots, with optional coach.
import { tileEl, tileName, shortName } from './tiles.js';
import { confirmSheet } from './ui.js';
import * as E from './engine.js';
import { sfx, buzz, sleep, flyTo, confetti, countUp, pop, shake } from './fx.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { mascotEl } from './mascot.js';
import { VENUES, seededRandom } from './venues.js';

const T = id => id >> 2;
const RED_TYPES = new Set([4, 13, 22]);
const isRed = id => id % 4 === 0 && RED_TYPES.has(id >> 2);
const WIND_CH = ['東', '南', '西', '北'];
const byId = (a, b) => a - b;
const ABORT = Symbol('abort');

export class Game {
  constructor(root, opts = {}) {
    this.root = root;
    this.opts = Object.assign({ mode: 'single', coach: true, venue: VENUES[0], seed: null }, opts);
    this.venue = this.opts.venue;
    this.names = this.venue.seatNames;
    this.rnd = this.opts.seed == null ? Math.random : seededRandom(this.opts.seed);   // daily deals are seeded
    this.scores = [25000, 25000, 25000, 25000];
    this.dealer = 0; this.honba = 0; this.sticks = 0; this.roundWind = 27;
    this.aborted = false;
    this.build();
  }

  // ---------- lifecycle ----------
  run() {
    return new Promise(resolve => {
      this.finish = resolve;
      (async () => {
        try {
          for (;;) {
            const res = await this.playHand();
            await this.showResult(res);
            const over = this.advance(res);
            if (this.opts.mode === 'single' || over) {
              if (this.opts.mode !== 'single') await this.showFinal();
              resolve({ msg: this.summary(res), ...this.rated(res) });
              return;
            }
          }
        } catch (e) {
          if (e !== ABORT) { console.error(e); resolve(null); }
        }
      })();
    });
  }
  async wait(ms) { await sleep(ms); if (this.aborted) throw ABORT; }
  abort() { this.aborted = true; if (this.pendingAsk) this.pendingAsk(null); this.finish && this.finish(null); }

  /** What this game means for the parlor points. */
  rated(res) {
    if (this.opts.mode !== 'single' && this.finalOrder) return { won: this.finalOrder[0] === 0, wallGame: false };
    return res.type === 'win' ? { won: res.winner === 0, wallGame: false } : { won: false, wallGame: true };
  }

  summary(res) {
    if (res.type === 'win' && res.winner === 0) return `You won ${res.res.total.toLocaleString()} points. Natural!`;
    if (res.type === 'win' && res.from === 0) return 'You dealt in. It happens to everyone. Defense lesson time?';
    if (res.type === 'win') return `${this.names[res.winner]} won that one. Next time!`;
    return res.tenpai.includes(0) ? 'Draw: you were ready. Nice!' : 'Exhaustive draw. Nobody won.';
  }

  advance(res) {
    let keep;
    if (res.type === 'win') { keep = res.winner === this.dealer; this.sticks = 0; }
    else keep = res.tenpai.includes(this.dealer);
    if (keep) this.honba++;
    else {
      this.honba = res.type === 'draw' ? this.honba + 1 : 0;
      this.dealer = (this.dealer + 1) % 4;
      if (this.dealer === 0) return true;
    }
    return this.scores.some(s => s < 0);
  }

  seatWind(i) { return 27 + ((i - this.dealer + 4) % 4); }
  isYakuhai(t, i) { return E.isDragon(t) || t === this.seatWind(i) || t === this.roundWind; }
  doraTypes() { return this.doraInd.map(id => E.doraOf(T(id))); }

  // ---------- UI scaffolding ----------
  build() {
    const r = this.root;
    r.innerHTML = '';
    r.classList.add('game');
    for (const [k, x] of Object.entries({ '--felt-t': this.venue.feltTop, '--felt-b': this.venue.feltBottom })) r.style.setProperty(k, x);
    const top = h('header', 'g-top');
    this.exitBtn = h('button', 'icon-btn g-exit', icon('x', 18));
    this.exitBtn.setAttribute('aria-label', 'Leave game');
    this.roundEl = h('div', 'g-round');
    this.coachBtn = h('button', 'pill-btn', '');
    top.append(this.exitBtn, this.roundEl, this.coachBtn);
    this.table = h('div', 'g-table');
    this.seats = [0, 1, 2, 3].map(i => {
      const s = h('div', `seat s${i}`);
      const inner = h('div', 'seat-inner');
      const river = h('div', 'river');
      const melds = h('div', 'omelds');
      inner.append(river, melds);
      s.append(inner);
      this.table.append(s);
      return { el: s, river, melds };
    });
    this.center = h('div', 'g-center');
    this.table.append(this.center);
    this.flashLayer = h('div', 'flash-layer');
    this.table.append(this.flashLayer);
    this.coachEl = h('div', 'g-coach');
    this.actions = h('div', 'g-actions');
    const me = h('div', 'g-me');
    this.myMelds = h('div', 'my-melds');
    this.handEl = h('div', 'g-hand');
    me.append(this.myMelds, this.handEl);
    this.overlay = h('div', 'g-overlay hidden');
    r.append(top, this.table, this.coachEl, this.actions, me, this.overlay);
    this.exitBtn.addEventListener('click', () => {
      confirmSheet({ title: 'Leave this game?', text: 'This hand won\'t count.', ok: 'Leave', cancel: 'Keep playing' }).then(y => { if (y) this.abort(); });
    });
    this.coachBtn.addEventListener('click', () => {
      this.opts.coach = !this.opts.coach; localStorage.setItem('mj.coach', this.opts.coach ? '1' : '0'); sfx.select(); this.updateCoachBtn(); this.updateCoach(); this.renderHand();
    });
    this.updateCoachBtn();
  }
  updateCoachBtn() { this.coachBtn.innerHTML = `${icon('cap', 14)}<span>${this.opts.coach ? 'Coach' : 'Coach off'}</span>`; this.coachBtn.classList.toggle('on', this.opts.coach); }

  renderInfo() {
    const roundNo = this.dealer + 1;
    this.roundEl.innerHTML = `East ${roundNo}${this.honba ? ` · ${this.honba} honba` : ''}`;
    const c = this.center;
    c.innerHTML = '';
    const mid = h('div', 'c-mid');
    mid.append(h('div', 'c-wall', `<b>${this.wall.length}</b><span>tiles left</span>`));
    const dora = h('div', 'c-dora');
    dora.append(h('span', '', 'Dora ind.'));
    const dr = h('div', 'c-dora-tiles');
    this.doraInd.forEach(id => dr.append(tileEl(T(id), { red: isRed(id), size: 'xs' })));
    dora.append(dr);
    mid.append(dora);
    if (this.sticks) mid.append(h('div', 'c-sticks', `🀫 ${this.sticks}000`));
    c.append(mid);
    for (let i = 0; i < 4; i++) {
      const p = this.P[i];
      const w = (i - this.dealer + 4) % 4;
      const lab = h('div', `c-seat c${i}${this.cur === i ? ' turn' : ''}`);
      lab.innerHTML = `<span class="w ${w === 0 ? 'dealer' : ''}">${WIND_CH[w]}</span><span class="sc">${this.scores[i].toLocaleString()}</span>` + (p.riichi || p.riichiPending ? '<i class="stick"></i>' : '');
      c.append(lab);
    }
  }
  renderRivers() {
    for (let i = 0; i < 4; i++) {
      this.seats[i].river.innerHTML = '';
      this.P[i].river.forEach((_, k) => this.addRiverTile(i, k, false));
      this.renderMelds(i);
    }
  }
  addRiverTile(i, k) {
    const d = this.P[i].river[k];
    const el = tileEl(T(d.id), { red: isRed(d.id), size: 'rv', side: d.riichi, cls: d.called ? 'called' : '' });
    d.el = el;
    this.seats[i].river.append(el);
    return el;
  }
  renderMelds(i) {
    const p = this.P[i];
    const host = i === 0 ? this.myMelds : this.seats[i].melds;
    host.innerHTML = '';
    for (const m of p.melds) {
      const g = h('div', 'meld');
      // called tile shown sideways; position by source
      const rel = (m.from - i + 4) % 4; // 3 = left, 2 = across, 1 = right
      const others = m.ids.filter(x => x !== m.calledId);
      const order = rel === 3 ? [m.calledId, ...others] : rel === 2 ? [others[0], m.calledId, ...others.slice(1)] : [...others, m.calledId];
      order.forEach(id => g.append(tileEl(T(id), { red: isRed(id), size: i === 0 ? 'ml' : 'om', side: id === m.calledId })));
      host.append(g);
    }
  }

  renderHand() {
    const p = this.P[0];
    this.handEl.innerHTML = '';
    this.handEls = new Map();
    const pend = this.pending;
    const drawn = p.drawn;
    const ids = p.hand.filter(x => x !== drawn).sort(byId);
    if (drawn != null && p.hand.includes(drawn)) ids.push(drawn);
    const threats = this.P.filter(q => q.i !== 0 && q.riichi);
    const coach = this.opts.coach && pend;
    ids.forEach(id => {
      const el = tileEl(T(id), { red: isRed(id), size: 'hand', cls: id === drawn ? 'drawn' : '' });
      if (pend) {
        if (pend.forbid && pend.forbid.has(T(id))) el.classList.add('dim');
        if (pend.riichiMode && !pend.riichiTypes.has(T(id))) el.classList.add('dim');
        if (coach && this.hintT === T(id)) el.classList.add('hint');
        if (coach && threats.length && threats.every(q => this.danger(T(id), q) === 0)) el.classList.add('safe');
        if (pend.sel === id) el.classList.add('sel');
      }
      el.addEventListener('click', () => this.tapHand(id, el));
      this.handEl.append(el);
      this.handEls.set(id, el);
    });
  }

  tapHand(id, el) {
    const pend = this.pending;
    if (!pend) return;
    const t = T(id);
    if ((pend.forbid && pend.forbid.has(t)) || (pend.riichiMode && !pend.riichiTypes.has(t))) {
      shake(el); sfx.bad();
      if (pend.forbid && pend.forbid.has(t)) this.coachMsg('Can\'t discard the tile you just called (swap-calling rule).', 'warn');
      return;
    }
    if (pend.sel !== id) {
      pend.sel = id;
      this.handEls.forEach((e, k) => e.classList.toggle('sel', k === id));
      sfx.select(); buzz(5);
      if (this.opts.coach) this.describeDiscard(t);
      return;
    }
    const riichi = !!pend.riichiMode;
    this.pending = null;
    this.clearActions();
    pend.resolve({ type: 'discard', id, riichi });
  }

  showActions(btns, onPick) {
    this.actions.innerHTML = '';
    for (const b of btns) {
      const el = h('button', `act ${b.cls || ''}`);
      if (b.tiles) {
        const row = h('span', 'act-tiles');
        b.tiles.forEach(t => row.append(tileEl(t, { size: 'xs' })));
        el.append(row);
      }
      el.append(h('span', '', b.label));
      el.addEventListener('click', () => { sfx.select(); buzz(8); onPick(b.k); });
      this.actions.append(el);
      pop(el);
    }
  }
  clearActions() { this.actions.innerHTML = ''; }
  ask(btns, msg) {
    if (msg) this.coachMsg(msg, 'ask');
    return new Promise(res => {
      this.pendingAsk = res;
      this.showActions(btns, k => { this.pendingAsk = null; this.clearActions(); res(k); });
    }).then(k => { if (this.aborted) throw ABORT; return k; });
  }
  coachMsg(html, kind = '') {
    this.coachEl.className = 'g-coach ' + kind;
    this.coachEl.innerHTML = html;
  }
  flash(i, text, cls = '') {
    const f = h('div', `flash f${i} ${cls}`, text);
    this.flashLayer.append(f);
    f.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.35 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 1100, easing: 'ease-out' }).onfinish = () => f.remove();
  }

  // ---------- coach ----------
  visibleCounts(selfIdx) {
    const v = new Array(34).fill(0);
    for (const p of this.P) {
      for (const d of p.river) if (!d.called) v[T(d.id)]++;
      for (const m of p.melds) for (const id of m.ids) v[T(id)]++;
    }
    for (const id of this.doraInd) v[T(id)]++;
    if (selfIdx >= 0) for (const id of this.P[selfIdx].hand) v[T(id)]++;
    return v;
  }
  // visible excluding own hand (own hand is counted by ukeire already)
  visibleOthers(i) { return this.visibleCounts(-1); }

  evalWin(i, winId, tsumo, last) {
    const p = this.P[i];
    const ids = tsumo ? p.hand.slice() : [...p.hand, winId];
    return this.evalIds(i, ids, T(winId), tsumo, last);
  }
  evalIds(i, ids, winT, tsumo, last) {
    const p = this.P[i];
    const types = ids.map(T);
    if (E.shanten(E.counts(types), p.melds.length) !== -1) return null;
    const meldIds = p.melds.flatMap(m => m.ids);
    const aka = [...ids, ...meldIds].filter(isRed).length;
    return E.scoreHand({
      hand: types, melds: p.melds.map(m => ({ kind: m.kind, tiles: m.ids.map(T) })), win: winT, tsumo,
      riichi: p.riichi, ippatsu: p.ippatsu, seatWind: this.seatWind(i), roundWind: this.roundWind, haitei: last,
      dora: this.doraTypes(), ura: p.riichi ? this.uraInd.map(id => E.doraOf(T(id))) : [], aka, dealer: i === this.dealer,
    });
  }
  // Would winning on type t (hypothetically) have a yaku?
  hasYakuOn(i, t, tsumo) {
    const p = this.P[i];
    const fake = t * 4 + 1; // non-red id of that type
    return !!this.evalIds(i, [...p.hand, fake], t, tsumo, false);
  }

  updateCoach() {
    const p = this.P[0];
    if (!p) return;
    const myTurn = p.hand.length % 3 === 2;
    const threats = this.P.filter(q => q.i !== 0 && q.riichi);
    const c = E.counts(p.hand.map(T));
    this.hintT = null;
    if (!this.opts.coach) {
      if (myTurn) this.coachMsg('Your turn: tap a tile, tap again to discard.');
      else this.coachMsg('');
      return;
    }
    if (myTurn) {
      const an = E.discardAnalysis(c, p.melds.length, this.visibleOthers(0));
      let best = an.find(a => !(p.forbid && p.forbid.has(a.t))) || an[0];
      if (threats.length && best.shanten >= 1) {
        let safest = null;
        for (const a of an) {
          if (p.forbid && p.forbid.has(a.t)) continue;
          const d = Math.max(...threats.map(q => this.danger(a.t, q)));
          if (!safest || d < safest.d || (d === safest.d && a.shanten < safest.a.shanten)) safest = { d, a };
        }
        this.hintT = safest.a.t;
        this.coachMsg(`<b>${this.names[threats[0].i]}</b> declared Riichi and you're ${best.shanten} away. Play safe: <b>${tileName(this.hintT)}</b>.`, 'warn');
        return;
      }
      this.hintT = best.t;
      if (best.shanten === 0) {
        const after = c.slice(); after[best.t]--;
        const w = E.waits(after, p.melds.length);
        const left = best.total;
        const canR = this.pending && this.pending.riichiTypes && this.pending.riichiTypes.size;
        const noYaku = w.length && w.every(t => !this.hasYakuOnAfter(0, best.t, t, false));
        let msg = `Discard <b>${tileName(best.t)}</b> → ready on ${w.map(shortName).join(' ')} (${left} left).`;
        if (canR) msg += ' <b>Riichi!</b>';
        else if (noYaku) msg += ' ⚠ No yaku for Ron: only Tsumo wins.';
        this.coachMsg(msg, 'good');
      } else if (best.shanten === -1) {
        this.coachMsg('You have a complete hand!', 'good');
      } else {
        this.coachMsg(`${best.shanten} away from ready. Suggested: <b>${tileName(best.t)}</b> (${best.total} tiles help).`);
      }
    } else {
      const s = E.shanten(c, p.melds.length);
      if (s === 0) {
        const w = E.waits(c, p.melds.length);
        const fur = this.isFuriten(p);
        const noYaku = w.every(t => !this.hasYakuOn(0, t, false));
        this.coachMsg(`Ready! Waiting on <b>${w.map(shortName).join(' ')}</b>${fur ? ' · <span class="bad">furiten: Tsumo only</span>' : noYaku ? ' · <span class="bad">no yaku for Ron</span>' : ''}`, 'good');
      } else this.coachMsg(`${s} away from ready.`);
    }
  }
  hasYakuOnAfter(i, discardT, winT, tsumo) {
    const p = this.P[i];
    const ids = p.hand.slice();
    const k = ids.findIndex(x => T(x) === discardT);
    ids.splice(k, 1);
    return !!this.evalIds(i, [...ids, winT * 4 + 1], winT, tsumo, false);
  }
  describeDiscard(t) {
    const p = this.P[0];
    const c = E.counts(p.hand.map(T));
    c[t]--;
    const u = E.ukeire(c, p.melds.length, this.visibleOthers(0));
    const threats = this.P.filter(q => q.i !== 0 && q.riichi);
    let msg = u.shanten === 0 ? `${tileName(t)} → ready on ${E.waits(c, p.melds.length).map(shortName).join(' ')}` :
      `${tileName(t)} → ${u.shanten} away, ${u.total} tiles help`;
    if (threats.length) {
      const d = Math.max(...threats.map(q => this.danger(t, q)));
      msg += d === 0 ? ' · <span class="good">safe</span>' : d <= 2 ? ' · fairly safe' : ' · <span class="bad">risky</span>';
    }
    this.coachMsg(msg + ' <em>(tap again)</em>');
  }
  callAdvice(t, opts) {
    const p = this.P[0];
    if (!this.opts.coach) return `${tileName(t)} discarded.`;
    const yakuhai = this.isYakuhai(t, 0) && opts.some(o => o.k === 'pon');
    if (yakuhai) return `Pon the ${tileName(t)}? That's an instant yaku. <b>Recommended.</b>`;
    const allSimple = [...p.hand.map(T), t, ...p.melds.flatMap(m => m.ids.map(T))].filter(E.isYaochu).length <= 1 && E.isSimple(t);
    const hasYakuhaiMeld = p.melds.some(m => this.isYakuhai(T(m.ids[0]), 0) && m.kind === 'pon');
    if (hasYakuhaiMeld) return `You already have a yaku from your called set, so calling ${tileName(t)} speeds you up.`;
    if (allSimple) return `Calling ${tileName(t)} works if you keep All Simples (no 1, 9 or honors).`;
    return `Careful: calling ${tileName(t)} opens your hand, so no Riichi. Without a yaku you can't win. <b>Skip</b> recommended.`;
  }

  danger(t, q) {
    if (q.discT.includes(t) || q.passSafe.has(t)) return 0;
    if (E.isHonor(t)) { const v = this.visibleCounts(-1)[t]; return v >= 3 ? 0.5 : v === 2 ? 1.5 : 4; }
    const n = (t % 9) + 1;
    const has = x => q.discT.includes(x);
    const suji = n <= 3 ? has(t + 3) : n >= 7 ? has(t - 3) : has(t - 3) && has(t + 3);
    if (suji) return E.isTerminal(t) ? 1.8 : 3;
    return E.isTerminal(t) ? 5 : n === 2 || n === 8 ? 6 : 7;
  }
  isFuriten(q) {
    if (q.tempF || q.riichiF) return true;
    const w = E.waits(E.counts(q.hand.map(T)), q.melds.length);
    return w.some(t => q.discT.includes(t));
  }

  // ---------- hand flow ----------
  async playHand() {
    const wall = E.shuffle([...Array(136).keys()], this.rnd);
    this.dead = wall.splice(-14);
    this.wall = wall;
    this.doraInd = [this.dead[4]];
    this.uraInd = [this.dead[9]];
    this.P = [0, 1, 2, 3].map(i => ({ i, hand: [], melds: [], river: [], discT: [], passSafe: new Set(), riichi: false, riichiPending: false, ippatsu: false, tempF: false, riichiF: false, forbid: null, drawn: null }));
    for (let r = 0; r < 13; r++) for (let k = 0; k < 4; k++) this.P[(this.dealer + k) % 4].hand.push(this.wall.shift());
    this.P.forEach(p => p.hand.sort(byId));
    this.cur = this.dealer;
    this.pending = null;
    this.overlay.classList.add('hidden');
    this.clearActions();
    this.renderInfo(); this.renderRivers(); this.renderHand();
    this.handEl.querySelectorAll('.tile').forEach((el, k) => pop(el, k * 35));
    for (let k = 0; k < 5; k++) setTimeout(() => sfx.tick(), k * 90);
    this.coachMsg(this.dealer === 0 ? 'You\'re the dealer (East). You go first.' : `${this.names[this.dealer]} is the dealer.`);
    await this.wait(700);
    let needDraw = true;
    for (;;) {
      const p = this.P[this.cur];
      if (needDraw) {
        if (!this.wall.length) return this.exhaustive();
        p.drawn = this.wall.shift();
        p.hand.push(p.drawn);
      } else p.drawn = null;
      this.renderInfo();
      if (p.i === 0) {
        this.renderHand();
        if (p.drawn != null) {
          sfx.draw();
          const el = this.handEls.get(p.drawn);
          el && el.animate([{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1,.4,1)' });
        }
      }
      const last = this.wall.length === 0;
      const act = p.i === 0 ? await this.humanTurn(p, last) : await this.botTurn(p, last);
      if (act.type === 'tsumo') return this.winResult(p.i, null, p.drawn, true, last);
      await this.doDiscard(p, act.id, act.riichi);
      const ron = await this.checkRon(p.i, act.id, last);
      if (ron) return ron;
      if (p.riichiPending) {
        p.riichiPending = false; p.riichi = true; p.ippatsu = true;
        this.scores[p.i] -= 1000; this.sticks++;
        this.renderInfo();
      }
      if (!last) {
        const caller = await this.checkCalls(p.i, act.id);
        if (caller !== null) { this.cur = caller; needDraw = false; continue; }
      }
      this.cur = (this.cur + 1) % 4;
      needDraw = true;
      if (p.i === 0) this.updateCoach();
    }
  }

  riichiTypes(p) {
    const out = new Set();
    if (p.melds.length || p.riichi || this.scores[p.i] < 1000 || this.wall.length < 1 || p.drawn == null) return out;
    const c = E.counts(p.hand.map(T));
    for (let t = 0; t < 34; t++) {
      if (!c[t]) continue;
      c[t]--;
      if (E.shanten(c) === 0) out.add(t);
      c[t]++;
    }
    return out;
  }

  async humanTurn(p, last) {
    const canTsumo = p.drawn != null && !!this.evalWin(0, p.drawn, true, last);
    if (p.riichi) {
      if (canTsumo) {
        const k = await this.ask([{ k: 'tsumo', label: 'Tsumo!', cls: 'win' }, { k: 'pass', label: 'Skip' }], 'That\'s your winning tile!');
        if (k === 'tsumo') return { type: 'tsumo' };
      }
      this.coachMsg('In Riichi: the drawn tile is discarded automatically.');
      await this.wait(500);
      return { type: 'discard', id: p.drawn, riichi: false };
    }
    const rT = this.riichiTypes(p);
    return new Promise((resolve, reject) => {
      this.pending = { resolve, riichiTypes: rT, riichiMode: false, forbid: p.forbid, sel: null };
      this.updateCoach();
      if (canTsumo) this.coachMsg('You drew your winning tile! Hit <b>Tsumo</b>.', 'good');
      const btns = [];
      if (canTsumo) btns.push({ k: 'tsumo', label: 'Tsumo!', cls: 'win' });
      if (rT.size) btns.push({ k: 'riichi', label: 'Riichi', cls: 'riichi' });
      const pick = k => {
        if (k === 'tsumo') { this.pending = null; this.clearActions(); resolve({ type: 'tsumo' }); }
        if (k === 'riichi') {
          const pd = this.pending;
          pd.riichiMode = !pd.riichiMode;
          pd.sel = null;
          this.coachMsg(pd.riichiMode ? 'Riichi! Pick the discard (bright tiles keep you ready).' : 'Riichi cancelled.', 'ask');
          this.actions.querySelector('.riichi')?.classList.toggle('on', pd.riichiMode);
          this.renderHand();
        }
      };
      if (btns.length) this.showActions(btns, pick); else this.clearActions();
      this.renderHand();
      this.pendingAsk = () => reject(ABORT);
    });
  }

  async botTurn(p, last) {
    await this.wait(p.drawn != null ? 380 : 300);
    if (p.drawn != null && this.evalWin(p.i, p.drawn, true, last)) return { type: 'tsumo' };
    if (p.riichi) return { type: 'discard', id: p.drawn };
    const id = this.botChoose(p);
    let riichi = false;
    if (!p.melds.length && this.scores[p.i] >= 1000 && this.wall.length >= 4 && p.drawn != null) {
      const rest = E.counts(p.hand.filter(x => x !== id).map(T));
      if (E.shanten(rest) === 0 && E.waits(rest).length) riichi = true;
    }
    return { type: 'discard', id, riichi };
  }

  botChoose(p) {
    // Bots at easier tables sometimes throw a loose tile.
    if (this.venue.mistakeRate > 0 && !p.forbid && Math.random() < this.venue.mistakeRate) return p.hand[Math.floor(Math.random() * p.hand.length)];
    const types = p.hand.map(T);
    const c = E.counts(types);
    const an = E.discardAnalysis(c, p.melds.length, this.visibleOthers(p.i)).filter(a => !(p.forbid && p.forbid.has(a.t)));
    const threats = this.P.filter(q => q.i !== p.i && q.riichi);
    const dora = this.doraTypes();
    let pickT;
    if (threats.length && an[0].shanten >= 1) {
      let best = null;
      for (const a of an) {
        const d = Math.max(...threats.map(q => this.danger(a.t, q)));
        const score = d * 10 + a.shanten * 4 - a.total * 0.03;
        if (!best || score < best.score) best = { t: a.t, score };
      }
      pickT = best.t;
    } else {
      const bs = an[0].shanten;
      const pref = t => {
        let v = E.isHonor(t) ? (this.isYakuhai(t, p.i) ? 1 : 0) : E.isTerminal(t) ? 2 : (t % 9 === 1 || t % 9 === 7) ? 3 : 4;
        if (dora.includes(t)) v += 4;
        return v;
      };
      const top = an.filter(a => a.shanten === bs).sort((a, b) => (b.total - a.total) - (pref(b.t) - pref(a.t)) * 1.5);
      // Keep the opening yakuhai pair for calling when far from ready
      pickT = top[0].t;
    }
    const choices = p.hand.filter(x => T(x) === pickT);
    return choices.find(x => !isRed(x)) ?? choices[0];
  }

  async doDiscard(p, id, riichi) {
    const fromEl = p.i === 0 && this.handEls ? this.handEls.get(id) : null;
    p.hand.splice(p.hand.indexOf(id), 1);
    p.hand.sort(byId);
    p.river.push({ id, riichi: !!riichi, called: false });
    p.discT.push(T(id));
    p.tempF = false; p.forbid = null;
    if (p.ippatsu) p.ippatsu = false;
    p.drawn = null;
    for (const q of this.P) if (q !== p && q.riichi) q.passSafe.add(T(id));
    if (riichi) { p.riichiPending = true; this.flash(p.i, 'Riichi!', 'riichi'); sfx.riichi(); buzz(20); }
    const rEl = this.addRiverTile(p.i, p.river.length - 1);
    if (fromEl) {
      const fl = flyTo(fromEl, rEl, { duration: 210 });
      fromEl.style.visibility = 'hidden';
      await fl;
      this.renderHand();
    } else {
      rEl.animate([{ transform: 'translateY(26px) scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.9,.3,1)' });
      await this.wait(120);
    }
    sfx.clack();
    if (riichi) this.renderInfo();
  }

  async checkRon(from, id, last) {
    for (let k = 1; k < 4; k++) {
      const i = (from + k) % 4;
      const q = this.P[i];
      const res = this.evalWin(i, id, false, last);
      if (!res) {
        if (i === 0 && this.opts.coach) {
          const c = E.counts([...q.hand.map(T), T(id)]);
          if (E.shanten(c, q.melds.length) === -1) this.coachMsg(`${tileName(T(id))} completes your shape, but there's <b>no yaku</b>, so you can't Ron.`, 'warn');
        }
        continue;
      }
      if (this.isFuriten(q)) {
        if (i === 0) this.coachMsg(`Furiten! You can't Ron on ${tileName(T(id))}: a winning tile is in your discards.`, 'warn');
        continue;
      }
      if (i === 0) {
        const k2 = await this.ask([{ k: 'ron', label: 'Ron!', cls: 'win' }, { k: 'pass', label: 'Skip' }], `Ron on <b>${tileName(T(id))}</b>? (${res.han} han)`);
        if (k2 !== 'ron') { q.tempF = true; if (q.riichi) q.riichiF = true; this.updateCoach(); continue; }
      } else await this.wait(250);
      return this.winResult(i, from, id, false, last);
    }
    return null;
  }

  async checkCalls(from, id) {
    const t = T(id);
    for (let k = 1; k < 4; k++) {
      const i = (from + k) % 4;
      if (i === 0) continue;
      const q = this.P[i];
      if (q.riichi) continue;
      const same = q.hand.filter(x => T(x) === t);
      if (same.length >= 2 && this.isYakuhai(t, i)) { await this.doCall(i, 'pon', from, id, same.slice(0, 2)); return i; }
    }
    const me = this.P[0];
    if (me.riichi || from === 0) return null;
    const opts = [];
    const same = me.hand.filter(x => T(x) === t);
    if (same.length >= 2) opts.push({ k: 'pon', label: 'Pon', use: same.slice(0, 2), show: [t, t, t] });
    if (from === 3 && t < 27) {
      const n = t % 9;
      const combos = [];
      if (n >= 2) combos.push([t - 2, t - 1]);
      if (n >= 1 && n <= 7) combos.push([t - 1, t + 1]);
      if (n <= 6) combos.push([t + 1, t + 2]);
      for (const [a, b] of combos) {
        const ia = me.hand.find(x => T(x) === a), ib = me.hand.find(x => T(x) === b);
        if (ia != null && ib != null) opts.push({ k: 'chi', label: 'Chi', use: [ia, ib], show: [a, t, b].sort((x, y) => x - y) });
      }
    }
    if (!opts.length) return null;
    const choice = await this.ask([...opts.map((o, j) => ({ k: 'c' + j, label: o.label, tiles: o.show, cls: 'call' })), { k: 'pass', label: 'Skip' }], this.callAdvice(t, opts));
    if (choice === 'pass' || choice == null) { this.updateCoach(); return null; }
    const o = opts[+choice.slice(1)];
    await this.doCall(0, o.k, from, id, o.use);
    return 0;
  }

  async doCall(i, kind, from, id, use) {
    const p = this.P[i];
    use.forEach(x => p.hand.splice(p.hand.indexOf(x), 1));
    const src = this.P[from].river;
    const last = src[src.length - 1];
    last.called = true;
    last.el && last.el.classList.add('called');
    p.melds.push({ kind, ids: [...use, id].sort(byId), calledId: id, from });
    const ct = T(id);
    p.forbid = new Set([ct]);
    if (kind === 'chi') {
      const ts = [...use.map(T), ct].sort((a, b) => a - b);
      if (ct === ts[0] && ct % 9 <= 5) p.forbid.add(ct + 3);
      if (ct === ts[2] && ct % 9 >= 3) p.forbid.add(ct - 3);
    }
    this.P.forEach(q => { q.ippatsu = false; });
    sfx.call(); buzz(15);
    this.flash(i, kind === 'pon' ? 'Pon!' : 'Chi!');
    this.renderMelds(i);
    if (i === 0) this.renderHand();
    this.cur = i;
    this.renderInfo();
    await this.wait(420);
  }

  exhaustive() {
    const ten = this.P.filter(p => E.shanten(E.counts(p.hand.map(T)), p.melds.length) === 0).map(p => p.i);
    const deltas = [0, 0, 0, 0];
    if (ten.length > 0 && ten.length < 4) {
      const gain = 3000 / ten.length, loss = 3000 / (4 - ten.length);
      for (let i = 0; i < 4; i++) deltas[i] = ten.includes(i) ? gain : -loss;
    }
    const before = this.scores.slice();
    for (let i = 0; i < 4; i++) this.scores[i] += deltas[i];
    return { type: 'draw', tenpai: ten, deltas, before };
  }

  winResult(i, from, winId, tsumo, last) {
    const p = this.P[i];
    const res = this.evalWin(i, winId, tsumo, last);
    const deltas = [0, 0, 0, 0];
    const pay = res.pay;
    const dealerWin = i === this.dealer;
    if (tsumo) {
      for (let j = 0; j < 4; j++) {
        if (j === i) continue;
        const amt = (dealerWin ? pay.tsumoEach : j === this.dealer ? pay.tsumoDealer : pay.tsumoOther) + this.honba * 100;
        deltas[j] -= amt; deltas[i] += amt;
      }
    } else {
      const amt = pay.ron + this.honba * 300;
      deltas[from] -= amt; deltas[i] += amt;
    }
    deltas[i] += this.sticks * 1000;
    const before = this.scores.slice();
    for (let j = 0; j < 4; j++) this.scores[j] += deltas[j];
    const handIds = (tsumo ? p.hand.filter(x => x !== winId) : p.hand.slice()).sort(byId);
    return { type: 'win', winner: i, from, tsumo, res, deltas, before, handIds, winId, melds: p.melds, riichi: p.riichi };
  }

  // ---------- result screens ----------
  async showResult(r) {
    this.pending = null;
    this.clearActions();
    this.renderInfo();
    const ov = this.overlay;
    ov.innerHTML = '';
    ov.classList.remove('hidden');
    const sheet = h('div', 'result-sheet');
    ov.append(sheet);
    sheet.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
    if (r.type === 'win') {
      const iWon = r.winner === 0;
      if (iWon) { sfx.win(); setTimeout(() => confetti(sheet, 40), 250); } else sfx.call();
      this.flash(r.winner, r.tsumo ? 'Tsumo!' : 'Ron!', 'win');
      const tt = h('div', 'rs-head');
      if (iWon) tt.append(mascotEl('cheer', 46));
      tt.append(h('div', 'rs-title' + (iWon ? ' me' : ''), r.tsumo ? 'Tsumo!' : 'Ron!'));
      sheet.append(tt);
      sheet.append(h('div', 'rs-sub', `${this.names[r.winner]} ${r.winner === 0 ? 'win' : 'wins'}${r.tsumo ? ' by self-draw' : ` off ${r.from === 0 ? 'your' : this.names[r.from] + '\'s'} discard`}`));
      const handRow = h('div', 'rs-hand');
      r.handIds.forEach(id => handRow.append(tileEl(T(id), { red: isRed(id), size: 'rs' })));
      const w = tileEl(T(r.winId), { red: isRed(r.winId), size: 'rs', cls: 'win-tile' });
      handRow.append(w);
      for (const m of r.melds) {
        const g = h('div', 'meld');
        m.ids.forEach(id => g.append(tileEl(T(id), { red: isRed(id), size: 'rs' })));
        handRow.append(g);
      }
      sheet.append(handRow);
      handRow.querySelectorAll('.tile').forEach((el, k) => pop(el, 120 + k * 25));
      const doraRow = h('div', 'rs-dora');
      doraRow.append(h('span', '', 'Dora'));
      this.doraInd.forEach(id => doraRow.append(tileEl(T(id), { red: isRed(id), size: 'xs' })));
      if (r.riichi) { doraRow.append(h('span', '', 'Ura')); this.uraInd.forEach(id => doraRow.append(tileEl(T(id), { size: 'xs' }))); }
      sheet.append(doraRow);
      const list = h('div', 'rs-yaku');
      sheet.append(list);
      const res = r.res;
      await this.wait(500);
      for (const y of [...res.yaku, ...res.extra]) {
        const row = h('div', 'yrow', `<span>${y.name}</span><b>${res.yakuman ? '★' : y.han + ' han'}</b>`);
        list.append(row); pop(row); sfx.tick();
        await this.wait(260);
      }
      const tot = h('div', 'rs-total');
      tot.innerHTML = `<div class="rs-hanfu">${res.yakuman ? '' : `${res.han} han${res.limit ? '' : ` · ${res.fu} fu`}`} ${res.limit ? `<span class="limit">${res.limit}</span>` : ''}</div><div class="rs-points">0</div>`;
      sheet.append(tot);
      pop(tot);
      await countUp(tot.querySelector('.rs-points'), r.deltas[r.winner], { duration: 800 });
    } else {
      sfx.call();
      sheet.append(h('div', 'rs-title', 'Draw'));
      sheet.append(h('div', 'rs-sub', 'The wall ran out.'));
      const list = h('div', 'rs-yaku');
      for (let i = 0; i < 4; i++) {
        const ready = r.tenpai.includes(i);
        list.append(h('div', 'yrow', `<span>${this.names[i]}</span><b class="${ready ? 'good' : 'muted'}">${ready ? 'Ready' : 'Not ready'}</b>`));
      }
      sheet.append(list);
      list.querySelectorAll('.yrow').forEach((el, k) => pop(el, k * 80));
      if (r.tenpai.includes(0)) {
        const p = this.P[0];
        const row = h('div', 'rs-hand');
        p.hand.slice().sort(byId).forEach(id => row.append(tileEl(T(id), { red: isRed(id), size: 'rs' })));
        sheet.append(row);
      }
    }
    // score table
    const sc = h('div', 'rs-scores');
    for (let i = 0; i < 4; i++) {
      const d = r.deltas[i];
      const row = h('div', 'srow' + (i === 0 ? ' me' : ''));
      row.innerHTML = `<span class="nm">${WIND_CH[(i - this.dealer + 4) % 4]} ${this.names[i]}</span><span class="pts">${r.before[i].toLocaleString()}</span><span class="dl ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : ''}${d ? d.toLocaleString() : ''}</span>`;
      sc.append(row);
    }
    sheet.append(sc);
    sc.querySelectorAll('.srow').forEach((row, i) => {
      pop(row, i * 60);
      if (r.deltas[i]) setTimeout(() => countUp(row.querySelector('.pts'), this.scores[i], { from: r.before[i], duration: 700 }), 350);
    });
    const btn = h('button', 'chunky primary', this.opts.mode === 'single' ? 'Continue' : 'Next hand');
    sheet.append(btn);
    pop(btn, 400);
    await new Promise(res => {
      btn.addEventListener('click', () => { sfx.select(); res(); });
      this.pendingAsk = () => res();
    });
    if (this.aborted) throw ABORT;
    ov.classList.add('hidden');
  }

  async showFinal() {
    const ov = this.overlay;
    ov.innerHTML = '';
    ov.classList.remove('hidden');
    const sheet = h('div', 'result-sheet');
    ov.append(sheet);
    const order = this.finalOrder = [0, 1, 2, 3].sort((a, b) => this.scores[b] - this.scores[a]);
    const place = order.indexOf(0) + 1;
    sheet.append(mascotEl(place === 1 ? 'cheer' : place <= 2 ? 'happy' : 'sad', 90));
    sheet.append(h('div', 'rs-title' + (place === 1 ? ' me' : ''), place === 1 ? '1st place!' : `${['', '1st', '2nd', '3rd', '4th'][place]} place`));
    sheet.append(h('div', 'rs-sub', 'East round complete'));
    if (place === 1) { sfx.win(); confetti(sheet, 50); } else sfx.done();
    const sc = h('div', 'rs-scores');
    order.forEach((i, k) => {
      const row = h('div', 'srow' + (i === 0 ? ' me' : ''), `<span class="nm">${k + 1}. ${this.names[i]}</span><span class="pts">${this.scores[i].toLocaleString()}</span>`);
      sc.append(row); pop(row, k * 90);
    });
    sheet.append(sc);
    const btn = h('button', 'chunky primary', 'Done');
    sheet.append(btn);
    await new Promise(res => { btn.addEventListener('click', () => { sfx.select(); res(); }); this.pendingAsk = () => res(); });
    if (this.aborted) throw ABORT;
  }
}
