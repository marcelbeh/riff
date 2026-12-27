#!/usr/bin/env python3
"""PLAY 01: Test für Picos Wolkenreich (zweite Karte im Kids-Bereich) und für das Spielen im Takt.

  python3 tools/wolken.py [Basis-URL]      Standard: http://localhost:8123/riff/

Prüft: Abschlusssongs enthalten nur Geübtes, Freischaltung, drei Schritte, dritter Stern erst am nächsten Tag, Überholspur,
alte Karte und Lenis Weg unverändert, Sicherung vollständig, zu spätes Spiel wird erklärt. Echte Hardware ersetzt er nicht.
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
K = BASE + 'pianova/'
FEHLER = []
MIDI = """(() => { const M = { inputs: new Map(), outputs: new Map(), onstatechange: null }, i = { id: 'a', name: 'Digital Keyboard', state: 'connected', onmidimessage: null };
M.inputs.set('a', i); M.outputs.set('a', { send() {} }); const s = (d) => { if (i.onmidimessage) i.onmidimessage({ data: d }); };
window.__n = (m) => s([0x90, m, 80]); window.__f = (m) => s([0x80, m, 0]); navigator.requestMIDIAccess = async () => M;
localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'midi'); navigator.permissions.query = async () => ({ state: 'granted' }); })()"""
INSELN = ['zwei-drei', 'finde-fuenf', 'treppe', 'haenschen1', 'takt1', 'takt2', 'takt3', 'jakob', 'melodie-echo', 'frosch', 'neues-a', 'antwort', 'entchen', 'links', 'akkord1', 'akkord2', 'haenschen2', 'hohe-toene',
          'noten-cde', 'noten-detektiv', 'geburtstag', 'schwarz-finden', 'schwarz-lauf', 'schwarz-lied', 'band-bass', 'band-melodie', 'band-auftritt']


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:600]}'))
    if not bed:
        FEHLER.append(text)


async def auf(b, wer='emma', sterne=None, kid=None, groesse=(1180, 820), seite='#start', thema=None):
    c = await b.new_context(viewport={'width': groesse[0], 'height': groesse[1]}, reduced_motion='reduce')
    await c.add_init_script(MIDI)
    if thema:
        await c.add_init_script(f"localStorage.setItem('play01.thema', '{thema}')")
    pg = await c.new_page()
    pg.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'[data-wer={wer}]')
    await pg.wait_for_function('window.P && P.sprechtexte')
    await pg.evaluate("([s, k]) => { P.s.kid = Object.assign({ stars: s, games: {}, besucht: '2026-01-01' }, k); P.s.vorlesen = false; P.save(); }", [sterne if sterne is not None else {x: 1 for x in INSELN}, kid or {}])
    await zu(pg, seite)
    return pg


async def zu(pg, seite):
    await pg.goto(K + '?x=' + str(id(seite)) + seite)
    await pg.wait_for_function('window.P && P.sprechtexte')
    await pg.wait_for_timeout(500)


# Spielt die laufende Aufgabe. fehl: bei jedem wievielten Ton erst danebengreifen. spaet: Schläge Verspätung im Takt
SPIEL = """async ([fehl, spaet]) => {
  const warte = (ms) => new Promise((r) => setTimeout(r, ms)), los = document.querySelector('[data-i=los],[data-go]'); if (los) { los.click(); await warte(80); }
  const play = document.querySelector('.play'), S = window.__S; let licht = 0, dunkel = 0, bald = 0;
  if (play && !play.hidden) {
    play.click(); const noten = S().noten.map((n) => ({ ...n })), t0 = performance.now(); let i = 0;
    while (!document.querySelector('.kres:not(.kintro)') && performance.now() - t0 < 120000) { const p = S().pos; if (document.querySelector('.kbd .bald')) bald++; if (document.querySelector('.kbd .r:not(.done),.kbd .l:not(.done)')) licht++; while (i < noten.length && p >= noten[i].b + spaet) { const m = fehl && i % fehl === 0 ? noten[i].m + 1 : noten[i].m; __n(m); __f(m); i++; } await warte(12); }
  } else {
    let n = 0, alt = null; const t0 = performance.now();
    while (!document.querySelector('.kres:not(.kintro), .ksterne') && performance.now() - t0 < 200000) {
      const w = P.input.want.slice(), key = w.join() + (S() ? S().gi : ''); if (P.input.deaf === true || !w.length) { await warte(20); continue; }
      if (key !== alt) { if (document.querySelector('.kbd .r, .kbd .l')) licht++; else dunkel++; if (fehl && n % fehl === 0 && S()) { __n(w[0] + 1); __f(w[0] + 1); await warte(10); } n++; }
      alt = key; w.forEach((m) => __n(m)); await warte(46); w.forEach((m) => __f(m)); await warte(6);
    }
  }
  await warte(650); const o = document.querySelector('.over.on') || document.querySelector('.ask'); return { text: o ? o.innerText : '', licht, dunkel, bald, sterne: { ...P.s.kid.stars } };
}"""
MERKER = "(() => { const alt = P.studio; P.studio = (r, s, o) => { const S = alt(r, s, o); window.__S = () => ({ pos: S.st.pos, gi: S.st.gi, noten: s.notes.filter((n) => n.h === S.st.hand || S.st.hand === 'b') }); return S; }; window.__S = () => null; })()"


async def spiel(pg, id, fehl=0, spaet=0.0, klick=None):
    await zu(pg, '#start')
    await pg.evaluate(MERKER)
    await pg.evaluate(f"location.hash = '#k-lied-{id}'")
    await pg.wait_for_timeout(700)
    if klick:
        await pg.click(klick)
        await pg.wait_for_timeout(400)
    return await pg.evaluate(SPIEL, [fehl, spaet])


async def gestern(pg):
    await pg.evaluate("() => { for (const k in P.s.kid.reif || {}) P.s.kid.reif[k] = '2020-01-01'; P.save(); }")


async def inhalt(b):
    pg = await auf(b)
    r = await pg.evaluate("""() => { const an = (x) => { const l = x.folgen || [P.build({ title: '', by: '', lv: '', ch: '', ...x.song }).notes.map((n) => n.m)], t = new Set(), s = new Set(), d = new Set(); l.forEach((a) => a.forEach((m, i) => { t.add(m); if (i) s.add(a[i - 1] + '>' + m); })); if (x.song) P.build({ title: '', by: '', lv: '', ch: '', ...x.song }).notes.forEach((n) => d.add(n.d)); return { t, s, d }; };
      return P.WOLKEN.map((w, i) => P.WOLKENWEG.filter((x) => x.welt === i)).filter((l) => l.length).map((l) => { const L = an(l[3]), U = l.slice(0, 3).map(an), fehlt = (k) => [...L[k]].filter((v) => !U.some((u) => u[k].has(v))); return { n: l.length, art: l.map((x) => x.art).join(), t: fehlt('t'), s: fehlt('s'), d: l[3].takt ? fehlt('d') : [] }; }); }""")
    ok(len(r) >= 2 and all(x['n'] == 4 and x['art'] == 'aufgabe,aufgabe,aufgabe,lied' for x in r), 'Jede fertige Insel hat drei Übungen und einen Abschlusssong', r)
    ok(all(not x['t'] and not x['s'] and not x['d'] for x in r), 'Abschlusssongs: kein Ton, kein Übergang und im Takt kein Notenwert, der nicht geübt wurde', r)


async def tore(b):
    fast = {x: 1 for x in INSELN if x != 'band-auftritt'}
    pg = await auf(b, sterne=fast, seite='#wolken')
    ok('#weltkarte' in pg.url and await pg.locator('.wk-ballon').count() == 1 and await pg.locator('.wk-wahl').count() == 0, 'Vor der letzten Aufgabe: Wolkenreich zu, nur der Ballon ist zu sehen', pg.url)
    await pg.click('.wk-ballon')
    ok('da oben' in await pg.inner_text('.wk-sag'), 'Ballon antippen: Pico macht neugierig')
    await zu(pg, '#k-lied-w-anlauf')
    ok('#start' in pg.url, 'Übung über die Adresse öffnen geht vorher nicht', pg.url)
    r = await spiel(pg, 'band-auftritt', klick=None)
    ok('Abflug!' in r['text'], 'Letzte Aufgabe der Inseln geschafft: Abflug', r['text'])
    await pg.click('[data-x=flug]')
    await pg.wait_for_timeout(700)
    ok('#wolken' in pg.url and await pg.locator('.wk-insel').count() == 6 and 'Fliegerbrille' in await pg.inner_text('.wk-sag'), 'Der Ballon steigt ins Wolkenreich, sechs Inseln')
    ok(await pg.locator('.wk-insel:not(.zu)').count() == 1, 'Nur der Wolkenhafen ist offen')
    await zu(pg, '#wolken')
    ok(await pg.locator('.wk-flug').count() == 0, 'Der Abflug kommt nur einmal')
    await zu(pg, '#weltkarte')
    ok(await pg.locator('.wk-insel.ok').count() == 7 and await pg.locator('.wk-wahl a').count() == 2, 'Alte Karte: alle sieben Haken bleiben, Umschalter ist da')
    await zu(pg, '#sticker')
    ok(await pg.evaluate("[...document.querySelectorAll('.kalbum .ok small')].some((e) => e.textContent === 'Der Schatz: alle Lieder')"), 'Der Schatz-Sticker bleibt')
    pg = await auf(b, 'leni', sterne={}, seite='#weltkarte')
    ok(await pg.locator('.wk-ballon').count() == 0 and 'Wolken' not in await pg.inner_text('main'), 'Leni merkt nichts davon')


async def schritte(b):
    pg = await auf(b, kid={'flug': 1})
    ok('Der Anlauf' in await pg.inner_text('.kgo'), 'Start: die erste Übung ist dran', await pg.inner_text('.kgo'))
    r = await spiel(pg, 'w-anlauf')
    ok(r['sterne'].get('w-anlauf') == 1 and r['dunkel'] == 0 and 'Jetzt üben' in r['text'], 'Schritt 1: mit Licht, ein Stern, weiter mit Üben', r)
    r = await spiel(pg, 'w-anlauf', fehl=2)
    ok(r['sterne'].get('w-anlauf') == 1 and 'Fast!' in r['text'], 'Schritt 2: jeder zweite Ton daneben reicht nicht', r)
    r = await spiel(pg, 'w-anlauf', fehl=2)
    ok('Stelle üben' in r['text'], 'Nach zwei Fehlversuchen: knifflige Stelle üben', r)
    r = await spiel(pg, 'w-anlauf')
    ok(r['sterne'].get('w-anlauf') == 2 and r['licht'] <= 1 and 'Morgen' in r['text'], 'Schritt 2: ohne Licht richtig, zwei Sterne, Rest morgen', r)
    r = await spiel(pg, 'w-anlauf')
    ok(r['sterne'].get('w-anlauf') == 2, 'Am selben Tag gibt es den dritten Stern nicht', r)
    await zu(pg, '#k-welt-wolkenhafen')
    ok(await pg.locator('.wk-missionen a').count() == 3 and await pg.locator('.wk-missionen [data-zu]').count() == 1, 'Drei Übungen offen, der Abschlusssong wartet')
    await pg.click('[data-zu=w-susanna]')
    ok('alle drei Übungen' in await pg.inner_text('.wk-pz'), 'Gesperrter Abschlusssong: Pico erklärt, warum')
    r = await spiel(pg, 'w-huepfer', klick='[data-i=kann]')
    ok(r['sterne'].get('w-huepfer') == 2, 'Überholspur: gleich ohne Licht richtig gibt zwei Sterne', r)
    r = await spiel(pg, 'w-schluss')
    ok(r['sterne'].get('w-schluss') == 1, 'Schlüsse nachspielen: ein Stern', r)
    r = await spiel(pg, 'w-schluss')
    ok(r['sterne'].get('w-schluss') == 2 and 'Nächste Insel' in r['text'], 'Nach Gehör: zwei Sterne, die nächste Insel beginnt schon', r)
    await zu(pg, '#k-welt-trommelwolken')
    ok(await pg.locator('.wk-missionen a').count() == 1, 'Trommelwolken: erst eine Übung offen, solange der Wolkenhafen auf morgen wartet')
    await gestern(pg)
    await zu(pg, '#start')
    ok('Aufwärmen' in await pg.inner_text('.kgo'), 'Am nächsten Tag: zuerst zeigen, was gestern klappte', await pg.inner_text('.kgo'))
    for i in ('w-anlauf', 'w-schluss', 'w-huepfer'):
        r = await spiel(pg, i)
        ok(r['sterne'].get(i) == 3 and r['licht'] <= 1, f'{i}: ohne Licht gezeigt, drei Sterne', r)
    for soll in (1, 2):
        r = await spiel(pg, 'w-susanna')
        ok(r['sterne'].get('w-susanna') == soll, f'Abschlusssong: Stern {soll}', r)
    await zu(pg, '#k-welt-trommelwolken')
    ok(await pg.locator('.wk-missionen a').count() == 2, 'Nach dem Abschlusssong sind dort zwei Übungen offen')
    await gestern(pg)
    r = await spiel(pg, 'w-susanna')
    ok(r['sterne'].get('w-susanna') == 3 and 'Wolkeninsel gehört jetzt dir' in r['text'], 'Abschlusssong gezeigt: Insel geschafft', r)
    stand = await pg.evaluate("async () => { const m = await import('../js/sicherung.js'), a = JSON.parse(JSON.stringify(P.s)), z = m.MERGE['pianova.kids'](a, {}); return [z.kid.flug, z.kid.reif, z.kid.stars['w-susanna'], z.kid.fehl]; }")
    ok(stand[0] == 1 and stand[1] and stand[2] == 3 and stand[3], 'Sicherung behält Abflug, Tage, Sterne und Versuche', stand)


async def offen(b):
    # „Alle Lieder offen“ darf niemanden von den Inseln wegholen
    pg = await auf(b, sterne={}, kid={'offen': 1}, seite='#wolken')
    ok(await pg.locator('.wk-insel').count() > 0 and not await pg.evaluate('P.s.kid.flug'), 'Alle Lieder offen: Wolkenkarte zum Stöbern, kein Abflug')
    await zu(pg, '#start')
    ok('Wolkenreich' not in await pg.inner_text('.kgo') and await pg.locator('.kabflug').count() == 0, 'Alle Lieder offen: der Weg bleibt auf den Inseln')
    r = await spiel(pg, 'treppe')
    ok('Nächste Aufgabe' in r['text'] and 'Abflug' not in r['text'], 'Alle Lieder offen: nach dem Lied kommt die nächste Inselaufgabe', r)


async def takt(b):
    pg = await auf(b, kid={'flug': 1}, sterne={**{x: 1 for x in INSELN}, 'w-anlauf': 3, 'w-schluss': 3, 'w-huepfer': 3, 'w-susanna': 3})
    r = await spiel(pg, 'w-tropfen')
    ok(r['sterne'].get('w-tropfen') == 1 and r['bald'] == 0, 'Takt-Übung, Schritt 1: Ton für Ton', r)
    r = await spiel(pg, 'w-tropfen')
    ok(r['sterne'].get('w-tropfen') == 2 and r['bald'] > 3, 'Schritt 2: langsam im Takt, die nächste Taste kündigt sich an', r)
    await gestern(pg)
    r = await spiel(pg, 'w-tropfen')
    ok(r['sterne'].get('w-tropfen') == 3 and r['licht'] == 0 and r['bald'] == 0, 'Schritt 3: im Takt, ohne Licht', r)
    await pg.evaluate("Object.assign(P.s.kid.stars, { 'w-niesel': 3, 'w-rudern': 3, 'w-michael': 1 }); P.save()")
    r = await spiel(pg, 'w-michael')
    ok(r['sterne'].get('w-michael') == 2, 'Abschlusssong mit Band, Pause in der Mitte', r)
    pg = await auf(b, sterne={x: 1 for x in INSELN if not x.startswith('band')})
    r = await spiel(pg, 'band-bass', spaet=.7)
    ok(not r['sterne'].get('band-bass') and 'ein bisschen spät' in r['text'], 'Band-Bass viel zu spät: kein Stern, aber Pico erklärt es', r)
    r = await spiel(pg, 'band-bass', spaet=.15)
    ok(r['sterne'].get('band-bass', 0) >= 2 and r['bald'] > 3, 'Band-Bass im Takt: Taste kündigt sich an, Sterne', r)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}), args=['--autoplay-policy=no-user-gesture-required'])
        for teil in (inhalt, tore, schritte, takt, offen):
            await teil(b)
        await b.close()
    print('\nDas Wolkenreich arbeitet wie geplant.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
