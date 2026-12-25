import { vaultGet } from './security.js?v=b1';
import { getGh } from './store.js?v=b1';
import { getFile, GhError } from './github.js?v=b1';
import { checkSettings, todayStr } from './validation.js?v=b1';
export const V = 'b1';
// ডেটার "Storage" স্তর: GitHub থেকে তিন ফাইল এনে ফোনে একটি কাজের কপি রাখা, বদল গোনা ও যাচাই।
// অ্যাপ যে ঘর চেনে না, সেগুলো যেমন আছে তেমনই থাকে (কখনো মোছা হয় না)।
const WC = 'jn.wc.v2';
export const FILES = { jobs: 'jobs.json', ads: 'ads.json', settings: 'settings.json' };
export const KEYS = ['jobs', 'ads', 'settings'];
const SUPPORTED = 1;
const clone = o => JSON.parse(JSON.stringify(o));
const norm = o => JSON.stringify(o);
try { localStorage.removeItem('jn.wc.v1'); } catch (e) { /* চলবে */ }

let wc = (() => { try { const o = JSON.parse(localStorage.getItem(WC)); if (o && o.data && o.sha && o.orig) return o; } catch (e) { /* কিছু নেই */ } return null; })();
function commit() {
  try { localStorage.setItem(WC, JSON.stringify(wc)); }
  catch (e) { throw new Error('ফোনের স্টোরেজ ভরে গেছে। ব্যাকআপ তালিকা থেকে পুরোনো ব্যাকআপ মুছুন।'); }
}
const cfgKey = c => [c.user, c.repo, c.branch, c.folder].join('/');
export const hasData = () => !!wc;
export const getWC = () => wc;
export const sameRepo = () => !wc || wc.cfg === cfgKey(getGh());
export function discard() { localStorage.removeItem(WC); wc = null; }

export function parseFile(name, text) {
  let o; try { o = JSON.parse(text); } catch (e) { throw new GhError('format', name + ': JSON পড়া যায়নি'); }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new GhError('format', name);
  if (name === FILES.jobs) {
    if (!Array.isArray(o.jobs)) throw new GhError('format', name + ': jobs তালিকা নেই');
    const ids = new Set();
    for (const j of o.jobs) {
      if (!j || typeof j !== 'object' || typeof j.id !== 'string' || !j.id) throw new GhError('format', name + ': কোনো জবে id নেই');
      if (ids.has(j.id)) throw new GhError('format', name + ': একই id দুবার (' + j.id + ')');
      ids.add(j.id);
    }
  }
  if (name === FILES.ads) {
    if (!o.slots || typeof o.slots !== 'object' || Array.isArray(o.slots)) throw new GhError('format', name + ': slots নেই');
    for (const [id, s] of Object.entries(o.slots)) if (!s || typeof s !== 'object' || typeof s.enabled !== 'boolean' || typeof s.code !== 'string') throw new GhError('format', name + ': স্লট ' + id + ' ঠিক নেই');
    if (o.smartLink !== undefined && typeof o.smartLink !== 'string') throw new GhError('format', name + ': smartLink ঠিক নেই');
  }
  if (name === FILES.settings) { const m = checkSettings(o); if (m) throw new GhError('format', name + ': ' + m); }
  return o;
}

export async function pull() {
  const token = await vaultGet('token');
  if (!token) throw new GhError('notoken');
  const cfg = getGh(), d = {}, sha = {}, orig = {}, warn = [];
  for (const k of KEYS) {
    const f = await getFile(token, cfg, FILES[k]);
    d[k] = parseFile(FILES[k], f.text); sha[k] = f.sha; orig[k] = norm(d[k]);
    if (typeof d[k].version === 'number' && d[k].version > SUPPORTED) warn.push(FILES[k] + '-এর সংস্করণ অ্যাপের চেনা সংস্করণের চেয়ে নতুন। সাবধানে বদলান।');
  }
  wc = { data: d, sha, orig, at: Date.now(), warn, cfg: cfgKey(cfg) };
  commit();
  return wc;
}
// একটি ফাইল GitHub-এর সর্বশেষটা দিয়ে বদলানো (স্থানীয় বদল বাদ যাবে)
export async function pullFile(k) {
  const token = await vaultGet('token'); if (!token) throw new GhError('notoken');
  const f = await getFile(token, getGh(), FILES[k]);
  const o = parseFile(FILES[k], f.text);
  wc.data[k] = o; wc.sha[k] = f.sha; wc.orig[k] = norm(o); commit();
}

