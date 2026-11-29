// Riichi mahjong rules engine: shanten, waits, tile acceptance, hand decomposition,
// yaku detection, fu and points. Rules follow EMA 2025 / WRC 2025 where they differ
// from older rules (kiriage mangan, double-wind pair = 2 fu).

export const isHonor = t => t >= 27;
export const isTerminal = t => t < 27 && (t % 9 === 0 || t % 9 === 8);
export const isYaochu = t => t >= 27 || t % 9 === 0 || t % 9 === 8;
export const isSimple = t => !isYaochu(t);
export const isDragon = t => t >= 31;
export const isWind = t => t >= 27 && t < 31;
export const suitOf = t => (t < 27 ? Math.floor(t / 9) : 3);

export function doraOf(ind) {
  if (ind < 27) return ind % 9 === 8 ? ind - 8 : ind + 1;
  if (ind < 31) return ind === 30 ? 27 : ind + 1;
  return ind === 33 ? 31 : ind + 1;
}

export function counts(types) {
  const c = new Array(34).fill(0);
  for (const t of types) c[t]++;
  return c;
}

// ---------- shanten ----------
const memo = new Map();
function groupOpts(a, honor) {
  const key = (honor ? 'h' : 's') + a.join('');
  const hit = memo.get(key);
  if (hit) return hit;
  const n = a.length;
  const raw = [];
  const dfs = (i, m, t, p) => {
    while (i < n && a[i] === 0) i++;
    if (i === n) { raw.push([m, t, p]); return; }
    if (a[i] >= 3) { a[i] -= 3; dfs(i, m + 1, t, p); a[i] += 3; }
    if (!honor && i + 2 < n && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; dfs(i, m + 1, t, p); a[i]++; a[i + 1]++; a[i + 2]++; }
    if (a[i] >= 2) { a[i] -= 2; if (!p) dfs(i, m, t, 1); dfs(i, m, t + 1, p); a[i] += 2; }
    if (!honor && i + 1 < n && a[i + 1]) { a[i]--; a[i + 1]--; dfs(i, m, t + 1, p); a[i]++; a[i + 1]++; }
    if (!honor && i + 2 < n && a[i + 2]) { a[i]--; a[i + 2]--; dfs(i, m, t + 1, p); a[i]++; a[i + 2]++; }
    a[i]--; dfs(i, m, t, p); a[i]++;
  };
  dfs(0, 0, 0, 0);
  // keep pareto-optimal options
  const out = [];
  for (const o of raw) {
    if (out.some(q => q[2] === o[2] && q[0] >= o[0] && q[1] >= o[1])) continue;
    for (let k = out.length - 1; k >= 0; k--) {
      const q = out[k];
      if (q[2] === o[2] && o[0] >= q[0] && o[1] >= q[1]) out.splice(k, 1);
    }
    out.push(o);
  }
  memo.set(key, out);
  return out;
}

export function shantenRegular(c, melds = 0) {
  const o0 = groupOpts(c.slice(0, 9), false), o1 = groupOpts(c.slice(9, 18), false);
  const o2 = groupOpts(c.slice(18, 27), false), o3 = groupOpts(c.slice(27, 34), true);
  let best = 8;
  for (const a of o0) for (const b of o1) for (const d of o2) for (const e of o3) {
    const p = a[2] + b[2] + d[2] + e[2];
    if (p > 1) continue;
    const m = a[0] + b[0] + d[0] + e[0] + melds;
    let t = a[1] + b[1] + d[1] + e[1];
    if (m + t > 4) t = Math.max(0, 4 - m);
    const s = 8 - 2 * m - t - p;
    if (s < best) best = s;
  }
  return best;
}
export function shantenChiitoi(c) {
  let pairs = 0, kinds = 0;
  for (const x of c) { if (x >= 2) pairs++; if (x >= 1) kinds++; }
  return 6 - pairs + Math.max(0, 7 - kinds);
}
const YAOCHU = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
export function shantenKokushi(c) {
  let kinds = 0, pair = 0;
  for (const t of YAOCHU) { if (c[t] >= 1) kinds++; if (c[t] >= 2) pair = 1; }
  return 13 - kinds - pair;
}
export function shanten(c, melds = 0) {
  let s = shantenRegular(c, melds);
  if (melds === 0) s = Math.min(s, shantenChiitoi(c), shantenKokushi(c));
  return s;
}

