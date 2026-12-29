# Launch waitlist

Mahjong Dojo is live on the App Store, so https://mahjongdojo.app and https://mahjongdojo.app/waitlist/ now send visitors straight to the App Store (see "App Store links" below). The old launch list page is kept at https://mahjongdojo.app/waitlist/launch.html. Signups are saved to a Google Sheet that you own. It's free and has no signup limit.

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
- `APP_STORE_ID` and `APP_STORE_URL`: the App Store listing. The launch list page shows a "Get it on the App Store" button.
- `PROVIDER_TOKEN`: your App Store Connect provider token, for campaign tracking (see below).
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

The launch and gift pages still log each device's first visit in the **AB test visits** tab, and each signup gets `new` in the **Page** column.
Open `<ENDPOINT>?ab=1` to see visits, signups and the signup rate.
`old.html` now just sends anyone with an old link to the current page.

## App Store links

`appstore.js` sends visitors from `index.html` (the home page) and `waitlist/index.html` (old `/waitlist/` links) to the App Store with an Apple campaign link:
`https://apps.apple.com/app/apple-store/id6841078554?pt=<PROVIDER_TOKEN>&ct=<campaign>&mt=8`.

- The campaign (`ct`) is `Mahjong Dojo Website` from the home page (`WEBSITE_CAMPAIGN` in `config.js`) and `waitlist` from `/waitlist/`.
- Any link can name its own campaign: `mahjongdojo.app/?ref=tiktok` gives `ct=tiktok` (`utm_campaign` and `utm_source` work too, and `?i=CODE` invite links give `ct=invite`).
- Downloads per campaign show in App Store Connect under **Analytics > Acquisition > Campaigns**. Apple only reports campaigns once a few downloads come in, and only for people who share analytics with developers.
- The provider token is `PROVIDER_TOKEN` in `config.js`. It comes from App Store Connect: **Analytics > Acquisition > Campaigns > Generate Campaign Link**; it's the `pt=` number in the link. Without it the redirect uses the plain App Store link.
- Every visit is also saved to the sheet's **AB test visits** tab with its source (see "Traffic dashboard" below).

## Links

| Link | Goes to | Apple campaign |
|---|---|---|
| `mahjongdojo.app` | App Store, always | `instagram` when opened from Instagram, otherwise `Mahjong Dojo Website` |
| `mahjongdojo.app/tt` | In TikTok: the "Get the app" page. Anywhere else: App Store | `tiktok` |
| `mahjongdojo.app/ig`, `/yt`, `/fb` | App Store | `instagram`, `youtube`, `facebook` |
| `mahjongdojo.app/<name>` | The same as `/tt`, for a person's link | `<name>` |

People's links need no new page. GitHub Pages shows `404.html` for any address it doesn't know, and `links/links.js` reads the name from the address.
Making a link on the dashboard only gives it a name there and checks that nobody else has it. Names that belong to pages or platforms are in `RESERVED` in `apps-script.gs`.

## Dashboard

`https://mahjongdojo.app/dashboard` follows people from a visit to a payment, by page and by creator. `dashboard?demo` shows it with made-up numbers.

| Number | Comes from |
|---|---|
| Visits, App Store clicks | The **AB test visits** tab |
| Downloads, paid, revenue, MRR, subscribers, ranks | RevenueCat, live. A download is someone's first time opening the app |
| Which page they came from | Apple's Analytics Reports, saved once a day in the **Apple data** tab. Until they cover half of the downloads, App Store clicks decide |

To set it up, or after any change to `apps-script.gs`:

1. In the Google Sheet, open **Extensions → Apps Script**, replace everything with `apps-script.gs`, and save.
2. Pick **setup** at the top, click **Run**, and allow access.
3. **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The URL stays the same. (**New deployment** makes a new URL, which then has to go in `ENDPOINT` in `config.js`.)
4. The password is in the **Dashboard** tab, cell B1. Change that cell to change it.
5. On the dashboard, open **Connections** and add the two keys:
   - **Apple:** a team key with Admin access. Admin is needed to ask Apple for the reports, and the first ones take 1 to 2 days.
   - **RevenueCat:** a V2 secret key that can read charts metrics and project configuration.

The keys are kept in the script's properties, not in the sheet or the website, and are never sent back to the page. Anyone who can edit the sheet can open the script and read them.

**How the numbers work**

- Revenue is what's left after Apple's fee and taxes. Creators get half of that (`CREATOR_CUT` in `links/metrics.js`).
- **Before Apple's fee** is RevenueCat's own revenue number, and **after** is its proceeds (tax is taken out there too). With a script older than version 4 (trials and plans need version 5), before is worked out from Apple's 15% small business rate and marked `~`.
- **ARR** is MRR times 12.
- **Paid** is people paying for the first time: trial conversions, intro offers and direct subscriptions in RevenueCat's Paid Subscriptions chart. Since launch, it's never less than today's subscribers.
- App Store → Download only compares days when links were counted. Without Apple's reports it includes people from App Store search, so it can go over 100%.
- Without Apple's reports, downloads are shared by App Store clicks (never more than were clicked), and the rest are **Not from a link**. Paid and revenue follow the downloads. All of it has a `~`, so don't pay creators from it.
- Apple only names a link where it brought 5 or more people, and adds a little noise. The total for all links is complete, so the missing part is shared out: downloads by App Store clicks, and payments and revenue by downloads. Those numbers have a `~`.
- A page is ranked under **Who pays**, or called a problem in the **Funnel**, only when Apple named at least 80% of its number.
- **Fix first** is the step furthest under its typical rate, when the gap is too big to be chance (95%). The typical rates and their sources are at the top of `links/metrics.js`. Nobody publishes one for Visit → App Store.
- **Trials and plans** is RevenueCat's own count for the whole app, not split by page. There are four ways in: the free trial (3 days, then yearly), yearly at full price, yearly at 50% off and weekly. Both price test arms count as the same plan.
- Trials are counted on the day they started. **Trial → paid** only looks at trials that are over, so new ones don't pull it down. RevenueCat may count a free month from a code as a trial.
- Paid in **Trials and plans** follows the people who picked a plan in the dates shown. The Paid number in the funnel counts payments made in those dates, so the two can differ by a few days of trials.

**Creators.** Links are listed in the **Links** tab. Delete a row to take one off the dashboard (its address still opens the App Store).
Each creator also has a private page, `mahjongdojo.app/creator#KEY`, with only their own visits, clicks and downloads. It never shows revenue. Clear the key to replace it with a new one.
Until Apple is connected, creators' downloads are typed into the Pages table by hand.

The visit pages are `appstore` (sent straight to the App Store), `open` (saw the TikTok page), `tap` (pressed its button) and `hop` (used "Open in browser").
The same device opening the same link again within 30 minutes isn't counted.

**Working on it:** `node tests/serve.mjs` runs the site with a pretend Google Sheet, and `node --test tests/` runs the tests.
