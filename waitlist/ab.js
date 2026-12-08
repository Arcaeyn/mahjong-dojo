// Visit counting for the launch page. Each page logs one visit per device, and signups carry the page's
// name, so the Google Sheet can compare visits to signups (the "AB test visits" tab, and ?ab=1 on the script URL).
// This started as an A/B test against the earlier launch page; the new page won (7 Dec 2026) and is now the only one.
import { ENDPOINT } from './config.js';

const SEEN_KEY = 'mj.ab.seen';

/** Log this device's first visit to the page called `variant` ('new' or 'old'). */
export function logVisit(variant, source) {
  try {
    if (localStorage.getItem(SEEN_KEY)) return;
    localStorage.setItem(SEEN_KEY, variant);
  } catch { return; }
  if (!ENDPOINT) return;
  // text/plain keeps this a "simple" request, which Apps Script accepts without a CORS preflight.
  fetch(ENDPOINT, { method: 'POST', keepalive: true, body: JSON.stringify({ type: 'visit', variant, source }) }).catch(() => {});
}
