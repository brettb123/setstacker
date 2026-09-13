# SetStacker — Workout Tracker PWA

A lightweight, offline-capable workout tracker built as a Progressive Web App (PWA). Define your routines in JSON, track your workouts with timers, and sync data across devices using export/import.

## Features

- **No server required** — Everything runs in your browser
- **Offline-capable** — Install as a native app with service worker caching
- **Nested supersets** — Build complex routines with sets and exercises
- **Multiple timer modes** — Stopwatch, countdown, with auto-advance options
- **History tracking** — All workouts saved locally
- **Export/import** — Backup and merge workouts from multiple devices

## Quick Start

### Installation

1. Clone or download this repo
2. Serve over HTTPS (required for PWA):
   - **Local dev**: `python3 -m http.server 8000` (then navigate to `http://localhost:8000`)
   - **Deploy**: Cloudflare Pages, Netlify, or GitHub Pages (all free and automatic HTTPS)
3. **Install as app**: On iOS/Android, tap "Add to Home Screen" in Safari/Chrome

### First Workout

1. Open the app → tap **Start** on "Push Day"
2. Enter reps/weight as prompted
3. Use **Skip** to move through exercises quickly, or use timers
4. When done → **Summary** screen saves your workout automatically

## Creating Workout Routines

Routines are JSON files stored in the `routines/` folder. Each file defines a complete workout.

### Basic Structure

```json
{
  "id": "push-day",
  "name": "Push Day",
  "items": [
    { "type": "exercise", "id": "warmup", "name": "Warmup Row", "fields": ["distance", "time"] },
    { "type": "superset", "id": "main", "sets": 3, "exercises": [...] }
  ]
}
```

### Field Reference

#### Top-level fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique identifier (used in history export) |
| `name` | string | Yes | Display name shown in the home screen |
| `items` | array | Yes | List of exercises and supersets (in order) |

#### Exercise item

