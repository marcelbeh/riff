#!/usr/bin/env python3
"""PLAY 01: Test des Offline-Betriebs. Startet einen eigenen kleinen Server mit einer Kopie der App,
weil dafür das Netz hängen und eine neue Version erscheinen muss.

  python3 tools/offline.py
"""
import asyncio
import http.server
import os
import re
import shutil
import sys
import tempfile
import threading
import time
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
FEHLER = []
NETZ = {'haengt': False, 'alt': None}  # haengt: Verbindung steht, es kommt nichts. alt: Pfad, der noch die vorige Fassung liefert
ANFRAGEN = []


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{mehr}]' if not bed else ''), flush=True)
    if not bed:
        FEHLER.append(text)


async def main():
    ort = Path(tempfile.mkdtemp())
    shutil.copytree(ROOT, ort / 'riff', ignore=shutil.ignore_patterns('.git', 'node_modules', 'content', 'tools'))

    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a):
            super().__init__(*a, directory=str(ort))

        def do_GET(self):
            ANFRAGEN.append(self.path)
            while NETZ['haengt']:
                time.sleep(.1)
            if NETZ['alt'] and self.path.endswith(NETZ['alt'][0]):
                self.send_response(200); self.send_header('Content-Type', 'text/javascript'); self.end_headers(); self.wfile.write(NETZ['alt'][1]); return
            try:
                super().do_GET()
            except (BrokenPipeError, ConnectionResetError):
                pass

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://localhost:{srv.server_port}/riff/'

    def neu(build, name):
        for f, a, b in (('js/app.js', r"APP_VERSION = '\d+'", f"APP_VERSION = '{build}'"), ('js/app.js', r"APP_NAME = '[\d.]+'", f"APP_NAME = '{name}'"),
                        ('sw.js', r"'riff-v\d+'", f"'riff-v{build}'"), ('sw.js', r"VERSION = '[\d.]+'", f"VERSION = '{name}'")):
            p = ort / 'riff' / f
            p.write_text(re.sub(a, b, p.read_text(encoding='utf-8'), count=1), encoding='utf-8')

    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820})
        await ctx.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")
        q = await ctx.new_page()
        q.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
        J = q.evaluate
        caches = "async () => (await caches.keys()).filter((k) => k.startsWith('riff-v')).sort().join()"

        async def wahl(wer):
            await q.goto(base + 'wer.html')
            await q.click(f'[data-wer={wer}]')
            await q.wait_for_function('(w) => window.WER && WER.id === w && WER.ort !== "wahl" && !!document.querySelector("main")', arg=wer)

        async def bis(js, text, s=20):
            try:
                await q.wait_for_function(js, timeout=s * 1000); ok(True, text)
            except Exception:
                ok(False, text, await J("document.body.innerText.slice(0, 200)"))

        # Erster Besuch
        await q.goto(base + 'wer.html')
        await q.wait_for_function('() => navigator.serviceWorker.controller')
        bereit = "() => /Offline bereit/.test((document.querySelector('.offline-text') || {}).textContent)"
        await wahl('caro')
        await q.goto(base + 'pianova/#einstellungen')
        await bis(bereit, 'Keyboard: „Offline bereit“ nach dem ersten Besuch')
        await wahl('emma')
        await q.goto(base + 'pianova/#eltern')
        await bis(bereit, 'Kinderbereich: „Offline bereit“ unter „Für Eltern“')
        await wahl('marcel')
        await q.goto(base + '#/einstellungen')
        await bis(bereit, 'Gitarre: „Offline bereit“, Songs nicht freigeschaltet')
        # Freigeschaltet, aber Songs noch nicht da
        await J("localStorage.setItem('riff.key', 'A'.repeat(22))")
        await q.reload()
        await bis("() => /fehlen noch 5 Songs/.test((document.querySelector('.offline-text') || {}).textContent)", 'Fehlende Songs werden gezählt')
        await J("localStorage.removeItem('riff.key')")

        # Fehlt etwas im Speicher, steht es da und lässt sich nachladen
        await J("async () => { const c = await caches.open((await caches.keys())[0]); for (const f of ['js/licks.js', 'pianova/js/figur.js']) await c.delete(new URL(f, location.href).href.split('#')[0]); }")
        await q.reload()
        # js/licks.js holt die Seite beim Laden schon selbst zurück
        await bis("() => /fehl(t|en) noch \\d Datei/.test((document.querySelector('.offline-text') || {}).textContent)", 'Fehlende Datei wird genannt')
        await q.click('#offline button')
        await bis(bereit, '„Alles laden“ holt sie')

        # Ohne Netz und bei hängendem WLAN: beides startet gleich schnell
        for art in ('ohne Netz', 'WLAN hängt'):
            if art == 'ohne Netz':
                await ctx.set_offline(True)
            else:
                await ctx.set_offline(False); NETZ['haengt'] = True
            for wer in ('marcel', 'caro', 'emma', 'leni'):
                t = time.time()
                try:
                    await asyncio.wait_for(wahl(wer), 8); ok(time.time() - t < 4, f'{art}: {wer} startet', f'{time.time() - t:.1f} s')
                except Exception as e:
                    ok(False, f'{art}: {wer} startet', str(e)[:80])
            await q.goto(base + 'pianova/#lieder'); await q.wait_for_timeout(300)
            kaputt = await J("[...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.currentSrc)")
            ok(not kaputt, f'{art}: alle Bilder da', kaputt)
        NETZ['haengt'] = False

        # Danach kommt nichts mehr aus dem Netz außer der Frage nach einer neuen Version
        await wahl('caro'); await q.wait_for_timeout(800); ANFRAGEN.clear()
        await wahl('caro'); await q.goto(base + 'pianova/#song-ode1'); await q.wait_for_timeout(800)
        rest = [x for x in ANFRAGEN if not x.endswith('/sw.js')]
        ok(not rest, 'Zweiter Start lädt nichts aus dem Netz', rest[:4])

        # Neue Version erscheint, während jemand übt: nichts ändert sich, bis „Wer spielt?“ kommt
        alt = await J(caches)
        neu(9001, '91.0')
        await J("navigator.serviceWorker.getRegistration().then((r) => r.update())")
        await q.wait_for_function("() => navigator.serviceWorker.getRegistration().then((r) => !!r.waiting)", timeout=30000)
        ok(alt in await J(caches) and await J("fetch('../js/app.js').then((r) => r.text()).then((t) => !t.includes(\"'9001'\"))"), 'Beim Üben bleibt die alte Version vollständig')
        await q.goto(base + 'pianova/#einstellungen'); await q.wait_for_timeout(500)
        ok('91.0' not in await q.inner_text('#ver'), 'Einstellungen zeigen die laufende Version')
        await J("localStorage.setItem('probe', 'bleibt')")
        await q.goto(base + 'wer.html')
        # Der Cache wird schon beim Installieren angelegt. Erst nach „activated“
        # ist der neue Worker auch für die nächste Navigation zuständig.
        await q.wait_for_function("async () => { const r = await navigator.serviceWorker.getRegistration(); return (await caches.keys()).filter((k) => k.startsWith('riff-v')).join() === 'riff-v9001' && r.active?.state === 'activated' && !r.installing && !r.waiting; }", timeout=15000)
        await wahl('caro'); await q.goto(base + 'pianova/#einstellungen')
        await bis("() => /91\\.0/.test(document.querySelector('#ver').textContent)", 'Nach „Wer spielt?“ läuft die neue Version')
        ok(await J("localStorage.getItem('probe')") == 'bleibt', 'Gespeichertes bleibt beim Update')

        # Server liefert noch die alte js/app.js: kein halber Build, später klappt es
        alt_app = (ort / 'riff/js/app.js').read_bytes()
        neu(9002, '92.0'); NETZ['alt'] = ('/js/app.js', alt_app)
        # update() startet nur die Prüfung. Warten auf das Ende des neu
        # gefundenen Workers verhindert, dass die Assertion vor updatefound
        # läuft und den alten Stand irrtümlich als fertiges Ergebnis wertet.
        await J("async () => { const r = await navigator.serviceWorker.getRegistration(); await new Promise((done) => { let w; const finish = () => { if (w && ['redundant', 'installed', 'activated'].includes(w.state)) done(); }; const found = () => { w = r.installing; if (w) w.addEventListener('statechange', finish); finish(); }; r.addEventListener('updatefound', found, { once: true }); r.update().catch(() => done()); found(); setTimeout(done, 30000); }); }")
        ok(await J(caches) == 'riff-v9001', 'Halb verteilter Build wird nicht übernommen', await J(caches))
        NETZ['alt'] = None
        await q.goto(base + 'wer.html')
        try:
            await q.wait_for_function("async () => (await caches.keys()).filter((k) => k.startsWith('riff-v')).join() === 'riff-v9002'", timeout=30000); ok(True, 'Beim nächsten Start kommt er vollständig')
        except Exception:
            ok(False, 'Beim nächsten Start kommt er vollständig', await J(caches))
        await b.close()
    srv.shutdown(); shutil.rmtree(ort, ignore_errors=True)
    print('\n' + (f'{len(FEHLER)} Fehler: {FEHLER}' if FEHLER else 'Alles in Ordnung.'))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
