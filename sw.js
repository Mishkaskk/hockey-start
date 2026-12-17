(function () {
  "use strict";

  importScripts("./data/config.js");
  const scope = self.registration.scope;
  const prefix = "hockey-start:" + scope + ":";
  const CACHE_NAME = prefix + self.HK.data.config.siteVersion;
  const PRECACHE = [
    "./index.html", "./css/style.css", "./css/tokens.css", "./css/animations.css", "./css/polish.css", "./css/experience.css", "./manifest.webmanifest",
    "./icons/icon.svg", "./icons/maskable.svg", "./icons/icon-192.png",
    "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/social.png",
    "./images/gear/inline-svg.svg", "./images/gear/goalie-knees.jpg",
    "./data/config.js", "./data/about.js", "./data/home.js", "./data/basics.js", "./data/profile.js",
    "./data/prices.js", "./data/moscow-outline.js", "./data/choose.js", "./data/gear.js", "./data/images.js", "./data/training.js",
    "./data/cost.js", "./data/plan.js", "./data/family.js", "./data/comfort.js", "./data/kb.js",
    "./js/storage.js", "./js/core.js", "./js/icons.js", "./js/nav.js", "./js/motion.js", "./js/anim.js", "./js/experience.js", "./js/splash.js", "./js/theme.js",
    "./js/basics.js", "./js/profile.js", "./js/choose.js", "./js/map.js", "./js/gear.js", "./js/images.js",
    "./js/training.js", "./js/cost.js", "./js/chat.js", "./js/family.js", "./js/comfort.js",
    "./js/home.js", "./js/about.js", "./js/plan.js", "./js/main.js"
  ];
  const url = path => new URL(path, scope).href;
  const resources = new Set(PRECACHE.map(url));

  if (self.location.protocol !== "https:") return;

  self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(PRECACHE.map(path => cache.add(new Request(url(path), { cache: "reload" }))))
    ));
  });

  self.addEventListener("activate", event => {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== CACHE_NAME)
        .map(key => caches.delete(key)));
      await self.clients.claim();
    })());
  });

  self.addEventListener("message", event => {
    if (event.data === "activate-update") event.waitUntil(self.skipWaiting());
  });

  self.addEventListener("fetch", event => {
    const { request } = event;
    if (request.method !== "GET" || !request.url.startsWith(scope)) return;
    const cache = caches.open(CACHE_NAME);
    if (request.mode === "navigate") {
      const pathname = new URL(request.url);
      pathname.search = "";
      pathname.hash = "";
      if (pathname.href !== scope && pathname.href !== url("./index.html")) return;
      event.respondWith(cache.then(async store => {
        const saved = await store.match(url("./index.html"));
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) await store.put(url("./index.html"), response.clone()).catch(() => {});
        return response;
      }));
      return;
    }
    if (!resources.has(request.url)) return;
    const network = cache.then(async store => {
      const response = await fetch(request);
      if (response.ok) await store.put(request, response.clone()).catch(() => {});
      return response;
    });
    event.waitUntil(network.catch(() => {}));
    event.respondWith(cache.then(async store => (await store.match(request)) || network));
  });
}());