// ---- বদল চেনা ----
const JL = { title: 'টাইটেল', company: 'কোম্পানি', city: 'শহর', state: 'রাজ্য', pay: 'বেতন', payMin: 'বেতন', payMax: 'বেতন', category: 'ক্যাটাগরি', jobType: 'জব টাইপ', schedule: 'schedule', postedDate: 'পোস্টের তারিখ', summary: 'সারাংশ', requirements: 'যোগ্যতা', apply: 'আবেদন লিংক', openings: 'কতজন', applyStart: 'আবেদন শুরু', applyEnd: 'আবেদন শেষ', status: 'স্ট্যাটাস', sample: 'নমুনা চিহ্ন' };
const AL = { enabled: 'চালু/বন্ধ', type: 'ধরন', code: 'কোড', afterCard: 'অবস্থান' };
const same = (a, b) => norm(a) === norm(b);
export function diff(k, a, b) {
  const L = [];
  if (k === 'jobs') {
    const A = new Map(a.jobs.map(j => [j.id, j])), B = new Map(b.jobs.map(j => [j.id, j]));
    for (const [id, j] of B) if (!A.has(id)) L.push({ t: '+', text: 'নতুন জব: ' + (j.title || id) });
    for (const [id, j] of A) if (!B.has(id)) L.push({ t: '-', text: 'মোছা: ' + (j.title || id) });
    for (const [id, j] of B) {
      const o = A.get(id); if (!o || same(o, j)) continue;
      const ch = [...new Set([...new Set([...Object.keys(o), ...Object.keys(j)])].filter(x => !same(o[x], j[x])).map(x => JL[x] || x))];
      L.push({ t: '~', text: 'বদল: ' + (j.title || id) + ' (' + ch.join(', ') + ')' });
    }
  } else if (k === 'ads') {
    const ids = new Set([...Object.keys(a.slots), ...Object.keys(b.slots)]);
    for (const id of ids) {
      const o = a.slots[id], n = b.slots[id];
      if (!o) { L.push({ t: '+', text: 'নতুন স্লট: ' + id }); continue; }
      if (!n) { L.push({ t: '-', text: 'স্লট মোছা: ' + id }); continue; }
      const ch = [...new Set([...Object.keys(o), ...Object.keys(n)])].filter(x => !same(o[x], n[x])).map(x => AL[x] || x);
      if (ch.length) L.push({ t: '~', text: 'স্লট ' + id + ' (' + ch.join(', ') + ')' });
    }
    if (!same(a.smartLink, b.smartLink)) L.push({ t: '~', text: 'Smartlink বদলেছে' });
  } else {
    for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[x], b[x])) L.push({ t: '~', text: 'বদল: ' + x });
  }
  if (k !== 'settings') { // অন্য ঘর (updated ছাড়া)
    const skip = k === 'jobs' ? ['jobs', 'updated'] : ['slots', 'smartLink'];
    const other = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(x => !skip.includes(x) && !same(a[x], b[x]));
    if (other.length) L.push({ t: '~', text: 'ফাইলের অন্য ঘর বদলেছে: ' + other.join(', ') });
  }
  return L;
}
export const origObj = k => JSON.parse(wc.orig[k]);
export const origNorm = k => wc.orig[k];
export const changed = k => !!wc && norm(wc.data[k]) !== wc.orig[k];
export const changedFiles = () => KEYS.filter(changed);
export const pendingDiffs = () => { const r = {}; for (const k of changedFiles()) r[k] = diff(k, origObj(k), wc.data[k]); return r; };
export function dirtyCount() { if (!wc) return 0; let n = 0; for (const k of changedFiles()) n += Math.max(1, diff(k, origObj(k), wc.data[k]).length); return n; }

