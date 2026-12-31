# The Butterfly Garden on Google Play

**Status.** The 4.0 release candidate is in preparation. The owner reports
an existing Play Console draft with no uploaded build or subscription yet.
The public licence key is empty. See the [release steps](play-store/README.md#release-steps)
for the first internal bundle and the separate billing checks.
What is left for the first release, 4.0, is in
[plans/4.0-android-packaging.md](plans/4.0-android-packaging.md); the owner's
decisions in section 7 are D-1 to D-3 of
[plans/future-update.md](plans/future-update.md), answered on 3 November 2026.

**Audience:** anyone continuing this work cold. It records what was decided,
why, and what was checked, so the reasoning does not have to be re-derived.

---

## 1. Decisions

| Decision | Choice |
| --- | --- |
| Packaging | **Capacitor.** The built web app is bundled inside the APK and runs in the Android WebView. Not a Trusted Web Activity: that would depend on GitHub Pages hosting, Chrome, and a Digital Asset Links file at the origin root. |
| Application ID | `io.github.dionnedeh.butterflygarden` — permanent once uploaded. |
| Paying for the Garden Pass | **Google Play Billing**, one auto-renewing subscription (`garden_pass`, monthly and yearly base plans). |
| Checking entitlement | **On the device.** No server, no account. Accepted trade-off: a modified APK can bypass it. |
| Stripe | Not in the Android app. A possible later, separate project for the web PWA only (section 6). |
| Builds | **GitHub Actions** on standard `ubuntu-latest` runners — free and unlimited for public repositories (verified against GitHub's billing docs and this repo's own usage records, 28 Sep 2026). Builds can also run in a Claude Code container with `dl.google.com` allowed. |
| Android cloud backup | Off. Device-to-device transfer stays on. |

Decisions still open are listed in section 7.

## 2. Verified facts (28–29 Sep 2026)

- Capacitor 8.5.2: minSdk 24, compile/target SDK 36, Android Gradle Plugin
  8.13.0, Gradle 8.14.3, Java 21.
- Google Play: since 31 Aug 2026 new apps and updates must target API 36, and
  must use Play Billing Library 8 or newer. Latest is 9.1.0.
- Play Billing Library 9.1.0 alone pulls in mismatched Kotlin standard
  libraries (duplicate classes). In this project Capacitor's newer AndroidX
  dependencies resolve them all to Kotlin 2.0.21, so no override is needed;
  a `kotlin-bom` platform constraint is the fix if it ever reappears.
- Maven Central answers `429 Too Many Requests` when Gradle downloads in
  wide parallel from the Claude container; fewer workers plus retries fixes it.
- License testers can buy with test payment methods on **sideloaded debug
  builds**, provided the package name matches an app configured in Play
  Console. Google's Play Billing Lab app can push a test subscription into
  grace period or account hold.
- Google's billing-choice program (own billing, e.g. Stripe, inside the app)
  requires enrolment, eligible countries, a side-by-side choice with Play
  Billing, Play Billing Library 9.1+, and reporting every outside sale to
  Google from a server. Google still charges a service fee on those sales.
- Google's billing security guidance recommends verifying purchases on a
  backend. This app deliberately does not (section 1).
- Play Billing Library 9.1.0 depends on Google's `datatransport` logger
  (CCT backend) and Play services, and its own code logs through it, so the
  library can report to Google over the network. The app therefore creates
  the Billing client only on first use and asks Play only when the gardener
  opens the Garden Pass, subscribes, comes back from Play's subscription
  page, or has a subscription to follow; the
  privacy policy says so. Check Play SDK Index's entry for the library when
  answering the Data safety form.

## 3. Architecture

```
Same React app, two builds
├── npm run build          → the PWA on GitHub Pages (unchanged)
└── npm run build:android  → dist-android/, bundled into the APK
        │
        Capacitor bridge
        ├── @capacitor/app   back button, pause/resume        (official plugin)
        ├── GardenBilling    in this repo → Play Billing Library → Play Store
        └── GardenFiles      in this repo → Android "Save to…" for backups,
                             the year's postcard and calendar files; the
                             calendar's own new-event screen
```

- `src/lib/platform.ts` is the only place that knows which build this is. It
  reads `VITE_PLATFORM`, which `.env.android` sets for `--mode android`.
- The Android build has base path `/`, no service worker, no web manifest,
  and no install or update prompt. Every backdrop ships inside the APK.
- Native code lives in this repository as small plugins rather than
  third-party billing SDKs, which run their own servers and would break the
  "no third party" promise.

## 4. The Garden Pass on Play Billing

**Built.** Native: `android/app/src/main/java/.../billing/` —
`GardenBillingPlugin` (Play Billing Library 9.1), `PassEntitlement` (every
rule), `PackOwnership` (future one-time content packs) and
`PurchaseSignature` (licence-key checks). All three have JVM tests.
Web: `src/lib/playBilling.ts` (typed, validating bridge for the Pass's
state, which start-up needs), `src/lib/passPurchase.ts` (offers, purchase
and Play's subscription page, loaded with the pages that use them),
`src/lib/passEntitlement.ts` (the store), `playProvider` in
`src/lib/gardenPass.ts`, `src/lib/passOffers.ts` (offer wording) and
`src/components/shop/GardenPassPanel.tsx`. Settings has the Garden Pass card
with Play's manage/cancel link, as Play's subscriptions policy requires.

**Needs the licence key** before any purchase can be verified: paste it into
`android/app/src/main/res/values/garden_pass.xml`. Until then the app says the
Pass is not set up and grants nothing.

The boundary in `src/lib/gardenPass.ts` was built for this: every access check
goes through `gardenPassAccess`, and `verified-provider` is the reserved
source for a real purchase.

Native (`GardenBilling`, Java):

- accepts only the auto-renewing `monthly` and `yearly` base plans for
  `garden_pass`, with Play's localised prices, one recurring charge and no trial.
  A missing or malformed key blocks purchase, as does an unknown offer token.
- launches the purchase flow; re-checks on each launch and return to the app
  while it follows a subscription, and on the return from Play's subscription
  page;
- verifies each purchase signature against the app's Play licence public key
  (not a secret);
- acknowledges new purchases (Play refunds anything unacknowledged after
  three days); treats `PENDING` as no access yet;
- opens Play's subscription centre for manage/cancel;
- keeps the last verified result in app-private storage, excluded from
  backups, honoured for up to 7 days when Play cannot be reached, never for
  someone who was never verified;
- makes room for one-time content packs beside the subscription (none is
  sold in 4.0): each time Play is asked about the Pass it is asked about
  one-time purchases too, and at no other moment; each is verified and
  acknowledged, never consumed, and what is owned is kept by product id in
  the same app-private storage, so the app knows it at start-up without
  asking Play and a new install gets it back when the Garden Pass is opened
  (`PackOwnership`). Owning a pack never makes start-up ask Play.
- uses a recent verified subscription at launch under the same seven-day
  rule and replaces it when Play answers. Subscription status is delivered
  before the separate pack query, which cannot grant a Pass.

Web side: a Play provider with source `verified-provider`, and a small store
so the tree re-renders when entitlement changes. Entitlement is never read
from `AppState` or a backup file.

When the Pass lapses nothing is deleted: pass outfits, scenes and personal
images stop rendering and free defaults show, until access returns.

## 5. Phases

Each phase is verified with the four checks in `CLAUDE.md`; from phase 1 on
also Android lint, JVM unit tests and a debug build.

0. **Groundwork.** Done. Platform switch, `build:android`, base-relative
   icons, this document. The web build output is byte-for-byte unchanged.
1. **Android shell.** Done. Capacitor at pinned versions, committed
   `android/` project, manifest and WebView hardening, R8, icons and splash,
   SDK setup script, `android.yml` workflow.
2. **Native feel.** Done. Back button, backups through Android's save dialog,
   lifecycle pausing, edge-to-edge insets, Android wording, About section,
   release signing through a GitHub environment.
3. **Garden Pass.** Built (section 4); it grants nothing until the licence key
   is in place.
4. **Store readiness.** Done, as drafts for the owner: privacy policy page
   (`public/privacy.html`), listing text, screenshots, Play Console answers
   and third-party notices (`docs/play-store/README.md`). The listing text was
   rewritten for 4.0 on 29 November 2026 to cover the features since 3.0. The
   refreshed Play screenshots show the redesigned garden in a desktop browser.
5. **Release candidate.** Under way. The manual `release` job in `android.yml`
   is configured to produce a signed bundle using the `play-release`
   environment. It checks that every synced web asset matches the fresh
   Android build and requires a public licence key unless the owner explicitly
   selects first-upload setup. The features since 3.0 (breathing, the comfort
   plan, calendar reminders, sightings, the postcard, the lock, protected
   backups and the move file) are tested in the `android-webview` e2e project
   (`e2e/android.spec.ts`), where Capacitor's plugins fall back to their web
   versions; what only a phone can show is on the device checklist. CI's
   emulator job also installs the debug APK on an Android 16 emulator, walks
   through a first visit, the back gesture and a cold start, and fails on a
   crash, an uncaught error or any network request
   (`scripts/android-smoke-test.mjs`); its screenshots are in the
   `butterfly-garden-emulator-screenshots` artifact. Left,
   to verify are upload signing, the app's licence key and Play products
   (section 7), and the device checklist in
   `docs/play-store/README.md` on a recent and an older phone, each failure
   becoming its own fix. The privacy policy's wording was approved as written
   on 3 November 2026 (D-6 of [plans/future-update.md](plans/future-update.md)).

## 6. Stripe (not scheduled)

Stripe on the web PWA would need a small server holding the Stripe secret
key, a licence key or account to recognise the buyer, periodic renewal
checks from the app, new privacy wording, and the owner acting as merchant of
record for sales tax. It would slot in as a second Pass provider without
touching the Play work. Whether the Android app may honour a web-bought Pass
needs a Play policy check before it is built.

## 7. Open items owned by the developer

- Confirm the account's production-access requirements, payments readiness,
  payout details and public developer contact information.
- Upload key, created locally with `keytool`, stored as GitHub environment
  secrets — never in the repository or a chat.
- Subscription price, plans and any free trial. *Answered 3 November 2026
  (D-1): 4.99 a month and 49.99 a year, with no free trial; one-time content
  packs come in later updates, and 4.0 makes room for them.*
- Whether the web PWA keeps the free Pass preview after launch
  (recommendation: turn it off). *Answered 3 November 2026 (D-2): off.*
- Target audience age (recommendation: 13 and over, to stay outside the
  Families policy). *Answered 3 November 2026 (D-3): 13 and over.*
