// American Mah Jongg hand evaluation against the practice card (port of AmericanEngine.swift).
// Tile types: 0-26 suits (Crak, Dot, Bam), 27-30 E S W N, 31 Soap, 32 Green, 33 Red, 34 Flower, 35 Joker.
//
// Data shapes:
//   concealed: array of tile types
//   exposure:  { type, tiles: [types, Jokers (35) included] }
//   concrete:  { hand, suits, groups: [{ tiles, jokerable }], naturalOnly: { t: n }, jokerable: { t: n } }

import { PRACTICE_CARD, handTiles, hasSingles } from './card.js';

export const JOKER = 35;
export const FLOWER = 34;

/** A card hand with real suits filled in. */
export function concrete(hand, suits) {
  const groups = [];
  const naturalOnly = {}, jokerable = {};
  for (const g of hand.groups) {
    const tiles = handTiles({ groups: [g] }, suits);
    const jk = tiles.length >= 3 && new Set(tiles).size === 1;
    groups.push({ tiles, jokerable: jk });
    for (const t of tiles) {
      const m = jk ? jokerable : naturalOnly;
      m[t] = (m[t] || 0) + 1;
    }
  }
  const c = { hand, suits, groups, naturalOnly, jokerable };
  prep(c);
  return c;
}

// Hidden fast-path data (non-enumerable so the public shape stays as documented).
function prep(c) {
  const nat = Object.entries(c.naturalOnly).map(([t, n]) => [+t, n]);
  const jok = new Int8Array(36);
  for (const [t, n] of Object.entries(c.jokerable)) jok[+t] = n;
  const jokTypes = Object.keys(c.jokerable).map(Number);
  // jokerable groups for exposure matching: [{ type, size }]
  const jg = c.groups.map(g => g.jokerable ? { type: g.tiles[0], size: g.tiles.length } : null);
  Object.defineProperty(c, '_f', { value: { nat, jok, jokTypes, jg }, enumerable: false });
}

/** Every card hand with every distinct suit assignment. */
export const concretes = (() => {
  const out = [];
  const seen = new Set();
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const hd of PRACTICE_CARD) {
    for (const p of perms) {
      const c = concrete(hd, p);
      const key = hd.id + c.groups.map(g => g.tiles.join(',')).join('|');
      if (!seen.has(key)) { seen.add(key); out.push(c); }
    }
  }
  return out;
})();

function countsOf(concealed) {
  const have = new Int8Array(36);
  for (const t of concealed) have[t]++;
  return have;
}

/** Map each exposure onto its own unused jokerable group of the same tile and size. Returns per-type usage or null. */
function fitExposures(c, exposures) {
  if (!exposures.length) return null;
  const jg = c._f.jg;
  const used = new Array(jg.length).fill(false);
  const sub = new Int8Array(36);
  for (const e of exposures) {
    const size = e.tiles.length;
    let gi = -1;
    for (let k = 0; k < jg.length; k++) {
      const g = jg[k];
      if (!used[k] && g && g.type === e.type && g.size === size) { gi = k; break; }
    }
    if (gi < 0) return false;
    used[gi] = true;
    sub[e.type] += size;
  }
  return sub;
}

// Core: `have` counts (jokers at index 35), exposures. Returns number or null.
function distCounts(have, exposures, c) {
  if (c.hand.concealed && exposures.length) return null;
  const sub = fitExposures(c, exposures);
  if (sub === false) return null;
  const f = c._f;
  let missNat = 0, missJok = 0;
  // naturals consume real tiles first
  let left = null;
  for (const [t, need] of f.nat) {
    const hv = have[t];
    if (hv < need) missNat += need - hv;
    if (f.jok[t]) { (left || (left = {}))[t] = Math.max(0, hv - need); }
  }
  for (const t of f.jokTypes) {
    const need = f.jok[t] - (sub ? sub[t] : 0);
    if (need <= 0) continue;
    const hv = left && t in left ? left[t] : have[t];
    if (hv < need) missJok += need - hv;
  }
  return missNat + Math.max(0, missJok - have[JOKER]);
}

/** Tiles still needed to complete `target`. null if the exposures can't fit this hand. */
export function distance(concealed, exposures, target) {
  return distCounts(countsOf(concealed), exposures, target);
}

