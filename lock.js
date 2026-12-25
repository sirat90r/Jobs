import { h, fmtWait, bn, icon } from './util.js?v=b1';
import * as sec from './security.js?v=b1';
export const V = 'b1';

function pwField(label, id) {
  const input = h('input', { type: 'password', id, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const tg = h('button', { type: 'button', class: 'tg', 'aria-label': 'পাসওয়ার্ড দেখান বা লুকান', text: 'দেখান' });
  tg.addEventListener('click', () => {
    const hide = input.type === 'password';
    input.type = hide ? 'text' : 'password'; tg.textContent = hide ? 'লুকান' : 'দেখান';
  });
  return { input, wrap: h('div', { class: 'field' }, h('label', { for: id, text: label }), h('div', { class: 'pw' }, input, tg)) };
}
const head = (title, sub) => h('div', { class: 'lock-head' }, h('div', { class: 'lock-ic' }, icon('lock', 40)), h('h1', { text: title }), sub ? h('p', { class: 'sm', text: sub }) : null);
function frame(root, ...kids) { root.replaceChildren(h('div', { class: 'scr lockscr' }, ...kids)); }
function busy(btn, on) { if (!btn.dataset.t) btn.dataset.t = btn.textContent; btn.disabled = on; btn.textContent = on ? 'অপেক্ষা করুন...' : btn.dataset.t; }

export function renderSetup(root, onDone) {
  const p1 = pwField('Primary Password (প্রতিদিনের পাসওয়ার্ড)', 'p1');
  const p2 = pwField('Primary Password আবার লিখুন', 'p2');
  const b1 = pwField('Backup Password (রিকভারির জন্য)', 'b1');
  const b2 = pwField('Backup Password আবার লিখুন', 'b2');
  const err = h('div', { class: 'note err', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'btn p w', text: 'সেটআপ শেষ করুন' });
  const form = h('form', { novalidate: true }, p1.wrap, p2.wrap, b1.wrap, b2.wrap, err, btn);
  form.addEventListener('submit', async e => {
    e.preventDefault(); err.hidden = true;
    const fail = m => { err.textContent = m; err.hidden = false; };
    if (p1.input.value !== p2.input.value) return fail('Primary Password দুবার একই হয়নি।');
    if (b1.input.value !== b2.input.value) return fail('Backup Password দুবার একই হয়নি।');
    busy(btn, true);
    try { await sec.setup(p1.input.value, b1.input.value); onDone(); }
    catch (x) { fail(x.message || 'সেটআপ হয়নি। আবার চেষ্টা করুন।'); busy(btn, false); }
  });
  frame(root, head('স্বাগতম', 'প্রথমে অ্যাপের জন্য দুটি পাসওয়ার্ড ঠিক করুন।'), form,
    h('div', { class: 'note warn' }, 'দুটি পাসওয়ার্ড কোথাও লিখে রাখুন। দুটোই ভুলে গেলে এই ডিভাইসের অ্যাপ ডেটা ও টোকেন মুছে নতুন করে শুরু করতে হবে। আপনার ওয়েবসাইটের ডেটা GitHub-এ নিরাপদ থাকবে।'),
    h('div', { class: 'note' }, 'আপনার GitHub টোকেন এই দুটি পাসওয়ার্ড দিয়ে এনক্রিপ্ট করে ডিভাইসে রাখা হবে। টোকেন ছাড়া কেউ আপনার সাইট বদলাতে পারবে না।'));
  p1.input.focus();
}

export function renderLock(root, { onUnlock, onRecover, onReset }) {
  const pw = pwField('Primary Password', 'pw');
  const msg = h('div', { class: 'note err', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'btn p w', text: 'খুলুন' });
  const form = h('form', { novalidate: true }, pw.wrap, msg, btn);
  let timer = null;
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  const refresh = () => {
    const w = sec.waitSeconds();
    btn.disabled = w > 0;
    if (w > 0) { msg.hidden = false; msg.textContent = 'অনেকবার ভুল হয়েছে। ' + fmtWait(w) + ' অপেক্ষা করুন।'; }
    else if (timer) { stop(); msg.hidden = true; }
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sec.waitSeconds() > 0 || !pw.input.value) return;
    btn.disabled = true;
    const r = await sec.unlock(pw.input.value);
    pw.input.value = '';
    if (r.ok) { stop(); return onUnlock(); }
    btn.disabled = false;
    if (r.wait > 0) { timer = timer || setInterval(refresh, 1000); refresh(); }
    else { msg.hidden = false; msg.textContent = 'পাসওয়ার্ড ভুল। আর ' + bn(r.left) + 'বার চেষ্টা করা যাবে।'; }
  });
  const rec = h('button', { type: 'button', class: 'link', text: 'Backup Password দিয়ে রিকভারি', on: { click: () => { stop(); onRecover(); } } });
  const rst = h('button', { type: 'button', class: 'link dim', text: 'দুটো পাসওয়ার্ডই ভুলে গেছেন?', on: { click: () => { stop(); onReset(); } } });
  frame(root, head('JobNest Control Center', 'আপনার Primary Password দিন'), form, h('div', { class: 'center' }, rec, rst));
  if (sec.waitSeconds() > 0) { timer = setInterval(refresh, 1000); refresh(); }
}

