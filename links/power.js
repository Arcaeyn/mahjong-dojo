// The light that runs through the dashboard's flow: every channel is a bundle of moving strands, and people who leave drift off as
// wisps. A surge goes through all of them together, rippling the strands and sending a shock wave out of each stage. It's strongest in the best channel.
// It's drawn on a canvas under the flow's own shapes, plus a small blurred copy of the same picture for the glow.

// Strand colors from the top edge of a channel to the bottom one. The others use their own color.
const TINTS = {
  dark: { tiktok: ['#25f4ee', '#ffffff', '#cfd6da', '#ffffff', '#e6eaec', '#ffffff', '#cfd6da', '#fe2c55'], instagram: ['#6a5cff', '#8f3dff', '#b13cff', '#d23cf0', '#ff3ea5'], website: ['#19e6b8', '#00a888'], creators: ['#ffc757', '#d28e05'], appstore: ['#4fd2ff', '#338ced'], keep: ['#8dffe0', '#19e6b8', '#2fc79d'], cut: ['#ffc757', '#d28e05'], fee: ['#ffffff', '#9aa3a8'] },
  light: { tiktok: ['#00c4bf', '#0d0f10', '#3a4044', '#0d0f10', '#24282b', '#0d0f10', '#3a4044', '#fe2c55'], instagram: ['#5b4bff', '#7a2cf5', '#9a2cf0', '#c026d3', '#f0338f'] },
};
const SMOOTH = t => t * t * (3 - 2 * t), mod = (a, n) => ((a % n) + n) % n;
const still = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * sources: [{ id, color, best, x, segs, stops }]. segs: [{ x0, y0, h0, x1, y1, h1, sure, leaves }] with y the top edge and h the thickness,
 * stops: [{ x, y, h }] are the logo and the stages. wave is how far a shock wave spreads. Returns a function that brings one source forward (null for all).
 */
