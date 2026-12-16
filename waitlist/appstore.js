// Sends website visitors to the App Store with a campaign link, so App Store Connect can tell which downloads
// came from the website. Used by the home page (mahjongdojo.app) and the old launch list URL (/waitlist/).
//
// The campaign name (ct=) is "website", or whatever the link carries: mahjongdojo.app/?ref=tiktok gives ct=tiktok
// (utm_campaign and utm_source work too, and ?i=CODE invite links give ct=invite).
// Each device's first redirect is also logged to the Google Sheet's "AB test visits" tab as page "appstore",
// with the same source, so you can count website-to-App-Store hops even before PROVIDER_TOKEN is set.
import { ENDPOINT, APP_STORE_ID, APP_STORE_URL, PROVIDER_TOKEN } from './config.js';

const SEEN_KEY = 'mj.appstore.seen';

/** The App Store link for a campaign. Campaign names are letters, digits, - and _, up to 40 characters (Apple's limit). */
export function appStoreLink(campaign) {
  const ct = String(campaign || 'website').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'website';
  if (!PROVIDER_TOKEN) return `${APP_STORE_URL}?ct=${ct}`;
  return `https://apps.apple.com/app/apple-store/id${APP_STORE_ID}?pt=${PROVIDER_TOKEN}&ct=${ct}&mt=8`;
}

function campaignFromUrl(fallback) {
  const p = new URLSearchParams(location.search);
  return p.get('ref') || p.get('utm_campaign') || p.get('utm_source') || (p.get('i') ? 'invite' : '') || fallback;
}

function logRedirect(campaign) {
  try {
    if (localStorage.getItem(SEEN_KEY)) return;
    localStorage.setItem(SEEN_KEY, '1');
  } catch { return; }
  if (!ENDPOINT) return;
  const source = (campaign !== 'website' ? campaign : '') || (document.referrer ? new URL(document.referrer).hostname : '') || 'direct';
  // keepalive lets the request finish after the page has moved on. text/plain avoids a CORS preflight.
  fetch(ENDPOINT, { method: 'POST', keepalive: true, body: JSON.stringify({ type: 'visit', variant: 'appstore', source: source.slice(0, 80) }) }).catch(() => {});
}

/** Log the visit and go to the App Store. `fallback` is the campaign name when the URL doesn't carry one. */
export function goToAppStore(fallback = 'website') {
  const campaign = campaignFromUrl(fallback);
  logRedirect(campaign);
  location.replace(appStoreLink(campaign));
}
