// Sends website visitors to the App Store with a campaign link, and logs each visit for the dashboard.
// Used by the home page (mahjongdojo.app), the old launch list URL (/waitlist/) and every link page (links/links.js).
//
// The campaign name (ct=) is "Mahjong Dojo Website" (called "website" in this code), or whatever the link carries: mahjongdojo.app/?ref=tiktok gives ct=tiktok
// (utm_campaign and utm_source work too, and ?i=CODE invite links give ct=invite). People who open the plain link
// inside Instagram, TikTok or Facebook get that app's campaign (ct=instagram).
//
// Visits go to the Google Sheet's "AB test visits" tab, one row each. The Page column says what happened:
//   appstore  opened a link and was sent straight to the App Store
//   open      opened a link inside TikTok, so they saw the "Get the app" page first
//   tap       pressed the "Get the app" button on that page
//   hop       used "Open in browser" from that page, and was sent to the App Store
import { ENDPOINT, APP_STORE_ID, APP_STORE_URL, PROVIDER_TOKEN, WEBSITE_CAMPAIGN } from './config.js';

const REPEAT_MS = 30 * 60 * 1000; // a refresh or double tap within 30 minutes isn't counted again

/** The App Store link for a campaign. Campaign names are letters, digits, - and _, up to 40 characters (Apple's limit). */
export function appStoreLink(campaign) {
  let ct = String(campaign || 'website').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'website';
  if (ct === 'website') ct = encodeURIComponent(WEBSITE_CAMPAIGN);
  if (!PROVIDER_TOKEN) return `${APP_STORE_URL}?ct=${ct}`;
  return `https://apps.apple.com/app/apple-store/id${APP_STORE_ID}?pt=${PROVIDER_TOKEN}&ct=${ct}&mt=8`;
}

/** Which app's built-in browser this is: 'tiktok', 'instagram', 'facebook', or '' for anything else. */
export function inAppBrowser(ua = navigator.userAgent) {
  if (/musical_ly|bytedance|tiktok|ttwebview|\btrill/i.test(ua)) return 'tiktok';
  if (/instagram|barcelona/i.test(ua)) return 'instagram'; // Barcelona is Threads
  if (/FBAN|FBAV/.test(ua)) return 'facebook';
  return '';
}

function campaignFromUrl(fallback) {
  const p = new URLSearchParams(location.search);
  return p.get('ref') || p.get('utm_campaign') || p.get('utm_source') || (p.get('i') ? 'invite' : '') || fallback;
}

/** Save one visit to the Google Sheet. `page` is one of the names at the top of this file. */
export function logVisit(page, source) {
  source = String(source).slice(0, 80);
  try {
    const key = `mj.visit.${page}.${source}`;
    if (Date.now() - Number(localStorage.getItem(key)) < REPEAT_MS) return;
    localStorage.setItem(key, Date.now());
  } catch { /* storage is blocked: count it anyway */ }
  if (!ENDPOINT) return;
  // keepalive lets the request finish after the page has moved on. text/plain avoids a CORS preflight.
  fetch(ENDPOINT, { method: 'POST', keepalive: true, body: JSON.stringify({ type: 'visit', variant: page, source }) }).catch(() => {});
}

function referrerHost() {
  try { return new URL(document.referrer).hostname; } catch { return ''; }
}

/** Log the visit and go to the App Store. `fallback` is the campaign name when the URL doesn't carry one. */
export function goToAppStore(fallback = 'website') {
  let campaign = campaignFromUrl(fallback);
  const host = referrerHost();
  // Opened from Instagram (or TikTok, Facebook) without a name in the link: use that app's own campaign.
  if (campaign === 'website') campaign = inAppBrowser() || (/(^|\.)instagram\.com$/.test(host) ? 'instagram' : 'website');
  logVisit('appstore', campaign !== 'website' ? campaign : host || 'direct');
  location.replace(appStoreLink(campaign));
}
