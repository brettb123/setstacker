const STORAGE_KEY = 'setstacker_history';
const APP_VERSION = '1.0';

// Save a completed workout session
export function saveWorkout(routineId, startedAt, completedAt, steps) {
  const history = loadHistory();

  const workout = {
    routine_id: routineId,
    started_at: startedAt.toISOString(),
    completed_at: completedAt.toISOString(),
    steps: steps.map(step => ({
      exercise_id: step.id,
      set: step.set,
      values: step.values || {}
    }))
  };

  history.push(workout);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return workout;
}

// Load all workout history
export function loadHistory() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error('Failed to load history:', e);
    return [];
  }
}

// Export history as JSON file content
export function exportHistory() {
  const history = loadHistory();
  const exported = {
    exported_at: new Date().toISOString(),
    app_version: APP_VERSION,
    history: history
  };
  return JSON.stringify(exported, null, 2);
}

// Import/merge history from exported JSON
export function importHistory(jsonString, merge = true) {
  try {
    const imported = JSON.parse(jsonString);

    if (!imported.history || !Array.isArray(imported.history)) {
      throw new Error('Invalid export format: missing history array');
    }

    if (merge) {
      const current = loadHistory();
      const merged = [...current, ...imported.history];
      // Dedupe by started_at + routine_id (optional, helps prevent duplicates)
      const deduped = Array.from(
        new Map(merged.map(w => [`${w.routine_id}:${w.started_at}`, w])).values()
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
      return deduped.length;
    } else {
      // Replace mode
      localStorage.setItem(STORAGE_KEY, JSON.stringify(imported.history));
      return imported.history.length;
    }
  } catch (e) {
    console.error('Failed to import history:', e);
    throw e;
  }
}

// Get summary stats for a routine
export function getRoutineStats(routineId) {
  const history = loadHistory();
  const sessions = history.filter(w => w.routine_id === routineId);

  return {
    totalSessions: sessions.length,
    lastCompleted: sessions.length > 0 ? new Date(sessions[sessions.length - 1].completed_at) : null,
    sessions: sessions
  };
}

// Clear all history (dangerous!)
export function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
}