// Tiles that lower shanten for a 13-tile (3n+1) hand.
export function ukeire(c, melds = 0, visible = null) {
  const base = shanten(c, melds);
  const tiles = [];
  let total = 0;
  for (let t = 0; t < 34; t++) {
    if (c[t] >= 4) continue;
    c[t]++;
    const s = shanten(c, melds);
    c[t]--;
    if (s < base) {
      const left = Math.max(0, 4 - c[t] - (visible ? visible[t] : 0));
      tiles.push({ t, left });
      total += left;
    }
  }
  return { shanten: base, tiles, total };
}

export function waits(c, melds = 0) {
  const out = [];
  for (let t = 0; t < 34; t++) {
    if (c[t] >= 4) continue;
    c[t]++;
    if (shanten(c, melds) === -1) out.push(t);
    c[t]--;
  }
  return out;
}

// For a 14-tile (3n+2) hand: evaluate every discard.
export function discardAnalysis(c, melds = 0, visible = null) {
  const res = [];
  for (let t = 0; t < 34; t++) {
    if (!c[t]) continue;
    c[t]--;
    const u = ukeire(c, melds, visible);
    c[t]++;
    res.push({ t, shanten: u.shanten, total: u.total, tiles: u.tiles });
  }
  res.sort((a, b) => a.shanten - b.shanten || b.total - a.total);
  return res;
}

// ---------- decomposition ----------
export function decompose(c) {
  const out = [];
  const sets = [];
  const rec = (i, pair) => {
    while (i < 34 && c[i] === 0) i++;
    if (i === 34) { out.push({ pair, sets: sets.slice() }); return; }
    if (c[i] >= 3) { c[i] -= 3; sets.push({ k: 'trip', t: i }); rec(i, pair); sets.pop(); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ k: 'seq', t: i }); rec(i, pair); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
    }
  };
  for (let p = 0; p < 34; p++) {
    if (c[p] >= 2) { c[p] -= 2; rec(0, p); c[p] += 2; }
  }
  return out;
}

export function isSet(types) {
  if (types.length !== 3) return null;
  const s = [...types].sort((a, b) => a - b);
  if (s[0] === s[1] && s[1] === s[2]) return 'triplet';
  if (s[0] < 27 && suitOf(s[0]) === suitOf(s[2]) && s[1] === s[0] + 1 && s[2] === s[0] + 2) return 'sequence';
  return null;
}

// ---------- scoring ----------
const DRAGON_NAMES = { 31: 'White Dragon', 32: 'Green Dragon', 33: 'Red Dragon' };
const GREEN_SET = new Set([19, 20, 21, 23, 25, 32]);

function placements(d, win) {
  const out = [];
  if (d.pair === win) out.push({ i: -1, wait: 'tanki' });
  d.sets.forEach((s, i) => {
    if (s.k === 'trip' && s.t === win) out.push({ i, wait: 'shanpon' });
    if (s.k === 'seq' && win >= s.t && win <= s.t + 2) {
      let w = 'ryanmen';
      if (win === s.t + 1) w = 'kanchan';
      else if (win === s.t && s.t % 9 === 6) w = 'penchan';
      else if (win === s.t + 2 && s.t % 9 === 0) w = 'penchan';
      out.push({ i, wait: w });
    }
  });
  return out;
}

function yakumanCommon(o, tiles) {
  const y = [];
  if (tiles.every(isHonor)) y.push({ name: 'All Honors', han: 13 });
  if (tiles.every(isTerminal)) y.push({ name: 'All Terminals', han: 13 });
  if (tiles.every(t => GREEN_SET.has(t))) y.push({ name: 'All Green', han: 13 });
  return y;
}

