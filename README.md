# PLAY 01 – Your Music. Your Journey.

Eine App, ein Name, zwei Instrumente: persönliches Übungsstudio für Gitarre und Keyboard. Früher „Tonlauf“, „Riff“, „Continuum“ und „Pianova“.

Web-App, für den Mac optimiert, auch für iPad und iPhone. Design „PLAY 01“: Tiefschwarz und Anthrazit, Verlauf von Kupfer über Magenta nach Violett, Schrift warmweiß.

- **Heute:** Startseite mit einem Tagesplan (10 Minuten bis 2 Stunden, mit Pausen-Timer) aus Hals-Trainer, Kursen, Song und Lick.
- **Kurse:** Theorie (zwölf Einheiten samt CAGED) und Praxis (acht Einheiten), jedes Thema einmal. Dazu ein Check „Was sitzt schon?“, Zusatz zum Nachschlagen und der Hals-Trainer. Bewusst ohne Superkräfte und Konfetti.
- **Sechs Tabs:** The Scientist (Coldplay, Melodie) und fünf Fassungen von Slow Dancing: Andy Hillier (Kurzfassung, mit eigener PLAY-01-Band als Backing-Track), Take 2 (Hedberg), Solo, iSlash (Rhythmusgitarre) und Zero2Hero (kompletter Song), umschaltbar im Practice Studio. Alle Tabs und Tracks liegen verschlüsselt in `content/pack/` (AES-GCM) und werden einmal pro Gerät per Freischalt-Link geöffnet (`js/pack.js`).
- **Interaktive Tab:** PLAY 01 zeichnet Bundzahlen, Rhythmus, Akkorde, Anschlag und Spieltechniken im eigenen Stil. Läuft mit dem Backing-Track mit, Note antippen = hinspringen, über Takte ziehen = Loop, Mitspiel-Gitarre per Regler.
- **Tempo-Leiter:** fünf saubere Durchgänge in Folge, dann wechselt PLAY 01 zur nächsten Tempo-Version.
- **Sound:** ToneX-Startwerte für Clean und Lead, eigene Werte werden gespeichert.
- **Song-Studio (Üben):** mitlaufendes Tab, Loop von–bis, Passagen, Taktraster, Tempo-Versionen, Einzähler, Metronom, Taktleiste; iPhone mit Bottom Sheet; maximierbar.
- **Fortschritt:** Übungszeit aus allen Bereichen, Kurse, Sterne, Licks, Takte, Meilensteine und Notizen.
- **Datensicherung:** Fortschritt als Datei sichern und auf anderen Geräten zusammenführen (Einstellungen).
- **Profile:** Beim Öffnen fragt `wer.html` „Wer spielt?“. Es gibt vier Profile: eines für Gitarre und Keyboard, eines nur fürs Keyboard und zwei mit je einem eigenen Kids-Bereich. Jedes Profil hat einen eigenen Stand, die Speichernamen stehen in `js/wer.js`. Nur bei Profil 1 zählen beide Instrumente in eine Übungszeit. Rückkehr innerhalb von 10 Minuten geht ohne neue Auswahl. Alles dazu steht in `js/wer.js`, das auf jeder Seite als erstes Skript laufen muss.
- **Pedal/Tastatur:** Leertaste oder → = Start/Stopp, ← = zurück zum Loop- bzw. Taktanfang, F = maximieren.
- **Instrumenten-Schalter:** wechselt zum Keyboard, technisch im Ordner `pianova/` (Ordner, Speichernamen `pianova.*` und Sicherungs-Kennung `continuum` nicht umbenennen, daran hängen gespeicherte Daten). Gleicher Look in den Farben von PLAY 01 (Schwarz, Anthrazit, Orange, Kupfer, Violett, Warmweiß), Kupfer = linke Hand, Violett = rechte Hand; eigene Bilder in `pianova/bilder/`. Übungszeit, Tage und Datensicherung sind gemeinsam.

Alle Daten (Fortschritt, Audio) bleiben lokal auf dem Gerät (IndexedDB). Kein Konto, kein Server.

## Auf dem iPad testen

