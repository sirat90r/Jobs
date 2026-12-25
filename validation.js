export const V = 'b1';
// সব যাচাই এক জায়গায়। সাইট যা পড়ে, শুধু সেটুকুই।
export const STATES = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' ');
export const CATEGORIES = [['warehouse', 'Warehouse'], ['remote', 'Remote'], ['noexp', 'No Experience']];
export const JOB_TYPES = ['Full-time', 'Part-time'];
export const SCHEDULES = ['Weekends', 'Evenings', 'Mornings', 'Nights'];
export const PERIODS = [['hour', 'ঘণ্টায়'], ['week', 'সপ্তাহে'], ['month', 'মাসে'], ['year', 'বছরে']];

const pad = n => String(n).padStart(2, '0');
export const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
export const isHttps = u => { try { const x = new URL(u); return x.protocol === 'https:' && !!x.hostname && x.hostname.includes('.'); } catch (e) { return false; } };
export const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
export const isMenuUrl = u => /^\.\/[A-Za-z0-9_\-./?=&%#]*$/.test(u) || isHttps(u);
export const SCAM = /guaranteed|easy apply|get rich|pay a fee|processing fee|send money|gift card|wire transfer|no experience needed.*\$\d{3,}/i;
const num = s => (s === '' || s == null ? NaN : Number(s));

export function slugId(title, city, taken) {
  const base = (title + ' ' + city).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'job';
  let id; do { id = base + '-' + Math.floor(100 + Math.random() * 900); } while (taken.has(id));
  return id;
}
export const payText = f => {
  const a = num(f.payMin), b = num(f.payMax); if (isNaN(a) || isNaN(b)) return '';
  return (a === b ? '$' + a : '$' + a + '\u2013$' + b) + '/' + f.period;
};

// f = ফর্মের মান (সব স্ট্রিং)। ফল: { errors: [{k, m}], warnings: [text] }
export function validateJob(f, otherIds) {
  const e = [], w = [], add = (k, m) => e.push({ k, m });
  const t = f.title.trim(), c = f.company.trim(), s = f.summary.trim();
  if (t.length < 3 || t.length > 120) add('title', 'টাইটেল ৩ থেকে ১২০ অক্ষরের হতে হবে।');
  if (c.length < 2 || c.length > 80) add('company', 'কোম্পানির নাম ২ থেকে ৮০ অক্ষরের হতে হবে।');
  if (!CATEGORIES.some(x => x[0] === f.category)) add('category', 'ক্যাটাগরি বাছুন।');
  if (f.category === 'remote') { if (f.state !== 'US') add('state', 'Remote জবের রাজ্য US হবে।'); }
  else {
    if (!STATES.includes(f.state)) add('state', 'রাজ্য বাছুন।');
    if (f.city.trim().length < 2) add('city', 'শহরের নাম দিন।');
  }
  const a = num(f.payMin), b = num(f.payMax);
  if (isNaN(a) || a <= 0) add('payMin', 'সর্বনিম্ন বেতন সঠিক সংখ্যা হতে হবে।');
  if (isNaN(b) || b <= 0) add('payMax', 'সর্বোচ্চ বেতন সঠিক সংখ্যা হতে হবে।');
  if (!isNaN(a) && !isNaN(b) && a > 0 && b > 0 && b < a) add('payMax', 'সর্বোচ্চ বেতন সর্বনিম্নের চেয়ে কম হতে পারে না।');
  if ((!isNaN(a) && a > 1000000) || (!isNaN(b) && b > 1000000)) add('payMax', 'বেতন অস্বাভাবিক বেশি।');
  if (!PERIODS.some(p => p[0] === f.period)) add('period', 'বেতনের ধরন বাছুন।');
  if (!JOB_TYPES.includes(f.jobType)) add('jobType', 'জব টাইপ বাছুন।');
  if (!isDate(f.postedDate)) add('postedDate', 'পোস্টের তারিখ সঠিক নয়।');
  if (f.applyStart && !isDate(f.applyStart)) add('applyStart', 'আবেদন শুরুর তারিখ সঠিক নয়।');
  if (f.applyEnd && !isDate(f.applyEnd)) add('applyEnd', 'আবেদন শেষের তারিখ সঠিক নয়।');
  if (isDate(f.applyStart) && isDate(f.applyEnd) && f.applyEnd < f.applyStart) add('applyEnd', 'শেষ তারিখ শুরুর আগে হতে পারে না।');
  if (f.openings !== '' && !(/^\d+$/.test(f.openings) && +f.openings >= 1 && +f.openings <= 9999)) add('openings', 'কতজন নেবে: ১ থেকে ৯৯৯৯-এর পূর্ণ সংখ্যা।');
  if (s.length < 10 || s.length > 600) add('summary', 'সারাংশ ১০ থেকে ৬০০ অক্ষরের হতে হবে।');
  const reqs = f.requirements.map(x => x.trim()).filter(Boolean);
  if (reqs.length > 10) add('requirements', 'যোগ্যতা সর্বোচ্চ ১০টি।');
  if (reqs.some(x => x.length > 150)) add('requirements', 'যোগ্যতার প্রতিটি লাইন ১৫০ অক্ষরের মধ্যে হতে হবে।');
  if (!isHttps(f.apply.trim()) || f.apply.trim().length > 500) add('apply', 'আবেদন লিংক https:// দিয়ে শুরু হওয়া সঠিক ঠিকানা হতে হবে।');
  if (!['draft', 'published'].includes(f.status)) add('status', 'স্ট্যাটাস বাছুন।');
  if (f.id && otherIds.has(f.id)) add('id', 'এই আইডি আগেই আছে।');
  if (SCAM.test(t + ' ' + s + ' ' + reqs.join(' '))) w.push('লেখায় "guaranteed", "easy apply", "gift card" বা টাকা চাওয়ার মতো শব্দ আছে। সাইটের নিয়মে এটা নিষেধ।');
  if (/(^|\.)example\.(com|org|net)$/i.test((() => { try { return new URL(f.apply.trim()).hostname; } catch (x) { return ''; } })())) w.push('আবেদন লিংকটি নমুনা (example.com)। আসল কোম্পানির লিংক দিন।');
  if (isDate(f.applyEnd) && f.applyEnd < todayStr()) w.push('শেষ তারিখ পেরিয়ে গেছে। সাইট এই জব নিজে থেকে লুকিয়ে রাখবে।');
  if (isDate(f.applyStart) && f.applyStart > todayStr()) w.push('আবেদন শুরু ভবিষ্যতে। সাইটে "Opens in ... days" দেখাবে।');
  if (f.sample && f.status === 'published') w.push('"নমুনা (Sample)" চিহ্নিত জব Published করা আছে।');
  return { errors: e, warnings: w };
}

export function checkSettings(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return 'সেটিংস ফাইলের গঠন ঠিক নেই।';
  if (o.pageSize !== undefined && !(Number.isInteger(o.pageSize) && o.pageSize >= 1 && o.pageSize <= 50)) return 'প্রতি পেজে জব ১ থেকে ৫০-এর পূর্ণ সংখ্যা হতে হবে।';
  if (o.menu !== undefined && (!Array.isArray(o.menu) || o.menu.length > 8 || o.menu.some(m => !m || typeof m.label !== 'string' || !m.label.trim() || m.label.length > 30 || typeof m.url !== 'string' || !isMenuUrl(m.url)))) return 'মেনু ঠিক নেই (সর্বোচ্চ ৮টি; লিংক ./ দিয়ে শুরু অথবা https://)।';
  if (o.contactEmail && !isEmail(String(o.contactEmail))) return 'যোগাযোগের ইমেইল ঠিক নেই।';
  if (o.popular !== undefined && (!Array.isArray(o.popular) || o.popular.length > 8 || o.popular.some(x => typeof x !== 'string' || !x.trim() || x.length > 30))) return 'Popular সার্চ সর্বোচ্চ ৮টি, প্রতিটি ৩০ অক্ষরের মধ্যে।';
  for (const k of ['siteName', 'tagline', 'introLine']) if (o[k] !== undefined && (typeof o[k] !== 'string' || o[k].length > 200)) return k + ' ঠিক নেই।';
  return '';
}
