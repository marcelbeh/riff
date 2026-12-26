#!/usr/bin/env python3
"""PLAY 01: Test der Gitarrenkurse Theorie und Praxis.

  python3 tools/kurse.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
Rechnet Griffe und gesuchte Töne nach, spielt alle 20 Einheiten durch (Selbstprüfung statt Mikrofon) und prüft den Check.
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
STAND = "() => JSON.parse(localStorage.getItem('riff.school') || '{}')"


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{mehr}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


ARTEN = [({0, 4, 7}, ''), ({0, 3, 7}, 'm'), ({0, 7}, '5'), ({0, 5, 7}, 'sus4'), ({0, 2, 7}, 'sus2'), ({0, 2, 4, 7}, 'add9'), ({0, 4, 7, 10}, '7'), ({0, 3, 7, 10}, 'm7')]


def namen(midis):
    """Alle Namen, die zu den Tönen passen (Dsus2 ist zugleich Asus4)"""
    t = {m % 12 for m in midis}
    return {N[r] + art for r in range(12) for form, art in ARTEN if t == {(r + x) % 12 for x in form}}


def griffe():
    """Jeder Griff im Theoriekurs muss der Akkord sein, der im Text steht"""
    src = (Path(__file__).resolve().parent.parent / 'js/kurs-theorie.js').read_text(encoding='utf-8')
    m = lambda g: [OPEN[x[0]] + int(x[1:]) for x in re.split(r'[ +]', g)]
    soll = {'E3 A2 D0 G0 B0 e3': 'G', 'A3 D2 G0 B1 e0': 'C', 'D0 G2 B3 e2': 'D', 'E0 A2 D2 G0 B0 e0': 'Em', 'E0 A2 D2 G1 B0 e0': 'E', 'A0 D2 G2 B2 e0': 'A', 'A0 D2 G2 B1 e0': 'Am', 'E1 A3 D3 G2 B1 e1': 'F',
            'A7 D9 G9 B9 e7': 'E', 'E5 A7 D7 G6 B5 e5': 'A', 'A2 D4 G4 B3 e2': 'Bm', 'A4 D6 G6 B5': 'C♯m', 'D7 G6 B5': 'A', 'D6 G4 B5': 'E', 'D2 G1 B0': 'E', 'D9 G9 B9': 'E', 'D2 G0 B1': 'C', 'D3 G1 B2': 'C♯', 'D4 G2 B3': 'D',
            'D5 G3 B4': 'D♯', 'D7 G5 B6': 'F', 'D5 G5 B5': 'C', 'D11 G9 B9': 'C♯m', 'D11 G9 B10': 'A', 'D5 G4 B3': 'G', 'G4 B5 e4': 'E', 'E3 A5': 'G5', 'A3 D5': 'C5', 'A5 D7': 'D5', 'E5 A7': 'A5', 'A7 D9': 'E5', 'A7 D9 G9': 'E5', 'E0 A2 D2': 'E5',
            'D0 G2 B3 e3': 'Dsus4', 'D0 G2 B3 e0': 'Dsus2', 'A3 D2 G0 B3 e3': 'Cadd9', 'E3 A2 D0 G0 B3 e3': 'G', 'E0 A2 D0 G1 B0 e0': 'E7', 'A4 D6 G4 B5': 'C♯m7', 'E5 D7 G6 B5': 'A', 'E0 G1 B0': 'E', 'A7 D9 G9 B9': 'E', 'E3 A5 D5 G4 B3 e3': 'G'}
    falsch = [f'{g}: {namen(m(g))} statt {n}' for g, n in soll.items() if n not in namen(m(g))]
    ok(not falsch, f'{len(soll)} Griffe rechnerisch richtig', falsch)
    alle = {g.replace('+', ' ') for g in re.findall(r"'((?:[eBGDAE]\d+ ){1,5}[eBGDAE]\d+)'", src)}
    frei = {g for g in alle if g not in soll and len(g.split()) > 1 and len({x[0] for x in g.split()}) == len(g.split())}
    # Übrig bleiben dürfen nur Tonfolgen und Listen gesuchter Töne
    ok(frei <= {'E9 D11 e9', 'B12 B9 G9', 'D11 G9', 'G9 D11', 'B9 G9'}, 'Kein Griff ohne Prüfung', sorted(frei))
    formen = re.findall(r"t: '([^']+)', say", src)
    ok(len(formen) == 5 and all('E' in namen(m(f.replace('!', ''))) for f in formen), 'Alle fünf Formen ergeben E-Dur', formen)
    grund = [next(x for x in f.split() if '!' in x).strip('!') for f in formen]
    ok(all((OPEN[g[0]] + int(g[1:])) % 12 == 4 for g in grund), 'Der farbige Ton jeder Form ist der Grundton E', grund)


# Jede Einheit in den Kursen und im Zusatz ist vollständig, Antworten passen, jede Tab hat gültige Töne
PLAN = """async () => {
  const L = await import('./js/lessons.js'); const f = []; const kurs = L.KURSE.flatMap((k) => k.lessons), zusatz = L.ZUSATZ.flatMap((z) => z.lessons);
  const alle = [...kurs, ...zusatz];
  if (new Set(alle).size !== alle.length) f.push('Einheit doppelt'); if ([...L.WEG].sort().join() !== [...kurs].sort().join()) f.push('Weg und Kurse verschieden');
  for (const id of alle) { const x = L.LESSONS[id]; if (!x) { f.push(id + ' fehlt'); continue; }
    if (!x.learn.length || !x.drill || !x.exam || x.self.length !== 3) f.push(id + ' unvollständig');
    if (kurs.includes(id) && x.learn.length > 7) f.push(id + ' zu lang');
    for (const q of x.quiz) { if (q.options ? !q.options[q.correct] : !q.find.every(([s, b]) => b >= q.frets[0] && b <= q.frets[1] && (!q.strings || q.strings.includes(s)))) f.push(id + ': Frage ' + q.q);
      for (const n of q.show || []) if (q.find && q.find.some(([s, b]) => s === n.s && b === n.f) && n.c !== 'ghost' && !/Welcher Ton/.test(q.q)) f.push(id + ': Lösung steht schon da'); }
    for (const s of x.learn) if (s.board) for (const n of s.board.dots) if (n.f < s.board.frets[0] || n.f > s.board.frets[1]) f.push(id + ': Punkt außerhalb'); }
  const P = L.KURSE[1]; for (const id of P.lessons) { const x = L.LESSONS[id]; if (!x.drill.plan || x.drill.plan.length !== 3 || !x.drill.hakt) f.push(id + ' ohne Übeplan'); if (x.nach && L.WEG.indexOf(x.nach) > L.WEG.indexOf(id)) f.push(id + ' kommt vor seiner Theorie'); }
  return { f, n: [L.KURSE[0].lessons.length, P.lessons.length, zusatz.length], kurse: L.KURSE.map((k) => k.lessons), check: P.check, weg: L.WEG }; }"""


async def durch(pg, i, bild, name):
    """Eine Einheit vom ersten Schritt bis „Einheit geschafft“. Liefert den Text der Weiter-Taste"""
    await pg.goto(BASE + f'#/schule/{i}'); await pg.wait_for_selector('.ln')
    L = await pg.evaluate("async (i) => { const l = (await import('./js/lessons.js')).LESSONS[i]; return { learn: l.learn.length, quiz: l.quiz.map((q) => ({ find: q.find, correct: q.correct })) }; }", i)
    eng = "document.documentElement.scrollWidth <= innerWidth"
    for k in range(L['learn']):
        if not await pg.evaluate(eng):
            ok(False, f'{i} Schritt {k + 1}: Seite passt in die Breite')
        if await pg.locator('.ln-formen').count():
            for f in range(5):
                await pg.click(f'[data-form="{f}"]'); await pg.wait_for_timeout(60)
                t = await pg.evaluate("[document.querySelectorAll('.fb-dot:not(.ghost)').length, document.querySelectorAll('.fb-dot.root').length]")
                if t != [3, 1]:
                    ok(False, f'Form {f}: drei Töne, ein Grundton', t)
        if await pg.locator('#lp').count():
            await pg.click('#lp')
        await bild(f'{name}-{k + 1}')
        await pg.click('#nx')
    await pg.wait_for_selector('.wie'); await bild(f'{name}-ueben', full_page=True)
    if not await pg.evaluate(eng):
        ok(False, f'{i} Üben: Seite passt in die Breite')
    await pg.click('.ph-play'); await pg.wait_for_timeout(200)
    await pg.locator('#st > .lesson-nav #nx').click(); await pg.click('#go')
    for q in L['quiz']:
        if q['find']:
            for s, f in q['find']:
                await pg.locator(f'.fb-hit[data-s="{s}"][data-f="{f}"]').click(force=True)
            await pg.wait_for_timeout(450)
        else:
            await pg.click(f'[data-o="{q["correct"]}"]')
        if not (await pg.inner_text('#why')).startswith(('Genau', 'Richtig', 'Stimmt')):
            ok(False, f'{i}: richtige Antwort wird angenommen', await pg.inner_text('#why'))
        await pg.click('#qn')
    await pg.click('#nx'); await pg.wait_for_selector('#xs'); await selbst(pg)
    t = await pg.inner_text('main')
    if await pg.locator('.confetti').count() or re.search('Superkraft|Mission|Quiz|Hausaufgabe', t) or 'Einheit geschafft' not in t:
        ok(False, f'{i}: ruhiger Abschluss', t)
    return await pg.inner_text('#nx')


async def selbst(pg):
    await pg.click('#xs')
    for c in await pg.locator('.tasks input').all():
        await c.check()
    await pg.click('#ok'); await pg.wait_for_selector('.x-res.ok')


async def main():
    griffe()
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
        bild = lambda n, **k: pg.screenshot(path=f'{BILD}/{n}.png', **k) if BILD else asyncio.sleep(0)
        await pg.goto(BASE + 'wer.html'); await pg.click('[data-wer=marcel]'); await pg.wait_for_timeout(700)
        # alter Stand: zwei Einheiten aus der früheren Schule
        alt = {'t-saiten': {'step': 3, 'learn': True, 'drill': True, 'quiz': True, 'exam': True, 'at': 1766000000000}, 't-formen': {'step': 3, 'learn': True, 'drill': True, 'quiz': True, 'exam': True, 'at': 1766000000000}}
        await pg.evaluate("(s) => localStorage.setItem('riff.school', JSON.stringify(s))", alt)
        await pg.goto(BASE + '#/schule'); await pg.wait_for_selector('.ku')
        P = await pg.evaluate(PLAN)
        ok(not P['f'] and P['n'] == [12, 8, 12], 'Lehrplan: zwölf Theorie, acht Praxis, zwölf Zusatz, alles vollständig', P)
        ok(await pg.locator('.ku').count() == 2 and '0 von 12' in await pg.inner_text('.ku-theorie') and '0 von 8' in await pg.inner_text('.ku-praxis'), 'Kursseite zeigt zwei Kurse')
        ok(await pg.locator('.sc-caps .sc-cap').count() == 3 and await pg.locator('.sc-caps .sc-row.ok').count() == 1, 'Zusatz ist da, frühere Einheit bleibt abgehakt')
        await bild('kurse', full_page=True)
        await pg.click('.ku-praxis .ku-alle summary'); await pg.wait_for_timeout(200)
        ok(await pg.locator('.ku-praxis .sc-row').count() == 8 and 'Vorher hilft' in await pg.inner_text('.ku-praxis'), 'Praxis zeigt acht Einheiten und den Hinweis auf die Theorie')
        ok(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Kursseite passt in die Breite')
        await pg.goto(BASE + '#/home'); await pg.wait_for_selector('.bc-row')
        ok(P['kurse'][0][0] in await pg.locator('.bc-row a').nth(1).get_attribute('href') and 'theorie' in (await pg.locator('.bc-row small').nth(1).inner_text()).lower(), 'Startseite beginnt mit Theorie 1')

        # Check: eins sitzt, eins noch nicht
        await pg.goto(BASE + '#/schule/check'); await pg.wait_for_selector('.sc-row'); await bild('check')
        ok(await pg.locator('.sc-row').count() == 6, 'Check hat sechs Aufgaben')
        await pg.click('.lesson-nav .amber'); await pg.wait_for_selector('#xs'); await bild('check-1')
        ok(await pg.locator('.sc-steps').count() == 0 and 'Aufgabe 1 von 6' in await pg.inner_text('main'), 'Check geht gleich zum Vorspielen')
        await selbst(pg); s = await pg.evaluate(STAND)
        ok(s['lueckenlos'].get('quiz') and s['lueckenlos'].get('exam'), 'Bestanden: Einheit ist erledigt', s)
        await pg.click('#nx'); await pg.wait_for_selector('#xs'); await pg.click('#xs'); await pg.click('#nein'); await pg.wait_for_selector('.x-res')
        ok('Bleibt in deinem Kurs' in await pg.inner_text('.x-res') and not (await pg.evaluate(STAND)).get('chuck', {}).get('exam'), 'Nicht bestanden: Einheit bleibt offen')
        await pg.click('#bk'); await pg.wait_for_selector('#xs')
        ok('Aufgabe 3 von 6' in await pg.inner_text('main'), 'Danach kommt Aufgabe 3')
        await pg.goto(BASE + '#/schule'); await pg.wait_for_selector('.ku')
        ok('Chuck' in await pg.inner_text('.ku-praxis .ku-n') and '1 von 8' in await pg.inner_text('.ku-praxis'), 'Praxis geht mit der ersten offenen Einheit weiter')
        await bild('kurse-nach-check', full_page=True)
        await pg.evaluate("(s) => localStorage.setItem('riff.school', JSON.stringify(s))", alt)

        # Praxis 7 wartet auf die Theorie
        for i in P['kurse'][1][:6]:
            w = await durch(pg, i, bild, f'p{P["kurse"][1].index(i) + 1}')
        ok(w.endswith(await pg.evaluate("async (i) => (await import('./js/lessons.js')).LESSONS[i].title", P['kurse'][0][0])), 'Nach Praxis 6 geht es mit der Theorie weiter', w)
        for n, i in enumerate(P['kurse'][0]):
            w = await durch(pg, i, bild, f't{n + 1}')
            if n < 11:
                soll = await pg.evaluate("async (i) => (await import('./js/lessons.js')).LESSONS[i].title", P['kurse'][0][n + 1])
                if w != 'Nächste Einheit: ' + soll:
                    ok(False, f'Nach Theorie {n + 1} kommt Theorie {n + 2}', w)
        ok('Punktlandung' in w, 'Nach der Theorie kommt Praxis 7', w)
        for n, i in enumerate(P['kurse'][1][6:]):
            w = await durch(pg, i, bild, f'p{n + 7}')
        ok(w == 'Zur Übersicht', 'Am Ende geht es zur Übersicht', w)
        await pg.goto(BASE + '#/schule'); await pg.wait_for_selector('.ku')
        ok('12 von 12' in await pg.inner_text('.ku-theorie') and '8 von 8' in await pg.inner_text('.ku-praxis') and await pg.locator('[href="#/schule/check"]').count() == 0, 'Alle 20 Einheiten geschafft, Check verschwindet')
        s = await pg.evaluate(STAND); ok(all(s[k] == alt[k] for k in alt), 'Früherer Fortschritt unverändert')
        await pg.goto(BASE + '#/fortschritt'); await pg.wait_for_selector('.fo-big')
        t = await pg.inner_text('main'); ok('20 von 20' in t and 'Superkr' not in t, 'Fortschritt zählt 20 Einheiten, ohne Superkräfte')
        # Alte Adressen, Zusatz und Urlaubsmodus
        for i in ('t-wegweiser', 'legato', 's-lead', 't-kirchentoene'):
            await pg.goto(BASE + f'#/schule/{i}'); await pg.wait_for_selector('.ln')
        ok(True, 'Alte Links und Zusatz öffnen sich')
        await pg.evaluate("() => { localStorage.setItem('riff.urlaub', '1'); localStorage.setItem('riff.school', '{}'); }")
        for z, w in (('#/home', '.bc-row'), ('#/schule', '.ku')):
            await pg.goto(BASE + z); await pg.wait_for_selector(w); await bild('urlaub-' + z[2:])
            ok('Mission' not in await pg.inner_text('main'), f'Urlaubsmodus {z}')
        await b.close()
    print('\nAlles in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
