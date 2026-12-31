# Google Play: listing, Play Console answers and release steps

Everything here is a draft for the developer to review and submit; nothing in
this folder is uploaded anywhere automatically. Policy facts were checked
against Google's own pages on 29 September 2026; links are given so each can
be re-checked before submitting.

## Assets in this folder

| File | Play Console field | Spec it meets |
| --- | --- | --- |
| `icon-512.png` | App icon | 512×512, 32-bit PNG with alpha, under 1 MB |
| `feature-graphic.jpg` | Feature graphic | 1024×500 JPEG, no alpha |
| `screenshots/01-garden.jpg` … `07-guide.jpg` | Phone screenshots | 1080×1920 (9:16) JPEG; 2–8 allowed, 4+ at 1080p for recommendations |

All of them are rendered from the Android build by
`scripts/play-store-assets.mjs` (instructions at the top of that file), so
they can be regenerated whenever the app changes. The garden in them is a
demonstration garden; every pixel is the real app.
The 4.0 drafts use the redesigned Android web bundle in desktop Chrome.
Compare them with the final Play-installed build on a phone before submission.
The PWA install screenshots are a separate task in P-5.

Spec source: https://support.google.com/googleplay/android-developer/answer/9866151

## Store listing text

**App name** (20 / 30): The Butterfly Garden

**Short description** (74 / 80):

> Check in, breathe and grow a private butterfly garden. No account, no ads.

**Full description** (2,915 / 4,000, counted as pasted into Play Console:
each paragraph and each bullet on one line, a blank line between sections):

> The Butterfly Garden is a gentle, private self-care companion. Each small act
> of care — a mood check-in, a goal kept, a moment of reflection — earns
> sunlight that helps your garden grow, and a sanctuary of real butterfly
> species slowly comes to life.
>
> GROW A GARDEN WITH YOUR DAYS
> • Check in with your inner weather and keep a private journal
> • Set one-time, daily or weekday goals, and skip, snooze or plan them ahead
> • Plant host and nectar flowers, and watch eggs become caterpillars,
>   chrysalises and butterflies
> • Meet 25 real butterfly species, each with field notes and the plants they need
> • Care for your companions, dress them up, and choose how they fly
> • Seven illustrated scenes, each with its own painting for night, and five
>   soundscapes made on your phone
> • Add a daily garden visit to your phone's calendar as a gentle reminder; the
>   app itself sends no notifications
>
> A QUIETER MOMENT
> • Breathe with a butterfly: slow, guided breathing for one, three or five
>   minutes, its wings opening as you breathe in
> • Write a comfort plan for harder days: what helps, who you can reach and
>   what matters to you, in your own words
> • A support page points you to helplines if you need someone to talk to now
>
> LOOKING BACK
> • Each Sunday evening, a letter from Marigold, your monarch garden guide,
>   about your week: no scores, no advice
> • Your garden's year looks back at the weather of your days, who arrived and
>   the lines you starred, and ends with a postcard made on your phone
> • A field book for the real butterflies and plants you notice outdoors, with
>   a few words and a photo if you like
>
> PRIVATE BY DESIGN
> • No account, no ads, no analytics or tracking
> • Everything you write, and every photo you add, stays on your phone and is
>   never uploaded
> • Lock your garden with a passcode, with a recovery code in case you forget it
> • Save a backup wherever you choose, or a protected backup locked with a
>   passphrase, and restore it any time
> • Works offline (the Garden Pass checks in with Google Play now and then)
>
> THE GARDEN PASS (OPTIONAL)
> The Garden Pass is an optional subscription through Google Play that adds
> four exclusive outfits for your companions (the Royal Monarch Crown, Aurora
> Veil, Rainbow Trail and Celestial Cape), two extra scenes (Twilight Orchard
> and Cloud Garden), and up to three of your own images as garden backdrops.
> Everything else in the garden is free, including breathing and the comfort
> plan. The app talks to Google Play only for the Garden Pass. The
> subscription renews automatically until you cancel it in Google Play. If it
> ends, nothing is deleted: Pass items are put away until you subscribe again.
>
> A NOTE ON WELLBEING
> The Butterfly Garden is a self-care companion, not a medical device. It does
> not diagnose, treat, cure or prevent any medical condition, and its
> breathing exercise and comfort plan are not therapy. If you are struggling,
> please talk to a healthcare professional.

