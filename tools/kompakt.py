#!/usr/bin/env python3
"""PLAY 01: Test des Kurses „Theorie kompakt“ (Gitarre).

  python3 tools/kompakt.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
Rechnet alle Griffe nach und spielt alle acht Einheiten durch (Selbstprüfung statt Mikrofon).
"""
import asyncio
import os
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
BILD = sys.argv[2] if len(sys.argv) > 2 else None
FEHLER = []
N = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split()
OPEN = dict(e=64, B=59, G=55, D=50, A=45, E=40)


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{mehr}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


def akkord(midis):
    """Name aus den Tönen: E, Em oder E5. None, wenn es kein einfacher Akkord ist"""
    t = {m % 12 for m in midis}
    for r in range(12):
        for form, art in (({0, 4, 7}, ''), ({0, 3, 7}, 'm'), ({0, 7}, '5')):
            if t == {(r + x) % 12 for x in form}:
                return N[r] + art
    return None


def griffe():
    """Jeder Griff in Übung und Anwendung muss zu dem Akkord passen, der darüber steht"""
    src = (Path(__file__).resolve().parent.parent / 'js/kompakt.js').read_text(encoding='utf-8')
    m = lambda g: [OPEN[x[0]] + int(x[1:]) for x in re.split(r'[ +]', g)]
    soll = {'E3 A2 D0 G0 B0 e3': 'G', 'A3 D2 G0 B1 e0': 'C', 'D0 G2 B3 e2': 'D', 'E0 A2 D2 G0 B0 e0': 'Em', 'E0 A2 D2 G1 B0 e0': 'E', 'A0 D2 G2 B2 e0': 'A', 'A0 D2 G2 B1 e0': 'Am', 'E1 A3 D3 G2 B1 e1': 'F',
            'A7 D9 G9 B9 e7': 'E', 'E5 A7 D7 G6 B5 e5': 'A', 'A2 D4 G4 B3 e2': 'Bm', 'A4 D6 G6 B5': 'C♯m', 'D7 G6 B5': 'A', 'D6 G4 B5': 'E', 'D2 G1 B0': 'E', 'D9 G9 B9': 'E', 'D2 G0 B1': 'C', 'D3 G1 B2': 'C♯', 'D4 G2 B3': 'D',
            'D5 G3 B4': 'D♯', 'D7 G5 B6': 'F', 'D5 G5 B5': 'C', 'D11 G9 B9': 'C♯m', 'D11 G9 B10': 'A', 'D5 G4 B3': 'G', 'G4 B5 e4': 'E', 'E3 A5': 'G5', 'A3 D5': 'C5', 'A5 D7': 'D5', 'E5 A7': 'A5', 'A7 D9': 'E5', 'A7 D9 G9': 'E5', 'E0 A2 D2': 'E5'}
    falsch = [f'{g}: {akkord(m(g))} statt {n}' for g, n in soll.items() if akkord(m(g)) != n]
    ok(not falsch, f'{len(soll)} Griffe rechnerisch richtig', falsch)
    alle = {g.replace('+', ' ') for g in re.findall(r"'((?:[eBGDAE]\d+ ){1,5}[eBGDAE]\d+)'", src)}
    frei = {g for g in alle if g not in soll}
    # Übrig bleiben dürfen nur Tonfolgen und Listen gesuchter Töne
    ok(all(len(g.split()) >= 4 or g in soll for g in frei), 'Kein Griff ohne Prüfung', sorted(frei))
    formen = re.findall(r"t: '([^']+)', say", src)
    ok(len(formen) == 5 and all(akkord(m(f.replace('!', ''))) == 'E' for f in formen), 'Alle fünf Formen ergeben E-Dur', formen)
    grund = [next(x for x in f.split() if '!' in x).strip('!') for f in formen]
    ok(all((OPEN[g[0]] + int(g[1:])) % 12 == 4 for g in grund), 'Der farbige Ton jeder Form ist der Grundton E', grund)


