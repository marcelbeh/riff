#!/usr/bin/env python3
"""PLAY 01: Test der Jahreszeiten-Specials im Kinderbereich. Stellt die Uhr und prüft, welches Special erscheint.

  python3 tools/feste.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
"""
import asyncio
import datetime as dt
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
BILDER = sys.argv[2] if len(sys.argv) > 2 else ''
FEHLER = []
TAGE = [('2027-01-06', 'weihnachten'), ('2027-01-07', 'winter'), ('2027-01-27', 'winter'), ('2027-01-28', 'karneval'), ('2027-02-08', 'karneval'), ('2027-02-09', 'karneval'), ('2027-02-10', 'winter'), ('2027-02-28', 'winter'),
        ('2027-03-01', 'fruehling'), ('2027-03-13', 'fruehling'), ('2027-03-14', 'ostern'), ('2027-03-28', 'ostern'), ('2027-04-04', 'ostern'), ('2027-04-05', 'fruehling'), ('2027-05-31', 'fruehling'), ('2027-06-01', 'sommer'),
        ('2027-08-31', 'sommer'), ('2027-09-01', 'herbst'), ('2027-10-24', 'herbst'), ('2027-10-25', 'martin'), ('2027-11-11', 'martin'), ('2027-11-13', 'herbst'), ('2027-11-27', 'herbst'), ('2027-11-28', 'weihnachten'),
        ('2028-02-29', 'karneval'), ('2028-03-01', 'fruehling'), ('2026-12-24', 'weihnachten')]
OSTERN = {2025: '4-20', 2026: '4-5', 2027: '3-28', 2028: '4-16', 2029: '4-1', 2030: '4-21', 2038: '4-25'}


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:400]}'))
    if not bed:
        FEHLER.append(text)


