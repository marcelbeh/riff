#!/usr/bin/env python3
"""PLAY 01: Klang der Mitspiel-Gitarre. Aufnahmen laden, Tonhöhen und Bending stimmen, Ersatzklang springt ein.

  python3 tools/gitarrenklang.py [Basis-URL]      Standard: http://localhost:8123/riff/
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []


def ok(bed, text, mehr=''):
    print(('OK   ' if bed else 'FEHL ') + text + (f'   [{str(mehr)[:400]}]' if not bed else ''))
    if not bed:
        FEHLER.append(text)


# Spielt einzelne Ereignisse in einen stillen Rechen-Kontext und misst Tonhöhe (Cent neben dem Soll) und Spitze
MESSEN = """async (faelle) => {
  const m = await import(new URL('js/guitar.js', document.baseURI).href);
  const echt = await m.ladeKlang(), sr = 44100, aus = [];
  for (const f of faelle) {
    const ctx = new OfflineAudioContext(1, 2 * sr, sr);
    const g = new m.Guide({ bars: [] }, 32); g.setLevel(1); g.connect(ctx, ctx.destination); g.strike(f.e, 0, 1.6);
    const x = (await ctx.startRendering()).getChannelData(0);
    let spitze = 0, summe = 0; for (const v of x) { if (!(Math.abs(v) <= spitze)) spitze = Math.abs(v); summe += v; }
    let cent = null;
    if (f.soll) {
      // Stärkste Übereinstimmung der ersten drei Teiltöne im Umkreis von 90 Cent um das Soll
      const start = Math.round(f.ab * sr), n = 22050, f0 = 440 * 2 ** ((f.soll - 69) / 12); let best = -1;
      for (let c = -90; c <= 90; c += 3) {
        let staerke = 0;
        for (let h = 1; h <= 3; h++) { const w = (2 * Math.PI * f0 * h * 2 ** (c / 1200)) / sr; let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = x[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); a += v * Math.cos(w * i); b += v * Math.sin(w * i); } staerke += a * a + b * b; }
        if (staerke > best) { best = staerke; cent = c; }
      }
    }
    aus.push({ cent, spitze, gut: Number.isFinite(summe) });
  }
  return { echt, aus };
}"""
OFFEN = [64, 59, 55, 50, 45, 40]


def ton(s, f, **mehr):
    return {'t': 0, 'd': 16, 'at': 1, 'n': [{'s': s, 'f': str(f)}], **mehr}


async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}
        b = await p.chromium.launch(**kw)
        for echt in (True, False):
            name = 'Aufnahmen' if echt else 'Ersatzklang'
            ctx = await b.new_context(service_workers='block')
            if not echt:
                await ctx.route('**/assets/klang/**', lambda r: r.fulfill(status=404))
            q = await ctx.new_page(); q.on('pageerror', lambda e: ok(False, 'JavaScript-Fehler', e))
            await q.goto(BASE + 'wer.html')
            toene = [(s, f) for s in range(6) for f in (0, 3, 5, 8, 12, 15, 19)]
            r = await q.evaluate(MESSEN, [{'e': ton(s, f), 'soll': OFFEN[s] + f, 'ab': .3} for s, f in toene])
            ok(r['echt'] is echt, f'{name}: ' + ('alle Aufnahmen geladen' if echt else 'fehlen die Aufnahmen, geht es ohne sie weiter'))
            daneben = [(t, a['cent']) for t, a in zip(toene, r['aus']) if abs(a['cent']) > 12]
            ok(not daneben, f'{name}: {len(toene)} Töne auf allen Saiten stimmen', daneben)
            ok(all(a['gut'] and .02 < a['spitze'] < 1 for a in r['aus']), f'{name}: jeder Ton klingt, keiner übersteuert', [a['spitze'] for a in r['aus']])
            griff = {'t': 0, 'd': 16, 'n': [{'s': s, 'f': f} for s, f in enumerate('013230')]}
            r = (await q.evaluate(MESSEN, [
                {'e': ton(1, 8, bend='voll'), 'soll': 69, 'ab': 1.0}, {'e': ton(1, 8, bend='½'), 'soll': 68, 'ab': 1.0},
                {'e': ton(2, 5, leg='h'), 'soll': 60, 'ab': .3}, {'e': ton(2, 5, grace=[{'s': 2, 'f': '3'}]), 'soll': 60, 'ab': .3},
                {'e': ton(2, 5, vib=True)}, {'e': ton(2, 'X')}, {'e': griff}, {'e': {**griff, 'at': 2, 'stroke': 'u'}}]))['aus']
            ok(all(abs(a['cent']) < 25 for a in r[:4]), f'{name}: Bending, gebundene Töne und Vorschläge treffen den Zielton', r[:4])
            ok(all(a['gut'] and .01 < a['spitze'] <= 1.2 for a in r), f'{name}: Vibrato, abgedämpfte Saiten und Griffe klingen', r)
            await ctx.close()
        await b.close()
    print('\nAlles in Ordnung.' if not FEHLER else f'\n{len(FEHLER)} Fehler'); sys.exit(bool(FEHLER))

asyncio.run(main())
