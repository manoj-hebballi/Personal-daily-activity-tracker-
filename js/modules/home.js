// ===================================================
// AI CS Tracker Pro — Home Dashboard Module
// Mood-intelligent dashboard, mental health, habit analysis
// ===================================================

const HomeModule = (() => {
  async function init() { await render(); }

  // Analyze current mood state — used across the entire app
  function analyzeMood(moods) {
    if (!moods.length) return { current: '😐', label: 'neutral', energy: 3, sleep: 7, trend: 'stable', isLow: false, isHigh: false };
    const latest = moods[moods.length - 1];
    const emoji = latest.emoji || '😐';
    const energy = latest.energy || 3;
    const sleep = latest.sleep || 7;

    const lowMoods = ['😢', '😰', '😴', '😤', '🤯'];
    const highMoods = ['😊', '🤩'];
    const isLow = lowMoods.includes(emoji);
    const isHigh = highMoods.includes(emoji);
    const label = isLow ? 'low' : isHigh ? 'positive' : 'neutral';

    // Mood trend over last 5 entries
    let trend = 'stable';
    if (moods.length >= 3) {
      const recent3 = moods.slice(-3);
      const lowCount = recent3.filter(m => lowMoods.includes(m.emoji)).length;
      const highCount = recent3.filter(m => highMoods.includes(m.emoji)).length;
      if (lowCount >= 2) trend = 'declining';
      else if (highCount >= 2) trend = 'improving';
    }

    return { current: emoji, label, energy, sleep, trend, isLow, isHigh };
  }

  // Get mood-based task suggestions
  function getMoodSuggestions(moodState) {
    if (moodState.isLow) {
      return {
        icon: '🧘',
        color: 'var(--accent)',
        title: 'Take It Easy Today',
        tasks: [
          '📖 Revise notes instead of new topics',
          '🔄 Review solved problems (easy ones)',
          '📝 Organize your study materials',
          '🎥 Watch a light CS tutorial video',
          '🧹 Clean up your code/repos'
        ],
        wellness: getWellnessTip(moodState)
      };
    } else if (moodState.isHigh) {
      return {
        icon: '🚀',
        color: 'var(--primary)',
        title: 'Great Mood! Push Harder!',
        tasks: [
          '💪 Tackle a Hard DSA problem',
          '🎤 Try a mock interview session',
          '🏗️ Work on your main project',
          '📚 Learn a new concept (DP/Graphs)',
          '🤝 Contribute to open source'
        ],
        wellness: null
      };
    }
    return {
      icon: '⚡',
      color: 'var(--accent4)',
      title: 'Steady Progress Today',
      tasks: [
        '📊 Solve 2-3 Medium problems',
        '📖 Study for 1 Pomodoro session',
        '✍️ Write notes on current topic',
        '🔍 Review yesterday\'s code'
      ],
      wellness: null
    };
  }

  function getWellnessTip(moodState) {
    const tips = [];
    if (moodState.sleep < 6) tips.push('😴 You need more sleep! Aim for 7-8 hours tonight.');
    if (moodState.energy <= 2) tips.push('🚶 Take a 15-minute walk outside — it recharges your brain.');
    if (moodState.current === '😰') tips.push('🧘 Try box breathing: 4s inhale → 4s hold → 4s exhale → 4s hold.');
    if (moodState.current === '😢') tips.push('💬 Talk to a friend or mentor. You don\'t have to code alone.');
    if (moodState.trend === 'declining') tips.push('📉 Your mood has been low recently. Consider reducing workload today.');
    tips.push('🎵 Listen to your favorite music for 10 minutes.');
    return tips[Math.floor(Math.random() * tips.length)];
  }

  // Analyze what causes bad moods
  function analyzeHabitMoodCorrelation(moods, sessions) {
    if (moods.length < 5) return [];
    const insights = [];
    const lowMoods = ['😢', '😰', '😴', '😤', '🤯'];
    const lowEntries = moods.filter(m => lowMoods.includes(m.emoji));
    const goodEntries = moods.filter(m => ['😊', '🤩'].includes(m.emoji));

    // Sleep correlation
    if (lowEntries.length >= 2) {
      const avgSleepBad = lowEntries.reduce((a, m) => a + (m.sleep || 7), 0) / lowEntries.length;
      const avgSleepGood = goodEntries.length ? goodEntries.reduce((a, m) => a + (m.sleep || 7), 0) / goodEntries.length : 7;
      if (avgSleepBad < avgSleepGood - 1) {
        insights.push({ icon: '😴', text: `Less sleep (${avgSleepBad.toFixed(1)}h) → bad mood. Good mood avg: ${avgSleepGood.toFixed(1)}h`, type: 'warning' });
      }
    }

    // Overwork correlation
    const longDays = [];
    const grouped = {};
    sessions.forEach(s => {
      if (!s.startTime) return;
      const day = s.startTime.slice(0, 10);
      grouped[day] = (grouped[day] || 0) + (s.duration || 0);
    });

    moods.forEach(m => {
      const dayWork = (grouped[m.date] || 0) / 3600000;
      if (dayWork > 8 && lowMoods.includes(m.emoji)) {
        longDays.push(dayWork);
      }
    });

    if (longDays.length >= 2) {
      insights.push({ icon: '🔥', text: `Overwork (${longDays[0]?.toFixed(1)}h+ days) often leads to low mood. Take breaks!`, type: 'danger' });
    }

    // Energy correlation
    if (lowEntries.length >= 2) {
      const avgEnergy = lowEntries.reduce((a, m) => a + (m.energy || 3), 0) / lowEntries.length;
      if (avgEnergy < 2.5) {
        insights.push({ icon: '⚡', text: `Low energy (avg ${avgEnergy.toFixed(1)}/5) correlates with bad mood. Exercise helps!`, type: 'info' });
      }
    }

    // Best performance mood
    if (goodEntries.length >= 2) {
      insights.push({ icon: '✨', text: `You perform best when mood is neutral or happy. Protect your wellbeing!`, type: 'success' });
    }

    return insights;
  }

  async function render() {
    const container = document.getElementById('home-content');
    if (!container) return;

    const sessions = await TrackerDB.getAll('sessions');
    const expenses = await TrackerDB.getAll('expenses');
    const coding = await TrackerDB.getAll('coding');
    const moods = await TrackerDB.getAll('mood');
    const habits = await TrackerDB.getAll('habits');

    const today = Helpers.getTodayIST();
    const todaySessions = sessions.filter(s => s.startTime && s.startTime.startsWith(today));
    const studyHrs = todaySessions.reduce((a, s) => a + (s.duration || 0), 0) / 3600000;

    const { start, end } = Helpers.getMonthRange();
    const monthExpenses = expenses.filter(e => e.date >= start.slice(0, 10) && e.date <= end.slice(0, 10));
    const totalExpense = monthExpenses.reduce((a, e) => a + (e.amount || 0), 0);

    const budgetGoal = JSON.parse(localStorage.getItem('goals') || '{}').monthlyBudget || 5000;
    const studyGoal = JSON.parse(localStorage.getItem('goals') || '{}').studyHrs || 6;

    const gitStreak = calcGitStreak(coding);
    const timetable = await TrackerDB.getAll('timetable');
    const burnout = calcBurnoutScore(moods, sessions, timetable);
    const focus = calcFocusScore(sessions, timetable);
    const planActual = calcPlanVsActual(timetable);

    // Mood intelligence
    const moodState = analyzeMood(moods);
    const moodSuggestions = getMoodSuggestions(moodState);
    const habitInsights = analyzeHabitMoodCorrelation(moods, sessions);

    const greeting = getGreeting();

    container.innerHTML = `
      <div class="mb-4 animate-slide">
        <h4 class="mb-1">${greeting}</h4>
        <p class="text-muted-themed" style="font-size:0.88rem">${getMotivationalQuote(moodState)}</p>
      </div>

      <div class="row g-3 mb-4">
        ${statCard('fa-clock', 'icon-purple', studyHrs.toFixed(1) + 'h', 'Study Today', `Goal: ${studyGoal}h`, (studyHrs / studyGoal) * 100)}
        ${statCard('fa-indian-rupee-sign', 'icon-coral', Helpers.formatCurrency(totalExpense), 'Monthly Spend', `Budget: ${Helpers.formatCurrency(budgetGoal)}`, (totalExpense / budgetGoal) * 100)}
        ${statCard('fa-code-branch', 'icon-green', gitStreak + ' days', 'Git Streak', gitStreak > 7 ? '🔥 On fire!' : 'Keep pushing!', Math.min(gitStreak * 10, 100))}
        ${statCard('fa-brain', 'icon-red', burnout.score + '%', 'Burnout Risk', burnout.label, burnout.score)}
        ${statCard('fa-bullseye', 'icon-blue', focus + '%', 'Focus Score', focus > 70 ? 'Great focus!' : 'Room to improve', focus)}
        ${statCard('fa-chart-line', 'icon-yellow', planActual + '%', 'Plan vs Actual', planActual > 80 ? 'Well planned!' : 'Plan better', planActual)}
      </div>

      <!-- Mood-Aware Smart Suggestions -->
      <div class="glass-card mb-4 animate-slide" style="border-left:4px solid ${moodSuggestions.color}">
        <div class="section-header">
          <span class="section-title">${moodSuggestions.icon} ${moodSuggestions.title}</span>
          <span style="font-size:1.5rem">${moodState.current}</span>
        </div>
        <div class="d-flex flex-wrap gap-2 mb-2">
          ${moodSuggestions.tasks.map(t => `
            <span class="glass-card" style="padding:0.4rem 0.8rem;font-size:0.82rem;border-radius:20px;background:var(--glass)">${t}</span>
          `).join('')}
        </div>
        ${moodSuggestions.wellness ? `
          <div class="mt-2 d-flex align-items-center gap-2" style="padding:0.6rem 0.8rem;background:rgba(0,206,201,0.08);border-radius:10px;border:1px solid rgba(0,206,201,0.15)">
            <i class="fas fa-heart" style="color:var(--accent2)"></i>
            <span style="font-size:0.83rem">${moodSuggestions.wellness}</span>
          </div>
        ` : ''}
      </div>

      ${burnout.score > 60 ? `
      <div class="glass-card mb-3" style="border-left:4px solid var(--danger)">
        <div class="d-flex align-items-center gap-3">
          <i class="fas fa-fire" style="font-size:1.5rem;color:var(--danger)"></i>
          <div>
            <strong style="color:var(--danger)">Burnout Alert!</strong>
            <p class="mb-0 text-muted-themed" style="font-size:0.85rem">${burnout.suggestion}</p>
          </div>
        </div>
      </div>` : ''}

      ${moodState.trend === 'declining' ? `
      <div class="glass-card mb-3 animate-slide" style="border-left:4px solid var(--warning)">
        <div class="d-flex align-items-center gap-3">
          <i class="fas fa-heart-pulse" style="font-size:1.5rem;color:var(--warning)"></i>
          <div>
            <strong style="color:var(--warning)">Mental Health Check</strong>
            <p class="mb-0 text-muted-themed" style="font-size:0.85rem">Your mood has been declining. Consider taking a break, going for a walk, or reducing workload today. Your health matters more than one extra problem solved. 💛</p>
          </div>
        </div>
      </div>` : ''}

      <div class="row g-3 mb-4">
        <div class="col-12">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-bolt text-gradient"></i> Quick Actions</span>
            </div>
            <div class="d-flex gap-2 flex-wrap">
              <button class="btn-glow" onclick="document.querySelector('[data-bs-target=\\'#tab-tracker\\']').click()"><i class="fas fa-play me-1"></i> Start Timer</button>
              <button class="btn-outline-themed" onclick="ExpensesModule.showAddModal()"><i class="fas fa-plus me-1"></i> Add Expense</button>
              <button class="btn-outline-themed" onclick="HomeModule.showMoodModal()"><i class="fas fa-face-smile me-1"></i> Log Mood</button>
              <button class="btn-outline-themed" onclick="document.querySelector('[data-bs-target=\\'#tab-coding\\']').click()"><i class="fas fa-code me-1"></i> Log Problem</button>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-face-smile"></i> Recent Moods</span>
            </div>
            <div id="mood-history">${renderMoodHistory(moods.slice(-7))}</div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-fire-flame-curved"></i> Streaks</span>
            </div>
            <div id="streaks-list">${renderStreaks(habits)}</div>
          </div>
        </div>
      </div>

      ${habitInsights.length ? `
      <div class="glass-card mb-3 animate-slide">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-magnifying-glass-chart"></i> Mood Pattern Insights</span>
        </div>
        ${habitInsights.map(ins => `
          <div class="d-flex align-items-start gap-2 mb-2" style="padding:0.5rem 0.7rem;background:var(--glass);border-radius:8px;border-left:3px solid var(--${ins.type === 'warning' ? 'warning' : ins.type === 'danger' ? 'danger' : ins.type === 'success' ? 'success' : 'info'})">
            <span style="font-size:1.2rem">${ins.icon}</span>
            <span style="font-size:0.83rem">${ins.text}</span>
          </div>
        `).join('')}
      </div>` : ''}
    `;
  }

  function statCard(icon, colorClass, value, label, sub, pct) {
    const clampedPct = Math.min(Math.max(pct || 0, 0), 100);
    const circumference = 2 * Math.PI * 24;
    const offset = circumference - (clampedPct / 100) * circumference;
    return `
      <div class="col-6 col-md-4 col-lg-2">
        <div class="glass-card stat-card animate-slide">
          <svg class="progress-ring" viewBox="0 0 60 60">
            <circle class="bg" cx="30" cy="30" r="24"/>
            <circle class="fg" cx="30" cy="30" r="24" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"/>
          </svg>
          <div class="stat-value">${value}</div>
          <div class="stat-label">${label}</div>
          <div class="stat-sub">${sub}</div>
        </div>
      </div>
    `;
  }

  function getGreeting() {
    const name = JSON.parse(localStorage.getItem('userData') || '{}').name || 'Student';
    const tod = Helpers.getTimeOfDay();
    const emojis = { Morning: '☀️', Afternoon: '🌤️', Evening: '🌅', Night: '🌙' };
    return `${emojis[tod]} Good ${tod}, ${name}!`;
  }

  function getMotivationalQuote(moodState) {
    // Mood-aware quotes
    if (moodState && moodState.isLow) {
      const lowQuotes = [
        "It's okay to have a slow day. Rest is part of the process. 💛",
        "Be gentle with yourself. You're doing better than you think.",
        "Even the best developers have off days. Tomorrow is a fresh start.",
        "Your worth isn't measured by lines of code. Take care of yourself.",
        "Small steps still move you forward. Do what you can today."
      ];
      return lowQuotes[Math.floor(Math.random() * lowQuotes.length)];
    }
    if (moodState && moodState.isHigh) {
      const highQuotes = [
        "You're on fire! Channel this energy into something challenging! 🔥",
        "Great mood = great code. Time to tackle that hard problem!",
        "This is your day! Push your limits and surprise yourself.",
        "Momentum is everything. Ride this wave! 🌊"
      ];
      return highQuotes[Math.floor(Math.random() * highQuotes.length)];
    }
    const quotes = [
      "Consistency beats intensity. Show up every day.",
      "First, solve the problem. Then, write the code.",
      "AI won't replace you, but someone using AI will.",
      "Debug your habits before debugging your code.",
      "Every expert was once a beginner.",
      "Learn AI tools, but master the fundamentals."
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
  }

  function calcGitStreak(coding) {
    if (!coding.length) return 0;
    const dates = [...new Set(coding.map(c => c.date?.slice(0, 10)))].sort().reverse();
    let streak = 0;
    const today = Helpers.getTodayIST();
    let current = new Date(today);
    for (const d of dates) {
      const diff = Math.floor((current - new Date(d)) / 86400000);
      if (diff <= 1) { streak++; current = new Date(d); }
      else break;
    }
    return streak;
  }

  function calcBurnoutScore(moods, sessions, timetable) {
    if (moods.length < 2) return { score: 15, label: 'Low risk', suggestion: 'Keep tracking your mood!' };
    const recent = moods.slice(-7);
    const avgSleep = recent.reduce((a, m) => a + (m.sleep || 7), 0) / recent.length;
    const avgEnergy = recent.reduce((a, m) => a + (m.energy || 3), 0) / recent.length;
    const stressEmojis = ['😰', '😢', '😤', '🤯'];
    const stressCount = recent.filter(m => stressEmojis.includes(m.emoji)).length;
    let score = 0;
    if (avgSleep < 6) score += 30;
    else if (avgSleep < 7) score += 15;
    if (avgEnergy < 2.5) score += 25;
    else if (avgEnergy < 3.5) score += 10;
    score += stressCount * 8;
    const longSessions = sessions.filter(s => (s.duration || 0) > 3 * 3600000).length;
    score += Math.min(longSessions * 5, 20);

    // Factor in missed tasks
    const missedCount = timetable.filter(e => e.status === 'missed').length;
    score += Math.min(missedCount * 3, 15);

    score = Math.min(score, 100);
    const label = score > 70 ? 'High risk' : score > 40 ? 'Moderate' : 'Low risk';
    const suggestions = [
      'Take a 15-min walk outside.',
      'Try a 5-min meditation.',
      'Get 8 hours of sleep tonight.',
      'Do something fun, not code-related!',
      'Talk to a friend or mentor.',
    ];
    return { score, label, suggestion: suggestions[Math.floor(Math.random() * suggestions.length)] };
  }

  function calcFocusScore(sessions, timetable) {
    if (!sessions.length && !timetable.length) return 75;
    const recent = sessions.slice(-10);
    const avgInterruptions = recent.reduce((a, s) => a + (s.interruptions?.length || 0), 0) / (recent.length || 1);
    
    // Compare done vs missed in timetable
    const done = timetable.filter(e => e.status === 'done').length;
    const missed = timetable.filter(e => e.status === 'missed').length;
    const timetableRate = (done + missed) > 0 ? done / (done + missed) : 0.8;

    const sessionCompletion = recent.length ? (recent.filter(s => s.endTime).length / recent.length) : 0.8;
    
    return Math.round(Math.max(0, Math.min(100, (sessionCompletion * 40) + (timetableRate * 40) + (1 - avgInterruptions / 5) * 20)));
  }

  function calcPlanVsActual(timetable) {
    if (!timetable.length) return 80;
    const planned = timetable.filter(e => e.status === 'planned').length;
    const done = timetable.filter(e => e.status === 'done').length;
    const total = planned + done;
    if (total === 0) return 100;
    return Math.round((done / total) * 100);
  }

  function renderMoodHistory(moods) {
    if (!moods.length) return '<p class="text-muted-themed" style="font-size:0.85rem">No mood data yet. Start logging!</p>';
    return moods.map(m => `
      <div class="d-flex align-items-center gap-2 mb-2">
        <span style="font-size:1.5rem">${m.emoji || '😐'}</span>
        <div>
          <small class="text-muted-themed">${Helpers.formatDate(m.date, 'short')}</small>
          <div style="font-size:0.8rem">Energy: ${'⚡'.repeat(m.energy || 3)} | Sleep: ${m.sleep || '?'}h</div>
        </div>
      </div>
    `).join('');
  }

  function renderStreaks(habits) {
    if (!habits.length) {
      return `<p class="text-muted-themed" style="font-size:0.85rem">No habits tracked yet.</p>
        <button class="btn-outline-themed btn-sm mt-2" onclick="HomeModule.addDefaultHabits()">
          <i class="fas fa-plus me-1"></i>Add Default Habits
        </button>`;
    }
    return habits.map(h => `
      <div class="d-flex align-items-center justify-content-between mb-2">
        <span style="font-size:0.88rem"><i class="fas fa-fire me-1" style="color:${h.streak > 3 ? 'var(--accent2)' : 'var(--text-muted)'}"></i>${h.name}</span>
        <span class="badge-themed ${h.streak > 7 ? 'badge-easy' : 'badge-medium'}">${h.streak} days</span>
      </div>
    `).join('');
  }

  async function addDefaultHabits() {
    const defaults = [
      { name: 'Daily Coding', streak: 0, lastCompleted: null, history: [] },
      { name: 'Study 6hrs', streak: 0, lastCompleted: null, history: [] },
      { name: 'Read CS Article', streak: 0, lastCompleted: null, history: [] },
      { name: 'Exercise', streak: 0, lastCompleted: null, history: [] },
    ];
    for (const h of defaults) await TrackerDB.add('habits', h);
    Notifications.success('✅ Default habits added!');
    render();
  }

  function showMoodModal() {
    const modal = document.getElementById('mood-modal');
    if (modal) new bootstrap.Modal(modal).show();
  }

  async function saveMood(emoji, energy, sleep, notes) {
    await TrackerDB.add('mood', {
      date: Helpers.getTodayIST(),
      emoji, energy: parseInt(energy), sleep: parseFloat(sleep), notes
    });
    Notifications.success('😊 Mood logged!');
    render();
  }

  return { init, render, showMoodModal, saveMood, addDefaultHabits, analyzeMood };
})();
