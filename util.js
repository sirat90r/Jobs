export const V = 'b1';
// ছোট সাহায্যকারী ফাংশন। সব UI নিরাপদ DOM দিয়ে বানানো হয় (কখনো innerHTML নয়)।
export const $ = (s, r = document) => r.querySelector(s);

export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'on') { for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn); }
      else e.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}

const SVG = 'http://www.w3.org/2000/svg';
const ICONS = {
  dash: [['p', 'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z']],
  jobs: [['p', 'M3 7h18v13H3z M9 7V4h6v3 M3 13h18']],
  ads: [['p', 'M3 11v3l12 5V6L3 11z M15 9a4 4 0 0 1 0 6 M6 14l1 5h3l-1-4']],
  set: [['p', 'M4 6h9 M17 6h3 M4 12h3 M11 12h9 M4 18h11 M19 18h1'], ['c', 15, 6, 2], ['c', 9, 12, 2], ['c', 17, 18, 2]],
  bak: [['p', 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6']],
  lock: [['p', 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3']],
  chev: [['p', 'M9 6l6 6-6 6']],
  back: [['p', 'M15 6l-6 6 6 6']]
};
export function icon(name, size = 24) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  for (const part of ICONS[name] || []) {
    if (part[0] === 'p') { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', part[1]); s.append(p); }
    else { const c = document.createElementNS(SVG, 'circle'); c.setAttribute('cx', part[1]); c.setAttribute('cy', part[2]); c.setAttribute('r', part[3]); s.append(c); }
  }
  return s;
}

let toastTimer;
export function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg; t.className = 'show ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, 4500);
}

export function bn(n) { return String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]); }
export function fmtWait(sec) {
  if (sec >= 60) { const m = Math.floor(sec / 60), s = sec % 60; return bn(m) + ' মিনিট' + (s ? ' ' + bn(s) + ' সেকেন্ড' : ''); }
  return bn(sec) + ' সেকেন্ড';
}
export function fmtTime(ts) {
  try { return new Date(ts).toLocaleString('bn-BD', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); }
  catch (e) { return new Date(ts).toLocaleString(); }
}

// ---- ফর্ম ও তালিকার ছোট উপাদান ----
export const badge = (text, kind = 'nc') => h('span', { class: 'bd ' + kind, text });
export const note = (kind, text) => h('div', { class: 'note ' + kind, role: kind === 'err' ? 'alert' : null, text });
export const empty = text => h('div', { class: 'card sm center', text });
export function fld(id, label, control, hint) {
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), control, hint ? h('div', { class: 'hint', text: hint }) : null);
}
export function chipRow(items, isOn, onPick, label) {
  return h('div', { class: 'chips', role: 'group', 'aria-label': label || null }, items.map(([v, t]) =>
    h('button', { type: 'button', class: 'chip' + (isOn(v) ? ' on' : ''), 'aria-pressed': String(isOn(v)), on: { click: () => onPick(v) }, text: t })));
}
export function downloadBlob(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
