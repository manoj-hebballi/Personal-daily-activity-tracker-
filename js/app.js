// ===================================================
// AI CS Tracker Pro — Main App Bootstrapper
// Theme, PWA install, tab routing, keyboard shortcuts
// ===================================================

const App = (() => {
  let deferredPrompt = null;

  async function init() {
    // Initialize DB
    await TrackerDB.open();

    // Theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);

    // Notifications
    Notifications.init();
    Notifications.requestPermission();

    // Voice
    VoiceControl.init(handleVoiceCommand);

    // PIN lock
    Security.initAutoLock();

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      showInstallBanner();
    });

    // Tab change handler
    document.querySelectorAll('[data-bs-toggle="tab"]').forEach(tab => {
      tab.addEventListener('shown.bs.tab', (e) => {
        const target = e.target.getAttribute('data-bs-target');
        onTabChange(target);
      });
    });

    // Load default tab
    await HomeModule.init();

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);

    // User profile setup
    checkFirstRun();

    console.log('[App] AI CS Tracker Pro initialized ✅');
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    const icon = document.getElementById('theme-icon');
    if (icon) icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    // Refresh charts if they exist
    if (typeof ChartUtils !== 'undefined') ChartUtils.refreshTheme();
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    setTheme(current === 'dark' ? 'light' : 'dark');
  }

  async function onTabChange(target) {
    switch (target) {
      case '#tab-home': await HomeModule.init(); break;
      case '#tab-timetable': await TimetableModule.init(); break;
      case '#tab-tracker': await TrackerModule.init(); break;
      case '#tab-expenses': await ExpensesModule.init(); break;
      case '#tab-coding': await CodingModule.init(); break;
      case '#tab-ai-coach': await AICoachModule.init(); break;
      case '#tab-analytics': await AnalyticsModule.init(); break;
    }
  }

  function handleKeyboard(e) {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case '1': e.preventDefault(); clickTab(0); break;
        case '2': e.preventDefault(); clickTab(1); break;
        case '3': e.preventDefault(); clickTab(2); break;
        case '4': e.preventDefault(); clickTab(3); break;
        case '5': e.preventDefault(); clickTab(4); break;
        case '6': e.preventDefault(); clickTab(5); break;
        case '7': e.preventDefault(); clickTab(6); break;
        case 's': e.preventDefault(); Security.exportBackup(); break;
      }
    }
  }

  function clickTab(index) {
    const tabs = document.querySelectorAll('[data-bs-toggle="tab"]');
    if (tabs[index]) tabs[index].click();
  }

  function handleVoiceCommand(action, data, rawText) {
    switch (action) {
      case 'startTimer':
        clickTab(2);
        setTimeout(() => TrackerModule.startTimer(), 300);
        break;
      case 'stopTimer':
        TrackerModule.stopTimer();
        break;
      case 'pauseTimer':
        TrackerModule.pauseTimer();
        break;
      case 'addExpense':
        if (data.amount) {
          clickTab(3);
          setTimeout(() => {
            document.getElementById('exp-amount').value = data.amount;
            if (data.category) {
              const sel = document.getElementById('exp-category');
              for (const opt of sel.options) {
                if (opt.value.toLowerCase() === data.category.toLowerCase()) { sel.value = opt.value; break; }
              }
            }
          }, 300);
        }
        break;
      case 'logMood':
        HomeModule.showMoodModal();
        break;
      case 'startPomodoro':
        clickTab(2);
        setTimeout(() => {
          const toggle = document.getElementById('pomodoro-toggle');
          if (toggle && !toggle.checked) toggle.click();
          TrackerModule.startTimer();
        }, 300);
        break;
      case 'showAnalytics':
        clickTab(6);
        break;
      default:
        Notifications.info(`🎤 Heard: "${rawText}"`);
    }
  }

  function showInstallBanner() {
    const banner = document.getElementById('install-banner');
    if (banner) banner.style.display = 'flex';
  }

  async function installApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === 'accepted') {
      Notifications.success('🎉 App installed!');
      Notifications.confetti();
    }
    deferredPrompt = null;
    const banner = document.getElementById('install-banner');
    if (banner) banner.style.display = 'none';
  }

  function checkFirstRun() {
    if (!localStorage.getItem('userData')) {
      setTimeout(() => {
        const modal = document.getElementById('settings-modal');
        if (modal) new bootstrap.Modal(modal).show();
      }, 1000);
    }
  }

  function saveSettings() {
    const name = document.getElementById('set-name').value || 'Student';
    const college = document.getElementById('set-college').value || '';
    const budget = parseInt(document.getElementById('set-budget').value) || 5000;
    const studyGoal = parseInt(document.getElementById('set-study-goal').value) || 6;

    localStorage.setItem('userData', JSON.stringify({ name, college }));
    localStorage.setItem('goals', JSON.stringify({ monthlyBudget: budget, studyHrs: studyGoal }));
    localStorage.setItem('budgets', JSON.stringify({ total: budget }));

    bootstrap.Modal.getInstance(document.getElementById('settings-modal')).hide();
    Notifications.success('⚙️ Settings saved!');
    HomeModule.render();
  }

  function showBackupModal() {
    const modal = document.getElementById('backup-modal');
    if (modal) new bootstrap.Modal(modal).show();
  }

  // Register service worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => console.log('[SW] Registered:', reg.scope))
        .catch(err => console.warn('[SW] Registration failed:', err));
    });
  }

  return { init, toggleTheme, installApp, saveSettings, showBackupModal };
})();

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
