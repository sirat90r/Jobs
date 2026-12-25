export const V = 'b1';
// পাসওয়ার্ড ও ভল্ট।
// একটি এলোমেলো ডেটা-চাবি (DEK) টোকেন এনক্রিপ্ট করে। DEK-কে দুটি পাসওয়ার্ড দিয়ে আলাদা আলাদা তালা দেওয়া থাকে
// (Primary ও Backup)। তাই যেকোনো একটি পাসওয়ার্ডে ভল্ট খোলে, আর পাসওয়ার্ড বদলালেও টোকেন হারায় না।
const SEC = 'jn.sec.v2';
const LOCK = 'jn.lock.v1';
const VAULT = 'jn.vault.';
const ITER = 150000;
export const MIN_LEN = 6;

const enc = s => new TextEncoder().encode(s);
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
export function cryptoOk() { return !!(globalThis.crypto && crypto.subtle && crypto.getRandomValues); }

let session = null; // খোলা অবস্থায় শুধু মেমোরিতে থাকে
export const isUnlocked = () => !!session;
export function lockSession() { session = null; }

async function kek(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function wrap(pw, dek) {
  const salt = rnd(16), iv = rnd(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kek(pw, salt, ITER), dek));
  return { salt: b64(salt), iv: b64(iv), ct: b64(ct), iter: ITER };
}
async function unwrap(pw, e) {
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, await kek(pw, unb64(e.salt), e.iter), unb64(e.ct))); }
  catch (err) { return null; } // ভুল পাসওয়ার্ড
}
const dekKey = bytes => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);

function load() {
  const raw = localStorage.getItem(SEC);
  if (raw === null) return null;
  try {
    const o = JSON.parse(raw);
    const ok = e => e && e.salt && e.iv && e.ct && e.iter;
    if (o && o.v === 2 && ok(o.primary) && ok(o.backup)) return o;
  } catch (e) { /* নিচে 'corrupt' */ }
  return 'corrupt';
}
export function setupState() { const r = load(); return r === null ? 'no' : r === 'corrupt' ? 'corrupt' : 'yes'; }

export function checkNewPassword(pw) {
  if (pw.length < MIN_LEN) return 'পাসওয়ার্ড কমপক্ষে ' + String(MIN_LEN).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) + ' অক্ষরের হতে হবে।';
  if (/^(.)\1+$/.test(pw)) return 'একই অক্ষর বারবার দেবেন না।';
  return '';
}

export async function setup(primary, backup) {
  const e = checkNewPassword(primary) || checkNewPassword(backup);
  if (e) throw new Error(e);
  if (primary === backup) throw new Error('Primary ও Backup পাসওয়ার্ড আলাদা হতে হবে।');
  const dek = rnd(32);
  const rec = { v: 2, primary: await wrap(primary, dek), backup: await wrap(backup, dek) };
  dek.fill(0);
  localStorage.setItem(SEC, JSON.stringify(rec));
}

// ---- ভুল চেষ্টার সীমা (পেজ বন্ধ করলেও থাকে) ----
function readLock() {
  try { const o = JSON.parse(localStorage.getItem(LOCK)); return { tries: +o.tries || 0, until: +o.until || 0 }; }
  catch (e) { return { tries: 0, until: 0 }; }
}
export function waitSeconds() { return Math.max(0, Math.ceil((readLock().until - Date.now()) / 1000)); }
function registerFail() {
  const l = readLock(); l.tries += 1;
  if (l.tries % 5 === 0) l.until = Date.now() + Math.min(3600, 30 * 2 ** (l.tries / 5 - 1)) * 1000;
  localStorage.setItem(LOCK, JSON.stringify(l));
  return l;
}
const clearFails = () => localStorage.removeItem(LOCK);

async function check(pw, which) {
  const w = waitSeconds();
  if (w > 0) return { ok: false, wait: w, left: 0 };
  const rec = load();
  if (!rec || rec === 'corrupt') return { ok: false, wait: 0, left: 0, corrupt: true };
  const dek = await unwrap(pw, rec[which]);
  if (dek) { clearFails(); return { ok: true, dek, rec }; }
  const l = registerFail();
  return { ok: false, wait: waitSeconds(), left: l.tries % 5 === 0 ? 0 : 5 - (l.tries % 5) };
}

export async function unlock(pw) {
  const r = await check(pw, 'primary');
  if (!r.ok) return r;
  session = await dekKey(r.dek); r.dek.fill(0);
  return { ok: true };
}

export async function changePrimary(oldPw, newPw) {
  const e = checkNewPassword(newPw); if (e) return { ok: false, error: e };
  const r = await check(oldPw, 'primary');
  if (!r.ok) return Object.assign({ error: 'পুরোনো পাসওয়ার্ড ভুল।' }, r);
  const clash = await unwrap(newPw, r.rec.backup);
  if (clash) { clash.fill(0); r.dek.fill(0); return { ok: false, error: 'Primary আর Backup পাসওয়ার্ড আলাদা হতে হবে।' }; }
  r.rec.primary = await wrap(newPw, r.dek); r.dek.fill(0);
  localStorage.setItem(SEC, JSON.stringify(r.rec));
  return { ok: true };
}

export async function recover(backupPw, newPw) {
  const e = checkNewPassword(newPw); if (e) return { ok: false, error: e };
  if (newPw === backupPw) return { ok: false, error: 'নতুন Primary আর Backup পাসওয়ার্ড আলাদা হতে হবে।' };
  const r = await check(backupPw, 'backup');
  if (!r.ok) return Object.assign({ error: 'Backup Password ভুল।' }, r);
  r.rec.primary = await wrap(newPw, r.dek); r.dek.fill(0);
  localStorage.setItem(SEC, JSON.stringify(r.rec));
  return { ok: true };
}

// ---- ভল্ট: এনক্রিপ্ট করা গোপন তথ্য (যেমন টোকেন) ----
export const vaultHas = name => localStorage.getItem(VAULT + name) !== null;
export function vaultDel(name) { localStorage.removeItem(VAULT + name); }
export async function vaultPut(name, text) {
  if (!session) throw new Error('locked');
  const iv = rnd(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, session, enc(text)));
  localStorage.setItem(VAULT + name, JSON.stringify({ iv: b64(iv), ct: b64(ct) }));
}
export async function vaultGet(name) {
  if (!session) throw new Error('locked');
  const raw = localStorage.getItem(VAULT + name); if (raw === null) return null;
  try {
    const o = JSON.parse(raw);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, session, unb64(o.ct)));
  } catch (e) { return null; }
}

// দুটো পাসওয়ার্ডই ভুলে গেলে: এই ডিভাইসের অ্যাপ ডেটা (টোকেনসহ) মুছে নতুন করে শুরু
export function factoryReset() {
  session = null;
  const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
  keys.filter(k => k.startsWith('jn.')).forEach(k => localStorage.removeItem(k));
}
