#!/usr/bin/env python3
"""PLAY 01: Welche Tests laufen, in welchen Gruppen. Genutzt von .github/workflows/pruefung.yml.

  python3 tools/pruefung.py plan kurz|geaendert|alles [Basis]   zeigt die Gruppen (Basis für geaendert: origin/main)
  python3 tools/pruefung.py lauf <Test> [<Test> ...]            führt Tests aus, Seite unter http://localhost:8123/riff/

Stufen:
  kurz       nur der Kurztest (Smoke-Test; die Versionsprüfung läuft immer davor)
  geaendert  Kurztest und die Tests zum geänderten Bereich. Gemeinsam genutzte oder nicht zugeordnete Dateien: alles
  alles      jeder Test

Ein neuer Test kommt in TESTS. Fehlt eine Datei aus tools/ hier oder ein Teil aus wolken.py oder sterne.py,
bricht der Plan ab, damit kein Test still verloren geht.
"""
import fnmatch
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL = 'http://localhost:8123/riff/'


def py(datei, *args):
    return ['python3', f'tools/{datei}.py', *(args or [URL])]


# Name: (ungefähre Sekunden auf GitHub, Befehle, Umgebung)
TESTS = {
    'smoke': (80, [py('smoke')], {}),
    'kurse': (35, [py('kurse')], {}),
    'reference': (20, [py('reference')], {}),
    'menue': (40, [py('menue')], {}),
    'tracks': (25, [py('tracks')], {}),
    'thema': (55, [py('thema')], {}),
    'daten': (30, [py('daten')], {}),
    'profile': (45, [py('profile')], {}),
    'eingabe': (120, [py('eingabe')], {}),
    'eigene': (5, [py('eigene')], {}),
    'gitarrenklang': (30, [py('gitarrenklang')], {}),
    'songdatei': (20, [py('songdatei')], {}),
    'trennung': (35, [py('trennung')], {}),
    'zurueck': (45, [py('zurueck')], {}),
    'kidsablauf': (250, [py('kidsablauf')], {}),
    'stimme': (30, [py('stimme', 'pruefe', URL), ['python3', 'tools/aussprache.py'],
                    py('stimme_emma', 'pruefe', URL), py('emmastimme')], {}),
    'leniweg': (95, [py('leniweg')], {}),
    'kidslehrplan': (320, [py('kidslehrplan')], {}),
    'wolken-1': (520, [py('wolken')], {'NUR': 'inhalt tore schritte takt offen'}),
    'wolken-2': (480, [py('wolken')], {'NUR': 'rest erfinden'}),
    'sterne-1': (145, [py('sterne')], {'NUR': 'inhalt tore methode song'}),
    'sterne-2': (705, [py('sterne')], {'NUR': 'alle'}),
    'griffe': (65, [py('griffe')], {}),
    'offline': (10, [['python3', 'tools/offline.py']], {}),
    'haende': (25, [py('haende')], {}),
    'haltung': (20, [py('haltung')], {}),
    'handbuch': (30, [py('handbuch')], {}),
    'tonnamen': (15, [py('tonnamen')], {}),
    'feste': (15, [py('feste')], {}),
    'fenster': (20, [py('fenster')], {}),
    'unterbrechung': (85, [py('unterbrechung')], {}),
    'lernweg': (95, [py('lernweg')], {}),
    'online': (45, [py('online'), py('familie')], {}),  # braucht tools/online-server.mjs
}
GRUPPEN = 6  # gleichzeitig laufende Gruppen bei „alles“

# Bereiche, die klar abgegrenzt sind. Alles, was hier nicht steht, gilt als gemeinsam genutzt: dann alles.
KINDER = [t for t in TESTS if t not in ('reference', 'menue', 'kurse', 'tracks', 'eigene', 'songdatei', 'gitarrenklang', 'haende', 'haltung')]
BEREICHE = [
    (['*.md'], []),
    (['pianova/handbuch.html', 'pianova/css/handbuch.css', 'pianova/js/handbuch.js', 'pianova/js/knoepfe.js'],
     ['handbuch', 'thema', 'offline']),
    (['pianova/js/beispiel.js', 'pianova/js/haende.js', 'pianova/js/haende-modell.js', 'vendor/three/*',
      'pianova/js/haltung.js', 'pianova/js/figur.js'], ['haende', 'haltung', 'offline']),
    (['js/kurs-theorie.js', 'js/kurs-praxis.js'], ['kurse', 'lernweg', 'thema', 'offline']),
    (['pianova/js/kids.js', 'pianova/js/pico.js', 'pianova/js/pico-texte.js', 'pianova/js/weltkarte.js',
      'pianova/js/wolken.js', 'pianova/js/sterne.js', 'pianova/js/stimme.js', 'pianova/stimme/*',
      'pianova/assets/worldmap/*', 'pianova/bilder/pico-*'], KINDER),
    (['assets/images/*', 'pianova/bilder/*'], ['thema', 'offline', 'handbuch']),
    (['js/guitar.js', 'assets/klang/*'], ['gitarrenklang', 'tracks', 'smoke', 'offline']),
    (['server/*', 'tools/online-server.mjs'], ['online']),
]
# Tests, die eine andere Testdatei mitbenutzen
MITBENUTZT = {
    'kidsablauf': ['stimme', 'kidslehrplan', 'leniweg'],
    'wolken': ['sterne-1', 'sterne-2'],
    'eingabe': ['kidslehrplan'],
    'online': ['online'],
    'familie': ['online'],
    'aussprache': ['stimme'],
    'stimme': ['stimme'],
    'stimme_emma': ['stimme'],
    'emmastimme': ['stimme'],
}
# Nur die Zeilen mit Build und Version: die ändert jeder Zweig, sie sagen nichts über den Bereich
VERSIONSZEILEN = {
    'js/app.js': r"APP_(VERSION|NAME) = '[\d.]+'",
    'sw.js': r"const (CACHE|VERSION) = '(riff-v)?[\d.]+'",
}


