/* Service worker: ให้เปิดแอปและใช้งานได้แม้ไม่มีอินเทอร์เน็ต
 * เปลี่ยนเลข VER ทุกครั้งที่อัปโหลดไฟล์เวอร์ชันใหม่ */
const VER = 'asp-v1';
const SHELL = [
  './', 'index.html', 'config.js', 'manifest.webmanifest',
  'fonts/fonts.css',
  'fonts/sarabun-thai-400-normal.woff2', 'fonts/sarabun-thai-500-normal.woff2',
  'fonts/sarabun-thai-600-normal.woff2', 'fonts/sarabun-thai-700-normal.woff2',
  'fonts/sarabun-latin-400-normal.woff2', 'fonts/sarabun-latin-500-normal.woff2',
  'fonts/sarabun-latin-600-normal.woff2', 'fonts/sarabun-latin-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// หน้าแอปและ config: ขอจากเน็ตก่อน (ได้เวอร์ชันล่าสุด) แต่ถ้าเน็ตช้า/ไม่มี ใช้ที่เก็บไว้ในเครื่อง
function netFirst(req, key) {
  return new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(key).then(r => { if (r && !done) { done = true; resolve(r); } return r; });
    const timer = setTimeout(fromCache, 3000);
    fetch(req).then(r => {
      clearTimeout(timer);
      if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(key, cp)); }
      if (!done) { done = true; resolve(r); }
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then(r => { if (!r && !done) { done = true; resolve(Response.error()); } });
    });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // ไม่แตะคำขอไป Apps Script
  const p = url.pathname;
  if (req.mode === 'navigate') { e.respondWith(netFirst(req, './')); return; }
  if (p.endsWith('/index.html') || p.endsWith('/config.js')) { e.respondWith(netFirst(req, req.url)); return; }
  e.respondWith(
    caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(req, cp)); }
      return res;
    }))
  );
});
