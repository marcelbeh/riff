#!/usr/bin/env python3
"""PLAY 01: Test des Ablaufs im Kinderbereich: Knöpfe auf jedem Bildschirm sichtbar, Frage nach dem Keyboard,
„Nächste Aufgabe“, vorgelesene Hilfe und lesbare Knopfschrift.

  python3 tools/kidsablauf.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
BILDER = sys.argv[2] if len(sys.argv) > 2 else ''
GROESSEN = [(1180, 820), (1024, 768), (1024, 690), (820, 1180), (390, 844), (393, 700), (375, 667), (844, 390)]
ALLE = ['#k-lied-' + x for x in 'zwei-drei antwort noten-cde finde-cde finde-fuenf treppe haenschen1 takt1 takt2 jakob melodie-echo neues-a entchen akkord1 links hohe-toene hb1 noten-detektiv schwarz-finden schwarz-echo band-bass'.split()] + ['#k-spiel-' + x for x in ('finden', 'echo', 'noten', 'mini', 'trommel')]
FEHLER = []
MIDI = """(() => { const M = window.__M = { inputs: new Map(), outputs: new Map(), onstatechange: null };
window.__n = (m) => M.inputs.get('a').onmidimessage({ data: [0x90, m, 80] }); window.__f = (m) => M.inputs.get('a').onmidimessage({ data: [0x80, m, 0] });
if (!window.__leer) M.inputs.set('a', { id: 'a', name: 'Digital Keyboard', state: 'connected', onmidimessage: null }); navigator.requestMIDIAccess = async () => M; })()"""
MIKRO = """navigator.mediaDevices.getUserMedia = async () => { window.__mikro = 1; if (window.__nein) throw new Error('nein'); return new AudioContext().createMediaStreamDestination().stream; };"""
# Was Pico sagt, meldet stimme.js mit dem Ereignis „picosagt“, samt Quelle (aufnahme oder geraet)
SPRACHE = """(() => { window.__sag = []; window.__geraet = []; const s = { speak: (u) => { setTimeout(() => u.onend && u.onend(), 30); }, cancel() {}, getVoices: () => [], paused: false };
document.addEventListener('picosagt', (e) => { window.__sag.push(e.detail.text); if (e.detail.quelle !== 'aufnahme') window.__geraet.push(e.detail.text); });
Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; })()"""
# Jeder Knopf der Karte muss ganz im Bild liegen und sich an Mitte, Ober- und Unterkante treffen lassen
SICHTBAR = """(sel) => { const l = [...document.querySelectorAll(sel)].filter((b) => b.offsetParent); if (!l.length) return ['keine Knöpfe'];
return l.map((b) => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2; const ok = [r.top + 4, r.top + r.height / 2, r.bottom - 4].every((y) => { const e = document.elementFromPoint(x, y); return e && b.contains(e); }) && r.left >= 0 && r.right <= innerWidth && r.height >= 44;
return ok ? '' : b.innerText + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); }).filter(Boolean); }"""


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:500]}'))
    if not bed:
        FEHLER.append(text)


async def neu(b, wer='emma', eingabe=None, skripte=(MIDI, MIKRO, SPRACHE), groesse=(1180, 820)):
    c = await b.new_context(viewport={'width': groesse[0], 'height': groesse[1]})
    if eingabe:
        await c.add_init_script(f"localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', '{eingabe}')")
    for s in skripte:
        await c.add_init_script(s)
    pg = await c.new_page()
    pg.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'[data-wer={wer}]')
    await pg.wait_for_timeout(500)
    return pg


async def bild(pg, name):
    if BILDER:
        os.makedirs(BILDER, exist_ok=True)
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{BILDER}/{name}.png')


async def geh(pg, h, warte=450):
    await pg.evaluate(f"location.hash = '{h}'")
    await pg.wait_for_timeout(warte)


async def spiel_durch(pg, taste='midi', fehler=0):
    """Spielt eine Taste-finden-Aufgabe über die echte Eingabe zu Ende."""
    await pg.click('[data-go]')
    for _ in range(40):
        if await pg.evaluate("!!document.querySelector('.ask [data-a]')"):
            return
        m = await pg.evaluate("P.input.want[1] || 0")
        if m and await pg.evaluate("!!P.input.want.length"):
            await pg.evaluate("([m, t]) => { if (t === 'midi') { __n(m); __f(m); } else { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); } }", [m, taste])
        await pg.wait_for_timeout(1080)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
        # 1. Frage nach dem Keyboard
        pg = await neu(b)
        await geh(pg, '#k-lied-finde-cde')
        ok(await pg.evaluate("document.querySelector('dialog').open && document.querySelectorAll('.kwo button').length") == 2, 'Erste Aufgabe: Frage „Worauf spielst du?“ mit zwei Knöpfen')
        await pg.wait_for_timeout(700)
        ok(not [x for x in await pg.evaluate('__sag') if 'Worauf' in x] and 'Worauf spielst du?' in await pg.inner_text('dialog'), 'Emma liest die Frage selbst', await pg.evaluate('__sag'))
        await bild(pg, 'frage-ipad')
        await pg.click('[data-wo=keys]')
        await pg.wait_for_timeout(500)
        ok(await pg.evaluate("P.input.src + P.input.ok + localStorage.getItem('play01.eingabe') + document.querySelector('dialog').open + !!document.querySelector('[data-go]')") == 'miditruemidifalsetrue', 'Keyboard am Kabel: verbunden, gemerkt, Aufgabe ist da')
        await geh(pg, '#k-frei')
        ok(not await pg.evaluate("document.querySelector('dialog').open"), 'Danach keine weitere Frage')
        await pg.context.close()
        pg = await neu(b, skripte=('window.__leer = 1', MIDI, MIKRO, SPRACHE))
        await geh(pg, '#k-lied-finde-cde')
        await pg.click('[data-wo=keys]')
        await pg.wait_for_timeout(600)
        ok(await pg.evaluate("P.input.src + localStorage.getItem('play01.eingabe')") == 'micmic', 'Kein Keyboard am Kabel: Mikrofon')
        await pg.context.close()
        pg = await neu(b, skripte=('window.__leer = 1; window.__nein = 1', MIDI, MIKRO, SPRACHE))
        await geh(pg, '#k-spiel-finden')
        await pg.click('[data-wo=keys]')
        await pg.wait_for_timeout(600)
        ok(await pg.evaluate("P.input.src + localStorage.getItem('play01.eingabe') + document.querySelector('dialog').open + document.querySelector('.kwo button').disabled") == 'touchnulltruefalse', 'Mikrofon verboten: Hinweis, Frage bleibt offen, nichts gemerkt')
        await pg.click('[data-wo=touch]')
        await pg.wait_for_timeout(400)
        ok(await pg.evaluate("localStorage.getItem('play01.eingabe') + document.querySelector('dialog').open + !!document.querySelector('[data-go]')") == 'touchfalsetrue', 'Bildschirm gewählt: gemerkt, Aufgabe ist da')
        await pg.context.close()
        pg = await neu(b)
        await geh(pg, '#k-lied-finde-cde')
        await pg.click('dialog .x')
        await pg.wait_for_timeout(400)
        ok(await pg.evaluate("String(localStorage.getItem('play01.eingabe')) + !!document.querySelector('[data-go]')") == 'nulltrue', 'Frage geschlossen: Aufgabe startet, nichts gemerkt')
        await geh(pg, '#start')
        await geh(pg, '#k-lied-finde-cde')
        ok(not await pg.evaluate("document.querySelector('dialog').open"), 'Nach dem Schließen nicht noch einmal gefragt')
        await pg.reload()
        await pg.wait_for_timeout(600)
        ok(await pg.evaluate("document.querySelector('dialog').open"), 'Beim nächsten Öffnen der App fragt sie wieder, auch direkt in einer Aufgabe')
        await geh(pg, '#start')
        ok(await pg.evaluate("!document.querySelector('dialog').open && !document.querySelector('[data-go]')"), 'Zurück während der Frage: Startseite bleibt')
        await pg.context.close()
        pg = await neu(b, 'caro')
        await geh(pg, '#song-ode1')
        ok(not await pg.evaluate("document.querySelector('dialog').open"), 'Caro wird nicht gefragt')
        await pg.context.close()

        # 2. Nächste Aufgabe, vorgelesene Hilfe, Sprechblase
        pg = await neu(b, eingabe='midi')
        await pg.evaluate("P.input.midi(); P.s.kid.stars = { 'finde-cde': 1 }; P.save()")
        await geh(pg, '#k-lied-finde-fuenf')
        await pg.click('[data-go]')
        await pg.wait_for_timeout(300)
        await pg.evaluate("__sag.length = 0; const f = P.input.want[1] === 60 ? 62 : 60; __n(f); __f(f);")
        await pg.wait_for_timeout(200)
        ok(await pg.evaluate('__sag.length') == 0, 'Erster Fehler: nur Text, kein Vorlesen')
        await pg.evaluate("const f = P.input.want[1] === 60 ? 62 : 60; __n(f); __f(f);")
        await pg.wait_for_timeout(200)
        await pg.wait_for_timeout(500)
        ok(await pg.evaluate("__sag.length === 1 && document.querySelector('.pw-blase').classList.contains('an') && document.querySelector('.pw-blase p').textContent === __sag[0]"), 'Zweiter Fehler: Picos Hilfe steht da und ist zu hören', await pg.evaluate('__sag'))
        await pg.evaluate("__sag.length = 0; document.querySelector('.pw-zu').click()")
        await pg.click('.pw-pico')
        await pg.wait_for_timeout(500)
        ok(await pg.evaluate("__sag.length === 1 && document.querySelector('.pw-blase').classList.contains('an') && document.querySelector('.pw-blase p').textContent === __sag[0]"), 'Hilfe-Knopf: Text und Stimme')
        await geh(pg, '#start')
        await geh(pg, '#k-lied-finde-fuenf')
        await spiel_durch(pg)
        ok(await pg.evaluate("[...document.querySelectorAll('.ask .row button')].map((x) => x.innerText).join('|')") == 'Noch mal|Nächste Aufgabe', 'Spiel geschafft: „Noch mal“ und „Nächste Aufgabe“', await pg.evaluate("document.querySelector('.ask').innerText"))
        ok(not await pg.evaluate("document.querySelector('.pw-blase').classList.contains('an')"), 'Picos Sprechblase verdeckt die Sterne nicht')
        await bild(pg, 'ende-spiel-ipad')
        await pg.click('.ask [data-w]')
        await pg.wait_for_timeout(500)
        ziel = await pg.evaluate('location.hash')
        ok(ziel.startswith('#k-lied-') and ziel != '#k-lied-finde-fuenf' and await pg.evaluate("!!document.querySelector('.studio.kids')"), 'Nächste Aufgabe öffnet sich', ziel)
        await pg.context.close()
        pg = await neu(b, eingabe='touch')
        await pg.evaluate("P.s.kid.stars = { 'finde-cde': 1 }; P.save()")
        await geh(pg, '#k-lied-finde-fuenf')
        await spiel_durch(pg, 'touch')
        ok(await pg.evaluate("[...document.querySelectorAll('.ask .row button')].map((x) => x.innerText).join('|')") == 'Fertig|Noch mal|Keyboard verbinden', 'Getippt: „Keyboard verbinden“ statt nächster Aufgabe')
        await pg.click('.ask [data-ein]')
        ok(await pg.evaluate("document.querySelector('dialog').open"), '„Keyboard verbinden“ öffnet die Auswahl')
        await pg.context.close()

        # 3. Knöpfe auf jedem Bildschirm sichtbar: Start und Ende, jede Aufgabe des Wegs
        for g in GROESSEN:
            n = f'{g[0]}×{g[1]}'
            pg = await neu(b, 'emma', eingabe='touch', groesse=g)
            await pg.evaluate("P.s.kid.offen = 1; P.save()")
            schlecht, anzahl = [], 0
            for h in ALLE:
                await geh(pg, h, 160)
                sel = '.kres .row button' if await pg.evaluate("!!document.querySelector('.kres .row')") else '.ask .row button'
                if not await pg.evaluate("(s) => !!document.querySelector(s)", sel):
                    continue
                anzahl += 1
                r = await pg.evaluate(SICHTBAR, sel)
                if r:
                    schlecht.append((h, r))
            ok(anzahl > 8 and not schlecht, f'{n}: „Los geht’s“ in {anzahl} Aufgaben ganz sichtbar', schlecht)
            await geh(pg, '#k-lied-finde-cde')
            await bild(pg, f'start-{g[0]}x{g[1]}')
            await pg.evaluate('P.input.midi()')
            await spiel_durch(pg)
            await bild(pg, f'endespiel-{g[0]}x{g[1]}')
            r = await pg.evaluate(SICHTBAR, '.ask .row button')
            ok(not r, f'{n}: Knöpfe am Ende eines Spiels ganz sichtbar', r)
            await pg.context.close()
        # Ende eines Lieds mit drei Sternen, neuem Sticker und langem Text
        for g in GROESSEN:
            n = f'{g[0]}×{g[1]}'
            pg = await neu(b, 'emma', eingabe='midi', groesse=g)
            await pg.evaluate('P.s.kid.offen = 1; P.save(); P.input.midi()')
            await geh(pg, '#k-lied-treppe')
            await pg.evaluate("(() => { const b = document.querySelector('[data-i=los]'); if (b) b.click(); })()")
            for _ in range(160):
                if await pg.evaluate("!!document.querySelector('.kres .ksterne')"):
                    break
                await pg.evaluate("P.input.want.slice().forEach((m) => { __n(m); __f(m); })")
                await pg.wait_for_timeout(120)
            r = await pg.evaluate(SICHTBAR, '.kres .row button')
            ok(not r and await pg.evaluate("!!document.querySelector('.kres [data-x=weiter]')"), f'{n}: Lied geschafft, alle Knöpfe sichtbar, mit „Nächste Aufgabe“', r)
            await bild(pg, f'ende-{g[0]}x{g[1]}')
            await pg.context.close()

        # 3b. Weltkarte öffnet bei der aktuellen Insel, ein Tipp führt hinein. Gesperrte Aufgaben antworten. Ein Wort für eine Sache
        INSEL = """() => { const b = document.querySelector('.wk-insel.aktiv'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [b.dataset.w, r.top >= 0 && r.bottom <= innerHeight && b.contains(e) && document.querySelector('.wk-karte').scrollTop === 0 && r.bottom <= document.querySelector('.wk-karte').getBoundingClientRect().bottom, !!b.querySelector('.wk-hin').offsetParent, Math.round(r.top), Math.round(r.bottom)]; }"""
        for wer, sterne, soll in (('emma', [], '0'), ('leni', [], '0'), ('emma', ['zwei-drei', 'finde-fuenf', 'treppe', 'haenschen1'], '1')):
            for g in GROESSEN:
                pg = await neu(b, wer, eingabe='midi', groesse=g)
                await pg.evaluate("(l) => { P.s.kid = P.s.kid || { stars: {}, games: {} }; l.forEach((x) => { P.s.kid.stars[x] = 1; }); P.save(); }", sterne)
                await geh(pg, '#weltkarte', 700)
                r = await pg.evaluate(INSEL)
                if g[1] >= 600:  # im Querformat am iPhone ist die Insel höher als der Platz neben der Leiste
                    ok(r[0] == soll and r[1] and r[2], f'{g[0]}×{g[1]} {wer}: Weltkarte zeigt die aktuelle Insel mit Startzeichen', r)
                await bild(pg, f'karte-{wer}{soll}-{g[0]}x{g[1]}')
                if g == (390, 844):
                    await pg.evaluate("document.querySelector('.wk-insel[data-w=\"4\"]').click()")
                    ok(await pg.evaluate("location.hash") == '#weltkarte' and await pg.locator('.wk-zu').count() == 1, f'{wer}: Eine gesperrte Insel bleibt zu')
                    await pg.evaluate("document.querySelector('.wk-insel.aktiv').click()")
                    ok(await pg.evaluate("location.hash") == '#weltkarte', f'{wer}: Der erste Tipp wählt die Insel')
                    await pg.evaluate("document.querySelector('.wk-insel.aktiv').click()")
                    await pg.wait_for_timeout(300)
                    ok((await pg.evaluate("location.hash")).startswith('#k-welt-'), f'{wer}: Der zweite Tipp führt hinein')
                await pg.context.close()
        for wer, erste in (('emma', 'zwei-drei'), ('leni', 'k-hoch-tief')):
            for g in ((1180, 820), (820, 1180), (390, 844), (375, 667)):
                pg = await neu(b, wer, eingabe='midi', groesse=g)
                await geh(pg, '#k-welt-toninsel')
                n = await pg.locator('[data-zu]').count()
                await pg.locator('[data-zu]').last.click()
                await pg.wait_for_timeout(900)
                r = await pg.evaluate("""() => { const im = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, z = document.querySelector('.leuchtet'), s = document.querySelector('.wk-pz'); return [z && z.getAttribute('href'), !!z && im(z), im(s), s.innerText.trim(), __sag.slice(-1)[0], __geraet.length, location.hash, z.getBoundingClientRect().top >= s.getBoundingClientRect().bottom || g(z, s)]; function g(a, b) { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.bottom <= y.top; } }""")
                satz = 'Hier ist noch zu. Spiel zuerst die Aufgabe, die leuchtet!'
                ok(n >= 3 and r[0] == '#k-lied-' + erste and r[1] and r[2] and r[3] == satz and (r[4] != satz if wer == 'emma' else r[4] == satz) and r[5] == 0 and r[6] == '#k-welt-toninsel' and r[7], f'{g[0]}×{g[1]} {wer}: Tipp auf eine gesperrte Aufgabe, Pico erklärt es, die richtige leuchtet', r)
                await bild(pg, f'zu-{wer}-{g[0]}x{g[1]}')
                await pg.context.close()
        for wer in ('emma', 'leni'):
            pg = await neu(b, wer, eingabe='midi')
            ok('DEINE NÄCHSTE AUFGABE' in (await pg.inner_text('.kgo')).upper(), f'{wer}: Ein Suchspiel heißt nicht Lied', await pg.inner_text('.kgo'))
            await pg.evaluate("P.s.kid.offen = 1; P.save()")
            schlecht = []
            for h in ['#start', '#weltkarte', '#lieder', '#spiele', '#sticker', '#eltern'] + ['#k-welt-' + x for x in await pg.evaluate("P.WELTEN.map((w) => w.id)")]:
                await geh(pg, h, 250)
                w = await pg.evaluate("(document.querySelector('main') || document.body).innerText.match(/\\S*(mission|station|abschlusslied)\\S*/gi)")
                if w:
                    schlecht.append((h, w))
            ok(not schlecht, f'{wer}: überall „Aufgabe“ und „Lied“, keine Mission oder Station', schlecht)
            await pg.context.close()

        # 4. Knopfschrift: Kontrast mindestens 4,5 : 1 auf Kupfer
        KONTRAST = """(sel) => { const L = (c) => { const a = c.match(/[\\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
        const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent); if (!e) return 0; const s = getComputedStyle(e), a = L(s.backgroundColor), b = L(s.color); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }"""
        for wer, seite, sel in (('caro', 'pianova/#song-ode1', '.demo'), ('caro', 'pianova/#lektion-n1', '.btn'), ('caro', 'pianova/#songs', '.pl'), ('marcel', '#/einstellungen', '.btn.amber'), ('marcel', '#/pentatonik', '.ph-play')):
            pg = await neu(b, wer)
            await pg.goto(BASE + seite)
            await pg.wait_for_timeout(500)
            k = await pg.evaluate(KONTRAST, sel)
            ok(k >= 4.5, f'Knopfschrift {seite} {sel}: Kontrast {k:.1f} : 1', k)
            await pg.context.close()
        await b.close()
    print('\n' + (f'{len(FEHLER)} Fehler' if FEHLER else 'Alles in Ordnung'))
    sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
