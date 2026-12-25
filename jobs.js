import { h, toast, bn, note, empty, badge, chipRow } from './util.js?v=b1';
import * as data from './data.js?v=b1';
import * as val from './validation.js?v=b1';
import { push, back, redraw, ui } from './nav.js?v=b1';
export const V = 'b1';

const flt = { q: '', status: 'all', cat: 'all', state: 'all', page: 1 };
const PAGE = 10;
let F = null, FE = {}, warnList = [], warned = false;

const blank = () => ({ id: '', title: '', company: '', category: 'warehouse', state: 'TX', city: '', payMin: '', payMax: '', period: 'hour', jobType: 'Full-time', schedule: [], postedDate: val.todayStr(), applyStart: '', applyEnd: '', openings: '', summary: '', requirements: [''], apply: 'https://', status: 'draft', sample: false });
function fromJob(j) {
  const p = typeof j.pay === 'string' ? j.pay : '';
  return {
    id: j.id, title: j.title || '', company: j.company || '', category: val.CATEGORIES.some(c => c[0] === j.category) ? j.category : 'warehouse',
    state: j.state || 'TX', city: j.city || '', payMin: j.payMin == null ? '' : String(j.payMin), payMax: j.payMax == null ? '' : String(j.payMax),
    period: /year/i.test(p) ? 'year' : /month/i.test(p) ? 'month' : /week/i.test(p) ? 'week' : 'hour', jobType: val.JOB_TYPES.includes(j.jobType) ? j.jobType : 'Full-time',
    schedule: Array.isArray(j.schedule) ? j.schedule.filter(x => val.SCHEDULES.includes(x)) : [], postedDate: j.postedDate || val.todayStr(),
    applyStart: j.applyStart || '', applyEnd: j.applyEnd || '', openings: j.openings == null ? '' : String(j.openings), summary: j.summary || '',
    requirements: Array.isArray(j.requirements) && j.requirements.length ? j.requirements.slice() : [''], apply: j.apply || 'https://',
    status: j.status === 'published' ? 'published' : 'draft', sample: j.sample === true
  };
}
function openForm(id, preset) { F = preset || (id ? fromJob(data.getJob(id)) : blank()); FE = {}; warned = false; warnList = []; ui.err = ''; push(formScreen); }

