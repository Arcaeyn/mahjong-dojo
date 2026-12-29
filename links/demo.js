// Made-up numbers in the same shape as the script's reply, for mahjongdojo.app/dashboard?demo. Also used by the tests.
export function demo(now = Date.now()) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, count = x => Math.floor(x) + (rnd() < x % 1 ? 1 : 0);
  const H = 36e5, key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // visits a day, share leaving the TikTok page, then downloads per click and payments per download
  const SRC = [['tiktok', 620, .52, .11, .009], ['instagram', 410, 0, .19, .024], ['direct', 80, 0, .24, .026],
    ['mei', 330, .1, .24, .048], ['tiletalk', 210, .45, .11, .012], ['auntielin', 90, 0, .28, .055], ['jade', 22, .3, .1, .015]];
  const names = { mei: 'Mei', tiletalk: 'Tile Talk', auntielin: 'Auntie Lin', jade: 'Jade' };
  const clock = [2, 1, 1, 0, 0, 1, 2, 4, 6, 6, 6, 7, 9, 8, 7, 7, 8, 9, 11, 14, 17, 18, 13, 6].map((v, _, a) => v / a.reduce((x, y) => x + y));
  const visits = [], rows = [], sums = {};
  const put = (level, period, day, name, metric, n) => { const k = [level, period, day, name, metric].join('|'); sums[k] = (sums[k] || 0) + n; };
  for (let ago = 89; ago >= 0; ago--) {
    const day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - ago);
    const grow = .45 + .55 * (90 - ago) / 90, week = [1.35, .85, .8, .85, .95, 1.1, 1.3][day.getDay()], done = ago >= 2;
    const monday = new Date(day); monday.setDate(day.getDate() - (day.getDay() + 6) % 7);
    const money = (campaign, channel, dl, paidRate) => {
      const yearly = count(dl * paidRate * .6), weekly = count(dl * paidRate * .4), paid = yearly + weekly, usd = yearly * 29.74 + weekly * 5.09;
      for (const [m, n] of Object.entries({ dl, paid, usd })) {
        if (!n) continue;
        put('all', 'D', key(day), channel, m, n);
        if (campaign) { put('campaign', 'D', key(day), campaign, m, n); put('campaign', 'W', key(monday), campaign, m, n); }
      }
    };
    for (const [src, perDay, leave, dl, paid] of SRC) {
      let clicks = 0;
      for (let h = 0; h < 24; h++) {
        const t = day.getTime() + h * H;
        if (t > now) break;
        const n = count(perDay * grow * week * clock[h] * (.6 + .8 * rnd()));
        if (!n) continue;
        const inside = leave ? count(n * .85) : 0, gone = count(inside * leave), out = inside - gone, hour = Math.floor(t / H);
        if (inside) visits.push([hour, 'open', src, inside]);
        if (out) visits.push([hour, 'tap', src, out]);
        if (n - inside) visits.push([hour, 'appstore', src, n - inside]);
        clicks += n - gone;
      }
      if (done) money(src === 'direct' ? 'Mahjong Dojo Website' : src, src === 'direct' ? 'Web referrer' : 'App referrer', count(clicks * dl), paid);
    }
    if (done) money('', 'App Store search', count(34 * grow * week), .024);
  }
  for (const [k, n] of Object.entries(sums)) {
    const p = k.split('|'), sales = sums[[...p.slice(0, 4), 'paid'].join('|')] || 0;
    // Like Apple, leave out small groups when a page is named.
    if (p[0] === 'all' || (p[4] === 'usd' ? sales : n) >= 5) rows.push([...p, Math.round(n * 100) / 100]);
  }
  // RevenueCat: the same totals by day, with the last 2 days that Apple doesn't have yet.
  const live = {};
  for (const [k, n] of Object.entries(sums)) { const [level, , day, , metric] = k.split('|'); if (level === 'all') (live[day] ||= {})[metric] = Math.round(((live[day]?.[metric] || 0) + n) * 100) / 100; }
  for (const v of Object.values(live)) if (v.usd) v.gross = Math.round(v.usd / .85 * 100) / 100;
  for (const ago of [1, 0]) { const d = new Date(now), last = new Date(now); d.setDate(d.getDate() - ago); last.setDate(last.getDate() - 2 - ago); const v = live[key(last)] || {}, part = ago ? 1 : .6; live[key(d)] = { dl: Math.round((v.dl || 0) * part), paid: Math.round((v.paid || 0) * part), usd: Math.round((v.usd || 0) * part * 100) / 100, gross: Math.round((v.usd || 0) / .85 * part * 100) / 100 }; }
  // Trials take 3 days, so a day's trial conversions belong to trials from 3 days before. Everyone else paid right away.
  const order = Object.keys(live).sort();
  order.forEach((day, i) => {
    const v = live[day], converted = Math.round((v.paid || 0) * .55), direct = (v.paid || 0) - converted, weekly = Math.round(direct * .3), offer = Math.round(direct * .4);
    Object.assign(v, { direct, direct_weekly: weekly, direct_offer: offer, direct_yearly: direct - weekly - offer });
    v.usd_weekly = Math.min(v.usd || 0, weekly * 3.4); v.usd_offer = Math.min((v.usd || 0) - v.usd_weekly, offer * 21.2); v.usd_yearly = (v.usd || 0) - v.usd_weekly - v.usd_offer;
    if (i >= 3) Object.assign(live[order[i - 3]], { kept: converted, ended: Math.round(converted * 1.9) });
    if (i >= order.length - 3) v.pending = Math.round((v.dl || 0) * .035);
  });
  for (const v of Object.values(live)) v.trials = (v.kept || 0) + (v.ended || 0) + (v.pending || 0);
  return {
    ok: true, v: 5, visits,
    links: Object.entries(names).map(([slug, name]) => ({ slug, name, key: 'sample'.padEnd(32, '0'), added: now - 90 * 24 * H, downloads: null, updated: null })),
    apple: { on: true, synced: now - 3 * H, error: '', rows },
    rc: { on: true, error: '', at: now, has: ['trials', 'plans'], days: Object.entries(live).sort(), now: { mrr: 1284, active_subscriptions: 512, new_customers: 7388 },
      ranks: [{ name: 'Conversion to paying', bucket: '20-30', sure: true, category: 'education' }] },
  };
}
