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

In `config.js`, paste that URL into `ENDPOINT`. Then commit and push.

If you change the script later, use **Deploy → Manage deployments → Edit → Version: New version**. That keeps the same URL.

## Settings in config.js

- `LAUNCH` is the countdown target. It's set to Tuesday 8 Dec 2026, 9:00 AM New York time.
- `APP_STORE_URL`: once you add the App Store link, the page shows a "Get it on the App Store" button after the countdown ends.
- `FREE_SPOTS` is set to 100. If you change it, change it in `apps-script.gs` too.

## Invite friends

After signing up, people go to `invite.html`, where they get their own invite link (`.../waitlist/?i=CODE`).

- **The first 100 signups** get the 3 free months right away.
- **Everyone after that** gets them once 3 friends sign up with their link. The invite page checks every 15 seconds and unlocks live.

Everyone is saved to the sheet when they sign up, whether or not they unlock the reward.

In the sheet:
- **Invite code** is each person's code.
- **Invited by** is the code of the friend who sent them.
- **Friends joined** counts their invites.
- **Reward** is `YES` for people who get the free months, and blank for people who don't.

To change how many friends are needed, change `FRIENDS_NEEDED` in `apps-script.gs` and deploy a new version.

## Tracking where signups come from

Add `?ref=` to the link you post, for example `.../waitlist/?ref=tiktok` or `?ref=ig-bio`. The **Source** column in the sheet records it.

## Sending the 3 free months

Send codes to everyone with `YES` in the **Reward** column. To give them their months:

1. In App Store Connect, go to **Subscriptions → Dojo Pro → yearly → Offer Codes** and create a **one-time-use codes** offer of **3 months free**. Generate 100 codes and download the file.
2. On launch day, email each of them one code with this link: `https://apps.apple.com/redeem?ctx=offercodes&id=<APP_ID>&code=<CODE>`.

Apple's offer codes only work once the app is live on the App Store.
