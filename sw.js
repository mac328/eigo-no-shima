// 前の Web 版（体験版）は 終了しました。このファイルは、前の版を 端末に 入れた 人の
// しまっておいた データ（キャッシュ）を 消して、自分を 取りのぞくためだけの ものです。
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    await self.registration.unregister();
    var list = await self.clients.matchAll({ type: 'window' });
    list.forEach(function (c) { c.navigate(c.url); });
  })());
});
