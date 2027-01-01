#!/usr/bin/env python3
"""PLAY 01: Eigene Gitarren-Songs (.continuum mit Tab und Tracks): laden, wählen, neu laden, entfernen.

  python3 tools/songdatei.py [Basis-URL]      Standard: http://localhost:8123/riff/

Arbeitet nur mit erfundenen Testnoten und Testtönen.
"""
import asyncio
import io
import json
import math
import os
import struct
import sys
import wave

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []
SONG = 'eigen-g-test'
STAND = """() => new Promise((ja) => { const r = indexedDB.open('riff'); r.onsuccess = () => { const d = r.result, t = d.transaction(['songs', 'files']);
  const s = t.objectStore('songs').get('eigen-g-test'), f = t.objectStore('files').getAllKeys(); t.oncomplete = () => { d.close(); ja({ song: s.result || null, files: f.result }); }; }; })"""


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{str(mehr)[:400]}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


def ton(sek=12):
    b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
        w.writeframes(b''.join(struct.pack('<h', int(9000 * math.sin(2 * math.pi * 220 * i / 8000))) for i in range(8000 * sek)))
    return b.getvalue()


def datei(titel='Testlied', song=SONG):
    takt = {'ev': [{'t': 0, 'd': 16, 'n': [{'s': 2, 'f': '5'}]}, {'t': 16, 'd': 16, 'n': [{'s': 2, 'f': '5', 'tie': True, 'ghost': True}]}], 'ch': []}
    m = ton()
    kopf = json.dumps({'kind': 'song', 'song': song, 'title': titel, 'artist': 'Test', 'orig': 72, 'tab': {'bars': [takt] * 4},
                       'sections': [{'name': 'Teil <b>', 'from': 1, 'to': 4}],
                       'tracks': [{'bpm': b, 'offset': .5, 'size': len(m), 'name': f'{b} BPM'} for b in (60, 72)]}).encode()
    return {'name': 'test.continuum', 'mimeType': 'application/octet-stream', 'buffer': b'CNTM1\n' + struct.pack('<I', len(kopf)) + kopf + m + m}


async def main():
    async with async_playwright() as p:
        kw = {'args': ['--autoplay-policy=no-user-gesture-required']}
        if os.environ.get('CHROME'):
            kw['executable_path'] = os.environ['CHROME']
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, service_workers='block')
        await ctx.add_init_script("localStorage.setItem('play01.eingabe', 'touch'); sessionStorage.setItem('play01.wer', 'marcel'); sessionStorage.setItem('play01.aktiv', Date.now())")
        q = await ctx.new_page(); q.on('pageerror', lambda e: ok(False, 'JavaScript-Fehler', e)); q.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await q.goto(BASE + '#/home'); await q.wait_for_timeout(500)
        # Eine Grundfassung, damit sich ohne Freischalt-Code ein Studio öffnen lässt
        await q.evaluate("""() => new Promise((ja) => { const r = indexedDB.open('riff'); r.onupgradeneeded = () => { for (const n of ['songs', 'files']) r.result.createObjectStore(n, { keyPath: 'id' }); };
          r.onsuccess = () => { const t = r.result.transaction('songs', 'readwrite'); t.objectStore('songs').put({ id: 'sdiabr', tracks: [], passages: [], sections: [], tab: { bars: [{ bar: 1, ev: [{ t: 0, d: 32, n: [] }], ch: [] }] } }); t.oncomplete = () => { r.result.close(); ja(); }; }; })""")
        await q.goto(BASE + '#/song/sdiabr/ueben'); await q.wait_for_selector('#songFile', state='attached')
        await q.set_input_files('#songFile', files=[datei()])
        await q.wait_for_url(f'**/#/song/{SONG}/ueben'); await q.wait_for_timeout(1200)
        ok(await q.inner_text('.s-title .t') == 'Testlied', 'Titel des eigenen Songs steht oben')
        ok(await q.locator('#tab .tp-ev').count() == 8, 'Tab wird gezeichnet')
        ok(await q.locator('.ver a[aria-current] b').inner_text() == 'Testlied', 'Song steht in der Auswahl')
        ok(await q.locator('[data-act=tempo]').count() == 2, 'Beide Tempi sind da')
        s = await q.evaluate(STAND); ok(s['song']['sections'][0]['name'] == 'Teil <b>' and await q.locator('#ribbon b').count() == 0, 'Namen aus der Datei werden nur als Text gezeigt', s)
        await q.click('#tab .tp-num[data-num="2"]'); await q.wait_for_timeout(300)
        await q.evaluate("() => document.querySelector('[data-act=save-passage]').click()"); await q.wait_for_timeout(600)
        vorher = await q.evaluate(STAND)
        await q.set_input_files('#songFile', files=[datei('Testlied neu')]); await q.wait_for_timeout(1200)
        s = await q.evaluate(STAND)
        ok(s['song']['title'] == 'Testlied neu' and len(s['song']['passages']) == len(vorher['song']['passages']), 'Erneut laden ersetzt den Song, Passagen bleiben', s)
        ok(len(s['files']) == 2, 'Alte Audiodateien sind weg', s['files'])
        await q.set_input_files('#songFile', files=[datei(song='sdiabr')]); await q.wait_for_timeout(600)
        ok((await q.evaluate(STAND))['song']['title'] == 'Testlied neu' and 'sdiabr' not in await q.evaluate("location.hash"), 'Eine Datei kann keine feste Fassung überschreiben')
        await q.reload(); await q.wait_for_timeout(1200)
        ok(await q.inner_text('.s-title .t') == 'Testlied neu', 'Nach Neuladen noch da')
        await q.evaluate("() => document.querySelector('[data-act=song-weg]').click()"); await q.wait_for_timeout(1500)
        s = await q.evaluate(STAND)
        ok(s['song'] is None and not s['files'], 'Entfernen löscht Song und Dateien', s)
        await q.wait_for_selector('.mz-w')
        ok(q.url.endswith('#/songs') and await q.locator(f'a.mz[href*="{SONG}"]').count() == 0 and await q.locator('a.mz[href*="/song/sdiabr/"]').count() >= 1, 'Danach die Songliste: eigener Song weg, feste Fassung da')
        await b.close()
    print('\nAlles in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler'); sys.exit(bool(FEHLER))

asyncio.run(main())
