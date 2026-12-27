# Weltkarte – Bilder

Die Weltkarte (`pianova/js/weltkarte.js`) ist fertig gebaut und zeigt neutrale Platzhalter, solange ein Bild fehlt.
Beschriftungen, Sterne, Fortschritt, Schlösser, Wege und Buttons kommen aus HTML/CSS und gehören **nicht** ins Bild.

## So kommt ein Bild hinein

1. Datei in diesen Ordner legen (Name wie unten).
2. In `pianova/js/weltkarte.js` den Pfad in `DA` eintragen, z. B. `const DA = new Set([A + 'toninsel.webp']);`
3. In `sw.js` unter `SHELL` ergänzen und die Cache-Version erhöhen.

## Benötigte Bilder

| Datei | Inhalt | Format |
|---|---|---|
| `worldmap-background.webp` | Landschaft ohne Inseln, ohne Text | 2400 × 1350 (16:9), WebP; Motiv mittig, Ränder dürfen auf Hochformat beschnitten werden |
| `toninsel.webp` | Insel freigestellt, transparenter Hintergrund, ohne Schrift | ca. 1000 × 750 (4:3), WebP mit Alpha |
| `rhythmuswald.webp` | wie oben | wie oben |
| `melodieberge.webp` | wie oben | wie oben |
| `akkordstadt.webp` | wie oben | wie oben |
| `schwarzeinseln.webp` (ab v126) | Welt 6, schwarze Tasten, geliefert und eingetragen (v131) | wie oben, Lage in `P.WELTEN` unter `quer`/`hoch` anpassen |
| `bandbuehne.webp` (ab v130) | Welt 7, Spielen mit Band, geliefert und eingetragen (v131) | wie oben |
| `songuniversum.webp` | wie oben | wie oben |
| `icons/toninsel.webp` … `icons/songuniversum.webp` | Welt-Icon je Insel, quadratisch | 256 × 256, WebP |
| `pico/pico-weltkarte.webp` | Pico (Waschbär) als Entdecker mit Rucksack und Fliegerbrille, winkend (geliefert, freigestellt) | 600 × 813, WebP mit Alpha |
| `decorations/…` | optionale freigestellte Deko | WebP mit Alpha |

Fehlt `pico-weltkarte.webp`, nutzt die Karte die vorhandenen Pico-Posen aus `pianova/bilder/`.

## Wolkenreich (zweite Karte)

Ordner `wolken/`: sechs Inseln (800 Pixel breit, freigestellt), `pico-ballon.webp`, `hintergrund-dunkel.webp` und `hintergrund-hell.webp` (1672 × 941, Berge und Wolken an derselben Stelle). Mit ChatGPT nach den Vorlagen der ersten Karte erstellt, 27.12.2026.

## Sternenreise (dritte Karte, noch nicht eingebaut)

Ordner `sterne/`: sechs Planeten (800 Pixel breit, freigestellt), `pico-rakete.webp` (Pico im Astronautenanzug), `hintergrund-dunkel.webp` und `hintergrund-hell.webp` (1672 × 941). Mit ChatGPT nach den Vorlagen der ersten Karte erstellt, 27.12.2026. Beim Einbau in `DA` (`weltkarte.js`) und `SHELL` (`sw.js`) eintragen.
