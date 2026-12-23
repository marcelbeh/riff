#!/usr/bin/env python3
"""PLAY 01: Test mit zwei Fenstern derselben Person. Kein Fenster darf überschreiben, was das andere gespeichert hat.

  python3 tools/fenster.py [Basis-URL]      Standard: http://localhost:8123/riff/

Braucht dasselbe wie tools/smoke.py. Optional: CHROME=/pfad/zu/chrome
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {info}'))
    if not bed:
        FEHLER.append(text)


async def fenster(ctx, wer, ziel='pianova/#start'):
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}') or print('FEHL', e))
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'.wer-wahl [data-wer={wer}]')
    await pg.wait_for_url(lambda u: 'wer.html' not in u)
    await pg.goto(BASE + ziel)
    await pg.wait_for_timeout(900)
    return pg


async def lies(pg, k):
    return json.loads(await pg.evaluate("(k) => localStorage.getItem(k)", k) or 'null')


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        for wer, key in (('marcel', 'pianova.v1'), ('caro', 'pianova.caro')):
            c = await b.new_context(); x, y = await fenster(c, wer), await fenster(c, wer)
            await x.evaluate("P.s.lessons.n1 = '2026-12-23'; P.s.songs.ode1 = { r: 90, done: '2026-12-23', hart: [2, 3, '2026-12-23'] }; P.s.days['2026-12-23'] = 100; P.s.sec = 100; P.s.ach.lektion = '2026-12-23'; P.save()")
            await y.evaluate("P.s.drills.tasten = 80; P.s.songs.ode1 = { b: 70 }; P.s.days['2026-12-23'] = 50; P.s.sec = 50; P.s.fav.push('jakob'); P.s.names = 'de'; P.save()")
            s = await lies(y, key)
            ok(s['lessons'] == {'n1': '2026-12-23'} and s['ach'].get('lektion') and s['drills'] == {'tasten': 80}, f'{wer}: Lektion, Erfolg und Übung aus beiden Fenstern', s)
            ok(s['songs']['ode1'] == {'r': 90, 'b': 70, 'done': '2026-12-23', 'hart': [2, 3, '2026-12-23']}, f'{wer}: Bestwerte desselben Songs aus beiden Fenstern', s['songs'])
            ok(s['days'] == {'2026-12-23': 150} and s['sec'] == 150, f'{wer}: Übungszeit wird addiert', (s['days'], s['sec']))
            for _ in range(3):
                await x.evaluate('P.save()'); await y.evaluate('P.save()')
            s = await lies(x, key)
            ok(s['days'] == {'2026-12-23': 150} and s['fav'] == ['jakob'] and s['names'] == 'de', f'{wer}: Mehrfaches Speichern zählt nichts doppelt, Favorit und Einstellung bleiben', s)
            await y.evaluate("P.s.fav = []; P.save()"); await x.evaluate('P.save()')
            ok((await lies(x, key))['fav'] == [], f'{wer}: Entfernter Favorit kehrt nicht zurück')
            # Eigener Song, angefangene Übung
            await x.evaluate("P.own.add({ title: 'Mein', by: '', bpm: 90, beats: 4, pick: 0, flat: false, end: 4, notes: [{ h: 'r', m: 60, b: 0, d: 1, f: 1 }] }); P.s.songs[P.s.own[0].id] = { r: 55 }; P.s.punkt = { h: '#song-ode1', t: 'Ode', wo: 'ab Takt 3', d: { b: 8 }, at: Date.now() }; P.save()")
            await y.evaluate("P.s.run10 = 4; P.save()"); s = await lies(y, key); i = s['own'][0]['id'] if s['own'] else ''
            ok(i and s['songs'].get(i) == {'r': 55} and s['punkt'] and s['punkt']['wo'] == 'ab Takt 3', f'{wer}: Eigener Song und angefangene Übung bleiben', s)
            await y.evaluate('(i) => P.own.del(i)', i); await x.evaluate('P.save()'); s = await lies(x, key)
            ok(not s['own'] and i not in s['songs'], f'{wer}: Gelöschter eigener Song bleibt gelöscht', s['own'])
            # Schließen eines alten Fensters
            await y.evaluate("P.s.lessons.n2 = '2026-12-23'; P.save()"); await x.close(run_before_unload=True); await y.wait_for_timeout(400)
            ok((await lies(y, key))['lessons'].get('n2'), f'{wer}: Schließen des älteren Fensters nimmt nichts weg')
            # Von vorn im einen Fenster
            x = await fenster(c, wer); await y.evaluate('P.reset()'); await x.evaluate("P.s.run10 = 1; P.save()"); s = await lies(x, key)
            ok(s['lessons'] == {} and s['songs'] == {}, f'{wer}: „Von vorn beginnen“ gilt auch im anderen Fenster', s)
            await x.evaluate("P.s.lessons.n1 = '2026-12-24'; P.save()"); await y.evaluate('P.save()')
            ok((await lies(y, key))['lessons'] == {'n1': '2026-12-24'}, f'{wer}: Danach zählt neuer Fortschritt normal')
            await c.close()
        # Emma und Leni gleichzeitig offen
        c = await b.new_context(); x, y = await fenster(c, 'emma'), await fenster(c, 'leni')
        await x.evaluate("P.s.kid.stars.treppe = 3; P.save()"); await y.evaluate("P.s.kid.stars['finde-cde'] = 1; P.save()"); await x.evaluate('P.save()')
        ok((await lies(x, 'pianova.kids'))['kid']['stars'] == {'treppe': 3} and (await lies(x, 'pianova.leni'))['kid']['stars'] == {'finde-cde': 1}, 'Emma und Leni in zwei Fenstern: nichts vermischt sich'); await c.close()
        c = await b.new_context(); x, y = await fenster(c, 'emma'), await fenster(c, 'emma')
        await x.evaluate("P.s.kid.stars['finde-cde'] = 3; P.s.kid.games.finden = 2; P.s.kid.stufe = { finden: 3 }; P.s.kid.log = { 'finde-cde': { n: 2, gut: 1, gutT: 0, last: 90 } }; P.s.kid.offen = true; P.save()")
        await y.evaluate("P.s.kid.stars['finde-fuenf'] = 1; P.s.kid.welten = { toninsel: 1 }; P.s.vorlesen = false; P.save()")
        s = await lies(y, 'pianova.kids'); k = s['kid']
        ok(k['stars'] == {'finde-cde': 3, 'finde-fuenf': 1} and k['games'] == {'finden': 2} and k['stufe'] == {'finden': 3} and k['welten'].get('toninsel') and k['log']['finde-cde']['n'] == 2, 'emma: Sterne, Spiele, Stufe, Welten und Lernprotokoll aus beiden Fenstern', k)
        ok(k['offen'] is True and s['vorlesen'] is False, 'emma: Elternschalter aus beiden Fenstern', s)
        ok(await y.evaluate("(() => { const r = P.s.kid.stars; P.s.kid.zaeh = 1; P.save(); return r === P.s.kid.stars; })()"), 'emma: Laufende Übung behält ihre Daten')
        await c.close()
        # Echtes Spielen: ganzer Song in Fenster A, während B offen ist
        c = await b.new_context(); y = await fenster(c, 'caro'); x = await fenster(c, 'caro', 'pianova/#song-ode1')
        await y.evaluate("P.s.lessons.n4 = '2026-12-23'; P.save()")
        await x.evaluate("async () => { for (let i = 0; i < 400 && !document.querySelector('.over.on .res'); i++) { P.input.want.slice().forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 15)); } }")
        await y.evaluate('P.save()'); s = await lies(y, 'pianova.caro')
        ok(s['songs'].get('ode1', {}).get('done') and s['lessons'].get('n4'), 'Song zu Ende gespielt, zweites Fenster offen: beides gespeichert', s)
        await c.close()
        # Gitarren-Studio: Passagen
        c = await b.new_context(); x = await fenster(c, 'marcel', '#/home')
        await x.evaluate("""async () => { const m = await import('./js/db.js'); await m.put('songs', { id: 'sdiabr', title: 'T', artist: '', beatsPerBar: 4, sections: [], tab: { bars: Array.from({ length: 12 }, () => ({ ev: [], ch: [], beats: 4 })) }, tracks: [], view: {}, passages: [{ id: 'a', name: 'A', from: 1, to: 2 }, { id: 'b', name: 'B', from: 3, to: 4 }] }); }""")
        await x.goto(BASE + '#/song/sdiabr/ueben'); await x.wait_for_timeout(700); y = await fenster(c, 'marcel', '#/song/sdiabr/ueben')
        for pg in (x, y):
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept('Neu') if d.type == 'prompt' else d.accept()))
        lese = "async () => (await (await import('./js/db.js')).get('songs', 'sdiabr')).passages.map((p) => p.id + ':' + p.name)"
        await x.evaluate("document.querySelector('[data-act=del-passage][data-id=a]').click()"); await x.wait_for_timeout(300)
        await y.evaluate("document.querySelector('[data-act=save-passage]').click()"); await y.wait_for_timeout(300)
        if await y.query_selector('dialog[open], .sheet input'):
            pass
        await x.keyboard.press('f'); await x.wait_for_timeout(300); await y.keyboard.press('f'); await y.wait_for_timeout(400)
        l = await y.evaluate(lese)
        ok('a:A' not in l and 'b:B' in l and len(l) == 2, 'Gitarren-Studio: gelöschte und neue Passage aus zwei Fenstern', l)
        await b.close()
    print('\nZwei Fenster sind sicher.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)

asyncio.run(main())
