// Begleitband: Schlagzeug, Bass und Fläche, im Browser erzeugt. Folgt den Akkorden (song.chords) und Teilen (song.parts).
P.band = (() => {
  const S = '....x.......x...', H = 'x.x.x.x.x.x.x.x.', V = 'x...x...x...x...';
  // je Stil: 1 = leise (Strophe), 2 = voll (Refrain). k Bassdrum, s Snare, r Rand, h Hi-Hat, o offene Hi-Hat, b Bass
  const STIL = {
    ballade: { 1: { k: 'x.......x.......', r: S, h: V, b: 'x.......x.......' }, 2: { k: 'x......xx.......', s: S, h: H, b: 'x......xx.......' } },
    pop: { 1: { k: 'x.......x.......', r: S, h: H, b: 'x.......x.......' }, 2: { k: 'x.....x.x.......', s: S, h: H, b: 'x.....x.x.....x.' } },
    rock: { 1: { k: 'x.......x.x.....', r: S, h: H, b: 'x.......x.x.....' }, 2: { k: 'x.......x.x.....', s: S, h: H, o: V, b: H } },
    vier: { 1: { k: V, h: '..x...x...x...x.', b: 'x.......x.......' }, 2: { k: V, s: S, h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.', b: H } },
    soul: { 1: { r: S, h: V, b: 'x.......x.......' }, 2: { k: 'x.......x.......', s: S, h: H, b: 'x.......x...x...' } },
    walzer: { 1: { k: 'x...........', h: '....x...x...', b: 'x...........' }, 2: { k: 'x...........', r: '....x...x...', h: 'x...x...x...', b: 'x...........' } }
  };
  const MAP = { pop80: 'vier', lucky: 'vier', viva: 'vier', rock: 'rock', quinten: 'rock', rnr: 'rock', ballade: 'ballade', ruhig: 'ballade', fixyou: 'ballade', scientist: 'ballade', stand: 'soul' }, OHNE = ['reggae', 'blues', 'rising'];
  const fits = (s) => !!s && (!!s.parts || !!s.band || (s.cat === 'm' && !OHNE.includes(s.id))) && (s.beats === 4 || s.band === 'walzer') && s.chords.length > 0;
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const chord = (n) => { const q = /^([A-G])([#b]?)(m(?!aj))?(7|sus2|sus4)?/.exec(n); if (!q) return null; const r = (SEMI[q[1]] + (q[2] === '#' ? 1 : q[2] === 'b' ? 11 : 0)) % 12; return { r, t: [0, q[4] === 'sus2' ? 2 : q[4] === 'sus4' ? 5 : q[3] ? 3 : 4, 7] }; };

  let bus = null, noise = null, cx = null, nx = 0, from = 0, count = false;
  const env = (t, v, d, a = .001) => { const g = cx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(bus); return g; };
  const osc = (type, f, t, d, to) => { const o = cx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + d + .05); return o; };
  const hiss = (t, v, d, hp) => { const s = cx.createBufferSource(), f = cx.createBiquadFilter(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(env(t, v, d)); s.start(t, Math.random() * .4); s.stop(t + d + .05); };
  const D = {
    k: (t, v) => { osc('sine', 150, t, .3, env(t, v * .9, .28)).frequency.exponentialRampToValueAtTime(46, t + .1); hiss(t, v * .12, .012, 1800); },
    s: (t, v) => { hiss(t, v * .42, .17, 1500); osc('triangle', 195, t, .12, env(t, v * .32, .1)); },
    r: (t, v) => { osc('triangle', 820, t, .05, env(t, v * .28, .04)); hiss(t, v * .12, .03, 3000); },
    h: (t, v) => hiss(t, v * .13, .045, 7500),
    o: (t, v) => hiss(t, v * .1, .22, 7000),
    c: (t, v) => hiss(t, v * .26, 1.5, 4800),
    z: (t, v) => osc('square', 1900, t, .04, env(t, v * .14, .035))
  };
  const bass = (t, m, d, v) => { const f = 440 * Math.pow(2, (m - 69) / 12), lp = cx.createBiquadFilter(), g = cx.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + .3); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .34, t + .008); g.gain.setTargetAtTime(v * .2, t + .02, .15); g.gain.setTargetAtTime(.0001, t + d * .88, .04); lp.connect(g); g.connect(bus); osc('sawtooth', f, t, d + .25, lp); osc('sine', f, t, d + .25, lp); };
  const pad = (t, c, d, v) => { const lp = cx.createBiquadFilter(), g = cx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1300; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .05, t + Math.min(.35, d / 3)); g.gain.setTargetAtTime(.0001, t + d - .1, .12); lp.connect(g); g.connect(bus); c.t.forEach((x) => { const m = 55 + ((c.r + x - 7) % 12 + 12) % 12, f = 440 * Math.pow(2, (m - 69) / 12); [-6, 6].forEach((k) => { osc('sawtooth', f, t, d + .5, lp).detune.value = k; }); }); };

  // Ab hier spielen: pos = Stelle jetzt, start = erster Takt, zaehlen = vorher einzählen
  function at(pos, start = pos, zaehlen = false) {
    const a = P.audio.raum(); if (!a) return; cx = a.c; stop();
    if (!noise) { noise = cx.createBuffer(1, cx.sampleRate * 2, cx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    bus = cx.createGain(); bus.gain.value = [.26, .44, .66][P.s.bandVol] ?? .44; bus.connect(a.out);
    nx = Math.ceil(pos * 4 - .02); from = start; count = zaehlen;
  }
  function stop(weich) { if (!bus) return; const b = bus, t = cx.currentTime, d = weich ? 1.2 : .03; bus = null; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + d); setTimeout(() => b.disconnect(), d * 1000 + 80); }
  // Jeden Bildschirmtakt aufrufen: plant alles, was in den nächsten 0,15 s dran ist
  function run(song, pos, bpm, to, nurSchlagzeug) {
    if (!bus) return; const bps = bpm / 60, now = cx.currentTime + .004, bis = Math.min(to, pos + .15 * bps);
    for (; nx * .25 < bis - 1e-6; nx++) step(song, nx, Math.max(now, now + (nx * .25 - pos) / bps), bps, nurSchlagzeug);
  }
  function step(song, i, t, bps, nurS) {
    const b = i * .25, B = song.beats, N = B * 4, A = song.pick || 0, Q = (j) => (((j - A * 4) % N) + N) % N, q = Q(i);
    if (b < from - .01) { if (count && q % 4 === 0) D.z(t, q === 0 ? 1.2 : .8); return; }
    const bar = A + Math.floor((b - A) / B + 1e-6) * B, part = song.parts && song.parts.find((p) => b >= p.b - .01 && b < p.end - .01), naechster = part && song.parts[song.parts.indexOf(part) + 1];
    const ci = song.chords.findIndex((c, k) => b >= c.b - .01 && (!song.chords[k + 1] || b < song.chords[k + 1].b - .01)), ce = song.chords[ci], c = ce && chord(ce.n), neu = ce && Math.abs(ce.b - b) < .01, ende = song.chords[ci + 1] ? song.chords[ci + 1].b : song.end, v = nurS ? .6 : 1;
    const root = c ? 33 + ((c.r - 9) % 12 + 12) % 12 : 0;
    if (bar + B >= song.end - .01) { if (q === 0) { const d = Math.max(1, song.end - b) * .9 / bps; D.k(t, v); D.c(t, v * .8); if (c && !nurS) { bass(t, root, d, 1); pad(t, c, d, 1); } } return; }
    const e = part ? part.e : 2, stil = STIL[song.band || MAP[song.id] || 'pop'], m = stil[e === 2 ? 2 : 1], hit = (x) => m[x] && m[x][q] === 'x';
    if (neu && c && !nurS) pad(t, c, (ende - b) / bps, e === 2 ? 1 : .8);
    if (e > 0) {
      const wirbel = part && part.end - bar < B + .01 && q >= N - 4 && naechster && naechster.e >= e && naechster.b < song.end - B - .01;
      if (q === 0 && e === 2 && (part ? Math.abs(part.b - b) < .01 : b < .01)) D.c(t, v * .8);
      if (hit('k')) D.k(t, v * (q ? .8 : 1)); if (wirbel) D.s(t, v * (.35 + (q - N + 4) * .16)); else if (hit('s')) D.s(t, v * .9); if (hit('r') && !wirbel) D.r(t, v); if (hit('o')) D.o(t, v); else if (hit('h')) D.h(t, v * (q % 4 ? .7 : 1));
    }
    if (c && !nurS && (e > 0 ? hit('b') || neu : neu)) { let k = i + 1; const ist = (j) => (e > 0 && m.b[Q(j)] === 'x') || j * .25 >= ende - .01; while (!ist(k)) k++; bass(t, root, (k - i) * .25 / bps, e === 2 ? 1 : .8); }
  }
  return { fits, at, stop, run, get an() { return !!bus; } };
})();