Each line above is backed by the code as of 29 November 2026; check them again
whenever a feature changes. The species count is `species` in
`src/data/content.ts` (its test pins 25); the scenes and their night paintings
are `gardenBackdrops` in `src/lib/appearance.ts` and `backdropAssets` in
`src/data/backdropAssets.ts`; the soundscapes are `ambientTracks` in
`src/data/ambientTracks.ts`, synthesised in `src/lib/soundscapes.ts`; the
Pass's outfits are the `premium` items in `src/data/shopItems.ts`, and its
three features are `GARDEN_PASS_FEATURES` in `src/lib/gardenPass.ts` (Pass
scenes are the `pass` unlocks in `appearance.ts`, image spaces
`CUSTOM_BACKDROP_SLOTS` in `src/lib/customBackdrops.ts`). The "no
notifications" line holds while the merged manifest asks for no notification
permission. "No analytics or tracking" is about the app's own code; the Play
Billing Library's own reporting is covered by the Data safety answer below,
which is why the Pass paragraph says when the app talks to Google Play.

The wellbeing note is there because Google's Health apps policy asks health and
wellness apps to state it in the description:
https://support.google.com/googleplay/android-developer/answer/16679511

**Category.** Review Lifestyle and Health & Fitness against the actual
functionality and the Health apps declaration below.

**Privacy policy URL:** https://dionnedeh.github.io/The-Butterfly-Garden/privacy.html
(live, and redeployed with each release). The same page is inside
the app under Settings → About → Privacy policy, which Play also requires:
https://support.google.com/googleplay/android-developer/answer/10144311

## Play Console declarations (drafts)

**App access.** There is no garden login. The optional Garden Pass restricts
outfits, scenes and personal backdrops to subscribers. Check the current
reviewer access form and provide working review instructions for those
features before submission. Never include signing secrets.

**Ads:** the app contains no ads.

**Content rating (IARC questionnaire):** category "all other app types";
answer "no" to violence, sexuality, language, controlled substances and
gambling; users cannot interact with or share content with each other; no
location sharing; digital purchases: yes (an in-app subscription). Expect the
lowest ratings (Everyone / PEGI 3), but the questionnaire decides.

**Target audience:** 13 and over (13–15, 16–17, 18+). Including any group
under 13 brings the whole Families policy in. Google may also question a
listing whose art looks child-directed, so answer the "appeals to children"
question honestly: https://support.google.com/googleplay/android-developer/answer/9867159

**Health apps declaration.** Review the [current definitions](https://support.google.com/googleplay/android-developer/answer/14738291)
against the mood journal, breathing exercise, comfort plan and support
resources. Declare every applicable category and check account eligibility
before submission.

**Data safety** (re-checked against the code on 1 November 2026):
- The app's own code collects nothing: "collect" means sending data off the
  device, and the journal, moods, goals, garden and images never leave it,
  nor do the field book's sightings and photos, the comfort plan's names and
  phone numbers, the region and hemisphere, or the garden lock's record.
  https://support.google.com/googleplay/android-developer/answer/10787469
- What the gardener sends on their own is not collected by the app: a
  backup, a protected backup, a move file or the year's postcard goes only
  where they choose on Android's save screen; a daily calendar visit opens
  the calendar's own new-event screen with fixed text ("Garden time 🦋", the
  time, a daily repeat, how to open the garden or stop the reminders) and is
  added only if they save it there, or, without such a screen, is a calendar
  file they save; the support page's and the comfort
  plan's numbers open the dialler or the messages app; helpline and
  nature-count links open the browser. None of it reaches the developer or
  an SDK in the app.
- Permissions: the app asks for none to reach the camera, photos, location,
  contacts or calendar. Photos come through Android's own picker and the
  calendar visit through the calendar app's own screen. Check the release
  bundle's merged manifest before answering; builds made on 26 and 27
  October 2026 listed only INTERNET, ACCESS_NETWORK_STATE and Play's
  BILLING, plus AndroidX's own receiver permission.
- The garden lock and protected backups encrypt on the device. They are not
  "encryption in transit" and change no answer here.
- Payment details are collected by Google Play directly and need not be
  declared.
