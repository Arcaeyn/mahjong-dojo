// A Pip-guided tour of the app, shown once after the first lesson that follows onboarding. It
// visits every tab in turn and spotlights the real thing on each screen (port of AppTour.swift).
import { h } from './dom.js';
import { sfx, haptic } from './fx.js';
import { mascotEl, speechBubble } from './mascot.js';

const steps = (xmas, am) => [
  ['path', 'learn', 'wave', 'This is your path. Tap the lesson in the spotlight to start it. Each one takes about 3 minutes.'],
  ['stats', 'learn', 'happy', 'Your streak, XP and daily goal live up here. Practice every day to keep the flame lit!'],
  ['bubbles', 'learn', 'cheer', xmas ? "Today's hand and my holiday gifts are up here. Practice to unwrap a new outfit for me!" : "Today's hand is up here. Play it for bonus XP."],
  ['tab-learn', 'learn', 'happy', 'This big button always brings you back to your lessons.'],
  ['dailyCard', 'practice', 'happy', 'Practice starts with Daily Hands: one new deal a day, the same tiles for everyone.'],
  ['drills', 'practice', 'think', am ? "Drills train one skill at a time. Learning the card is the big one, so it's right here." : 'Drills train one skill at a time: discards, waits, shapes and more.'],
  [am ? 'cardStart' : 'tab-guide', 'guide', 'happy', am ? 'The Guide teaches the card, one section at a time. Tap play whenever you have a minute.' : 'The Guide has the basics and every yaku, whenever you need to look something up.'],
  ['arena', 'play', 'cheer', 'Play real games against friendly bots. Everyone starts in the Garage.'],
  ['road', 'play', 'happy', 'Wins earn points. Get enough and fancier parlors unlock, all the way to the Grand Ballroom. Tap here to see the path.'],
  ['tab-profile', 'profile', 'cheer', "Your belt, stats and settings are in Profile. That's everything. Have fun!"],
];

/** host: the home screen. showTab(tab) switches tabs. Resolves when the tour is done or skipped. */
export function runTour(host, { xmas, american, showTab }) {
  return new Promise(done => {
    const list = steps(xmas, american);
    const ov = h('div', 'tour'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'App tour');
    ov.innerHTML = '<svg class="tour-dim" aria-hidden="true"><path fill-rule="evenodd"/></svg><i class="tour-ring"></i>';
    const card = h('div', 'tour-card');
    ov.append(card); host.append(ov);
    ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
    let i = 0, timer = 0;
    const dim = ov.querySelector('path'), ring = ov.querySelector('.tour-ring');
    const place = () => {
      const box = ov.getBoundingClientRect(), W = box.width, H = box.height;
      const el = host.querySelector(`[data-tour="${list[i][0]}"]`);
      let r = null;
      if (el) {
        const b = el.getBoundingClientRect();
        const l = Math.max(4, b.left - box.left - 8), t = Math.max(4, b.top - box.top - 8);
        r = { l, t, w: Math.min(W - 4, b.right - box.left + 8) - l, h: Math.min(H - 4, b.bottom - box.top + 8) - t };
        if (r.h < 20 || r.w < 20 || t > H - 24) r = null;      // scrolled away: no spotlight
      }
      const q = 18, hole = r ? `M${r.l + q} ${r.t}h${r.w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${r.h - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${-(r.w - 2 * q)}a${q} ${q} 0 0 1 ${-q} ${-q}v${-(r.h - 2 * q)}a${q} ${q} 0 0 1 ${q} ${-q}Z` : '';
      dim.setAttribute('d', `M0 0H${W}V${H}H0Z${hole}`);
      ring.style.display = r ? '' : 'none';
      if (r) Object.assign(ring.style, { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' });
      const ch = card.offsetHeight, want = !r ? H * .35 : r.t + r.h / 2 < H * .45 ? r.t + r.h + 14 : r.t - 14 - ch;
      card.style.top = Math.min(Math.max(want, 24), Math.max(24, H - ch - 24)) + 'px';   // always fully on screen
    };
    const show = () => {
      const [target, tab, mood, text] = list[i];
      showTab(tab);
      const el = host.querySelector(`[data-tour="${target}"]`);
      el?.scrollIntoView({ block: target === 'path' || target === 'bubbles' ? 'center' : 'nearest', behavior: 'instant' });
      card.innerHTML = '';
      const row = h('div', 'tour-says'); row.append(mascotEl(mood, 66), speechBubble(text));
      const bar = h('div', 'tour-bar', `<span>${i + 1} of ${list.length}</span><span class="grow"></span>`);
      if (i < list.length - 1) { const s = h('button', 'tour-skip', 'Skip'); s.onclick = finish; bar.append(s); }
      const n = h('button', 'chunky primary small', i < list.length - 1 ? 'Next' : "Let's go"); n.onclick = next; bar.append(n);
      card.append(row, bar);
      place(); clearInterval(timer);
      let k = 0; timer = setInterval(() => { place(); if (++k > 8) clearInterval(timer); }, 90);   // settle after pop-in animations
    };
    const next = () => { sfx.select(); haptic.tap(); if (i + 1 < list.length) { i++; show(); } else finish(); };
    const onResize = () => place();
    let over = false;
    const finish = () => {
      if (over) return; over = true;
      sfx.done(); haptic.success(); clearInterval(timer); removeEventListener('resize', onResize);
      ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).onfinish = () => { ov.remove(); showTab('learn'); done(); };
    };
    ov.querySelector('svg').addEventListener('click', next);
    addEventListener('resize', onResize);
    show();
  });
}
