import { Timer, formatTime } from './timer.js';
import { saveWorkout } from './storage.js';

export class WorkoutRunner {
  constructor(routine) {
    this.routine = routine;
    this.currentStepIndex = 0;
    this.values = {}; // { stepId: { field: value } }
    this.timer = null;
    this.startedAt = new Date();
    this.completedAt = null;
    this.isComplete = false;
    this.onStepChange = null;
    this.onTimerTick = null;
    this.onComplete = null;
  }

  get currentStep() {
    return this.routine.steps[this.currentStepIndex] || null;
  }

  get progress() {
    return {
      current: this.currentStepIndex + 1,
      total: this.routine.steps.length,
      percentage: Math.round((this.currentStepIndex / this.routine.steps.length) * 100)
    };
  }

  initializeTimer() {
    if (this.timer) {
      this.timer.pause();
    }

    const step = this.currentStep;
    if (!step || !step.timer) {
      this.timer = null;
      return;
    }

    const { mode, seconds } = step.timer;
    this.timer = new Timer(mode, seconds);
    this.timer.onTick = (displayTime, isComplete) => {
      if (this.onTimerTick) {
        this.onTimerTick(formatTime(displayTime), isComplete);
      }
    };
    this.timer.onComplete = () => {
      this.advanceStep();
    };

    // Auto-start if mode is auto
    if (mode === 'stopwatch_auto' || mode === 'countdown_auto') {
      this.timer.start();
    }
  }

  startTimer() {
    if (this.timer) {
      this.timer.start();
    }
  }

  pauseTimer() {
    if (this.timer && this.timer.isRunning) {
      this.timer.pause();
    }
  }

  resumeTimer() {
    if (this.timer && this.timer.isPaused) {
      this.timer.resume();
    }
  }

  setFieldValue(stepId, field, value) {
    if (!this.values[stepId]) {
      this.values[stepId] = {};
    }
    this.values[stepId][field] = value;
  }

  getFieldValue(stepId, field) {
    return this.values[stepId]?.[field] ?? '';
  }

  advanceStep() {
    if (this.isComplete) return;

    // Stop current timer if running
    if (this.timer && this.timer.isRunning) {
      this.timer.stop();
    }

    // Move to next step
    this.currentStepIndex += 1;

    if (this.currentStepIndex >= this.routine.steps.length) {
      this._finishWorkout();
    } else {
      this.initializeTimer();
      if (this.onStepChange) {
        this.onStepChange(this.currentStep, this.progress);
      }
    }
  }

  skipStep() {
    this.advanceStep();
  }

  _finishWorkout() {
    this.isComplete = true;
    this.completedAt = new Date();

    // Collect steps with their values
    const stepsWithValues = this.routine.steps.map(step => ({
      id: step.id,
      set: step.set,
      values: this.values[step.id] || {}
    }));

    // Save to storage
    const savedWorkout = saveWorkout(
      this.routine.id,
      this.startedAt,
      this.completedAt,
      stepsWithValues
    );

    if (this.onComplete) {
      this.onComplete(savedWorkout);
    }
  }

  getSummary() {
    if (!this.isComplete) {
      return null;
    }

    const duration = this.completedAt - this.startedAt;
    const durationMinutes = Math.floor(duration / 60000);

    return {
      routine_id: this.routine.id,
      routine_name: this.routine.name,
      started_at: this.startedAt,
      completed_at: this.completedAt,
      duration_minutes: durationMinutes,
      steps_completed: this.routine.steps.length,
      values: this.values
    };
  }
}