function evalStandard(d, pl, o, tiles) {
  const closed = o.melds.length === 0;
  const sets = d.sets.map((s, i) => ({ k: s.k, t: s.t, concealed: !(!o.tsumo && pl.i === i && s.k === 'trip') }));
  for (const m of o.melds) sets.push({ k: m.kind === 'chi' ? 'seq' : 'trip', t: Math.min(...m.tiles), concealed: false });
  const pair = d.pair, wait = pl.wait;
  const seqs = sets.filter(s => s.k === 'seq'), trips = sets.filter(s => s.k === 'trip');
  const yakuhai = t => isDragon(t) || t === o.seatWind || t === o.roundWind;
  const ankou = trips.filter(s => s.concealed).length;
  const dragonTrips = trips.filter(s => isDragon(s.t)).length;
  const windTrips = trips.filter(s => isWind(s.t)).length;

  // yakuman
  const ym = yakumanCommon(o, tiles);
  if (ankou === 4) ym.push({ name: 'Four Concealed Triplets', han: 13 });
  if (dragonTrips === 3) ym.push({ name: 'Big Three Dragons', han: 13 });
  if (windTrips === 4) ym.push({ name: 'Big Four Winds', han: 13 });
  else if (windTrips === 3 && isWind(pair)) ym.push({ name: 'Little Four Winds', han: 13 });
  if (closed) {
    const s0 = suitOf(tiles[0]);
    if (s0 < 3 && tiles.every(t => suitOf(t) === s0)) {
      const cc = counts(tiles), base = s0 * 9, need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
      if (need.every((n, k) => cc[base + k] >= n)) ym.push({ name: 'Nine Gates', han: 13 });
    }
  }
  if (ym.length) return { yaku: ym, yakuman: ym.length, fu: 0, wait };

  const Y = [];
  const add = (name, han) => Y.push({ name, han });
  if (o.riichi) add('Riichi', 1);
  if (o.ippatsu) add('Ippatsu', 1);
  if (closed && o.tsumo) add('Fully Concealed Hand (Menzen Tsumo)', 1);
  const pinfu = closed && seqs.length === 4 && !yakuhai(pair) && wait === 'ryanmen';
  if (pinfu) add('Pinfu', 1);
  if (tiles.every(isSimple)) add('All Simples (Tanyao)', 1);
  if (closed) {
    const cnt = {};
    for (const s of seqs) cnt[s.t] = (cnt[s.t] || 0) + 1;
    let pairsN = 0;
    for (const v of Object.values(cnt)) pairsN += Math.floor(v / 2);
    if (pairsN === 2) add('Twice Pure Double Sequence', 3);
    else if (pairsN === 1) add('Pure Double Sequence (Iipeikou)', 1);
  }
  for (const s of trips) {
    if (isDragon(s.t)) add(`Yakuhai: ${DRAGON_NAMES[s.t]}`, 1);
    if (s.t === o.seatWind) add('Yakuhai: Seat Wind', 1);
    if (s.t === o.roundWind) add('Yakuhai: Round Wind', 1);
  }
  if (o.haitei) add(o.tsumo ? 'Last Tile Draw (Haitei)' : 'Last Discard (Houtei)', 1);
  for (let n = 0; n < 7; n++) {
    if (seqs.some(s => s.t === n) && seqs.some(s => s.t === 9 + n) && seqs.some(s => s.t === 18 + n)) { add('Mixed Triple Sequence', closed ? 2 : 1); break; }
  }
  for (let s = 0; s < 3; s++) {
    const b = s * 9;
    if ([b, b + 3, b + 6].every(x => seqs.some(q => q.t === x))) { add('Pure Straight (Ittsu)', closed ? 2 : 1); break; }
  }
  const outside = sets.every(s => (s.k === 'trip' ? isYaochu(s.t) : s.t % 9 === 0 || s.t % 9 === 6)) && isYaochu(pair);
  if (outside && seqs.length) {
    if (tiles.some(isHonor)) add('Half Outside Hand (Chanta)', closed ? 2 : 1);
    else add('Fully Outside Hand (Junchan)', closed ? 3 : 2);
  }
  if (trips.length === 4) add('All Triplets (Toitoi)', 2);
  if (ankou === 3) add('Three Concealed Triplets', 2);
  for (let n = 0; n < 9; n++) {
    if ([n, 9 + n, 18 + n].every(x => trips.some(q => q.t === x))) { add('Triple Triplets', 2); break; }
  }
  if (tiles.every(isYaochu)) add('All Terminals & Honors', 2);
  if (dragonTrips === 2 && isDragon(pair)) add('Little Three Dragons', 2);
  const suits = new Set(tiles.filter(t => t < 27).map(suitOf));
  if (suits.size === 1) {
    if (tiles.some(isHonor)) add('Half Flush (Honitsu)', closed ? 3 : 2);
    else add('Full Flush (Chinitsu)', closed ? 6 : 5);
  }

  let fu;
  if (pinfu && o.tsumo) fu = 20;
  else {
    fu = 20;
    if (closed && !o.tsumo) fu += 10;
    if (o.tsumo) fu += 2;
    for (const s of trips) { let f = 2; if (isYaochu(s.t)) f *= 2; if (s.concealed) f *= 2; fu += f; }
    if (yakuhai(pair)) fu += 2; // EMA 2025: double-wind pair is still 2 fu
    if (wait === 'kanchan' || wait === 'penchan' || wait === 'tanki') fu += 2;
    if (!closed && fu === 20) fu = 30;
    fu = Math.ceil(fu / 10) * 10;
  }
  return { yaku: Y, fu, wait };
}

