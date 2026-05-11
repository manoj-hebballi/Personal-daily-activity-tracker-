// ===================================================
// AI CS Tracker Pro — Time Tracker Module
// Pomodoro, subject tracking, voice log, interruptions
// ===================================================

const TrackerModule = (() => {
  let timerInterval = null;
  let elapsedSeconds = 0;
  let isRunning = false;
  let isPaused = false;
  let currentSubject = 'DSA';
  let sessionStart = null;
  let pomodoroMode = false;
  let pomodoroMinutes = 25;
  let breakMinutes = 5;
  let isBreak = false;
  let interruptions = [];
  let focusMode = false;

  const SUBJECTS = ['DSA', 'AI/ML', 'Web Dev', 'Math', 'OS', 'DBMS', 'Networks', 'Project', 'Other'];

  async function init() { render(); }

  function render() {
    const container = document.getElementById('tracker-content');
    if (!container) return;

    const circumference = 2 * Math.PI * 95;
    container.innerHTML = `
      <div class="row g-3">
        <div class="col-lg-6">
          <div class="glass-card text-center">
            <div class="section-header justify-content-center">
              <span class="section-title"><i class="fas fa-stopwatch"></i> Time Tracker</span>
            </div>

            <div class="mb-3">
              <select id="timer-subject" class="form-select-themed mx-auto" style="max-width:200px" onchange="TrackerModule.setSubject(this.value)">
                ${SUBJECTS.map(s => `<option value="${s}" ${s === currentSubject ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>

            <div class="timer-ring-container mb-3">
              <svg viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="95" fill="none" stroke="var(--border)" stroke-width="6"/>
                <circle id="timer-ring" class="pomodoro-ring" cx="100" cy="100" r="95" fill="none" 
                  stroke="${isBreak ? 'var(--accent3)' : 'var(--primary)'}" stroke-width="6" stroke-linecap="round"
                  stroke-dasharray="${circumference}" stroke-dashoffset="0"
                  transform="rotate(-90 100 100)"/>
              </svg>
              <div class="timer-text">
                <div class="timer-display" id="timer-display">00:00</div>
                <small class="text-muted-themed" id="timer-label">${pomodoroMode ? (isBreak ? 'Break Time' : 'Focus Time') : currentSubject}</small>
              </div>
            </div>

            <div class="d-flex gap-2 justify-content-center mb-3">
              <button class="btn-glow" id="timer-start-btn" onclick="TrackerModule.toggleTimer()">
                <i class="fas fa-play me-1"></i><span>Start</span>
              </button>
              <button class="btn-outline-themed" onclick="TrackerModule.pauseTimer()" ${!isRunning ? 'disabled' : ''}>
                <i class="fas fa-pause me-1"></i>Pause
              </button>
              <button class="btn-outline-themed" onclick="TrackerModule.resetTimer()">
                <i class="fas fa-rotate-left me-1"></i>Reset
              </button>
            </div>

            <div class="d-flex gap-2 justify-content-center flex-wrap mb-3">
              <label class="d-flex align-items-center gap-1" style="font-size:0.85rem;cursor:pointer">
                <input type="checkbox" id="pomodoro-toggle" ${pomodoroMode ? 'checked' : ''} onchange="TrackerModule.togglePomodoro(this.checked)">
                🍅 Pomodoro (${pomodoroMinutes}/${breakMinutes})
              </label>
              <button class="btn-icon" onclick="TrackerModule.toggleFocusMode()" title="Focus Mode">
                <i class="fas fa-expand"></i>
              </button>
              <button class="btn-icon" onclick="TrackerModule.logInterruption()" title="Log Interruption" ${!isRunning ? 'disabled' : ''}>
                <i class="fas fa-bell-slash"></i>
              </button>
            </div>

            <div id="interruption-count" style="font-size:0.8rem;color:var(--text-muted)">
              ${interruptions.length ? `⚡ ${interruptions.length} interruption(s) this session` : ''}
            </div>
          </div>
        </div>

        <div class="col-lg-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-history"></i> Today's Sessions</span>
            </div>
            <div id="session-history" style="max-height:400px;overflow-y:auto"></div>
          </div>
        </div>
      </div>

      <div id="focus-overlay" class="focus-mode" style="display:none">
        <div class="text-center">
          <div class="timer-ring-container mb-3" style="width:280px;height:280px">
            <svg viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="95" fill="none" stroke="var(--border)" stroke-width="6"/>
              <circle id="focus-ring" class="pomodoro-ring" cx="100" cy="100" r="95" fill="none"
                stroke="var(--primary)" stroke-width="6" stroke-linecap="round"
                stroke-dasharray="${circumference}" stroke-dashoffset="0"
                transform="rotate(-90 100 100)"/>
            </svg>
            <div class="timer-text">
              <div class="timer-display" id="focus-timer" style="font-size:5rem">00:00</div>
              <div id="focus-subject" class="text-muted-themed">${currentSubject}</div>
            </div>
          </div>
          <p class="text-muted-themed mb-3">Stay focused! 🎯</p>
          <button class="btn-glow" onclick="TrackerModule.toggleFocusMode()"><i class="fas fa-compress me-1"></i>Exit Focus</button>
        </div>
      </div>
    `;

    loadSessionHistory();
  }

  function setSubject(subject) { currentSubject = subject; }

  function toggleTimer() {
    if (isRunning) { stopTimer(); }
    else { startTimer(); }
  }

  function startTimer() {
    if (isRunning) return;
    isRunning = true;
    isPaused = false;
    sessionStart = new Date();
    interruptions = [];

    if (pomodoroMode) {
      elapsedSeconds = 0;
    }

    timerInterval = setInterval(() => {
      elapsedSeconds++;
      updateDisplay();

      if (pomodoroMode) {
        const targetMin = isBreak ? breakMinutes : pomodoroMinutes;
        const targetSec = targetMin * 60;
        if (elapsedSeconds >= targetSec) {
          if (isBreak) {
            isBreak = false;
            elapsedSeconds = 0;
            Notifications.info('🍅 Break over! Time to focus!');
            Notifications.sendSystemNotification('Pomodoro', 'Break is over! Time to focus!');
          } else {
            saveCurrentSession();
            isBreak = true;
            elapsedSeconds = 0;
            Notifications.success('🍅 Great work! Take a break!');
            Notifications.confetti();
            Notifications.sendSystemNotification('Pomodoro', 'Great work! Take a 5-min break!');
          }
        }
        updateRing(elapsedSeconds, targetSec);
      }
    }, 1000);

    updateStartBtn(true);
    Notifications.info(`⏱️ Timer started: ${currentSubject}`);
  }

  function stopTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    saveCurrentSession();
    updateStartBtn(false);
    Notifications.success(`⏹️ Session saved: ${Helpers.formatTime(elapsedSeconds)}`);
  }

  function pauseTimer() {
    if (isPaused) {
      timerInterval = setInterval(() => {
        elapsedSeconds++;
        updateDisplay();
      }, 1000);
      isPaused = false;
      Notifications.info('▶️ Timer resumed');
    } else {
      clearInterval(timerInterval);
      isPaused = true;
      Notifications.info('⏸️ Timer paused');
    }
  }

  function resetTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = false;
    elapsedSeconds = 0;
    isBreak = false;
    interruptions = [];
    updateDisplay();
    updateStartBtn(false);
    updateRing(0, 1);
  }

  function togglePomodoro(checked) {
    pomodoroMode = checked;
    if (!isRunning) resetTimer();
  }

  function updateDisplay() {
    const display = document.getElementById('timer-display');
    const focusTimer = document.getElementById('focus-timer');
    const time = Helpers.formatTime(elapsedSeconds);
    if (display) display.textContent = time;
    if (focusTimer) focusTimer.textContent = time;

    const label = document.getElementById('timer-label');
    if (label) label.textContent = pomodoroMode ? (isBreak ? '☕ Break' : '🍅 Focus') : currentSubject;
  }

  function updateRing(current, total) {
    const circumference = 2 * Math.PI * 95;
    const offset = circumference - (current / total) * circumference;
    const ring = document.getElementById('timer-ring');
    const focusRing = document.getElementById('focus-ring');
    if (ring) { ring.style.strokeDashoffset = offset; ring.style.stroke = isBreak ? 'var(--accent3)' : 'var(--primary)'; }
    if (focusRing) { focusRing.style.strokeDashoffset = offset; }
  }

  function updateStartBtn(running) {
    const btn = document.getElementById('timer-start-btn');
    if (btn) {
      btn.innerHTML = running ? '<i class="fas fa-stop me-1"></i><span>Stop</span>' : '<i class="fas fa-play me-1"></i><span>Start</span>';
    }
  }

  function logInterruption() {
    interruptions.push({ time: new Date().toISOString(), elapsed: elapsedSeconds });
    const counter = document.getElementById('interruption-count');
    if (counter) counter.textContent = `⚡ ${interruptions.length} interruption(s) this session`;
    Notifications.warning('🔔 Interruption logged');
  }

  function toggleFocusMode() {
    focusMode = !focusMode;
    const overlay = document.getElementById('focus-overlay');
    if (overlay) overlay.style.display = focusMode ? 'flex' : 'none';
    if (focusMode && !isRunning) startTimer();
  }

  async function saveCurrentSession() {
    if (elapsedSeconds < 5) return;
    const session = {
      subject: currentSubject,
      type: pomodoroMode ? 'pomodoro' : 'free',
      startTime: sessionStart?.toISOString() || new Date().toISOString(),
      endTime: new Date().toISOString(),
      duration: elapsedSeconds * 1000,
      interruptions: interruptions,
      mood: null
    };
    await TrackerDB.add('sessions', session);
    loadSessionHistory();
  }

  async function loadSessionHistory() {
    const container = document.getElementById('session-history');
    if (!container) return;
    const today = Helpers.getTodayIST();
    const sessions = await TrackerDB.getAll('sessions');
    const todaySessions = sessions.filter(s => s.startTime && s.startTime.startsWith(today)).reverse();
    const totalHrs = todaySessions.reduce((a, s) => a + (s.duration || 0), 0) / 3600000;

    if (!todaySessions.length) {
      container.innerHTML = '<p class="text-muted-themed" style="font-size:0.85rem">No sessions today. Start your first one!</p>';
      return;
    }

    container.innerHTML = `
      <div class="mb-2" style="font-size:0.85rem"><strong>Total: ${totalHrs.toFixed(1)}h</strong> across ${todaySessions.length} sessions</div>
      <table class="table table-themed table-sm">
        <thead><tr><th>Subject</th><th>Duration</th><th>Type</th><th>⚡</th></tr></thead>
        <tbody>
          ${todaySessions.map(s => `
            <tr>
              <td>${s.subject}</td>
              <td>${Helpers.formatDuration(s.duration)}</td>
              <td><span class="badge-themed ${s.type === 'pomodoro' ? 'badge-easy' : 'badge-medium'}">${s.type}</span></td>
              <td>${s.interruptions?.length || 0}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  return { init, render, toggleTimer, startTimer: () => { if (!isRunning) startTimer(); }, stopTimer: () => { if (isRunning) stopTimer(); }, pauseTimer, resetTimer, setSubject, togglePomodoro, logInterruption, toggleFocusMode };
})();
