// Step 2 of the launch list: invite a friend to unlock the 3 free months.
// The signup and invite code come from localStorage (saved by waitlist.js).
import { tileSVG } from '../js/tiles.js';
import { mascotSVG } from '../js/mascot.js';
import { ENDPOINT, LAUNCH, STORE_KEY } from './config.js';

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
  $('title').innerHTML = 'Invite friends,<br><span>get 3 months free.</span>';
  $('lede').textContent = 'Join the launch list first to get your own invite link.';
} else {
  setup();
}

function setup() {
  const link = new URL(`./?i=${encodeURIComponent(me.code)}`, location.href).href;
  const msg = "I just saved my spot for Mahjong Dojo, an app that teaches you mahjong in 5 minutes a day. It drops Tuesday and the first 100 people get 3 months free. Join with my link:";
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
  setInterval(() => { if (!document.hidden && !me.unlocked) check(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !me.unlocked) check(); });
  $('refresh').addEventListener('click', e => { e.preventDefault(); check(true); });
}

async function check(manual) {
  if (!ENDPOINT) return;
  if (manual) $('refresh').textContent = 'Checking…';
  try {
    const r = await fetch(`${ENDPOINT}?code=${encodeURIComponent(me.code)}`);
    const d = await r.json();
    if (d && d.ok && d.code) {
      me = { ...me, position: d.position, friends: d.friends, needed: d.needed, freeSpot: d.freeSpot, unlocked: d.unlocked };
      try { localStorage.setItem(STORE_KEY, JSON.stringify(me)); } catch { /* ignore */ }
      render(me);
    }
  } catch { /* offline: keep what we have */ }
  if (manual) $('refresh').textContent = 'Check now';
}

function render(s) {
  const needed = s.needed || 1;
  const friends = Math.min(s.friends || 0, 99);
  const free = s.freeSpot !== undefined ? s.freeSpot : (s.position && s.position <= 100);
  const unlocked = !!s.unlocked;

  // friend slots: one seat per friend needed, filled with a tile once they join
  $('slots').innerHTML = Array.from({ length: Math.max(needed, Math.min(friends, 5)) }, (_, i) =>
    i < friends ? `<div class="slot on">${tileSVG(35, false, false, true)}</div>` : '<div class="slot">?</div>').join('');
  $('friends-text').innerHTML = `<b>${Math.min(friends, needed)} of ${needed}</b> friend${needed > 1 ? 's' : ''} joined` +
    (friends > needed ? ` · ${friends} total` : '');

  $('reward').classList.toggle('on', unlocked);
  if (!free) {
    $('reward-ic').textContent = '💌';
    $('reward-title').textContent = 'All 100 free spots were claimed';
    $('reward-sub').textContent = "You're on the list. Share it so your friends hear first.";
    $('kicker').textContent = s.position ? `You're #${s.position}` : "You're on the list";
    $('title').innerHTML = 'Bring a friend<br><span>to the dojo.</span>';
    $('lede').textContent = "We'll email you the moment Mahjong Dojo drops.";
  } else if (unlocked) {
    $('reward-ic').textContent = '🎁';
    $('reward-title').textContent = '3 months of Dojo Pro: claimed!';
    $('reward-sub').textContent = "Your friend joined. We'll email your code on launch day.";
    $('kicker').textContent = 'Reward unlocked';
    $('title').innerHTML = 'You did it!<br><span>3 months are yours.</span>';
    $('lede').textContent = 'Keep sharing. Your friends can still grab a free spot while they last.';
    $('check').classList.add('hidden');
  } else {
    $('reward-ic').textContent = '🔒';
    $('reward-title').textContent = '3 months of Dojo Pro';
    $('reward-sub').textContent = `Locked: invite ${needed} friend${needed > 1 ? 's' : ''} to claim it`;
    $('kicker').textContent = s.position ? `You're #${s.position} · Step 2 of 2` : 'Step 2 of 2';
  }
  if (wasUnlocked === false && unlocked) {
    $('reward').classList.add('pop');
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
  }
  wasUnlocked = unlocked;
}
