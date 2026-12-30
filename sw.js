/* D-238: minimal service worker so the game can be installed as an app.
   D-260: GitHub Pages sends max-age=600, so same-origin GETs are re-checked with the server (cache:'no-cache' = ETag 304 when unchanged):
   a plain reload (or reopening the app) gets the newest files, no query string needed.
   b46: 인터넷이 될 때는 언제나 서버 것(새 판). 끊겼을 때만 마지막으로 받은 게임을 열어 줌. 옛 판이 새 판을 가리는 일은 없음. */
var BOX = 'amigos-offline';
var HOME = new URL('./', self.location.href).href;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
function keep(key, res) {                                                 // 같은 파일(ETag)이면 다시 적지 않음
  return caches.open(BOX).then(function (c) {
    return c.match(key).then(function (old) {
      var a = old && old.headers.get('etag'), b = res.headers.get('etag');
      if (a && a === b) return res.body && res.body.cancel();
      return c.put(key, res);
    });
  }).catch(function () {});                                               // 저장할 자리가 없어도 게임은 그대로
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;          // non-GET and media Range requests: straight to the browser
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                       // cross-origin: pass through
  if (req.mode === 'navigate') {
    var clean = url.origin + url.pathname.replace(/index\.html$/, '');
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
      if (res.ok && clean === HOME) e.waitUntil(keep(HOME, res.clone()));
      return res;
    }, function (err) {
      return caches.open(BOX).then(function (c) { return c.match(HOME); }).then(function (old) { if (old && clean === HOME) return old; throw err; });
    }));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }));
});
