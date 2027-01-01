#!/usr/bin/env python3
"""PLAY 01: Smoke-Test. Öffnet die wichtigsten Seiten von Gitarre, Keyboard und Kids-Modus
und meldet JavaScript-Fehler, fehlende Dateien und leere Seiten.

  python3 tools/smoke.py [Basis-URL]      Standard: http://localhost:8123/riff/

Braucht: pip install playwright && playwright install chromium
Optional: CHROME=/pfad/zu/chrome
"""
import asyncio
import os
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'

GITARRE = ['#/home', '#/schule', '#/songs', '#/werkzeuge', '#/tools', '#/sound', '#/abschnitte', '#/pentatonik', '#/fortschritt', '#/einstellungen']
KEYBOARD = ['#start', '#lektion-n9', '#lektion-n10', '#uebung-blitz2', '#uebung-gemischt', '#kurse', '#songs', '#uebungen', '#werkzeuge', '#akkorde', '#fortschritt', '#einstellungen', '#song-ode1']
KIDS = ['#start', '#k-frei', '#k-spiel-mini', '#k-spiel-noten', '#weltkarte', '#k-welt-toninsel', '#k-welt-songuniversum', '#lieder', '#k-lied-haenschen1',
        '#k-spiel-finden', '#k-spiel-finde-cde', '#spiele', '#eltern']


async def visit(page, url, problems, label):
    before = len(problems)
    await page.goto(url)
    await page.wait_for_timeout(700)
    text = (await page.evaluate("document.body.innerText") or '').strip()
    if len(text) < 20:
        problems.append(f'{label}: Seite ist leer')
    if url.endswith('#/einstellungen') or url.endswith('#einstellungen'):
        name = re.search(r"APP_NAME = '([\d.]+)'", (Path(__file__).parent.parent / 'js/app.js').read_text(encoding='utf-8')).group(1)
        if f'PLAY 01 · Version {name}' not in text:
            problems.append(f'{label}: Version {name} wird nicht angezeigt')
    print(('OK   ' if len(problems) == before else 'FEHL ') + label)


async def main():
    problems = []
    async with async_playwright() as p:
        kw = {'args': ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']}
        if os.environ.get('CHROME'):
            kw['executable_path'] = os.environ['CHROME']
        browser = await p.chromium.launch(**kw)
        for name, viewport in [('iPhone', {'width': 390, 'height': 844}), ('iPad', {'width': 1180, 'height': 820})]:
            ctx = await browser.new_context(viewport=viewport)
            await ctx.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
            page = await ctx.new_page()
            where = {'label': ''}
            page.on('pageerror', lambda e: problems.append(f'{where["label"]}: JavaScript-Fehler: {e}'))
            page.on('response', lambda r: r.status >= 400 and r.url.startswith(BASE) and problems.append(
                f'{where["label"]}: {r.status} für {r.url[len(BASE):]}'))
            wer = lambda n: page.evaluate(f"sessionStorage.setItem('play01.wer', '{n}'); sessionStorage.setItem('play01.aktiv', Date.now())")
            where['label'] = f'{name} Wer spielt'
            await visit(page, BASE, problems, where['label'])
            if not page.url.endswith('wer.html'):
                problems.append(f'{name}: Beim ersten Öffnen erscheint die Auswahl nicht')
            await wer('marcel')
            for h in GITARRE:
                where['label'] = f'{name} Gitarre {h}'
                await visit(page, BASE + h, problems, where['label'])
            await page.goto(BASE + 'wer.html')
            await wer('caro')
            for h in KEYBOARD:
                where['label'] = f'{name} Keyboard {h}'
                await visit(page, BASE + 'pianova/' + h, problems, where['label'])
            await wer('emma')
            await page.goto(BASE + 'wer.html')
            for h in KIDS:
                where['label'] = f'{name} Kids {h}'
                await visit(page, BASE + 'pianova/' + h, problems, where['label'])
            if name != 'iPhone':
                await ctx.close(); continue
            # Mikrofon: in einer Übung an, nach dem Verlassen pausiert es
            where['label'] = f'{name} Mikrofon'
            await page.goto(BASE + 'wer.html')
            await wer('marcel')
            await page.goto(BASE + 'pianova/#song-ode1')
            await page.wait_for_timeout(500)
            ok = await page.evaluate("P.input.mic().then((r) => r.ok)")
            if ok:
                await page.evaluate("location.hash = '#start'")
                await page.wait_for_timeout(21000)
                if not await page.evaluate("P.input.paused()"):
                    problems.append(f'{name}: Mikrofon läuft nach dem Verlassen der Übung weiter')
                await page.evaluate("location.hash = '#song-ode1'")
                await page.wait_for_timeout(800)
                if await page.evaluate("P.input.paused() || P.input.src !== 'mic'"):
                    problems.append(f'{name}: Mikrofon wacht in der Übung nicht wieder auf')
            print(('OK   ' if not any(x.startswith(name + ': Mikro') for x in problems) else 'FEHL ') + where['label'])
            await ctx.close()
        await browser.close()
    if problems:
        print('\n' + '\n'.join('FEHLER: ' + x for x in problems))
        sys.exit(1)
    print('\nAlles in Ordnung.')


asyncio.run(main())