async def main():
    griffe()
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
        await pg.goto(BASE + 'wer.html'); await pg.click('[data-wer=marcel]'); await pg.wait_for_timeout(700)
        bild = lambda n, **k: pg.screenshot(path=f'{BILD}/{n}.png', **k) if BILD else asyncio.sleep(0)
        await pg.goto(BASE + '#/schule'); await pg.wait_for_selector('.sc-extra')
        vor = await pg.inner_text('.sc-sum')
        ok(await pg.locator('.sc-extra .sc-row').count() == 8, 'Kursseite zeigt acht Einheiten')
        await pg.click('.sc-extra summary'); await pg.wait_for_timeout(300)
        await pg.locator('.sc-extra').scroll_into_view_if_needed(); await bild('uebersicht')
        ids = await pg.evaluate("async () => (await import('./js/kompakt.js')).KOMPAKT.lessons")
        spiel = 0
        for n, i in enumerate(ids):
            await pg.goto(BASE + f'#/schule/{i}'); await pg.wait_for_selector('.ln')
            L = await pg.evaluate("async (i) => { const l = (await import('./js/kompakt.js')).KOMPAKT_LESSONS[i]; return { learn: l.learn.length, quiz: l.quiz.map((q) => ({ find: q.find, correct: q.correct })) }; }", i)
            for k in range(L['learn']):
                breit = await pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
                if not breit:
                    ok(False, f'{i} Schritt {k + 1}: Seite passt in die Breite')
                if await pg.locator('.ln-formen').count():
                    for f in range(5):
                        await pg.click(f'[data-form="{f}"]'); await pg.wait_for_timeout(60)
                        t = await pg.evaluate("[document.querySelectorAll('.fb-dot:not(.ghost)').length, document.querySelectorAll('.fb-dot.root').length, document.querySelectorAll('.fb-dot').length]")
                        if t[:2] != [3, 1]:
                            ok(False, f'Form {f}: drei Töne, ein Grundton', t)
                    await pg.click('[data-form="2"]')
                if await pg.locator('#lp').count():
                    await pg.click('#lp')
                await bild(f'{n + 1}-{k + 1}')
                await pg.click('#nx')
            await pg.wait_for_selector('.wie'); await bild(f'{n + 1}-ueben', full_page=True)
            await pg.click('.ph-play'); await pg.wait_for_timeout(200)
            await pg.locator('#st > .lesson-nav #nx').click(); await pg.click('#go')
            for q in L['quiz']:
                if q['find']:
                    if n in (3, 7):
                        await bild(f'{n + 1}-frage')
                    for s, f in q['find']:
                        await pg.locator(f'.fb-hit[data-s="{s}"][data-f="{f}"]').click(force=True)
                    await pg.wait_for_timeout(450)
                else:
                    await pg.click(f'[data-o="{q["correct"]}"]')
                if not (await pg.inner_text('#why')).startswith(('Genau', 'Richtig', 'Stimmt')):
                    ok(False, f'{i}: richtige Antwort wird angenommen', await pg.inner_text('#why'))
                await pg.click('#qn')
            await pg.click('#nx'); await pg.wait_for_selector('#xs'); await pg.click('#xs')
            for c in await pg.locator('.tasks input').all():
                await c.check()
            await pg.click('#ok'); await pg.wait_for_selector('.x-res.ok')
            t = await pg.inner_text('main')
            spiel += await pg.locator('.confetti').count() + len(re.findall('Superkraft|Mission|Quiz|Hausaufgabe', t))
            if n < 7:
                ok(await pg.inner_text('#nx') == 'Nächste Einheit: ' + await pg.evaluate("async (i) => (await import('./js/kompakt.js')).KOMPAKT_LESSONS[i].title", ids[n + 1]), f'Einheit {n + 1} durchgespielt, danach kommt Einheit {n + 2}')
        ok(spiel == 0, 'Keine Superkraft, kein Konfetti, keine Mission', spiel)
        await pg.goto(BASE + '#/schule'); await pg.wait_for_selector('.sc-extra'); await pg.wait_for_timeout(300)
        ok(await pg.inner_text('.sc-sum') == vor, 'Fortschritt der Gitarrenschule bleibt unverändert')
        ok('8 von 8' in await pg.inner_text('.sc-extra .sc-cn'), 'Kurs steht auf 8 von 8')
        await pg.goto(BASE + '#/schule/t-saiten'); await pg.wait_for_selector('.sc-steps')
        ok('Mission' in await pg.inner_text('.sc-steps') and 'Entdecken' in await pg.inner_text('.sc-steps'), 'Die bisherigen Einheiten sehen aus wie vorher')
        await b.close()
    print('\nAlles in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
