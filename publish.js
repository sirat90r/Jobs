import { h, toast, bn, note, empty, badge } from './util.js?v=b1';
import * as sec from './security.js?v=b1';
import * as data from './data.js?v=b1';
import { getGh } from './store.js?v=b1';
import { getFile, putFile, GhError } from './github.js?v=b1';
import { redraw, ui, back } from './nav.js?v=b1';
import * as backup from './backup.js?v=b1';
import { errText } from './actions.js?v=b1';
export const V = 'b1';
// Publish: যাচাই, দ্বন্দ্ব চেনা, GitHub-এ লেখা, আবার পড়ে মেলানো। GitHub নিশ্চিত না করলে "সফল" বলা হয় না।
const pub = { running: false, steps: [], report: null };
const norm = t => JSON.stringify(JSON.parse(t));

function validateAll() {
  const errs = [];
  for (const k of data.changedFiles()) { try { data.parseFile(data.FILES[k], data.serialize(k)); } catch (e) { errs.push(e.message); } }
  return errs;
}

async function run(force = {}, only = null) {
  if (pub.running) return;
  if (!navigator.onLine) { ui.err = 'ইন্টারনেট নেই। সংযোগ এলে আবার চেষ্টা করুন। আপনার পরিবর্তন ফোনে নিরাপদ আছে।'; redraw(); return; }
  const errs = validateAll(); if (errs.length) { ui.err = errs.join(' | '); redraw(); return; }
  const keys = data.changedFiles().filter(k => !only || only.includes(k));
  if (!keys.length) return;
  pub.running = true; pub.steps = []; pub.report = []; ui.err = ''; redraw();
  const step = t => { pub.steps.push(t); redraw(); };
  try {
    const token = await sec.vaultGet('token'); if (!token) throw new GhError('notoken');
    const cfg = getGh();
    step('স্বয়ংক্রিয় ব্যাকআপ রাখা হচ্ছে...'); backup.create('Publish-এর আগে');
    for (const k of keys) {
      const name = data.FILES[k];
      try {
        step(name + ': GitHub-এর সর্বশেষ অবস্থা দেখা হচ্ছে...');
        const remote = await getFile(token, cfg, name);
        let same = false; try { same = norm(remote.text) === data.origNorm(k); } catch (e) { same = false; }
        if (!same && !force[k]) { pub.report.push({ k, name, status: 'conflict', msg: 'GitHub-এ ফাইলটি আপনার আনার পর অন্য জায়গা থেকে বদলে গেছে। কিছু লেখা হয়নি।' }); continue; }
        if (k === 'jobs') data.stampUpdated();
        const text = data.serialize(k);
        step(name + ': পাঠানো হচ্ছে...');
        const res = await putFile(token, cfg, name, text, remote.sha, 'Update ' + name + ' from JobNest Control Center');
        step(name + ': GitHub থেকে আবার পড়ে মেলানো হচ্ছে...');
        let note2 = '';
        try { const v = await getFile(token, cfg, name); if (v.text !== text) note2 = 'GitHub গ্রহণ করেছে, কিন্তু আবার পড়ায় লেখা হুবহু মেলেনি। সাইট দেখে নিন।'; }
        catch (e) { note2 = 'GitHub গ্রহণ করেছে; আবার পড়ে মেলানো যায়নি (' + errText(e) + ')'; }
        data.markPublished(k, text, res.sha);
        pub.report.push({ k, name, status: 'ok', msg: note2 || 'GitHub নিশ্চিত করেছে এবং যাচাই হয়েছে।' });
      } catch (e) {
        pub.report.push({ k, name, status: e instanceof GhError && e.kind === 'conflict' ? 'conflict' : 'fail', msg: e instanceof GhError && e.kind === 'conflict' ? 'ফাইলটি GitHub-এ বদলে গেছে। কিছু লেখা হয়নি।' : errText(e) });
        if (e instanceof GhError && (e.kind === 'auth' || e.kind === 'network' || e.kind === 'rate')) break; // বাকিগুলো একই কারণে ব্যর্থ হবে
      }
    }
  } catch (e) { pub.report.push({ k: '-', name: '', status: 'fail', msg: errText(e) }); }
  pub.running = false; pub.steps = []; redraw();
}

