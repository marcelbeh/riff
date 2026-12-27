// Picos Wolkenreich: die zweite Karte im Kids-Bereich. Sie geht auf, wenn alle Inseln geschafft sind (kids.js, wolkenAuf).
// Jede Wolkeninsel hat drei Übungen und einen Abschlusssong. Jede Übung nimmt einen Baustein aus dem Song: erst wie im Song, dann leicht verändert.
// Feste Regel, geprüft in tools/wolken.py: Im Abschlusssong kommt kein Ton, kein Sprung und im Takt kein Notenwert vor, der auf der Insel nicht geübt wurde.
(() => {
  // emo: Zeichen, solange das Inselbild fehlt (weltkarte.js, DA)
  P.WOLKEN = [
    { id: 'wolkenhafen', In: 'Im Wolkenhafen', Akk: 'Den Wolkenhafen', akk: 'den Wolkenhafen', name: 'Wolkenhafen', kurz: 'Lange Lieder', emo: '⛵', text: 'Hier übst du die Teile von einem langen Lied. Am Ende setzt du sie zusammen und spielst Oh! Susanna.', quer: [14, 36, 21], hoch: [66, 88, 40] },
    { id: 'trommelwolken', In: 'Bei den Trommelwolken', Akk: 'Die Trommelwolken', akk: 'die Trommelwolken', name: 'Trommelwolken', kurz: 'Im Takt', emo: '🥁', text: 'Hier fallen lange und kurze Tropfen. Am Ende spielst du Michael, Row the Boat im Takt mit einer Band.', quer: [37, 27, 20], hoch: [32, 77, 40] },
    { id: 'regenbogen', In: 'Auf der Regenbogenbrücke', Akk: 'Die Regenbogenbrücke', akk: 'die Regenbogenbrücke', name: 'Regenbogenbrücke', kurz: 'Beide Hände', emo: '🌈', text: 'Hier treffen sich deine beiden Hände. Am Ende spielst du When the Saints, links und rechts zusammen.', quer: [54, 61, 20], hoch: [66, 64, 40] },
    { id: 'wolkenschloss', In: 'Im Wolkenschloss', Akk: 'Das Wolkenschloss', akk: 'das Wolkenschloss', name: 'Wolkenschloss', kurz: 'Akkorde', emo: '🏰', text: 'Hier greift die linke Hand ganze Akkorde. Am Ende spielst du Mary hat ein kleines Lamm mit C und G.', quer: [63, 25, 20], hoch: [32, 55, 38] },
    { id: 'sternwarte', In: 'In der Sternwarte', Akk: 'Die Sternwarte', akk: 'die Sternwarte', name: 'Sternwarte', kurz: 'Noten lesen', emo: '🔭', text: 'Hier liest du Noten wie Sterne am Himmel. Am Ende spielst du das Sternenlied, nur nach Noten.', quer: [80, 62, 19], hoch: [68, 42, 38] },
    { id: 'himmelsbuehne', In: 'Auf der Himmelsbühne', Akk: 'Die Himmelsbühne', akk: 'die Himmelsbühne', name: 'Himmelsbühne', kurz: 'Dein Konzert', emo: '🎪', text: 'Hier bereitest du dein Konzert vor. Am Ende spielst du When the Saints mit Akkorden, Band und deinem eigenen Zwischenspiel.', quer: [88, 24, 17], hoch: [32, 34, 36] }
  ];
  const lied = (id, o) => { const s = P.SONGS.find((x) => x.id === id) || {}; return { r: s.r, bpm: s.bpm, beats: s.beats, pick: s.pick, ...o }; };
  const ZEILE = 'G4:1.5 E:.5 G A|G:2 E G|A:4|G:2 E G|G:1.5 E:.5 F E|D:2 C D|E:2 D:2|';
  // Griffe der linken Hand, dieselben wie im Kurs der Erwachsenen (griffe.js). akk('C G:2') macht daraus einen Takt je Akkord oder die genannte Länge
  const GRIFF = { C: ['G2+C3+E3', '521'], G: ['G2+B2+D3', '531'], F: ['A2+C3+F3', '531'] };
  const akk = (t) => t.split(' ').map((x) => { const [n, d = 4] = x.split(':'); return n === '-' ? `-:${d}` : `${GRIFF[n][0]}:${d}/${GRIFF[n][1]}`; }).join('|'), sym = (t) => t.split(' ').map((x) => (x.includes(':') ? x : x + ':4')).join(' ');
  const mitAkkorden = (r, t, o) => ({ r, l: akk(t), ch: sym(t), griffe: true, ...o });
  // Einzelne Töne links in fester Lage: C mit dem kleinen Finger, F mit dem Zeigefinger, G mit dem Daumen
  const tief = (t) => t.split(' ').map((x) => { const [n, d = 4] = x.split(':'); return `${n}3:${d}/${{ C: 5, F: 2, G: 1 }[n]}`; }).join('|');
  const SAINTS = P.SONGS.find((x) => x.id === 'saints').r, SCHLUSS = '- E4 E D|C:3 C|E:2 G G|F:4|-:2 E F|G:2 E:2|C:2 D:2|C:4', SAINTS_CH = 'C C C C C C G G C C F F C C:2 G:2 C';
  // hand: 'l' oder 'b' (sonst rechts). noten: ab dem zweiten Schritt nur nach Noten. solo: In dieser Lücke erklingt die eigene Erfindung (kid.solo)
  // typ „weg“: zwei Noten lesen und spielen. anker: diese Tasten leuchten beim Entdecken als Wegweiser. je: Tonvorrat je Runde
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
      neu: 'Dein Abschlusssong mit Band! In der Mitte spielt die Band kurz allein. Zähl mit und steig dann wieder ein.', kann: '„Michael, Row the Boat“ mit Band spielen' },
    { id: 'w-bogen', welt: 2, art: 'aufgabe', t: 'Über den Bogen', s: 'Rechts hinauf bis zum G und wieder hinunter', st: '🌈', song: { r: 'C4 E F|G:4|G:2 C E|F G:3|G E C E|D:4|E E D C|C:2 E:2|G G F:2|F E F G|C:2 D:2|E D C:2', bpm: 90, pick: 3 },
      neu: 'Der neue Song klettert wie ein Regenbogen: vom C hinauf zum G und wieder hinunter. Heute übt die rechte Hand allein.', kann: 'die Melodie von „When the Saints“ spielen' },
    { id: 'w-farben', welt: 2, art: 'aufgabe', hand: 'l', t: 'Drei tiefe Farben', s: 'Links: C, F und G', st: '🎨', song: { l: tief('C F C G C:2 F:2 C G G:2 C:2 C:2 C:2 F:2 F:2 C G C'), bpm: 80 },
      neu: 'Jetzt ist deine linke Hand dran. Leg sie auf die tiefen Tasten: der kleine Finger aufs C, der Daumen aufs G. Das F liegt dazwischen.', kann: 'links C, F und G ohne Hinschauen finden' },
    { id: 'w-beide', welt: 2, art: 'aufgabe', hand: 'b', grenze: 70, t: 'Beide Hände', s: 'Links bleibt liegen, rechts läuft weiter', st: '🙌', song: { r: 'C4 E F G|G E C:2|D:2 E D|C E F G|F:4|E F G E|C:2 D:2|C:4', l: tief('C C G C F C G C'), bpm: 75 },
      neu: 'Beide Hände zusammen! Links drückst du einen Ton und lässt ihn liegen. Rechts läuft die Melodie weiter.', kann: 'mit beiden Händen zusammen spielen' },
    { id: 'w-saints', welt: 2, art: 'lied', hand: 'b', grenze: 70, t: 'When the Saints', s: 'Mit beiden Händen', st: '🎺', song: { r: SAINTS, l: '-:3|' + tief('C C C C C C G G C C F F C G C'), bpm: 90, pick: 3 },
      neu: 'Das ist dein Abschlusssong! Links kommen nur die drei tiefen Farben vor, rechts der Regenbogen. Beides kannst du schon.', kann: '„When the Saints“ mit beiden Händen spielen' },
    { id: 'w-tor', welt: 3, art: 'aufgabe', hand: 'l', grenze: 70, t: 'Das Schlosstor', s: 'Erst zwei Tasten, dann der ganze C-Akkord', st: '🚪', song: { l: 'G2:2/5 C3+E3:2/21|G2:2/5 C3+E3:2/21|G2+C3+E3:4/521|C3+E3:2/21 G2+C3+E3:2/521|G2+C3+E3:4/521|G2:2/5 G2+C3+E3:2/521|G2+C3+E3:2/521 G2+C3+E3:2/521|G2+C3+E3:4/521', ch: 'C:32', bpm: 70, griffe: true },
      neu: 'Das Schlosstor geht mit einem Akkord auf. Erst kommt der kleine Finger allein, dann zwei Tasten, dann alle drei auf einmal.', kann: 'den C-Akkord links greifen' },
    { id: 'w-tuerme', welt: 3, art: 'aufgabe', hand: 'l', grenze: 70, t: 'Zwei Türme', s: 'C und G im Wechsel', st: '🏰', song: { l: `${akk('C C')}|B2+D3:4/31|${akk('G C G C C G G C')}`, ch: 'C:8 G:8 C:4 G:4 C:8 G:8 C:4', bpm: 70, griffe: true },
      neu: 'Das Schloss hat zwei Türme: den C-Akkord und den G-Akkord. Der kleine Finger bleibt auf seiner Taste liegen, nur die anderen wandern.', kann: 'zwischen C und G wechseln' },
    { id: 'w-wache', welt: 3, art: 'aufgabe', hand: 'b', grenze: 70, t: 'Die Schlosswache', s: 'Links liegt der Akkord, rechts spaziert die Melodie', st: '💂', song: mitAkkorden('E4 D C:2|E E E:2|D:2 D:2|D E D:2|E G G:2|G E D C|D D E D|C:4', 'C C G G C C G C', { bpm: 70 }),
      neu: 'Links hältst du den Akkord fest wie eine Schlosswache. Rechts spaziert die Melodie darüber.', kann: 'eine Melodie mit Akkorden begleiten' },
    { id: 'w-mary', welt: 3, art: 'lied', hand: 'b', grenze: 70, t: 'Mary hat ein kleines Lamm', s: 'Links Akkorde, rechts die Melodie', st: '🐑', song: mitAkkorden(P.SONGS.find((x) => x.id === 'lamm').r, 'C C G C C C G C', { bpm: 75 }),
      neu: 'Dein Abschlusssong im Schloss! Du brauchst nur die zwei Türme C und G. Jeder Akkord bleibt einen ganzen Takt liegen.', kann: 'ein ganzes Lied mit Akkorden spielen' },
    { id: 'w-leucht', welt: 4, art: 'aufgabe', typ: 'noten', grenze: 70, t: 'Leuchtsterne', s: 'Von C und G aus findest du jede Note', st: '⭐', N: 10, anker: [60, 67], je: [[60, 67], [60, 67], [60, 62], [67, 65], [60, 62, 64], [67, 65, 64], [60, 62, 64, 65, 67]],
      neu: 'Zwei Noten sind deine Leuchtsterne: das C ganz unten und das G in der Mitte. Von dort zählst du zu den anderen.', kann: 'die Noten von C bis G lesen' },
    { id: 'w-sprung', welt: 4, art: 'aufgabe', typ: 'weg', grenze: 70, t: 'Schritt oder Sprung?', s: 'Lies zwei Noten und spiel sie nacheinander', st: '🐾', folgen: [[60, 62], [64, 67], [65, 62], [67, 64], [62, 65], [62, 60], [60, 64], [64, 62], [67, 65], [64, 65]],
      neu: 'Schau, wie weit zwei Noten auseinanderliegen. Direkt daneben ist ein Schritt. Bleibt eine Taste frei, ist es ein Sprung.', kann: 'Schritte und Sprünge lesen' },
    { id: 'w-leiter', welt: 4, art: 'aufgabe', grenze: 70, t: 'Himmelsleiter', s: 'Acht Töne hinauf, der Daumen klettert unten durch', st: '🪜', song: { r: 'E4/3 F/1 E/3 F/1|C4/1 D/2 E/3 F/1|G:4/2|G/2 F/1 E/3 D/2|C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5|C5:2/5 B4/4 A/3|G/2 F/1 E/3 D/2|C:4/1', bpm: 75 },
      neu: 'Die Himmelsleiter hat acht Sprossen. Nach dem E schlüpft der Daumen unter der Hand durch und landet auf dem F.', kann: 'die C-Dur-Tonleiter spielen' },
    { id: 'w-sternenlied', welt: 4, art: 'lied', noten: true, grenze: 70, t: 'Das Sternenlied', s: 'Nur nach Noten, am Ende die Himmelsleiter', st: '🌠', song: { r: 'E4 G E:2|D F D:2|C D E F|G:4|G E G E|F D F D|E D C E|D:4|E G E:2|D F D:2|C D E F|G/2 A/3 B/4 C5/5|C5:4/5', bpm: 80 },
      neu: 'Dieses Lied kennst du noch nicht, und genau das ist das Besondere! Du liest es Note für Note. Am Ende steigt die Himmelsleiter hinauf.', kann: 'ein unbekanntes Lied nach Noten spielen' },
    { id: 'w-dritter', welt: 5, art: 'aufgabe', hand: 'l', grenze: 70, t: 'Der dritte Akkord', s: 'Links kommt F zu C und G dazu', st: '🎪', song: { l: `${akk('C')}|A2+C3:4/53|${akk('F F C F C G C F F C')}`, ch: 'C:4 F:12 C:4 F:4 C:4 G:4 C:4 F:8 C:4', bpm: 70, griffe: true },
      neu: 'Für dein Konzert brauchst du noch einen dritten Akkord: das F. Der Finger auf dem C bleibt liegen, die anderen beiden rücken nach rechts.', kann: 'C, F und G links greifen' },
    { id: 'w-solo', welt: 5, art: 'aufgabe', typ: 'erfinden', t: 'Dein Zwischenspiel', s: 'Vier Takte, die nur dir gehören', st: '✨',
      neu: 'Jetzt erfindest du selbst etwas! Die Band spielt vier Takte, und du spielst rechts dazu, was dir gefällt. Dein Stück kommt später in dein Konzert.', kann: 'eigene Musik mit einer Band erfinden' },
    { id: 'w-wechsel', welt: 5, art: 'aufgabe', takt: true, hand: 'b', grenze: 60, t: 'Der schnelle Wechsel', s: 'Zwei Akkorde in einem Takt, mit der Band', st: '⚡', song: mitAkkorden('E4 F|G:2 E:2|C:2 D:2|C:3 C|G:2 E:2|C:2 D:2|C:4|- C E F|G:2 E:2|C:2 D:2|C:4', '-:2 C C:2 G:2 C C C:2 G:2 C C C C:2 G:2 C', { bpm: 85, pick: 2, band: 'pop' }),
      neu: 'Fast am Ende vom Song wechselt der Akkord einmal schnell: C und G in einem Takt. Genau diese Stelle üben wir jetzt mit der Band.', kann: 'Akkorde schnell wechseln' },
    { id: 'w-konzert', welt: 5, art: 'lied', takt: true, hand: 'b', grenze: 60, solo: 63, t: 'Dein Konzert', s: 'When the Saints mit Akkorden, Band und deinem Zwischenspiel', st: '🎤', song: mitAkkorden(SAINTS + '|-:4|-:4|-:4|-:4|' + SCHLUSS, `-:3 ${SAINTS_CH} - - - - G C C F F C C:2 G:2 C`, { ch: `-:3 ${sym(SAINTS_CH)} C:8 G:4 C:4 ${sym('G C C F F C C:2 G:2 C')}`, bpm: 90, pick: 3, band: 'pop', parts: [{ n: 'Strophe', e: 1, b: 0, end: 63 }, { n: 'Dein Zwischenspiel', e: 2, b: 63, end: 79 }, { n: 'Finale', e: 2, b: 79, end: 111 }] }),
      neu: 'Bühne frei! Du spielst mit beiden Händen, die Band ist dabei. In der Mitte hört das Publikum dein eigenes Zwischenspiel.', kann: 'ein eigenes Konzert geben' }
  ].map((x) => ({ wolke: true, ...x, song: x.song && { l: '', ...x.song } }));
})();
