#!/usr/bin/env python3
"""PLAY 01: Prüfung vor jedem Deploy.

  python3 tools/release.py check                       prüft Version, Build und Offline-Liste
  python3 tools/release.py bump                        zählt nur den Build hoch, zum Bauen und Testen auf einem Zweig
  python3 tools/release.py version gross|neu|fehler    vergibt Version und Build, nur direkt vor dem Livestellen

Version (2.1.1) sieht man in der App, Build (182) ist nur für die Technik:
  gross   2.1.1 wird 3.0     großer Umbruch
  neu     2.1.1 wird 2.2     neue Funktion oder Verbesserung
  fehler  2.1.1 wird 2.1.2   nur Fehler behoben
Gezählt wird ab origin/main. Deshalb vorher `git fetch origin main` und origin/main zusammenführen.

Geprüft wird:
  * Build (APP_VERSION und CACHE) und Version (APP_NAME und VERSION) passen in js/app.js und sw.js zusammen
  * jede Datei in der Offline-Liste (SHELL) gibt es wirklich
  * jedes Skript, jede CSS-Datei und jedes Bild, das der Programmcode fest nennt, steht in der Offline-Liste
  * wurde eine Datei der Offline-Liste seit dem letzten Commit auf origin/main geändert, muss die Version höher sein
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / 'js/app.js'
SW = ROOT / 'sw.js'


def read(p):
    return p.read_text(encoding='utf-8')


def versions():
    a = re.search(r"APP_VERSION = '(\d+)'", read(APP))
    c = re.search(r"CACHE = 'riff-v(\d+)'", read(SW))
    return (int(a.group(1)) if a else None, int(c.group(1)) if c else None)


def names():
    a = re.search(r"APP_NAME = '([\d.]+)'", read(APP))
    c = re.search(r"const VERSION = '([\d.]+)'", read(SW))
    return (a.group(1) if a else None, c.group(1) if c else None)


def zahl(name):
    """'2.1' und '2.1.1' vergleichbar machen"""
    t = [int(x) for x in name.split('.')]
    return tuple(t + [0] * (3 - len(t)))


def naechste(name, art):
    g, n, f = zahl(name)
    return {'gross': f'{g + 1}.0', 'neu': f'{g}.{n + 1}', 'fehler': f'{g}.{n}.{f + 1}'}[art]


def shell():
    m = re.search(r'const SHELL = \[(.*?)\];', read(SW), re.S)
    return [x for x in re.findall(r"'([^']+)'", m.group(1))]


def norm(p):
    p = p[2:] if p.startswith('./') else p
    return p


def referenced():
    """Dateien, die der Code fest nennt (keine zusammengesetzten Pfade)."""
    refs = set()
    for html in ['index.html', 'wer.html', 'pianova/index.html', 'pianova/handbuch.html', 'reference.html']:
        base = (ROOT / html).parent
        for r in re.findall(r'(?:src|href)="([^"#:]+\.(?:js|css|webp|png|woff2))"', read(ROOT / html)):
            refs.add((base / r).resolve().relative_to(ROOT).as_posix())
    for js in sorted((ROOT / 'js').glob('*.js')):
        refs.add(js.relative_to(ROOT).as_posix())
    for js in sorted((ROOT / 'pianova/js').glob('*.js')):
        refs.add(js.relative_to(ROOT).as_posix())
        for r in re.findall(r"""['"`](bilder/[\w-]+\.webp)['"`]""", read(js)):
            refs.add('pianova/' + r)
    for ton in sorted((ROOT / 'assets/klang').glob('*.flac')):
        refs.add(ton.relative_to(ROOT).as_posix())
    for css in ['styles.css', 'wer.css', 'pianova/css/app.css', 'pianova/css/handbuch.css']:
        refs.add(css)
    return refs


