#!/usr/bin/env python3
"""PLAY 01: Test des großen Lernwegs (Emma): Entdecken, Üben, Zeigen. Weiter geht es erst, wenn es sitzt, und höchstens zwei neue Aufgaben am Tag.

  python3 tools/emmaweg.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
import kidsablauf as K

ok, neu, geh, bild = K.ok, K.neu, K.geh, K.bild
# Spielt bis zum Ergebnis. jeder: bei jedem n-ten Ton zuerst eine falsche Taste. Merkt sich, wie oft vor dem ersten Fehler Tasten leuchteten
SPIEL = """async (jeder) => { const w = (ms) => new Promise((f) => setTimeout(f, ms)), t0 = Date.now(); let i = 0, hell = 0, nach = 0;
const lauf = document.querySelector('.studio.imtakt .play'); if (lauf && !lauf.hidden) lauf.click();
while (Date.now() - t0 < 100000 && !document.querySelector('.over.on .kres:not(.kintro), .ask .ksterne')) { const l = (P.input.want || []).slice(); if (l.length && !P.input.deaf) { i++; const an = () => Object.values(window.__marks || {}).length;
  const m = document.querySelector('.kspiel') ? [l.length === 3 ? l[1] : l[0]] : l; if (an()) hell++;
  if (jeder && i % jeder === 0) { const f = m[0] + (P.isWhite(m[0] + 1) ? 1 : 2) + 12; __n(f); __f(f); await w(50); if (an()) nach++; }
  m.forEach((x) => __n(x)); await w(15); m.forEach((x) => __f(x)); if (document.querySelector('.kspiel')) await w(1080); } await w(60); }
await w(150); return { hell, nach, i, text: (document.querySelector('.over.on .kres') || document.querySelector('.ask')).innerText }; }"""
MARKS = "(() => { const k = P.kbd; P.kbd = (...a) => { const r = k(...a), m = r.mark; r.mark = (x) => { window.__marks = x; return m(x); }; return r; }; })()"
LOS = "(() => { const b = document.querySelector('.kintro [data-i=los], [data-go]'); if (b) b.click(); })()"
STERNE = "(id) => P.s.kid.stars[id] || 0"
WEG = ['finde-fuenf', 'treppe', 'haenschen1', 'takt1', 'takt2', 'takt3', 'jakob', 'melodie-echo', 'frosch', 'neues-a', 'entchen', 'links', 'akkord1', 'akkord2']


async def spiele(pg, id, jeder=0):
    if id:
        await geh(pg, '#start'); await geh(pg, '#k-lied-' + id)
    await pg.evaluate(LOS); await pg.wait_for_timeout(250)
    r = await pg.evaluate(SPIEL, jeder); await pg.wait_for_timeout(500); return r


async def stand(pg, stars, **kid):
    await pg.evaluate("([s, k]) => { P.s.kid = Object.assign({ stars: s, games: {} }, k); P.s.punkt = null; P.save(); }", [stars, kid]); await geh(pg, '#sticker'); await geh(pg, '#start')


async def offen(pg, id, welt):
    await geh(pg, '#k-welt-' + welt); return await pg.locator(f'a.kli[href="#k-lied-{id}"]').count() == 1


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await neu(b, 'emma', eingabe='midi'); await pg.evaluate(MARKS); await pg.evaluate('P.input.midi()')
        # 1. Drei Schritte an einem Stück
        await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3})
        r = await spiele(pg, 'treppe', 2); ok(await pg.evaluate(STERNE, 'treppe') == 1 and r['hell'] >= 20, 'Entdecken: Tasten leuchten, Durchspielen reicht für den ersten Stern', r); await bild(pg, 'schritt1-ende')
        ok('Das kannst du jetzt' not in r['text'] and 'Jetzt üben' in r['text'] and 'Nächste Aufgabe' not in r['text'], 'Nach dem Entdecken geht es ans Üben, nicht zur nächsten Aufgabe', r['text'])
        ok(not await offen(pg, 'haenschen1', 'toninsel'), 'Mit einem Stern bleibt die nächste Aufgabe zu')
        r = await spiele(pg, 'treppe', 2); ok(await pg.evaluate(STERNE, 'treppe') == 1 and 'Fast!' in r['text'], 'Üben mit vielen Fehlern: noch einmal, der Stern bleibt', r)
        ok(r['hell'] == 0 and r['nach'] > 5, 'Üben: dunkel bis zum ersten Fehler, dann leuchtet die Taste', r); await bild(pg, 'schritt2-fast')
        r = await spiele(pg, 'treppe', 9); ok(await pg.evaluate(STERNE, 'treppe') == 2 and 'Jetzt zeigen' in r['text'], 'Üben mit wenigen Fehlern: zweiter Stern', r)
        await pg.click('[data-x=schritt]'); await pg.wait_for_timeout(500); ok(await pg.inner_text('.stat') == 'Du bist dran', 'Zeigen: Der Ton wird nicht verraten', await pg.inner_text('.stat')); await bild(pg, 'schritt3')
        r = await spiele(pg, None, 9); ok(await pg.evaluate(STERNE, 'treppe') == 3 and r['hell'] == 0 and r['nach'] == 0, 'Zeigen: ohne Licht, dritter Stern', r)
        ok('Das sitzt' in r['text'] and 'Das kannst du jetzt' in r['text'] and 'Nächste Aufgabe' in r['text'], 'Erst jetzt: „Das kannst du jetzt“ und „Nächste Aufgabe“', r['text']); await bild(pg, 'schritt3-ende')
        # 2. Höchstens zwei neue Aufgaben am Tag
        await spiele(pg, 'haenschen1'); await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3, 'treppe': 3, 'haenschen1': 2}, neuAm=await pg.evaluate('P.s.kid.neuAm'))
        ok(len(await pg.evaluate('P.s.kid.neuAm')) == 2, 'Zwei neue Aufgaben gemerkt', await pg.evaluate('P.s.kid.neuAm'))
        r = await spiele(pg, 'haenschen1'); ok('Morgen geht die Reise weiter' in r['text'] and 'Nächste Aufgabe' not in r['text'] and 'Zu den Liedern' in r['text'], 'Nach zwei neuen Aufgaben: Morgen geht es weiter', r['text']); await bild(pg, 'tag-voll')
        ok(not await offen(pg, 'takt1', 'rhythmuswald') and 'Morgen geht es hier weiter' in await pg.inner_text('main'), 'Die dritte neue Aufgabe wartet bis morgen'); await bild(pg, 'welt-morgen')
        await pg.locator('[data-zu]').first.click(); await pg.wait_for_timeout(300); ok('Morgen' in await pg.inner_text('.wk-pz'), 'Pico erklärt es')
        await geh(pg, '#lieder'); ok(await pg.locator('a.kli[href="#k-lied-lamm"]').count() == 1, 'Lieder zum freien Spielen bleiben offen')
        await pg.evaluate("Object.keys(P.s.kid.neuAm).forEach((k) => { P.s.kid.neuAm[k] = '2026-01-01'; }); P.s.kid.warm = ''; P.save()"); await geh(pg, '#start')
        ok('AUFWÄRMEN' in (await pg.inner_text('.kgo')).upper() and await offen(pg, 'takt1', 'rhythmuswald'), 'Am nächsten Tag: erst aufwärmen, die neue Aufgabe ist offen', await pg.inner_text('body')); await geh(pg, '#start'); await bild(pg, 'aufwaermen')
        ziel = await pg.get_attribute('.kgo', 'href'); await spiele(pg, ziel.replace('#k-lied-', '')); await geh(pg, '#start'); ok(await pg.get_attribute('.kgo', 'href') == '#k-lied-takt1', 'Nach dem Aufwärmen kommt die neue Aufgabe', await pg.get_attribute('.kgo', 'href'))
        # 3. Im Takt: erst Ton für Ton, dann zählt nur der Takt
        r = await spiele(pg, 'takt1'); ok(await pg.evaluate(STERNE, 'takt1') == 1 and 'langsam im Takt' in r['text'], 'Takt-Aufgabe beginnt Ton für Ton', r)
        await geh(pg, '#start'); await geh(pg, '#k-lied-takt1'); await bild(pg, 'takt-schritt2'); await pg.evaluate(LOS); ok(await pg.evaluate("!!document.querySelector('.studio.imtakt')") and await pg.inner_text('.tempo b') == '50', 'Üben im Takt ist langsamer', await pg.inner_text('.tempo b'))
        await pg.click('[data-f="0"]'); r = await spiele(pg, None); ok(await pg.evaluate(STERNE, 'takt1') == 1 and 'noch im Takt' in r['text'] and not await pg.evaluate("(P.s.kid.fehl || {})['takt1@2']"), 'Im Warte-Modus gibt es dafür keinen Stern und keinen Fehlversuch', r)
        await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3, 'treppe': 3, 'haenschen1': 3, 'takt1': 1}, warm='2099-01-01')
        r = await spiele(pg, 'takt1'); ok(await pg.evaluate(STERNE, 'takt1') == 2, 'Langsam im Takt mitgespielt: zweiter Stern', r)
        # 4. Niemand hängt fest: nach drei Versuchen Hilfe und mildere Grenze, nach sechs geht es weiter
        await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3, 'treppe': 1})
        for n in range(3): r = await spiele(pg, 'treppe', 2)
        ok('Stelle üben' in r['text'] and await pg.evaluate("P.s.kid.fehl['treppe@2']") == 3, 'Nach drei Versuchen: knifflige Stelle', r); await bild(pg, 'schwer')
        await pg.click('[data-x=stelle]'); await pg.wait_for_timeout(500); r = await spiele(pg, None); ok('Stelle geübt' in r['text'] and 4 <= r['i'] <= 20 and r['hell'] > 3 and await pg.evaluate(STERNE, 'treppe') == 1, 'Zwei Takte zweimal, mit Licht', r); await bild(pg, 'stelle')
        await pg.click('[data-x=ganz]'); await pg.wait_for_timeout(500); r = await spiele(pg, None, 3); ok(await pg.evaluate(STERNE, 'treppe') == 2, 'Danach reichen 60 %', r)
        await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3, 'treppe': 1}, fehl={'treppe@2': 6}); r = await spiele(pg, 'treppe', 1); ok(await pg.evaluate(STERNE, 'treppe') == 2, 'Nach sechs Versuchen geht es auf jeden Fall weiter', r)
        # 5. Spiele: zwei gute Runden
        await stand(pg, {'zwei-drei': 3})
        r = await spiele(pg, 'finde-fuenf'); ok(await pg.evaluate(STERNE, 'finde-fuenf') == 2 and 'Noch eine Runde' in r['text'], 'Erste gute Runde: zwei Sterne', r); await bild(pg, 'spiel-ende')
        await pg.click('[data-a]'); r = await spiele(pg, None); ok(await pg.evaluate(STERNE, 'finde-fuenf') == 3 and 'Das sitzt' in r['text'], 'Zweite gute Runde: sitzt', r)
        await stand(pg, {'zwei-drei': 3}); r = await spiele(pg, 'finde-fuenf', 2); ok(await pg.evaluate(STERNE, 'finde-fuenf') == 1, 'Viele Fehler: ein Stern', r)
        # 6. Emmas Lage am 26.12.: alle Sterne bleiben, Gespieltes bleibt offen, Neues wartet
        alt = dict(zip(WEG + ['antwort', 'finde-cde'], [3, 1, 3, 3, 1, 1, 1, 1, 3, 2, 2, 1, 1, 1, 3, 2])); await stand(pg, alt, welten={'toninsel': 1, 'rhythmuswald': 1, 'melodieberge': 1, 'akkordstadt': 1}); await bild(pg, 'emma-start')
        ok(await pg.get_attribute('.kgo', 'href') == '#k-lied-treppe' and await pg.locator('.wk-mini.ok').count() == 3, 'Emma: weiter mit der ersten Aufgabe, die noch nicht sitzt, drei Welten behalten den Haken', await pg.inner_text('.kgo'))
        zu = [x for w, l in {'toninsel': WEG[:3], 'rhythmuswald': WEG[3:7], 'melodieberge': WEG[7:11] + ['antwort'], 'akkordstadt': WEG[11:]}.items() for x in l if not await offen(pg, x, w)]
        ok(not zu, 'Emma: alles, was sie gespielt hat, bleibt offen', zu); await bild(pg, 'emma-akkordstadt')
        ok(await pg.locator('[data-zu]').count() == 3, 'Akkordstadt: zwei Zwischenschritte und das Lied warten', await pg.inner_text('main'))
        await pg.locator('[data-zu=haenschen2]').click(); await pg.wait_for_timeout(300); ok(await pg.get_attribute('.kvor', 'href') == '#k-lied-treppe', 'Gesperrtes Lied führt zur Aufgabe davor'); await bild(pg, 'emma-zu')
        await geh(pg, '#k-welt-toninsel'); await bild(pg, 'emma-toninsel'); await geh(pg, '#weltkarte', 900); await bild(pg, 'emma-karte'); await geh(pg, '#eltern'); ok('Die Treppe (Schritt 2 von 3)' in await pg.inner_text('main') and 'Hänschen klein' in await pg.inner_text('.kkoennen'), 'Eltern sehen, was sitzt und was sie übt'); await bild(pg, 'emma-eltern')
        ok(await pg.evaluate("(a) => Object.entries(a).every(([k, v]) => P.s.kid.stars[k] === v)", alt), 'Emma: kein Stern verändert')
        await stand(pg, {**alt, **{x: 3 for x in WEG[:12]}}); ok(await offen(pg, 'links-einzeln', 'akkordstadt') and not await offen(pg, 'links-zwei', 'akkordstadt'), 'Sitzt die linke Hand, kommt der erste Zwischenschritt')
        for x in ('links-einzeln', 'links-zwei', 'akkord1', 'akkord2'):
            await stand(pg, {**{y: 3 for y in WEG[:12]}, **{x: 1}, 'zwei-drei': 3, 'antwort': 3, 'links-einzeln': 1 if x == 'links-einzeln' else 3}); r = await spiele(pg, x); r2 = await spiele(pg, x); ok(await pg.evaluate(STERNE, x) == 3, f'{x}: spielbar bis zum dritten Stern', (r, r2))
        # 7. Sicherung und Abgleich behalten die neuen Felder
        r = await pg.evaluate("""async () => { const s = await import('/riff/js/sicherung.js'), a = await import('/riff/js/abgleich.js'), k = 'pianova.kids', x = { days: {}, kid: { stars: { treppe: 1 }, games: {}, fehl: { 'treppe@2': 3 }, neuAm: { treppe: '2026-12-26' }, warm: '2026-12-26' } }, y = { days: {}, kid: { stars: {}, games: {}, fehl: { 'treppe@2': 1, '__proto__@2': 1 }, neuAm: { treppe: '2026-12-27', links: 'x' }, warm: '2026-12-27' } };
          return [s.MERGE[k](x, y).kid, a.mische(k, a.auszug(k, x), a.auszug(k, x), a.auszug(k, y)).kid]; }""")
        ok(all(z['fehl']['treppe@2'] == 3 and z['neuAm'] == {'treppe': '2026-12-26'} and z['warm'] == '2026-12-27' for z in r), 'Sicherung und Online-Abgleich', r)
        ok(not await pg.evaluate('__geraet'), 'Alles aus Picos Aufnahmen', await pg.evaluate('__geraet')); await pg.context.close()
        # 8. Leni unverändert: ein Stern öffnet, Tasten leuchten, keine Tagesgrenze
        pg = await neu(b, 'leni', eingabe='midi'); await pg.evaluate(MARKS); await pg.evaluate('P.input.midi()'); await stand(pg, {'k-hoch-tief': 1, 'k-zwei-drei': 1, 'k-broetchen-s': 1, 'k-finde-cd': 1}, neuAm={'a': await pg.evaluate('P.day()'), 'b': await pg.evaluate('P.day()'), 'c': await pg.evaluate('P.day()')})
        r = await spiele(pg, 'daumen', 3); ok(r['hell'] > 8 and 'Nächste Aufgabe' in r['text'] and 'Üben' not in r['text'], 'Leni: Licht, Stern und nächste Aufgabe wie bisher', r); await pg.context.close()
        # 9. Knöpfe auf allen Größen
        for g in K.GROESSEN:
            pg = await neu(b, 'emma', eingabe='midi', groesse=g); await pg.evaluate('P.input.midi()'); await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3, 'treppe': 1}, fehl={'treppe@2': 2})
            await geh(pg, '#k-lied-treppe'); s = await pg.evaluate(K.SICHTBAR, '.kintro .row button'); ok(not s, f'{g[0]}×{g[1]}: Knöpfe vor dem Üben sichtbar', s); await bild(pg, f'{g[0]}x{g[1]}-vor')
            await spiele(pg, None, 2); s = await pg.evaluate(K.SICHTBAR, '.kres .row button'); ok(not s, f'{g[0]}×{g[1]}: Knöpfe nach drei Versuchen sichtbar', s); await bild(pg, f'{g[0]}x{g[1]}-schwer')
            await stand(pg, {'zwei-drei': 3, 'finde-fuenf': 3, 'treppe': 2}); await spiele(pg, 'treppe'); s = await pg.evaluate(K.SICHTBAR, '.kres .row button'); ok(not s, f'{g[0]}×{g[1]}: Knöpfe bei „Das sitzt“ sichtbar', s); await bild(pg, f'{g[0]}x{g[1]}-sitzt'); await pg.context.close()
        await b.close()
    print('Alles in Ordnung.' if not K.FEHLER else f'{len(K.FEHLER)} Fehler'); sys.exit(1 if K.FEHLER else 0)

if __name__ == '__main__':
    K.BILDER = sys.argv[2] if len(sys.argv) > 2 else ''
    asyncio.run(main())
