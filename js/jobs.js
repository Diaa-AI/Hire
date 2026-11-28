/* jobs.js - HR manages jobs; brokers browse open jobs and submit candidates. */
(async function () {
  'use strict';
  const { esc, badge, fmtDate, field, modal, toast, run, actionBtn, icon, money } = UI;
  const sess = Services.getSession();
  const { user, content, settings } = await Shell.init({ page: 'jobs', title: sess && sess.role === 'broker' ? 'Available Jobs' : 'Jobs', roles: ['hr', 'broker'] });
  if (!user) return;
  const isHR = user.role === 'hr';
  const salary = (j) => 'EGP ' + money(j.salaryMin) + ' - ' + money(j.salaryMax);
  content.innerHTML = '<div class="page-head"><div><h2>' + (isHR ? 'Jobs' : 'Available Jobs') + '</h2><p>' + (isHR ? 'Create and manage job vacancies.' : 'Open vacancies you can submit candidates for.') + '</p></div>' + (isHR ? '<button class="btn" id="add-btn">' + icon('plus') + ' Add job</button>' : '') + '</div><div class="card" id="tbl"></div>';

  const tbl = UI.table(document.getElementById('tbl'), {
    pageSize: settings.pageSize, sortKey: 'createdAt', sortDir: 'desc', search: (r) => [r.id, r.title, r.description, r.requirements].join(' '), placeholder: 'Search jobs...',
    filters: isHR ? [{ id: 'status', label: 'All statuses', options: [['open', 'Open'], ['closed', 'Closed']], test: (r, v) => r.status === v }] : [],
    columns: [
      { key: 'id', label: 'Job ID', sortable: true, render: (r) => '<span class="id">' + esc(r.id) + '</span>' },
      { key: 'title', label: 'Job Title', sortable: true, render: (r) => '<strong>' + esc(r.title) + '</strong><div class="muted small" style="max-width:300px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(r.description) + '</div>' },
      { key: 'salaryMin', label: 'Salary', sortable: true, render: (r) => salary(r) }, { key: 'vacancies', label: 'Vacancies', sortable: true },
      { key: 'applicationCount', label: 'Applications', sortable: true }, { key: 'status', label: 'Status', sortable: true, render: (r) => badge(r.status) },
      { key: 'createdAt', label: 'Created', sortable: true, render: (r) => fmtDate(r.createdAt) },
      { key: 'actions', label: 'Actions', render: (r) => '<div class="actions">' + actionBtn('view', r.id, 'eye', 'View details') +
        (isHR ? actionBtn('edit', r.id, 'edit', 'Edit job') + actionBtn('apps', r.id, 'list', 'View applications') + actionBtn('toggle', r.id, r.status === 'open' ? 'ban' : 'power', r.status === 'open' ? 'Close job' : 'Reopen job') + actionBtn('delete', r.id, 'trash', 'Delete job', 'danger') : actionBtn('submit', r.id, 'send', 'Submit candidate')) + '</div>' }
    ],
    onAction: async (act, r) => {
      if (act === 'view') return showDetails(r);
      if (act === 'edit') return openForm(r);
      if (act === 'apps') { location.href = 'applications.html?job=' + encodeURIComponent(r.id); return; }
      if (act === 'submit') return Flows.submitCandidate({ jobId: r.id, onDone: load });
      if (act === 'toggle') {
        const to = r.status === 'open' ? 'closed' : 'open';
        if (to === 'closed' && !(await UI.confirm({ title: 'Close job', message: 'Close "' + r.title + '"? Brokers will no longer be able to submit candidates.', confirmLabel: 'Close job' }))) return;
        const res = await run(() => Services.setJobStatus(r.id, to)); if (res) { toast('Job ' + (to === 'open' ? 'reopened' : 'closed') + '.'); load(); }
      }
      if (act === 'delete') {
        const n = r.applicationCount;
        if (!(await UI.confirm({ title: 'Delete job', danger: true, confirmLabel: 'Delete', message: 'Delete "' + r.title + '"?' + (n ? ' This also removes its ' + n + ' application' + (n > 1 ? 's' : '') + '.' : '') + ' This cannot be undone.' }))) return;
        const res = await run(() => Services.deleteJob(r.id)); if (res) { toast('Job deleted.'); load(); }
      }
    }
  });
  async function load() { tbl.setRows(await Services.listJobs()); }
  await load();

  function showDetails(j) {
    const body = '<div class="kv"><div><div class="k">Job ID</div><div class="v">' + esc(j.id) + '</div></div><div><div class="k">Status</div><div class="v">' + badge(j.status) + '</div></div><div><div class="k">Salary</div><div class="v">' + salary(j) + ' / month</div></div><div><div class="k">Vacancies</div><div class="v">' + j.vacancies + '</div></div>' +
      '<div><div class="k">Applications</div><div class="v">' + (isHR ? j.applicationCount : j.applicationCount + ' total') + '</div></div><div><div class="k">Created</div><div class="v">' + fmtDate(j.createdAt) + '</div></div>' +
      '<div class="full"><div class="k">Description</div><div class="v">' + esc(j.description) + '</div></div><div class="full"><div class="k">Requirements</div><div class="v">' + esc(j.requirements) + '</div></div></div>';
    const buttons = [{ label: 'Close' }];
    if (isHR) buttons.push({ label: 'View applications', cls: '', onClick: () => { location.href = 'applications.html?job=' + encodeURIComponent(j.id); } });
    else buttons.push({ label: 'Submit a candidate', cls: '', id: 'submit-from-detail', onClick: (m) => { m.close(); Flows.submitCandidate({ jobId: j.id, onDone: load }); } });
    modal({ title: j.title, size: 'wide', body, buttons });
  }

  function openForm(j) {
    j = j || {}; const form = document.createElement('form'); form.noValidate = true;
    form.innerHTML = '<div class="form-grid">' + field('Job Title', 'title', { required: true, value: j.title, full: true }) + field('Description', 'description', { type: 'textarea', required: true, full: true, value: j.description }) + field('Requirements', 'requirements', { type: 'textarea', required: true, full: true, value: j.requirements }) +
      field('Minimum salary (EGP)', 'salaryMin', { type: 'number', required: true, value: j.salaryMin, min: 0 }) + field('Maximum salary (EGP)', 'salaryMax', { type: 'number', required: true, value: j.salaryMax, min: 0 }) +
      field('Number of vacancies', 'vacancies', { type: 'number', required: true, value: j.vacancies == null ? 1 : j.vacancies, min: 1 }) + field('Status', 'status', { type: 'select', value: j.status || 'open', options: [['open', 'Open'], ['closed', 'Closed']] }) + '</div>';
    const m = modal({ title: j.id ? 'Edit job' : 'Add job', size: 'wide', body: form, buttons: [{ label: 'Cancel' }, { label: j.id ? 'Save changes' : 'Create job', cls: '', id: 'save-job', onClick: async () => { form.requestSubmit(); } }] });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const v = UI.formValues(form); if (j.id) v.id = j.id;
      const r = await run(() => Services.saveJob(v), form); if (r) { m.close(); toast(j.id ? 'Job updated.' : 'Job created.'); load(); }
    });
  }
  const addBtn = document.getElementById('add-btn'); if (addBtn) addBtn.addEventListener('click', () => openForm());
  const q = new URLSearchParams(location.search);
  if (isHR && q.get('new')) openForm();
  if (!isHR && q.get('submit')) Flows.submitCandidate({ jobId: q.get('submit'), onDone: load });
})();
