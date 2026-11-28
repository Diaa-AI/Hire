# TalentBridge HR - Recruitment Management (frontend prototype)

HR Admins and independent recruitment brokers manage candidates, jobs and applications.
Pure HTML5, CSS3 and vanilla JavaScript (ES6+). No build step, no backend, no frameworks.
Chart.js is bundled in `assets/vendor/` so charts also work offline. Fonts come from Google Fonts (falls back to system fonts offline).

## Run locally
Needs Python 3 (no packages). From this folder:

    python3 server.py            # then open http://localhost:8000
    python3 server.py 9000       # optional: another port

`server.py` serves the app and saves ALL data to `data/db.json` (created on first run from the demo data).
Every change (candidates, jobs, applications, brokers, profile) is written to that file immediately; you can open it, back it up, or delete it to start again with the demo data.
If you use a plain static server instead (`python3 -m http.server`), the app still works but saves in the browser (localStorage) rather than in the JSON file.

Navigation is a top bar (no sidebar). To bring the old sidebar back, set `layout: 'sidebar'` in `js/config.js`.

## Demo accounts (mock login)
| Role | Email | Password |
|------|-------|----------|
| HR Admin | hr@talentbridge.demo | any 6+ characters (button fills `demo1234`) |
| Broker (Omar Hassan, B-001) | broker@talentbridge.demo | any 6+ characters |

The login page has one-click buttons for both. Other brokers (see Brokers page) can sign in with their own email.
No real passwords exist anywhere in the code. Data lives in `data/db.json`; the login session stays in the browser (Remember me keeps it, otherwise it ends with the tab).
**Settings > Reset demo data** restores the seed data.

## What is included
- Login (show/hide password, remember me, forgot password dialog), role-based redirect and navigation, logout.
- HR dashboard: 8 stat cards, 4 charts, recent applications.
- Broker dashboard: 7 stats, status chart, performance bars, available jobs, recent applications. Everything is filtered by the logged-in broker.
- Candidates: search, sort, pagination, filters, view details, add/edit with validation and CV upload field, application history.
- Jobs: HR add/edit/delete/open/close/view applications; brokers browse open jobs and submit candidates. Closed jobs reject applications.
- Applications: 9 statuses, HR changes status with a note, timeline of all status changes, filters (also via URL: `?job=J-001`, `?broker=B-002`, `?status=Hired`).
- Brokers (HR only): add/edit, activate/deactivate (inactive brokers cannot sign in), details, applications, performance.
- Reports: date and broker filters, KPIs, monthly applications, funnel, popular jobs, broker ranking.
- Profile (editable) and Settings (rows per page, notification toggles, password form, reset data).
- Toasts, confirmation dialogs, responsive sidebar (desktop, tablet, mobile).
- Demo data: 2 HR, 8 brokers, 30 candidates, 10 jobs, 45 applications with consistent IDs.

## Structure
    server.py             local server + saves data/db.json
    data/db.json          your data (created on first run)
    js/config.js          layout setting (topnav / sidebar)
    index.html            login
    pages/                hr-dashboard, broker-dashboard, candidates, jobs, applications, brokers, reports, profile, settings
    css/                  style.css (design system), responsive.css
    js/data.js            seed data (only read by services.js)
    js/services.js        ALL data access (the backend boundary)
    js/app.js             UI toolkit: modals, toasts, forms, table
    js/auth.js            guard + login page
    js/navigation.js      app shell / role-based sidebar
    js/flows.js           shared workflows (application timeline, submit candidate)
    js/charts.js          Chart.js helpers
    js/<page>.js          one controller per page
    assets/vendor/        Chart.js

## Backend integration (Google Apps Script + Sheets + Drive)
Pages never touch data directly. They call `Services.*` (all async). To connect the backend, reimplement the functions in `js/services.js` as calls to an Apps Script web app, keeping the same names, arguments and return shapes, for example:

    async function listCandidates() {
      const res = await fetch(APPS_SCRIPT_URL, { method: 'POST', body: JSON.stringify({ action: 'listCandidates', token }) });
      return (await res.json()).data;
    }

Suggested mapping: one Sheet tab per entity (Users, Brokers, Candidates, Jobs, Applications with a StatusHistory tab). Validation errors should return `{ message, fields: {name: 'msg'} }` (the UI shows `fields` inline).
Notes for the real backend:
- Enforce roles and the broker-only scoping on the server (the prototype does it in `services.js`, but client code can be bypassed).
- Replace mock login with a real auth flow and a session token. Never put secrets in frontend code.
- CV upload: today only the file name is saved (`cv`). Upload the file to Drive from Apps Script and store the file ID/URL.
- Key functions: login, logout, getCurrentUser, updateProfile, listCandidates, getCandidate, saveCandidate, listJobs, getJob, saveJob, setJobStatus, deleteJob, listApplications, getApplication, createApplication, updateApplicationStatus, listBrokers, getBroker, saveBroker, setBrokerActive, getAnalytics, getSettings, saveSettings.

## Notes
- Deleting a job also removes its applications (the confirmation says how many).
- "Accepted" on dashboards counts applications currently in Accepted; acceptance rate counts all that ever reached Accepted.
- Tested in headless Chrome: login, role guards, search/sort/pagination/filters, all add/edit/delete flows, status changes, broker data isolation, charts, and mobile/tablet layouts.

## v3: status as line with dots
Application status now shows as a line with dots (Submitted, Review, Shortlist, Interview, Accepted, Training, Hired). Filled dots are stages reached; the ringed dot is the current stage. Rejected and Withdrawn end the line with a red or gray dot after the last stage reached. Used in the applications table, dashboards, candidate history and the application details (with labels). Code: `UI.stepper` in js/app.js, styles at the end of css/style.css.

## v4: HireFlow design
Restyled after https://shahdhelzainy-cpu.github.io/go/ (HireFlow). Brand is now HireFlow.
- `index.html` public landing page (hero, live job offers from the data file, how it works, CTA, footer, EN/AR toggle, dark mode). `login.html` sign in. `register.html` broker self-registration (adds a broker to data/db.json via `Services.registerBroker`).
- `css/landing.css` = the reference stylesheet (public pages). `css/theme-hireflow.css` applies the same tokens (#3269e8, 18px cards, 11px buttons, flat white navbar, Inter) to the app pages.
- Top bar and status-dots stepper kept. Dark mode and Arabic exist on the landing page only.
