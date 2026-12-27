#!/usr/bin/env python3
"""PLAY 01: Test des kleinen Lernwegs (Leni): Reihenfolge, alle Lieder und Suchspiele bis zum Stern, Umschalten ohne Verlust.

  python3 tools/leniweg.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
import kidsablauf as K

WEG = ['k-finde-cd', 'daumen', 'k-finde-cde', 'k-broetchen', 'k-finde-fuenf', 'lamm', 'k-summ', 'k-haenschen', 'k-kuckuck', 'k-finde-a', 'k-ringel', 'entchen']
ok, neu, geh, bild = K.ok, K.neu, K.geh, K.bild
SPIEL = """async (falsch) => { const w = (ms) => new Promise((f) => setTimeout(f, ms)); const t0 = Date.now(); let i = 0;
while (Date.now() - t0 < 60000 && !document.querySelector('.over.on .kres, .ask .ksterne')) { const l = P.input.want || []; if (l.length) { const m = l.length === 3 ? l[1] : l[0]; if (falsch && i++ === 0) { __n(m + 1); await w(60); __f(m + 1); await w(60); window.__hilfe = document.querySelectorAll('.keys .r').length; } l.length === 3 ? __n(m) : l.forEach((x) => __n(x)); await w(25); __f(m); l.forEach((x) => __f(x)); } await w(25); }
return document.querySelector('.over.on .kres, .ask')?.innerText || ''; }"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await neu(b, 'leni', eingabe='midi'); await pg.evaluate('P.input.midi()')
        ok(await pg.locator('.wk-mini:not(.zu)').count() == 1 and await pg.locator('.wk-mini small', has_text='Später').count() == 4, 'Start: erste Welt offen, vier Welten kommen später')
        # Die drei neuen Stationen am Anfang spielt tools/kidslehrplan.py, hier gelten sie als geschafft
        await pg.evaluate("['k-hoch-tief', 'k-zwei-drei', 'k-broetchen-s'].forEach((x) => { P.s.kid.stars[x] = 1; }); P.save()"); await geh(pg, '#sticker')
        for i, x in enumerate(WEG):
            await geh(pg, '#start', 250)
            ziel = await pg.get_attribute('.kgo', 'href')
            ok(ziel == '#k-lied-' + x, f'{i + 1}. Station ist {x}', ziel)
            await geh(pg, '#k-lied-' + x)
            await bild(pg, f'{i + 1:02d}-{x}-intro')
            tasten = await pg.evaluate("[...document.querySelectorAll('.keys button')].map((b) => +b.dataset.m)")
            ok(tasten[0] == 60 and tasten[-1] == 69, f'{x}: nur C bis A zu sehen', tasten)
            await pg.click('[data-i=los], [data-go]')
            await pg.wait_for_timeout(500)
            await bild(pg, f'{i + 1:02d}-{x}')
            text = await pg.evaluate(SPIEL, x == 'k-finde-cd')
            await bild(pg, f'{i + 1:02d}-{x}-ende')
            ok(await pg.evaluate(f"P.s.kid.stars['{x}'] >= 1") and 'Neuer Sticker' in text and 'Punkten' not in text and 'davon' not in text, f'{x}: Stern und Sticker, keine Punkte', text)
        ok(await pg.evaluate("__sag.length") > 20 and not await pg.evaluate("__geraet"), 'Alles Gesagte kommt aus den Aufnahmen', await pg.evaluate("[__sag.length, ...__geraet]"))
        ok(await pg.evaluate("window.__hilfe") == 1, 'Suchspiel: Die richtige Taste leuchtet nach dem ersten Fehler')
        await geh(pg, '#sticker'); ok('Der Schatz' in await pg.inner_text('.kalbum .ok >> nth=-1') or await pg.locator('.kalbum .ok', has_text='Der Schatz').count() == 1, 'Alle geschafft: Schatz-Sticker')
        await geh(pg, '#weltkarte', 700); await bild(pg, 'karte')
        await pg.evaluate("document.querySelector('.wk-insel[data-w=\"3\"]').click()"); ok('Kommt später' in await pg.inner_text('.wk-info'), 'Akkordstadt kommt später')
        await geh(pg, '#k-welt-akkordstadt'); ok(pg.url.endswith('#weltkarte'), 'Spätere Welt lässt sich nicht betreten')
        for h in ('#k-welt-toninsel', '#lieder', '#spiele', '#k-spiel-finden', '#k-spiel-echo', '#k-spiel-mini', '#k-spiel-trommel', '#k-frei'):
            await geh(pg, h); await bild(pg, 'seite-' + h[1:])
        # Umschalten
        vor = await pg.evaluate("JSON.stringify([P.s.kid.stars, P.s.kid.log])")
        await geh(pg, '#sticker'); sticker = await pg.locator('.kalbum .ok').count()
        await geh(pg, '#eltern'); await bild(pg, 'eltern'); await pg.click('[data-weg=gross]')
        ok(await pg.get_attribute('[data-weg=gross]', 'aria-pressed') == 'true' and await pg.evaluate("JSON.stringify([P.s.kid.stars, P.s.kid.log])") == vor, 'Großer Weg: gleiche Sterne')
        await geh(pg, '#sticker'); ok(await pg.locator('.kalbum .ok').count() == sticker, 'Großer Weg: gleiche Sticker', await pg.locator('.kalbum .ok').count())
        await pg.evaluate("P.s.kid.warm = P.day(); P.save()")  # Aufwärmen vor der ersten neuen Aufgabe prüft emmaweg.py
        await geh(pg, '#start'); ok(await pg.get_attribute('.kgo', 'href') == '#k-lied-zwei-drei' and await pg.locator('.wk-mini small', has_text='Später').count() == 0, 'Großer Weg beginnt vorn, alle Welten da')
        await pg.reload(); await pg.wait_for_timeout(600); ok(await pg.get_attribute('.kgo', 'href') == '#k-lied-zwei-drei', 'Einstellung bleibt nach Neuladen')
        await geh(pg, '#eltern'); await pg.click('[data-weg=klein]'); await geh(pg, '#sticker'); ok(await pg.locator('.kalbum .ok').count() == sticker, 'Zurück zum kleinen Weg: gleiche Sticker')
        await pg.context.close()
        # Wer die langen Fassungen schon geschafft hat, muss die kurzen nicht wiederholen
        pg = await neu(b, 'leni', eingabe='midi'); await pg.evaluate("P.s.kid.stars = { 'finde-cde': 2, 'finde-fuenf': 1, treppe: 1, haenschen1: 1 }; P.save()"); await geh(pg, '#sticker'); await pg.evaluate("P.s.kid.stars['k-finde-cd'] = 1; P.s.kid.stars.daumen = 1; P.save()"); await geh(pg, '#start')
        ok(await pg.get_attribute('.kgo', 'href') == '#k-lied-k-broetchen', 'Früherer Fortschritt zählt'); await pg.context.close()
        # Emma unverändert
        pg = await neu(b, 'emma', eingabe='midi'); ok(await pg.get_attribute('.kgo', 'href') == '#k-lied-zwei-drei' and await pg.locator('.wk-mini').count() == 7 and await pg.locator('.wk-mini small', has_text='Später').count() == 0, 'Emma: großer Weg wie bisher')
        await geh(pg, '#k-lied-zwei-drei'); ok(await pg.evaluate("+[...document.querySelectorAll('.keys button')].pop().dataset.m") == 72, 'Emma: volle Oktave'); await pg.context.close()
        # Stimme: hört während des Sprechens weg, danach wieder zu; Abbruch; Vorlesen aus; fehlende Datei
        pg = await neu(b, 'leni', eingabe='midi'); await pg.evaluate("P.stimmeLaden()"); await pg.wait_for_timeout(400)
        await pg.evaluate("P.sag('Hallo! Finde das C. C wie Chamäleon.')"); await pg.wait_for_timeout(500); weg = await pg.evaluate("P.input.deaf"); await pg.wait_for_function("P.input.deaf === false", timeout=9000)
        ok(weg == 'stimme' and await pg.evaluate("__sag.length") == 1, 'Mikrofon hört nur weg, solange Pico spricht', weg)
        await pg.evaluate("P.sag('Hallo! Finde das C.')"); await pg.wait_for_timeout(300); await pg.evaluate("P.input.deaf = true; P.still()"); ok(await pg.evaluate("P.input.deaf") is True, 'Abbruch der Stimme stört das Vorspielen nicht')
        await pg.evaluate("P.input.deaf = false; __sag.length = 0; P.s.vorlesen = false; P.sag('Hallo!')"); await pg.wait_for_timeout(300); ok(await pg.evaluate("__sag.length") == 0 and await pg.evaluate("P.input.deaf") is False, 'Vorlesen aus: still')
        await pg.evaluate("P.s.vorlesen = true; P.sag('Hallo! Das ist ein neuer Satz.')"); await pg.wait_for_timeout(300); ok(await pg.evaluate("__geraet") == ['Hallo! Das ist ein neuer Satz.'], 'Fehlt ein Satz, liest das Gerät den ganzen Text'); await pg.context.close()
        pg = await neu(b, 'leni', eingabe='midi', skripte=(K.MIDI, K.MIKRO, K.SPRACHE, "const f0 = window.fetch; window.fetch = (u, o) => (String(u).includes('stimme/') ? Promise.reject(new Error('weg')) : f0(u, o));")); await pg.evaluate("P.sag('Hallo!')"); await pg.wait_for_timeout(400); ok(await pg.evaluate("__geraet") == ['Hallo!'], 'Datei nicht erreichbar: Stimme des Geräts'); await pg.context.close()
        # Knöpfe auf allen Größen sichtbar
        for g in ((390, 844), (375, 667), (844, 390), (820, 1180)):
            pg = await neu(b, 'leni', eingabe='midi', groesse=g); await pg.evaluate("P.s.kid.offen = true; P.save()")
            for x in WEG:
                await geh(pg, '#k-lied-' + x); s = await pg.evaluate(K.SICHTBAR, '.kintro button, .ask button'); ok(not s, f'{g[0]}×{g[1]} {x}: Knöpfe sichtbar', s)
                if g[0] == 390: await bild(pg, f'iphone-{x}')
            await geh(pg, '#eltern'); ok(await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f'{g[0]}×{g[1]}: Eltern ohne Querscrollen')
            if g[0] == 390: await bild(pg, 'iphone-eltern'); await geh(pg, '#start'); await bild(pg, 'iphone-start')
            await pg.context.close()
        await b.close()
    print('Alles in Ordnung.' if not K.FEHLER else f'{len(K.FEHLER)} Fehler'); sys.exit(1 if K.FEHLER else 0)

if __name__ == '__main__':
    K.BILDER = sys.argv[2] if len(sys.argv) > 2 else ''
    asyncio.run(main())
