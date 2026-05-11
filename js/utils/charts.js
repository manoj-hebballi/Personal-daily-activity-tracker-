// ===================================================
// AI CS Tracker Pro — Chart.js Helpers
// Theme-aware chart creation with lazy init
// ===================================================

const ChartUtils = (() => {
  const charts = {};
  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

  function getColors() {
    return {
      primary: '#6c5ce7', accent: '#00cec9', coral: '#e17055',
      green: '#00b894', yellow: '#fdcb6e', blue: '#0984e3',
      purple: '#a29bfe', red: '#d63031',
      text: isDark() ? '#f0f0f5' : '#1a1a2e',
      textMuted: isDark() ? '#6b7280' : '#9ca3af',
      grid: isDark() ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
      bg: isDark() ? '#1a1f35' : '#ffffff',
      palette: ['#6c5ce7', '#00cec9', '#e17055', '#00b894', '#fdcb6e', '#0984e3', '#a29bfe', '#d63031']
    };
  }

  function defaultOptions(type) {
    const c = getColors();
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: c.text, font: { family: "'Inter', sans-serif", size: 12 }, padding: 15, usePointStyle: true }
        },
        tooltip: {
          backgroundColor: c.bg, titleColor: c.text, bodyColor: c.textMuted,
          borderColor: isDark() ? '#2a3050' : '#e5e7eb', borderWidth: 1,
          padding: 10, cornerRadius: 8,
          titleFont: { family: "'Inter', sans-serif", weight: '600' },
          bodyFont: { family: "'Inter', sans-serif" }
        }
      },
      scales: ['bar', 'line'].includes(type) ? {
        x: { ticks: { color: c.textMuted, font: { size: 11 } }, grid: { color: c.grid } },
        y: { ticks: { color: c.textMuted, font: { size: 11 } }, grid: { color: c.grid }, beginAtZero: true }
      } : undefined
    };
  }

  function create(canvasId, type, data, extraOpts = {}) {
    if (charts[canvasId]) charts[canvasId].destroy();
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const opts = defaultOptions(type);
    const merged = mergeDeep(opts, extraOpts);
    charts[canvasId] = new Chart(ctx, { type, data, options: merged });
    return charts[canvasId];
  }

  function update(canvasId, newData) {
    if (!charts[canvasId]) return;
    charts[canvasId].data = newData;
    charts[canvasId].update('active');
  }

  function destroy(canvasId) {
    if (charts[canvasId]) { charts[canvasId].destroy(); delete charts[canvasId]; }
  }

  function destroyAll() {
    Object.keys(charts).forEach(destroy);
  }

  function refreshTheme() {
    Object.entries(charts).forEach(([id, chart]) => {
      const canvas = document.getElementById(id);
      if (!canvas) return;
      const type = chart.config.type;
      const data = chart.data;
      destroy(id);
      create(id, type, data);
    });
  }

  function mergeDeep(target, source) {
    const output = Object.assign({}, target);
    if (isObject(target) && isObject(source)) {
      Object.keys(source).forEach(key => {
        if (isObject(source[key])) {
          if (!(key in target)) Object.assign(output, { [key]: source[key] });
          else output[key] = mergeDeep(target[key], source[key]);
        } else Object.assign(output, { [key]: source[key] });
      });
    }
    return output;
  }

  function isObject(item) { return item && typeof item === 'object' && !Array.isArray(item); }

  return { create, update, destroy, destroyAll, refreshTheme, getColors, charts };
})();
