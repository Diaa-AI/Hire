/* applications.js - applications list, status changes (HR) and timeline. */
(async function () {
  'use strict';
  const { esc, badge, fmtDate, actionBtn, icon } = UI;
  const sess = Services.getSession();
  const { user, content, settings } = await Shell.init({ page: 'applications', title: sess && sess.role === 'broker' ? 'My Applications' : 'Applications', roles: ['hr', 'broker'] });
  if (!user) return;
  const isHR = user.role === 'hr';
  const q = new URLSearchParams(location.search);
  const [firstRows, brokers] = await Promise.all([Services.listApplications(), isHR ? Services.listBrokers() : Promise.resolve([])]);
  content.innerHTML = '<div class="page-head"><div><h2>' + (isHR ? 'Applications' : 'My Applications') + '</h2><p>' + (isHR ? 'Review applications and update their status.' : 'Track the progress of candidates you submitted.') + '</p></div>' + (isHR ? '' : '<button class="btn" id="new-app">' + icon('plus') + ' Submit candidate</button>') + '</div><div class="card" id="tbl"></div>';
  const jobOptions = Array.from(new Map(firstRows.map((a) => [a.jobId, a.jobTitle])).entries()).sort((a, b) => a[1].localeCompare(b[1]));
  const tbl = UI.table(document.getElementById('tbl'), {
    pageSize: settings.pageSize, sortKey: 'appliedAt', sortDir: 'desc', search: (r) => [r.id, r.candidateName, r.jobTitle, r.brokerName, r.status].join(' '), placeholder: 'Search candidate, job, ID...',
    filters: [
      { id: 'status', label: 'All statuses', options: Services.STATUSES.map((s) => [s, s]), test: (r, v) => r.status === v, value: q.get('status') || '' },
      { id: 'job', label: 'All jobs', options: jobOptions, test: (r, v) => r.jobId === v, value: q.get('job') || '' },
      ...(isHR ? [{ id: 'broker', label: 'All brokers', options: brokers.map((b) => [b.id, b.name]), test: (r, v) => r.brokerId === v, value: q.get('broker') || '' }] : [])
    ],
    columns: [
      { key: 'id', label: 'Application ID', sortable: true, render: (r) => '<span class="id">' + esc(r.id) + '</span>' },
      { key: 'candidateName', label: 'Candidate', sortable: true, render: (r) => UI.person(r.candidateName, r.candidateId) },
      { key: 'jobTitle', label: 'Job', sortable: true }, { key: 'brokerName', label: 'Broker', sortable: true },
      { key: 'appliedAt', label: 'Applied Date', sortable: true, render: (r) => fmtDate(r.appliedAt) }, { key: 'status', label: 'Status', sortable: true, render: (r) => UI.stepper(r.status, r.history) },
      { key: 'updatedAt', label: 'Last Updated', sortable: true, render: (r) => fmtDate(r.updatedAt) },
      { key: 'actions', label: 'Actions', render: (r) => '<div class="actions">' + actionBtn('view', r.id, 'eye', isHR ? 'Review / change status' : 'View timeline') + '</div>' }
    ],
    onAction: (act, r) => Flows.viewApplication(r.id, { onChange: load })
  });
  async function load() { tbl.setRows(await Services.listApplications()); }
  await load();
  const nb = document.getElementById('new-app'); if (nb) nb.addEventListener('click', () => Flows.submitCandidate({ onDone: load }));
  if (q.get('open')) Flows.viewApplication(q.get('open'), { onChange: load });
})();
