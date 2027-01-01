#!/usr/bin/env python3
"""PLAY 01: Test für „Spielen wie am Keyboard“: links Akkordgriffe, rechts Melodie.

  python3 tools/griffe.py [Basis-URL]      Standard: http://localhost:8123/riff/

Prüft jeden Griff und jedes Lied: richtige Akkordtöne, Lage unter dem Split-Punkt des EZ-310, spielbare Finger, kurze Wege,
kein Zusammenstoß mit der rechten Hand, je Takt mindestens ein Griff. Dazu Schalter, Lernstand und Fortsetzen.
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
K = BASE + 'pianova/'
FEHLER = []


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{str(mehr)[:600]}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


GRIFFE = """() => { const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, out = [];
  for (const n of Object.keys(P.GRIFFE_L)) { const q = /^([A-G])([#b]?)(m)?(7)?$/.exec(n), r = (S[q[1]] + (q[2] === '#' ? 1 : q[2] === 'b' ? 11 : 0)) % 12, soll = [0, q[3] ? 3 : 4, 7, ...(q[4] ? [10] : [])].map((x) => (x + r) % 12).sort((a, b) => a - b).join();
    const t = P.griffToene(n), m = t.map((x) => x.m), f = t.map((x) => x.f), ist = [...new Set(m.map((x) => x % 12))].sort((a, b) => a - b).join();
    if (ist !== soll) out.push(n + ': Töne ' + ist + ' statt ' + soll); if (Math.min(...m) < 41 || Math.max(...m) > 53) out.push(n + ': Lage'); if (Math.max(...m) - Math.min(...m) > 10) out.push(n + ': zu weit');
    if (f.some((x, i) => i && x >= f[i - 1]) || f[0] !== 5 || f[f.length - 1] !== 1) out.push(n + ': Finger ' + f); if (!P.isWhite(m[m.length - 1]) && !['B7'].includes(n)) out.push(n + ': Daumen auf schwarzer Taste'); }
  return out; }"""

# Genaue Griffe mit Farbtönen: verlangte Töne als Abstand zum Grundton (m11 ohne None)
GENAU = """() => { const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, A = { '': [0, 4, 7], m: [0, 3, 7], m7: [0, 3, 7, 10], add11: [0, 4, 5, 7], m11: [0, 3, 5, 7, 10] }, out = [];
  for (const n of Object.keys(P.GRIFFE_GENAU)) { const q = /^([A-G])(#?)(.*)$/.exec(n), r = S[q[1]] + (q[2] ? 1 : 0), soll = A[q[3]].map((x) => (x + r) % 12).sort((a, b) => a - b).join(), t = P.griffToene(n), m = t.map((x) => x.m), f = t.map((x) => x.f);
    if ([...new Set(m.map((x) => x % 12))].sort((a, b) => a - b).join() !== soll) out.push(n + ': Töne'); if (Math.min(...m) < 42 || Math.max(...m) > 53 || m.length > 5) out.push(n + ': Lage'); if (f.some((x, i) => i && x >= f[i - 1]) || f[0] !== 5 || f[f.length - 1] !== 1) out.push(n + ': Finger ' + f); }
  return out; }"""

LIEDER = """() => { const out = [], n = { melodie: 0, begleitung: 0, '': 0 };
  for (const s of P.SONGS) { const w = P.spielart(s); n[w]++; if (!w) continue; const g = P.fassung(s, 'griffe'), l = g.notes.filter((x) => x.h === 'l'), r = g.notes.filter((x) => x.h === 'r');
    if (g.id !== s.id || g.end !== s.end) out.push(s.id + ': Kopf'); if ((w === 'melodie') !== r.length > 0) out.push(s.id + ': rechte Hand');
    if (w === 'melodie' && r.length !== s.notes.filter((x) => x.h === 'r').length) out.push(s.id + ': Melodie verändert');
    const nT = Math.round((s.end - s.pick) / s.beats); for (let t = 0; t < nT; t++) { const b = s.pick + t * s.beats; if (b < s.end - .01 && !l.some((x) => Math.abs(x.b - b) < .01)) out.push(s.id + ': Takt ' + (t + 1) + ' ohne Griff auf der Eins'); }
    for (const x of l) { if (x.b + x.d > s.end + .01) out.push(s.id + ': Griff zu lang'); if (r.some((y) => y.m <= x.m && y.b < x.b + x.d - .01 && y.b + y.d > x.b + .01)) { out.push(s.id + ': Hände stoßen zusammen bei ' + x.b); break; } }
    // Lange Melodietöne auf betonter Zeit müssen zum Griff passen: höchstens Septime, Sexte, None oder Vorhalt über einem Ton Abstand, keine kleine None
    for (const y of r) { if (y.d < 2) continue; const c = l.filter((x) => Math.abs(x.b - y.b) < .01); if (c.some((x) => (y.m - x.m) % 12 === 1)) out.push(s.id + ': harte Reibung bei ' + y.b); }
    const G = []; l.forEach((x) => { const p = G[G.length - 1]; if (p && p.b === x.b) p.m.push(x.m); else G.push({ b: x.b, m: [x.m] }); }); G.forEach((x, i) => { if (i && Math.max(...x.m.map((m, j) => Math.abs(m - (G[i - 1].m[j] ?? m)))) > 7) out.push(s.id + ': Sprung bei ' + x.b); }); }
  return { out, n }; }"""


# Kursschritte: Akkordtöne gegen den Akkordnamen, Akkorde rechts nur in Kursen mit „zusatz“
KURSE = """() => { const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, out = [];
  for (const k of P.KURSE) for (const l of k.lessons) l.steps.forEach((s, i) => { if (s.t !== 'play' || s.song) return; const x = P.build({ r: s.r, l: s.l, ch: s.ch, beats: s.beats }), wo = l.id + '.' + i, g = {};
    x.notes.forEach((n) => { const q = n.h + n.b; (g[q] = g[q] || []).push(n); }); if (!k.zusatz && Object.values(g).some((v) => v.length > 1 && v[0].h === 'r')) out.push(wo + ': Akkord rechts');
    x.chords.forEach((c, j) => { const q = /^([A-G])([#b]?)(m)?(7)?$/.exec(c.n), r = S[q[1]] + (q[2] === '#' ? 1 : q[2] === 'b' ? 11 : 0), t = [0, q[3] ? 3 : 4, 7, ...(q[4] ? [10] : [])].map((y) => (y + r) % 12), e = x.chords[j + 1] ? x.chords[j + 1].b : x.end;
      const v = x.notes.filter((n) => n.b >= c.b - .01 && n.b < e - .01 && (g[n.h + n.b].length > 2 || n.h === 'l')); if (!v.length || v.some((n) => !t.includes(n.m % 12))) out.push(wo + ': ' + c.n); }); });
  return out; }"""


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820})
        await ctx.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}') or print('FEHL JavaScript', e))
        J = pg.evaluate

        async def waehle(wer, wo):
            await pg.goto(BASE + 'wer.html'); await pg.click(f'[data-wer={wer}]'); await pg.wait_for_timeout(700); await pg.goto(K + wo); await pg.wait_for_timeout(600)

        async def seite(h):
            await pg.goto(K + '#start'); await pg.goto(K + h); await pg.wait_for_timeout(500)

        await waehle('caro', '#start')
        r = await J(GRIFFE); ok(not r, 'Jeder Griff: richtige Töne, Lage, Spannweite und Finger', r)
        r = await J(GENAU); ok(not r, 'Griffe mit Farbtönen: richtige Töne, Lage und Finger', r)
        r = await J(LIEDER); ok(not r['out'], 'Alle Lieder: Griffe je Takt, Melodie unverändert, Hände getrennt, keine Reibung', r['out']); print('     ', json.dumps(r['n']))
        ok(r['n']['melodie'] >= 35, 'Mindestens 35 Lieder mit Melodie haben Griffe links', r['n'])

        # Schalter: voreingestellt Akkorde, umschalten auf Bass und zurück, gleicher Lernstand
        await seite('#song-haenschen')
        L = "P.input.want.filter((m) => m < 55).length"
        ok('Akkorde' in await pg.inner_text('.links') and await J(L) == 3, 'Hänschen klein: links kommt ein Griff mit drei Tönen')
        ok('links C' in await pg.inner_text('.stat') and 'rechts G' in await pg.inner_text('.stat'), 'Hinweis nennt den Akkord statt aller Töne', await pg.inner_text('.stat'))
        await J("async () => { for (let i = 0; i < 6; i++) { P.input.want.slice().forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 40)); } }")
        await pg.goto(K + '#songs'); await pg.wait_for_timeout(400)
        pk = await J("P.s.punkt && P.s.punkt.d.griffe"); await pg.goto(K + '#song-haenschen'); await pg.wait_for_timeout(500)
        ok(pk is True and 'Akkorde' in await pg.inner_text('.links'), 'Angefangene Runde geht in derselben Fassung weiter', pk)
        await pg.click('.links'); await pg.wait_for_timeout(200); await pg.click('[data-art=original]'); await pg.wait_for_timeout(400)
        ok('Bass' in await pg.inner_text('.links') and await J("P.s.griffe") is False, 'Umschalten auf Bass wirkt und wird gemerkt')
        await seite('#song-jingle'); ok('Bass' in await pg.inner_text('.links'), 'Die Wahl gilt auch im nächsten Lied')
        await pg.click('.links'); await pg.wait_for_timeout(200); await pg.click('[data-art=griffe]'); await pg.wait_for_timeout(400)
        ok('Akkorde' in await pg.inner_text('.links') and await J("P.s.griffe") is True, 'Zurück auf Akkorde')
        await J("() => { const w = P.s.songs; w.jingle = { b: 90, done: P.day() }; P.save(); }"); await seite('#songs')
        ok(await J("P.s.songs.jingle.done === P.day() && !Object.keys(P.s.songs).some((k) => k.includes('griff'))"), 'Lernstand bleibt je Lied einer')
        # Alte angefangene Runde (vor dieser Version) ohne Angabe: bleibt beim Bass
        await J("() => { P.s.punkt = { h: '#song-stille', t: 'Stille Nacht', wo: 'ab Takt 3', d: { gi: 4, ok: 4, miss: 0, slip: false, hand: 'b', bpm: 75, flow: false, sheet: false, loop: false, la: 1, lb: 4 }, at: Date.now() }; P.save(); }")
        await pg.goto(K + '#song-stille'); await pg.wait_for_timeout(500)
        ok('Bass' in await pg.inner_text('.links') and await J("document.querySelector('.bar').textContent.includes('Takt 3') || !document.querySelector('.bar').textContent.includes('Takt 1 ')"), 'Früher angefangene Runde geht unverändert weiter')

        # Stufe 1 bleibt für eine Hand, bis der Kurs so weit ist. Klavierstücke haben keinen Schalter, Begleitungen den für die Griffhand
        await J("() => { P.s.punkt = null; delete P.s.lessons.k3; P.save(); }"); await seite('#song-lamm'); ok('aus' in await pg.inner_text('.links'), 'Stufe 1 beginnt nur mit der rechten Hand')
        await J("() => { P.s.lessons.k3 = P.day(); P.save(); }"); await seite('#song-lamm'); ok('Akkorde' in await pg.inner_text('.links') and await pg.locator('.hand').count() == 1, 'Nach Lektion k3 kommen auch dort Griffe dazu')
        await seite('#song-elise'); ok(await pg.locator('.links').count() == 0, '„Für Elise“ bleibt ein Klavierstück')
        await seite('#song-vier'); ok('links' in await pg.inner_text('.links'), 'Begleitungen beginnen mit Akkorden links')
        await pg.click('.links'); await pg.wait_for_timeout(200); await pg.click('[data-art=original]'); await pg.wait_for_timeout(400)
        ok('rechts' in await pg.inner_text('.links') and await J("P.s.akkrechts") is True, 'Akkorde rechts bleibt wählbar und wird gemerkt')
        await seite('#song-ruhig'); ok('rechts' in await pg.inner_text('.links'), 'Die Wahl gilt auch in der nächsten Begleitung')
        await pg.click('.links'); await pg.wait_for_timeout(200); await pg.click('[data-art=griffe]'); await pg.wait_for_timeout(400)
        ok('links' in await pg.inner_text('.links') and await J(L) == 3 and await J("P.input.want.length") == 3, 'Begleitung nur mit Griffen links')

        await J("() => { P.s.akkrechts = false; P.save(); }"); await seite('#song-g-slowdancing')
        r = await J("(() => { const s = P.song('g-slowdancing'), g = P.fassung(s, 'griffe'); return { takte: s.end / 4, teile: s.parts.map((p) => p.n + ':' + (p.end - p.b) / 4).join(), zu: [...new Set(g.notes.filter((n) => n.b % 4).map((n) => n.b % 4))].join(), band: P.band.fits(g), weiss: g.notes.every((n) => P.isWhite(n.m)) }; })()")
        ok(r == {'takte': 34, 'teile': 'Intro:12,Rhythmusteil:6,Lead-Teil:4,Bridge:6,Letzter Teil:6', 'zu': '1.5', 'band': True, 'weiss': True} and 'links' in await pg.inner_text('.links') and await J(L) == 3, 'Slow Dancing: Ablauf, Wechsel auf der „Zwei und“, Griffe links', r)
        # Akkorde Takt für Takt wie Tab und Backing Track (Tab-Takt 2 bis 35), in Originaltonart. Nicht vereinfachen (Vorgabe Marcel, 26.12.2026)
        soll = ['C#m', 'A E'] * 6 + ['Badd11', 'C#m7 A', 'Badd11', 'C#m7 F#m11', 'C#m', 'A E'] + ['C#m', 'A E'] * 2 + ['F#m11 C#m7', 'B F#m11', 'F#m11 C#m7', 'B F#m11', 'F#m11 C#m7', 'B A'] + ['C#m', 'A E'] * 3
        takte = "(id, art) => { const s = P.fassung(P.song(id), art), o = Array.from({ length: s.end / 4 }, () => []); s.chords.forEach((c) => o[Math.floor(c.b / 4)].push(c.n)); return o.map((x) => x.join(' ')); }"
        um = {'C#m': 'Am', 'A': 'F', 'E': 'C', 'Badd11': 'Gadd11', 'B': 'G', 'C#m7': 'Am7', 'F#m11': 'Dm11'}
        for art in ('griffe', 'original'):
            r = await J(f"({takte})('g-slowdancing-cis', '{art}')"); ok(r == soll, f'Slow Dancing in Originaltonart: genaue Akkorde ({art})', r)
            r = await J(f"({takte})('g-slowdancing', '{art}')"); ok(r == [' '.join(um[c] for c in t.split()) for t in soll], f'Slow Dancing in a-Moll: dieselben Akkorde ({art})', r)
        # Fassung zum Zusammenspielen: eigene Kategorie zum Aufklappen, richtiger Hinweis, Lernstand hängt weiter an derselben Kennung
        await J("() => { P.s.songs['g-slowdancing-cis'] = { l: 77 }; P.save(); }"); await seite('#songs')
        r = await J("(() => { const d = document.querySelector('details[data-st=g]'); return d && [d.open, d.querySelector('b').textContent, d.querySelectorAll('.song').length, d.querySelector('.hit').getAttribute('href'), d.textContent.includes('77 %'), document.querySelectorAll('.hit[href=\"#song-g-slowdancing-cis\"]').length]; })()"); ok(r == [False, 'Begleitung Gitarre', 1, '#song-g-slowdancing-cis', True, 1], 'Begleitung Gitarre: zugeklappte Kategorie mit Slow Dancing, nur einmal in der Liste, Stand bleibt', r)
        await pg.click('details[data-st=g] summary'); await pg.wait_for_timeout(200); await pg.click('details[data-st=g] .fav'); await pg.wait_for_timeout(200); r = await J("document.querySelector('details[data-st=g]').open"); await pg.click('details[data-st=g] .fav'); ok(r is True, 'Begleitung Gitarre bleibt nach dem Aufklappen offen', r)
        await pg.fill('#suche', 'burning room'); r = await J("[document.querySelectorAll('details[data-st=g]').length, document.querySelectorAll('.list .song').length]"); ok(r == [0, 2], 'Suche findet beide Fassungen, jede einmal', r)
        await seite('#song-g-slowdancing-cis'); await pg.click('.fitb'); r = await pg.inner_text('#dlg'); ok(all(x in r for x in ('Takt 2 der Gitarren-Tab', '67', '„Transpose“ am Keyboard auf 0', 'Tab-Takt 25')), 'Hinweis zum Zusammenspielen', r); await pg.click('#dlg .x')
        await seite('#song-g-slowdancing'); await pg.click('.fitb'); r = await pg.inner_text('#dlg'); ok('Transpose +4' in r, 'Leichte Fassung nennt weiter Transpose +4', r); await pg.click('#dlg .x')

        # Runde aus der früheren Fassung, die auf dem entfernten Schlussakkord stand
        await J("() => { P.s.punkt = { h: '#song-g-slowdancing', t: 'x', wo: 'ab Takt 35', d: { gi: 53, ok: 50, miss: 0, slip: false, echt: 0, hand: 'l', bpm: 67, flow: false, sheet: false, loop: true, la: 35, lb: 35, griffe: true }, at: Date.now() }; P.save(); }")
        await pg.goto(K + '#start'); await pg.goto(K + '#song-g-slowdancing'); await pg.wait_for_timeout(500); ok(await J("P.input.want.length") >= 3, 'Alter Stand am entfernten Schluss: Das Lied lässt sich weiter spielen'); await J("() => { P.s.punkt = null; P.save(); }")
        ok(await J("['scientist', 'g-scientist', 'g-scientist-f'].every((id) => P.spielart(P.song(id)) === 'begleitung')"), 'The Scientist hat Griffe links')

        # Vorspielen mit Band und „Im Takt“ laufen in der neuen Fassung
        await seite('#song-ode'); await J("() => { P.s.band = true; window.__t = []; const t = P.audio.tone; P.audio.tone = (m, ...r) => { window.__t.push(m); return t(m, ...r); }; }")
        await pg.click('.demo'); await pg.wait_for_timeout(2600); t = await J("window.__t"); await pg.click('.demo')
        ok(all(x in t for x in (43, 48, 52, 64)), 'Vorspielen: Griff und Melodie klingen zusammen', t)
        ok(await J("P.band.fits(P.fassung(P.song('ode'), 'griffe'))"), 'Die Band begleitet auch die Fassung mit Griffen')

        ok(await J("['ballade', 'reggae', 'rock', 'pop80'].every((id) => P.artVon(P.song(id)) === 'original') && P.spielart(P.song('bass4')) === ''"), 'Stücke mit eigenem Muster beginnen rechts, „Der Bass zu vier Akkorden“ bleibt Bass')

        # Didaktischer Aufbau: Im Hauptweg greift nur die linke Hand Akkorde, jeder benannte Akkord hat die richtigen Töne
        r = await J(KURSE); ok(not r, 'Kurse: Akkorde im Hauptweg nur links, Töne passen zum Namen', r)
        r = await J("['g1', 'g4', 'k1', 'k3', 'k4', 'k9'].map((id) => P.lesson(id).k.id + (P.lesson(id).next || {}).id).join(' ')"); ok(r == 'gg2 gk1 gk2 gundefined kk5 kk8', 'Reihenfolge: Melodie rechts, dann Akkorde links, dann mehr Akkorde und Band', r)
        await seite('#lektion-v1'); await pg.click('[data-next]'); await pg.wait_for_timeout(150); await pg.click('[data-next]'); await pg.wait_for_timeout(400); await pg.click('[data-x=g]'); await pg.wait_for_timeout(200)
        r = await J("async () => { const o = []; for (let i = 0; i < 6; i++) { o.push(document.querySelector('.stat').textContent); P.input.want.slice().forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 60)); } return o.join(); }")
        ok('E♭' in r and 'F♯' in r and 'D♯' not in r and 'G♭' not in r, 'c-Moll zeigt E♭, D-Dur zeigt F♯', r)

        # Kurs: jede Lektion lässt sich durchspielen
        for i in [f'k{n}' for n in range(1, 10)] + [f'v{n}' for n in range(1, 7)] + ['g5', 'g6', 'g7', 'g8']:
            await J("() => { P.s.punkt = null; P.save(); }"); await seite(f'#lektion-{i}')
            fertig = await J("""async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 2500; i++) { if (document.querySelector('.fin')) return true;
                const x = document.querySelector('[data-next]:not([hidden]), [data-x=g], [data-x=n]'); if (x) { x.click(); await w(30); const m = document.querySelector('.mode [data-f="0"]'); if (m && document.querySelector('.mode [data-f="1"][aria-pressed=true]')) m.click(); continue; }
                const n = P.input.want.slice(); if (!n.length) { await w(60); continue; } n.forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await w(4); } return false; }""")
            ok(fertig and await J(f"!!P.s.lessons.{i}"), f'Lektion {i} bis zum Ende gespielt')
        await seite('#uebung-griffel'); ok(await J("P.input.want.length") == 3 and await J("Math.max(...P.input.want)") < 54, 'Übung „Griffe links“ fragt Griffe im Akkordbereich')
        ok(await J("P.input.want.every((m) => document.querySelector('.keys [data-m=\"' + m + '\"]'))"), 'Alle Tasten der Übung sind zu sehen')

        # Akkordblatt: 36 Griffe, richtige Töne, dieselben Lagen und Finger wie in griffe.js
        await seite('#uebungen'); ok(await J("!!document.querySelector('a[href=\\'#akkorde\\']')"), 'Akkordblatt steht unter Trainieren')
        await seite('#akkorde'); ok(await J("document.querySelectorAll('.akblatt li').length") == 12, 'Akkordblatt zeigt 12 Dur-Griffe')
        falsch = await J("""() => { const out = [], S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
          for (const [art, iv] of [['dur', [0, 4, 7]], ['moll', [0, 3, 7]], ['sept', [0, 4, 7, 10]]]) for (let r = 0; r < 12; r++) {
            const w = (art === 'moll' ? 'C C# D Eb E F F# G G# A Bb B' : 'C C# D Eb E F F# G Ab A Bb B').split(' ')[r], a = P.akkord(w, art), m = a.toene.map((x) => x.m);
            if (m.map((x) => x % 12).sort().join() !== iv.map((x) => (x + r) % 12).sort().join()) out.push(a.name + ': Töne');
            if (Math.min(...m) < 42 || Math.max(...m) > 53) out.push(a.name + ': Lage');
            if (a.toene.some((x) => (S[x.n[0]] + (x.n[1] === '#' ? 1 : x.n[1] === 'b' ? 11 : 0)) % 12 !== x.m % 12)) out.push(a.name + ': Tonname');
            if (P.GRIFFE_L[a.name]) { const g = P.griffToene(a.name); if (g.map((x) => x.m + '/' + x.f).join() !== a.toene.map((x) => x.m + '/' + x.f).join()) out.push(a.name + ': anders als im Song'); } }
          return out; }""")
        ok(not falsch, 'Akkordblatt: alle 36 Griffe stimmen', falsch)
        await J("() => document.querySelector('[data-ak=moll]').click()"); ok(await J("document.querySelector('.akblatt h2').textContent") == 'Cm', 'Umschalten auf Moll')

        # Kinder: nichts verändert
        await waehle('emma', '#start'); ok(await J("P.SONGS.every((s) => !P.spielart(s))"), 'Kinderbereich ohne neue Griffe')
        await b.close()
    print('\nAlles in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER)); sys.exit(1 if FEHLER else 0)

asyncio.run(main())
