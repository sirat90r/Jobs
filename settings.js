import { h, toast, bn, note, empty } from './util.js?v=b1';
import * as data from './data.js?v=b1';
import { checkSettings, isMenuUrl, isEmail } from './validation.js?v=b1';
import { back, redraw, ui } from './nav.js?v=b1';
export const V = 'b1';
// সাইট যে সেটিংস পড়ে শুধু সেগুলো। অচেনা ঘর যেমন আছে তেমন থাকে।
let SF = null, SErr = '';
export function openSettingsForm() {
  const s = data.getSettings();
  SF = {
    siteName: s.siteName || '', tagline: s.tagline || '', introLine: s.introLine || '', contactEmail: s.contactEmail || '',
    pageSize: String(Number.isInteger(s.pageSize) ? s.pageSize : 8), popular: (Array.isArray(s.popular) ? s.popular : []).join(', '),
    menu: (Array.isArray(s.menu) ? s.menu : []).map(m => ({ label: String(m.label || ''), url: String(m.url || '') }))
  };
  SErr = ''; ui.err = '';
}
function save() {
  const pop = SF.popular.split(',').map(x => x.trim()).filter(Boolean);
  const p = { siteName: SF.siteName.trim(), tagline: SF.tagline.trim(), introLine: SF.introLine.trim(), contactEmail: SF.contactEmail.trim(), pageSize: /^\d+$/.test(SF.pageSize.trim()) ? Number(SF.pageSize) : NaN, popular: pop, menu: SF.menu.map(m => ({ label: m.label.trim(), url: m.url.trim() })) };
  let e = '';
  if (!p.tagline) e = 'Tagline ফাঁকা রাখা যাবে না।'; else if (!p.introLine) e = 'ইন্ট্রো লাইন ফাঁকা রাখা যাবে না।';
  else if (!p.contactEmail || !isEmail(p.contactEmail)) e = 'যোগাযোগের ইমেইল সঠিক দিন।';
  else if (!p.menu.length) e = 'মেনুতে কমপক্ষে একটি আইটেম রাখুন।';
  if (!e) e = checkSettings(Object.assign({}, p, { pageSize: p.pageSize }));
  if (e) { SErr = e; return redraw(); }
  try { data.patchSettings(p); } catch (x) { SErr = x.message; return redraw(); }
  SF = null; back(); toast('সেটিংস সেভ হয়েছে। সাইটে পাঠাতে Publish করুন।', 'ok');
}
export function settingsFormScreen() {
  if (!data.hasData()) return h('div', null, h('h2', { text: 'ওয়েবসাইট সেটিংস' }), empty('আগে ড্যাশবোর্ড থেকে GitHub-এর ডেটা আনুন।'));
  if (!SF) openSettingsForm();
  const t = (key, label, hint, attrs) => { const i = h('input', Object.assign({ id: 's_' + key, value: SF[key], autocomplete: 'off' }, attrs || {})); i.addEventListener('input', () => { SF[key] = i.value; pv(); }); return h('div', { class: 'field' }, h('label', { for: 's_' + key, text: label }), i, hint ? h('div', { class: 'hint', text: hint }) : null); };
  const prev = h('div', { class: 'pvhero' });
  const pv = () => { prev.replaceChildren(h('b', { text: SF.tagline || 'Tagline' }), h('div', { class: 'sm', text: SF.introLine }), h('div', { class: 'chips' }, SF.popular.split(',').map(x => x.trim()).filter(Boolean).slice(0, 8).map(x => h('span', { class: 'chip on', text: x }))), h('div', { class: 'sm', text: 'মেনু: ' + SF.menu.map(m => m.label).join(' | ') })); };
  pv();
  const menu = h('div', null, SF.menu.map((m, i) => {
    const l = h('input', { 'aria-label': 'মেনুর নাম ' + bn(i + 1), value: m.label, maxlength: 30 }); l.addEventListener('input', () => { m.label = l.value; pv(); });
    const u = h('input', { 'aria-label': 'মেনুর লিংক ' + bn(i + 1), value: m.url, autocapitalize: 'off' }); u.addEventListener('input', () => { m.url = u.value; });
    const mv = d => () => { const j = i + d; if (j < 0 || j >= SF.menu.length) return; [SF.menu[i], SF.menu[j]] = [SF.menu[j], SF.menu[i]]; redraw(); };
    return h('div', { class: 'card' }, h('div', { class: 'g2' }, l, u), h('div', { class: 'acts' },
      h('button', { type: 'button', class: 't', text: '\u2191 ওপরে', disabled: i === 0, on: { click: mv(-1) } }), h('button', { type: 'button', class: 't', text: '\u2193 নিচে', disabled: i === SF.menu.length - 1, on: { click: mv(1) } }),
      h('button', { type: 'button', class: 't', text: 'মুছুন', on: { click: () => { SF.menu.splice(i, 1); redraw(); } } })));
  }), h('button', { type: 'button', class: 'btn w', text: '+ মেনু আইটেম', disabled: SF.menu.length >= 8, on: { click: () => { SF.menu.push({ label: '', url: './' }); redraw(); } } }));
  return h('div', null, h('div', { class: 'row sub' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'ফিরে যান', on: { click: () => { SF = null; back(); } } }, '\u2039'), h('h2', { text: 'ওয়েবসাইট সেটিংস' })),
    SErr ? note('err', SErr) : null,
    t('siteName', 'সাইটের নাম', 'ব্রাউজার ট্যাবের শিরোনামে ব্যবহার হয়। হেডারে এখন লোগো ছবি, তাই লোগো বদলাতে সাইটের ফাইল বদলাতে হবে।'),
    t('tagline', 'Tagline (হিরোর শিরোনাম)'), t('introLine', 'ইন্ট্রো লাইন (হিরোর নিচের লেখা)'), t('contactEmail', 'যোগাযোগের ইমেইল', 'Contact পেজে দেখায়।', { type: 'email', inputmode: 'email' }),
    t('pageSize', 'প্রতি পেজে জব (১–৫০)', null, { inputmode: 'numeric' }), t('popular', 'Popular সার্চ (কমা দিয়ে, সর্বোচ্চ ৮টি)'),
    h('h3', { text: 'মেনু (সর্বোচ্চ ৮টি)' }), h('div', { class: 'sm', text: 'লিংক ./ দিয়ে শুরু (সাইটের নিজের পেজ) অথবা https://' }), menu,
    h('h3', { text: 'প্রিভিউ' }), prev,
    h('div', { class: 'g2', style: 'margin-top:12px' }, h('button', { type: 'button', class: 'btn p w', id: 'savesettings', text: 'সেভ', on: { click: save } }), h('button', { type: 'button', class: 'btn w', text: 'বাতিল', on: { click: () => { SF = null; back(); } } })));
}
