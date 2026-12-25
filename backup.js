import { h, toast, bn, fmtTime, note, empty, badge, downloadBlob } from './util.js?v=b1';
import * as data from './data.js?v=b1';
import { makeZip, readZip } from './zip.js?v=b1';
import { redraw, ui } from './nav.js?v=b1';
import { checkSettings } from './validation.js?v=b1';
import { pullAction } from './actions.js?v=b1';
export const V = 'b1';
// ব্যাকআপ ও রিস্টোর। টোকেন, পাসওয়ার্ড বা চাবি কখনো এতে থাকে না।
const BK = 'jn.bak.v1';
export function list() { try { return JSON.parse(localStorage.getItem(BK)) || []; } catch (e) { return []; } }
function save(a) {
  while (a.length > 10) a.pop();
  for (;;) {
    try { localStorage.setItem(BK, JSON.stringify(a)); return; }
    catch (e) { if (a.length <= 1) throw new Error('ফোনের স্টোরেজ ভরে গেছে, ব্যাকআপ রাখা যায়নি।'); a.pop(); }
  }
}
export function create(tag) {
  if (!data.hasData()) throw new Error('আগে ডেটা আনুন।');
  const a = list(); a.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), tag: tag || 'হাতে নেওয়া', data: data.snapshot() }); save(a);
}
const del = id => save(list().filter(b => b.id !== id));

const enc = s => new TextEncoder().encode(s);
const today = () => new Date().toISOString().slice(0, 10);
function exportOne(k) { downloadBlob(data.FILES[k], new Blob([data.serialize(k)], { type: 'application/json' })); toast(data.FILES[k] + ' নামানো হয়েছে।', 'ok'); }
function exportAll() {
  const files = data.KEYS.map(k => ({ name: data.FILES[k], data: enc(data.serialize(k)) }));
  const st = data.stats();
  files.push({ name: 'backup-meta.json', data: enc(JSON.stringify({ app: 'JobNest Control Center', exportedAt: new Date().toISOString(), jobs: st.total, adSlots: st.adsAll, note: 'এতে টোকেন বা পাসওয়ার্ড নেই। এটি অ্যাপের কাজের কপি (অপ্রকাশিত বদলসহ)।' }, null, 1)) });
  downloadBlob('jobnest-backup-' + today() + '.zip', makeZip(files)); toast('ZIP নামানো হয়েছে।', 'ok');
}

// ---- ইমপোর্ট (আগে প্রিভিউ, নিশ্চিত করলে তবেই) ----
let plan = null;   // { source, items:[{k, obj, lines}], errors:[] } অথবা snapshot রিস্টোর
function classify(name, o) {
  const n = name.toLowerCase();
  if (n === 'jobs.json') return 'jobs'; if (n === 'ads.json') return 'ads'; if (n === 'settings.json') return 'settings';
  if (Array.isArray(o.jobs)) return 'jobs'; if (o.slots && typeof o.slots === 'object') return 'ads';
  if ('tagline' in o || 'menu' in o || 'pageSize' in o) return 'settings';
  return null;
}
function inspect(name, text) {
  let o; try { o = JSON.parse(text); } catch (e) { throw new Error(name + ': JSON পড়া যায়নি'); }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error(name + ': ফাইলের গঠন ঠিক নেই');
  const k = classify(name, o); if (!k) throw new Error(name + ': ফাইলটি জব, অ্যাড বা সেটিংস ফাইল বলে চেনা যায়নি');
  data.parseFile(data.FILES[k], text); // কঠোর যাচাই
  return { k, obj: o };
}
async function pick(files) {
  const items = [], errors = [];
  try {
    const entries = [];
    for (const f of files) {
      if (f.size > 5e6) { errors.push(f.name + ': ফাইল খুব বড়'); continue; }
      if (/\.zip$/i.test(f.name)) { try { for (const e of await readZip(await f.arrayBuffer())) entries.push({ name: e.name, text: new TextDecoder().decode(e.data) }); } catch (e) { errors.push(f.name + ': ' + e.message); } }
      else entries.push({ name: f.name, text: await f.text() });
    }
    for (const e of entries) {
      if (e.name === 'backup-meta.json') continue;
      try { const r = inspect(e.name, e.text); if (items.some(x => x.k === r.k)) errors.push(e.name + ': একই ধরনের ফাইল দুবার'); else items.push(r); } catch (x) { errors.push(x.message); }
    }
  } catch (e) { errors.push(e.message); }
  const cur = data.snapshot();
  for (const it of items) it.lines = data.diff(it.k, cur[it.k], it.obj);
  plan = { source: 'ফাইল', items, errors };
  redraw();
}
function planFromSnapshot(b) {
  const cur = data.snapshot(), items = data.KEYS.map(k => ({ k, obj: b.data[k], lines: data.diff(k, cur[k], b.data[k]) }));
  plan = { source: 'ব্যাকআপ (' + fmtTime(b.at) + ')', items, errors: [] }; redraw();
}
function applyPlan() {
  if (!plan || !plan.items.length) return;
  const n = plan.items.reduce((s, i) => s + i.lines.length, 0);
  if (!confirm('বর্তমান কাজের কপি প্রতিস্থাপন হবে (' + bn(n) + 'টি পরিবর্তন)। আগে অটো ব্যাকআপ রাখা হবে। GitHub-এ কিছু যাবে না, Publish আলাদা। চালিয়ে যাবেন?')) return;
  try {
    create('রিস্টোরের আগে');
    const part = {}; for (const it of plan.items) part[it.k] = it.obj;
    data.applySnapshot(part); plan = null; toast('কাজের কপি বদলানো হয়েছে। সাইটে পাঠাতে Publish করুন।', 'ok');
  } catch (e) { ui.err = e.message; }
  redraw();
}
function planView() {
  if (!plan) return null;
  const nameOf = { jobs: 'jobs.json', ads: 'ads.json', settings: 'settings.json' };
  return h('div', { class: 'card' }, h('b', { text: 'প্রিভিউ: ' + plan.source }),
    plan.errors.map(e => note('err', e)),
    plan.items.map(it => h('div', null, h('h3', { text: nameOf[it.k] }), it.lines.length ? h('ul', { class: 'dl' }, it.lines.slice(0, 25).map(l => h('li', { class: 't' + (l.t === '+' ? 'p' : l.t === '-' ? 'm' : 'c'), text: l.text })), it.lines.length > 25 ? h('li', { class: 'sm', text: 'আরও ' + bn(it.lines.length - 25) + 'টি...' }) : null) : h('p', { class: 'sm', text: 'কোনো পরিবর্তন নেই (বর্তমানের সমান)।' }))),
    plan.items.length ? h('div', { class: 'g2' }, h('button', { type: 'button', class: 'btn p w', text: 'প্রতিস্থাপন করুন', on: { click: applyPlan } }), h('button', { type: 'button', class: 'btn w', text: 'বাতিল', on: { click: () => { plan = null; redraw(); } } })) : h('button', { type: 'button', class: 'btn w', text: 'বন্ধ করুন', on: { click: () => { plan = null; redraw(); } } }));
}

