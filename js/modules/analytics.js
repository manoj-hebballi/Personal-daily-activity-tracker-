// ===================================================
// AI CS Tracker Pro — Analytics Module
// Charts, reports, forecaster, interview score
// ===================================================

const AnalyticsModule = (() => {
  let initialized = false;

  async function init() { await render(); }

  async function render() {
    const container = document.getElementById('analytics-content');
    if (!container) return;

    container.innerHTML = `
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-3"><i class="fas fa-chart-line me-1"></i> Weekly Study Trend</div>
            <div style="height:250px"><canvas id="chart-study-line"></canvas></div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-3"><i class="fas fa-check-double me-1"></i> Planned vs Actual</div>
            <div style="height:250px"><canvas id="chart-plan-actual"></canvas></div>
          </div>
        </div>
      </div>
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-3"><i class="fas fa-bullseye me-1"></i> Performance Radar</div>
            <div style="height:250px"><canvas id="chart-radar"></canvas></div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-3"><i class="fas fa-indian-rupee-sign me-1"></i> Expenses by Category</div>
            <div style="height:250px"><canvas id="chart-expense-bar"></canvas></div>
          </div>
        </div>
      </div>
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-3"><i class="fas fa-face-smile me-1"></i> Study Hours vs Mood</div>
            <div style="height:250px"><canvas id="chart-study-mood"></canvas></div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-3"><i class="fas fa-heart-pulse me-1"></i> Focus vs Mood</div>
            <div style="height:250px"><canvas id="chart-focus-mood"></canvas></div>
          </div>
        </div>
      </div>
      <div class="glass-card mb-4">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-magnifying-glass-chart me-1"></i> Mood Performance Insights</span>
        </div>
        <div id="mood-performance-insights"></div>
      </div>
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-crystal-ball me-1"></i> Forecaster</span>
            </div>
            <div id="forecast-output"></div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-user-tie me-1"></i> Interview Readiness</span>
            </div>
            <div id="interview-score"></div>
          </div>
        </div>
      </div>
      <div class="glass-card mb-4">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-flask me-1"></i> Experiments (A/B Tests)</span>
        </div>
        <div id="experiments-area">
          <p class="text-muted-themed" style="font-size:0.85rem">Track productivity experiments. Try Pomodoro vs Free-form for a week!</p>
          <div class="row g-2 mt-2">
            <div class="col-6">
              <div class="glass-card text-center" style="background:var(--glass)">
                <div style="font-size:0.8rem;font-weight:600">🍅 Pomodoro Sessions</div>
                <div class="stat-value" id="exp-pomodoro">0</div>
              </div>
            </div>
            <div class="col-6">
              <div class="glass-card text-center" style="background:var(--glass)">
                <div style="font-size:0.8rem;font-weight:600">🆓 Free-form Sessions</div>
                <div class="stat-value" id="exp-freeform">0</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    await loadCharts();
    await loadPlanVsActualChart();
    await loadMoodCharts();
    await loadForecaster();
    await loadInterviewScore();
    await loadExperiments();
    initialized = true;
  }

  async function loadCharts() {
    const sessions = await TrackerDB.getAll('sessions');
    const expenses = await TrackerDB.getAll('expenses');
    const colors = ChartUtils.getColors();

    // Time Pie
    const subjectTime = {};
    sessions.forEach(s => {
      subjectTime[s.subject] = (subjectTime[s.subject] || 0) + (s.duration || 0) / 3600000;
    });
    const subjects = Object.keys(subjectTime);
    if (subjects.length) {
      ChartUtils.create('chart-time-pie', 'doughnut', {
        labels: subjects,
        datasets: [{ data: Object.values(subjectTime).map(v => +v.toFixed(1)), backgroundColor: colors.palette.slice(0, subjects.length), borderWidth: 0 }]
      }, { plugins: { legend: { position: 'bottom' } }, cutout: '60%' });
    }

    // Expense Bar
    const catTotals = {};
    expenses.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + (e.amount || 0); });
    const cats = Object.keys(catTotals);
    if (cats.length) {
      ChartUtils.create('chart-expense-bar', 'bar', {
        labels: cats,
        datasets: [{ label: 'Amount (₹)', data: Object.values(catTotals), backgroundColor: colors.palette.slice(0, cats.length), borderRadius: 6, borderSkipped: false }]
      }, { plugins: { legend: { display: false } } });
    }

    // Weekly Study Line
    const weekDates = Helpers.getWeekDates();
    const dailyHrs = weekDates.map(d => {
      const daySessions = sessions.filter(s => s.startTime && s.startTime.startsWith(d));
      return +(daySessions.reduce((a, s) => a + (s.duration || 0), 0) / 3600000).toFixed(1);
    });
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    ChartUtils.create('chart-study-line', 'line', {
      labels: dayLabels,
      datasets: [{
        label: 'Study Hours', data: dailyHrs, borderColor: colors.primary,
        backgroundColor: colors.primary + '20', fill: true, tension: 0.4,
        pointBackgroundColor: colors.primary, pointRadius: 5
      }]
    });

    // Radar
    const coding = await TrackerDB.getAll('coding');
    const moods = await TrackerDB.getAll('mood');
    const totalStudy = Math.min(sessions.length * 10, 100);
    const totalCoding = Math.min(coding.length * 5, 100);
    const consistency = Math.min(weekDates.filter((_, i) => dailyHrs[i] > 0).length * 15, 100);
    const moodScore = moods.length ? Math.min(moods.slice(-7).reduce((a, m) => a + (m.energy || 3), 0) / moods.slice(-7).length * 20, 100) : 50;
    const expMgmt = expenses.length ? Math.max(0, 100 - (expenses.reduce((a, e) => a + e.amount, 0) / 50)) : 80;

    ChartUtils.create('chart-radar', 'radar', {
      labels: ['Study', 'Coding', 'Consistency', 'Wellness', 'Finance'],
      datasets: [{
        label: 'Your Score', data: [totalStudy, totalCoding, consistency, moodScore, Math.min(expMgmt, 100)],
        backgroundColor: colors.primary + '30', borderColor: colors.primary, pointBackgroundColor: colors.primary
      }]
    }, { scales: { r: { min: 0, max: 100, ticks: { display: false }, grid: { color: colors.grid }, pointLabels: { color: colors.text } } } });
  }

  async function loadPlanVsActualChart() {
    const timetable = await TrackerDB.getAll('timetable');
    const sessions = await TrackerDB.getAll('sessions');
    const colors = ChartUtils.getColors();

    const weekDates = Helpers.getWeekDates();
    const plannedHrs = weekDates.map((_, di) => {
      const daySlots = timetable.filter(e => e.day === di).length; // 1 slot = 1 hour
      return daySlots;
    });

    const actualHrs = weekDates.map(d => {
      const daySessions = sessions.filter(s => s.startTime && s.startTime.startsWith(d));
      return +(daySessions.reduce((a, s) => a + (s.duration || 0), 0) / 3600000).toFixed(1);
    });

    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    ChartUtils.create('chart-plan-actual', 'bar', {
      labels: dayLabels,
      datasets: [
        { label: 'Planned', data: plannedHrs, backgroundColor: colors.accent + '80', borderRadius: 4 },
        { label: 'Actual', data: actualHrs, backgroundColor: colors.primary, borderRadius: 4 }
      ]
    });
  }

  async function loadMoodCharts() {
    const moods = await TrackerDB.getAll('mood');
    const sessions = await TrackerDB.getAll('sessions');
    const colors = ChartUtils.getColors();
    if (moods.length < 2) {
      const insEl = document.getElementById('mood-performance-insights');
      if (insEl) insEl.innerHTML = '<p class="text-muted-themed" style="font-size:0.85rem">Log at least 2 moods to see mood-performance insights! Go to Home → Log Mood.</p>';
      return;
    }

    // Build per-mood-type averages
    const moodGroups = { '😊': { label: 'Happy', hrs: [], focus: [], color: '#00b894' }, '😐': { label: 'Neutral', hrs: [], focus: [], color: '#fdcb6e' }, '😢': { label: 'Sad', hrs: [], focus: [], color: '#0984e3' }, '😰': { label: 'Stressed', hrs: [], focus: [], color: '#d63031' }, '😴': { label: 'Tired', hrs: [], focus: [], color: '#a29bfe' }, '🤩': { label: 'Excited', hrs: [], focus: [], color: '#00cec9' } };

    moods.forEach(m => {
      const emoji = m.emoji || '😐';
      const group = moodGroups[emoji];
      if (!group) return;
      const dayStr = m.date;
      const daySessions = sessions.filter(s => s.startTime && s.startTime.startsWith(dayStr));
      const hrs = daySessions.reduce((a, s) => a + (s.duration || 0), 0) / 3600000;
      const interruptions = daySessions.reduce((a, s) => a + (s.interruptions?.length || 0), 0);
      const focusScore = daySessions.length > 0 ? Math.max(0, 100 - interruptions * 15) : 50;
      group.hrs.push(hrs);
      group.focus.push(focusScore);
    });

    // Study vs Mood bar chart
    const usedGroups = Object.entries(moodGroups).filter(([, g]) => g.hrs.length > 0);
    if (usedGroups.length) {
      const labels = usedGroups.map(([emoji, g]) => emoji + ' ' + g.label);
      const avgHrs = usedGroups.map(([, g]) => +(g.hrs.reduce((a, v) => a + v, 0) / g.hrs.length).toFixed(1));
      const bgColors = usedGroups.map(([, g]) => g.color);

      ChartUtils.create('chart-study-mood', 'bar', {
        labels,
        datasets: [{ label: 'Avg Study Hours', data: avgHrs, backgroundColor: bgColors, borderRadius: 6, borderSkipped: false }]
      }, { plugins: { legend: { display: false } }, scales: { y: { title: { display: true, text: 'Hours', color: colors.textMuted } } } });

      // Focus vs Mood
      const avgFocus = usedGroups.map(([, g]) => +(g.focus.reduce((a, v) => a + v, 0) / g.focus.length).toFixed(0));
      ChartUtils.create('chart-focus-mood', 'bar', {
        labels,
        datasets: [{ label: 'Avg Focus Score', data: avgFocus, backgroundColor: bgColors.map(c => c + '99'), borderColor: bgColors, borderWidth: 2, borderRadius: 6, borderSkipped: false }]
      }, { plugins: { legend: { display: false } }, scales: { y: { title: { display: true, text: 'Focus %', color: colors.textMuted }, max: 100 } } });
    }

    // Mood performance insights text
    const insEl = document.getElementById('mood-performance-insights');
    if (insEl) {
      const insights = [];
      let bestMood = null, bestHrs = 0;
      usedGroups.forEach(([emoji, g]) => {
        const avg = g.hrs.reduce((a, v) => a + v, 0) / g.hrs.length;
        if (avg > bestHrs) { bestHrs = avg; bestMood = emoji + ' ' + g.label; }
      });
      if (bestMood) insights.push(`<div class="mb-2"><i class="fas fa-trophy me-1" style="color:var(--accent4)"></i> <strong>Best study mood:</strong> ${bestMood} (avg ${bestHrs.toFixed(1)}h)</div>`);

      let bestFocusMood = null, bestFocus = 0;
      usedGroups.forEach(([emoji, g]) => {
        const avg = g.focus.reduce((a, v) => a + v, 0) / g.focus.length;
        if (avg > bestFocus) { bestFocus = avg; bestFocusMood = emoji + ' ' + g.label; }
      });
      if (bestFocusMood) insights.push(`<div class="mb-2"><i class="fas fa-bullseye me-1" style="color:var(--primary)"></i> <strong>Best focus mood:</strong> ${bestFocusMood} (avg ${bestFocus.toFixed(0)}%)</div>`);

      const sadGroup = moodGroups['😢'];
      const happyGroup = moodGroups['😊'];
      if (sadGroup.hrs.length && happyGroup.hrs.length) {
        const sadAvg = sadGroup.hrs.reduce((a, v) => a + v, 0) / sadGroup.hrs.length;
        const happyAvg = happyGroup.hrs.reduce((a, v) => a + v, 0) / happyGroup.hrs.length;
        const diff = ((happyAvg - sadAvg) / Math.max(sadAvg, 0.1) * 100).toFixed(0);
        if (diff > 10) insights.push(`<div class="mb-2"><i class="fas fa-chart-line me-1" style="color:var(--success)"></i> You study <strong>${diff}% more</strong> when happy vs sad. Protect your mood!</div>`);
      }

      insights.push(`<div class="mb-2"><i class="fas fa-lightbulb me-1" style="color:var(--accent4)"></i> <em>"You perform best when mood is neutral or happy. Prioritize sleep and breaks!"</em></div>`);
      insEl.innerHTML = insights.join('') || '<p class="text-muted-themed">Keep logging moods to unlock deeper insights!</p>';
    }
  }

  async function loadForecaster() {
    const el = document.getElementById('forecast-output');
    if (!el) return;
    const sessions = await TrackerDB.getAll('sessions');
    const expenses = await TrackerDB.getAll('expenses');

    const weeklyHrs = [];
    for (let i = 4; i >= 0; i--) {
      const weekStart = new Date(Date.now() - i * 7 * 86400000);
      const weekEnd = new Date(weekStart.getTime() + 7 * 86400000);
      const hrs = sessions.filter(s => {
        const d = new Date(s.startTime);
        return d >= weekStart && d < weekEnd;
      }).reduce((a, s) => a + (s.duration || 0) / 3600000, 0);
      weeklyHrs.push(hrs);
    }

    const studyReg = Helpers.linearRegression(weeklyHrs);
    const predictedHrs = studyReg.predict(weeklyHrs.length).toFixed(1);

    const monthlySpend = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mStr = d.toISOString().slice(0, 7);
      const total = expenses.filter(e => e.date && e.date.startsWith(mStr)).reduce((a, e) => a + (e.amount || 0), 0);
      monthlySpend.push(total);
    }
    const spendReg = Helpers.linearRegression(monthlySpend);
    const predictedSpend = Math.round(spendReg.predict(monthlySpend.length));

    el.innerHTML = `
      <div class="mb-3">
        <div class="d-flex justify-content-between mb-1">
          <span style="font-size:0.85rem">📚 Next week study prediction</span>
          <strong>${predictedHrs}h</strong>
        </div>
        <div class="budget-bar"><div class="budget-bar-fill" style="width:${Math.min(predictedHrs * 3, 100)}%;background:var(--primary)"></div></div>
      </div>
      <div>
        <div class="d-flex justify-content-between mb-1">
          <span style="font-size:0.85rem">💰 Next month spend prediction</span>
          <strong>${Helpers.formatCurrency(predictedSpend)}</strong>
        </div>
        <div class="budget-bar"><div class="budget-bar-fill" style="width:${Math.min(predictedSpend / 50, 100)}%;background:var(--accent2)"></div></div>
      </div>
      <p class="text-muted-themed mt-2" style="font-size:0.78rem">Based on simple linear regression of your data trends.</p>
    `;
  }

  async function loadInterviewScore() {
    const el = document.getElementById('interview-score');
    if (!el) return;
    const coding = await TrackerDB.getAll('coding');
    const interviews = await TrackerDB.getAll('interviews');
    const sessions = await TrackerDB.getAll('sessions');

    const dsaScore = Math.min(coding.length * 3, 40);
    const practiceScore = Math.min(interviews.length * 10, 30);
    const studyScore = Math.min(sessions.length * 2, 30);
    const total = dsaScore + practiceScore + studyScore;

    el.innerHTML = `
      <div class="text-center mb-3">
        <div class="stat-value text-gradient">${total}%</div>
        <div class="stat-label">Interview Ready</div>
      </div>
      <div class="mb-2 d-flex justify-content-between" style="font-size:0.83rem">
        <span>DSA (${coding.length} problems)</span><strong>${dsaScore}/40</strong>
      </div>
      <div class="budget-bar mb-3"><div class="budget-bar-fill" style="width:${(dsaScore/40)*100}%;background:var(--primary)"></div></div>
      <div class="mb-2 d-flex justify-content-between" style="font-size:0.83rem">
        <span>Mock Interviews (${interviews.length})</span><strong>${practiceScore}/30</strong>
      </div>
      <div class="budget-bar mb-3"><div class="budget-bar-fill" style="width:${(practiceScore/30)*100}%;background:var(--accent)"></div></div>
      <div class="mb-2 d-flex justify-content-between" style="font-size:0.83rem">
        <span>Study Hours</span><strong>${studyScore}/30</strong>
      </div>
      <div class="budget-bar"><div class="budget-bar-fill" style="width:${(studyScore/30)*100}%;background:var(--accent3)"></div></div>
    `;
  }

  async function loadExperiments() {
    const sessions = await TrackerDB.getAll('sessions');
    const pom = sessions.filter(s => s.type === 'pomodoro').length;
    const free = sessions.filter(s => s.type === 'free').length;
    const pomEl = document.getElementById('exp-pomodoro');
    const freeEl = document.getElementById('exp-freeform');
    if (pomEl) pomEl.textContent = pom;
    if (freeEl) freeEl.textContent = free;
  }

  return { init, render };
})();
