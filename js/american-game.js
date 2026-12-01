// Full American Mah Jongg hand vs. 3 bots: deal, Charleston, calls, Joker swaps, Mah Jongg and payouts.
// Port of AmericanGameModel.swift + AmericanGameView.swift. Evaluates against the original PRACTICE_CARD.
import { h } from './dom.js';
import { confirmSheet } from './ui.js';
import { tileEl, americanName } from './tiles.js';
import { sfx, haptic as realHaptic, sleep, confetti, countUp, pop } from './fx.js';
import { icon } from './icons.js';
import { PRACTICE_CARD, cardLineEl, hasSingles } from './card.js';
import { mascotEl } from './mascot.js';
import * as AE from './american-engine.js';

const { JOKER, FLOWER } = AE;
const NAMES = ['You', 'Rin', 'Kai', 'Mei'];
const SEAT_COLORS = ['var(--jade, #14A37F)', 'var(--red, #E5484D)', 'var(--blue, #2F7BE0)', 'var(--purple, #8C5CF6)'];
const SUIT_DARK = ['#7BE3A6', '#FF8A80', '#8FB8FF'];
const CALL_NAMES = ['', '', '', 'Pung', 'Kong', 'Quint'];
const ABORT = Symbol('abort');
const DIRS = {
  right: { offset: 1, icon: 'arrow-right' },
  across: { offset: 2, icon: 'arrow-up' },
  left: { offset: 3, icon: 'arrow-left' },
};

const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const AUTOPLAY = params.get('autoplay') === '1';
const FAST = AUTOPLAY && params.get('fast') === '1';   // debug: 10x speed for smoke tests
// No vibration in autoplay (browsers block it before a user gesture and log an error).
const haptic = AUTOPLAY ? { tap() {}, clack() {}, success() {}, error() {}, heavy() {} } : realHaptic;

const name = t => americanName(t);
const byTile = (a, b) => a.t - b.t || a.id - b.id;
const engExp = p => p.exposures.map(e => ({ type: e.type, tiles: e.tiles.map(x => x.t) }));
const types = p => p.hand.map(x => x.t);
const fitted = (preferred, count, gaps, available) => Math.max(10, Math.min(preferred, Math.floor((available - gaps) / Math.max(1, count))));
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<em>$1</em>');
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim = (el, kf, opts) => { if (!reduced() && el.animate) el.animate(kf, opts); };

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function mini(t, w, cls) {
  const el = tileEl(t, { cls, noLabel: w < 20 });
  el.style.setProperty('--w', w + 'px');
  return el;
}

export class AmericanGame {
  constructor(root, { hands = 1, coach = true } = {}) {
    this.root = root;
    this.hands = hands === 4 ? 4 : 1;
    this.coachOn = coach;
    this.scores = [0, 0, 0, 0];
    this.dealer = 0;
    this.handNo = 1;
    this.P = [0, 1, 2, 3].map(i => ({ i, hand: [], exposures: [], dead: false, drawn: null }));
    this.pool = [];
    this.lastDiscard = null;
    this.wall = [];
    this.cur = 0;
    this.charleston = null;
    this.charlestonLabel = '';
    this.passSel = new Set();
    this.received = new Set();
    this.pending = null;          // { sel } during the human's discard turn
    this.asking = false;
    this.actions = [];
    this.coach = { text: '', kind: '' };
    this.hintID = null;
    this.closest = [];
    this.outcome = null;
    this.aborted = false;
    this.pendingAsk = null;
    this.shown = new Set();       // hand tile ids already on screen (for deal-in animation)
    this.build();
  }

  // ---------- lifecycle ----------
  run() {
    return new Promise(resolve => {
      this.finish = v => { this.cleanup(); resolve(v); };
      (async () => {
        try {
          let last = null;
          for (let k = 0; k < this.hands; k++) {
            this.handNo = k + 1;
            const r = await this.playHand();
            last = r;
            await this.showResult(r);
            this.dealer = (this.dealer + 1) % 4;
          }
          if (this.hands > 1) await this.showFinal();
          this.finish({ msg: this.summary(last) });
        } catch (e) {
          if (e !== ABORT) { console.error(e); this.finish(null); }
        }
      })();
    });
  }

  async wait(ms) { await sleep(FAST ? ms / 10 : ms); if (this.aborted) throw ABORT; }

  /** Block until something calls this.pendingAsk(value). */
  block() {
    return new Promise(res => { this.pendingAsk = v => { this.pendingAsk = null; res(v); }; })
      .then(v => { if (this.aborted) throw ABORT; return v; });
  }
  resolveBlock(v) { if (this.pendingAsk) this.pendingAsk(v); }

  abort() {
    if (this.aborted) return;
    this.aborted = true;
    this.resolveBlock(null);
    this.finish && this.finish(null);
  }
  cleanup() {
    if (this.ro) { this.ro.disconnect(); this.ro = null; }
    if (this.cardOv) { this.cardOv.remove(); this.cardOv = null; }
  }

  summary(r) {
    if (!r) return 'Game over.';
    if (r.type === 'win') {
      if (r.winner === 0) return `You won ${r.deltas[0]} points with Mah Jongg!`;
      if (r.from === 0) return `Your discard gave ${NAMES[r.winner]} Mah Jongg. Watch the exposures next time.`;
      return `${NAMES[r.winner]} called Mah Jongg. Next time!`;
    }
    return 'Wall game: nobody won that one.';
  }

  get roundLabel() {
    return this.hands === 1 ? `American · East: ${NAMES[this.dealer]}` : `Hand ${this.handNo} of ${this.hands} · East: ${NAMES[this.dealer]}`;
  }

