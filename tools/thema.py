#!/usr/bin/env python3
"""PLAY 01: prüft die Darstellung (System, Hell, Dunkel).

  python3 tools/thema.py [Basis-URL]      Standard: http://localhost:8123/riff/

Geprüft wird:
  * jede Farbe in tokens.css hat auch einen hellen Wert, und kein heller Wert steht ohne dunklen da
  * System folgt dem Gerät (auch bei laufender App), Hell und Dunkel gelten unabhängig davon und bleiben nach dem Neuladen
  * ein Wechsel wirkt sofort, auf allen Seiten, für alle Profile und im zweiten Fenster, ohne einen Lernstand zu ändern
  * Schrift ist auf den wichtigsten Seiten in beiden Darstellungen lesbar
Braucht: pip install playwright. Optional: CHROME=/pfad/zu/chrome
"""
import asyncio
import os
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
ROOT = Path(__file__).resolve().parent.parent
fehler = []


def ok(b, was, mehr=''):
    print(('OK   ' if b else 'FEHL ') + was + ('' if b else f'  {mehr}'))
    if not b:
        fehler.append(was)


def tokens():
    t = re.sub(r'/\*.*?\*/', '', (ROOT / 'tokens.css').read_text(encoding='utf-8'), flags=re.S)
    block = lambda kopf: dict(re.findall(r'--([\w-]+):\s*([^;]+);', t[t.index(kopf):].split('\n}', 1)[0]))
    dunkel, hell = block(':root {'), block(':root[data-thema="hell"] {')
    farbe = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d|^\d+, \d+, \d+$')
    gleich = {'taste-schwarz'}  # Klaviertasten sind immer schwarz
    fehlt = [k for k, v in dunkel.items() if farbe.search(v) and k not in hell and k not in gleich]
    ok(not fehlt, 'Jede Farbe hat einen hellen Wert', fehlt)
    ok(not [k for k in hell if k not in dunkel], 'Kein heller Wert ohne dunklen', [k for k in hell if k not in dunkel])


# Kontrast der sichtbaren Schrift gegen die einfarbige Fläche darunter. Bilder und Verläufe zählen nicht mit.
KONTRAST = """(grenze) => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (f) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = f; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const L = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const schlecht = [], w = document.createTreeWalker(document.body, 4); let n, zahl = 0;
  while ((n = w.nextNode())) {
    const e = n.parentElement; if (!n.data.trim() || !e || e.closest('script,style,svg,button:disabled') || !e.getClientRects().length) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.webkitTextFillColor === 'rgba(0, 0, 0, 0)') continue;
    let p = e, bg = null, op = 1;
    for (; p; p = p.parentElement) { const q = getComputedStyle(p); op *= +q.opacity; if (!bg) { if (q.backgroundImage !== 'none') break; const c = rgb(q.backgroundColor); if (c[3] > .97) bg = c.slice(0, 3); else if (c[3] > .02) break; } }
    if (!bg || op < .99) continue;
    zahl++; const f = rgb(s.color), v = f.slice(0, 3).map((x, i) => x * f[3] + bg[i] * (1 - f[3])), a = L(v), b = L(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), gross = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
    if (k < (gross ? 3 : grenze)) schlecht.push(n.data.trim().slice(0, 30) + ' ' + k.toFixed(1));
  }
  return [zahl, schlecht];
}"""
SEITEN = [('marcel', ['#/home', '#/schule', '#/schule/hals-toene', '#/tools', '#/sound', '#/fortschritt', '#/einstellungen']),
          ('caro', ['pianova/#start', 'pianova/#kurse', 'pianova/#songs', 'pianova/#uebungen', 'pianova/#fortschritt', 'pianova/#einstellungen', 'pianova/#song-ode1', 'pianova/#lektion-k1', 'pianova/handbuch.html#keys', 'pianova/handbuch.html#songbook', 'pianova/handbuch.html#duo']),
          ('emma', ['pianova/#start', 'pianova/#weltkarte', 'pianova/#lieder', 'pianova/#spiele', 'pianova/#eltern', 'pianova/#k-spiel-finden', 'pianova/handbuch.html#knoepfe'])]
HELL = "document.documentElement.dataset.thema + ' ' + document.querySelector('meta[name=theme-color]').content"
IST_HELL, IST_DUNKEL = 'hell #F7F0E4', 'dunkel #0B0B0F'


