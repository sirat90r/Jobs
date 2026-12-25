export const V = 'b1';
// অ্যাপের ছোট সেটিংস। এখানে কোনো গোপন তথ্য নেই (টোকেন আলাদা ভল্টে)।
const PREFS = 'jn.prefs.v1', GH = 'jn.gh.v1';
export const AUTOLOCK_OPTIONS = [[0, 'সাথে সাথে'], [1, '১ মিনিট পরে'], [5, '৫ মিনিট পরে'], [15, '১৫ মিনিট পরে']];
const read = (k, d) => { try { return Object.assign({}, d, JSON.parse(localStorage.getItem(k)) || {}); } catch (e) { return Object.assign({}, d); } };

export const getPrefs = () => read(PREFS, { autolock: 5 });
export function setPrefs(p) {
  const next = Object.assign(getPrefs(), p);
  if (!AUTOLOCK_OPTIONS.some(o => o[0] === next.autolock)) next.autolock = 5;
  localStorage.setItem(PREFS, JSON.stringify(next));
}

export const getGh = () => read(GH, { user: 'sirat90r', repo: 'Jobs', branch: 'main', folder: '' });
export function checkGh(c) {
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(c.user)) return 'ইউজারনেম ঠিক নেই (শুধু ইংরেজি অক্ষর, সংখ্যা ও -)।';
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(c.repo)) return 'রিপোজিটরির নাম ঠিক নেই।';
  if (!/^[A-Za-z0-9_./-]{1,100}$/.test(c.branch) || c.branch.includes('..')) return 'ব্রাঞ্চের নাম ঠিক নেই।';
  if (c.folder && (!/^[A-Za-z0-9_./-]+$/.test(c.folder) || c.folder.includes('..'))) return 'ডেটা ফোল্ডারের নাম ঠিক নেই।';
  return '';
}
export function setGh(c) {
  const clean = { user: c.user.trim(), repo: c.repo.trim(), branch: c.branch.trim(), folder: c.folder.trim().replace(/^\/+|\/+$/g, '') };
  const e = checkGh(clean); if (e) throw new Error(e);
  localStorage.setItem(GH, JSON.stringify(clean));
  return clean;
}
