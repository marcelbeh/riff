#!/usr/bin/env python3
"""PLAY 01: prüft das Keyboard-Handbuch (pianova/handbuch.html).

  python3 tools/handbuch.py [Basis-URL]      Standard: http://localhost:8123/riff/

Geprüft wird: Einstieg und Rückweg je Profil, die Knöpfe, passende Ansicht, die drei Lernmodi, Keys to Success, alle 152 Songs
mit Suche und Filtern, Favoriten und Haken je Person getrennt, Duo-Tasten, Darstellung ohne seitliches Rollen
und dass kein Lernstand (pianova.*, riff.*) verändert wird.
"""
import asyncio
import os
import re
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
HB = BASE + 'pianova/handbuch.html'
BILD = os.environ.get('BILDER')
fehler = []


def ok(gut, name, mehr=''):
    print(('OK   ' if gut else 'FEHL ') + name + ('' if gut else f'  {mehr}'))
    if not gut:
        fehler.append(name)


async def main():
    async with async_playwright() as p:
        kw = {'args': ['--autoplay-policy=no-user-gesture-required']}
        if os.environ.get('CHROME'):
            kw['executable_path'] = os.environ['CHROME']
        b = await p.chromium.launch(**kw)
        c = await b.new_context(viewport={'width': 1180, 'height': 820})
        q = await c.new_page()
        q.on('pageerror', lambda e: ok(False, 'JavaScript-Fehler', str(e)))
        q.on('response', lambda r: r.status >= 400 and ok(False, 'Datei fehlt', r.url))
        T = q.inner_text
        J = q.evaluate
        await q.goto(BASE + 'wer.html')
        await J("""() => { localStorage.setItem('play01.eingabe', 'touch');
          localStorage.setItem('pianova.leni', JSON.stringify({ name: 'Leni', days: { '2026-12-20': 300 }, kid: { stars: { a: 3 }, games: {}, log: {}, welten: {} } }));
          localStorage.setItem('pianova.caro', JSON.stringify({ name: 'Caro', days: { '2026-12-20': 300 }, lessons: { n1: '2026-12-20' } })); }""")
        stand = "() => JSON.stringify(Object.keys(localStorage).filter((k) => /^(pianova|riff)\\./.test(k)).sort().map((k) => [k, localStorage[k]]))"

        async def wer(n):
            await q.goto(BASE + 'wer.html')
            await J("(n) => { sessionStorage.setItem('play01.wer', n); sessionStorage.setItem('play01.aktiv', Date.now()); }", n)

        # Ohne Auswahl fragt auch das Handbuch, wer spielt, und kommt danach zurück
        await q.goto(HB + '#duo')
        await q.wait_for_url('**/wer.html')
        await q.click('[data-wer=leni]')
        await q.wait_for_url('**/handbuch.html#duo')
        ok(await J("document.documentElement.dataset.p") == 'k', 'Auswahl führt zurück ins Handbuch, Leni sieht die Kinderansicht')

        # Einstiege und Rückweg
        for n, ansicht, weg in (('emma', 'k', '.kwahl a[href="handbuch.html"]'), ('leni', 'k', '.kwahl a[href="handbuch.html"]'), ('caro', 'e', 'a.ex[href^="handbuch.html"]'), ('marcel', 'e', 'a.ex[href^="handbuch.html"]')):
            await wer(n)
            await q.goto(BASE + 'pianova/#start')
            await q.wait_for_timeout(500)
            if BILD:
                await q.screenshot(path=f'{BILD}/hb-app-{n}.png', full_page=True)
            await q.click('.geraetknopf')
            await q.wait_for_url('**/handbuch.html#knoepfe')
            ok(await q.locator('#feldk .kt').count() == 53 and await J("document.documentElement.dataset.p") == ansicht, f'{n}: Knopf auf dem Start führt zu den Knöpfen')
            await q.goto(BASE + 'pianova/#start')
            await q.wait_for_timeout(300)
            if ansicht == 'e':  # Erwachsene: Handbuch steht unter Werkzeuge
                await q.goto(BASE + 'pianova/#werkzeuge')
            await q.click(weg)
            await q.wait_for_url('**/handbuch.html*')
            await q.wait_for_selector('h1')
            ok(await J("document.documentElement.dataset.p") == ansicht, f'{n}: Einstieg und Ansicht')
            await q.click('#rail .zur')
            await q.wait_for_url('**/pianova/#werkzeuge' if ansicht == 'e' else '**/pianova/#start')
            ok(await J("WER.id") == n, f'{n}: zurück in die App')
        await q.goto(BASE + 'pianova/#einstellungen')
        ok(await q.locator('main a[href="handbuch.html"]').is_visible(), 'Einstellungen: Link zum Handbuch')

        # Ab hier Leni: Lernstand muss gleich bleiben
        await wer('leni')
        vorher = await J(stand)
        await q.goto(HB)

        async def geh(h):
            await J(f"location.hash = '{h}'")
            await q.wait_for_timeout(150)

        async def tipp(m):
            await J("(m) => document.querySelector(`#lkb [data-m='${m}']`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))", m)

        # Knöpfe: jeder hat eine Erklärung, Kinder lösen Fälle, Erwachsene sehen Song und Style
        await J("() => { window.gesagt = []; speechSynthesis.speak = (u) => { gesagt.push(u.text); }; }")
        await geh('knoepfe')
        ok(await J("KNOEPFE.G.flatMap((g) => g[2]).every((x) => x.k && x.kt && (x.t || (x.S && x.Y)) && (!x.h || x.H))"), 'Knöpfe: alle Texte da')
        ok(await J("KNOEPFE.F.every((f) => f[1].every((i) => KNOEPFE.G.some((g) => g[2].some((x) => x.id === i))))"), 'Knöpfe: jede Frage hat ihren Knopf')
        await q.click('[data-knopf=met]')
        ok('Tick' in await T('#kinfo') and 'Tick' in (await J('gesagt'))[-1], 'Kinder: Knopf antippen erklärt und liest vor')
        await q.click('[data-kzu]')
        await q.click('#fall'); await q.click('[data-knopf=rec]')
        ok('anderer Knopf' in await T('#kinfo'), 'Knopf-Detektive: falscher Knopf wird erklärt')
        await q.click('[data-kzu]'); await q.click('[data-knopf=sta]')
        ok('gelöst' in await T('#frage') and await q.locator('#fall').is_visible(), 'Knopf-Detektive: Fall gelöst')
        await q.click('[data-prof=e]')
        n = len(await J('gesagt'))
        for i in await J("KNOEPFE.G.flatMap((g) => g[2]).map((x) => x.id)"):
            await J("(i) => document.querySelector(`[data-knopf=${i}]`).click()", i)
            if not await q.locator('#kinfo p').first.is_visible():
                ok(False, 'Knopf ohne Erklärung', i)
        await q.locator('[data-knopf=reg]').click(); await q.wait_for_timeout(900)
        ok(await J("document.querySelector('[data-knopf=reg]').getBoundingClientRect().bottom <= document.querySelector('#kinfo').getBoundingClientRect().top"), 'Erklärung verdeckt den Knopf nicht')
        ok(len(await J('gesagt')) == n, 'Erwachsene: nichts wird vorgelesen')
        await J("document.querySelector('[data-knopf=ab]').click()"); await J("document.querySelector('[data-kmod=y]').click()")
        ok((await T('#kinfo h3')).startswith('Im Style-Modus'), 'Style-Modus: blaue Funktion zuerst')
        await q.click('[data-prof=k]')

        await geh('leuchttasten')
        await q.click('[data-modus="2"]'); await q.click('#los'); await tipp(60)
        ok('wartet' in await T('#sagt'), 'Waiting: falsche Taste wartet')
        for m in (64, 62, 60, 62, 64, 64, 64):
            await tipp(m); await q.wait_for_timeout(170)
        ok('Geschafft' in await T('#sagt'), 'Waiting: durchgespielt')
        await q.click('[data-modus="1"]')
        # im Seitentakt tippen, damit langsame Rechner nicht stören
        await J("""() => { document.querySelector('#los').click(); const z = performance.now(); for (let j = 0; j < 7; j++) setTimeout(() => document.querySelector('#lkb [data-m="71"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), (4 + j) * 720); }""")
        await q.wait_for_timeout(720 * 11 + 1200)
        m = re.match(r'\d', await T('#sagt'))
        ok(bool(m) and int(m[0]) >= 4, 'Timing: falsche Tasten im Takt zählen', await T('#sagt'))
        await q.click('[data-modus="0"]'); await q.click('#los')
        await q.wait_for_timeout(720 * 7 + 1200)
        ok(await q.locator('#noten .gut').count() == 7, 'Listening: spielt bis zum Ende')

        await geh('keys')
        await q.fill('#pz', '40'); await q.click('#spiel')
        ok(await q.locator('.teil.ok').count() == 0, 'Keys to Success: 40 Punkte wiederholen')
        await q.fill('#pz', '60')
        for _ in range(4):
            await q.click('#spiel')
        ok(await q.locator('#sterne .an').count() == 3, 'Keys to Success: viermal 60 Punkte, drei Sterne')

        await geh('songbook')
        z = lambda: q.locator('#liste .song').count()
        ok(await J("[...document.querySelectorAll('#liste .nr')].map((x) => x.textContent)") == [f'{i:03d}' for i in range(1, 153)], 'Alle 152 Nummern')
        for s, n in (('094', 1), ('tannenbaum', 2), ('fur elise', 3), ('götterfunken', 2), ('xyz', 0), ('', 152)):
            await q.fill('#q', s)
            ok(await z() == n, f'Suche „{s}“: {n}', await z())
        for h, n in (('R', 48), ('LR', 103), ('L', 103), ('', 152)):
            await q.click(f'[data-hand="{h}"]')
            ok(await z() == n, f'Lernhand „{h}“: {n}', await z())
        for i, n in enumerate([1, 12, 37, 9, 16, 18, 16, 20, 13, 10]):
            await q.click(f'[data-kat="{i}"]')
            ok(await z() == n, f'Kategorie {i}: {n}', await z())
        await q.click('[data-kat=""]')
        await q.click('[data-filter=fav]')
        ok(await z() == 0, 'Favoriten starten leer', await z())
        await q.click('[data-filter=fav]')
        await q.click('[data-fav="111"]')
        await q.locator('#liste [data-song="96"]').click()
        ok(await T('#dlgt') == 'Twinkle Twinkle Little Star (Basic)' and await T('#proz') == '0 %', 'Song 096: Details, Fortschritt startet leer')
        for i in range(3):
            await q.locator('.teile button').nth(i).click()
        ok(await T('#proz') == '50 %', 'Song 096: Schritte abhaken', await T('#proz'))
        if BILD:
            await q.screenshot(path=f'{BILD}/hb-detail.png')
        await q.click('[data-zu]')
        await q.reload()
        ok(await J("JSON.parse(localStorage['play01.handbuch.leni']).fav.join()") == '111' and await q.locator('[data-fav="111"][aria-pressed=true]').count() == 1, 'Favorit bleibt nach dem Neuladen')

        await geh('duo')
        for m, pm in ((36, 72), (60, 96), (84, 48)):
            await q.click(f'#dkb [data-m="{m}"]', position={'x': 5, 'y': 170})
            ok(await q.locator(f'#dkb [data-m="{pm}"].an, #dkb [data-m="{pm}"].an2').count() == 1, f'Duo: {m} und {pm} klingen gleich')
        ok(await J(stand) == vorher, 'Lernstände unverändert')

        await wer('emma')
        await q.goto(HB + '#songbook')
        ok(await q.locator('.herz[aria-pressed=true]').count() == 0 and await J("localStorage['play01.handbuch.emma'] === undefined"), 'Emma sieht Lenis Favoriten nicht')
        await q.click('[data-prof=e]')
        await q.reload()
        ok(await J("document.documentElement.dataset.p") == 'k', 'Erwachsenenansicht bleibt nicht im Kinderprofil hängen')

        # Darstellung
        for name, w, h in (('iPad quer', 1180, 820), ('iPad hoch', 820, 1180), ('iPhone', 390, 844)):
            await q.set_viewport_size({'width': w, 'height': h})
            for pr in 'ke':
                for v in ('start', 'knoepfe', 'leuchttasten', 'keys', 'songbook', 'duo'):
                    await q.goto(HB + '#' + v)
                    await q.click(f'[data-prof={pr}]')
                    breit = await J("document.documentElement.scrollWidth - innerWidth")
                    if breit > 0 or not await q.locator('h1').is_visible():
                        ok(False, f'{name} {pr} {v}: passt nicht', breit)
                    if BILD:
                        await q.wait_for_timeout(200)
                        await q.screenshot(path=f'{BILD}/hb-{name.replace(" ", "")}-{pr}-{v}.png')
            ok(True, f'{name}: alle Seiten gezeigt')
        zurueck = q.locator('#kopf .heim')
        ok(await zurueck.is_visible(), 'iPhone: Rückweg im Kopf')
        await b.close()
    if fehler:
        print('\nFEHLER: ' + ', '.join(fehler))
        sys.exit(1)
    print('\nAlles in Ordnung.')


asyncio.run(main())
