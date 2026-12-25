#!/usr/bin/env python3
"""PLAY 01: prüft „Beispiel ansehen“ mit den 3D-Händen (nur Erwachsene).

  python3 tools/haende.py [Basis-URL]      Standard: http://localhost:8123/riff/

Geprüft wird: In jeder Spielaufgabe der Kurse trifft jede Fingerkuppe ihre Taste, kein Finger springt, das Fenster öffnet und schließt,
„Jetzt du“ startet die Aufgabe, Tasten zählen währenddessen nicht, der Lernstand bleibt gleich, Kids sehen keinen Knopf,
es läuft offline und nichts ragt seitlich heraus. Mit BILDER=<Ordner> entstehen Bildschirmfotos.
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
BILDER = os.environ.get('BILDER')
fehler = []


def ok(gut, name, mehr=''):
    print(('OK   ' if gut else 'FEHL ') + name + ('' if gut else f'  {mehr}'))
    if not gut:
        fehler.append(name)


ALLE = """async () => {
  const E = await import(new URL('js/haende.js', location.href).href); await new E.Hand(1, 0xffffff, 0xffffff).laden();
  let toene = 0, aufgaben = 0, weit = [0], ruck = [0];
  for (const k of P.KURSE) for (const l of k.lessons) for (const s of l.steps) {
    if (!(s.r || s.l || s.song)) continue; aufgaben++; const o = s.song ? P.fassung(P.song(s.song), s.griffe ? 'griffe' : 'original') : P.build({ r: s.r, l: s.l });  P.build(o);
    for (const h of ['r', 'l']) { const n = o.notes.filter((x) => x.h === h); if (!n.length) continue; if (n.some((x) => !(x.f >= 1 && x.f <= 5))) weit = [99, l.title, 'ohne Finger'];
      const Q = E.plane(n, h === 'r' ? 1 : -1), p = E.pruefe(Q); toene += p.length; if (p[0][0] > weit[0]) weit = [p[0][0], l.title, s.h, h, ...p[0]]; if (p.some((x) => x[4] > 2 || x[5] < .8)) weit = [98, l.title, s.h, h];
      let v = null; for (let t = -1; t < o.end + .5; t += .02) { const w = E.pose(Q, t).w; if (v) w.forEach((x, f) => x.forEach((y, j) => { const d = Math.abs(y - v[f][j]); if (!(d < 9)) ruck = [9, l.title]; if (d > ruck[0]) ruck = [d, l.title, s.h, h, t, f + 1]; })); v = w; } }
  }
  return { toene, aufgaben, weit, ruck };
}"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True)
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
            await q.wait_for_function("async () => (await import(new URL('js/beispiel.js', location.href).href)).test.bereit()")
            await q.wait_for_timeout(300)

        async def zeige(t):
            await J("async (t) => (await import(new URL('js/beispiel.js', location.href).href)).test.zeige(t)", t)

        async def bild(name):
            if BILDER:
                await q.screenshot(path=f'{BILDER}/{name}.png')

        async def schritt(n):  # Lektion bis zur n-ten Spielaufgabe weiterklicken
            for _ in range(8):
                if await q.locator('.over.block [data-x="g"]').count():
                    n -= 1
                    if n == 0:
                        return
                await q.click('[data-next]')
                await q.wait_for_timeout(100)

        await auf('marcel', '#start')
        r = await J(ALLE)
        ok(r['aufgaben'] >= 60 and r['toene'] > 900, f"{r['aufgaben']} Aufgaben mit {r['toene']} Tönen berechnet", r)
        ok(r['weit'][0] < 5, f"Jede Fingerkuppe trifft ihre Taste (größte Abweichung {r['weit'][0]} mm)", r['weit'])
        ok(r['ruck'][0] < .25, f"Kein Finger springt (größter Schritt {r['ruck'][0]:.2f})", r['ruck'])

        for wer in ('marcel', 'caro'):
            await auf(wer, '#lektion-h2')
            await schritt(1)
            ok(await q.locator('[data-x="v"]').inner_text() == 'Beispiel ansehen', f'{wer}: Knopf vor der Aufgabe')
        await bild('knopf')
        stand = "() => JSON.stringify(Object.keys(localStorage).filter((k) => /^(pianova|riff)/.test(k)).sort().map((k) => [k, localStorage[k]]))"
        vorher = await J(stand)
        await q.click('[data-x="v"]')
        await bereit()
        ok(await q.locator('dialog.bsp[open]').count() == 1 and await q.locator('.bsp-lade').is_hidden(), 'Beispiel öffnet')
        ok(await q.locator('#bsp-hand').is_hidden(), 'Handauswahl nur bei beiden Händen')
        await zeige(.95)
        ok('Daumen geht unter dem Mittelfinger durch auf das F' in await q.inner_text('.bsp-text'), 'Hinweis zum Umgreifen', await q.inner_text('.bsp-text'))
        await bild('desktop')
        await J("() => { P.input.emit(64, true, 'touch'); P.input.emit(64, false, 'touch'); }")
        ok(await J(stand) == vorher, 'Zuschauen ändert den Lernstand nicht')
        await q.click('.bsp-play')
        t0 = await q.locator('.bsp-lauf input').input_value()
        await q.wait_for_timeout(1500)
        ok(await q.locator('.bsp-lauf input').input_value() != t0, 'Das Beispiel läuft')
        for v in ('seite', 'vorn', 'oben'):
            await q.click(f'#bsp-sicht [data-v="{v}"]')
        ok(await q.locator('#bsp-sicht [data-v="oben"]').get_attribute('aria-pressed') == 'true', 'Ansicht wechselt')
        await q.click('.bsp-du')
        await q.wait_for_timeout(200)
        ok(await q.locator('dialog.bsp[open]').count() == 0 and await q.locator('.over.on').count() == 0, '„Jetzt du“ schließt und startet die Aufgabe')
        await J("() => { P.input.emit(64, true, 'touch'); P.input.emit(64, false, 'touch'); }")
        await q.wait_for_timeout(100)
        ok(await J("P.input.want.join()") == '65', 'Danach zählt die Eingabe wieder', await J("P.input.want.join()"))
        await q.click('.bsp-auf')
        await bereit()
        # Sofort beim Schließen, nicht erst mit dem nächsten Bild: sonst ginge auf langsamen Geräten der erste Ton verloren
        ok(await J("() => { document.querySelector('.bsp .x').click(); return !!P.input.handler; }"), 'Nach dem Schließen zählt sofort wieder jede Taste')
        await q.wait_for_timeout(200)
        ok(await J("P.input.want.join()") == '65' and await J('!!P.input.handler'), 'Knopf „Hände“ mitten in der Aufgabe: Die Stelle bleibt')
        # Zurück im Browser, während das Beispiel offen ist: Die neue Ansicht behält ihre Eingabe
        await q.click('.bsp-auf')
        await bereit()
        await J("location.hash = '#uebung-tasten'")
        await q.wait_for_timeout(500)
        ok(await q.locator('dialog.bsp[open]').count() == 0 and await J('!!P.input.handler'), 'Wechsel der Seite schließt das Beispiel')

        await auf('marcel', '#lektion-n1')
        await auf('marcel', '#uebung-puls')
        ok(await q.locator('.bsp-auf').count() == 0, 'Rhythmusübungen ohne Hände')
        await auf('marcel', '#song-ode')
        ok(await q.locator('.bsp-auf').count() == 0, 'Songs ohne Hände')
        await auf('marcel', '#uebung-tonleiter')
        await q.click('.bsp-auf')
        await bereit()
        ok(await q.locator('#bsp-hand').is_visible(), 'Tonleiter: Handauswahl da')
        for name, w, h in (('ipad', 1024, 768), ('ipad-hoch', 768, 1024), ('iphone', 390, 844), ('iphone-klein', 375, 667), ('iphone-quer', 844, 390)):
            await q.set_viewport_size({'width': w, 'height': h})
            await q.wait_for_timeout(300)
            await zeige(2.95)
            m = await J("() => { const d = document.querySelector('.bsp'), r = (s) => d.querySelector(s).getBoundingClientRect(); return { breit: d.scrollWidth, bild: r('.bsp-bild').height, du: r('.bsp-du').bottom, eng: [...d.querySelectorAll('.seg button')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }; }")
            ok(m['breit'] <= w and m['bild'] >= 150 and not m['eng'] and (m['du'] <= h or name == 'iphone-quer'), f'{name}: passt auf den Bildschirm', m)
            await bild(name)
        await q.set_viewport_size({'width': 390, 'height': 844})
        await q.click('.bsp .x')
        await bild('studio-iphone')
        await auf('marcel', '#lektion-h2')
        await schritt(1)
        await bild('knopf-iphone')

        for n in ('emma', 'leni'):
            await auf(n, '#k-lied-hohe-toene')
            ok(await q.locator('.bsp-auf, [data-x="v"]').count() == 0 and await J("performance.getEntriesByType('resource').every((x) => !/three|haende|beispiel/.test(x.name))"), f'{n}: kein Knopf, nichts geladen')

        # Offline: Dateien kommen aus dem Zwischenspeicher
        await auf('marcel', '#uebung-tonleiter')
        await J("navigator.serviceWorker ? (navigator.serviceWorker.register('../sw.js'), navigator.serviceWorker.ready.then(() => 1)) : 0")
        await q.reload()
        await q.wait_for_function('navigator.serviceWorker.controller')
        await ctx.set_offline(True)
        await q.reload()
        await q.wait_for_selector('.bsp-auf')
        await q.click('.bsp-auf')
        await bereit()
        ok(True, 'Beispiel läuft offline')
        await b.close()
    print('\n' + (f'{len(fehler)} Fehler' if fehler else 'Alles in Ordnung.'))
    sys.exit(1 if fehler else 0)


asyncio.run(main())
