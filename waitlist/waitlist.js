// Mahjong Dojo launch waitlist. Signups go to a Google Sheet through a Google Apps Script
// web app (see apps-script.gs and README.md in this folder).
import { tileSVG } from '../js/tiles.js';
import { mascotSVG } from '../js/mascot.js';
// Settings (signup URL, launch time, App Store link) live in config.js.
import { logVisit } from './ab.js';
import { ENDPOINT, LAUNCH, APP_STORE_URL, FREE_SPOTS, FRIENDS_NEEDED, STORE_KEY } from './config.js';

const $ = id => document.getElementById(id);

// ---------- artwork ----------
const tile = (t, cls = 't') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = tileSVG(t, false, false, true); return d; };

[[35, -2], [34, -1], [32, 0], [13, 1], [33, 2]].forEach(([t, k], i) => {
  const el = tile(t);
  el.style.setProperty('--k', k); el.style.setProperty('--a', Math.abs(k)); el.style.setProperty('--i', i);
  $('fan').append(el);
});
$('pip').innerHTML = mascotSVG('wave', 120, { hat: true });
$('pip2').innerHTML = mascotSVG('cheer', 110, { hat: true });
$('ic1').innerHTML = tileSVG(9, false, false, true);
$('ic2').innerHTML = tileSVG(35, false, false, true);
$('ic3').innerHTML = tileSVG(34, false, false, true);
[[6, 12, -18, 31], [88, 6, 14, 13], [2, 52, 10, 22], [92, 46, -12, 33], [10, 88, 16, 4], [84, 90, -20, 27]].forEach(([x, y, r, t]) => {
  const el = tile(t);
  el.style.cssText = `left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${r}deg)`;
  $('scatter').append(el);
});

// ---------- gift countdown ----------
// Each visitor gets their own gift window of 10 to 20 minutes, starting the first time they open the page.
// It's saved on this device, so reloading doesn't restart it. When it runs out, the gift closes on this page.
const GIFT_KEY = 'mj.gift';
const GIFT_MIN_MS = 10 * 60e3, GIFT_MAX_MS = 20 * 60e3;
let giftEnds = 0;
try { giftEnds = Number(localStorage.getItem(GIFT_KEY)) || 0; } catch { /* ignore */ }
if (!giftEnds) {
  giftEnds = Date.now() + GIFT_MIN_MS + Math.floor(Math.random() * (GIFT_MAX_MS - GIFT_MIN_MS + 1));
  try { localStorage.setItem(GIFT_KEY, String(giftEnds)); } catch { /* ignore */ }
}

const dayName = LAUNCH.toLocaleDateString(undefined, { weekday: 'long' });
const launched = () => Date.now() >= LAUNCH;
$('kicker').textContent = launched() ? 'Out now' : `On the App Store ${dayName}`;
if (launched() && APP_STORE_URL) {
  $('store-link').href = APP_STORE_URL;
  $('store-link').classList.remove('hidden');
}

const pad = n => String(n).padStart(2, '0');
const last = {};
function setNum(id, v) {
  if (last[id] === v) return;
  last[id] = v;
  const b = $(id);
  b.textContent = v;
  const tileEl = b.parentElement;
  tileEl.classList.remove('tick'); void tileEl.offsetWidth; tileEl.classList.add('tick');
}
function tick() {
  const ms = giftEnds - Date.now();
  if (ms <= 0) {
    $('cd-row').classList.add('hidden');
    $('cd-box').classList.remove('hurry');
    $('cd-label').textContent = 'Your gift window has closed';
    $('offer-title').textContent = 'This gift has expired.';
    $('offer-sub').textContent = "You can still join the launch list. We'll tell you the moment it drops.";
    return;
  }
  const s = Math.ceil(ms / 1000);
  // Last 5 minutes: the timer turns red and pulses.
  $('cd-box').classList.toggle('hurry', ms <= 5 * 60e3);
  setNum('cd-m', pad(Math.floor(s / 60)));
  setNum('cd-s', pad(s % 60));
  setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
}
tick();

// ---------- screenshots ----------
const shots = $('shots');
const dots = [...$('shots-dots').children];
// Start on the second screenshot, so there's one peeking in on each side.
function centerShot(i) {
  const img = shots.children[i];
  shots.scrollLeft = img.offsetLeft - (shots.clientWidth - img.offsetWidth) / 2;
  dots.forEach((d, j) => d.classList.toggle('on', j === i));
}
requestAnimationFrame(() => centerShot(1));
shots.addEventListener('scroll', () => {
  const i = Math.round(shots.scrollLeft / (shots.scrollWidth / dots.length));
  dots.forEach((d, j) => d.classList.toggle('on', j === i));
}, { passive: true });

