# Launch waitlist

The page lives at https://mahjongdojo.app/waitlist/. Signups are saved to a Google Sheet that you own. It's free and has no signup limit.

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

In `config.js`, paste that URL into `ENDPOINT`. Then commit and push.

If you change the script later, use **Deploy → Manage deployments → Edit → Version: New version**. That keeps the same URL.

## Settings in config.js

- `LAUNCH` is the countdown target. It's set to Friday 11 Dec 2026, 9:00 AM New York time.
- `APP_STORE_URL`: once you add the App Store link, the page shows a "Get it on the App Store" button after the countdown ends.
- `FREE_SPOTS` (500), `FOUNDER_SPOTS` (100) and `FRIENDS_NEEDED` (3) control the progress bar and invite page. Keep them in step with `apps-script.gs`.

## Invite friends and rewards

After signing up, people go to `invite.html`, where they get their own invite link (`.../waitlist/?i=CODE`).

- **Signups 1 to 100** got 3 months free right away.
- **Signups 101 to 500** get 1 free month, but only after 3 friends sign up with their link. The invite page says this clearly and unlocks live.
- **After 500**, people are still saved to the list, with no free month.

Everyone is saved to the sheet when they sign up, whether or not they get a reward.

In the sheet:
- **Invite code** is each person's code.
- **Invited by** is the code of the friend who sent them.
- **Friends joined** counts their invites.
- **Reward** is `YES` for people who get free months.
- **Free months** says how many.

The numbers are set at the top of `apps-script.gs` and in `config.js`. Change them in both places, then deploy a new version of the script.

## Gift page (free month, no friends needed)

`https://mahjongdojo.app/gift` (the page is `gift/index.html`, its script is `waitlist/gift.js`) says "Congrats! You've won a free month of Dojo Pro" and asks for name, email and phone.
Claims are saved to the same **Signups** tab with **Reward** = `YES`, **Free months** = 1 and **Page** = `gift`, whatever their position.
If the email is already on the list without a reward, it gets `YES` and 1 month. After claiming, people go to the invite page, which shows the month as claimed.
Add `?ref=` to the link to track where claims come from (it defaults to `gift`).

This needs the updated `apps-script.gs` deployed as a new version (see step 2 above).

## Tracking where signups come from

Add `?ref=` to the link you post, for example `.../waitlist/?ref=tiktok` or `?ref=ig-bio`. The **Source** column in the sheet records it.

## Sending the 3 free months

Send codes to everyone with `YES` in the **Reward** column, for the number in **Free months**. To give them their months:

1. In App Store Connect, go to **Subscriptions → Dojo Pro → yearly → Offer Codes** and create **one-time-use codes** offers: one of **3 months free** for the first 100, and one of **1 month free** for the rest. Generate enough codes and download the files.
2. On launch day, email each of them one code with this link: `https://apps.apple.com/redeem?ctx=offercodes&id=<APP_ID>&code=<CODE>`.

Apple's offer codes only work once the app is live on the App Store.

## Visit and signup counting (after the A/B test)

From 6 to 7 Dec 2026 the "Claim your gift" page was A/B tested against the earlier launch page.
The new page won (15 signups from 105 visits, 14.3%, against 9 from 119, 7.6%), so it is now the only page.

The page still logs each device's first visit in the **AB test visits** tab, and each signup gets `new` in the **Page** column.
Open `<ENDPOINT>?ab=1` to see visits, signups and the signup rate.
`old.html` now just sends anyone with an old link to the current page.