  log(s) { if (AUTOPLAY) console.log('[AM] ' + s); }

  // ---------- UI scaffolding ----------
  build() {
    const r = this.root;
    r.innerHTML = '';
    const g = this.el = h('div', 'am-game');
    r.append(g);

    const top = h('header', 'am-top');
    const exit = h('button', 'am-exit', icon('x', 18));
    exit.setAttribute('aria-label', 'Leave game');
    this.titleEl = h('div', 'am-title');
    this.coachBtn = h('button', 'am-coach-pill');
    top.append(exit, this.titleEl, this.coachBtn);

    this.oppsEl = h('div', 'am-opps');
    this.poolWrap = h('div', 'am-pool');
    this.poolScroll = h('div', 'am-pool-scroll');
    this.poolTiles = h('div', 'am-pool-tiles');
    this.poolScroll.append(this.poolTiles);
    this.poolEmpty = h('div', 'am-pool-empty', `${icon('stack', 26)}<span>Discards go here</span>`);
    this.poolLabel = h('div', 'am-pool-label');
    this.poolWrap.append(this.poolEmpty, this.poolScroll, this.poolLabel);

    this.closestEl = h('button', 'am-closest');
    this.coachEl = h('div', 'am-coachline');
    this.barEl = h('div', 'am-bar');
    this.meEl = h('div', 'am-me');
    this.myExpEl = h('div', 'am-myexp');
    this.handEl = h('div', 'am-hand');
    this.meEl.append(this.myExpEl, this.handEl);
    this.flashLayer = h('div', 'am-flashes');
    this.overlay = h('div', 'am-overlay hidden');

    g.append(top, this.oppsEl, this.poolWrap, this.closestEl, this.coachEl, this.barEl, this.meEl, this.flashLayer, this.overlay);

    exit.addEventListener('click', () => { sfx.select(); confirmSheet({ title: 'Leave this game?', text: 'This hand won\'t count.', ok: 'Leave', cancel: 'Keep playing' }).then(y => { if (y) this.abort(); }); });
    this.coachBtn.addEventListener('click', () => this.toggleCoach());
    this.closestEl.addEventListener('click', () => { if (!this.coachOn) return; sfx.select(); this.openCard(); });

    if (typeof ResizeObserver !== 'undefined') {
      let lastW = 0;
      this.ro = new ResizeObserver(() => { const w = g.clientWidth; if (w && w !== lastW) { lastW = w; this.renderMe(); } });
      this.ro.observe(g);
    }
    this.renderAll();
  }

  renderAll() {
    this.renderTop(); this.renderOpps(); this.renderPool(); this.renderClosest(); this.renderCoach(); this.renderBar(); this.renderMe();
  }

  renderTop() {
    this.titleEl.innerHTML = `<b>${esc(this.roundLabel)}</b><span>${this.wall.length} tiles in the wall</span>`;
    this.coachBtn.innerHTML = `${icon('cap', 14)}<span>${this.coachOn ? 'Coach' : 'Coach off'}</span>`;
    this.coachBtn.classList.toggle('on', this.coachOn);
    this.coachBtn.setAttribute('aria-pressed', this.coachOn ? 'true' : 'false');
  }

  renderOpps() {
    const el = this.oppsEl;
    el.innerHTML = '';
    for (const seat of [3, 2, 1]) {
      const p = this.P[seat];
      const turn = this.cur === seat && !this.outcome && !this.charleston;
      const panel = h('div', 'am-opp' + (turn ? ' turn' : ''));
      panel.dataset.seat = seat;
      const head = h('div', 'am-opp-head');
      const av = h('div', 'am-avatar', NAMES[seat][0]);
      av.style.background = SEAT_COLORS[seat];
      const nm = h('div', 'am-opp-name', `<b>${NAMES[seat]}${seat === this.dealer ? ' · E' : ''}</b><span>${this.scores[seat]}</span>`);
      head.append(av, nm);
      if (p.dead) head.append(h('span', 'am-dead', 'DEAD'));
      const backs = h('div', 'am-backs');
      const stack = h('div', 'am-back-stack');
      for (let k = 0; k < Math.min(p.hand.length, 7); k++) {
        const b = tileEl(0, { back: true, cls: 'am-back' });
        b.style.setProperty('--w', '12px');
        stack.append(b);
      }
      backs.append(stack, h('span', 'am-count', String(p.hand.length)));
      const exps = h('div', 'am-opp-exps');
      for (const e of p.exposures) {
        const row = h('div', 'am-exp');
        e.tiles.forEach(x => row.append(mini(x.t, 14)));
        exps.append(row);
      }
      panel.append(head, backs, exps);
      el.append(panel);
    }
  }