function evalChiitoi(o, tiles) {
  if (tiles.every(isHonor)) return { yaku: [{ name: 'All Honors', han: 13 }], yakuman: 1, fu: 0, wait: 'tanki' };
  const Y = [{ name: 'Seven Pairs (Chiitoitsu)', han: 2 }];
  if (o.riichi) Y.unshift({ name: 'Riichi', han: 1 });
  if (o.ippatsu) Y.push({ name: 'Ippatsu', han: 1 });
  if (o.tsumo) Y.push({ name: 'Fully Concealed Hand (Menzen Tsumo)', han: 1 });
  if (tiles.every(isSimple)) Y.push({ name: 'All Simples (Tanyao)', han: 1 });
  if (tiles.every(isYaochu)) Y.push({ name: 'All Terminals & Honors', han: 2 });
  if (o.haitei) Y.push({ name: o.tsumo ? 'Last Tile Draw (Haitei)' : 'Last Discard (Houtei)', han: 1 });
  const suits = new Set(tiles.filter(t => t < 27).map(suitOf));
  if (suits.size === 1) {
    if (tiles.some(isHonor)) Y.push({ name: 'Half Flush (Honitsu)', han: 3 });
    else Y.push({ name: 'Full Flush (Chinitsu)', han: 6 });
  }
  return { yaku: Y, fu: 25, wait: 'tanki' };
}

export function limitOf(han, fu, yakuman = 0) {
  if (yakuman) return { base: 8000 * yakuman, name: yakuman > 1 ? `${yakuman}× Yakuman` : 'Yakuman' };
  if (han >= 13) return { base: 8000, name: 'Counted Yakuman' };
  if (han >= 11) return { base: 6000, name: 'Sanbaiman' };
  if (han >= 8) return { base: 4000, name: 'Baiman' };
  if (han >= 6) return { base: 3000, name: 'Haneman' };
  if (han >= 5) return { base: 2000, name: 'Mangan' };
  let base = fu * Math.pow(2, han + 2);
  if (base >= 2000 || (han === 4 && fu >= 30) || (han === 3 && fu >= 60)) return { base: 2000, name: 'Mangan' };
  return { base, name: '' };
}
const up = x => Math.ceil(x / 100) * 100;
export function payments(base, dealer) {
  return dealer
    ? { ron: up(base * 6), tsumoEach: up(base * 2) }
    : { ron: up(base * 4), tsumoDealer: up(base * 2), tsumoOther: up(base) };
}

/**
 * o = { hand: types incl. winning tile (concealed only), melds: [{kind:'chi'|'pon', tiles:[types]}],
 *       win, tsumo, riichi, ippatsu, seatWind, roundWind, haitei, dora:[types], ura:[types], aka, dealer }
 * Returns null when the hand isn't complete or has no yaku.
 */
