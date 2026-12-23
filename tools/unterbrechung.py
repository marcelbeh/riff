#!/usr/bin/env python3
"""PLAY 01: Test der Unterbrechungen. Bricht jede Übungsart mitten drin ab, wechselt das Profil und prüft,
dass die Stelle gespeichert ist und niemand anderes sie sieht.

  python3 tools/unterbrechung.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
K = BASE + 'pianova/'
FEHLER = []
# Drückt n-mal genau die Töne, auf die die App gerade wartet
SPIEL = """async (n) => { for (let i = 0; i < n; i++) { const w = P.input.want.slice(), z = P.input.want.length === 3 && w[1] - w[0] === 12 ? [w[1]] : w; if (!z.length) { await new Promise((r) => setTimeout(r, 1100)); i--; if (++window.__leer > 40) return; continue; } z.forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 30)); } }"""


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{mehr}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820})
        await ctx.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
        await ctx.add_init_script('window.__leer = 0')

        async def waehle(wer, wo=None):
            await pg.goto(BASE + 'wer.html'); await pg.click(f'[data-wer={wer}]'); await pg.wait_for_timeout(700)
            if wo:
                await pg.goto(wo); await pg.wait_for_timeout(600)

        async def wechsel(an):
            """Mitten in der Übung über das kleine Bild oben rechts wechseln"""
            await pg.click('.wer-mini'); await pg.wait_for_timeout(200)
            t = await pg.inner_text('.wer-info'); await pg.click(f'.wer-dlg [data-wer={an}]'); await pg.wait_for_timeout(800)
            return t

        # Keyboard-Song im Modus „Warten“
        await waehle('caro', K + '#song-ode1'); await pg.click('.tempo [data-t="-5"]'); await pg.evaluate(SPIEL, 14)
        a = await pg.evaluate("({ takt: document.querySelector('.bar').textContent, bpm: document.querySelector('.tempo b').textContent })")
        t = await wechsel('marcel')
        ok(t == 'Deine Übung ist gespeichert.' and await pg.evaluate("WER.id") == 'marcel', 'Song: Wechsel mitten im Spielen mit zwei Tipps', t)
        await pg.goto(K + '#start'); await pg.wait_for_timeout(500)
        ok(not await pg.evaluate("P.s.punkt") and 'Takt' not in await pg.inner_text('.go'), 'Marcel sieht Caros angefangenen Song nicht')
        await waehle('caro'); g = await pg.inner_text('.go')
        ok('Weiter' in g and 'ab Takt' in g, 'Caros Startseite bietet „Weiter ab Takt …“ an', g)
        await pg.click('.go'); await pg.wait_for_timeout(600)
        z = await pg.evaluate("({ takt: document.querySelector('.bar').textContent, bpm: document.querySelector('.tempo b').textContent })")
        ok(a == z and 'Takt 1 ' not in z['takt'], 'Song: gleiche Stelle, gleiches Tempo', f'{a} {z}')
        await pg.click('.wer-mini'); await pg.click('.wer-zu'); await pg.wait_for_timeout(200); v = await pg.evaluate("document.querySelector('.bar').textContent"); await pg.evaluate(SPIEL, 8)
        ok(await pg.evaluate("document.querySelector('.bar').textContent") != v, 'Auswahl schließen: Die Übung geht weiter')
        await pg.evaluate(SPIEL, 400); await pg.wait_for_timeout(300)
        ok(await pg.locator('.over .res').count() == 1 and await pg.evaluate("Object.values(P.s.songs.ode1 || {}).some((x) => x === 100)"), 'Nach dem Fortsetzen zählt das ganze Ergebnis (100 %)', await pg.evaluate("JSON.stringify(P.s.songs)"))
        await pg.goto(K + '#start'); await pg.wait_for_timeout(500)
        ok(not await pg.evaluate("P.s.punkt"), 'Fertig gespielt: Die gespeicherte Stelle verschwindet')

        # Im Takt: Runde beginnt neu, Einstellungen bleiben, kein Ergebnis
        await pg.goto(K + '#song-ode1'); await pg.wait_for_timeout(500); await pg.click('.mode [data-f="1"]'); await pg.click('.play'); await pg.wait_for_timeout(300)
        await pg.evaluate("P.input.emit(64, true, 'touch')"); vor = await pg.evaluate("JSON.stringify(P.s.songs)"); await wechsel('emma'); await waehle('caro')
        g = await pg.inner_text('.go'); await pg.click('.go'); await pg.wait_for_timeout(500)
        ok('im Takt, von vorn' in g and await pg.get_attribute('.mode [data-f="1"]', 'aria-pressed') == 'true' and 'Takt 1 ' in await pg.inner_text('.bar'), 'Im Takt: beginnt neu mit denselben Einstellungen', g)
        ok(await pg.evaluate("JSON.stringify(P.s.songs)") == vor, 'Im Takt: Die abgebrochene Runde verändert kein Ergebnis')

        # Lektion
        await pg.goto(K + '#lektion-n1'); await pg.wait_for_timeout(500)
        for _ in range(2):
            await pg.evaluate("() => { const n = document.querySelector('[data-next]'); if (n) { n.hidden = false; n.click(); } }"); await pg.wait_for_timeout(150)
        d = await pg.get_attribute('.dots', 'aria-label'); await wechsel('marcel'); await waehle('caro'); g = await pg.inner_text('.go'); await pg.click('.go'); await pg.wait_for_timeout(500)
        ok('Schritt 1 ' not in d and await pg.get_attribute('.dots', 'aria-label') == d and 'Schritt' in g, 'Lektion: weiter beim angefangenen Schritt', f'{d} {g}')

        # Kurze Übung
        await pg.goto(K + '#uebung-tasten'); await pg.wait_for_timeout(500)
        for _ in range(3):
            await pg.evaluate(SPIEL, 1); await pg.wait_for_timeout(900)
        c = await pg.inner_text('.cnt'); await wechsel('emma'); await waehle('caro'); await pg.click('.go'); await pg.wait_for_timeout(500)
        ok(c != 'Aufgabe 1 von 10' and await pg.inner_text('.cnt') == c, 'Kurze Übung: weiter bei derselben Aufgabe', f"{c} {await pg.inner_text('.cnt')}")

        # Wegwischen statt wechseln: Seite einfach schließen
        await pg.goto(K + '#song-ode1'); await pg.wait_for_timeout(500); await pg.click('.mode [data-f="0"]'); await pg.evaluate(SPIEL, 12); takt = await pg.inner_text('.bar'); await pg.close(run_before_unload=False)
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}')); await waehle('caro'); await pg.click('.go'); await pg.wait_for_timeout(500)
        ok(await pg.inner_text('.bar') == takt, 'App beendet: Die Stelle ist trotzdem da', takt)

        # Emma: Lied
        await waehle('emma'); await pg.evaluate("P.s.kid.offen = true; P.save()"); await pg.goto(K + '#k-lied-haenschen1'); await pg.reload(); await pg.wait_for_timeout(700)
        await pg.evaluate("() => { const x = document.querySelector('[data-i=los]'); if (x) x.click(); }"); await pg.evaluate(SPIEL, 9); takt = await pg.inner_text('.bar'); sterne = await pg.evaluate("JSON.stringify(P.s.kid.stars)")
        await wechsel('marcel'); await waehle('emma'); g = await pg.inner_text('.kgo'); await pg.click('.kgo'); await pg.wait_for_timeout(700)
        ok('Weiter, wo du warst'.lower() in g.lower() and await pg.inner_text('.bar') == takt and 'Takt 1 ' not in takt, 'Emmas Lied: weiter an derselben Stelle', f'{g} {takt}')
        ok(await pg.evaluate("JSON.stringify(P.s.kid.stars)") == sterne, 'Emmas Sterne ändern sich durch den Abbruch nicht')

        # Emma: Spiel
        await pg.goto(K + '#k-spiel-finden'); await pg.wait_for_timeout(500); await pg.click('[data-go]')
        for _ in range(3):
            await pg.evaluate(SPIEL, 1); await pg.wait_for_timeout(1100)
        c = await pg.inner_text('.cnt'); await wechsel('caro'); await waehle('emma'); await pg.click('.kgo'); await pg.wait_for_timeout(500); await pg.click('[data-go]'); await pg.wait_for_timeout(200)
        ok(c != 'Runde 1 von 10' and await pg.inner_text('.cnt') == c, 'Emmas Spiel: weiter bei derselben Runde', f"{c} {await pg.inner_text('.cnt')}")

        # Gitarren-Studio mit kleinem Test-Tab
        await waehle('marcel', BASE + '#/home')
        await pg.evaluate("""() => new Promise((ja) => { const wav = () => { const n = 8000 * 60, b = new ArrayBuffer(44 + n), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); return b; };
          const q = indexedDB.open('riff'); q.onsuccess = () => { const t = q.result.transaction(['songs', 'files'], 'readwrite'); t.objectStore('files').put({ id: 'f1', name: 'x', type: 'audio/wav', data: wav() }); t.objectStore('songs').put({ id: 'sdiabr', title: 'Test', beatsPerBar: 4, sections: [], passages: [], tab: { bars: Array.from({ length: 20 }, () => ({ ev: [], ch: [], beats: 4 })) }, tracks: [{ id: 't1', fileId: 'f1', name: 'T', bpm: 60, offset: 0 }], lastTrackId: 't1' }); t.oncomplete = () => ja(); }; })""")
        await pg.goto(BASE + '#/song/sdiabr/ueben'); await pg.wait_for_timeout(1500)
        if await pg.locator('.s-head .wer-mini').count():
            for _ in range(5):
                await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(60)
            pos = (await pg.inner_text('#pos')).split('·')[0]; await wechsel('caro'); await waehle('marcel')
            if '/pianova/' in pg.url:
                await pg.goto(BASE + '#/home'); await pg.wait_for_timeout(500)
            t = await pg.inner_text('.bc-weiter'); await pg.click('.bc-weiter'); await pg.wait_for_timeout(1500)
            ok('ab Takt 6' in t and (await pg.inner_text('#pos')).split('·')[0] == pos, 'Gitarren-Studio: weiter beim selben Takt', f"{t} {pos} {await pg.inner_text('#pos')}")
        else:
            ok(False, 'Gitarren-Studio öffnet sich im Test', await pg.inner_text('body'))
        await b.close()
    if FEHLER:
        print('\n' + '\n'.join('FEHLER: ' + x for x in FEHLER)); sys.exit(1)
    print('\nKeine Übung geht verloren.')


asyncio.run(main())
