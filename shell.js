import { h, icon, toast, bn, fmtTime, note } from './util.js?v=b1';
import * as sec from './security.js?v=b1';
import { AUTOLOCK_OPTIONS, getPrefs, setPrefs, getGh, setGh } from './store.js?v=b1';
import * as data from './data.js?v=b1';
import { getRepo, getFile, GhError } from './github.js?v=b1';
import { state, ui, push, go, back, goBack, canGoBack, setRenderer, redraw, resetNav } from './nav.js?v=b1';
import { jobsScreen } from './jobs.js?v=b1';
import { adsScreen } from './ads.js?v=b1';
import { settingsFormScreen, openSettingsForm } from './settings.js?v=b1';
import { backupScreen } from './backup.js?v=b1';
import { publishScreen } from './publish.js?v=b1';
import { pullAction, errText } from './actions.js?v=b1';
export const V = 'b1';
export const APP_VERSION = '2.0';
export { goBack, canGoBack };

const TABS = [['dash', 'ড্যাশবোর্ড'], ['jobs', 'জব'], ['ads', 'অ্যাড'], ['set', 'সেটিংস'], ['bak', 'ব্যাকআপ']];
const hooks = { lock: () => {} };
let main, nav;
export function setLockHook(fn) { hooks.lock = fn; }

export function renderShell(root) {
  resetNav();
  main = h('main', { class: 'scr', id: 'main' });
  nav = h('nav', { class: 'nav', 'aria-label': 'প্রধান মেনু' }, TABS.map(([k, t]) =>
    h('button', { type: 'button', 'data-tab': k, on: { click: () => go(k) } }, icon(k, 22), h('span', { text: t }))));
  root.replaceChildren(main, nav);
  setRenderer(draw); draw();
}
export function draw() {
  if (!main) return;
  const n = data.hasData() ? data.dirtyCount() : 0;
  nav.querySelectorAll('button').forEach(b => {
    b.setAttribute('aria-current', String(b.dataset.tab === state.tab && !state.stack.length));
    if (b.dataset.tab === 'dash') b.querySelector('span').textContent = 'ড্যাশবোর্ড' + (n ? ' (' + bn(n) + ')' : '');
  });
  main.replaceChildren(navigator.onLine ? null : note('warn', 'আপনি অফলাইন। জব ও সেটিংস এডিট করা যাবে, কিন্তু GitHub থেকে আনা ও Publish ইন্টারনেট ছাড়া হবে না।'),
    state.stack.length ? state.stack[state.stack.length - 1]() : screens[state.tab]());
  window.scrollTo(0, 0);
}

function dashScreen() {
  const s = data.stats(), hasToken = sec.vaultHas('token'), n = s ? data.dirtyCount() : 0, wc = data.getWC();
  const warns = (wc ? wc.warn : []).map(w => note('warn', w));
  if (s && !data.sameRepo()) warns.push(note('warn', 'এই ডেটা অন্য রিপোজিটরি বা ব্রাঞ্চ থেকে আনা। সেটিংস বদলেছেন, তাই আবার আনুন।'));
  const m = (v, t, hot) => h('div', { class: 'm' + (hot ? ' hot' : '') }, h('b', { text: bn(v) }), h('span', { text: t }));
  return h('div', null, h('h2', { text: 'ড্যাশবোর্ড' }), ui.err ? note('err', ui.err) : null, warns,
    s ? h('div', null,
      h('div', { class: 'g3 mg' }, m(s.total, 'মোট জব'), m(s.published, 'Published'), m(s.draft, 'Draft'), m(s.expired, 'মেয়াদ শেষ'), m(s.adsOn + '/' + s.adsAll, 'চালু অ্যাড'), m(n, 'অসংরক্ষিত', n > 0)),
      s.samples ? note('warn', 'সাইটে ' + bn(s.samples) + 'টি নমুনা (Sample) জব আছে। লাইভে আসল জব বসানোর আগে "জব" ট্যাব থেকে এগুলো মুছুন।') : null,
      h('button', { type: 'button', class: 'btn g w big', text: n ? 'Publish করুন (' + bn(n) + 'টি পরিবর্তন)' : 'Publish', on: { click: () => push(publishScreen) } }),
      h('p', { class: 'sm center', text: 'আনা হয়েছে: ' + fmtTime(wc.at) + (wc.publishedAt ? ' \u00B7 সর্বশেষ Publish: ' + fmtTime(wc.publishedAt) : '') }))
      : h('div', { class: 'card' }, h('b', { text: 'ডেটা আনা হয়নি' }), h('p', { class: 'sm', text: hasToken ? 'GitHub থেকে আপনার ওয়েবসাইটের জব, অ্যাড ও সেটিংস আনুন।' : 'আগে সেটিংসে গিয়ে GitHub টোকেন দিন।' })),
    hasToken ? h('button', { type: 'button', class: 'btn' + (s ? '' : ' p') + ' w', disabled: ui.busy, on: { click: pullAction }, text: ui.busy ? 'আনা হচ্ছে...' : (s ? 'GitHub থেকে আবার আনুন' : 'GitHub থেকে ডেটা আনুন') })
      : h('button', { type: 'button', class: 'btn p w', text: 'GitHub সংযোগ সেট করুন', on: { click: () => { go('set'); push(ghScreen); } } }));
}

