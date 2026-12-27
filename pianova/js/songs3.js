// Ganze Songs zum Begleiten, mit Band. Nur Akkordfolge und Ablauf, das Begleitmuster ist von PLAY 01; keine Melodien, keine Texte.
(() => {
  const { pat } = P.GRIFFE;
  // Zusätzliche Griffe für Songs in F-Dur, kurze Wege von Akkord zu Akkord
  const CH = { ...P.GRIFFE.CH, Dm7: 'C4+D4+F4+A4*1235', Bb: 'D4+F4+Bb4*125', Fsus2: 'C4+F4+G4*145' }, BS = { ...P.GRIFFE.BS, Dm7: 'D3*1', Bb: 'Bb2*4', Fsus2: 'F2*5' };
  // Muster je Akkordlänge in Schlägen
  const M = { ganz: { 4: [4], 2: [2] }, halb: { 4: [2, 2], 2: [2] }, viertel: { 4: [1, 1, 1, 1], 2: [1, 1] }, achtel: { 4: Array(8).fill(.5), 2: Array(4).fill(.5) }, pop: { 4: [1.5, 1.5, 1], 2: [1.5, .5] } };
  // Teil: [Name, Stärke 0–2, Takte (mit / getrennt, Akkorde teilen sich den Takt), rechts, links]
  const bau = (o, teile) => {
    const r = [], l = [], ch = [], parts = []; let b = 0;
    teile.forEach(([n, e, takte, mr = 'halb', ml = 'ganz']) => { const p = { n, e, b }; takte.split('/').forEach((t) => { const a = t.trim().split(/\s+/), d = 4 / a.length; r.push(a.map((c) => pat(CH[c], M[mr][d])).join(' ')); l.push(a.map((c) => pat(BS[c], M[ml][d])).join(' ')); a.forEach((c) => ch.push(c + ':' + d)); b += 4; }); p.end = b; parts.push(p); });
    return { cat: 'm', ...o, r: r.join('|'), l: l.join('|'), ch: ch.join(' '), parts };
  };
  const mal = (s, n) => Array(n).fill(s).join('/');
  const SB = 'C/C/Am/Am/F/G/C/C', Z = 'Am/F/C/G', LV = 'C G/Am F/C G/F C', LR = 'Am G/F C/C G/F C', V = 'F/G/C/Am', FV = 'C Em/Am G', FR = 'F C/G', FG = 'C F/C G/Am F/C G', SV = 'Am7/F/C/Csus2', SR = 'F/C Csus2/F/C Csus2/G/G/C F/C Csus2',
    // The Scientist in F-Dur: Ablauf nach eigenem Notenblatt (Akkordfolge und Teile), Muster von PLAY 01
    OV = 'Dm7/Bb/F/Fsus2', OR = 'Bb/Bb/F/Fsus2/Bb/Bb/F/C Fsus2/C/C', OZ = 'F/Bb/F/F/Dm7/Bb/F/Fsus2', OS = 'Dm7/Bb/F/F';
  // Slow Dancing in a Burning Room: Kurzfassung wie im Gitarrenteil (dort Takt 2 bis 35), nur Akkordfolge. Takt für Takt mit Tab und Backing Track abgeglichen (26.12.2026).
  // Zweiter Akkord im Takt auf der „Zwei und“. Der Song endet auf dem Akkord der fünften Stufe von Dur (E, hier C), nicht auf dem Mollakkord
  const SCH = { ...CH, Gadd11: 'B3+C4+D4+G4*1235', Dm11: 'C4+F4+G4+A4*1345', 'C#m': 'C#4+E4+G#4*135', A: 'C#4+E4+A4*125', E: 'B3+E4+G#4*125', B: 'B3+D#4+F#4*135', Badd11: 'B3+D#4+E4+F#4*1234', 'C#m7': 'B3+C#4+E4+G#4*1235', 'F#m11': 'A3+B3+C#4+E4*1235' };
  const SBS = { ...BS, Gadd11: 'G2*4', Dm11: 'D3*1', 'C#m': 'C#3*2', A: 'A2*3', E: 'E2*5', B: 'B2*2', Badd11: 'B2*2', 'C#m7': 'C#3*2', 'F#m11': 'F#2*4' };
  const zweiUnd = (o, teile) => {
    const r = [], l = [], ch = [], parts = []; let b = 0;
    teile.forEach(([n, e, takte]) => { const p = { n, e, b }; takte.split('/').forEach((t) => { const a = t.trim().split(/\s+/), d = a.length > 1 ? [1.5, 2.5] : [4]; r.push(a.map((c, i) => pat(SCH[c], [d[i]])).join(' ')); l.push(a.map((c, i) => pat(SBS[c], [d[i]])).join(' ')); a.forEach((c, i) => ch.push(c + ':' + d[i])); b += 4; }); p.end = b; parts.push(p); });
    return { cat: 'm', links: true, genau: true, bpm: 67, band: 'ballade', ...o, r: r.join('|'), l: l.join('|'), ch: ch.join(' '), parts };
  };
  // m, F, C: Grundfolge. g: Akkord mit add11, n: ohne. m7 und d: Farbakkorde
  const slow = (m, F, C, g11, g, m7, d) => { const G = `${m}/${F} ${C}`; return [['Intro', 1, mal(G, 6)], ['Rhythmusteil', 2, `${g11}/${m7} ${F}/${g11}/${m7} ${d}/${G}`], ['Lead-Teil', 1, mal(G, 2)], ['Bridge', 2, `${d} ${m7}/${g} ${d}/${d} ${m7}/${g} ${d}/${d} ${m7}/${g} ${F}`], ['Letzter Teil', 2, mal(G, 3)]]; };
  P.SONGS.push(
    zweiUnd({ id: 'g-slowdancing', neu: 169, title: 'Slow Dancing in a Burning Room, leichte Tasten', by: 'Am, F, C, Gadd11, Am7, Dm11, G', st: 3, zeile: 'Klingt tiefer als die Gitarre im Gitarrenteil', fit: [['Slow Dancing in a Burning Room', 'John Mayer', 4]] }, slow('Am', 'F', 'C', 'Gadd11', 'G', 'Am7', 'Dm11')),
    zweiUnd({ id: 'g-slowdancing-cis', neu: 174, duo: true, zeile: 'Gleiche Tonart wie Andy Hillier im Gitarrenteil', title: 'Slow Dancing, passend zur Gitarre', by: 'C♯m, A, E, Badd11, C♯m7, F♯m11, B', st: 4, fit: [['Slow Dancing in a Burning Room', 'John Mayer', 0]] }, slow('C#m', 'A', 'E', 'Badd11', 'B', 'C#m7', 'F#m11')));
  P.SONGS.push(
    bau({ id: 'g-stand', title: 'Stand by Me, ganzer Song', by: 'C, Am, F, G', st: 3, bpm: 110, band: 'soul', fit: [['Stand by Me', 'Ben E. King', -3]] }, [['Intro', 1, SB, 'ganz'], ['Strophe 1', 1, SB, 'ganz'], ['Refrain 1', 2, SB, 'halb'], ['Strophe 2', 1, SB, 'ganz'], ['Refrain 2', 2, SB, 'halb'], ['Schluss', 2, 'C', 'ganz']]),
    bau({ id: 'g-zombie', title: 'Zombie, ganzer Song', by: 'Am, F, C, G', st: 3, bpm: 80, band: 'rock', fit: [['Zombie', 'The Cranberries', -5]] }, [['Intro', 1, Z, 'ganz'], ['Strophe 1', 1, mal(Z, 2), 'halb'], ['Refrain 1', 2, mal(Z, 2), 'viertel', 'halb'], ['Zwischenspiel', 1, Z, 'ganz'], ['Strophe 2', 1, mal(Z, 2), 'halb'], ['Refrain 2', 2, mal(Z, 2), 'viertel', 'halb'], ['Schluss', 2, 'Am', 'ganz']]),
    bau({ id: 'g-letitbe', title: 'Let It Be, ganzer Song', by: 'C, G, Am, F', st: 4, bpm: 70, band: 'ballade', fit: [['Let It Be', 'The Beatles', 0]] }, [['Intro', 0, LV, 'halb'], ['Strophe 1', 1, mal(LV, 2), 'viertel'], ['Refrain 1', 2, LR, 'viertel'], ['Strophe 2', 1, mal(LV, 2), 'viertel'], ['Refrain 2', 2, mal(LR, 2), 'viertel', 'viertel'], ['Schluss', 2, 'C', 'ganz']]),
    bau({ id: 'g-viva', title: 'Viva la Vida, ganzer Song', by: 'F, G, C, Am', st: 4, bpm: 120, band: 'vier', fit: [['Viva la Vida', 'Coldplay', -4]] }, [['Intro', 0, V, 'ganz'], ['Strophe 1', 1, mal(V, 2), 'halb'], ['Strophe 2', 1, mal(V, 2), 'halb'], ['Refrain 1', 2, mal(V, 2), 'viertel', 'halb'], ['Zwischenspiel', 1, V, 'ganz'], ['Refrain 2', 2, mal(V, 2), 'viertel', 'halb'], ['Schluss', 2, 'C', 'ganz']]),
    bau({ id: 'g-fixyou', title: 'Fix You, ganzer Song', by: 'C, Em, Am, G, F', st: 4, bpm: 70, band: 'ballade', fit: [['Fix You', 'Coldplay', 3]] }, [['Intro', 0, FV, 'halb'], ['Strophe 1', 0, mal(FV, 4), 'halb'], ['Refrain 1', 1, mal(FR, 3), 'halb'], ['Strophe 2', 1, mal(FV, 4), 'halb'], ['Refrain 2', 1, mal(FR, 3), 'halb'], ['Großer Teil', 2, mal(FG, 2), 'viertel', 'viertel'], ['Refrain 3', 0, mal(FR, 2), 'halb'], ['Schluss', 2, 'C', 'ganz']]),
    bau({ id: 'g-scientist', title: 'The Scientist, ganzer Song', by: 'Am7, F, C, Csus2, G', st: 4, bpm: 74, band: 'ballade', fit: [['The Scientist', 'Coldplay', 5]] }, [['Intro', 0, SV, 'viertel'], ['Strophe 1', 0, mal(SV, 2), 'viertel'], ['Refrain 1', 1, SR, 'viertel'], ['Strophe 2', 1, mal(SV, 2), 'viertel', 'halb'], ['Refrain 2', 2, SR, 'viertel', 'halb'], ['Schluss', 2, 'C', 'ganz']]),
    bau({ id: 'g-scientist-f', neu: 145, title: 'The Scientist, in Originaltonart', by: 'Dm7, B♭, F, Fsus2, C', st: 4, bpm: 76, flat: true, band: 'ballade', fit: [['The Scientist', 'Coldplay', 0]] }, [['Intro', 0, mal(OV, 2), 'viertel'], ['Strophe 1', 0, mal(OV, 4), 'viertel', 'halb'], ['Refrain 1', 1, OR, 'viertel', 'viertel'], ['Zwischenspiel', 1, OZ, 'viertel', 'halb'], ['Strophe 2', 1, mal(OV, 4), 'viertel', 'viertel'], ['Refrain 2', 2, OR, 'viertel', 'achtel'], ['Ausklang', 2, 'F/Bb/F/F/' + mal(OS, 3), 'viertel', 'achtel'], ['Schluss', 0, OS, 'ganz']])
  );
  P.SONGS.sort((a, b) => a.st - b.st); P.SONGS.forEach((s) => { s.lv = 'Stufe ' + s.st; });
})();
