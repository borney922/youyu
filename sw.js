// 有余 · 离线缓存（省电版）
// 只有 VERSION 改变时才会下载新文件；平时打开完全用手机里的，不在后台重复下载。
// 新版本下载好后先等着，书架最上面出现「有新版本，点一下更新」，点了才换。
const VERSION = 'youyu-v4.0.2';
const FONT_CACHE = 'youyu-fonts';
const APP_FILES = [
  './', './index.html', './manifest.webmanifest', './app.css', './app.js', './db.js', './art.js', './jar.webp',
  './apple-touch-icon.png', './icon-192.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP_FILES.map(u => new Request(u, { cache: 'reload' })))).then(async () => {
    // 第一次安装、或者从 v3 换成 v4（v3 没有更新提示）就直接启用；之后的小更新等用户点
    const keys = await caches.keys();
    if (!self.registration.active || keys.some(k => /^youyu-v[123]\./.test(k))) await self.skipWaiting();
  }));
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', e => {
  // 旧版本的文件全部删掉，只留现在这一版和字体
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 先用手机里的；手机里没有（例如刚清除缓存）才联网下载并存起来
async function cacheFirst(cacheName, req, fallbackIndex) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req, { ignoreSearch: true }) || (fallbackIndex ? await c.match('./index.html') : null);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) c.put(req, res.clone());
    return res;
  } catch (err) {
    return new Response('离线中，请联网后再打开一次', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst(FONT_CACHE, req, false)); return; }
  if (url.origin !== self.location.origin) return;
  e.respondWith(cacheFirst(VERSION, req, req.mode === 'navigate'));
});
