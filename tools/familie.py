#!/usr/bin/env python3
"""PLAY 01: Test von „Familie verwalten“ mit zwei Geräten und Testserver (nur Testdaten).

  node tools/online-server.mjs server/online-stand.sql &
  python3 tools/familie.py [Basis-URL] [Ordner für Bilder]
"""
import asyncio
import base64
import json
import os
import sys

sys.argv[1:] = sys.argv[1:] or ['http://localhost:8123/riff/']
import online as o  # noqa: E402
from online import BASE, FEHLER, IPAD, geraet, lies, ok, rechne, ruhe, srv, waehle  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

BILDER = sys.argv[2] if len(sys.argv) > 2 else None


async def karten(pg):
    return await pg.locator('#wahl .wer-text b').all_inner_texts()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        srv('/_sql', 'delete from public.staende'); srv('/_sql', 'delete from public.verlauf')
        async def bild(pg, n):
            if BILDER:
                await pg.wait_for_timeout(500); await pg.screenshot(path=f'{BILDER}/{n}.png')

        x = await geraet(b, an=False)
        ok(await karten(x) == ['Profil 1', 'Profil 2', 'Profil 3', 'Profil 4'], 'Fremdes Gerät: keine Namen', await karten(x))

        # Rechenaufgabe
        await x.click('.wer-wolke'); ok(await x.locator('.fam-p, [name=email], [data-sichern]').count() == 0, 'Vor der Aufgabe ist nichts vom Bereich da')
        await bild(x, '1-aufgabe'); t1 = await x.inner_text('.fam-rechnen span')
        await x.fill('[name=ergebnis]', '1'); await x.click('[data-form=rechnen] button')
        ok('stimmt nicht' in await x.inner_text('.wer-meld') and await x.inner_text('.fam-rechnen span') != t1 and await x.locator('.fam-p').count() == 0, 'Falsch gerechnet: neue Aufgabe, bleibt zu')
        await x.click('[data-form=rechnen] button'); ok(await x.locator('.fam-p').count() == 0, 'Leeres Feld öffnet nichts')
        await rechne(x); ok(await x.locator('.fam-p').count() == 4, 'Richtig gerechnet: Bereich ist offen'); await x.click('.wer-zu')
        await x.click('.wer-wolke'); ok(await x.locator('.fam-p').count() == 0, 'Beim nächsten Öffnen wird wieder gerechnet'); await x.click('.wer-zu')
        await x.wait_for_timeout(200); await x.goto(BASE + 'wer.html#konto'); await x.reload(); await x.wait_for_selector('.fam-rechnen'); ok(await x.locator('.fam-p').count() == 0, 'Auch der Link aus den Einstellungen führt zur Aufgabe')

        # Bestehendes Gerät: Namen und Sterne aus dem bisherigen Stand
        alt = json.loads(json.dumps(IPAD)); alt['pianova.v1']['name'] = 'Papa'; alt['pianova.kids']['name'] = 'Mia'
        i = await geraet(b, alt)
        ok(await karten(i) == ['Papa', 'Profil 2', 'Mia', 'Profil 4'], 'Update: bisherige Namen bleiben ohne Zutun', await karten(i))
        await waehle(i, 'emma'); ok('Mia' in await i.inner_text('.kblase') and await i.evaluate('P.s.kid.stars.takt1') == 2, 'Update: Pico begrüßt mit Namen, Sterne sind da')

        # Namen, Bild und Lernweg ändern
        await i.goto(BASE + 'wer.html'); await i.click('.wer-wolke'); await rechne(i); await bild(i, '2-familie')
        ok(await i.locator('.fam-p b').all_inner_texts() == ['Papa', 'Profil 2', 'Mia', 'Profil 4'], 'Liste zeigt alle Profile')
        ok(await i.evaluate("Promise.all(Object.values(WER.BILDER).flatMap((l) => Object.keys(l)).flatMap((k) => [k + '-k', ...(['pico', 'herz', 'gitarre', 'keyboard'].includes(k) ? [] : [k])]).map((k) => fetch('assets/profil/' + k + '.webp').then((r) => r.ok))).then((l) => l.length === 88 && l.every(Boolean))"), 'Alle Profilbilder sind da')

        async def aendern(pg, wer, name=None, wahl=None, weg=None):
            await pg.click(f'[data-person={wer}]')
            if name is not None:
                await pg.fill('[data-form=profil] [name=name]', name)
            for n, v in (('bild', wahl), ('weg', weg)):
                if v:
                    await pg.check(f'[name={n}][value={v}]')
        await i.click('[data-person=leni]'); ok(await i.is_checked('[name=bild][value=herz]') and await i.is_checked('[name=weg][value=klein]') and await i.input_value('[name=name]') == '' and await i.locator('[name=bild]').count() == 16, 'Profil zeigt den aktuellen Stand')
        await i.click('[data-zurueck]'); await aendern(i, 'caro', 'Mama', 'mamabrille'); ok(await i.locator('[name=weg]').count() == 0, 'Erwachsene haben keinen Lernweg'); await bild(i, '2b-erwachsen')
        GUT = "document.querySelector('.fam .wer-meld').textContent.startsWith('Gespeichert, auch')"
        await i.click('[data-form=profil] .wer-tat'); await i.wait_for_function(GUT)
        await aendern(i, 'leni', ' <b>Zoë</b> "x" ', 'zoepfe', 'gross'); await i.click('[data-form=profil] .wer-tat'); await i.wait_for_function(GUT)
        ok(await karten(i) == ['Papa', 'Mama', 'Mia', 'bZoëb x'], 'Namen stehen sofort auf den Karten, Sonderzeichen sind entfernt', await karten(i))
        await aendern(i, 'leni', 'Zoë'); await bild(i, '2c-kind'); await i.click('[data-form=profil] .wer-tat'); await i.wait_for_function(GUT)
        ok(await i.get_attribute('#wahl .w-leni img', 'src') == BASE + 'assets/profil/zoepfe.webp' and await i.get_attribute('#wahl .w-emma img', 'src') == BASE + 'assets/images/profil-emma.webp', 'Neues Bild auf der Karte, die anderen bleiben')
        await i.evaluate("() => { const f = JSON.parse(localStorage.getItem('play01.familie')), g = structuredClone(f); f.bild.emma = ['jubel', 5]; localStorage.setItem('play01.familie', JSON.stringify(f)); WER.ladeNamen(); window.__a = WER.LEUTE.emma.bild; localStorage.setItem('play01.familie', JSON.stringify(g)); WER.ladeNamen(); }"); ok(await i.evaluate('__a') == 'assets/profil/jubel.webp', 'Früher gewählte Bilder bleiben gültig')
        await i.click('[data-reiter=konto]'); await bild(i, '2d-konto'); await i.click('[data-reiter=daten]'); await bild(i, '2e-daten')
        await i.click('.wer-zu'); await i.wait_for_timeout(300); await bild(i, '3-karten')
        await waehle(i, 'leni'); ok('Zoë' in await i.inner_text('.kblase') and await i.evaluate("P.s.name === 'Zoë' && P.sprechtexte().length > 400"), 'Neuer Name steht in der Begrüßung')
        await i.goto(BASE + 'pianova/#eltern'); await i.wait_for_selector('.kweg'); ok(await i.get_attribute('[data-weg=gross]', 'aria-pressed') == 'true', 'Lernweg gilt im Kinderbereich'); await i.locator('.online').scroll_into_view_if_needed(); await bild(i, '4-eltern')

        # Wolke im Profil: nur bei Erwachsenen, alles bleibt an Ort und Stelle
        ok(await i.locator('.wer-wolke').count() == 0, 'Kinder sehen keine Wolke')
        for wer, seite in (('marcel', '#/home'), ('caro', 'pianova/#start')):
            await waehle(i, wer); ok(await i.locator('.wer-wolke:visible').count() == 1, f'Wolke sichtbar im Profil ({wer})'); await bild(i, '5-' + wer)
        await i.evaluate("P.practised(); P.s.days['2026-12-20'] = 77; P.save()"); vor = await i.evaluate("JSON.stringify(P.s.days)")
        await i.click('.wer-wolke:visible'); await i.wait_for_selector('.fam-rechnen'); ok('/pianova/' in i.url, 'Bereich öffnet sich im Profil'); await rechne(i)
        await aendern(i, 'caro', 'Mami', 'strat'); await i.click('[data-form=profil] .wer-tat'); await i.wait_for_function(GUT); await i.click('.fam .wer-zu'); await i.wait_for_timeout(1500)
        ok('Mami' in await i.inner_text('.wer-knopf:visible') and 'Hallo Mami' in await i.inner_text('body') and 'strat-k' in await i.get_attribute('.wer-knopf img', 'src') and '#start' in i.url, 'Name und Bild sind im Profil sofort neu')
        ok(await i.evaluate("JSON.stringify(P.s.days)") == vor, 'Übungszeit bleibt dabei erhalten'); await i.wait_for_timeout(300)
        await i.click('.wer-wolke:visible'); await rechne(i); await i.click('[data-reiter=konto]'); await i.click('[data-jetzt]'); await i.wait_for_function("document.querySelector('[data-jetzt]') && !document.querySelector('[data-jetzt]').disabled"); ok('Zuletzt abgeglichen' in await i.inner_text('.fam .wer-online-text'), 'Abgleich aus dem Profil', await i.inner_text('.fam .wer-online-text'))
        await i.click('.fam .wer-zu'); await i.wait_for_timeout(200); await i.click('.wer-wolke:visible'); await rechne(i); await i.click('[data-reiter=daten]'); await i.click('[data-einspielen]'); await i.wait_for_url('**/wer.html#konto'); ok(True, 'Einspielen führt zu „Wer spielt?“')
        l = await geraet(b, an=False); await waehle(l, 'marcel'); await l.click('.wer-wolke:visible'); await rechne(l); await l.click('[data-reiter=konto]'); await l.fill('[name=email]', 'familie@test.de'); await l.fill('[name=passwort]', 'geheim'); await l.click('[data-form=anmelden] .wer-tat'); await l.wait_for_url('**/wer.html#konto'); await l.wait_for_function("document.querySelector('#wahl b').textContent === 'Papa'"); ok(True, 'Anmelden aus dem Profil gleicht alles ab')

        # Zweites Gerät: alles kommt an
        a = await geraet(b); await ruhe(a)
        ok(await karten(a) == ['Papa', 'Mami', 'Mia', 'Zoë'], 'Zweites Gerät: Namen sind nach dem Anmelden da', await karten(a)); ok('strat' in await a.get_attribute('#wahl .w-caro img', 'src'), 'Zweites Gerät: Bild ist da')
        await waehle(a, 'leni'); await a.goto(BASE + 'pianova/#eltern'); await a.wait_for_selector('.kweg'); ok(await a.get_attribute('[data-weg=gross]', 'aria-pressed') == 'true', 'Zweites Gerät: Lernweg ist da')
        await a.click('[data-weg=klein]'); await a.wait_for_timeout(200); await a.evaluate('ONLINE.geben()'); await ruhe(i); ok(await i.evaluate("WER.weg('leni')") == 'klein', 'Lernweg aus „Für Eltern“ kommt zurück')
        ok((await lies(a, 'pianova.kids'))['kid']['stars'] == {'takt1': 2}, 'Sterne sind auf dem zweiten Gerät')

        # Picos Aufnahmen mit Namen: verschlüsselte Datei, Schlüssel aus dem Familienkonto (hier: der Satz „Hallo!“ als Ersatz)
        r = json.load(open(o.__file__.replace('tools/online.py', 'pianova/stimme/pico.json')))['saetze']['Hallo!']
        mp3 = base64.b64encode(open(o.__file__.replace('tools/online.py', 'pianova/stimme/pico.bin'), 'rb').read()[r[0]:r[0] + r[1]]).decode()
        paket, key = await a.evaluate("""async (m) => { const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12)), z = (u) => btoa(String.fromCharCode(...u)), c = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']), v = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, c, new TextEncoder().encode(JSON.stringify({ 'Hallo Mia!': m })))); return [z(iv) + '|' + z(v), z(k)]; }""", mp3)
        srv('/_sql', "update public.staende set schub = null, daten = jsonb_set(daten, '{d,stimme}', '" + json.dumps({'familie': [key, 1]}) + "'::jsonb) where bereich = 'play01.familie'")
        await ruhe(a); ok((await lies(a, 'play01.familie'))['stimme']['familie'][0] == key, 'Schlüssel kommt aus dem Konto aufs Gerät')
        await waehle(a, 'leni')  # Emma hört ihre eigene Stimme, ohne Namen (tools/emmastimme.py)
        q = """async (t) => { const l = []; document.addEventListener('picosagt', (e) => l.push(e.detail)); await P.sag(t); await new Promise((ja) => setTimeout(ja, 300)); P.still(); return l.map((x) => x.quelle); }"""
        await a.evaluate("(t) => { const f0 = window.fetch, u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0)), [i, v] = t.split('|'); window.fetch = (x, o) => (String(x).includes('stimme/familie.bin') ? Promise.resolve(new Response(new Blob([u(i), u(v)]))) : f0(x, o)); }", paket)
        await a.mouse.click(5, 5); m, g = await a.evaluate(q, 'Hallo Mia!'), await a.evaluate(q, 'Hallo Tom!')
        ok(m and m != g and 'geraet' in g, 'Pico spricht den Namen mit seiner Aufnahme, unbekannte Namen liest das Gerät', (m, g))

        # Sicherung enthält die Namen, Abmelden lässt sie auf dem Gerät
        d = await a.evaluate("async () => (await import(WER.root + 'js/sicherung.js')).collect()"); ok(d['ls']['play01.familie']['namen']['emma'][0] == 'Mia', 'Sicherung enthält die Namen')
        n = await geraet(b, an=False); await n.evaluate("async (d) => (await import(WER.root + 'js/sicherung.js')).restore(d)", d); await n.reload(); ok(await karten(n) == ['Papa', 'Mami', 'Mia', 'Zoë'], 'Sicherung bringt die Namen auf ein neues Gerät')
        f = await geraet(b, wer='fremd@test.de'); await ruhe(f); ok(await karten(f) == ['Profil 1', 'Profil 2', 'Profil 3', 'Profil 4'], 'Fremdes Konto sieht keine Namen')
        await b.close()
    print('\nFamilie verwalten in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER)); sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