def vollstaendig():
    """Meldet Tests, die auf der Platte liegen, aber hier fehlen."""
    fehler = []
    genannt = {Path(x).stem for _, befehle, _ in TESTS.values() for b in befehle for x in b if x.startswith('tools/')}
    for f in sorted((ROOT / 'tools').glob('*.py')):
        if f.stem not in genannt | {'pruefung', 'release'}:
            fehler.append(f'tools/{f.name} steht nicht in TESTS')
    for datei in ('wolken', 'sterne'):
        m = re.search(r'for teil in \(([^)]*)\)', (ROOT / f'tools/{datei}.py').read_text(encoding='utf-8'))
        teile = {x.strip() for x in m.group(1).split(',') if x.strip()} if m else set()
        verteilt = {x for n, (_, _, env) in TESTS.items() if n.startswith(datei) for x in env.get('NUR', '').split()}
        if not teile or teile != verteilt:
            fehler.append(f'{datei}.py: Teile {sorted(teile)} passen nicht zu den Gruppen {sorted(verteilt)}')
    return fehler


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def nur_version(datei, basis):
    muster = VERSIONSZEILEN.get(datei)
    if not muster:
        return False
    weg = lambda s: re.sub(muster, '', s)
    try:
        return weg(git('show', f'{basis}:{datei}')) == weg(git('show', f'HEAD:{datei}'))
    except subprocess.CalledProcessError:
        return False


def auswahl(dateien):
    """Tests zu den geänderten Dateien, oder alle. Der Kurztest ist immer dabei."""
    tests = {'smoke'}
    for f in dateien:
        stem = Path(f).stem
        if f.startswith('tools/') and f.endswith('.py'):
            treffer = [n for n in TESTS if n == stem or n.startswith(stem + '-')] + MITBENUTZT.get(stem, [])
        else:
            treffer = next((t for muster, t in BEREICHE if any(fnmatch.fnmatch(f, m) for m in muster)), None)
        if treffer is None or (f.startswith('tools/') and not treffer):
            print(f'Alles, weil gemeinsam genutzt oder nicht zugeordnet: {f}', file=sys.stderr)
            return list(TESTS)
        tests |= set(treffer)
    return [t for t in TESTS if t in tests]


def gruppen(tests):
    """Lange Tests zuerst, jeder in die bisher kürzeste Gruppe."""
    summe = sum(TESTS[t][0] for t in tests)
    n = min(GRUPPEN, len(tests), max(1, -(-summe // 500)))
    g = [[0, []] for _ in range(n)]
    for t in sorted(tests, key=lambda t: -TESTS[t][0]):
        k = min(g, key=lambda x: x[0])
        k[0] += TESTS[t][0]
        k[1].append(t)
    return [{'name': ' '.join(x), 'tests': ' '.join(x), 'sekunden': s} for s, x in g]


def plan(stufe, basis='origin/main'):
    if stufe == 'kurz':
        return gruppen(['smoke'])
    if stufe == 'alles':
        return gruppen(list(TESTS))
    ab = git('merge-base', basis, 'HEAD').strip()
    dateien = git('diff', '--name-only', '--no-renames', ab, 'HEAD').split()
    return gruppen(auswahl([f for f in dateien if not nur_version(f, ab)]))


def lauf(tests):
    """Führt alle Tests aus. Ausgegeben wird die ganze Meldung nur bei Rot."""
    rot = []
    for t in tests:
        _, befehle, env = TESTS[t]
        start, ausgabe, gut = time.time(), '', True
        for b in befehle:
            r = subprocess.run(b, cwd=ROOT, env={**os.environ, **env}, stdout=subprocess.PIPE,
                               stderr=subprocess.STDOUT, text=True, errors='replace')
            ausgabe += r.stdout
            if r.returncode:
                gut = False
                break
        print(f"{'OK  ' if gut else 'ROT '} {t}  ({time.time() - start:.0f} s)", flush=True)
        if not gut:
            rot.append(t)
            print(f'::group::Meldungen von {t}\n{ausgabe}\n::endgroup::')
            for z in [z for z in ausgabe.splitlines() if z.startswith(('FEHL', 'Traceback', 'playwright.'))][:20]:
                print(f'::error::{t}: {z}', flush=True)
    if rot:
        print('Rot: ' + ' '.join(rot))
    return not rot


if __name__ == '__main__':
    cmd, rest = (sys.argv[1:2] or [''])[0], sys.argv[2:]
    if cmd == 'plan' and rest and rest[0] in ('kurz', 'geaendert', 'alles'):
        fehler = vollstaendig()
        if fehler:
            sys.exit('\n'.join(fehler))
        print(json.dumps(plan(*rest), ensure_ascii=False))
    elif cmd == 'lauf' and rest and all(t in TESTS for t in rest):
        sys.exit(0 if lauf(rest) else 1)
    else:
        sys.exit(__doc__)
