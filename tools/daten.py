#!/usr/bin/env python3
"""PLAY 01: Test der Datensicherheit. Prüft, dass ein Update keinen Lernstand verändert, dass Schutzkopien entstehen,
dass Beschädigtes nie überschrieben wird und dass Sicherungsdateien vollständig zurückkommen.

  python3 tools/daten.py [Basis-URL] [Basis-URL der alten Version]

Mit einer zweiten Adresse übt der Test zuerst in der alten Version und wechselt dann auf die neue (gleicher Server).
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
ALT = sys.argv[2].rstrip('/') + '/' if len(sys.argv) > 2 else BASE
FEHLER = []
FAMILIE = {'play01.familie': {'namen': {'marcel': ['Marcel', 1], 'caro': ['Caro', 1], 'emma': ['Emma', 1], 'leni': ['Leni', 1]}, 'weg': {}, 'stimme': {}}}
STAND = {
    'riff.practice': {'2026-12-20': 1200, '2026-12-21': 900}, 'riff.practice.art': {'2026-12-20': {'song': 700, 'keyboard': 500}},
    'riff.school': {'u1': {'step': 3, 'quiz': True, 'at': 5}, 'u2': {'step': 1}}, 'riff.hals': {'toene': [3, 2, 0, 0, 0]}, 'riff.licks': {'l1': True}, 'riff.notiz': {'text': 'Bending üben', 'at': 7},
    'riff.bootcamp': {'phase': 1, 'part': 2, 'bars': {'0': 4}, 'goals': {}, 'days': {}}, 'riff.sound': {'guitar': 'prs', 'preset': 'clean', 'own': {}}, 'riff.ohr': {'level': [2, 0, 0, 0, 0]},
    'pianova.v1': {'name': 'Marcel', 'names': 'int', 'days': {'2026-12-20': 500}, 'sec': 500, 'lessons': {'n1': '2026-12-20', 'n2': '2026-12-21'}, 'songs': {'ode1': {'done': '2026-12-20', 'r': 90}}, 'drills': {'blitz': 8}, 'fav': ['ode1'], 'ach': {'lektion': '2026-12-20'}, 'own': [{'id': 'eigen-abc', 'title': 'Mein Lied', 'by': ''}], 'last': None, 'run10': 0},
    'pianova.song.eigen-abc': {'title': 'Mein Lied', 'by': '', 'bpm': 90, 'beats': 4, 'pick': 0, 'flat': False, 'end': 4, 'n': [[1, 60, 0, 1, 1]]},
    'pianova.kids': {'name': 'Emma', 'names': 'de', 'days': {'2026-12-21': 200, '2026-12-22': 300}, 'sec': 500, 'lessons': {}, 'songs': {}, 'drills': {}, 'fav': [], 'ach': {}, 'own': [], 'last': None, 'run10': 0,
                     'kid': {'stars': {'takt1': 2, 'haenschen1': 3}, 'games': {'finden': 2}, 'offen': False, 'log': {'takt1@t': {'n': 4, 'gut': 0, 'gutT': 2, 'last': 85}, 'haenschen1': {'n': 2, 'gut': 2, 'gutT': 0, 'last': 95}}, 'welten': {'toninsel': 1}, 'besucht': '2026-12-21', 'entdeckt': 1, 'besser': 1, 'zaeh': 1}},
}
PASSAGEN = [{'id': 'p1', 'name': 'Intro', 'from': 1, 'to': 4, 'safe': 60, 'lastAt': 5}]
LIES = "() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter((k) => /^(riff|pianova)\\./.test(k)).map((k) => [k, localStorage.getItem(k)])))"
KOPIEN = "SCHUTZ.liste().then((l) => l.map((k) => k.grund))"


def ok(bed, text):
    print(('OK   ' if bed else 'FEHL ') + text)
    if not bed:
        FEHLER.append(text)


async def stand(pg):
    return {k: json.loads(v) for k, v in json.loads(await pg.evaluate(LIES)).items() if k in STAND}


def gleich(a, b):
    """Jeder alte Wert ist unverändert da. Neue Felder dürfen dazukommen."""
    if isinstance(a, dict):
        return isinstance(b, dict) and all(k in b and gleich(v, b[k]) for k, v in a.items())
    return a == b


async def wer(pg, n):
    await pg.evaluate("(n) => { sessionStorage.setItem('play01.wer', n); sessionStorage.setItem('play01.aktiv', Date.now()); }", n)


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)

        async def geraet(daten=None, wo=BASE):
            ctx = await b.new_context(viewport={'width': 1180, 'height': 820}); pg = await ctx.new_page()
            pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
            await pg.goto(wo + 'manifest.webmanifest')
            await wer(pg, 'marcel')
            if daten:
                await pg.evaluate("(d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)))", daten)
            return ctx, pg

        async def auf(pg, url, ms=900):
            await pg.goto('about:blank'); await pg.goto(url); await pg.wait_for_timeout(ms)

        # 1. Update: mit der alten Version benutzen, dann die neue öffnen
        ctx, pg = await geraet({**STAND, **FAMILIE}, ALT)
        for u in ['#/home', 'pianova/#start']:
            await auf(pg, ALT + u)
        await pg.evaluate("""(p) => new Promise((ja) => { const q = indexedDB.open('riff'); q.onsuccess = () => { const t = q.result.transaction('songs', 'readwrite'), s = t.objectStore('songs'); s.put({ id: 'sdiabr', title: 'x', tracks: [], passages: p }); t.oncomplete = () => { q.result.close(); ja(); }; }; })""", PASSAGEN)
        await pg.evaluate("localStorage.setItem('pianova.modus', 'kids')"); await auf(pg, ALT + 'pianova/#start')
        await auf(pg, ALT + 'manifest.webmanifest', 100); vorher = await stand(pg)
        # Ohne alte Version hat schon die neue eine Kopie angelegt: entfernen, damit der erste Start wirklich der erste ist
        await pg.evaluate("new Promise((ja) => { const q = indexedDB.deleteDatabase('play01-schutz'); q.onsuccess = q.onerror = q.onblocked = ja; })")
        await auf(pg, BASE)
        ok(await pg.evaluate(KOPIEN) == ['erster Start'], 'Beim ersten Start der neuen Version entsteht eine Schutzkopie')
        k = await pg.evaluate("SCHUTZ.liste().then((l) => l[0])")
        ok({n: json.loads(v) for n, v in k['ls'].items() if n in STAND} == vorher and k['passages'] == {'sdiabr': PASSAGEN}, 'Die Kopie enthält alle Stände samt Passagen aus dem Gitarren-Studio')
        for u in ['#/fortschritt', '#/schule', 'pianova/#start']:
            await auf(pg, BASE + u, 500)
        await auf(pg, BASE + 'manifest.webmanifest', 100); await wer(pg, 'emma')
        for u in ['pianova/#start', 'pianova/#sticker', 'pianova/#weltkarte']:
            await auf(pg, BASE + u, 500)
        await auf(pg, BASE + 'manifest.webmanifest', 100)
        await wer(pg, 'marcel'); await auf(pg, BASE + 'pianova/#fortschritt'); await auf(pg, BASE + 'manifest.webmanifest', 100)
        nachher = await stand(pg)
        for n in STAND:
            if not gleich(vorher[n], nachher.get(n)):
                ok(False, f'Nach dem Update verändert: {n}')
        ok(gleich(vorher, nachher), 'Nach dem Update sind alle Werte von Gitarre, Keyboard und Kids unverändert')

        # 2. Sicherungsdatei aus der alten Version auf ein leeres Gerät
        await auf(pg, ALT + 'manifest.webmanifest', 100)
        datei = await pg.evaluate("(u) => import(u + 'js/sicherung.js').then((s) => s.collect()).then(JSON.stringify)", ALT)
        c2, neu = await geraet(); await auf(neu, BASE); await neu.goto(BASE + '#/einstellungen'); await neu.wait_for_timeout(500)
        await neu.set_input_files('#bkFile', files=[{'name': 's.json', 'mimeType': 'application/json', 'buffer': datei.encode()}]); await neu.wait_for_timeout(700)
        n = await stand(neu)
        ok(all(gleich(STAND['pianova.kids'][f], n['pianova.kids'][f]) for f in ('days', 'kid')), 'Alte Datei: Emmas Sterne, Sticker, Lernprotokoll, Welten und Übungstage kommen vollständig an')
        ok(all(gleich(STAND['pianova.v1'][f], n['pianova.v1'][f]) for f in ('days', 'lessons', 'songs', 'drills', 'fav', 'ach', 'own')) and 'pianova.song.eigen-abc' in n, 'Alte Datei: Marcels Keyboard-Stand kommt vollständig an')
        ok(all(gleich(STAND[x], n.get(x)) for x in ('riff.practice', 'riff.practice.art', 'riff.school', 'riff.licks', 'riff.notiz', 'riff.ohr', 'riff.hals')), 'Alte Datei: Marcels Gitarren-Stand kommt vollständig an')
        await c2.close()

        # 3. Vor jedem Einspielen entsteht eine Kopie
        await auf(pg, BASE + '#/einstellungen')
        await pg.set_input_files('#bkFile', files=[{'name': 's.json', 'mimeType': 'application/json', 'buffer': datei.encode()}]); await pg.wait_for_timeout(700)
        ok((await pg.evaluate(KOPIEN))[0] == 'vor dem Einspielen', 'Vor dem Einspielen entsteht eine Schutzkopie')

        # 4. Beschädigter Stand: anhalten, nichts überschreiben, zurückholen
        kaputt = '{"name":"Emma","kid":{"stars":{"takt1":2'
        await auf(pg, BASE + 'manifest.webmanifest', 100)
        await pg.evaluate("(t) => { localStorage.setItem('pianova.kids', t); }", kaputt); await wer(pg, 'emma')
        for u in ['pianova/#start', '#/home']:
            await auf(pg, BASE + u)
            ok('lässt sich nicht lesen' in await pg.inner_text('body'), f'Beschädigter Stand: Die App hält an ({u})')
        await auf(pg, BASE + 'pianova/#start'); await pg.goto('about:blank'); await pg.goto(BASE + 'pianova/#start'); await pg.wait_for_timeout(700)
        ok(await pg.evaluate("localStorage.getItem('pianova.kids')") == kaputt, 'Beschädigter Stand wird nicht überschrieben')
        await pg.screenshot(path='/tmp/schutz-kaputt.png')
        await pg.click('#schutz button >> nth=0'); await pg.wait_for_timeout(1800)
        ok(gleich(vorher['pianova.kids']['kid'], (await stand(pg))['pianova.kids']['kid']) and await pg.locator('#schutz').count() == 0, 'Ein Tipp holt Emmas Stand vollständig aus der Kopie zurück')
        ok('beschädigt' in await pg.evaluate(KOPIEN), 'Die beschädigten Daten bleiben zusätzlich aufbewahrt')

        # 5. Beschädigt ohne Kopie: bewusst weiter, der Rest bleibt
        c5, q = await geraet({**STAND, 'pianova.v1': '{kaputt'}); await auf(q, BASE + 'pianova/#start')
        await q.click('text=Ohne diesen Stand weiter'); await q.click('#schutz button >> nth=1'); await q.wait_for_timeout(1500)
        s = await stand(q)
        ok(await q.locator('#schutz').count() == 0 and gleich(STAND['pianova.kids'], s['pianova.kids']) and gleich(STAND['riff.school'], s['riff.school']), 'Ohne Kopie: Weitermachen geht nur nach Rückfrage und lässt alle anderen Stände in Ruhe')
        await c5.close()

        # 6. Fehlende Daten
        await auf(pg, BASE + 'manifest.webmanifest', 100); await wer(pg, 'marcel'); await pg.evaluate("localStorage.removeItem('pianova.v1')")
        await auf(pg, BASE + 'pianova/#start')
        ok('Es fehlen Daten' in await pg.inner_text('body'), 'Fehlende Daten werden gemeldet'); await pg.screenshot(path='/tmp/schutz-fehlt.png')
        await pg.click('#schutz button >> nth=0'); await pg.wait_for_timeout(1800)
        ok(gleich(vorher['pianova.v1'], (await stand(pg))['pianova.v1']) and await pg.locator('#schutz').count() == 0, 'Zurückholen stellt den fehlenden Stand wörtlich wieder her')

        # 7. Zurücksetzen: Kopie davor, danach kein Fehlalarm, Kids und Gitarre bleiben
        vor = await stand(pg); await auf(pg, BASE + 'pianova/#einstellungen'); await pg.click('[data-reset]'); await pg.click('[data-ok]'); await pg.wait_for_timeout(700)
        g = await pg.evaluate(KOPIEN); ok(g[:2] == ['nach dem Zurücksetzen', 'vor dem Zurücksetzen'], 'Vor dem Zurücksetzen entsteht eine Schutzkopie')
        await auf(pg, BASE + 'pianova/#start'); s = await stand(pg)
        ok(await pg.locator('#schutz').count() == 0 and not s['pianova.v1']['lessons'], 'Nach dem Zurücksetzen kein Fehlalarm')
        ok(s['pianova.kids'] == vor['pianova.kids'] and s['riff.school'] == vor['riff.school'], 'Zurücksetzen lässt Kids und Gitarre in Ruhe')

        # 8. Die erste Kopie bleibt, die Zahl ist begrenzt
        for i in range(9):
            await pg.evaluate("SCHUTZ.kopie('Test')")
        g = await pg.evaluate(KOPIEN); ok(g[-1] == 'erster Start' and len(g) <= 8 and 'vor dem Zurücksetzen' in g, f'Höchstens 7 Kopien und eine fürs Rückgängigmachen, die allererste bleibt ({len(g)})')

        # 9. Speicher voll
        await auf(pg, BASE + 'pianova/#start')
        await pg.evaluate("() => { let t = 'x'.repeat(1 << 20); while (t.length > 0) { try { localStorage.setItem('fuell' + Math.random(), t); } catch (e) { t = t.slice(0, t.length >> 1); } } P.s.lessons.n9 = '2026-12-23'; P.s.fuell = 'y'.repeat(5000); P.save(); }"); await pg.wait_for_timeout(300)
        ok('Speichern hat nicht geklappt' in await pg.inner_text('body'), 'Voller Speicher wird gemeldet'); await ctx.close()

        # 10. Leeres Gerät und privates Fenster starten normal
        c6, q = await geraet(); await auf(q, BASE, 1500)
        ok('Hallo!' in await q.inner_text('body') and await q.evaluate("new Promise((ja) => { const r = indexedDB.open('riff'); r.onsuccess = () => ja([...r.result.objectStoreNames].join()); })") == 'files,songs', 'Neues Gerät startet normal'); await c6.close()
        c7, q = await geraet(); await q.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new Error('gesperrt'); } })"); await auf(q, BASE + 'pianova/#start')
        ok('Hallo' in await q.inner_text('body'), 'Ohne Speicher startet das Keyboard trotzdem'); await c7.close()
        await b.close()
    if FEHLER:
        print('\n' + '\n'.join('FEHLER: ' + x for x in FEHLER)); sys.exit(1)
    print('\nAlle Daten sind sicher.')


asyncio.run(main())
