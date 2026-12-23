#!/usr/bin/env python3
"""PLAY 01: Test „Fortschritt zurücksetzen“ über die Oberfläche, für jedes Profil und für Marcels Gitarre.

  python3 tools/zurueck.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []
T = '2026-12-20'


def person(kids=False):
    s = {'names': 'de', 'days': {T: 300}, 'sec': 300, 'lessons': {'n1': T}, 'songs': {'ode1': {'best': 90}}, 'drills': {}, 'fav': [], 'ach': {}, 'own': []}
    if kids:
        s['kid'] = {'stars': {'takt1': 2}, 'games': {'finden': 1}, 'log': {}, 'welten': {'toninsel': 1}, 'offen': False}
    return s


GITARRE = {'riff.school': {'u1': {'step': 3, 'quiz': True, 'at': 5}}, 'riff.mess': {'bend': {T: [10, 2, 1]}, 'ex': {}}, 'riff.hals': {'a': [1, 2, 0, 0, 0]}, 'riff.ohr': {'level': [1, 2, 0, 0, 0]},
           'riff.licks': {'l-frage': True}, 'riff.bootcamp': {'phase': 2, 'part': 1, 'bars': {'a': 9}, 'goals': {'p1': [1]}, 'days': {}}, 'riff.punkt': {'id': 'sdiabr', 'bar': 5, 'at': 1}}
BLEIBT = {'riff.sound': {'guitar': 'x', 'preset': 'y', 'own': {}}, 'riff.notiz': {'text': 'Meine Notiz', 'at': 5}}
ALT = {**GITARRE, **BLEIBT, 'riff.practice': {T: 1200, '2026-12-21': 600}, 'riff.practice.art': {T: {'song': 700, 'keyboard': 500}, '2026-12-21': {'song': 600}},
       'pianova.v1': person(), 'pianova.caro': person(), 'pianova.kids': person(True), 'pianova.leni': person(True)}
SONG = """async () => { const m = await import('./js/db.js'); await m.put('songs', { id: 'probe', title: 'Probe', artist: '', beatsPerBar: 4, sections: [], tracks: [], view: {}, passages: [{ id: 'a', name: 'Lauf', from: 2, to: 4, safe: 60, lastAt: 9, hist: [{ d: '2026-12-20', bpm: 60 }], ratings: [{ t: 1, bpm: 60, r: 'clean' }], streak: { bpm: 60, n: 5 } }] }); }"""


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:500]}'))
    if not bed:
        FEHLER.append(text)


async def geraet(b):
    c = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await c.new_page()
    pg.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
    await pg.goto(BASE + 'wer.html')
    await pg.evaluate("(d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)))", ALT)
    await pg.evaluate(SONG)
    return c, pg


async def alles(pg):
    a = json.loads(await pg.evaluate('JSON.stringify(localStorage)'))
    return {k: json.loads(v) for k, v in a.items() if k.startswith(('riff.', 'pianova.'))}


async def waehle(pg, wer, ziel):
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'.wer-wahl [data-wer={wer}]')
    await pg.wait_for_url(lambda u: 'wer.html' not in u)
    await pg.goto(BASE + ziel)
    await pg.wait_for_timeout(700)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        # Gitarre
        c, pg = await geraet(b)
        await waehle(pg, 'marcel', '#/einstellungen')
        vor = await alles(pg)
        await pg.click('#zurueckKnopf')
        await pg.click('.zur-dlg [data-nein]')
        await pg.wait_for_timeout(200)
        ok(await alles(pg) == vor and await pg.locator('.zur-dlg').count() == 0, 'Gitarre: Abbrechen ändert nichts', {k: (vor.get(k), v) for k, v in (await alles(pg)).items() if vor.get(k) != v} or await pg.locator('.zur-dlg').count())
        await pg.click('#zurueckKnopf')
        await pg.click('.zur-dlg [data-ja]')
        await pg.wait_for_timeout(1500)
        n = await alles(pg)
        leer = {k: n.get(k) for k in GITARRE}
        ok(leer == {'riff.school': {}, 'riff.mess': {'bend': {}, 'ex': {}}, 'riff.hals': {}, 'riff.ohr': {'level': [0] * 5}, 'riff.licks': {}, 'riff.bootcamp': {'phase': 0, 'part': 0, 'bars': {}, 'goals': {}, 'days': {}}, 'riff.punkt': None}, 'Gitarre: Kurse, Prüfungen, Licks, Hals, Gehör und Plan beginnen bei null', leer)
        ok(n['riff.practice'] == {T: 500} and n['riff.practice.art'] == {T: {'keyboard': 500}}, 'Gitarre: Übungszeit weg, Keyboard-Anteil bleibt', n['riff.practice'])
        ok(all(n[k] == vor[k] for k in list(BLEIBT) + ['pianova.v1', 'pianova.caro', 'pianova.kids', 'pianova.leni']), 'Gitarre: Keyboard, Caro, Emma, Leni, Sounds und Notizen unverändert')
        s = await pg.evaluate("async () => (await (await import('./js/db.js')).get('songs', 'probe')).passages")
        ok(s == [{'id': 'a', 'name': 'Lauf', 'from': 2, 'to': 4}], 'Gitarre: Passage bleibt, sicheres Tempo und Verlauf sind weg', s)
        g = await pg.evaluate("SCHUTZ.liste().then((l) => l.map((k) => [k.grund, k.passages.probe && k.passages.probe[0].safe]))")
        ok(g[0][0] == 'nach dem Zurücksetzen' and g[1] == ['vor dem Zurücksetzen', 60], 'Gitarre: Schutzkopie davor enthält alles', g)
        await pg.reload()
        await pg.wait_for_timeout(600)
        ok(pg.url.endswith('#/home') and not await pg.query_selector('#schutz'), 'Gitarre: danach Startseite ohne Fehlalarm')
        for z in ('#/schule', '#/fortschritt', '#/pentatonik', '#/song/probe'):
            await pg.goto(BASE + z)
            await pg.wait_for_timeout(300)
        await c.close()

        # Ohne Schutzkopie wird nichts gelöscht
        c, pg = await geraet(b)
        await waehle(pg, 'marcel', '#/einstellungen')
        vor = await alles(pg)
        await pg.evaluate('SCHUTZ.kopie = async () => null')
        await pg.click('#zurueckKnopf')
        await pg.click('.zur-dlg [data-ja]')
        await pg.wait_for_timeout(300)
        ok(await alles(pg) == vor and 'nicht geklappt' in await pg.inner_text('.zur-dlg'), 'Gitarre: ohne Schutzkopie wird nichts zurückgesetzt')
        await c.close()

        # Keyboard und Kids
        for wer, stand, ziel in (('marcel', 'pianova.v1', '#einstellungen'), ('caro', 'pianova.caro', '#einstellungen'), ('emma', 'pianova.kids', '#eltern'), ('leni', 'pianova.leni', '#eltern')):
            c, pg = await geraet(b)
            await waehle(pg, wer, 'pianova/' + ziel)
            vor = await alles(pg)
            await pg.click('[data-reset]')
            await pg.click('dialog[open] [data-ok]')
            await pg.wait_for_timeout(700)
            n = await alles(pg)
            zeit = ('riff.practice', 'riff.practice.art') if wer == 'marcel' else ()
            ok(not n[stand]['lessons'] and not n[stand]['days'] and not n[stand]['kid']['stars'] and all(n[k] == vor[k] for k in vor if k != stand and k not in zeit), f'{wer.capitalize()} ({ziel}): nur der eigene Stand beginnt bei null')
            if zeit:
                ok(n['riff.practice'] == {T: 700, '2026-12-21': 600} and n['riff.practice.art'] == {T: {'song': 700}, '2026-12-21': {'song': 600}}, 'Marcel: Keyboard-Zeit weg, Gitarrenzeit bleibt', n['riff.practice'])
            await pg.goto(BASE + 'wer.html')
            await pg.wait_for_timeout(500)
            ok(not await pg.query_selector('#schutz'), f'{wer.capitalize()}: kein Fehlalarm danach')
            await c.close()
        await b.close()
    print('\nZurücksetzen trifft nur, was es soll.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
