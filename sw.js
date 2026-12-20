/* 每日黃曆 Service Worker — 離線可開啟 */
// VERSION 由 scripts/stamp_sw.py 依內容雜湊寫入，勿手改
const VERSION = "f8e660bc3f84";
const CACHE = `huangli-${VERSION}`;
const year = new Date().getFullYear();
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./lib/i18n.js",
  "./lib/huangli-db.js",
  "./lib/analysis-engine.js",
  "./lib/personal-system.js",
  "./lib/shushu.js",
  "./lib/yijing.js",
  "./lib/daily.js",
  "./lib/jieqi-yangsheng.js"
];
// 今年與明年的日課預先下載；其他年份查過一次就會留存
const FACTS = [year, year + 1].map((y) => `./data/daily-facts-${y}.json`);

// cache: "reload" 略過瀏覽器 HTTP 快取，避免新版裝進舊檔
const fresh = (url) => new Request(url, { cache: "reload" });

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(fresh));
    // 某年資料不存在時不應擋住整個更新
    await Promise.all(FACTS.map((u) => cache.add(fresh(u)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith("huangli-") && k !== CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

// 快取優先：同一版本的檔案永遠成套，換版只透過 VERSION
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === "navigate") {
        const home = await cache.match("./index.html");
        if (home) return home;
      }
      throw err;
    }
  })());
});
