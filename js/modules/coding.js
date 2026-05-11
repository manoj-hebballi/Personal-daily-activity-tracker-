// ===================================================
// AI CS Tracker Pro — Coding Hub Module
// Problem log, GitHub API, skill tree, stats
// ===================================================

const CodingModule = (() => {
  const PLATFORMS = ['LeetCode', 'HackerRank', 'CodeForces', 'GFG', 'Other'];
  const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
  const LANGUAGES = ['Python', 'Java', 'C++', 'JavaScript', 'Go', 'Other'];

  const SKILL_TREES = {
    DSA: [
      { id: 'arrays', name: 'Arrays', threshold: 5 },
      { id: 'sorting', name: 'Sorting', threshold: 8 },
      { id: 'searching', name: 'Searching', threshold: 8 },
      { id: 'stacks', name: 'Stacks', threshold: 10 },
      { id: 'trees', name: 'Trees', threshold: 12 },
      { id: 'graphs', name: 'Graphs', threshold: 15 },
      { id: 'dp', name: 'DP', threshold: 20 },
    ],
    'AI/ML': [
      { id: 'python', name: 'Python', threshold: 5 },
      { id: 'numpy', name: 'NumPy', threshold: 5 },
      { id: 'pandas', name: 'Pandas', threshold: 8 },
      { id: 'sklearn', name: 'Sklearn', threshold: 10 },
      { id: 'tf', name: 'TensorFlow', threshold: 12 },
      { id: 'projects', name: 'Projects', threshold: 15 },
    ]
  };

  let copilotTimer = null;
  let copilotSeconds = 0;
  let copilotRunning = false;

  async function init() { await render(); }

  async function render() {
    const container = document.getElementById('coding-content');
    if (!container) return;
    const problems = await TrackerDB.getAll('coding');
    const byDiff = { Easy: 0, Medium: 0, Hard: 0 };
    problems.forEach(p => { if (byDiff[p.difficulty] !== undefined) byDiff[p.difficulty]++; });

    container.innerHTML = `
      <div class="row g-3 mb-4">
        <div class="col-md-8">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-code"></i> Log Problem</span>
            </div>
            <form id="coding-form" onsubmit="CodingModule.addProblem(event)">
              <div class="row g-2">
                <div class="col-6 col-md-3">
                  <select id="code-platform" class="form-select form-select-themed">
                    ${PLATFORMS.map(p => `<option>${p}</option>`).join('')}
                  </select>
                </div>
                <div class="col-6 col-md-3">
                  <input type="text" id="code-name" class="form-control form-control-themed" placeholder="Problem name" required>
                </div>
                <div class="col-4 col-md-2">
                  <select id="code-diff" class="form-select form-select-themed">
                    ${DIFFICULTIES.map(d => `<option>${d}</option>`).join('')}
                  </select>
                </div>
                <div class="col-4 col-md-2">
                  <input type="number" id="code-time" class="form-control form-control-themed" placeholder="Min" min="1">
                </div>
                <div class="col-4 col-md-2">
                  <button type="submit" class="btn-glow w-100"><i class="fas fa-plus"></i></button>
                </div>
              </div>
              <div class="row g-2 mt-1">
                <div class="col-6">
                  <select id="code-lang" class="form-select form-select-themed">
                    ${LANGUAGES.map(l => `<option>${l}</option>`).join('')}
                  </select>
                </div>
                <div class="col-6">
                  <label class="d-flex align-items-center gap-2" style="font-size:0.85rem;margin-top:0.5rem">
                    <input type="checkbox" id="code-solved" checked> Solved
                  </label>
                </div>
              </div>
            </form>
          </div>
        </div>
        <div class="col-md-4">
          <div class="glass-card text-center">
            <div class="stat-value">${problems.length}</div>
            <div class="stat-label">Problems Logged</div>
            <div class="d-flex justify-content-center gap-3 mt-2" style="font-size:0.8rem">
              <span class="badge-themed badge-easy">E: ${byDiff.Easy}</span>
              <span class="badge-themed badge-medium">M: ${byDiff.Medium}</span>
              <span class="badge-themed badge-hard">H: ${byDiff.Hard}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fab fa-github"></i> GitHub</span>
            </div>
            <div class="d-flex gap-2 mb-3">
              <input type="text" id="github-username" class="form-control form-control-themed" placeholder="GitHub username" value="${localStorage.getItem('githubUser') || ''}">
              <button class="btn-glow" onclick="CodingModule.fetchGitHub()"><i class="fas fa-search"></i></button>
            </div>
            <div id="github-stats"></div>
            <div class="mt-3">
              <div class="section-title" style="font-size:0.88rem;margin-bottom:0.5rem">
                <i class="fas fa-fire"></i> Commit Heatmap
              </div>
              <div id="github-heatmap" class="heatmap-grid"></div>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-robot"></i> Copilot Timer</span>
            </div>
            <div class="text-center">
              <div class="timer-display" style="font-size:2rem" id="copilot-display">${Helpers.formatTime(copilotSeconds)}</div>
              <p class="text-muted-themed" style="font-size:0.8rem">Track AI-assisted coding time</p>
              <div class="d-flex gap-2 justify-content-center">
                <button class="btn-glow btn-sm" onclick="CodingModule.toggleCopilot()" id="copilot-btn">
                  ${copilotRunning ? '⏹ Stop' : '▶ Start'}
                </button>
                <button class="btn-outline-themed btn-sm" onclick="CodingModule.resetCopilot()">Reset</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="glass-card mb-4">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-sitemap"></i> Skill Tree</span>
        </div>
        <div class="row g-3">
          ${Object.entries(SKILL_TREES).map(([cat, nodes]) => `
            <div class="col-md-6">
              <h6 class="text-gradient mb-3">${cat}</h6>
              <div class="d-flex flex-column align-items-center">
                ${nodes.map((node, i) => {
                  const unlocked = problems.length >= node.threshold;
                  const mastered = problems.length >= node.threshold * 2;
                  const pct = Math.min(Math.round((problems.length / node.threshold) * 100), 100);
                  return `
                    ${i > 0 ? `<div class="skill-connector ${unlocked ? 'active' : ''}"></div>` : ''}
                    <div class="skill-node ${mastered ? 'mastered' : unlocked ? 'unlocked' : ''}" title="${node.name}: ${pct}%">
                      <div><div>${node.name}</div><div style="font-size:0.6rem;opacity:0.7">${pct}%</div></div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="glass-card">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-history"></i> Recent Problems</span>
        </div>
        <div style="max-height:300px;overflow-y:auto">
          ${problems.length ? `
          <table class="table table-themed table-sm">
            <thead><tr><th>Platform</th><th>Problem</th><th>Difficulty</th><th>Time</th><th>Lang</th></tr></thead>
            <tbody>${problems.slice(-20).reverse().map(p => `
              <tr>
                <td>${p.platform}</td><td>${p.problemName}</td>
                <td><span class="badge-themed badge-${(p.difficulty || 'easy').toLowerCase()}">${p.difficulty}</span></td>
                <td>${p.timeMin || '?'}m</td>
                <td class="font-code" style="font-size:0.8rem">${p.language || '-'}</td>
              </tr>
            `).join('')}</tbody>
          </table>` : '<p class="text-muted-themed" style="font-size:0.85rem">No problems logged yet. Start solving!</p>'}
        </div>
      </div>
    `;

    renderMockHeatmap();
  }

  async function addProblem(e) {
    e.preventDefault();
    const data = {
      platform: document.getElementById('code-platform').value,
      problemName: document.getElementById('code-name').value,
      difficulty: document.getElementById('code-diff').value,
      timeMin: parseInt(document.getElementById('code-time').value) || 0,
      language: document.getElementById('code-lang').value,
      solved: document.getElementById('code-solved').checked,
      date: Helpers.getTodayIST()
    };
    await TrackerDB.add('coding', data);
    Notifications.success(`✅ Logged: ${data.problemName}`);
    if (data.difficulty === 'Hard') Notifications.confetti();
    document.getElementById('coding-form').reset();
    document.getElementById('code-solved').checked = true;
    render();
  }

  async function fetchGitHub() {
    const username = document.getElementById('github-username').value.trim();
    if (!username) return;
    localStorage.setItem('githubUser', username);
    const statsDiv = document.getElementById('github-stats');
    statsDiv.innerHTML = '<div class="shimmer-loading" style="height:60px;border-radius:8px"></div>';
    try {
      const res = await fetch(`https://api.github.com/users/${username}`);
      if (!res.ok) throw new Error('User not found');
      const user = await res.json();
      const reposRes = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=5`);
      const repos = await reposRes.json();
      statsDiv.innerHTML = `
        <div class="d-flex align-items-center gap-3 mb-3">
          <img src="${user.avatar_url}" style="width:40px;height:40px;border-radius:50%" alt="avatar">
          <div>
            <strong>${user.name || username}</strong>
            <div style="font-size:0.8rem;color:var(--text-muted)">${user.public_repos || 0} repos · ${user.followers || 0} followers</div>
          </div>
        </div>
        <div style="font-size:0.82rem">
          ${repos.map(r => `<div class="mb-1"><i class="fas fa-code-branch me-1" style="color:var(--primary)"></i><strong>${r.name}</strong> <span class="text-muted-themed">· ${r.language || 'N/A'} · ⭐${r.stargazers_count}</span></div>`).join('')}
        </div>`;
    } catch (err) {
      statsDiv.innerHTML = `<p style="color:var(--danger);font-size:0.85rem">❌ ${err.message}</p>`;
    }
  }

  function renderMockHeatmap() {
    const grid = document.getElementById('github-heatmap');
    if (!grid) return;
    grid.innerHTML = '';
    for (let i = 0; i < 49; i++) {
      const level = Math.random() > 0.6 ? `l${Math.ceil(Math.random() * 4)}` : '';
      grid.innerHTML += `<div class="heatmap-cell ${level}"></div>`;
    }
  }

  function toggleCopilot() {
    if (copilotRunning) {
      clearInterval(copilotTimer);
      copilotRunning = false;
    } else {
      copilotTimer = setInterval(() => {
        copilotSeconds++;
        const d = document.getElementById('copilot-display');
        if (d) d.textContent = Helpers.formatTime(copilotSeconds);
      }, 1000);
      copilotRunning = true;
    }
    const btn = document.getElementById('copilot-btn');
    if (btn) btn.textContent = copilotRunning ? '⏹ Stop' : '▶ Start';
  }

  function resetCopilot() {
    clearInterval(copilotTimer);
    copilotRunning = false;
    copilotSeconds = 0;
    const d = document.getElementById('copilot-display');
    if (d) d.textContent = '00:00';
    const btn = document.getElementById('copilot-btn');
    if (btn) btn.textContent = '▶ Start';
  }

  return { init, render, addProblem, fetchGitHub, toggleCopilot, resetCopilot };
})();