async def main():
    tokens()
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)

        async def neu(geraet):
            c = await b.new_context(viewport={'width': 1180, 'height': 820}, color_scheme=geraet, service_workers='block', reduced_motion='reduce')
            await c.add_init_script("try { localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch'); } catch (e) {}")
            q = await c.new_page()
            q.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
            await q.goto(BASE + 'wer.html')
            return c, q

        async def geh(q, wer, wo):
            await q.goto(BASE + 'wer.html')
            await q.evaluate(f"sessionStorage.setItem('play01.wer', '{wer}'); sessionStorage.setItem('play01.aktiv', Date.now())")
            await q.goto('about:blank')
            await q.goto(BASE + wo)
            await q.wait_for_timeout(600)

        # System
        c, q = await neu('dark')
        ok(await q.evaluate(HELL) == IST_DUNKEL, 'Ohne Wahl und dunkles Gerät: dunkel', await q.evaluate(HELL))
        await q.emulate_media(color_scheme='light')
        await q.wait_for_timeout(200)
        ok(await q.evaluate(HELL) == IST_HELL, 'Gerät wechselt auf hell: App folgt sofort', await q.evaluate(HELL))
        await q.emulate_media(color_scheme='dark')
        await q.wait_for_timeout(200)
        ok(await q.evaluate(HELL) == IST_DUNKEL, 'Und wieder zurück', await q.evaluate(HELL))

        # Wahl in den Einstellungen, je Bereich
        stand = "() => JSON.stringify(Object.keys(localStorage).filter((k) => /^(pianova|riff)/.test(k)).sort().map((k) => [k, localStorage[k]]))"
        for wer, wo in [('marcel', '#/einstellungen'), ('caro', 'pianova/#einstellungen'), ('emma', 'pianova/#eltern')]:
            await geh(q, wer, wo)
            await q.reload()  # legt beim ersten Verlassen den leeren Stand an
            await q.wait_for_timeout(600)
            davor = await q.evaluate(stand)
            ok(await q.get_attribute('[data-thema-wahl=system]', 'aria-pressed') == 'true', f'{wer}: System ist voreingestellt')
            grund = await q.evaluate("getComputedStyle(document.querySelector('.card, .set-group')).backgroundColor")
            await q.click('[data-thema-wahl=hell]')
            ok(await q.evaluate(HELL) == IST_HELL and await q.get_attribute('[data-thema-wahl=hell]', 'aria-pressed') == 'true', f'{wer}: Hell gilt sofort')
            await q.wait_for_timeout(100)
            ok(await q.evaluate("getComputedStyle(document.querySelector('.card, .set-group')).backgroundColor") != grund, f'{wer}: Karten wechseln mit', grund)
            await q.reload()
            await q.wait_for_timeout(500)
            ok(await q.evaluate(HELL) == IST_HELL, f'{wer}: Hell bleibt nach dem Neuladen, auch bei dunklem Gerät')
            await q.click('[data-thema-wahl=system]')
            ok(await q.evaluate(HELL) == IST_DUNKEL and await q.evaluate("localStorage.getItem('play01.thema')") is None, f'{wer}: Zurück auf System')
            danach = await q.evaluate(stand)
            ok(danach == davor, f'{wer}: Lernstand unverändert', davor + '\n' + danach)
        # Zweites Fenster
        q2 = await c.new_page()
        await q2.goto(BASE + 'wer.html')
        await q.click('[data-thema-wahl=hell]')
        await q2.wait_for_timeout(300)
        ok(await q2.evaluate(HELL) == IST_HELL, 'Zweites Fenster wechselt mit')
        await q2.close()  # sonst liegt q verdeckt dahinter, und Chrome hält dort Übergänge an (Bildwechsel wäre scheinbar rot)
        # Noten auf Canvas zeichnen neu
        await geh(q, 'caro', 'pianova/#lektion-n1')
        bild = "() => { const c = document.querySelector('canvas'); return c.toDataURL(); }"
        hell = await q.evaluate(bild)
        await q.evaluate("THEMA.setze('dunkel')")
        ok(await q.evaluate(bild) != hell, 'Noten zeichnen beim Wechsel neu')
        # Eigene helle Bilder: jede Seite zeigt je nach Darstellung ihre Fassung
        for wer, wo, wahl, teil in [('marcel', '#/home', '.bc-pic', 'hero-riff'), ('caro', 'pianova/#start', '.hero .pic img', 'bilder/hero'), ('emma', 'pianova/#start', 'body::after', 'kids-magical-background'), ('emma', 'pianova/#weltkarte', 'img.wk-bg', 'worldmap-background'),
                                     *[('marcel', '#/home', f'.bc-mods img[src*="{n}"]', n + '-720') for n in ('riff-notizbuch', 'songcover', 'sound-amp', 'technik-metronom')], ('marcel', '#/sound', '.sd-img', 'sound-amp'),
                                     *[('caro', 'pianova/#start', f'.tile img[src*="{n}"]', f'bilder/{n}-640') for n in ('kurse', 'songs', 'uebungen')], *[('caro', 'pianova/#songs', f'.cats img[src*="{n}"]', f'bilder/{n}-640') for n in ('songs', 'pop', 'klassiker', 'eigene')]]:
            await geh(q, wer, wo)
            # Wartet auf den Wechsel statt auf eine feste Zeit: auf langsamen Rechnern dauert er bis zu einer Sekunde
            zeigt = """async ([w, d, teil]) => { THEMA.setze(d); const [s, p] = w.split('::'), e = document.querySelector(s), bis = performance.now() + 15000;
              for (;;) { const c = getComputedStyle(e, p ? '::' + p : null), t = c.backgroundImage + (/^url/.test(c.content) ? c.content : e.src || '');
                if ((d === 'hell' ? t.includes(teil + '-hell.webp') : t.includes(teil + '.webp') && !t.includes('-hell')) || performance.now() > bis) return t;
                await new Promise((ja) => setTimeout(ja, 50)); } }"""
            h, d = await q.evaluate(zeigt, [wahl, 'hell', teil]), await q.evaluate(zeigt, [wahl, 'dunkel', teil])
            ok(teil + '-hell.webp' in h and teil + '.webp' in d and '-hell' not in d, f'Bild {teil}: hell und dunkel', [h[-160:], d[-160:]])
        # Oben am Gerät: keine Leiste hinter der Uhrzeit, ruhiger Kopf beim Spielen, Hinweismeldung ganz außerhalb
        await geh(q, 'emma', 'pianova/#k-lied-morgen')
        oben = await q.evaluate("""async () => { THEMA.setze('hell'); document.documentElement.style.setProperty('--st', '54px'); await new Promise((ja) => setTimeout(ja, 1500));
          const grund = (w) => getComputedStyle(document.querySelector(w)).backgroundColor, st = document.querySelector('.studio.kids').getBoundingClientRect(), kopf = document.querySelector('.shead').getBoundingClientRect();
          return [getComputedStyle(document.documentElement, '::after').content, grund('.studio.kids > .shead'), grund('.studio.kids > .tools'), kopf.top - st.top, document.querySelector('#toast').getBoundingClientRect().bottom]; }""")
        ok(oben[0] == 'none' and oben[1] == oben[2] == 'rgb(247, 240, 228)' and oben[3] == 54 and oben[4] <= 0, 'Hell: oben keine Leiste, Titel auf ruhigem Grund', oben)
        await c.close()
        c, q = await neu('light')
        await q.evaluate("THEMA.setze('dunkel')")
        await q.reload()
        ok(await q.evaluate(HELL) == IST_DUNKEL, 'Dunkel bleibt auch bei hellem Gerät')
        await c.close()

        # Lesbarkeit und Vollständigkeit
        for geraet, soll in [('light', IST_HELL), ('dark', IST_DUNKEL)]:
            c, q = await neu(geraet)
            for wer, seiten in SEITEN:
                for wo in seiten:
                    await geh(q, wer, wo)
                    zahl, schlecht = await q.evaluate(KONTRAST, 4.2 if geraet == 'light' else 3)  # dunkel: bisheriger Stand
                    ok(await q.evaluate(HELL) == soll and not schlecht, f'{soll.split()[0]}: {wer} {wo} lesbar ({zahl} Texte)', schlecht[:6])
            await c.close()
        await b.close()
    if fehler:
        print('\n' + '\n'.join('FEHLER: ' + x for x in fehler))
        sys.exit(1)
    print('\nAlles in Ordnung.')


asyncio.run(main())
