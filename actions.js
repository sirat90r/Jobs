import { toast, bn } from './util.js?v=b1';
import * as data from './data.js?v=b1';
import { GhError } from './github.js?v=b1';
import { redraw, ui } from './nav.js?v=b1';
export const V = 'b1';
export const errText = e => e instanceof GhError ? e.message : 'অপ্রত্যাশিত সমস্যা: ' + (e && e.message || e);
// GitHub থেকে তিন ফাইল আবার আনা (স্থানীয় বদল থাকলে আগে জিজ্ঞেস করে)
export async function pullAction() {
  if (ui.busy) return;
  if (!navigator.onLine) { ui.err = 'ইন্টারনেট নেই। সংযোগ এলে আবার চেষ্টা করুন।'; redraw(); return; }
  if (data.hasData() && data.dirtyCount() > 0 && !confirm('ফোনে ' + bn(data.dirtyCount()) + 'টি অসংরক্ষিত পরিবর্তন আছে। আবার আনলে সেগুলো মুছে যাবে। চালিয়ে যাবেন?')) return;
  ui.busy = true; ui.err = ''; redraw();
  try { await data.pull(); toast('GitHub থেকে ডেটা আনা হয়েছে।', 'ok'); }
  catch (e) { ui.err = errText(e); }
  ui.busy = false; redraw();
}
