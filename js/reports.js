/* reports.js - analytics with date and broker filters (HR only). */
(async function () {
  'use strict';
  const { esc, statCard } = UI;
  const { user, content } = await Shell.init({ page: 'reports', title: 'Reports & Analytics', roles: ['hr'] });
  if (!user) return;
  const brokers = await Services.listBrokers();
  content.innerHTML = '<div class="page-head"><div><h2>Reports & Analytics</h2><p>Recruitment performance across jobs and brokers.</p></div></div>' +
    '<div class="card mb"><div class="toolbar"><label class="small muted">From <input class="input" type="date" id="f-from" style="width:auto"></label><label class="small muted">To <input class="input" type="date" id="f-to" style="width:auto"></label>' +
    '<select class="input" id="f-broker" aria-label="Broker"><option value="">All brokers</option>' + brokers.map((b) => '<option value="' + esc(b.id) + '">' + esc(b.name) + '</option>').join('') + '</select><button class="btn secondary sm" id="f-clear">Clear filters</button></div></div>' +
    '<div class="grid stats" id="kpis"></div>' +
    '<div class="grid cols-2 mb"><div class="card"><div class="card-head"><h3>Monthly Applications</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-month" aria-label="Monthly applications"></canvas></div></div></div>' +
    '<div class="card"><div class="card-head"><h3>Recruitment Funnel</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-funnel" aria-label="Recruitment funnel"></canvas></div></div></div>' +
    '<div class="card"><div class="card-head"><h3>Most Popular Jobs</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-jobs" aria-label="Most popular jobs"></canvas></div></div></div>' +
    '<div class="card"><div class="card-head"><h3>Broker Performance Ranking</h3></div><div class="table-wrap" id="rank"></div></div></div>';
  const $ = (id) => document.getElementById(id);
  async function load() {
    const d = await Services.getAnalytics({ from: $('f-from').value, to: $('f-to').value, brokerId: $('f-broker').value });
    $('kpis').innerHTML = statCard('Total Applications', d.total, 'file') + statCard('Acceptance Rate', d.acceptanceRate + '%', 'thumb', 'green') + statCard('Rejection Rate', d.rejectionRate + '%', 'x', 'red') + statCard('Hiring Rate', d.hiringRate + '%', 'award', 'purple');
    Charts.bar('ch-month', d.monthly.map((m) => m.label), [{ label: 'Applications', data: d.monthly.map((m) => m.count), backgroundColor: '#2563eb' }]);
    Charts.bar('ch-funnel', d.funnel.map((f) => f.stage), [{ label: 'Applications', data: d.funnel.map((f) => f.count), backgroundColor: ['#3b82f6', '#f59e0b', '#fb923c', '#eab308', '#22c55e', '#15803d'] }], { horizontal: true });
    const jobs = d.byJob.slice(0, 6); Charts.bar('ch-jobs', jobs.map((j) => j.title), [{ label: 'Applications', data: jobs.map((j) => j.count), backgroundColor: '#7c3aed' }], { horizontal: true });
    $('rank').innerHTML = '<table class="table"><thead><tr><th>#</th><th>Broker</th><th>Submitted</th><th>Accepted</th><th>Hired</th><th>Hire rate</th></tr></thead><tbody>' + (d.brokerPerf.length ? d.brokerPerf.map((b, i) => '<tr><td class="id">' + (i + 1) + '</td><td>' + UI.person(b.name) + '</td><td>' + b.submitted + '</td><td>' + b.accepted + '</td><td><strong>' + b.hired + '</strong></td><td>' + b.hireRate + '%</td></tr>').join('') : '<tr><td colspan="6"><div class="empty">No data for these filters.</div></td></tr>') + '</tbody></table>';
  }
  ['f-from', 'f-to', 'f-broker'].forEach((id) => $(id).addEventListener('change', load));
  $('f-clear').addEventListener('click', () => { $('f-from').value = ''; $('f-to').value = ''; $('f-broker').value = ''; load(); });
  await load();
})();
