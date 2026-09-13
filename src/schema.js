// Parse routine JSON and flatten nested structure into ordered step list
export function parseRoutine(routineJson) {
  const routine = typeof routineJson === 'string' ? JSON.parse(routineJson) : routineJson;
  return {
    id: routine.id,
    name: routine.name,
    steps: flattenSteps(routine.items || [])
  };
}

function flattenSteps(items, context = {}) {
  const steps = [];

  function walk(item, setNumber = null, supersetIndex = null) {
    if (item.type === 'exercise') {
      steps.push({
        type: 'exercise',
        id: item.id,
        name: item.name,
        fields: item.fields || [],
        timer: item.timer || null,
        rest_seconds: null,
        set: setNumber,
        supersetIndex: supersetIndex
      });

      if (item.rest_seconds) {
        steps.push({
          type: 'rest',
          id: `${item.id}-rest`,
          name: 'Rest',
          fields: [],
          timer: { mode: 'countdown_auto', seconds: item.rest_seconds },
          rest_seconds: null,
          set: setNumber,
          supersetIndex: supersetIndex
        });
      }
    } else if (item.type === 'superset') {
      for (let set = 1; set <= item.sets; set++) {
        for (let i = 0; i < item.exercises.length; i++) {
          const child = item.exercises[i];
          walk(child, set, i);
        }
      }
    }
  }

  items.forEach((item, index) => {
    walk(item, null, index);
  });

  return steps;
}

// Format progress display (e.g. "Bench Press — Round 2 of 3")
export function formatProgress(step, routine) {
  if (!step.set) {
    return step.name;
  }

  // Find how many sets this exercise appears in
  const setsForThisExercise = routine.steps.filter(
    s => s.id === step.id && s.set !== null
  );
  const totalSets = setsForThisExercise.length > 0
    ? Math.max(...setsForThisExercise.map(s => s.set))
    : step.set;

  return `${step.name} — Round ${step.set} of ${totalSets}`;
}