// ---- জব ----
const MANAGED = ['status', 'sample', 'title', 'company', 'city', 'state', 'pay', 'payMin', 'payMax', 'category', 'jobType', 'schedule', 'postedDate', 'summary', 'requirements', 'apply', 'openings', 'applyStart', 'applyEnd'];
export const jobsList = () => (wc ? wc.data.jobs.jobs : []);
export const getJob = id => jobsList().find(j => j.id === id) || null;
export const jobIds = () => new Set(jobsList().map(j => j.id));
export function upsertJob(id, obj) {
  const arr = wc.data.jobs.jobs, t = arr.find(x => x.id === id);
  const apply = (target) => { for (const k of MANAGED) { if (obj[k] === undefined) delete target[k]; else target[k] = clone(obj[k]); } };
  if (t) apply(t); else { const n = { id }; apply(n); arr.unshift(n); }
  commit();
}
export function removeJob(id) { wc.data.jobs.jobs = wc.data.jobs.jobs.filter(j => j.id !== id); commit(); }
export function removeSamples() { const n = wc.data.jobs.jobs.length; wc.data.jobs.jobs = wc.data.jobs.jobs.filter(j => j.sample !== true); commit(); return n - wc.data.jobs.jobs.length; }
export function setJobStatus(id, s) { getJob(id).status = s; commit(); }
export const isExpired = j => typeof j.applyEnd === 'string' && j.applyEnd < todayStr() && /^\d{4}-\d{2}-\d{2}$/.test(j.applyEnd);

// ---- অ্যাড ----
export const getAds = () => wc.data.ads;
export function setSlot(id, patch) {
  const slots = wc.data.ads.slots, s = slots[id] || (slots[id] = { enabled: false, type: 'banner', code: '' });
  for (const k of Object.keys(patch)) { if (patch[k] === undefined) delete s[k]; else s[k] = patch[k]; }
  commit();
}
export function setSlotsEnabled(ids, v) { for (const id of ids) if (wc.data.ads.slots[id]) wc.data.ads.slots[id].enabled = v; commit(); }
export function setSmart(u) { wc.data.ads.smartLink = u; commit(); }

// ---- সেটিংস ----
export const getSettings = () => wc.data.settings;
export function patchSettings(p) { for (const k of Object.keys(p)) { if (p[k] === undefined) delete wc.data.settings[k]; else wc.data.settings[k] = clone(p[k]); } commit(); }

// ---- ব্যাকআপ/ইমপোর্টের জন্য ----
export const snapshot = () => clone(wc.data);
export function applySnapshot(part) { for (const k of Object.keys(part)) if (KEYS.includes(k)) wc.data[k] = clone(part[k]); commit(); }

// ---- Publish-এর জন্য ----
export const serialize = k => JSON.stringify(wc.data[k], null, 1) + '\n';
export const stampUpdated = () => { wc.data.jobs.updated = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'); commit(); };
export const shaOf = k => wc.sha[k];
export function markPublished(k, text, sha) { wc.orig[k] = norm(JSON.parse(text)); wc.sha[k] = sha; wc.publishedAt = Date.now(); commit(); }

export function stats() {
  if (!wc) return null;
  const jobs = wc.data.jobs.jobs, slots = Object.values(wc.data.ads.slots);
  const pub = jobs.filter(j => j && j.status === 'published').length;
  return {
    total: jobs.length, published: pub, draft: jobs.length - pub, expired: jobs.filter(isExpired).length,
    samples: jobs.filter(j => j && j.sample === true).length,
    adsOn: slots.filter(s => s && s.enabled === true && typeof s.code === 'string' && s.code.trim()).length, adsAll: slots.length
  };
}
