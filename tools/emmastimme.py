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
        r = await pg.evaluate("""async () => { const p = await P.stimmeLaden(), c = new OfflineAudioContext(1, 1, 24000), aus = []; for (const s of P.emmaTexte()) { const x = p.ix[s], d = x ? (await c.decodeAudioData(p.daten.slice(x[0], x[0] + x[1]))).duration : 0; if (d < .15 || d > 2.2 + s.length * .11) aus.push([s, d]); } return aus; }""")
        ok(not r, 'Alle Aufnahmen vollständig', r); ok(not await pg.evaluate('__geraet'), 'Nie die Stimme des Geräts', await pg.evaluate('__geraet')); await pg.context.close()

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
