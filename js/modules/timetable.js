// ===================================================
// AI CS Tracker Pro — Timetable Module
// 7-day editable grid, drag-drop, color coding
// ===================================================

const TimetableModule = (() => {
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
  const SUBJECTS = ['DSA', 'AI/ML', 'Web Dev', 'Math', 'OS', 'DBMS', 'Networks', 'Project', 'Break', 'Free'];
  const COLORS = { DSA: '#6c5ce7', 'AI/ML': '#0984e3', 'Web Dev': '#00cec9', Math: '#fdcb6e', OS: '#e17055', DBMS: '#00b894', Networks: '#a29bfe', Project: '#d63031', Break: '#636e72', Free: 'transparent' };

  async function init() { await render(); }

  async function render() {
    const container = document.getElementById('timetable-content');
    if (!container) return;
    const entries = await TrackerDB.getAll('timetable');

    container.innerHTML = `
      <div class="section-header">
        <span class="section-title"><i class="fas fa-calendar-week"></i> Weekly Timetable</span>
        <div class="d-flex gap-2">
          <button class="btn-outline-themed btn-sm" onclick="TimetableModule.importMock()"><i class="fas fa-download me-1"></i>Import Mock</button>
          <button class="btn-outline-themed btn-sm" onclick="TimetableModule.autoSchedule()"><i class="fas fa-magic me-1"></i>Smart Plan</button>
          <button class="btn-outline-themed btn-sm" onclick="TimetableModule.clearAll()"><i class="fas fa-eraser me-1"></i>Clear</button>
        </div>
      </div>
      <div class="glass-card p-2" style="overflow-x:auto">
        <div class="timetable-grid" style="grid-template-columns: 70px repeat(7, 1fr); min-width:700px">
          <div class="tt-cell tt-header">Time</div>
          ${DAYS.map(d => `<div class="tt-cell tt-header">${d}</div>`).join('')}
          ${SLOTS.map(slot => `
            <div class="tt-cell tt-header" style="font-size:0.7rem">${slot}</div>
            ${DAYS.map((day, di) => {
              const entry = entries.find(e => e.day === di && e.slot === slot);
              const status = entry?.status || 'empty';
              const subject = entry?.subject || '';
              return `<div class="tt-cell ${status}" data-day="${di}" data-slot="${slot}" 
                onclick="TimetableModule.editSlot(${di},'${slot}')"
                style="${subject && COLORS[subject] ? `border-left:3px solid ${COLORS[subject]}` : ''}">
                ${subject || '+'}
              </div>`;
            }).join('')}
          `).join('')}
        </div>
      </div>
      <div class="mt-3 d-flex gap-3 flex-wrap" style="font-size:0.78rem">
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:rgba(9,132,227,0.3);margin-right:4px"></span>Planned</span>
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:rgba(0,184,148,0.3);margin-right:4px"></span>Done</span>
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:rgba(214,48,49,0.2);margin-right:4px"></span>Missed</span>
      </div>
    `;

    initDragDrop();
  }

  function initDragDrop() {
    if (typeof Sortable === 'undefined') return;
    const cells = document.querySelectorAll('.tt-cell:not(.tt-header)');
    cells.forEach(cell => {
      cell.setAttribute('draggable', true);
      cell.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ day: cell.dataset.day, slot: cell.dataset.slot }));
      });
      cell.addEventListener('dragover', (e) => e.preventDefault());
      cell.addEventListener('drop', async (e) => {
        e.preventDefault();
        try {
          const from = JSON.parse(e.dataTransfer.getData('text/plain'));
          const to = { day: cell.dataset.day, slot: cell.dataset.slot };
          await swapSlots(parseInt(from.day), from.slot, parseInt(to.day), to.slot);
        } catch (err) { /* ignore */ }
      });
    });
  }

  async function swapSlots(fromDay, fromSlot, toDay, toSlot) {
    const all = await TrackerDB.getAll('timetable');
    const fromEntry = all.find(e => e.day === fromDay && e.slot === fromSlot);
    const toEntry = all.find(e => e.day === toDay && e.slot === toSlot);
    if (fromEntry) {
      fromEntry.day = toDay;
      fromEntry.slot = toSlot;
      await TrackerDB.put('timetable', fromEntry);
    }
    if (toEntry) {
      toEntry.day = fromDay;
      toEntry.slot = fromSlot;
      await TrackerDB.put('timetable', toEntry);
    }
    render();
    Notifications.info('📅 Slots swapped!');
  }

  function editSlot(day, slot) {
    const modal = document.getElementById('tt-edit-modal');
    if (!modal) return;
    document.getElementById('tt-edit-day').value = day;
    document.getElementById('tt-edit-slot').value = slot;
    document.getElementById('tt-edit-subject').value = '';
    document.getElementById('tt-edit-status').value = 'planned';
    new bootstrap.Modal(modal).show();
  }

  async function saveSlot() {
    const day = parseInt(document.getElementById('tt-edit-day').value);
    const slot = document.getElementById('tt-edit-slot').value;
    const subject = document.getElementById('tt-edit-subject').value;
    const status = document.getElementById('tt-edit-status').value;

    if (!subject) return;

    const all = await TrackerDB.getAll('timetable');
    const existing = all.find(e => e.day === day && e.slot === slot);
    
    if (status === 'missed') {
      handleMissedTask(day, slot, subject);
    }

    if (existing) {
      existing.subject = subject;
      existing.status = status;
      await TrackerDB.put('timetable', existing);
    } else {
      await TrackerDB.add('timetable', { day, slot, subject, status });
    }

    bootstrap.Modal.getInstance(document.getElementById('tt-edit-modal')).hide();
    render();
    Notifications.success('📅 Slot updated!');
  }

  function handleMissedTask(day, slot, subject) {
    Notifications.warning(`Missed: ${subject}. Reschedule?`, {
      actions: [
        { label: 'To Evening', callback: () => rescheduleSlot(day, slot, subject, 'evening') },
        { label: 'To Tomorrow', callback: () => rescheduleSlot(day, slot, subject, 'tomorrow') }
      ]
    });
  }

  async function rescheduleSlot(day, slot, subject, target) {
    const all = await TrackerDB.getAll('timetable');
    let newDay = day;
    let newSlot = '19:00'; // Default evening

    if (target === 'tomorrow') {
      newDay = (day + 1) % 7;
      newSlot = '09:00';
    }

    // Find first empty slot in target time
    const targetSlots = SLOTS.slice(SLOTS.indexOf(newSlot));
    let found = false;
    for (const s of targetSlots) {
      if (!all.find(e => e.day === newDay && e.slot === s)) {
        await TrackerDB.add('timetable', { day: newDay, slot: s, subject, status: 'planned' });
        found = true;
        break;
      }
    }

    if (found) {
      Notifications.success(`📅 Rescheduled ${subject} to ${DAYS[newDay]} ${newSlot}`);
      render();
    } else {
      Notifications.error('No empty slots found for rescheduling.');
    }
  }

  async function importMock() {
    const mockData = [
      { day: 0, slot: '09:00', subject: 'DSA', status: 'planned' },
      { day: 0, slot: '11:00', subject: 'AI/ML', status: 'planned' },
      { day: 0, slot: '14:00', subject: 'Web Dev', status: 'planned' },
      { day: 1, slot: '09:00', subject: 'Math', status: 'planned' },
      { day: 1, slot: '11:00', subject: 'DSA', status: 'planned' },
      { day: 1, slot: '15:00', subject: 'Project', status: 'planned' },
      { day: 2, slot: '09:00', subject: 'OS', status: 'planned' },
      { day: 2, slot: '11:00', subject: 'AI/ML', status: 'planned' },
      { day: 2, slot: '14:00', subject: 'DBMS', status: 'planned' },
      { day: 3, slot: '09:00', subject: 'DSA', status: 'planned' },
      { day: 3, slot: '11:00', subject: 'Networks', status: 'planned' },
      { day: 3, slot: '14:00', subject: 'Web Dev', status: 'planned' },
      { day: 4, slot: '09:00', subject: 'Math', status: 'planned' },
      { day: 4, slot: '11:00', subject: 'AI/ML', status: 'planned' },
      { day: 4, slot: '14:00', subject: 'Project', status: 'planned' },
      { day: 5, slot: '10:00', subject: 'DSA', status: 'planned' },
      { day: 5, slot: '14:00', subject: 'Project', status: 'planned' },
      { day: 6, slot: '10:00', subject: 'AI/ML', status: 'planned' },
    ];
    for (const entry of mockData) await TrackerDB.add('timetable', entry);
    render();
    Notifications.success('📅 Mock timetable imported!');
  }

  async function autoSchedule() {
    const coding = await TrackerDB.getAll('coding');
    const sessions = await TrackerDB.getAll('sessions');
    
    // Identify weak subjects (fewer problems solved)
    const counts = {};
    SUBJECTS.filter(s => s !== 'Break' && s !== 'Free').forEach(s => counts[s] = 0);
    coding.forEach(p => {
      // Mapping platforms/tags to subjects if possible, but for now use categories
      const subj = SUBJECTS.find(s => p.problemName.toLowerCase().includes(s.toLowerCase()) || p.platform.toLowerCase().includes(s.toLowerCase()));
      if (subj) counts[subj]++;
    });

    const sorted = Object.entries(counts).sort((a, b) => a[1] - b[1]);
    const weakSubjects = sorted.slice(0, 3).map(e => e[0]);

    const emptySlots = [];
    const all = await TrackerDB.getAll('timetable');
    DAYS.forEach((_, di) => {
      // Prioritize morning slots for weak subjects
      SLOTS.slice(0, 6).forEach(slot => {
        if (!all.find(e => e.day === di && e.slot === slot)) emptySlots.push({ day: di, slot });
      });
    });

    if (!emptySlots.length) {
      Notifications.warning('No empty morning slots found for smart planning.');
      return;
    }

    const toFill = emptySlots.slice(0, 10);
    for (let i = 0; i < toFill.length; i++) {
      await TrackerDB.add('timetable', { 
        ...toFill[i], 
        subject: weakSubjects[i % weakSubjects.length], 
        status: 'planned' 
      });
    }
    render();
    Notifications.success(`🎯 Auto-planned for weak areas: ${weakSubjects.join(', ')}`);
  }

  async function clearAll() {
    await TrackerDB.clear('timetable');
    render();
    Notifications.info('🗑️ Timetable cleared');
  }

  return { init, render, editSlot, saveSlot, importMock, autoSchedule, clearAll };
})();