def changed_since_main(files):
    try:
        out = subprocess.run(['git', 'diff', '--name-only', 'origin/main', '--'] + files, cwd=ROOT,
                             capture_output=True, text=True, check=True).stdout.split()
        old = subprocess.run(['git', 'show', 'origin/main:sw.js'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
        m = re.search(r"CACHE = 'riff-v(\d+)'", old)
        return out, int(m.group(1)) if m else None
    except Exception:
        return [], None


def check(strict_bump=True):
    errors, warns = [], []
    a, c = versions()
    if a is None or c is None:
        errors.append('Version nicht gefunden (APP_VERSION in js/app.js oder CACHE in sw.js).')
    elif a != c:
        errors.append(f'Version passt nicht: js/app.js sagt {a}, sw.js sagt {c}.')
    na, nc = names()
    if na is None or nc is None or not re.fullmatch(r'\d+\.\d+(\.[1-9]\d*)?', na):
        errors.append('Version fehlt oder hat die falsche Form (APP_NAME in js/app.js, VERSION in sw.js), richtig ist 2.1 oder 2.1.1.')
    elif na != nc:
        errors.append(f'Version passt nicht: js/app.js sagt {na}, sw.js sagt {nc}.')
    sh = [norm(x) for x in shell()]
    for f in sh:
        if f in ('', 'pianova/'):
            continue
        if not (ROOT / f).is_file():
            errors.append(f'Offline-Liste nennt eine Datei, die es nicht gibt: {f}')
    shs = set(sh)
    for r in sorted(referenced()):
        if r not in shs:
            if (ROOT / r).is_file():
                errors.append(f'Fehlt in der Offline-Liste: {r}')
            else:
                errors.append(f'Code nennt eine Datei, die es nicht gibt: {r}')
    if strict_bump:
        files = [f for f in sh if f not in ('', 'pianova/')] + ['sw.js']
        diff, old = changed_since_main(files)
        diff = [d for d in diff if d != 'sw.js' or True]
        if diff and old is not None and c is not None and c <= old:
            errors.append(f'Dateien der Offline-Liste geändert ({", ".join(diff[:4])}{" …" if len(diff) > 4 else ""}), '
                          f'aber Build {c} ist nicht höher als live ({old}). Lösung: python3 tools/release.py bump')
    size = sum((ROOT / f).stat().st_size for f in sh if f not in ('', 'pianova/') and (ROOT / f).is_file())
    print(f'Version {na} · Build {a} · {len(sh)} Dateien offline · {size / 1e6:.1f} MB')
    for w in warns:
        print('Hinweis:', w)
    for e in errors:
        print('FEHLER:', e)
    return not errors


def setze(build, name=None):
    a, s = read(APP), read(SW)
    a = re.sub(r"APP_VERSION = '\d+'", f"APP_VERSION = '{build}'", a)
    s = re.sub(r"CACHE = 'riff-v\d+'", f"CACHE = 'riff-v{build}'", s)
    if name:
        a = re.sub(r"APP_NAME = '[\d.]+'", f"APP_NAME = '{name}'", a)
        s = re.sub(r"const VERSION = '[\d.]+'", f"const VERSION = '{name}'", s)
    APP.write_text(a, encoding='utf-8')
    SW.write_text(s, encoding='utf-8')


def bump():
    a, c = versions()
    n = max(a or 0, c or 0) + 1
    setze(n)
    print(f'Build {n}')


def version(art):
    """Zählt ab dem, was auf origin/main steht. Ein zweiter Aufruf ergibt dasselbe."""
    old = subprocess.run(['git', 'show', 'origin/main:sw.js'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    b = int(re.search(r"CACHE = 'riff-v(\d+)'", old).group(1))
    m = re.search(r"const VERSION = '([\d.]+)'", old)
    # Die erste Version nach der neuen Zählung ist 2.0, egal was sie enthält
    name = naechste(m.group(1), art) if m else '2.0'
    build = max(b + 1, *(x or 0 for x in versions()))
    setze(build, name)
    print(f'Für die erste Zeile der Commit-Nachricht: ({name}, Build {build})')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if cmd == 'bump':
        bump()
        ok = check()
    elif cmd == 'version' and sys.argv[2:3] and sys.argv[2] in ('gross', 'neu', 'fehler'):
        version(sys.argv[2])
        ok = check()
    elif cmd == 'check':
        ok = check(strict_bump='--ci' not in sys.argv)
    else:
        print(__doc__)
        ok = False
    sys.exit(0 if ok else 1)
