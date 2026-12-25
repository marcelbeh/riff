#!/usr/bin/env python3
"""PLAY 01: Prüfung vor jedem Deploy.

  python3 tools/release.py check   prüft Version und Offline-Liste
  Intern bleibt die Version eine ganze Zahl (172), die App zeigt sie als 1.72.

  python3 tools/release.py bump    zählt die Version hoch (js/app.js und sw.js) und prüft danach

Geprüft wird:
  * APP_VERSION in js/app.js und CACHE in sw.js passen zusammen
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


def shell():
    m = re.search(r'const SHELL = \[(.*?)\];', read(SW), re.S)
    return [x for x in re.findall(r"'([^']+)'", m.group(1))]


def norm(p):
    p = p[2:] if p.startswith('./') else p
    return p


def referenced():
    """Dateien, die der Code fest nennt (keine zusammengesetzten Pfade)."""
    refs = set()
    for html in ['index.html', 'wer.html', 'pianova/index.html', 'pianova/handbuch.html']:
        base = (ROOT / html).parent
        for r in re.findall(r'(?:src|href)="([^"#:]+\.(?:js|css|webp|png|woff2))"', read(ROOT / html)):
            refs.add((base / r).resolve().relative_to(ROOT).as_posix())
    for js in sorted((ROOT / 'js').glob('*.js')):
        refs.add(js.relative_to(ROOT).as_posix())
    for js in sorted((ROOT / 'pianova/js').glob('*.js')):
        refs.add(js.relative_to(ROOT).as_posix())
        for r in re.findall(r"""['"`](bilder/[\w-]+\.webp)['"`]""", read(js)):
            refs.add('pianova/' + r)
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
                          f'aber Version {c} ist nicht höher als live ({old}). Lösung: python3 tools/release.py bump')
    size = sum((ROOT / f).stat().st_size for f in sh if f not in ('', 'pianova/') and (ROOT / f).is_file())
    print(f'Version {a} · {len(sh)} Dateien offline · {size / 1e6:.1f} MB')
    for w in warns:
        print('Hinweis:', w)
    for e in errors:
        print('FEHLER:', e)
    return not errors


def bump():
    a, c = versions()
    n = max(a or 0, c or 0) + 1
    APP.write_text(re.sub(r"APP_VERSION = '\d+'", f"APP_VERSION = '{n}'", read(APP)), encoding='utf-8')
    SW.write_text(re.sub(r"CACHE = 'riff-v\d+'", f"CACHE = 'riff-v{n}'", read(SW)), encoding='utf-8')
    print(f'Version {n}')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if cmd == 'bump':
        bump()
        ok = check()
    elif cmd == 'check':
        ok = check(strict_bump='--ci' not in sys.argv)
    else:
        print(__doc__)
        ok = False
    sys.exit(0 if ok else 1)
