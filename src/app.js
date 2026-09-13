import { parseRoutine } from './schema.js';
import { WorkoutRunner } from './runner.js';
import { formatTime } from './timer.js';
import { loadHistory, getRoutineStats, exportHistory, importHistory } from './storage.js';

export class SetStackerApp {
  constructor() {
    this.currentScreen = 'home'; // home, runner, summary
    this.currentRunner = null;
    this.routines = [];
    this.config = { routines: ['push-day'] };
  }

  async initialize() {
    // Load config
    const configRes = await fetch('./routines/config.json');
    this.config = await configRes.json();

    // Load routines
    this.routines = await Promise.all(
      this.config.routines.map(async (id) => {
        const res = await fetch(`./routines/${id}.json`);
        return await res.json();
      })
    );

    this.showScreen('home');
  }

  showScreen(screen, data = null) {
    this.currentScreen = screen;

    const root = document.getElementById('app');
    root.innerHTML = '';

    switch (screen) {
      case 'home':
        this._renderHome();
        break;
      case 'runner':
        this._renderRunner(data);
        break;
      case 'summary':
        this._renderSummary(data);
        break;
    }
  }

  _renderHome() {
    const root = document.getElementById('app');
    const div = document.createElement('div');
    div.className = 'screen home-screen';
    div.innerHTML = `
      <header>
        <h1>SetStacker</h1>
      </header>
      <main>
        <div class="routines-list">
          ${this.routines.map(r => `
            <div class="routine-card">
              <div class="routine-info">
                <h3>${r.name}</h3>
                <p class="routine-steps">${r.items ? r.items.length : 0} items</p>
              </div>
              <button class="btn btn-primary" data-routine-id="${r.id}">Start</button>
            </div>
          `).join('')}
        </div>
        <div class="home-footer">
          <button class="btn btn-secondary" id="export-btn">Export History</button>
          <button class="btn btn-secondary" id="import-btn">Import History</button>
        </div>
      </main>
    `;

    root.appendChild(div);

    // Event listeners
    div.querySelectorAll('[data-routine-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const routineId = e.target.dataset.routineId;
        const routine = this.routines.find(r => r.id === routineId);
        if (routine) {
          this.startWorkout(routine);
        }
      });
    });

    document.getElementById('export-btn')?.addEventListener('click', () => {
      this.exportWorkouts();
    });

    document.getElementById('import-btn')?.addEventListener('click', () => {
      this.importWorkouts();
    });
  }

  _renderRunner(routine) {
    const root = document.getElementById('app');
    this.currentRunner = new WorkoutRunner(parseRoutine(routine));
    this.exerciseStartTime = null;
    this.elapsedTimer = null;

    const div = document.createElement('div');
    div.className = 'screen runner-screen';
    div.id = 'runner-container';
    root.appendChild(div);

    this.currentRunner.onStepChange = () => {
      this.exerciseStartTime = Date.now();
      this._updateRunnerDisplay();
    };
    this.currentRunner.onTimerTick = (time, isComplete) => {
      const timerEl = document.querySelector('.timer-display');
      if (timerEl) timerEl.textContent = time;
    };
    this.currentRunner.onComplete = (workout) => {
      if (this.elapsedTimer) clearInterval(this.elapsedTimer);
      this.showScreen('summary', this.currentRunner.getSummary());
    };

    this.exerciseStartTime = Date.now();
    this.currentRunner.initializeTimer();
    this._updateRunnerDisplay();
  }

  _updateRunnerDisplay() {
    const container = document.getElementById('runner-container');
    if (!container) return;

    const step = this.currentRunner.currentStep;
    const progress = this.currentRunner.progress;

    let html = `
      <header>
        <div class="progress-header">
          <div class="progress-title">
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${progress.percentage}%"></div>
            </div>
            <p class="progress-text">Step ${progress.current} of ${progress.total}</p>
          </div>
          <button class="btn-exit" id="exit-btn" title="Exit workout">✕</button>
        </div>
      </header>
      <main>
        <div class="step-card">
          <h2>${step.name}</h2>
    `;

    // Timer section
    if (step.timer) {
      const mode = step.timer.mode;
      const isAuto = mode === 'stopwatch_auto' || mode === 'countdown_auto';
      const hasStarted = this.currentRunner.timer?.isRunning || this.currentRunner.timer?.isPaused;

      html += `
        <div class="timer-section">
          <div class="timer-display">0:00</div>
          ${!isAuto && !hasStarted ? `
            <button class="btn btn-primary" id="start-timer-btn">Start</button>
          ` : ''}
          ${hasStarted ? `
            <button class="btn btn-secondary" id="pause-timer-btn">${this.currentRunner.timer?.isPaused ? 'Resume' : 'Pause'}</button>
          ` : ''}
        </div>
      `;
    } else {
      // No timer: show elapsed time clock
      html += `
        <div class="elapsed-time-section">
          <p class="elapsed-label">Time on this exercise</p>
          <div class="elapsed-display" id="elapsed-time">0:00</div>
        </div>
      `;
    }

    // Fields section
    if (step.fields.length > 0) {
      html += `<div class="fields-section">`;
      step.fields.forEach(field => {
        const value = this.currentRunner.getFieldValue(step.id, field);
        html += `
          <div class="field-group">
            <label>${field}</label>
            <input type="number" class="field-input" data-field="${field}" value="${value}" />
          </div>
        `;
      });
      html += `</div>`;
    }

    html += `
        </div>
      </main>
      <footer>
        <button class="btn btn-secondary" id="skip-btn">Skip</button>
        <button class="btn btn-primary" id="next-btn">Next</button>
      </footer>
    `;

    container.innerHTML = html;

    // Attach event listeners
    document.getElementById('start-timer-btn')?.addEventListener('click', () => {
      this.currentRunner.startTimer();
      this._updateRunnerDisplay();
    });

    document.getElementById('pause-timer-btn')?.addEventListener('click', () => {
      if (this.currentRunner.timer?.isPaused) {
        this.currentRunner.resumeTimer();
      } else {
        this.currentRunner.pauseTimer();
      }
      this._updateRunnerDisplay();
    });

    document.querySelectorAll('.field-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const field = e.target.dataset.field;
        const value = e.target.value ? parseFloat(e.target.value) : '';
        this.currentRunner.setFieldValue(step.id, field, value);
      });
    });

    document.getElementById('next-btn')?.addEventListener('click', () => {
      this.currentRunner.advanceStep();
    });

    document.getElementById('skip-btn')?.addEventListener('click', () => {
      this.currentRunner.skipStep();
    });

    // Exit button
    document.getElementById('exit-btn')?.addEventListener('click', () => {
      this._showExitConfirmation();
    });

    // Update timer display
    if (this.currentRunner.timer) {
      const timerEl = document.querySelector('.timer-display');
      if (timerEl) {
        timerEl.textContent = formatTime(this.currentRunner.timer.getDisplayTime());
      }
    }

    // Update elapsed time for exercises without timer
    if (!this.currentRunner.currentStep.timer) {
      if (this.elapsedTimer) clearInterval(this.elapsedTimer);
      this.elapsedTimer = setInterval(() => {
        const elapsedMs = Date.now() - this.exerciseStartTime;
        const elapsedEl = document.getElementById('elapsed-time');
        if (elapsedEl) {
          elapsedEl.textContent = formatTime(elapsedMs);
        }
      }, 100);
    } else if (this.elapsedTimer) {
      clearInterval(this.elapsedTimer);
      this.elapsedTimer = null;
    }
  }

  _showExitConfirmation() {
    const root = document.getElementById('app');
    const overlay = document.createElement('div');
    overlay.className = 'exit-modal-overlay';
    overlay.innerHTML = `
      <div class="exit-modal">
        <h3>Exit Workout?</h3>
        <p>Are you sure? Your progress won't be saved.</p>
        <div class="exit-modal-buttons">
          <button class="btn btn-secondary" id="exit-no">No, Keep Going</button>
          <button class="btn btn-danger" id="exit-yes">Yes, End Workout</button>
        </div>
      </div>
    `;

    root.appendChild(overlay);

    document.getElementById('exit-no')?.addEventListener('click', () => {
      overlay.remove();
    });

    document.getElementById('exit-yes')?.addEventListener('click', () => {
      overlay.remove();
      if (this.elapsedTimer) clearInterval(this.elapsedTimer);
      if (this.currentRunner.timer) this.currentRunner.timer.pause();
      this.showScreen('home');
    });
  }

  _renderSummary(summary) {
    const root = document.getElementById('app');
    const div = document.createElement('div');
    div.className = 'screen summary-screen';
    div.innerHTML = `
      <header>
        <h1>Workout Complete!</h1>
      </header>
      <main>
        <div class="summary-card">
          <h2>${summary.routine_name}</h2>
          <p class="summary-stat">Duration: ${summary.duration_minutes} minutes</p>
          <p class="summary-stat">Steps completed: ${summary.steps_completed}</p>
          <p class="summary-date">${summary.completed_at.toLocaleString()}</p>
        </div>
      </main>
      <footer>
        <button class="btn btn-primary" id="home-btn">Back to Home</button>
      </footer>
    `;

    root.appendChild(div);

    document.getElementById('home-btn')?.addEventListener('click', () => {
      this.showScreen('home');
    });
  }

  startWorkout(routine) {
    this.showScreen('runner', routine);
  }

  exportWorkouts() {
    const data = exportHistory();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `setstacker-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importWorkouts() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const count = importHistory(text, true);
        alert(`Imported ${count} workouts`);
        this.showScreen('home');
      } catch (err) {
        alert(`Failed to import: ${err.message}`);
      }
    });
    input.click();
  }
}
