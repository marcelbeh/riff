#!/usr/bin/env python3
"""PLAY 01: Test, was Pico bei Emma laut sagt und was nur als Text dasteht.

  python3 tools/emmastimme.py [Basis-URL]
"""
import asyncio
import os
import sys

sys.argv[1:] = sys.argv[1:] or ['http://localhost:8123/riff/']
import kidsablauf as K  # noqa: E402
from kidsablauf import FEHLER, geh, neu, ok  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

# Wie Safari: Ton gibt es erst nach einem Tipp auf dieser Seite
SAFARI = """(() => { let frei = false; addEventListener('pointerdown', () => { frei = true; }, true); const A = window.AudioContext, r = A.prototype.resume, d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state');
Object.defineProperty(A.prototype, 'state', { get() { return frei ? d.get.call(this) : 'suspended'; } }); A.prototype.resume = function () { return frei ? r.call(this) : new Promise(() => {}); }; })()"""
WEG = "const f0 = window.fetch; window.fetch = (u, o) => (String(u).includes('stimme/') ? Promise.reject(new Error('weg')) : f0(u, o));"


async def sag(pg, t):
    await pg.evaluate('__sag.length = 0'); r = await pg.evaluate('(t) => P.sag(t)', t); return r, await pg.evaluate('__sag.slice()')


BLASE = "[__sag.slice(), document.querySelector('.pw-blase').classList.contains('an') ? document.querySelector('.pw-blase p').textContent : '', P.input.deaf]"
FALSCH = "() => { const w = P.input.want, m = Array.from({ length: 13 }, (_, i) => 60 + i).find((x) => !w.some((y) => (y - x) % 12 === 0)); __n(m); __f(m); return m; }"


async def frei(pg, s=9000):
    """Warten, bis eine Taste zählt: nichts wird vorgespielt, Pico schweigt"""
    await pg.wait_for_function("!P.input.deaf && P.input.want.length && !/Fast! Hör/.test(document.querySelector('.stat').textContent)", timeout=s)


async def auf(pg, id):
    await geh(pg, '#start'); await geh(pg, '#k-lied-' + id, 600)
    for q in ('[data-weg]', '[data-i=los]', '.kvorher [data-los]', '[data-go]'):
        if await pg.locator(q).count():
            await pg.click(q); await pg.wait_for_timeout(400)
    await pg.evaluate('P.still(); __sag.length = 0')


