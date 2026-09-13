# Workout Tracker — Design Spec

A hand-off document you can give to Claude Code to build the app.

We will name the app SetStacker

## 1. Routine/Exercise YAML Schema

One file per routine, e.g. `routines/push-day.yaml`. A routine is a list
of **items**, where each item is either a plain `exercise` or a
`superset`. A superset has a `sets` count and its own list of items — so
supersets can nest, and "regular sets" are just modeled as a superset of
one exercise.

```yaml
id: push-day
name: Push Day
items:
  - type: exercise
    id: warmup-row
    name: Warmup Row
    fields: [distance, time]
    timer:
      mode: stopwatch

  - type: superset
    id: chest-shoulders
    sets: 3
    exercises:
      - id: bench-press
        name: Bench Press
        fields: [weight, reps]
        rest_seconds: 20    # optional — rest after THIS exercise, before the next one
      - id: shoulder-press
        name: Shoulder Press
        fields: [weight, reps]
        rest_seconds: 60    # rest after the last exercise in a round is rest before the NEXT round

  - type: superset
    id: giant-set
    sets: 2
    exercises:
      - type: superset       # nested superset: 2 rounds of pushup/dip,
        sets: 2               # repeated as one unit, twice, inside the outer superset
        exercises:
          - id: pushup
            name: Pushup
            fields: [reps]
          - id: dip
            name: Dip
            fields: [reps]
      - id: plank
        name: Plank
        fields: []
        timer:
          mode: countdown
          seconds: 45

  - type: exercise
    id: rowing-sprint
    name: Rowing Sprint
    fields: [distance]
    timer:
      mode: countdown
      seconds: 120
```

**Field types** (`fields` list, any subset, any order):
`weight`, `reps`, `time`, `distance` — each renders a labeled numeric input.
Units (kg/lb, sec/min, km/mi) are a single global setting in `config.yaml`,
not per-exercise, to keep things simple.

**Timer modes** (`timer.mode`, optional):
- *(omitted)* — A clock runs up, starting immediately after the exercise loads
- `stopwatch_auto` — starts counting up starting immediately after the exercise loads;
  a Stop button captures the elapsed time (optionally auto-filling a
  `time` field via `auto_fill`).
- `stopwatch` — starts counting up starting after the user presses a Start button;
  a Stop button captures the elapsed time (optionally auto-filling a
  `time` field via `auto_fill`).
- `countdown_auto` — counts down from `seconds` starting immediately when the exercise loads; auto-advances to the next exercise (or next set) when it hits zero, with a sound/vibration cue.
- `countdown` — counts down from `seconds` starting when the user presses start; auto-advances to the next exercise (or next set) when it hits zero, with a sound/vibration cue.

**Supersets**: `sets: N` means "loop this item's `exercises` list N
times, in order, before moving on." Rest lives only on exercises, same
as anywhere else in a routine — `rest_seconds` on an exercise shows a
countdown right after it, before the next step (whatever that next step
is: the next exercise in the same round, or the first exercise of the
next round if this was the last one). If you want a dedicated rest
between two exercises in a round — e.g. bench, rest, pull-up, rest —
just add a plain `exercise` item with no `fields`, a `countdown` timer,
and a name like "Rest" wherever you want it, the same way the `plank`
example above works.

A superset's `exercises` list can itself contain `type: superset` items,
nested as deep as you want — the runner just needs a recursive "walk"
instead of a single loop, described below.

A top-level `config.yaml` can hold your unit preferences and maybe a list
of routine filenames to show on the home screen.

## 2. Data flow inside the app

```
Home screen (list of routines, read from routines/*.yaml)
   → tap a routine
   → Workout Runner:
        - recursively flattens routine.items into an ordered "step" list:
            walk(item):
              if item.type == "exercise":
                emit one step
                if item.rest_seconds: emit a rest step right after it
              if item.type == "superset":
                repeat item.sets times:
                  for child in item.exercises: walk(child)
        - renders current step's form + timer per the schema
        - "Next" commits the entered values to a session log and
          advances the index
        - on last step → Summary screen → save to history
```

