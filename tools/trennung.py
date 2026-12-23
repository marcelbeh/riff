#!/usr/bin/env python3
"""PLAY 01: Test der Profiltrennung unter Störungen (aus dem Profil-Audit, Dezember 2026).

  python3 tools/trennung.py [Basis-URL]      Standard: http://localhost:8123/riff/

Prüft: Wer schreibt wohin, vier Fenster gleichzeitig, gesperrter Sitzungsspeicher, Einspielen neben einem offenen Fenster,
Einstellungen in der Sicherung, beschädigte Messwerte und ob jedes Profil überall eingetragen ist.
"""
import asyncio
import json
import os
import random
import sys
from collections import defaultdict

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []
STAND = {'marcel': 'pianova.v1', 'caro': 'pianova.caro', 'emma': 'pianova.kids', 'leni': 'pianova.leni'}
DARF = {'marcel': ('riff.', 'pianova.v1'), 'caro': ('pianova.caro',), 'emma': ('pianova.kids',), 'leni': ('pianova.leni',)}
KIDS = ['pianova/#start', 'pianova/#weltkarte', 'pianova/#lieder', 'pianova/#spiele', 'pianova/#sticker', 'pianova/#k-spiel-finden', 'pianova/#k-spiel-noten', 'pianova/#k-lied-finde-cde']
TASTEN = ['pianova/#start', 'pianova/#kurse', 'pianova/#songs', 'pianova/#einstellungen', 'pianova/#lektion-n1', 'pianova/#song-ode1']
SEITEN = {'marcel': ['#/home', '#/schule', '#/fortschritt', '#/einstellungen'] + TASTEN, 'caro': TASTEN, 'emma': KIDS, 'leni': KIDS}
SAMMELN = "import('./js/sicherung.js').then((s) => s.collect()).then(JSON.stringify)"
EINSPIELEN = "(t) => import('./js/sicherung.js').then(async (s) => s.restore(await s.readBackup(new File([t], 'x.json'))))"
SPUR = """(() => { for (const f of ['setItem', 'removeItem']) { const roh = Storage.prototype[f]; Storage.prototype[f] = function (k, ...v) { if (this === window.localStorage && window.WER && WER.ort !== 'wahl') window.__spur(WER.id + '|' + k); return roh.call(this, k, ...v); }; } })()"""
SITZUNG_ZU = "Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('gesperrt'); } })"


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:600]}'))
    if not bed:
        FEHLER.append(text)


async def geraet(b, daten=None, skript=None):
    c = await b.new_context(viewport={'width': 1180, 'height': 820})
    await c.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
    if skript:
        await c.add_init_script(skript)
    pg = await fenster(c)
    await pg.goto(BASE + 'wer.html')
    if daten:
        await setze(pg, daten)
    return c, pg


async def fenster(c):
    pg = await c.new_page()
    pg.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
    return pg


async def setze(pg, daten):
    await pg.evaluate("(d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)))", daten)


async def waehle(pg, wer):
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'.wer-wahl [data-wer={wer}]')
    await pg.wait_for_url(lambda u: 'wer.html' not in u)
    await pg.wait_for_timeout(600)


async def alles(pg):
    return json.loads(await pg.evaluate('JSON.stringify(localStorage)'))


async def lies(pg, k):
    return json.loads((await alles(pg)).get(k) or 'null')


async def spur(b):
    """Jede Person tippt sich durch ihre Ansichten, jeder Schreibzugriff wird mitgeschrieben"""
    random.seed(4)
    log = defaultdict(set)
    c = await b.new_context(viewport={'width': 1180, 'height': 820})
    await c.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
    await c.expose_function('__spur', lambda s: log[s.split('|')[0]].add(s.split('|', 1)[1]))
    await c.add_init_script(SPUR)
    pg = await fenster(c)
    for wer, seiten in SEITEN.items():
        await waehle(pg, wer)
        for s in seiten:
            await pg.goto(BASE + s)
            await pg.wait_for_timeout(250)
            for _ in range(6):
                await pg.evaluate("""(r) => { const l = [...document.querySelectorAll('#app button, #app [role=switch]')].filter((e) => e.offsetParent && !e.matches('[data-werauf], [data-online], [data-bk], #bkSave, #bkLoad, [data-reset], #zurueckKnopf, #holenKnopf, [data-holen]')); if (l.length) l[Math.floor(r * l.length)].click(); }""", random.random())
                await pg.wait_for_timeout(20)
            await pg.evaluate("window.P && (P.practised(), P.save())")
    for wer in STAND:
        fremd = [k for k in log[wer] if not k.startswith(DARF[wer] + ('play01.',))]
        ok(STAND[wer] in log[wer] and not fremd, f'{wer.capitalize()} schreibt nur in den eigenen Bereich', fremd or log[wer])
    await c.close()


