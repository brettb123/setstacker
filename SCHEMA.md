# SetStacker Routine Schema Reference

Complete JSON schema specification for workout routines.

## Root Object

Every routine JSON file must have this structure:

```json
{
  "id": "string",
  "name": "string",
  "items": [...]
}
```

### Properties

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `id` | string | ✓ | Unique identifier, used in history exports. Use lowercase with hyphens (e.g., `"push-day"`) |
| `name` | string | ✓ | Display name shown on home screen and in history |
| `items` | array | ✓ | Ordered list of exercises or supersets |

---

## Items Array

The `items` array contains **exercises** and **supersets** in the order they appear in the workout.

### Exercise Item

```json
{
  "type": "exercise",
  "id": "bench-press",
  "name": "Bench Press",
  "fields": ["weight", "reps"],
  "rest_seconds": 20,
  "timer": {
    "mode": "stopwatch"
  }
}
```

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `type` | string | ✓ | Must be `"exercise"` |
| `id` | string | ✓ | Unique identifier within this routine |
| `name` | string | ✓ | Display name on the step card |
| `fields` | array | ✗ | Array of field types to capture (see [Fields](#fields-array)) |
| `rest_seconds` | number | ✗ | If present, creates an automatic rest step after this exercise. Value is countdown duration in seconds |
| `timer` | object | ✗ | Timer configuration (see [Timer Object](#timer-object)) |

#### When to use `rest_seconds`

- Use for exercises in a superset where rest happens between them
- Creates a separate step that displays a countdown timer
- The rest step appears immediately after the exercise step
- Example: Bench Press (exercise) → Rest 20s → Shoulder Press (exercise)

```json
{
  "type": "exercise",
  "id": "bench-press",
  "name": "Bench Press",
  "fields": ["weight", "reps"],
  "rest_seconds": 20
}
// Automatically creates a step:
// {
//   "type": "rest",
//   "id": "bench-press-rest",
//   "name": "Rest",
//   "timer": { "mode": "countdown", "seconds": 20 }
// }
```

---

### Superset Item

```json
{
  "type": "superset",
  "id": "chest-shoulders",
  "sets": 3,
  "exercises": [
    { "type": "exercise", "id": "bench-press", "name": "Bench Press", "fields": ["weight", "reps"], "rest_seconds": 20 },
    { "type": "exercise", "id": "shoulder-press", "name": "Shoulder Press", "fields": ["weight", "reps"], "rest_seconds": 60 }
  ]
}
```

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `type` | string | ✓ | Must be `"superset"` |
| `id` | string | ✓ | Unique identifier within this routine |
| `sets` | number | ✓ | How many times to repeat the exercises list (1 = single round, 3 = triset) |
| `exercises` | array | ✓ | List of exercises (or nested supersets) to repeat |

#### Nested Supersets

Supersets can contain other supersets:

```json
{
  "type": "superset",
  "id": "giant-set",
  "sets": 2,
  "exercises": [
    {
      "type": "superset",
      "sets": 2,
      "exercises": [
        { "type": "exercise", "id": "pushup", "name": "Pushup", "fields": ["reps"] },
        { "type": "exercise", "id": "dip", "name": "Dip", "fields": ["reps"] }
      ]
    },
    { "type": "exercise", "id": "plank", "name": "Plank", "fields": [], "timer": { "mode": "countdown", "seconds": 45 } }
  ]
}
```

This creates:
- Inner superset (pushup/dip) repeated 2 times
- Then plank
- Whole block repeated 2 times (outer superset)

---

## Fields Array

The `fields` array specifies which data to collect for an exercise. Each string represents a numeric input field.

### Supported Fields

```json
{
  "type": "exercise",
  "id": "bench-press",
  "name": "Bench Press",
  "fields": ["weight", "reps", "time", "distance"]
}
```

| Field | Display Label | Unit | Example |
|-------|---------------|------|---------|
| `weight` | "Weight" | lb or kg (from config) | 185 |
| `reps` | "Reps" | (unitless) | 8 |
| `time` | "Time" | sec or min (from config) | 45 |
| `distance` | "Distance" | mi or km (from config) | 2.5 |

### Unit Configuration

Units are set globally in `routines/config.json`:

```json
{
  "weight_unit": "lb",
  "distance_unit": "mi",
  "time_unit": "sec"
}
```

All exercises with `weight` fields use the configured unit. Same for `distance` and `time`.

### Empty Fields

For exercises with no data entry (rest periods, cardio intervals):

```json
{
  "type": "exercise",
  "id": "rest",
  "name": "Rest",
  "fields": [],
  "timer": { "mode": "countdown", "seconds": 60 }
}
```

---

## Timer Object

Optional timer configuration for an exercise.

```json
{
  "timer": {
    "mode": "countdown",
    "seconds": 45
  }
}
```

### Properties

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `mode` | string | ✓ | Timer mode: `"stopwatch"`, `"stopwatch_auto"`, `"countdown"`, or `"countdown_auto"` |
| `seconds` | number | ✓ for countdown modes | Duration in seconds. Required for `countdown` and `countdown_auto`. Omit for stopwatch modes |

### Timer Modes

#### `stopwatch`

User-controlled timer that counts up.

- **Starts when**: User taps "Start" button
- **Stops when**: User taps "Stop" button
- **Use for**: Free-form timing (warm-ups, cardio intervals without strict time limits)
- **Data**: Can auto-fill a `time` field with elapsed time when stopped

```json
{ "timer": { "mode": "stopwatch" } }
```

#### `stopwatch_auto`

Automatic timer that counts up from the moment the step loads.

- **Starts when**: Step loads (automatic)
- **Stops when**: User taps "Stop" button
- **Use for**: Exercises where you want automatic timing to begin (rowing machine, steady-state cardio)
- **Data**: Can auto-fill a `time` field with elapsed time when stopped

```json
{ "timer": { "mode": "stopwatch_auto" } }
```

#### `countdown`

User-controlled timer that counts down from a specified duration.

- **Starts when**: User taps "Start" button
- **Stops when**: Either user taps button or countdown reaches zero
- **Auto-advances**: Yes, moves to next step when timer hits zero
- **Use for**: Timed exercises (planks, wall sits) where user decides when to start
- **Sound/vibration**: Triggers alert when countdown reaches zero

```json
{ "timer": { "mode": "countdown", "seconds": 45 } }
```

#### `countdown_auto`

Automatic timer that counts down from the moment the step loads.

- **Starts when**: Step loads (automatic)
- **Stops when**: Countdown reaches zero (automatic)
- **Auto-advances**: Yes, moves to next step when timer hits zero
- **Use for**: Rest periods, structured intervals
- **Sound/vibration**: Triggers alert when countdown reaches zero

```json
{ "timer": { "mode": "countdown_auto", "seconds": 60 } }
```

### Timer Decision Tree

| Scenario | Mode | Notes |
|----------|------|-------|
| User controls when to start timing (warm-up rows) | `stopwatch` | Manual start/stop |
| Timing starts automatically, captures duration (rowing sprint) | `stopwatch_auto` | Auto-start, manual stop |
| User controls when hold starts, time is fixed (plank hold) | `countdown` | Manual start, auto-advance at zero |
| Rest between exercises, time is fixed | `countdown_auto` | Auto-start, auto-advance at zero |

---

## Complete Examples

### Simple Routine (Chest Day)

```json
{
  "id": "chest-day",
  "name": "Chest Day",
  "items": [
    {
      "type": "exercise",
      "id": "warmup",
      "name": "Warmup (Rowing Machine)",
      "fields": ["distance"],
      "timer": { "mode": "stopwatch" }
    },
    {
      "type": "superset",
      "id": "main",
      "sets": 4,
      "exercises": [
        {
          "type": "exercise",
          "id": "bench-press",
          "name": "Bench Press",
          "fields": ["weight", "reps"],
          "rest_seconds": 90
        }
      ]
    },
    {
      "type": "superset",
      "id": "accessory",
      "sets": 3,
      "exercises": [
        {
          "type": "exercise",
          "id": "incline-db",
          "name": "Incline Dumbbell Press",
          "fields": ["weight", "reps"],
          "rest_seconds": 60
        },
        {
          "type": "exercise",
          "id": "cable-fly",
          "name": "Cable Flyes",
          "fields": ["weight", "reps"],
          "rest_seconds": 45
        }
      ]
    }
  ]
}
```

**Step breakdown:**
1. Warmup (stopwatch)
2. Bench Press (set 1)
3. Rest (90s)
4. Bench Press (set 2)
5. Rest (90s)
6. Bench Press (set 3)
7. Rest (90s)
8. Bench Press (set 4)
9. Rest (90s)
10. Incline DB (set 1)
11. Rest (60s)
12. Cable Fly (set 1)
13. Rest (45s)
14-21. Repeat sets 2 & 3

**Total: 21 steps**

---

### Complex Routine (Upper Body with Nested Supersets)

```json
{
  "id": "upper-power",
  "name": "Upper Power",
  "items": [
    {
      "type": "exercise",
      "id": "warmup",
      "name": "Warmup Rows",
      "fields": ["time"],
      "timer": { "mode": "stopwatch_auto" }
    },
    {
      "type": "superset",
      "id": "strength",
      "sets": 5,
      "exercises": [
        {
          "type": "exercise",
          "id": "bench",
          "name": "Bench Press",
          "fields": ["weight", "reps"],
          "rest_seconds": 120
        }
      ]
    },
    {
      "type": "superset",
      "id": "giant-set",
      "sets": 2,
      "exercises": [
        {
          "type": "superset",
          "sets": 3,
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
              "fields": ["reps"],
              "rest_seconds": 30
            }
          ]
        },
        {
          "type": "exercise",
          "id": "plank",
          "name": "Plank Hold",
          "fields": [],
          "timer": { "mode": "countdown", "seconds": 60 }
        }
      ]
    }
  ]
}
```

**Structure:**
- Warmup rows (auto-timed)
- 5 sets of bench press with 2min rest
- 2 rounds of:
  - 3 rounds of (pushup + dip with 30s rest)
  - 60s plank hold

---

## Adding to Your Routine Library

1. Create `routines/your-routine.json` with the schema above
2. Add the ID to `routines/config.json`:

```json
{
  "routines": ["push-day", "leg-day", "your-routine"]
}
```

3. Refresh the app
4. Your routine appears on the home screen

---

## Validation Tips

- All `id` values must be unique within their scope
- `sets` must be ≥ 1
- `rest_seconds` can be any positive number (typically 15-300)
- `seconds` in timer objects can be any positive number
- `fields` array can be empty
- Timer modes must be one of the four specified strings
- Nested supersets can go multiple levels deep

Use an online JSON validator (jsonlint.com) to catch syntax errors before testing.
