/* profile.js - Profile page (body[data-view=profile]) and Settings page (data-view=settings). */
(async function () {
  'use strict';
  const { esc, field, toast, run, initials } = UI;
  const view = document.body.dataset.view;
  const { user, content, settings } = await Shell.init({ page: view, title: view === 'profile' ? 'Profile' : 'Settings', roles: ['hr', 'broker'] });
  if (!user) return;
  if (view === 'profile') {
    const draw = (u) => {
      content.innerHTML = '<div class="page-head"><div><h2>My Profile</h2><p>View and edit your demo profile information.</p></div></div><div class="grid cols-2" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)">' +
        '<div class="card card-body"><div class="profile-head"><div class="avatar lg">' + esc(initials(u.name)) + '</div><div><h3>' + esc(u.name) + '</h3><div class="muted">' + esc(u.title || '') + '</div><span class="badge blue" style="margin-top:6px">' + (u.role === 'hr' ? 'HR Admin' : 'Broker') + '</span></div></div>' +
        '<div class="kv" style="margin-top:18px"><div class="full"><div class="k">Email</div><div class="v">' + esc(u.email) + '</div></div><div class="full"><div class="k">Phone</div><div class="v">' + esc(u.phone || '-') + '</div></div><div class="full"><div class="k">Role</div><div class="v">' + (u.role === 'hr' ? 'HR Admin' : 'Broker') + ' · ' + esc(u.id) + '</div></div><div class="full"><div class="k">Location</div><div class="v">' + esc(u.location || '-') + '</div></div><div class="full"><div class="k">About</div><div class="v">' + esc(u.bio || '-') + '</div></div></div></div>' +
        '<div class="card"><div class="card-head"><h3>Edit information</h3></div><div class="card-body"><form id="pf" novalidate><div class="form-grid">' + field('Full Name', 'name', { required: true, value: u.name }) + field('Email', 'email', { type: 'email', required: true, value: u.email }) + field('Phone', 'phone', { value: u.phone }) + field('Job title', 'title', { value: u.title }) +
        field('Location', 'location', { value: u.location, full: true }) + field('About', 'bio', { type: 'textarea', value: u.bio, full: true }) + '</div><button class="btn" type="submit" id="save-profile">Save profile</button></form></div></div></div>';
      document.getElementById('pf').addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target; const r = await run(() => Services.updateProfile(UI.formValues(f)), f); if (r) { toast('Profile updated.'); location.reload(); } });
    };
    draw(user);
  } else {
    const s = settings;
    const sw = (key, title, desc) => '<div class="switch"><div><strong>' + title + '</strong><div class="muted small">' + desc + '</div></div><input type="checkbox" data-key="' + key + '" ' + (s[key] ? 'checked' : '') + ' style="width:18px;height:18px"></div>';
    content.innerHTML = '<div class="page-head"><div><h2>Settings</h2><p>Preferences are saved in this browser.</p></div></div><div class="grid cols-2">' +
      '<div class="card"><div class="card-head"><h3>Preferences</h3></div><div class="card-body">' + field('Rows per page in tables', 'pageSize', { type: 'select', value: s.pageSize, options: [[5, '5'], [10, '10'], [20, '20'], [50, '50']] }) + sw('notifyStatus', 'Status change alerts', 'Show a notice when an application status changes.') + sw('notifyJobs', 'New job alerts', 'Notify when new jobs are published.') + sw('notifyWeekly', 'Weekly summary', 'Receive a weekly performance summary.') + '<div style="margin-top:14px"><button class="btn" id="save-settings">Save settings</button></div></div></div>' +
      '<div class="grid"><div class="card"><div class="card-head"><h3>Change password</h3></div><div class="card-body"><form id="pw" novalidate>' + field('Current password', 'current', { type: 'password', required: true }) + field('New password', 'next', { type: 'password', required: true }) + field('Confirm new password', 'confirm', { type: 'password', required: true }) + '<button class="btn" type="submit">Update password</button><div class="muted small" style="margin-top:8px">Demo only: nothing is stored.</div></form></div></div>' +
      '<div class="card"><div class="card-head"><h3>Demo data</h3></div><div class="card-body"><p class="muted" style="margin-top:0">Restore the original demo candidates, jobs, applications and brokers in data/db.json. Your changes will be lost.</p><button class="btn danger" id="reset-data">Reset demo data</button></div></div></div></div>';
    document.getElementById('save-settings').addEventListener('click', async () => {
      const v = { pageSize: Number(document.getElementById('f_pageSize').value) };
      document.querySelectorAll('[data-key]').forEach((c) => { v[c.dataset.key] = c.checked; });
      await Services.saveSettings(v); toast('Settings saved.');
    });
    const pw = document.getElementById('pw');
    pw.addEventListener('submit', async (e) => { e.preventDefault(); const v = UI.formValues(pw); try { await Services.changePassword(v.current, v.next, v.confirm); UI.clearErrors(pw); pw.reset(); toast('Password updated (demo).'); } catch (err) { UI.showErrors(pw, { next: err.message }); } });
    document.getElementById('reset-data').addEventListener('click', async () => {
      if (!(await UI.confirm({ title: 'Reset demo data', message: 'This restores all demo data and discards your changes.', confirmLabel: 'Reset', danger: true }))) return;
      await Services.resetDemoData(); toast('Demo data restored.'); setTimeout(() => location.reload(), 600);
    });
  }
})();
