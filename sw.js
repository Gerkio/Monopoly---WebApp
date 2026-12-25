/*
 * sw.js — Monopoly Service Worker
 *
 * Sprint 4: PWA offline cache.
 *
 * Strategy: cache-first with network fallback.
 *
 * NOTE: Service Workers only run over HTTPS or http://localhost. Opening
 * index.html directly via the file:// protocol will silently bypass this
 * worker (navigator.serviceWorker is undefined on file:// in most browsers).
 * Host the game on GitHub Pages / a static server to benefit from offline
 * support.
 *
 * Bump CACHE_NAME whenever cached assets change so the activate step purges
 * the old cache on the next page load.
 */

// Sprint 6 — bumped to v3 because jQuery 1.11 was removed. v2 clients would
// still try to fetch the CDN script (no longer referenced in index.html) and
// fail; bumping forces a fresh install of the updated asset list.
// v4: fetch handler now bypasses Range requests (audio streaming) so HTML5
// <audio> elements don't re-trigger plays when the cache returns a full body
// to a Range request — was causing the "dice clatter loops a few times" bug.
// v5: PRECACHE_URLS now includes audio (both .opus + .mp3 fallback) and the
// 8 new player tokens added during the avatar roster expansion. Fixes the
// "no sound / blank token" offline-first PWA regression.
// v6: forces a fresh fetch after the perf advanced pass (commit 89e0137) and
// the regression-fix commit (33209a6). Users were seeing stale monopoly.js
// from cache — the player-count dropdown bug fix wasn't reaching their
// browsers because the SW kept serving the pre-fix version cached under v5.
// v7: AI sprint 2 — 6 intelligence tweaks to ai.js (Hard despair parity in
// buyProperty + bid liquidity guard, Easy counter-offers + dynamic floor,
// Normal ROI-ordered unmortgage, Hard sweetener guard against gifting
// opponent monopolies). Bumping forces the new ai.js to land cleanly.
// v8: Long-game crash fix — module-level memoization of __aiNetWorth and
// __aiMaxOpponentRent (the two O(40)-per-call helpers that reserve()
// invokes pcount+1 times every call, with reserve() itself called 5+
// times per AI turn). Combined with matrix propagation to AIEasy and
// AINormal buyProperty, this cuts per-turn AI compute by ~80% in late
// game where the freeze was visible.
const CACHE_NAME = "monopoly-cache-v9";

const PRECACHE_URLS = [
  "./",
  "index.html",
  "classicedition.js",
  "newyorkcityedition.js",
  "medellinedition.js",
  "ai.js",
  "engine.js",
  "players.js",
  "animations.js",
  "render.js",
  "monopoly.js",
  "i18n.js",
  "ui.js",
  "edition-common.js",
  "ai-worker.js",
  "styles.css",
  "manifest.webmanifest",
  "images/maderafondo.png",
  "images/arrow.png",
  "images/arrow_icon.png",
  "images/chance_icon.png",
  "images/close.png",
  "images/community_chest_icon.png",
  "images/electric_icon.png",
  "images/free_parking_icon.png",
  "images/hori-bar.png",
  "images/hotel.png",
  "images/hotel_faded.png",
  "images/house.png",
  "images/house_faded.png",
  "images/jake_icon.png",
  "images/menu_background.png",
  "images/menu_background_hover.png",
  "images/tax_icon.png",
  "images/train_icon.png",
  "images/vert-bar.png",
  "images/water_icon.png",
  "images/Die_1.png",
  "images/Die_2.png",
  "images/Die_3.png",
  "images/Die_4.png",
  "images/Die_5.png",
  "images/Die_6.png",
  "images/icon-192.png",
  "images/icon-512.png",
  // Player tokens — covers the expanded roster (locomotora/gato + 6 extras).
  // The classic 8 sombrero/automovil/perro/barco/zapato/dedal/plancha/tren
  // PNGs are precached elsewhere by the board renderer; only the additions
  // are listed here so the precache stays in sync with avatarOptions.
  "images/locomotora.png",
  "images/gatoken.png",
  "images/aguilatoken.png",
  "images/beartoken.png",
  "images/carretillatoken.png",
  "images/fenixtoken.png",
  "images/motocicletatoken.png",
  "images/T-rextoken.png",
  // Audio — both .opus (primary) and .mp3 (Safari < 14.5 fallback). Each
  // entry is wrapped in a per-asset .catch() in the install handler below,
  // so an .opus that fails to fetch (e.g. Chrome on a host that mistypes
  // its MIME) won't abort the whole install — the .mp3 will still cache.
  "audio/music-classic.opus",
  "audio/music-classic.mp3",
  "audio/music-nyc.opus",
  "audio/music-nyc.mp3",
  "audio/sfx-dice.opus",
  "audio/sfx-dice.mp3",
  "audio/sfx-siren.opus",
  "audio/sfx-siren.mp3"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // addAll is atomic — if any single asset 404s the whole install fails.
      // Wrap individual fetches so a missing optional asset doesn't break SW.
      return Promise.all(
        PRECACHE_URLS.map(function (url) {
          return cache.add(url).catch(function (err) {
            console.warn("[SW] precache miss:", url, err && err.message);
          });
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
        keys.map(function (key) {
          if (key.startsWith("monopoly-cache-") && key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;

  // Only handle GETs — POST/PUT/etc. always go straight to network.
  if (req.method !== "GET") {
    return;
  }

  // Skip non-http(s) schemes (chrome-extension://, data:, etc.).
  if (req.url.indexOf("http") !== 0) {
    return;
  }

  // Media elements expect partial responses, including when playing offline.
  const range = req.headers.get("range");
  if (range) {
    const parts = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!parts || !req.url.startsWith(self.registration.scope + "audio/")) return;
    event.respondWith((async function () {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(req.url, {ignoreSearch: true});
      if (!hit) return fetch(req);
      const data = await hit.blob();
      const start = Number(parts[1]);
      const end = Math.min(data.size - 1, parts[2] ? Number(parts[2]) : data.size - 1);
      if (start > end) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + data.size}});
      return new Response(data.slice(start, end+1), {status:206, headers:{
        "Content-Type":data.type, "Accept-Ranges":"bytes", "Content-Length":String(end-start+1),
        "Content-Range":"bytes " + start + "-" + end + "/" + data.size
      }});
    })());
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) {
        return cached;
      }
      return fetch(req).then(function (resp) {
        // Only cache successful same-origin responses we can clone.
        if (resp && resp.status === 200 && resp.type === "basic") {
          var clone = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone);
          });
        }
        return resp;
      }).catch(function () {
        // Last resort: fall back to the cached index.html so SPA navigations
        // still resolve to something when offline.
        if (req.mode === "navigate") {
          return caches.match("index.html");
        }
      });
    })
  );
});
