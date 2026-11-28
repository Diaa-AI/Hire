/*
 * data.js - Demo seed data (mock only).
 * Pages never read this directly. Only services.js uses it to seed localStorage.
 * No passwords are stored here. Mock login accepts any password of 6+ characters.
 */
(function () {
  'use strict';

  const STATUSES = ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Accepted', 'Rejected', 'Training', 'Hired', 'Withdrawn'];

  // Small deterministic random generator so seed data is identical on every load.
  let seed = 20261127;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function int(min, max) { return min + Math.floor(rnd() * (max - min + 1)); }
  const pad = (n, l = 3) => String(n).padStart(l, '0');
  const BASE = new Date('2026-11-20T09:00:00Z');
  function daysAgo(d, hour) {
    const x = new Date(BASE.getTime() - d * 86400000);
    x.setUTCHours(hour == null ? 8 + Math.floor(rnd() * 9) : hour, Math.floor(rnd() * 60), 0, 0);
    return x.toISOString();
  }

  const users = [
    { id: 'U-001', role: 'hr', name: 'Layla Ibrahim', email: 'hr@talentbridge.demo', phone: '+20 100 555 0101', title: 'Head of Talent Acquisition', location: 'Cairo, Egypt', bio: 'Leads recruitment operations and broker partnerships.', active: true, createdAt: daysAgo(400, 9) },
    { id: 'U-002', role: 'hr', name: 'Ahmed Mostafa', email: 'ahmed.mostafa@talentbridge.demo', phone: '+20 100 555 0102', title: 'HR Specialist', location: 'Cairo, Egypt', bio: 'Reviews applications and schedules interviews.', active: true, createdAt: daysAgo(350, 9) }
  ];

  const brokerSeed = [
    ['Omar Hassan', 'broker@talentbridge.demo', '+20 101 234 5601', 'Cairo'],
    ['Nour El-Din', 'nour.eldin@brokers.demo', '+20 102 234 5602', 'Giza'],
    ['Sara Mahmoud', 'sara.mahmoud@brokers.demo', '+20 106 234 5603', 'Alexandria'],
    ['Karim Fathy', 'karim.fathy@brokers.demo', '+20 100 234 5604', 'Cairo'],
    ['Mona Adel', 'mona.adel@brokers.demo', '+20 111 234 5605', 'Mansoura'],
    ['Youssef Khaled', 'youssef.khaled@brokers.demo', '+20 112 234 5606', 'Cairo'],
    ['Hala Samir', 'hala.samir@brokers.demo', '+20 109 234 5607', 'Tanta'],
    ['Tarek Nabil', 'tarek.nabil@brokers.demo', '+20 120 234 5608', 'Giza']
  ];
  const brokers = brokerSeed.map((b, i) => ({
    id: 'B-' + pad(i + 1), role: 'broker', name: b[0], email: b[1], phone: b[2], title: 'Recruitment Broker', location: b[3] + ', Egypt',
    bio: 'Independent recruitment broker.', active: i !== 6, createdAt: daysAgo(330 - i * 35, 10)
  }));

  const candNames = ['Mohamed Salah El-Sayed', 'Aya Mostafa', 'Mahmoud Gamal', 'Rania Farouk', 'Ali Reda', 'Dina Abdelrahman', 'Hossam Zaki', 'Salma Ashraf', 'Mostafa Ibrahim', 'Yasmin Tarek',
    'Khaled Omar', 'Heba Nasser', 'Amr Diab Fouad', 'Mariam Wael', 'Islam Hamdy', 'Nada Hesham', 'Ziad Mansour', 'Farida Sherif', 'Ramy Abdallah', 'Reem Magdy',
    'Walid Anwar', 'Noha Lotfy', 'Bassem Yehia', 'Lina Kamel', 'Adham Essam', 'Jana Hatem', 'Seif Eldin Maher', 'Menna Sabry', 'Fady Sameh', 'Hanan Ghaly'];
  const educations = ['High School Diploma', 'Diploma in Commerce', "Bachelor's in Business Administration", "Bachelor's in Accounting", "Bachelor's in Computer Science", "Bachelor's in Engineering", "Bachelor's in Arts", 'Technical Institute Diploma', "Bachelor's in Languages"];
  const prevWork = ['Customer service at a telecom retail store', 'Sales associate at an electronics chain', 'Junior accountant at a trading company', 'Warehouse clerk at a logistics firm', 'Freelance graphic designer', 'Front desk at a hotel', 'Call center agent at an outsourcing company', 'Data entry operator at a bank branch', 'Delivery driver coordinator', 'Intern at a software house', 'Administrative assistant at a clinic', 'Retail supervisor at a supermarket'];
  const areas = ['Nasr City, Cairo', 'Maadi, Cairo', 'Heliopolis, Cairo', 'Dokki, Giza', 'Mohandessin, Giza', '6th of October City', 'Smouha, Alexandria', 'New Cairo', 'Shubra, Cairo', 'Tanta, Gharbia'];
  const candidates = candNames.map((name, i) => {
    const age = int(21, 44);
    const first = name.split(' ')[0].toLowerCase();
    return {
      id: 'C-' + pad(i + 1), name, phone: '+20 1' + pick(['00', '01', '02', '06', '09', '11', '12', '20']) + ' ' + int(100, 999) + ' ' + int(1000, 9999),
      email: first + '.' + name.split(' ')[1].toLowerCase().replace(/[^a-z]/g, '') + '@mail.example', age,
      address: pick(areas), education: pick(educations), experience: Math.min(int(0, 14), age - 20),
      previousWork: pick(prevWork), cv: rnd() > .25 ? first + '_cv.pdf' : '', notes: pick(['Available immediately.', 'Prefers day shifts.', 'Open to relocation.', 'Fluent English, strong communication.', 'Needs two weeks notice.', '']),
      brokerId: brokers[i % 8].id, createdAt: daysAgo(int(20, 200))
    };
  });

  const jobSeed = [
    ['Customer Support Agent', 'Handle inbound customer inquiries by phone and chat for a telecom client.', 'Strong Arabic and good English. 1+ year customer-facing experience. Comfortable with CRM tools.', 8000, 11000, 6, 'open'],
    ['Sales Executive', 'Drive B2B sales for a FMCG distributor across Greater Cairo.', 'Proven sales record, own transportation, negotiation skills.', 10000, 16000, 4, 'open'],
    ['Junior Accountant', 'Support month-end closing, accounts payable and reconciliations.', "Bachelor's in Accounting, Excel proficiency, attention to detail.", 9000, 13000, 2, 'open'],
    ['Warehouse Supervisor', 'Supervise inbound and outbound operations in a Giza fulfillment center.', '3+ years warehouse experience, team leadership, inventory systems knowledge.', 12000, 17000, 2, 'open'],
    ['Graphic Designer', 'Create marketing visuals for e-commerce brand campaigns.', 'Portfolio required. Figma and Adobe Creative Suite.', 11000, 18000, 1, 'closed'],
    ['Frontend Developer', 'Build responsive web interfaces with HTML, CSS and JavaScript.', '2+ years JavaScript, Git, understanding of responsive design.', 20000, 32000, 2, 'open'],
    ['HR Assistant', 'Assist with onboarding, attendance and employee records.', "Bachelor's degree, organized, good with spreadsheets.", 8500, 11500, 1, 'open'],
    ['Delivery Coordinator', 'Coordinate last-mile delivery fleet and resolve delivery issues.', '1+ year logistics experience, calm under pressure.', 9500, 13000, 3, 'closed'],
    ['Call Center Team Lead', 'Lead a team of 15 agents, track KPIs and coach performance.', '3+ years call center experience, 1 year as team lead.', 14000, 20000, 1, 'open'],
    ['Data Entry Specialist', 'Enter and verify data for a banking back-office team.', 'Fast and accurate typing, basic Excel, Arabic and English.', 6500, 8500, 5, 'open']
  ];
  const jobs = jobSeed.map((j, i) => ({
    id: 'J-' + pad(i + 1), title: j[0], description: j[1], requirements: j[2], salaryMin: j[3], salaryMax: j[4], vacancies: j[5], status: j[6],
    createdAt: daysAgo(190 - i * 17), createdBy: 'U-001'
  }));

  // Applications: path of statuses by final status
  const paths = {
    'Submitted': ['Submitted'],
    'Under Review': ['Submitted', 'Under Review'],
    'Shortlisted': ['Submitted', 'Under Review', 'Shortlisted'],
    'Interview Scheduled': ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled'],
    'Accepted': ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Accepted'],
    'Rejected': ['Submitted', 'Under Review', 'Rejected'],
    'Rejected2': ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Rejected'],
    'Training': ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Accepted', 'Training'],
    'Hired': ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Accepted', 'Training', 'Hired'],
    'Withdrawn': ['Submitted', 'Withdrawn']
  };
  const finals = ['Submitted', 'Submitted', 'Submitted', 'Under Review', 'Under Review', 'Under Review', 'Under Review', 'Shortlisted', 'Shortlisted', 'Shortlisted',
    'Interview Scheduled', 'Interview Scheduled', 'Interview Scheduled', 'Accepted', 'Accepted', 'Accepted', 'Rejected', 'Rejected', 'Rejected', 'Rejected', 'Rejected2', 'Rejected2',
    'Training', 'Training', 'Training', 'Hired', 'Hired', 'Hired', 'Hired', 'Hired', 'Hired', 'Withdrawn', 'Withdrawn'];
  const notes = {
    'Submitted': 'Application submitted by broker.', 'Under Review': 'CV is being reviewed by HR.', 'Shortlisted': 'Profile matches the requirements.',
    'Interview Scheduled': 'Interview arranged with the hiring manager.', 'Accepted': 'Candidate passed the interview.', 'Rejected': 'Did not meet the requirements.',
    'Training': 'Started the onboarding training program.', 'Hired': 'Contract signed.', 'Withdrawn': 'Candidate withdrew the application.'
  };
  const applications = [];
  const used = new Set();
  let n = 0;
  while (applications.length < 45 && n < 1000) {
    n++;
    const cand = candidates[applications.length < 30 ? applications.length : int(0, 29)];
    const job = jobs[int(0, 9)];
    const key = cand.id + job.id;
    if (used.has(key)) continue;
    used.add(key);
    let fin = applications.length < finals.length ? finals[applications.length] : pick(['Submitted', 'Under Review', 'Shortlisted', 'Rejected', 'Hired']);
    const path = paths[fin];
    if (fin === 'Rejected2') fin = 'Rejected';
    const start = int(5, 175);
    const step = Math.max(1, Math.floor(start / (path.length + 1)));
    const history = path.map((st, k) => ({
      status: st, date: daysAgo(Math.max(0, start - k * int(1, step + 2))),
      by: k === 0 ? cand.brokerId : 'U-' + pad(pick([1, 2])), note: notes[st]
    }));
    history.sort((a, b) => a.date.localeCompare(b.date));
    applications.push({
      id: 'A-' + pad(applications.length + 1), candidateId: cand.id, jobId: job.id, brokerId: cand.brokerId,
      status: fin, appliedAt: history[0].date, updatedAt: history[history.length - 1].date, history
    });
  }
  // Keep rows tidy: newest candidates first for registration is handled by sort in UI.

  window.SeedData = { STATUSES, users, brokers, candidates, jobs, applications };
})();