async def seite(b, tag, wer='emma', groesse=(1180, 820), stand=None):
    c = await b.new_context(viewport={'width': groesse[0], 'height': groesse[1]}, timezone_id='Europe/Berlin', locale='de-DE')
    await c.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")
    pg = await c.new_page()
    pg.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
    await pg.clock.install(time=dt.datetime.fromisoformat(tag + 'T10:00:00+01:00'))
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'[data-wer={wer}]')
    await pg.wait_for_function("window.P && P.fest && document.querySelector('.kfest')")
    if stand:
        await pg.evaluate(stand + '; P.save()')
        await pg.evaluate("location.hash = '#lieder'")
        await pg.evaluate("location.hash = '#start'")
        await pg.wait_for_timeout(300)
    return pg


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg = await seite(b, '2026-12-24')
        falsch = await pg.evaluate("(l) => l.filter(([d, f]) => P.fest(new Date(d + 'T12:00')).id !== f).map(([d, f]) => d + ' ' + f + ' ist ' + P.fest(new Date(d + 'T12:00')).id)", TAGE)
        ok(not falsch, f'{len(TAGE)} Stichtage zeigen das richtige Special', falsch)
        o = await pg.evaluate("(l) => l.filter(([j, d]) => { const [m, t] = d.split('-').map(Number), s = new Date(j, m - 1, t); return P.fest(new Date(j, m - 1, t - 15)).id === 'ostern' || P.fest(s).id !== 'ostern' || P.fest(new Date(j, m - 1, t - 14)).id !== 'ostern' || P.fest(new Date(j, m - 1, t + 8)).id === 'ostern'; })", [[k, v] for k, v in OSTERN.items()])
        ok(not o, 'Ostern stimmt in sieben Jahren', o)
        luecke = await pg.evaluate("(() => { const l = []; for (let i = 0; i < 365 * 12; i++) { const d = new Date(2026, 0, 1 + i), f = P.fest(d); if (!P.festLieder(f.id).length || f.bis < d || P.fest(f.bis).id !== f.id || P.fest(new Date(f.bis.getFullYear(), f.bis.getMonth(), f.bis.getDate() + 1)).id === f.id) l.push(d.toDateString() + f.id + f.bis.toDateString()); } return l; })()")
        ok(not luecke, 'Zwölf Jahre lang jeden Tag ein Special, das Enddatum stimmt', luecke[:4])
        ok(await pg.evaluate("[...document.querySelectorAll('.kfest a')].map((a) => a.hash.slice(8)).join()") == 'morgen,gloeckchen,tannenbaum,schnee' and 'Bis 6. Januar' in await pg.inner_text('.kfest'), 'Heiligabend: vier Weihnachtslieder, offen bis 6. Januar', await pg.inner_text('.kfest'))
        ok(await pg.evaluate("document.querySelector('.kfuchs img').src.endsWith('pico-weihnachten.webp')"), 'Heiligabend: Pico trägt die Weihnachtsmütze')
        await pg.context.close()
        for tag, fest, lied in (('2027-01-15', 'winter', 'katze'), ('2027-02-04', 'karneval', 'augustin'), ('2027-04-20', 'fruehling', 'voegel'), ('2027-03-27', 'ostern', 'haeschen'), ('2027-07-10', 'sommer', 'sommer'), ('2027-09-20', 'herbst', 'waelder'), ('2027-11-08', 'martin', 'laterne')):
            pg = await seite(b, tag, 'leni', stand='P.s.kid = Object.assign(P.s.kid || {}, { besucht: "2026-12-01" })')
            text = await pg.inner_text('main')
            ok(await pg.get_attribute('.kfest', 'data-fest') == fest and await pg.evaluate("[...document.querySelectorAll('.kfest a')].map((a) => a.hash.slice(8)).join()") == lied and 'Weihnacht' not in text, f'{tag}: {fest} mit „{lied}“, keine Weihnachtslieder')
            ok(await pg.inner_text('.ktipp') == await pg.evaluate('P.fest().g'), f'{tag}: Pico kündigt das Special an', await pg.inner_text('.ktipp'))
            bild = await pg.evaluate("(() => { const i = document.querySelector('.kfuchs img'); return [i.src.split('/').pop(), i.naturalWidth]; })()")
            soll = f'pico-{fest}.webp' if fest in ('karneval', 'ostern', 'martin') else 'pico-begeistert.webp'
            ok(bild == [soll, 760], f'{tag}: Pico begrüßt mit {soll}', bild)
            await pg.click('[data-tipp]')
            nach = await pg.evaluate("document.querySelector('.kfuchs img').src.split('/').pop()")
            ok((nach == soll) or fest not in ('karneval', 'ostern', 'martin'), f'{tag}: beim nächsten Tipp dasselbe Kostüm', nach)
            await pg.evaluate("location.hash = '#lieder'")
            await pg.evaluate("location.hash = '#start'")
            await pg.wait_for_timeout(300)
            if BILDER:
                os.makedirs(BILDER, exist_ok=True)
                await pg.screenshot(path=f'{BILDER}/fest-{fest}.png')
            await pg.click('.kfest a')
            await pg.wait_for_timeout(500)
            r = await pg.evaluate("""async (id) => { const n = P.festLieder(P.fest().id)[0].song, s = P.build({ ...n, notes: undefined, id: 't' }), b = s.beats, voll = (s.end - (s.pick || 0)) / b, w = s.notes.map((x) => x.m); return [location.hash, Number.isInteger(voll) || Number.isInteger((s.end) / b), Math.min(...w), Math.max(...w), s.notes.length, s.r.split('|').slice(s.pick ? 1 : 0, -1).every((t) => Math.abs(P.line(t, 'r').len - b) < .001)]; }""", lied)
            ok(r[0] == '#k-lied-' + lied and r[1] and r[5] and r[2] >= 55 and r[3] <= 79, f'„{lied}“ startet, alle Takte sind voll', r)
            await pg.context.close()
        # Außerhalb der Zeit: weder Lied noch angefangene Stelle, aber Stern und Sticker bleiben
        pg = await seite(b, '2027-07-10', stand="P.s.kid = { stars: { tannenbaum: 2 }, games: {}, besucht: '2026-12-01' }; P.s.punkt = { h: '#k-lied-schnee', t: 'Leise rieselt der Schnee', wo: 'Takt 3' }")
        ok('schnee' not in await pg.get_attribute('.kgo', 'href'), 'Im Juli: keine angefangene Weihnachtsübung auf dem großen Knopf')
        await pg.evaluate("location.hash = '#k-lied-schnee'")
        await pg.wait_for_timeout(300)
        ok(await pg.evaluate('location.hash') == '#start', 'Im Juli: Weihnachtslied nicht über einen alten Link offen')
        await pg.evaluate("location.hash = '#sticker'")
        await pg.wait_for_timeout(300)
        a = await pg.inner_text('main')
        ok('O Tannenbaum' in a and 'Leise rieselt' not in a, 'Verdienter Sticker bleibt, fremde Jahreszeiten stehen nicht im Album')
        await pg.context.close()
        if BILDER:
            for g, n in (((393, 852), 'iphone'), ((1180, 820), 'ipad')):
                pg = await seite(b, '2026-12-24', groesse=g, stand='P.s.kid = Object.assign(P.s.kid || {}, { besucht: "2026-12-01" })')
                await pg.screenshot(path=f'{BILDER}/weihnachten-{n}.png', full_page=False)
                await pg.evaluate("location.hash = '#lieder'")
                await pg.wait_for_timeout(300)
                await pg.screenshot(path=f'{BILDER}/weihnachten-lieder-{n}.png')
                await pg.context.close()
        await b.close()
    print('\n' + (f'{len(FEHLER)} Fehler' if FEHLER else 'Das Jahr stimmt.'))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
