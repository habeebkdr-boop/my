// Cash Flow Tracker — service worker
// Network-first for everything: always tries to fetch fresh, only falls
// back to the cached shell if there's truly no connection. This avoids
// ever showing stale transaction data while still letting the app open
// instantly offline.

var CACHE_NAME = "cashflow-shell-v2";
var SHELL_FILES = ["./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_FILES);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.filter(function (n) { return n !== CACHE_NAME; })
             .map(function (n) { return caches.delete(n); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;

  // Never cache/intercept calls to the Apps Script API — those must
  // always hit the network live (live balances, live transactions).
  if (req.url.indexOf("script.google.com") !== -1) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (req.method === "GET" && res && res.status === 200) {
        var resClone = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, resClone); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match("./index.html");
      });
    })
  );
});
