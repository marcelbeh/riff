#!/usr/bin/env python3
"""PLAY 01: Picos Stimme aufnehmen und prüfen.

  python3 tools/stimme.py pruefe [Basis-URL]            sind alle Sätze aufgenommen? (auch in der GitHub-Prüfung)
  python3 tools/stimme.py neu MODELL.onnx [Basis-URL]   fehlende Sätze sprechen lassen, nicht mehr benutzte entfernen
                                                        (mit „alle“ am Ende: alles neu)

Stimme: Piper „kerstin“ (de, low), Datensatz CC0, https://github.com/rhasspy/dataset-voice-kerstin
Braucht für „neu“: pip install piper-tts, ffmpeg. Die App prüft beim Abspielen Satz für Satz (pianova/js/stimme.js).
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ORT = Path(__file__).resolve().parent.parent / 'pianova/stimme'
# Englische Wörter und Tonnamen lautgerecht für die deutsche Stimme
LAUT = [('Happy Birthday', 'Häppi Börsdeh'), ('Klavier-Coach', 'Klavier-Kohtsch'), ('Band-Bass', 'Bänd-Bass'), ('Band', 'Bänd'), ('Challenge', 'Tschällendsch'),
        ('Keyboard', 'Kiebord'), ('Songs', 'Ssongs'), ('Fis', 'Fiss'), ('Cis', 'Ziss'), ('Gis', 'Giss'), ('Ais', 'A-iss'), ('Dis', 'Diss'), ('Psst', 'Psst,')]


async def texte(basis):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg = await b.new_page()
        await pg.goto(basis + 'wer.html'); await pg.click('[data-wer=leni]'); await pg.wait_for_function('window.P && P.sprechtexte')
        l = await pg.evaluate('P.sprechtexte()'); await b.close(); return l


def lies():
    try:
        d = (ORT / 'pico.bin').read_bytes(); ix = json.loads((ORT / 'pico.json').read_text(encoding='utf-8'))
        assert ix['bytes'] == len(d); return {s: d[a:a + n] for s, (a, n) in ix['saetze'].items()}
    except (OSError, ValueError, AssertionError, KeyError):
        return {}


def sprich(v, cfg, text):
    s = re.sub(r'[„“”]', '', text)
    for a, b in LAUT:
        s = re.sub(r'\b' + a + r'\b', b, s)
    if s.endswith(','):
        s = s[:-1] + '.'
    roh = b''.join(c.audio_int16_bytes for c in v.synthesize(s, cfg))
    import numpy as np
    x = np.frombuffer(roh, np.int16).astype(np.float32) / 32768
    laut = np.sqrt(np.convolve(x * x, np.ones(320) / 320, 'same')); teil = x[laut > .1 * laut.max()]
    x = np.tanh(x * (.13 / max(1e-4, float(np.sqrt(np.mean(teil * teil)))))); roh = (x * 32000).astype(np.int16).tobytes()  # gleiche Lautstärke für alle Sätze
    # Stille an den Rändern weg, gleiche Lautstärke, weiche Kanten
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,highpass=f=70,afade=t=in:d=0.01'
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(v.config.sample_rate), '-ac', '1', '-i', '-', '-af', f, '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=roh, stdout=subprocess.PIPE, check=True).stdout


def main():
    a = sys.argv[1:]
    if not a or a[0] not in ('pruefe', 'neu'):
        sys.exit(__doc__)
    basis = next((x for x in a if x.startswith('http')), 'http://localhost:8123/riff/').rstrip('/') + '/'
    soll, da = asyncio.run(texte(basis)), lies()
    if a[0] == 'pruefe':
        fehlt = [s for s in soll if s not in da]; zuviel = [s for s in da if s not in soll]
        print(f'{len(soll)} Sätze, {len(fehlt)} ohne Aufnahme, {len(zuviel)} überflüssig'); [print('  fehlt:', s) for s in fehlt[:20]]
        sys.exit(1 if fehlt else 0)
    from piper_tts import PiperVoice, SynthesisConfig
    v, cfg = PiperVoice.load(a[1]), SynthesisConfig(length_scale=1.1, noise_scale=.6, noise_w_scale=.75)
    # Das „ch“ in „ich“ kommt zerlegt an (c und Häkchen), das Modell kennt nur das ganze Zeichen. Ohne diese Zeile fehlt der Laut
    zerlegt = v.phonemize; v.phonemize = lambda s: [list(unicodedata.normalize('NFC', ''.join(x))) for x in zerlegt(s)]
    aus, ix, neu = bytearray(), {}, 0
    for s in soll:
        d = None if 'alle' in a else da.get(s)
        if d is None:
            d = sprich(v, cfg, s); neu += 1
        ix[s] = [len(aus), len(d)]; aus += d
    ORT.mkdir(exist_ok=True); (ORT / 'pico.bin').write_bytes(aus)
    (ORT / 'pico.json').write_text(json.dumps({'stimme': 'Piper kerstin (CC0)', 'bytes': len(aus), 'saetze': ix}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(soll)} Sätze, {neu} neu gesprochen, {len(aus) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
