#!/usr/bin/env python3
"""PLAY 01: Test der Eingabe am Keyboard: simuliertes USB-MIDI, Mikrofonstatus, Sterne und Tonerkennung mit Klavieraufnahmen.

  npm install --no-save @audio-samples/piano-velocity8@1.0.5      Klavieraufnahmen, nur für diesen Test
  python3 tools/eingabe.py [Basis-URL]      Standard: http://localhost:8123/riff/

Echte Hardware (EZ-310, iPad) ersetzt dieser Test nicht.
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
FEHLER = []
MIDI = """(() => { const mk = (id, name) => ({ id, name, state: 'connected', onmidimessage: null }), M = window.__M = { inputs: new Map(), outputs: new Map(), onstatechange: null };
window.__an = (id = 'a') => { M.inputs.set(id, mk(id, 'Digital Keyboard')); M.outputs.set(id, { send() {} }); if (M.onstatechange) M.onstatechange({}); };
window.__ab = (id = 'a') => { M.inputs.delete(id); M.outputs.delete(id); if (M.onstatechange) M.onstatechange({}); };
window.__s = (d, id = 'a') => { const i = M.inputs.get(id); if (i && i.onmidimessage) i.onmidimessage({ data: d }); };
window.__n = (m, ch = 0, id = 'a') => __s([0x90 | ch, m, 80], id); window.__f = (m, ch = 0, id = 'a') => __s([0x80 | ch, m, 0], id);
navigator.requestMIDIAccess = async () => M; __an(); })()"""
MIKRO = """(() => { window.__st = []; navigator.mediaDevices.getUserMedia = async () => { await new Promise((r) => setTimeout(r, window.__warte || 0)); const c = new AudioContext(), s = c.createMediaStreamDestination().stream; __st.push(s); return s; };
const C = window.AudioContext; window.AudioContext = class extends C { constructor(...a) { super(...a); window.__ac = window.__ac || this; } }; })()"""
RECHTE = "navigator.permissions.query = async () => ({ state: window.__recht || 'prompt' });"
DN = "[...document.querySelectorAll('.kbd .dn')].map((b) => +b.dataset.m)"
STAT = "document.querySelector('.stat').textContent"
GI = 'S.st.gi'


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:500]}'))
    if not bed:
        FEHLER.append(text)


async def neu(b, wer='caro', noten=None, opt='{}', skripte=(MIDI,), quelle='midi', seite='pianova/#song-ode1'):
    c = await b.new_context(viewport={'width': 1180, 'height': 820})
    await c.add_init_script("localStorage.getItem('play01.eingabe') || localStorage.setItem('play01.eingabe', 'touch')")  # Frage „Worauf spielst du?“ prüft kidsablauf.py
    for s in skripte:
        await c.add_init_script(s)
    pg = await c.new_page()
    pg.on('pageerror', lambda e: ok(False, f'JavaScript-Fehler: {e}'))
    await pg.goto(BASE + 'wer.html')
    await pg.click(f'[data-wer={wer}]')
    await pg.wait_for_timeout(400)
    await pg.goto(BASE + seite)
    await pg.wait_for_timeout(500)
    if noten:
        await pg.evaluate("([n, o]) => { const a = document.getElementById('app'); a.innerHTML = '<div class=full></div>'; window.S = P.studio(a.firstElementChild, P.build({ title: 'T', bpm: 60, r: n }), Object.assign({ lite: true }, eval('(' + o + ')'))); }", [noten, opt])
    if quelle:
        await pg.evaluate(f'P.input.{quelle}()')
    return pg


async def warten(b):
    pg = await neu(b, noten='C4 D4 D4 E4 F4 G4')
    e = pg.evaluate
    ok(await e('P.input.state') == 'Digital Keyboard', 'MIDI: Keyboard erkannt')
    await pg.wait_for_timeout(3000)
    ok(await e(GI) == 0, 'Warten: ohne Spielen geht es nicht weiter')
    await e('for (let i = 0; i < 20; i++) { __n(64); __f(64); }')
    ok(await e(GI) == 0 and await e('S.st.miss') == 1, 'Zwanzigmal dieselbe falsche Note: kein Fortschritt')
    ok('Das war E' in await e(STAT), 'Falsche Note wird erklärt', await e(STAT))
    await e('__n(48); __f(48)')
    ok(await e(GI) == 0 and await e(STAT) == 'Richtiger Ton, aber eine Oktave zu tief.', 'Falsche Oktave: kein Fortschritt, klarer Hinweis', await e(STAT))
    await e('__n(84); __f(84)')
    ok('2 Oktaven zu hoch' in await e(STAT), 'Zwei Oktaven zu hoch', await e(STAT))
    await e('__n(60)')
    await pg.wait_for_timeout(80)  # die App wartet 40 ms auf eine falsche Taste
    ok(await e(GI) == 1 and await e(DN) == [60], 'Richtige Note: genau ein Schritt, Taste leuchtet')
    await pg.wait_for_timeout(1500)
    ok(await e(GI) == 1 and await e(DN) == [60], 'Gehaltene Note zählt einmal und bleibt sichtbar gedrückt')
    await e('__s([0x90, 60, 0])')
    ok(await e(DN) == [], 'Loslassen, auch als Note-On mit Stärke 0')
    await e('__an("b"); __n(62); __n(62, 0, "b"); __f(62); __f(62, 0, "b")')
    ok(await e(GI) == 2, 'Zwei Anschlüsse melden denselben Anschlag: ein Schritt', await e(GI))
    await pg.wait_for_timeout(120)
    await e('__n(62); __f(62)')
    ok(await e(GI) == 3, 'Dieselbe Note noch einmal: nächster Schritt')
    await e('__n(64, 9)')
    ok(await e(GI) == 3, 'Kanal 10 (Schlagzeug) zählt nicht')
    await e('__n(64, 1); __f(64, 1)')
    ok(await e(GI) == 4, 'Andere Kanäle zählen')
    pg = await neu(b, noten='C4+E4+G4 D4')
    await pg.evaluate('__n(60); __n(64)')
    z = await pg.evaluate(GI)
    await pg.evaluate('__n(67)')
    await pg.wait_for_timeout(80)  # die App wartet 40 ms auf eine falsche Taste
    ok(z == 0 and await pg.evaluate(GI) == 1 and await pg.evaluate(DN) == [60, 64, 67], 'Akkord: erst mit allen Tönen weiter')
    # Falsche Töne zählen nie: Ein Griff gilt erst, wenn genau seine Tasten gedrückt sind
    pg = await neu(b, noten='C4+E4+G4 D4')
    await pg.evaluate('__n(60); __n(64); __n(65); __n(67)')
    ok(await pg.evaluate(GI) == 0 and 'Lass F' in await pg.evaluate(STAT), 'Griff mit einer Taste zu viel: zählt nicht, klarer Hinweis', await pg.evaluate(STAT))
    await pg.evaluate('__f(65)')
    ok(await pg.evaluate(GI) == 1, 'Falsche Taste losgelassen: Griff zählt')
    # Die falsche Taste kommt einen Moment nach dem letzten richtigen Ton: Das gehört noch zum selben Griff
    for noten, tasten, zuviel in (('C3+E3+G3 C3+E3+G3', [48, 52, 55], 57), ('C4 E4', [60], 62)):
        pg = await neu(b, noten=noten)
        r = await pg.evaluate("async ([t, z]) => { t.forEach((m) => __n(m)); await new Promise((r) => setTimeout(r, 5)); __n(z); await new Promise((r) => setTimeout(r, 120)); return [S.st.gi, S.st.miss, document.querySelector('.stat').textContent]; }", [tasten, zuviel])
        ok(r[0] == 0 and r[1] == 1 and 'Lass' in r[2], f'{noten}: falsche Taste 5 ms nach dem letzten richtigen Ton, zählt nicht', r)
        await pg.evaluate('(z) => __f(z)', zuviel)
        ok(await pg.evaluate(GI) == 1 and await pg.evaluate('S.st.miss') == 1 and not await pg.evaluate('S.st.slip'), f'{noten}: losgelassen, weiter ohne Fehler beim nächsten Griff', await pg.evaluate(STAT))
    pg = await neu(b, noten='C4+E4+G4 D4+F4 E4')
    ok(await pg.evaluate('[60, 64, 67, 62, 65].forEach((m) => __n(m)), S.st.gi') >= 1, 'Nächster Griff kommt sofort: der erste zählt gleich')
    await pg.wait_for_timeout(120)
    ok(await pg.evaluate(GI) == 2 and await pg.evaluate('S.st.miss') == 0, 'Schnell gespielte Griffe zählen ohne Fehler', await pg.evaluate(STAT))
    pg = await neu(b, noten='C4 D4')
    ok(await pg.evaluate("__n(60), document.querySelector('.again').click(), new Promise((r) => setTimeout(() => r(S.st.gi), 120))") == 0, '„Von vorn“ direkt nach dem Ton: bleibt am Anfang')
    # Hinweis auf die falsche Taste bleibt, solange sie gedrückt ist
    pg = await neu(b, noten='C3+E3+G3 D4')
    await pg.evaluate('__n(48); __n(53); __n(55)')
    ok('Das war F' in await pg.evaluate(STAT) and 'Spiel E' in await pg.evaluate(STAT), 'F statt E: Hinweis bleibt nach dem nächsten richtigen Ton', await pg.evaluate(STAT))
    await pg.evaluate('__f(53)')
    ok(await pg.evaluate(STAT) == 'Ich warte auf E', 'F losgelassen: Hinweis ist weg', await pg.evaluate(STAT))
    for spiel, soll, text in (([60, 62, 64, 65], lambda p: p == 100, 'Im Takt: genau richtig gespielt gibt 100 %'), ('alle', lambda p: p < 40, 'Im Takt: alle Tasten drücken bringt nichts'), ([60, 61, 64, 65], lambda p: p == 75, 'Im Takt: eine Taste daneben kostet genau einen Ton')):
        pg = await neu(b, noten='C4 D4 E4 F4', opt='{ flow: true, onDone: (p) => { window.__pct = p; } }')
        await pg.click('.play')
        p = await pg.evaluate("""async (spiel) => { let i = 0; for (let k = 0; k < 1200 && window.__pct == null; k++) { const p = S.st.pos; if (spiel === 'alle') { if (k % 12 === 0) for (let m = 58; m < 74; m++) { __n(m); __f(m); } } else if (i < 4 && p >= i) { __n(spiel[i]); __f(spiel[i]); i++; } await new Promise((r) => setTimeout(r, 15)); } return window.__pct; }""", spiel)
        ok(p is not None and soll(p), text, p)
    pg = await neu(b, noten=' '.join(['C4 D4 E4 F4'] * 50))
    await pg.evaluate("(async () => { for (let i = 0; i < 199; i++) { const m = [60, 62, 64, 65][i % 4]; __n(m); __f(m); if (i % 4 === 3) await new Promise((r) => setTimeout(r, 5)); } })()")
    ok(await pg.evaluate(GI) == 199, '199 Töne schnell gespielt: alle gezählt', await pg.evaluate(GI))


async def verbindung(b):
    pg = await neu(b, noten='C4 D4 E4 F4 G4')
    e = pg.evaluate
    await e('__n(60); __ab()')
    ok(await e(DN) == [] and not await e('P.input.ok'), 'Abziehen: gehaltene Taste wird gelöst')
    ok('getrennt' in await e(STAT) and 'getrennt' in await pg.inner_text('#toast'), 'Abziehen: Hinweis in der Übung', await e(STAT))
    await e('__an(); __n(62); __f(62)')
    ok(await e(GI) == 2 and 'getrennt' not in await e(STAT), 'Wieder angesteckt: spielt weiter, Hinweis ist weg', await e(STAT))
    await e('__n(65)')
    await e('(() => { const h = P.input.handler; P.input.handler = null; __f(65); P.input.handler = h; })()')
    ok(await e(DN) == [], 'Loslassen bei offenem Dialog: Taste bleibt nicht hängen')
    await e('P.input.touch()')
    await e('__n(64); __f(64)')
    ok(await e(GI) == 2, 'Nach Wechsel auf Bildschirmtasten zählt MIDI nicht mehr')


async def mikrofon(b):
    pg = await neu(b, noten='C4 D4', skripte=(MIKRO,), quelle='mic')
    e = pg.evaluate
    ok(await e('P.input.ok && P.input.state') == 'Mikrofon hört zu', 'Mikrofon hört zu')
    await e('__st[0].getTracks()[0].stop()')
    await pg.wait_for_timeout(300)
    ok(not await e('P.input.ok') and 'aus' in await e('P.input.state') and 'Mikrofon ist aus' in await e(STAT), 'Aufnahme endet von außen: wird angezeigt', await e(STAT))
    await e('P.input.mic()')
    ok(await e('P.input.ok') and 'Mikrofon' not in await e(STAT), 'Neu gewählt: hört wieder zu', await e(STAT))
    await e('__ac.resume = async () => {}; __ac.suspend()')
    await pg.wait_for_timeout(900)
    ok(not await e('P.input.ok') and 'Tippe' in await e(STAT), 'Tonverarbeitung angehalten: Hinweis statt „hört zu“', await e(STAT))
    await e('delete __ac.resume; __ac.resume()')
    await pg.wait_for_timeout(400)
    ok(await e('P.input.ok') and 'Tippe' not in await e(STAT), 'Tonverarbeitung läuft wieder: Hinweis ist weg')
    await e('window.__warte = 200; (() => { const a = P.input.mic(); P.input.touch(); return a; })()')
    ok(await e('P.input.src') == 'touch' and await e("__st.every((s) => s.getTracks().every((t) => t.readyState === 'ended'))"), 'Mikrofon gewählt und sofort Bildschirm: Mikrofon bleibt aus')


async def merken(b):
    for k, text in (('midi', 'Kabel'), ('mic', 'Mikrofon')):
        pg = await neu(b, skripte=(MIKRO, MIDI, RECHTE), quelle=None)
        ok(await pg.locator('.einfrage').count() == 0, f'{text}: beim ersten Mal keine Frage')
        await pg.click('.ein')
        await pg.click(f'.ins [data-k={k}]')
        await pg.wait_for_timeout(200)
        await pg.reload()
        await pg.wait_for_timeout(600)
        ok(await pg.evaluate('P.input.src') == 'touch' and text in await pg.inner_text('.einfrage'), f'{text}: nach dem Neuladen fragt die App')
        await pg.click('.einfrage [data-ja]')
        await pg.wait_for_timeout(200)
        ok(await pg.evaluate('P.input.src') == k and await pg.locator('.einfrage').count() == 0, f'{text}: ein Tipp verbindet wieder')
        await pg.context.add_init_script("window.__recht = 'granted'")
        await pg.goto(BASE + 'wer.html')
        await pg.click('[data-wer=emma]')
        await pg.wait_for_timeout(400)
        await pg.goto(BASE + 'pianova/#k-spiel-finden')
        await pg.wait_for_timeout(700)
        ok(await pg.evaluate('P.input.src') == k and await pg.locator('.einfrage').count() == 0, f'{text}: mit vorhandener Freigabe verbindet Emma von selbst', await pg.evaluate('P.input.src'))
        await pg.click('.inp')
        await pg.click('.ins [data-k=touch]')
        await pg.reload()
        await pg.wait_for_timeout(600)
        ok(await pg.evaluate('P.input.src') == 'touch' and await pg.locator('.einfrage').count() == 0, f'{text}: Bildschirmtasten gewählt, keine Frage mehr')


SPIELE = """async ([quelle, vor]) => { const l = document.querySelector('[data-i=los]'); if (l) l.click(); if (vor) for (let i = 0; i < 300; i++) document.querySelector('[data-a=fwd]').click();
  for (let i = 0; i < 300 && !document.querySelector('.kres:not(.kintro)'); i++) { P.input.want.slice().forEach((m) => { if (quelle === 'midi') { __n(m); __f(m); } else { P.input.emit(m, true, 'touch'); P.input.emit(m, false, 'touch'); } }); await new Promise((r) => setTimeout(r, 55)); } await new Promise((r) => setTimeout(r, 700)); return [P.s.kid.stars.gloeckchen || 0, document.querySelector('.over').innerText]; }"""


async def sterne(b):
    async def lied(quelle, vor):
        pg = await neu(b, 'emma', seite='pianova/#start', quelle=None)
        await pg.evaluate('P.s.kid.offen = true; P.save()')
        await pg.goto(BASE + 'pianova/#k-lied-gloeckchen')
        await pg.wait_for_timeout(700)
        await pg.evaluate('P.input.midi()')
        return await pg.evaluate(SPIELE, [quelle, vor])
    r = await lied('midi', False)
    ok(r[0] == 3, 'Ganzes Lied auf dem Keyboard: Sterne', r)
    r = await lied('midi', True)
    ok(r[0] == 0 and 'von vorn bis hinten' in r[1], 'Vorgesprungen und nur den Schluss gespielt: kein Stern', r)
    r = await lied('touch', False)
    ok(r[0] == 0 and 'Sterne gibt es' in r[1], 'Auf dem Bildschirm getippt, obwohl MIDI gewählt ist: kein Stern', r)


HOEREN = """async (basis) => {
  const SR = 48000, N = P.hear.N, NM = { 'C': 0, 'D#': 3, 'F#': 6, 'A': 9 }, ctx = new OfflineAudioContext(1, 1, SR), proben = [];
  for (const o of [2, 3, 4, 5]) for (const n in NM) { const r = await fetch(basis + encodeURIComponent(n) + o + 'v8.ogg'); if (!r.ok) return null; const a = (await ctx.decodeAudioData(await r.arrayBuffer())).getChannelData(0); let p = 0; a.forEach((x) => { p = Math.max(p, Math.abs(x)); }); let s = 0; while (Math.abs(a[s]) < p * .06) s++; proben.push({ m: 12 * (o + 1) + NM[n], a: a.subarray(Math.max(0, s - 240)), p }); }
  const laut = Math.max(...proben.map((x) => x.p)), lager = {};
  const ton = (m) => { if (lager[m]) return lager[m]; const s = proben.reduce((x, y) => (Math.abs(y.m - m) < Math.abs(x.m - m) ? y : x)), r = Math.pow(2, (m - s.m) / 12), L = Math.min(SR * 3, Math.floor(s.a.length / r) - 2), o = new Float32Array(L); for (let i = 0; i < L; i++) { const x = i * r, j = x | 0; o[i] = (s.a[j] * (1 - x + j) + s.a[j + 1] * (x - j)) / laut * .15; } return lager[m] = o; };
  // spiel: [Ton, Beginn, Dauer]; gruppen: was nacheinander erwartet wird. Zurück: Zahl der freigegebenen Gruppen, als falsch gemeldete Töne
  const lauf = (spiel, gruppen, len = 2.2) => { const buf = new Float32Array(Math.round((len + .4) * SR)); let z = 7; for (let i = 0; i < buf.length; i++) { z = (z * 1664525 + 1013904223) >>> 0; buf[i] = (z / 4294967296 - .5) * .001; }
    spiel.forEach(([m, t, d]) => { const x = ton(m), s = Math.round((t + .3) * SR), e = d * SR; for (let i = 0; i < x.length && s + i < buf.length; i++) { if (i > e + SR * .4) break; buf[s + i] += x[i] * (i > e ? Math.exp(-(i - e) / (SR * .06)) : 1); } });
    const L = new P.hear.Listener(); let g = 0, hit = new Set(); const falsch = [], zeit = []; for (let t = .2; t < len + .3 && g < gruppen.length; t += .045) { const e = Math.round(t * SR), x = new Float32Array(N); for (let i = Math.max(0, N - e); i < N; i++) x[i] = buf[e - N + i]; const G = gruppen[g]; L.feed(x, SR, t, G.filter((m) => !hit.has(m)), true, G.length).forEach((m) => { if (G.includes(m)) hit.add(m); else falsch.push(m); }); if (G.every((m) => hit.has(m))) { g++; hit = new Set(); zeit.push(t - .3); } } return { g, falsch, zeit }; };
  const r = { einzeln: 0, einzelnN: 0, zeit: [], oktave: 0, oktaveN: 0, gemeldet: 0, nachbar: 0, nachbarN: 0, aba: 0, abaN: 0, abaGut: 0, akkord: 0, akkordN: 0, fehlt: 0, fehltN: 0, gleich: 0, gleichN: 0, halten: 0, haltenN: 0 };
  for (let m = 48; m <= 84; m++) { r.einzelnN++; const x = lauf([[m, .3, 1]], [[m]], 1.4); r.einzeln += x.g; if (x.g) r.zeit.push(x.zeit[0] - .3); }
  for (let m = 48; m <= 79; m++) { for (const d of [-12, 12]) if (m + d >= 40 && m + d <= 88) { r.oktaveN++; const x = lauf([[m + d, .3, 1]], [[m]], 1.4); r.oktave += x.g; r.gemeldet += x.falsch.includes(m + d) ? 1 : 0; } for (const d of [-7, -2, -1, 1, 2, 5]) { r.nachbarN++; r.nachbar += lauf([[m + d, .3, 1]], [[m]], 1.4).g; } }
  for (let a = 60; a <= 72; a++) for (const d of [-4, -3, -2, -1, 1, 2, 3, 4]) { r.abaN++; if (lauf([[a, .3, .6], [a + d, .8, .5]], [[a], [a + d], [a]], 2).g > 2) r.aba++; if (lauf([[a, .3, .55], [a + d, .8, .55], [a, 1.3, .5]], [[a], [a + d], [a]], 2.2).g === 3) r.abaGut++; }
  for (const A of [[60, 64, 67], [59, 62, 67], [57, 60, 64], [60, 65, 69], [48, 52, 55], [48, 64], [64, 67], [55, 59, 65]]) { r.akkordN++; r.akkord += lauf(A.map((m, i) => [m, .3 + i * .012, 1]), [A], 1.6).g; A.forEach((w) => { r.fehltN++; r.fehlt += lauf(A.filter((m) => m !== w).map((m, i) => [m, .3 + i * .012, 1]), [A], 1.6).g; }); }
  for (let m = 60; m <= 72; m++) { r.gleichN += 4; r.gleich += lauf([0, 1, 2, 3].map((i) => [m, .3 + i * .4, .28]), [[m], [m], [m], [m]], 2.4).g; r.haltenN++; if (lauf([[m, .3, 2]], [[m], [m]], 2.4).g > 1) r.halten++; }
  // Griffe links (griffe.js): drei tiefe Töne eng beieinander, allein und mit Melodieton. Fehlt ein Ton, geht es nicht weiter
  r.griff = r.griffN = r.griffFehlt = r.griffFehltN = 0; const paare = new Map(); P.SONGS.forEach((x) => { if (P.spielart(x) !== 'melodie') return; const g = new Map(); P.fassung(x, 'griffe').notes.forEach((n) => { const k = n.b.toFixed(3); g.set(k, [...(g.get(k) || []), n.m]); }); g.forEach((v) => { v = [...new Set(v)].sort((x, y) => x - y); if (v.length > 2) paare.set(v.join(), v); }); });
  for (const A of paare.values()) { r.griffN++; r.griff += lauf(A.map((m, i) => [m, .3 + i * .012, 1.2]), [A], 1.7).g; A.forEach((w) => { if (A.some((o) => o < w && [12, 19, 24, 28, 31, 36].includes(w - o))) return; r.griffFehltN++; r.griffFehlt += lauf(A.filter((m) => m !== w).map((m, i) => [m, .3 + i * .012, 1.2]), [A], 1.7).g; }); }
  // Falscher Griff: eine Taste daneben oder eine Taste zu viel. Gezählt wird, wie oft er trotzdem durchgeht, und ob die App die falsche Taste richtig benennt
  r.daneben = r.danebenN = r.zuviel = r.zuvielN = r.benannt = r.falschBenannt = r.richtigGemeldet = 0; const verwandt = [12, 19, 24, 28, 31, 34, 36];
  for (let g = 0; g < 12; g++) for (const [q, iv] of [[0, [0, 4, 7]], [1, [0, 3, 7]]]) for (const A of [iv.map((i) => 60 + g + i), iv.map((i) => 42 + ((g + i) % 12)).sort((x, y) => x - y)]) {
    const hau = (T) => lauf(T.map((m, i) => [m, .3 + i * .012, 1.1]), [A], 1.5); r.richtigGemeldet += hau(A).falsch.length;
    A.forEach((w, i) => { const n = w + [-1, 1, 2][(i + g) % 3]; if (A.includes(n)) return; r.danebenN++; const x = hau(A.map((m) => (m === w ? n : m))); r.daneben += x.g; if (x.falsch.includes(n)) r.benannt++; else if (x.falsch.some((f) => (f - n) % 12)) r.falschBenannt++; });
    for (let n = A[0] - 2 + (g + q) % 2; n <= A[2] + 3; n += 2) if (!A.includes(n) && !A.some((a) => verwandt.includes(Math.abs(a - n)))) { r.zuvielN++; r.zuviel += hau([...A, n]).g; }
  }
  // Leises Mikrofon (iPad ohne Verstärkung): ein Dreizehntel der Lautstärke, Einzeltöne und Griffe
  r.leise = r.leiseN = 0; const voll = { ...lager }; for (const m in lager) lager[m] = lager[m].map((v) => v * .08); for (let m = 55; m <= 79; m++) if (!lager[m]) lager[m] = ton(m).map((v) => v * .08);
  for (let m = 55; m <= 79; m++) { r.leiseN++; r.leise += lauf([[m, .3, 1]], [[m]], 1.4).g; } for (const A of paare.values()) { r.leiseN++; r.leise += lauf(A.map((m, i) => [m, .3 + i * .012, 1.2]), [A], 1.7).g; }
  for (const m in lager) if (voll[m]) lager[m] = voll[m]; else delete lager[m];
  // Schwacher Grundton: Raum oder Mikrofon schlucken ihn. Oktave darüber darf trotzdem nicht durchgehen
  const filter = (m) => { const f = 440 * Math.pow(2, (m - 69) / 12), w = 2 * Math.PI * f / SR, q = Math.sin(w) / 6, c = Math.cos(w); return (x) => { let y = x; for (let z = 0; z < 2; z++) { const o = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const a0 = 1 + q; for (let i = 0; i < y.length; i++) { const v = (y[i] - 2 * c * x1 + x2 + 2 * c * y1 - (1 - q) * y2) / a0; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; } y = o; } return y; }; };
  r.duenn = r.duennN = r.duennOkt = 0; for (let m = 60; m <= 72; m++) { const roh = ton(m), g = filter(m)(roh); lager[m] = roh.map((v, i) => v * .06 + g[i] * .94); r.duennN++; r.duenn += lauf([[m, .3, 1]], [[m]], 1.4).g; lager[m] = roh; r.duennOkt += lauf([[m + 12, .3, 1]], [[m]], 1.4).g; }
  // Pico spricht: Seine Stimme gibt nichts frei, ein gespielter Ton schon
  const st = await P.stimmeLaden(), saetze = Object.values(st.ix).filter((x, i) => i % 9 === 0), stimmen = []; for (const [ab, len] of saetze) { const c2 = new OfflineAudioContext(1, 1, SR); stimmen.push((await c2.decodeAudioData(st.daten.slice(ab, ab + len))).getChannelData(0)); }
  const rede = (v, want, spiel) => { const len = spiel ? 2.4 : v.length / SR + .4, buf = new Float32Array(len * SR | 0); for (let i = 0; i < buf.length; i++) buf[i] = (spiel ? .1 : .25) * (v[spiel ? i % v.length : i] || 0); if (spiel) { const x = ton(spiel), s = .6 * SR | 0; for (let i = 0; i < x.length && s + i < buf.length; i++) buf[s + i] += x[i]; } const L = new P.hear.Listener(); for (let t = .2; t < len; t += .045) { const e = Math.round(t * SR), x = new Float32Array(N); for (let i = Math.max(0, N - e); i < N; i++) x[i] = buf[e - N + i]; if (L.feed(x, SR, t, want, true, 1, true).length) return t - .6; } return null; };
  r.redeFalsch = 0; r.rede = 0; r.redeN = 0; r.redeFalschTaste = 0; r.saetze = stimmen.length;
  stimmen.forEach((v, i) => { const m = [60, 62, 64, 65, 67, 69, 71][i % 7]; if (rede(v, [m], 0) != null) r.redeFalsch++; if (rede(v, [55, 67, 79], 0) != null) r.redeFalsch++; if (rede(v, [m - 12, m, m + 12], 0) != null) r.redeFalsch++; r.redeN++; if (rede(v, [m], m) != null) r.rede++; if (rede(v, [m], m + 2) != null) r.redeFalschTaste++; });
  r.zeit.sort((x, y) => x - y); r.median = r.zeit[r.zeit.length >> 1]; r.spaet = r.zeit[r.zeit.length - 1]; delete r.zeit; return r; }"""


async def hoeren(b):
    pg = await neu(b, quelle=None)
    r = await pg.evaluate(HOEREN, BASE + 'node_modules/@audio-samples/piano-velocity8/audio/')
    if not r:
        ok(False, 'Klavieraufnahmen fehlen: npm install --no-save @audio-samples/piano-velocity8@1.0.5')
        return
    print('     ' + json.dumps(r))
    ok(r['einzeln'] == r['einzelnN'], 'Mikrofon: jeder Einzelton von C3 bis C6 wird erkannt')
    ok(r['median'] < .15 and r['spaet'] < .25, 'Mikrofon: schnell genug')
    ok(r['nachbar'] == 0, 'Mikrofon: falsche Nachbartöne geben nichts frei')
    ok(r['oktave'] <= r['oktaveN'] * .06 and r['gemeldet'] >= r['oktaveN'] * .85, 'Mikrofon: falsche Oktave wird abgelehnt und gemeldet')
    ok(r['aba'] == 0, 'Mikrofon: gebunden A-B, danach A erwartet: springt nicht weiter')
    ok(r['abaGut'] >= r['abaN'] * .95, 'Mikrofon: gebunden A-B-A wirklich gespielt: wird erkannt')
    ok(r['akkord'] == r['akkordN'], 'Mikrofon: ganze Akkorde werden erkannt')
    ok(r['fehlt'] <= 1, 'Mikrofon: fehlt ein Ton im Akkord, geht es nicht weiter')
    ok(r['daneben'] == 0, 'Mikrofon: Griff mit einer Taste daneben zählt nie')
    ok(r['zuviel'] <= r['zuvielN'] * .15, 'Mikrofon: Griff mit einer Taste zu viel zählt nur selten (vorher fast jeder zweite)')
    ok(r['richtigGemeldet'] == 0 and r['falschBenannt'] <= 2, 'Mikrofon: richtige Griffe werden nie als falsch gemeldet, falsche Tasten richtig benannt')
    ok(r['griffN'] > 30 and r['griff'] >= r['griffN'] * .9, 'Mikrofon: Griffe links mit Melodie werden erkannt')
    ok(r['leise'] >= r['leiseN'] * .9, 'Mikrofon: auch sehr leise Töne und Griffe werden erkannt')
    ok(r['griffFehlt'] <= r['griffFehltN'] * .04, 'Mikrofon: fehlt im Griff ein Ton, geht es nicht weiter')
    ok(r['duenn'] == r['duennN'] and r['duennOkt'] == 0, 'Mikrofon: Ton mit schwachem Grundton wird erkannt, Oktave darüber nicht')
    ok(r['redeFalsch'] == 0 and r['redeFalschTaste'] == 0, 'Pico spricht: Seine Stimme und falsche Tasten geben nichts frei')
    ok(r['rede'] >= r['redeN'] * .9, 'Pico spricht: Der richtige Ton zählt sofort')
    ok(r['gleich'] >= r['gleichN'] - 1 and r['halten'] == 0, 'Mikrofon: Wiederholung zählt, Halten nicht')


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}), args=['--autoplay-policy=no-user-gesture-required'])
        for teil in (warten, verbindung, mikrofon, merken, sterne, hoeren):
            await teil(b)
        await b.close()
    print('\nDie Eingabe arbeitet zuverlässig.' if not FEHLER else f'\n{len(FEHLER)} Fehler: ' + '; '.join(FEHLER))
    sys.exit(1 if FEHLER else 0)


asyncio.run(main())
