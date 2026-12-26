#!/usr/bin/env python3
"""PLAY 01: prüft die Lektion „Gut sitzen, locker spielen“ (Person am Keyboard in 3D, nur Erwachsene).

  python3 tools/haltung.py [Basis-URL]      Standard: http://localhost:8123/riff/

Geprüft wird: Neue beginnen mit der Lektion, wer den Kurs schon begonnen hat, verliert keinen Fortschritt, alle vier Schritte laufen durch,
die Fehlerbilder stellen die Person sichtbar um, der Regler urteilt richtig, nichts ragt heraus, „Weiter“ bleibt sichtbar, es läuft offline
und ohne 3D. Mit BILDER=<Ordner> entstehen Bildschirmfotos.
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
BILDER = os.environ.get('BILDER')
fehler = []
MODUL = "(await import(new URL('js/haltung.js', location.href).href)).test"


def ok(gut, name, mehr=''):
    print(('OK   ' if gut else 'FEHL ') + name + ('' if gut else f'  {mehr}'))
    if not gut:
        fehler.append(name)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
        q = await ctx.new_page()
        q.set_default_timeout(60000)
        q.on('pageerror', lambda e: ok(False, 'JavaScript-Fehler', str(e)))
        J = q.evaluate
        await q.goto(BASE + 'wer.html')
        await J("localStorage.setItem('play01.eingabe', 'touch')")

        async def auf(n, h):
            await q.goto(BASE + 'wer.html')
            await J("(n) => { sessionStorage.setItem('play01.wer', n); sessionStorage.setItem('play01.aktiv', Date.now()); }", n)
            await q.goto(BASE + 'pianova/' + h)
            await q.wait_for_function('window.P && P.s')
            await q.wait_for_timeout(400)

        async def bereit():
            await q.wait_for_function(f"async () => {MODUL}.bereit()")

        async def foto(n):
            if BILDER:
                await q.wait_for_timeout(300)
                await q.screenshot(path=f'{BILDER}/{n}.png')

        # Wer neu ist, beginnt damit. Wer schon begonnen hat, behält Prozent und nächste Lektion
        await auf('caro', '#start')
        ok(await J("document.querySelector('.go').getAttribute('href')") == '#lektion-g0', 'Neu: „Jetzt starten“ führt zur Haltung')
        r = await J("() => { const g = P.KURSE[0], alt = P.s.lessons; P.s.lessons = { g1: P.day(), g2: P.day() }; const a = [P.kursPct(g), P.zaehlt(g).find((l) => !P.s.lessons[l.id]).id]; g.lessons.forEach((l) => { if (l.id !== 'g0') P.s.lessons[l.id] = P.day(); }); a.push(P.kursPct(g), P.kursNow().id); P.s.lessons.g0 = P.day(); a.push(P.kursPct(g)); P.s.lessons = alt; return a; }")
        ok(r[:3] == [25, 'g3', 100] and r[3] != 'g' and r[4] == 100, 'Schon begonnen: Prozent und nächste Lektion bleiben', r)

        # Alle Schritte am iPhone
        await q.goto(BASE + 'pianova/#lektion-g0')
        await bereit()
        W = {}
        for w in ['ok', 'hoch', 'tief', 'nah', 'weit', 'krumm']:
            await q.click(f'.hal-wahl [data-k={w}]')
            W[w] = await J(f"async () => {MODUL}.sofort()")
            ok(await q.locator('.hal-pin').count() >= 2 and (await q.locator('.hal-pin.f').count() > 0) == (w != 'ok'), f'Sitzen, {w}: Hinweise am Bild')
            schief = {}
            for s, g in (await J(f"async () => {MODUL}.gelenke()")).items():
                for n, von, bis in (('ellbogen', 25, 130), ('knie', 60, 115), ('handgelenk', 0, 50), ('luecke', 0, 6), ('fuss', .09, .11), ('ellbogenHinten', .02, .3), ('knieVorn', .1, .4), ('knieAussen', 0, .04)):
                    if not von <= g[n] <= bis:
                        schief[s + ' ' + n] = round(g[n], 3)
            ok(not schief, f'Sitzen, {w}: Gelenke sitzen und beugen richtig', schief)
            await foto(f'sitzen-{w}')
        ok(abs(W['ok']) < 6 and W['hoch'] > W['ok'] + 10, 'Unterarm: richtig waagerecht, zu hoch steigt an', W)
        for i, v in enumerate(['seite', 'vorn']):
            await q.click(f'.hal-sicht [data-k={v}]')
        await q.click('[data-next]')
        await bereit()
        for w in ['ok', 'tief', 'hoch', 'flach']:
            await q.click(f'.hal-wahl [data-k={w}]')
            await J(f"async () => {MODUL}.sofort()")
            await foto(f'haende-{w}')
        ok(await q.inner_text('.shead h1') == 'Deine Hände', 'Schritt 2: Hände')
        await q.click('[data-vor]')
        ok(await q.inner_text('.shead h1') == 'Dein Sitz', '„Zurück“ geht einen Schritt zurück')
        await q.click('[data-next]')
        await q.click('[data-next]')
        await bereit()
        for h, t in ((64, 'Zu niedrig'), (73.5, 'Passt'), (88, 'Zu hoch')):
            await J("(v) => { const e = document.getElementById('hal-h'); e.value = v; e.dispatchEvent(new Event('input')); }", h)
            await J(f"async () => {MODUL}.sofort()")
            ok((await q.inner_text('.hal-urteil')).startswith(t), f'Ständer bei {h} cm: {t}', await q.inner_text('.hal-urteil'))
        await foto('staender')
        await q.click('[data-next]')
        await q.wait_for_selector('.hal-check')
        for x in await q.locator('.hal-check label').all():
            await x.click()
        ok('Alles bereit' in await q.inner_text('.hal-check [role=status]'), 'Check vollständig')
        await foto('tipps')
        await q.click('[data-next]')
        ok(await J("P.s.lessons.g0 === P.day()") and 'Wo ist das C?' in await q.inner_text('.fin'), 'Lektion abgeschlossen, danach kommt „Wo ist das C?“')
        await foto('fertig')

        # Größen: nichts ragt heraus, „Weiter“ bleibt im Bild
        for b0, h0 in ((320, 568), (390, 844), (844, 390), (820, 1180), (1180, 820)):
            await q.set_viewport_size({'width': b0, 'height': h0})
            await q.goto(BASE + 'pianova/#kurse')
            await q.wait_for_selector('.kurs')
            await J("P.s.punkt = null; P.save()")
            await q.goto(BASE + 'pianova/#lektion-g0')
            await bereit()
            schlecht = []
            for i in range(4):
                if i < 3:
                    await bereit()
                    await J(f"async () => {MODUL}.sofort()")
                else:
                    await q.wait_for_selector('.hal-tipps')
                m = await J("() => { const w = document.querySelector('[data-next]').getBoundingClientRect(), v = document.querySelector('.hal-bild'), r = v && v.getBoundingClientRect(); return [document.documentElement.scrollWidth <= innerWidth, w.bottom <= innerHeight && w.right <= innerWidth && w.top > 0, !r || (r.height > 170 && r.left >= 0 && r.right <= innerWidth), !document.querySelector('.hal-host') || document.querySelector('.hal-host').scrollWidth <= document.querySelector('.hal-host').clientWidth + 1]; }")
                if not all(m):
                    schlecht.append((i, m))
                await foto(f'g{b0}-{i}')
                if i < 3:
                    await q.click('[data-next]')
            ok(not schlecht, f'{b0} × {h0}: alles im Bild', schlecht)

        # Kinder: eigene Oberfläche, Hinweise nur unter „Für Eltern“
        await auf('emma', '#eltern')
        t = await q.inner_text('main')
        ok('Fußbank' in t and 'X-Ständer' in t and await q.locator('.hal').count() == 0, 'Kids: Tipps zum Sitzen unter „Für Eltern“')

        # Offline
        await auf('caro', '#kurse')
        await J("navigator.serviceWorker.ready.then(() => 1)")
        await q.wait_for_function("async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match(new URL('js/figur.js', location.href).href)) return true; return false; }")
        await ctx.set_offline(True)
        await q.reload()
        await q.wait_for_function('window.P && P.s')
        await J("P.s.punkt = null; P.save()")
        await q.goto(BASE + 'pianova/#lektion-g0')
        await bereit()
        ok(True, 'Läuft offline')
        await ctx.set_offline(False)
        await ctx.close()

        # Ohne WebGL: Text und „Weiter“ gehen trotzdem
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        q = await ctx.new_page()
        await q.add_init_script("HTMLCanvasElement.prototype.getContext = ((f) => function (a, ...r) { return /webgl/.test(a) ? null : f.call(this, a, ...r); })(HTMLCanvasElement.prototype.getContext)")
        J = q.evaluate
        await auf('caro', '#lektion-g0')
        await q.wait_for_function("document.querySelector('.hal-lade') && document.querySelector('.hal-lade').textContent.includes('3D-Ansicht')")
        await q.click('.hal-wahl [data-k=krumm]')
        ok('rund' in await q.inner_text('.hal-sag'), 'Ohne 3D: Erklärungen bleiben')
        for _ in range(4):
            await q.click('[data-next]')
        ok(await J("!!P.s.lessons.g0"), 'Ohne 3D: Lektion lässt sich abschließen')
        await b.close()
    print('\nAlles in Ordnung.' if not fehler else f'\n{len(fehler)} Fehler: ' + ', '.join(fehler))
    sys.exit(1 if fehler else 0)


asyncio.run(main())