async def vier(b):
    c, pg = await geraet(b)
    f = {}
    for wer in STAND:
        f[wer] = await fenster(c)
        await waehle(f[wer], wer)
        await f[wer].goto(BASE + 'pianova/#start')
        await f[wer].wait_for_timeout(400)
    folge = [(w, i) for w in STAND for i in range(15)]
    random.shuffle(folge)
    await asyncio.gather(*[f[w].evaluate("(i) => { P.s.lessons['x' + i] = '2026-12-23'; P.s.lessons[P.wer] = '2026-12-23'; P.save(); }", i) for w, i in folge])
    st = {w: (await lies(pg, k))['lessons'] for w, k in STAND.items()}
    ok(all(len(st[w]) == 16 and w in st[w] for w in STAND), 'Vier Fenster gleichzeitig, 60 Speicherungen: jeder behält genau die eigenen', st)
    await c.close()


async def sitzung(b):
    alt = {'pianova.v1': {'lessons': {'n1': '2026-12-20'}, 'days': {'2026-12-20': 60}}, 'riff.practice': {'2026-12-20': 900}}
    c, pg = await geraet(b, alt, SITZUNG_ZU)
    vor = await alles(pg)
    await waehle(pg, 'leni')
    wer = await pg.evaluate('P.wer')
    await pg.goto(BASE + 'pianova/#k-spiel-finden')
    await pg.wait_for_timeout(500)
    await pg.evaluate("P.s.kid.stars.probe = 2; P.save()")
    n = await alles(pg)
    ok(wer == 'leni' and await pg.evaluate("P.wer") == 'leni' and json.loads(n['pianova.leni'])['kid']['stars'] == {'probe': 2} and n['pianova.v1'] == vor['pianova.v1'], 'Sitzungsspeicher gesperrt: Leni bleibt Leni, Marcels Stand unverändert', (wer, n))
    await waehle(pg, 'emma')
    ok(await pg.evaluate("P.wer") == 'emma' and (await alles(pg))['pianova.leni'] == n['pianova.leni'], 'Sitzungsspeicher gesperrt: Wechsel von Leni zu Emma')
    await pg.evaluate("(() => { const e = Date.now; Date.now = () => e() + 11 * 60000; document.dispatchEvent(new Event('visibilitychange')); })()")
    await pg.wait_for_url('**/wer.html')
    ok(True, 'Sitzungsspeicher gesperrt: nach 11 Minuten fragt die App')
    q = await fenster(c)
    await q.goto(BASE + 'pianova/')
    await q.wait_for_url('**/wer.html')
    ok(True, 'Sitzungsspeicher gesperrt: ein neues Fenster fragt')
    await c.close()


PUNKT = {'h': '#song-ode1', 't': 'Ode', 'wo': 'ab Takt 3', 'd': {'gi': 4, 'ok': 3, 'bpm': 60, 'loop': False}, 'at': 5}


def person(n, kids):
    s = {'names': 'int' if kids else 'de', 'vorlesen': False, 'licht': False, 'metro': False, 'bandVol': .5, 'plan': 30, 'punkt': {**PUNKT, 'wo': f'ab Takt {n}'}, 'days': {f'2026-12-1{n}': 100 * n}, 'lessons': {f'l{n}': f'2026-12-1{n}'}}
    if kids:
        s['kid'] = {'stars': {f's{n}': 3}, 'games': {}, 'offen': True}
    return s