```json
{
  "type": "exercise",
  "id": "bench-press",
  "name": "Bench Press",
  "fields": ["weight", "reps"],
  "rest_seconds": 20,
  "timer": { "mode": "stopwatch" }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | Always `"exercise"` |
| `id` | string | Yes | Unique identifier for this exercise |
| `name` | string | Yes | Display name (shown on step card) |
| `fields` | array | No | Data to capture (see [Field Types](#field-types) below) |
| `rest_seconds` | number | No | Countdown timer before next step (20 = 20 seconds rest) |
| `timer` | object | No | Timer configuration (see [Timer Modes](#timer-modes) below) |

#### Superset item

A superset repeats a group of exercises N times before moving on.

```json
{
  "type": "superset",
  "id": "chest-shoulders",
  "sets": 3,
  "exercises": [
    { "type": "exercise", "id": "bench-press", ... },
    { "type": "exercise", "id": "shoulder-press", ... }
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | Always `"superset"` |
| `id` | string | Yes | Unique identifier for this superset |
| `sets` | number | Yes | How many times to repeat the exercises list |
| `exercises` | array | Yes | List of exercises (or nested supersets) to repeat |

**Supersets can be nested** — a superset's `exercises` array can contain other supersets.

### Field Types

When you add a field to an exercise, it renders as a labeled number input. Available field types:

| Field | Label | Unit Setting | Example |
|-------|-------|---------------|---------|
| `weight` | Weight | lb / kg | 185 |
| `reps` | Reps | (unitless) | 8 |
| `time` | Time | sec / min | 45 |
| `distance` | Distance | mi / km | 2.5 |

**Unit preferences** are global (set once in `routines/config.json`), not per-exercise.

### Timer Modes

Each exercise can have an optional timer. If no timer is specified, the step just shows the data entry fields.

| Mode | Behavior | When to use |
|------|----------|------------|
| *(omitted)* | No timer | Quick exercises, just data entry |
| `stopwatch` | Tap Start, then Stop (user controls) | Free-form timing (warm-ups, stretches) |
| `stopwatch_auto` | Auto-starts on load, tap Stop to capture time | Auto-fill a `time` field |
| `countdown` | Tap Start, counts down from `seconds`, tap Next/auto-advances at zero | Timed holds (planks) |
| `countdown_auto` | Auto-starts countdown, auto-advances at zero | Rest periods, structured intervals |

#### Timer configuration

```json
{
  "timer": {
    "mode": "countdown",
    "seconds": 45
  }
}
```

For `countdown` and `countdown_auto` modes, include `seconds`. For stopwatch modes, omit `seconds`.

### Rest Periods

**Option 1: Automatic rest step** — Add `rest_seconds` to an exercise. The app creates a separate rest step automatically.

```json
{
  "type": "exercise",
  "id": "bench-press",
  "name": "Bench Press",
  "fields": ["weight", "reps"],
  "rest_seconds": 60
}
```

**Option 2: Explicit rest exercise** — Add a dedicated exercise with a countdown timer.

```json
{
  "type": "exercise",
  "id": "rest",
  "name": "Rest",
  "fields": [],
  "timer": { "mode": "countdown", "seconds": 60 }
}
```

Use Option 1 for simple supersets. Use Option 2 if you want precise control over placement (e.g., rest between specific pairs).

---

## Complete Example: Push Day

```json
{
  "id": "push-day",
  "name": "Push Day",
  "items": [
    {
      "type": "exercise",
      "id": "warmup-row",
      "name": "Warmup Row",
      "fields": ["distance", "time"],
      "timer": { "mode": "stopwatch" }
    },
    {
      "type": "superset",
      "id": "chest-shoulders",
      "sets": 3,
      "exercises": [
        {
          "type": "exercise",
          "id": "bench-press",
          "name": "Bench Press",
          "fields": ["weight", "reps"],
          "rest_seconds": 20
        },
        {
          "type": "exercise",
          "id": "shoulder-press",
          "name": "Shoulder Press",
          "fields": ["weight", "reps"],
          "rest_seconds": 60
        }
      ]
    },
    {
      "type": "superset",
      "id": "accessories",
      "sets": 2,
      "exercises": [
        {
          "type": "superset",
          "sets": 2,
          "exercises": [
            {
              "type": "exercise",
              "id": "pushup",
              "name": "Pushup",
              "fields": ["reps"]
            },
            {
              "type": "exercise",
              "id": "dip",
              "name": "Dip",
              "fields": ["reps"]
            }
          ]
        },
        {
          "type": "exercise",
          "id": "plank",
          "name": "Plank",
          "fields": [],
          "timer": { "mode": "countdown", "seconds": 45 }
        }
      ]
    }
  ]
}
```

This creates a 24-step workout:
- Step 1: Warmup Row (stopwatch)
- Step 2: Bench Press (set 1)
- Step 3: Rest (20s)
- Step 4: Shoulder Press (set 1)
- Step 5: Rest (60s)
- Steps 6-11: Repeat for sets 2 & 3
- Steps 12-23: Nested superset (pushup/dip × 2 rounds, repeated 2 times total, plank after each round)
- Total: 24 steps

---

## Configuration

### `routines/config.json`

Global settings for units and which routines to display:

```json
{
  "unit_system": "imperial",
  "weight_unit": "lb",
  "distance_unit": "mi",
  "time_unit": "sec",
  "routines": ["push-day", "leg-day", "pull-day"]
}
```

| Field | Values | Description |
|-------|--------|-------------|
| `unit_system` | `"imperial"` or `"metric"` | Determines labels (lb vs kg, mi vs km, etc.) |
| `weight_unit` | `"lb"` or `"kg"` | Weight display unit |
| `distance_unit` | `"mi"` or `"km"` | Distance display unit |
| `time_unit` | `"sec"` or `"min"` | Time display unit |
| `routines` | array of strings | Routine IDs to show on home screen (file names without `.json`) |

---

## Tracking & History

### Viewing History

Workouts are automatically saved when you complete them. They're stored in your browser's localStorage as JSON.

### Export History

1. Home screen → **Export History**
2. A JSON file downloads with all your workouts

**Export format:**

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
        { "exercise_id": "bench-press", "set": 1, "values": { "weight": 185, "reps": 8 } },
        ...
      ]
    }
  ]
}
```

### Import History

1. Home screen → **Import History**
2. Select a JSON file (from a previous export)
3. Workouts are **merged** into your existing history (no duplicates)

**Multi-device workflow:**
- Phone: Workout → Export
- Tablet: Workout → Export
- Laptop: Import both files → See all workouts together

---

## Adding New Routines

1. Create a new JSON file in `routines/` (e.g., `routines/leg-day.json`)
2. Use the schema above to define exercises and supersets
3. Add the routine ID to `routines/config.json` in the `routines` array
4. Refresh the app — it will load automatically

---

## PWA Installation

### iOS (Safari)

1. Open app in Safari
2. Tap **Share** → **Add to Home Screen**
3. Tap **Add** → App installs with offline support

### Android (Chrome)

1. Open app in Chrome
2. Tap **⋮** (menu) → **Install app**
3. Tap **Install** → App installs with offline support

Once installed, the app works offline and can be launched from your home screen like a native app.

---

## Development

### File Structure

```
setstacker/
├── index.html              # Main HTML (loads app.js)
├── manifest.json          # PWA metadata
├── sw.js                  # Service worker (offline caching)
├── src/
│   ├── app.js             # Main app controller & UI
│   ├── runner.js          # Workout state machine
│   ├── timer.js           # Stopwatch/countdown logic
│   ├── schema.js          # Routine parsing & step flattening
│   └── storage.js         # localStorage wrapper
├── routines/
│   ├── config.json        # Global settings & routine list
│   ├── push-day.json      # Example routine
│   └── leg-day.json       # (add more here)
└── icons/
    ├── icon-192.svg       # PWA home screen icon
    └── icon-512.svg       # PWA splash screen icon
