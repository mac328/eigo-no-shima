/* オフラインでも あそべるように、ファイルを 端末に ためておきます */
var VER = 'eigo-shima-v6';
var SHELL = [
  './', './index.html', './manifest.json', './icon.svg',
  './css/style.css',
  './js/monsters.js', './js/audio.js', './js/store.js', './js/app.js',
  './data/words.json', './data/categories.json', './data/sentences.json',
  './data/grammars.json', './data/conversations.json',
  './data/clozes.json', './data/cloze_groups.json',
  './data/orders.json', './data/order_groups.json'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VER).then(function (c) {
      // 1つでも失敗したら install 全体が失敗するので、1件ずつ入れます
      return Promise.all(SHELL.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === VER ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // Google Fonts などは そのまま

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        // mp3 は 使ったものから じゅんばんに ためていきます
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VER).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
