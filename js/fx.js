// Sound (WebAudio, synthesized and subtle), haptics, confetti, FLIP helpers.
let ctx = null;
const ac = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

function tone(freq, dur, { type = 'sine', vol = 0.12, at = 0, slide = 0 } = {}) {
  const a = ac(), t0 = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, { freq = 2400, q = 1.2, vol = 0.25, at = 0 } = {}) {
  const a = ac(), t0 = a.currentTime + at;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  muted: localStorage.getItem('mj.muted') === '1',
  play(fn) { if (this.muted) return; try { fn(); } catch (e) { /* audio unavailable */ } },
  clack() { this.play(() => { noise(0.05, { freq: 2600, vol: 0.35 }); tone(1150, 0.05, { vol: 0.05, type: 'triangle' }); }); },
  tick() { this.play(() => noise(0.03, { freq: 3800, vol: 0.18 })); },
  draw() { this.play(() => noise(0.04, { freq: 1700, vol: 0.18 })); },
  select() { this.play(() => tone(620, 0.06, { vol: 0.05, slide: 1.25 })); },
  good() { this.play(() => { tone(660, 0.12, { vol: 0.09 }); tone(990, 0.22, { vol: 0.09, at: 0.09 }); }); },
  bad() { this.play(() => { tone(240, 0.18, { type: 'triangle', vol: 0.1, slide: 0.8 }); }); },
  call() { this.play(() => { noise(0.07, { freq: 1500, vol: 0.4 }); tone(440, 0.15, { vol: 0.07, type: 'square', slide: 1.5 }); }); },
  riichi() { this.play(() => { tone(523, 0.1, { vol: 0.08 }); tone(784, 0.1, { vol: 0.08, at: 0.08 }); tone(1046, 0.25, { vol: 0.08, at: 0.16 }); }); },
  win() { this.play(() => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, { vol: 0.08, at: i * 0.07 }))); },
  done() { this.play(() => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { vol: 0.08, at: i * 0.09, type: 'triangle' }))); },
  count() { this.play(() => tone(1400, 0.025, { vol: 0.03, type: 'square' })); },
  whoosh() { this.play(() => noise(0.22, { freq: 900, vol: 0.12 })); },
  levelUp() { this.play(() => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, { vol: 0.08, at: i * 0.06, type: 'triangle' })); tone(1568, 0.5, { vol: 0.07, at: 0.26 }); }); },
};
export function setMuted(m) { sfx.muted = m; localStorage.setItem('mj.muted', m ? '1' : '0'); }

// Haptics: the Vibration API where the browser supports it (Android Chrome); a no-op elsewhere (iOS Safari).
export const haptics = {
  enabled: localStorage.getItem('mj.haptics') !== '0',
  supported: typeof navigator !== 'undefined' && 'vibrate' in navigator,
  set(on) { this.enabled = on; localStorage.setItem('mj.haptics', on ? '1' : '0'); },
};
export const buzz = (ms = 8) => { if (!haptics.enabled) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* no-op */ } };
export const haptic = {
  tap: () => buzz(6), clack: () => buzz(12), success: () => buzz([10, 40, 14]), error: () => buzz([20, 40, 20]), heavy: () => buzz(28),
};
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function confetti(originEl, n = 28) {
  const r = originEl ? originEl.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const cols = ['#14a37f', '#e5484d', '#f5b100', '#2f7be0', '#8c5cf6', '#7cc6a8'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div');
    p.className = 'confetti';
    p.style.background = cols[i % cols.length];
    p.style.left = cx + 'px'; p.style.top = cy + 'px';
    document.body.appendChild(p);
    const ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 130;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 60;
    p.animate([
      { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy + 140}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => p.remove();
  }
}

// Fly a visual clone from one rect to a target element.
export function flyTo(fromEl, toEl, { duration = 230 } = {}) {
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  const clone = fromEl.cloneNode(true);
  clone.classList.add('flying');
  Object.assign(clone.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 50 });
  document.body.appendChild(clone);
  toEl.style.opacity = '0';
  const sx = b.width / a.width, sy = b.height / a.height;
  const anim = clone.animate([
    { transform: 'translate(0,0) scale(1)' },
    { transform: `translate(${b.left - a.left + (b.width - a.width) / 2}px,${b.top - a.top + (b.height - a.height) / 2}px) scale(${Math.min(sx, sy)})` },
  ], { duration, easing: 'cubic-bezier(.3,.7,.2,1)' });
  return new Promise(res => {
    let done = false;
    const fin = () => { if (done) return; done = true; clone.remove(); toEl.style.opacity = ''; res(); };
    anim.onfinish = fin;
    setTimeout(fin, duration + 80); // don't depend on frames being rendered
  });
}

export function shake(el) {
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 300 });
}
export function pop(el, delay = 0) {
  el.animate([{ transform: 'translateY(14px) scale(.9)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 320, delay, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' });
}
export function countUp(el, to, { from = 0, duration = 700, fmt = x => x.toLocaleString() } = {}) {
  const t0 = performance.now();
  let lastTick = 0;
  return new Promise(res => {
    let finished = false;
    setTimeout(() => { if (!finished) { finished = true; el.textContent = fmt(to); res(); } }, duration + 150);
    const step = now => {
      if (finished) return;
      const k = Math.min(1, (now - t0) / duration);
      const v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmt(v);
      if (now - lastTick > 55 && k < 1) { sfx.count(); lastTick = now; }
      if (k < 1) requestAnimationFrame(step); else { finished = true; res(); }
    };
    requestAnimationFrame(step);
  });
}
