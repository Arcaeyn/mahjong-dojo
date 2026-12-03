// Access code screen. The web app only loads after the right code is entered once on this device.
// Only a SHA-256 hash of the code is stored here (the code itself is not in the source).
import { mascotSVG } from './mascot.js';

const CODE_HASH = '701c0884e4f22d55e488c99aea37d99c612ff387489b04d55ebceaa83afddef9';
const KEY = 'mj.access';

async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const start = () => import('./app.js');

if (localStorage.getItem(KEY) === CODE_HASH) {
  start();
} else {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="screen gate">
      <div class="dojo-bg"></div>
      <form class="gate-card" id="gate-form" autocomplete="off">
        <div class="mascot mood-wave gate-pip">${mascotSVG('wave', 110)}</div>
        <h1>Mahjong Dojo</h1>
        <p>Enter your access code to start learning.</p>
        <input id="gate-code" type="text" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="Access code" aria-label="Access code" maxlength="40">
        <p class="gate-err hidden" id="gate-err" role="alert">That code doesn't look right. Try again.</p>
        <button class="gate-btn" type="submit">Enter the dojo</button>
        <a class="gate-link" href="waitlist/">No code? Join the waitlist</a>
      </form>
    </div>`;
  const input = document.getElementById('gate-code');
  input.focus();
  document.getElementById('gate-form').addEventListener('submit', async e => {
    e.preventDefault();
    const h = await sha256(input.value.trim().toUpperCase());
    if (h === CODE_HASH) {
      localStorage.setItem(KEY, h);
      app.innerHTML = '';
      start();
    } else {
      const err = document.getElementById('gate-err');
      err.classList.remove('hidden');
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
      input.select();
    }
  });
}
