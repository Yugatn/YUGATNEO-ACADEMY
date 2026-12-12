/* YUGATNEO-ACADEMY / PSY-TOOLS: Offline-first Service Worker (same-origin only). */
"use strict";

const CACHE_NAME = "yugatneo-academy-v9";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/yugatneo-theme.css",
  "./assets/psy-search.js",
  "./assets/psy-menu.js",
  "./assets/psy-shell.js",
  "./assets/psy-engine.js",
  "./assets/psy-export.js",
  "./assets/psy-timer.js",
  "./psychology/",
  "./psychology/index.html",
  "./psychology/profile-hub.html",
  "./psychology/batteries.html",
  "./wheel/hub.html",
  "./wheel/cabinet.html",
  "./wheel/wheel-nav.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        CORE_ASSETS.map(function (url) {
          return cache.add(url).catch(function () { return null; });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      const networkPromise = fetch(req).then(function (resp) {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone).catch(function () {});
          });
        }
        return resp;
      }).catch(function () {
        return cached;
      });
      return cached || networkPromise;
    })
  );
});
