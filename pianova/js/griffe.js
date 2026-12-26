// Spielen wie am Keyboard: links Akkordgriffe, rechts die Melodie. Die Griffe entstehen aus den Akkorden des Songs (song.chords).
// Alle Griffe liegen eng beieinander und unter dem Split-Punkt des EZ-310 (Taste 54), also im Bereich der Begleitautomatik.
// Es sind nur Dur, Moll und Septakkorde in Lagen, die „Multi“ am EZ-310 auch als Umkehrung erkennt. Ton:Finger, von unten nach oben.
(() => {
  const G = {
    C: 'G2+C3+E3/521', G: 'G2+B2+D3/531', F: 'A2+C3+F3/531', Am: 'A2+C3+E3/531', Dm: 'A2+D3+F3/521', Em: 'G2+B2+E3/531',
    D: 'F#2+A2+D3/531', E: 'G#2+B2+E3/531', Gm: 'G2+Bb2+D3/531', Bb: 'Bb2+D3+F3/531', G7: 'G2+B2+D3+F3/5321', B7: 'F#2+A2+B2+D#3/5321'
  };
  // Genaue Griffe für Songs mit dem Feld „genau“: mit allen Farbtönen und in cis-Moll. Den Grundton spielt die Band. „Multi“ am EZ-310 erkennt nicht alle davon
  const GENAU = {
    Gadd11: 'G2+B2+C3+D3/5321', Am7: 'G2+A2+C3+E3/5421', Dm11: 'G2+A2+C3+D3+F3/54321',
    'C#m': 'G#2+C#3+E3/521', A: 'A2+C#3+E3/531', E: G.E, B: 'F#2+B2+D#3/521',
    Badd11: 'F#2+B2+D#3+E3/5321', 'C#m7': 'G#2+B2+C#3+E3/5321', 'F#m11': 'F#2+A2+B2+C#3+E3/54321'
  };
  // Stücke, deren linke Hand der Komponist geschrieben hat oder die selbst das Thema sind. Sie bleiben, wie sie sind.
  const EIGENE_LINKE = ['elise', 'elise-ganz', 'mond', 'enter', 'berg', 'turca', 'schwan', 'abend'];
  // Begleitungen, bei denen es um das Muster der rechten Hand geht: Sie beginnen weiter mit Akkorden rechts
  const MUSTER = ['ballade', 'reggae', 'rock', 'pop80'];
  // Farbtöne lässt die linke Hand weg, sie greift den einfachen Dreiklang
  const EINFACH = { Am7: 'Am', Dm7: 'Dm', Csus2: 'C', Fsus2: 'F' }, griff = (n, s) => (G[n] || (s && s.genau && GENAU[n]) ? n : EINFACH[n]);
  P.GRIFFE_L = G; P.GRIFFE_GENAU = GENAU;
  // Zeile für Kurse: griffZeile('C:4 G:4') → 'G2+C3+E3:4/521|G2+B2+D3:4/531'
  P.griffZeile = (t) => t.split(/\s+/).filter(Boolean).map((x) => { const [n, d] = x.split(':'); if (n === '-') return x; const [a, f] = G[n].split('/'); return `${a}:${d || 4}/${f}`; }).join(' ');
  P.griffToene = (n) => P.line(G[n] || GENAU[n], 'l').notes.map((x) => ({ h: 'l', m: x.m, f: x.f, be: x.be }));
  // Wie kann dieser Song gespielt werden? melodie = Melodie rechts, begleitung = nur Akkorde, '' = keine Wahl
  P.spielart = (s) => { if (!s || s.own || P.kids) return ''; P.build(s); if (!s.chords.length || P.hands(s) === 'l' || EIGENE_LINKE.includes(s.id) || s.chords.some((c) => !griff(c.n, s))) return ''; if (P.melodie(s)) return 'melodie'; return s.beats === 4 || s.beats === 3 ? 'begleitung' : ''; };
  // Griffe links: einer je Akkord, bei langen Akkorden in jedem Takt neu
  const griffe = (s) => {
    const out = []; s.chords.forEach((c, i) => {
      const ende = s.chords[i + 1] ? s.chords[i + 1].b : s.end; let b = c.b;
      while (b < ende - .01) { const takt = b < s.pick - .01 ? s.pick : s.pick + (Math.floor((b - s.pick) / s.beats + 1e-6) + 1) * s.beats, e = Math.min(ende, takt); P.griffToene(griff(c.n, s)).forEach((n) => out.push({ ...n, b, d: e - b })); b = e; }
    }); return out;
  };
  // Fassung des Songs: art = 'griffe' (links Akkorde) oder 'original'. Gleiche id, also gleicher Lernstand
  P.fassung = (s, art) => {
    P.build(s); const w = P.spielart(s); if (art !== 'griffe' || !w) return s;
    if (!s.mitGriffen) { const r = w === 'melodie' ? s.notes.filter((n) => n.h === 'r').map(({ h, m, b, d, f, be }) => ({ h, m, b, d, f, be })) : []; s.mitGriffen = { ...s, griffe: true, mitGriffen: undefined, chords: s.chords.map((c) => ({ ...c, n: griff(c.n, s) })), notes: [...r, ...griffe(s)].sort((a, c) => a.b - c.b || a.m - c.m) }; }
    return s.mitGriffen;
  };
  // Voreinstellung: Lieder mit Melodie links mit Griffen. Lieder nur für rechts (Stufe 1) erst, wenn der erste Griffwechsel mit Melodie geschafft ist (k3). Reine Begleitungen: Akkorde links, außer die Person hat rechts gewählt (P.s.akkrechts)
  P.artVon = (s) => { const w = P.spielart(s); if (!w) return 'original'; if (w === 'begleitung') return s.links || !(P.s.akkrechts || MUSTER.includes(s.id)) ? 'griffe' : 'original'; return P.s.griffe !== false && (P.hands(s) === 'b' || P.s.lessons.k3) ? 'griffe' : 'original'; };
})();
