"""PLAY 01: Picos Sternenreise, die dritte Karte im Kids-Bereich (sterne.js, Regeln in kids.js). Baut auf tools/wolken.py auf.

  python3 tools/sterne.py [http://localhost:8123/riff/]
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wolken as W  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

ok, zu, MERKER = W.ok, W.zu, W.MERKER
WOLKEN = 'w-anlauf w-schluss w-huepfer w-susanna w-tropfen w-niesel w-rudern w-michael w-bogen w-farben w-beide w-saints w-tor w-tuerme w-wache w-mary w-leucht w-sprung w-leiter w-sternenlied w-dritter w-solo w-wechsel w-konzert'.split()
BASIS = {**{x: 1 for x in W.INSELN}, **{x: 2 for x in WOLKEN}}

# Spielt die laufende Aufgabe bis zum Ergebnis: Studio (warten und im Takt) und Runden. fehl: jeder wievielte Schritt daneben. Zählt, ob Tasten leuchten
SPIEL = """async ([fehl, max]) => {
  const w = (ms) => new Promise((r) => setTimeout(r, ms)), S = window.__S, t0 = performance.now(); let licht = 0, dunkel = 0, n = 0, alt = null; const T0 = window.__toene ? window.__toene.length : 0;
  const los = document.querySelector('[data-i=los]') || document.querySelector('[data-go]'); if (los) { los.click(); await w(80); }
  const play = document.querySelector('.play');
  if (play && !play.hidden) {
    play.click(); const noten = S().noten.map((x) => ({ ...x })); let i = 0;
    while (!document.querySelector('.kres:not(.kintro)') && performance.now() - t0 < max) { const p = S().pos; if (document.querySelector('.kbd .r:not(.done),.kbd .l:not(.done)')) licht++; while (i < noten.length && p >= noten[i].b) { const m = fehl && i % fehl === 0 ? noten[i].m + 1 : noten[i].m; __n(m); __f(m); i++; } await w(12); }
  } else while (!document.querySelector('.kres:not(.kintro), .ask h2') && performance.now() - t0 < max) {
    const r = document.querySelector('.klage'); if (r && !P.input.deaf && window.__antwort) { const b = [...r.querySelectorAll('button')], k = window.__antwort(); const z = b.find((x) => x.dataset.w === k); if (z && !z.classList.contains('gut')) { z.click(); } await w(60); continue; }
    const want = P.input.want.slice(), key = want.join() + (S && S() ? S().gi : n); if (P.input.deaf === true || !want.length) { await w(20); continue; }
    if (key !== alt) { if (document.querySelector('.kbd .r, .kbd .l')) licht++; else dunkel++; if (fehl && n % fehl === 0) { __n(want[0] + 1); __f(want[0] + 1); await w(12); } n++; }
    alt = key; want.forEach((m) => __n(m)); await w(46); want.forEach((m) => __f(m)); await w(10);
  }
  await w(650); const o = document.querySelector('.over.on') || document.querySelector('.ask'); return { text: o ? o.innerText : '', licht, dunkel, n, sterne: { ...P.s.kid.stars } }; }"""
# Bei „Marsch oder Walzer?“ kennt der Test die Antwort aus den Aufgaben: Er zählt die Runden im Kopf der Übung mit
ANTWORT = """(id) => { const x = P.STERNENWEG.find((y) => y.id === id); window.__antwort = () => { const m = (document.querySelector('.cnt').textContent.match(/Runde (\\d+)/) || [])[1]; return m ? x.runden(1)[m - 1].ok : null; }; }"""


async def auf(b, sterne=None, kid=None, **o):
    return await W.auf(b, sterne={**BASIS, **(sterne or {})}, kid={'flug': 1, 'hb': 1, 'rakete': 1, **(kid or {})}, **o)


async def hin(pg, id):
    """Aufgabe öffnen, einen Funkspruch davor überspringen, Akkorde und Auftritt bestätigen."""
    await zu(pg, '#start')
    await pg.evaluate(MERKER)
    await pg.evaluate(ANTWORT, id)
    await pg.evaluate(f"location.hash = '#k-lied-{id}'")
    await pg.wait_for_timeout(600)
    for q in ('[data-weg]', '.kvorher [data-los]'):
        if await pg.locator(q).count():
            await pg.click(q)
            await pg.wait_for_timeout(400)


async def spiel(pg, id, fehl=0, dauer=200000):
    await hin(pg, id)
    return await pg.evaluate(SPIEL, [fehl, dauer])


async def inhalt(b):
    pg = await auf(b)
    r = await pg.evaluate("""() => { const bau = (s) => P.build({ title: '', by: '', lv: '', ch: '', ...s, notes: undefined }), tk = (l) => [...l].sort((a, b) => a - b).join('+');
      const an = (x) => { const e = { t: new Set(), s: new Set(), d: new Set() }, folge = (h, l) => l.forEach((m, i) => { e.t.add(h + tk(m)); if (i && (h === 'l' || Math.abs(m[0] - l[i - 1][0]) > 2)) e.s.add(h + tk(l[i - 1]) + '>' + tk(m)); });
        if (x.runden) { [1, 2, 3].flatMap((n) => x.runden(n)).filter((r) => r.seq).forEach((r) => folge(r.akk ? 'l' : 'r', r.seq)); return e; } (x.folgen || []).forEach((l) => folge('r', l.map((m) => [m]))); if (!x.song) return e;
        const n = bau(x.song).notes; ['r', 'l'].forEach((h) => { const g = new Map(); n.filter((y) => y.h === h).forEach((y) => { const k = y.b.toFixed(2); g.set(k, [...(g.get(k) || []), y.m]); e.d.add(h + y.d); }); folge(h, [...g.values()]); }); return e; };
      const W = P.WOLKENWEG.map(an), weg = P.STERNENWEG.filter((x) => !x.zugabe); return P.STERNE.map((w, i) => { const l = weg.filter((x) => x.welt === i), L = l.find((x) => x.art === 'lied'), U = [...W, ...weg.filter((x) => x.welt < i || (x.welt === i && x !== L)).map(an)], e = an(L), f = (k) => [...e[k]].filter((v) => !U.some((u) => u[k].has(v)));
        return { id: w.id, n: l.length, art: l.map((x) => x.art).join(), t: f('t'), s: f('s'), d: f('d') }; }); }""")
    ok(len(r) == 6 and all(x['n'] == 4 and x['art'] == 'aufgabe,aufgabe,aufgabe,lied' for x in r), 'Sechs Planeten, je drei Übungen und ein Abschlusssong', r)
    ok(all(not x['t'] and not x['s'] and not x['d'] for x in r), 'Abschlusssongs: kein Ton, kein Griff, kein Sprung und kein Notenwert, der nicht vorher geübt wurde', [x for x in r if x['t'] or x['s'] or x['d']])
    r = await pg.evaluate("""() => P.STERNENWEG.filter((x) => x.song).flatMap((x) => { const s = P.build({ title: '', by: '', lv: '', ch: '', ...x.song, notes: undefined }), f = [], ende = (h) => Math.max(0, ...s.notes.filter((n) => n.h === h).map((n) => n.b + n.d)), ch = (x.song.ch || '').split(/\\s+/).filter(Boolean).reduce((n, t) => n + +(t.split(':')[1] || 1), 0);
      if (Math.abs((s.end - s.pick) % s.beats) > .01) f.push('ungerade Takte ' + s.end); if (ch && Math.abs(ch - s.end) > .01) f.push(`Akkorde ${ch} statt ${s.end}`);
      const T = { C: [0, 4, 7], G: [7, 11, 2], F: [5, 9, 0], Am: [9, 0, 4], D: [2, 6, 9], Dm: [2, 5, 9] }; if (x.song.griffe) s.notes.filter((n) => n.h === 'l').forEach((n) => { const c = s.chords.filter((c) => c.b <= n.b + .01).pop(); if (!c || !T[c.n] || !T[c.n].includes(n.m % 12) || n.m < 41 || n.m > 53) f.push(`links ${n.m} bei ${n.b} zu ${c && c.n}`); });
      if (s.notes.some((n) => n.h === 'r' && (n.m < 55 || n.m > 81))) f.push('rechts zu weit'); return f.slice(0, 3).map((t) => x.id + ': ' + t); })""")
    ok(not r, 'Volle Takte, Akkorde passen zu Griffen und Länge, rechte Hand über der linken', r)
    r = await pg.evaluate("P.sprechtexte().filter((s) => /st_|undefined|\\{/.test(s))")
    ok(not r, 'Picos Sätze sind vollständig', r)
    await pg.context.close()


async def tore(b):
    pg = await W.auf(b, sterne={**BASIS, 'w-konzert': 1}, kid={'flug': 1, 'hb': 1}, seite='#sterne')
    ok('#weltkarte' in pg.url and await pg.locator('.wk-wahl a').count() == 2, 'Ohne Konzert auf der Himmelsbühne bleibt die Rakete am Boden', pg.url)
    await zu(pg, '#k-lied-s-umzug')
    ok('#start' in pg.url, 'Auch über die Adresse geht vorher nichts auf', pg.url)
    await zu(pg, '#k-welt-sternwarte')
    ok('Fernrohr' in await pg.inner_text('main'), 'In der Sternwarte sieht man die Planeten schon durchs Fernrohr')
    await pg.evaluate("P.s.kid.stars['w-konzert'] = 2; P.save()")
    await zu(pg, '#start')
    ok('Rakete' in await pg.inner_text('.kabflug'), 'Nach dem Konzert lädt Pico in die Rakete ein')
    await pg.click('.kabflug')
    await pg.wait_for_timeout(700)
    ok('#sterne' in pg.url and await pg.locator('.wk-insel').count() == 6 and 'Kapitänin' in await pg.inner_text('.wk-sag') and await pg.locator('.wk-wahl a').count() == 3, 'Start: sechs Planeten, drei Karten zur Wahl')
    ok(await pg.locator('.wk-insel:not(.zu)').count() == 1, 'Nur die Mondtreppe ist offen')
    await zu(pg, '#start')
    ok(await pg.locator('.kabflug').count() == 0 and 'Umziehen' in await pg.inner_text('.kgo') or 'Zum Aufwärmen' in await pg.inner_text('.kgo'), 'Danach geht der Weg auf den Planeten weiter', await pg.inner_text('.kgo'))
    await zu(pg, '#k-welt-mondtreppe')
    ok(await pg.locator('.wk-missionen a').count() == 1 or await pg.locator('.wk-missionen a').count() == 2, 'Zwei Übungen offen, der Rest wartet', await pg.locator('.wk-missionen a').count())
    ok(await pg.locator('.kzugabe .zu').count() == 2 and 'Deine Hände' in await pg.inner_text('main'), 'Zugaben warten, Pico sagt, worauf die Hände achten')
    await pg.context.close()
    pg = await W.auf(b, 'leni', sterne={}, seite='#sterne')
    ok('#weltkarte' in pg.url and 'Sterne' not in await pg.inner_text('.wkarte h1'), 'Leni merkt nichts davon')
    await pg.context.close()


async def methode(b):
    pg = await auf(b)
    # Funkspruch: gut gespielt, dann schlecht gespielt mit Rückflug
    await zu(pg, '#start')
    await pg.evaluate(MERKER)
    await pg.evaluate("location.hash = '#k-lied-s-umzug'")
    await pg.wait_for_timeout(600)
    ok('Funkspruch' in await pg.inner_text('.shead'), 'Vor der ersten Übung kommt ein Funkspruch')
    r = await pg.evaluate(SPIEL, [1, 60000])
    ok('Rückflug' in r['text'] and 'Himmelsleiter' in r['text'], 'Klappt er nicht, bietet Pico die alte Aufgabe an', r['text'])
    await pg.click('.ask [data-los]')
    await pg.wait_for_timeout(500)
    ok('Neu:' in await pg.inner_text('.over'), 'Weiterfliegen geht trotzdem')
    await pg.click('[data-i=los]')
    ok(await pg.locator('.kbd .r').count() == 0 and await pg.locator('.tippb').is_visible(), 'Erarbeiten: dunkle Tasten, der Tipp-Knopf ist da')
    await pg.click('.tippb')
    ok(await pg.locator('.kbd .r').count() == 1, 'Tipp: Die nächste Taste leuchtet')
    r = await pg.evaluate(SPIEL, [4, 60000])
    ok(r['sterne'].get('s-umzug') == 1 and 'Kniffelstelle wählen' in r['text'], 'Erster Stern, danach fragt Pico nach der Kniffelstelle', r['text'])
    await pg.click('[data-x=kniffel]')
    n = await pg.locator('[data-s]').count()
    ok(n >= 4, 'Die Stellen stehen zur Wahl', n)
    await pg.click('[data-s="1"]')
    ok(await pg.locator('[data-u]').count() >= 1, 'Pico sagt, was er gehört hat')
    await pg.click('[data-u=""]')
    await pg.wait_for_timeout(500)
    r = await pg.evaluate(SPIEL, [0, 60000])
    ok('Stelle geübt' in r['text'] and r['n'] < 24, 'Nur diese Stelle wird geübt', r)
    r = await spiel(pg, 's-umzug', fehl=2)
    ok(r['sterne'].get('s-umzug') == 1 and 'Kniffelstelle' in r['text'], 'Zweiter Stern nur, wenn es klappt', r['text'])
    r = await spiel(pg, 's-umzug')
    ok(r['sterne'].get('s-umzug') == 2 and r['licht'] == 0 and 'Morgen' in r['text'], 'Ohne Tipp gekonnt: zwei Sterne, vorspielen morgen', r)
    await W.gestern(pg)
    await zu(pg, '#start')
    await pg.evaluate(MERKER)
    await pg.evaluate("location.hash = '#k-lied-s-umzug'")
    await pg.wait_for_timeout(500)
    ok(await pg.locator('[data-bpm]').count() == 3 and await pg.locator('[data-idee]').count() == 0, 'Vorspielen: Das Kind wählt sein Tempo')
    await pg.click('[data-bpm="65"]')
    await pg.click('.kvorher [data-los]')
    await pg.wait_for_timeout(400)
    ok('65' in await pg.inner_text('.tempo b') and await pg.locator('.tippb').is_hidden(), 'Das gewählte Tempo gilt, im Takt gibt es keinen Tipp')
    r = await pg.evaluate(SPIEL, [0, 120000])
    ok(r['sterne'].get('s-umzug') == 3, 'Im Takt vorgespielt: drei Sterne', r)
    # Beide Hände: Die Kniffelstelle geht auch mit einer Hand
    await pg.evaluate("Object.assign(P.s.kid.stars, { 's-mondgriffe': 2, 's-mitte': 0 }); P.save()")
    r = await spiel(pg, 's-mitte', fehl=3)
    await pg.click('[data-x=kniffel]')
    await pg.click('[data-s="3"]')
    await pg.click('[data-u=l]')
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("P.input.want")
    ok(r and max(r) < 57, 'Kniffelstelle nur mit der linken Hand', r)
    await pg.context.close()


async def alle(b):
    pg = await auf(b)
    ids = await pg.evaluate("P.STERNENWEG.filter((x) => !x.zugabe && x.typ !== 'erfinden').map((x) => [x.id, !!x.typ, x.art === 'lied'])")
    ok(len(ids) == 23, 'Dreiundzwanzig Aufgaben zum Durchspielen, dazu eine zum Erfinden', len(ids))
    for i, rund, lied in ids:
        await pg.evaluate("(i) => { const l = P.STERNENWEG, w = l.find((x) => x.id === i).welt; l.forEach((x) => { P.s.kid.stars[x.id] = x.zugabe ? 0 : x.welt < w || (x.welt === w && x.id !== i) ? 3 : 0; }); P.save(); }", i)
        eins, zwei = await spiel(pg, i), await spiel(pg, i)
        ok(eins['sterne'].get(i) == 1 and zwei['sterne'].get(i) == 2 and zwei['licht'] == 0, f'{i}: erarbeitet, dann ohne Tipp gekonnt', [eins, zwei])
        if rund or i in ('s-donau', 's-lichter'):
            await W.gestern(pg)
            if i == 's-donau':
                await zu(pg, '#start')
                await pg.evaluate("window.__toene = []; const t = P.audio.tone; P.audio.tone = (m, ...a) => { __toene.push(m); return t(m, ...a); }")
            r = await spiel(pg, i)
            ok(r['sterne'].get(i) == 3, f'{i}: vorgespielt, drei Sterne', r)
    # Liedblatt: Noten und Akkordzeichen, keine fallenden Töne, links kein eigenes Notensystem
    await hin(pg, 's-lichter')
    ok(await pg.locator('.withsheet .sheet').is_visible(), 'Lichter der Stadt: Das Liedblatt ist zu sehen')
    # Zugaben: frei, wenn die drei Übungen sitzen, und sie halten nichts auf
    await pg.evaluate("P.STERNENWEG.forEach((x) => { P.s.kid.stars[x.id] = x.zugabe ? 0 : 3; }); P.save()")
    for i in await pg.evaluate("P.STERNENWEG.filter((x) => x.zugabe).map((x) => x.id)"):
        r = await spiel(pg, i)
        ok(r['sterne'].get(i) == 1, f'{i}: Zugabe spielbar', r)
    await pg.context.close()


MELODIE = """async (l) => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); document.querySelector('[data-e=spiel]').click(); while (document.querySelector('.stat').textContent !== 'Jetzt du!') await w(20);
  const hell = document.querySelectorAll('.kbd .r').length; for (const m of l) { __n(m); __f(m); await w(900); } while (!document.querySelector('.kerfinden .kpico')) await w(60); return hell; }"""


async def song(b):
    fertig = {x: 3 for x in 's-umzug s-mondgriffe s-mitte s-largo s-dreier s-walzerlinks s-walzerbeide s-donau s-dunkel s-schattengriffe s-fuenf s-schwan s-schief s-dgriff s-spruenge s-hbg s-blatt s-zeichen s-zeile s-lichter'.split()}
    pg = await auf(b, sterne=fertig)
    await zu(pg, '#start')
    await pg.evaluate(MERKER)
    await pg.evaluate("location.hash = '#k-lied-s-kette'")
    await pg.wait_for_timeout(500)
    ok('Funkspruch' in await pg.inner_text('.shead'), 'Galaxiebühne: Funkspruch mit Frage und Antwort')
    r = await pg.evaluate(SPIEL, [0, 60000])
    await pg.click('.ask [data-los]')
    await pg.wait_for_timeout(400)
    ok(await pg.locator('.kkette').count() == 2, 'Akkorde für Teil A und Teil B aussuchen')
    await pg.click('[data-teil=a] [data-a=F]')
    await pg.click('[data-teil=b] [data-a=Am]')
    await pg.click('.kvorher [data-los]')
    await pg.wait_for_timeout(500)
    r = await pg.evaluate("[P.s.kid.song, __S().noten.map((n) => n.m).slice(0, 3)]")
    ok(r[0]['a'] == 'F' and r[0]['b'] == 'Am' and r[1] == [45, 48, 53], 'Die gewählten Akkorde werden gespielt', r)
    await pg.evaluate("Object.assign(P.s.kid.stars, { 's-kette': 2 }); P.save()")
    await hin(pg, 's-melodie')
    hell = await pg.evaluate(MELODIE, [65, 69, 72, 67, 64, 60, 62, 64, 69, 72, 71, 67, 62, 67])
    ok(hell >= 3, 'Töne, die zum Akkord passen, leuchten beim Erfinden', hell)
    await pg.click('[data-e=nehmen]')
    r = await pg.evaluate("[P.s.kid.stars['s-melodie'], P.s.kid.song]")
    ok(r[0] == 1 and r[1]['a'] == 'F' and len(r[1]['m']) >= 10, 'Die Melodie ist im Song gespeichert', r)
    await pg.evaluate("Object.assign(P.s.kid.stars, { 's-kette': 3, 's-melodie': 3, 's-bauplan': 3 }); P.save()")
    await hin(pg, 's-eigen')
    r = await pg.evaluate("(() => { const n = __S().noten, r = n.filter((x) => x.h === 'r'), t = (a) => r.filter((x) => x.b >= a * 8 && x.b < a * 8 + 8).map((x) => [x.m, x.b - a * 8].join()).join(' '); return { aab: t(0) === t(1) && t(1) === t(3) && t(2) !== t(0), ende: Math.max(...n.map((x) => x.b + x.d)), links: n.filter((x) => x.h === 'l').length }; })()")
    ok(r['aab'] and r['ende'] <= 32 and r['links'] == 24, 'Mein Song: Bauplan A A B A, acht Takte, links ein Akkord je Takt', r)
    r = await pg.evaluate("""async () => { const m = await import('../js/sicherung.js'), { mische, auszug } = await import('../js/abgleich.js'), k = 'pianova.kids', M = m.MERGE[k]; P.s.kid.mappe = ['s-largo', 'saints']; P.save(); const a = JSON.parse(JSON.stringify(P.s)), aus = M({ kid: {} }, a).kid, st = (x) => { const c = JSON.parse(JSON.stringify(P.s)); c.kid.song.a = x; return auszug(k, c); };
      return [JSON.stringify(aus.song) === JSON.stringify(a.kid.song), aus.mappe.join(), aus.rakete, mische(k, st('C'), st('C'), st('G')).kid.song.a, mische(k, st('C'), st('G'), st('C')).kid.song.a]; }""")
    ok(r == [True, 's-largo,saints', 1, 'G', 'G'], 'Sicherung und Abgleich behalten Song und Konzertmappe, die neue Fassung gewinnt', r)
    await pg.evaluate("P.s.kid.mappe = []; P.s.kid.stars['s-eigen'] = 2; P.save()")
    await zu(pg, '#sterne')
    await pg.click('.kmappe [data-m="0"]')
    await pg.click('.kmappe-wahl [data-l=s-donau]')
    await pg.wait_for_timeout(200)
    ok(await pg.evaluate("P.s.kid.mappe.join()") == 's-donau' and 'Donau' in await pg.inner_text('.kmappe'), 'Konzertmappe: Lied hineingelegt')
    await zu(pg, '#k-welt-galaxiebuehne')
    ok(await pg.locator('.kkonzert a').count() == 5, 'Nach dem eigenen Song: zwei Lieder der Reise fürs Konzert aussuchen')
    await pg.context.close()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
        nur = os.environ.get('NUR', '').split()
        for teil in (inhalt, tore, methode, song, alle):
            if not nur or teil.__name__ in nur:
                await teil(b)
        await b.close()
    print('\nDie Sternenreise arbeitet wie geplant.' if not W.FEHLER else f'\n{len(W.FEHLER)} Fehler')
    sys.exit(1 if W.FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
