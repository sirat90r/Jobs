import { $, toast } from './util.js?v=b1';
import * as U from './util.js?v=b1';
import * as sec from './security.js?v=b1';
import * as store from './store.js?v=b1';
import * as gh from './github.js?v=b1';
import * as data from './data.js?v=b1';
import * as lock from './lock.js?v=b1';
import * as shell from './shell.js?v=b1';
import * as nav from './nav.js?v=b1';
import * as validation from './validation.js?v=b1';
import * as zip from './zip.js?v=b1';
import * as actions from './actions.js?v=b1';
import * as jobs from './jobs.js?v=b1';
import * as ads from './ads.js?v=b1';
import * as settings from './settings.js?v=b1';
import * as backup from './backup.js?v=b1';
import * as publish from './publish.js?v=b1';
const BUILD = 'b1';
window.__jnBoot = true;
const root = $('#app');

if ([U, sec, store, gh, data, lock, shell, nav, validation, zip, actions, jobs, ads, settings, backup, publish].some(m => m.V !== BUILD) || document.body.dataset.build !== BUILD) {
  root.textContent = 'কিছু ফাইল পুরোনো সংস্করণের। সব ফাইল আবার আপলোড করে Private ট্যাবে খুলুন।';
  root.className = 'bootfail';
} else start();

function start() {
  let unlocked = false, hiddenAt = 0;
  function showLock() {
    unlocked = false; sec.lockSession();
    if (!sec.cryptoOk()) { root.textContent = 'এই ব্রাউজারে নিরাপদ এনক্রিপশন চালু নেই। অ্যাপ চালানো যাবে না (https লিংকে খুলুন)।'; return; }
    const st = sec.setupState();
    if (st === 'corrupt') return lock.renderReset(root, { corrupt: true, onBack: showLock, onDone: showLock });
    if (st === 'no') return lock.renderSetup(root, () => { toast('সেটআপ সম্পূর্ণ। এখন পাসওয়ার্ড দিয়ে খুলুন।', 'ok'); showLock(); });
    lock.renderLock(root, {
      onUnlock: () => { unlocked = true; shell.renderShell(root); },
      onRecover: () => lock.renderRecovery(root, { onBack: showLock, onDone: () => { toast('নতুন পাসওয়ার্ড সেট হয়েছে।', 'ok'); showLock(); } }),
      onReset: () => lock.renderReset(root, { onBack: showLock, onDone: () => { toast('অ্যাপ রিসেট হয়েছে।', 'ok'); showLock(); } })
    });
  }
  shell.setLockHook(showLock);

  // ট্যাব ব্যাকগ্রাউন্ডে গেলে স্ক্রিন ঢাকা, নির্ধারিত সময় পর অটো-লক
  const cover = on => { $('#cover').hidden = !on; };
  const toBackground = () => { if (!unlocked) return; hiddenAt = Date.now(); cover(true); };
  const toForeground = () => {
    if (unlocked && hiddenAt && Date.now() - hiddenAt >= store.getPrefs().autolock * 60000) showLock();
    cover(false);
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? toBackground() : toForeground()));
  window.addEventListener('popstate', () => { if (unlocked) shell.goBack(); });
  const net = () => { if (unlocked) shell.draw(); };
  window.addEventListener('online', net); window.addEventListener('offline', net);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  showLock();
}
