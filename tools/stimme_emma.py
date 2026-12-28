#!/usr/bin/env python3
"""PLAY 01: Picos Stimme für Emma (Q2) aufnehmen und prüfen.

  python3 tools/stimme_emma.py pruefe [Basis-URL]           hat jeder Satz eine Aufnahme? (auch in der GitHub-Prüfung)
  python3 tools/stimme_emma.py neu ABLAGE [Basis-URL]       fehlende Sätze sprechen lassen, nicht mehr benutzte entfernen
                                                            (mit „alle“ am Ende: alles neu)

Welche Sätze Emma hört, steht in P.EMMA_SPRICHT und P.EMMA_HILFT (pianova/js/pico-texte.js), dazu P.emmaTexte und P.emmaHilfe (kids.js).
Stimme: künstlich entworfen mit Qwen3-TTS (Apache 2.0), kein echter Mensch. Vorlage: tools/pico-stimme-q2.wav, ohne sie klingt Pico anders.
Braucht für „neu“: pip install qwen-tts soundfile librosa phonemizer-fork espeakng-loader, ffmpeg, Zugriff auf huggingface.co (HF_HUB_DISABLE_XET=1). Rund eine halbe Minute je Satz ohne Grafikkarte.
Jeder Satz wird mit Spracherkennung (Whisper) gegengehört, dazu die Stimmhöhe geprüft, bis zu acht Versuche, der beste bleibt.
Tonnamen werden in Lautschrift gesprochen (TON) und einzeln gegengehört: Ein Lautmodell vergleicht jeden Tonnamen im Satz mit allen anderen. Klingt ein
anderer besser oder fast so gut, gilt der Versuch nicht. Bleibt ein Satz ungeklärt, bricht „neu“ ab, statt eine falsche Aufnahme einzubauen. ABLAGE merkt sich fertige Sätze.
"""
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.path = [x for x in sys.path if Path(x or '.').resolve() != Path(__file__).resolve().parent]  # sonst hält Python tools/profile.py für sein eigenes Modul
ORT = Path(__file__).resolve().parent.parent / 'pianova/stimme'
VORLAGE = Path(__file__).resolve().parent / 'pico-stimme-q2.wav'
VORLAGE_TEXT = 'Ich bin Pico, und ich begleite dich durch die Musik. Wir nehmen uns Zeit und spielen das Lied ganz in Ruhe.'
EINS = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
# So geschrieben kommt jeder Tonname deutlich, dazu die Laute für die Gegenprobe
TON = {'C': ('Zeh', 'ts eː'), 'D': ('Deh', 'd eː'), 'E': ('Eh', 'eː'), 'F': ('Eff', 'ɛ f'), 'G': ('Geh', 'ɡ eː'), 'A': ('Ah', 'ɑː'), 'B': ('Beh', 'b eː'), 'H': ('Hah', 'h ɑː'),
       'Cis': ('Ziss', 'ts ɪ s'), 'Dis': ('Diss', 'd ɪ s'), 'Fis': ('Fiss', 'f ɪ s'), 'Gis': ('Giss', 'ɡ ɪ s'), 'Ais': ('Ah-iss', 'ɑː ɪ s')}
TONNAME = re.compile(r'\b(Cis|Dis|Fis|Gis|Ais|[A-H])\b')
KLAR = 3.0  # So viel besser (log-Wahrscheinlichkeit) muss der richtige Tonname passen als jeder andere
ZEHN = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']


async def texte(basis):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg = await b.new_page()
        await pg.goto(basis + 'wer.html'); await pg.click('[data-wer=emma]'); await pg.wait_for_function('window.P && P.emmaTexte')
        l = await pg.evaluate('[...new Set([...P.emmaTexte(), ...P.emmaHilfe()])].sort()'); await b.close(); return l


def lies():
    try:
        d = (ORT / 'emma.bin').read_bytes(); ix = json.loads((ORT / 'emma.json').read_text(encoding='utf-8'))
        assert ix['bytes'] == len(d); return {s: d[x[0]:x[0] + x[1]] for s, x in ix['saetze'].items()}
    except (OSError, ValueError, AssertionError, KeyError):
        return {}