  renderPool(animateLast = false) {
    const empty = this.pool.length === 0;
    this.poolEmpty.classList.toggle('hidden', !empty);
    this.poolScroll.classList.toggle('hidden', empty);
    this.poolTiles.innerHTML = '';
    let lastEl = null;
    for (const x of this.pool) {
      const last = this.lastDiscard && this.lastDiscard.tile.id === x.id;
      const el = mini(x.t, last ? 30 : 22, last ? 'right' : '');
      this.poolTiles.append(el);
      if (last) lastEl = el;
    }
    if (animateLast && lastEl) anim(lastEl, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    this.poolScroll.scrollTop = this.poolScroll.scrollHeight;
    const ld = this.lastDiscard;
    this.poolLabel.classList.toggle('hidden', !ld);
    if (ld) this.poolLabel.textContent = `${NAMES[ld.by]} threw ${name(ld.tile.t)}`;
  }

  renderClosest() {
    const el = this.closestEl;
    el.innerHTML = '';
    el.classList.toggle('off', !this.coachOn);
    el.disabled = !this.coachOn;
    const e = this.closest[0];
    if (!e) return;
    const pill = h('span', 'am-away' + (e.away <= 1 ? ' near' : ''), e.away === 0 ? 'MAH JONGG' : `${e.away} AWAY`);
    const gs = h('span', 'am-closest-groups');
    for (const g of e.target.hand.groups) {
      const s = h('span', '', esc(g.text));
      s.style.color = g.suit != null && /[0-9D]/.test(g.text) ? SUIT_DARK[Math.min(2, g.suit)] : '#fff';
      gs.append(s);
    }
    el.append(pill, gs, h('span', 'am-closest-card', `${icon('cards', 14)}<span>Card</span>`));
    el.setAttribute('aria-label', `Closest hand ${e.target.hand.groups.map(g => g.text).join(' ')}, ${e.away} away. Open the card.`);
  }

  setCoach(text, kind = '') { this.coach = { text, kind }; this.renderCoach(); }
  renderCoach() {
    const k = this.coach.kind;
    const ic = k === 'warn' ? 'warn' : k === 'good' ? 'sparkle' : k === 'ask' ? 'hand' : 'cap';
    this.coachEl.className = 'am-coachline' + (k ? ' ' + k : '');
    this.coachEl.innerHTML = `<span class="am-coach-ic">${icon(ic, 14)}</span><span class="am-coach-text">${md(this.coach.text)}</span>`;
  }

  renderBar() {
    const bar = this.barEl;
    bar.innerHTML = '';
    if (this.charleston) {
      bar.className = 'am-bar pass';
      const d = DIRS[this.charleston];
      const left = h('div', 'am-pass-info', `<small>${esc(this.charlestonLabel.toUpperCase())}</small><b>${icon(d.icon, 16)}<span>Pass 3 ${this.charleston}</span></b>`);
      const n = this.passSel.size;
      const btn = h('button', 'chunky small ' + (n === 3 ? 'gold' : 'felt'), `Pass ${n}/3`);
      btn.disabled = n !== 3;
      btn.dataset.id = 'pass-button';
      btn.addEventListener('click', () => this.confirmPass());
      bar.append(left, btn);
      return;
    }
    bar.className = 'am-bar';
    for (const a of this.actions) {
      const cls = a.style === 'win' ? 'danger am-win' : a.style === 'call' ? 'blue' : 'felt';
      const b = h('button', 'chunky small ' + cls);
      b.dataset.id = a.id;
      if (a.tiles && a.tiles.length) {
        const row = h('span', 'am-act-tiles');
        a.tiles.slice(0, 3).forEach(t => row.append(mini(t, 17)));
        b.append(row);
      }
      b.append(h('span', '', esc(a.label)));
      b.addEventListener('click', () => this.tapAction(a.id));
      bar.append(b);
      anim(b, [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    }
  }
  setActions(btns) { this.actions = btns; this.renderBar(); }

  renderMe() {
    const me = this.P[0];
    const W = this.el.clientWidth || 390;
    // exposures
    this.myExpEl.innerHTML = '';
    this.myExpEl.classList.toggle('hidden', !me.exposures.length);
    for (const e of me.exposures) {
      const row = h('div', 'am-exp');
      e.tiles.forEach(x => row.append(mini(x.t, 24)));
      this.myExpEl.append(row);
    }
    if (me.dead) this.myExpEl.append(h('span', 'am-dead', 'DEAD'));
    // hand: Jokers last
    const ids = [...me.hand.filter(x => x.t !== JOKER), ...me.hand.filter(x => x.t === JOKER)];
    const avail = W - 16;
    const pref = (this.el.clientHeight || 800) < 700 ? 40 : 46;   // short phones: leave room for the pool
    const single = fitted(pref, ids.length, ids.length + 10, avail);
    const twoRows = single < 31;
    const per = twoRows ? Math.ceil(ids.length / 2) : ids.length;
    const w = twoRows ? fitted(pref, per, per, avail) : single;
    this.handEl.innerHTML = '';
    this.handEl.classList.toggle('two', twoRows);
    this.handEl.style.setProperty('--hw', w + 'px');
    const fresh = [];
    for (let r = 0; r < (twoRows ? 2 : 1); r++) {
      const row = h('div', 'am-hand-row');
      ids.slice(r * per, (r + 1) * per).forEach(x => {
        const sel = (this.pending && this.pending.sel === x.id) || this.passSel.has(x.id);
        const hint = this.coachOn && this.pending && this.hintID === x.id;
        const isNew = this.received.has(x.id);
        const cls = [sel ? 'sel' : '', hint ? 'hint' : isNew ? 'missed' : ''].filter(Boolean).join(' ');
        const el = tileEl(x.t, { cls });
        el.style.setProperty('--w', w + 'px');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', name(x.t));
        el.tabIndex = 0;
        el.addEventListener('click', () => this.tapHand(x.id, el));
        el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.tapHand(x.id, el); } });
        if (!this.shown.has(x.id)) fresh.push(el);
        row.append(el);
      });
      this.handEl.append(row);
    }
    fresh.forEach((el, k) => anim(el, [{ transform: 'translateY(-36px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 300, delay: fresh.length > 4 ? k * 22 : 0, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' }));
    this.shown = new Set(ids.map(x => x.id));
  }

  flash(seat, text, style) {
    const f = h('div', `am-flash s${seat} ${style}`, esc(text));
    this.flashLayer.append(f);
    anim(f, [{ transform: 'translate(-50%,-50%) rotate(-4deg) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-4deg) scale(1)', opacity: 1 }],
      { duration: 360, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    setTimeout(() => {
      anim(f, [{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) rotate(-4deg) scale(.8)' }], { duration: 250, fill: 'forwards' });
      setTimeout(() => f.remove(), 260);
    }, 1150);
  }

  toggleCoach() {
    this.coachOn = !this.coachOn;
    localStorage.setItem("mj.coach", this.coachOn ? "1" : "0");
    sfx.select();
    if (this.pending && !this.asking) this.turnCoach();
    this.renderTop(); this.renderClosest(); this.renderMe();
  }

  updateClosest() {
    const me = this.P[0];
    this.closest = AE.best(types(me), engExp(me), 3);
    this.renderClosest();
  }

  // ---------- card sheet ----------
  openCard() {
    if (this.cardOv) return;
    const ov = this.cardOv = h('div', 'am-cardsheet-ov');
    const sheet = h('div', 'am-sheet am-cardsheet');
    const close = () => { ov.remove(); this.cardOv = null; };
    const x = h('button', 'am-sheet-x', icon('x', 16));
    x.setAttribute('aria-label', 'Close card');
    x.addEventListener('click', () => { sfx.select(); close(); });
    ov.addEventListener('click', ev => { if (ev.target === ov) close(); });
    sheet.append(h('div', 'am-grab'), x, h('h3', 'am-sheet-h', 'Your closest hands'));
    for (const e of this.closest) {
      const row = h('div', 'am-cs-row');
      row.append(h('span', 'am-cs-away', e.away === 0 ? 'Done' : `${e.away} away`), cardLineEl(e.target.hand, { compact: true }));
      sheet.append(row);
    }
    sheet.append(h('h3', 'am-sheet-h', 'Whole card'));
    const list = h('div', 'am-cs-list');
    PRACTICE_CARD.forEach(hd => list.append(cardLineEl(hd, { showFamily: true, compact: true })));
    sheet.append(list);
    ov.append(sheet);
    this.el.append(ov);
    anim(sheet, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.9,.25,1)' });
  }

  // ---------- deal + Charleston ----------
  buildWall() {
    const ts = [];
    for (let t = 0; t < 34; t++) for (let k = 0; k < 4; k++) ts.push(t);
    for (let k = 0; k < 8; k++) ts.push(FLOWER);
    for (let k = 0; k < 8; k++) ts.push(JOKER);
    return shuffle(ts.map((t, id) => ({ id, t })));
  }
  sortHand(i) { this.P[i].hand.sort(byTile); }

  async playHand() {
    this.wall = this.buildWall();
    const players = [0, 1, 2, 3].map(i => ({ i, hand: [], exposures: [], dead: false, drawn: null }));
    for (let k = 0; k < 4; k++) { const p = (this.dealer + k) % 4; players[p].hand = this.wall.splice(0, 13); }
    players[this.dealer].hand.push(this.wall.shift());
    this.pool = []; this.lastDiscard = null; this.outcome = null; this.actions = []; this.pending = null; this.asking = false;
    this.received = new Set(); this.passSel = new Set(); this.charleston = null; this.hintID = null;
    this.P = players;
    for (let i = 0; i < 4; i++) this.sortHand(i);
    this.cur = this.dealer;
    this.shown = new Set();
    this.flashLayer.innerHTML = '';
    this.updateClosest();
    this.setCoach('Deal done. First, the Charleston: pass 3 tiles you don\'t want.');
    this.renderAll();
    await this.wait(800);

    for (const d of ['right', 'across', 'left']) await this.charlestonPass(d, 'First Charleston');
    this.charleston = null;
    this.renderBar(); this.renderOpps();
    const again = await this.ask([
      { id: 'yes', label: 'Second Charleston', style: 'call' },
      { id: 'no', label: 'Start playing', style: 'pass' },
    ], 'Do a second Charleston? It\'s optional: left, across, right.');
    if (again === 'yes') for (const d of ['left', 'across', 'right']) await this.charlestonPass(d, 'Second Charleston');
    this.charleston = null; this.received = new Set();
    this.updateClosest();
    this.renderAll();
    return this.playLoop();
  }

  async charlestonPass(d, label) {
    this.passSel = new Set();
    this.charlestonLabel = label;
    this.charleston = d;
    this.setCoach(this.coachOn ? this.passAdvice() : `Pick 3 tiles to pass ${d}. Jokers can't be passed.`, 'ask');
    this.renderBar(); this.renderOpps(); this.renderMe();
    if (AUTOPLAY) {
      await this.wait(500);
      const pool = this.P[0].hand.slice();
      for (const t of AE.chooseCharlestonPass(types(this.P[0]))) {
        const k = pool.findIndex(x => x.t === t);
        if (k >= 0) this.passSel.add(pool.splice(k, 1)[0].id);
      }
      this.renderBar(); this.renderMe();
      await this.wait(300);
    } else {
      await this.block();
    }
    // everyone passes simultaneously
    const outgoing = [[], [], [], []];
    outgoing[0] = this.P[0].hand.filter(x => this.passSel.has(x.id));
    for (let i = 1; i < 4; i++) {
      const pool = this.P[i].hand.slice();
      for (const t of AE.chooseCharlestonPass(types(this.P[i]))) {
        const k = pool.findIndex(x => x.t === t);
        if (k >= 0) outgoing[i].push(pool.splice(k, 1)[0]);
      }
    }
    let newReceived = new Set();
    for (let i = 0; i < 4; i++) { const out = new Set(outgoing[i].map(x => x.id)); this.P[i].hand = this.P[i].hand.filter(x => !out.has(x.id)); }
    for (let i = 0; i < 4; i++) {
      const to = (i + DIRS[d].offset) % 4;
      this.P[to].hand.push(...outgoing[i]);
      if (to === 0) newReceived = new Set(outgoing[i].map(x => x.id));
    }
    for (let i = 0; i < 4; i++) this.sortHand(i);
    this.passSel = new Set();
    this.received = newReceived;
    sfx.whoosh(); haptic.tap();
    this.updateClosest();
    this.renderBar(); this.renderMe(); this.renderOpps();
    await this.wait(650);
  }

  passAdvice() {
    const b = this.closest[0];
    const need = AE.neededTypes(types(this.P[0]), [], 3);
    const spare = [...new Set(this.P[0].hand.filter(x => x.t !== JOKER && !need.has(x.t)).map(x => name(x.t)))];
    let s = `Pass 3 ${this.charleston || ''}.`;
    if (b) s += ` You're closest to **${b.target.hand.groups.map(g => g.text).join(' ')}**.`;
    if (spare.length >= 3) s += ` Spare: ${spare.slice(0, 3).join(', ')}.`;
    return s;
  }

  togglePass(id, el) {
    const tile = this.P[0].hand.find(x => x.id === id);
    if (!this.charleston || !tile) return;
    if (tile.t === JOKER) { sfx.bad(); haptic.error(); this.setCoach('Jokers can never be passed.', 'warn'); return; }
    if (this.passSel.has(id)) this.passSel.delete(id);
    else if (this.passSel.size < 3) this.passSel.add(id);
    else { sfx.bad(); return; }
    sfx.select(); haptic.tap();
    this.renderBar(); this.renderMe();
  }

  confirmPass() {
    if (this.passSel.size !== 3 || !this.charleston) return;
    sfx.select();
    this.resolveBlock(true);
  }

  // ---------- play ----------
  async playLoop() {
    this.cur = this.dealer;
    let needDraw = false;   // East already has 14
    for (;;) {
      const i = this.cur;
      const P = this.P;
      if (needDraw) {
        if (!this.wall.length) return this.wallGame();
        const d = this.wall.shift();
        P[i].hand.push(d); P[i].drawn = d;
        if (i === 0) { sfx.draw(); this.sortHand(0); }
      } else P[i].drawn = null;
      this.renderTop(); this.renderOpps();
      if (i === 0) { this.updateClosest(); this.renderMe(); }

      let discard;
      if (i === 0) {
        const res = await this.humanTurn();
        if (res === -1) return this.winResult(0, null, true);
        discard = P[0].hand.find(x => x.id === res);
      } else {
        await this.wait(420);
        if (!P[i].dead && AE.winningHand(types(P[i]), engExp(P[i]))) return this.winResult(i, null, true);
        this.botSwapJokers(i);
        discard = this.botChooseDiscard(i);
      }
      await this.doDiscard(i, discard);
      const claim = await this.checkClaims(i, discard);
      if (claim) {
        if (claim.mahjong != null) return this.winResult(claim.mahjong, i, false, discard);
        this.cur = claim.exposure; needDraw = false; continue;
      }
      this.cur = (this.cur + 1) % 4;
      needDraw = true;
    }
  }

  turnCoach() {
    const me = this.P[0];
    const canWin = this.pending && this.pending.canWin;
    const swaps = this.actions.some(a => a.id.startsWith('swap'));
    this.hintID = null;
    if (this.coachOn) {
      if (canWin) this.setCoach('You have Mah Jongg! Tap **Mah Jongg!**', 'good');
      else if (me.dead) this.setCoach('Your hand is dead: your exposures fit no card line. Keep discarding safely.', 'warn');
      else {
        const bd = AE.bestDiscard(types(me), engExp(me));
        const last = [...me.hand].reverse().find(x => x.t === bd.tile);
        this.hintID = last ? last.id : null;
        this.setCoach(`Discard **${name(bd.tile)}** → ${Math.max(0, bd.away)} away from your closest hand.` + (swaps ? ' You can also swap for a Joker.' : ''));
      }
    } else this.setCoach('Your turn: tap a tile, then tap again to discard.');
  }

  async humanTurn() {
    for (;;) {
      const me = this.P[0];
      const btns = [];
      const canWin = !me.dead && !!AE.winningHand(types(me), engExp(me));
      if (canWin) btns.push({ id: 'mj', label: 'Mah Jongg!', style: 'win' });
      for (const [owner, idx, t] of this.availableSwaps()) btns.push({ id: `swap-${owner}-${idx}`, label: 'Swap for Joker', tiles: [t], style: 'call' });
      this.pending = { sel: null, canWin };
      this.actions = btns;
      this.turnCoach();
      this.renderBar(); this.renderMe();
      if (AUTOPLAY) {
        this.log(`human turn canWin=${canWin} tiles=${me.hand.length}`);
        await this.wait(350);
        this.pending = null; this.setActions([]);
        if (canWin) { this.log('human self-drawn Mah Jongg'); return -1; }
        return this.botChooseDiscard(0).id;
      }
      const r = await this.block();
      if (typeof r === 'string' && r.startsWith('swap-')) {
        const [, o, k] = r.split('-');
        this.pending = null;
        this.doSwap(0, +o, +k);
        continue;
      }
      this.pending = null;
      this.hintID = null;
      this.setActions([]);
      return r;
    }
  }

  tapAction(k) {
    sfx.select(); haptic.tap();
    if (this.asking) { this.asking = false; this.setActions([]); this.resolveBlock(k); return; }
    if (!this.pending) return;
    if (k === 'mj') { this.resolveBlock(-1); return; }
    if (k.startsWith('swap-')) this.resolveBlock(k);
  }

  tapHand(id, el) {
    if (this.charleston) { this.togglePass(id, el); return; }
    const pd = this.pending;
    if (!pd || this.asking) return;
    if (pd.sel !== id) {
      pd.sel = id;
      sfx.select(); haptic.tap();
      const t = this.P[0].hand.find(x => x.id === id)?.t;
      if (this.coachOn && t != null) {
        if (t === JOKER) this.setCoach('Discarding a Joker throws away your most flexible tile, and nobody can call it. Sure?', 'warn');
        else {
          const rest = types(this.P[0]); rest.splice(rest.indexOf(t), 1);
          const d = AE.bestDistance(rest, engExp(this.P[0]));
          this.setCoach(`${name(t)} → ${d} away. *(tap again)*`);
        }
      }
      this.renderMe();
      return;
    }
    this.resolveBlock(id);
  }

  availableSwaps() {
    const out = [];
    const mine = new Set(types(this.P[0]));
    for (const p of this.P) p.exposures.forEach((e, k) => {
      if (e.tiles.some(x => x.t === JOKER) && mine.has(e.type)) out.push([p.i, k, e.type]);
    });
    return out;
  }

  doSwap(i, owner, index) {
    const e = this.P[owner].exposures[index];
    const jk = e.tiles.findIndex(x => x.t === JOKER);
    const mk = this.P[i].hand.findIndex(x => x.t === e.type);
    if (jk < 0 || mk < 0) return;
    const joker = e.tiles[jk];
    const real = this.P[i].hand.splice(mk, 1)[0];
    e.tiles[jk] = real;
    this.P[i].hand.push(joker);
    this.sortHand(i);
    sfx.call(); haptic.heavy();
    this.log(`seat ${i} swaps joker from seat ${owner}`);
    this.flash(i, 'Joker swap!', 'riichi');
    if (i === 0) this.updateClosest();
    this.renderOpps(); this.renderMe();
  }

  botSwapJokers(i) {
    for (const p of this.P) {
      for (let k = 0; k < p.exposures.length; k++) {
        const e = p.exposures[k];
        if (!e.tiles.some(x => x.t === JOKER) || !this.P[i].hand.some(x => x.t === e.type)) continue;
        const before = AE.bestDistance(types(this.P[i]), engExp(this.P[i]));
        const after = types(this.P[i]); after.splice(after.indexOf(e.type), 1); after.push(JOKER);
        if (AE.bestDistance(after, engExp(this.P[i])) <= before) { this.doSwap(i, p.i, k); return; }
      }
    }
  }

  botChooseDiscard(i) {
    const p = this.P[i];
    if (p.dead) return p.hand.find(x => x.t !== JOKER) || p.hand[0];
    const bd = AE.bestDiscard(types(p), engExp(p));
    return [...p.hand].reverse().find(x => x.t === bd.tile) || p.hand[0];
  }

  async doDiscard(i, tile) {
    const p = this.P[i];
    p.hand = p.hand.filter(x => x.id !== tile.id);
    p.drawn = null;
    this.pool.push(tile);
    this.lastDiscard = { tile, by: i };
    if (i === 0) this.received = new Set();
    sfx.clack(); haptic.clack();
    this.renderPool(true);
    if (i === 0) this.renderMe(); else this.renderOpps();
    await this.wait(i === 0 ? 200 : 260);
  }

  async checkClaims(from, tile) {
    const t = tile.t;
    if (t === JOKER) return null;   // discarded Jokers are dead
    // 1. Mah Jongg, nearest player in turn order first
    for (let k = 1; k < 4; k++) {
      const i = (from + k) % 4;
      const p = this.P[i];
      if (p.dead) continue;
      if (!AE.winningHand([...types(p), t], engExp(p))) continue;
      if (i === 0) {
        const r = await this.ask([{ id: 'mj', label: 'Mah Jongg!', style: 'win' }, { id: 'pass', label: 'Skip', style: 'pass' }],
          `${name(t)} completes your hand. Call **Mah Jongg**?`);
        if (r === 'mj') return { mahjong: 0 };
      } else { await this.wait(300); return { mahjong: i }; }
    }
    // 2. Exposure calls: the human first (bots defer to you if you'd call), then bots in turn order.
    const humanOpts = from === 0 || this.P[0].dead ? [] : this.exposureOptions(0, t);
    if (humanOpts.length) {
      const btns = humanOpts.map(k => ({ id: 'call' + k, label: CALL_NAMES[k], tiles: Array(k).fill(t), style: 'call' }));
      btns.push({ id: 'pass', label: 'Skip', style: 'pass' });
      const choice = await this.ask(btns, this.callAdvice(t, humanOpts));
      if (choice && choice.startsWith('call')) {
        await this.expose(0, tile, +choice.slice(4), from);
        return { exposure: 0 };
      }
      this.updateClosest();
    }
    for (let k = 1; k < 4; k++) {
      const i = (from + k) % 4;
      if (i === 0 || this.P[i].dead) continue;
      const ex = engExp(this.P[i]);
      const current = AE.bestDistance(types(this.P[i]), ex);
      for (const size of this.exposureOptions(i, t).reverse()) {
        const [rest, exp] = this.simulateExpose(i, t, size);
        const d = AE.bestDistance(rest, [...ex, exp]);
        if (d <= current - 1 && !AE.isDead([...ex, exp])) {
          await this.expose(i, tile, size, from);
          return { exposure: i };
        }
      }
    }
    return null;
  }

  /** Exposure sizes possible with the discard. Needs at least 2 tiles (real or Joker) from hand. */
  exposureOptions(i, t) {
    const nat = this.P[i].hand.filter(x => x.t === t).length;
    const jok = this.P[i].hand.filter(x => x.t === JOKER).length;
    if (nat + jok < 2) return [];
    return [3, 4, 5].filter(s => s - 1 <= nat + jok && !(nat === 0 && s - 1 > jok));
  }

  simulateExpose(i, t, size) {
    const rest = types(this.P[i]);
    const used = [t];
    for (let n = 0; n < size - 1; n++) {
      let k = rest.indexOf(t);
      if (k < 0) k = rest.indexOf(JOKER);
      if (k >= 0) used.push(rest.splice(k, 1)[0]);
    }
    return [rest, { type: t, tiles: used }];
  }

  callAdvice(t, sizes) {
    const nm = name(t);
    if (!this.coachOn) return `${nm} discarded. Call it?`;
    const ex = engExp(this.P[0]);
    const current = AE.bestDistance(types(this.P[0]), ex);
    let best = null;
    for (const s of sizes) {
      const [rest, exp] = this.simulateExpose(0, t, s);
      if (AE.isDead([...ex, exp])) continue;
      const d = AE.bestDistance(rest, [...ex, exp]);
      if (!best || d < best[1]) best = [s, d];
    }
    if (!best) return `Calling ${nm} would make your hand dead: no card line has that group. **Skip** recommended.`;
    if (best[1] < current) return `Call ${nm} for a **${CALL_NAMES[best[0]].toLowerCase()}**: you'd be ${best[1]} away (now ${current}). Calling exposes it.`;
    return `Calling ${nm} doesn't bring you closer. **Skip** recommended, and keep your hand flexible.`;
  }

  async expose(i, tile, size, from) {
    const p = this.P[i];
    this.pool = this.pool.filter(x => x.id !== tile.id);
    this.lastDiscard = null;
    const tiles = [tile];
    for (let n = 0; n < size - 1; n++) {
      let k = p.hand.findIndex(x => x.t === tile.t);
      if (k < 0) k = p.hand.findIndex(x => x.t === JOKER);
      if (k >= 0) tiles.push(p.hand.splice(k, 1)[0]);
    }
    p.exposures.push({ type: tile.t, tiles: tiles.sort(byTile) });
    p.dead = AE.isDead(engExp(p));
    this.cur = i;
    sfx.call(); haptic.heavy();
    this.log(`seat ${i} exposes ${size}x ${name(tile.t)} from ${from} dead=${p.dead}`);
    this.flash(i, CALL_NAMES[size] + '!', 'call');
    if (i === 0) this.updateClosest();
    this.renderPool(); this.renderOpps(); this.renderMe();
    await this.wait(450);
  }

  async ask(btns, msg) {
    if (msg) this.setCoach(msg, 'ask');
    this.asking = true;
    this.setActions(btns);
    haptic.tap();
    if (AUTOPLAY) {
      await this.wait(400);
      this.asking = false;
      this.setActions([]);
      const ids = btns.map(b => b.id);
      return ids.includes('mj') ? 'mj' : ids.includes('no') ? 'no' : ids.find(x => x.startsWith('call')) || 'pass';
    }
    return this.block();
  }

  // ---------- results ----------
  wallGame() { return { type: 'wall', before: this.scores.slice(), deltas: [0, 0, 0, 0] }; }

  winResult(winner, from, selfDrawn, claimed = null) {
    const p = this.P[winner];
    if (claimed) {
      this.pool = this.pool.filter(x => x.id !== claimed.id);
      if (this.lastDiscard && this.lastDiscard.tile.id === claimed.id) this.lastDiscard = null;
      p.hand.push(claimed);
      this.sortHand(winner);
    }
    const conc = AE.winningHand(types(p), engExp(p));
    const jokerless = !p.hand.some(x => x.t === JOKER) && !p.exposures.some(e => e.tiles.some(x => x.t === JOKER));
    const deltas = AE.payout({ value: conc.hand.value, jokerless, singlesAndPairs: hasSingles(conc.hand), selfDrawn, winner, discarder: from });
    const before = this.scores.slice();
    for (let k = 0; k < 4; k++) this.scores[k] += deltas[k];
    if (winner === 0) sfx.win();
    return { type: 'win', winner, from, selfDrawn, line: conc.hand, concrete: conc, hand: p.hand.slice(), exposures: p.exposures.map(e => ({ type: e.type, tiles: e.tiles.slice() })),
      jokerless, deltas, before, after: this.scores.slice() };
  }

  async showResult(r) {
    this.pending = null; this.asking = false; this.actions = []; this.charleston = null; this.hintID = null;
    this.renderBar(); this.renderPool(); this.renderMe();
    if (r.type === 'win') {
      this.flash(r.winner, 'Mah Jongg!', 'win');
      if (r.winner !== 0) sfx.call();
      haptic.heavy();
      await this.wait(900);
    } else sfx.call();
    this.outcome = r;
    this.renderOpps();
    if (r.type === 'win') this.log(`WIN seat ${r.winner} ${r.selfDrawn ? 'self' : 'from ' + r.from} line ${r.line.family}: ${r.line.groups.map(g => g.text).join(' ')} deltas ${r.deltas} wall ${this.wall.length} jokerless ${r.jokerless}`);
    else this.log('WALL GAME');

    const ov = this.overlay;
    ov.innerHTML = '';
    ov.className = 'am-overlay bottom';
    const sheet = h('div', 'am-sheet am-result');
    ov.append(sheet);
    anim(sheet, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.9,.25,1)' });
    sheet.append(h('div', 'am-grab'));
    if (r.type === 'win') {
      const me = r.winner === 0;
      const head = h('div', 'am-rs-head');
      if (me) head.append(mascotEl('cheer', 46));
      head.append(h('div', 'am-rs-title ' + (me ? 'me' : 'them'), 'Mah Jongg!'));
      sheet.append(head);
      sheet.append(h('div', 'am-rs-sub', `${NAMES[r.winner]} ${me ? 'win' : 'wins'}` + (r.selfDrawn ? ' by self-draw' : ` on ${r.from === 0 ? 'your' : NAMES[r.from] + '\'s'} discard`)));
      const line = cardLineEl(r.line);
      line.classList.add('am-rs-line');
      sheet.append(line); pop(line, 100);
      const all = r.exposures.reduce((a, e) => a + e.tiles.length, 0) + r.hand.length;
      const W = this.el.clientWidth || 390;
      const tw = fitted(26, all, all + r.exposures.length * 6, W - 50);
      const tilesRow = h('div', 'am-rs-tiles');
      for (const e of r.exposures) { const g = h('div', 'am-exp gap'); e.tiles.forEach(x => g.append(mini(x.t, tw))); tilesRow.append(g); }
      const hg = h('div', 'am-exp');
      r.hand.forEach(x => hg.append(mini(x.t, tw)));
      tilesRow.append(hg);
      sheet.append(tilesRow); pop(tilesRow, 200);
      const pts = h('div', 'am-rs-points', `<span>${r.line.value} points</span>`);
      if (r.jokerless && !hasSingles(r.line)) pts.append(h('span', 'am-jokerless', 'JOKERLESS ×2'));
      sheet.append(pts);
    } else {
      sheet.append(h('div', 'am-rs-title ink', 'Wall game'));
      sheet.append(h('div', 'am-rs-sub', 'The wall ran out. Nobody pays.'));
    }
    const table = h('div', 'am-scores');
    const rows = [];
    for (let i = 0; i < 4; i++) {
      const d = r.deltas[i];
      const row = h('div', 'am-srow' + (i === 0 ? ' me' : ''));
      const val = h('span', 'am-sval', String(r.before[i]));
      row.append(h('span', 'am-sname', NAMES[i] + (i === this.dealer ? ' · East' : '')), val,
        h('span', 'am-sdelta ' + (d > 0 ? 'up' : d < 0 ? 'down' : ''), d === 0 ? '' : (d > 0 ? '+' : '') + d));
      table.append(row);
      rows.push(val);
    }
    const label = this.handNo < this.hands ? 'Next hand' : 'Continue';
    const btn = h('button', 'chunky primary am-continue', label);
    btn.dataset.id = 'continue-button';
    const late = h('div', 'am-late');
    late.append(table, btn);
    sheet.append(late);
    if (r.type === 'win' && r.winner === 0) { setTimeout(() => !this.aborted && confetti(sheet, 40), 200); haptic.success(); sfx.levelUp(); }
    setTimeout(() => {
      if (this.aborted) return;
      late.classList.add('show');
      for (let i = 0; i < 4; i++) if (r.deltas[i]) countUp(rows[i], r.before[i] + r.deltas[i], { from: r.before[i], duration: 700, fmt: x => String(x) });
    }, FAST ? 70 : 700);
    btn.addEventListener('click', () => { sfx.select(); this.resolveBlock(true); });
    if (AUTOPLAY) await this.wait(3000); else await this.block();
    ov.className = 'am-overlay hidden';
    ov.innerHTML = '';
    this.outcome = null;
  }

  async showFinal() {
    const order = [0, 1, 2, 3].sort((a, b) => this.scores[b] - this.scores[a]);
    const place = order.indexOf(0) + 1;
    this.log(`FINAL scores ${this.scores}`);
    const ov = this.overlay;
    ov.innerHTML = '';
    ov.className = 'am-overlay center';
    const card = h('div', 'am-final');
    ov.append(card);
    anim(card, [{ transform: 'translateY(40px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    card.append(mascotEl(place === 1 ? 'cheer' : place <= 2 ? 'happy' : 'sad', 90));
    card.append(h('div', 'am-final-title' + (place === 1 ? ' gold' : ''), place === 1 ? 'You won the game!' : `${['', '1st', '2nd', '3rd', '4th'][place]} place`));
    const list = h('div', 'am-final-list');
    order.forEach((i, k) => {
      const row = h('div', 'am-frow' + (i === 0 ? ' me' : ''), `<span class="am-fplace${k === 0 ? ' first' : ''}">${k + 1}.</span><span class="am-fname">${NAMES[i]}</span><span class="am-fscore">${this.scores[i]}</span>`);
      list.append(row); pop(row, 150 + k * 90);
    });
    card.append(list);
    const btn = h('button', 'chunky primary', 'Done');
    btn.dataset.id = 'continue-button';
    card.append(btn);
    if (order[0] === 0) { sfx.win(); setTimeout(() => !this.aborted && confetti(card, 50), 200); } else sfx.done();
    btn.addEventListener('click', () => { sfx.select(); this.resolveBlock(true); });
    if (AUTOPLAY) await this.wait(3000); else await this.block();
  }
}
