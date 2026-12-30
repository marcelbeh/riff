#!/usr/bin/env python3
"""PLAY 01: Backing-Tracks der Gitarre. Verschwinden die Audiodateien vom Gerät, lädt die App sie neu.

  python3 tools/tracks.py [Basis-URL]      Standard: http://localhost:8123/riff/

Arbeitet mit eigenem Testcode, kurzen Testtönen und einer Test-Tab. Die geschützten Pakete werden nicht geöffnet.
"""
import asyncio
import base64
import io
import json
import math
import os
import struct
import sys
import wave

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
K1, K2 = 'A' * 21 + 'A', 'B' * 21 + 'A'
fehler = []


def ok(gut, text):
    print(('OK   ' if gut else 'FEHL ') + text)
    if not gut:
        fehler.append(text)


def ton(hz, sek=20):
    b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
        w.writeframes(b''.join(struct.pack('<h', int(9000 * math.sin(2 * math.pi * hz * i / 8000))) for i in range(8000 * sek)))
    return b.getvalue()


def song(sid, n):
    takt = lambda i: {'bar': i, 'ev': [{'t': 0, 'd': 32, 'n': [{'s': 2, 'f': '5'}]}], 'ch': [], 'fit': 0}
    return {'id': sid, 'title': 'Test', 'artist': 'Test', 'rev': 1, 'orig': 67, 'sections': [{'name': 'Teil', 'from': 1, 'to': 4}],
            'passages': [{'id': 'p1', 'name': 'Teil', 'from': 1, 'to': 4}], 'tab': {'bars': [takt(i) for i in range(1, 5)]},
            'tracks': [{'src': f'content/pack/{n}{b}.bin', 'name': f'{b} BPM', 'bpm': b, 'offset': 0.1} for b in (50, 67)]}


VERSCHLUESSELN = """async ([code, text]) => {
  const b = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('raw', b(code), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b(text)));
  let s = ''; for (const x of [iv, d]) for (let i = 0; i < x.length; i += 8192) s += String.fromCharCode(...x.subarray(i, i + 8192));
  return btoa(s);
}"""
DB = """([was, wert]) => new Promise((ja, nein) => { const r = indexedDB.open('riff'); r.onerror = nein; r.onsuccess = () => {
  const d = r.result, t = d.transaction(['files', 'songs'], 'readwrite'), f = t.objectStore('files'), s = t.objectStore('songs'); let q;
  if (was === 'leeren') f.clear(); if (was === 'zahl') q = f.count(); if (was === 'song') q = s.get(wert); if (was === 'setzen') s.put(wert);
  t.oncomplete = () => { d.close(); ja(q ? q.result : null); }; }; })"""


