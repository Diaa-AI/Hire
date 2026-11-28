/* flows.js - shared multi-page workflows: application detail + timeline, submit candidate to job. */
(function () {
  'use strict';
  const { esc, badge, fmtDate, field, modal, toast, run } = UI;

  async function viewApplication(id, opts) {
    opts = opts || {};
    let app;
    try { app = await Services.getApplication(id); } catch (e) { toast(e.message, 'error'); return; }
    const user = await Services.getCurrentUser();
    const isHR = user && user.role === 'hr';
    const body = document.createElement('div');
    const m = modal({ title: 'Application ' + app.id, size: 'wide', body, buttons: [{ label: 'Close' }] });
    function render() {
      body.innerHTML = '<div class="kv"><div><div class="k">Candidate</div><div class="v">' + esc(app.candidateName) + ' (' + esc(app.candidateId) + ')</div></div><div><div class="k">Job</div><div class="v">' + esc(app.jobTitle) + ' (' + esc(app.jobId) + ')</div></div>' +
        '<div><div class="k">Broker</div><div class="v">' + esc(app.brokerName) + '</div></div><div><div class="k">Current status</div><div class="v">' + badge(app.status) + '</div></div>' +
        '<div><div class="k">Applied</div><div class="v">' + fmtDate(app.appliedAt) + '</div></div><div><div class="k">Last updated</div><div class="v">' + fmtDate(app.updatedAt) + '</div></div></div>' +
        '<div class="stepper-wrap">' + UI.stepper(app.status, app.history, { large: true }) + '</div>' +
        (isHR ? '<form id="status-form" class="card card-body" style="background:var(--gray-50);box-shadow:none" novalidate><div class="form-grid">' +
          field('Change status to', 'status', { type: 'select', options: Services.STATUSES.filter((s) => s !== app.status).map((s) => [s, s]) }) + field('Note (optional)', 'note', { placeholder: 'Reason or next step' }) +
          '</div><div><button class="btn" type="submit" id="status-save">Update status</button></div></form>' : '') +
        '<h4 class="sec">Status timeline</h4>' + UI.statusTimeline(app.history);
      const f = body.querySelector('#status-form');
      if (f) f.addEventListener('submit', async (e) => {
        e.preventDefault(); const v = UI.formValues(f);
        const r = await run(() => Services.updateApplicationStatus(app.id, v.status, v.note));
        if (r) { toast('Status updated to ' + v.status + '.'); app = await Services.getApplication(app.id); render(); if (opts.onChange) opts.onChange(); }
      });
    }
    render(); return m;
  }

  async function submitCandidate(opts) {
    opts = opts || {};
    const [cands, jobs] = await Promise.all([Services.listCandidates(), Services.listJobs({ openOnly: true })]);
    if (!cands.length) { toast('Add a candidate first.', 'warning'); return; }
    if (!jobs.length) { toast('There are no open jobs.', 'warning'); return; }
    const form = document.createElement('form'); form.noValidate = true;
    form.innerHTML = field('Candidate', 'candidateId', { type: 'select', required: true, value: opts.candidateId, options: cands.map((c) => [c.id, c.name + ' (' + c.id + ')']) }) +
      field('Job', 'jobId', { type: 'select', required: true, value: opts.jobId, options: jobs.map((j) => [j.id, j.title + ' (' + j.id + ')']) });
    const m = modal({ title: 'Submit candidate for a job', size: 'narrow', body: form, buttons: [{ label: 'Cancel' }, { label: 'Submit application', cls: '', id: 'submit-app', onClick: async () => { form.requestSubmit(); } }] });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const v = UI.formValues(form);
      const r = await run(() => Services.createApplication(v.candidateId, v.jobId));
      if (r) { m.close(); toast(r.candidateName + ' submitted for ' + r.jobTitle + '.'); if (opts.onDone) opts.onDone(r); }
    });
  }
  window.Flows = { viewApplication, submitCandidate };
})();