1. Repo bei [Vercel](https://vercel.com) oder [Netlify](https://netlify.com) importieren. Kein Build-Schritt nötig: Framework „Other“, Ausgabeordner = Projektwurzel.
2. Die Adresse auf dem iPad in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
3. Die App vom Home-Bildschirm starten (nur dann bleiben die Daten dauerhaft gespeichert).

Lokal: `python3 -m http.server 8000` im Projektordner, dann `http://localhost:8000`.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `tokens.css` | gemeinsame Gestaltungswerte (Farben, Radien, Schriftgrößen, Abstände, Schatten), auf jeder Seite zuerst geladen |
| `js/app.js` | Ansichten: Übersicht, Practice Studio, Song-Dialog, Einstellungen |
| `js/audio.js` | Audio-Engine (Web Audio): Wiedergabe, Loop, Einzähler, Metronom, Tempo-Wechsel |
| `js/grid.js` | Taktraster: Umrechnung Takt ↔ Sekunden |
| `js/bootcamp.js` | Startseite „Heute“, Songabschnitte, Meilensteine |
| `js/plan.js` | Zeitvorgabe pro Tag (10 Minuten bis 2 Stunden) samt Pausen |
| `js/timer.js` | Pausen-Timer |
| `js/fortschritt.js` | Seite Fortschritt |
| `js/schutz.js` | läuft auf jeder Seite zuerst: Schutzkopien, hält bei beschädigten Ständen an, meldet Fehlendes und vollen Speicher |
| `tools/daten.py` | Test: Update verändert keinen Stand, Sicherungen kommen vollständig zurück |
| `js/sicherung.js` | Sicherung als Datei, Einspielen, Zusammenführen |
| `js/lessons.js`, `js/theorie.js` | Reihenfolge der Kurse, Song-Hilfen und ältere Einheiten |
| `js/kurs-theorie.js`, `js/kurs-praxis.js` | Inhalte der beiden Kurse, dazu die fünf CAGED-Formen |
| `js/hals.js` | Hals-Trainer: Spiel fürs ganze Griffbrett mit Erklärung vor jedem Töne-Level, Teil der Kursseite |
| `js/school.js` | Übersicht, Check und Ablauf der Kurse |
| `js/sound.js` | Werkzeuge: Sound |
| `js/pack.js` | verschlüsselte Tabs und Tracks freischalten und laden |
| `js/tabplay.js` | interaktive Tab-Anzeige |
| `js/guitar.js` | Mitspiel-Gitarre |
| `assets/klang/` | Aufnahmen für die Mitspiel-Gitarre: FreePats „FSBS Electric Guitar Clean #1“, Lizenz CC0, https://freepats.zenvoid.org, gekürzt und in der Lautstärke angeglichen |
| `js/urlaub.js`, `js/ohr.js` | Urlaubsmodus (Tagesplan ohne Gitarre) und Hör-Training |
| `js/eigen.js` | eigenen Backing-Track oder eigene Tab als Paket auf dem Gerät einspielen |
| `pianova/` | Keyboard-Bereich, eigenständig: Kurse, Songs, Übungen, Studio mit fallenden Tönen. Teilt nur `riff.practice` und die Sicherung mit PLAY 01 |
| `pianova/js/band.js`, `songs3.js` | Begleitband (Schlagzeug, Bass, Fläche, im Browser erzeugt) und ganze Songs mit Teilen; nur Akkorde und Ablauf, keine Melodien oder Texte |
| `pianova/js/beispiel.js`, `haende.js`, `haende-modell.js` | „Beispiel ansehen“ (nur Erwachsene): 3D-Hände spielen Aufgaben aus Kursen und Fingerübungen vor. `haende.js` berechnet die Bewegung aus Noten und Fingersatz, geladen wird erst beim Antippen |
| `vendor/three/` | three.js 0.170 (MIT), auf das Nötige verkleinert, mit esbuild gebaut |
| `tools/haende.py` | Test: Beispiele mit Händen, Fingerkuppen auf den Tasten, Kids ohne Knopf, Lernstand unverändert |
| `pianova/js/songs4.js` | Lieder mit Melodie, linker Hand und Band; nur gemeinfreie Melodien und eigene Stücke |
| `wer.html`, `wer.css`, `js/wer.js` | Profile: Auswahlseite, Profilknopf, Zuordnung der Stände |
| `tools/kurse.py` | Test: beide Kurse, Griffe rechnerisch geprüft, alle 20 Einheiten durchgespielt, Check |
| `tools/profile.py` | Test: Stände getrennt, Sicherung vollständig |
| `tools/fenster.py` | Test: dieselbe Person in zwei Fenstern, kein Fortschritt geht verloren |
| `tools/unterbrechung.py` | Test: Übungen gehen nach Wechsel oder Schließen an derselben Stelle weiter |
| `tools/online.py`, `tools/online-server.mjs` | Test: Online-Speicher mit mehreren Geräten gegen ein lokales Postgres |
| `server/online-stand.sql` | Tabellen und Zugriffsregeln des Online-Speichers (Supabase) |
| `js/instrument.js` | Schalter zwischen Gitarre und Keyboard |
| `js/db.js` | lokaler Speicher (IndexedDB) |
| `sw.js` | Service Worker für Offline-Betrieb: Dateien kommen zuerst vom Gerät. Eine neue Version lädt im Hintergrund und wird auf „Wer spielt?“ eingeschaltet. Jede Änderung braucht deshalb einen höheren Build |
| `js/offline.js` | schaltet neue Versionen ein, Anzeige „Offline bereit“ in den Einstellungen |
| `tools/offline.py` | Test: Start ohne Netz und bei hängendem WLAN, Update, Anzeige, nachladen |

## Versionen

Sichtbar ist die Version (2.1 oder 2.1.1), für die Technik zählt daneben der Build (182) stur hoch.

- **Vorn** (3.0): großer Umbruch. **Mitte** (2.2): neue Funktion oder Verbesserung. **Hinten** (2.1.1): nur Fehler behoben.
- Auf Zweigen gibt es keine Versionsnummer, nur `python3 tools/release.py bump` für den Build.
- Die Version entsteht direkt vor dem Livestellen: `python3 tools/release.py version gross|neu|fehler`. Sie steht am Ende der ersten Zeile der Commit-Nachricht, z. B. `(2.1, Build 182)`, und als Marke `v2.1` auf GitHub.
- Bis Build 178 hieß die Version wie der Build (1.78). Mit 2.0 beginnt die neue Zählung.

## Voraussetzungen an die Backing-Tracks

Alle Tempo-Versionen eines Songs haben dasselbe Arrangement und ein festes Tempo. Dann reichen pro Track zwei Werte (Tempo und Beginn von Takt 1), um jede Stelle in jede Version umzurechnen.
