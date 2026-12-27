// Picos Wolkenreich: die zweite Karte im Kids-Bereich. Sie geht auf, wenn alle Inseln geschafft sind (kids.js, wolkenAuf).
// Jede Wolkeninsel hat drei Übungen und einen Abschlusssong. Jede Übung nimmt einen Baustein aus dem Song: erst wie im Song, dann leicht verändert.
// Feste Regel, geprüft in tools/wolken.py: Im Abschlusssong kommt kein Ton, kein Sprung und im Takt kein Notenwert vor, der auf der Insel nicht geübt wurde.
(() => {
  // Ohne Stationen liegt eine Insel noch „im Nebel“. emo: Zeichen, solange das Inselbild fehlt (weltkarte.js, DA)
  P.WOLKEN = [
    { id: 'wolkenhafen', In: 'Im Wolkenhafen', Akk: 'Den Wolkenhafen', akk: 'den Wolkenhafen', name: 'Wolkenhafen', kurz: 'Lange Lieder', emo: '⛵', text: 'Hier übst du die Teile von einem langen Lied. Am Ende setzt du sie zusammen und spielst Oh! Susanna.', quer: [14, 36, 21], hoch: [66, 88, 40] },
    { id: 'trommelwolken', In: 'Bei den Trommelwolken', Akk: 'Die Trommelwolken', akk: 'die Trommelwolken', name: 'Trommelwolken', kurz: 'Im Takt', emo: '🥁', text: 'Hier fallen lange und kurze Tropfen. Am Ende spielst du Michael, Row the Boat im Takt mit einer Band.', quer: [37, 27, 20], hoch: [32, 77, 40] },
    { id: 'regenbogen', In: 'Auf der Regenbogenbrücke', Akk: 'Die Regenbogenbrücke', akk: 'die Regenbogenbrücke', name: 'Regenbogenbrücke', kurz: 'Beide Hände', emo: '🌈', text: '', quer: [54, 61, 20], hoch: [66, 64, 40] },
    { id: 'wolkenschloss', In: 'Im Wolkenschloss', Akk: 'Das Wolkenschloss', akk: 'das Wolkenschloss', name: 'Wolkenschloss', kurz: 'Akkorde', emo: '🏰', text: '', quer: [63, 25, 20], hoch: [32, 55, 38] },
    { id: 'sternwarte', In: 'In der Sternwarte', Akk: 'Die Sternwarte', akk: 'die Sternwarte', name: 'Sternwarte', kurz: 'Noten lesen', emo: '🔭', text: '', quer: [80, 62, 19], hoch: [68, 42, 38] },
    { id: 'himmelsbuehne', In: 'Auf der Himmelsbühne', Akk: 'Die Himmelsbühne', akk: 'die Himmelsbühne', name: 'Himmelsbühne', kurz: 'Dein Konzert', emo: '🎪', text: '', quer: [88, 24, 17], hoch: [32, 34, 36] }
  ];
  const lied = (id, o) => { const s = P.SONGS.find((x) => x.id === id) || {}; return { r: s.r, bpm: s.bpm, beats: s.beats, pick: s.pick, ...o }; };
  const ZEILE = 'G4:1.5 E:.5 G A|G:2 E G|A:4|G:2 E G|G:1.5 E:.5 F E|D:2 C D|E:2 D:2|';
  // grenze: so viel Prozent auf Anhieb bringen den zweiten und dritten Stern (sonst 80, im Takt und nach Gehör 60)
  P.WOLKENWEG = [
    { id: 'w-anlauf', welt: 0, art: 'aufgabe', t: 'Der Anlauf', s: 'So fängt der Song an', st: '🛫', song: { r: 'C4:.5 D:.5|E G G:1.5 A:.5|G E C:1.5 D:.5|E G G:1.5 A:.5|G E C:2|A G E C|E G A G|C E G E|D E C:1', bpm: 90, pick: 1 },
      neu: 'Der neue Song nimmt Anlauf: C, D, E, und dann der Sprung zum G. Danach geht es über das A wieder zurück.', kann: 'den Anfang von „Oh! Susanna“ spielen' },
    { id: 'w-schluss', welt: 0, art: 'aufgabe', typ: 'echo', t: 'Offen oder fertig?', s: 'Hör zwei Schlüsse und spiel sie nach', st: '🚪', folgen: [[64, 62, 60], [64, 62, 60, 62], [64, 64, 62, 60, 62], [62, 62, 60], [64, 64, 62, 62, 60], [64, 62, 62, 60], [64, 64, 62, 60, 62], [64, 64, 62, 62, 60]],
      neu: 'Eine Melodie kann offen klingen, wie eine Frage. Oder sie klingt fertig, dann ist sie auf dem C zu Hause. Hör gut hin!', kann: 'hören, ob eine Melodie fertig klingt' },
    { id: 'w-huepfer', welt: 0, art: 'aufgabe', t: 'Der große Hüpfer', s: 'Vom C zum F und weiter zum A', st: '🦘', song: { r: 'C4:4|F:2 F:2|A A:2 A|G G E C|D:4|C:2 F:2|A F A:2|G E C E|F:2 A:2|G E D C', bpm: 90 },
      neu: 'In der Mitte vom Song kommt ein großer Hüpfer: vom C zum F und weiter zum A. Lass die Hand dabei ganz locker.', kann: 'große Sprünge spielen' },
    { id: 'w-susanna', welt: 0, art: 'lied', t: 'Oh! Susanna', s: 'Alle drei Teile werden ein Song', st: '🪕', song: lied('susanna'),
      neu: 'Das ist dein Abschlusssong! Der Anlauf, die zwei Schlüsse und der große Hüpfer: Alles darin hast du geübt.', kann: '„Oh! Susanna“ spielen' },
    { id: 'w-tropfen', welt: 1, art: 'aufgabe', takt: true, t: 'Dicke Tropfen', s: 'Lange Töne und Pausen', st: '💧', song: { r: 'C4 C C C|C:2 C:2|C -:1 C -:1|C:4|G4 G G:2|G -:1 G:2|C C G G|C:4', bpm: 80 },
      neu: 'Manche Töne sind lang, und manchmal ist es ganz still. In der Pause zählst du leise weiter.', kann: 'lange Töne und Pausen im Takt spielen' },
    { id: 'w-niesel', welt: 1, art: 'aufgabe', takt: true, t: 'Nieselregen', s: 'Schnelle Tropfen, dann lang und kurz', st: '🌧️', song: { r: 'G4 G:.5 G:.5 G G|G:.5 G:.5 G G:2|E E:.5 E:.5 G:2|G:1.5 G:.5 G:2|G:1.5 E:.5 G G|G:1.5 E:.5 G:2|G:1.5 E:.5 G E|G:4', bpm: 75 },
      neu: 'Zuerst fallen zwei schnelle Tropfen auf einen Schlag. Danach kommt lang und kurz: Der erste Ton wartet ein bisschen länger.', kann: 'lang und kurz im Takt spielen' },
    { id: 'w-rudern', welt: 1, art: 'aufgabe', t: 'Rudern', s: 'Die Sprünge der Melodie, noch ohne Takt', st: '🚣', song: { r: 'C4 E|G E G A|G:2 E G|A:4|G:2 E G|G E F E|D:2 C D|E:2 D:2|C:2 E G|A G E G|F E D C|E G E:2|C:2', bpm: 90, pick: 2 },
      neu: 'So geht die Melodie vom neuen Song. Sie schaukelt wie ein Boot zwischen dem E und dem G.', kann: 'die Melodie von „Michael“ spielen' },
    { id: 'w-michael', welt: 1, art: 'lied', takt: true, t: 'Michael, Row the Boat', s: 'Im Takt, mit deiner Band', st: '🛶', song: { r: 'C4 E|' + ZEILE + 'C:2 -:2|-:2 C4 E|' + ZEILE + 'C:4', ch: '-:2 C:8 F:4 C:8 G:4 C:2 G:2 C:4 C:4 C:8 F:4 C:8 G:4 C:2 G:2 C:4', bpm: 95, pick: 2, band: 'soul' },
      neu: 'Dein Abschlusssong mit Band! In der Mitte spielt die Band kurz allein. Zähl mit und steig dann wieder ein.', kann: '„Michael, Row the Boat“ mit Band spielen' }
  ].map((x) => ({ wolke: true, ...x, song: x.song && { ...x.song, l: '' } }));
})();
