#!/usr/bin/env python3
"""PLAY 01: Test des Lehrplans für Emma und Leni: neue Stationen bis zum Stern, und kein Kind verliert etwas.
Für jeden denkbaren alten Stand gilt: Alles Gespielte bleibt offen, geschaffte Welten bleiben geschafft, keine Station davor wird zur Pflicht.
Bei Emma öffnet sich Neues erst, wenn alles davor sitzt (drei Sterne, tools/emmaweg.py), bei Leni mit einem Stern.

  python3 tools/kidslehrplan.py [Basis-URL] [Ordner für Bilder]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.async_api import async_playwright
import kidsablauf as K

ok, neu, geh, bild = K.ok, K.neu, K.geh, K.bild
# Reihenfolge vor dem Lehrplan, je Welt. Links stand in der Akkordstadt am Ende
ALT = {
    'emma': [['finde-cde', 'finde-fuenf', 'treppe', 'haenschen1'], ['takt1', 'takt2', 'takt3', 'jakob'], ['melodie-echo', 'frosch', 'neues-a', 'entchen'], ['akkord1', 'akkord2', 'links', 'haenschen2'], ['hohe-toene', 'hb1', 'hb2', 'noten-detektiv', 'geburtstag'], ['schwarz-finden', 'schwarz-lauf', 'schwarz-echo', 'schwarz-lied'], ['band-bass', 'band-melodie', 'band-auftritt']],
    'leni': [['k-finde-cd', 'daumen', 'k-finde-cde', 'k-broetchen'], ['k-finde-fuenf', 'lamm', 'k-summ', 'k-haenschen'], ['k-kuckuck', 'k-finde-a', 'k-ringel', 'entchen']]
}
NEU = {'emma': ['zwei-drei', 'antwort', 'noten-cde'], 'leni': ['k-hoch-tief', 'k-zwei-drei', 'k-broetchen-s']}
WELTEN = ['toninsel', 'rhythmuswald', 'melodieberge', 'akkordstadt', 'songuniversum', 'schwarzeinseln', 'bandbuehne']
LIES = """async ([stars, seiten]) => { const w = (h) => new Promise((f) => { if (location.hash === h) { f(); return; } addEventListener('hashchange', () => setTimeout(f, 0), { once: true }); location.hash = h; });
P.s.kid.stars = Object.fromEntries(stars.map((x) => [x, 2])); P.s.punkt = null; P.save(); await w('#sticker'); await w('#start');
const r = { ziel: document.querySelector('.kgo').getAttribute('href').slice(8), schatz: 0, ok: [], offen: [], frisch: (document.querySelector('.kfrisch') || { getAttribute: () => '' }).getAttribute('href') };
r.ok = [...document.querySelectorAll('.wk-mini')].map((e) => e.classList.contains('ok'));
for (const s of seiten) { await w(s); r.offen.push(...[...document.querySelectorAll('a.kli[href^="#k-lied-"]')].map((a) => a.getAttribute('href').slice(8))); }
await w('#sticker'); r.schatz = [...document.querySelectorAll('.kalbum .ok')].some((e) => e.innerText.includes('Der Schatz')); return r; }"""
# Spielt eine neue Station über USB. Bei „Hoch oder tief“ verrät der gespielte Ton die Antwort
SPIEL = """async (falsch) => { const w = (ms) => new Promise((f) => setTimeout(f, ms)), t0 = Date.now(); let i = 0, n = 0;
while (Date.now() - t0 < 90000 && !document.querySelector('.over.on .kres, .ask .ksterne')) {
  const bild = document.querySelector('.klage'); if (bild && !P.input.deaf && window.__ton) { const m = window.__ton; window.__ton = 0; await w(30); const r = m < 60 ? 'tief' : 'hoch'; if (falsch && !n++) { document.querySelector(`[data-l=${r === 'tief' ? 'hoch' : 'tief'}]`).click(); await w(100); window.__falsch = document.querySelector('.stat').textContent; continue; } document.querySelector(`[data-l=${r}]`).click(); await w(60); continue; }
  const l = P.input.want || []; if (l.length && !P.input.deaf) { const m = l.length === 3 ? l[1] : l[Math.floor(l.length / 2)]; __n(m); await w(25); __f(m); i++; } await w(40); }
return document.querySelector('.over.on .kres, .ask')?.innerText || ''; }"""

# Mikrofon mit Klavieraufnahmen (wie tools/eingabe.py): schwarze Gruppen in drei Lagen, hohe und tiefe Töne
EINGABE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'eingabe.py'), encoding='utf-8').read().split('HOEREN = """')[1]  # eingabe.py läuft beim Einbinden sofort los, deshalb nur der Text
MIKRO = EINGABE[:EINGABE.index('  const r = {')] + """
  const hau = (m, want) => { const buf = lauf2(m), L = new P.hear.Listener(); for (let t = .2; t < 1.4; t += .045) { const e = Math.round(t * SR), x = new Float32Array(N); for (let i = Math.max(0, N - e); i < N; i++) x[i] = buf[e - N + i] || 0; const da = L.feed(x, SR, t, want, true, 1); if (da.some((k) => want.includes(k))) return da.find((k) => want.includes(k)); } return null; };
  const lauf2 = (m) => { const x = ton(m), b = new Float32Array(Math.round(1.8 * SR)); let z = 7; for (let i = 0; i < b.length; i++) { z = (z * 1664525 + 1013904223) >>> 0; b[i] = (z / 4294967296 - .5) * .001 + (i > .5 * SR ? x[i - Math.round(.5 * SR)] || 0 : 0); } return b; };
  const r = { g: 0, gN: 0, gf: 0, gfN: 0, l: 0, lN: 0, lf: 0, lfN: 0 };
  for (const p of [[1, 3], [6, 8, 10]]) { const w = p.flatMap((x) => [48 + x, 60 + x, 72 + x]); for (let m = 48; m < 84; m++) { const soll = p.includes(m % 12), k = hau(m, w); if (soll) { r.gN++; if (k != null && k % 12 === m % 12) r.g++; } else { r.gfN++; if (k != null) r.gf++; } } }
  for (const a of [36, 72]) { const w = Array.from({ length: 20 }, (_, i) => a + i).filter(P.isWhite); for (const m of w.filter((x) => x >= 40 && x <= 88)) { r.lN++; if (hau(m, w) != null) r.l++; } for (const m of (a === 36 ? [72, 76, 79, 84] : [43, 48, 52, 55])) { r.lfN++; if (hau(m, w) != null) r.lf++; } }
  return r; }"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required'])
        for wer, alt in ALT.items():
            pg = await neu(b, wer, eingabe='midi'); weg = [x for w in alt for x in w]
            seiten = ['#k-welt-' + w for w in WELTEN[:len(alt)]] + ['#spiele']; schlecht = []
            for n in range(len(weg) + 1):
                r = await pg.evaluate(LIES, [weg[:n], seiten]); fehlt = [x for x in weg[:n + (wer == 'leni')] if n and x not in r['offen'] and not (n == 12 and x == 'akkord1')]  # noch ungespielt: Die linke Hand kommt jetzt davor
                fertig, k = [], 0
                for w in alt:
                    k += len(w); fertig.append(n >= k + (wer == 'emma'))  # Emma: Wer in der nächsten Welt schon gespielt hat, behält den Haken
                if fehlt: schlecht.append(f'Stand {n}: jetzt zu {fehlt}')
                if any(f and not g for f, g in zip(fertig, r['ok'])): schlecht.append(f'Stand {n}: Welt nicht mehr geschafft {r["ok"]}')
                if n > 1 and n < len(weg) and r['ziel'] in NEU[wer] and r['ziel'] not in ('antwort', 'noten-cde'): schlecht.append(f'Stand {n}: zurückgeschickt zu {r["ziel"]}')
                if n == len(weg) and not r['schatz']: schlecht.append('Schatz verloren')
                if n in (0, 4, 8, 12, len(weg)): print(f'     {wer}, {n} alte Stationen: weiter mit {r["ziel"]}, Angebot {r["frisch"] or "keins"}, Welten {sum(r["ok"])}')
            ok(not schlecht, f'{wer}: {len(weg) + 1} alte Stände, nichts zu, keine Welt verloren, niemand zurückgeschickt', schlecht[:4])
            r = await pg.evaluate(LIES, [[], seiten]); ok(r['ziel'] == NEU[wer][0] and len([x for x in r['offen'] if x not in ('finde-cde',)]) == 1, f'{wer}: ohne Sterne beginnt der Weg mit der neuen Station', r)
            await pg.context.close()
        # Angerechnet: schwerere Station geschafft, leichtere neue zählt mit
        pg = await neu(b, 'emma', eingabe='midi'); r = await pg.evaluate(LIES, [['noten-detektiv', 'schwarz-lauf'], []])
        await geh(pg, '#k-welt-songuniversum'); ok(await pg.locator('.kli[href="#k-lied-noten-cde"] .on').count() == 2, 'Noten-Detektiv zählt für die ersten drei Noten')
        await geh(pg, '#k-welt-toninsel'); ok(await pg.locator('.kli[href="#k-lied-zwei-drei"] .on').count() == 2, 'Drei schwarze Stufen zählen für zwei und drei')
        # Neue Karten auf Start und Karte ansehen
        await pg.evaluate(LIES, [[x for w in ALT['emma'][:3] for x in w], []]); await geh(pg, '#start'); ok('Zwei und drei' in await pg.inner_text('.kfrisch'), 'Start bietet die neue Station an'); await bild(pg, 'emma-start')
        await geh(pg, '#k-welt-toninsel'); ok(await pg.locator('.kneuzeichen').count() == 1 and '0 / 3 sitzen, 1 neu' in await pg.inner_text('.wk-fs'), 'Toninsel zeigt, was sitzt, und eine neue Station', await pg.inner_text('.wk-fs')); await bild(pg, 'emma-toninsel')
        await geh(pg, '#weltkarte', 900); await bild(pg, 'emma-weltkarte'); await geh(pg, '#spiele'); await bild(pg, 'emma-spiele')
        await geh(pg, '#k-lied-akkord1'); ok(await pg.locator('.keys em').count() == 0 or await pg.evaluate("[...document.querySelectorAll('.keys em')].every((e) => e.textContent === '🐰')"), 'Ab der Akkordstadt keine Tiere mehr, nur der Hase am B')
        await pg.evaluate("P.s.kid.offen = true; P.save()"); await geh(pg, '#start'); await geh(pg, '#k-lied-geburtstag'); ok(await pg.locator('.kteile a').count() == 2, 'Happy Birthday bietet beide Teile an'); await bild(pg, 'emma-geburtstag')
        await pg.click('.kteile a'); await pg.wait_for_timeout(500); await pg.click('[data-i=los]'); await pg.click('.back'); await pg.wait_for_timeout(300); ok(pg.url.endswith('#k-lied-geburtstag'), 'Vom Teil zurück zum ganzen Lied', pg.url)
        await pg.context.close()
        # Neue Stationen durchspielen
        for wer, ids in NEU.items():
            pg = await neu(b, wer, eingabe='midi'); await pg.evaluate("P.input.midi(); P.s.kid.offen = true; P.save(); const t0 = P.audio.tone; P.audio.tone = (m, ...a) => { window.__ton = m; return t0(m, ...a); }")
            for x in ids:
                await geh(pg, '#start'); await geh(pg, '#k-lied-' + x); await bild(pg, x + '-intro'); await pg.click('[data-i=los], [data-go]'); await pg.wait_for_timeout(700); await bild(pg, x)
                t = await pg.evaluate(SPIEL, x == 'k-hoch-tief'); await bild(pg, x + '-ende')
                ok(await pg.evaluate(f"P.s.kid.stars['{x}'] >= 2") and 'Neuer Sticker' in t, f'{x}: gespielt, Sterne und Sticker', t)
            if wer == 'leni': ok(await pg.evaluate("window.__falsch") in ('Hör noch mal: Es brummt.', 'Hör noch mal: Es piepst.'), 'Falsch gehört: freundlicher Hinweis', await pg.evaluate("window.__falsch"))
            ok(not await pg.evaluate('__geraet'), f'{wer}: alles aus Picos Aufnahmen', await pg.evaluate('__geraet'))
            # Tippen am Bildschirm bringt keine Sterne, auch nicht bei den neuen Arten
            await pg.evaluate("P.s.kid.stars = {}; P.save(); P.input.touch()"); x = ids[1]; await geh(pg, '#start'); await geh(pg, '#k-lied-' + x); await pg.click('[data-go]'); await pg.wait_for_timeout(300)
            await pg.evaluate("window.__n = (m) => P.input.emit(m, true, 'touch'); window.__f = (m) => P.input.emit(m, false, 'touch')"); t = await pg.evaluate(SPIEL, False); ok(not await pg.evaluate(f"P.s.kid.stars['{x}']") and 'auf deinem Keyboard' in t, f'{x}: Tippen bringt keine Sterne', t)
            await geh(pg, '#k-pfoten'); await bild(pg, wer + '-pfoten')
            for _ in range(2): await pg.click('[data-w]'); await pg.wait_for_timeout(250); await bild(pg, f'{wer}-pfoten{_ + 2}')
            ok(await pg.locator('.kpfoten a.btn[href^="#k-lied-"]').count() == 1, f'{wer}: Aufwärmen führt zur nächsten Station')
            await geh(pg, '#k-frei'); await pg.click('[data-idee]'); await pg.wait_for_timeout(200); ok((await pg.inner_text('.kpico')).startswith('Spiel'), f'{wer}: Pico hat eine Idee'); await bild(pg, wer + '-frei')
            await geh(pg, '#spiele'); ok(('Trommel' in await pg.inner_text('main')) == (wer == 'emma') and ('Extra' in await pg.inner_text('main')) == (wer == 'emma'), f'{wer}: Trommel und Extra-Übungen nur bei Emma')
            await pg.context.close()
        pg = await neu(b, 'leni', eingabe='midi'); r = await pg.evaluate(MIKRO, K.BASE + 'node_modules/@audio-samples/piano-velocity8/audio/')
        if r:
            print('    ', r); ok(r['g'] >= r['gN'] * .95 and r['gf'] <= r['gfN'] * .05, 'Mikrofon: schwarze Gruppen erkannt, falsche Tasten nicht', r); ok(r['l'] >= r['lN'] * .9 and r['lf'] <= 1, 'Mikrofon: tiefe und hohe Töne erkannt, nicht verwechselt', r)
        else: ok(False, 'Klavieraufnahmen fehlen, siehe tools/eingabe.py')
        await pg.context.close()
        # Pausenhinweis einmal am Tag
        pg = await neu(b, 'leni', eingabe='midi'); await pg.evaluate("P.input.midi(); P.s.days[P.day()] = 500; P.s.kid.offen = true; P.save()")
        for i in range(2):
            await geh(pg, '#start'); await geh(pg, '#k-lied-k-zwei-drei'); await pg.click('[data-go]'); await pg.wait_for_timeout(300); t = await pg.evaluate(SPIEL, False); ok(('Für heute' in t) == (i == 0), f'Pausenhinweis beim {i + 1}. Mal: {"ja" if i == 0 else "nein"}', t)
        await pg.context.close()
        # Knöpfe auf allen Größen
        for g in K.GROESSEN:
            for wer, ids in NEU.items():
                pg = await neu(b, wer, eingabe='midi', groesse=g); await pg.evaluate("P.s.kid.offen = true; P.save()")
                for x in ids:
                    await geh(pg, '#k-lied-' + x); s = await pg.evaluate(K.SICHTBAR, '.kintro button, .ask button'); ok(not s, f'{g[0]}×{g[1]} {x}: Knöpfe sichtbar', s)
                    await pg.click('[data-i=los], [data-go]'); await pg.wait_for_timeout(300)
                    if x != 'k-broetchen-s':
                        s = await pg.evaluate("(() => { const a = document.querySelector('.ask').getBoundingClientRect(), k = document.querySelector('.keys').getBoundingClientRect(); return a.bottom <= k.top + 2 && a.top >= 0 && document.documentElement.scrollWidth <= innerWidth ? '' : [a.top, a.bottom, k.top].join(); })()"); ok(not s, f'{g[0]}×{g[1]} {x}: Aufgabe ganz zu sehen', s)
                    if g[0] in (390, 844): await bild(pg, f'{g[0]}-{x}')
                await geh(pg, '#k-pfoten'); s = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"); ok(s, f'{g[0]}×{g[1]} {wer}: Aufwärmen ohne Querscrollen'); await pg.context.close()
        await b.close()
    print('Alles in Ordnung.' if not K.FEHLER else f'{len(K.FEHLER)} Fehler'); sys.exit(1 if K.FEHLER else 0)

if __name__ == '__main__':
    K.BILDER = sys.argv[2] if len(sys.argv) > 2 else ''
    asyncio.run(main())
