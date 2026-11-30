// 有余 · 离线缓存
// 每次更新网页时，把 VERSION 改一下，手机下次打开就会自动换成新版本。
const VERSION = 'youyu-v1.0.1';
const FONT_CACHE = 'youyu-fonts';
const APP_FILES = [
  './', './index.html', './manifest.webmanifest', './app.css', './app.js', './db.js', './art.js',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 字体：第一次联网时下载，之后一直用手机里的
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }
      catch (err) { return hit || Response.error(); }
    }));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // 网页本身：先用手机里的（没网也能开），同时在后台检查有没有新版本
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('离线中', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
