export const V = 'b1';
// GitHub-এর সাথে যোগাযোগ। অ্যাপে GitHub-সংক্রান্ত সব কোড শুধু এই ফাইলে।
const API = 'https://api.github.com';

const MSG = {
  network: 'ইন্টারনেট নেই, অথবা GitHub-এ পৌঁছানো যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।',
  auth: 'টোকেন ভুল বা মেয়াদ শেষ। GitHub থেকে নতুন টোকেন বানিয়ে সেটিংসে দিন।',
  perm: 'টোকেনের অনুমতি নেই। টোকেনে এই রিপোজিটরি বাছা আছে কি না এবং Contents: Read and write দেওয়া আছে কি না দেখুন।',
  rate: 'GitHub-এ অনুরোধের সীমা শেষ। কিছুক্ষণ পরে চেষ্টা করুন।',
  notfound: 'রিপোজিটরি বা ফাইল পাওয়া যায়নি। ইউজারনেম, রিপোজিটরি, ব্রাঞ্চ ও ডেটা ফোল্ডার মিলিয়ে দেখুন। প্রাইভেট রিপো হলে টোকেনে সেটি বাছতে হবে।',
  conflict: 'ফাইলটি GitHub-এ অন্য জায়গা থেকে বদলে গেছে। আবার লোড করে দেখুন।',
  invalid: 'GitHub অনুরোধটি নেয়নি।',
  server: 'GitHub-এ সাময়িক সমস্যা। একটু পরে আবার চেষ্টা করুন।',
  format: 'ফাইলের গঠন ঠিক নেই।',
  notoken: 'GitHub টোকেন দেওয়া নেই। সেটিংস থেকে টোকেন দিন।'
};
export class GhError extends Error {
  constructor(kind, extra) { super(MSG[kind] + (extra ? ' (' + extra + ')' : '')); this.kind = kind; }
}

const seg = p => p.split('/').map(encodeURIComponent).join('/');
const path = (cfg, name) => (cfg.folder ? cfg.folder + '/' : '') + name;
const repoUrl = cfg => API + '/repos/' + encodeURIComponent(cfg.user) + '/' + encodeURIComponent(cfg.repo);

async function call(token, method, url, body) {
  let res;
  try {
    res = await fetch(url, {
      method, cache: 'no-store',
      headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (e) { throw new GhError('network'); }
  if (res.ok) return res.json();
  let msg = ''; try { msg = (await res.json()).message || ''; } catch (e) { /* ফাঁকা */ }
  const s = res.status;
  if (s === 401) throw new GhError('auth');
  if (s === 403) throw new GhError(res.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(msg) ? 'rate' : 'perm');
  if (s === 404) throw new GhError('notfound');
  if (s === 409) throw new GhError('conflict');
  if (s === 422) throw new GhError(/sha|does not match/i.test(msg) ? 'conflict' : 'invalid', msg);
  throw new GhError(s >= 500 ? 'server' : 'invalid', msg || s);
}

const utf8 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const toB64 = text => { const u = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };

export const getRepo = (token, cfg) => call(token, 'GET', repoUrl(cfg));

export async function getFile(token, cfg, name) {
  const j = await call(token, 'GET', repoUrl(cfg) + '/contents/' + seg(path(cfg, name)) + '?ref=' + encodeURIComponent(cfg.branch));
  if (Array.isArray(j) || j.type !== 'file') throw new GhError('format', name);
  if (j.encoding !== 'base64' || typeof j.content !== 'string') throw new GhError('format', name + ': ফাইল অনেক বড়');
  return { sha: j.sha, text: utf8(j.content) };
}

export async function putFile(token, cfg, name, text, sha, message) {
  const j = await call(token, 'PUT', repoUrl(cfg) + '/contents/' + seg(path(cfg, name)), { message, content: toB64(text), sha, branch: cfg.branch });
  return { sha: j.content.sha };
}
