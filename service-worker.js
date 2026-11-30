const CACHE_VERSION = "wheaterflow-v20261130-offline-recovery";
const APP_CACHE = `${CACHE_VERSION}-app`;
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./offline.html",
  "./style.css",
  "./radar-design.css",
  "./radar-design.js",
  "./weather-charts.js",
  "./weather-charts.css",
  "./script.js",
  "./performance.js",
  "./i18n.js",
  "./location-engine.js",
  "./castService.js",
  "./tvPairingService.js",
  "./manifest.webmanifest",
  "./assets/ui/onboarding/location.png",
  "./assets/ui/onboarding/bell.png",
  "./assets/ui/onboarding/profile.png",
  "./assets/ui/onboarding/check.png",
  "./assets/ui/onboarding/rain.png",
  "./assets/ui/onboarding/lightning.png",
  "./assets/ui/onboarding/warning.png",
  "./assets/ui/onboarding/calendar.png",
  "./assets/ui/onboarding/back.png",
  "./assets/branding/weerscoop-logo-master.png",
  "./assets/backgrounds/zonnig.png",
  "./assets/backgrounds/licht bewolkt.png",
  "./assets/backgrounds/Overwegend zonnig.png",
  "./assets/backgrounds/Half bewolkt.png",
  "./assets/backgrounds/Bewolkt.png",
  "./assets/backgrounds/Zwaarbewolkt.png",
  "./assets/backgrounds/Mist.png",
  "./assets/backgrounds/Nevel.png",
  "./assets/backgrounds/Motregen.png",
  "./assets/backgrounds/Lichte regen.png",
  "./assets/backgrounds/Regen.png",
  "./assets/backgrounds/Hevige regen.png",
  "./assets/backgrounds/Onweersbuien.png",
  "./assets/backgrounds/Zwaar onweer.png",
  "./assets/backgrounds/Hagel.png",
  "./assets/backgrounds/tv-night-clear.png",
  "./assets/backgrounds/tv-night-light-clouds.png",
  "./assets/backgrounds/tv-night-cloudy.png",
  "./assets/backgrounds/tv-night-heavy-clouds.png",
  "./assets/backgrounds/tv-drizzle.png",
  "./assets/backgrounds/tv-light-rain.png",
  "./assets/backgrounds/tv-rain.png",
  "./assets/backgrounds/tv-heavy-rain.png",
  "./assets/weather/01-helder-overdag.png",
  "./assets/weather/02-helder-nacht.png",
  "./assets/weather/03-halfbewolkt-overdag.png",
  "./assets/weather/04-halfbewolkt-nacht.png",
  "./assets/weather/05-bewolkt.png",
  "./assets/weather/06-mist.png",
  "./assets/weather/07-motregen.png",
  "./assets/weather/08-regen.png",
  "./assets/weather/09-zware-regen.png",
  "./assets/weather/10-onweer.png",
  "./assets/weather/11-sneeuw.png",
  "./assets/weather/12-wind.png",
  "./assets/Tv/hourly.png",
  "./assets/Tv/humidity.png",
  "./assets/Tv/pressure.png",
  "./assets/Tv/radar.png",
  "./assets/Tv/radio.png",
  "./assets/Tv/rain_timing.png",
  "./assets/Tv/seven_day.png",
  "./assets/Tv/tide.png",
  "./assets/Tv/warnings.png",
  "./assets/Tv/wind.png",
  "./assets/weather/night/01-night-clear.jpeg",
  "./assets/weather/night/02-night-mostly-clear.jpeg",
  "./assets/weather/night/03-night-partly-cloudy.jpeg",
  "./assets/weather/night/04-night-cloudy.jpeg",
  "./assets/weather/night/05-night-overcast.jpeg",
  "./assets/weather/night/06-night-fog.jpeg",
  "./assets/weather/night/07-night-mist.jpeg",
  "./assets/weather/night/08-night-drizzle.jpeg",
  "./assets/weather/night/09-night-light-rain.jpeg",
  "./assets/weather/night/10-night-rain.jpeg",
  "./assets/weather/night/11-night-heavy-rain.jpeg",
  "./assets/weather/night/12-night-rain-showers.jpeg",
  "./assets/weather/night/13-night-thunderstorm.jpeg",
  "./assets/weather/night/14-night-thunder-showers.jpeg",
  "./assets/weather/night/15-night-severe-thunderstorm.jpeg",
  "./assets/weather/night/16-night-hail.jpeg",
  "./assets/weather/night/17-night-sleet.jpeg",
  "./assets/weather/night/18-night-light-snow.jpeg",
  "./assets/weather/night/19-night-snow.jpeg",
  "./assets/weather/night/20-night-heavy-snow.jpeg",
  "./assets/moon/new-moon.jpg",
  "./assets/moon/young-crescent.jpg",
  "./assets/moon/first-quarter.jpg",
  "./assets/moon/waxing-moon.jpg",
  "./assets/moon/full-moon.jpg",
  "./assets/moon/waning-moon.jpg",
  "./assets/moon/last-quarter.jpg",
  "./assets/moon/earthshine-moon.jpg",
  "./assets/data/astro-events.json",
  "./icons/favicon-16.png",
  "./icons/favicon-32.png",
  "./icons/icon-48.png",
  "./icons/icon-72.png",
  "./icons/icon-96.png",
  "./icons/icon-128.png",
  "./icons/icon-144.png",
  "./icons/icon-152.png",
  "./icons/icon-167.png",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-256.png",
  "./icons/icon-384.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./icons/apple-touch-icon.png",
  "./icons/badge-96.png",
    "./assets/ui/location/current-location-liquid.png",
    "./assets/ui/location/current-location-liquid-exact.png",
  "./assets/ui/home/tv.png",
  "./assets/ui/home/settings.png",
  "./assets/ui/home/wheaterflow-intelligence.png",
  "./assets/ui/rain/01-regen.png",
  "./assets/ui/rain/02-droog.png",
  "./assets/ui/rain/03-intensiteit.png",
  "./assets/ui/rain/04-verwachting-2-uur.png",
  "./assets/ui/rain/05-bijgewerkt.png",
  "./assets/ui/profile/location.png",
  "./assets/ui/profile/notifications.png",
  "./assets/ui/profile/preferences.png",
  "./assets/ui/profile/pro.png",
  "./assets/ui/profile/settings.png",
  "./assets/ui/profile/edit.png",
  "./assets/ui/profile/today.png",
  "./assets/ui/profile/forecast.png",
  "./assets/ui/profile/radar.png",
  "./assets/ui/profile/community.png",
  "./assets/ui/profile/profile.png"
];

