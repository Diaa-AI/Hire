/* candidates.js - candidates management (HR sees all, brokers see only their own). */
(async function () {
  'use strict';
  const { esc, badge, fmtDate, field, modal, toast, run, actionBtn, icon } = UI;
  const { user, content, settings } = await Shell.init({ page: 'candidates', title: user_title(), roles: ['hr', 'broker'] });
  function user_title() { const s = Services.getSession(); return s && s.role === 'broker' ? 'My Candidates' : 'Candidates'; }
  if (!user) return;
  const isHR = user.role === 'hr';
  const brokers = isHR ? await Services.listBrokers() : [];

  content.innerHTML = '<div class="page-head"><div><h2>' + (isHR ? 'Candidates' : 'My Candidates') + '</h2><p>' + (isHR ? 'All candidates submitted by brokers.' : 'Candidates you have added to the platform.') + '</p></div><button class="btn" id="add-btn">' + icon('plus') + ' Add candidate</button></div><div class="card" id="tbl"></div>';

  const tbl = UI.table(document.getElementById('tbl'), {
    pageSize: settings.pageSize, sortKey: 'createdAt', sortDir: 'desc', search: (r) => [r.id, r.name, r.phone, r.email, r.brokerName, r.education].join(' '), placeholder: 'Search name, phone, email, ID...',
    filters: [
      ...(isHR ? [{ id: 'broker', label: 'All brokers', options: brokers.map((b) => [b.id, b.name]), test: (r, v) => r.brokerId === v }] : []),
      { id: 'exp', label: 'Any experience', options: [['0', '0-1 years'], ['2', '2-5 years'], ['6', '6+ years']], test: (r, v) => v === '0' ? r.experience <= 1 : v === '2' ? r.experience >= 2 && r.experience <= 5 : r.experience >= 6 },
      { id: 'age', label: 'Any age', options: [['u25', 'Under 25'], ['25', '25-34'], ['35', '35+']], test: (r, v) => v === 'u25' ? r.age < 25 : v === '25' ? r.age >= 25 && r.age < 35 : r.age >= 35 },
      { id: 'apps', label: 'Any applications', options: [['has', 'Has applications'], ['none', 'No applications']], test: (r, v) => v === 'has' ? r.applicationCount > 0 : r.applicationCount === 0 }
    ],
    columns: [
      { key: 'id', label: 'Candidate ID', sortable: true, render: (r) => '<span class="id">' + esc(r.id) + '</span>' },
      { key: 'name', label: 'Full Name', sortable: true, render: (r) => UI.person(r.name) },
      { key: 'phone', label: 'Phone', sortable: true }, { key: 'email', label: 'Email', sortable: true },
      { key: 'age', label: 'Age', sortable: true }, { key: 'experience', label: 'Experience', sortable: true, render: (r) => r.experience + (r.experience === 1 ? ' year' : ' years') },
      { key: 'brokerName', label: 'Broker', sortable: true }, { key: 'createdAt', label: 'Registration Date', sortable: true, render: (r) => fmtDate(r.createdAt) },
      { key: 'actions', label: 'Actions', render: (r) => '<div class="actions">' + actionBtn('view', r.id, 'eye', 'View details') + actionBtn('edit', r.id, 'edit', 'Edit candidate') + actionBtn('history', r.id, 'clock', 'Application history') + '</div>' }
    ],
    onAction: (act, r) => { if (act === 'view') showDetails(r.id, false); if (act === 'history') showDetails(r.id, true); if (act === 'edit') openForm(r); }
  });
  async function load() { tbl.setRows(await Services.listCandidates()); }
  await load();

  async function showDetails(id, focusHistory) {
    let c; try { c = await Services.getCandidate(id); } catch (e) { toast(e.message, 'error'); return; }
    const kv = (k, v, full) => '<div class="' + (full ? 'full' : '') + '"><div class="k">' + k + '</div><div class="v">' + (v ? esc(v) : '<span class="muted">-</span>') + '</div></div>';
    const apps = c.applications.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>Application</th><th>Job</th><th>Applied</th><th>Status</th><th></th></tr></thead><tbody>' + c.applications.map((a) => '<tr><td>' + esc(a.id) + '</td><td>' + esc(a.jobTitle) + '</td><td>' + fmtDate(a.appliedAt) + '</td><td>' + UI.stepper(a.status, a.history) + '</td><td><button class="btn secondary sm" data-open="' + esc(a.id) + '">Timeline</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">This candidate has no applications yet.</div>';
    const body = document.createElement('div');
    body.innerHTML = '<div class="kv">' + kv('Candidate ID', c.id) + kv('Full name', c.name) + kv('Phone', c.phone) + kv('Email', c.email) + kv('Age', c.age) + kv('Years of experience', c.experience) + kv('Address', c.address) + kv('Education', c.education) + kv('Broker', c.brokerName) + kv('Registered', fmtDate(c.createdAt)) + kv('Previous work experience', c.previousWork, true) + kv('CV / Resume', c.cv, true) + kv('Notes', c.notes, true) + '</div><h4 class="sec" id="hist">Application history</h4>' + apps;
    body.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) Flows.viewApplication(b.dataset.open); });
    const buttons = [{ label: 'Close' }, { label: 'Edit', onClick: (m) => { m.close(); openForm(c); } }];
    if (!isHR) buttons.splice(1, 0, { label: 'Submit for a job', cls: '', onClick: (m) => { m.close(); Flows.submitCandidate({ candidateId: c.id, onDone: load }); } });
    const m = modal({ title: c.name, size: 'wide', body, buttons });
    if (focusHistory) setTimeout(() => body.querySelector('#hist').scrollIntoView(), 30);
  }

  function openForm(c) {
    c = c || {}; const form = document.createElement('form'); form.noValidate = true;
    form.innerHTML = '<div class="form-grid">' + field('Full Name', 'name', { required: true, value: c.name }) + field('Phone Number', 'phone', { required: true, value: c.phone, placeholder: '+20 100 000 0000' }) +
      field('Email', 'email', { type: 'email', required: true, value: c.email }) + field('Age', 'age', { type: 'number', required: true, value: c.age, min: 18, max: 65 }) +
      field('Address', 'address', { value: c.address }) + field('Education', 'education', { value: c.education }) + field('Years of Experience', 'experience', { type: 'number', required: true, value: c.experience, min: 0, max: 45 }) +
      (isHR ? field('Broker', 'brokerId', { type: 'select', required: true, value: c.brokerId || '', options: [['', 'Select broker...']].concat(brokers.map((b) => [b.id, b.name])) }) : '') +
      field('Previous Work Experience', 'previousWork', { type: 'textarea', full: true, value: c.previousWork }) +
      '<div class="field full"><label for="f_cv">CV / Resume</label><input class="input" id="f_cv" name="cvfile" type="file" accept=".pdf,.doc,.docx"><div class="muted small">' + (c.cv ? 'Current file: ' + esc(c.cv) + '. ' : '') + 'PDF or Word, max 5 MB. In this prototype only the file name is kept; later files go to Google Drive.</div><div class="err" data-err="cvfile"></div></div>' +
      field('Notes', 'notes', { type: 'textarea', full: true, value: c.notes }) + '</div>';
    const m = modal({ title: c.id ? 'Edit candidate' : 'Add candidate', size: 'wide', body: form, buttons: [{ label: 'Cancel' }, { label: c.id ? 'Save changes' : 'Add candidate', cls: '', id: 'save-candidate', onClick: async () => { form.requestSubmit(); } }] });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const v = UI.formValues(form); const file = form.elements.cvfile.files[0];
      if (file && file.size > 5 * 1024 * 1024) { UI.showErrors(form, { cvfile: 'File is larger than 5 MB.' }); return; }
      if (file && !/\.(pdf|docx?)$/i.test(file.name)) { UI.showErrors(form, { cvfile: 'Upload a PDF or Word document.' }); return; }
      if (file) v.cv = file.name;
      if (c.id) v.id = c.id;
      const r = await run(() => Services.saveCandidate(v), form);
      if (r) { m.close(); toast(c.id ? 'Candidate updated.' : 'Candidate ' + r.name + ' added.'); load(); }
    });
  }
  document.getElementById('add-btn').addEventListener('click', () => openForm());
  const q = new URLSearchParams(location.search);
  if (q.get('new')) openForm();
})();
