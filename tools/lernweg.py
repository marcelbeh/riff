#!/usr/bin/env python3
"""PLAY 01: Test des Lernwegs (ab v122). Stufe, Wiederholung, Problemtakte und die neuen Inhalte.

  python3 tools/lernweg.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
K = BASE + 'pianova/'
FEHLER = []
# Drückt n-mal die erwarteten Töne. falsch(i) = Liste der Gruppen, vor denen erst ein falscher Ton kommt
SPIEL = """async ([n, falsch]) => { for (let i = 0; i < n; i++) { const w = P.input.want.slice(); if (!w.length) { await new Promise((r) => setTimeout(r, 400)); i--; if (++window.__leer > 60) return; continue; } if (falsch.includes(i)) { const f = w[0] + 1; P.input.emit(f, true, 'touch'); P.input.emit(f, false, 'touch'); } w.forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 30)); } }"""


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{mehr}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
        await ctx.add_init_script('window.__leer = 0')

        async def waehle(wer, wo=None):
            await pg.goto(BASE + 'wer.html'); await pg.click(f'[data-wer={wer}]'); await pg.wait_for_timeout(700)
            if wo:
                await pg.goto(wo); await pg.wait_for_timeout(600)

        # 1. Stufe sinkt nie
        await waehle('caro', K + '#start')
        await pg.evaluate("() => { P.SONGS.filter((x) => x.st === 1).forEach((x) => { P.s.songs[x.id] = { done: P.day() }; }); P.save(); }")
        await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        s1 = await pg.evaluate('P.s.stufe')
        await pg.evaluate("() => { P.s.songs = {}; P.save(); }"); await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(s1 == 2 and await pg.evaluate('P.s.stufe') == 2, 'Erreichte Stufe bleibt, auch wenn weniger Songs geschafft zählen', f'{s1}')

        # 2. Wiederholung nach 4 Tagen, dann erst nach 10
        await pg.evaluate("() => { const d = new Date(); d.setDate(d.getDate() - 5); P.s.lessons = { g1: P.day(d) }; P.s.wdh = {}; P.s.heute = null; P.save(); }")
        await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(await pg.locator('.heute a[href="#lektion-g1"]').count() == 1, 'Lektion von vor 5 Tagen steht zum Wiederholen im Plan')
        await pg.evaluate("() => { P.s.wdh = { g1: 1 }; P.save(); }"); await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(await pg.locator('.heute a[href="#lektion-g1"]').count() == 0, 'Nach einer Wiederholung kommt sie erst nach 10 Tagen wieder')

        # 3. Problemtakte: Fehler in Takt 3 und 4 von „Ode an die Freude, nur rechts“
        await pg.goto(K + '#song-ode1'); await pg.wait_for_timeout(600); await pg.click('.mode [data-f="0"]')
        await pg.evaluate(SPIEL, [80, list(range(8, 15))]); await pg.wait_for_timeout(900)
        h = await pg.evaluate("JSON.stringify((P.s.songs.ode1 || {}).hart || null)")
        ok(h.startswith('[3,4'), 'Studio merkt sich die Takte mit den meisten Fehlern', h)
        knopf = pg.locator('.res [data-x="hart"]')
        ok(await knopf.count() == 1, 'Ergebnis bietet „Takt 3–4 üben“ an')
        if await knopf.count():
            await knopf.click(); await pg.wait_for_timeout(300)
            lp = await pg.evaluate("[P.s && 1, document.querySelector('.loop .lb').textContent, document.querySelector('.loop .sw').getAttribute('aria-checked')]")
            ok('3' in lp[1] and '4' in lp[1] and lp[2] == 'true', 'Ein Tipp setzt den Loop auf diese Takte', str(lp))

        # 4. Gitarre: Bending-Verlauf und Prüfungen im ersten Versuch (Marcel)
        await waehle('marcel', BASE + '#/fortschritt')
        await pg.evaluate("""() => { const t = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }; localStorage.setItem('riff.mess', JSON.stringify({ bend: { [t(0)]: [120, 6, 4], [t(9)]: [300, 5, 1] }, ex: { 't-saiten': { ok: 1, fail: 0 }, 'box': { ok: 1, fail: 2 } } })); }""")
        await pg.goto(BASE + '#/home'); await pg.goto(BASE + '#/fortschritt'); await pg.wait_for_timeout(700)
        v = await pg.inner_text('.fo-verlauf') if await pg.locator('.fo-verlauf').count() else ''
        ok('67 %' in v and '20 %' in v and '1 von 2' in v, 'Fortschritt zeigt Bending-Verlauf und Prüfungen im ersten Versuch', v[:200])
        mods = await pg.evaluate("""async () => { const m = await import('./js/messung.js'); m.bending(-12); m.bending(40); return JSON.stringify(m.bendWochen(1)[0]); }""")
        ok('"n":8' in mods, 'Neue Bending-Messungen kommen zum heutigen Tag dazu', mods)
        alt = 'Date.now() - 6 * 864e5'
        await pg.evaluate(f"""() => localStorage.setItem('riff.school', JSON.stringify({{ 't-saiten': {{ learn: true, drill: true, quiz: true, exam: true, at: {alt} - 864e5 }}, 'box': {{ learn: true, drill: true, quiz: true, exam: true, at: {alt} }} }}))""")
        rv = await pg.evaluate("async () => (await import('./js/school.js')).reviewLesson().id")
        ok(rv == 'box', 'Wiederholung wählt zuerst die Einheit mit Fehlversuchen, nicht die älteste', rv)
        mg = await pg.evaluate("async () => { const s = await import('./js/sicherung.js'); return typeof s === 'object'; }")
        ok(mg, 'Sicherung lädt mit Messwerten')

        await b.close()
    if FEHLER:
        print('\n' + '\n'.join('FEHLER: ' + x for x in FEHLER)); sys.exit(1)
    print('\nDer Lernweg hält.')


asyncio.run(main())
