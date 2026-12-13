# Travel converter

A phone app (a website you can install) that converts any currency into HKD, SGD, AUD and USD at once,
and shows which of the four is the best one to spend right now.

## What each file does

| File | Job |
|---|---|
| `index.html` | The skeleton and the styling: the boxes, labels, colours and phone layout. |
| `app.js` | The brain: loads the rates, works out every number, draws the charts. |
| `data.json` | One year of daily exchange rates. Updated by the robot below. |
| `sw.js` | The service worker: saves copies of everything so the app works offline. |
| `manifest.webmanifest` + `icons/` | Lets your phone install it with its own icon, like a normal app. |
| `scripts/update_rates.py` | Downloads the newest rates and adds them to `data.json`. |
| `.github/workflows/update-rates.yml` | Tells GitHub to run that script every morning. |

## How the rates stay fresh

1. Every day at 09:15 Singapore time, GitHub runs `update_rates.py`, which saves the new day into `data.json`.
2. When you open the app online, it also grabs the very latest rates directly.
3. When you're offline, `sw.js` serves the copy saved last time you were online.

Rates come from the free, open [fawazahmed0 exchange-api](https://github.com/fawazahmed0/exchange-api).