// ---------- free spots ----------
function showSpots(count) {
  if (typeof count !== 'number' || count < 0) return;
  const left = Math.max(0, FREE_SPOTS - count);
  $('spots').classList.remove('hidden');
  requestAnimationFrame(() => { $('spots-fill').style.width = `${Math.min(100, (count / FREE_SPOTS) * 100)}%`; });
  $('spots-text').innerHTML = left > 0
    ? `<b>${Math.min(count, FREE_SPOTS)}</b> of ${FREE_SPOTS} free spots claimed`
    : `All ${FREE_SPOTS} free spots have been claimed. Join to hear the moment it drops.`;
  if (left <= 0) {
    $('offer-title').textContent = `All ${FREE_SPOTS} free spots have been claimed.`;
    $('offer-sub').textContent = "You can still join the launch list. We'll tell you the moment it drops.";
  }
}
if (ENDPOINT) {
  fetch(ENDPOINT).then(r => r.json()).then(d => d && d.ok && showSpots(d.count)).catch(() => {});
}

// ---------- signup ----------
const params = new URLSearchParams(location.search);
// ?i=CODE means a friend sent their invite link.
const invite = (params.get('i') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const source = (params.get('ref') || params.get('utm_source') || (invite ? 'invite' : '') || (document.referrer ? new URL(document.referrer).hostname : '') || 'direct').slice(0, 80);
if (invite) {
  $('kicker').textContent = 'A friend invited you!';
  $('signup-note').textContent = 'Your friend sent you here. Sign up to save your spot.';
  $('signup-note').classList.remove('hidden');
}
const toInvitePage = () => location.assign('invite.html');

function showDone({ position, already }) {
  $('form').classList.add('hidden');
  $('done').classList.remove('hidden');
  if (already) $('done-title').textContent = "You're already on the list!";
  const pos = position ? `<b>#${position}</b>` : '';
  $('done-text').innerHTML = `You're ${pos || 'in'}${pos ? ' on the list' : ''}. We'll email you the moment Mahjong Dojo drops.`;
}

let signedUp = false;
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  signedUp = !!(saved && (saved.code || saved.position));
  if (saved && saved.code) toInvitePage();
  else if (saved && saved.position) showDone({ position: saved.position, already: true });
} catch { /* ignore */ }
// A/B test: count this visit for the "new" page (people who already signed up aren't counted).
if (!signedUp) logVisit('new', source);

function fail(msg) {
  $('err').textContent = msg;
  $('err').classList.remove('hidden');
}

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  $('err').classList.add('hidden');
  const f = e.target;
  const email = f.email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fail('Please enter a valid email address.'); f.email.focus(); return; }
  const phone = f.phone.value.trim();
  const digits = phone.replace(/\D/g, '');
  if (phone && (digits.length < 7 || digits.length > 15)) { fail('Please check your phone number, or leave it blank.'); f.phone.focus(); return; }
  if (!ENDPOINT) { fail("Signups aren't open yet. Please check back in a few minutes."); return; }
  const btn = $('submit');
  btn.disabled = true; btn.textContent = 'Saving your spot…';
  try {
    // text/plain keeps this a "simple" request, which Apps Script accepts without a CORS preflight.
    const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ email, name: f.name.value.trim(), phone, website: f.website.value, source, invite, variant: 'new' }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'failed');
    try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch { /* ignore */ }
    // Step 2: invite a friend to unlock the free months.
    if (d.code) { btn.textContent = 'Saved! One more step…'; setTimeout(toInvitePage, 500); return; }
    showDone(d);
    if (typeof d.count === 'number') showSpots(d.count);
  } catch (err) {
    fail(err.message === 'bad_email' ? 'Please enter a valid email address.' : 'Something went wrong. Please try again.');
    btn.disabled = false; btn.textContent = 'Claim my free month';
  }
});

$('share').addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  const text = `Mahjong Dojo drops Tuesday. The first ${FREE_SPOTS} people get a free month.`;
  if (navigator.share) { try { await navigator.share({ title: 'Mahjong Dojo', text, url }); } catch { /* cancelled */ } return; }
  try { await navigator.clipboard.writeText(url); $('share').textContent = 'Link copied!'; } catch { prompt('Copy this link:', url); }
});

// ---------- sticky "Claim my gift" button (phones) ----------
// Shows while the signup form is off screen, and jumps back to the email field.
const cta = $('sticky-cta');
let formOnScreen = true;
const updateCta = () => cta.classList.toggle('hidden', formOnScreen || $('form').classList.contains('hidden'));
new IntersectionObserver(([e]) => { formOnScreen = e.isIntersecting; updateCta(); }).observe($('form'));
cta.addEventListener('click', e => {
  e.preventDefault();
  const email = $('form').email;
  email.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => email.focus({ preventScroll: true }), 400);
});