export function backupScreen() {
  if (!data.hasData()) return h('div', null, h('h2', { text: 'ব্যাকআপ' }), empty('আগে ড্যাশবোর্ড থেকে GitHub-এর ডেটা আনুন।'));
  const fi = h('input', { type: 'file', id: 'imp', accept: '.json,.zip,application/json,application/zip', multiple: true, 'aria-label': 'ফাইল বাছুন' });
  fi.addEventListener('change', () => { if (fi.files.length) pick([...fi.files]); });
  const bks = list();
  return h('div', null, h('h2', { text: 'ব্যাকআপ ও রিস্টোর' }), ui.err ? note('err', ui.err) : null,
    h('div', { class: 'card' }, h('b', { text: 'ফোনে নামান (এক্সপোর্ট)' }), h('p', { class: 'sm', text: 'এতে অপ্রকাশিত বদলও থাকে। টোকেন বা পাসওয়ার্ড কখনো থাকে না।' }),
      h('div', { class: 'g2' }, data.KEYS.map(k => h('button', { type: 'button', class: 'btn w', text: data.FILES[k], on: { click: () => exportOne(k) } })), h('button', { type: 'button', class: 'btn p w', text: 'সব একসাথে (ZIP)', on: { click: exportAll } }))),
    h('div', { class: 'card' }, h('b', { text: 'ফাইল থেকে ফেরান (ইমপোর্ট)' }), h('p', { class: 'sm', text: 'jobs.json, ads.json, settings.json বা এই অ্যাপের ZIP। আগে প্রিভিউ দেখাবে।' }), h('label', { class: 'filebtn' }, 'ফাইল বাছুন', fi)),
    planView(),
    h('div', { class: 'card' }, h('div', { class: 'row' }, h('b', { text: 'ফোনের ব্যাকআপ (সর্বশেষ ১০টি)' }), h('button', { type: 'button', class: 'btn', text: 'এখনই ব্যাকআপ', on: { click: () => { try { create('হাতে নেওয়া'); toast('ব্যাকআপ রাখা হয়েছে।', 'ok'); } catch (e) { ui.err = e.message; } redraw(); } } })),
      bks.length ? bks.map(b => h('div', { class: 'row bk' }, h('span', null, h('span', { class: 'sm', text: fmtTime(b.at) }), ' ', badge(b.tag), h('br'), h('span', { class: 'sm', text: bn(b.data.jobs.jobs.length) + 'টি জব, ' + bn(Object.keys(b.data.ads.slots).length) + 'টি স্লট' })),
        h('span', null, h('button', { type: 'button', class: 't', text: 'রিস্টোর', on: { click: () => planFromSnapshot(b) } }), h('button', { type: 'button', class: 't', text: 'মুছুন', on: { click: () => { if (confirm('এই ব্যাকআপ মুছবেন?')) { del(b.id); redraw(); } } } })))) : h('p', { class: 'sm', text: 'এখনও কোনো ব্যাকআপ নেই। প্রতিটি Publish ও রিস্টোরের আগে নিজে নিজে হয়।' })),
    h('div', { class: 'card' }, h('b', { text: 'GitHub থেকে আবার আনুন' }), h('p', { class: 'sm', text: 'ফোনের কাজের কপি ফেলে সাইটের বর্তমান ডেটা আনবে।' }), h('button', { type: 'button', class: 'btn w', text: 'GitHub থেকে আনুন', on: { click: pullAction } })));
}