// ---------- তালিকা ----------
function filtered() {
  const q = flt.q.trim().toLowerCase();
  return data.jobsList().filter(j => {
    if (q && !((j.title || '') + ' ' + (j.company || '')).toLowerCase().includes(q)) return false;
    if (flt.status === 'published' && j.status !== 'published') return false;
    if (flt.status === 'draft' && j.status === 'published') return false;
    if (flt.status === 'expired' && !data.isExpired(j)) return false;
    if (flt.status === 'sample' && j.sample !== true) return false;
    if (flt.cat !== 'all' && j.category !== flt.cat) return false;
    if (flt.state !== 'all' && j.state !== flt.state) return false;
    return true;
  }).sort((a, b) => (b.postedDate || '').localeCompare(a.postedDate || ''));
}
const guard = fn => { try { fn(); } catch (e) { ui.err = e.message; } redraw(); };
function toggle(j) {
  const toPub = j.status !== 'published';
  if (toPub && (j.sample === true || data.isExpired(j)) && !confirm(j.sample === true ? 'এটি নমুনা (Sample) জব। তবুও Published করবেন?' : 'এই জবের আবেদন শেষ তারিখ পেরিয়ে গেছে, সাইট এটি লুকিয়ে রাখবে। তবুও Published করবেন?')) return;
  guard(() => { data.setJobStatus(j.id, toPub ? 'published' : 'draft'); toast(toPub ? 'Published করা হয়েছে (সাইটে যেতে Publish করুন)।' : 'Draft করা হয়েছে।', 'ok'); });
}
function remove(j) {
  if (!confirm('"' + (j.title || j.id) + '" মুছবেন? GitHub-এ Publish না করা পর্যন্ত সাইটে থাকবে। (ফোনের ব্যাকআপ থেকে ফেরানো যাবে।)')) return;
  guard(() => { data.removeJob(j.id); toast('জব মোছা হয়েছে।', 'ok'); });
}
function row(j) {
  const tags = [j.status === 'published' ? badge('Published', 'pub') : badge('Draft', 'dr')];
  if (data.isExpired(j)) tags.push(badge('মেয়াদ শেষ')); if (j.sample === true) tags.push(badge('Sample'));
  const win = [j.applyStart, j.applyEnd].filter(Boolean).join(' \u2192 ');
  return h('div', { class: 'card job' }, h('div', { class: 'row' }, h('b', { text: j.title || j.id }), h('span', { class: 'tags' }, tags)),
    h('div', { class: 'sm', text: (j.company || '') + ' \u00B7 ' + [j.city, j.state].filter(Boolean).join(', ') }),
    h('div', { class: 'pay', text: typeof j.pay === 'string' ? j.pay : '' }),
    win ? h('div', { class: 'sm', text: 'আবেদন: ' + win + (j.openings ? ' \u00B7 ' + bn(j.openings) + ' জন' : '') }) : null,
    h('div', { class: 'acts' }, [['এডিট', () => openForm(j.id)], ['কপি', () => { const p = fromJob(j); p.id = ''; p.status = 'draft'; p.postedDate = val.todayStr(); openForm(null, p); }], [j.status === 'published' ? 'Unpublish' : 'Publish', () => toggle(j)], ['মোছা', () => remove(j)]]
      .map(([t, fn]) => h('button', { type: 'button', class: 't', text: t, on: { click: fn } }))));
}
function fill(box) {
  box.replaceChildren();
  const L = filtered(), pages = Math.max(1, Math.ceil(L.length / PAGE));
  if (flt.page > pages) flt.page = pages;
  if (!L.length) { box.append(empty(data.jobsList().length ? 'এই খোঁজে কোনো জব নেই।' : 'এখনও কোনো জব নেই। "+ নতুন জব" চাপুন।')); return; }
  box.append(h('p', { class: 'sm', text: bn(L.length) + 'টির মধ্যে ' + bn((flt.page - 1) * PAGE + 1) + '–' + bn(Math.min(L.length, flt.page * PAGE)) }));
  L.slice((flt.page - 1) * PAGE, flt.page * PAGE).forEach(j => box.append(row(j)));
  if (pages > 1) box.append(h('div', { class: 'g2' },
    h('button', { type: 'button', class: 'btn w', disabled: flt.page <= 1, text: '\u2039 আগের', on: { click: () => { flt.page--; redraw(); } } }),
    h('button', { type: 'button', class: 'btn w', disabled: flt.page >= pages, text: 'পরের \u203A', on: { click: () => { flt.page++; redraw(); } } })));
}
export function jobsScreen() {
  if (!data.hasData()) return h('div', null, h('h2', { text: 'জব' }), empty('আগে ড্যাশবোর্ড থেকে GitHub-এর ডেটা আনুন।'));
  const st = data.stats(), tile = (n, t) => h('div', { class: 'm' }, h('b', { text: bn(n) }), h('span', { text: t }));
  const box = h('div', { id: 'jl' }); fill(box);
  const q = h('input', { id: 'jq', type: 'search', placeholder: 'টাইটেল বা কোম্পানি খুঁজুন', value: flt.q, 'aria-label': 'জব খুঁজুন' });
  q.addEventListener('input', () => { flt.q = q.value; flt.page = 1; fill(box); });
  const states = [...new Set(data.jobsList().map(j => j.state).filter(Boolean))].sort();
  const sel = h('select', { id: 'js', 'aria-label': 'রাজ্য' }, h('option', { value: 'all', text: 'সব রাজ্য' }), states.map(s => h('option', { value: s, text: s, selected: flt.state === s })));
  sel.addEventListener('change', () => { flt.state = sel.value; flt.page = 1; redraw(); });
  return h('div', null,
    h('div', { class: 'row' }, h('h2', { text: 'জব' }), h('button', { type: 'button', class: 'btn p', text: '+ নতুন জব', on: { click: () => openForm(null) } })),
    ui.err ? note('err', ui.err) : null,
    h('div', { class: 'g3 mg' }, tile(st.total, 'মোট'), tile(st.published, 'Published'), tile(st.draft, 'Draft'), tile(st.expired, 'মেয়াদ শেষ'), tile(st.samples, 'নমুনা')),
    q,
    chipRow([['all', 'সব'], ['published', 'Published'], ['draft', 'Draft'], ['expired', 'মেয়াদ শেষ'], ['sample', 'নমুনা']], v => flt.status === v, v => { flt.status = v; flt.page = 1; redraw(); }, 'স্ট্যাটাস'),
    chipRow([['all', 'সব ক্যাটাগরি']].concat(val.CATEGORIES), v => flt.cat === v, v => { flt.cat = v; flt.page = 1; redraw(); }, 'ক্যাটাগরি'),
    sel,
    st.samples ? h('button', { type: 'button', class: 'btn danger w', text: 'সব নমুনা জব মুছুন (' + bn(st.samples) + 'টি)', on: { click: () => {
      if (confirm(bn(st.samples) + 'টি নমুনা (Sample) জব মুছে যাবে। আসল জব মুছবে না। GitHub-এ Publish না করা পর্যন্ত সাইটে থাকবে। চালিয়ে যাবেন?')) guard(() => { const n = data.removeSamples(); toast(bn(n) + 'টি নমুনা জব মোছা হয়েছে।', 'ok'); });
    } } }) : null,
    box);
}

