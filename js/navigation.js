/*
 * navigation.js - app shell: role-based sidebar, topbar, responsive menu.
 * Usage in a page script:  const { user, content } = await Shell.init({ page, title, roles });
 */
(function () {
  'use strict';
  const { icon, esc, initials } = UI;
  const MENUS = {
    hr: [
      ['Main', [['hr-dashboard', 'Dashboard', 'dashboard'], ['candidates', 'Candidates', 'users'], ['jobs', 'Jobs', 'briefcase'], ['applications', 'Applications', 'file'], ['brokers', 'Brokers', 'award'], ['reports', 'Reports & Analytics', 'chart']]],
      ['Account', [['profile', 'Profile', 'user'], ['settings', 'Settings', 'settings']]]
    ],
    broker: [
      ['Main', [['broker-dashboard', 'Dashboard', 'dashboard'], ['candidates', 'My Candidates', 'users'], ['jobs', 'Available Jobs', 'briefcase'], ['applications', 'My Applications', 'file']]],
      ['Account', [['profile', 'Profile', 'user'], ['settings', 'Settings', 'settings']]]
    ]
  };
  const Shell = {
    async init(cfg) {
      const user = await Auth.guard(cfg.roles);
      if (!user) return {};
      const menu = MENUS[user.role];
      const nav = menu.map((g) => '<div class="nav-label">' + g[0] + '</div>' + g[1].map((i) => '<a class="nav-link ' + (i[0] === cfg.page ? 'active' : '') + '" href="' + Auth.pageUrl(i[0] + '.html') + '"' + (i[0] === cfg.page ? ' aria-current="page"' : '') + '>' + icon(i[2]) + '<span>' + i[1] + '</span></a>').join('')).join('');
      var root = document.getElementById('app');
      const top = (window.AppConfig || {}).layout !== 'sidebar';
      const links = menu.map((g) => g[1]).flat();
      const roleLabel = user.role === 'hr' ? 'HR Admin' : 'Broker';
      if (top) {
        const pills = links.map((i) => '<a class="pill ' + (i[0] === cfg.page ? 'active' : '') + '" href="' + Auth.pageUrl(i[0] + '.html') + '"' + (i[0] === cfg.page ? ' aria-current="page"' : '') + '>' + icon(i[2]) + '<span>' + i[1] + '</span></a>').join('');
        root.className = 'app topnav-layout';
        root.innerHTML =
          '<header class="topnav"><div class="topnav-in"><div class="brand"><div class="brand-logo">H</div><span>HireFlow</span></div>' +
          '<nav class="pills" id="pills" aria-label="Main navigation">' + pills + '</nav><div class="spacer"></div>' +
          '<div class="person user-top"><div class="avatar">' + esc(initials(user.name)) + '</div><div class="meta"><div style="font-weight:600">' + esc(user.name) + '</div><div class="muted small">' + roleLabel + '</div></div></div>' +
          '<button class="icon-btn" id="logout-link" title="Log out" aria-label="Log out">' + icon('logout') + '</button>' +
          '<button class="menu-btn" id="menu-btn" aria-label="Open menu">' + icon('menu') + '</button></div></header>' +
          '<div class="main"><div class="page-title"><h1>' + esc(cfg.title) + '</h1></div><main class="content" id="content"></main></div>';
        document.getElementById('menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
        document.querySelectorAll('#pills a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('nav-open')));
        const act = document.querySelector('#pills a.active'); if (act && act.scrollIntoView) act.scrollIntoView({ inline: 'center', block: 'nearest' });
        document.getElementById('logout-link').addEventListener('click', (e) => { e.preventDefault(); Auth.logout(); });
        document.title = cfg.title + ' · HireFlow';
        return { user, content: document.getElementById('content'), settings: await Services.getSettings() };
      }
      root = document.getElementById('app');
      root.className = 'app';
      root.innerHTML =
        '<aside class="sidebar" id="sidebar"><div class="brand"><div class="brand-logo">H</div><span>HireFlow</span></div><nav aria-label="Main navigation">' + nav + '</nav>' +
        '<div class="sidebar-footer"><div class="user-chip"><div class="avatar">' + esc(initials(user.name)) + '</div><div class="meta"><div class="name">' + esc(user.name) + '</div><div class="role">' + (user.role === 'hr' ? 'HR Admin' : 'Broker') + ' · ' + esc(user.id) + '</div></div></div>' +
        '<a class="nav-link" href="#" id="logout-link" style="margin-top:8px">' + icon('logout') + '<span>Log out</span></a></div></aside>' +
        '<div class="scrim" id="scrim"></div>' +
        '<div class="main"><header class="topbar"><button class="menu-btn" id="menu-btn" aria-label="Open menu">' + icon('menu') + '</button><h1>' + esc(cfg.title) + '</h1><div class="spacer"></div>' +
        '<div class="person user-top"><div class="avatar">' + esc(initials(user.name)) + '</div><div class="meta"><div style="font-weight:600">' + esc(user.name) + '</div><div class="muted small">' + (user.role === 'hr' ? 'HR Admin' : 'Broker') + '</div></div></div></header>' +
        '<main class="content" id="content"></main></div>';
      const close = () => document.body.classList.remove('nav-open');
      document.getElementById('menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
      document.getElementById('scrim').addEventListener('click', close);
      document.querySelectorAll('.sidebar .nav-link').forEach((a) => a.addEventListener('click', close));
      document.getElementById('logout-link').addEventListener('click', (e) => { e.preventDefault(); Auth.logout(); });
      document.title = cfg.title + ' · HireFlow';
      return { user, content: document.getElementById('content'), settings: await Services.getSettings() };
    }
  };
  window.Shell = Shell;
})();
