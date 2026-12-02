/* 메가맥 : 인강 관리 — 오프라인 지원 서비스워커 */
const CACHE = 'megamac-v101';
const FILES = ['sites/sq-mega.png','sites/sq-mimac.png','sites/sq-etoos.png','sites/sq-sidae.png','sites/wd-mega.png','sites/wd-mimac.png','sites/wd-etoos.png','sites/wd-sidae.png', './', 'index.html', 'manifest.webmanifest', 'favicon.png', 'logo.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const FONT_HOSTS = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(new Request(f, {cache: 'reload'})))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // 글꼴: 캐시 우선 (오프라인에서도 같은 글꼴), 뒤에서 갱신
  if (FONT_HOSTS.test(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // 앱 파일: 네트워크 우선, 실패하면 캐시 (수정하면 바로 반영, 오프라인에서도 열림)
  e.respondWith(fetch(req).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy));
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
