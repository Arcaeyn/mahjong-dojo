// Link pages: mahjongdojo.app/tt (tt.html) and every short link without a page of its own, like
// mahjongdojo.app/sarah (404.html, which GitHub Pages serves for any address it doesn't know).
//
// In a normal browser they go straight to the App Store with the link's own Apple campaign (ct=tiktok, ct=sarah).
// TikTok's built-in browser often won't open the App Store by itself, so there they show a "Get the app" page
// that also explains how to open the link in the phone's browser, which then goes straight to the App Store.
import { appStoreLink, inAppBrowser, logVisit } from '../waitlist/appstore.js';

// Short names for the big platforms. Keep in step with RESERVED in waitlist/apps-script.gs.
const SHORT = { tt: 'tiktok', ig: 'instagram', yt: 'youtube', fb: 'facebook' };

const name = location.pathname.toLowerCase().replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
const campaign = SHORT[name] || name;
const params = new URLSearchParams(location.search);

// Other apps' built-in browsers on iPhone leave "Safari" out of their name. Instagram's and Facebook's open the App Store fine.
const app = inAppBrowser();
const unknownApp = !app && /iPhone|iPad/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent);

if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(campaign) || campaign === '404') {
  document.body.innerHTML = '<p>That page doesn’t exist.<br><a href="/">Get Mahjong Dojo</a></p>';
} else if (app === 'tiktok' || unknownApp) {
  showGetTheApp();
} else {
  // ?b=1 is added by the page below, so this visit was already counted when it opened inside TikTok.
  logVisit(params.has('b') || campaign === 'tiktok' ? 'hop' : 'appstore', campaign);
  document.querySelector('#opening a').href = appStoreLink(campaign);
  location.replace(appStoreLink(campaign));
}

function showGetTheApp() {
  logVisit('open', campaign);
  // "Open in browser" opens the current address, so mark it.
  history.replaceState(null, '', location.pathname + '?b=1');

  document.body.className = 'get';
  document.body.innerHTML = `
    <main>
      <section class="fast" id="fast">
        <svg class="arrow" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 58C34 56 46 38 47 10M33 22 47 8 58 24" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <h2>Fastest way</h2>
        <ol>
          <li><span>Tap <i class="dots" aria-label="the three dots"><b></b><b></b><b></b></i> in the corner</span></li>
          <li><span>Tap <strong>Open in browser</strong></span></li>
        </ol>
        <p>The App Store opens right away.</p>
      </section>
      <div class="pip mood-wave" id="pip" aria-hidden="true"></div>
      <h1>Learn mahjong in 5 minutes a day</h1>
      <a class="btn" id="get-app">Get the app</a>
      <div class="peek" aria-hidden="true"><img src="/waitlist/shots/03-card.jpg" alt=""><img src="/waitlist/shots/01-path.jpg" alt=""><img src="/waitlist/shots/05-game.jpg" alt=""></div>
    </main>`;

  const btn = document.getElementById('get-app');
  btn.href = appStoreLink(campaign);
  btn.addEventListener('click', () => {
    logVisit('tap', campaign);
    // Still here a moment later: TikTok blocked the App Store, so point at the way that works.
    setTimeout(() => {
      if (document.visibilityState !== 'visible') return;
      const fast = document.getElementById('fast');
      fast.classList.remove('nudge');
      void fast.offsetWidth; // restarts the animation
      fast.classList.add('nudge');
      scrollTo({ top: 0, behavior: 'smooth' });
    }, 1200);
  });
  import('../js/mascot.js').then(m => { document.getElementById('pip').innerHTML = m.mascotSVG('wave', 96); }).catch(() => {});
}
