# Launch waitlist

The page lives at https://arcaeyn.github.io/mahjong-dojo/waitlist/. Signups are saved to a Google Sheet that you own. It's free and has no signup limit.

## 1. Make the Google Sheet (about 3 minutes)

1. Go to sheets.new and name the sheet "Mahjong Dojo waitlist".
2. Open **Extensions → Apps Script**.
3. Delete what's there, paste in all of `apps-script.gs`, and click **Save**.
4. Click **Deploy → New deployment**. Click the gear and choose **Web app**, then set:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Click **Deploy**, then allow access. Google will warn that the app isn't verified; click **Advanced → Go to (project)**. This is your own script.
6. Copy the **Web app URL**. It ends in `/exec`.

## 2. Connect the page

In `waitlist.js`, paste that URL into `const ENDPOINT = '';`. Then commit and push.

If you change the script later, use **Deploy → Manage deployments → Edit → Version: New version**. That keeps the same URL.

## Settings in waitlist.js

- `LAUNCH` is the countdown target. It's set to Tuesday 8 Dec 2026, 9:00 AM New York time.
- `APP_STORE_URL`: once you add the App Store link, the page shows a "Get it on the App Store" button after the countdown ends.
- `FREE_SPOTS` is set to 100. If you change it, change it in `apps-script.gs` too.

## Tracking where signups come from

Add `?ref=` to the link you post, for example `.../waitlist/?ref=tiktok` or `?ref=ig-bio`. The **Source** column in the sheet records it.

## Sending the 3 free months

The sheet marks the first 100 signups as `YES`. To give them their months:

1. In App Store Connect, go to **Subscriptions → Dojo Pro → yearly → Offer Codes** and create a **one-time-use codes** offer of **3 months free**. Generate 100 codes and download the file.
2. On launch day, email each `YES` person one code with this link: `https://apps.apple.com/redeem?ctx=offercodes&id=<APP_ID>&code=<CODE>`.

Apple's offer codes only work once the app is live on the App Store.
