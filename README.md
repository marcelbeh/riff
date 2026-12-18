# RIFF – persönliches Gitarren-Übungsstudio

Web-App, für den Mac optimiert, auch für iPad und iPhone. Design „Petrol & Gold“ (Entwurf in Claude Design).

- **Übersicht:** John Mayer Guitar Bootcamp mit Taktleiste, Wochenfokus, vier Tagesblöcken und Trainingsplan in fünf Phasen.
- **Sechs Versionen:** Ganzer Song, Intro, Take 2, Solo, Rhythmus und Outro, umschaltbar im Practice Studio. Der ganze Song steht in `content/songs.json`. Die anderen fünf liegen verschlüsselt in `content/pack/` (AES-GCM) und werden einmal pro Gerät per Freischalt-Link geöffnet (`js/pack.js`).
- **Interaktive Tab:** RIFF liest Bundzahlen, Rhythmus, Akkorde, Anschlag und Spieltechniken auf dem Gerät aus dem Tab-PDF und zeichnet sie im eigenen Stil. Läuft mit dem Backing-Track mit, Note antippen = hinspringen, über Takte ziehen = Loop, Mitspiel-Gitarre per Regler.
- **Tempo-Leiter:** fünf saubere Durchgänge in Folge, dann wechselt RIFF zur nächsten Tempo-Version.
- **Sound:** ToneX-Startwerte für Clean und Lead, eigene Werte werden gespeichert.
- **Song-Studio (Üben):** mitlaufendes Tab (Takte werden im PDF erkannt), Loop von–bis, Passagen, Taktraster, Tempo-Versionen, Einzähler, Metronom, Taktleiste; iPhone mit Bottom Sheet; maximierbar.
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
| `js/app.js` | Ansichten: Übersicht, Practice Studio, Song-Dialog, Einstellungen |
| `js/audio.js` | Audio-Engine (Web Audio): Wiedergabe, Loop, Einzähler, Metronom, Tempo-Wechsel |
| `js/grid.js` | Taktraster: Umrechnung Takt ↔ Sekunden |
| `js/pdfview.js` | PDF-Anzeige mit PDF.js (vom CDN, danach offline zwischengespeichert) |
| `js/bootcamp.js` | Übersicht, Trainingsplan, vorinstallierte Songs (`content/songs.json`) |
| `js/sound.js` | Sound-Seite |
| `js/tabread.js`, `js/tabglyphs.js` | Tab-Leser: PDF → Noten |
| `js/tabplay.js` | interaktive Tab-Anzeige |
| `js/guitar.js` | Mitspiel-Gitarre |
| `js/db.js` | lokaler Speicher (IndexedDB) |
| `sw.js` | Service Worker für Offline-Betrieb |

## Voraussetzungen an die Backing-Tracks

Alle Tempo-Versionen eines Songs haben dasselbe Arrangement und ein festes Tempo. Dann reichen pro Track zwei Werte (Tempo und Beginn von Takt 1), um jede Stelle in jede Version umzurechnen.
