// Offline-Fähigkeit: App-Dateien werden zwischengespeichert.
const CACHE = 'riff-v210';
const VERSION = '2.23'; // zeigt das Keyboard in den Einstellungen
const SHELL = [
  './', './index.html', './js/schutz.js', './js/thema.js', './wer.html', './wer.css', './js/wer.js', './js/zurueck.js', './assets/images/profil-marcel.webp', './assets/profil/abendrot.webp', './assets/profil/abendrot-k.webp', './assets/profil/abendgitarre.webp', './assets/profil/abendgitarre-k.webp', './assets/profil/zoepfe.webp', './assets/profil/zoepfe-k.webp', './assets/profil/iro.webp', './assets/profil/iro-k.webp', './assets/profil/locken.webp', './assets/profil/locken-k.webp', './assets/profil/spangen.webp', './assets/profil/spangen-k.webp', './assets/profil/prinzessin.webp', './assets/profil/prinzessin-k.webp', './assets/profil/rock.webp', './assets/profil/rock-k.webp', './assets/profil/astronaut.webp', './assets/profil/astronaut-k.webp', './assets/profil/held.webp', './assets/profil/held-k.webp', './assets/profil/dj.webp', './assets/profil/dj-k.webp', './assets/profil/ballett.webp', './assets/profil/ballett-k.webp', './assets/profil/blumen.webp', './assets/profil/blumen-k.webp', './assets/profil/sport.webp', './assets/profil/sport-k.webp', './assets/profil/papabart.webp', './assets/profil/papabart-k.webp', './assets/profil/papahut.webp', './assets/profil/papahut-k.webp', './assets/profil/paparock.webp', './assets/profil/paparock-k.webp', './assets/profil/papamuetze.webp', './assets/profil/papamuetze-k.webp', './assets/profil/mamawelle.webp', './assets/profil/mamawelle-k.webp', './assets/profil/mamabrille.webp', './assets/profil/mamabrille-k.webp', './assets/profil/mamasommer.webp', './assets/profil/mamasommer-k.webp', './assets/profil/mamarockabilly.webp', './assets/profil/mamarockabilly-k.webp', './assets/profil/amp-k.webp', './assets/profil/amp.webp', './assets/profil/begeistert-k.webp', './assets/profil/begeistert.webp', './assets/profil/buehne-k.webp', './assets/profil/buehne.webp', './assets/profil/gitarre-k.webp', './assets/profil/hallo-k.webp', './assets/profil/hallo.webp', './assets/profil/herz-k.webp', './assets/profil/jubel-k.webp', './assets/profil/jubel.webp', './assets/profil/karneval-k.webp', './assets/profil/karneval.webp', './assets/profil/keyboard-k.webp', './assets/profil/klavier-k.webp', './assets/profil/klavier.webp', './assets/profil/lob-k.webp', './assets/profil/lob.webp', './assets/profil/noten-k.webp', './assets/profil/noten.webp', './assets/profil/pico-k.webp', './assets/profil/spieler-k.webp', './assets/profil/spieler.webp', './assets/profil/strat-k.webp', './assets/profil/strat.webp', './assets/profil/weihnachten-k.webp', './assets/profil/weihnachten.webp', './assets/images/profil-caro.webp', './assets/images/profil-emma.webp', './assets/images/profil-leni.webp', './tokens.css', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/db.js', './js/audio.js', './js/grid.js', './js/stats.js', './js/messung.js', './js/instrument.js', './js/pitch.js', './js/tabplay.js', './js/guitar.js', './assets/klang/gitarre-41.flac', './assets/klang/gitarre-45.flac', './assets/klang/gitarre-48.flac', './assets/klang/gitarre-52.flac', './assets/klang/gitarre-55.flac', './assets/klang/gitarre-59.flac', './assets/klang/gitarre-64.flac', './assets/klang/gitarre-67.flac', './assets/klang/gitarre-71.flac', './assets/klang/gitarre-74.flac', './assets/klang/gitarre-80.flac', './assets/klang/gitarre-85.flac', './js/school.js', './js/lessons.js', './js/kurs-theorie.js', './js/kurs-praxis.js', './js/theorie.js', './js/hals.js', './js/eigen.js', './js/ohr.js', './js/urlaub.js', './js/plan.js', './js/timer.js', './js/fortschritt.js', './js/sicherung.js', './js/abgleich.js', './js/online.js', './js/offline.js', './js/online-konto.js', './js/bootcamp.js', './js/penta.js', './js/synth.js', './js/phrase.js', './js/licks.js', './js/exam.js', './js/pack.js', './js/logo.js', './js/sound.js', './assets/images/play01-logo.webp', './assets/images/play01-quer.webp', './assets/images/play01-logo-hell.webp', './assets/images/play01-quer-hell.webp', './assets/images/hero-riff.webp', './assets/images/hero-riff-hell.webp', './assets/images/sound-amp.webp', './assets/images/sound-amp-hell.webp', './assets/images/sound-amp-720.webp', './assets/images/sound-amp-720-hell.webp', './assets/images/technik-metronom.webp', './assets/images/technik-metronom-720.webp', './assets/images/technik-metronom-720-hell.webp', './assets/images/riff-notizbuch.webp', './assets/images/riff-notizbuch-720.webp', './assets/images/riff-notizbuch-720-hell.webp', './assets/images/songcover.webp', './assets/images/songcover-720.webp', './assets/images/songcover-720-hell.webp', 
  './vendor/fonts/dm-sans-latin-wght-normal.woff2', './vendor/fonts/dm-sans-latin-ext-wght-normal.woff2',
  './reference.html', './ref.css', './js/ref-theorie.js', './js/ref.js', './js/menue.js', './pianova/', './pianova/index.html', './pianova/handbuch.html', './pianova/css/handbuch.css', './pianova/js/handbuch.js', './pianova/js/knoepfe.js', './pianova/css/app.css', './pianova/js/base.js', './pianova/js/songs.js', './pianova/js/songs2.js', './pianova/js/songs3.js', './pianova/js/songs4.js', './pianova/js/griffe.js', './pianova/js/band.js', './pianova/js/kurse.js', './pianova/js/klang.js', './pianova/js/hoeren.js', './pianova/js/eingabe.js', './pianova/js/import.js', './pianova/js/noten.js', './pianova/js/studio.js', './pianova/js/beispiel.js', './pianova/js/haltung.js', './pianova/js/figur.js', './pianova/js/haende.js', './pianova/js/haende-modell.js', './vendor/three/three-haende.min.js', './pianova/js/stimme.js', './pianova/stimme/pico.json', './pianova/stimme/pico.bin', './pianova/stimme/emma.bin', './pianova/stimme/emma.json', './pianova/stimme/familie.bin', './pianova/js/pico-texte.js', './pianova/js/pico.js', './pianova/js/weltkarte.js', './pianova/assets/worldmap/worldmap-background.webp', './pianova/assets/worldmap/worldmap-background-hell.webp', './pianova/assets/worldmap/toninsel.webp', './pianova/assets/worldmap/rhythmuswald.webp', './pianova/assets/worldmap/melodieberge.webp', './pianova/assets/worldmap/akkordstadt.webp', './pianova/assets/worldmap/songuniversum.webp', './pianova/assets/worldmap/icons/toninsel.webp', './pianova/assets/worldmap/icons/rhythmuswald.webp', './pianova/assets/worldmap/icons/melodieberge.webp', './pianova/assets/worldmap/icons/akkordstadt.webp', './pianova/assets/worldmap/icons/songuniversum.webp', './pianova/assets/worldmap/pico/pico-weltkarte.webp', './pianova/assets/worldmap/schwarzeinseln.webp', './pianova/assets/worldmap/bandbuehne.webp', './pianova/assets/worldmap/wolken/wolkenhafen.webp', './pianova/assets/worldmap/wolken/trommelwolken.webp', './pianova/assets/worldmap/wolken/regenbogen.webp', './pianova/assets/worldmap/wolken/wolkenschloss.webp', './pianova/assets/worldmap/wolken/sternwarte.webp', './pianova/assets/worldmap/wolken/himmelsbuehne.webp', './pianova/assets/worldmap/wolken/pico-ballon.webp', './pianova/assets/worldmap/wolken/hintergrund-dunkel.webp', './pianova/assets/worldmap/wolken/hintergrund-hell.webp', './pianova/assets/worldmap/icons/schwarzeinseln.webp', './pianova/assets/worldmap/icons/bandbuehne.webp', './pianova/js/wolken.js', './pianova/js/sterne.js', './pianova/assets/worldmap/sterne/mondtreppe.webp', './pianova/assets/worldmap/sterne/walzerplanet.webp', './pianova/assets/worldmap/sterne/schattenplanet.webp', './pianova/assets/worldmap/sterne/funkelplanet.webp', './pianova/assets/worldmap/sterne/sternenpost.webp', './pianova/assets/worldmap/sterne/galaxiebuehne.webp', './pianova/assets/worldmap/sterne/pico-rakete.webp', './pianova/assets/worldmap/sterne/hintergrund-dunkel.webp', './pianova/assets/worldmap/sterne/hintergrund-hell.webp', './pianova/js/kids.js', './pianova/js/app.js', './pianova/bilder/hero.webp', './pianova/bilder/hero-hell.webp', './pianova/bilder/pico-hallo.webp', './pianova/bilder/pico-lob.webp', './pianova/bilder/kids-magical-background.webp', './pianova/bilder/kids-magical-background-hell.webp', './pianova/bilder/pico-begeistert.webp', './pianova/bilder/pico-denk.webp', './pianova/bilder/pico-jubel.webp', './pianova/bilder/pico-weihnachten.webp', './pianova/bilder/pico-karneval.webp', './pianova/bilder/pico-martin.webp', './pianova/bilder/pico-ostern.webp', './pianova/bilder/kurse.webp', './pianova/bilder/kurse-640.webp', './pianova/bilder/kurse-640-hell.webp', './pianova/bilder/songs.webp', './pianova/bilder/songs-640.webp', './pianova/bilder/songs-640-hell.webp', './pianova/bilder/pop.webp', './pianova/bilder/pop-640.webp', './pianova/bilder/pop-640-hell.webp', './pianova/bilder/klassiker.webp', './pianova/bilder/klassiker-640.webp', './pianova/bilder/klassiker-640-hell.webp', './pianova/bilder/eigene.webp', './pianova/bilder/eigene-640.webp', './pianova/bilder/eigene-640-hell.webp', './pianova/bilder/uebungen.webp', './pianova/bilder/uebungen-640.webp', './pianova/bilder/uebungen-640-hell.webp',
  './icons/play01-180.png', './icons/play01-192.png', './icons/play01-512.png', './icons/play01-64.png'
];

