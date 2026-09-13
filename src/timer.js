export class Timer {
  constructor(mode, secondsIfCountdown = null) {
    this.mode = mode; // 'stopwatch', 'stopwatch_auto', 'countdown', 'countdown_auto', or null
    this.secondsIfCountdown = secondsIfCountdown;
    this.isRunning = false;
    this.isPaused = false;
    this.elapsedMs = 0;
    this.startTimeMs = null;
    this.pausedAtMs = 0;
    this.onTick = null; // callback(displayTime, isComplete)
    this.onComplete = null; // callback() when countdown hits zero
    this.intervalId = null;
  }

  start() {
    if (this.isRunning) return;

    // Auto-start for stopwatch_auto and countdown_auto
    if (this.mode === 'stopwatch_auto' || this.mode === 'countdown_auto') {
      this.isRunning = true;
      this.isPaused = false;
      this.startTimeMs = Date.now() - this.pausedAtMs;
      this._tick();
      this.intervalId = setInterval(() => this._tick(), 100);
    }
  }

  resume() {
    if (this.isRunning || !this.isPaused) return;

    this.isRunning = true;
    this.isPaused = false;
    this.startTimeMs = Date.now() - this.pausedAtMs;
    this._tick();
    this.intervalId = setInterval(() => this._tick(), 100);
  }

  pause() {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.isPaused = true;
    clearInterval(this.intervalId);
    this.pausedAtMs = this.elapsedMs;
  }

  stop() {
    this.isRunning = false;
    this.isPaused = false;
    clearInterval(this.intervalId);
    return this.getDisplayTime();
  }

  _tick() {
    this.elapsedMs = Date.now() - this.startTimeMs;
    const displayTime = this.getDisplayTime();
    const isComplete = this._isComplete();

    if (this.onTick) {
      this.onTick(displayTime, isComplete);
    }

    if (isComplete && (this.mode === 'countdown' || this.mode === 'countdown_auto')) {
      this.stop();
      if (this.onComplete) {
        this.onComplete();
      }
    }
  }

  getDisplayTime() {
    if (this.mode === 'stopwatch' || this.mode === 'stopwatch_auto') {
      return this.elapsedMs;
    } else if (this.mode === 'countdown' || this.mode === 'countdown_auto') {
      const remainingMs = Math.max(0, this.secondsIfCountdown * 1000 - this.elapsedMs);
      return remainingMs;
    }
    return 0;
  }

  _isComplete() {
    if (this.mode === 'countdown' || this.mode === 'countdown_auto') {
      return this.elapsedMs >= this.secondsIfCountdown * 1000;
    }
    return false;
  }

  reset() {
    this.stop();
    this.elapsedMs = 0;
    this.pausedAtMs = 0;
    this.startTimeMs = null;
  }
}

// Format milliseconds to "MM:SS" or "MM:SS.D" for stopwatch
export function formatTime(ms, isPrecise = false) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (isPrecise) {
    const deciseconds = Math.floor((ms % 1000) / 100);
    return `${minutes}:${String(seconds).padStart(2, '0')}.${deciseconds}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
