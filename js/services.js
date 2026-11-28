/*
 * services.js - the ONLY data access layer used by the UI.
 *
 * Every function is async and returns plain JSON-friendly objects, so each one can later be
 * swapped for a Google Apps Script call, e.g.
 *     google.script.run / fetch(APPS_SCRIPT_URL + '?action=listCandidates')
 * without touching any page code. See README.md ("Backend integration") for the mapping.
 *
 * In this prototype data lives in localStorage under DB_KEY. Role-based scoping
 * (a broker only sees their own data) is enforced here, as a backend would.
 * No passwords or secrets are stored: mock login accepts any password with 6+ characters.
 */
(function () {
  'use strict';

  const DB_KEY = 'hrms_db_v1';
  const SESSION_KEY = 'hrms_session_v1';
  const SETTINGS_KEY = 'hrms_settings_v1';
  const REMEMBER_KEY = 'hrms_remember_email';
  const STATUSES = window.SeedData.STATUSES;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const nowISO = () => new Date().toISOString();
  const fail = (msg) => { throw new Error(msg); };

  // ---------- storage ----------
  // Data lives in data/db.json, written by server.py through /api/db.
  // Synchronous XHR keeps every Services function simple and guarantees a save has
  // reached the file before the page can change. If server.py is not running (plain
  // static server or file://) it falls back to localStorage so the app still works.
  const API = '/api/db';
  let cache = null;
  let useServer = null;
  function xhr(method, body) {
    const r = new XMLHttpRequest();
    r.open(method, API, false);
    if (body !== undefined) r.setRequestHeader('Content-Type', 'application/json');
    r.send(body);
    return r;
  }
  function loadDB() {
    cache = null; // always re-read so other tabs/manual edits of db.json are picked up
    try {
      const r = xhr('GET');
      if (r.status === 200) { cache = JSON.parse(r.responseText); useServer = true; return cache; }
      if (r.status === 404) { useServer = true; return resetDB(); }
    } catch (e) { /* no api: fall back */ }
    useServer = false;
    let raw = null;
    try { raw = localStorage.getItem(DB_KEY); } catch (e) { /* storage blocked */ }
    if (raw) { try { cache = JSON.parse(raw); return cache; } catch (e) { /* reseed */ } }
    return resetDB();
  }
  function saveDB(db) {
    cache = db;
    const text = JSON.stringify(db);
    if (useServer) {
      const r = xhr('PUT', text);
      if (r.status !== 200) fail('Could not save to data/db.json. Is server.py still running?');
    } else {
      localStorage.setItem(DB_KEY, text);
    }
  }
  function resetDB() {
    const s = window.SeedData;
    const db = clone({ users: s.users, brokers: s.brokers, candidates: s.candidates, jobs: s.jobs, applications: s.applications });
    saveDB(db);
    return db;
  }
  function storageMode() { loadDB(); return useServer ? 'file' : 'browser'; }
  function nextId(prefix, list, width) {
    const max = list.reduce((m, x) => Math.max(m, parseInt(String(x.id).split('-')[1], 10) || 0), 0);
    return prefix + '-' + String(max + 1).padStart(width || 3, '0');
  }

  // ---------- session ----------
  function readSession() {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function requireSession() { const s = readSession(); if (!s) fail('Please sign in again.'); return s; }
  function accountOf(db, session) {
    const list = session.role === 'hr' ? db.users : db.brokers;
    return list.find((u) => u.id === session.userId);
  }
  function requireHR() { const s = requireSession(); if (s.role !== 'hr') fail('Only HR can perform this action.'); return s; }
  const publicAccount = (a) => a && { id: a.id, role: a.role, name: a.name, email: a.email, phone: a.phone, title: a.title, location: a.location, bio: a.bio, active: a.active, createdAt: a.createdAt };

  async function login(email, password, remember) {
    email = String(email || '').trim().toLowerCase();
    if (!email || !password) fail('Enter your email and password.');
    if (String(password).length < 6) fail('Invalid email or password.');
    const db = loadDB();
    const acc = db.users.concat(db.brokers).find((u) => u.email.toLowerCase() === email);
    if (!acc) fail('Invalid email or password.');
    if (!acc.active) fail('This account has been deactivated. Contact HR.');
    const session = { userId: acc.id, role: acc.role, brokerId: acc.role === 'broker' ? acc.id : null, at: nowISO() };
    sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    if (remember) localStorage.setItem(REMEMBER_KEY, email); else localStorage.removeItem(REMEMBER_KEY);
    return publicAccount(acc);
  }
  async function logout() { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); return true; }
  async function getCurrentUser() {
    const s = readSession(); if (!s) return null;
    const a = accountOf(loadDB(), s);
    if (!a || !a.active) { await logout(); return null; }
    return publicAccount(a);
  }
  function getRememberedEmail() { return localStorage.getItem(REMEMBER_KEY) || ''; }
  async function requestPasswordReset(email) {
    if (!/^\S+@\S+\.\S+$/.test(String(email || ''))) fail('Enter a valid email address.');
    return { ok: true }; // mock: nothing is sent
  }
  async function updateProfile(data) {
    const s = requireSession(); const db = loadDB(); const a = accountOf(db, s);
    const name = String(data.name || '').trim(); const email = String(data.email || '').trim();
    if (name.length < 2) fail('Name must be at least 2 characters.');
    if (!/^\S+@\S+\.\S+$/.test(email)) fail('Enter a valid email address.');
    if (db.users.concat(db.brokers).some((u) => u.id !== a.id && u.email.toLowerCase() === email.toLowerCase())) fail('That email is already used by another account.');
    Object.assign(a, { name, email, phone: String(data.phone || '').trim(), title: String(data.title || '').trim(), location: String(data.location || '').trim(), bio: String(data.bio || '').trim() });
    saveDB(db); return publicAccount(a);
  }
  async function changePassword(current, next, confirm) {
    requireSession();
    if (!current) fail('Enter your current password.');
    if (String(next || '').length < 8) fail('New password must be at least 8 characters.');
    if (next !== confirm) fail('Passwords do not match.');
    return { ok: true }; // mock: nothing is stored
  }

  // ---------- settings (UI preferences) ----------
  const defaultSettings = { pageSize: 10, notifyStatus: true, notifyJobs: true, notifyWeekly: false };
  async function getSettings() { try { return Object.assign({}, defaultSettings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { return clone(defaultSettings); } }
  async function saveSettings(s) { const v = Object.assign(await getSettings(), s); localStorage.setItem(SETTINGS_KEY, JSON.stringify(v)); return v; }
  async function resetDemoData() { requireSession(); resetDB(); return true; }

  // ---------- helpers ----------
  const byId = (list, id) => list.find((x) => x.id === id);
  function brokerScope(db, session) { return session.role === 'broker' ? session.brokerId : null; }
  function enrichApp(db, a) {
    const c = byId(db.candidates, a.candidateId) || {}; const j = byId(db.jobs, a.jobId) || {}; const b = byId(db.brokers, a.brokerId) || {};
    return Object.assign(clone(a), { candidateName: c.name || 'Unknown', jobTitle: j.title || 'Deleted job', brokerName: b.name || 'Unknown' });
  }
  function scopedApps(db, session) { const b = brokerScope(db, session); return db.applications.filter((a) => !b || a.brokerId === b); }
  function actorName(db, id) { const a = byId(db.users, id) || byId(db.brokers, id); return a ? a.name : 'System'; }

  // ---------- candidates ----------
  function enrichCandidate(db, c) {
    const apps = db.applications.filter((a) => a.candidateId === c.id);
    return Object.assign(clone(c), { brokerName: (byId(db.brokers, c.brokerId) || {}).name || 'Unknown', applicationCount: apps.length });
  }
  async function listCandidates() {
    const s = requireSession(); const db = loadDB(); const b = brokerScope(db, s);
    return db.candidates.filter((c) => !b || c.brokerId === b).map((c) => enrichCandidate(db, c));
  }
  async function getCandidate(id) {
    const s = requireSession(); const db = loadDB(); const c = byId(db.candidates, id);
    if (!c || (s.role === 'broker' && c.brokerId !== s.brokerId)) fail('Candidate not found.');
    const out = enrichCandidate(db, c);
    out.applications = db.applications.filter((a) => a.candidateId === id).map((a) => enrichApp(db, a));
    return out;
  }
  function validateCandidate(d) {
    const e = {};
    if (String(d.name || '').trim().length < 3) e.name = 'Full name must be at least 3 characters.';
    if (!/^\+?[0-9\s-]{8,16}$/.test(String(d.phone || '').trim())) e.phone = 'Enter a valid phone number (8-16 digits).';
    if (!/^\S+@\S+\.\S+$/.test(String(d.email || '').trim())) e.email = 'Enter a valid email address.';
    const age = Number(d.age); if (!Number.isInteger(age) || age < 18 || age > 65) e.age = 'Age must be between 18 and 65.';
    const exp = Number(d.experience); if (d.experience === '' || !(exp >= 0 && exp <= 45)) e.experience = 'Experience must be between 0 and 45 years.';
    if (Object.keys(e).length) { const err = new Error('Please fix the highlighted fields.'); err.fields = e; throw err; }
  }
  async function saveCandidate(data) {
    const s = requireSession(); const db = loadDB();
    validateCandidate(data);
    const fields = { name: data.name.trim(), phone: data.phone.trim(), email: data.email.trim(), age: Number(data.age), address: (data.address || '').trim(), education: (data.education || '').trim(), experience: Number(data.experience), previousWork: (data.previousWork || '').trim(), notes: (data.notes || '').trim() };
    if (data.cv !== undefined) fields.cv = data.cv;
    if (data.id) {
      const c = byId(db.candidates, data.id);
      if (!c || (s.role === 'broker' && c.brokerId !== s.brokerId)) fail('Candidate not found.');
      Object.assign(c, fields);
      if (s.role === 'hr' && data.brokerId) c.brokerId = data.brokerId;
      saveDB(db); return enrichCandidate(db, c);
    }
    const brokerId = s.role === 'broker' ? s.brokerId : data.brokerId;
    if (!byId(db.brokers, brokerId)) { const err = new Error('Please fix the highlighted fields.'); err.fields = { brokerId: 'Select the broker who owns this candidate.' }; throw err; }
    if (db.candidates.some((c) => c.email.toLowerCase() === fields.email.toLowerCase())) { const err = new Error('Please fix the highlighted fields.'); err.fields = { email: 'A candidate with this email already exists.' }; throw err; }
    const c = Object.assign({ id: nextId('C', db.candidates), cv: '', brokerId, createdAt: nowISO() }, fields);
    db.candidates.push(c); saveDB(db); return enrichCandidate(db, c);
  }

  // ---------- jobs ----------
  function enrichJob(db, j) { return Object.assign(clone(j), { applicationCount: db.applications.filter((a) => a.jobId === j.id).length }); }
  async function listJobs(opts) {
    const s = requireSession(); const db = loadDB();
    let jobs = db.jobs; if (s.role === 'broker' || (opts && opts.openOnly)) jobs = jobs.filter((j) => j.status === 'open');
    return jobs.map((j) => enrichJob(db, j));
  }
  async function getJob(id) { requireSession(); const db = loadDB(); const j = byId(db.jobs, id); if (!j) fail('Job not found.'); return enrichJob(db, j); }
  function validateJob(d) {
    const e = {};
    if (String(d.title || '').trim().length < 3) e.title = 'Title must be at least 3 characters.';
    if (String(d.description || '').trim().length < 10) e.description = 'Add a description (10+ characters).';
    if (String(d.requirements || '').trim().length < 5) e.requirements = 'Add the job requirements.';
    const min = Number(d.salaryMin), max = Number(d.salaryMax);
    if (!(min > 0)) e.salaryMin = 'Enter the minimum salary.';
    if (!(max >= min)) e.salaryMax = 'Maximum must be at least the minimum.';
    const v = Number(d.vacancies); if (!Number.isInteger(v) || v < 1) e.vacancies = 'Vacancies must be 1 or more.';
    if (Object.keys(e).length) { const err = new Error('Please fix the highlighted fields.'); err.fields = e; throw err; }
  }
  async function saveJob(data) {
    requireHR(); const db = loadDB(); validateJob(data);
    const f = { title: data.title.trim(), description: data.description.trim(), requirements: data.requirements.trim(), salaryMin: Number(data.salaryMin), salaryMax: Number(data.salaryMax), vacancies: Number(data.vacancies) };
    if (data.status) f.status = data.status;
    if (data.id) { const j = byId(db.jobs, data.id); if (!j) fail('Job not found.'); Object.assign(j, f); saveDB(db); return enrichJob(db, j); }
    const j = Object.assign({ id: nextId('J', db.jobs), status: 'open', createdAt: nowISO(), createdBy: requireSession().userId }, f);
    db.jobs.push(j); saveDB(db); return enrichJob(db, j);
  }
  async function setJobStatus(id, status) {
    requireHR(); const db = loadDB(); const j = byId(db.jobs, id); if (!j) fail('Job not found.');
    if (!['open', 'closed'].includes(status)) fail('Invalid job status.');
    j.status = status; saveDB(db); return enrichJob(db, j);
  }
  async function deleteJob(id) {
    requireHR(); const db = loadDB(); if (!byId(db.jobs, id)) fail('Job not found.');
    const removed = db.applications.filter((a) => a.jobId === id).length;
    db.jobs = db.jobs.filter((j) => j.id !== id); db.applications = db.applications.filter((a) => a.jobId !== id);
    saveDB(db); return { removedApplications: removed };
  }

  // ---------- applications ----------
  async function listApplications(filter) {
    const s = requireSession(); const db = loadDB(); filter = filter || {};
    return scopedApps(db, s).filter((a) => (!filter.jobId || a.jobId === filter.jobId) && (!filter.brokerId || a.brokerId === filter.brokerId) && (!filter.candidateId || a.candidateId === filter.candidateId) && (!filter.status || a.status === filter.status)).map((a) => enrichApp(db, a));
  }
  async function getApplication(id) {
    const s = requireSession(); const db = loadDB(); const a = byId(db.applications, id);
    if (!a || (s.role === 'broker' && a.brokerId !== s.brokerId)) fail('Application not found.');
    const out = enrichApp(db, a);
    out.history = out.history.map((h) => Object.assign({}, h, { byName: actorName(db, h.by) }));
    return out;
  }
  async function createApplication(candidateId, jobId) {
    const s = requireSession(); const db = loadDB();
    const c = byId(db.candidates, candidateId); const j = byId(db.jobs, jobId);
    if (!c) fail('Select a candidate.'); if (!j) fail('Select a job.');
    if (s.role === 'broker' && c.brokerId !== s.brokerId) fail('You can only submit your own candidates.');
    const broker = byId(db.brokers, c.brokerId);
    if (!broker || !broker.active) fail('This broker account is deactivated.');
    if (j.status !== 'open') fail('This job is closed and cannot receive applications.');
    if (db.applications.some((a) => a.candidateId === candidateId && a.jobId === jobId)) fail(c.name + ' has already been submitted for this job.');
    const t = nowISO();
    const app = { id: nextId('A', db.applications), candidateId, jobId, brokerId: c.brokerId, status: 'Submitted', appliedAt: t, updatedAt: t, history: [{ status: 'Submitted', date: t, by: s.userId, note: 'Application submitted.' }] };
    db.applications.push(app); saveDB(db); return enrichApp(db, app);
  }
  async function updateApplicationStatus(id, status, note) {
    const s = requireHR(); const db = loadDB(); const a = byId(db.applications, id);
    if (!a) fail('Application not found.'); if (!STATUSES.includes(status)) fail('Invalid status.');
    if (a.status === status) fail('The application already has this status.');
    const t = nowISO();
    a.status = status; a.updatedAt = t; a.history.push({ status, date: t, by: s.userId, note: String(note || '').trim() || 'Status changed to ' + status + '.' });
    saveDB(db); return enrichApp(db, a);
  }

  // ---------- brokers ----------
  function brokerStats(db, b) {
    const apps = db.applications.filter((a) => a.brokerId === b.id);
    return { totalCandidates: db.candidates.filter((c) => c.brokerId === b.id).length, totalApplications: apps.length, placements: apps.filter((a) => a.status === 'Hired').length };
  }
  async function listBrokers() { requireHR(); const db = loadDB(); return db.brokers.map((b) => Object.assign(publicAccount(b), brokerStats(db, b))); }
  async function getBroker(id) {
    requireHR(); const db = loadDB(); const b = byId(db.brokers, id); if (!b) fail('Broker not found.');
    const apps = db.applications.filter((a) => a.brokerId === id);
    const breakdown = {}; STATUSES.forEach((st) => { breakdown[st] = apps.filter((a) => a.status === st).length; });
    const total = apps.length;
    const accepted = apps.filter((a) => a.history.some((h) => h.status === 'Accepted')).length;
    return Object.assign(publicAccount(b), brokerStats(db, b), { breakdown, acceptanceRate: total ? Math.round(accepted / total * 100) : 0, hireRate: total ? Math.round(apps.filter((a) => a.status === 'Hired').length / total * 100) : 0 });
  }
  function validateBroker(d, db, id) {
    const e = {};
    if (String(d.name || '').trim().length < 3) e.name = 'Name must be at least 3 characters.';
    const email = String(d.email || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = 'Enter a valid email address.';
    else if (db.users.concat(db.brokers).some((u) => u.id !== id && u.email.toLowerCase() === email.toLowerCase())) e.email = 'This email is already in use.';
    if (!/^\+?[0-9\s-]{8,16}$/.test(String(d.phone || '').trim())) e.phone = 'Enter a valid phone number.';
    if (Object.keys(e).length) { const err = new Error('Please fix the highlighted fields.'); err.fields = e; throw err; }
  }
  async function saveBroker(data) {
    requireHR(); const db = loadDB(); validateBroker(data, db, data.id);
    const f = { name: data.name.trim(), email: data.email.trim(), phone: data.phone.trim(), location: (data.location || '').trim() };
    if (data.id) { const b = byId(db.brokers, data.id); if (!b) fail('Broker not found.'); Object.assign(b, f); saveDB(db); return publicAccount(b); }
    const b = Object.assign({ id: nextId('B', db.brokers), role: 'broker', title: 'Recruitment Broker', bio: '', active: true, createdAt: nowISO() }, f);
    db.brokers.push(b); saveDB(db); return publicAccount(b);
  }
  async function setBrokerActive(id, active) {
    requireHR(); const db = loadDB(); const b = byId(db.brokers, id); if (!b) fail('Broker not found.');
    b.active = !!active; saveDB(db); return publicAccount(b);
  }

  // ---------- analytics ----------
  const monthLabel = (key) => new Date(key + '-01T00:00:00Z').toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  async function getAnalytics(filter) {
    const s = requireSession(); const db = loadDB(); filter = filter || {};
    let apps = scopedApps(db, s);
    if (filter.brokerId && s.role === 'hr') apps = apps.filter((a) => a.brokerId === filter.brokerId);
    if (filter.from) apps = apps.filter((a) => a.appliedAt.slice(0, 10) >= filter.from);
    if (filter.to) apps = apps.filter((a) => a.appliedAt.slice(0, 10) <= filter.to);
    const total = apps.length; const cnt = (st) => apps.filter((a) => a.status === st).length;
    const everAccepted = apps.filter((a) => a.history.some((h) => h.status === 'Accepted')).length;
    const pct = (n) => (total ? Math.round(n / total * 1000) / 10 : 0);
    const byStatus = STATUSES.map((st) => ({ status: st, count: cnt(st) }));
    // monthly
    const months = {};
    apps.forEach((a) => { const k = a.appliedAt.slice(0, 7); months[k] = (months[k] || 0) + 1; });
    const keys = Object.keys(months).sort(); const monthly = [];
    if (keys.length) {
      let [y, m] = keys[0].split('-').map(Number); const [ey, em] = keys[keys.length - 1].split('-').map(Number);
      while (y < ey || (y === ey && m <= em)) { const k = y + '-' + String(m).padStart(2, '0'); monthly.push({ month: k, label: monthLabel(k), count: months[k] || 0 }); m++; if (m > 12) { m = 1; y++; } }
    }
    // jobs
    const jobMap = {}; apps.forEach((a) => { jobMap[a.jobId] = (jobMap[a.jobId] || 0) + 1; });
    const byJob = Object.keys(jobMap).map((id) => ({ jobId: id, title: (byId(db.jobs, id) || {}).title || 'Deleted job', count: jobMap[id] })).sort((a, b) => b.count - a.count);
    // brokers
    const brokerPerf = db.brokers.filter((b) => s.role === 'hr' && (!filter.brokerId || b.id === filter.brokerId)).map((b) => {
      const ba = apps.filter((a) => a.brokerId === b.id); const hired = ba.filter((a) => a.status === 'Hired').length;
      return { brokerId: b.id, name: b.name, submitted: ba.length, accepted: ba.filter((a) => a.history.some((h) => h.status === 'Accepted')).length, hired, hireRate: ba.length ? Math.round(hired / ba.length * 100) : 0 };
    }).sort((a, b) => b.hired - a.hired || b.accepted - a.accepted || b.submitted - a.submitted);
    // funnel
    const stages = ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Accepted', 'Hired'];
    const funnel = stages.map((st) => ({ stage: st, count: apps.filter((a) => a.history.some((h) => h.status === st)).length }));
    const out = { total, acceptanceRate: pct(everAccepted), rejectionRate: pct(cnt('Rejected')), hiringRate: pct(cnt('Hired')), byStatus, monthly, byJob, brokerPerf, funnel };
    // dashboard counters
    const cands = db.candidates.filter((c) => !brokerScope(db, s) || c.brokerId === s.brokerId);
    out.counts = {
      candidates: cands.length, applications: total, activeJobs: db.jobs.filter((j) => j.status === 'open').length, brokers: db.brokers.length, activeBrokers: db.brokers.filter((b) => b.active).length,
      accepted: cnt('Accepted'), underReview: cnt('Under Review'), rejected: cnt('Rejected'), hired: cnt('Hired'), training: cnt('Training'),
      pending: ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled'].reduce((n, st) => n + cnt(st), 0)
    };
    out.recent = apps.slice().sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).slice(0, 8).map((a) => enrichApp(db, a));
    return out;
  }

  // ---------- public (no session): landing page and broker self-registration ----------
  async function listPublicJobs() {
    const db = loadDB();
    return db.jobs.filter((j) => j.status === 'open').map((j) => ({ id: j.id, title: j.title, description: j.description, requirements: j.requirements, salaryMin: j.salaryMin, salaryMax: j.salaryMax, vacancies: j.vacancies }));
  }
  async function publicStats() {
    const db = loadDB();
    return { candidates: db.candidates.length, jobs: db.jobs.filter((j) => j.status === 'open').length, brokers: db.brokers.filter((b) => b.active).length, hired: db.applications.filter((a) => a.status === 'Hired').length };
  }
  async function registerBroker(data) {
    const db = loadDB(); const name = String(data.name || '').trim(); const email = String(data.email || '').trim();
    if (name.length < 2) fail('Enter your full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Enter a valid email address.');
    if (String(data.password || '').length < 6) fail('Password must be at least 6 characters.');
    if (db.users.concat(db.brokers).some((u) => u.email.toLowerCase() === email.toLowerCase())) fail('An account with this email already exists.');
    const b = { id: nextId('B', db.brokers), role: 'broker', name, email, phone: String(data.phone || '').trim(), title: 'Recruitment Broker', location: '', bio: '', active: true, createdAt: nowISO() };
    db.brokers.push(b); saveDB(db); return { id: b.id, name: b.name, email: b.email };
  }

  window.Services = {
    STATUSES, listPublicJobs, publicStats, registerBroker,
    login, logout, getCurrentUser, getSession: readSession, getRememberedEmail, requestPasswordReset, updateProfile, changePassword,
    getSettings, saveSettings, resetDemoData, storageMode,
    listCandidates, getCandidate, saveCandidate,
    listJobs, getJob, saveJob, setJobStatus, deleteJob,
    listApplications, getApplication, createApplication, updateApplicationStatus,
    listBrokers, getBroker, saveBroker, setBrokerActive,
    getAnalytics
  };
})();
