// Offline-Fähigkeit: App-Dateien werden zwischengespeichert.
const CACHE = 'riff-v183';
const VERSION = '2.3.1'; // zeigt das Keyboard in den Einstellungen
const SHELL = [
  './', './index.html', './js/schutz.js', './js/thema.js', './wer.html', './wer.css', './js/wer.js', './js/zurueck.js', './assets/images/profil-marcel.webp', './assets/profil/zoepfe.webp', './assets/profil/zoepfe-k.webp', './assets/profil/iro.webp', './assets/profil/iro-k.webp', './assets/profil/locken.webp', './assets/profil/locken-k.webp', './assets/profil/spangen.webp', './assets/profil/spangen-k.webp', './assets/profil/prinzessin.webp', './assets/profil/prinzessin-k.webp', './assets/profil/rock.webp', './assets/profil/rock-k.webp', './assets/profil/astronaut.webp', './assets/profil/astronaut-k.webp', './assets/profil/held.webp', './assets/profil/held-k.webp', './assets/profil/dj.webp', './assets/profil/dj-k.webp', './assets/profil/ballett.webp', './assets/profil/ballett-k.webp', './assets/profil/blumen.webp', './assets/profil/blumen-k.webp', './assets/profil/sport.webp', './assets/profil/sport-k.webp', './assets/profil/papabart.webp', './assets/profil/papabart-k.webp', './assets/profil/papahut.webp', './assets/profil/papahut-k.webp', './assets/profil/paparock.webp', './assets/profil/paparock-k.webp', './assets/profil/papamuetze.webp', './assets/profil/papamuetze-k.webp', './assets/profil/mamawelle.webp', './assets/profil/mamawelle-k.webp', './assets/profil/mamabrille.webp', './assets/profil/mamabrille-k.webp', './assets/profil/mamasommer.webp', './assets/profil/mamasommer-k.webp', './assets/profil/mamarockabilly.webp', './assets/profil/mamarockabilly-k.webp', './assets/profil/amp-k.webp', './assets/profil/amp.webp', './assets/profil/begeistert-k.webp', './assets/profil/begeistert.webp', './assets/profil/buehne-k.webp', './assets/profil/buehne.webp', './assets/profil/gitarre-k.webp', './assets/profil/hallo-k.webp', './assets/profil/hallo.webp', './assets/profil/herz-k.webp', './assets/profil/jubel-k.webp', './assets/profil/jubel.webp', './assets/profil/karneval-k.webp', './assets/profil/karneval.webp', './assets/profil/keyboard-k.webp', './assets/profil/klavier-k.webp', './assets/profil/klavier.webp', './assets/profil/lob-k.webp', './assets/profil/lob.webp', './assets/profil/noten-k.webp', './assets/profil/noten.webp', './assets/profil/pico-k.webp', './assets/profil/spieler-k.webp', './assets/profil/spieler.webp', './assets/profil/strat-k.webp', './assets/profil/strat.webp', './assets/profil/weihnachten-k.webp', './assets/profil/weihnachten.webp', './assets/images/profil-caro.webp', './assets/images/profil-emma.webp', './assets/images/profil-leni.webp', './tokens.css', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/db.js', './js/audio.js', './js/grid.js', './js/stats.js', './js/messung.js', './js/instrument.js', './js/pitch.js', './js/tabplay.js', './js/guitar.js', './js/school.js', './js/lessons.js', './js/kurs-theorie.js', './js/kurs-praxis.js', './js/theorie.js', './js/hals.js', './js/eigen.js', './js/ohr.js', './js/urlaub.js', './js/plan.js', './js/timer.js', './js/fortschritt.js', './js/sicherung.js', './js/abgleich.js', './js/online.js', './js/online-konto.js', './js/bootcamp.js', './js/penta.js', './js/synth.js', './js/phrase.js', './js/licks.js', './js/exam.js', './js/pack.js', './js/logo.js', './js/sound.js', './assets/images/play01-logo.webp', './assets/images/play01-quer.webp', './assets/images/play01-logo-hell.webp', './assets/images/play01-quer-hell.webp', './assets/images/hero-riff.webp', './assets/images/hero-riff-hell.webp', './assets/images/sound-amp.webp', './assets/images/sound-amp-hell.webp', './assets/images/sound-amp-720.webp', './assets/images/sound-amp-720-hell.webp', './assets/images/technik-metronom-720.webp', './assets/images/technik-metronom-720-hell.webp', './assets/images/riff-notizbuch-720.webp', './assets/images/riff-notizbuch-720-hell.webp', './assets/images/songcover-720.webp', './assets/images/songcover-720-hell.webp', 
  './vendor/fonts/dm-sans-latin-wght-normal.woff2', './vendor/fonts/dm-sans-latin-ext-wght-normal.woff2',
  './pianova/', './pianova/index.html', './pianova/handbuch.html', './pianova/css/handbuch.css', './pianova/js/handbuch.js', './pianova/js/knoepfe.js', './pianova/css/app.css', './pianova/js/base.js', './pianova/js/songs.js', './pianova/js/songs2.js', './pianova/js/songs3.js', './pianova/js/songs4.js', './pianova/js/griffe.js', './pianova/js/band.js', './pianova/js/kurse.js', './pianova/js/klang.js', './pianova/js/hoeren.js', './pianova/js/eingabe.js', './pianova/js/import.js', './pianova/js/noten.js', './pianova/js/studio.js', './pianova/js/beispiel.js', './pianova/js/haltung.js', './pianova/js/figur.js', './pianova/js/haende.js', './pianova/js/haende-modell.js', './vendor/three/three-haende.min.js', './pianova/js/stimme.js', './pianova/stimme/pico.json', './pianova/stimme/pico.bin', './pianova/stimme/familie.bin', './pianova/js/pico-texte.js', './pianova/js/pico.js', './pianova/js/weltkarte.js', './pianova/assets/worldmap/worldmap-background.webp', './pianova/assets/worldmap/worldmap-background-hell.webp', './pianova/assets/worldmap/toninsel.webp', './pianova/assets/worldmap/rhythmuswald.webp', './pianova/assets/worldmap/melodieberge.webp', './pianova/assets/worldmap/akkordstadt.webp', './pianova/assets/worldmap/songuniversum.webp', './pianova/assets/worldmap/icons/toninsel.webp', './pianova/assets/worldmap/icons/rhythmuswald.webp', './pianova/assets/worldmap/icons/melodieberge.webp', './pianova/assets/worldmap/icons/akkordstadt.webp', './pianova/assets/worldmap/icons/songuniversum.webp', './pianova/assets/worldmap/pico/pico-weltkarte.webp', './pianova/assets/worldmap/schwarzeinseln.webp', './pianova/assets/worldmap/bandbuehne.webp', './pianova/assets/worldmap/icons/schwarzeinseln.webp', './pianova/assets/worldmap/icons/bandbuehne.webp', './pianova/js/kids.js', './pianova/js/app.js', './pianova/bilder/hero.webp', './pianova/bilder/hero-hell.webp', './pianova/bilder/pico-hallo.webp', './pianova/bilder/pico-lob.webp', './pianova/bilder/kids-magical-background.webp', './pianova/bilder/kids-magical-background-hell.webp', './pianova/bilder/pico-begeistert.webp', './pianova/bilder/pico-denk.webp', './pianova/bilder/pico-jubel.webp', './pianova/bilder/pico-weihnachten.webp', './pianova/bilder/pico-karneval.webp', './pianova/bilder/pico-martin.webp', './pianova/bilder/pico-ostern.webp', './pianova/bilder/kurse-640.webp', './pianova/bilder/kurse-640-hell.webp', './pianova/bilder/songs-640.webp', './pianova/bilder/songs-640-hell.webp', './pianova/bilder/pop-640.webp', './pianova/bilder/pop-640-hell.webp', './pianova/bilder/klassiker-640.webp', './pianova/bilder/klassiker-640-hell.webp', './pianova/bilder/eigene-640.webp', './pianova/bilder/eigene-640-hell.webp', './pianova/bilder/uebungen-640.webp', './pianova/bilder/uebungen-640-hell.webp',
  './icons/play01-180.png', './icons/play01-192.png', './icons/play01-512.png', './icons/play01-64.png'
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

  // Erst Netz (neue Version), sonst Cache – so läuft PLAY 01 auch offline.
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
        .catch(() => caches.match(req).then((r) => r || caches.match(url.pathname.includes('/pianova/') ? './pianova/index.html' : './index.html')))
    );
  }
});
