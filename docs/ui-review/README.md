# The Butterfly Garden • UI review

Select any image to see it at full size. The phone views use a 390 × 844 viewport. The two earlier views come from the web app at `0bb6458`. The new views show the Android web bundle in Chromium with reduced motion and sample data. The mature garden has six flowering plants and four companions. These are browser captures, so Android system bars and native dialogs are outside the frame.

## First visit

| Before · Welcome | After · Welcome |
| --- | --- |
| [<img src="./previous-welcome.jpg" alt="The original welcome card over the meadow" width="310">](./previous-welcome.jpg) | [<img src="./welcome.jpg" alt="A monarch over the garden path and a full-width Enter the garden button" width="310">](./welcome.jpg) |

| Before · First visit | After · First visit |
| --- | --- |
| [<img src="./previous-garden.jpg" alt="Garden title over the original scene and a separate planting panel" width="310">](./previous-garden.jpg) | [<img src="./first.jpg" alt="Garden name and date above the painting, with the seed count and shortcuts below" width="310">](./first.jpg) |

## A garden in bloom

| Sunlight | Night |
| --- | --- |
| [<img src="./garden.jpg" alt="Four companions and Marigold above the flower bed in daylight" width="310">](./garden.jpg) | [<img src="./night.jpg" alt="The same garden in moonlight with mint controls" width="310">](./night.jpg) |

| Today | Care |
| --- | --- |
| [<img src="./today.jpg" alt="Six illustrated weather choices and space for a note" width="310">](./today.jpg) | [<img src="./care.jpg" alt="Sol the caterpillar and the four life stages" width="310">](./care.jpg) |

| Journal | Shop |
| --- | --- |
| [<img src="./journal.jpg" alt="Letters, butterfly field notes and a weekly summary" width="310">](./journal.jpg) | [<img src="./shop.jpg" alt="Illustrated care supplies with quantity buttons and nectar prices" width="310">](./shop.jpg) |

[See the shop on a 320 × 640 screen](./narrow-shop.jpg). The illustration moves beside the description to keep the three quantity buttons together.

## Wide layout

[![The garden at 1440 × 935, with all eight sections in the header](./desktop.jpg)](./desktop.jpg)

## Try the interactions

- **On Android**, open the pull request’s **Android app** workflow run. After the build uploads its artifacts, download `butterfly-garden-debug-apk` from the run summary. The emulator screenshots are a separate artifact.
- **In a browser**, check out this branch, use Node 24, run `npm ci` and then `npm run dev`. Open the local URL Vite prints in a fresh browser profile to see the welcome screen.

Tap Marigold in flight, switch the garden to night, then use **Check in** to reach the weather choices. Under **More → Settings → Garden motion**, compare full, calm and reduced motion. The butterflies use SVG layers with CSS perspective, so their wings fold independently without a 3D engine.
