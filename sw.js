// ফোনে ইনস্টলের জন্য ন্যূনতম service worker। কোনো ক্যাশ রাখে না, সব অনুরোধ সরাসরি নেটওয়ার্কে যায়।
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
