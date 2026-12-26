// Settings shared by the launch list page (waitlist.js) and the invite page (invite.js).

// The web app URL from Apps Script (Deploy > New deployment).
export const ENDPOINT = 'https://script.google.com/macros/s/AKfycbyqehOC-m3KSsJ0tYo2Dug9vSSG4xiMo2oIez-Wd50_fcDCAJrOiSTSjwg0A3QgnLc_/exec';
// Launch time: Friday 11 December 2026, 9:00 AM New York time (14:00 UTC).
export const LAUNCH = new Date('2026-12-11T14:00:00Z');
// The app's App Store ID (from https://apps.apple.com/us/app/id6841078554).
export const APP_STORE_ID = '6841078554';
// App Store Connect provider token, the pt= number in a campaign link (App Store Connect > Apps > Mahjong Dojo >
// Analytics > Acquisition > Campaigns > Generate Campaign Link). With it, App Analytics shows downloads per campaign
// (ct=Mahjong Dojo Website, ct=tiktok, ...). Without it the links still work, but Apple can't attribute the downloads.
export const PROVIDER_TOKEN = '129371759';
// The home page's campaign, named as it was made in App Store Connect. Every other link uses its own name (tiktok, sarah, ...).
export const WEBSITE_CAMPAIGN = 'Mahjong Dojo Website';
// The plain App Store link. appstore.js adds the campaign tracking.
export const APP_STORE_URL = `https://apps.apple.com/us/app/id${APP_STORE_ID}`;
// Keep in step with apps-script.gs.
// The first 100 signups got 3 months free. Signups 101-500 get 1 free month once 3 friends join.
export const FOUNDER_SPOTS = 100;
export const FREE_SPOTS = 500;
export const FRIENDS_NEEDED = 3;
// Where this device's signup (position and invite code) is remembered.
export const STORE_KEY = 'mj.waitlist';
