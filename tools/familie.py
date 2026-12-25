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

        # Namen und Lernweg ändern
        await i.goto(BASE + 'wer.html'); await i.click('.wer-wolke'); await rechne(i)
        ok([await i.input_value(f'[name=name-{n}]') for n in ('marcel', 'caro', 'emma', 'leni')] == ['Papa', '', 'Mia', ''] and await i.input_value('[name=weg-emma]') == 'gross' and await i.input_value('[name=weg-leni]') == 'klein', 'Felder zeigen den aktuellen Stand')
        await i.fill('[name=name-caro]', 'Mama'); await i.fill('[name=name-leni]', ' <b>Zoë</b> "x" '); await i.select_option('[name=weg-leni]', 'gross'); await bild(i, '2-familie')
        await i.click('[data-form=profile] button'); await i.wait_for_function("document.querySelector('[data-form=profile] .wer-meld').textContent.startsWith('Gespeichert, auch')")
        ok(await karten(i) == ['Papa', 'Mama', 'Mia', 'bZoëb x'], 'Namen stehen sofort auf den Karten, Sonderzeichen sind entfernt', await karten(i))
        await i.fill('[name=name-leni]', 'Zoë'); await i.click('[data-form=profile] button'); await i.wait_for_function("document.querySelector('[data-form=profile] .wer-meld').textContent.startsWith('Gespeichert, auch')")
        await i.click('.wer-zu'); await i.wait_for_timeout(300); await bild(i, '3-karten')
        await waehle(i, 'leni'); ok('Zoë' in await i.inner_text('.kblase') and await i.evaluate("P.s.name === 'Zoë' && P.sprechtexte().length > 400"), 'Neuer Name steht in der Begrüßung')
        await i.goto(BASE + 'pianova/#eltern'); await i.wait_for_selector('.kweg'); ok(await i.get_attribute('[data-weg=gross]', 'aria-pressed') == 'true', 'Lernweg gilt im Kinderbereich'); await i.locator('.online').scroll_into_view_if_needed(); await bild(i, '4-eltern')

        # Zweites Gerät: alles kommt an
        a = await geraet(b); await ruhe(a)
        ok(await karten(a) == ['Papa', 'Mama', 'Mia', 'Zoë'], 'Zweites Gerät: Namen sind nach dem Anmelden da', await karten(a))
        await waehle(a, 'leni'); await a.goto(BASE + 'pianova/#eltern'); await a.wait_for_selector('.kweg'); ok(await a.get_attribute('[data-weg=gross]', 'aria-pressed') == 'true', 'Zweites Gerät: Lernweg ist da')
        await a.click('[data-weg=klein]'); await a.wait_for_timeout(200); await a.evaluate('ONLINE.geben()'); await ruhe(i); ok(await i.evaluate("WER.weg('leni')") == 'klein', 'Lernweg aus „Für Eltern“ kommt zurück')
        ok((await lies(a, 'pianova.kids'))['kid']['stars'] == {'takt1': 2}, 'Sterne sind auf dem zweiten Gerät')

        # Picos Aufnahmen mit Namen: verschlüsselte Datei, Schlüssel aus dem Familienkonto (hier: der Satz „Hallo!“ als Ersatz)
        r = json.load(open(o.__file__.replace('tools/online.py', 'pianova/stimme/pico.json')))['saetze']['Hallo!']
        mp3 = base64.b64encode(open(o.__file__.replace('tools/online.py', 'pianova/stimme/pico.bin'), 'rb').read()[r[0]:r[0] + r[1]]).decode()
        paket, key = await a.evaluate("""async (m) => { const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12)), z = (u) => btoa(String.fromCharCode(...u)), c = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']), v = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, c, new TextEncoder().encode(JSON.stringify({ 'Hallo Mia!': m })))); return [z(iv) + '|' + z(v), z(k)]; }""", mp3)
        srv('/_sql', "update public.staende set schub = null, daten = jsonb_set(daten, '{d,stimme}', '" + json.dumps({'familie': [key, 1]}) + "'::jsonb) where bereich = 'play01.familie'")
        await ruhe(a); ok((await lies(a, 'play01.familie'))['stimme']['familie'][0] == key, 'Schlüssel kommt aus dem Konto aufs Gerät')
        await waehle(a, 'emma')
        q = """async (t) => { const l = []; document.addEventListener('picosagt', (e) => l.push(e.detail)); await P.sag(t); await new Promise((ja) => setTimeout(ja, 300)); P.still(); return l.map((x) => x.quelle); }"""
        await a.evaluate("(t) => { const f0 = window.fetch, u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0)), [i, v] = t.split('|'); window.fetch = (x, o) => (String(x).includes('stimme/familie.bin') ? Promise.resolve(new Response(new Blob([u(i), u(v)]))) : f0(x, o)); }", paket)
        await a.mouse.click(5, 5); m, g = await a.evaluate(q, 'Hallo Mia!'), await a.evaluate(q, 'Hallo Tom!')
        ok(m and m != g and 'geraet' in g, 'Pico spricht den Namen mit seiner Aufnahme, unbekannte Namen liest das Gerät', (m, g))

        # Sicherung enthält die Namen, Abmelden lässt sie auf dem Gerät
        d = await a.evaluate("async () => (await import(WER.root + 'js/sicherung.js')).collect()"); ok(d['ls']['play01.familie']['namen']['emma'][0] == 'Mia', 'Sicherung enthält die Namen')
        n = await geraet(b, an=False); await n.evaluate("async (d) => (await import(WER.root + 'js/sicherung.js')).restore(d)", d); await n.reload(); ok(await karten(n) == ['Papa', 'Mama', 'Mia', 'Zoë'], 'Sicherung bringt die Namen auf ein neues Gerät')
        f = await geraet(b, wer='fremd@test.de'); await ruhe(f); ok(await karten(f) == ['Profil 1', 'Profil 2', 'Profil 3', 'Profil 4'], 'Fremdes Konto sieht keine Namen')
        await b.close()
    print('\nFamilie verwalten in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER)); sys.exit(1 if FEHLER else 0)


if __name__ == '__main__':
    asyncio.run(main())
