// Step 2 of the launch list: get 3 friends to sign up to unlock the free month.
// The signup and invite code come from localStorage (saved by waitlist.js).
import { tileSVG } from '../js/tiles.js';
import { mascotSVG } from '../js/mascot.js';
import { ENDPOINT, LAUNCH, STORE_KEY, FREE_SPOTS, FOUNDER_SPOTS, FRIENDS_NEEDED } from './config.js';

const $ = id => document.getElementById(id);

// ---------- artwork ----------
$('pip').innerHTML = mascotSVG('cheer', 110);
[[6, 12, -18, 31], [88, 6, 14, 13], [2, 52, 10, 22], [92, 46, -12, 33], [10, 88, 16, 4], [84, 90, -20, 27]].forEach(([x, y, r, t]) => {
  const el = document.createElement('div');
  el.className = 't';
  el.innerHTML = tileSVG(t, false, false, true);
  el.style.cssText = `left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${r}deg)`;
  $('scatter').append(el);
});

// ---------- countdown line ----------
function tick() {
  const s = Math.floor((LAUNCH - Date.now()) / 1000);
  if (s <= 0) { $('cd-mini').textContent = 'Mahjong Dojo is launching today!'; return; }
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  $('cd-mini').innerHTML = `Dropping in <b>${d}d ${h}h ${m}m</b>`;
  setTimeout(tick, 30000);
}
tick();