const subHead = title => h('div', { class: 'row sub' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'ফিরে যান', on: { click: back } }, icon('back', 24)), h('h2', { text: title }));

function ghScreen() {
  const c = getGh(), has = sec.vaultHas('token');
  const f = (id, label, val, ph) => ({ id, w: h('div', { class: 'field' }, h('label', { for: id, text: label }), h('input', { id, value: val, placeholder: ph || '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' })) });
  const fu = f('gu', 'ইউজারনেম', c.user), fr = f('gr', 'রিপোজিটরি (ওয়েবসাইটের)', c.repo), fb = f('gb', 'ব্রাঞ্চ', c.branch), ff = f('gf', 'ডেটা ফোল্ডার (ফাঁকা = সরাসরি রুটে)', c.folder, '(রুট)');
  const val = id => document.getElementById(id).value;
  const saveCfg = () => setGh({ user: val('gu'), repo: val('gr'), branch: val('gb'), folder: val('gf') });
  const errBox = h('div', { class: 'note err', role: 'alert', hidden: true });
  const fail = m => { errBox.textContent = m; errBox.hidden = false; };
  const saveBtn = h('button', { type: 'button', class: 'btn w', text: 'GitHub সেটিংস সেভ', on: { click: () => { errBox.hidden = true; try { saveCfg(); toast('GitHub সেটিংস সেভ হয়েছে।', 'ok'); } catch (e) { fail(e.message); } } } });
  let tokenBlock;
  if (has) {
    tokenBlock = h('div', null, note('ok', 'টোকেন সংরক্ষিত আছে (পাসওয়ার্ড দিয়ে এনক্রিপ্ট করা)।'),
      h('button', { type: 'button', class: 'btn w', text: 'টোকেন সরান', on: { click: () => { if (confirm('টোকেন সরাবেন? Publish করতে আবার দিতে হবে।')) { sec.vaultDel('token'); toast('টোকেন সরানো হয়েছে।'); redraw(); } } } }));
  } else {
    const ti = h('input', { id: 'tk', type: 'password', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'টোকেন পেস্ট করুন' });
    tokenBlock = h('div', null, h('div', { class: 'field' }, h('label', { for: 'tk', text: 'GitHub টোকেন' }), ti),
      h('button', { type: 'button', class: 'btn p w', text: 'টোকেন সেভ', on: { click: async () => {
        errBox.hidden = true; const t = ti.value.trim();
        if (!/^[A-Za-z0-9_\-]{20,}$/.test(t)) return fail('টোকেন ঠিক মনে হচ্ছে না। পুরো কোডটি স্পেস ছাড়া পেস্ট করুন।');
        try { await sec.vaultPut('token', t); ti.value = ''; toast('টোকেন নিরাপদে রাখা হয়েছে।', 'ok'); redraw(); } catch (e) { fail('টোকেন সেভ হয়নি: ' + e.message); }
      } } }));
  }
  const testBtn = h('button', { type: 'button', class: 'btn p w', disabled: ui.busy, text: ui.busy ? 'পরীক্ষা হচ্ছে...' : 'সংযোগ পরীক্ষা করুন', on: { click: testConn } });
  async function testConn() {
    if (ui.busy) return;
    errBox.hidden = true;
    try { saveCfg(); } catch (e) { return fail(e.message); }
    ui.busy = true; ui.test = null; redraw();
    const lines = [];
    try {
      const token = await sec.vaultGet('token'); if (!token) throw new GhError('notoken');
      const cfg = getGh(), r = await getRepo(token, cfg);
      lines.push('রিপোজিটরি পাওয়া গেছে (' + (r.private ? 'প্রাইভেট' : 'পাবলিক') + ')');
      for (const [k, name] of Object.entries(data.FILES)) {
        const fl = await getFile(token, cfg, name), o = data.parseFile(name, fl.text);
        lines.push(name + ': ' + (k === 'jobs' ? bn(o.jobs.length) + 'টি জব' : k === 'ads' ? bn(Object.keys(o.slots).length) + 'টি স্লট' : 'ঠিক আছে'));
      }
      lines.push('লেখার অনুমতি Publish-এর সময় যাচাই হবে।');
      ui.test = { ok: true, lines };
    } catch (e) { ui.test = { ok: false, lines: lines.concat(errText(e)) }; }
    ui.busy = false; redraw();
  }
  const guide = h('details', { class: 'card' }, h('summary', { text: 'টোকেন কীভাবে বানাবেন' }),
    h('ol', { class: 'steps' }, [
      'GitHub-এ লগইন করে ওপরের ডানে ছবিতে চেপে Settings-এ যান।', 'একদম নিচে Developer settings চাপুন।',
      'Personal access tokens, তারপর Fine-grained tokens, তারপর Generate new token।', 'নাম দিন: JobNest Admin। মেয়াদ: ৯০ দিন।',
      'Repository access: Only select repositories, তারপর আপনার ওয়েবসাইটের রিপোটি (Jobs) বাছুন।', 'Permissions, Repository permissions, Contents: Read and write।',
      'Generate token চাপুন। কোডটি শুধু একবার দেখা যায়, কপি করে এখানে বসান। কারও সাথে শেয়ার করবেন না।'].map(t => h('li', { text: t }))));
  return h('div', null, subHead('GitHub সংযোগ'),
    h('div', { class: 'card' }, fu.w, fr.w, fb.w, ff.w, saveBtn), h('div', { class: 'card' }, h('b', { text: 'টোকেন' }), tokenBlock), errBox, guide, testBtn,
    ui.test ? note(ui.test.ok ? 'ok' : 'err', ui.test.ok ? 'সংযোগ সফল' : 'সংযোগে সমস্যা আছে') : null,
    ui.test ? h('div', { class: 'card' }, ui.test.lines.map(l => h('div', { class: 'tl', text: l }))) : null);
}

