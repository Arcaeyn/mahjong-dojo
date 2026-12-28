// Bottom sheets and confirm dialogs, shared by the app and the games.
import { h } from './dom.js';
import { sfx } from './fx.js';
import { mascotEl } from './mascot.js';
import { icon } from './icons.js';

const host = () => document.getElementById('app');

/** Bottom sheet. Returns { el, close }. */
export function sheet(build, { onClose, cls = '' } = {}) {
  const ov = h('div', 'sheet-ov');
  const sh = h('div', 'sheet ' + cls);
  sh.append(h('div', 'grab'));
  ov.append(sh);
  host().append(ov);
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    sh.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 220, easing: 'ease-in' });
    ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230 }).onfinish = () => { ov.remove(); onClose && onClose(); };
  };
  build(sh, close);
  ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  sh.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.25,1)' });
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  return { el: sh, close };
}

export function confirmSheet({ title, text, ok, cancel = 'Cancel', danger = true, mood = 'sad' }) {
  return new Promise(res => {
    let answer = false;
    sheet((sh, close) => {
      sh.append(mascotEl(mood, 80), h('h3', 'sheet-title', title));
      if (text) sh.append(h('p', 'sheet-text', text));
      const yes = h('button', 'chunky ' + (danger ? 'danger' : 'primary'), ok);
      const no = h('button', 'link-btn', cancel);
      yes.onclick = () => { answer = true; sfx.select(); close(); };
      no.onclick = () => { sfx.select(); close(); };
      sh.append(yes, no);
    }, { onClose: () => res(answer), cls: 'center' });
  });
}

/** Title row for a tall sheet, with a round close button. */
export function sheetHead(title, sub, close) {
  const el = h('div', 'sheet-top', `<div class="grow"><h3>${title}</h3><div class="st-sub">${sub}</div></div>`);
  const x = h('button', 'close-btn', icon('x', 16));
  x.setAttribute('aria-label', 'Close');
  x.onclick = () => { sfx.select(); close(); };
  el.append(x);
  return el;
}

/** Glossy progress bar that fills in once it's on screen. tint: a class (jade, gold) or a CSS color. */
export function progressBar(v, tint = 'jade', height = 16) {
  const custom = /^(#|var)/.test(tint);
  const bar = h('div', 'pbar ' + (custom ? '' : tint));
  bar.style.height = height + 'px';
  const fill = h('div', 'pfill');
  if (custom) fill.style.background = tint;
  bar.append(fill);
  bar.set = x => { fill.style.width = `${Math.max(0, Math.min(1, x)) * 100}%`; };
  setTimeout(() => bar.set(v), 40);
  return bar;
}
