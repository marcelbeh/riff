#!/usr/bin/env python3
"""PLAY 01: Spielt beide Kinderwege vom ersten bis zum letzten Stern durch, immer über den großen Knopf auf der Startseite.

  python3 tools/kidsweg.py [Basis-URL] [midi|mikro] [chromium|webkit] [Ordner für Bilder]

mikro: Klavieraufnahmen laufen durch die echte Mikrofonerkennung der App (npm-Paket wie in eingabe.py).
webkit: dieselbe Technik wie Safari am iPad. Das echte Keyboard ersetzt der Test nicht.
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

A = sys.argv[1:]
BASE = next((a for a in A if a.startswith('http')), 'http://localhost:8123/riff/').rstrip('/') + '/'
QUELLE = 'mikro' if 'mikro' in A else 'midi'
MOTOR = 'webkit' if 'webkit' in A else 'chromium'
BILDER = next((a for a in A if a.startswith('/')), '')
EMMA_ECHT = {'takt1': 3, 'takt2': 1, 'takt3': 1, 'morgen': 3, 'schnee': 3, 'treppe': 1, 'finde-cde': 2, 'gloeckchen': 3, 'haenschen1': 3, 'tannenbaum': 3, 'finde-fuenf': 3}
FEHLER = []
MIDI = """(() => { const M = { inputs: new Map([['a', { id: 'a', name: 'Digital Keyboard', state: 'connected', onmidimessage: null }]]), outputs: new Map(), onstatechange: null };
window.__n = (m) => { const f = M.inputs.get('a').onmidimessage; if (f) f({ data: [0x90, m, 80] }); }; window.__f = (m) => { const f = M.inputs.get('a').onmidimessage; if (f) f({ data: [0x80, m, 0] }); }; navigator.requestMIDIAccess = async () => M; })()"""
# Mikrofon: Der Strom kommt aus einem eigenen Tonausgang, in den Klavieraufnahmen gespielt werden
MIKRO = """(() => { let c, z; const NM = { C: 0, 'D#': 3, 'F#': 6, A: 9 }, L = {}, roh = {};
// Kein echter Tonstrom: Die Aufnahmen gehen direkt an den Eingang der Erkennung. So läuft es auch in Safari-Technik ohne Mikrofon
if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: {} });
Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true, value: async () => ({ getTracks: () => [{ readyState: 'live', stop() {} }] }) });
(window.BaseAudioContext && 'createMediaStreamSource' in BaseAudioContext.prototype ? BaseAudioContext : AudioContext).prototype.createMediaStreamSource = function () { c = this; z = this.createGain(); return z; };
window.__lade = async (basis) => { for (const o of [2, 3, 4, 5]) for (const n in NM) { const r = await fetch(basis + encodeURIComponent(n) + o + 'v8.ogg'); if (!r.ok) return false; roh[12 * (o + 1) + NM[n]] = await r.arrayBuffer(); } return true; };
window.__bereit = async () => { let max = 0; for (const m in roh) { const b = await new Promise((f, g) => c.decodeAudioData(roh[m], f, g)), d = b.getChannelData(0); let p = 0; for (const x of d) p = Math.max(p, Math.abs(x)); let s = 0; while (Math.abs(d[s]) < p * .06) s++; max = Math.max(max, p); L[m] = { b, s: Math.max(0, s - 240) / b.sampleRate }; } window.__v = .15 / max; };
window.__klang = (ms, dauer = .5) => { const t = c.currentTime + .02; ms.forEach((m) => { const k = Object.keys(L).map(Number).reduce((x, y) => (Math.abs(y - m) < Math.abs(x - m) ? y : x)), q = c.createBufferSource(), g = c.createGain(); q.buffer = L[k].b; q.playbackRate.value = 2 ** ((m - k) / 12); g.gain.setValueAtTime(window.__v, t); g.gain.setValueAtTime(window.__v, t + dauer); g.gain.exponentialRampToValueAtTime(1e-4, t + dauer + .2); q.connect(g).connect(z); q.start(t, L[k].s); q.stop(t + dauer + .25); }); }; })()"""
HAKEN = """() => { const s0 = P.studio; P.studio = (h, song, o, ...r) => { const S = s0(h, song, o, ...r); window.__S = S; window.__song = song; window.__hand = o.hand; return S; };
const t0 = P.audio.tone; P.audio.tone = (m, ...a) => { window.__ton = m; return t0(m, ...a); }; window.__geraet = []; document.addEventListener('picosagt', (e) => { if (e.detail.quelle !== 'aufnahme') __geraet.push(e.detail.text); }); }"""
SPIEL = """async (mikro) => { const w = (ms) => new Promise((f) => setTimeout(f, ms)), t0 = performance.now(), r = { nach: 0, griffe: 0, text: '' }, fertig = () => document.querySelector('.over.on .kres .ksterne, .ask .ksterne');
const drueck = async (l) => { if (mikro) __klang(l, .45); else { l.forEach((m) => __n(m)); await w(20); l.forEach((m) => __f(m)); } };
const S = window.__S && window.__S.st && document.querySelector('.studio .shead') && !document.querySelector('.kspiel') ? window.__S : null;
if (S && S.st.flow) { if (!S.st.run) S.toggle(); const N = window.__song.notes.filter((n) => window.__hand === 'b' || n.h === window.__hand).slice().sort((a, b) => a.b - b.b); let i = 0; const vor = mikro ? .12 : 0;
  while (performance.now() - t0 < 150000 && !fertig()) { const p = S.st.pos + vor * S.st.bpm / 60; if (S.st.run === 'flow') { const l = []; while (i < N.length && N[i].b <= p) l.push(N[i++].m); if (l.length) { r.griffe++; if (mikro) __klang(l, .3); else { l.forEach((m) => __n(m)); setTimeout(() => l.forEach((m) => __f(m)), 25); } } } await w(8); } }
else while (performance.now() - t0 < 240000 && !fertig()) {
  const b = document.querySelector('.klage'); if (b && !P.input.deaf && window.__ton) { const m = window.__ton; window.__ton = 0; await w(60); const e = document.querySelector(`[data-l=${m < 60 ? 'tief' : 'hoch'}]`); if (e) e.click(); await w(200); continue; }
  const l = (P.input.want || []).slice(); if (!l.length || P.input.deaf === true || (!S && /^(Richtig|Super|Auf dem C|Dein Ende)/.test(document.querySelector('.stat').textContent))) { await w(40); continue; }
  const chor = S ? l : [l.length === 3 ? l[1] : l[Math.floor(l.length / 2)]], runde = (document.querySelector('.cnt') || {}).textContent, an = document.querySelectorAll('.found .on').length, gi = S ? S.st.gi : 0;
  const weiter = () => fertig() || (!S && /^(Richtig|Super|Auf dem C|Dein Ende)/.test(document.querySelector('.stat').textContent)) || (S ? S.st.gi !== gi : (document.querySelector('.cnt') || {}).textContent !== runde || document.querySelectorAll('.found .on').length !== an || !P.input.want.length || P.input.want.join() !== l.join());
  r.griffe++; let mal = 0; while (!weiter() && mal < 8) { if (mal) r.nach++; mal++; await drueck(chor); const e = performance.now() + (mikro ? 1100 : 300); while (!weiter() && performance.now() < e) await w(15); } if (mal >= 8 && !weiter()) { r.haengt = chor.join(); break; } if (mikro) await w(380); }
r.fertig = !!fertig(); r.text = (document.querySelector('.over.on .kres, .ask') || { innerText: '' }).innerText; return r; }"""


def ok(bed, text, info=''):
    print(('OK   ' if bed else 'FEHL ') + text + ('' if bed else f'   {str(info)[:400]}'), flush=True)
    if not bed:
        FEHLER.append(text)


async def weg(b, wer, sterne, name, groesse):
    c = await b.new_context(viewport={'width': groesse[0], 'height': groesse[1]}, has_touch=True)
    await c.add_init_script(f"localStorage.setItem('play01.eingabe', '{'mic' if QUELLE == 'mikro' else 'midi'}')"); await c.add_init_script(MIDI)
    if QUELLE == 'mikro': await c.add_init_script(MIKRO)
    pg = await c.new_page(); laut = []; pg.on('pageerror', lambda e: laut.append(str(e))); pg.on('console', lambda m: laut.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text and 'accounts.google' not in m.text else None)
    await pg.goto(BASE + 'wer.html'); await pg.click(f'[data-wer={wer}]'); await pg.wait_for_timeout(900)
    await pg.evaluate("(s) => { Object.assign(P.s.kid.stars, s); P.save(); }", sterne); await pg.reload(); await pg.wait_for_timeout(900); await pg.evaluate(HAKEN)
    if QUELLE == 'mikro':
        if not await pg.evaluate("(b) => __lade(b)", BASE + 'node_modules/@audio-samples/piano-velocity8/audio/'): ok(False, 'Klavieraufnahmen fehlen'); return
        r = await pg.evaluate("P.input.mic().then(async (r) => { await __bereit(); return [r.ok, r.msg, P.audio.ctx().state].join(' '); })"); print(f'     {name}: Mikrofon {r}')
    else: await pg.evaluate("P.input.midi()")
    gesehen, griffe, nach = [], 0, 0
    for _ in range(40):
        await pg.evaluate("location.hash = '#sticker'"); await pg.wait_for_timeout(250); await pg.evaluate("location.hash = '#start'"); await pg.wait_for_timeout(350)
        x = (await pg.get_attribute('.kgo', 'href')).replace('#k-lied-', '')
        if x in gesehen or await pg.evaluate(f"P.s.kid.stars['{x}'] >= 1"): break  # ab hier geht es nur noch um weitere Sterne
        gesehen.append(x); await pg.evaluate("window.__S = null; window.__ton = 0"); await pg.click('.kgo'); await pg.wait_for_timeout(700)
        await pg.click('[data-i=los], [data-go]'); await pg.wait_for_timeout(300)
        try: r = await asyncio.wait_for(pg.evaluate(SPIEL, QUELLE == 'mikro'), 260)
        except Exception as e: r = {'fertig': False, 'griffe': 0, 'nach': 0, 'text': repr(e)}
        st = await pg.evaluate(f"P.s.kid.stars['{x}'] || 0"); griffe += r['griffe']; nach += r['nach']
        ok(r['fertig'] and st >= 1, f'{name}: {len(gesehen):2d}. {x}, {st} Sterne, {r["nach"]} von {r["griffe"]} Griffen wiederholt', r)
        if BILDER: await pg.screenshot(path=f'{BILDER}/{MOTOR}-{QUELLE}-{wer}-{len(gesehen):02d}-{x}.png')
        if not (r['fertig'] and st >= 1): break
    await pg.evaluate("location.hash = '#weltkarte'"); await pg.wait_for_timeout(600)
    alle = await pg.evaluate("[...document.querySelectorAll('.wk-leiste button')].filter((b) => b.classList.contains('ok')).length"); ok(alle == (3 if wer == 'leni' else 7), f'{name}: alle Welten geschafft', alle)
    ok(not laut, f'{name}: keine Fehlermeldungen', laut[:4]); ok(not await pg.evaluate('__geraet'), f'{name}: alles aus Picos Aufnahmen', await pg.evaluate('__geraet.slice(0, 4)'))
    print(f'     {name}: {len(gesehen)} Stationen, {nach} von {griffe} Griffen wiederholt'); await c.close()


async def main():
    if BILDER: os.makedirs(BILDER, exist_ok=True)
    async with async_playwright() as p:
        b = await (p.webkit.launch() if MOTOR == 'webkit' else p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--autoplay-policy=no-user-gesture-required']))
        await asyncio.gather(weg(b, 'leni', {}, 'Leni von vorn', (1180, 820)), weg(b, 'emma', EMMA_ECHT, 'Emma mit echtem Stand', (820, 1180)))
        await b.close()
    print('Alles in Ordnung.' if not FEHLER else f'{len(FEHLER)} Fehler'); sys.exit(1 if FEHLER else 0)

if __name__ == '__main__':
    asyncio.run(main())