Keeping the "flatten to steps" logic as one pure, recursive function
means the runner itself stays a dumb state machine: `currentStepIndex`,
`values{}`, `timerState`. That's the part most worth getting right first.
Since the flattened list already knows exactly which round/rep it came
from, the runner can show progress like "Bench Press — Round 2 of 3"
without needing to track loop state itself.

## 3. Suggested folder structure (PWA)

```
workout-tracker/
├── index.html
├── manifest.json          # PWA metadata (name, icons, start_url)
├── sw.js                  # service worker, caches app shell for offline use
├── src/
│   ├── app.js             # boot, routing between Home / Runner / Summary
│   ├── runner.js          # the step state machine + timer logic
│   ├── timer.js           # stopwatch/countdown, start/stop/tick
│   ├── schema.js          # YAML → internal step list (the "flatten" fn)
│   ├── storage.js         # localStorage/IndexedDB for history
│   └── ui/                # small render functions per field/timer type
├── routines/
│   ├── push-day.yaml
│   ├── leg-day.yaml
│   └── config.yaml
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── vendor/
    └── yaml.min.js        # tiny YAML parser (or you write routines as JSON
                            # instead and skip this entirely)
```

Two things worth deciding up front with Claude Code:

1. **YAML vs JSON for routines** — YAML is nicer to hand-edit, but needs a
   parser bundled (or a build step to convert to JSON). If you don't mind
   slightly uglier files, plain JSON needs zero extra library and is one
   less moving part in a "lightweight" app.
2. **History storage** — `localStorage`/IndexedDB is simplest and keeps
   everything client-side with no server. If you want workout history
   accessible from more than one device, you'd want a small sync backend
   instead — worth deciding now since it changes the storage layer.

## 4. PWA install essentials

- `manifest.json` needs `name`, `short_name`, `start_url`, `display: "standalone"`, and icon entries — this is what makes "Add to Home Screen" behave like a real app instead of opening Safari chrome.
- `sw.js` just needs to cache the app shell (HTML/JS/CSS/icons) on install so it opens instantly and works with no signal mid-workout.
- Serve over HTTPS (Cloudflare Pages / Netlify / GitHub Pages all work and are free) for the install prompt and service worker to be allowed at all.

## 5. Export / Import (backup to laptop)

Since history lives in localStorage/IndexedDB with no server, backup is a
manual export/import pair rather than automatic sync.

**Export**: serialize the full history to a single JSON file and trigger
a browser download (or use the Web Share API instead of a plain download
link, for a nicer flow — it opens the native iOS share sheet so you can
AirDrop straight to your laptop, save to a specific Files folder, etc.).
We prefer the web share api here.

**Import**: a file picker that reads a JSON file back in and merges (or
replaces) it into local storage — same shape as what Export produced, so
it doubles as a way to move history to a new phone or recover from
cleared browser data.

**Getting the file to your laptop**: on iOS, a downloaded file lands in
the Files app. If iCloud Drive is on, it's already synced to your laptop.
Otherwise, AirDrop it from the Files app, or connect the phone and grab
it in Finder.

**Suggested export format**:

```json
{
  "exported_at": "2026-09-13T12:00:00Z",
  "app_version": "1.0",
  "history": [
    {
      "routine_id": "push-day",
      "started_at": "2026-09-12T18:03:00Z",
      "completed_at": "2026-09-12T18:47:00Z",
      "steps": [
        { "exercise_id": "bench-press", "round": 1, "values": { "weight": 135, "reps": 8 } }
      ]
    }
  ]
}
```

Note: this only covers *history*. Routine YAML/JSON files already live on
your desktop as the source of truth, so they don't need export/import —
just re-deploy/re-copy them to the app when you edit one.
