#!/usr/bin/env python3
"""PLAY 01: Test für selbst geladene Songs: Badge „MIDI“ in der Songliste, auch bei früher geladenen und nach der Sicherung.

  python3 tools/eigene.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []
SPUR = bytes([0, 0x90, 60, 80, 0x60, 0x80, 60, 0, 0, 0x90, 64, 80, 0x60, 0x80, 64, 0, 0, 0xFF, 0x2F, 0])
MIDI = b'MThd' + bytes([0, 0, 0, 6, 0, 0, 0, 1, 0, 0x60]) + b'MTrk' + len(SPUR).to_bytes(4, 'big') + SPUR
XML = b"""<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Klavier</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration></note></measure></part></score-partwise>"""
LISTE = "() => Object.fromEntries([...document.querySelectorAll('.song')].map((e) => [e.querySelector('b').textContent, !!e.querySelector('.midi')]))"


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{str(mehr)[:400]}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        start = "localStorage.setItem('play01.eingabe', 'touch'); sessionStorage.setItem('play01.wer', 'caro'); sessionStorage.setItem('play01.aktiv', Date.now())"
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}); await ctx.add_init_script(start)
        q = await ctx.new_page(); q.on('pageerror', lambda e: ok(False, 'JavaScript-Fehler', e))

        async def eigene(s):
            await s.goto(BASE + 'pianova/#start'); await s.reload(); await s.goto(BASE + 'pianova/#songs'); await s.wait_for_timeout(500)
            await s.click('.cats [data-c=e]'); return await s.evaluate(LISTE)
        await eigene(q)
        for name, art, daten in [('Mein Midi.mid', 'audio/midi', MIDI), ('Meine Noten.musicxml', 'application/xml', XML)]:
            await q.goto(BASE + 'pianova/#songs'); await q.wait_for_timeout(300); await q.click('.cats [data-c=e]')
            await q.set_input_files('#datei', files=[{'name': name, 'mimeType': art, 'buffer': daten}]); await q.click('[data-ok]'); await q.wait_for_timeout(400)
        # Früher geladen: ohne Feld „quelle“
        await q.evaluate("""() => { const n = [{ h: 'r', m: 60, b: 0, d: 1, f: 1 }], s = { bpm: 90, beats: 4, pick: 0, flat: false, end: 4, notes: n };
          const d = Date.now; Date.now = () => d() + 5000; P.own.add({ ...s, title: 'Altes Midi', by: 'Eigene Datei' }); Date.now = () => d() + 9000; P.own.add({ ...s, title: 'Alte Noten', by: 'Franz Schubert' }); Date.now = d; }""")
        soll = {'Mein Midi': True, 'Meine Noten': False, 'Altes Midi': True, 'Alte Noten': False}
        ist = await eigene(q); ok(ist == soll, 'Badge bei Songs aus MIDI-Dateien, nicht bei Notendateien', ist)
        await q.click('.cats [data-c=a]'); await q.fill('#suche', 'Elise'); ist = await q.evaluate(LISTE)
        ok(ist == {'Für Elise (Anfang)': False, 'Für Elise, ganzes Stück': True}, 'Eingebaut: nur „Für Elise, ganzes Stück“', ist)
        await q.fill('#suche', ''); ok(await q.evaluate("P.SONGS.filter((s) => P.ausMidi(s)).length") == 1, 'Kein anderer eingebauter Song trägt das Badge')
        ok(await q.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Am iPhone läuft nichts über den Rand')
        # Sicherung auf ein leeres Gerät
        d = await q.evaluate("import(new URL('../js/sicherung.js', location.href).href).then((m) => m.collect()).then((d) => JSON.stringify(d))")
        neu = await b.new_context(); await neu.add_init_script(start); z = await neu.new_page(); await z.goto(BASE + 'pianova/#start'); await z.wait_for_timeout(500)
        await z.evaluate("(t) => import(new URL('../js/sicherung.js', location.href).href).then((m) => m.restore(JSON.parse(t)))", d)
        ist = await eigene(z); ok(ist == soll, 'Badge bleibt nach dem Einspielen der Sicherung', ist)
        await b.close()
    print('\nAlles in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler'); sys.exit(bool(FEHLER))

asyncio.run(main())