// ---------- ফর্ম ----------
function previewNode() {
  const a = F.payMin, b = F.payMax, unit = { hour: 'an hour', week: 'a week', month: 'a month', year: 'a year' }[F.period];
  return h('div', { class: 'pc' }, h('div', { class: 'ct' }, h('span', { class: 'av', text: (F.company.trim().charAt(0) || '?').toUpperCase() }), h('div', null, h('b', { text: F.title.trim() || 'জবের টাইটেল' }), h('div', { class: 'sm', text: F.company.trim() || 'কোম্পানি' }))),
    h('div', { class: 'pay2' }, a && b ? (a === b ? '$' + a : '$' + a + '\u2013$' + b) : '$--', h('small', { text: ' ' + unit })),
    h('div', { class: 'sm', text: [F.category === 'remote' ? 'Remote, US' : [F.city.trim(), F.state].filter(Boolean).join(', '), F.jobType].join(' \u00B7 ') }),
    F.openings || F.applyEnd ? h('div', { class: 'sm', text: [F.openings ? F.openings + ' openings' : '', F.applyStart || F.applyEnd ? 'Apply ' + (F.applyStart || '...') + ' \u2013 ' + (F.applyEnd || '...') : ''].filter(Boolean).join(' \u00B7 ') }) : null);
}
function formScreen() {
  const pv = h('div', { id: 'pv' }, previewNode());
  const upd = () => { pv.replaceChildren(previewNode()); };
  const wrap = (key, label, control, hint) => h('div', { class: 'field' + (FE[key] ? ' bad' : '') }, h('label', { for: 'f_' + key, text: label }), control, hint ? h('div', { class: 'hint', text: hint }) : null, FE[key] ? h('div', { class: 'hint err', role: 'alert', text: FE[key] }) : null);
  const inp = (key, label, attrs, hint) => {
    const i = h('input', Object.assign({ id: 'f_' + key, value: F[key], autocomplete: 'off' }, attrs || {}));
    i.addEventListener('input', () => { F[key] = i.value; warned = false; upd(); });
    return wrap(key, label, i, hint);
  };
  const sum = h('textarea', { id: 'f_summary', maxlength: 600, rows: 4 }); sum.value = F.summary;
  sum.addEventListener('input', () => { F.summary = sum.value; warned = false; });
  const stSel = h('select', { id: 'f_state', disabled: F.category === 'remote' }, (F.category === 'remote' ? ['US'] : val.STATES).map(s => h('option', { value: s, text: s, selected: F.state === s })));
  stSel.addEventListener('change', () => { F.state = stSel.value; upd(); });
  const per = h('select', { id: 'f_period' }, val.PERIODS.map(([v, t]) => h('option', { value: v, text: t, selected: F.period === v })));
  per.addEventListener('change', () => { F.period = per.value; upd(); });
  const stat = h('select', { id: 'f_status' }, [['draft', 'Draft (সাইটে দেখাবে না)'], ['published', 'Published (সাইটে দেখাবে)']].map(([v, t]) => h('option', { value: v, text: t, selected: F.status === v })));
  stat.addEventListener('change', () => { F.status = stat.value; warned = false; });
  const smp = h('input', { id: 'f_sample', type: 'checkbox', checked: F.sample }); smp.addEventListener('change', () => { F.sample = smp.checked; });
  const reqs = h('div', null, F.requirements.map((r, i) => {
    const e = h('input', { 'aria-label': 'যোগ্যতা ' + bn(i + 1), value: r, maxlength: 150 });
    e.addEventListener('input', () => { F.requirements[i] = e.value; });
    return h('div', { class: 'pw' }, e, h('button', { type: 'button', class: 'tg', text: 'মুছুন', 'aria-label': 'লাইনটি মুছুন', on: { click: () => { F.requirements.splice(i, 1); if (!F.requirements.length) F.requirements = ['']; redraw(); } } }));
  }));
  return h('div', null,
    h('div', { class: 'row sub' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'ফিরে যান', on: { click: back } }, '\u2039'), h('h2', { text: F.id ? 'জব এডিট' : 'নতুন জব' })),
    note('warn', 'কোম্পানির অফিসিয়াল ক্যারিয়ার পেজের লিংক দিন। অন্য সাইট থেকে লেখা কপি করবেন না, সারাংশ নিজের ভাষায় লিখুন।'),
    Object.keys(FE).length ? note('err', 'কিছু ঘর ঠিক নেই। লাল চিহ্নিত ঘরগুলো দেখুন।') : null, ui.err ? note('err', ui.err) : null,
    warnList.map(w => note('warn', 'সতর্কতা: ' + w)), warnList.length ? note('warn', 'ঠিক থাকলে আবার "সেভ" চাপুন।') : null,
    F.id ? h('div', { class: 'sm', text: 'জব আইডি (বদলানো যায় না): ' + F.id }) : null,
    inp('title', 'জবের টাইটেল', { maxlength: 120 }), inp('company', 'কোম্পানি', { maxlength: 80 }),
    wrap('category', 'ক্যাটাগরি', chipRow(val.CATEGORIES, v => F.category === v, v => { F.category = v; if (v === 'remote') { F.city = 'Remote'; F.state = 'US'; } else { if (F.state === 'US') F.state = 'TX'; if (F.city === 'Remote') F.city = ''; } redraw(); }, 'ক্যাটাগরি')),
    F.category === 'remote' ? h('div', { class: 'sm', text: 'Remote জবে শহর Remote ও রাজ্য US নিজে বসে।' }) : h('div', { class: 'g2' }, inp('city', 'শহর', { maxlength: 60 }), wrap('state', 'রাজ্য', stSel)),
    h('div', { class: 'g2' }, inp('payMin', 'সর্বনিম্ন বেতন ($)', { inputmode: 'decimal' }), inp('payMax', 'সর্বোচ্চ বেতন ($)', { inputmode: 'decimal' })),
    wrap('period', 'বেতনের ধরন', per, 'সাইটে লেখা হবে: ' + (val.payText(F) || '...')),
    wrap('jobType', 'জব টাইপ', chipRow(val.JOB_TYPES.map(x => [x, x]), v => F.jobType === v, v => { F.jobType = v; redraw(); }, 'জব টাইপ')),
    wrap('schedule', 'Schedule (একাধিক বাছা যায়)', chipRow(val.SCHEDULES.map(x => [x, x]), v => F.schedule.includes(v), v => { const i = F.schedule.indexOf(v); if (i > -1) F.schedule.splice(i, 1); else F.schedule.push(v); redraw(); }, 'Schedule')),
    inp('postedDate', 'পোস্টের তারিখ', { type: 'date' }),
    h('div', { class: 'g2' }, inp('applyStart', 'আবেদন শুরু (ঐচ্ছিক)', { type: 'date' }), inp('applyEnd', 'আবেদন শেষ (ঐচ্ছিক)', { type: 'date' })),
    inp('openings', 'কতজন নেবে (ঐচ্ছিক)', { inputmode: 'numeric' }, 'ফাঁকা রাখলে সাইটে দেখাবে না।'),
    wrap('summary', 'সারাংশ', sum, 'নিজের ভাষায়, ১০–৬০০ অক্ষর।'),
    wrap('requirements', 'যোগ্যতা (প্রতি লাইনে একটি)', h('div', null, reqs, h('button', { type: 'button', class: 'btn w', text: '+ লাইন যোগ', disabled: F.requirements.length >= 10, on: { click: () => { F.requirements.push(''); redraw(); } } }))),
    inp('apply', 'আবেদন লিংক (https://)', { type: 'url', inputmode: 'url', maxlength: 500 }),
    wrap('status', 'স্ট্যাটাস', stat),
    h('label', { class: 'chk' }, smp, ' নমুনা (Sample) জব হিসেবে চিহ্নিত করুন'),
    h('div', { class: 'sm', text: 'সাইটে যেমন দেখাবে:' }), pv,
    h('div', { class: 'g2', style: 'margin-top:12px' }, h('button', { type: 'button', class: 'btn p w', id: 'savejob', text: 'সেভ', on: { click: saveJob } }), h('button', { type: 'button', class: 'btn w', text: 'বাতিল', on: { click: back } })));
}
function saveJob() {
  const others = data.jobIds(); if (F.id) others.delete(F.id);
  const r = val.validateJob(F, others);
  FE = {}; for (const e of r.errors) if (!FE[e.k]) FE[e.k] = e.m;
  if (r.errors.length) { ui.err = ''; warnList = []; redraw(); return; }
  if (r.warnings.length && !warned) { warned = true; warnList = r.warnings; ui.err = ''; redraw(); return; }
  const id = F.id || val.slugId(F.title, F.category === 'remote' ? 'remote' : F.city, others);
  const sch = val.SCHEDULES.filter(x => F.schedule.includes(x));
  const obj = {
    status: F.status, sample: F.sample ? true : undefined, title: F.title.trim(), company: F.company.trim(),
    city: F.category === 'remote' ? 'Remote' : F.city.trim(), state: F.state, pay: val.payText(F), payMin: Number(F.payMin), payMax: Number(F.payMax),
    category: F.category, jobType: F.jobType, schedule: sch, postedDate: F.postedDate, summary: F.summary.trim(),
    requirements: F.requirements.map(x => x.trim()).filter(Boolean), apply: F.apply.trim(),
    openings: F.openings === '' ? undefined : Number(F.openings), applyStart: F.applyStart || undefined, applyEnd: F.applyEnd || undefined
  };
  try { data.upsertJob(id, obj); } catch (e) { ui.err = e.message; redraw(); return; }
  warned = false; warnList = []; F = null; ui.err = '';
  back(); toast('জব সেভ হয়েছে। সাইটে পাঠাতে Publish করুন।', 'ok');
}
