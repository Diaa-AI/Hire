/* landing.js - public HireFlow page: theme, language, live job offers from Services (data/db.json). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let lang = localStorage.getItem('hireflow_language') || 'en';
  const money = (n) => new Intl.NumberFormat('en-EG').format(n || 0);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icons = () => window.lucide && window.lucide.createIcons();
  let jobs = [];

  window.toggleTheme = function () {
    document.body.classList.toggle('dark');
    const dark = document.body.classList.contains('dark');
    localStorage.setItem('hireflow_theme', dark ? 'dark' : 'light');
    $('themeBtn').innerHTML = '<i data-lucide="' + (dark ? 'sun' : 'moon') + '"></i>'; icons();
  };
  window.toggleLanguage = function () { lang = lang === 'en' ? 'ar' : 'en'; localStorage.setItem('hireflow_language', lang); applyLang(); };
  function applyLang() {
    const ar = lang === 'ar';
    document.documentElement.lang = lang; document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.body.setAttribute('dir', ar ? 'rtl' : 'ltr');
    $('langBtn').textContent = ar ? 'EN' : 'AR';
    document.querySelectorAll('[data-en][data-ar]').forEach((el) => { el.innerHTML = el.getAttribute(ar ? 'data-ar' : 'data-en'); });
    renderOffers(); icons();
  }
  function renderOffers() {
    const grid = $('offersGrid'); if (!grid) return; const ar = lang === 'ar';
    const count = document.querySelector('.offer-count'); if (count) count.textContent = String(jobs.length).padStart(2, '0') + (ar ? ' وظيفة متاحة' : ' OPEN POSITIONS');
    grid.innerHTML = jobs.length ? jobs.map((j) => `
      <article class="offer-card">
        <div class="offer-top"><div class="offer-icon"><i data-lucide="briefcase"></i></div><span class="open-tag">${ar ? 'متاح للتقديم' : '● Open Position'}</span></div>
        <h3>${esc(j.title)}</h3><p>${esc(j.description)}</p>
        <div class="offer-tags"><span>${j.vacancies} ${ar ? 'شاغر' : 'vacancies'}</span><span>${esc(j.requirements).slice(0, 48)}${j.requirements.length > 48 ? '…' : ''}</span></div>
        <div class="offer-bottom"><div><div class="offer-reward">${money(j.salaryMin)} - ${money(j.salaryMax)} EGP</div><small>${ar ? 'الراتب الشهري' : 'Monthly salary range'}</small></div>
        <a class="btn btn-primary" href="register.html">${ar ? 'رشّح الآن' : 'Refer Now'}</a></div>
      </article>`).join('') : '<p>No open positions right now.</p>';
    icons();
  }
  (async function init() {
    if (localStorage.getItem('hireflow_theme') === 'dark') { document.body.classList.add('dark'); $('themeBtn').innerHTML = '<i data-lucide="sun"></i>'; }
    try {
      jobs = await Services.listPublicJobs();
      const st = await Services.publicStats(); const s = document.querySelectorAll('.hero-stats strong');
      if (s.length >= 3) { s[0].textContent = st.candidates; s[1].textContent = st.jobs; s[2].textContent = st.brokers; }
    } catch (e) { jobs = []; }
    applyLang();
  })();
})();