export function power(plot, { W, H, sources, wave = 44 }) {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches, dpr = Math.min(devicePixelRatio || 1, W > 1600 ? 1.5 : 2);
  const canvas = (w, h, name) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h), className: name });
  const glow = canvas(W / 4, H / 4, 'glow'), sharp = canvas(W * dpr, H * dpr, 'strands'), c = sharp.getContext('2d'), g = glow.getContext('2d');
  plot.prepend(glow, sharp);
  c.scale(dpr, dpr);

  // CSS variables to numbers.
  const probe = document.createElement('i'); plot.append(probe);
  const rgb = color => { probe.style.color = color; return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number); };
  const lines = sources.map((s, j) => {
    const tints = (TINTS[dark ? 'dark' : 'light'][s.id] || [s.color]).map(rgb);
    const segs = s.segs.map(q => {
      const n = Math.max(6, Math.round((q.x1 - q.x0) / 8)), mid = (q.x0 + q.x1) / 2;
      const at = Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n, u = 1 - t, e = SMOOTH(t);
        return { x: q.leaves ? q.x0 + (q.x1 - q.x0) * t : u * u * u * q.x0 + 3 * u * t * mid + t * t * t * q.x1, y: q.y0 + (q.y1 - q.y0) * e, h: q.h0 + (q.h1 - q.h0) * e };
      });
      return { ...q, at, n: Math.max(q.leaves ? 2 : 3, Math.min(28, Math.round(Math.max(q.h0, q.h1) / 3.4) + 2)) };
    });
    const sparks = Array.from({ length: s.best ? 34 : 14 }, (_, i) => ({ from: mod(i * .618 + j * .37, 1), v: mod(i * .381 + .1, 1), rank: mod(i * .754, 1), size: .7 + mod(i * .271, 1) * 1.1 }));
    return { ...s, tints, segs, sparks, speed: W / 3.4, every: W * .72, off: -j * 26, force: s.best ? 1 : .55, level: 1 };
  });
  probe.remove();

  /** How strong the ripple is at x: a sharp front with a long tail behind it. */
  const behind = (s, x, t) => mod(t * s.speed - x + s.off, s.every);
  const pulse = (s, x, t) => { const d = behind(s, x, t); return s.force * (Math.exp(-d / (W * .11)) + Math.exp(-(s.every - d) / 14)); };

  function draw(t) {
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    for (const s of lines) {
      s.level += ((hot === null || hot === s.id ? 1 : .22) - s.level) * .12;
      for (const q of s.segs) {
        const strokes = s.tints.map(([r, gr, b]) => {
          const grad = c.createLinearGradient(q.x0, 0, q.x1, 0), n = q.leaves ? 5 : 14;
          for (let i = 0; i <= n; i++) {
            const at = i / n, p = Math.min(1, pulse(s, q.x0 + (q.x1 - q.x0) * at, t)), white = dark ? p * .55 : 0;
            const a = (.34 + .66 * p) * (q.sure ? 1 : .5) * (q.leaves ? .75 * (1 - at) ** 1.4 : 1) * s.level;
            grad.addColorStop(at, `rgba(${r + (255 - r) * white | 0},${gr + (255 - gr) * white | 0},${b + (255 - b) * white | 0},${a.toFixed(3)})`);
          }
          return grad;
        });
        const force = q.at.map(p => pulse(s, p.x, t));
        c.lineWidth = dark ? 1 : 1.1;
        for (let i = 0; i < q.n; i++) {
          const v = (i + .5) / q.n, room = Math.sin(Math.PI * v), phase = i * 1.7;
          c.strokeStyle = strokes[Math.min(s.tints.length - 1, Math.floor(v * s.tints.length))];
          c.beginPath();
          q.at.forEach((p, k) => {
            const e = k / (q.at.length - 1), loose = q.leaves ? e * e : 0;
            const y = p.y + p.h * v + Math.sin(p.x * .016 - t * 1.5 + phase) * p.h * .13 * room + Math.sin(p.x * .05 - t * 7 + phase * .35) * force[k] * (2.4 + p.h * .13 * room)
              + loose * (10 + 16 * v) + loose * Math.sin(p.x * .03 - t * 1.8 + phase) * 7;
            k ? c.lineTo(p.x, y) : c.moveTo(p.x, y);
          });
          c.stroke();
        }
      }
      // Sparks ride along, and only as many go on as people do.
      const far = W - s.x, size0 = Math.max(...s.segs.map(q => q.h0));
      const [r, gr, b] = dark ? s.tints[0].map(n => n + (255 - n) * .5 | 0) : s.tints[0];
      for (const p of s.sparks) {
        const x = s.x + mod(p.from * far + t * s.speed * .55, far), q = s.segs.find(q => !q.leaves && x >= q.x0 && x <= q.x1);
        if (!q) continue;
        const k = q.at.findIndex(o => o.x >= x), o = q.at[Math.max(0, k)];
        if (p.rank > .15 && p.rank > o.h / size0) continue;
        c.fillStyle = `rgba(${r},${gr},${b},${(.85 * s.level * (q.sure ? 1 : .5)).toFixed(2)})`;
        c.beginPath(); c.arc(x, o.y + o.h * (.1 + .8 * p.v) + Math.sin(x * .02 - t * 2 + p.v * 9) * 1.5, p.size, 0, 7); c.fill();
      }
      // The shock wave where the ripple passes the logo and each stage.
      for (const o of s.stops) for (const late of s.best ? [0, .2, .4] : [0]) {
        const age = behind(s, o.x, t) / s.speed - late;
        if (age < 0 || age > 1.2) continue;
        const [r, gr, b] = s.tints[Math.min(1, s.tints.length - 1)], out = 1 - (1 - age / 1.2) ** 2;
        c.strokeStyle = `rgba(${r},${gr},${b},${((1 - age / 1.2) ** 2 * (s.best ? .8 - late : .28) * s.level).toFixed(3)})`; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(o.x, o.y + o.h / 2, (o.round || 4) + out * wave * (s.best ? 1 : .45), o.h / 2 + out * wave * (s.best ? 1 : .45), 0, 0, 7); c.stroke();
      }
    }
    g.clearRect(0, 0, glow.width, glow.height);
    g.drawImage(sharp, 0, 0, glow.width, glow.height);
  }

  let hot = null, seen = true;
  const look = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
  look.observe(plot);
  const frame = now => {
    if (!plot.isConnected) { look.disconnect(); return; } // drawn again with new numbers
    if (seen) draw(now / 1000);
    if (!still.matches) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return id => { hot = id; };
}
