import { h, toast, bn, note, empty, badge, chipRow } from './util.js?v=b1';
import * as data from './data.js?v=b1';
import { isHttps } from './validation.js?v=b1';
import { push, back, redraw, ui } from './nav.js?v=b1';
export const V = 'b1';
// সাইট ঠিক এই ৪৬টি স্লট চেনে। অচেনা স্লট (যদি থাকে) যেমন আছে তেমন রাখা হয়।
const PG = { H: 'Home', C: 'Category', J: 'Job', R: 'Check', S: 'Scam Safety', A: 'About', K: 'Contact', P: 'Privacy', M: 'Terms', D: 'Disclaimer' };
const GROUPS = [['home', 'Home'], ['cat', 'Category'], ['job', 'Job'], ['chk', 'Check'], ['saf', 'Scam Safety'], ['oth', 'অন্যান্য পেজ']];
const RAW = 'H1|home|banner|হিরো ও পরিসংখ্যানের নিচে;H2|home|native|জব কার্ড|2;H3|home|rect300x250|জব কার্ড|4;H4|home|native|জব কার্ড|10;H5|home|rect300x250|Browse by state-এর নিচে;H6|home|sticky|নিচে আটকে (শুধু মোবাইল);H7|home|native|ক্যাটাগরি কার্ডের মাঝে;H8|home|rect300x250|ফুটারের ওপরে;H9|home|native|জব কার্ড|6;H10|home|native|ক্যাটাগরি কার্ডের পরে;H11|home|banner|How it works-এর নিচে;'
  + 'C1|cat|banner|টাইটেলের নিচে;C2|cat|native|জব কার্ড|3;C3|cat|rect300x250|জব কার্ড|6;C4|cat|native|জব কার্ড|10;C5|cat|sticky|নিচে আটকে (শুধু মোবাইল);C6|cat|rect300x250|ফুটারের ওপরে;C7|cat|native|প্রথম জবের আগে|0;'
  + 'J1|job|banner|সারাংশের নিচে;J2|job|rect300x250|যোগ্যতার মাঝখানে;J3|job|native|যোগ্যতার পরে;J4|job|rect300x250|Similar jobs-এর ওপরে;J5|job|native|Similar jobs-এর নিচে;J6|job|sticky|নিচে আটকে (শুধু মোবাইল);J7|job|native|ফুটারের ওপরে;'
  + 'R1|chk|banner|চেকলিস্টের ওপরে;R2|chk|rect300x250|বাটনের নিচে;R3|chk|banner|একদম নিচে;S1|saf|banner|উপরে;S2|saf|rect300x250|লাল পতাকার পরে;S3|saf|native|নিরাপদ ধাপের পরে;S4|saf|banner|রিপোর্ট ফর্মের আগে;'
  + 'A1|oth|banner|উপরে;A2|oth|native|মাঝে;A3|oth|rect300x250|নিচে;K1|oth|banner|উপরে;K3|oth|rect300x250|নিচে;P1|oth|banner|উপরে;P2|oth|native|মাঝে;P3|oth|rect300x250|নিচে;M1|oth|banner|উপরে;M2|oth|native|মাঝে;M3|oth|rect300x250|নিচে;D1|oth|banner|উপরে;D2|oth|native|মাঝে;D3|oth|rect300x250|নিচে';
export const META = RAW.split(';').filter(Boolean).map(r => { const f = r.split('|'); return { id: f[0], grp: f[1], type: f[2], pos: f[3], feed: f[4] !== undefined, ac: f[4] !== undefined ? +f[4] : 0, pg: PG[f[0][0]] }; });
const metaOf = id => META.find(m => m.id === id);
const TYPES = [['banner', 'banner (৩২০x৫০)'], ['native', 'native'], ['rect300x250', 'rect (৩০০x২৫০)'], ['sticky', 'sticky (নিচে আটকে)']];
let grp = 'home', S = null, SE = '', warn = [];

