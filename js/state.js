// Progress, like the iOS AppState: saved in localStorage, one object.
import { unitsFor, lessonsFor } from './lessons.js';
import { START_RATING, VENUES, venueNamed, isOpen, bestVenue, ratingChange } from './venues.js';
import { CLASSIC, GIFT, EARNED_SETS } from './tilesets.js';
import { wearTileSet } from './tiles.js';

const KEY = 'mj.progress.v2';
const OLD_KEY = 'mj.progress.v1';

const fresh = () => ({
  onboarded: false,
  experience: 0,            // 0 new, 1 knows basics, 2 plays already
  variant: 'american',
  dailyGoal: 20,            // XP per day
  stars: {},
  xp: 0,
  xpByDay: {},
  streak: 0,
  longestStreak: 0,
  lastDay: null,
  lessonsCompleted: 0,
  perfectLessons: 0,
  handsPlayed: 0,
  handsWon: 0,
  bestHand: 0,
  trainerSolved: 0,
  remindersOn: false,
  motivations: [],
  heardFrom: null,
  reminderHour: 19,
  reviewAsked: false,
  unlockAll: false,
  tab: 'learn',
  rating: START_RATING,     // parlor points
  venueID: null,            // the parlor picked on the Play tab
  dailyDone: [],            // days the daily hand was played (last 60)
  tileSets: [],             // owned sets besides Classic Jade
  tileGift: false,          // welcome gift opened
  tourPending: null,        // true after onboarding, false once the tour is done
  cardRecall: {},           // card line id -> 0...3
  wardrobe: [], pipHat: null, pipNeck: null,   // "none" = taken off on purpose
  xmasGifts: [],            // "2026:2026-12-27" for each gift opened
});

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign(fresh(), JSON.parse(raw));
    // Carry over progress from the first (Riichi-only) web version.
    const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
    if (old) {
      const p = fresh();
      p.stars = old.done || {}; p.xp = old.xp || 0; p.streak = old.streak || 0; p.longestStreak = old.streak || 0;
      p.lastDay = old.lastDay || null; p.unlockAll = !!old.unlockAll; p.variant = 'riichi';
      p.lessonsCompleted = Object.keys(p.stars).length;
      if (old.labels === false) localStorage.setItem('mj.labels', '0');
      return p;
    }
  } catch (e) { /* corrupted storage: start over */ }
  return fresh();
}

export const P = load();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* storage full or blocked */ } };

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const yesterdayKey = () => dayKey(new Date(Date.now() - 864e5));

/** A streak breaks if you miss a whole day. */
export function rollStreak() {
  if (!P.lastDay) return;
  if (P.lastDay !== dayKey() && P.lastDay !== yesterdayKey() && P.streak !== 0) { P.streak = 0; save(); }
}

export const todayXP = () => P.xpByDay[dayKey()] || 0;
export const goalProgress = () => Math.min(1, todayXP() / Math.max(1, P.dailyGoal));
export const practicedToday = () => P.lastDay === dayKey();

// ---------- lessons ----------
export const units = () => unitsFor(P.variant);
export const lessons = () => lessonsFor(P.variant);
export const stars = id => P.stars[id] || 0;
export const isDone = id => stars(id) > 0;

/** Experienced players start further along the path. */
export function startIndex() {
  const skip = Math.min(P.experience, 2);
  return units().slice(0, skip).reduce((a, u) => a + u.lessons.length, 0);
}
export function isUnlocked(i) {
  if (P.unlockAll || i <= startIndex()) return true;
  const all = lessons();
  return isDone(all[i - 1].id);
}
export function currentIndex() {
  const all = lessons();
  for (let i = 0; i < all.length; i++) if (isUnlocked(i) && !isDone(all[i].id)) return i;
  return all.length - 1;
}

/** Records XP for today and extends the streak. Returns what changed, for celebration screens. */
export function award(xp) {
  const today = dayKey();
  const wasGoalHit = todayXP() >= P.dailyGoal;
  const extended = P.lastDay !== today;
  if (extended) {
    P.streak = P.lastDay === yesterdayKey() ? P.streak + 1 : 1;
    P.longestStreak = Math.max(P.longestStreak, P.streak);
    P.lastDay = today;
  }
  P.xp += xp;
  P.xpByDay[today] = (P.xpByDay[today] || 0) + xp;
  const keys = Object.keys(P.xpByDay).sort();
  if (keys.length > 60) keys.slice(0, keys.length - 60).forEach(k => delete P.xpByDay[k]);
  save();
  return { xp, streakExtended: extended, newStreak: P.streak, goalHit: !wasGoalHit && todayXP() >= P.dailyGoal };
}

