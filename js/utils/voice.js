// ===================================================
// AI CS Tracker Pro — Voice Commands
// Web Speech API, Eng/Hindi, filler detection
// ===================================================

const VoiceControl = (() => {
  let recognition = null;
  let isListening = false;
  let language = 'en-IN';
  let onCommandCallback = null;

  function init(callback) {
    onCommandCallback = callback;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { console.warn('Speech recognition not supported'); return false; }
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLowerCase().trim();
      console.log('[Voice]', transcript);
      processCommand(transcript);
    };
    recognition.onerror = (e) => { console.warn('[Voice Error]', e.error); stop(); };
    recognition.onend = () => { isListening = false; updateUI(); };
    return true;
  }

  function start() {
    if (!recognition) return;
    try { recognition.lang = language; recognition.start(); isListening = true; updateUI(); }
    catch (e) { console.warn('[Voice]', e); }
  }

  function stop() {
    if (!recognition) return;
    try { recognition.stop(); } catch (e) { /* */ }
    isListening = false;
    updateUI();
  }

  function toggle() { isListening ? stop() : start(); }

  function setLanguage(lang) {
    language = lang === 'hi' ? 'hi-IN' : 'en-IN';
    if (recognition) recognition.lang = language;
  }

  function processCommand(text) {
    const commands = [
      { patterns: ['start timer', 'timer start', 'टाइमर शुरू'], action: 'startTimer' },
      { patterns: ['stop timer', 'timer stop', 'टाइमर बंद'], action: 'stopTimer' },
      { patterns: ['pause timer', 'timer pause'], action: 'pauseTimer' },
      { patterns: ['add expense', 'expense add', 'खर्च जोड़'], action: 'addExpense', extract: extractExpense },
      { patterns: ['log mood', 'mood log', 'मूड'], action: 'logMood', extract: extractMood },
      { patterns: ['start pomodoro', 'pomodoro'], action: 'startPomodoro' },
      { patterns: ['show analytics', 'analytics', 'stats'], action: 'showAnalytics' },
    ];
    for (const cmd of commands) {
      for (const pattern of cmd.patterns) {
        if (text.includes(pattern)) {
          const data = cmd.extract ? cmd.extract(text) : {};
          if (onCommandCallback) onCommandCallback(cmd.action, data, text);
          Notifications.success(`🎤 Command: ${cmd.action}`);
          return;
        }
      }
    }
    // Check for expense shorthand like "₹200 food" or "200 rupees food"
    const expMatch = text.match(/(?:₹|rupees?\s*)(\d+)\s*(food|books|cloud|transport|other)?/i);
    if (expMatch) {
      if (onCommandCallback) onCommandCallback('addExpense', { amount: parseInt(expMatch[1]), category: expMatch[2] || 'Other' }, text);
      Notifications.success(`🎤 Expense: ₹${expMatch[1]}`);
      return;
    }
    if (onCommandCallback) onCommandCallback('unknown', {}, text);
  }

  function extractExpense(text) {
    const amtMatch = text.match(/(\d+)/);
    const cats = ['food', 'books', 'cloud', 'transport'];
    let category = 'Other';
    cats.forEach(c => { if (text.includes(c)) category = c.charAt(0).toUpperCase() + c.slice(1); });
    return { amount: amtMatch ? parseInt(amtMatch[1]) : 0, category };
  }

  function extractMood(text) {
    const moods = { happy: '😊', sad: '😢', stressed: '😰', tired: '😴', excited: '🤩', neutral: '😐' };
    for (const [key, emoji] of Object.entries(moods)) {
      if (text.includes(key)) return { mood: emoji, label: key };
    }
    return { mood: '😐', label: 'neutral' };
  }

  function detectFillers(text) {
    const fillers = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'so', 'well'];
    let count = 0;
    fillers.forEach(f => {
      const regex = new RegExp(`\\b${f}\\b`, 'gi');
      const matches = text.match(regex);
      if (matches) count += matches.length;
    });
    return count;
  }

  function updateUI() {
    const btn = document.getElementById('voice-toggle');
    if (btn) {
      btn.classList.toggle('mic-active', isListening);
      btn.innerHTML = `<i class="fas fa-microphone${isListening ? '' : '-slash'}"></i>`;
    }
  }

  return { init, start, stop, toggle, setLanguage, detectFillers, isListening: () => isListening };
})();