def wort(m):
    n = int(m.group()); return EINS[n] if n < 20 else (EINS[n % 10] + 'und' if n % 10 else '') + ZEHN[n // 10]


def schlicht(t):
    return re.sub(r'[^a-zäöüß]', '', re.sub(r'\d+', wort, t.lower()))


def lautschrift(s):
    return re.sub(r'\d+', wort, TONNAME.sub(lambda m: TON[m[1]][0], re.sub('[„“”"]', '', s)))


def gleich(t):
    """Für den Textvergleich: „Zeh“, „C“ und „Ziss“, „Cis“ gleich schreiben. Ob der Tonname stimmt, prüft tonprobe()"""
    for name, (so, _) in TON.items():
        t = re.sub(r'\b' + so + r'\b', name, t, flags=re.I)
    return t


def lautmodell():
    import espeakng_loader
    import torch
    from huggingface_hub import hf_hub_download
    from phonemizer.backend import EspeakBackend
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    from phonemizer.separator import Separator
    from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2ForCTC
    EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
    N = 'facebook/wav2vec2-lv-60-espeak-cv-ft'; es = EspeakBackend('de', language_switch='remove-flags'); fe = Wav2Vec2FeatureExtractor.from_pretrained(N)
    m = Wav2Vec2ForCTC.from_pretrained(N).eval(); vok = json.loads(Path(hf_hub_download(N, 'vocab.json')).read_text(encoding='utf-8')); rueck = {i: z for z, i in vok.items()}

    def laute(t):
        return [z for z in es.phonemize([t], separator=Separator(phone=' ', word=' | ', syllable=''), strip=True)[0].split() if z in vok and z != '|'] if re.search(r'\w', t) else []

    def tonprobe(s, y):
        """Je Tonname im Satz: (Name, Vorsprung vor dem nächstbesten, nächstbester). y: 16 kHz. Dazu die gehörten Laute"""
        with torch.no_grad():
            lp = m(fe(y, sampling_rate=16000, return_tensors='pt').input_values).logits.log_softmax(-1)[0]
        teile = TONNAME.split(re.sub('[„“”"]', '', s)); basis = [TON[t][1].split() if i % 2 else laute(t) for i, t in enumerate(teile)]; aus = []

        def passt(l):
            z = torch.tensor([vok[x] for q in l for x in q]); return -float(torch.nn.functional.ctc_loss(lp[:, None], z[None], [len(lp)], [len(z)], blank=vok['<pad>'], reduction='sum'))
        for i in range(1, len(teile), 2):
            w = {n: passt(basis[:i] + [l.split()] + basis[i + 1:]) for n, (_, l) in TON.items()}; andere = max((n for n in w if n != teile[i]), key=w.get)
            aus.append((teile[i], round(w[teile[i]] - w[andere], 1), andere))
        ids = lp.argmax(-1).tolist(); return aus, ' '.join(rueck[a] for a, b in zip(ids, [None] + ids) if a != b and a != vok['<pad>'])
    return tonprobe


def abstand(a, b):
    z = list(range(len(b) + 1))
    for i, x in enumerate(a):
        n = [i + 1]
        for j, y in enumerate(b):
            n.append(min(z[j + 1] + 1, n[j] + 1, z[j] + (x != y)))
        z = n
    return z[-1] / max(1, len(a))


def mp3(x, rate):
    import numpy as np
    x = np.asarray(x, np.float32); laut = np.sqrt(np.convolve(x * x, np.ones(rate // 50) / (rate // 50), 'same')); teil = x[laut > .1 * laut.max()]
    x = np.tanh(x * (.13 / max(1e-4, float(np.sqrt(np.mean(teil * teil))))))  # gleiche Lautstärke wie in tools/stimme.py
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,afade=t=in:d=0.03,areverse,highpass=f=60,afade=t=in:d=0.01'
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', f, '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=(x * 32000).astype(np.int16).tobytes(), stdout=subprocess.PIPE, check=True).stdout


def hoehe(x, rate):
    """Mittlere Stimmhöhe in Hertz und Anteil mit Stimmton. Kurze Ausrufe geraten sonst manchmal geflüstert oder in fremder Lage."""
    import librosa
    import numpy as np
    f, v, _ = librosa.pyin(librosa.resample(np.asarray(x, np.float32), orig_sr=rate, target_sr=16000), fmin=60, fmax=600, sr=16000, fill_na=None)
    return (float(np.median(f[v])) if v.any() else 0), float(v.mean())


def sprich(offen, ablage):
    import numpy as np
    import torch
    import torchaudio.functional as F
    from qwen_tts import Qwen3TTSModel
    from transformers import WhisperForConditionalGeneration, WhisperProcessor
    tts = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cpu', dtype=torch.bfloat16)
    vor = tts.create_voice_clone_prompt(ref_audio=str(VORLAGE), ref_text=VORLAGE_TEXT)
    wp, wm = WhisperProcessor.from_pretrained('openai/whisper-small'), WhisperForConditionalGeneration.from_pretrained('openai/whisper-small')
    tonprobe = lautmodell() if any(TONNAME.search(s) for s in offen) else None
    for k, s in enumerate(offen):
        best = None; sagt = lautschrift(s)
        for v in range(8):  # meist reicht der erste Versuch
            seed = 100 + v; torch.manual_seed(seed)
            w, rate = tts.generate_voice_clone(text=sagt, language='German', voice_clone_prompt=vor, max_new_tokens=40 + 2 * len(s))
            x = np.asarray(w[0], np.float32); y = F.resample(torch.tensor(x), rate, 16000).numpy()
            ids = wm.generate(wp(y, sampling_rate=16000, return_tensors='pt').input_features, language='de', task='transcribe', max_new_tokens=80)
            hoert = wp.batch_decode(ids, skip_special_tokens=True)[0].strip(); dauer = len(x) / rate
            # Zu lang gesprochen heißt meist: gestockt oder etwas angehängt
            wert = abstand(schlicht(s), schlicht(gleich(hoert))) + max(0, dauer - (1.6 + .11 * len(s))) * .1
            hz, anteil = hoehe(x, rate); fremd = not s.startswith('Psst!') and not (105 <= hz <= 215 and anteil > .2); wert += .3 * fremd
            toene, laute = tonprobe(s, y) if TONNAME.search(s) else ([], ''); unklar = any(d < KLAR for _, d, _ in toene); wert += unklar
            if best is None or wert < best[0]:
                best = (wert, x, hoert, dauer, toene, laute, seed)
            if wert < .04 or (v > 1 and best[0] < .3):
                break
        name = hashlib.md5(s.encode()).hexdigest()
        (ablage / f'{name}.mp3').write_bytes(mp3(best[1], rate))
        (ablage / f'{name}.json').write_text(json.dumps({'satz': s, 'wert': round(best[0], 3), 'gehoert': best[2], 'dauer': round(best[3], 2), 'versuche': v + 1, 'toene': best[4], 'laute': best[5], 'seed': best[6]}, ensure_ascii=False), encoding='utf-8')
        print(f'{k + 1}/{len(offen)} {best[0]:.2f} {best[3]:.1f}s v{v + 1} {s} | {best[2]} {best[4] or ""}', flush=True)


def main():
    a = sys.argv[1:]
    if not a or a[0] not in ('pruefe', 'neu') or (a[0] == 'neu' and len(a) < 2):
        sys.exit(__doc__)
    basis = next((x for x in a if x.startswith('http')), 'http://localhost:8123/riff/').rstrip('/') + '/'
    soll, da = asyncio.run(texte(basis)), lies()
    if a[0] == 'pruefe':
        fehlt = [s for s in soll if s not in da]; zuviel = [s for s in da if s not in soll]
        print(f'Emma: {len(soll)} Sätze, {len(fehlt)} ohne Aufnahme, {len(zuviel)} überflüssig'); [print('  fehlt:', s) for s in fehlt[:20]]
        sys.exit(1 if fehlt or not soll else 0)
    ablage = Path(a[1]); ablage.mkdir(parents=True, exist_ok=True); datei = lambda s: ablage / (hashlib.md5(s.encode()).hexdigest() + '.mp3')
    offen = [s for s in soll if not datei(s).exists() and ('alle' in a or s not in da)]
    if offen:
        sprich(offen, ablage)
    unklar = [s for s in soll if datei(s).exists() and any(d < KLAR for _, d, _ in json.loads(datei(s).with_suffix('.json').read_text(encoding='utf-8')).get('toene', []))]
    if unklar:
        sys.exit('Tonname nicht eindeutig, nichts eingebaut: ' + ' / '.join(unklar))
    aus, ix = bytearray(), {}
    for s in soll:
        d = datei(s).read_bytes() if datei(s).exists() else da[s]; ix[s] = [len(aus), len(d)]; aus += d
    (ORT / 'emma.bin').write_bytes(aus)
    (ORT / 'emma.json').write_text(json.dumps({'stimme': 'Q2, entworfen mit Qwen3-TTS (Apache 2.0)', 'bytes': len(aus), 'saetze': ix}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(soll)} Sätze, {len(offen)} neu gesprochen, {len(aus) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