const cmpEval = (a, b) => a.away !== b.away ? a.away - b.away : b.target.hand.value - a.target.hand.value;

function bestCounts(have, exposures, limit) {
  const evals = [];
  for (const c of concretes) {
    const d = distCounts(have, exposures, c);
    if (d != null) evals.push({ target: c, away: d });
  }
  evals.sort(cmpEval);
  const out = [], lines = new Set();
  for (const e of evals) {
    if (lines.has(e.target.hand.id)) continue;
    lines.add(e.target.hand.id);
    out.push(e);
    if (out.length === limit) break;
  }
  return out;
}

/** Best few targets for a hand, closest first (distinct card lines). Each: { target, away }. */
export function best(concealed, exposures, limit = 3) {
  return bestCounts(countsOf(concealed), exposures, limit);
}

function bestDistCounts(have, exposures) {
  let m = 99;
  for (const c of concretes) {
    const d = distCounts(have, exposures, c);
    if (d != null && d < m) { m = d; if (m === 0) break; }
  }
  return m;
}

export function bestDistance(concealed, exposures) {
  return bestDistCounts(countsOf(concealed), exposures);
}

/** A complete Mah Jongg (14 tiles total, zero away from some hand)? Returns the concrete hand or null. */
export function winningHand(concealed, exposures) {
  const total = concealed.length + exposures.reduce((a, e) => a + e.tiles.length, 0);
  if (total !== 14) return null;
  const have = countsOf(concealed);
  return concretes.find(c => distCounts(have, exposures, c) === 0) || null;
}

/** A hand is dead when its exposures fit no (exposed) card hand at all. */
export function isDead(exposures) {
  if (!exposures.length) return false;
  return !concretes.some(c => !c.hand.concealed && fitExposures(c, exposures) !== false);
}

/** Which discard keeps the hand closest to a card hand. Never suggests a Joker. */
export function bestDiscard(concealed, exposures) {
  const have = countsOf(concealed);
  let bt = null, ba = 99, bb = -1;
  const seen = new Set();
  for (const t of concealed) {
    if (t === JOKER || seen.has(t)) continue;
    seen.add(t);
    have[t]--;
    const evals = bestCounts(have, exposures, 4);
    have[t]++;
    const away = evals.length ? evals[0].away : 99;
    const breadth = evals.filter(e => e.away <= away + 1).length;
    if (bt == null || away < ba || (away === ba && breadth > bb)) { bt = t; ba = away; bb = breadth; }
  }
  if (bt == null) bt = concealed.find(t => t !== JOKER) ?? concealed[0];
  return { tile: bt, away: ba };
}

/** Tiles useful for at least one of the closest targets (for passing and defense). */
export function neededTypes(concealed, exposures, targets = 3) {
  const s = new Set();
  for (const e of best(concealed, exposures, targets)) for (const g of e.target.groups) for (const t of g.tiles) s.add(t);
  return s;
}

/** Choose 3 tiles to pass in the Charleston (never Jokers). */
export function chooseCharlestonPass(hand) {
  const need = neededTypes(hand, [], 4);
  const counts = {};
  for (const t of hand) counts[t] = (counts[t] || 0) + 1;
  const cand = hand.map((t, i) => ({ t, i })).filter(x => x.t !== JOKER);
  cand.sort((a, b) => {
    const na = need.has(a.t), nb = need.has(b.t);
    if (na !== nb) return na ? 1 : -1;
    return (counts[a.t] - counts[b.t]) || (a.i - b.i);
  });
  return cand.slice(0, 3).map(x => x.t);
}

/** Point deltas. Value doubles for jokerless hands (except Singles & Pairs). Discarder pays 2x, others 1x; self-draw everyone 2x. */
export function payout({ value, jokerless, singlesAndPairs, selfDrawn, winner, discarder = null }) {
  const v = jokerless && !singlesAndPairs ? value * 2 : value;
  const d = [0, 0, 0, 0];
  for (let p = 0; p < 4; p++) {
    if (p === winner) continue;
    const amt = selfDrawn ? 2 * v : (p === discarder ? 2 * v : v);
    d[p] -= amt; d[winner] += amt;
  }
  return d;
}

export { hasSingles };
