// Settings shared by the launch list page (waitlist.js) and the invite page (invite.js).

// The web app URL from Apps Script (Deploy > New deployment).
export const ENDPOINT = 'https://script.google.com/macros/s/AKfycbz4n5nD96EJH0WskFni3EhE0C0aeJTw8x314p-NHlbmMQP1BkBXK_F5SkP2e7QSXwET/exec';
// Launch time: Tuesday 8 December 2026, 9:00 AM New York time (14:00 UTC).
export const LAUNCH = new Date('2026-12-08T14:00:00Z');
// The App Store link, once the app is live. Leave empty until then.
export const APP_STORE_URL = '';
// Keep in step with apps-script.gs.
// The first 100 signups got 3 months free. Signups 101-500 get 1 free month once 3 friends join.
export const FOUNDER_SPOTS = 100;
export const FREE_SPOTS = 500;
export const FRIENDS_NEEDED = 3;
// Where this device's signup (position and invite code) is remembered.
export const STORE_KEY = 'mj.waitlist';