function securityScreen() {
  const sel = h('select', { id: 'al', 'aria-label': 'অটো-লক' }, AUTOLOCK_OPTIONS.map(([v, t]) => h('option', { value: v, text: t, selected: getPrefs().autolock === v })));
  sel.addEventListener('change', () => { setPrefs({ autolock: +sel.value }); toast('অটো-লক সময় সেভ হয়েছে।', 'ok'); });
  const mk = (label, id) => { const i = h('input', { type: 'password', id, autocomplete: 'off', autocapitalize: 'off' }); return { i, w: h('div', { class: 'field' }, h('label', { for: id, text: label }), i) }; };
  const o = mk('পুরোনো Primary Password', 'op'), n1 = mk('নতুন Primary Password', 'np1'), n2 = mk('নতুন Primary Password আবার', 'np2');
  const err = h('div', { class: 'note err', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'btn p w', text: 'পাসওয়ার্ড বদলান' });
  const form = h('form', { novalidate: true }, o.w, n1.w, n2.w, err, btn);
  form.addEventListener('submit', async e => {
    e.preventDefault(); err.hidden = true;
    const fail = m => { err.textContent = m; err.hidden = false; };
    if (n1.i.value !== n2.i.value) return fail('নতুন পাসওয়ার্ড দুবার একই হয়নি।');
    btn.disabled = true;
    const r = await sec.changePrimary(o.i.value, n1.i.value);
    btn.disabled = false;
    if (r.ok) { o.i.value = n1.i.value = n2.i.value = ''; toast('পাসওয়ার্ড বদলেছে। টোকেন আগের মতোই আছে।', 'ok'); }
    else fail(r.wait > 0 ? 'অনেকবার ভুল হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন।' : (r.error || 'বদলায়নি।'));
  });
  return h('div', null, subHead('পাসওয়ার্ড ও অটো-লক'),
    h('div', { class: 'card' }, h('label', { for: 'al', text: 'পেজ ব্যাকগ্রাউন্ডে গেলে লক হবে' }), sel),
    h('div', { class: 'card' }, h('b', { text: 'Primary Password বদলান' }), form),
    h('button', { type: 'button', class: 'btn w', text: 'এখনই লক করুন', on: { click: () => hooks.lock() } }),
    h('div', { class: 'note', text: 'পাসওয়ার্ড অ্যাপের স্ক্রিন বাঁচায় এবং টোকেনে তালা দেয়। ওয়েবসাইটের আসল সুরক্ষা হলো GitHub টোকেন, তাই সেটি কারও সাথে শেয়ার করবেন না।' }),
    h('div', { class: 'note warn', text: 'সীমাবদ্ধতা: ব্রাউজারে রাখা টোকেন ফোনের নিজস্ব সুরক্ষিত ভল্টের মতো শক্ত নয়। ব্রাউজারের ডেটা মুছলে টোকেন ও ফোনের ব্যাকআপ চলে যাবে, GitHub-এর ডেটা নিরাপদ থাকবে। আরও কঠোর সুরক্ষা চাইলে সার্ভারসহ আলাদা ব্যবস্থা লাগবে।' }));
}

