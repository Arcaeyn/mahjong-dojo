// Access code screen. The web app only loads after a right code is entered once on this device.
// Only SHA-256 hashes of the codes are stored here (the codes themselves are not in the source).
import { mascotSVG } from './mascot.js';

const CODE_HASHES = [
  '701c0884e4f22d55e488c99aea37d99c612ff387489b04d55ebceaa83afddef9',
  '775645a9a97e385b07fe00e9cc73b3945e220732b19f026ad835108b93b008a0',
];
const KEY = 'mj.access';

async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const start = () => import('./app.js');

if (CODE_HASHES.includes(localStorage.getItem(KEY))) {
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
        <a class="gate-link" href="./">No code? Get the iPhone app</a>
      </form>
    </div>`;
  const input = document.getElementById('gate-code');
  input.focus();
  document.getElementById('gate-form').addEventListener('submit', async e => {
    e.preventDefault();
    const h = await sha256(input.value.trim().toUpperCase());
    if (CODE_HASHES.includes(h)) {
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
