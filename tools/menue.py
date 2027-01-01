#!/usr/bin/env python3
"""Test Menü der Erwachsenen: gleiche fünf Punkte an beiden Instrumenten, jede Seite erreichbar, Rückwege stimmen.

  python3 tools/menue.py [Basis-URL]
"""
import sys

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
SOLL = ['Start', 'Kurse', 'Songs', 'Trainieren', 'Werkzeuge']
fehler = []


def ok(b, t, mehr=''):
    print(('ok   ' if b else 'FEHL ') + t + ('' if b else f' {mehr}'))
    if not b:
        fehler.append(t)


SICHTBAR = """(q) => [...document.querySelectorAll(q)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim())"""
AKTIV = """(q) => [...document.querySelectorAll(q)].filter((e) => e.getBoundingClientRect().width > 0 && e.getAttribute('aria-current') === 'page').map((e) => e.innerText.trim()).join()"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in (('iPhone', 390, 844), ('iPad', 1180, 820)):
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: fehler.append(str(e)) or print('FEHL', e))
        pg.goto(BASE + 'wer.html')
        pg.get_by_text('Profil 1', exact=True).click()
        pg.wait_for_timeout(1000)

        def auf(u, sel='h1'):
            pg.goto(BASE + u)
            pg.wait_for_selector(sel)
            pg.wait_for_timeout(350)

        git = '.tabbar a' if name == 'iPhone' else '.sidebar a.nav'
        key = 'aside nav a'
        rest = [] if name == 'iPhone' else ['Einstellungen']
        auf('#/home')
        ok(pg.evaluate(SICHTBAR, git) == SOLL + rest, f'{name}, Gitarre: fünf Menüpunkte', pg.evaluate(SICHTBAR, git))
        for u, punkt in (('#/home', 'Start'), ('#/fortschritt', 'Start'), ('#/schule', 'Kurse'), ('#/songs', 'Songs'), ('#/abschnitte', 'Songs'), ('#/pentatonik', 'Trainieren'), ('#/schule/hals-toene', 'Trainieren'), ('#/schule/hoeren', 'Trainieren'), ('#/werkzeuge', 'Werkzeuge'), ('#/tools', 'Werkzeuge'), ('#/sound', 'Werkzeuge')):
            auf(u)
            ok(pg.evaluate(AKTIV, git) == punkt, f'{name}, {u} gehört zu {punkt}', pg.evaluate(AKTIV, git))
            ok(pg.evaluate('document.documentElement.scrollWidth') <= w, f'{name}, {u} passt in die Breite')
        auf('#/schule')
        ok(not pg.query_selector('.hs-card') and not pg.query_selector('.ohr-link'), f'{name}: Hals-Trainer und Gehör stehen nicht mehr unter Kurse')
        auf('#/schule?hals', '.hs-card')
        ok(pg.url.endswith('#/pentatonik?hals') and len(pg.query_selector_all('.hs-tile')) == 5, f'{name}: alte Adresse führt zum Hals-Trainer')
        pg.click('.hs-tile >> nth=0'); pg.wait_for_selector('.lesson-top'); pg.click('.lesson-top a.round'); pg.wait_for_selector('.hs-card')
        ok(True, f'{name}: aus dem Hals-Trainer zurück zur Übersicht')
        auf('#/songs')
        ok(len(pg.query_selector_all('a.mz[href*="/song/"]')) == 6 and pg.query_selector('a.mz[href="#/abschnitte"]') and pg.query_selector('.mz-neu'), f'{name}: Songliste mit allen Songs, Songabschnitten und eigenem Song')
        for tab in ('akkorde', 'skalen', 'brett'):
            auf('#/werkzeuge'); pg.click(f'a[href$="tab={tab}"]'); pg.wait_for_selector('#ref svg')
            titel = pg.inner_text('h1'); pg.click('#zurueck'); pg.wait_for_selector('.mz-w')
            ok(titel == {'akkorde': 'Akkorde', 'skalen': 'Skalen', 'brett': 'Griffbrett'}[tab] and pg.url.endswith('#/werkzeuge'), f'{name}, Gitarre: {titel} und zurück')

        auf('pianova/#start')
        ok(pg.evaluate(SICHTBAR, key) == SOLL + rest, f'{name}, Keyboard: fünf Menüpunkte', pg.evaluate(SICHTBAR, key))
        for u, punkt in (('start', 'Start'), ('fortschritt', 'Start'), ('kurse', 'Kurse'), ('songs', 'Songs'), ('uebungen', 'Trainieren'), ('werkzeuge', 'Werkzeuge'), ('akkorde', 'Werkzeuge')):
            auf('pianova/#' + u)
            ok(pg.evaluate(AKTIV, key) == punkt, f'{name}, Keyboard {u} gehört zu {punkt}', pg.evaluate(AKTIV, key))
            ok(pg.evaluate('document.documentElement.scrollWidth') <= w, f'{name}, Keyboard {u} passt in die Breite')
        auf('pianova/#uebungen')
        ok(len(pg.query_selector_all('a.ex')) == 16 and not pg.query_selector('a[href="#akkorde"]'), f'{name}: alle 16 Übungen, kein Nachschlagen mehr unter Trainieren', len(pg.query_selector_all('a.ex')))
        for tab in ('akkorde', 'skalen'):
            auf('pianova/#werkzeuge'); pg.click(f'a[href$="tab={tab}"]'); pg.wait_for_selector('#ref svg.kl')
            ok(len(pg.query_selector_all('[data-k=tab]')) == 2, f'{name}, Keyboard {tab}: kein Griffbrett'); pg.click('#zurueck'); pg.wait_for_selector('a[href="#akkorde"]')
        pg.click('a[href^="handbuch.html"]'); pg.wait_for_selector('#main h1, #main h2')
        ok(pg.evaluate("[...document.querySelectorAll('.heim, #rail .zur')].every((a) => a.getAttribute('href') === './#werkzeuge')"), f'{name}: Handbuch führt zurück zu Werkzeuge')
        pg.close()
    b.close()
print('Alles in Ordnung.' if not fehler else f'{len(fehler)} Fehler')
sys.exit(1 if fehler else 0)