// ---------- who is this ----------
let me = null;
let wasUnlocked = null;
try { me = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { /* ignore */ }
if (!me || !me.code) {
  $('main').classList.add('hidden');
  $('nosignup').classList.remove('hidden');
  $('kicker').textContent = 'Almost there';
  $('title').innerHTML = 'Invite friends,<br><span>get a free month.</span>';
  $('lede').textContent = 'Join the launch list first to get your own invite link.';
} else {
  setup();
}

function setup() {
  const link = new URL(`./?i=${encodeURIComponent(me.code)}`, location.href).href;
  const msg = "I just saved my spot for Mahjong Dojo, an app that teaches you mahjong in 5 minutes a day. It drops Tuesday and the first 500 people get a free month. Sign up with my link:";
  $('link').value = link;
  $('sms').href = `sms:?&body=${encodeURIComponent(`${msg} ${link}`)}`;
  $('wa').href = `https://wa.me/?text=${encodeURIComponent(`${msg} ${link}`)}`;
  $('mail').href = `mailto:?subject=${encodeURIComponent('Learn mahjong with me')}&body=${encodeURIComponent(`${msg}\n\n${link}`)}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); }
    catch { $('link').select(); document.execCommand('copy'); }
    $('copy').textContent = 'Copied!';
    setTimeout(() => { $('copy').textContent = 'Copy'; }, 1800);
  };
  $('copy').addEventListener('click', copy);
  $('link').addEventListener('focus', () => $('link').select());
  $('share').addEventListener('click', async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Mahjong Dojo', text: msg, url: link }); } catch { /* cancelled */ } return; }
    await copy();
    $('share').textContent = 'Link copied!';
  });

  render(me);
  check();
  // Keep checking while the page is open, so the reward unlocks live.
  const live = () => !me.unlocked || me.mustConfirm;
  setInterval(() => { if (!document.hidden && live()) check(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && live()) check(); });
  $('refresh').addEventListener('click', e => { e.preventDefault(); check(true); });
  $('resend').addEventListener('click', async () => {
    const b = $('resend');
    b.disabled = true; b.textContent = 'Sending…';
    try {
      const d = await (await fetch(`${ENDPOINT}?resend=${encodeURIComponent(me.code)}`)).json();
      b.textContent = d.resent === true ? 'Sent! Check your inbox and spam folder.' : d.resent === 'wait' ? 'Just sent. Give it a minute.' : 'Try again in a bit.';
      if (d.mustConfirm === false) { me.mustConfirm = false; render(me); }
    } catch { b.textContent = 'Try again in a bit.'; }
    setTimeout(() => { b.disabled = false; b.textContent = "Didn't get it? Send again"; }, 60000);
  });
}

async function check(manual) {
  if (!ENDPOINT) return;
  if (manual) $('refresh').textContent = 'Checking…';
  try {
    const r = await fetch(`${ENDPOINT}?code=${encodeURIComponent(me.code)}`);
    const d = await r.json();
    if (d && d.ok && d.code) {
      me = { ...me, position: d.position, friends: d.friends, waiting: d.waiting, needed: d.needed, tier: d.tier, months: d.months, freeSpot: d.freeSpot, unlocked: d.unlocked, mustConfirm: d.mustConfirm };
      try { localStorage.setItem(STORE_KEY, JSON.stringify(me)); } catch { /* ignore */ }
      render(me);
    }
  } catch { /* offline: keep what we have */ }
  if (manual) $('refresh').textContent = 'Check now';
}

// Which reward this person is in line for.
function tierOf(s) {
  if (s.tier) return s.tier;
  const p = s.position || 0;
  return p && p <= FOUNDER_SPOTS ? 'founder' : p && p <= FREE_SPOTS ? 'promo' : 'none';
}

function render(s) {
  const tier = tierOf(s);
  const needed = tier === 'promo' ? (s.needed || FRIENDS_NEEDED) : 0;
  const friends = Math.min(s.friends || 0, 99);
  const unlocked = tier === 'founder' || (tier === 'promo' && !!s.unlocked);
  const fr = n => `friend${n === 1 ? '' : 's'}`;
  const pos = s.position ? `You're #${s.position}` : "You're on the list";

  // friend seats: one per friend needed, filled with a tile as each one joins
  $('friends').classList.toggle('hidden', tier !== 'promo');
  $('slots').innerHTML = Array.from({ length: Math.max(needed, Math.min(friends, 5)) }, (_, i) =>
    i < friends ? `<div class="slot on">${tileSVG(35, false, false, true)}</div>` : '<div class="slot">?</div>').join('');
  $('friends-text').innerHTML = `<b>${Math.min(friends, needed)} of ${needed}</b> ${fr(needed)} confirmed` +
    (friends > needed ? ` · ${friends} total` : '');
  const waiting = s.waiting || 0;
  $('waiting').classList.toggle('hidden', !waiting || unlocked);
  $('waiting').textContent = `${waiting} more signed up but ${waiting === 1 ? "hasn't" : "haven't"} confirmed their email yet. Remind them to tap the link we sent!`;
  $('confirm').classList.toggle('hidden', !s.mustConfirm);

  $('must').classList.toggle('hidden', !(tier === 'promo' && !unlocked));
  $('reward').classList.toggle('on', unlocked);
  $('check').classList.toggle('hidden', tier !== 'promo' || unlocked);
  $('steps').classList.toggle('hidden', tier !== 'promo');

  if (tier === 'founder') {
    $('reward-ic').textContent = '🎁';
    $('reward-title').textContent = '3 months of Dojo Pro: yours!';
    $('reward-sub').textContent = `You're one of the first ${FOUNDER_SPOTS}. We'll email your code on launch day.`;
    $('kicker').textContent = pos;
    $('title').innerHTML = `You're in the<br><span>first ${FOUNDER_SPOTS}!</span>`;
    $('lede').textContent = 'Your 3 free months are locked in. Send your link so your friends can learn with you.';
  } else if (tier === 'none') {
    $('reward-ic').textContent = '💌';
    $('reward-title').textContent = `All ${FREE_SPOTS} free spots have been claimed`;
    $('reward-sub').textContent = "You're on the launch list. We'll email you the moment it drops.";
    $('kicker').textContent = pos;
    $('title').innerHTML = "You're on<br><span>the list!</span>";
    $('lede').textContent = 'Share your link so your friends hear about Mahjong Dojo first.';
  } else if (unlocked) {
    $('reward-ic').textContent = '🎁';
    $('reward-title').textContent = 'Your free month: claimed!';
    $('reward-sub').textContent = `Your ${needed} ${fr(needed)} confirmed. We'll email your code on launch day.`;
    $('kicker').textContent = 'Gift claimed';
    $('title').innerHTML = 'You did it!<br><span>Your free month is yours.</span>';
    $('lede').textContent = 'Keep sharing. Your friends can claim their free month the same way.';
  } else {
    const left = Math.max(1, needed - friends);
    $('reward-ic').textContent = '🔒';
    $('reward-title').textContent = '1 free month of Dojo Pro';
    $('reward-sub').textContent = friends ? `On hold: ${left} more ${fr(left)} to go` : `On hold: needs ${needed} ${fr(needed)} to sign up`;
    $('kicker').textContent = `${pos} · Step 2 of 2`;
    $('title').innerHTML = friends ? `${left} more ${fr(left)} to<br><span>claim your free month.</span>` : 'One more step to<br><span>claim your free month.</span>';
    $('lede').textContent = `Your spot is saved. Now get ${needed} ${fr(needed)} to sign up with your link and confirm their email, and your free month unlocks.`;
  }
  if (wasUnlocked === false && unlocked) {
    $('reward').classList.add('pop');
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
  }
  wasUnlocked = unlocked;
}