async def main():
    async with async_playwright() as p:
        kw = {'args': ['--autoplay-policy=no-user-gesture-required']}
        if os.environ.get('CHROME'):
            kw['executable_path'] = os.environ['CHROME']
        b = await p.chromium.launch(**kw)
        roh = {'pack/index.bin': (K1, json.dumps([song('sdiabr', 'a'), {**song('the-scientist', 'a'), 'title': 'The Scientist', 'tab': {'bars': [{'ev': t['ev']} for t in song('x', 'a')['tab']['bars']]}}]).encode())}
        for bpm in (50, 67):
            roh[f'pack/a{bpm}.bin'] = (K1, ton(200 + bpm))
        m = ton(220)
        kopf = json.dumps({'song': 'sdiabr', 'title': 'PLAY 01 Band', 'tracks': [{'bpm': 60, 'offset': .1, 'size': len(m), 'name': 'Band'}]}).encode()
        roh['extra/x.bin'] = (K2, b'CNTM1\n' + struct.pack('<I', len(kopf)) + kopf + m)
        roh['extra/index.bin'] = (K2, json.dumps([{'id': 'b1', 'song': 'sdiabr', 'src': 'x.bin'}]).encode())
        pg = await b.new_page()
        await pg.goto(BASE + 'wer.html')
        dateien = {n: base64.b64decode(await pg.evaluate(VERSCHLUESSELN, [k, base64.b64encode(d).decode()])) for n, (k, d) in roh.items()}
        await pg.close()

        for name, mit_band in [('Studio-Band', False), ('PLAY-01-Band', True)]:
            ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, service_workers='block')
            netz = {'an': True}

            async def liefern(route):
                n = route.request.url.split('/content/')[1].split('?')[0]
                await (route.fulfill(body=dateien[n]) if netz['an'] and n in dateien else route.abort())
            await ctx.route('**/content/**', liefern)
            pg = await ctx.new_page()
            js = []
            pg.on('pageerror', lambda e: js.append(str(e)))
            await pg.goto(BASE + 'wer.html')
            await pg.evaluate("([a, b]) => { sessionStorage.setItem('play01.wer', 'marcel'); sessionStorage.setItem('play01.aktiv', Date.now()); localStorage.setItem('riff.key', a); if (b) localStorage.setItem('riff.key2', b); }", [K1, K2 if mit_band else ''])

            async def oeffnen():
                await pg.goto(BASE + 'wer.html')
                await pg.goto(BASE + 'index.html#/song/sdiabr/ueben')

            async def spielt():
                """Tippt auf Play, sobald der Track offen ist, und sieht nach, ob die Wiedergabe läuft"""
                for _ in range(20):
                    await pg.wait_for_timeout(500)
                    k = pg.locator('[data-act=play]:visible')
                    if not await k.count():
                        continue
                    if await k.first.get_attribute('aria-label') == 'Pause':
                        await pg.wait_for_timeout(2500)  # hängt die Tonausgabe, bricht die App nach 1,5 s ab
                        if await k.first.get_attribute('aria-label') == 'Pause':
                            return True
                    else:
                        await k.first.click()
                return False

            async def leeren():
                await pg.goto(BASE + 'wer.html')
                await pg.evaluate(DB, ['leeren', None])

            await oeffnen()
            ok(await spielt(), f'{name}: Track spielt nach dem Freischalten')
            # Zweiter Song mit demselben Code: eigener Titel, in der Auswahl, spielbar
            await pg.goto(BASE + 'wer.html')
            await pg.goto(BASE + 'index.html#/song/the-scientist/ueben')
            ok(await spielt() and await pg.text_content('.s-title .t') == 'The Scientist' and await pg.locator('.ver-pick option[value=the-scientist]').count() == 1, f'{name}: The Scientist spielt mit demselben Code und zeigt seinen Titel')
            ok('undefined' not in await pg.text_content('#tab'), f'{name}: fehlende Taktnummern werden ergänzt')
            # Eine ältere App hat den Song ohne Taktnummern gespeichert: Beim Öffnen heilen, Markierung läuft mit
            await pg.goto(BASE + 'wer.html')
            alt = await pg.evaluate(DB, ['song', 'the-scientist'])
            for t in alt['tab']['bars']:
                t.pop('bar', None)
            await pg.evaluate(DB, ['setzen', alt])
            await pg.goto(BASE + 'index.html#/song/the-scientist/ueben')
            lief = await spielt()
            try:  # erst nach dem Einzähler wird ein Takt markiert
                await pg.wait_for_selector('#tab .tp-ev.on', state='attached', timeout=12000)
            except Exception:
                lief = False
            ok(lief and 'undefined' not in await pg.text_content('#tab'), f'{name}: ohne Taktnummern gespeicherter Song wird geheilt, Markierung läuft')
            await oeffnen()
            await pg.wait_for_selector('.s-title .t', state='attached')
            ok(await pg.text_content('.s-title .t') == 'Slow Dancing in a Burning Room', f'{name}: Slow Dancing behält seinen Titel')
            s = await pg.evaluate(DB, ['song', 'sdiabr'])
            s['passages'][0]['safe'] = 50
            await pg.goto(BASE + 'wer.html')
            await pg.evaluate(DB, ['setzen', s])
            zahl = await pg.evaluate(DB, ['zahl', None])

            await leeren()
            netz['an'] = False
            await oeffnen()
            await pg.wait_for_timeout(2500)
            ok('nicht neu laden' in await pg.evaluate("document.querySelector('#toast').textContent"), f'{name}: ohne Netz eine verständliche Meldung')
            netz['an'] = True
            await oeffnen()
            ok(await spielt(), f'{name}: gelöschte Dateien werden neu geladen, Track spielt')
            ok(await pg.evaluate(DB, ['zahl', None]) == zahl, f'{name}: wieder {zahl} Dateien, nichts doppelt')
            s = await pg.evaluate(DB, ['song', 'sdiabr'])
            ok(s['passages'][0].get('safe') == 50, f'{name}: sicheres Tempo bleibt erhalten')
            ok((s['view'].get('band') == 'own') == mit_band, f'{name}: gewählte Band bleibt')

            if mit_band:  # selbst geladener Track: nie durch die mitgelieferte Band ersetzen
                eigen = await pg.evaluate(DB, ['song', 'sdiabr-band'])
                eigen['title'] = 'Mein Track'
                await pg.goto(BASE + 'wer.html')
                await pg.evaluate(DB, ['setzen', eigen])
                await leeren()
                await oeffnen()
                await pg.wait_for_timeout(4000)
                ok((await pg.evaluate(DB, ['song', 'sdiabr-band']))['title'] == 'Mein Track', 'Selbst geladener Track wird nicht ersetzt')
            # Eigene Datei einspielen, auch über einen vorhandenen Track: der neue bleibt und spielt
            netz['an'] = True
            for lauf, fehlt in [('erste Datei', False), ('Datei ersetzen', False), ('Datei bei fehlendem Ton', True)]:
                if fehlt:
                    await leeren()
                    netz['an'] = False
                await oeffnen()
                await pg.wait_for_timeout(2500)
                kopf = json.dumps({'song': 'sdiabr', 'title': lauf, 'tracks': [{'bpm': 60, 'offset': .1, 'size': len(m), 'name': lauf}]}).encode()
                await pg.set_input_files('#ownFile', {'name': 'x.continuum', 'mimeType': 'application/octet-stream', 'buffer': b'CNTM1\n' + struct.pack('<I', len(kopf)) + kopf + m})
                ok(await spielt(), f'{name}: {lauf}, Track spielt')
                da = await pg.evaluate(DB, ['song', 'sdiabr-band'])
                ok(da['title'] == lauf, f'{name}: {lauf}, neuer Track bleibt gespeichert')
                netz['an'] = True
            ok(not js, f'{name}: keine JavaScript-Fehler {js[:2]}')
            await ctx.close()
        await b.close()
    print(f'{len(fehler)} Fehler' if fehler else 'Alles in Ordnung')
    sys.exit(1 if fehler else 0)


asyncio.run(main())