const slots = () => data.getAds().slots;
const hasCode = s => !!s && typeof s.code === 'string' && s.code.trim() !== '';
const posLabel = m => (m.feed ? (m.ac === 0 ? 'প্রথম জবের আগে' : 'জব কার্ড ' + bn(m.ac) + '-এর পরে') : m.pos);
const pageSize = () => { const p = data.getSettings().pageSize; return Number.isInteger(p) && p > 0 ? p : 8; };
function effAc(id, ov) { const m = metaOf(id), s = slots()[id]; const a = ov && ov.id === id ? ov.ac : (s && Number.isInteger(s.afterCard) ? s.afterCard : m.ac); return Math.min(Math.max(0, a), pageSize()); }
export function feedProblem(id, ov) { // ov = {id, en, code, ac}
  const m = metaOf(id); if (!m || !m.feed) return null;
  const L = META.filter(x => x.feed && x.pg === m.pg).map(x => { const s = slots()[x.id]; const on = ov && ov.id === x.id ? ov.en && ov.code.trim() !== '' : s && s.enabled === true && hasCode(s); return { id: x.id, on: !!on, ac: effAc(x.id, ov) }; }).filter(x => x.on).sort((a, b) => a.ac - b.ac);
  for (let i = 1; i < L.length; i++) if (L[i].ac === L[i - 1].ac) return { kind: 'err', text: L[i - 1].id + ' ও ' + L[i].id + ' একই জায়গায় পড়ছে। পরপর অ্যাড হবে, তাই সাইট একটিকে বাদ দেবে।' };
  for (let i = 2; i < L.length; i++) if (L[i].ac - L[i - 2].ac <= 3) return { kind: 'warn', text: L[i - 2].id + ', ' + L[i - 1].id + ' ও ' + L[i].id + ' খুব কাছাকাছি। ফোনের এক স্ক্রিনে ৩টির বেশি অ্যাড আসতে পারে।' };
  return null;
}
export function analyze(code) {
  const out = { len: code.length, scripts: (code.match(/<script/gi) || []).length, hosts: [], issues: [] };
  for (const m of code.matchAll(/(?:src|href)\s*=\s*["']?(https?:)?\/\/([^\/"'\s>]+)/gi)) if (!out.hosts.includes(m[2])) out.hosts.push(m[2]);
  if (code.trim() && !/<(script|iframe|ins|div|a|img)/i.test(code)) out.issues.push('কোডে script বা iframe পাওয়া যায়নি। Adsterra-র পুরো কোড পেস্ট করেছেন কি?');
  if (/\bhttp:\/\//i.test(code)) out.issues.push('http:// লিংক আছে। https:// না হলে ব্রাউজার আটকে দিতে পারে।');
  if (code.length > 20000) out.issues.push('কোড অনেক বড়।');
  return out;
}

function slotRow(m) {
  const s = slots()[m.id] || {}, on = s.enabled === true, nc = on && !hasCode(s);
  const sw = h('button', { type: 'button', class: 'sw' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': m.id + ' চালু/বন্ধ', on: { click: e => { e.stopPropagation(); toggleSlot(m, !on); } } });
  return h('div', { class: 'card row tap', role: 'button', tabindex: '0', on: { click: () => openSlot(m.id), keydown: e => { if (e.key === 'Enter') openSlot(m.id); } } },
    h('div', null, h('b', { text: m.id }), ' \u00B7 ' + (s.type || m.type), nc ? badge('কোড নেই') : null, h('div', { class: 'sm', text: m.pg + ', ' + posLabel({ ...m, ac: effAcRaw(m.id) }) })), sw);
}
function effAcRaw(id) { const s = slots()[id], m = metaOf(id); return s && Number.isInteger(s.afterCard) ? s.afterCard : m.ac; }
function toggleSlot(m, v) {
  try { data.setSlot(m.id, { enabled: v }); const p = v ? feedProblem(m.id) : null; if (p) { if (p.kind === 'err') { data.setSlot(m.id, { enabled: false }); ui.err = p.text; redraw(); return; } toast(p.text, 'warn'); } }
  catch (e) { ui.err = e.message; }
  redraw();
}
function bulk(ids, v, label) {
  if (!confirm(label + ' (' + bn(ids.length) + 'টি স্লট)। চালিয়ে যাবেন? Publish না করা পর্যন্ত সাইটে বদলাবে না।')) return;
  try { data.setSlotsEnabled(ids, v); toast('হয়েছে। সাইটে পাঠাতে Publish করুন।', 'ok'); } catch (e) { ui.err = e.message; }
  redraw();
}

export function adsScreen() {
  if (!data.hasData()) return h('div', null, h('h2', { text: 'অ্যাড' }), empty('আগে ড্যাশবোর্ড থেকে GitHub-এর ডেটা আনুন।'));
  const st = data.stats(), list = META.filter(m => m.grp === grp), ids = list.map(m => m.id);
  const known = new Set(META.map(m => m.id)), unknown = Object.keys(slots()).filter(i => !known.has(i));
  const sm = h('input', { id: 'smart', type: 'url', inputmode: 'url', placeholder: 'https://...', value: data.getAds().smartLink || '', autocomplete: 'off', 'aria-label': 'Smartlink' });
  return h('div', null, h('h2', { text: 'অ্যাড' }), ui.err ? note('err', ui.err) : null,
    h('div', { class: 'card' }, h('div', { class: 'row' }, h('b', { text: 'চালু স্লট: ' + bn(st.adsOn) + '/' + bn(META.length) }), h('span', { class: 'sm', text: 'কোড আছে এমন চালু স্লট' })),
      h('div', { class: 'g2' }, h('button', { type: 'button', class: 'btn w', text: 'সব চালু', on: { click: () => bulk(META.map(m => m.id), true, 'সব অ্যাড চালু হবে') } }), h('button', { type: 'button', class: 'btn w', text: 'সব বন্ধ', on: { click: () => bulk(META.map(m => m.id), false, 'সব অ্যাড বন্ধ হবে') } }))),
    chipRow(GROUPS, v => grp === v, v => { grp = v; redraw(); }, 'পেজ'),
    h('div', { class: 'g2' }, h('button', { type: 'button', class: 't', text: 'এই পেজের সব চালু', on: { click: () => bulk(ids, true, 'এই পেজের সব অ্যাড চালু হবে') } }), h('button', { type: 'button', class: 't', text: 'এই পেজের সব বন্ধ', on: { click: () => bulk(ids, false, 'এই পেজের সব অ্যাড বন্ধ হবে') } })),
    list.map(slotRow),
    unknown.length ? h('div', null, h('h3', { text: 'অচেনা স্লট (যেমন আছে তেমন রাখা হবে)' }), unknown.map(i => h('div', { class: 'card sm', text: i }))) : null,
    h('div', { class: 'card' }, h('b', { text: 'Smartlink' }), h('p', { class: 'sm', text: 'শুধু Check পেজের "Continue to application" বাটনে ক্লিকে খোলে। ফাঁকা থাকলে বাটনটি সাইটে দেখাবে না।' }),
      h('div', { class: 'pw' }, sm, h('button', { type: 'button', class: 'tg', text: 'সেভ', on: { click: () => {
        const u = sm.value.trim(); if (u && !isHttps(u)) { ui.err = 'Smartlink অবশ্যই https:// দিয়ে শুরু হওয়া সঠিক ঠিকানা হতে হবে।'; redraw(); return; }
        ui.err = ''; try { data.setSmart(u); toast('Smartlink সেভ হয়েছে।', 'ok'); } catch (e) { ui.err = e.message; } redraw(); } } }))),
    note('warn', 'নিজের অ্যাডে কখনো ক্লিক করবেন না। ভুয়া ক্লিকে আপনার অ্যাড অ্যাকাউন্ট ব্যান হতে পারে।'));
}

function openSlot(id) {
  const s = slots()[id] || {}, m = metaOf(id) || { type: 'banner', feed: false, ac: 0, pg: '?', pos: '', id };
  S = { id, en: s.enabled === true, type: s.type || m.type, code: typeof s.code === 'string' ? s.code : '', ac: String(s.afterCard !== undefined && Number.isInteger(s.afterCard) ? s.afterCard : m.ac) };
  SE = ''; warn = []; ui.err = ''; push(slotScreen);
}
function slotScreen() {
  const m = metaOf(S.id) || { feed: false, pg: '?', pos: '', ac: 0 };
  const code = h('textarea', { id: 'a_code', rows: 7, spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'অ্যাড কোড' }); code.value = S.code;
  const info = h('div', { class: 'card sm', id: 'a_info' });
  const showInfo = () => { const a = analyze(S.code); info.replaceChildren(h('b', { text: 'কোড বিশ্লেষণ' }), h('div', { text: 'দৈর্ঘ্য: ' + bn(a.len) + ' অক্ষর, script ট্যাগ: ' + bn(a.scripts) }), h('div', { text: a.hosts.length ? 'যে ডোমেইন থেকে লোড হবে: ' + a.hosts.join(', ') : 'কোনো বাইরের ডোমেইন পাওয়া যায়নি' }), a.issues.map(i => h('div', { class: 'warnline', text: '\u26A0 ' + i }))); };
  code.addEventListener('input', () => { S.code = code.value; showInfo(); }); showInfo();
  const typ = h('select', { id: 'a_type' }, TYPES.map(([v, t]) => h('option', { value: v, text: t, selected: S.type === v })));
  typ.addEventListener('change', () => { S.type = typ.value; redraw(); });
  const ac = h('input', { id: 'a_ac', inputmode: 'numeric', value: S.ac }); ac.addEventListener('input', () => { S.ac = ac.value; });
  const sw = h('button', { type: 'button', class: 'sw' + (S.en ? ' on' : ''), role: 'switch', 'aria-checked': String(S.en), 'aria-label': 'চালু', on: { click: () => { S.en = !S.en; redraw(); } } });
  return h('div', null, h('div', { class: 'row sub' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'ফিরে যান', on: { click: back } }, '\u2039'), h('h2', { text: 'স্লট ' + S.id })),
    h('div', { class: 'sm', text: m.pg + ' \u00B7 ' + posLabel(m) }),
    SE ? note('err', SE) : null, warn.map(w => note('warn', w)),
    h('div', { class: 'card row' }, h('b', { text: 'চালু' }), sw),
    h('div', { class: 'field' }, h('label', { for: 'a_type', text: 'ধরন' }), typ, S.type === 'sticky' ? h('div', { class: 'hint', text: 'sticky: ফোনে নিচে আটকে থাকে, বন্ধ করার বাটনসহ। শুধু মোবাইলে দেখায়।' }) : null),
    m.feed ? h('div', { class: 'field' }, h('label', { for: 'a_ac', text: 'কত নম্বর জব কার্ডের পরে (০ = প্রথমের আগে)' }), ac, h('div', { class: 'hint', text: 'পেজে ' + bn(pageSize()) + 'টি জব দেখায়, তাই এর বেশি দিলে শেষে বসবে।' })) : null,
    h('div', { class: 'field' }, h('label', { for: 'a_code', text: 'অ্যাড কোড (Adsterra থেকে পুরোটা পেস্ট করুন)' }), code), info,
    note('warn', 'নিরাপত্তার কারণে এই অ্যাপে অ্যাড চালিয়ে প্রিভিউ দেখানো হয় না, কারণ বাইরের কোড এই অ্যাপের ভেতরে চললে আপনার টোকেন ঝুঁকিতে পড়ত। আসল সাইটে Publish করে দেখুন।'),
    S.id.startsWith('J') ? note('', 'Job পেজে Apply বাটনের আশপাশ অ্যাডমুক্ত রাখা হয়েছে (সাইটের নকশায় ঠিক করা)।') : null,
    h('div', { class: 'g2' }, h('button', { type: 'button', class: 'btn w', text: 'কোড মুছুন', on: { click: () => { S.code = ''; redraw(); } } }), h('button', { type: 'button', class: 'btn p w', id: 'saveslot', text: 'সেভ', on: { click: saveSlot } })));
}
function saveSlot() {
  const m = metaOf(S.id); SE = ''; warn = [];
  if (!TYPES.some(t => t[0] === S.type)) { SE = 'ধরন বাছুন।'; return redraw(); }
  if (S.code.length > 20000) { SE = 'কোড অনেক বড় (২০ হাজার অক্ষরের বেশি)।'; return redraw(); }
  let ac;
  if (m && m.feed) { if (!/^\d{1,2}$/.test(S.ac.trim()) || +S.ac > 50) { SE = 'অবস্থান ০ থেকে ৫০-এর পূর্ণ সংখ্যা হতে হবে।'; return redraw(); } ac = +S.ac; }
  const p = feedProblem(S.id, { id: S.id, en: S.en, code: S.code, ac: ac === undefined ? 0 : ac });
  if (p && p.kind === 'err') { SE = p.text; return redraw(); }
  if (S.en && !S.code.trim()) warn.push('স্লট চালু কিন্তু কোড নেই। সাইটে এটি জায়গা নেবে না।');
  const patch = { enabled: S.en, type: S.type, code: S.code }; if (m && m.feed) patch.afterCard = ac;
  try { data.setSlot(S.id, patch); } catch (e) { SE = e.message; return redraw(); }
  if (p) toast(p.text, 'warn');
  const w = warn; S = null; back(); toast(w.length ? w[0] : 'স্লট সেভ হয়েছে। সাইটে পাঠাতে Publish করুন।', w.length ? 'warn' : 'ok');
}
