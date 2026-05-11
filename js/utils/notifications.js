// ===================================================
// AI CS Tracker Pro — Notifications
// Toasts, budget alerts, confetti, reminders
// ===================================================

const Notifications = (() => {
  let container = null;

  function init() {
    container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container-custom';
      document.body.appendChild(container);
    }
  }

  function show(message, type = 'info', duration = 4000) {
    if (!container) init();
    const icons = { info: 'fa-circle-info', success: 'fa-circle-check', warning: 'fa-triangle-exclamation', error: 'fa-circle-xmark' };
    const colors = { info: '#0984e3', success: '#00b894', warning: '#fdcb6e', error: '#d63031' };
    const toast = document.createElement('div');
    toast.className = 'custom-toast';
    toast.innerHTML = `
      <i class="fas ${icons[type] || icons.info} toast-icon" style="color:${colors[type] || colors.info}"></i>
      <span>${message}</span>
      <button onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--text-muted);margin-left:auto;cursor:pointer;font-size:1rem">&times;</button>
    `;
    container.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, duration);
  }

  function success(msg) { show(msg, 'success'); }
  function warning(msg) { show(msg, 'warning', 5000); }
  function error(msg) { show(msg, 'error', 6000); }
  function info(msg) { show(msg, 'info'); }

  function confetti() {
    if (typeof window.confetti === 'function') {
      window.confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ['#6c5ce7', '#00cec9', '#e17055', '#00b894', '#fdcb6e'] });
    }
  }

  function checkBudget(spent, budget, category) {
    const pct = (spent / budget) * 100;
    if (pct >= 100) { error(`🚨 ${category} budget exceeded! ₹${spent} / ₹${budget}`); }
    else if (pct >= 90) { warning(`⚠️ ${category} at 90%! ₹${spent} / ₹${budget}`); }
    else if (pct >= 75) { info(`📊 ${category} at 75%. ₹${spent} / ₹${budget}`); }
  }

  function streakReminder(streakDays, type = 'coding') {
    if (streakDays >= 7) {
      success(`🔥 ${streakDays}-day ${type} streak! Keep it up!`);
      confetti();
    } else if (streakDays > 0) {
      info(`📈 ${streakDays}-day ${type} streak! Don't break it!`);
    }
  }

  async function requestPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  }

  function sendSystemNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: './manifest.json' });
    }
  }

  return { init, show, success, warning, error, info, confetti, checkBudget, streakReminder, requestPermission, sendSystemNotification };
})();
