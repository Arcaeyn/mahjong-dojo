// Settings shared by the launch list page (waitlist.js) and the invite page (invite.js).

// The web app URL from Apps Script (Deploy > New deployment).
export const ENDPOINT = 'https://script.google.com/macros/s/AKfycbxebEEoFH0Mgv61UPITf3BUphzoI2OxWgpYtGtp0R_YOL5I2RgXvZw104_yq5YNOOvG/exec';
// Launch time: Tuesday 8 December 2026, 9:00 AM New York time (14:00 UTC).
export const LAUNCH = new Date('2026-12-08T14:00:00Z');
// The App Store link, once the app is live. Leave empty until then.
export const APP_STORE_URL = '';
// Keep in step with FREE_SPOTS in apps-script.gs.
export const FREE_SPOTS = 100;
// Where this device's signup (position and invite code) is remembered.
export const STORE_KEY = 'mj.waitlist';