export function scoreHand(o) {
  o = Object.assign({ melds: [], dora: [], ura: [], aka: 0, seatWind: 27, roundWind: 27 }, o);
  const c = counts(o.hand);
  const tiles = [...o.hand, ...o.melds.flatMap(m => m.tiles)];
  const closed = o.melds.length === 0;
  const cands = [];
  if (closed && o.hand.length === 14 && shantenKokushi(c) === -1) cands.push({ yaku: [{ name: 'Thirteen Orphans', han: 13 }], yakuman: 1, fu: 0, wait: 'tanki' });
  if (closed && o.hand.length === 14 && shantenChiitoi(c) === -1) cands.push(evalChiitoi(o, tiles));
  for (const d of decompose(c)) for (const pl of placements(d, o.win)) cands.push(evalStandard(d, pl, o, tiles));
  let best = null;
  for (const r of cands) {
    if (!r.yaku.length) continue;
    let han = r.yaku.reduce((s, y) => s + y.han, 0);
    const extra = [];
    if (!r.yakuman) {
      let doraN = 0; for (const d of o.dora) doraN += tiles.filter(t => t === d).length;
      let uraN = 0; for (const d of o.ura) uraN += tiles.filter(t => t === d).length;
      if (doraN) extra.push({ name: 'Dora', han: doraN });
      if (uraN) extra.push({ name: 'Ura Dora', han: uraN });
      if (o.aka) extra.push({ name: 'Red Five', han: o.aka });
      han += doraN + uraN + o.aka;
    }
    const lim = limitOf(han, r.fu, r.yakuman || 0);
    const pay = payments(lim.base, o.dealer);
    const score = o.tsumo ? (o.dealer ? pay.tsumoEach * 3 : pay.tsumoDealer + pay.tsumoOther * 2) : pay.ron;
    const res = { yaku: r.yaku, extra, han, fu: r.fu, yakuman: r.yakuman || 0, limit: lim.name, base: lim.base, pay, total: score, wait: r.wait };
    if (!best || res.total > best.total || (res.total === best.total && res.han > best.han)) best = res;
  }
  return best;
}

// ---------- random hand helpers (for trainers) ----------
export function shuffle(a, rnd = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function wallTypes() {
  const w = [];
  for (let t = 0; t < 34; t++) for (let k = 0; k < 4; k++) w.push(t);
  return w;
}
// Random closed tenpai hand (13 tiles) built from sets; mostly suited.
export function randomTenpai(rnd = Math.random) {
  for (let tries = 0; tries < 200; tries++) {
    const c = new Array(34).fill(0);
    const suits = rnd() < 0.5 ? [Math.floor(rnd() * 3)] : [0, 1, 2];
    const pickSuit = () => suits[Math.floor(rnd() * suits.length)];
    let ok = true;
    for (let k = 0; k < 4 && ok; k++) {
      const s = pickSuit();
      if (rnd() < 0.72) { const n = Math.floor(rnd() * 7); for (let j = 0; j < 3; j++) c[s * 9 + n + j]++; }
      else { const t = rnd() < 0.15 ? 27 + Math.floor(rnd() * 7) : s * 9 + Math.floor(rnd() * 9); c[t] += 3; }
    }
    const pt = pickSuit() * 9 + Math.floor(rnd() * 9);
    c[pt] += 2;
    if (c.some(x => x > 4)) continue;
    const tiles = [];
    c.forEach((n, t) => { for (let j = 0; j < n; j++) tiles.push(t); });
    tiles.splice(Math.floor(rnd() * tiles.length), 1);
    const cc = counts(tiles);
    const w = waits(cc);
    if (w.length && ok) return tiles.sort((a, b) => a - b);
  }
  return [0, 1, 2, 9, 10, 11, 18, 19, 20, 27, 27, 3, 4];
}
// Random 14-tile hand at given max shanten.
export function randomHand(maxShanten = 2, minShanten = 1, rnd = Math.random) {
  for (let tries = 0; tries < 500; tries++) {
    const w = shuffle(wallTypes(), rnd).slice(0, 14).sort((a, b) => a - b);
    const s = shanten(counts(w));
    if (s <= maxShanten && s >= minShanten) return w;
  }
  return shuffle(wallTypes(), rnd).slice(0, 14).sort((a, b) => a - b);
}
