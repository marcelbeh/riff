#!/usr/bin/env python3
"""PLAY 01: B oder H? Prüft, dass der Ton überall gleich heißt.

  python3 tools/tonnamen.py [Basis-URL]      Standard: http://localhost:8123/riff/

Regel: Der Ton heißt B, das kleine H auf der Taste ist das Zeichen auf dem Aufkleber. Pico spricht nur „B“, erklärt das H einmal
und danach nur als Hilfe. Die schwarze Taste daneben heißt nie nur B. Das kleine H bleibt innerhalb der Taste.
"""
import asyncio
import os
import re
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
fehler = []


def ok(gut, name, mehr=''):
    print(('OK   ' if gut else 'FEHL ') + name + ('' if gut else f'  {mehr}'))
    if not gut:
        fehler.append(name)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        q = await (await b.new_context(viewport={'width': 1180, 'height': 820})).new_page()
        q.on('pageerror', lambda e: ok(False, 'JavaScript-Fehler', str(e)))
        J = q.evaluate
        await q.goto(BASE + 'wer.html')
        await J("localStorage.setItem('play01.eingabe', 'touch')")

        async def auf(n, h):
            await q.goto(BASE + 'wer.html')
            await J("(n) => { sessionStorage.setItem('play01.wer', n); sessionStorage.setItem('play01.aktiv', Date.now()); }", n)
            await q.goto(BASE + 'pianova/' + h)
            await q.wait_for_function('window.P && P.s')
            await q.wait_for_timeout(500)

        drin = """() => [...document.querySelectorAll('.kbd .hz')].map((e) => { const r = e.getBoundingClientRect(), k = e.closest('button').getBoundingClientRect(); return r.width > 0 && r.left >= k.left - 1.5 && r.right <= k.right + 1.5 && r.top >= k.top; })"""

        for n in ('emma', 'leni'):
            await auf(n, '#k-frei')
            ok(await J("[P.name(71), P.name(70), P.name(70, true)].join()") == 'B,Ais,Ais', f'{n}: B und Ais')
            t = q.locator('.keys [data-m="71"]')
            ok(await t.locator('.hz').inner_text() == 'H' and '🐰' in await t.inner_text() and (await t.inner_text()).startswith('B'), f'{n}: Taste zeigt B, kleines H und den Hasen')
            ok(await q.locator('.keys .hz').count() == 1, f'{n}: kleines H nur auf dieser Taste')
            gesagt = await J('P.sprechtexte()')
            mit_h = [s for s in gesagt if re.search(r'\bH\b', s)]
            ok(mit_h == ['Auf deinem Aufkleber steht ein H.'], f'{n}: Pico spricht vom H nur beim Aufkleber', mit_h)

        # Erklärung genau einmal, danach nur als Hilfe
        await auf('emma', '#start')
        await J("P.s.kid.offen = true; delete P.s.kid.hb; P.save()")
        await auf('emma', '#k-lied-hohe-toene')
        await J("Math.random = () => .6; P.gesagt = []; const s = P.sag; P.sag = (t) => { P.gesagt.push(t); return s(t); }")
        await q.click('[data-go]')
        ok('Auf deinem Aufkleber steht ein H. Such den Hasen!' in await q.inner_text('.ask'), 'Erstes B: Aufkleber wird erklärt')
        for m in (60, 62):
            await J("(m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }", m)
        ok('Such den Hasen!' in await q.inner_text('.pw-blase p'), 'Hilfe beim B: Such den Hasen')
        ok(await J("P.s.kid.hb") == 1, 'Erklärung gemerkt')
        await auf('emma', '#k-lied-hohe-toene')
        await J("Math.random = () => .6")
        await q.click('[data-go]')
        x = await q.inner_text('.ask')
        ok('Aufkleber' not in x and 'B mit dem Hasen' in x, 'Danach nur noch: B mit dem Hasen', x)

        # Erwachsene
        await auf('caro', '#song-ode1')
        ok(await J("[P.name(71), P.name(70), P.name(70, true), P.chordName('Bb'), P.chordName('B7')].join()") == 'B,A♯,B♭,B♭,B7', 'Erwachsene: B, A♯ und B♭')
        ok(await q.locator('.keys .hz').first.inner_text() == 'H', 'Erwachsene: kleines H auf der Taste')
        await J("P.s.names = 'de'")
        ok(await J("[P.name(71), P.name(70, true), P.chordName('Bb'), P.chordName('B7'), P.tastenName(71).replace(/<[^>]+>/g, '')].join()") == 'H,B♭,B♭,H7,HB', 'Einstellung A H C: H mit kleinem B, nie zwei B')

        for w, h in ((1180, 820), (820, 1180), (390, 844)):
            await q.set_viewport_size({'width': w, 'height': h})
            for n, a in (('emma', '#k-frei'), ('leni', '#k-frei'), ('leni', '#k-spiel-echo'), ('caro', '#song-ode1')):
                await auf(n, a)
                d = await J(drin)
                ok(all(d), f'{w} px, {n} {a}: H liegt auf der Taste', d)
        await b.close()
    if fehler:
        print('\nFEHLER: ' + ', '.join(fehler))
        sys.exit(1)
    print('\nAlles in Ordnung.')


asyncio.run(main())
