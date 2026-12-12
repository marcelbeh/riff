# RIFF – persönliches Gitarren-Übungsstudio

Web-App für iPad und iPhone, Designsprache „Raster“ (Studio hell, Bühne dunkel, Blau = aktiv).

- **Heute:** Zeitwahl (15/30/60 Min), Übungsplan aus deinen Passagen (Aufwärmen, Wiederholung, Baustelle, Durchlauf), Übungszeit der Woche.
- **Bibliothek:** Songs als Kacheln (iPad) bzw. Liste (iPhone); „Song hinzufügen“ mit Tab-PDF und Backing-Tracks, Tempo aus dem Dateinamen (`Intro_70bpm.mp3`).
- **Song-Studio (Üben):** mitlaufendes Tab (Takte werden im PDF erkannt), Loop von–bis, Passagen, Taktraster, Tempo-Versionen, Einzähler, Metronom, Taktleiste; iPhone mit Bottom Sheet; maximierbar.
- **Songbook:** ganzer Song mit Songablauf (Songteile aus dem PDF), Backing-Track optional.
- **Fortschritt / Tagebuch:** Vorstufe – Tempo-Kurven und Aufnahmen folgen mit dem Fokus-Modus.
- **Pedal/Tastatur:** Leertaste oder → = Start/Stopp, ← = zurück zum Loop- bzw. Taktanfang, F = maximieren.

Alle Daten (Songs, PDFs, Audio) bleiben lokal auf dem Gerät (IndexedDB). Kein Konto, kein Server.

## Auf dem iPad testen

1. Repo bei [Vercel](https://vercel.com) oder [Netlify](https://netlify.com) importieren. Kein Build-Schritt nötig: Framework „Other“, Ausgabeordner = Projektwurzel.
2. Die Adresse auf dem iPad in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
3. Die App vom Home-Bildschirm starten (nur dann bleiben die Daten dauerhaft gespeichert).

Lokal: `python3 -m http.server 8000` im Projektordner, dann `http://localhost:8000`.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `js/app.js` | Ansichten: Bibliothek, Song-Dialog, Song-Studio |
| `js/audio.js` | Audio-Engine (Web Audio): Wiedergabe, Loop, Einzähler, Metronom, Tempo-Wechsel |
| `js/grid.js` | Taktraster: Umrechnung Takt ↔ Sekunden |
| `js/pdfview.js` | PDF-Anzeige mit PDF.js (vom CDN, danach offline zwischengespeichert) |
| `js/db.js` | lokaler Speicher (IndexedDB) |
| `sw.js` | Service Worker für Offline-Betrieb |

## Voraussetzungen an die Backing-Tracks

Alle Tempo-Versionen eines Songs haben dasselbe Arrangement und ein festes Tempo. Dann reichen pro Track zwei Werte (Tempo und Beginn von Takt 1), um jede Stelle in jede Version umzurechnen.