```

### Local Development

```bash
# Start a local server
python3 -m http.server 8000

# Open http://localhost:8000 in your browser
# Changes to files are live (refresh to reload)
```

### Testing New Routines

1. Add your JSON to `routines/`
2. Add the ID to `config.json`
3. Refresh the app
4. Tap Start on the home screen to test

---

## Troubleshooting

### Workouts not saving?
- Check browser permissions for localStorage
- Ensure you're not in private/incognito mode
- Try a different browser

### Import not working?
- Verify JSON is valid (use an online JSON validator)
- Ensure the file has `history` array with valid workout objects
- Check browser console for error details

### Timer not showing?
- Verify `timer` object has a `mode` and (for countdown) `seconds`
- Check that the JSON is valid

### Offline mode not working?
- Service worker requires HTTPS (or localhost for dev)
- Check browser console for service worker registration errors
- Try uninstalling and reinstalling the app

---

## Tips & Tricks

### Quick rest periods
Use `rest_seconds` on exercises for automatic 20-60 second rest steps between lifts.

### Combining exercises
Nest supersets to create giant sets or complex compound routines:

```json
{
  "type": "superset",
  "sets": 3,
  "exercises": [
    { "type": "superset", "sets": 2, "exercises": [...] },
    { "type": "exercise", ... }
  ]
}
```

### No data entry?
Leave `fields` empty for cardio intervals or rest periods:

```json
{
  "type": "exercise",
  "id": "rest",
  "name": "Rest",
  "fields": [],
  "timer": { "mode": "countdown", "seconds": 60 }
}
```

### Tracking progression
Every workout saves weight, reps, and time. Export and view your history JSON to see trends.

---

## Privacy & Data

- **No accounts** — All data stays on your device
- **No cloud sync** — You control when/if data leaves your device (via manual export)
- **No analytics** — Nothing is tracked or sent anywhere
- **localStorage only** — Clearing browser data will erase history (export first!)

---

## License

Use freely for personal fitness tracking.

---

## Questions?

The JSON schema is self-documenting — if you're unsure, check the example `push-day.json` or the field reference tables above. Valid JSON files will load and work.
