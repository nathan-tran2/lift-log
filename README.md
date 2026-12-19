# Lift log

A single-page workout logger built for a home upper-body program (PowerBlocks up to 50 lb, bench, pull-up bar, stools for dips).

## Features

- **Flexible weekly program** that resets every Monday. Do the days in order and the app picks the next one, following any moves or skips you make on the Calendar.
- **Program builder:** save, edit, duplicate and switch training blocks (Weightlifting meet prep and Upper/lower templates included). Loads can be lb, a % of your max, or bodyweight. Each workout keeps a snapshot of what was planned.
- **Weightlifting mode** for snatch and clean & jerk: kg loads from your maxes, clean / rough / miss for every attempt with miss reasons, make rates by intensity, and session templates.
- **Ready check** before each workout (sleep, energy, soreness, stress, ankle) that scales the day's targets.
- **Adaptive next-set suggestions** from your last set's weight, reps, and RPE. It tells you to go up, drop weight, add reps, or repeat, and respects the 50 lb dumbbell cap.
- **Per-set RPE**, auto-save per exercise, notes, and session RPE.
- **Calendar** as a training week: completed workouts, planned days from your active block and training days, sports, and rest days. Tap a day to log it, skip or move a workout, make it a rest day, or log basketball and other sports. Session history with PR badges, edit, and delete sits below.
- **Progress** charts: estimated 1RM or reps per exercise, weekly volume, a PR table, and bodyweight.
- **Borrowed from Endless Strength:** a warm-up card for each day, ⇄ swap for PowerBlock-friendly alternatives, ↑ ↓ reordering, per-exercise notes, a barbell maxes table with kg/lb and a percentage chart, recent PRs, a printable program, and a help page.
- **Coach** tab: status tiles (lifting, training load as an acute:chronic ratio, readiness, bodyweight trend, food, strength), a sports and activity log, food logging with MyFitnessPal CSV import, and an AI weekly check-in plus ask-your-coach box (runs on the viewer's Claude account inside the artifact). The coach sees your training week and blocks, weightlifting make rates, and your own video notes. It only treats RPEs you typed as reported, not ones auto-filled by tapping ✓. On the web version, a meter shows how many coach requests you have left today.
- **Photos and videos per set** with a viewer for 0.25× / 0.5× playback, frame-by-frame steps, side-by-side compare from start marks, and technique notes.

## How it runs

| File | What it does |
|---|---|
| `index.html` | Markup and styles |
| `app.js` | The app (identical to the Claude artifact's code) |
| `claude-client.js` | `ClaudeClient`, the wrapper every AI call goes through |
| `backend.js` | Supabase accounts (Google or email link), per-user storage, photo/video uploads |
| `config.js` | Your Supabase URL and anon key |
| `supabase/schema.sql` | Tables, Row Level Security, the daily AI cap, and the private `media` bucket |
| `supabase/functions/coach/index.ts` | Server-side Claude wrapper: holds the Anthropic key, checks sign-in, enforces the per-user daily cap and a site-wide daily spending cap, streams replies |

No build step. In Claude, the artifact runs the same `app.js` against Claude's own database, file storage and AI. On GitHub Pages, `backend.js` provides the same interface on top of Supabase. With `config.js` left blank, the app still works and saves to the browser only.

## Setting up accounts (one time)

1. **Supabase project.** Create a free project at supabase.com. In **SQL Editor**, paste and run `supabase/schema.sql`.
2. **Google sign-in.** In Google Cloud Console, create an OAuth client (Web application) with the redirect URI Supabase shows under **Authentication › Sign In / Providers › Google**. Paste the client ID and secret into that Supabase page and turn Google on.
3. **Redirects.** In **Authentication › URL Configuration**, set Site URL to `https://nathan-tran2.github.io/lift-log/` and add it under Redirect URLs.
4. **Coach function.** Deploy `supabase/functions/coach` (dashboard **Edge Functions › Deploy a new function**, or `supabase functions deploy coach`). Under **Edge Functions › Secrets**, add `ANTHROPIC_API_KEY`. Optional: `COACH_DAILY_CAP` (default 20), `COACH_SITE_DAILY_CENTS` (site-wide spending cap in US cents per day, default 200 = $2), `COACH_MODEL` (default `claude-sonnet-5-5`), `ALLOWED_ORIGINS` (default `https://nathan-tran2.github.io`).
5. **Config.** Put the project URL and anon public key (**Project Settings › API**) in `config.js` and commit it.

Then open the site, sign in, and use **Help › Your data › Import a backup** to bring in a backup downloaded from the Claude version.

## Privacy and limits

- Every row and file is private to its owner through Row Level Security; the anon key in `config.js` can't read anyone else's data.
- Photos and videos go to a private bucket and are shown through short-lived signed links. 50 MB per file on the web version, 32 MB inside Claude. Each clip can be linked to a set and carry technique notes. The viewer plays at 0.25× or 0.5×, steps frame by frame, and compares two clips side by side from start marks you set. Deleting a clip removes the stored file once no workout links to it.
- Your Anthropic key only ever lives in the Supabase secret store. Each signed-in user gets `COACH_DAILY_CAP` coach requests a day, reset at midnight Eastern, and the Coach tab shows how many are left. Across all users, the coach stops for the day once Claude spending reaches `COACH_SITE_DAILY_CENTS`: each request reserves its worst-case cost before calling Claude, then settles to the real token cost. The usage tables are service-role only.

## Accessibility (CSC 454 checklist)

- Atkinson Hyperlegible for body text, chosen for low-vision legibility.
- WCAG 2.1 AA color contrast in light and dark mode. Every tab passes an axe-core audit (wcag2a, wcag2aa, wcag21aa) with zero violations.
- Tap targets are at least 44 × 44 px, every input and icon button has a label, and focus is moved sensibly after reordering, swapping and deleting.
- Nielsen's heuristics: next set highlighted and a status line (visibility of system status), targets shown next to last time's numbers (recognition over recall), confirm before every delete (error prevention), swaps that can be reversed (user control), one delete pattern everywhere (consistency), and a built-in help page (help and documentation).
- AI help is reachable from the Log tab (Ask coach), not only buried in the Coach tab.

## ClaudeClient

Every AI call goes through one wrapper class in `claude-client.js`, so the coach works everywhere:

| Where the app runs | Backend | Who pays |
|---|---|---|
| Inside Claude (the artifact) | The artifact's `sample` capability | Your Claude plan |
| GitHub Pages, signed in | The `coach` Edge Function (server-side wrapper) | The site owner's key, capped per user per day |
| Anywhere, with a key pasted in | Anthropic Messages API, called from the browser | That user's own key |

```js
const ai = new ClaudeClient();
await ai.init();                       // "artifact", "api", "proxy", or null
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

## Changelog

**Dec 18–19, 2026 (12-hour improvement run, with reviews from ChatGPT)**
- Weightlifting mode: kg loads from maxes, clean / rough / miss per attempt, miss reasons, make rates by intensity, templates.
- Program builder: saved training blocks under `lists/programs`, a prescription snapshot in each session, stable day ids, % and bodyweight loads.
- Coach: per-user daily request meter, site-wide daily spending cap in the coach function (reserve worst case, settle to real token cost), training blocks, planned-vs-done, make rates and video notes in the coach's data, and auto-filled RPEs no longer counted as reported.
- Video: clips linked to sets, slow motion, frame stepping at the clip's real frame rate, synced side-by-side compare, technique notes, deleting a clip removes the stored file.
- Calendar: a training week with planned, done, sports and rest days; skip, move, rest and train-on-a-rest-day per week with undo; training days per program; sports logged from a day.
- QA: every tab, every dialog and the sign-in screen pass axe (WCAG 2.1 AA) in light and dark themes; the app opens offline.
