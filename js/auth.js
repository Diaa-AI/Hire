/*
 * auth.js - mock authentication helpers and the login page controller.
 * Real authentication will be handled by the backend later (see README).
 */
(function () {
  'use strict';
  const inPages = location.pathname.replace(/\\/g, '/').includes('/pages/');
  const pageUrl = (name) => (inPages ? '' : 'pages/') + name;
  const homeFor = (role) => pageUrl(role === 'hr' ? 'hr-dashboard.html' : 'broker-dashboard.html');
  const loginUrl = inPages ? '../login.html' : 'login.html';

  const Auth = {
    homeFor, loginUrl, pageUrl,
    /** Returns the user if signed in and allowed, otherwise redirects and returns null. */
    async guard(roles) {
      const user = await Services.getCurrentUser();
      if (!user) { location.replace(loginUrl); return null; }
      if (roles && !roles.includes(user.role)) { location.replace(homeFor(user.role)); return null; }
      return user;
    },
    async logout() { await Services.logout(); location.href = loginUrl; }
  };
  window.Auth = Auth;

  // ----- login page -----
  if (document.body.dataset.page !== 'login') return;
  const { $, toast, icon, modal, field, esc } = UI;
  (async function init() {
    const existing = await Services.getCurrentUser();
    if (existing) { location.replace(homeFor(existing.role)); return; }
    const form = $('#login-form'), errBox = $('#login-error'), email = $('#email'), pw = $('#password');
    email.value = Services.getRememberedEmail(); if (email.value) $('#remember').checked = true;
    const toggle = $('#toggle-pw'); toggle.innerHTML = icon('eye');
    toggle.addEventListener('click', () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; toggle.innerHTML = icon(show ? 'eyeoff' : 'eye'); toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
    const demo = { hr: ['hr@talentbridge.demo', 'demo1234'], broker: ['broker@talentbridge.demo', 'demo1234'] };
    document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => { const d = demo[b.dataset.demo]; email.value = d[0]; pw.value = d[1]; errBox.classList.add('hidden'); form.requestSubmit(); }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); errBox.classList.add('hidden');
      const btn = $('#login-btn'); btn.disabled = true;
      try { const user = await Services.login(email.value, pw.value, $('#remember').checked); location.href = homeFor(user.role); }
      catch (err) { errBox.textContent = err.message; errBox.classList.remove('hidden'); btn.disabled = false; }
    });
    $('#forgot').addEventListener('click', (e) => {
      e.preventDefault();
      const body = document.createElement('form'); body.noValidate = true;
      body.innerHTML = '<p class="muted" style="margin-top:0">Enter your account email and we will send reset instructions. (Demo only: no email is sent.)</p>' + field('Email', 'email', { type: 'email', required: true, value: email.value });
      const m = modal({ title: 'Reset password', size: 'narrow', body, buttons: [{ label: 'Cancel' }, { label: 'Send reset link', cls: '', onClick: async (c) => { body.requestSubmit(); } }] });
      body.addEventListener('submit', async (ev) => { ev.preventDefault(); try { await Services.requestPasswordReset(body.elements.email.value); m.close(); toast('If that account exists, reset instructions were sent.'); } catch (err) { UI.showErrors(body, { email: err.message }); } });
    });
  })();
})();