export function completeLesson(id, s, xp) {
  P.stars[id] = Math.max(P.stars[id] || 0, s);
  P.lessonsCompleted += 1;
  if (s === 3) P.perfectLessons += 1;
  return award(xp);
}

export function recordHand(won, points) {
  P.handsPlayed += 1;
  if (won) { P.handsWon += 1; P.bestHand = Math.max(P.bestHand, points); }
  save();
}

export function resetProgress() {
  // Clothes and tile sets are keepsakes, not progress.
  const keep = {
    onboarded: P.onboarded, variant: P.variant, dailyGoal: P.dailyGoal, reminderHour: P.reminderHour, experience: P.experience, tourPending: P.tourPending,
    wardrobe: P.wardrobe, pipHat: P.pipHat, pipNeck: P.pipNeck, xmasGifts: P.xmasGifts, tileSets: P.tileSets, tileGift: P.tileGift,
  };
  Object.keys(P).forEach(k => delete P[k]);
  Object.assign(P, fresh(), keep);
  save();
}

export function restartOnboarding() {
  Object.keys(P).forEach(k => delete P[k]);
  Object.assign(P, fresh());
  save();
}

/** Last 7 days of XP, oldest first, for the profile chart. */
export function weekXP() {
  const out = [];
  for (let back = 6; back >= 0; back--) {
    const d = new Date(Date.now() - back * 864e5);
    out.push({ label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), xp: P.xpByDay[dayKey(d)] || 0, isToday: back === 0 });
  }
  return out;
}

export const hourLabel = hr => new Date(2000, 0, 1, hr).toLocaleTimeString(undefined, { hour: 'numeric' });

// ---------- tile sets ----------
export const ownedSets = () => new Set([CLASSIC, ...P.tileSets]);
export function equipSet(id) { if (ownedSets().has(id)) wearTileSet(id); }
export function ownSet(id) { if (!P.tileSets.includes(id)) P.tileSets.push(id); }
/** Opens the welcome gift: Sakura is yours and goes straight on. */
export function claimTileGift() { ownSet(GIFT); P.tileGift = true; save(); equipSet(GIFT); }
/** Adds every set your parlor points have reached. Returns the ones that are new. */
export function unlockEarnedSets() {
  const owned = ownedSets(), news = EARNED_SETS.filter(s => s.unlock <= P.rating && !owned.has(s.id));
  if (news.length) { news.forEach(s => ownSet(s.id)); save(); }
  return news;
}

// ---------- parlors ----------
export function selectedVenue() {
  const v = venueNamed(P.venueID);
  return v && isOpen(v, P.rating) ? v : bestVenue(P.rating);
}
/** Applies a finished game to your points. Returns the change and any parlor it unlocked. */
export function applyRating({ won, wallGame, venue, full }) {
  const before = P.rating, after = Math.max(START_RATING, before + ratingChange({ won, wallGame, venue, full }));
  P.rating = after; save();
  return { delta: after - before, unlocked: [...VENUES].reverse().find(v => v.minRating > before && v.minRating <= after) || null };
}

// ---------- daily hand ----------
const dayBack = k => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - k); return d; };
export const dailyDoneToday = () => P.dailyDone.includes(dayKey());
export function markDailyDone() {
  if (dailyDoneToday()) return;
  P.dailyDone = [...P.dailyDone, dayKey()].slice(-60); save();
}
/** Days in a row with the daily hand played (today counts once it's done). */
export function dailyStreak() {
  const done = new Set(P.dailyDone);
  let k = done.has(dayKey()) ? 0 : 1, len = 0;
  while (done.has(dayKey(dayBack(k)))) { len++; k++; }
  return len;
}
/** This week, Monday first. */
export function dailyWeek() {
  const today = (new Date().getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const d = dayBack(today - i);
    return { label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), done: P.dailyDone.includes(dayKey(d)), isToday: i === today, future: i > today };
  });
}

// ---------- card recall ----------
export const LEARNED = 2, RECALL_MAX = 3;
export const cardScore = hd => P.cardRecall[hd.id] || 0;
export const cardLearned = hands => hands.filter(x => cardScore(x) >= LEARNED).length;
export function recordRecall(hd, ok) {
  const v = cardScore(hd);
  P.cardRecall[hd.id] = ok ? Math.min(RECALL_MAX, v + 1) : Math.max(0, v - 1);
  save();
}
