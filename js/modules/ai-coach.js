// ===================================================
// AI CS Tracker Pro — AI Coach Module
// Mood-aware summaries, flashcards, quiz, smart chatbot
// ===================================================

const AICoachModule = (() => {
  const TIPS_HIGH = [
    "💪 Solve a Hard LeetCode problem today!",
    "🎤 Do a mock interview — you're in great shape!",
    "🏗️ Build a complex feature in your project",
    "📚 Dive into system design concepts",
    "🤝 Review someone's PR on GitHub"
  ];
  const TIPS_LOW = [
    "📖 Revise notes instead of solving new problems",
    "🎥 Watch a relaxing CS tutorial video",
    "🔄 Review previously solved easy problems",
    "🧹 Organize your study materials or bookmarks",
    "🧘 Take breaks between short study sessions"
  ];
  const TIPS_NEUTRAL = [
    "Practice Cursor IDE for 30 min today",
    "Try GitHub Copilot on a new project",
    "Review spaced repetition flashcards",
    "Solve 2 Medium LeetCode problems",
    "Read about transformers architecture",
    "Practice SQL joins",
    "Build a small API project"
  ];

  const CHAT_RESPONSES = {
    'hello': 'Hey! Ready to study? Try starting a Pomodoro session!',
    'help': 'I can help with: study tips, flashcards, quiz mode, and daily reminders!',
    'dsa': 'DSA tip: Practice arrays & strings first, then move to trees & graphs. Do 2 problems daily.',
    'ml': 'ML tip: Start with linear regression, understand the math, then move to neural networks.',
    'motivation': 'Remember: Every expert was once a beginner. Consistency > intensity!',
    'burnout': 'Take a 15-min walk, drink water, and do some stretching. Your brain needs rest too!',
    'interview': 'Focus on: 1) Data Structures 2) System Design 3) Behavioral questions. Mock interviews help!',
    'default': 'Interesting! Let me think about that. Meanwhile, have you completed today\'s study goals?'
  };

  let flashcards = [];
  let currentCard = 0;
  let quizMode = false;
  let currentMoodState = null;

  async function init() {
    const moods = await TrackerDB.getAll('mood');
    currentMoodState = HomeModule.analyzeMood(moods);
    render();
  }

  function render() {
    const container = document.getElementById('ai-coach-content');
    if (!container) return;

    const ms = currentMoodState || { label: 'neutral', current: '😐', isLow: false, isHigh: false };
    const tips = ms.isLow ? TIPS_LOW : ms.isHigh ? TIPS_HIGH : TIPS_NEUTRAL;
    const todayTip = tips[new Date().getDay() % tips.length];
    const moodLabel = ms.isLow ? '😞 Low Mood Detected' : ms.isHigh ? '😊 Great Mood!' : '😐 Neutral Mood';
    const moodColor = ms.isLow ? 'var(--warning)' : ms.isHigh ? 'var(--success)' : 'var(--accent)';
    const studyPlan = getMoodStudyPlan(ms);

    container.innerHTML = `
      <!-- Mood-Aware Study Plan -->
      <div class="glass-card mb-4 animate-slide" style="border-left:4px solid ${moodColor}">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-brain me-1"></i> ${studyPlan.title}</span>
          <span class="badge-themed" style="background:${moodColor}20;color:${moodColor};padding:0.3rem 0.8rem">${ms.current} ${moodLabel}</span>
        </div>
        <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:0.75rem">${studyPlan.description}</p>
        <div class="row g-2">
          ${studyPlan.tasks.map(t => `
            <div class="col-6 col-md-4">
              <div class="glass-card" style="padding:0.6rem 0.8rem;background:var(--glass);cursor:pointer" onmouseover="this.style.borderColor='${moodColor}'" onmouseout="this.style.borderColor='var(--border)'">
                <div style="font-size:0.82rem;font-weight:500">${t.icon} ${t.name}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${t.detail}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card" style="border-left:4px solid ${moodColor}">
            <div class="d-flex align-items-center gap-3">
              <i class="fas fa-lightbulb" style="font-size:1.5rem;color:var(--accent4)"></i>
              <div>
                <strong>Daily AI Tip</strong> <small class="text-muted-themed">(mood-adjusted)</small>
                <p class="mb-0 text-muted-themed" style="font-size:0.85rem">${todayTip}</p>
              </div>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-title mb-2"><i class="fas fa-brain me-1"></i> Note Summarizer</div>
            <textarea id="coach-input" class="form-control form-control-themed" rows="3" placeholder="Paste your notes or code here..."></textarea>
            <div class="d-flex gap-2 mt-2">
              <button class="btn-glow btn-sm" onclick="AICoachModule.summarize()"><i class="fas fa-compress me-1"></i>Summarize</button>
              <button class="btn-outline-themed btn-sm" onclick="AICoachModule.generateFlashcards()"><i class="fas fa-clone me-1"></i>Flashcards</button>
            </div>
            <div id="summary-output" class="mt-2"></div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-clone"></i> Flashcards</span>
              <button class="btn-outline-themed btn-sm" onclick="AICoachModule.toggleQuiz()">${quizMode ? '📖 Review' : '🧠 Quiz'}</button>
            </div>
            <div id="flashcard-area">
              ${flashcards.length ? renderFlashcard() : '<p class="text-muted-themed" style="font-size:0.85rem">Generate flashcards from your notes above, or add manually.</p>'}
            </div>
            <div class="d-flex gap-2 mt-2 justify-content-center">
              <button class="btn-icon" onclick="AICoachModule.prevCard()"><i class="fas fa-chevron-left"></i></button>
              <span style="font-size:0.85rem;line-height:36px" id="card-counter">${flashcards.length ? `${currentCard + 1}/${flashcards.length}` : '0/0'}</span>
              <button class="btn-icon" onclick="AICoachModule.nextCard()"><i class="fas fa-chevron-right"></i></button>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="glass-card">
            <div class="section-header">
              <span class="section-title"><i class="fas fa-robot"></i> AI Chat</span>
            </div>
            <div class="chat-container" id="chat-container">
              <div class="chat-bubble bot">${getMoodGreeting(ms)}</div>
            </div>
            <div class="d-flex gap-2 mt-2">
              <input type="text" id="chat-input" class="form-control form-control-themed" placeholder="Ask me anything..." onkeypress="if(event.key==='Enter')AICoachModule.sendChat()">
              <button class="btn-glow" onclick="AICoachModule.sendChat()"><i class="fas fa-paper-plane"></i></button>
            </div>
          </div>
        </div>
      </div>

      <div class="glass-card">
        <div class="section-header">
          <span class="section-title"><i class="fas fa-calendar-check"></i> Spaced Repetition Schedule</span>
        </div>
        <div id="spaced-rep">
          <p class="text-muted-themed" style="font-size:0.85rem">Review intervals: 1 day → 3 days → 7 days → 14 days → 30 days</p>
          <div class="d-flex gap-2 flex-wrap" id="review-schedule"></div>
        </div>
      </div>
    `;

    loadReviewSchedule();
  }

  function summarize() {
    const input = document.getElementById('coach-input').value.trim();
    if (!input) { Notifications.warning('Please enter some text!'); return; }
    const output = document.getElementById('summary-output');
    const sentences = input.split(/[.!?\n]+/).filter(s => s.trim().length > 10);
    const keywords = extractKeywords(input);
    const bulletPoints = sentences.slice(0, 5).map(s => `• ${s.trim()}`).join('<br>');

    output.innerHTML = `
      <div class="glass-card mt-2" style="background:var(--glass)">
        <strong style="font-size:0.85rem">📝 Summary</strong>
        <div style="font-size:0.83rem;margin-top:0.5rem">${bulletPoints}</div>
        <div class="mt-2"><strong style="font-size:0.8rem">🏷️ Keywords:</strong> <span style="font-size:0.8rem">${keywords.join(', ')}</span></div>
      </div>
    `;
  }

  function extractKeywords(text) {
    const stopWords = new Set(['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'with', 'to', 'for', 'of', 'it', 'this', 'that', 'are', 'was', 'be', 'has', 'had', 'do', 'does']);
    const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
    const freq = {};
    words.forEach(w => { if (w.length > 3 && !stopWords.has(w)) freq[w] = (freq[w] || 0) + 1; });
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => e[0]);
  }

  function generateFlashcards() {
    const input = document.getElementById('coach-input').value.trim();
    if (!input) { Notifications.warning('Enter notes first!'); return; }
    const sentences = input.split(/[.!?\n]+/).filter(s => s.trim().length > 15);
    flashcards = sentences.slice(0, 10).map((s, i) => {
      const trimmed = s.trim();
      const midPoint = Math.floor(trimmed.length / 2);
      const spaceIdx = trimmed.indexOf(' ', midPoint);
      return {
        question: trimmed.slice(0, spaceIdx > 0 ? spaceIdx : midPoint) + '...?',
        answer: trimmed,
        nextReview: new Date(Date.now() + (i + 1) * 86400000).toISOString(),
        interval: 1
      };
    });
    currentCard = 0;
    Notifications.success(`📇 Generated ${flashcards.length} flashcards!`);
    render();
  }

  function renderFlashcard() {
    if (!flashcards.length) return '';
    const card = flashcards[currentCard];
    return `
      <div class="glass-card text-center" style="min-height:120px;cursor:pointer;background:var(--glass)" onclick="this.querySelector('.fc-answer').style.display=this.querySelector('.fc-answer').style.display==='none'?'block':'none'">
        <div style="font-size:0.95rem;font-weight:600">${card.question}</div>
        <div class="fc-answer mt-2" style="display:none;font-size:0.85rem;color:var(--accent)">${card.answer}</div>
        <small class="text-muted-themed d-block mt-2">Click to reveal answer</small>
      </div>
    `;
  }

  function nextCard() { if (flashcards.length) { currentCard = (currentCard + 1) % flashcards.length; updateFlashcardUI(); } }
  function prevCard() { if (flashcards.length) { currentCard = (currentCard - 1 + flashcards.length) % flashcards.length; updateFlashcardUI(); } }

  function updateFlashcardUI() {
    const area = document.getElementById('flashcard-area');
    const counter = document.getElementById('card-counter');
    if (area) area.innerHTML = renderFlashcard();
    if (counter) counter.textContent = `${currentCard + 1}/${flashcards.length}`;
  }

  function toggleQuiz() { quizMode = !quizMode; render(); }

  function getMoodGreeting(ms) {
    if (ms.isLow) return '💛 Hey, I notice you\'re not feeling great. That\'s okay! Let\'s take it easy today. I\'ll suggest lighter tasks. Ask me for help anytime.';
    if (ms.isHigh) return '🔥 You\'re in a great mood! Perfect time for challenging tasks. Want me to suggest a hard DSA problem or mock interview?';
    return '👋 Hi! I\'m your AI study buddy. Ask me about DSA, ML, interviews, or just say hello!';
  }

  function getMoodStudyPlan(ms) {
    if (ms.isLow) {
      return {
        title: '🧘 Gentle Study Plan',
        description: 'Your mood is low — that\'s okay! Here\'s a lighter plan focused on revision and rest.',
        tasks: [
          { icon: '📖', name: 'Revise Notes', detail: 'Review existing material' },
          { icon: '🔄', name: 'Easy Problems', detail: 'Redo solved problems' },
          { icon: '🎥', name: 'Watch Tutorial', detail: 'Light video learning' },
          { icon: '🧹', name: 'Organize Files', detail: 'Clean up repos/notes' },
          { icon: '🚶', name: 'Take a Walk', detail: '15 min outdoor break' },
          { icon: '😴', name: 'Rest Early', detail: 'Prioritize sleep tonight' }
        ]
      };
    }
    if (ms.isHigh) {
      return {
        title: '🚀 Challenge Mode!',
        description: 'Great energy! Push yourself with harder tasks — this is when breakthroughs happen.',
        tasks: [
          { icon: '💪', name: 'Hard DSA', detail: 'Graphs, DP, Trees' },
          { icon: '🎤', name: 'Mock Interview', detail: 'Timed Q&A practice' },
          { icon: '🏗️', name: 'Build Project', detail: 'Work on main project' },
          { icon: '📚', name: 'New Concept', detail: 'Learn something new' },
          { icon: '🤝', name: 'Open Source', detail: 'Contribute to a repo' },
          { icon: '📝', name: 'System Design', detail: 'Practice architecture' }
        ]
      };
    }
    return {
      title: '⚡ Balanced Study Plan',
      description: 'Steady mood — maintain consistent progress with a mix of learning and practice.',
      tasks: [
        { icon: '📊', name: 'Medium Problems', detail: 'Solve 2-3 problems' },
        { icon: '🍅', name: 'Pomodoro Session', detail: '25 min focused study' },
        { icon: '✍️', name: 'Take Notes', detail: 'Write key concepts' },
        { icon: '🔍', name: 'Code Review', detail: 'Review yesterday\'s code' },
        { icon: '📖', name: 'Read Article', detail: 'One CS article today' },
        { icon: '🧠', name: 'Flashcards', detail: 'Review 10 cards' }
      ]
    };
  }

  function sendChat() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if (!msg) return;
    const container = document.getElementById('chat-container');
    container.innerHTML += `<div class="chat-bubble user">${msg}</div>`;
    input.value = '';

    setTimeout(() => {
      const lower = msg.toLowerCase();
      let response = getMoodAwareChatResponse(lower);
      container.innerHTML += `<div class="chat-bubble bot">${response}</div>`;
      container.scrollTop = container.scrollHeight;
    }, 500);
  }

  function getMoodAwareChatResponse(lower) {
    const ms = currentMoodState || { isLow: false, isHigh: false, label: 'neutral' };
    // Mood-specific overrides
    if (lower.includes('what should i do') || lower.includes('suggest') || lower.includes('plan')) {
      if (ms.isLow) return '🧘 Since you\'re feeling low, I suggest: revise old notes, redo easy problems, or watch a tutorial. Don\'t push too hard today!';
      if (ms.isHigh) return '🚀 You\'re in great shape! Try a Hard DSA problem, do a mock interview, or start building that project you\'ve been planning!';
      return '📋 Try: 2 Medium problems, 1 Pomodoro session, and review your flashcards. Balanced day!';
    }
    if (lower.includes('tired') || lower.includes('sad') || lower.includes('stressed') || lower.includes('burnout')) {
      return '💛 I hear you. It\'s okay to feel this way. Take a break, go for a walk, or do light revision. Your mental health is priority #1. 🧘';
    }
    if (lower.includes('interview')) {
      if (ms.isLow) return '📝 Not the best time for mock interviews when mood is low. Instead, review behavioral question templates and relax.';
      return '🎤 Focus on: 1) Data Structures 2) System Design 3) Behavioral questions. Want to try a mock interview?';
    }
    if (lower.includes('dsa') || lower.includes('leetcode')) {
      if (ms.isLow) return '📖 When mood is low, redo Easy problems you\'ve already solved. It builds confidence without stress!';
      if (ms.isHigh) return '💪 Great mood for DSA! Try a Hard problem. Focus on Graphs or DP — push your limits!';
      return 'DSA tip: Do 2 Medium problems daily. Arrays → Sorting → Trees → Graphs → DP is a great progression.';
    }
    // Default responses
    for (const [key, val] of Object.entries(CHAT_RESPONSES)) {
      if (lower.includes(key)) return val;
    }
    return CHAT_RESPONSES.default;
  }

  function loadReviewSchedule() {
    const container = document.getElementById('review-schedule');
    if (!container) return;
    const intervals = [1, 3, 7, 14, 30];
    const today = new Date();
    container.innerHTML = intervals.map(d => {
      const date = new Date(today.getTime() + d * 86400000);
      return `<div class="glass-card" style="padding:0.5rem 0.75rem;font-size:0.8rem">
        <div style="font-weight:600">Day ${d}</div>
        <div class="text-muted-themed">${date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</div>
      </div>`;
    }).join('');
  }

  return { init, render, summarize, generateFlashcards, nextCard, prevCard, toggleQuiz, sendChat };
})();