const screens = {
  dash: dashScreen, jobs: jobsScreen, ads: adsScreen, bak: backupScreen,
  set: () => {
    const c = getGh(), has = sec.vaultHas('token');
    return h('div', null, h('h2', { text: 'সেটিংস' }), ui.err ? note('err', ui.err) : null,
      h('button', { type: 'button', class: 'card row tap', on: { click: () => push(ghScreen) } }, h('span', null, h('b', { text: 'GitHub সংযোগ' }), h('br'), h('span', { class: 'sm', text: c.user + '/' + c.repo + ' \u00B7 ' + (has ? 'টোকেন আছে' : 'টোকেন নেই') })), icon('chev', 20)),
      h('button', { type: 'button', class: 'card row tap', on: { click: () => { if (!data.hasData()) { ui.err = 'আগে ড্যাশবোর্ড থেকে GitHub-এর ডেটা আনুন।'; redraw(); return; } openSettingsForm(); push(settingsFormScreen); } } }, h('span', null, h('b', { text: 'ওয়েবসাইট সেটিংস' }), h('br'), h('span', { class: 'sm', text: 'Tagline, ইন্ট্রো, ইমেইল, মেনু, প্রতি পেজে জব' })), icon('chev', 20)),
      h('button', { type: 'button', class: 'card row tap', on: { click: () => push(securityScreen) } }, h('span', { text: 'পাসওয়ার্ড ও অটো-লক' }), icon('chev', 20)),
      h('p', { class: 'sm center', text: 'সংস্করণ ' + APP_VERSION }));
  }
};
