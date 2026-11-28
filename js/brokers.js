/* brokers.js - HR-only broker management. */
(async function () {
  'use strict';
  const { esc, badge, fmtDate, field, modal, toast, run, actionBtn, icon } = UI;
  const { user, content, settings } = await Shell.init({ page: 'brokers', title: 'Brokers', roles: ['hr'] });
  if (!user) return;
  content.innerHTML = '<div class="page-head"><div><h2>Brokers</h2><p>Manage broker accounts and review their performance.</p></div><button class="btn" id="add-btn">' + icon('plus') + ' Add broker</button></div><div class="card" id="tbl"></div>';
  const tbl = UI.table(document.getElementById('tbl'), {
    pageSize: settings.pageSize, sortKey: 'id', search: (r) => [r.id, r.name, r.email, r.phone].join(' '), placeholder: 'Search brokers...',
    filters: [{ id: 'active', label: 'All accounts', options: [['1', 'Active'], ['0', 'Inactive']], test: (r, v) => (r.active ? '1' : '0') === v }],
    columns: [
      { key: 'id', label: 'Broker ID', sortable: true, render: (r) => '<span class="id">' + esc(r.id) + '</span>' },
      { key: 'name', label: 'Full Name', sortable: true, render: (r) => UI.person(r.name) }, { key: 'email', label: 'Email', sortable: true }, { key: 'phone', label: 'Phone' },
      { key: 'active', label: 'Account Status', sortable: true, sortValue: (r) => (r.active ? 1 : 0), render: (r) => '<span class="badge ' + (r.active ? 'green' : 'gray') + '">' + (r.active ? 'Active' : 'Inactive') + '</span>' },
      { key: 'totalCandidates', label: 'Total Candidates', sortable: true }, { key: 'placements', label: 'Successful Placements', sortable: true },
      { key: 'createdAt', label: 'Registration Date', sortable: true, render: (r) => fmtDate(r.createdAt) },
      { key: 'actions', label: 'Actions', render: (r) => '<div class="actions">' + actionBtn('view', r.id, 'eye', 'View details') + actionBtn('edit', r.id, 'edit', 'Edit broker') + actionBtn('apps', r.id, 'list', 'View applications') + actionBtn('perf', r.id, 'trend', 'View performance') + actionBtn('toggle', r.id, r.active ? 'ban' : 'power', r.active ? 'Deactivate broker' : 'Activate broker', r.active ? 'danger' : '') + '</div>' }
    ],
    onAction: async (act, r) => {
      if (act === 'view') return details(r.id);
      if (act === 'perf') return performance(r.id);
      if (act === 'edit') return openForm(r);
      if (act === 'apps') { location.href = 'applications.html?broker=' + encodeURIComponent(r.id); return; }
      if (act === 'toggle') {
        const to = !r.active;
        if (!(await UI.confirm({ title: to ? 'Activate broker' : 'Deactivate broker', message: to ? 'Allow ' + r.name + ' to sign in and submit candidates again?' : r.name + ' will no longer be able to sign in or submit candidates.', confirmLabel: to ? 'Activate' : 'Deactivate', danger: !to }))) return;
        const res = await run(() => Services.setBrokerActive(r.id, to)); if (res) { toast(r.name + (to ? ' activated.' : ' deactivated.')); load(); }
      }
    }
  });
  async function load() { tbl.setRows(await Services.listBrokers()); }
  await load();

  async function details(id) {
    const b = await Services.getBroker(id);
    const kv = (k, v) => '<div><div class="k">' + k + '</div><div class="v">' + (v ? esc(v) : '-') + '</div></div>';
    modal({ title: b.name, body: '<div class="kv">' + kv('Broker ID', b.id) + kv('Account status', b.active ? 'Active' : 'Inactive') + kv('Email', b.email) + kv('Phone', b.phone) + kv('Location', b.location) + kv('Registered', fmtDate(b.createdAt)) + kv('Total candidates', b.totalCandidates) + kv('Successful placements', b.placements) + '</div>',
      buttons: [{ label: 'Close' }, { label: 'Performance', onClick: (m) => { m.close(); performance(id); } }, { label: 'View applications', cls: '', onClick: () => { location.href = 'applications.html?broker=' + encodeURIComponent(id); } }] });
  }
  async function performance(id) {
    const b = await Services.getBroker(id); const max = Math.max(1, ...Object.values(b.breakdown));
    const rows = Services.STATUSES.map((s) => '<div class="bar-row"><div class="lbl">' + s + '</div><div class="track"><div class="fill" style="width:' + (b.breakdown[s] / max * 100) + '%;background:' + UI.STATUS_HEX[s] + '"></div></div><div class="num">' + b.breakdown[s] + '</div></div>').join('');
    modal({ title: 'Performance: ' + b.name, body: '<div class="grid stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + UI.statCard('Total applications', b.totalApplications, 'file') + UI.statCard('Placements', b.placements, 'award', 'green') + UI.statCard('Acceptance rate', b.acceptanceRate + '%', 'thumb', 'purple') + UI.statCard('Hire rate', b.hireRate + '%', 'trend', 'green') + '</div><h4 class="sec" style="margin-top:0">Applications by status</h4>' + rows, buttons: [{ label: 'Close' }] });
  }
  function openForm(b) {
    b = b || {}; const form = document.createElement('form'); form.noValidate = true;
    form.innerHTML = '<div class="form-grid">' + field('Full Name', 'name', { required: true, value: b.name, full: true }) + field('Email', 'email', { type: 'email', required: true, value: b.email }) + field('Phone', 'phone', { required: true, value: b.phone, placeholder: '+20 100 000 0000' }) + field('Location', 'location', { value: b.location, full: true }) + '</div>' + (b.id ? '' : '<p class="muted small">New brokers can sign in with their email and any password of 6+ characters in this demo.</p>');
    const m = modal({ title: b.id ? 'Edit broker' : 'Add broker', body: form, buttons: [{ label: 'Cancel' }, { label: b.id ? 'Save changes' : 'Add broker', cls: '', id: 'save-broker', onClick: async () => { form.requestSubmit(); } }] });
    form.addEventListener('submit', async (e) => { e.preventDefault(); const v = UI.formValues(form); if (b.id) v.id = b.id; const r = await run(() => Services.saveBroker(v), form); if (r) { m.close(); toast(b.id ? 'Broker updated.' : 'Broker ' + r.name + ' added.'); load(); } });
  }
  document.getElementById('add-btn').addEventListener('click', () => openForm());
})();
