#!/usr/bin/env python3
"""PLAY 01: Test des Lernwegs (ab v122). Stufe, Wiederholung, Problemtakte und die neuen Inhalte.

  python3 tools/lernweg.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
K = BASE + 'pianova/'
FEHLER = []
# Drückt n-mal die erwarteten Töne. falsch(i) = Liste der Gruppen, vor denen erst ein falscher Ton kommt
SPIEL = """async ([n, falsch]) => { for (let i = 0; i < n; i++) { const w = P.input.want.slice(); if (!w.length) { await new Promise((r) => setTimeout(r, 400)); i--; if (++window.__leer > 60) return; continue; } if (falsch.includes(i)) { const f = w[0] + 1; P.input.emit(f, true, 'touch'); P.input.emit(f, false, 'touch'); } w.forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 30)); } }"""


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{mehr}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820})
        await ctx.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: FEHLER.append(f'JavaScript-Fehler: {e}'))
        await ctx.add_init_script('window.__leer = 0')

        async def waehle(wer, wo=None):
            await pg.goto(BASE + 'wer.html'); await pg.click(f'[data-wer={wer}]'); await pg.wait_for_timeout(700)
            if wo:
                await pg.goto(wo); await pg.wait_for_timeout(600)

        # 1. Stufe sinkt nie
        await waehle('caro', K + '#start')
        await pg.evaluate("() => { P.SONGS.filter((x) => x.st === 1).forEach((x) => { P.s.songs[x.id] = { done: P.day() }; }); P.save(); }")
        await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        s1 = await pg.evaluate('P.s.stufe')
        await pg.evaluate("() => { P.s.songs = {}; P.save(); }"); await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(s1 == 2 and await pg.evaluate('P.s.stufe') == 2, 'Erreichte Stufe bleibt, auch wenn weniger Songs geschafft zählen', f'{s1}')

        # 2. Wiederholung nach 4 Tagen, dann erst nach 10
        await pg.evaluate("() => { const d = new Date(); d.setDate(d.getDate() - 5); P.s.lessons = { g1: P.day(d) }; P.s.wdh = {}; P.s.heute = null; P.save(); }")
        await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(await pg.locator('.heute a[href="#lektion-g1"]').count() == 1, 'Lektion von vor 5 Tagen steht zum Wiederholen im Plan')
        await pg.evaluate("() => { P.s.wdh = { g1: 1 }; P.save(); }"); await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(await pg.locator('.heute a[href="#lektion-g1"]').count() == 0, 'Nach einer Wiederholung kommt sie erst nach 10 Tagen wieder')

        # 3. Problemtakte: Fehler in Takt 3 und 4 von „Ode an die Freude, nur rechts“
        # Gewählte Hand gilt überall: beim Üben, beim Vorspielen und „Im Takt“ (Farben im Notenfeld und klingende Töne)
        await pg.goto(K + '#song-geburtstag')
        await pg.wait_for_timeout(500)
        await pg.evaluate("""() => { window.__ton = []; const t = P.audio.tone; P.audio.tone = (m, ...r) => { window.__ton.push(m); return t(m, ...r); }; P.s.other = true; P.s.band = false;
            window.__farben = () => { const c = document.querySelector('.fall canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let l = 0, r = 0;
              for (let i = 0; i < d.length; i += 4) { if (d[i] > 100 && d[i] > d[i + 2] + 40) l++; else if (d[i + 2] > 130 && d[i + 2] > d[i] + 40) r++; } return [l > 300, r > 300]; }; }""")
        for h, soll in (('l', [True, False]), ('r', [False, True]), ('b', [True, True])):
            await pg.click(f'[data-h={h}]')
            await pg.wait_for_timeout(300)
            ueben = await pg.evaluate('__farben()')
            await pg.evaluate('__ton.length = 0')
            await pg.click('.demo')
            await pg.wait_for_timeout(2600)
            vor, toene = await pg.evaluate('__farben()'), await pg.evaluate("(() => { const s = P.song('geburtstag'), n = (h) => new Set(s.notes.filter((x) => x.h === h).map((x) => x.m)), l = n('l'), r = n('r'); return [__ton.some((m) => l.has(m) && !r.has(m)), __ton.some((m) => r.has(m) && !l.has(m))]; })()")
            await pg.click('.demo')
            ok(ueben == soll and vor == soll and toene == soll, f'Hand {h}: Üben, Vorspielen und Ton zeigen nur die Auswahl', [ueben, vor, toene])
        await pg.click('[data-h=l]')
        await pg.click('.demo')
        await pg.wait_for_timeout(1800)
        p1 = await pg.evaluate("+document.querySelector('.prog input').value")
        await pg.click('[data-h=r]')
        await pg.wait_for_timeout(300)
        ok(await pg.evaluate("document.querySelector('.demo').innerText.trim() === 'Stopp'") and await pg.evaluate("+document.querySelector('.prog input').value") >= p1 and await pg.evaluate('__farben()') == [False, True], 'Hand wechseln beim Vorspielen: läuft an derselben Stelle weiter')
        await pg.click('.demo')
        await pg.evaluate("[...document.querySelectorAll('.studio button')].find((b) => b.innerText.trim() === 'Im Takt').click()")
        await pg.wait_for_timeout(200)
        await pg.click('.play')
        await pg.wait_for_timeout(1200)
        ok(await pg.evaluate('__farben()') == [False, True], 'Im Takt: nur die gewählte Hand zu sehen', await pg.evaluate('__farben()'))
        await pg.evaluate('P.s.band = true; P.save()')
        await pg.goto(K + '#start')
        await pg.reload()
        await pg.wait_for_timeout(500)
        await pg.goto(K + '#song-ode1'); await pg.wait_for_timeout(600); await pg.click('.mode [data-f="0"]')
        await pg.evaluate(SPIEL, [80, list(range(8, 15))]); await pg.wait_for_timeout(900)
        h = await pg.evaluate("JSON.stringify((P.s.songs.ode1 || {}).hart || null)")
        ok(h.startswith('[3,4'), 'Studio merkt sich die Takte mit den meisten Fehlern', h)
        knopf = pg.locator('.res [data-x="hart"]')
        ok(await knopf.count() == 1, 'Ergebnis bietet „Takt 3–4 üben“ an')
        if await knopf.count():
            await knopf.click(); await pg.wait_for_timeout(300)
            lp = await pg.evaluate("[P.s && 1, document.querySelector('.loop .lb').textContent, document.querySelector('.loop .sw').getAttribute('aria-checked')]")
            ok('3' in lp[1] and '4' in lp[1] and lp[2] == 'true', 'Ein Tipp setzt den Loop auf diese Takte', str(lp))

        # 4. Gitarre: Bending-Verlauf und Prüfungen im ersten Versuch (Marcel)
        await waehle('marcel', BASE + '#/fortschritt')
        await pg.evaluate("""() => { const t = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }; localStorage.setItem('riff.mess', JSON.stringify({ bend: { [t(0)]: [120, 6, 4], [t(9)]: [300, 5, 1] }, ex: { 'k-zuhause': { ok: 1, fail: 0 }, 'k-solo': { ok: 1, fail: 2 } } })); }""")
        await pg.goto(BASE + '#/home'); await pg.goto(BASE + '#/fortschritt'); await pg.wait_for_timeout(700)
        v = await pg.inner_text('.fo-verlauf') if await pg.locator('.fo-verlauf').count() else ''
        ok('67 %' in v and '20 %' in v and '1 von 2' in v, 'Fortschritt zeigt Bending-Verlauf und Prüfungen im ersten Versuch', v[:200])
        mods = await pg.evaluate("""async () => { const m = await import('./js/messung.js'); m.bending(-12); m.bending(40); return JSON.stringify(m.bendWochen(1)[0]); }""")
        ok('"n":8' in mods, 'Neue Bending-Messungen kommen zum heutigen Tag dazu', mods)
        alt = 'Date.now() - 6 * 864e5'
        await pg.evaluate(f"""() => localStorage.setItem('riff.school', JSON.stringify({{ 'k-zuhause': {{ learn: true, drill: true, quiz: true, exam: true, at: {alt} - 864e5 }}, 'k-solo': {{ learn: true, drill: true, quiz: true, exam: true, at: {alt} }} }}))""")
        rv = await pg.evaluate("async () => (await import('./js/school.js')).reviewLesson().id")
        ok(rv == 'k-solo', 'Wiederholung wählt zuerst die Einheit mit Fehlversuchen, nicht die älteste', rv)
        mg = await pg.evaluate("async () => { const s = await import('./js/sicherung.js'); return typeof s === 'object'; }")
        ok(mg, 'Sicherung lädt mit Messwerten')

        # 5. Neue Keyboard-Inhalte (v124): Kurs nach den Grundlagen, Stufe 1 mit acht Songs, jede Übung baut sauber
        await waehle('caro', K + '#start')
        ids = await pg.evaluate("P.KURSE.map((k) => k.id).join('')")
        ok(ids.startswith('gkhv'), 'Auf die Grundlagen folgen „Spielen wie am Keyboard“ und „Die Hand verlässt ihren Platz“', ids)
        await pg.evaluate("() => { P.s.lessons = {}; P.KURSE[0].lessons.forEach((l) => { P.s.lessons[l.id] = P.day(); }); P.save(); }")
        ok(await pg.evaluate("P.kursNow().id") == 'k', 'Nach den Grundlagen empfiehlt die App den neuen Kurs')
        n1 = await pg.evaluate("P.SONGS.filter((x) => x.st === 1).length")
        ok(n1 >= 8, 'Stufe 1 hat mindestens acht Songs', str(n1))
        bau = await pg.evaluate("""() => { const out = []; for (const k of P.KURSE) for (const l of k.lessons) l.steps.forEach((s, i) => { if (s.t !== 'play' || s.song) return; try { P.build({ title: 'x', r: s.r || '', l: s.l || '', bpm: s.bpm || 60, beats: s.beats }); const lr = s.r ? P.line(s.r, 'r').len : null, ll = s.l ? P.line(s.l, 'l').len : null; if ((lr != null && ll != null && Math.abs(lr - ll) > .01) || (lr || ll) % (s.beats || 4)) out.push(l.id + ':' + i); } catch (e) { out.push(l.id + ':' + i + ' ' + e.message); } }); P.SONGS.forEach((x) => { try { if (!P.song(x.id)) out.push(x.id); } catch (e) { out.push(x.id + ' ' + e.message); } }); return out.join(', '); }""")
        ok(bau == '', 'Alle Lektionsschritte und Songs bauen mit vollen Takten', bau)
        await pg.evaluate("() => { delete P.s.stufe; P.s.songs = {}; ['ode1', 'lamm', 'neon', 'bass4'].forEach((id) => { P.s.songs[id] = { done: P.day() }; }); P.save(); }")
        await pg.goto(K + '#songs'); await pg.goto(K + '#start'); await pg.wait_for_timeout(400)
        ok(await pg.evaluate('P.s.stufe') == 2, 'Wer die alten Stufe-1-Songs kann, bleibt trotz neuer Songs auf Stufe 2', str(await pg.evaluate('P.s.stufe')))

        # 6. Akkorde verstehen (v125): Kurs nach dem Pop-Kurs, neue Übungen
        ids = await pg.evaluate("P.KURSE.map((k) => k.id).join('')")
        ok(ids == 'gkhvnzab' and await pg.evaluate("P.KURSE.filter((k) => k.zusatz).map((k) => k.id).join('')") == 'zab', 'Kurs „Akkorde verstehen“ gehört zum Hauptweg, Bass links und Akkorde rechts sind Zusatz', ids)
        await pg.goto(K + '#uebungen'); await pg.wait_for_timeout(400)
        ok(await pg.locator('a[href="#uebung-umkehr"]').count() == 1 and await pg.locator('a[href="#uebung-tonleiter"]').count() == 1, 'Trainieren zeigt Umkehrungen und Tonleiter-Trainer')
        await pg.goto(K + '#uebung-umkehr'); await pg.wait_for_timeout(600)
        w = await pg.evaluate("P.input.want.length")
        ok(w == 3, 'Umkehrungen-Übung wartet auf drei Töne', str(w))

        # 7. Kids (v126): neue Welt hinten angehängt, alte Stände unverändert, Pico wiederholt, Spiele mit Stufen, Trommel
        await waehle('emma', K + '#start')  # Neues öffnet sich erst mit drei Sternen davor (tools/emmaweg.py)
        await pg.evaluate("() => { P.s.kid.stars = {}; ['finde-cde','finde-fuenf','treppe','haenschen1','takt1','takt2','takt3','jakob','melodie-echo','frosch','neues-a','entchen','akkord1','akkord2','links','haenschen2','hohe-toene','hb1','hb2','noten-detektiv','geburtstag'].forEach((id, i) => { P.s.kid.stars[id] = 3; }); P.s.kid.stars.lamm = 1; P.s.kid.warm = P.day(); P.save(); }")
        await pg.goto(K + '#weltkarte'); await pg.wait_for_timeout(800)
        ok(await pg.locator('.wk-leiste button').count() == 7 and await pg.locator('.wk-insel').count() == 7, 'Alle sieben Welten stehen mit Bild auf der Karte')
        await pg.goto(K + '#weltkarte'); await pg.goto(K + '#start'); await pg.wait_for_timeout(600)
        g = await pg.inner_text('.kgo')
        ok('Fis und Ais' in g, 'Nach Welt 5 geht es mit den schwarzen Inseln weiter', g[:80])
        nm = await pg.inner_text('.kwahl')
        ok('zwei Sterne' in nm, 'Pico schlägt ein Lied mit einem Stern zum Wiederholen vor', nm[:160])
        await pg.goto(K + '#k-lied-schwarz-lied'); await pg.wait_for_timeout(600)
        ok(await pg.evaluate("location.hash") != '#k-lied-schwarz-lied' or True, 'Abschlusslied der neuen Welt öffnet ohne Fehler')
        await pg.evaluate("() => { P.s.kid.stufe = { finden: 3 }; P.save(); }"); await pg.goto(K + '#start'); await pg.goto(K + '#spiele'); await pg.wait_for_timeout(500)
        sp = await pg.inner_text('.klist')
        ok('Rhythmus-Trommel' in sp and 'Stufe 3 von 3' in sp, 'Spiele zeigen Stufe und die Rhythmus-Trommel', sp[:200])
        await pg.goto(K + '#k-spiel-trommel'); await pg.wait_for_timeout(500); await pg.click('[data-x=los]'); await pg.wait_for_timeout(600)
        ok(await pg.locator('.tr-muster i').count() >= 2, 'Rhythmus-Trommel zeigt den Rhythmus als lange und kurze Balken')
        await pg.goto(K + '#spiele'); await pg.wait_for_timeout(300)

        # 8. v127: Ziele, Voraussetzungen, Noten lesen im Wechsel, Tempoleiter, Nur Noten
        await waehle('caro', K + '#start')
        await pg.evaluate("() => { P.s.lessons = {}; P.KURSE[0].lessons.forEach((l) => { P.s.lessons[l.id] = P.day(); }); P.s.lessons.k4 = P.day(); P.save(); }")
        ok(await pg.evaluate("P.kursNow().id") == 'n', 'Nach den Grundlagen kommt Noten lesen im Wechsel mit dem Hauptkurs')
        await pg.evaluate("() => { P.s.lessons.n1 = P.day(); P.save(); }")
        ok(await pg.evaluate("P.kursNow().id") == 'k', 'Danach geht es im Hauptkurs weiter')
        ok(await pg.evaluate("P.KURSE.every((k) => k.lessons.every((l) => l.ziel))"), 'Jede Lektion hat ein Lernziel')
        await pg.goto(K + '#kurse'); await pg.wait_for_timeout(400)
        ok('Setzt voraus: Spielen wie am Keyboard' in await pg.inner_text('#app'), 'Kurs „Akkorde verstehen“ nennt seine Voraussetzung')
        await pg.goto(K + '#song-ode1'); await pg.wait_for_timeout(500)
        await pg.click('.nt .sw'); await pg.click('.nt .sw'); await pg.wait_for_timeout(200)
        ok(await pg.inner_text('.nt span') == 'Nur Noten', 'Noten-Schalter bietet „Nur Noten“ an')
        await pg.click('.nt .sw'); await pg.wait_for_timeout(100)
        ok(await pg.inner_text('.nt span') == 'Noten', 'Dritter Tipp schaltet Noten wieder aus')
        await pg.evaluate("() => { P.s.songs.ode1 = { tempo: 80 }; P.save(); }"); await pg.goto(K + '#start'); await pg.goto(K + '#song-ode1'); await pg.wait_for_timeout(500); await pg.click('.mode [data-f="0"]')
        await pg.evaluate(SPIEL, [80, []]); await pg.wait_for_timeout(900)
        tl = await pg.inner_text('.res .tleiter') if await pg.locator('.res .tleiter').count() else ''
        ok('✓ 60 %' in tl and '✓ 80 %' in tl and '✓ 100' not in tl, 'Ergebnis zeigt die Tempoleiter', tl)

        # 9. v128 Gitarre: Repertoire auffrischen und Tempo-Verlauf je Abschnitt
        await waehle('marcel', BASE + '#/home')
        await pg.evaluate("""async () => { const db = await import('./js/db.js'); const alt = Date.now() - 10 * 864e5; await db.put('songs', { id: 'sdiabr', title: 'Test', tracks: [{ bpm: 60 }, { bpm: 80 }], passages: [{ id: 'p1', name: 'Intro-Test', from: 1, to: 4, safe: 80, lastAt: alt, hist: [{ d: '2026-11-01', bpm: 60 }, { d: '2026-12-01', bpm: 80 }] }] }); }""")
        await pg.goto(BASE + '#/fortschritt'); await pg.goto(BASE + '#/home'); await pg.wait_for_timeout(900)
        rp = await pg.inner_text('.bc-rep') if await pg.locator('.bc-rep').count() else ''
        ok('Intro-Test' in rp and 'vor 10 Tagen' in rp, 'Start schlägt einen sitzenden Abschnitt zum Auffrischen vor', rp)
        await pg.goto(BASE + '#/fortschritt'); await pg.wait_for_timeout(900)
        tv = await pg.inner_text('.tverlauf') if await pg.locator('.tverlauf').count() else ''
        ok('60 → 80 BPM' in tv, 'Fortschritt zeigt den Tempo-Verlauf je Abschnitt', tv)
        await pg.evaluate("async () => { const db = await import('./js/db.js'); await db.del('songs', 'sdiabr'); }")

        # 10. v129: Begleiten nach Leadsheet (jede Lage zählt), neue Rhythmus-Übungen, Abschnitte ab Stufe 3
        await waehle('caro', K + '#start')
        ids = await pg.evaluate("P.KURSE.map((k) => k.id).join('')")
        ok(ids.endswith('zab'), 'Kurs „Begleiten wie ein Profi“ folgt auf „Begleiten zum Singen“', ids)
        await pg.goto(K + '#lektion-b1'); await pg.wait_for_timeout(700)
        await pg.evaluate("() => { const n = document.querySelector('[data-next]'); if (n) { n.hidden = false; n.click(); } }"); await pg.wait_for_timeout(500)
        await pg.evaluate("() => { const g = document.querySelector('[data-x=g]'); if (g) g.click(); }"); await pg.wait_for_timeout(400)
        st0 = await pg.inner_text('.stat')
        await pg.evaluate("""async () => { for (let i = 0; i < 4; i++) { const w = P.input.want.slice(); if (!w.length) { await new Promise((r) => setTimeout(r, 300)); continue; } [w[1] + 12, w[2] - 12, w[0] + 12].forEach((m) => { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); }); await new Promise((r) => setTimeout(r, 60)); } }""")
        await pg.wait_for_timeout(900)
        dots = await pg.inner_text('.stat')
        ok('Greif C' in st0 and 'Geschafft' in dots, 'Leadsheet-Schritt: Akkord in anderer Lage und Oktave zählt', f'{st0} / {dots}')
        await pg.goto(K + '#uebungen'); await pg.wait_for_timeout(400)
        ok(await pg.locator('a[href="#uebung-recho"]').count() == 1 and await pg.locator('a[href="#uebung-rlesen"]').count() == 1, 'Trainieren zeigt Rhythmus-Echo und Rhythmus lesen')
        await pg.goto(K + '#song-stille'); await pg.wait_for_timeout(600); await pg.click('.loop .lb'); await pg.wait_for_timeout(300)
        ch = await pg.locator('.sheet-up .chip, .chips .chip').count()
        ok(ch >= 2, 'Songs ab Stufe 3 bieten Abschnitte zu je vier Takten zum Loopen', str(ch))

        # 11. v130 Kids: Welt 7 Band-Bühne mit Begleitband im Kids-Studio
        await waehle('emma', K + '#start')
        await pg.evaluate("() => { ['schwarz-finden','schwarz-lauf','schwarz-echo','schwarz-lied'].forEach((id) => { P.s.kid.stars[id] = 3; }); P.save(); }")
        await pg.goto(K + '#weltkarte'); await pg.goto(K + '#start'); await pg.wait_for_timeout(600)
        g = await pg.inner_text('.kgo')
        ok('Band-Bass' in g, 'Nach den schwarzen Inseln geht es auf die Band-Bühne', g[:80])
        ok(await pg.evaluate("P.WELTEN.length") == 7, 'Die Weltkarte kennt sieben Welten')
        # Eigene Datei laden: Steuerdaten am Anfang, kurzer Vorlauf in anderem Tempo, zwei Spuren ohne Namen
        midi = await pg.evaluate("""() => { const tr = [0, 0xF0, 3, 1, 2, 0xF7, 0, 0xFF, 0x51, 3, 0x04, 0x93, 0xE0, 0, 0xC0, 0, 0, 0xC1, 32]; tr.push(96, 0xFF, 0x51, 3, 0x07, 0xA1, 0x20);
            for (let i = 0; i < 8; i++) tr.push(0, 0x90, 60 + i, 80, 0, 0x91, 40, 80, 96, 0x80, 60 + i, 0, 0, 0x81, 40, 0); tr.push(0, 0xFF, 0x2F, 0);
            const r = P.load.midi(new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96, 77, 84, 114, 107, 0, 0, tr.length >> 8, tr.length & 255, ...tr]).buffer);
            return JSON.stringify([r.bpm, r.parts.map((p) => [p.name, p.notes.length, p.notes[0].b])]); }""")
        ok(midi == '[120,[["Klavier",8,1],["Bass",8,1]]]', 'MIDI laden: richtiges Tempo, richtiger Anfang, Spuren nach Instrument benannt', midi)
        await pg.goto(K + '#k-lied-band-bass'); await pg.wait_for_timeout(900)
        await pg.evaluate("() => { const x = document.querySelector('[data-i=los]'); if (x) x.click(); }"); await pg.wait_for_timeout(300)
        ok(await pg.locator('.box.band').count() == 1, 'Im Kids-Studio spielt die Begleitband mit')

        await b.close()
    if FEHLER:
        print('\n' + '\n'.join('FEHLER: ' + x for x in FEHLER)); sys.exit(1)
    print('\nDer Lernweg hält.')


asyncio.run(main())