async def sicherung(b):
    quelle = {k: person(i + 1, i > 1) for i, k in enumerate(STAND.values())}
    quelle['riff.practice'] = {'2026-12-11': 900}
    quelle['riff.punkt'] = {'id': 'sdiabr', 'bar': 17, 'loop': True, 'from': 17, 'to': 20, 'at': 9}
    c, pg = await geraet(b, quelle)
    heute = await pg.evaluate("(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })()")
    await setze(pg, {'riff.bootcamp': {'phase': 1, 'part': 0, 'bars': {}, 'goals': {}, 'days': {heute: ['p1', 'warm']}}})
    datei = await pg.evaluate(SAMMELN)
    await c.close()
    felder = ('names', 'vorlesen', 'licht', 'metro', 'bandVol', 'plan', 'punkt')

    c, pg = await geraet(b)
    await pg.evaluate(EINSPIELEN, datei)
    for i, (wer, k) in enumerate(STAND.items()):
        s = await lies(pg, k)
        ok(all(s.get(f) == quelle[k][f] for f in felder) and (i < 2 or s['kid']['offen'] is True), f'Leeres Gerät: {wer.capitalize()} bekommt Einstellungen und angefangene Übung zurück', s)
    ok(await lies(pg, 'riff.punkt') == quelle['riff.punkt'], 'Leeres Gerät: angefangene Stelle im Gitarren-Studio', await lies(pg, 'riff.punkt'))
    ok((await lies(pg, 'riff.bootcamp'))['days'] == {heute: ['p1', 'warm']}, 'Leeres Gerät: heutige Häkchen im Gitarrenplan')
    await waehle(pg, 'leni')
    ok(await pg.evaluate("P.wer === 'leni' && P.s.vorlesen === false && P.s.kid.offen === true"), 'Leni startet mit den Einstellungen aus der Datei')
    await c.close()

    # Gerät mit eigenem Stand: Einstellungen bleiben, Fortschritt kommt dazu
    mein = {k: {'names': 'de', 'vorlesen': True, 'licht': True, 'bandVol': 1, 'plan': 20, 'punkt': None, 'days': {'2026-12-20': 50}, 'lessons': {}, 'kid': {'stars': {'eigen': 1}, 'games': {}, 'offen': False}} for k in STAND.values()}
    c, pg = await geraet(b, {**mein, 'riff.practice': {'2026-12-20': 60}, 'riff.bootcamp': {'phase': 1, 'days': {heute: ['p2']}}})
    await pg.evaluate(EINSPIELEN, datei)
    st = {k: await lies(pg, k) for k in STAND.values()}
    ok(all(s[f] == mein[k][f] for k, s in st.items() for f in ('names', 'vorlesen', 'licht', 'bandVol', 'plan', 'punkt')) and not st['pianova.leni']['kid']['offen'] and not st['pianova.kids']['kid']['offen'], 'Gerät mit Stand: eigene Einstellungen bleiben', st)
    ok(all(f'l{i + 1}' in s['lessons'] and len(s['days']) == 2 for i, s in enumerate(st.values())) and await lies(pg, 'riff.punkt') is None, 'Gerät mit Stand: Fortschritt kommt dazu')
    ok(set((await lies(pg, 'riff.bootcamp'))['days'][heute]) == {'p1', 'p2', 'warm'}, 'Häkchen vom selben Tag kommen zusammen')
    d = json.loads(datei)
    d['ls']['riff.bootcamp']['days'] = {'2026-01-01': ['p4']}
    vor = (await lies(pg, 'riff.bootcamp'))['days']
    await pg.evaluate(EINSPIELEN, json.dumps(d))
    ok((await lies(pg, 'riff.bootcamp'))['days'] == vor, 'Häkchen von einem anderen Tag ändern nichts')
    await c.close()

    # Unsinn in der Datei kommt nicht durch
    d['ls']['pianova.leni'].update({'names': '<b>', 'vorlesen': 'x', 'plan': 1e9, 'punkt': {'h': 'javascript:alert(1)', 't': 'x', 'wo': 'y'}})
    c, pg = await geraet(b)
    await pg.evaluate(EINSPIELEN, json.dumps(d))
    s = await lies(pg, 'pianova.leni')
    ok('names' not in s and 'vorlesen' not in s and s['plan'] <= 120 and not s.get('punkt'), 'Ungültige Einstellungen aus der Datei werden verworfen', s)
    await c.close()

    # Echter Weg: Leni öffnet die App auf einem neuen Gerät (Stand mit Vorgaben entsteht), Emma spielt nebenan
    c, em = await geraet(b)
    await waehle(em, 'emma')
    await em.evaluate("P.s.kid.stars.vorher = 2; P.save()")
    le = await fenster(c)
    await waehle(le, 'leni')
    await le.evaluate('P.save()')
    await le.goto(BASE + 'pianova/#eltern')
    await le.wait_for_timeout(500)
    await le.set_input_files('.sich input[type=file]', files=[{'name': 's.json', 'mimeType': 'application/json', 'buffer': datei.encode()}])
    await le.wait_for_timeout(2200)
    await em.evaluate("P.s.kid.stars.nachher = 1; P.save()")
    e, s = await lies(em, 'pianova.kids'), await lies(em, 'pianova.leni')
    ok(e['kid']['stars'] == {'vorher': 2, 'nachher': 1, 's3': 3} and s['kid']['stars'] == {'s4': 3}, 'Einspielen bei Leni, während Emma spielt: nichts verloren, nichts vermischt', (e, s))
    ok(s['vorlesen'] is False and s['kid']['offen'] is True and e['vorlesen'] is True, 'Lenis Einstellungen kommen an, Emmas bleiben', (s, e['vorlesen']))
    await c.close()


