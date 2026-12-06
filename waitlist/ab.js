// A/B test between the new "Claim your gift" page (index.html, "new") and the earlier launch page (old.html, "old").
// index.html sends half of new visitors to old.html, and each device keeps its version (localStorage "mj.ab").
// Each page logs one visit per device, and signups carry the page's name, so the Google Sheet can compare
// visits to signups for each version (see the "AB test" tab and apps-script.gs).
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