const DATEI = new Set(SHELL.map((x) => new URL(x, self.location).href));
const holen = (x) => new Request(x, { cache: 'no-cache' }); // beim Server nachfragen, Unverändertes kommt nicht noch einmal
// Alle Dateien eines Builds gehören zusammen. Liefert der Server kurz nach dem Livestellen noch die alten, bricht das Laden ab und der Browser versucht es später wieder
const pruefe = async (c) => { const r = await c.match('./js/app.js'), t = r ? await r.text() : ''; if (!t.includes(`APP_VERSION = '${CACHE.slice(6)}'`)) { await caches.delete(CACHE); throw new Error('Build noch nicht verteilt'); } };

// Eine neue Version lädt im Hintergrund und wartet dann. Eingeschaltet wird sie auf „Wer spielt?“ (js/offline.js), nie mitten im Üben
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map(holen)).then(() => pruefe(c))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const fehlend = async (c) => { const da = new Set((await c.keys()).map((r) => r.url)); return [...DATEI].filter((u) => !da.has(u)); };
self.addEventListener('message', (event) => {
  const art = event.data, port = event.ports[0];
  if (art === 'einschalten') self.skipWaiting();
  if (art === 'stand' && port) event.waitUntil(caches.open(CACHE).then(fehlend).then((f) => port.postMessage({ fehlt: f.length })));
  if (art === 'laden' && port) event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of await fehlend(c)) try { await c.add(holen(u)); } catch (e) { /* bleibt offen und wird mitgezählt */ }
    port.postMessage({ fehlt: (await fehlend(c)).length });
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), adresse = url.origin + url.pathname;
  if (url.origin !== self.location.origin) return;
  // Die Einstellungen im Keyboard lesen hier die Version: die laufende, nicht die neueste
  if (adresse === self.location.origin + self.location.pathname) { event.respondWith(new Response(`const VERSION = '${VERSION}';`, { headers: { 'Content-Type': 'text/javascript' } })); return; }
  if (!DATEI.has(adresse)) { // Songpakete und Fremdes: direkt aus dem Netz. Eine unbekannte Seite führt ohne Netz zum Start
    if (req.mode === 'navigate') event.respondWith(fetch(req).catch(() => caches.open(CACHE).then((c) => c.match(url.pathname.includes('/pianova') ? './pianova/index.html' : './index.html'))));
    return;
  }

  // Erst das Gerät, dann das Netz: startet sofort, auch bei schlechtem WLAN und offline
  event.respondWith(caches.open(CACHE).then(async (c) => {
    const da = await c.match(adresse); if (da) return da;
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) event.waitUntil(c.put(adresse, res.clone()).catch(() => {}));
    return res;
  }));
});