// Fetch large weather/background illustrations only when they are actually used.
// STATIC_ASSETS stays complete so their existing cache-first runtime policy remains.
const PRECACHE_ASSETS = STATIC_ASSETS.filter(asset => !asset.startsWith('./assets/'));
const STATIC_PATHS = new Set(STATIC_ASSETS.map(asset => new URL(asset, self.location.href).pathname));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(APP_CACHE).then(cache => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key.startsWith("wheaterflow-") && key !== APP_CACHE).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

function isStaticShellAsset(url){
  if(url.origin !== self.location.origin) return false;
  return STATIC_PATHS.has(url.pathname);
}

function isDynamicImageRequest(request,url){
  return request.destination === 'image' && !isStaticShellAsset(url);
}

function isLiveDataRequest(url) {
  return [
    "api.open-meteo.com",
    "geocoding-api.open-meteo.com",
    "api.rainviewer.com",
    "api.dataplatform.knmi.nl",
    "aviationweather.gov",
    "api.wheaterflow.be"
  ].some(host => url.hostname.includes(host));
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (isLiveDataRequest(url) || url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  // Community/user media is dynamic. Never cache a temporary image error in the
  // app-shell cache; prefer the network and use an existing cached copy only
  // when the network is genuinely unavailable.
  if (isDynamicImageRequest(request, url)) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).then(response => {
        if (!response.ok && response.type !== "opaque") throw new Error("image-http-" + response.status);
        return response;
      }).catch(() => caches.match(request).then(cached => cached || Response.error()))
    );
    return;
  }

  const navigation = request.mode === "navigate";
  const appRoute = ["/", "/tv", "/index.html"].includes(url.pathname);
  const cacheable = !url.search && (isStaticShellAsset(url) || appRoute);
  if (url.origin === self.location.origin && (navigation || isStaticShellAsset(url) && /\.(?:html|css|js)$/.test(url.pathname))) {
    event.respondWith((async () => {
      const cache = await caches.open(APP_CACHE);
      try {
        const response = await fetch(request);
        if (cacheable && response.ok && !response.redirected) {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        const cached = isStaticShellAsset(url) && !navigation
          ? await cache.match(url.pathname)
          : cacheable && await cache.match(request);
        if (cached) return cached;
        if (navigation) {
          const fallback = appRoute ? await cache.match("./index.html") : await cache.match("./offline.html");
          if (fallback && fallback.redirected) {
            return new Response(fallback.body, { status: fallback.status, headers: fallback.headers });
          }
          if (fallback) return fallback;
        }
        return Response.error();
      }
    })());
    return;
  }

  if (!cacheable) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok || response.type === "opaque") {
          const copy = response.clone();
          caches.open(APP_CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

self.addEventListener("push", event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: "Wheaterflow",
      body: event.data?.text() || "Nieuwe weerinformatie beschikbaar."
    };
  }

  const title = data.title || "Wheaterflow";
  const options = {
    body: data.body || "",
    icon: data.icon || "./icons/icon-192.png",
    badge: data.badge || "./icons/badge-96.png",
    image: data.image,
    tag: data.tag || "wheaterflow-weather",
    renotify: Boolean(data.renotify),
    requireInteraction: Boolean(data.requireInteraction),
    data: {
      url: data.url || "./",
      type: data.type || "weather"
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "./";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(windowClients => {
      for (const client of windowClients) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