async def hilfe(b):
    """Vorgabe vom 28.12.2026: erster Fehler nur Text, wiederholte Fehler und Tipp auf Pico laut"""
    pg = await neu(b, 'emma', eingabe='midi'); await pg.evaluate("P.input.midi(); Object.assign(P.s.kid, { offen: true, hb: 1, flug: 1, rakete: 1, stars: { 'noten-cde': 1, 'w-sprung': 1 } }); P.save()"); await pg.reload(); await pg.wait_for_timeout(900); await pg.evaluate('P.input.midi()')
    # In der Aufgabe: Art, Nummer des Fehlers mit lauter Hilfe
    for id, art, ab in (('treppe', 'Lied', 3), ('finde-fuenf', 'Taste finden', 2), ('zwei-drei', 'Tastengruppen', 2), ('melodie-echo', 'Echo', 2), ('noten-cde', 'Noten lesen', 2), ('w-sprung', 'Schritt oder Sprung', 2)):
        await auf(pg, id)
        for n in range(1, ab + 1):
            await frei(pg); await pg.evaluate(FALSCH); await pg.wait_for_timeout(600); l, t, taub = await pg.evaluate(BLASE)
            if n == 1:
                ok(not l and t, f'{art}: erster Fehler, nur Text', [l, t])
            elif n < ab:
                ok(not l, f'{art}: Fehler {n}, noch still', l)
        ok(len(l) == 1 and l[0] == t and taub == 'stimme', f'{art}: Fehler {ab}, Hilfe laut, Text und Stimme gleich', [l, t, taub])
        if id == 'melodie-echo':
            ok(await pg.evaluate("document.querySelector('.stat').textContent") != 'Hör gut zu', 'Echo: Pico redet nicht in die Töne hinein'); await pg.wait_for_function("P.input.deaf === true", timeout=12000); ok(True, 'Echo: danach kommen die Töne noch einmal'); await frei(pg)
        else:
            await pg.evaluate("() => { const w = P.input.want.slice(), l = w.length === 3 ? [w[1]] : w.slice(0, document.querySelector('.kgruppe') ? 99 : 1); l.forEach((m) => { __n(m); __f(m); }); }"); await pg.wait_for_timeout(150)
            if id not in ('zwei-drei', 'w-sprung'):
                ok(await pg.evaluate('P.input.deaf') is False, f'{art}: richtiger Ton, Pico hört auf zu reden')
        await auf(pg, id); await frei(pg); await pg.click('.pw-pico'); await pg.wait_for_timeout(500); l, t, _ = await pg.evaluate(BLASE); note = await pg.evaluate("(document.querySelector('.knote') || {}).textContent || ''")
        ok(len(l) == 1 and (l[0] == t or l[0][:-1] in note), f'{art}: Tipp auf Pico, Hilfe laut', [l, t, note])
        if t:
            await pg.wait_for_timeout(200); await pg.click('.pw-pico'); await pg.wait_for_timeout(100); ok(await pg.evaluate('P.input.deaf') is False, f'{art}: zweiter Tipp, Pico ist still')

    # Im Takt redet Pico nach Fehlern nicht in die Musik, nur auf Wunsch
    await auf(pg, 'takt1'); await pg.click('.play'); await pg.wait_for_timeout(300); await pg.evaluate("for (let i = 0; i < 4; i++) { __n(71); __f(71); }"); await pg.wait_for_timeout(500); l, _, _ = await pg.evaluate(BLASE); ok(not l, 'Im Takt: nach Fehlern still', l)
    await pg.click('.pw-pico'); await pg.wait_for_timeout(500); l, _, _ = await pg.evaluate(BLASE); ok(len(l) == 1, 'Im Takt: Tipp auf Pico, Hilfe laut', l)

    # Sternenreise, „Marsch oder Walzer?“: Hilfe passt zur Runde und wartet, bis fertig vorgespielt ist
    id = await pg.evaluate("P.STERNENWEG.find((x) => x.runden && x.runden(1)[0].a === 'wahl').id"); await auf(pg, id); await pg.wait_for_function('P.input.deaf === true', timeout=9000); await pg.click('.pw-pico'); await pg.wait_for_timeout(300); l, t, _ = await pg.evaluate(BLASE)
    ok(not l and 'Noch mal hören' in t, 'Runden: Tipp beim Vorspielen, erst nur Text', [l, t]); await pg.wait_for_function('__sag.length', timeout=12000); ok(await pg.evaluate(BLASE + '[0][0]') == t, 'Runden: danach laut')

    # Hilfesätze sind nur als Hilfe laut, Gewöhnliches bleibt Text
    await pg.evaluate('P.still(); __sag.length = 0'); r = await pg.evaluate("P.sag('Hör genau hin.')"); ok(not r and not await pg.evaluate('__sag.length'), 'Hilfesatz als Übungsanweisung: bleibt Text')
    r = await pg.evaluate("P.hilf('Finde das G.')"); ok(not r and not await pg.evaluate('__sag.length'), 'Übungsanweisung über den Hilfe-Weg: bleibt Text')
    await pg.evaluate("P.s.vorlesen = false"); await auf(pg, 'finde-fuenf'); await pg.click('.pw-pico'); await pg.wait_for_timeout(400); l, t, _ = await pg.evaluate(BLASE); ok(not l and t, 'Pico ausgeschaltet: Hilfe nur als Text', [l, t])
    ok(not await pg.evaluate('__geraet'), 'Hilfe nie mit der Stimme des Geräts'); await pg.context.close()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
        alles = (K.MIDI, K.MIKRO, K.SPRACHE)

        pg = await neu(b, 'emma', eingabe='midi'); await pg.wait_for_timeout(600)
        l = await pg.evaluate('__sag'); ok(len(l) == 1 and l[0].split('!')[0] in ('Guten Morgen', 'Hallo', 'Guten Abend'), 'Begrüßung kommt von selbst', l)
        await geh(pg, '#lieder'); await geh(pg, '#start', 900); ok(await pg.evaluate('__sag.length') == 1, 'Zurück auf der Startseite: keine zweite Begrüßung')
        for t, soll in (('Guten Morgen Emma! Schön, dass du wieder da bist! Heute wartet „Bruder Jakob“ auf dich.', 'Guten Morgen! Schön, dass du wieder da bist!'),
                        ('Das klappt schon richtig gut! Morgen zeigst du es mir ganz ohne Licht. Du hast einen neuen Sticker.', 'Das klappt schon richtig gut! Du hast einen neuen Sticker.'),
                        ('Wow, das ging heute schon viel leichter! Letztes Mal 5, jetzt 8.', 'Wow, das ging heute schon viel leichter!')):
            r, l = await sag(pg, t); ok(r and l == [soll], f'Laut: {soll}', l)
        for t in ('Finde das G. G wie Giraffe.', 'Jetzt im Takt! Drück auf Start und spiel mit, wenn die Töne unten ankommen.'):
            await pg.evaluate('P.still()'); r, l = await sag(pg, t); ok(not r and not l and await pg.evaluate('P.input.deaf') is False, f'Nur Text: {t}', l)

        # Lob klingt aus, wenn danach nur Text kommt
        await pg.evaluate("P.sag('Das hast du ganz alleine geschafft!')"); await pg.evaluate("P.sag('Finde das G.')"); ok(await pg.evaluate('P.input.deaf') == 'stimme', 'Text zum Lesen schneidet das Lob nicht ab')
        await pg.evaluate('P.still(true)'); ok(await pg.evaluate('P.input.deaf') is False, 'Neue Ansicht beendet das Lob')

        # Aufgabe: Text steht da, Lob am Ende ist zu hören
        await pg.evaluate("P.input.midi(); P.s.kid.stars = { 'finde-cde': 1 }; P.save()"); await geh(pg, '#k-lied-finde-fuenf'); await pg.evaluate('__sag.length = 0'); await pg.click('[data-go]'); await pg.wait_for_timeout(300)
        ok(await pg.evaluate("__sag.length === 0 && /^Finde das/.test(document.querySelector('.ask p').textContent)"), 'Aufgabe: steht als Text da, wird nicht vorgelesen'); await geh(pg, '#start'); await geh(pg, '#k-lied-finde-fuenf'); await K.spiel_durch(pg); await pg.wait_for_timeout(400)
        l = await pg.evaluate('__sag'); ok(len(l) == 1 and l[0].startswith('Wow, ganz sicher!') and l[0].endswith('Du hast einen neuen Sticker.'), 'Aufgabe geschafft: Pico lobt laut', l)

        # Neue Welt: einmal ansagen
        await pg.evaluate("P.s.kid.stars = Object.fromEntries(['zwei-drei', 'finde-fuenf', 'treppe', 'haenschen1'].map((x) => [x, 2])); P.s.kid.welten = { toninsel: 1 }; P.save(); __sag.length = 0"); await geh(pg, '#weltkarte', 900)
        l = await pg.evaluate('__sag'); ok(l == ['Juhu, ein neuer Weg ist frei! Im Rhythmuswald warten neue Aufgaben.'], 'Neue Welt wird angesagt', l); await geh(pg, '#start'); await geh(pg, '#weltkarte', 900); ok(await pg.evaluate('__sag.length') == 1, 'Aber nur einmal')

        # Alle Aufnahmen lassen sich abspielen und sind so lang, wie ein Satz sein darf
        r = await pg.evaluate("""async () => { const p = await P.stimmeLaden(), c = new OfflineAudioContext(1, 1, 24000), aus = []; for (const s of [...P.emmaTexte(), ...P.emmaHilfe()]) { const x = p.ix[s], d = x ? (await c.decodeAudioData(p.daten.slice(x[0], x[0] + x[1]))).duration : 0; if (d < .15 || d > 2.2 + s.length * .11) aus.push([s, d]); } return aus; }""")
        ok(not r, 'Alle Aufnahmen vollständig', r); ok(not await pg.evaluate('__geraet'), 'Nie die Stimme des Geräts', await pg.evaluate('__geraet')); await pg.context.close()

        await hilfe(b)

        # Safari: still bis zum ersten Tipp, dann Begrüßung, auch wenn der Tipp gleich in eine Aufgabe führt
        pg = await neu(b, 'emma', eingabe='touch', skripte=(*alles, SAFARI)); await pg.wait_for_timeout(1200); ok(await pg.evaluate('__sag.length') == 0, 'Safari: vor dem ersten Tipp still')
        await pg.click('.kgo'); await pg.wait_for_timeout(700); ok(await pg.evaluate("__sag.length === 1 && P.input.deaf === 'stimme' && location.hash.startsWith('#k-lied-')"), 'Safari: Begrüßung beim ersten Tipp, sie klingt in der Aufgabe aus', await pg.evaluate('[__sag, P.input.deaf, location.hash]'))
        await geh(pg, '#start'); await pg.click('.ktipp'); await pg.wait_for_timeout(700); ok(await pg.evaluate('__sag.length') == 1, 'Safari: danach keine zweite Begrüßung'); await pg.context.close()

        # Ausgeschaltet oder Datei fehlt: still, nie eine zweite Stimme
        pg = await neu(b, 'emma', eingabe='midi', skripte=(*alles, WEG)); await pg.wait_for_timeout(600); r, l = await sag(pg, 'Super gemacht!'); ok(not r and not l and await pg.evaluate('P.input.deaf') is False, 'Aufnahmen nicht erreichbar: still', l); await pg.context.close()
        pg = await neu(b, 'emma', eingabe='midi'); await pg.evaluate("P.s.vorlesen = false; P.save(); sessionStorage.removeItem('play01.begruesst')"); await pg.reload(); await pg.wait_for_timeout(900); ok(await pg.evaluate('P.wer') == 'emma' and await pg.evaluate('__sag.length') == 0, 'Pico ausgeschaltet: keine Begrüßung')
        await geh(pg, '#eltern'); ok('Aufgaben stehen als Text da' in await pg.inner_text('.opts'), 'Für Eltern: Schalter erklärt, was Emma hört'); await pg.context.close()

        # Leni bleibt, wie es war
        pg = await neu(b, 'leni', eingabe='midi'); await pg.wait_for_timeout(600); ok(await pg.evaluate('__sag.length') == 0, 'Leni: keine Begrüßung von selbst, wie bisher'); r, l = await sag(pg, 'Finde das G. G wie Giraffe.'); ok(r and l == ['Finde das G. G wie Giraffe.'] and not await pg.evaluate('__geraet'), 'Leni: Aufgaben werden weiter vorgelesen', l); await pg.context.close()
        await b.close()
    print('\nEmmas Stimme in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER)); sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
