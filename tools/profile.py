#!/usr/bin/env python3
"""PLAY 01: Test der Profile. Prüft, dass Marcel, Caro, Emma und Leni getrennte Stände haben
und dass die Sicherung jede Person vollständig und nur mit sich selbst zusammenführt.

  python3 tools/profile.py [Basis-URL]      Standard: http://localhost:8123/riff/

Braucht dasselbe wie tools/smoke.py. Optional: CHROME=/pfad/zu/chrome
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []

# Ein Gerät, wie es vor den Profilen aussah: Marcel übt beides, Emma war im Kids-Modus
ALT = {
    'play01.familie': {'namen': {'marcel': ['Marcel', 1], 'caro': ['Caro', 1], 'emma': ['Emma', 1], 'leni': ['Leni', 1]}, 'weg': {}, 'stimme': {}},
    'riff.practice': {'2026-12-20': 1200, '2026-12-21': 900}, 'riff.practice.art': {'2026-12-20': {'song': 700, 'keyboard': 500}},
    'riff.school': {'u1': {'step': 3, 'quiz': True, 'at': 5}},
    'pianova.v1': {'name': 'Marcel', 'names': 'int', 'days': {'2026-12-20': 500}, 'sec': 500, 'lessons': {'n1': '2026-12-20'}, 'songs': {'ode1': {'done': '2026-12-20', 'best': 90}}, 'drills': {}, 'fav': ['ode1'], 'ach': {'lektion': '2026-12-20'}, 'own': [], 'last': None, 'run10': 0},
    'pianova.kids': {'name': 'Emma', 'names': 'de', 'days': {'2026-12-22': 300}, 'sec': 300, 'lessons': {}, 'songs': {}, 'drills': {}, 'fav': [], 'ach': {}, 'own': [], 'last': None, 'run10': 0,
                     'kid': {'stars': {'takt1': 2, 'haenschen1': 3}, 'games': {'finden': 2}, 'log': {'takt1@t': {'n': 4, 'gut': 0, 'gutT': 2, 'last': 85}, 'haenschen1': {'n': 2, 'gut': 2, 'gutT': 0, 'last': 95}}, 'welten': {'toninsel': 1}, 'besucht': '2026-12-22', 'entdeckt': 1, 'besser': 1, 'zaeh': 1}},
}
MARCEL, CARO, EMMA, LENI = ('riff.', 'pianova.v1'), ('pianova.caro',), ('pianova.kids',), ('pianova.leni',)


def ok(bed, text):
    print(('OK   ' if bed else 'FEHL ') + text)
    if not bed:
        FEHLER.append(text)


async def stand(pg, praefixe):
    alles = json.loads(await pg.evaluate("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])))"))
    return {k: v for k, v in sorted(alles.items()) if k.startswith(praefixe)}


async def waehle(pg, wer):
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'[data-wer={wer}]')
    await pg.wait_for_load_state()
    await pg.wait_for_timeout(700)


async def uebe(pg, sek=65):
    """Übungszeit wie im echten Betrieb: Anschläge im Abstand von 5 Sekunden"""
    await pg.evaluate("""(sek) => { const echt = Date.now; let t = echt(); Date.now = () => t; for (let i = 0; i <= sek; i += 5) { P.practised(); t += 5000; } Date.now = echt; P.save(); }""", sek)


async def geraet(browser, daten=None, **kw):
    ctx = await browser.new_context(viewport={'width': 1180, 'height': 820}, **kw)
    await ctx.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
    if daten:
        await pg.goto(BASE + 'wer.html')
        await pg.evaluate("(d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)))", daten)
        await pg.evaluate("sessionStorage.clear()")
    return ctx, pg


async def leni(b):
    """Leni: viertes Profil mit eigenem Kids-Bereich. Emma und Leni bleiben überall getrennt"""
    ctx, pg = await geraet(b, ALT)
    await waehle(pg, 'emma'); await pg.goto(BASE + 'wer.html'); ve, vm = await stand(pg, EMMA), await stand(pg, MARCEL)
    ok(not await stand(pg, LENI), 'Leni: vor der ersten Wahl gibt es keinen Stand')
    await waehle(pg, 'leni')
    ok(pg.url.endswith('/pianova/#start') and await pg.evaluate("P.kids && P.wer === 'leni' && P.s.name === 'Leni'") and 'Leni' in await pg.inner_text('.kblase'), 'Leni landet direkt in Picos Welt und wird mit Namen begrüßt')
    ok(await pg.evaluate("!Object.keys(P.s.kid.stars).length && !Object.keys(P.s.kid.games).length && !P.s.kid.log && P.s.sec === 0"), 'Leni beginnt bei null')
    await pg.goto(BASE + 'pianova/#k-lied-haenschen1'); await pg.wait_for_timeout(400)
    ok('k-lied' not in pg.url, 'Leni: Stationen sind noch gesperrt, obwohl Emma schon Sterne hat')
    await pg.goto(BASE + 'pianova/#sticker'); await pg.wait_for_timeout(300); s0 = await pg.inner_text('main')
    await uebe(pg)
    await pg.evaluate("P.s.kid.stars['finde-cde'] = 2; P.s.kid.games.echo = 1; P.s.kid.welten = { rhythmuswald: 1 }; P.s.kid.stufe = { echo: 3 }; P.s.kid.log = { 'finde-cde': { n: 1, gut: 1, gutT: 0, last: 88 } }; P.s.vorlesen = false; P.save()")
    await pg.goto(BASE + 'pianova/#start'); await pg.goto(BASE + 'pianova/#sticker'); await pg.wait_for_timeout(300)
    ok(await pg.inner_text('main') != s0, 'Leni: eigenes Stickeralbum füllt sich')
    await pg.goto(BASE + 'pianova/#k-lied-k-broetchen'); await pg.wait_for_timeout(400)
    ok('k-broetchen' in pg.url, 'Leni: ihr Stern öffnet ihre nächste Station')
    ok(await stand(pg, EMMA) == ve and await stand(pg, MARCEL) == vm, 'Lenis Üben verändert bei Emma und Marcel nichts')
    await pg.goto(BASE + 'wer.html'); vl = await stand(pg, LENI)
    await waehle(pg, 'emma')
    ok(await pg.evaluate("P.s.kid.stars.haenschen1 === 3 && !P.s.kid.stars['finde-cde'] && !P.s.kid.games.echo && !P.s.kid.welten.rhythmuswald && P.s.vorlesen !== false"), 'Emma: Sterne, Spiele, Welten und Einstellungen sind ihre eigenen')
    await uebe(pg); await pg.evaluate("P.s.kid.stars.takt1 = 3; P.s.kid.games.noten = 2; P.save()")
    ok(await stand(pg, LENI) == vl, 'Emmas Üben verändert bei Leni nichts')
    # Direkter Wechsel zwischen den Kindern in der App und durch alle vier
    await pg.goto(BASE + 'pianova/#k-spiel-finden'); await pg.wait_for_timeout(500); await pg.click('.wer-mini'); await pg.click('.wer-dlg [data-wer=leni]'); await pg.wait_for_timeout(900)
    ok(await pg.evaluate("P.wer === 'leni' && P.s.kid.stars['finde-cde'] === 2 && !P.s.kid.games.noten"), 'Wechsel mitten im Spiel von Emma zu Leni')
    await pg.goto(BASE + 'wer.html'); alle = ('riff.', 'pianova.')
    kern = lambda d: {k: ({f: v for f, v in json.loads(t).items() if f in ('days', 'lessons', 'songs', 'fav', 'ach', 'own', 'kid', 'wdh')} if k.startswith('pianova.') else t) for k, t in d.items()}
    vor = kern(await stand(pg, alle))
    for w in ('marcel', 'leni', 'caro', 'emma', 'leni', 'marcel', 'emma', 'caro', 'leni'):
        await waehle(pg, w)
    await pg.goto(BASE + 'wer.html'); nach = kern(await stand(pg, alle)); anders = [k for k in vor if vor[k] != nach.get(k)]
    ok(not anders, 'Neun Wechsel durch alle vier Profile: kein Wert verändert' + (f' ({anders})' if anders else ''))
    await pg.keyboard.press('4'); await pg.wait_for_timeout(700)
    ok(await pg.evaluate("WER.id") == 'leni', 'Taste 4 wählt Leni')
    pg2 = await ctx.new_page(); await pg2.goto(BASE); await pg2.wait_for_timeout(500); ok(pg2.url.endswith('/wer.html'), 'Leni: Neustart fragt wie bei allen, wer spielt'); await pg2.close()
    # Zurücksetzen gilt nur für ein Kind
    ve, vl = await stand(pg, EMMA), await stand(pg, LENI); await pg.evaluate('P.reset()'); ok(await stand(pg, EMMA) == ve and json.loads((await stand(pg, LENI))['pianova.leni'])['kid']['stars'] == {}, 'Von vorn bei Leni lässt Emma unberührt')
    await pg.evaluate("P.zu = true"); await pg.evaluate("(d) => { Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.removeItem('play01.neu'); }", vl)
    # Sicherung für beide Kinder
    await pg.goto(BASE + 'wer.html'); collect = "import('./js/sicherung.js').then((s) => s.collect()).then(JSON.stringify)"; restore = "(t) => import('./js/sicherung.js').then(async (s) => s.restore(await s.readBackup(new File([t], 'x.json'))))"
    datei = await pg.evaluate(collect); a = {k: json.loads(v) for k, v in (await stand(pg, EMMA + LENI)).items()}
    c2, neu = await geraet(b); await neu.goto(BASE + 'wer.html'); await neu.evaluate(restore, datei); n = {k: json.loads(v) for k, v in (await stand(neu, EMMA + LENI)).items()}
    ok(all(n[k]['days'] == a[k]['days'] and all(n[k]['kid'].get(f) == a[k]['kid'].get(f) for f in ('stars', 'games', 'welten', 'log', 'stufe', 'besucht')) for k in ('pianova.kids', 'pianova.leni')), 'Sicherung: Emma und Leni kommen vollständig und getrennt an')
    alt = json.loads(datei); del alt['ls']['pianova.leni']; vl = await stand(neu, LENI); await neu.evaluate(restore, json.dumps(alt)); ok(await stand(neu, LENI) == vl, 'Ältere Sicherung ohne Leni ändert bei Leni nichts')
    c3, leer = await geraet(b); await leer.goto(BASE + 'wer.html'); await leer.evaluate(restore, json.dumps(alt)); ok(not await stand(leer, LENI) and await stand(leer, EMMA), 'Ältere Sicherung legt keinen Stand für Leni an'); await c3.close()
    # Schutz: beschädigter und fehlender Stand
    await neu.evaluate("SCHUTZ.kopie('Test')"); gut = await stand(neu, LENI); await neu.evaluate("localStorage.setItem('pianova.leni', '{kaputt')"); await neu.reload(); await neu.wait_for_selector('#schutz button')
    ok('Bereich von Leni' in await neu.inner_text('#schutz') and 'Emma' not in await neu.inner_text('#schutz'), 'Schutz: beschädigter Stand von Leni wird erkannt')
    async with neu.expect_navigation(): await neu.click('#schutz button')  # erst nach dem Neuladen ist das Zurückholen fertig
    await neu.wait_for_timeout(500); ok(await stand(neu, LENI) == gut, 'Schutz: Lenis Stand kommt aus der Schutzkopie zurück')
    await neu.evaluate("const k = JSON.parse(localStorage['pianova.leni']); k.kid.stars = {}; localStorage['pianova.leni'] = JSON.stringify(k)"); await neu.reload()
    try: await neu.wait_for_selector('#schutz button', timeout=15000)  # die Warnung kommt nach dem Vergleich mit der Schutzkopie, auf langsamen Rechnern später
    except Exception: pass
    ok('Bereich von Leni' in (await neu.inner_text('#schutz') if await neu.query_selector('#schutz') else ''), 'Schutz: fehlende Sterne von Leni werden gemeldet')
    # Namen kommen aus wer.js. Lädt es langsam, muss die Warnung warten (ohne Service Worker, sonst käme die Datei aus dem Offline-Speicher)
    async def spaet(r): await asyncio.sleep(.8); await r.continue_()
    c4, lahm = await geraet(b, service_workers='block'); await lahm.goto(BASE + 'wer.html')
    await lahm.evaluate("(t) => { localStorage['pianova.leni'] = t; return SCHUTZ.kopie('Test'); }", gut['pianova.leni'])
    await lahm.evaluate("const k = JSON.parse(localStorage['pianova.leni']); k.kid.stars = {}; localStorage['pianova.leni'] = JSON.stringify(k)")
    await lahm.route('**/js/wer.js', spaet); await lahm.reload(); await lahm.wait_for_selector('#schutz button', timeout=15000); text = await lahm.inner_text('#schutz')
    ok('Bereich von' in text and 'einem Profil' not in text, 'Schutz: Warnung nennt die Person, auch wenn die Namen später laden'); await c4.close()
    await c2.close(); await ctx.close()


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx, pg = await geraet(b, ALT)

        # Erster Start nach dem Update
        await pg.goto(BASE); await pg.wait_for_timeout(500)
        ok(pg.url.endswith('/wer.html'), 'Nach dem Update fragt die App: Wer spielt?')
        ok(await pg.locator('[data-wer]').count() == 4 and await pg.locator('[data-wer]:visible b').all_inner_texts() == ['Marcel', 'Caro', 'Emma', 'Leni'], 'Vier Karten: Marcel, Caro, Emma, Leni')
        await pg.click('[data-wer=marcel]'); await pg.wait_for_timeout(900)
        ok(pg.url == BASE + '#/home' and 'Hallo Marcel' in await pg.inner_text('body'), 'Marcel landet auf seiner Startseite')
        await waehle(pg, 'marcel')
        await pg.goto(BASE + 'pianova/#start'); await pg.wait_for_timeout(500)
        ok(await pg.evaluate("P.wer + P.s.lessons.n1 + P.s.songs.ode1.best + P.s.ach.lektion") == 'marcel2026-12-20902026-12-20', 'Marcels Keyboard-Stand ist vollständig da')
        ok(await pg.evaluate("P.zeit().alle") == 35, 'Marcels Übungszeit umfasst beide Instrumente')
        await waehle(pg, 'marcel')
        ok(pg.url.endswith('/pianova/#start'), 'Marcel landet im zuletzt genutzten Instrument')

        # Emma
        await waehle(pg, 'emma')
        ok(await pg.evaluate("P.kids && P.s.kid.stars.haenschen1 === 3 && P.s.name === 'Emma'"), 'Emma landet in Picos Welt, ihre Sterne sind da')
        ok(await pg.locator('.instr').count() == 0 and await pg.inner_text('button.wer-knopf b') == 'Emma', 'Emma sieht keinen Instrumentenschalter, aber denselben Profilknopf wie die Erwachsenen')

        # Caro beginnt leer
        ve0 = await stand(pg, EMMA)
        await pg.goto(BASE + 'wer.html')  # erst verlassen: Emmas Seite speichert dabei noch einmal
        vm, ve = await stand(pg, MARCEL), await stand(pg, EMMA)
        d0, d1 = json.loads(ve0['pianova.kids']), json.loads(ve['pianova.kids'])
        ok(all(d1[k] == v for k, v in d0.items()), 'Beim Verlassen bleiben Emmas Werte gleich')
        await waehle(pg, 'caro')
        ok(pg.url.endswith('/pianova/#start') and 'Hallo Caro' in await pg.inner_text('body'), 'Caro landet direkt im Keyboard')
        ok(await pg.evaluate("!P.kids && !Object.keys(P.s.lessons).length && !Object.keys(P.s.songs).length && P.s.sec === 0 && P.streak() === 0 && P.zeit().alle === 0"), 'Caro beginnt bei null, auch bei Zeit und Serie')
        ok(await pg.locator('.instr').count() == 0, 'Caro sieht keinen Instrumentenschalter')
        await uebe(pg)
        await pg.evaluate("""() => { P.s.lessons.n1 = P.day(); P.s.songs.ode1 = { best: 77 }; P.s.fav.push('ode1'); P.award('lektion'); P.own.add({ title: 'Caros Lied', by: '', bpm: 90, beats: 4, pick: 0, end: 4, notes: [{ h: 'r', m: 60, b: 0, d: 1, f: 1 }] }); }""")
        ok(await pg.evaluate("P.streak()") == 1 and await pg.evaluate("P.zeit().alle") >= 1, 'Caros Zeit und Serie laufen')
        await pg.goto(BASE + 'pianova/#fortschritt'); await pg.wait_for_timeout(400)
        ok(await stand(pg, MARCEL) == vm, 'Caros Üben verändert bei Marcel nichts (Gitarre, Keyboard, Übungszeit)')
        ok(await stand(pg, EMMA) == ve, 'Caros Üben verändert bei Emma nichts')

        # Emma übt
        vc = await stand(pg, CARO)
        await waehle(pg, 'emma'); await uebe(pg)
        await pg.evaluate("P.s.kid.stars.takt1 = 3; P.save()")
        ok(await stand(pg, MARCEL) == vm and await stand(pg, CARO) == vc, 'Emmas Üben verändert bei Marcel und Caro nichts')

        # Marcel übt am Keyboard
        ve = await stand(pg, EMMA)
        await waehle(pg, 'marcel'); await uebe(pg)
        nm = await stand(pg, MARCEL)
        ok(nm['riff.practice'] != vm['riff.practice'] and nm['pianova.v1'] != vm['pianova.v1'], 'Marcels Keyboard-Zeit zählt in seine gemeinsame Übungszeit')
        ok(await stand(pg, CARO) == vc and await stand(pg, EMMA) == ve, 'Marcels Üben verändert bei Caro und Emma nichts')

        # Zurücksetzen gilt nur für die eigene Person
        await waehle(pg, 'caro'); vor = await stand(pg, CARO)
        await pg.evaluate("P.reset()"); await pg.wait_for_timeout(100)
        ok(await stand(pg, MARCEL) == nm and await stand(pg, EMMA) == ve, 'Zurücksetzen bei Caro lässt Marcel und Emma unberührt')
        await pg.evaluate("P.zu = true"); await pg.evaluate("(d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v))", vor)

        # Wege
        await waehle(pg, 'caro')
        await pg.goto(BASE + '#/home'); await pg.wait_for_timeout(700)
        ok('/pianova/' in pg.url, 'Caro kommt nicht versehentlich in Marcels Gitarre')
        await pg.goto(BASE + 'wer.html'); await pg.goto(BASE + '#/frei/test'); await pg.wait_for_timeout(500)
        ok(pg.url.endswith('/wer.html'), 'Freischalt-Link fragt bei Caro zuerst, wer spielt')
        await waehle(pg, 'caro'); await pg.goto(BASE + 'pianova/#kurse'); await pg.wait_for_timeout(300)
        pg2 = await ctx.new_page(); await pg2.goto(BASE); await pg2.wait_for_timeout(700)
        ok(pg2.url.endswith('/wer.html'), 'Neu geöffnet, auch direkt danach: Wer spielt?')
        await pg2.click('[data-wer=emma]'); await pg2.wait_for_timeout(700); await pg.reload(); await pg.wait_for_timeout(600)
        ok(await pg.evaluate("P.wer") == 'caro' and pg.url.endswith('#kurse') and await pg2.evaluate("P.wer") == 'emma', 'Zwei Fenster: Jedes behält seine Person, auch nach dem Neuladen'); await pg2.close()
        pg3 = await ctx.new_page(); await pg3.goto(BASE + 'pianova/#uebungen'); await pg3.wait_for_timeout(600); await pg3.click('[data-wer=marcel]'); await pg3.wait_for_timeout(700)
        ok(pg3.url.endswith('/pianova/#uebungen'), 'Lesezeichen: erst wählen, dann zum Ziel')
        pg4 = await ctx.new_page(); await pg4.goto(BASE + 'pianova/#uebungen'); await pg4.wait_for_timeout(600); await pg4.click('[data-wer=emma]'); await pg4.wait_for_timeout(700)
        ok(pg4.url.endswith('/pianova/#start'), 'Lesezeichen, das nicht zu Emma passt: ihre Startseite'); await pg3.close(); await pg4.close()
        spaeter = lambda m: pg.evaluate("(m) => { const e = Date.now; Date.now = () => e() + m * 60000; document.dispatchEvent(new Event('visibilitychange')); }", m)
        await spaeter(8); await pg.wait_for_timeout(500)
        ok(pg.url.endswith('/pianova/#kurse'), 'Rückkehr aus dem Hintergrund nach 8 Minuten: ohne Auswahl weiter')
        await pg.reload(); await pg.wait_for_timeout(500); await spaeter(11); await pg.wait_for_timeout(700)
        ok(pg.url.endswith('/wer.html'), 'Rückkehr nach 11 Minuten: Wer spielt?')
        await pg.click('[data-wer=caro]'); await pg.wait_for_timeout(700)
        ok(pg.url.endswith('/pianova/#kurse'), 'Dieselbe Person macht danach an derselben Stelle weiter')
        await spaeter(11); await pg.wait_for_timeout(700)
        await pg.click('[data-wer=emma]'); await pg.wait_for_timeout(700)
        ok(pg.url.endswith('/pianova/#start') and await pg.evaluate('P.kids'), 'Eine andere Person landet auf ihrer eigenen Startseite')
        await pg.click('.wer-knopf'); await pg.click('.wer-dlg [data-wer=caro]'); await pg.wait_for_timeout(700)
        await pg.click('.wer-knopf'); await pg.click('.wer-dlg [data-wer=marcel]'); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("WER.id") == 'marcel', 'Wechsel über den Profilknopf')
        await pg.goto(BASE + 'wer.html'); await pg.keyboard.press('2'); await pg.wait_for_timeout(700)
        ok(await pg.evaluate("WER.id") == 'caro', 'Taste 2 wählt Caro')

        # Sicherung: alles auf ein leeres Gerät
        datei = await pg.evaluate("import('/riff/js/sicherung.js').then((s) => s.collect()).then(JSON.stringify)") if BASE.endswith('/riff/') else None
        restore = "(t) => import('/riff/js/sicherung.js').then(async (s) => s.restore(await s.readBackup(new File([t], 'x.json'))))"
        a = {k: json.loads(v) for k, v in (await stand(pg, ('pianova.v1', 'pianova.caro', 'pianova.kids'))).items()}
        c2, neu = await geraet(b); await neu.goto(BASE + 'wer.html'); await neu.evaluate(restore, datei)
        n = {k: json.loads(v) for k, v in (await stand(neu, ('pianova.v1', 'pianova.caro', 'pianova.kids'))).items()}
        felder = ['days', 'lessons', 'songs', 'fav', 'ach', 'own']
        ok(all(n[k][f] == a[k][f] for k in a for f in felder), 'Sicherung: Lektionen, Songs, Zeiten, Favoriten und Erfolge aller drei kommen vollständig an')
        ok(n['pianova.kids']['kid'] == {'offen': False, **a['pianova.kids']['kid']}, 'Sicherung: Emmas Kids-Stand ist vollständig, auch Lernprotokoll, Welten und Sticker')
        ok(len(await stand(neu, ('pianova.song.',))) == 1, 'Sicherung: Caros eigener Song ist dabei')

        # Einspielen auf einem Gerät mit weiterem Stand nimmt nichts weg
        await neu.evaluate("""() => { const k = JSON.parse(localStorage['pianova.kids']); k.kid.log['froesche'] = { n: 1, gut: 1, gutT: 0, last: 80 }; k.kid.stars.takt1 = 1; localStorage['pianova.kids'] = JSON.stringify(k); const c = JSON.parse(localStorage['pianova.caro']); c.lessons.n2 = '2026-12-23'; localStorage['pianova.caro'] = JSON.stringify(c); }""")
        await neu.evaluate(restore, datei)
        z = {k: json.loads(v) for k, v in (await stand(neu, ('pianova.',))).items()}
        ok(z['pianova.kids']['kid']['log'].get('froesche', {}).get('n') == 1 and z['pianova.kids']['kid']['stars']['takt1'] == 3 and len(z['pianova.kids']['kid']['log']) == 3, 'Zusammenführen: Emmas beide Teilstände ergänzen sich')
        ok(set(z['pianova.caro']['lessons']) == {'n1', 'n2'} and 'n2' not in z['pianova.v1']['lessons'], 'Zusammenführen: Caro nur mit Caro')

        # Ältere Sicherung ohne Caro
        alt = json.loads(datei); del alt['ls']['pianova.caro']; vc = await stand(neu, CARO)
        await neu.evaluate(restore, json.dumps(alt))
        ok(await stand(neu, CARO) == vc, 'Ältere Sicherung ohne Caro lässt sich einspielen und ändert bei Caro nichts')
        await c2.close(); await ctx.close()

        # Über die Oberfläche: Caro spielt eine Sicherung ein
        c3, pg = await geraet(b); await waehle(pg, 'caro'); await pg.goto(BASE + 'pianova/#einstellungen'); await pg.wait_for_timeout(600)
        await pg.set_input_files('.sich input[type=file]', files=[{'name': 's.json', 'mimeType': 'application/json', 'buffer': datei.encode()}]); await pg.wait_for_timeout(2200)
        ok(await pg.evaluate("P.wer === 'caro' && !!P.s.lessons.n1 && P.s.songs.ode1.best === 77"), 'Einspielen in Caros Einstellungen wirkt sofort und bleibt nach dem Neuladen')
        await c3.close()

        # Ohne Speicher (privates Fenster) startet die App ohne Schleife
        c4, pg = await geraet(b); await pg.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new Error('gesperrt'); } })")
        await pg.goto(BASE + 'pianova/'); await pg.wait_for_timeout(700)
        ok('/pianova/' in pg.url and 'Hallo' in await pg.inner_text('body'), 'Ohne Speicher startet das Keyboard trotzdem'); await c4.close()
        await leni(b)
        await b.close()
    if FEHLER:
        print('\n' + '\n'.join('FEHLER: ' + x for x in FEHLER)); sys.exit(1)
    print('\nAlle Stände sind sauber getrennt.')


asyncio.run(main())
