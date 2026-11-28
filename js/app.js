/*
 * app.js - shared UI toolkit: icons, formatting, badges, toasts, modals, confirm dialogs,
 * form helpers and a reusable searchable / sortable / paginated table.
 */
(function () {
  'use strict';

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    chart: '<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>',
    settings: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    menu: '<path d="M3 12h18"/><path d="M3 6h18"/><path d="M3 18h18"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    x: '<path d="M18 6L6 18"/><path d="M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    trend: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="M4.93 4.93l14.14 14.14"/>',
    power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><path d="M12 2v10"/>',
    award: '<circle cx="12" cy="8" r="7"/><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"/>',
    thumb: '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
    graduation: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>'
  };
  const icon = (n, cls) => '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-';
  const fmtDateTime = (iso) => iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) : '-';
  const money = (n) => Number(n).toLocaleString('en-US');
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

  const STATUS_COLOR = { 'Submitted': 'blue', 'Under Review': 'orange', 'Shortlisted': 'orange', 'Interview Scheduled': 'orange', 'Accepted': 'green', 'Rejected': 'red', 'Training': 'purple', 'Hired': 'green', 'Withdrawn': 'gray', open: 'green', closed: 'gray' };
  const STATUS_HEX = { 'Submitted': '#3b82f6', 'Under Review': '#f59e0b', 'Shortlisted': '#fb923c', 'Interview Scheduled': '#eab308', 'Accepted': '#22c55e', 'Rejected': '#ef4444', 'Training': '#8b5cf6', 'Hired': '#15803d', 'Withdrawn': '#94a3b8' };
  const badge = (s) => '<span class="badge ' + (STATUS_COLOR[s] || 'gray') + '">' + esc(s === 'open' ? 'Open' : s === 'closed' ? 'Closed' : s) + '</span>';
  const FLOW = ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Accepted', 'Training', 'Hired'];
  const SHORT = { 'Submitted': 'Submitted', 'Under Review': 'Review', 'Shortlisted': 'Shortlist', 'Interview Scheduled': 'Interview', 'Accepted': 'Accepted', 'Training': 'Training', 'Hired': 'Hired' };
  // Line-with-dots status: filled dots = stages reached, ring = current, red/gray end dot for Rejected/Withdrawn.
  const stepper = (status, history, opts) => {
    opts = opts || {};
    const hist = (history || []).map((h) => h.status);
    const idxOf = (st) => FLOW.indexOf(st);
    const ended = status === 'Rejected' || status === 'Withdrawn';
    let cur = idxOf(status);
    if (ended) { cur = -1; hist.forEach((st) => { if (idxOf(st) > cur) cur = idxOf(st); }); if (cur < 0) cur = 0; }
    const cls = ended ? (status === 'Rejected' ? 'red' : 'gray') : (status === 'Hired' || status === 'Accepted' ? 'green' : 'blue');
    const n = FLOW.length + (ended ? 1 : 0);
    let h = '<div class="stepper ' + cls + (opts.large ? ' large' : '') + '" title="' + esc(status) + '" role="img" aria-label="Status: ' + esc(status) + '">';
    for (let i = 0; i < n; i++) {
      const isEnd = ended && i === n - 1;
      let st = 'todo';
      if (isEnd) st = 'end';
      else if (i < cur || (i === cur && ended)) st = 'done';
      else if (i === cur) st = 'current';
      const label = isEnd ? status : SHORT[FLOW[i]];
      const lineDone = !isEnd && i < cur ? ' line-done' : (isEnd ? ' line-done' : '');
      h += '<div class="step ' + st + (i === 0 ? ' first' : lineDone) + '"><span class="dot"></span>' + (opts.large ? '<span class="lbl">' + esc(label) + '</span>' : '') + '</div>';
    }
    h += '</div>';
    if (!opts.large) h += '<div class="step-name">' + esc(status) + '</div>';
    return h;
  };
  const person = (name, sub) => '<div class="person"><div class="avatar">' + esc(initials(name)) + '</div><div><div>' + esc(name) + '</div>' + (sub ? '<div class="muted small">' + esc(sub) + '</div>' : '') + '</div></div>';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // ---------- toasts ----------
  function toast(message, type) {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast ' + (type || 'success');
    t.innerHTML = icon(type === 'error' ? 'alert' : 'check') + '<div>' + esc(message) + '</div>';
    box.appendChild(t); setTimeout(() => t.remove(), type === 'error' ? 5000 : 3200);
  }
  ICONS.alert = '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>';

  // ---------- modal ----------
  function modal(opts) {
    const back = document.createElement('div'); back.className = 'modal-back';
    back.innerHTML = '<div class="modal ' + (opts.size || '') + '" role="dialog" aria-modal="true"><div class="modal-head"><h3>' + esc(opts.title) + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div><div class="modal-body"></div>' + ((opts.buttons && opts.buttons.length) ? '<div class="modal-foot"></div>' : '') + '</div>';
    const body = $('.modal-body', back);
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    const ctl = { el: back, body, close() { back.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); } };
    function onKey(e) { if (e.key === 'Escape') ctl.close(); }
    document.addEventListener('keydown', onKey);
    back.addEventListener('mousedown', (e) => { if (e.target === back) ctl.close(); });
    $('[data-close]', back).addEventListener('click', ctl.close);
    const foot = $('.modal-foot', back);
    (opts.buttons || []).forEach((b) => {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn ' + (b.cls === undefined ? 'secondary' : b.cls); btn.textContent = b.label;
      if (b.id) btn.id = b.id;
      btn.addEventListener('click', async () => {
        if (!b.onClick) return ctl.close();
        btn.disabled = true;
        try { await b.onClick(ctl, btn); } finally { btn.disabled = false; }
      });
      foot.appendChild(btn);
    });
    document.body.appendChild(back);
    const first = $('input:not([type=hidden]), select, textarea', body); if (first && !opts.noFocus) first.focus();
    return ctl;
  }
  function confirmDialog(opts) {
    return new Promise((resolve) => {
      let done = false; const fin = (v) => { if (!done) { done = true; resolve(v); } };
      modal({ title: opts.title || 'Are you sure?', size: 'narrow', body: '<p style="margin:0">' + esc(opts.message) + '</p>', noFocus: true, onClose: () => fin(false),
        buttons: [{ label: 'Cancel', cls: 'secondary', onClick: (c) => { fin(false); c.close(); } }, { label: opts.confirmLabel || 'Confirm', cls: opts.danger ? 'danger' : '', id: 'confirm-yes', onClick: (c) => { fin(true); c.close(); } }] });
    });
  }

  // ---------- forms ----------
  function clearErrors(form) { $$('.err', form).forEach((e) => { e.textContent = ''; }); $$('.invalid', form).forEach((e) => e.classList.remove('invalid')); }
  function showErrors(form, fields) {
    clearErrors(form); let first = null;
    Object.keys(fields || {}).forEach((k) => {
      const input = form.elements[k]; const msg = form.querySelector('[data-err="' + k + '"]');
      if (input && input.classList) input.classList.add('invalid'); if (msg) msg.textContent = fields[k];
      if (!first && input && input.focus) first = input;
    });
    if (first) first.focus();
  }
  function formValues(form) { const o = {}; Array.from(form.elements).forEach((el) => { if (el.name && el.type !== 'file' && el.type !== 'checkbox') o[el.name] = el.value; }); return o; }
  function field(label, name, opts) {
    opts = opts || {}; const id = 'f_' + name; const val = opts.value == null ? '' : opts.value; let ctl;
    if (opts.type === 'select') ctl = '<select class="input" id="' + id + '" name="' + name + '">' + opts.options.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    else if (opts.type === 'textarea') ctl = '<textarea class="input" id="' + id + '" name="' + name + '" rows="' + (opts.rows || 3) + '">' + esc(val) + '</textarea>';
    else ctl = '<input class="input" id="' + id + '" name="' + name + '" type="' + (opts.type || 'text') + '" value="' + esc(val) + '"' + (opts.min != null ? ' min="' + opts.min + '"' : '') + (opts.max != null ? ' max="' + opts.max + '"' : '') + (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + (opts.readonly ? ' readonly' : '') + '>';
    return '<div class="field ' + (opts.full ? 'full' : '') + '"><label for="' + id + '">' + esc(label) + (opts.required ? ' <span class="req">*</span>' : '') + '</label>' + ctl + '<div class="err" data-err="' + name + '"></div></div>';
  }
  async function run(fn, form) {
    try { return await fn(); } catch (e) {
      if (e.fields && form) showErrors(form, e.fields); else toast(e.message || 'Something went wrong.', 'error');
      if (e.fields && e.message) toast(e.message, 'error');
      return undefined;
    }
  }

  // ---------- table ----------
  function table(root, opts) {
    const st = { q: '', filters: {}, sortKey: opts.sortKey || null, sortDir: opts.sortDir || 'asc', page: 1, pageSize: opts.pageSize || 10, rows: [] };
    (opts.filters || []).forEach((f) => { st.filters[f.id] = f.value || ''; });
    root.innerHTML = '<div class="toolbar"></div><div class="table-wrap"></div><div class="pager"></div>';
    const bar = $('.toolbar', root), wrap = $('.table-wrap', root), pager = $('.pager', root);
    bar.innerHTML = (opts.search ? '<div class="search">' + icon('search') + '<input class="input" type="search" placeholder="' + esc(opts.placeholder || 'Search...') + '" aria-label="Search"></div>' : '') +
      (opts.filters || []).map((f) => '<select class="input" data-filter="' + f.id + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + '</option>' + f.options.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(st.filters[f.id]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>').join('') +
      (opts.reset !== false && (opts.search || (opts.filters || []).length) ? '<button class="btn secondary sm" data-reset>Clear</button>' : '');
    const si = $('input', bar);
    if (si) si.addEventListener('input', () => { st.q = si.value.trim().toLowerCase(); st.page = 1; draw(); });
    bar.addEventListener('change', (e) => { const id = e.target.dataset && e.target.dataset.filter; if (id) { st.filters[id] = e.target.value; st.page = 1; draw(); } });
    $('[data-reset]', bar) && $('[data-reset]', bar).addEventListener('click', () => { st.q = ''; if (si) si.value = ''; $$('select', bar).forEach((s) => { s.value = ''; st.filters[s.dataset.filter] = ''; }); st.page = 1; draw(); });

    function view() {
      let rows = st.rows.filter((r) => (!st.q || opts.search(r).toLowerCase().includes(st.q)) && (opts.filters || []).every((f) => !st.filters[f.id] || f.test(r, st.filters[f.id])));
      const col = opts.columns.find((c) => c.key === st.sortKey);
      if (col) {
        const val = col.sortValue || ((r) => r[col.key]);
        rows = rows.slice().sort((a, b) => { let x = val(a), y = val(b); if (x == null) x = ''; if (y == null) y = ''; const c = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }); return st.sortDir === 'asc' ? c : -c; });
      }
      return rows;
    }
    function draw() {
      const rows = view(); const pages = Math.max(1, Math.ceil(rows.length / st.pageSize));
      if (st.page > pages) st.page = pages;
      const slice = rows.slice((st.page - 1) * st.pageSize, st.page * st.pageSize);
      wrap.innerHTML = '<table class="table"><thead><tr>' + opts.columns.map((c) => '<th class="' + (c.sortable ? 'sortable' : '') + '"' + (c.sortable ? ' data-sort="' + c.key + '" tabindex="0" aria-sort="' + (st.sortKey === c.key ? (st.sortDir === 'asc' ? 'ascending' : 'descending') : 'none') + '"' : '') + '>' + esc(c.label) + (c.sortable ? '<span class="arrow">' + (st.sortKey === c.key ? (st.sortDir === 'asc' ? '▲' : '▼') : '↕') + '</span>' : '') + '</th>').join('') + '</tr></thead><tbody>' +
        (slice.length ? slice.map((r, i) => '<tr data-row="' + esc(r.id) + '">' + opts.columns.map((c) => '<td>' + (c.render ? c.render(r) : esc(r[c.key])) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + opts.columns.length + '"><div class="empty">' + esc(opts.empty || 'No records match your filters.') + '</div></td></tr>') + '</tbody></table>';
      const from = rows.length ? (st.page - 1) * st.pageSize + 1 : 0;
      let btns = '';
      const nums = []; for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - st.page) <= 1) nums.push(p);
      let prev = 0; nums.forEach((p) => { if (p - prev > 1) btns += '<button disabled>…</button>'; btns += '<button data-page="' + p + '" class="' + (p === st.page ? 'active' : '') + '" aria-label="Page ' + p + '">' + p + '</button>'; prev = p; });
      pager.innerHTML = '<div class="muted small" data-count>Showing ' + from + '-' + Math.min(st.page * st.pageSize, rows.length) + ' of ' + rows.length + '</div><div class="pages"><button data-page="' + (st.page - 1) + '" ' + (st.page <= 1 ? 'disabled' : '') + ' aria-label="Previous page">‹</button>' + btns + '<button data-page="' + (st.page + 1) + '" ' + (st.page >= pages ? 'disabled' : '') + ' aria-label="Next page">›</button></div>';
      if (opts.onDraw) opts.onDraw(rows.length);
    }
    wrap.addEventListener('click', (e) => {
      const th = e.target.closest('[data-sort]'); if (th) { const k = th.dataset.sort; if (st.sortKey === k) st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc'; else { st.sortKey = k; st.sortDir = 'asc'; } draw(); return; }
      const btn = e.target.closest('[data-act]'); if (btn && opts.onAction) { const row = st.rows.find((r) => r.id === btn.dataset.id); if (row) opts.onAction(btn.dataset.act, row); }
    });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const th = e.target.closest('[data-sort]'); if (th) th.click(); } });
    pager.addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (b && !b.disabled) { st.page = Number(b.dataset.page); draw(); } });
    return { setRows(rows) { st.rows = rows; draw(); }, state: st, setFilter(id, v) { st.filters[id] = v; const s = $('[data-filter="' + id + '"]', bar); if (s) s.value = v; draw(); } };
  }
  const actionBtn = (act, id, ic, title, cls) => '<button class="icon-btn ' + (cls || '') + '" data-act="' + act + '" data-id="' + esc(id) + '" title="' + esc(title) + '" aria-label="' + esc(title) + '">' + icon(ic) + '</button>';
  const statusTimeline = (history) => '<ul class="timeline">' + history.slice().reverse().map((h) => '<li class="' + ({ green: 'green', red: 'red', orange: 'orange' }[STATUS_COLOR[h.status]] || '') + '"><div class="t-title">' + esc(h.status) + '</div><div class="t-meta">' + fmtDateTime(h.date) + ' · ' + esc(h.byName || h.by || '') + '</div>' + (h.note ? '<div class="t-note">' + esc(h.note) + '</div>' : '') + '</li>').join('') + '</ul>';
  const statCard = (label, value, ic, color) => '<div class="card stat"><div class="ico ' + (color || '') + '">' + icon(ic) + '</div><div><div class="val">' + esc(value) + '</div><div class="lbl">' + esc(label) + '</div></div></div>';

  window.UI = { icon, esc, fmtDate, fmtDateTime, money, initials, badge, stepper, person, $, $$, toast, modal, confirm: confirmDialog, field, clearErrors, showErrors, formValues, run, table, actionBtn, statusTimeline, statCard, STATUS_COLOR, STATUS_HEX };
})();
