/* Service worker van Vogeltuin: het spel werkt offline als app op het beginscherm.
   - Het spel zelf (de pagina) wordt netwerk-eerst geladen en bij elk bezoek in de cache gezet: ben je online, dan krijg je
     altijd de nieuwste versie; ben je offline (of is het netwerk trager dan 4 seconden), dan komt hij uit de cache.
   - Iconen, manifest en lettertypes: uit de cache, en op de achtergrond ververst.
   - Werkt in elk subpad (zoals /vogeltuin/ op GitHub Pages): alle paden zijn relatief aan deze file.
   Nieuwe versie van deze file = nieuwe CACHE-naam ophogen, dan ruimt hij de oude cache zelf op. */
const CACHE = 'vogeltuin-v2';   // v2: nieuw app-pictogram (19-12)
const VOORAF = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(VOORAF.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vogeltuin-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const bewaar = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const kopie = res.clone(); caches.open(CACHE).then(c => c.put(req, kopie)).catch(() => {}); } return res; };   // eerst klonen, daarna pas doorgeven
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    // De pagina: netwerk-eerst met time-out, anders de cache.
    e.respondWith(new Promise(klaar => {
      let uit = false;
      const naCache = () => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./')).then(r => { if (r) klaar(r); else uit = true; });
      const t = setTimeout(naCache, 4000);
      fetch(req).then(res => { clearTimeout(t); bewaar(req, res); klaar(res); }).catch(() => { clearTimeout(t); naCache(); });
    }));
    return;
  }
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    // Overig: uit de cache, op de achtergrond verversen.
    e.respondWith(caches.match(req).then(r => {
      const net = fetch(req).then(res => bewaar(req, res)).catch(() => r);
      return r || net;
    }));
  }
});
