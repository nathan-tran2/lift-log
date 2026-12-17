# Lift log

A single-page workout logger built for a home upper-body program (PowerBlocks up to 50 lb, bench, pull-up bar, stools for dips).

## Features

- **Flexible weekly program** that resets every Monday. Do the days in order and the app picks the next one.
- **Ready check** before each workout (sleep, energy, soreness, stress, ankle) that scales the day's targets.
- **Adaptive next-set suggestions** from your last set's weight, reps, and RPE. It tells you to go up, drop weight, add reps, or repeat, and respects the 50 lb dumbbell cap.
- **Per-set RPE**, auto-save per exercise, notes, and session RPE.
- **Calendar** with session history, PR badges, and edit or delete.
- **Progress** charts: estimated 1RM or reps per exercise, weekly volume, a PR table, and bodyweight.
- **Coach** tab: status tiles (lifting, training load as an acute:chronic ratio, readiness, bodyweight trend, food, strength), a sports and activity log, food logging with MyFitnessPal CSV import, and an AI weekly check-in plus ask-your-coach box (runs on the viewer's Claude account inside the artifact).

## How it runs

`index.html` holds the markup and styles, and `app.js` holds the app. No build step: open `index.html` in a browser. The live Claude artifact is the same code with `app.js` inlined into one file.

The live copy runs as a Claude artifact, where workouts sync through the artifact's private database. Opened anywhere else, the app falls back to saving in the browser's `localStorage`, so data stays on that device only.

## Estimating strength

Each set is turned into an estimated 1-rep max with the Epley formula plus reps in reserve:

```
e1RM = weight × (1 + (reps + (10 − RPE)) / 30)
```

Suggestions then account for readiness, about 1.5% fatigue per set, and 2.5 lb jumps.
