/* dashboard.js - HR dashboard and Broker dashboard (chosen by body[data-view]). */
(async function () {
  'use strict';
  const { esc, badge, fmtDate, statCard, icon } = UI;
  const view = document.body.dataset.view;
  const { user, content } = await Shell.init({ page: view === 'hr' ? 'hr-dashboard' : 'broker-dashboard', title: 'Dashboard', roles: [view] });
  if (!user) return;
  const recentTable = (rows) => '<div class="table-wrap"><table class="table"><thead><tr><th>Candidate</th><th>Job</th>' + (view === 'hr' ? '<th>Broker</th>' : '') + '<th>Application Date</th><th>Current Status</th><th>Action</th></tr></thead><tbody>' +
    (rows.length ? rows.map((a) => '<tr><td>' + UI.person(a.candidateName) + '</td><td>' + esc(a.jobTitle) + '</td>' + (view === 'hr' ? '<td>' + esc(a.brokerName) + '</td>' : '') + '<td>' + fmtDate(a.appliedAt) + '</td><td>' + badge(a.status) + '</td><td><a class="btn secondary sm" href="applications.html?open=' + esc(a.id) + '">View</a></td></tr>').join('') : '<tr><td colspan="6"><div class="empty">No applications yet.</div></td></tr>') + '</tbody></table></div>';

  const data = await Services.getAnalytics();
  const c = data.counts;
  if (view === 'hr') {
    content.innerHTML = '<div class="page-head"><div><h2>Welcome back, ' + esc(user.name.split(' ')[0]) + '</h2><p>Here is how recruitment is performing across all brokers.</p></div><a class="btn" href="jobs.html?new=1">' + icon('plus') + ' Create job</a></div>' +
      '<div class="grid stats">' + statCard('Total Candidates', c.candidates, 'users') + statCard('Total Applications', c.applications, 'file', 'purple') + statCard('Active Jobs', c.activeJobs, 'briefcase') + statCard('Total Brokers', c.brokers, 'award', 'purple') +
      statCard('Accepted Candidates', c.accepted, 'thumb', 'green') + statCard('Under Review', c.underReview, 'clock', 'orange') + statCard('Rejected Candidates', c.rejected, 'x', 'red') + statCard('Hired Candidates', c.hired, 'check', 'green') + '</div>' +
      '<div class="grid cols-2 mb"><div class="card"><div class="card-head"><h3>Applications by Status</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-status" aria-label="Applications by status"></canvas></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>Applications Over Time</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-time" aria-label="Applications over time"></canvas></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>Applications by Job</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-job" aria-label="Applications by job"></canvas></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>Broker Performance</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-broker" aria-label="Broker performance"></canvas></div></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>Recent Applications</h3><a href="applications.html">View all</a></div>' + recentTable(data.recent) + '</div>';
    const st = data.byStatus.filter((s) => s.count > 0);
    Charts.doughnut('ch-status', st.map((s) => s.status), st.map((s) => s.count), st.map((s) => UI.STATUS_HEX[s.status]));
    Charts.line('ch-time', data.monthly.map((m) => m.label), data.monthly.map((m) => m.count), 'Applications');
    const jobs = data.byJob.slice(0, 7); Charts.bar('ch-job', jobs.map((j) => j.title), [{ label: 'Applications', data: jobs.map((j) => j.count), backgroundColor: '#2563eb' }], { horizontal: true });
    const bp = data.brokerPerf.slice(0, 8); Charts.bar('ch-broker', bp.map((b) => b.name.split(' ')[0]), [{ label: 'Submitted', data: bp.map((b) => b.submitted), backgroundColor: '#2563eb' }, { label: 'Hired', data: bp.map((b) => b.hired), backgroundColor: '#16a34a' }]);
  } else {
    const [jobs, cands] = await Promise.all([Services.listJobs(), Services.listCandidates()]);
    content.innerHTML = '<div class="page-head"><div><h2>Welcome back, ' + esc(user.name.split(' ')[0]) + '</h2><p>Your candidates, applications and placements at a glance.</p></div><a class="btn" href="candidates.html?new=1">' + icon('plus') + ' Add candidate</a></div>' +
      '<div class="grid stats">' + statCard('Candidates Submitted', c.candidates, 'users') + statCard('Total Applications', c.applications, 'file', 'purple') + statCard('Pending Applications', c.pending, 'clock', 'orange') + statCard('Accepted Candidates', c.accepted, 'thumb', 'green') +
      statCard('Rejected Candidates', c.rejected, 'x', 'red') + statCard('Under Training', c.training, 'graduation', 'purple') + statCard('Successful Placements', c.hired, 'award', 'green') + '</div>' +
      '<div class="grid cols-2 mb"><div class="card"><div class="card-head"><h3>Application Status</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-status" aria-label="Application status"></canvas></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>Performance Statistics</h3></div><div class="card-body" id="perf"></div></div></div>' +
      '<div class="grid cols-2 mb" style="grid-template-columns:minmax(0,1fr)"><div class="card"><div class="card-head"><h3>Available Jobs</h3><a href="jobs.html">Browse all</a></div><div class="card-body" id="jobs"></div></div>' +
      '<div class="card"><div class="card-head"><h3>Recent Applications</h3><a href="applications.html">View all</a></div>' + recentTable(data.recent) + '</div></div>';
    const st = data.byStatus.filter((s) => s.count > 0);
    if (st.length) Charts.doughnut('ch-status', st.map((s) => s.status), st.map((s) => s.count), st.map((s) => UI.STATUS_HEX[s.status]));
    const perApp = c.candidates ? (c.applications / c.candidates).toFixed(1) : '0.0';
    const bar = (label, v, color) => '<div class="bar-row"><div class="lbl">' + label + '</div><div class="track"><div class="fill" style="width:' + Math.min(100, v) + '%;background:' + color + '"></div></div><div class="num">' + v + '%</div></div>';
    document.getElementById('perf').innerHTML = bar('Acceptance rate', data.acceptanceRate, '#16a34a') + bar('Rejection rate', data.rejectionRate, '#ef4444') + bar('Placement rate', data.hiringRate, '#2563eb') +
      '<div class="muted" style="margin-top:14px">Average applications per candidate: <strong style="color:var(--gray-900)">' + perApp + '</strong></div>';
    document.getElementById('jobs').innerHTML = jobs.slice(0, 5).map((j) => '<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--gray-100)"><div><div style="font-weight:600">' + esc(j.title) + '</div><div class="muted small">EGP ' + UI.money(j.salaryMin) + ' - ' + UI.money(j.salaryMax) + ' · ' + j.vacancies + ' vacancies</div></div><a class="btn secondary sm" href="jobs.html?submit=' + esc(j.id) + '">Submit</a></div>').join('') || '<div class="empty">No open jobs right now.</div>';
  }
})();
