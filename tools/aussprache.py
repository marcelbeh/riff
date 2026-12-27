"""PLAY 01: Aussprache für Picos Stimme, zentral an einer Stelle. Genutzt von tools/stimme.py (Aufnahme) und tools/aussprache.py (Prüfung).
Der sichtbare Text in der App bleibt immer unverändert, hier geht es nur um das, was gesprochen wird.

  python3 tools/aussprache.py               Prüfwörter und alle Wörter aus den Sätzen der App prüfen (tools/aussprache.json, läuft in der GitHub-Prüfung)
  python3 tools/aussprache.py MODELL.onnx   zusätzlich messen, ob Ich-Laut und Ach-Laut in der Stimme wirklich verschieden klingen

Ablauf eines Satzes: Text → schreib() (Zahlen als Wörter, englische Wörter lautgerecht) → espeak-Lautschrift (de) → laute() (WOERTERBUCH,
dann Zeichen, die das Modell gelernt hat) → Stimme. Neues falsches Wort: Eintrag im WOERTERBUCH, dann „python3 tools/stimme.py neu MODELL“.
Piper versteht kein SSML. Pausen entstehen durch Satzzeichen und beim Abspielen zwischen den Sätzen.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ORT = Path(__file__).resolve().parent.parent
LISTE = ORT / 'tools/aussprache.json'  # Wort → Lautschrift nach dem WOERTERBUCH, geschrieben von stimme.py

# Englische Wörter und Tonnamen: so schreiben, wie ein deutsches Kind sie hört
SCHREIBUNG = {r'Am(?= (und|zu|liegen)\b|[.,])': 'A-Moll', 'When the Saints': 'Wenn se Ssehnts', 'Happy Birthday': 'Häppi Börsdeh', 'Klavier-Coach': 'Klavier-Kohtsch', 'Band-Bass': 'Bänd-Bass', 'Band': 'Bänd', 'Challenge': 'Tschällendsch',
              'Keyboard': 'Kiebord', 'Songs': 'Ssongs', 'Abschlusssong': 'Abschluss-Ssong', 'Song': 'Ssong', 'Michael, Row the Boat': 'Maikel, Roh se Boht', 'Michael': 'Maikel', 'Fis': 'Fiss', 'Cis': 'Ziss', 'Gis': 'Giss', 'Dis': 'Diss', 'Ais': 'A-iss'}
ZAHL = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split()

# Falsche Lautschrift von espeak → richtige. Betonungszeichen im falschen Wort zählen nicht
WOERTERBUCH = {'ɛɾraɪkst': 'ɛɾrˈaɪçst', 'hœkstə': 'hˈøːçstə', 'famiːlɪʲə': 'famˈiːlɪə', 'rɑkətə': 'rakˈeːtə', 'baʊplɑːn': 'bˈaʊplɑːn', 'ʃvɑnənzeː': 'ʃvˈɑːnənzˌeː', 'pɔpzɔŋs': 'pˈɔpsɔŋs', 'kɑpiːtɛːnɪn': 'kapiːtˈɛːnɪn', 'ɛszeːnts': 'sˈeːnts', 'apʃlʊsɛszɔŋ': 'ˈapʃlʊsˌɔŋ', 'ɛszɔŋ': 'sˈɔŋ', 'ʃɑmɛːleːoːn': 'kamˈɛːleːˌɔn', 'hɛnʃən': 'hˈɛnsçən', 'ɡiːrafə': 'ɡiːrˈafə', 'voːf': 'vˈaʊ', 'peːɛsɛsteː': 'pst', 'kɛŋuːruː': 'kˈɛŋɡuːrˌuː',
               'jɑkoːp': 'jˈɑːkoːp', 'mɑriː': 'mˈɛːriː', 'pɑpaɡaɪ': 'papaɡˈaɪ', 'fɔɾ': 'fˈoːɾ', 'vaɪhnaxtən': 'vˈaɪnaxtən', 'vaɪhnaxtsliːt': 'vˈaɪnaxtslˌiːt', 'vaɪhnaxtsliːdɜ': 'vˈaɪnaxtslˌiːdɜ',
               'lɑtɜnɛnliːt': 'latˈɛɾnənlˌiːt', 'lɑtɜnɛntsaɪt': 'latˈɛɾnəntsˌaɪt', 'ʃtɪkɜ': 'stˈɪkɜ', 'naxaɪnandɜ': 'nɑːxaɪnˈandɜ', 'fiːɾtəlmaɾʃ': 'fˈɪɾtəlmˌaɾʃ',
               'fiːɾtəl': 'fˈɪɾtəl', 'fʊxs': 'fˈʊks', 'daxs': 'dˈaks', 'vøːɡəl': 'fˈøːɡəl', 'draŋɛbliːbən': 'drˈanɡəblˌiːbən', 'nɛçstə': 'nˈɛːçstə', 'nɛçstən': 'nˈɛːçstən', 'ɔktɑːvə': 'ɔktˈɑːvə',
               'vɛɾdən': 'vˈeːɾdən', 'ʃlaktsɔøk': 'ʃlˈɑːktsɔøk', 'ɑːɪs': 'ˈɑːɪs'}
# „kerstin“ hat diese Zeichen nie gelernt (Gewichte unverändert), sie blieben stumm: „Manche“ klang wie „Manne“. Gelernt hat sie den Ich-Laut als c, kurzes ü als y
ERSATZ = {'ç': 'c', 'ʏ': 'y'}
GELERNT = set(" ˈˌː.,!?:;-abdefhijklmnoprstuvxyzcøŋœɑɐɔəɛɜɡɪɾʃʊ")

# Pflichtwörter aus dem Auftrag und je Regel weitere. Ich-Laut und Ach-Laut dürfen nicht verwechselt werden
PRUEFWOERTER = 'ich nicht richtig wichtig schwierig vielleicht möchte Licht Bücher machen lachen Nacht Buch auch suchen brauchen Schule Schlüssel spielen Spaß sprechen Stimme starten verstehen zwei zehn zusammen Pferd Pflanze singen Finger springen schön fünf Töne üben Mädchen Klavier Rhythmus Melodie Takt Akkord Note Oktave Viertel Achtel manche Bienchen Hänschen Chamäleon Fuchs Dachs sechs Vögel Giraffe'.split()
# Was espeak je Wort liefern muss (geprüft nach dem Wörterbuch, vor dem Ersatz)
SOLL = {'Chamäleon': 'kamɛːleːɔn', 'Giraffe': 'ɡiːrafə', 'Fuchs': 'fʊks', 'Dachs': 'daks', 'sechs': 'zɛks', 'Vögel': 'føːɡəl', 'Viertel': 'fɪɾtəl', 'Oktave': 'ɔktɑːvə', 'Rhythmus': 'rʏtmʊs|rytmʊs', 'Melodie': 'meːloːdiː', 'Klavier': 'klaviːɾ', 'Schlüssel': 'ʃlʏsəl', 'vielleicht': 'fiːlaɪçt|fɪlaɪçt'}


def schreib(text):
    s = re.sub(r'[„“”]', '', text)
    s = re.sub(r'\b\d+\b', lambda z: zahl(int(z[0])), s)
    for a, b in SCHREIBUNG.items():
        s = re.sub(r'\b' + a + r'\b', b, s)
    return s[:-1] + '.' if s.endswith(',') else s


def zahl(n):
    if n < 20:
        return ZAHL[n]
    e, z = n % 10, {2: 'zwanzig', 3: 'dreißig', 4: 'vierzig', 5: 'fünfzig'}[n // 10]
    return (('ein' if e == 1 else ZAHL[e]) + 'und' if e else '') + z


def berichtigt(roh):
    s = unicodedata.normalize('NFC', ''.join(roh))
    for falsch, gut in WOERTERBUCH.items():
        s = re.sub(r'(?<![^\W\d_ˈˌː])[ˈˌ]?' + '[ˈˌ]?'.join(map(re.escape, falsch)) + r'(?![^\W\d_]|ː)', gut, s)
    return s


def laute(roh):
    s = berichtigt(roh)
    for a, b in ERSATZ.items():
        s = s.replace(a, b)
    return s


def regeln(wort, ipa):
    """Vergleicht Schreibung und Lautschrift eines Worts. Liefert, was nicht passt."""
    w, i, f = wort.lower(), re.sub('[ˈˌ]', '', ipa), []
    kern = re.sub('sch', '§', re.sub('([ns])schen$', r'\1s-chen', w))  # Häns-chen, biss-chen
    kern = re.sub('chs', 'ks', kern) if re.search('(fu|da|se|wa|we|o)chs', w) else kern
    kern = re.sub('^ch', 'k', kern)  # Chamäleon
    ach, ich = r'(?<![eä])[aou]ch', r'(?<![aou])ch|(?<=eu)ch|(?<=äu)ch|(?<!e)ig$'
    if re.search(ach, kern) and 'x' not in i:
        f.append('Ach-Laut fehlt')
    if re.search(ich, kern) and 'ç' not in i:
        f.append('Ich-Laut fehlt')
    if re.search(ich, kern) and not re.search(ach, kern) and 'x' in i:
        f.append('Ach-Laut statt Ich-Laut')
    if not re.search(ich + '|ig', kern) and 'ç' in i:
        f.append('Ich-Laut statt Ach-Laut')
    if re.search(r'(?<!e)ig$', w) and not i.endswith('ɪç'):
        f.append('-ig nicht als -ich')
    if '§' in kern and 'ʃ' not in i:
        f.append('SCH fehlt')
    if re.match('sp', w) and not i.startswith('ʃp') or re.match('st(?!icker)', w) and not i.startswith('ʃt'):
        f.append('SP/ST nicht als Schp/Scht')
    if re.search(r'(^|[^t])z', w) and 'ts' not in i:
        f.append('Z nicht als TS')
    if re.search('(fu|da|se|wa|we|o)chs', w) and 'ks' not in i:
        f.append('CHS nicht als KS')
    if re.match('v', w) and not i.startswith('f'):
        f.append('V nicht als F')
    if 'pf' in w and 'pf' not in i:
        f.append('PF fehlt')
    if re.search(r'ng', w) and 'ŋ' not in i and not re.search('ng(e)?(eb|ek|es|riff)', w):
        f.append('NG fehlt')
    if 'ü' in w and not re.search('[yʏ]', i) or 'ö' in w and not re.search('[øœ]', i) or 'ä' in re.sub('äu', '', w) and not re.search('ɛ', i):
        f.append('Umlaut fehlt')
    if wort in SOLL and not re.fullmatch(SOLL[wort], i.strip('.')):
        f.append('erwartet ' + SOLL[wort])
    return f


def woerter(saetze):
    return sorted({w for s in saetze for w in re.findall(r"[A-Za-zÄÖÜäöüß’-]*[A-Za-zÄÖÜäöüß]", schreib(s))} | set(PRUEFWOERTER))


def schreibe_liste(v, saetze):
    """v.phonemize muss hier noch die rohe Lautschrift liefern."""
    LISTE.write_text(json.dumps({w: berichtigt(''.join(''.join(x) for x in v(w))) for w in woerter(saetze)}, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')


def messen(modell):
    """Reibelaut am Wort messen: Der Ich-Laut klingt heller als der Ach-Laut."""
    import numpy as np
    from piper_tts import PiperVoice, SynthesisConfig
    v = PiperVoice.load(modell); roh = v.phonemize; v.phonemize = lambda s: [list(laute(x)) for x in roh(s)]
    rate, cfg = v.config.sample_rate, SynthesisConfig(length_scale=1.1, noise_scale=0., noise_w_scale=0.)

    def reibung(wort):
        x = np.frombuffer(b''.join(k.audio_int16_bytes for k in v.synthesize(wort + '.', cfg)), np.int16) / 32768; z = []
        for i in range(0, len(x) - 400, 80):
            s = np.abs(np.fft.rfft(x[i:i + 400] * np.hanning(400), 1024)) ** 2; f = np.fft.rfftfreq(1024, 1 / rate); e = s.sum()
            if e > 1e-3 and s[f < 450].sum() < .12 * e:
                z.append((f * s).sum() / e)
        return len(z) * 5, float(np.median(z)) if z else 0.
    ich, ach = [{w: reibung(w) for w in l.split()} for l in ('Nicht Richtig Möchte Licht Bücher Manche Bienchen Schwierig', 'Buch Nacht Machen Lachen Suchen Auch Brauchen')]
    for name, d in ('Ich-Laut', ich), ('Ach-Laut', ach):
        print(f'     {name}: ' + ', '.join(f'{w} {ms} ms {hz:.0f} Hz' for w, (ms, hz) in d.items()))
    a, b = np.median([x[1] for x in ich.values()]), np.median([x[1] for x in ach.values()])
    return [] if a > b + 300 and all(x[0] >= 15 for x in [*ich.values(), *ach.values()]) else [f'Ich-Laut ({a:.0f} Hz) und Ach-Laut ({b:.0f} Hz) nicht klar verschieden oder stumm']


def main():
    liste, fehler = json.loads(LISTE.read_text(encoding='utf-8')), []
    saetze = json.loads((ORT / 'pianova/stimme/pico.json').read_text(encoding='utf-8'))['saetze']
    fehler += [f'{w}: keine Lautschrift, bitte tools/stimme.py neu laufen lassen' for w in woerter(saetze) if w not in liste]
    fehler += [f'{w} [{i}]: {x}' for w, i in liste.items() for x in regeln(w, i)]
    fehler += [f'{w} [{i}]: Zeichen {sorted(set(laute(i)) - GELERNT)} kennt die Stimme nicht' for w, i in liste.items() if set(laute(i)) - GELERNT]
    # Gegenprobe: Die Regeln müssen vertauschte Laute auch wirklich finden
    for w, falsch in {'ich': 'ɪx', 'nicht': 'nɪʃt', 'Bücher': 'byːxɜ', 'machen': 'maçən', 'Buch': 'buːç', 'spielen': 'spiːlən', 'zwei': 'zvaɪ', 'Pferd': 'feːɾt', 'fünf': 'fʊnf', 'Fuchs': 'fʊxs', 'manche': 'manə'}.items():
        if not regeln(w, falsch):
            fehler.append(f'Regel greift nicht: {w} als [{falsch}]')
    if len(sys.argv) > 1:
        fehler += messen(sys.argv[1])
    print(f'{len(liste)} Wörter geprüft, davon {len(PRUEFWOERTER)} Prüfwörter')
    print('\n'.join('FEHL ' + x for x in fehler) or 'Aussprache in Ordnung.')
    sys.exit(1 if fehler else 0)


if __name__ == '__main__':
    main()