async function useRemote(k) {
  if (!confirm(data.FILES[k] + '-এ আপনার সব অপ্রকাশিত বদল মুছে GitHub-এর সর্বশেষটা আনা হবে। চালিয়ে যাবেন?')) return;
  try { backup.create('GitHub থেকে আনার আগে'); await data.pullFile(k); pub.report = (pub.report || []).filter(r => r.k !== k); toast('GitHub-এর সর্বশেষ ' + data.FILES[k] + ' আনা হয়েছে।', 'ok'); }
  catch (e) { ui.err = errText(e); }
  redraw();
}
function forceMine(k) {
  if (!confirm('সাবধান: GitHub-এ ' + data.FILES[k] + ' অন্য কেউ বদলেছে। আপনার কপি দিয়ে তা প্রতিস্থাপন করলে সেই বদল হারিয়ে যাবে। নিশ্চিত?')) return;
  run({ [k]: true }, [k]);
}

export function publishScreen() {
  const sub = h('div', { class: 'row sub' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'ফিরে যান', on: { click: back } }, '\u2039'), h('h2', { text: 'ওয়েবসাইটে Publish' }));
  if (!data.hasData()) return h('div', null, sub, empty('আগে ড্যাশবোর্ড থেকে GitHub-এর ডেটা আনুন।'));
  const files = data.changedFiles(), diffs = data.pendingDiffs(), errs = files.length ? validateAll() : [];
  const cfg = getGh(), live = 'https://' + cfg.user + '.github.io/' + cfg.repo + '/';
  const rep = pub.report || [];
  const allOk = rep.length && rep.every(r => r.status === 'ok') && !files.length;
  const canGo = files.length && !errs.length && !pub.running && navigator.onLine && sec.vaultHas('token');
  return h('div', null, sub, ui.err ? note('err', ui.err) : null,
    !navigator.onLine ? note('warn', 'আপনি অফলাইন। Publish করতে ইন্টারনেট লাগবে।') : null,
    !sec.vaultHas('token') ? note('warn', 'GitHub টোকেন নেই। সেটিংসে গিয়ে টোকেন দিন।') : null,
    !data.sameRepo() ? note('err', 'এই ডেটা অন্য রিপোজিটরি বা ব্রাঞ্চ থেকে আনা। Publish-এর আগে ডেটা আবার আনুন।') : null,
    errs.map(e => note('err', 'যাচাইয়ে সমস্যা: ' + e)),
    files.length ? h('div', null, h('h3', { text: 'যে ফাইলগুলো যাবে' }), files.map(k => h('div', { class: 'card' }, h('b', { text: data.FILES[k] }), h('ul', { class: 'dl' }, diffs[k].slice(0, 30).map(l => h('li', { class: 't' + (l.t === '+' ? 'p' : l.t === '-' ? 'm' : 'c'), text: l.text })), diffs[k].length > 30 ? h('li', { class: 'sm', text: 'আরও ' + bn(diffs[k].length - 30) + 'টি...' }) : null))))
      : (allOk ? null : empty('প্রকাশ করার মতো কোনো অসংরক্ষিত পরিবর্তন নেই।')),
    files.length ? h('button', { type: 'button', class: 'btn g w big', disabled: !canGo, text: pub.running ? 'পাঠানো হচ্ছে...' : 'GitHub-এ Publish করুন', on: { click: () => run() } }) : null,
    pub.running ? h('div', { class: 'card' }, pub.steps.map((s, i) => h('div', { class: 'tl' + (i === pub.steps.length - 1 ? ' cur' : ''), text: s }))) : null,
    rep.length ? h('div', null, h('h3', { text: 'ফলাফল' }), rep.map(r => h('div', { class: 'card' },
      h('div', { class: 'row' }, h('b', { text: r.name || 'সংযোগ' }), badge(r.status === 'ok' ? 'সফল' : r.status === 'conflict' ? 'দ্বন্দ্ব' : 'ব্যর্থ', r.status === 'ok' ? 'pub' : 'dr')),
      h('p', { class: 'sm', text: r.msg }),
      r.status === 'conflict' ? h('div', null, h('button', { type: 'button', class: 'btn w', text: 'GitHub-এরটা আনুন (আমার বদল বাদ)', on: { click: () => useRemote(r.k) } }), h('button', { type: 'button', class: 'btn danger w', text: 'আমারটা দিয়ে প্রতিস্থাপন (ঝুঁকিপূর্ণ)', on: { click: () => forceMine(r.k) } })) : null,
      r.status === 'fail' && files.length ? h('button', { type: 'button', class: 'btn w', disabled: pub.running, text: 'আবার চেষ্টা করুন', on: { click: () => run() } }) : null))) : null,
    allOk ? h('div', null, note('ok', 'সব ফাইল সফলভাবে GitHub-এ গেছে। GitHub Pages সাধারণত ১–২ মিনিটে সাইট আপডেট করে।'), h('a', { class: 'btn p w', href: live, target: '_blank', rel: 'noopener noreferrer', text: 'লাইভ সাইট খুলে দেখুন' })) : null);
}