async def schutz(b):
    c, pg = await geraet(b, {'riff.mess': {'bend': {'2026-12-20': [10, 2, 1]}, 'ex': {}}})
    await pg.evaluate("SCHUTZ.kopie('Test')")
    gut = (await alles(pg))['riff.mess']
    await pg.evaluate("localStorage.setItem('riff.mess', '{kaputt')")
    await pg.reload()
    await pg.wait_for_selector('#schutz button')
    ok('Messwerte' in await pg.inner_text('#schutz'), 'Beschädigte Messwerte werden gemeldet')
    await pg.click('#schutz button')
    await pg.wait_for_timeout(1500)
    ok((await alles(pg)).get('riff.mess') == gut, 'Messwerte kommen aus der Schutzkopie zurück')
    await c.close()


async def dauerhaft(b):
    for wer in STAND:
        c, pg = await geraet(b, skript="if (navigator.storage) { navigator.storage.persisted = async () => false; navigator.storage.persist = async () => { window.__bitte = (window.__bitte || 0) + 1; return true; }; }")
        await waehle(pg, wer)
        ok(await pg.evaluate('window.__bitte') == 1, f'{wer.capitalize()}: Browser wird gebeten, die Stände zu behalten')
        await c.close()


async def liste(b):
    """Jedes Profil aus js/wer.js muss in Sicherung, Abgleich und Schutz eingetragen sein"""
    c, pg = await geraet(b)
    r = await pg.evaluate("""async () => { const s = await import('./js/sicherung.js'), a = await import('./js/abgleich.js'), t = await (await fetch('js/schutz.js')).text(), aus = {};
      for (const [id, p] of Object.entries(WER.LEUTE)) { const k = p.stand, kid = p.kids ? { kid: { stars: { a: 3 } } } : {}, voll = JSON.stringify({ lessons: { a: '2026-12-20' }, ...kid }), x = s.einstellungen(s.MERGE[k] ? s.MERGE[k](null, JSON.parse(voll)) : {}, {});
        aus[id] = { sicherung: !!s.MERGE[k] && !!x.lessons.a && s.PROFILE.includes(k), abgleich: a.KEYBOARD.includes(k) && a.PERSON(k) === id, schutz: SCHUTZ.fehlt({ [k]: voll }, {}).includes(k), sterne: !p.kids || SCHUTZ.fehlt({ [k]: JSON.stringify(kid) }, {}).includes(k), name: t.includes(`'${k}': '`) }; }
      return aus; }""")
    for wer, x in r.items():
        ok(all(x.values()), f'{wer.capitalize()} steht in Sicherung, Abgleich und Schutz', x)
    for wer, p in (await pg.evaluate('Object.fromEntries(Object.entries(WER.LEUTE).map(([i, p]) => [i, p.stand]))')).items():
        await pg.evaluate("(k) => localStorage.setItem(k, '{kaputt')", p)
        await pg.reload()
        ok(await pg.evaluate('SCHUTZ.halt'), f'{wer.capitalize()}: beschädigter Stand hält die App an')
        await pg.evaluate("(k) => { SCHUTZ.zu = false; localStorage.removeItem(k); }", p)
        await pg.reload()
    await c.close()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        for teil in (spur, vier, sitzung, sicherung, schutz, dauerhaft, liste):
            await teil(b)
        await b.close()
    print('\nAlle Profile bleiben auch unter Störungen getrennt.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
