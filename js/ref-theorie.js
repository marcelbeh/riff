// Music Reference: reine Berechnung von Tönen, Skalen, Akkorden und Griffen. Keine Oberfläche.
(() => {
  const LETTER = 'CDEFGAB', HALB = [0, 2, 4, 5, 7, 9, 11];
  const IV = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  // Töne je Skala und Akkord: [Halbtöne über dem Grundton, Stufe ab 0]. Neue Einträge erscheinen von selbst.
  const SKALEN = {
    dur: { n: 'Dur', t: [[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [9, 5], [11, 6]] },
    moll: { n: 'Moll', moll: 1, t: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [8, 5], [10, 6]] },
    mpent: { n: 'Moll-Pentatonik', moll: 1, t: [[0, 0], [3, 2], [5, 3], [7, 4], [10, 6]] },
    dpent: { n: 'Dur-Pentatonik', t: [[0, 0], [2, 1], [4, 2], [7, 4], [9, 5]] },
    blues: { n: 'Blues', moll: 1, basis: 'mpent', t: [[0, 0], [3, 2], [5, 3], [6, 4], [7, 4], [10, 6]] },
    dorisch: { n: 'Dorisch', moll: 1, t: [[0, 0], [2, 1], [3, 2], [5, 3], [7, 4], [9, 5], [10, 6]] },
    mixo: { n: 'Mixolydisch', t: [[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [9, 5], [10, 6]] }
  };
  const AKKORDE = {
    dur: { n: 'Dur', z: '', t: [[0, 0], [4, 2], [7, 4]] },
    moll: { n: 'Moll', z: 'm', moll: 1, t: [[0, 0], [3, 2], [7, 4]] },
    sus2: { n: 'Sus2', z: 'sus2', t: [[0, 0], [2, 1], [7, 4]] },
    sus4: { n: 'Sus4', z: 'sus4', t: [[0, 0], [5, 3], [7, 4]] },
    sept: { n: '7', z: '7', t: [[0, 0], [4, 2], [7, 4], [10, 6]] },
    maj7: { n: 'Maj7', z: 'maj7', t: [[0, 0], [4, 2], [7, 4], [11, 6]] },
    m7: { n: 'm7', z: 'm7', moll: 1, t: [[0, 0], [3, 2], [7, 4], [10, 6]] },
    add9: { n: 'Add9', z: 'add9', t: [[0, 0], [4, 2], [7, 4], [14, 8]] },
    neun: { n: '9', z: '9', t: [[0, 0], [4, 2], [7, 4], [10, 6], [14, 8]] },
    maj9: { n: 'Maj9', z: 'maj9', t: [[0, 0], [4, 2], [7, 4], [11, 6], [14, 8]] },
    m9: { n: 'm9', z: 'm9', moll: 1, t: [[0, 0], [3, 2], [7, 4], [10, 6], [14, 8]] }
  };
  const ROOTS = { dur: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], moll: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'] };
  const pcVon = (w) => (HALB[LETTER.indexOf(w[0])] + (w[1] === '#' ? 1 : w[1] === 'b' ? 11 : 0)) % 12;
  const schreib = (s) => s.replace(/#/g, '♯').replace(/b/g, '♭').replace(/^♭(?=$|[♯♭])/, 'B');
  const name = (w) => w[0] + w.slice(1).replace(/#/g, '♯').replace(/b/g, '♭');
  // Richtig buchstabiert: in es-Moll heißt es G♭, nicht F♯
  const toene = (w, liste) => liste.map(([h, st]) => {
    const j = (LETTER.indexOf(w[0]) + st) % 7, pc = (pcVon(w) + h) % 12, v = (pc - HALB[j] + 18) % 12 - 6;
    return { pc, h, n: LETTER[j] + (v > 0 ? '♯' : v < 0 ? '♭' : '').repeat(Math.abs(v)), iv: h === 14 ? '9' : IV[h % 12] };
  });
  const SAITEN = [40, 45, 50, 55, 59, 64]; // Standardstimmung, tiefe E-Saite zuerst

  // Positionen: Pentatonik mit zwei Tönen je Saite (die fünf Boxen), siebentönige Skalen mit drei
  function positionen(w, art) {
    const sk = SKALEN[art], basis = SKALEN[sk.basis || art], pcs = toene(w, basis.t).map((x) => x.pc), je = pcs.length === 5 ? 2 : 3;
    const extra = toene(w, sk.t).map((x) => x.pc).filter((p) => !pcs.includes(p));
    return pcs.map((p) => {
      let m = 40 + (p - 40 % 12 + 12) % 12; const pos = [];
      SAITEN.forEach((leer, s) => { for (let i = 0; i < je; i++) { while (!pcs.includes(m % 12)) m++; pos.push({ s, f: m - leer }); m++; } });
      if (Math.min(...pos.map((x) => x.f)) < 0) pos.forEach((x) => { x.f += 12; });
      // Blue Note: nur dort, wo sie direkt neben den Tönen der Box liegt
      SAITEN.forEach((leer, s) => { const f = pos.filter((x) => x.s === s).map((x) => x.f), lo = Math.min(...f), hi = Math.max(...f); for (let b = Math.max(0, lo - 1); b <= hi + 1; b++) if (extra.includes((leer + b) % 12)) pos.push({ s, f: b }); });
      return pos;
    });
  }

  // Finger zu einem Griff: fr = Bund je Saite, -1 = stumm. null, wenn vier Finger nicht reichen
  function finger(fr) {
    const g = fr.map((f, s) => ({ f, s })).filter((x) => x.f > 0).sort((a, b) => a.f - b.f || a.s - b.s), out = fr.map(() => 0);
    if (g.length <= 4) { g.forEach((x, i) => { out[x.s] = i + 1; }); return { f: out, barre: null }; }
    const u = g[0].f, b = g.filter((x) => x.f === u).map((x) => x.s), von = Math.min(...b), bis = Math.max(...b);
    const rest = g.filter((x) => x.f > u);
    if (b.length < 2 || rest.length > 3 || fr.slice(von, bis + 1).some((f) => f < u)) return null;
    b.forEach((s) => { out[s] = 1; }); rest.forEach((x, i) => { out[x.s] = i + 2; });
    return { f: out, barre: { f: u, von, bis } };
  }
  // Alle spielbaren Griffe suchen: Grundton im Bass, zusammenhängende Saiten, höchstens drei Bünde Spanne
  function griffe(w, art) {
    const t = toene(w, AKKORDE[art].t), alle = t.map((x) => x.pc), pflicht = t.filter((x) => !(t.length > 4 && x.h === 7)).map((x) => x.pc), wahl = [];
    for (let p = 1; p <= 10; p++) {
      let best = null;
      const opt = SAITEN.map((leer) => [-1, ...[0, p, p + 1, p + 2, p + 3].filter((f) => (f > 0 || p <= 2) && alle.includes((leer + f) % 12))]);
      const such = (fr) => {
        if (fr.length < 6) { opt[fr.length].forEach((f) => { if (f < 0 && fr.some((x) => x >= 0) && fr[fr.length - 1] >= 0 && fr.length < 4) return; such([...fr, f]); }); return; }
        const an = fr.map((f, s) => (f < 0 ? -1 : s)).filter((s) => s >= 0);
        if (an.length < 4 || an[an.length - 1] - an[0] !== an.length - 1 || an[0] > 2) return;
        const pcs = an.map((s) => (SAITEN[s] + fr[s]) % 12);
        if (pcs[0] !== alle[0] || pflicht.some((x) => !pcs.includes(x))) return;
        const g = fr.filter((f) => f > 0); if (g.length && (Math.max(...g) - Math.min(...g) > 3 || (fr.includes(0) && Math.max(...g) > 3))) return;
        const fi = finger(fr); if (!fi) return;
        const punkte = an.length * 10 - Math.max(0, ...fi.f) * 3 + fr.filter((f) => f === 0).length * 2 - (g.length ? Math.max(...g) : 0) - (fi.barre ? 2 : 0) - (g.length ? (Math.max(...g) - Math.min(...g)) * 2 : 0);
        if (!best || punkte > best.punkte) best = { fr, punkte, finger: fi.f, barre: fi.barre };
      };
      such([]);
      if (best && !wahl.some((x) => x.fr.join() === best.fr.join())) wahl.push(best);
    }
    const lage = (x) => Math.min(...x.fr.filter((f) => f > 0), 99), out = [];
    wahl.sort((a, b) => lage(a) - lage(b) || b.punkte - a.punkte).forEach((x) => { if (!out.some((y) => Math.abs(lage(y) - lage(x)) < 2)) out.push(x); });
    return out.slice(0, 4);
  }

  // Klaviatur: Grundstellung und Umkehrungen mit Fingersatz
  function lagen(w, art, hand) {
    const t = toene(w, AKKORDE[art].t), grund = (hand === 'l' ? 48 : 60) + t[0].pc, roh = t.map((x) => ({ ...x, m: grund + x.h }));
    return roh.map((_, u) => {
      const v = roh.map((x, i) => (i < u ? { ...x, m: x.m + 12 } : x)); while (v.some((x) => v.some((y) => y !== x && y.m === x.m))) v.forEach((x, i) => { if (i < u) x.m += 12; });
      v.sort((a, b) => a.m - b.m); const low = v[0].m - (hand === 'l' ? 48 : 60); if (low >= 12) v.forEach((x) => { x.m -= 12; });
      let f;
      if (v.length === 3) { const a = v[1].m - v[0].m, b = v[2].m - v[1].m; f = hand === 'l' ? [5, a >= 5 ? 2 : a <= 2 ? 4 : b <= 2 ? 2 : 3, 1] : [1, a <= 2 ? 2 : b <= 2 ? 4 : b >= 5 ? 2 : 3, 5]; }
      else f = v.length === 4 ? (hand === 'l' ? [5, 3, 2, 1] : [1, 2, 3, 5]) : (hand === 'l' ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5]);
      return v.map((x, i) => ({ ...x, f: f[i] }));
    });
  }
  globalThis.REF = { SKALEN, AKKORDE, ROOTS, SAITEN, toene, positionen, griffe, lagen, pcVon, name, schreib };
})();
