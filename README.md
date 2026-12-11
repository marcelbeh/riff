# RIFF – persönliches Gitarren-Übungsstudio

Web-App für das iPad (10. Generation, Querformat). Ausbaustufe 1 „Spielbar“:

- **Bibliothek:** Songs anlegen mit Tab-PDF und Backing-Tracks in mehreren Tempo-Versionen.
- **Import:** Das Tempo wird aus dem Dateinamen gelesen (`Intro_70bpm.mp3`, `Song 65 BPM.wav`), sonst von Hand eingetragen.
- **Song-Studio:** PDF-Anzeige, Player, Wechsel der Tempo-Version **an derselben Stelle im Song**.
- **Loop nach Takten** mit Einzähler und Metronom, Passagen speichern.
- **Taktraster:** pro Track festlegen, wo Takt 1 beginnt („Jetzt = Takt 1“ beim Abspielen, dann fein nachstellen).
- **Pedal/Tastatur:** Leertaste oder → = Start/Stopp, ← = zurück zum Loop- bzw. Taktanfang.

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
