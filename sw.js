// Offline-Fähigkeit: App-Dateien (inkl. PDF.js) werden zwischengespeichert.
const CACHE = 'riff-v26';
const SHELL = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/db.js', './js/audio.js', './js/pdfview.js', './js/grid.js', './js/tabview.js', './js/stats.js', './js/pitch.js', './js/lyrics.js', './js/school.js', './js/lessons.js', './js/polyfills.js', './js/bootcamp.js', './js/penta.js', './assets/images/hero-gitarre.webp', './assets/images/sound-amp.webp', './assets/images/technik-metronom.webp', './assets/images/riff-notizbuch.webp', './assets/images/pedalboard.webp', './assets/images/songcover.webp', './js/pdf-worker.mjs',
  './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.svg'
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
  // Schrift (Archivo): einmal laden, dann aus dem Zwischenspeicher
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
    return;
  }
  if (!sameOrigin) return;

  // Erst Netz (neue Version), sonst Cache – so läuft RIFF auch offline.
  {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
  }
});
