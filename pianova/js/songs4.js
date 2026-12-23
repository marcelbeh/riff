// Lieder mit Melodie: rechte Hand Melodie, linke Hand Grundtöne, dazu die Band. Nur gemeinfreie Melodien und eigene Stücke.
(() => {
  const { BS, pat } = P.GRIFFE;
  const B = { ...BS, E: 'E2*5', Bb: 'Bb2*2', B7: 'B2*2' }, Q = { C: 'G2*4', F: 'C3*1', G: 'D3*1', Am: 'E2*5', Dm: 'A2*4', D: 'A2*4', Em: 'B2*2', E: 'B2*2', Bb: 'F2*5', Gm: 'D3*1', B7: 'F#2*5' };
  // Teil: [Name, Stärke 0–2, Akkorde (/ trennt Takte), Melodie, linke Hand]
  const bau = (o, teile, auf = '') => {
    const beats = o.beats || 4, pick = o.pick || 0, r = auf ? [auf] : [], l = pick ? ['-:' + pick] : [], ch = pick ? ['-:' + pick] : [], parts = []; let b = pick;
    teile.forEach(([n, e, akk, mel, art = 'ganz'], i) => {
      const p = { n, e, b: i ? b : 0 };
      akk.split('/').forEach((t) => { const a = t.trim().split(/\s+/), d = beats / a.length; a.forEach((c) => { l.push(art === 'wechsel' && d === 4 ? pat(B[c], [2]) + ' ' + pat(Q[c], [2]) : art === 'viertel' && d === 4 ? [B[c], Q[c], B[c], Q[c]].map((x) => pat(x, [1])).join(' ') : pat(B[c], [d])); ch.push(c + ':' + d); }); b += beats; });
      r.push(mel); p.end = b; parts.push(p);
      const s = P.line(mel, 'r').len, soll = b - (i ? p.b : pick); if (Math.abs(s - soll) > .01) throw new Error(`${o.id}, ${n}: ${s} statt ${soll} Schläge`);
    });
    return { ...o, r: r.join('|'), l: l.join('|'), ch: ch.join(' '), parts };
  };
  const mal = (s, n) => Array(n).fill(s).join('/'), pause = (n, d = 4) => Array(n).fill('-:' + d).join('|');

  /* Volkslieder und Klassik */
  const KA = 'C/C/C/G/C/C/F C/C', KM = 'G:1.5 G:.5 G A:.5 A:.5|G:3 C:.5 E:.5|G:1.5 G:.5 G F:.5 E:.5|D:3 C:.5 E:.5|G:1.5 G:.5 G A:.5 A:.5|G:4|F:2 E C:.5 D:.5|';
  const MA = 'C/C/F/C/C/G/C G/C', MM = 'G4:1.5 E:.5 G A|G:2 E G|A:4|G:2 E G|G:1.5 E:.5 F E|D:2 C D|E:2 D:2|';
  const AA = 'C/D/G/C', AV = 'G4 C5 B4 C5|D A4 D5:2|C B4 A B|C5:4', AR = 'E5 E E:2|E E E:2|E D C D|E:4|E E F E|D A4 D5:2|C B4 A B|C5:4';
  const LA = 'C/G/C/F/C/G/F G/C', LV = 'C4:1.5 B3:.5 C4 E|D:1.5 C:.5 D E|C:1.5 C:.5 E G|A:3 A|G:1.5 E:.5 E C|D:1.5 C:.5 D E|C:1.5 A3:.5 A G|', LR = 'G4:1.5 E:.5 E C|D:1.5 C:.5 D A|G:1.5 E:.5 E G|A:3 A|G:1.5 E:.5 E C|D:1.5 C:.5 D E|C:1.5 A3:.5 A G|';
  const HA = 'C/C/G C/G C', HM = 'G4:1.5 F:.5 E D|C D E C|D:.5 E:.5 F:.5 D:.5 E:1.5 D:.5|C B3 C4:2', HB = 'G/C/C G/G', HN = 'D4:1.5 E:.5 F D|E:1.5 F:.5 G D|E:.5 F#:.5 G A:.5 B:.5 C5|B4 A G:2', HE = 'G4:1.5 F:.5 E D|C D E C|A:.5 A:.5 A:.5 A:.5 G:1.5 F:.5|E D C:2';
  const TA = 'E/Am/E/Am/Dm/C/E/Am', TM = 'E5 B4:.5 C5:.5 D C:.5 B4:.5|A A:.5 C5:.5 E D:.5 C:.5|B4:1.5 C5:.5 D E|C A4 A:2|-:.5 D5 F:.5 A G:.5 F:.5|E:1.5 C:.5 E D:.5 C:.5|B4 B:.5 C5:.5 D E|C A4 A:2';
  const DA = 'C/C/G/G/C/C/G/C', DM = 'E4:1.5 G:.5 G:2|E:1.5 D:.5 C:2|D:1.5 E:.5 G:1.5 E:.5|D:4|E:1.5 G:.5 G:2|E:1.5 D:.5 C:2|D:1.5 E:.5 D:1.5 C:.5|C:4';
  const CA = 'C/G/G/C/C/G/G/C', CM = 'C4:2 D:.5 F:.5 E:.5 D:.5|G G G:.5 A:.5 E:.5 F:.5|D D D:.5 F:.5 E:.5 D:.5|C:.5 C5:.5 B4:.5 A:.5 G:.5 F:.5 E:.5 D:.5|C:2 D:.5 F:.5 E:.5 D:.5|G G G:.5 A:.5 E:.5 F:.5|D D D:.5 F:.5 E:.5 D:.5|C:.5 G:.5 D:.5 E:.5 C:2';
  const BV = 'C/F/C/C/C/D/G/G/C/F/C/C/F/G/C/C', BM = 'E5 D C|D C A4|G E:2|-:2 G|E5 D C|C B4 C5|D:3|-:2 G4|E5 D C|D C A4|G E:2|-:2 G|A D5 C|B4 A B|C5:3|-:3', BR = 'C/C/F/F/G/G/C/C/C/C/F/F/G/G/C/C', BN = 'G4:3|C5:3|A4:3|D5:2 C|B4 B B|B A B|C5:2 D|E:3|G4:3|C5:3|A4:3|D5:2 C|B4 B B|B A B|C5:3|-:3';
  const WM = 'G4:1.5 E:.5 E|G:2 E:.5 G:.5|C5 B4:1.5 A:.5|A G D:.5 E:.5|F:1.5 D:.5 D:.5 E:.5|F:2 D:.5 F:.5|B:.5 A:.5 G B|C5:2 C4:.5 C:.5', WN = 'C5:2 A4:.5 F:.5|G:2 E:.5 C:.5|F G A|G:2 C:.5 C:.5|C5:2 A4:.5 F:.5|G:2 E:.5 C:.5|F E D|C:';
  const RM = 'C5:2 D:.5 C:.5 B4:.5 C5:.5|E:2 F:.5 E:.5 D#:.5 E:.5|B:.5 A:.5 G#:.5 A:.5 B:.5 A:.5 G#:.5 A:.5|C6:2 A5 C6|B5 A G A|B A G A|B A G F#|E:2 ', RA = 'Am/Am/Am/Am/Em/Em/Em B7/Em';
  const CU = 'F/F/F/C/C/C/C/F', CN = 'F4:1.5 A C:.5 C:.5 C:.5|F:1.5 A:2.5|F F:.5 E:.5 E D:.5 D:.5|C:2.5 C:.5 C:.5 C:.5|E:1.5 G C:.5 C:.5 C:.5|E:1.5 G:2.5|C5 D:.5 C:.5 Bb4 A:.5 G:.5|F:';

  /* Eigene Songs */
  const S1 = 'Am/F/C/G/Am/F/C/G', S1M = 'E4:.5 E:.5 E D C|C:1.5 D:.5 C:2|E:.5 E:.5 E G E|D:3 -|E:.5 E:.5 E D C|A:1.5 G:.5 F:2|G E:.5 D:.5 C E|D:3 -', S1C = 'C/G/Am/F/C/G/Am/F', S1R = 'G4:1.5 G:.5 G E|D:1.5 D:.5 D G|E:1.5 E:.5 E C|A:2 G:2|G:1.5 G:.5 G C5|B4:1.5 A:.5 G D|E:1.5 D:.5 C E|A:1.5 G:.5 F D';
  const S2 = 'F/G/C/Am/F/G/C/C', S2M = 'A4:.5 A:.5 A C5 A4|G:1.5 A:.5 B:2|G E G:.5 A:.5 G|E:3 -|A:.5 A:.5 A C5 A4|G:1.5 A:.5 B D5|C:1.5 B4:.5 G E|G:3 -', S2R = 'C5:1.5 A4:.5 A C5|D:1.5 B4:.5 B D5|E:1.5 C:.5 C D|C:3 -|C:1.5 A4:.5 A C5|D:1.5 C:.5 B4 G|G:1.5 A:.5 G E|C5:3 -';
  const S3 = 'C/Em/F/C/C/Em/F/G', S3M = 'G4:2 E G|B:3 A:.5 G:.5|A:2 C5 A4|G:3 -|G:2 E G|B:3 C5|A:1.5 G:.5 F A|G:4', S3C = 'Am/F/C/G/Am/F/G/C', S3R = 'C5:2 B4 A|A:2 G F|E G C5:2|B4:3 G|C5:2 B4 C5|D:1.5 C:.5 A4:2|B:1.5 A:.5 G D|C5:4';

  P.SONGS.push(
    bau({ id: 'kumbaya', title: 'Kumbaya', by: 'Spiritual', st: 2, cat: 'k', bpm: 75, pick: 1, band: 'ballade' }, [['Strophe 1', 1, KA, KM + 'C:3 C:.5 E:.5'], ['Strophe 2', 2, KA, KM + 'C:4', 'wechsel']], 'C4:.5 E:.5'),
    bau({ id: 'michael', title: 'Michael, Row the Boat Ashore', by: 'Spiritual', st: 2, cat: 'k', bpm: 95, pick: 2, band: 'soul' }, [['Strophe 1', 1, MA, MM + 'C:2 C E'], ['Strophe 2', 2, MA, MM + 'C:4', 'wechsel']], 'C4 E'),
    bau({ id: 'auld', title: 'Auld Lang Syne', by: 'Silvesterlied aus Schottland', st: 3, cat: 'k', bpm: 85, pick: 1, band: 'pop' }, [['Strophe 1', 1, LA, LV + 'C4:3 A'], ['Refrain 1', 2, LA, LR + 'C4:3 G3', 'wechsel'], ['Strophe 2', 1, LA, LV + 'C4:3 A'], ['Refrain 2', 2, LA, LR + 'C4:4', 'wechsel']], 'G3'),
    bau({ id: 'aura', title: 'Aura Lee', by: 'George Poulton, bekannt als Love Me Tender', st: 3, cat: 'k', bpm: 80, band: 'ballade' }, [['Strophe 1', 1, mal(AA, 2), AV + '|' + AV], ['Refrain 1', 2, 'C/C/F/C/C/D/G/C', AR, 'wechsel'], ['Strophe 2', 1, mal(AA, 2), AV + '|' + AV, 'wechsel'], ['Refrain 2', 2, 'C/C/F/C/C/D/G/C', AR, 'wechsel']]),
    bau({ id: 'deck', title: 'Deck the Halls', by: 'Weihnachtslied aus Wales', st: 3, cat: 'k', bpm: 105, band: 'pop' }, [['Strophe 1', 1, mal(HA, 2), HM + '|' + HM], ['Mitte 1', 1, HB + '/C/C/F C/G C', HN + '|' + HE], ['Strophe 2', 2, mal(HA, 2), HM + '|' + HM, 'wechsel'], ['Mitte 2', 2, HB + '/C/C/F C/G C', HN + '|' + HE, 'wechsel']]),
    bau({ id: 'bonnie', title: 'My Bonnie Lies Over the Ocean', by: 'Volkslied aus Schottland', st: 3, cat: 'k', bpm: 120, beats: 3, pick: 1, band: 'walzer' }, [['Strophe', 1, BV, BM], ['Refrain', 2, BR, BN]], 'G4'),
    bau({ id: 'wiegen', title: 'Guten Abend, gut’ Nacht', by: 'Johannes Brahms', st: 3, cat: 'k', bpm: 75, beats: 3, pick: 1, band: 'walzer' }, [['Erster Teil', 1, 'C/C/F/C/G/G/G/C', WM], ['Zweiter Teil', 1, 'F/C/G/C/F/C/G/C', WN + '3']], 'E4:.5 E:.5'),
    bau({ id: 'largo', title: 'Aus der Neuen Welt, Largo', by: 'Antonín Dvořák', st: 3, cat: 'k', bpm: 65, band: 'ballade' }, [['Thema', 1, DA, DM], ['Mitte', 1, 'F/G F/F G/F', 'A4:1.5 C5:.5 C:2|B4 G A:2|A C5 B4 G|A:4'], ['Thema, voll', 2, DA, DM, 'wechsel']]),
    bau({ id: 'g-lichter', title: 'Lichter der Stadt', by: 'PLAY 01, Pop', st: 3, cat: 'm', bpm: 95, band: 'pop' }, [['Intro', 0, 'Am/F/C/G', pause(4)], ['Strophe 1', 1, S1, S1M], ['Refrain 1', 2, S1C, S1R, 'wechsel'], ['Strophe 2', 1, S1, S1M], ['Refrain 2', 2, S1C, S1R, 'wechsel'], ['Schluss', 2, 'C', 'C4:4']]),
    bau({ id: 'g-strasse', title: 'Stille Straße', by: 'PLAY 01, Ballade', st: 3, cat: 'm', bpm: 70, band: 'ballade' }, [['Intro', 0, 'C/Em/F/G', pause(4)], ['Strophe 1', 1, S3, S3M], ['Refrain 1', 2, S3C, S3R, 'wechsel'], ['Strophe 2', 1, S3, S3M], ['Refrain 2', 2, S3C, S3R, 'wechsel']]),
    bau({ id: 'g-wind', title: 'Sommerwind im Mai', by: 'PLAY 01, Dance-Pop', st: 4, cat: 'm', bpm: 115, band: 'vier' }, [['Intro', 0, 'F/G/C/Am', pause(4)], ['Strophe 1', 1, S2, S2M, 'wechsel'], ['Refrain 1', 2, S2, S2R, 'viertel'], ['Strophe 2', 1, S2, S2M, 'wechsel'], ['Refrain 2', 2, S2, S2R, 'viertel'], ['Schluss', 2, 'C', 'C5:4']]),
    bau({ id: 'tetris', title: 'Korobeiniki', by: 'Volkslied aus Russland, bekannt aus Tetris', st: 4, cat: 'k', bpm: 120, band: 'vier' }, [['Durchgang 1', 1, TA, TM, 'wechsel'], ['Durchgang 2', 2, TA, TM, 'viertel'], ['Durchgang 3', 2, TA, TM, 'viertel']]),
    bau({ id: 'cuca', title: 'La Cucaracha', by: 'Volkslied aus Mexiko', st: 4, cat: 'k', bpm: 115, pick: 1.5, flat: true, band: 'pop' }, [['Durchgang 1', 1, CU, CN + '2.5 C:.5 C:.5 C:.5', 'wechsel'], ['Durchgang 2', 2, CU, CN + '4', 'viertel']], 'C4:.5 C:.5 C:.5'),
    bau({ id: 'cancan', title: 'Can-Can', by: 'Jacques Offenbach', st: 4, cat: 'k', bpm: 110, band: 'pop' }, [['Durchgang 1', 1, CA, CM, 'wechsel'], ['Durchgang 2', 2, CA, CM, 'viertel']]),
    bau({ id: 'turca', title: 'Türkischer Marsch (Anfang)', by: 'Wolfgang Amadeus Mozart', st: 5, cat: 'k', bpm: 120, pick: 2, band: 'pop' }, [['Durchgang 1', 1, RA, RM + 'B4:.5 A:.5 G#:.5 A:.5', 'viertel'], ['Durchgang 2', 2, RA, RM + '-:2', 'viertel']], 'B4:.5 A:.5 G#:.5 A:.5')
  );
  // Bekannte Lieder aus den früheren Lieferungen bekommen auch die Band
  Object.entries({ ode: 'pop', jingle: 'pop', susanna: 'pop', saints: 'soul', drunken: 'rock', joy: 'vier', kanon: 'ballade', stille: 'walzer', wish: 'walzer', tannen: 'walzer', grace: 'walzer', scar: 'walzer', greens: 'walzer' }).forEach(([id, b]) => { P.SONGS.find((s) => s.id === id).band = b; });
  // Seit 2017 gemeinfrei. Zwei Durchgänge: erst lange Grundtöne, dann links im Walzer
  P.SONGS.push({ id: 'geburtstag', neu: 143, title: 'Happy Birthday', by: 'Geburtstagslied', st: 2, cat: 'k', bpm: 90, beats: 3, pick: 1, band: 'walzer', r: 'G4:.75 G4:.25|A4 G4 C5|B4:2 G4:.75 G4:.25|A4 G4 D5|C5:2 G4:.75 G4:.25|G5 E5 C5|B4 A4 F5:.75 F5:.25|E5 C5 D5|C5:2 G4:.75 G4:.25|A4 G4 C5|B4:2 G4:.75 G4:.25|A4 G4 D5|C5:2 G4:.75 G4:.25|G5 E5 C5|B4 A4 F5:.75 F5:.25|E5 C5 D5|C5:3', l: '-:1|C3:3|G2:3|G2:3|C3:3|C3:3|F2:3|C3:2 G2|C3:3|C3 G3 G3|G2 D3 D3|G2 D3 D3|C3 G3 G3|C3 G3 G3|F2 C3 C3|C3:2 G2|C3:3', ch: '-:1 C:3 G:6 C:6 F:3 C:2 G:1 C:6 G:6 C:6 F:3 C:2 G:1 C:3' });
  P.SONGS.sort((a, b) => a.st - b.st); P.SONGS.forEach((s) => { s.lv = 'Stufe ' + s.st; });
})();
// Spielt die rechte Hand eine Melodie (überwiegend einzelne Töne) oder nur Akkorde?
P.melodie = (s) => { if (s.own) return false; if (s.mel === undefined) { P.build(s); const r = s.notes.filter((n) => n.h === 'r'), t = new Set(r.map((n) => n.b)).size; s.mel = !['ballade', 'rising'].includes(s.id) && t > 0 && r.length / t < 1.3; } return s.mel; };
