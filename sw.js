// Offline-Fähigkeit: App-Dateien werden zwischengespeichert.
const CACHE = 'riff-v66';
const SHELL = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/db.js', './js/audio.js', './js/grid.js', './js/stats.js', './js/pitch.js', './js/tabplay.js', './js/guitar.js', './js/school.js', './js/lessons.js', './js/theorie.js', './js/hals.js', './js/eigen.js', './js/ohr.js', './js/urlaub.js', './js/plan.js', './js/timer.js', './js/fortschritt.js', './js/sicherung.js', './js/bootcamp.js', './js/penta.js', './js/synth.js', './js/phrase.js', './js/licks.js', './js/exam.js', './js/pack.js', './js/logo.js', './js/sound.js', './assets/images/hero-silver-sky.webp', './assets/images/sound-amp.webp', './assets/images/technik-metronom.webp', './assets/images/riff-notizbuch.webp', './assets/images/songcover.webp', 
  './vendor/fonts/dm-sans-latin-wght-normal.woff2', './vendor/fonts/dm-sans-latin-ext-wght-normal.woff2', './vendor/fonts/playfair-display-latin-wght-normal.woff2', './vendor/fonts/playfair-display-latin-ext-wght-normal.woff2',
  './icons/app-180.png', './icons/app-192.png', './icons/app-512.png', './icons/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin) return;

  // Erst Netz (neue Version), sonst Cache – so läuft Continuum auch offline.
  {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          // Datei kurz nach einem Update noch nicht verteilt: lieber die letzte gute Fassung
          if (!res.ok) return caches.match(req).then((r) => r || res);
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
  }
});
