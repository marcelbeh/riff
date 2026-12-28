#!/usr/bin/env python3
"""PLAY 01: Test für Picos Wolkenreich (zweite Karte im Kids-Bereich) und für das Spielen im Takt.

  python3 tools/wolken.py [Basis-URL]      Standard: http://localhost:8123/riff/

Prüft: Abschlusssongs enthalten nur Geübtes, Freischaltung, drei Schritte, dritter Stern erst am nächsten Tag, Überholspur,
alle sechs Inseln spielbar, eigenes Zwischenspiel, alte Karte und Lenis Weg unverändert, Sicherung vollständig, zu spätes Spiel wird erklärt. Echte Hardware ersetzt er nicht.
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
    # Je Hand: Tasten oder Griffe, ihre Übergänge und Notenwerte. Lesespiele zählen mit ihren Notenpaaren
    # Die Himmelsbühne ist das Konzert: Dort darf auch vorkommen, was auf den Inseln davor geübt wurde
    r = await pg.evaluate("""() => { const an = (x) => { const e = { t: new Set(), s: new Set(), d: new Set() }; if (!x.song) { (x.folgen || []).forEach((a) => a.forEach((m, i) => { e.t.add('r' + m); if (i) e.s.add('r' + a[i - 1] + '>' + m); })); return e; }
      const n = P.build({ title: '', by: '', lv: '', ch: '', ...x.song, notes: undefined }).notes; ['r', 'l'].forEach((h) => { const g = new Map(); n.filter((y) => y.h === h).forEach((y) => { const k = y.b.toFixed(2); g.set(k, [...(g.get(k) || []), y.m]); e.d.add(h + y.d); }); let alt = null; g.forEach((l) => { const k = l.sort((a, b) => a - b).join('+'); e.t.add(h + k); if (alt != null) e.s.add(h + alt + '>' + k); alt = k; }); }); return e; };
      const alle = P.WOLKEN.map((w, i) => P.WOLKENWEG.filter((x) => x.welt === i)), letzte = alle.length - 1; return alle.map((l, i) => { const L = an(l[3]), U = [...(i === letzte ? alle.slice(0, i).flat() : []), ...l.slice(0, 3)].map(an), fehlt = (k) => [...L[k]].filter((v) => !U.some((u) => u[k].has(v))); return { n: l.length, art: l.map((x) => x.art).join(), t: fehlt('t'), s: fehlt('s'), d: l[3].takt ? fehlt('d') : [] }; }); }""")
    ok(len(r) == 6 and all(x['n'] == 4 and x['art'] == 'aufgabe,aufgabe,aufgabe,lied' for x in r), 'Alle sechs Inseln haben drei Übungen und einen Abschlusssong', r)
    ok(all(not x['t'] and not x['s'] and not x['d'] for x in r), 'Abschlusssongs: kein Ton, kein Griff, kein Übergang und im Takt kein Notenwert, der nicht geübt wurde', r)
    r = await pg.evaluate("P.WOLKENWEG.filter((x) => x.song && x.song.griffe).map((x) => P.build({ title: '', by: '', lv: '', ...x.song, notes: undefined })).flatMap((s) => { const g = new Map(); s.notes.filter((n) => n.h === 'l').forEach((n) => g.set(n.b, [...(g.get(n.b) || []), n.m])); return [...g].filter(([b, l]) => { const c = s.chords.filter((x) => x.b <= b + .01).pop(), T = { C: [0, 4, 7], G: [7, 11, 2], F: [5, 9, 0] }[c && c.n]; return !T || l.some((m) => !T.includes(m % 12) || m < 41 || m > 53); }); })")
    ok(not r, 'Alle Griffe links haben die Töne ihres Akkords und liegen unter der Melodie', r)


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
    ok(r['sterne'].get('w-schluss') == 2 and 'Zum Abschlusssong' in r['text'], 'Nach Gehör: zwei Sterne, der Abschlusssong ist dran', r)
    await zu(pg, '#k-welt-wolkenhafen')
    ok(await pg.locator('.wk-missionen a[href="#k-lied-w-susanna"]').count() == 1, 'Zwei Sterne in allen drei Übungen: der Abschlusssong ist offen')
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


GRUND = {x: 1 for x in INSELN}


async def rest(b):
    """Regenbogenbrücke bis Himmelsbühne: jede Aufgabe mit Licht und danach ohne, dazu Noten lesen, Erfinden und das Konzert."""
    pg = await auf(b, kid={'flug': 1, 'hb': 1})
    ids = await pg.evaluate("P.WOLKENWEG.filter((x) => x.welt > 1 && x.typ !== 'erfinden').map((x) => x.id)")
    ok(len(ids) == 15, 'Fünfzehn neue Aufgaben zum Spielen', ids)
    for i in ids:
        await pg.evaluate("(i) => { const l = P.WOLKENWEG, w = l.find((x) => x.id === i).welt; l.forEach((x) => { P.s.kid.stars[x.id] = x.welt < w || (x.welt === w && x.id !== i) ? 3 : 0; }); P.save(); }", i)
        eins, zwei = await spiel(pg, i), await spiel(pg, i)
        im_takt = i in ('w-wechsel', 'w-konzert')
        ok(eins['sterne'].get(i) == 1 and eins['licht'] > 0 and zwei['sterne'].get(i) == 2 and (im_takt or zwei['licht'] == 0), f'{i}: mit Licht entdeckt, dann ohne Licht geübt', [eins, zwei])
    # Falsch gelesen: Hilfe kommt erst nach zwei Fehlern
    await pg.evaluate("P.s.kid.stars['w-sternenlied'] = 1; P.save()")
    await zu(pg, '#k-lied-w-sternenlied')
    await pg.click('[data-i=los]')
    ok(await pg.locator('.withsheet .sheet').is_visible() and await pg.locator('.kbd .r').count() == 0, 'Sternenlied: Noten sichtbar, keine Taste leuchtet')
    for _ in range(2):
        await pg.evaluate("__n(72); __f(72)")
    ok(await pg.locator('.kbd .r').count() == 1, 'Nach zwei falschen Tasten leuchtet die richtige')
    # Falsche Reihenfolge der Hände oder ein fehlender Ton im Griff zählt nicht
    await pg.evaluate("Object.assign(P.s.kid.stars, { 'w-wache': 0, 'w-tor': 3, 'w-tuerme': 3 }); P.save()")
    await zu(pg, '#k-lied-w-wache')
    await pg.click('[data-i=los]')
    ok('links C, rechts E' in await pg.inner_text('.stat'), 'Beide Hände: Pico sagt, was links und was rechts kommt', await pg.inner_text('.stat'))
    vor = await pg.evaluate("(async () => { [43, 48, 64].forEach(__n); await new Promise((r) => setTimeout(r, 120)); const w = P.input.want.slice(); [43, 48, 64].forEach(__f); return w; })()")
    ok(vor == [52], 'Fehlt ein Ton im Griff, wartet die App darauf', vor)


ERFINDEN = """async (n) => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); document.querySelector('[data-e=spiel]').click();
  while (document.querySelector('.stat').textContent !== 'Jetzt du!') await w(20); for (let i = 0; i < n; i++) { const m = [60, 64, 67, 69, 67, 64, 62, 60][i % 8]; __n(m); __f(m); await w(720); }
  while (!document.querySelector('.kerfinden .kpico')) await w(60); return document.querySelector('.ask').innerText; }"""


async def erfinden(b):
    vorher = {**GRUND, **{x: 3 for x in ('w-anlauf', 'w-schluss', 'w-huepfer', 'w-susanna', 'w-tropfen', 'w-niesel', 'w-rudern', 'w-michael', 'w-bogen', 'w-farben', 'w-beide', 'w-saints', 'w-tor', 'w-tuerme', 'w-wache', 'w-mary', 'w-leucht', 'w-sprung', 'w-leiter', 'w-sternenlied', 'w-dritter', 'w-wechsel')}}
    pg = await auf(b, sterne=vorher, kid={'flug': 1, 'hb': 1}, seite='#k-lied-w-solo')
    t = await pg.evaluate(ERFINDEN, 2)
    ok('ein paar Töne mehr' in t and not await pg.evaluate("P.s.kid.stars['w-solo']"), 'Erfinden: Zwei Töne sind noch kein Stück, aber auch kein Fehler', t)
    t = await pg.evaluate(ERFINDEN, 8)
    ok('Das hast du erfunden' in t, 'Nach dem Spielen erklingt das Stück, dann fragt Pico', t)
    await pg.click('[data-e=nehmen]')
    r = await pg.evaluate("[P.s.kid.stars['w-solo'], P.s.kid.solo]")
    ok(r[0] == 1 and len(r[1]) >= 6 and all(0 <= n[1] < 16 and n[1] * 2 % 1 == 0 for n in r[1]), 'Das Stück ist gespeichert, ein Stern', r)
    r = await pg.evaluate("async () => { const m = await import('../js/sicherung.js'), a = JSON.parse(JSON.stringify(P.s)), M = m.MERGE['pianova.kids']; return [M(a, {}).kid.solo, M({ kid: {} }, a).kid.solo, a.kid.solo]; }")
    ok(r[0] == r[2] and r[1] == r[2], 'Sicherung behält das eigene Stück', r)
    r = await pg.evaluate("""async () => { const { mische, auszug } = await import('../js/abgleich.js'), k = 'pianova.kids', st = (n) => { const a = JSON.parse(JSON.stringify(P.s)); a.kid.solo = [[n, 0, 1]]; return auszug(k, a); }, alt = st(60), neu = st(67);
      return [mische(k, alt, alt, neu), mische(k, alt, neu, alt)].map((x) => x.kid.solo[0][0]); }""")
    ok(r == [67, 67], 'Zwei Geräte: Das neu erfundene Stück kommt an, das alte überschreibt es nicht', r)
    await pg.evaluate("Object.assign(P.s.kid.stars, { 'w-solo': 3, 'w-konzert': 1 }); P.save()")
    await zu(pg, '#start')
    await pg.evaluate(MERKER)
    await pg.evaluate("window.__toene = []; const t = P.audio.tone; P.audio.tone = (m, d, v) => { const s = __S && __S(); if (s) __toene.push([m, s.pos]); return t(m, d, v); }; location.hash = '#k-lied-w-konzert'")
    await pg.wait_for_timeout(700)
    r = await pg.evaluate(SPIEL, [0, 0.0])
    solo = await pg.evaluate("[__toene.filter(([, p]) => p >= 62.9 && p < 80).map(([m]) => m), P.s.kid.solo.map((n) => n[0])]")
    ok(r['sterne'].get('w-konzert') == 2 and solo[0] == solo[1], 'Im Konzert erklingt in der Mitte das eigene Zwischenspiel', [r['sterne'].get('w-konzert'), solo])
    await zu(pg, '#k-welt-himmelsbuehne')
    ok(await pg.locator('.kzugabe a').count() == 5, 'Nach dem Konzert: Zugabe mit den fünf anderen Abschlusssongs')


async def song_schwelle(b):
    # Der Default bleibt bei zwei Sternen; Eltern können 1–3 wählen und die Änderung gilt sofort.
    pg = await auf(b, kid={'flug': 1}, seite='#eltern')
    await pg.evaluate("Object.assign(P.s.kid.stars, { 'w-anlauf': 1, 'w-schluss': 1, 'w-huepfer': 1 }); P.save()")
    await zu(pg, '#k-welt-wolkenhafen')
    song = '.wk-missionen a[href="#k-lied-w-susanna"]'
    ok(await pg.locator(song).count() == 0, 'Standard: Abschlusssong bleibt bei einem Stern gesperrt')
    await zu(pg, '#eltern')
    await pg.locator('[data-songsterne="1"]').click()
    ok(await pg.locator('[data-songsterne="1"]').getAttribute('aria-pressed') == 'true', 'Eltern: ein Stern ist ausgewählt')
    await zu(pg, '#k-welt-wolkenhafen')
    ok(await pg.locator(song).count() == 1, 'Ein Stern pro Übung: Abschlusssong geht auf')
    await zu(pg, '#eltern')
    await pg.locator('[data-songsterne="3"]').click()
    await zu(pg, '#k-welt-wolkenhafen')
    ok(await pg.locator(song).count() == 0, 'Drei Sterne pro Übung: Abschlusssong bleibt bis dahin gesperrt')
    await pg.evaluate("Object.assign(P.s.kid.stars, { 'w-anlauf': 2, 'w-schluss': 2, 'w-huepfer': 2 }); P.save()")
    await zu(pg, '#eltern')
    await pg.locator('[data-songsterne="2"]').click()
    await zu(pg, '#k-welt-wolkenhafen')
    ok(await pg.locator(song).count() == 1, 'Zwei Sterne pro Übung: Abschlusssong geht auf')
    r = await pg.evaluate("async () => { const m = await import('../js/sicherung.js'); return [m.MERGE['pianova.kids']({ kid: { wolkenSterne: 3 } }, { kid: { wolkenSterne: 1 } }).kid.wolkenSterne, m.einstellungen({ kid: {} }, { kid: { wolkenSterne: 1 } }).kid.wolkenSterne]; }")
    ok(r == [3, 1], 'Sicherung: lokale Wahl bleibt vorrangig, neue Geräte übernehmen die Backup-Wahl', r)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}), args=['--autoplay-policy=no-user-gesture-required'])
        nur = os.environ.get('NUR', '').split()
        for teil in (inhalt, tore, schritte, takt, offen, rest, erfinden, song_schwelle):
            if not nur or teil.__name__ in nur:
                await teil(b)
        await b.close()
    print('\nDas Wolkenreich arbeitet wie geplant.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
