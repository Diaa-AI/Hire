/* charts.js - thin Chart.js wrappers with the shared palette. Chart.js is vendored in assets/vendor. */
(function () {
  'use strict';
  const registry = {};
  const PALETTE = ['#2563eb', '#16a34a', '#f59e0b', '#7c3aed', '#ef4444', '#0ea5e9', '#14b8a6', '#f97316', '#64748b', '#ec4899'];
  if (window.Chart) { Chart.defaults.font.family = "'Inter', system-ui, sans-serif"; Chart.defaults.color = '#64748b'; Chart.defaults.maintainAspectRatio = false; }
  function make(id, cfg) {
    const el = document.getElementById(id); if (!el || !window.Chart) return null;
    if (registry[id]) registry[id].destroy();
    return (registry[id] = new Chart(el, cfg));
  }
  const grid = { color: '#eef2f7' };
  const Charts = {
    PALETTE,
    doughnut(id, labels, data, colors) { return make(id, { type: 'doughnut', data: { labels, datasets: [{ data, backgroundColor: colors || PALETTE, borderWidth: 2, borderColor: '#fff' }] }, options: { cutout: '62%', plugins: { legend: { position: 'right', labels: { boxWidth: 10, usePointStyle: true } } } } }); },
    line(id, labels, data, label) { return make(id, { type: 'line', data: { labels, datasets: [{ label, data, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.12)', fill: true, tension: .35, pointRadius: 3 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid }, x: { grid: { display: false } } } } }); },
    bar(id, labels, datasets, opts) { opts = opts || {}; return make(id, { type: 'bar', data: { labels, datasets: datasets.map((d, i) => Object.assign({ backgroundColor: PALETTE[i], borderRadius: 5, maxBarThickness: 28 }, d)) }, options: { indexAxis: opts.horizontal ? 'y' : 'x', plugins: { legend: { display: datasets.length > 1 } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: opts.horizontal ? grid : { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 }, grid: opts.horizontal ? { display: false } : grid } } } }); }
  };
  window.Charts = Charts;
})();