- **Google Play Billing Library is an SDK inside the app that reports to
  Google** (it bundles Google's datatransport logger). The app only wakes it
  when the gardener opens the Garden Pass, subscribes, manages it in Google
  Play or has a Pass, but
  whatever it sends counts as collection by an SDK in your app. Before
  answering, open the library's entry in Play SDK Index
  (https://play.google.com/sdks) and declare what it lists. If it lists
  nothing, "No data collected" is accurate.
- Encrypted in transit: yes (Google's libraries use HTTPS). Deletion: data
  lives only on the device; Settings → Delete all local data removes it, with
  its earlier copies, drafts and lock.

**EEA digital content or service:** the Garden Pass is continuing access to
features, which reads as a digital *service*; confirm with Play's definitions:
https://support.google.com/googleplay/android-developer/answer/10463498

**Government, financial, news, health research:** none apply.

## Things Google displays or requires of the developer

- **Closed test before production** (personal accounts created after
  13 Nov 2023): at least 12 testers opted in for 14 continuous days.
  https://support.google.com/googleplay/android-developer/answer/14151465
- **Public contact details:** once an app sells anything, Play shows the
  developer's legal name, full address and email on the listing.
  https://support.google.com/googleplay/android-developer/answer/13628312
- **Device verification** for new personal accounts: sign in to the Play
  Console app on a real, non-rooted Android 10+ phone.
  https://support.google.com/googleplay/android-developer/answer/14316361
- **Service fees.** Review the [current subscription fee schedule](https://support.google.com/googleplay/android-developer/answer/112622)
  and [15% tier enrollment](https://support.google.com/googleplay/android-developer/answer/10632485)
  separately from configuring the subscription and base plans.

## Garden Pass configuration for 4.0

Use the existing draft with application ID `io.github.dionnedeh.butterflygarden`.
The free app has one subscription, `garden_pass`, defined in
[`PassEntitlement.java`](../../android/app/src/main/java/io/github/dionnedeh/butterflygarden/billing/PassEntitlement.java).
Both plans unlock the same features. [D-1](../plans/future-update.md) records
the following amounts without specifying a currency. Confirm the currency,
regions and local price schedule with the owner before entering or activating prices.

| Base plan ID | Auto-renewal period | Amount recorded in D-1 |
| --- | --- | --- |
| `monthly` | One month (`P1M`) | 4.99 |
| `yearly` | One year (`P1Y`) | 49.99 |

No trial or promotional offer is planned. The native plugin accepts only the
two regular renewing plans and sends Play's localized prices and offer tokens
to the app. Test fixtures have no bearing on Console prices. See Google's
[subscription configuration guide](https://support.google.com/googleplay/android-developer/answer/140504).

The Pass includes the Royal Monarch Crown, Aurora Veil, Rainbow Trail and
Celestial Cape, the Twilight Orchard and Cloud Garden scenes and three
personal backdrop slots. They all use one entitlement. Nectar and Stardust
are earned in the garden. Vee Bees are a preview of future work.
No one-time product is on sale. P-23 includes ownership checks for later packs,
whose actual catalog is undecided (D-46). Do not register test fixture IDs.

## Release steps

Before each release, check every number on the support page
(`src/data/support.ts`) on the service's own site, then set
`SUPPORT_CHECKED_ON` to that day: `npm test` fails once a release is dated
(`releasedOn`) more than 30 days after it.

1. Confirm the draft, application ID, payments verification, payout method,
   public contact information and any service-fee enrollment decisions.
   Review the declarations, SDK data disclosures, privacy URL, listing,
   age range and merged release manifest including Play Billing permission.
2. Confirm custody and backup of the authorized upload key and verify
   [Play App Signing](https://developer.android.com/studio/publish/app-signing).
   The main-only `play-release` environment needs `BG_UPLOAD_KEYSTORE_BASE64`,
   `BG_UPLOAD_KEYSTORE_PASSWORD`, `BG_UPLOAD_KEY_ALIAS` and `BG_UPLOAD_KEY_PASSWORD`.
   Keep signing material out of the repository, chat and logs.
3. Obtain the app's public RSA licence key from Play Console when available.
   Put only that one-line public value in
   `android/app/src/main/res/values/garden_pass.xml`. A missing or malformed
   key disables offers and purchases and blocks the normal signing job.
   `node scripts/check-play-release.mjs` runs after Capacitor sync. It checks
   key format and local assets. A real licence-test purchase must prove
   the key matches this app.
4. For an approved manual Android build from reviewed `main`, confirm
   the workflow run number used for `versionCode` exceeds every prior upload.
   If Play requires a first bundle before providing a key, **only for that
   initial internal setup**, the manual workflow has a `setup_only` input.
   It requires an empty key and labels the artifact `setup-only`. Never
   promote that build. Leave the input off for all billing tests and releases.
5. Verify the upload certificate and signatures, review the actual bundle
   and use `android/app/build/outputs/bundle/release/app-release.aab` for Play
   internal testing. The companion APK is at
   `android/app/build/outputs/apk/release/app-release.apk`.
   After a setup-only build, repeat the checks and use a new, higher code
   with the correct key before testing subscriptions.
6. Configure `garden_pass` and activate both base plans above in the intended
   countries. Review grace period, account hold, pause and resubscription
   settings. Match the tester's Play country to an active region.
7. **License testers:** Setup → License testing. Testers buy with test
   payment methods, test subscriptions renew within minutes, and a tester
   can even buy on a sideloaded debug APK from CI as long as the package name
   matches. Google's Play Billing Lab app can force grace period or account
   hold. https://developer.android.com/google/play/billing/test
8. Verify production-access requirements in this account. For personal
   accounts created after 13 November 2023, [Google requires a closed test](https://support.google.com/googleplay/android-developer/answer/14151465)
   with at least 12 continuously opted-in testers for 14 days before applying.

## Device test checklist

What could not be exercised in a container or a desktop browser, so needs a
real phone (ideally one recent and one older, Android 8–10):

To get the app onto the phone, open the newest green run of Actions → Android
app (on `main`, or on a pull request to test its change) and download the
`butterfly-garden-debug-apk` artifact. GitHub zips it, so unzip it to
`app-debug.apk`, copy that to the phone and open it there, allowing installs
from that app when Android asks. The artifact is kept for two weeks. A debug
build is signed with a throwaway key, so uninstall it before installing a
signed build from Play, and the other way round.

- [ ] Launch: cream splash with the icon, then the garden; launcher icon in
      round and squircle masks; themed icon (Android 13+ wallpaper colours)
- [ ] Screen edges: header clear of the status bar and camera cutout in
      portrait and landscape; bottom navigation clear of the gesture bar;
      status-bar icons dark in sunlight mode and light in night mode
- [ ] Back gesture: closes the outfit preview and the image editor; returns
      privacy and notices to Settings, the recap to Today, other pages to the
      garden; from the garden, the app goes to the background and returns
      unchanged
- [ ] Journal and goal fields: the keyboard does not cover what is typed
- [ ] Backup: "Save a backup" opens Android's save screen; saving to
      Downloads and to Google Drive both say "Backup saved"; backing out says
      "No backup was saved"; a garden with three personal backdrops (a backup
      of several MB) saves without the app closing
- [ ] Restore: the picker can select that backup (Downloads and Drive) and
      restores it; a backup made by the web version restores too
- [ ] Personal backdrop: pick a photo, crop, save, reopen the app
- [ ] A chooser put away: in Log a sighting, type a few words, tap "Add a
      photo" and back out of the picker without choosing one; the form stays
      open with the words in it. The same for "Choose a garden image" in
      Add your own backdrop
- [ ] Soundscape stops when the app goes to the background, resumes on return
- [ ] Airplane mode: everything except the Garden Pass works
- [ ] Settings → Open-source notices: both sections open, including
      "Notices from inside Google's libraries"
- [ ] Install the keyed build from Play internal testing with an opted-in
      licence tester. Confirm the selected account and test payment method
      before any checkout. For each plan compare the local price, period and
      renewal terms in the panel and Play sheet. Verify successful initial
      purchase, acknowledgement, renewal, decline, pending completion and
      cancellation, already-owned recovery and a restart during checkout.
- [ ] Try all four outfits, both scenes and three images. Check that grace
      retains access, suspension or expiry hides them without deleting them,
      and recovery restores selections. Verify a backup or account without
      the subscription cannot grant access. Test revocation and refunds.
- [ ] Open subscription management from Settings and the shop. Cancel
      renewal and verify access through the paid period. Test account hold
      and pause, resume through Play and confirm automatic refresh on return.
      Reinstall and open the Pass page to restore. Cold-start offline inside
      and outside the seven-day allowance, then reconnect.
- [ ] Verify the update page appears on an old Android System WebView and
      the app loads with a current WebView. Exercise the lock timeout with
      a file chooser open. Record device, OS, WebView and version code.
- [ ] Without ever opening the Garden Pass, Settings shows "Open the Garden
      Pass to check your subscription" (Play is not asked until then)

Added for 3.1–3.4 and since:

- [ ] Garden lock: Settings → Lock my garden, with a passcode and the
      recovery code written down; "Lock now" shows the lock screen, with the
      status-bar icons readable on it in sunlight and in night mode; the back
      gesture on the lock screen leaves the app, and coming back shows the
      lock screen, never the garden; with "After 1 minute out of sight", the
      app in the background for over a minute opens to the lock screen; it
      opens with the passcode, and with the recovery code
- [ ] Protected backup: "Save a protected backup" opens Android's save screen
      and says it was saved; Restore picks that file, asks for its
      passphrase and restores it; a wrong passphrase says so and replaces
      nothing
- [ ] Calendar reminder, before reminders are announced (c.9 asked for a
      real device): "Add a daily garden visit to my calendar" opens Google
      Calendar's new-event screen filled in with "Garden time 🦋", the chosen
      time and a daily repeat, and nothing from the journal; saved there, the
      event comes back each day and Google Calendar reminds at that time.
      Only where no calendar app on the phone takes a new event this way
      (Google Calendar disabled and no other calendar app, for one), the same
      button saves the reminder's .ics file through Android's save screen and
      says "Calendar file saved"; opening it from Files is offered to
      whatever calendar app the phone has, if any: note what that app does
      with it, without counting it a failure if it does not import the file
- [ ] Sighting photo: "Add a photo, if you like" in Log a sighting, once from
      the camera and once from the gallery; each shows in the field book and
      again after the app is reopened; a photo taken with location on carries
      no location in a backup's copy of it
- [ ] The year's postcard: "Make a postcard", then "Save image" opens
      Android's save screen (GardenFilesPlugin.saveBinaryDocument); the saved
      image appears in Files, or in Photos when saved to Pictures, and opens
- [ ] Numbers: on the support page, a "Call" button opens the dialler with
      the number and a "Text" button the messages app, neither calling nor
      sending by itself; a number in the comfort plan opens the dialler with
      it
- [ ] Links out: a nature-count link in the field book, and "Chat online" or
      "Find a helpline near you" on the support page, open in the phone's
      browser; coming back, the app is as it was
- [ ] Breathing: Breathe with a butterfly with "A soft tone at each turn" on:
      the tone sounds through the speaker and through headphones at each
      turn of the breath, in step with the count

## iPhone PWA checklist

The web version in Safari on an iPhone, added to the Home Screen. Playwright's
WebKit in CI is not Safari on a phone, so these need a real one:

- [ ] Home Screen guide: in Safari, the garden's card shows the three steps
      (Share, then Add to Home Screen, then Add); following them puts the
      garden on the Home Screen, and "Got it" puts the card away for good
- [ ] Offline relaunch: with the garden on the Home Screen, opened once, then
      closed, in airplane mode it opens from the Home Screen icon to the
      garden as it was; with Calm motion off and iOS's Reduce Motion off, the
      butterflies fly
- [ ] Share backup with many photos: in a garden with a field book full of
      photos, "Share backup…" opens the share sheet within the tap's time
      limit, or, where getting it ready took too long, downloads it and says
      so; the shared file restores
- [ ] Calendar reminder: for the morning preset (8:00), or another time
      with a file in `public/reminders/*.ics`, "Add a daily garden visit to
      my calendar" is a plain link to that file, and it opens Calendar's
      add-event sheet with "Garden time 🦋" at that time, every day; added,
      the event reminds at that time
- [ ] Passkey: with the garden lock on, Settings → "Add a passkey…",
      confirmed with Face ID or Touch ID; "Lock now", then unlock with the
      passkey; "Remove the passkey", and the passcode still opens the
      garden
- [ ] Photo sighting: "Add a photo, if you like", once from the camera and
      once from the photo library; each shows in the field book and after the
      garden is closed and opened again from the Home Screen

## Recording a run

Each run of either checklist, with what failed; each failure becomes its own
fix.

| Date | Device model | OS version | Build | Failures |
| --- | --- | --- | --- | --- |
