#!/usr/bin/env python3
"""PLAY 01: Test des Online-Speichers mit mehreren Geräten und einer echten Postgres-Datenbank (nur Testdaten).

  npm i @electric-sql/pglite && node tools/online-server.mjs server/online-stand.sql &
  python3 tools/online.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import json
import os
import re
import sys
import urllib.request

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
SRV = 'http://localhost:8200'
FEHLER = []


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {info}'))
    if not bed:
        FEHLER.append(text)


def srv(pfad, text=None):
    with urllib.request.urlopen(urllib.request.Request(SRV + pfad, data=text.encode() if text else None)) as r:
        return json.loads(r.read() or 'null')


async def geraet(b, daten=None, an=True, wer='familie@test.de'):
    c = await b.new_context(viewport={'width': 390, 'height': 844})
    await c.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
    pg = await c.new_page()
    pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}') or print('FEHL', e))
    await pg.goto(BASE + 'wer.html')
    await pg.evaluate("(d) => { localStorage.setItem('play01.testserver', JSON.stringify('http://localhost:8200')); Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }", daten or {})
    await pg.reload()
    if an:
        await anmelden(pg, wer)
    return pg


async def rechne(pg):
    """Die Rechenaufgabe vor „Familie verwalten“ lösen"""
    x, y = re.findall(r'\d+', await pg.inner_text('.fam-rechnen span'))
    await pg.fill('[name=ergebnis]', str(int(x) * int(y))); await pg.press('[name=ergebnis]', 'Enter')
    await pg.wait_for_selector('.fam-p')


async def anmelden(pg, wer='familie@test.de', pw='geheim'):
    await pg.click('.wer-wolke'); await rechne(pg); await pg.click('[data-reiter=konto]')
    await pg.fill('input[name=email]', wer)
    await pg.fill('input[name=passwort]', pw)
    await pg.click('[data-form=anmelden] button')
    if pw == 'geheim':
        await pg.wait_for_selector('[data-weg]')
        await pg.click('.fam .wer-zu')


async def waehle(pg, wer):
    """Wie ein Neustart: Seite „Wer spielt?“, dann Person antippen"""
    await pg.goto(BASE + 'wer.html')
    await pg.wait_for_function('window.ONLINE')
    await pg.click(f'.wer-wahl [data-wer={wer}]')
    await pg.wait_for_url(lambda u: 'wer.html' not in u)
    await pg.wait_for_function('window.ONLINE')
    await pg.wait_for_timeout(300)


async def ruhe(pg):
    """Gerät abgleichen, ohne eine Person zu öffnen"""
    await pg.goto(BASE + 'wer.html')
    await pg.wait_for_function('window.ONLINE')
    await pg.evaluate('ONLINE.bereit')


async def lies(pg, k):
    return json.loads(await pg.evaluate("(k) => localStorage.getItem(k)", k) or 'null')


async def tu(pg, js):
    await pg.evaluate(js + '; P.save()')


async def geben(pg):
    return await pg.evaluate('ONLINE.geben()')

TAG = '2026-12-20'
KB = {'names': 'int', 'days': {TAG: 500}, 'sec': 500, 'lessons': {'n1': TAG}, 'songs': {'ode1': {'done': TAG, 'best': 90}, 'eigen-abc': {'best': 40}}, 'drills': {}, 'fav': ['ode1', 'eigen-abc'], 'ach': {'lektion': TAG}, 'own': [{'id': 'eigen-abc', 'title': 'Mein Lied', 'by': ''}], 'last': None, 'run10': 0}
KIDS = {'names': 'de', 'days': {TAG: 300}, 'sec': 300, 'lessons': {}, 'songs': {}, 'drills': {}, 'fav': [], 'ach': {}, 'own': [], 'kid': {'stars': {'takt1': 2}, 'games': {'finden': 2}, 'log': {'takt1@t': {'n': 4, 'gut': 0, 'gutT': 2, 'last': 85}}, 'welten': {'toninsel': 1}, 'besucht': TAG}}
IPAD = {'pianova.v1': KB, 'pianova.kids': KIDS, 'riff.practice': {TAG: 1200}, 'riff.practice.art': {TAG: {'song': 700, 'keyboard': 500}}, 'riff.school': {'u1': {'step': 3, 'quiz': True, 'at': 5}}, 'riff.licks': {'l1': True}, 'riff.bootcamp': {'phase': 1, 'part': 2, 'bars': {'0': 8}, 'goals': {'p0': [1]}, 'days': {}}, 'riff.notiz': {'text': 'alt', 'at': 5}}


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        srv('/_sql', 'delete from public.staende'); srv('/_sql', 'delete from public.verlauf')

        # Ohne Anmeldung bleibt alles wie bisher
        n = []
        x = await geraet(b, IPAD, an=False); x.on('request', lambda r: n.append(r.url) if '8200' in r.url else None)
        await waehle(x, 'caro'); await geben(x)
        ok(not n and not srv('/_sql', 'select * from public.staende'), 'Ohne Konto geht nichts ins Netz')
        await x.goto(BASE + 'wer.html'); await anmelden(x, pw='falsch'); await x.wait_for_function("document.querySelector('[data-form=anmelden] .wer-meld').textContent")
        ok('stimmt nicht' in await x.inner_text('[data-form=anmelden] .wer-meld'), 'Falsches Passwort wird verständlich gemeldet')
        await x.context.close()

        # Zwei Geräte
        a = await geraet(b, IPAD)
        ok(await lies(a, 'pianova.v1') == KB, 'Erste Anmeldung: Stand auf dem Gerät unverändert')
        zeilen = srv('/_sql', 'select bereich, daten from public.staende')
        ok({z['bereich'] for z in zeilen} >= set(IPAD), 'Erste Anmeldung: alle Bereiche online', [z['bereich'] for z in zeilen])
        ok('eigen-' not in json.dumps(zeilen) and 'Mein Lied' not in json.dumps(zeilen), 'Eigene Songs bleiben auf dem Gerät')
        i = await geraet(b, {'pianova.v1': {**KB, 'names': 'de', 'days': {TAG: 200, '2026-12-19': 60}, 'lessons': {'n2': '2026-12-19'}, 'songs': {'ode1': {'best': 95}}, 'fav': [], 'own': []}})
        v = await lies(i, 'pianova.v1')
        ok(v['lessons'] == {'n1': TAG, 'n2': '2026-12-19'} and v['songs']['ode1']['best'] == 95 and v['days'] == {TAG: 500, '2026-12-19': 60}, 'Zweites Gerät mit eigenem Stand: beides zusammen', v)
        ok(v['names'] == 'de', 'Einstellungen bleiben je Gerät')
        ok((await lies(i, 'pianova.kids'))['kid']['stars'] == {'takt1': 2} and (await lies(i, 'riff.school'))['u1']['quiz'], 'Emmas Sterne und die Gitarrenschule sind auf dem zweiten Gerät')
        await ruhe(a); v = await lies(a, 'pianova.v1')
        ok(v['lessons'].get('n2') and v['own'] and 'eigen-abc' in v['fav'] and 'eigen-abc' in v['songs'], 'Zurück zum ersten Gerät, eigener Song samt Bestwert bleibt', v)
        vorher = srv('/_sql', 'select bereich, fassung from public.staende order by 1')
        for _ in range(2):
            await ruhe(a); await ruhe(i)
        ok(vorher == srv('/_sql', 'select bereich, fassung from public.staende order by 1'), 'Ohne neue Übung kein weiteres Hochladen')

        # Nacheinander: iPhone, dann iPad
        await waehle(i, 'caro'); await tu(i, "P.s.lessons.n1 = '2026-12-23'; P.s.days['2026-12-23'] = 600; P.s.sec = 600"); await geben(i)
        await waehle(a, 'caro'); s = await a.evaluate('P.s')
        ok(s['lessons'] == {'n1': '2026-12-23'} and s['sec'] == 600, 'Caro: iPhone, danach am iPad sofort da', s)
        ok(await lies(a, 'pianova.v1') == v, 'Caros Üben ändert Marcels Stand nicht')

        # Gleichzeitig und offline
        await waehle(i, 'caro')
        srv('/_modus?m=aus')
        await tu(i, "P.s.days['2026-12-23'] += 300; P.s.songs.ode1 = { best: 70 }; P.s.fav = ['ode1']"); await geben(i)
        ok((await lies(i, 'play01.status'))['art'] == 'netz' and await i.evaluate("P.s.days['2026-12-23']") == 900, 'Ohne Netz: Üben läuft weiter, Status sagt es')
        srv('/_modus?m=')
        await tu(a, "P.s.days['2026-12-23'] += 120; P.s.songs.ode1 = { best: 80 }; P.s.lessons.n2 = '2026-12-23'"); await geben(a)
        await geben(i)
        ok((await lies(i, 'play01.status'))['art'] == 'wartet' and await i.evaluate("P.s.songs.ode1.best") == 70, 'Beide geübt: nichts wird überschrieben')
        await ruhe(i); await ruhe(a); x, y = await lies(i, 'pianova.caro'), await lies(a, 'pianova.caro')
        ok(all(z['days'] == {'2026-12-23': 1020} and z['songs']['ode1']['best'] == 80 and 'n2' in z['lessons'] and z['fav'] == ['ode1'] for z in (x, y)), 'Danach auf beiden Geräten: Zeit addiert, Bestwert, Lektion, Favorit', (x, y))
        await waehle(a, 'caro'); await tu(a, 'P.s.fav = []'); await geben(a); await ruhe(i)
        ok((await lies(i, 'pianova.caro'))['fav'] == [], 'Favorit entfernen kommt an und kehrt nicht zurück')

        # Antwort geht verloren: nichts doppelt zählen
        await waehle(a, 'caro'); await tu(a, "P.s.days['2026-12-23'] += 100"); srv('/_modus?m=verschluckt'); await geben(a); srv('/_modus?m=')
        await ruhe(a); await ruhe(i)
        ok((await lies(a, 'pianova.caro'))['days'] == (await lies(i, 'pianova.caro'))['days'] == {'2026-12-23': 1120}, 'Verbindung bricht beim Hochladen ab: Zeit wird nicht doppelt gezählt', await lies(a, 'pianova.caro'))
        await waehle(a, 'caro'); await tu(a, "P.s.days['2026-12-23'] += 10"); srv('/_modus?m=verschluckt'); await geben(a); srv('/_modus?m=')
        await tu(a, "P.s.days['2026-12-23'] += 10"); await ruhe(a); await ruhe(i)
        ok((await lies(i, 'pianova.caro'))['days'] == {'2026-12-23': 1140}, 'Abbruch und danach weitergeübt: stimmt auch', await lies(i, 'pianova.caro'))

        # Wechsel in der App holt die andere Person
        await waehle(i, 'emma'); await tu(i, "P.s.kid.stars.takt1 = 3; P.s.kid.stars.haenschen1 = 1"); await geben(i)
        await waehle(a, 'caro'); await a.evaluate("document.querySelector('[data-werauf]').click()"); await a.click('.wer-liste [data-wer=emma]'); await a.wait_for_function("window.P && P.wer === 'emma'")
        ok(await a.evaluate('P.s.kid.stars') == {'takt1': 3, 'haenschen1': 1}, 'Wechsel in der App: Emmas neue Sterne sind da')

        # Leni: eigener Bereich, auch online
        await waehle(i, 'leni'); await tu(i, "P.s.kid.stars.treppe = 2"); await geben(i); await waehle(a, 'leni')
        ok(await a.evaluate('P.s.kid.stars') == {'treppe': 2} and (await lies(a, 'pianova.kids'))['kid']['stars'] == {'takt1': 3, 'haenschen1': 1}, 'Leni gleicht sich getrennt von Emma ab')

        # Von vorn gilt auf beiden, aber nur für diese Person
        m = await lies(i, 'pianova.v1'); await waehle(a, 'caro'); await a.evaluate("async () => { P.reset(); await SCHUTZ.kopie('nach dem Zurücksetzen'); }"); await geben(a); await ruhe(i); x = await lies(i, 'pianova.caro')
        ok(x['lessons'] == {} and x['days'] == {} and x['songs'] == {}, 'Caro beginnt von vorn: gilt auch am iPhone', x)
        ok(await lies(i, 'pianova.v1') == m and (await lies(i, 'pianova.kids'))['kid']['stars']['takt1'] == 3, 'Marcel und Emma bleiben davon unberührt')
        await i.reload(); await i.wait_for_timeout(600)
        ok(not await i.query_selector('#schutz'), 'Kein falscher Hinweis auf fehlende Daten')
        alt = srv('/_sql', "select daten from public.verlauf where bereich = 'pianova.caro' order by id desc limit 1")
        ok(alt and alt[0]['daten']['d']['days'] == {'2026-12-23': 1140}, 'Der Stand davor liegt im Verlauf', alt)

        # Gerät verliert seine Daten
        await a.goto(BASE + 'wer.html'); await a.wait_for_function('window.ONLINE'); await a.evaluate('ONLINE.bereit')
        await a.evaluate("['pianova.v1', 'riff.practice', 'pianova.kids'].forEach((k) => localStorage.removeItem(k))"); await a.evaluate('ONLINE.geben()')
        ok(len(srv('/_sql', "select 1 from public.staende where bereich in ('pianova.v1','riff.practice','pianova.kids') and daten->'d' <> 'null'")) == 3, 'Gelöschte Daten auf einem Gerät löschen online nichts')
        n1 = await geraet(b); ok((await lies(n1, 'pianova.v1'))['lessons'].get('n1') and (await lies(n1, 'riff.practice')) == {TAG: 1200}, 'Neues Gerät: anmelden, alles da')
        await ruhe(a)
        ok(await lies(a, 'riff.practice') == {TAG: 1200}, 'Teilverlust auf einem Gerät: kommt beim nächsten Start zurück')
        await a.evaluate("['play01.basis', 'play01.schub', 'pianova.v1', 'pianova.kids'].forEach((k) => localStorage.removeItem(k))"); await ruhe(a)
        await a.reload(); await a.wait_for_timeout(600); ok(not await a.query_selector('#schutz'), 'Danach kein Hinweis auf fehlende Daten mehr', await a.evaluate("(document.getElementById('schutz') || {}).textContent"))
        ok((await lies(a, 'pianova.v1') or {}).get('lessons', {}).get('n1') and (await lies(a, 'pianova.kids'))['kid']['stars'], 'Gerät ohne Daten holt sie sich zurück')

        # Passagen im Gitarren-Studio
        P1 = {'id': 'p1', 'name': 'Intro', 'from': 1, 'to': 4, 'safe': 60, 'lastAt': 5}
        rein = "async (l) => { const m = await import('./js/db.js'); await m.put('songs', { id: 's1', title: 'T', tracks: [], passages: l }); }"
        raus = "async () => { const m = await import('./js/db.js'); return (await m.get('songs', 's1')).passages; }"
        await a.evaluate(rein, [P1, {**P1, 'id': 'p2', 'from': 5, 'to': 8}]); await ruhe(a); await i.evaluate(rein, []); await ruhe(i)
        ok([q['id'] for q in await i.evaluate(raus)] == ['p1', 'p2'], 'Passagen kommen auf dem zweiten Gerät an')
        await i.evaluate(rein, [{**P1, 'safe': 67, 'lastAt': 9}]); await ruhe(i); await ruhe(a); q = await a.evaluate(raus)
        ok([z['id'] for z in q] == ['p1'] and q[0]['safe'] == 67, 'Tempo und gelöschte Passage kommen an', q)

        # Lernweg ab v122: Wiederholung, Stufe, Problemtakte, Messwerte
        await waehle(a, 'marcel'); await a.goto(BASE + 'pianova/#start'); await a.wait_for_function('window.ONLINE && window.P')
        await tu(a, "P.s.lessons.n1 = '2026-12-10'; P.s.wdh = { n1: 1 }; P.s.stufe = 3; P.s.songs.ode1.hart = [2, 3, '2026-12-22']; P.s.songs.ode1.tempo = 120; P.heuteOk('kurs', 'A'); localStorage.setItem('riff.mess', JSON.stringify({ bend: { '2026-12-23': [40, 4, 2] }, ex: { u1: { ok: 1, fail: 1 } } }))"); await geben(a); await ruhe(i)
        v = await lies(i, 'pianova.v1')
        ok(v['lessons']['n1'] == '2026-12-10' and v['wdh'] == {'n1': 1} and v['stufe'] == 3 and v['songs']['ode1']['hart'] == [2, 3, '2026-12-22'] and v['songs']['ode1']['tempo'] == 120 and v['heute']['ok'] == {'kurs': 'A'}, 'Wiederholung, Stufe, Problemtakte und Tagesplan kommen an', v)
        await i.evaluate("localStorage.setItem('riff.mess', JSON.stringify({ bend: { '2026-12-23': [50, 5, 3] }, ex: { u1: { ok: 1, fail: 2 } } })); const s = JSON.parse(localStorage.getItem('pianova.v1')); s.lessons.n1 = '2026-12-23'; s.wdh.n1 = 2; delete s.songs.ode1.hart; localStorage.setItem('pianova.v1', JSON.stringify(s))")
        await a.goto(BASE + 'wer.html'); await a.evaluate("localStorage.setItem('riff.mess', JSON.stringify({ bend: { '2026-12-23': [60, 7, 4] }, ex: { u1: { ok: 1, fail: 1 } } }))")
        await ruhe(i); await ruhe(a); await ruhe(i); v = await lies(a, 'pianova.v1'); m1, m2 = await lies(a, 'riff.mess'), await lies(i, 'riff.mess')
        ok(v['lessons']['n1'] == '2026-12-23' and v['wdh']['n1'] == 2 and 'hart' not in v['songs']['ode1'], 'Nächste Wiederholung gilt, gelöste Problemtakte verschwinden', v)
        ok(m1 == m2 == {'bend': {'2026-12-23': [70, 8, 5]}, 'ex': {'u1': {'ok': 1, 'fail': 2}}}, 'Messwerte beider Geräte zählen zusammen', (m1, m2))

        # Ein geschrumpfter Stand auf dem Gerät darf online nichts wegnehmen und kommt selbst zurück
        await waehle(i, 'caro'); await tu(i, "P.s.lessons.n3 = '2026-12-23'; P.s.songs.ode1 = { best: 60 }"); await geben(i); await i.goto(BASE + 'wer.html'); await i.wait_for_function('window.ONLINE'); await i.evaluate('ONLINE.bereit')
        await i.evaluate("const s = JSON.parse(localStorage.getItem('pianova.caro')); delete s.lessons.n3; s.songs = {}; localStorage.setItem('pianova.caro', JSON.stringify(s))"); await geben(i)
        o = srv('/_sql', "select daten->'d' as d from public.staende where bereich = 'pianova.caro'")[0]['d']
        ok(o['lessons'].get('n3') and o['songs'].get('ode1'), 'Geschrumpfter Stand: online bleibt alles erhalten', o)
        await ruhe(i); x = await lies(i, 'pianova.caro'); ok(x['lessons'].get('n3') and x['songs'].get('ode1'), 'Geschrumpfter Stand: das Gerät bekommt es zurück', x)
        n = srv('/_sql', "select count(*)::int as n from public.verlauf where bereich = 'pianova.kids'")[0]['n']
        srv('/_sql', "update public.staende set daten = jsonb_build_object('neu', 0, 'd', '{}'::jsonb) where bereich = 'pianova.kids'")
        ok(srv('/_sql', "select count(*)::int as n from public.verlauf where bereich = 'pianova.kids'")[0]['n'] == n + 1, 'Wird ein Stand online kleiner, liegt die Fassung davor immer im Verlauf')

        # Langsames Netz beim Wechsel von Emma zu Leni: Die letzten Töne gehören noch Emma
        await waehle(i, 'emma'); await i.goto(BASE + 'pianova/#k-spiel-finden'); await i.wait_for_timeout(500)

        async def lahm(r):
            await asyncio.sleep(1.5); await r.continue_()
        await i.route('**://localhost:8200/**', lahm)
        await i.click('.wer-mini'); await i.click('.wer-dlg [data-wer=leni]'); await i.wait_for_timeout(900)
        await tu(i, "P.s.kid.stars.imWarten = 1"); await i.wait_for_function("P.wer === 'leni'", timeout=15000); await i.wait_for_timeout(500)
        await tu(i, "P.s.kid.stars.danach = 1"); e, l = await lies(i, 'pianova.kids'), await lies(i, 'pianova.leni')
        ok('imWarten' in e['kid']['stars'] and 'danach' not in e['kid']['stars'] and 'danach' in l['kid']['stars'] and 'imWarten' not in l['kid']['stars'], 'Wechsel bei langsamem Netz: Emma und Leni bleiben getrennt', (e, l))
        await i.unroute('**://localhost:8200/**')

        # Anmeldung läuft ab, fremdes Konto
        srv('/_ablauf'); await waehle(i, 'caro'); await tu(i, "P.s.lessons.n1 = '2026-12-24'")
        ok(await geben(i), 'Abgelaufene Anmeldung erneuert sich von selbst')
        f = await geraet(b, wer='fremd@test.de')
        ok(await lies(f, 'pianova.v1') is None and await lies(f, 'pianova.caro') is None, 'Fremdes Konto sieht nichts')
        r = await f.evaluate("""async () => { const k = JSON.parse(localStorage.getItem('play01.konto')), h = { Authorization: 'Bearer ' + k.zugang }, u = 'http://localhost:8200/rest/v1/';
          const an = await fetch(u + 'staende?select=bereich'), v = await (await fetch(u + 'verlauf?select=bereich,fassung', { headers: h })).json(), p = await (await fetch(u + "staende?bereich=eq.pianova.v1&fassung=eq.1", { method: 'PATCH', headers: h, body: JSON.stringify({ daten: {}, schub: 'x' }) })).json(); return [an.status, v.length, p.length]; }""")
        ok(r == [403, 0, 0], 'Datenbank: ohne Konto kein Zugriff, fremdes Konto liest und ändert nichts', r)
        await i.goto(BASE + 'wer.html#konto'); await rechne(i); await i.click('[data-reiter=konto]'); await i.click('[data-weg]'); await i.wait_for_selector('[data-form=anmelden]')
        ok((await lies(i, 'pianova.caro'))['lessons'].get('n1') == '2026-12-24' and await lies(i, 'play01.konto') is None, 'Abmelden: Stände bleiben auf dem Gerät')
        # Gitarre von vorn: gilt auch auf dem anderen Gerät, das Keyboard bleibt samt Übungszeit
        srv('/_sql', 'delete from public.staende'); srv('/_sql', 'delete from public.verlauf')
        g1 = await geraet(b, {'pianova.v1': KB, 'riff.licks': {'probe': True}, 'riff.school': {'u1': {'step': 3}}, 'riff.practice': {TAG: 1200}, 'riff.practice.art': {TAG: {'song': 700, 'keyboard': 500}}}); await ruhe(g1); g2 = await geraet(b); await ruhe(g2)
        vor = {k: await lies(g2, k) for k in ('riff.licks', 'riff.practice', 'pianova.v1')}
        await waehle(g1, 'marcel'); await g1.evaluate("async () => { const z = await import(WER.root + 'js/zurueck.js'); await z.gitarreZurueck(); }"); await geben(g1); await ruhe(g2)
        ok(vor['riff.licks'] == {'probe': True} and vor['riff.practice'] == {TAG: 1200} and await lies(g2, 'riff.licks') == {} and await lies(g2, 'riff.school') == {} and await lies(g2, 'riff.practice') == {TAG: 500}, 'Gitarre von vorn: gilt auch auf dem anderen Gerät', (vor, await lies(g2, 'riff.licks'), await lies(g2, 'riff.practice')))
        ok(await lies(g2, 'pianova.v1') == vor['pianova.v1'], 'Gitarre von vorn: Marcels Keyboard bleibt'); await g2.reload(); await g2.wait_for_timeout(500); ok(not await g2.query_selector('#schutz'), 'Gitarre von vorn: kein Fehlalarm auf dem anderen Gerät')
        # Rückgängig gilt auch auf dem anderen Gerät
        await waehle(g1, 'marcel'); await g1.evaluate("async () => { const z = await import(WER.root + 'js/zurueck.js'); await z.gitarreHolen(); }"); await geben(g1); await ruhe(g2)
        ok(await lies(g2, 'riff.licks') == {'probe': True} and await lies(g2, 'riff.practice') == {TAG: 1200} and (await lies(g2, 'riff.school'))['u1']['step'] == 3, 'Gitarre rückgängig: kommt auch auf dem anderen Gerät an', (await lies(g2, 'riff.licks'), await lies(g2, 'riff.practice')))
        await b.close()
    print('\nOnline-Speicher in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
