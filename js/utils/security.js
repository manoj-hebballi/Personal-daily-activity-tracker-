// ===================================================
// AI CS Tracker Pro — Security
// PIN lock, JSON backup with encryption, auto-lock
// ===================================================

const Security = (() => {
  let lockTimeout = null;
  const LOCK_DELAY = 5 * 60 * 1000; // 5 minutes

  function setPin(pin) {
    localStorage.setItem('pin', Helpers.simpleHash(pin));
    Notifications.success('🔐 PIN set successfully!');
  }

  function checkPin(pin) {
    const stored = localStorage.getItem('pin');
    if (!stored) return true;
    return Helpers.simpleHash(pin) === stored;
  }

  function hasPin() { return !!localStorage.getItem('pin'); }

  function removePin() {
    localStorage.removeItem('pin');
    Notifications.info('🔓 PIN removed');
  }

  function showLockScreen() {
    let overlay = document.getElementById('pin-overlay');
    if (overlay) { overlay.style.display = 'flex'; return; }
    overlay = document.createElement('div');
    overlay.id = 'pin-overlay';
    overlay.className = 'pin-overlay';
    overlay.innerHTML = `
      <div class="text-center">
        <i class="fas fa-lock" style="font-size:3rem;color:var(--primary);margin-bottom:1.5rem"></i>
        <h4 style="margin-bottom:0.5rem">AI CS Tracker Pro</h4>
        <p class="text-muted-themed" style="margin-bottom:1.5rem;font-size:0.88rem">Enter your 4-digit PIN</p>
        <div class="pin-dots" id="pin-dots">
          <div class="pin-dot"></div><div class="pin-dot"></div><div class="pin-dot"></div><div class="pin-dot"></div>
        </div>
        <input type="password" id="pin-input" maxlength="4" inputmode="numeric" pattern="[0-9]*"
          style="opacity:0;position:absolute;pointer-events:none" autofocus>
        <div class="d-flex gap-2 justify-content-center mt-4 flex-wrap" id="pin-pad"></div>
        <p id="pin-error" style="color:var(--danger);margin-top:1rem;font-size:0.85rem;display:none">Incorrect PIN</p>
      </div>
    `;
    document.body.appendChild(overlay);
    const pad = document.getElementById('pin-pad');
    for (let i = 1; i <= 9; i++) addPadBtn(pad, i.toString());
    addPadBtn(pad, '⌫', true);
    addPadBtn(pad, '0');
    addPadBtn(pad, '✓', true);

    let pinVal = '';
    function addPadBtn(container, label, isSpecial = false) {
      const btn = document.createElement('button');
      btn.className = 'btn-icon';
      btn.style.cssText = 'width:52px;height:52px;font-size:1.1rem;border-radius:14px';
      btn.textContent = label;
      btn.onclick = () => {
        if (label === '⌫') { pinVal = pinVal.slice(0, -1); }
        else if (label === '✓') { tryUnlock(pinVal); return; }
        else if (pinVal.length < 4) { pinVal += label; }
        updateDots(pinVal);
        if (pinVal.length === 4) setTimeout(() => tryUnlock(pinVal), 200);
      };
      container.appendChild(btn);
    }

    function updateDots(val) {
      const dots = document.querySelectorAll('#pin-dots .pin-dot');
      dots.forEach((d, i) => d.classList.toggle('filled', i < val.length));
    }

    function tryUnlock(val) {
      if (checkPin(val)) {
        overlay.style.display = 'none';
        resetAutoLock();
      } else {
        document.getElementById('pin-error').style.display = 'block';
        pinVal = '';
        updateDots('');
        setTimeout(() => { document.getElementById('pin-error').style.display = 'none'; }, 2000);
      }
    }
  }

  function hideLockScreen() {
    const overlay = document.getElementById('pin-overlay');
    if (overlay) overlay.style.display = 'none';
  }

  function resetAutoLock() {
    clearTimeout(lockTimeout);
    if (hasPin()) {
      lockTimeout = setTimeout(() => showLockScreen(), LOCK_DELAY);
    }
  }

  function initAutoLock() {
    if (!hasPin()) return;
    ['click', 'keydown', 'mousemove', 'touchstart'].forEach(evt => {
      document.addEventListener(evt, Helpers.throttle(() => resetAutoLock(), 1000));
    });
    showLockScreen();
  }

  function xorEncrypt(data, key) {
    const str = typeof data === 'string' ? data : JSON.stringify(data);
    let result = '';
    for (let i = 0; i < str.length; i++) {
      result += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return btoa(result);
  }

  function xorDecrypt(encoded, key) {
    const str = atob(encoded);
    let result = '';
    for (let i = 0; i < str.length; i++) {
      result += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  }

  async function exportBackup(encrypt = false, password = 'tracker') {
    const data = await TrackerDB.exportAll();
    let content, filename;
    if (encrypt) {
      content = xorEncrypt(data, password);
      filename = `aics-backup-encrypted-${Helpers.getTodayIST()}.dat`;
    } else {
      content = JSON.stringify(data, null, 2);
      filename = `aics-backup-${Helpers.getTodayIST()}.json`;
    }
    Helpers.downloadFile(content, filename, encrypt ? 'application/octet-stream' : 'application/json');
    Notifications.success('📦 Backup exported!');
  }

  async function importBackup(file, encrypted = false, password = 'tracker') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          let content = e.target.result;
          if (encrypted) content = xorDecrypt(content, password);
          const data = typeof content === 'string' ? JSON.parse(content) : content;
          await TrackerDB.importAll(data);
          Notifications.success('📥 Backup restored!');
          resolve(true);
        } catch (err) {
          Notifications.error('❌ Import failed: ' + err.message);
          reject(err);
        }
      };
      reader.readAsText(file);
    });
  }

  async function clearAllData() {
    const stores = ['tasks', 'sessions', 'expenses', 'skills', 'habits', 'timetable', 'notes', 'mood', 'coding', 'interviews'];
    for (const s of stores) await TrackerDB.clear(s);
    Notifications.info('🗑️ All data cleared');
  }

  return { setPin, checkPin, hasPin, removePin, showLockScreen, hideLockScreen, initAutoLock, exportBackup, importBackup, clearAllData };
})();