export function renderRecovery(root, { onBack, onDone }) {
  const bp = pwField('Backup Password', 'bp');
  const n1 = pwField('নতুন Primary Password', 'n1');
  const n2 = pwField('নতুন Primary Password আবার লিখুন', 'n2');
  const err = h('div', { class: 'note err', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'btn p w', text: 'নতুন পাসওয়ার্ড সেট করুন' });
  const form = h('form', { novalidate: true }, bp.wrap, n1.wrap, n2.wrap, err, btn);
  form.addEventListener('submit', async e => {
    e.preventDefault(); err.hidden = true;
    const fail = m => { err.textContent = m; err.hidden = false; };
    if (n1.input.value !== n2.input.value) return fail('নতুন পাসওয়ার্ড দুবার একই হয়নি।');
    const w = sec.waitSeconds(); if (w > 0) return fail(fmtWait(w) + ' অপেক্ষা করুন।');
    btn.disabled = true;
    const r = await sec.recover(bp.input.value, n1.input.value);
    btn.disabled = false;
    if (r.ok) return onDone();
    fail(r.wait > 0 ? 'অনেকবার ভুল হয়েছে। ' + fmtWait(r.wait) + ' অপেক্ষা করুন।' : (r.error || 'রিকভারি হয়নি।') + (r.left ? ' আর ' + bn(r.left) + 'বার চেষ্টা করা যাবে।' : ''));
  });
  frame(root, head('রিকভারি', 'Backup Password দিয়ে নতুন Primary Password দিন। আপনার টোকেন নিরাপদ থাকবে।'), form,
    h('div', { class: 'center' }, h('button', { type: 'button', class: 'link', text: 'ফিরে যান', on: { click: onBack } })));
}

export function renderReset(root, { onBack, onDone, corrupt }) {
  const btn = h('button', { type: 'button', class: 'btn danger w', text: 'হ্যাঁ, অ্যাপের সব ডেটা মুছুন' });
  btn.addEventListener('click', () => { sec.factoryReset(); onDone(); });
  frame(root, head(corrupt ? 'সুরক্ষা তথ্য নষ্ট হয়েছে' : 'অ্যাপ রিসেট', corrupt ? 'পাসওয়ার্ডের তথ্য পড়া যাচ্ছে না।' : null),
    h('div', { class: 'note warn' }, 'এতে এই ডিভাইস থেকে মুছে যাবে: পাসওয়ার্ড, GitHub টোকেন, অসংরক্ষিত পরিবর্তন ও স্থানীয় ব্যাকআপ।'),
    h('div', { class: 'note' }, 'আপনার ওয়েবসাইটের ডেটা GitHub-এ অক্ষত থাকবে। নতুন করে সেটআপ করে সেখান থেকে ডেটা আনতে পারবেন।'),
    btn, corrupt ? null : h('div', { class: 'center' }, h('button', { type: 'button', class: 'link', text: 'না, ফিরে যান', on: { click: onBack } })));
}
