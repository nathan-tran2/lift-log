# Lift log

A single-page workout logger built for a home upper-body program (PowerBlocks up to 50 lb, bench, pull-up bar, stools for dips).

## Features

- **Flexible weekly program** that resets every Monday. Do the days in order and the app picks the next one.
- **Ready check** before each workout (sleep, energy, soreness, stress, ankle) that scales the day's targets.
- **Adaptive next-set suggestions** from your last set's weight, reps, and RPE. It tells you to go up, drop weight, add reps, or repeat, and respects the 50 lb dumbbell cap.
- **Per-set RPE**, auto-save per exercise, notes, and session RPE.
- **Calendar** with session history, PR badges, and edit or delete.
- **Progress** charts: estimated 1RM or reps per exercise, weekly volume, a PR table, and bodyweight.
- **Borrowed from Endless Strength:** a warm-up card for each day, ⇄ swap for PowerBlock-friendly alternatives, ↑ ↓ reordering, per-exercise notes, a barbell maxes table with kg/lb and a percentage chart, recent PRs, a printable program, and a help page.
- **Coach** tab: status tiles (lifting, training load as an acute:chronic ratio, readiness, bodyweight trend, food, strength), a sports and activity log, food logging with MyFitnessPal CSV import, and an AI weekly check-in plus ask-your-coach box (runs on the viewer's Claude account inside the artifact).

## How it runs

`index.html` holds the markup and styles, `claude-client.js` holds the Claude wrapper, and `app.js` holds the app. No build step: open `index.html` in a browser. The live Claude artifact is the same code with `app.js` inlined into one file.

The live copy runs as a Claude artifact, where workouts sync through the artifact's private database. Opened anywhere else, the app falls back to saving in the browser's `localStorage`, so data stays on that device only.

## Accessibility (CSC 454 checklist)

- Atkinson Hyperlegible for body text, chosen for low-vision legibility.
- WCAG 2.1 AA color contrast in light and dark mode. Every tab passes an axe-core audit (wcag2a, wcag2aa, wcag21aa) with zero violations.
- Tap targets are at least 44 × 44 px, every input and icon button has a label, and focus is moved sensibly after reordering, swapping and deleting.
- Nielsen's heuristics: next set highlighted and a status line (visibility of system status), targets shown next to last time's numbers (recognition over recall), confirm before every delete (error prevention), swaps that can be reversed (user control), one delete pattern everywhere (consistency), and a built-in help page (help and documentation).
- AI help is reachable from the Log tab (Ask coach), not only buried in the Coach tab.

## ClaudeClient

Every AI call goes through one wrapper class in `claude-client.js`, so the coach works in two places:

| Where the app runs | Backend | Who pays |
|---|---|---|
| Inside Claude (the artifact) | The artifact's `sample` capability | Your Claude plan |
| Anywhere else (GitHub Pages, local file) | Anthropic Messages API, called from the browser | Your Anthropic API key |

```js
const ai = new ClaudeClient();
await ai.init();                       // "artifact", "api", or null
ai.setKey("sk-ant-...", "claude-sonnet-5-5");  // only needed outside Claude
const text = await ai.text("Should I push bench today?", { system, onText, signal });
const report = await ai.json(prompt);  // parsed JSON
```

Both backends stream text through `onText({text, delta})`, accept an `AbortSignal`, and reject with the same `{code, message, text?}` shape (`bad_key`, `rate_limited`, `invalid_json`, `cancelled`, `upstream_error`, …). Outside Claude the key is kept in `localStorage` and sent straight to `api.anthropic.com` with the `anthropic-dangerous-direct-browser-access` header, so only use your own key on your own device.

## Estimating strength

Each set is turned into an estimated 1-rep max with the Epley formula plus reps in reserve:

```
e1RM = weight × (1 + (reps + (10 − RPE)) / 30)
```

Suggestions then account for readiness, about 1.5% fatigue per set, and 2.5 lb jumps.
