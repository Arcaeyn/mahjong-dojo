// "You've won a free month" page (/gift/, at mahjongdojo.app/gift). Same signup as the launch list page, but the
// sheet script marks these signups Reward = YES straight away (no friends needed).
// After claiming, people go to the invite page, which shows their free month as claimed.
import { tileSVG } from '../js/tiles.js';
import { mascotSVG } from '../js/mascot.js';
import { logVisit } from './ab.js';
import { ENDPOINT, STORE_KEY } from './config.js';

const $ = id => document.getElementById(id);

// ---------- artwork ----------
const tile = t => { const d = document.createElement('div'); d.className = 't'; d.innerHTML = tileSVG(t, false, false, true); return d; };
[[35, -2], [34, -1], [32, 0], [13, 1], [33, 2]].forEach(([t, k], i) => {
  const el = tile(t);
  el.style.setProperty('--k', k); el.style.setProperty('--a', Math.abs(k)); el.style.setProperty('--i', i);
  $('fan').append(el);
});
$('pip').innerHTML = mascotSVG('cheer', 120, { hat: true });
$('ic1').innerHTML = tileSVG(9, false, false, true);
$('ic2').innerHTML = tileSVG(35, false, false, true);
$('ic3').innerHTML = tileSVG(34, false, false, true);
[[6, 12, -18, 31], [88, 6, 14, 13], [2, 52, 10, 22], [92, 46, -12, 33], [10, 88, 16, 4], [84, 90, -20, 27]].forEach(([x, y, r, t]) => {
  const el = tile(t);
  el.style.cssText = `left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${r}deg)`;
  $('scatter').append(el);
});

// One burst of confetti when the page opens.
const COLORS = ['#FFE38A', '#F5B100', '#fff', '#E5484D', '#D7F5EA'];
for (let i = 0; i < 70; i++) {
  const c = document.createElement('i');
  c.style.cssText = `left:${Math.random() * 100}%;background:${COLORS[i % COLORS.length]};` +
    `animation-delay:${(Math.random() * 0.8).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.6).toFixed(2)}s;` +
    `--x:${Math.round(Math.random() * 160 - 80)}px;--r:${Math.round(Math.random() * 720 - 360)}deg`;
  $('confetti').append(c);
}
setTimeout(() => $('confetti').remove(), 5000);

// ---------- signup ----------
const params = new URLSearchParams(location.search);
const source = (params.get('ref') || params.get('utm_source') || 'gift').slice(0, 80);
// Resolved from this script's folder, so it works from /gift/ too.
const toInvitePage = () => location.assign(new URL('invite.html', import.meta.url));

// Already claimed on this device: go straight to the invite page, which shows the claimed gift.
let saved = null;
try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { /* ignore */ }
if (saved && saved.code && saved.unlocked) toInvitePage();
if (!saved) logVisit('gift', source);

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
  if (!ENDPOINT) { fail("Claiming isn't open yet. Please check back in a few minutes."); return; }
  const btn = $('submit');
  btn.disabled = true; btn.textContent = 'Claiming your gift…';
  try {
    // text/plain keeps this a "simple" request, which Apps Script accepts without a CORS preflight.
    const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ email, name: f.name.value.trim(), phone, website: f.website.value, source, gift: true, variant: 'gift' }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'failed');
    try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch { /* ignore */ }
    btn.textContent = 'Claimed! 🎉';
    setTimeout(toInvitePage, 600);
  } catch (err) {
    fail(err.message === 'bad_email' ? 'Please enter a valid email address.' : 'Something went wrong. Please try again.');
    btn.disabled = false; btn.textContent = 'Claim my free month 🎁';
  }
});

// ---------- sticky "Claim my gift" button (phones) ----------
const cta = $('sticky-cta');
new IntersectionObserver(([e]) => cta.classList.toggle('hidden', e.isIntersecting)).observe($('form'));
cta.addEventListener('click', e => {
  e.preventDefault();
  const emailInput = $('form').email;
  emailInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => emailInput.focus({ preventScroll: true }), 400);
});
