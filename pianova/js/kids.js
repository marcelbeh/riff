// Kids-Modus fürs Keyboard: Schatzkarte, Lieder mit Sternen, zwei Spiele, Sticker und Tipps für Eltern.
// Sterne gibt es nur für Töne, die am echten Keyboard erkannt wurden (Mikrofon oder USB).
(() => {
  // Jeder Ton hat eine Farbe und ein Tier, passend zu den Aufklebern auf dem Keyboard. Schwarze Tasten bleiben grau.
  const COL = ['#E0574F', 0, '#E8925A', 0, '#E3BE5C', '#79B562', 0, '#4FB0BC', 0, '#8B74E8', 0, '#D46BB0'];
  const TIER = [['Chamäleon', '🦎'], 0, ['Dachs', '🦡'], 0, ['Elefant', '🐘'], ['Fuchs', '🦊'], 0, ['Giraffe', '🦒'], 0, ['Affe', '🐵'], 0, ['Hase', '🐰']];
  const pc = (m) => ((m % 12) + 12) % 12;
  P.KC = (m) => COL[pc(m)] || '#9CA3AF';
  P.TIER = (m) => TIER[pc(m)] || ['', ''];
  // Der Ton heißt beim Sprechen immer B, das H ist nur das Zeichen auf dem Aufkleber. Der Hase verbindet beides.
  // „B wie Hase“ passt nicht, deshalb „B mit dem Hasen“. Erklärt wird das H einmal (kid.hb), danach nur noch als Hilfe (hinweis_b in pico-texte.js)
  const HB = 'Auf deinem Aufkleber steht ein H. Such den Hasen!', HB_LIED = 'Hier kommt das B vor.';
  P.tierSatz = (s) => s.replace(/B wie Hase/g, 'B mit dem Hasen');
  // tiere = false: nur der Buchstabe. Das B behält den Hasen, er erklärt das H auf dem Aufkleber
  P.kidKeys = (kb, names = true, tiere = true) => { for (const m in kb.keys) { if (!P.isWhite(+m)) continue; const b = kb.keys[m]; b.style.setProperty('--kc', P.KC(+m)); b.lastChild.innerHTML = names ? `<b>${P.tastenName(+m)}</b>${tiere || P.istB(+m) ? `<em>${P.TIER(+m)[1]}</em>` : ''}` : ''; } };

  // Vorlesen: P.sag und P.still in stimme.js (Picos Aufnahmen, sonst die Stimme des Geräts)

  const von = (id, o) => { const s = P.SONGS.find((x) => x.id === id) || {}; return { r: s.r, l: s.l, bpm: s.bpm, beats: s.beats, pick: s.pick, ...o }; };
  // Die Stationen der Schatzkarte, alles gemeinfrei oder für PLAY 01 geschrieben
  // Jede Welt der Weltkarte ist eine Einheit: 2–3 Aufgaben (art: 'aufgabe') und ein Abschlusslied (art: 'lied'),
  // das auf dem Gelernten aufbaut. Eine Station geht mit einem Stern auf der vorigen auf.
  // Aufgaben mit typ sind Spiele (finden, echo), alle anderen sind kurze Stücke.
  // Freie Lieder (frei) gehören zu keiner Einheit; sie gehen mit der Welt ab auf. Lieder mit fest gehören zu einem Special
  // und sind nur in dessen Zeit zu sehen, dann aber sofort offen. Melodien: gemeinfreie Volkslieder.
  // dazu: kam mit dem Lehrplan vom Dezember 2026 neu in den Weg. Wer schon weiter ist, muss sie nicht nachholen (kür in kidsInit).
  // vor: frühere Station davor. Hat sie einen Stern, bleibt die Station offen. wie: Diese Station hat den Inhalt schon gezeigt, ihr Stern zählt mit.
  // extra: gehört nicht mehr zum Weg, steht unter „Spiele“. Sterne und Sticker bleiben. teile: Übungsstücke eines Liedes
  const GROSS = [
    { id: 'zwei-drei', dazu: true, wie: 'schwarz-lauf', t: 'Zwei und drei schwarze Tasten', s: 'Sie zeigen dir, wo C und F wohnen', st: '🧭', welt: 0, art: 'aufgabe', typ: 'gruppe', pool: ['zwei', 'drei', 'c', 'f'], N: 8 },
    { id: 'finde-cde', frei: true, extra: true, ab: 0, t: 'Finde C, D und E', s: 'Pico sagt einen Ton, du findest ihn', st: '🔎', welt: 0, art: 'aufgabe', typ: 'finden', pool: [60, 62, 64], N: 8 },
    { id: 'finde-fuenf', vor: 'finde-cde', t: 'Die fünf Freunde', s: 'Finde C, D, E, F und G', st: '🖐️', welt: 0, art: 'aufgabe', typ: 'finden', pool: [60, 62, 64, 65, 67], N: 10 },
    { id: 'treppe', welt: 0, art: 'aufgabe', t: 'Die Treppe', s: 'Fünf Tasten rauf und runter', st: '🪜', song: { r: 'C4 D E F|G:4|G F E D|C:4|C D E F|G:4|G F E D|C:4', bpm: 75 } },
    { id: 'haenschen1', welt: 0, art: 'lied', t: 'Hänschen klein', s: 'Dein erstes Lied mit allen fünf Tönen', st: '🎒', song: von('haenschen', { l: '' }) },
    { id: 'takt1', welt: 1, art: 'aufgabe', takt: true, t: 'Der Viertel-Marsch', s: 'Gleichmäßig wie Schritte', st: '🥁', song: { r: 'C4 C4 C4 C4|C4 C4 C4 C4|G4 G4 G4 G4|C4:4', bpm: 80 } },
    { id: 'takt2', welt: 1, art: 'aufgabe', takt: true, t: 'Lange und kurze Töne', s: 'Halten und weiter', st: '🐢', song: { r: 'C4:2 C4:2|E4 E4 E4:2|G4:2 G4:2|E4 E4 C4:2|C4:2 E4:2|G4 G4 G4:2|E4 D4 E4 D4|C4:4', bpm: 80 } },
    { id: 'takt3', welt: 1, art: 'aufgabe', takt: true, t: 'Hüpf-Achtel', s: 'Zwei schnelle Töne auf einen Schlag', st: '🦘', song: { r: 'C4 C4:.5 C4:.5 C4 C4|E4 E4:.5 E4:.5 E4:2|G4 G4:.5 G4:.5 G4 G4|C4:.5 C4:.5 C4:.5 C4:.5 C4:2', bpm: 75 } },
    { id: 'jakob', welt: 1, art: 'lied', takt: true, t: 'Bruder Jakob', s: 'Viertel, Halbe und Achtel im Takt', st: '🔔', song: von('jakob', { l: '' }) },
    { id: 'melodie-echo', t: 'Melodie-Echo', s: 'Hör eine kleine Melodie und spiel sie nach', st: '🦜', welt: 2, art: 'aufgabe', typ: 'echo', pool: [60, 62, 64, 65, 67], N: 6 },
    { id: 'frosch', welt: 2, art: 'aufgabe', t: 'Froschhüpfer', s: 'Melodien mit Sprüngen', st: '🐸', song: { r: 'C4 E G:2|G E C:2|C E G E|C:4|E G E G|C:4', bpm: 75 } },
    { id: 'neues-a', t: 'Das A kommt dazu', s: 'Ein Ton über dem G', st: '🐵', welt: 2, art: 'aufgabe', song: { r: 'C4 D4 E4 F4|G4 A4 G4:2|A4 A4 G4:2|F4 E4 D4 C4|G4 A4 G4 A4|G4:4', bpm: 80 } },
    { id: 'antwort', dazu: true, t: 'Frage und Antwort', s: 'Pico spielt eine Frage, du erfindest die Antwort', st: '💬', welt: 2, art: 'aufgabe', typ: 'frage', N: 4 },
    { id: 'entchen', vor: 'neues-a', welt: 2, art: 'lied', t: 'Alle meine Entchen', s: 'Eine Melodie mit allen Tönen bis A', st: '🦆', song: { r: 'C4 D E F|G:2 G:2|A A A A|G:4|A A A A|G:4|F F F F|E:2 E:2|D D D D|C:4', bpm: 90 } },
    { id: 'links', t: 'Die linke Hand', s: 'Tiefe Töne: C und G', st: '🫲', welt: 3, art: 'aufgabe', hand: 'l', song: { l: 'C3:2 G3:2|C3:2 G3:2|C3 C3 G3 G3|C3:4', bpm: 70 } },
    { id: 'akkord1', welt: 3, art: 'aufgabe', t: 'Der C-Akkord', s: 'Erst zwei Tasten, dann drei auf einmal', st: '🏰', hand: 'l', song: { l: 'G2/5 C3/2 E3:2/1|C3+E3:4/21|C3+E3:4/21|G2+C3+E3:4/521|G2+C3+E3:4/521|G2+C3+E3:2/521 G2+C3+E3:2/521|G2+C3+E3:4/521', bpm: 70 } },
    { id: 'akkord2', welt: 3, art: 'aufgabe', t: 'C und G', s: 'Links zwei Akkorde im Wechsel', st: '🎡', hand: 'l', song: { l: 'G2+C3+E3:4/521|G2+B2+D3:4/531|G2+C3+E3:4/521|G2+B2+D3:2/531 G2+C3+E3:2/521', bpm: 65 } },
    { id: 'haenschen2', welt: 3, art: 'lied', t: 'Hänschen klein mit zwei Händen', s: 'Rechts die Melodie, links C und G', st: '🧸', hand: 'b', song: von('haenschen') },
    { id: 'hohe-toene', t: 'Die hohen Töne', s: 'Finde G, A, B und das hohe C', st: '🏔️', welt: 4, art: 'aufgabe', typ: 'finden', pool: [67, 69, 71, 72], N: 8 },
    { id: 'hb1', frei: true, extra: true, ab: 4, teil: 'geburtstag', t: 'Happy Birthday, Teil 1', s: 'Der Auftakt im Dreiertakt', st: '🎈', welt: 4, art: 'aufgabe', song: { r: 'G4:.75 G4:.25|A4 G4 C5|B4:2 G4:.75 G4:.25|A4 G4 D5|C5:2', bpm: 90, beats: 3, pick: 1 } },
    { id: 'hb2', frei: true, extra: true, ab: 4, teil: 'geburtstag', t: 'Happy Birthday, Teil 2', s: 'Der große Sprung nach oben', st: '🎁', welt: 4, art: 'aufgabe', song: { r: 'G4:.75 G4:.25|G5 E5 C5|B4 A4 F5:.75 F5:.25|E5 C5 D5|C5:2', bpm: 90, beats: 3, pick: 1 } },
    { id: 'noten-cde', dazu: true, wie: 'noten-detektiv', t: 'Die ersten drei Noten', s: 'So sehen C, D und E als Noten aus', st: '🎼', welt: 4, art: 'aufgabe', typ: 'noten', pool: [60, 62, 64], N: 6 },
    { id: 'noten-detektiv', vor: 'hb2', t: 'Noten-Detektiv', s: 'Lies die Noten von C bis G', st: '🕵️', welt: 4, art: 'aufgabe', typ: 'noten', pool: [60, 62, 64, 65, 67], N: 8 },
    { id: 'geburtstag', teile: ['hb1', 'hb2'], welt: 4, art: 'lied', t: 'Happy Birthday', s: 'Der ganze Song zum Vorspielen', st: '🎂', song: { r: 'G4:.75 G4:.25|A4 G4 C5|B4:2 G4:.75 G4:.25|A4 G4 D5|C5:2 G4:.75 G4:.25|G5 E5 C5|B4 A4 F5:.75 F5:.25|E5 C5 D5|C5:3', bpm: 90, beats: 3, pick: 1 } },
    // Welt 6 (ab v126): die schwarzen Tasten. Hängt hinten an, damit kein bisheriger Stand sich ändert
    { id: 'schwarz-finden', t: 'Fis und Ais', s: 'Die schwarzen Nachbarn von G und A', st: '🖤', welt: 5, art: 'aufgabe', typ: 'finden', pool: [66, 67, 69, 70], N: 8 },
    { id: 'schwarz-lauf', t: 'Drei schwarze Stufen', s: 'Nur schwarze Tasten, die Dreiergruppe', st: '🪨', welt: 5, art: 'aufgabe', song: { r: 'F#4 G#4 A#4:2|A#4 G#4 F#4:2|F#4 G#4 A#4 G#4|F#4:4', bpm: 75 } },
    { id: 'schwarz-echo', frei: true, extra: true, ab: 5, t: 'Schwarzes Echo', s: 'Hör zu und spiel es auf den schwarzen Tasten nach', st: '🌑', welt: 5, art: 'aufgabe', typ: 'echo', pool: [66, 68, 70, 73], N: 6 },
    { id: 'schwarz-lied', t: 'Das Lied der schwarzen Inseln', s: 'Ein ganzes Lied nur auf schwarzen Tasten', st: '🏝️', welt: 5, art: 'lied', song: { r: 'C#5 A#4 G#4 A#4|C#5:2 C#5:2|D#5 C#5 A#4 C#5|G#4:4|F#4 G#4 A#4 C#5|D#5:2 C#5:2|A#4 G#4 F#4 G#4|F#4:4', bpm: 80 } },
    // Welt 7 (ab v130): die Band-Bühne. Im Takt mit der Begleitband, ebenfalls hinten angehängt
    { id: 'band-bass', t: 'Der Band-Bass', s: 'Links C und G, die Band spielt mit', st: '🎸', welt: 6, art: 'aufgabe', takt: true, hand: 'l', song: { l: 'C3:4|C3:4|G2:4|G2:4|C3:4|C3:4|G2:4|C3:4', ch: 'C:8 G:8 C:8 G:4 C:4', bpm: 80, band: 'pop' } },
    { id: 'band-melodie', t: 'Melodie mit Band', s: 'Alle meine Entchen mit Schlagzeug und Bass', st: '🎤', welt: 6, art: 'aufgabe', takt: true, song: { r: 'C4 D E F|G:2 G:2|A A A A|G:4|A A A A|G:4|F F F F|E:2 E:2|D D D D|C:4', ch: 'C:8 F:4 C:4 F:4 C:4 F:4 C:4 G:4 C:4', bpm: 90, band: 'pop' } },
    { id: 'band-auftritt', t: 'Dein Auftritt', s: 'Ode an die Freude mit zwei Händen und Band', st: '🌟', welt: 6, art: 'lied', takt: true, hand: 'b', song: { ...von('ode'), ch: (P.SONGS.find((x) => x.id === 'ode') || {}).ch, band: 'pop' } },
    // Freie Lieder zum Spielen
    { id: 'daumen', frei: true, ab: 0, t: 'Daumen sagt Hallo', s: 'Zwei Tasten: C und D', st: '👍', song: { r: 'C4 C C C|D D D D|C D C D|C:4', bpm: 70 } },
    { id: 'lamm', frei: true, ab: 2, t: 'Mary hat ein kleines Lamm', s: 'Drei Tasten reichen fast', st: '🐑', song: von('lamm') },
    { id: 'mauer', frei: true, ab: 2, t: 'Auf der Mauer, auf der Lauer', s: 'Von C bis A, mit flinken Achteln', st: '🐞', song: { r: 'C4:.5 C4:.5 C4:.5 D4:.5|E4:.5 E4:.5 E4:.5 E4:.5|D4:.5 C4:.5 D4:.5 E4:.5|C4 C4|E4:.5 E4:.5 E4:.5 F4:.5|G4:.5 G4:.5 G4:.5 G4:.5|F4:.5 E4:.5 F4:.5 G4:.5|E4 E4|G4:.5 G4:.5 G4:.5 G4:.5|A4:.5 A4:.5 A4|F4:.5 F4:.5 F4:.5 A4:.5|G4:.5 G4:.5 G4|C4:.5 C4:.5 C4:.5 D4:.5|E4:.5 E4:.5 E4:.5 E4:.5|D4:.5 C4:.5 D4:.5 E4:.5|C4 C4', bpm: 90, beats: 2 } },
    { id: 'sternlein', frei: true, ab: 2, t: 'Weißt du, wie viel Sternlein stehen', s: 'Ein Lied für den Abend', st: '🌟', song: { r: 'C4:.5 D4:.5|E4 E4 F4:.5 D4:.5|A4:.5 G4:.5 G4 E4:.5 G4:.5|G4:.5 F4:.5 F4 G4:.5 F4:.5|E4:2 C4:.5 D4:.5|E4 E4 F4:.5 D4:.5|A4:.5 G4:.5 G4 E4:.5 G4:.5|G4:.5 F4:.5 F4 G4:.5 F4:.5|E4:2 G4:.5 E4:.5|E4:.5 D4:.5 D4 A4:.5 F4:.5|F4:.5 E4:.5 E4 G4:.5 E4:.5|E4:.5 D4:.5 D4 A4:.5 F4:.5|F4:.5 E4:.5 E4 C4:.5 D4:.5|E4 E4 F4:.5 D4:.5|A4 G4 E4:.5 G4:.5|G4:.5 F4:.5 F4 G4:.5 F4:.5|E4:2', bpm: 90, beats: 3, pick: 1 } },
    { id: 'morgen', frei: true, fest: 'weihnachten', t: 'Morgen kommt der Weihnachtsmann', s: 'Mit dem A ganz oben', st: '🎅', song: von('morgen', { l: '' }) },
    { id: 'ode1', frei: true, ab: 2, t: 'Ode an die Freude', s: 'Ein Lied von Beethoven', st: '🎻', song: von('ode1') },
    { id: 'ode2', frei: true, ab: 3, t: 'Ode an die Freude mit zwei Händen', s: 'Die große Prüfung', st: '🏆', hand: 'b', song: von('ode') },
    { id: 'gloeckchen', frei: true, fest: 'weihnachten', t: 'Kling, Glöckchen, klingelingeling', s: 'Mit einer schwarzen Taste, dem Fis', st: '🛎️', song: { r: 'G4 E4:.5 C4:.5|G4:.25 A4:.25 G4:.25 A4:.25 G4:.5 -:.5|F4 D4:.5 G4:.5|E4 -:1|D4:.5 D4:.5 E4:.5 C4:.5|E4 D4:.5 -:.5|F4:.5 F4:.5 G4:.5 D4:.5|F4 E4:.5 -:.5|D4:.5 D4:.5 E4:.5 F#4:.5|G4 D4|E4:.5 A4:.5 G4:.5 F#4:.5|A4 G4:.5 -:.5|G4 E4:.5 F4:.5|G4:.25 A4:.25 G4:.25 A4:.25 G4:.5 -:.5|F4 D4:.5 D4:.5|C4 -:1', bpm: 80, beats: 2 } },
    { id: 'tannenbaum', frei: true, fest: 'weihnachten', t: 'O Tannenbaum', s: 'Ein Weihnachtslied im Dreiertakt', st: '🎄', tr: -5, song: von('tannen', { l: '', flat: false }) },
    { id: 'schnee', frei: true, fest: 'weihnachten', t: 'Leise rieselt der Schnee', s: 'Etwas höher, die Hand wandert mit', st: '❄️', song: { r: 'E5:2 E5 D5 E5 D5|C5:6|C5:2 A4 C5 B4 A4|G4:6|D5 C5 D5 F5 E5 D5|C5:6|D5:1.5 A4:.5 A4 B4 A4 B4|C5:6', bpm: 150, beats: 6 } },
    { id: 'katze', frei: true, fest: 'winter', t: 'ABC, die Katze lief im Schnee', s: 'Fünf Tasten reichen', st: '🐈', song: { r: 'C4:2 E:2|G:3 G|G:1.5 F:.5 E D|C:4|E E F F|G:4|E E D D|C:4|C4:2 E:2|G:3 G|G:1.5 F:.5 E D|C:4', bpm: 110 } },
    { id: 'augustin', frei: true, fest: 'karneval', t: 'O du lieber Augustin', s: 'Ein Tanz im Dreiertakt', st: '🎭', song: { r: 'G4:1.5 A:.5 G:.5 F:.5|E C C|D G3 G|E4 C C|G:1.5 A:.5 G:.5 F:.5|E C C|D G3 G|C4:3|D4 G3 G|E4 C C|D G3 G|E4 C C|G:1.5 A:.5 G:.5 F:.5|E C C|D G3 G|C4:3', bpm: 100, beats: 3 } },
    { id: 'voegel', frei: true, fest: 'fruehling', t: 'Alle Vögel sind schon da', s: 'Mit dem hohen C', st: '🐦', song: { r: 'C4:1.5 E:.5 G C5|A4 C5:.5 A4:.5 G:2|F:1.5 G:.5 E C|D:2 C:2|G G F F|E G:.5 E:.5 D:2|G G F F|E G:.5 E:.5 D:2|C4:1.5 E:.5 G C5|A4 C5:.5 A4:.5 G:2|F:1.5 G:.5 E C|D:2 C:2', bpm: 90 } },
    { id: 'haeschen', frei: true, fest: 'ostern', t: 'Häschen in der Grube', s: 'Zum Mithüpfen', st: '🐰', song: { r: 'C4 D E F|G:2 G:2|A:2 C5 A4|G:4|G F F F|F E E:2|E D D D|D C C:2|C E G:2|G E C:2', bpm: 110 } },
    { id: 'sommer', frei: true, fest: 'sommer', t: 'Im Sommer, im Sommer', s: 'Von C bis A', st: '☀️', song: { r: 'C4|F:2 F G|A:2 A A|G F G A|F:3 C|F:2 F G|A:2 A A|G F G A|F:3 G|G:2 E G|G:2 A G|F:2 D D|E:3 C4|F:2 F G|A:2 A A|G F G A|F:3', bpm: 120, pick: 1 } },
    { id: 'waelder', frei: true, fest: 'herbst', t: 'Bunt sind schon die Wälder', s: 'Etwas höher, mit einem Fis', st: '🍂', song: { r: 'C5:2 C C B4 C5|D:3 C:3|E:2 E E D E|F:3 E:3|D:2 D D E F#4|G4:6|E5:2 D C:2 B4|B:3 A:3|F5:2 E D E C|C:3 B4:3|C5 E G G4 A B|C5:6', bpm: 130, beats: 6 } },
    { id: 'laterne', frei: true, fest: 'martin', t: 'Laterne, Laterne', s: 'Nur vier verschiedene Töne', st: '🏮', song: { r: 'A4|G:2 E A|G:2 E:2|G G A A|G:2 E C:.5 E:.5|G G E C:.5 E:.5|G G E C:.5 E:.5|G G:.5 G:.5 A:.5 A:.5 A|G G E', bpm: 110, pick: 1 } }
  ];
  // Der kleine Weg (Profil 4): kurze, einfache Lieder, dazwischen kleine Suchspiele. Kein Takt, eine Hand, höchstens sechs Töne (C bis A).
  // wie: Wer die lange Fassung auf dem großen Weg geschafft hat, hat auch die kurze geschafft. Umgekehrt nicht.
  // Melodien: Volks- und Kinderlieder, „Summ“, „Kuckuck“ und „Ringel“ mit Notenblättern abgeglichen. neu und kann stehen direkt dabei.
  const aus = (id, o) => { const { frei, ab, takt, ...x } = GROSS.find((y) => y.id === id); return { ...x, ...o }; };
  const KLEIN = [
    { id: 'k-hoch-tief', dazu: true, welt: 0, typ: 'lage', t: 'Hoch oder tief?', s: 'Brummt der Wal oder piepst die Maus?', st: '🐳', N: 6, neu: 'Links brummt es tief wie ein Wal. Rechts piepst es hoch wie eine Maus. Hör gut hin!', kann: 'hohe und tiefe Töne hören' },
    { id: 'k-zwei-drei', dazu: true, wie: 'zwei-drei', welt: 0, typ: 'gruppe', t: 'Zwei und drei', s: 'Finde die schwarzen Inseln', st: '🧭', pool: ['zwei', 'drei'], N: 6, neu: 'Die schwarzen Tasten stehen zusammen wie kleine Inseln. Mal sind es zwei, mal sind es drei.', kann: 'zwei und drei schwarze Tasten finden' },
    { id: 'k-broetchen-s', dazu: true, welt: 0, art: 'lied', t: 'Heiße Brötchen auf Schwarz', s: 'Ein Lied auf der Dreier-Insel', st: '🥖', song: { r: 'A#4 G#4 F#4:2|A#4 G#4 F#4:2|F#4:.5 F#4:.5 F#4:.5 F#4:.5 G#4:.5 G#4:.5 G#4:.5 G#4:.5|A#4 G#4 F#4:2', bpm: 80 }, neu: 'Dein erstes Lied! Du brauchst nur die drei schwarzen Tasten. Es geht von rechts nach links.', kann: 'ein Lied auf drei schwarzen Tasten spielen' },
    { id: 'k-finde-cd', welt: 0, typ: 'finden', t: 'Finde C und D', s: 'Such das Chamäleon und den Dachs', st: '🦎', pool: [60, 62], N: 5, neu: 'Das C mit dem Chamäleon wohnt links neben den zwei schwarzen Tasten. Der Dachs auf dem D sitzt genau dazwischen.', kann: 'C und D finden' },
    aus('daumen', { welt: 0, art: 'lied', neu: 'Ein Lied auf den weißen Tasten! Es braucht nur C und D.', kann: '„Daumen sagt Hallo“ spielen' }),
    { id: 'k-finde-cde', wie: 'finde-cde', welt: 1, typ: 'finden', t: 'Der Elefant kommt dazu', s: 'Finde C, D und E', st: '🐘', pool: [60, 62, 64], N: 5, neu: 'Neu ist das E mit dem Elefanten. Es wohnt rechts neben dem D.', kann: 'C, D und E finden' },
    { id: 'k-broetchen', welt: 1, art: 'lied', t: 'Heiße Brötchen', s: 'Ein Lied mit drei Tasten', st: '🥐', song: { r: 'E4 D C:2|E D C:2|C:.5 C:.5 C:.5 C:.5 D:.5 D:.5 D:.5 D:.5|E D C:2', bpm: 80 }, neu: 'Heiße Brötchen, jetzt auf den weißen Tasten! Das Lied geht die Treppe runter: Elefant, Dachs, Chamäleon.', kann: '„Heiße Brötchen“ spielen' },
    { id: 'k-finde-fuenf', wie: 'finde-fuenf', welt: 1, typ: 'finden', t: 'Fuchs und Giraffe', s: 'Finde C, D, E, F und G', st: '🦊', pool: [60, 62, 64, 65, 67], N: 5, neu: 'Jetzt kommen der Fuchs auf dem F und die Giraffe auf dem G dazu.', kann: 'fünf Tasten finden' },
    aus('lamm', { welt: 1, art: 'lied', s: 'Das Lämmchen kommt immer mit', neu: 'Ein Lied vom kleinen Lämmchen. Hör es dir an und sing mit!', kann: '„Mary hat ein kleines Lamm“ spielen' }),
    { id: 'k-summ', welt: 1, art: 'lied', t: 'Summ, summ, summ', s: 'Das Lied vom Bienchen', st: '🐝', song: { r: 'G4:2 F:2|E:4|D E F D|C:4|E F G E|D E F D|E F G E|D E F D|G:2 F:2|E:4|D E F D|C:4', bpm: 110 }, neu: 'Das Bienchen summt herum. Es fängt oben bei der Giraffe an.', kann: '„Summ, summ, summ“ spielen' },
    { id: 'k-haenschen', wie: 'haenschen1', welt: 2, art: 'lied', t: 'Hänschen klein', s: 'Hänschen geht in die weite Welt', st: '🎒', song: { r: 'G4 E E:2|F D D:2|C D E F|G G G:2|G E E:2|F D D:2|C E G G|C:4', bpm: 80 }, neu: 'Hänschen klein! Alle fünf Tasten dafür kennst du schon.', kann: '„Hänschen klein“ spielen' },
    { id: 'k-kuckuck', welt: 2, art: 'lied', t: 'Kuckuck, Kuckuck', s: 'Wer ruft da aus dem Wald?', st: '🐦', song: { r: 'G4 E:2|G E:2|D C D|C:3|D D E|F:2 D|E E F|G:2 E|G:2 E|G:2 E|F E D|C:3', bpm: 110, beats: 3 }, neu: 'Hör mal, der Kuckuck ruft! Erst die Giraffe, dann der Elefant.', kann: '„Kuckuck, Kuckuck“ spielen' },
    { id: 'k-finde-a', welt: 2, typ: 'finden', t: 'Der Affe kommt dazu', s: 'Finde E, G und A', st: '🐵', pool: [64, 67, 69], N: 5, neu: 'Neu ist das A mit dem Affen. Es wohnt rechts neben der Giraffe.', kann: 'das A finden' },
    { id: 'k-ringel', welt: 2, art: 'lied', t: 'Ringel, Ringel, Reihe', s: 'Am Ende machen alle husch', st: '💃', song: { r: 'G4 G A A|G:2 E:2|G G A A|G:2 E:2|G G A A|G G E:2|G F E D|C C C:2', bpm: 110 }, neu: 'Ringel, Ringel, Reihe! Am Ende rutschst du die Treppe runter: husch, husch, husch.', kann: '„Ringel, Ringel, Reihe“ spielen' },
    aus('entchen', { s: 'Das große Lied zum Schluss', neu: 'Alle meine Entchen, mit allen sechs Tasten. Du kannst das!', kann: '„Alle meine Entchen“ spielen' }),
    ...GROSS.filter((x) => x.fest)
  ];
  const WOL = P.WOLKENWEG; // zweite Karte, wolken.js. Gehört nicht zum Weg der Inseln: Schatz, Haken und Zählung dort bleiben, wie sie sind
  const STE = P.STERNENWEG, STEW = STE.filter((x) => !x.zugabe); // dritte Karte, sterne.js. Zugaben zählen nicht zum Weg
  const ALLE = [...GROSS, ...WOL, ...STE, ...KLEIN.filter((x) => !GROSS.some((y) => y.id === x.id))], WIE = Object.fromEntries([...GROSS, ...KLEIN].filter((x) => x.wie).map((x) => [x.id, x.wie]));
  // Welcher Weg gilt: Profil 4 startet auf dem kleinen, alle anderen auf dem großen. Umschalten unter „Für Eltern“ (kid.weg)
  const klein = () => { const w = (window.WER.weg && window.WER.weg(P.wer)) || (P.s.kid || {}).weg; return w === 'klein' || w === 'gross' ? w === 'klein' : P.wer === 'leni'; };
  const aufWeg = (l) => l.filter((x) => !x.frei && !x.fest);
  let ST, WEG; const wegSetzen = () => { ST = klein() ? KLEIN : [...GROSS, ...WOL, ...STE]; WEG = aufWeg(klein() ? KLEIN : GROSS); document.documentElement.classList.toggle('kleinerweg', P.kids && klein()); }; wegSetzen();

  /* ---------- Specials: Jahreszeiten und Feste ---------- */
  const FESTE = {
    winter: { t: 'Winter-Special', st: '❄️', g: 'Bibber, draußen ist Winter! Spielen wir zusammen das Lied von der Katze im Schnee?' },
    karneval: { t: 'Karnevals-Special', st: '🎭', g: 'Es ist Karneval! Ich hab ein lustiges Tanzlied für dich.' },
    fruehling: { t: 'Frühlings-Special', st: '🌷', g: 'Hörst du die Vögel? Der Frühling hat ein Lied für dich.' },
    ostern: { t: 'Oster-Special', st: '🐣', g: 'Der Osterhase hat ein Lied versteckt. Hast du Lust, es zu spielen?' },
    sommer: { t: 'Sommer-Special', st: '☀️', g: 'Es ist Sommer! Ich hab ein Sommerlied für dich.' },
    herbst: { t: 'Herbst-Special', st: '🍂', g: 'Die Blätter werden bunt! Spielen wir das Herbstlied?' },
    martin: { t: 'Laternen-Special', st: '🏮', g: 'Jetzt ist Laternenzeit! Wollen wir das Laternenlied üben?' },
    weihnachten: { t: 'Weihnachts-Special', st: '🎄', g: 'Bald ist Weihnachten! Die Weihnachtslieder sind schon offen. Wollen wir eins üben?', da: 'Frohe Weihnachten! Wollen wir zusammen ein Weihnachtslied spielen?', nach: 'Die Weihnachtslieder sind noch da! Spielen wir eins zusammen?' }
  };
  // Ostersonntag nach der Osterformel (gregorianisch)
  const ostern = (j) => { const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, m = Math.floor((a + 11 * d + 22 * e) / 451), n = d + e - 7 * m + 114; return new Date(j, Math.floor(n / 31) - 1, n % 31 + 1); };
  // Welches Special gilt an diesem Tag? Feste gehen vor, sonst die Jahreszeit. bis: letzter Tag
  P.fest = (heute = new Date()) => {
    const j = heute.getFullYear(), d = new Date(j, heute.getMonth(), heute.getDate()), tag = (x, n) => new Date(x.getFullYear(), x.getMonth(), x.getDate() + n), o = ostern(j);
    const h4 = new Date(j, 11, 24), advent = tag(h4, -h4.getDay() - 21), dez = new Date(j, 11, 1); // erster Advent, spätestens am 1. Dezember
    const plan = [
      ['weihnachten', new Date(j, 0, 1), new Date(j, 0, 6)], ['weihnachten', advent < dez ? advent : dez, new Date(j + 1, 0, 6)],
      ['karneval', tag(o, -59), tag(o, -47)], // Donnerstag vor Weiberfastnacht bis Veilchendienstag
      ['ostern', tag(o, -14), tag(o, 7)], ['martin', new Date(j, 9, 25), new Date(j, 10, 12)],
      ['winter', new Date(j, 0, 7), new Date(j, 2, 0)], ['fruehling', new Date(j, 2, 1), new Date(j, 4, 31)], ['sommer', new Date(j, 5, 1), new Date(j, 7, 31)], ['herbst', new Date(j, 8, 1), new Date(j, 10, 30)]
    ];
    const i = plan.findIndex(([, a, b]) => d >= a && d <= b), [id, , ende] = plan[i];
    // Beginnt vor dem Ende etwas mit Vorrang, endet das Special am Tag davor
    const bis = plan.slice(0, i).reduce((b, [, a]) => (a > d && a <= b ? tag(a, -1) : b), ende), f = FESTE[id];
    const g = id !== 'weihnachten' || (d < h4 && heute.getMonth() > 0) ? f.g : d >= h4 && heute.getDate() <= 26 ? f.da : f.nach;
    return { id, t: f.t, st: f.st, g, bis };
  };
  P.festLieder = (id) => GROSS.filter((x) => x.fest === id);
  // Entdecken und Erfolg: je Station die eine neue Sache (neu) und was das Kind danach kann (kann)
  const NEU = {
    'zwei-drei': ['Die schwarzen Tasten sind dein Wegweiser. Links neben den zwei wohnt das C. Links neben den drei wohnt das F.', 'C und F ohne Aufkleber finden'],
    antwort: ['Pico spielt eine kleine Frage. Du erfindest die Antwort. Jede Antwort ist richtig!', 'eine eigene Melodie erfinden'],
    'noten-cde': ['Jetzt siehst du Noten! Das C sitzt ganz unten, mit einem kleinen Strich. Das D ist ein Stück höher. Das E ist noch ein Stück höher.', 'die Noten C, D und E lesen'],
    'schwarz-finden': ['Schwarze Tasten haben auch Namen. Fis wohnt rechts neben dem F, Ais rechts neben dem A.', 'Fis und Ais finden'],
    'schwarz-lauf': ['Drei schwarze Tasten nebeneinander: Fis, Gis und Ais. Die Hand liegt ganz oben auf der Tastatur.', 'auf schwarzen Tasten spielen'],
    'schwarz-echo': ['Pico spielt nur schwarze Tasten. Hör genau hin und spiel nach.', 'schwarze Töne nachspielen'],
    'schwarz-lied': ['Ein ganzes Lied ohne eine einzige weiße Taste. Es klingt trotzdem schön.', 'ein Lied auf schwarzen Tasten spielen'],
    'band-bass': ['Heute spielst du mit einer Band. Deine linke Hand ist der Bass: C und G, immer auf die Eins.', 'mit der Band den Bass spielen'],
    'band-melodie': ['Die Band spielt Schlagzeug und Bass, du spielst die Melodie. Bleib im Takt, die Band wartet nicht.', 'eine Melodie mit Band spielen'],
    'band-auftritt': ['Dein großer Auftritt: zwei Hände und eine ganze Band.', 'ein Lied mit Band vorspielen'],
    'finde-cde': ['Heute lernst du drei Töne: C, D und E. Das C wohnt direkt links neben den zwei schwarzen Tasten.', 'C, D und E finden'],
    'finde-fuenf': ['Zu C, D und E kommen F und G dazu. Zusammen sind das die fünf Freunde unter deiner Hand.', 'alle fünf Töne von C bis G finden'],
    treppe: ['Jetzt spielst du die fünf Töne nacheinander, wie eine Treppe: rauf und wieder runter.', 'fünf Töne nacheinander spielen'],
    haenschen1: ['Dein erstes ganzes Lied! Es braucht nur die fünf Töne, die du schon kennst.', '„Hänschen klein“ spielen'],
    takt1: ['Neu ist der Takt: Die Töne kommen von allein. Du spielst, wenn sie unten ankommen. Sprich mit: Schritt, Schritt, Schritt, Schritt.', 'gleichmäßig im Takt spielen'],
    takt2: ['Manche Töne sind lang, manche kurz. Bei den langen zählst du leise bis zwei: eins, zwei.', 'lange und kurze Töne spielen'],
    takt3: ['Hüpf-Achtel: zwei schnelle Töne auf einen Schritt. Sprich mit: Schritt, hüpfe, Schritt, Schritt.', 'schnelle Achtel spielen'],
    jakob: ['Ein ganzes Lied im Takt. Lang, kurz und schnell, das kennst du alles schon.', '„Bruder Jakob“ im Takt spielen'],
    'melodie-echo': ['Heute spielst du nach Gehör: Hör gut zu und spiel nach, was der Papagei spielt.', 'kleine Melodien nach Gehör spielen'],
    frosch: ['Neu sind Sprünge: Du überspringst eine Taste, wie ein Frosch.', 'Melodien mit Sprüngen spielen'],
    'neues-a': ['Ein neuer Ton: das A. Es wohnt direkt rechts neben dem G.', 'das A spielen'],
    entchen: ['Ein Lied mit allen Tönen von C bis A. Das A kennst du jetzt!', '„Alle meine Entchen“ spielen'],
    akkord1: ['Neu ist ein Akkord. Erst drückst du links zwei Tasten auf einmal, dann drei. Kleiner Finger auf G, Zeigefinger auf C, Daumen auf E.', 'den C-Akkord greifen'],
    akkord2: ['Ein zweiter Akkord: G. Der kleine Finger bleibt liegen. Der Daumen rutscht auf das D, der Mittelfinger drückt das B.', 'zwischen zwei Akkorden wechseln'],
    links: ['Jetzt darf die linke Hand spielen. Sie spielt tiefe Töne: C und G.', 'mit der linken Hand spielen'],
    haenschen2: ['Beide Hände zusammen: rechts die Melodie, links C und G. Ganz langsam, Ton für Ton.', 'mit zwei Händen spielen'],
    'hohe-toene': ['Über dem G wohnen noch mehr Töne: A, B und das hohe C. Die brauchst du gleich für „Happy Birthday“.', 'die hohen Töne bis C finden'],
    hb1: ['Der Anfang von „Happy Birthday“. Er beginnt mit zwei kleinen Tönen vor dem ersten Takt.', 'den Anfang von „Happy Birthday“ spielen'],
    hb2: ['Der zweite Teil hat einen großen Sprung nach oben. Lass die Hand einfach mitwandern.', 'einen großen Sprung spielen'],
    'noten-detektiv': ['Zu C, D und E kommen zwei Noten dazu: das F und das G. Je höher die Note, desto weiter rechts die Taste.', 'Noten lesen und ihre Taste finden'],
    geburtstag: ['Das ganze Lied zum Vorspielen. Alles darin hast du schon geübt!', '„Happy Birthday“ vorspielen'],
    finden: [null, 'Töne auf dem Keyboard finden'], echo: [null, 'nach Gehör spielen'], noten: [null, 'Noten lesen']
  };
  const lern = (x) => { if (x.neu) return { neu: x.neu, kann: x.kann }; const a = NEU[x.id]; return { neu: a ? a[0] : null, kann: a ? a[1] : x.frei ? '„' + x.t + '“ spielen' : null }; };
  // Alles, was Pico sagen kann, für die Aufnahmen (tools/stimme.py) und den Test, dass keine fehlt. Begrüßungen mit Namen liegen verschlüsselt in stimme/familie.bin, der Schlüssel im Familienkonto
  P.sprechtexte = () => {
    const T = P.PICO_TEXTE, aus = new Set(), namen = [''], titel = [...aufWeg(GROSS), ...aufWeg(KLEIN), ...WOL, ...STEW].map((x) => x.t);
    const toene = Array.from({ length: 12 }, (_, i) => 60 + i).map((m) => ({ ton: P.name(m), tier: P.TIER(m)[0] || P.name(m), wo: T.lage[m % 12] }));
    const f = P.pico.fuell, zahl = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    ['schritt_ueben', 'schritt_ueben_takt', 'schritt_zeigen_takt', 'schritt_frei', 'schritt_ok1', 'schritt_ok1_takt', 'schritt_ok3', 'schritt_noch', 'schritt_noch_takt', 'schritt_warten', 'schritt_schwer', 'schritt_schwer_takt', 'schritt_wieder', 'spiel_noch', 'spiel_schwer', 'stelle_fertig', 'schritt_morgen', 'schritt_heute_frei', 'schritt_ohne_licht', 'spiel_nur_hoeren', 'spiel_nur_lesen', 'schritt_ueben_noten', 'schritt_zeigen_noten', 'hilfe_weg', 'hilfe_erfinden', 'erfinden_mehr', 'erfinden_wahl', 'erfinden_ok', 'erfinden_morgen', 'erfinden_fertig', 'erfinden_wieder', 'erfinden_frei', 'erfinden_ueben', 'erfinden_zeigen', 'insel_fertig', 'flug', 'ballon', 'wolke_zu', 'wolke_song_zu', 'zu_spaet', 'begruessung_neu', 'begruessung_zurueck', 'begruessung_pause', 'begruessung_viel', 'begruessung_schatz', 'ohne_keyboard', 'lektion_start', 'lektion_neu', 'lektion_takt', 'schwierig', 'hilfe_warten', 'hilfe_takt', 'hilfe_echo', 'hilfe_lage', 'hilfe_gruppe', 'hilfe_frage', 'hilfe_ton', 'hinweis_b', 'aufgabe_zu', 'ende_3', 'ende_2', 'ende_1', 'ende_0', 'besser', 'allein', 'dran', 'leichter', 'ende_tippen', 'station_geschafft', 'spiel_3', 'spiel_gut', 'spiel_0', 'spiel_tippen', 'tipps'].forEach((k) => T[k].forEach((x) => P.saetze(x).forEach((s) => {
      (/\{ton\}|\{wo\}/.test(s) ? toene : /\{lied\}/.test(s) ? titel.map((lied) => ({ lied })) : /\{n\}/.test(s) ? zahl(3, aufWeg(GROSS).length).map((n) => ({ n })) : /\{name\}/.test(s) ? namen.map((n) => ({ name: n })) : /\{alt\}|\{jetzt\}/.test(s) ? zahl(0, 10).map((n) => ({ alt: n, jetzt: n })) : [{}]).forEach((c) => aus.add(f(s, c)));
    })));
    ['Guten Morgen', 'Hallo', 'Guten Abend'].forEach((g) => namen.forEach((n) => aus.add(`${g}${n}!`)));
    Object.values(FESTE).forEach((x) => [x.g, x.da, x.nach].forEach((s) => s && aus.add(s)));
    [...GROSS, ...KLEIN, ...WOL, ...STE].forEach((x) => { const n = lern(x).neu; if (n) aus.add(n); });
    Object.keys(T).filter((k) => k.startsWith('st_')).forEach((k) => T[k].forEach((s) => aus.add(s)));
    [...P.FUNK.flatMap((q) => q.r), ...P.funkMix().r, ...STE.filter((x) => x.runden).flatMap((x) => [1, 2, 3].flatMap((n) => x.runden(n)))].forEach((r) => aus.add(r.f)); P.STERNE.forEach((w) => aus.add(w.hand));
    Object.values(GRUPPE).forEach((g) => aus.add(g.frage)); [LAGE.frage, ...LAGE.spiel, ...IDEEN, GENUG, ...PFOTEN.map((p) => p.t)].forEach((s) => aus.add(s));
    toene.forEach((c) => { aus.add(`Finde das ${c.ton}.`); aus.add(`Das ist ein ${c.ton}.`); if (c.tier !== c.ton) aus.add(P.tierSatz(`${c.ton} wie ${c.tier}.`)); });
    [HB_LIED, HB, 'Hör gut zu und spiel es nach.', 'Schau dir die Note an. Welche Taste ist das?', 'Spiel beide Noten nacheinander.', 'Ich lese vor.', 'Du hast einen neuen Sticker.', 'Worauf spielst du? Auf dem Keyboard oder auf dem Bildschirm?', 'Toll gespielt!', 'Challenge geschafft!', 'Gut gespielt!', 'Wow, ganz sicher!', 'Super gemacht!', 'Geschafft!', 'Entdeckt!', 'Gut geübt!', 'Fast!', 'Das sitzt!', 'Super gespielt!'].forEach((s) => aus.add(s));
    return [...new Set([...aus].flatMap(P.saetze))].sort();
  };
  // Emmas gesprochene Sätze (P.EMMA_SPRICHT in pico-texte.js), dazu Zahlen, Welten und Feste. tools/stimme_emma.py nimmt genau diese auf
  P.emmaTexte = () => {
    const welten = [...P.WELTEN, ...P.WOLKEN, ...P.STERNE], zahlen = Array.from({ length: aufWeg(GROSS).length - 2 }, (_, i) => i + 3);
    return [...new Set([...P.EMMA_SPRICHT.flatMap((s) => (s.includes('{n}') ? zahlen.map((n) => s.replace('{n}', n)) : s.includes('{In}') ? welten.map((w) => s.replace('{In}', w.In)) : [s])), ...Object.values(FESTE).flatMap((x) => [x.g, x.da, x.nach]).filter(Boolean), ...P.PICO_TEXTE.tipps, GENUG].flatMap(P.saetze))].sort();
  };
  // Emmas Hilfe (P.EMMA_HILFT), je Ton. Für das B gibt es einen eigenen Text mit dem Hasen (hinweis_b). „Das ist ein G.“ kommt beim Notenlesen
  P.emmaHilfe = () => {
    const T = P.PICO_TEXTE, toene = Array.from({ length: 12 }, (_, i) => 60 + i).map((m) => ({ m, ton: P.name(m), tier: P.TIER(m)[0] || P.name(m), wo: T.lage[m % 12] }));
    return [...new Set([...P.EMMA_HILFT.flatMap((k) => T[k].flatMap((t) => (/\{ton\}/.test(t) ? toene.filter((c) => !P.istB(c.m)).map((c) => P.pico.fuell(t, c)) : [t]))), ...toene.map((c) => `Das ist ein ${c.ton}.`)].flatMap(P.saetze))].sort();
  };
  const GAMES = [
    { id: 'finden', t: 'Finde die Taste', s: 'Ich sage einen Ton, du findest ihn', st: '🎯' },
    { id: 'echo', t: 'Papagei-Echo', s: 'Hör zu und spiel es nach', st: '🦜' },
    { id: 'noten', t: 'Noten-Detektiv', s: 'Sieh die Note, finde die Taste', st: '🕵️' },
    { id: 'trommel', t: 'Rhythmus-Trommel', s: 'Pico klopft, du klopfst nach', st: '🥁' }
  ];
  // „Zwei und drei schwarze Tasten“: gesuchte Tasten als Tonklassen, egal in welcher Oktave
  const GRUPPE = {
    zwei: { pcs: [1, 3], frage: 'Finde die zwei schwarzen Tasten. Drück beide nacheinander.', bild: '●●' },
    drei: { pcs: [6, 8, 10], frage: 'Finde die drei schwarzen Tasten. Drück alle nacheinander.', bild: '●●●' },
    c: { pcs: [0], frage: 'Finde das C. Es wohnt links neben den zwei schwarzen Tasten.', bild: '○●●' },
    f: { pcs: [5], frage: 'Finde das F. Es wohnt links neben den drei schwarzen Tasten.', bild: '○●●●' }
  };
  // „Hoch oder tief?“: erst hören und das Bild antippen, dann selbst ganz links oder ganz rechts spielen. Die Mitte (C4 bis B4) zählt nicht
  const LAGE = { frage: 'Hör gut zu. War das hoch oder tief?', spiel: ['Spiel einen tiefen Ton, ganz weit links.', 'Spiel einen hohen Ton, ganz weit rechts.'], tief: [41, 43, 45, 48], hoch: [77, 79, 81, 83] };
  // „Frage und Antwort“: Jede Frage endet offen, nie auf dem C
  const FRAGEN = [[60, 62, 64, 67], [64, 65, 67, 62], [67, 65, 64, 62], [60, 64, 62, 67], [64, 62, 64, 67], [60, 60, 67, 65]];
  const IDEEN = ['Spiel einen Regen: viele kleine Töne weit rechts.', 'Spiel ein Gewitter: tiefe Töne weit links.', 'Spiel Schneeflocken: ganz langsam, ein Ton nach dem anderen.', 'Spiel einen Frosch, der über die Tasten hüpft.', 'Spiel, wie die Sonne aufgeht: von tief nach hoch.', 'Spiel eine Maus, die vor einem Bären wegläuft.'];
  const GENUG = 'Für heute hast du richtig viel geübt! Mach eine Pause oder spiel noch, was du magst.';
  // Aufwärmen vor dem Spielen, ohne Sterne: Ob die Hand locker ist, kann die App nicht erkennen
  const PFOTEN = [
    { k: 'schuettel', h: 'Pfoten schütteln', t: 'Schüttel deine Pfoten aus. Ganz locker, wie nach dem Händewaschen!' },
    { k: 'wisch', h: 'Tasten wischen', t: 'Wisch mit weichen Pfoten über die Tasten. Hin und her, ohne zu drücken.' },
    { k: 'rund', h: 'Pfoten rund machen', t: 'Setz deine Pfoten rund auf die Tasten. Als ob ein kleiner Ball darunter liegt.' }
  ];
  const pfote = `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="var(--pf)"><rect x="42" y="4" width="36" height="46" rx="16"/><ellipse cx="60" cy="58" rx="33" ry="28"/><rect x="24" y="62" width="13" height="38" rx="6.500" transform="rotate(14 30 70)"/><rect x="41" y="70" width="12" height="40" rx="6"/><rect x="55" y="72" width="12" height="42" rx="6"/><rect x="69" y="70" width="12" height="40" rx="6"/><rect x="84" y="62" width="13" height="38" rx="6.500" transform="rotate(-14 90 70)"/></g><path d="M42 4h36v22a18 9 0 0 1-36 0z" fill="#8B5CF6"/></svg>`;
  // Stufen der Spiele: 1 = drei Töne, 2 = fünf Töne, 3 = alle weißen Tasten. Nach drei Sternen geht es eine Stufe höher
  const STUFE_POOL = { 1: [60, 62, 64], 2: [60, 62, 64, 65, 67], 3: [60, 62, 64, 65, 67, 69, 71, 72] };

  // Pico: Logik und Texte in pico.js und pico-texte.js, hier nur die Darstellung im Kids-Bereich
  const pico = (p) => P.pico.bild(p);

  P.kidsInit = (ctx) => {
    const I = P.ic, K = () => P.s.kid || (P.s.kid = { stars: {}, games: {} });
    const roh = (id) => K().stars[id] || 0, stars = (id) => Math.max(roh(id), WIE[id] ? roh(WIE[id]) : 0), gstars = (id) => K().games[id] || 0;
    // Lernprotokoll: Versuche, sichere Durchgänge (gut: Warten, gutT: im Takt) und letztes Ergebnis. Sterne gehen nie verloren.
    const LOG = (id) => { const l = K().log || (K().log = {}); return l[id] || (l[id] = { n: 0, gut: 0, gutT: 0, last: null }); };
    const offen = (x) => { if (x.wolke) return wolkeOffen(x); if (x.fest) return x.fest === P.fest().id || !!K().offen; if (x.frei) return !!K().offen || stars(x.id) >= 1 || offen(WEG.find((y) => y.welt === x.ab)); const i = WEG.indexOf(x); return i <= 0 || !!K().offen || stars(x.id) >= 1 || stars(WEG[i - 1].id) >= 1 || (!!x.vor && stars(x.vor) >= 1); };
    // Kür: neue Station, an der dieses Kind schon vorbei ist. Sie wird angeboten, hält aber nichts auf und nimmt keiner Welt den Haken
    const kuerIn = (l) => (x) => !!x.dazu && stars(x.id) < 1 && stars((l.slice(l.indexOf(x) + 1).find((y) => !y.dazu) || {}).id) >= 1, kuer = (x) => kuerIn(WEG)(x), pflicht = (l) => l.filter((x) => !kuerIn(l)(x));
    const games = () => GAMES.filter((g) => !klein() || !['noten', 'trommel'].includes(g.id)), album4 = () => GAMES.filter((g) => games().includes(g) || gstars(g.id) >= 1);
    // Hinweis zum Aufhören, einmal am Tag: Leni nach 8, Emma nach 10 Minuten
    const genug = () => { const d = P.day(); if ((P.s.days[d] || 0) < (klein() ? 480 : 600) || K().pause === d) return ''; K().pause = d; P.save(); return GENUG; };
    // Lieder anderer Jahreszeiten sieht man erst zu ihrer Zeit. Wer dort Sterne hat, behält Stern und Sticker
    const sichtbar = () => { const f = P.fest().id; return ALLE.filter((x) => roh(x.id) >= 1 || (x.wolke ? (x.stern ? sterneAuf() && !x.zugabe : wolkenAuf()) : ST.some((y) => y.id === x.id) && (!x.fest || x.fest === f))); };
    const fertig = () => WEG.filter((x) => stars(x.id) >= 1).length;
    const tage = () => Object.values(P.s.days).filter((s) => s >= 60).length;
    const alle = () => ALLE.reduce((n, x) => n + roh(x.id), 0) + GAMES.reduce((n, x) => n + gstars(x.id), 0);
    const sterne = (n, size = 20) => `<span class="ksterne" role="img" aria-label="${n} von 3 Sternen">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${I('stern', size, true)}</i>`).join('')}</span>`;
    // Sticker: einer je Lied und Spiel, dazu vier für Fleiß, ohne Druck durch Serien
    const EXTRA = [
      { st: '⭐', t: '10 Sterne', ok: () => alle() >= 10 },
      { st: '🌈', t: 'An 5 Tagen gespielt', ok: () => tage() >= 5 },
      { st: '🚀', t: '30 Minuten gespielt', ok: () => P.s.sec >= 1800 },
      { st: '💎', t: 'Der Schatz: alle Lieder', ok: () => [GROSS, KLEIN].some((l) => pflicht(aufWeg(l)).every((x) => stars(x.id) >= 1)) },
      { st: '💪', t: 'Nicht aufgegeben', ok: () => !!K().zaeh },
      { st: '📈', t: 'Besser geworden', ok: () => !!K().besser },
      { st: '🎹', t: 'Frei gespielt', ok: () => !!K().entdeckt }
    ];
    const album = () => [...sichtbar().map((x) => ({ st: x.st, t: x.t, ok: stars(x.id) >= 1 })), ...album4().map((x) => ({ st: x.st, t: x.t, ok: gstars(x.id) >= 1 })), ...EXTRA.map((x) => ({ st: x.st, t: x.t, ok: x.ok() }))];
    const hilfe = () => ({ ST: ST.filter((x) => !x.wolke), auf: wolkenAuf(), aufS: sterneAuf(), ballon: !klein() && !wolkenAuf(), klein: klein(), sterne: stars, offen, kuer, aktiv: naechsteInsel().welt, gesamt: alle(), gesehen: K().welten || {}, merke: (id) => { (K().welten = K().welten || {})[id] = 1; P.save(); } });
    const hilfeW = () => { const n = wolkeDran() || [...WOL].reverse().find((x) => stars(x.id) >= 1) || WOL[0]; return { ...hilfe(), ST: WOL, wolken: true, ballon: false, kuer: () => false, aktiv: n.welt }; };
    const hilfeS = () => { const n = dran(STEW) || [...STEW].reverse().find((x) => stars(x.id) >= 1) || STEW[0]; return { ...hilfe(), ST: STEW, wolken: true, stern: true, ballon: false, kuer: () => false, aktiv: n.welt }; }, hilfeK = () => (K().rakete && sterneAuf() ? hilfeS() : K().flug && wolkenAuf() ? hilfeW() : hilfe());
    // Ein Lied, das schon klappt, zum Wiederholen. Wechselt jeden Tag.
    const lieblings = () => { const l = ST.filter((x) => !x.typ && offen(x) && stars(x.id) >= 1), eins = l.filter((x) => stars(x.id) === 1), w = eins.length ? eins : l; return w.length ? w[(new Date().getDate()) % w.length] : null; };
    const bekannt = () => klein() ? [60, 62, ...(stars('k-finde-cde') ? [64] : []), ...(stars('k-finde-fuenf') ? [65, 67] : []), ...(stars('k-finde-a') ? [69] : [])] : [60, 62, 64, ...(stars('finde-fuenf') ? [65, 67] : []), ...(stars('neues-a') ? [69] : []), ...(stars('hohe-toene') ? [71, 72] : [])];
    const naechste = () => (K().rakete && dran(STEW)) || (K().flug && wolkeDran()) || naechsteInsel();
    const naechsteInsel = () => WEG.find((x) => offen(x) && stars(x.id) < 1 && !kuer(x)) || WEG.find((x) => offen(x) && stars(x.id) < 1) || WEG.find((x) => stars(x.id) < 3) || WEG[WEG.length - 1];

    // Ein Wort für eine Sache: Alles auf dem Weg ist eine Aufgabe, nur ein echtes Lied heißt Lied
    const istLied = (x) => x.art === 'lied', HAND = { l: 'linke Hand', b: 'beide Hände' }, TUN = { runden: 'Hören und spielen', weg: 'Noten lesen', erfinden: 'Selbst erfinden', lage: 'Genau hören', finden: 'Taste finden', gruppe: 'Taste finden', noten: 'Noten lesen', echo: 'Nachspielen', frage: 'Selbst erfinden' };
    const wasIst = (x, k) => { if (x.zugabe) return 'Zugabe' + (x.hand === 'r' ? ' · rechte Hand' : x.noten ? ' · vom Liedblatt' : ' · beide Hände'); if (x.wolke) { const was = x.bau === 'kette' ? 'Akkorde aussuchen' : x.id === 's-blatt' || x.id === 's-zeichen' ? 'Lesen' : x.typ === 'echo' ? 'nach Gehör' : TUN[x.typ] || (x.noten ? 'nach Noten' : HAND[x.hand]), wie = `${was ? ' · ' + was : ''}${x.takt ? ' · im Takt' : ''}`; return (istLied(x) ? 'Abschlusssong' : `Übung ${k + 1}`) + wie; } const tun = TUN[x.typ] || (x.takt ? 'im Takt' : ''); return istLied(x) ? (klein() ? 'Lied' : 'Lied zum Schluss') : 'Aufgabe' + (klein() ? '' : ' ' + (k + 1)) + (tun ? ' · ' + tun : ''); };
    // Die Aufgabe, die zuerst dran ist, wenn x noch zu ist: rückwärts bis zur ersten offenen
    const zuerst = (x) => { let i = WEG.indexOf(x) - 1; while (i > 0 && !offen(WEG[i])) i--; return WEG[i]; };
    // Ein Lied als Karte, offen oder noch zu
    const karte = (x) => (offen(x) ? `<a class="card kli" href="#k-lied-${x.id}"><span class="kst">${x.st}</span><span><b>${x.t}</b><p>${x.s}</p></span>${sterne(stars(x.id))}</a>` : `<div class="card kli zu"><span class="kst">${I('schloss', 26)}</span><span><b>${x.t}</b><p>${x.stern ? 'Wartet auf der Sternenreise auf dich' : x.wolke ? 'Wartet im Wolkenreich auf dich' : x.frei ? 'Geht mit der Welt ' + P.WELTEN[x.ab].name + ' auf' : 'Erst die Aufgaben davor schaffen'}</p></span></div>`);
    // Das Special der Jahreszeit: wechselt von selbst
    const special = (f) => `<section class="card kfest" data-fest="${f.id}"><header><span class="kst" aria-hidden="true">${f.st}</span><div><h2>${f.t}</h2><p>Bis ${f.bis.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}</p></div></header><div class="g2e klist">${P.festLieder(f.id).map(karte).join('')}</div></section>`;

    /* ---------- Start mit Schatzkarte ---------- */
    let wahlWelt = null, wahlWolke = null, wahlStern = null;
    function start() {
      const f = P.fest(), nx = naechste(), n = fertig(), alles = pflicht(WEG).every((x) => stars(x.id) >= 1), frisch = WEG.find((x) => kuer(x) && x !== nx), ziel = P.s.punkt && ST.find((x) => '#k-lied-' + x.id === P.s.punkt.h), pk = P.s.punkt && /^#k-lied-/.test(P.s.punkt.h) && (!ziel || (ziel.fest && !offen(ziel))) ? null : P.s.punkt, name = window.WER.eigen ? window.WER.name : '';
      const h = new Date().getHours(), gruss = (h < 11 ? 'Guten Morgen' : h >= 18 ? 'Guten Abend' : 'Hallo') + (name ? ' ' + P.esc(name) : '') + '!';
      // Begrüßung nach Lage: neu, zurück, nach längerer Pause, viel geschafft, Schatz, Special der Jahreszeit
      const heute = P.day(), tage = Object.keys(P.s.days).filter((d) => d < heute && P.s.days[d] >= 30).sort(), letzter = tage[tage.length - 1];
      const pause = letzter && (new Date(heute) - new Date(letzter)) / 864e5 >= 7;
      const art = n === 0 && !K().besucht ? 'neu' : pause ? 'pause' : alles && !nx.wolke ? 'schatz' : P.festLieder(f.id).every((x) => !stars(x.id)) ? 'special' : n >= 3 ? 'viel' : 'zurueck';
      if (!K().besucht) { K().besucht = heute; P.save(); }
      const c = { name: name ? P.esc(name) : '', lied: nx.t, n, gruss: f.g };
      const gr = P.pico.sag('greeting', Object.assign({ art }, c));
      const tipps = [gr]; if (P.input.src === 'touch' && n > 0) tipps.push(P.pico.sag('greeting', Object.assign({ ohneKeyboard: true }, c)));
      // Zu Festen mit eigenem Bild begrüßt Pico verkleidet und bleibt es auch bei den Tipps
      const zeige = (i) => { const r = i < tipps.length ? tipps[i] : P.pico.tipp(i - tipps.length); return P.pico.POSE[f.id] ? { ...r, pose: f.id } : r; };
      const m = ctx.shell('start', `<div class="kfips"><button class="kfuchs hops" aria-label="Pico, noch ein Tipp">${pico(zeige(0).pose)}</button><div class="kblase" role="status"><b>${gruss}</b><p class="ktipp">${zeige(0).text}</p><div class="krow"><button class="kb" data-tipp>Noch ein Tipp</button><button class="kb" data-vor>${I('ton', 18)}<span>Vorlesen</span></button></div></div></div>
        <a class="card kgo" href="${pk ? pk.h : '#k-lied-' + nx.id}"><span class="kst">${pk ? '⏯️' : nx.st}</span><span class="kt"><small>${pk ? 'Weiter, wo du warst' : nx.wolke ? (stars(nx.id) === GEUEBT ? 'Zum Aufwärmen: Zeig, was du kannst' : istLied(nx) ? 'Dein Abschlusssong' : stars(nx.id) ? 'Das übst du gerade' : 'Deine nächste Übung') : alles && stars(nx.id) >= 1 ? 'Hol dir alle Sterne' : istLied(nx) ? 'Dein nächstes Lied' : 'Deine nächste Aufgabe'}</small><b>${pk ? P.esc(pk.t) : nx.t}</b><p>${pk ? P.esc(pk.wo.charAt(0).toUpperCase() + pk.wo.slice(1)) : nx.s}</p></span><span class="kplay" aria-hidden="true">${I('start', 30)}</span></a>
        ${flugreif() ? `<a class="card kgo kabflug" href="#wolken"><span class="kst">🎈</span><span class="kt"><small>Neu für dich</small><b>Flieg mit Pico ins Wolkenreich</b><p>Hinter den Inseln wartet eine zweite Karte</p></span><span class="kplay" aria-hidden="true">${I('start', 30)}</span></a>` : ''}
        ${raketenreif() ? `<a class="card kgo kabflug" href="#sterne"><span class="kst">🚀</span><span class="kt"><small>Neu für dich</small><b>Steig mit Pico in die Rakete</b><p>Über den Wolken warten sechs Planeten</p></span><span class="kplay" aria-hidden="true">${I('start', 30)}</span></a>` : ''}
        <a class="card geraetknopf" href="handbuch.html#knoepfe"><span class="kst"><svg aria-hidden="true" viewBox="0 0 64 64" width="78%" height="78%"><rect x="4" y="13" width="56" height="40" rx="6" fill="#F5F2ED"/><rect x="4" y="13" width="56" height="21" rx="6" fill="#E3DACB"/><rect x="4" y="29" width="56" height="5" fill="#E3DACB"/><circle cx="14" cy="23.500" r="5" fill="#8B5CF6"/><path d="M14 23.500V20" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="24" y="19" width="9" height="9" rx="2.500" fill="#D8895A"/><rect x="36" y="19" width="9" height="9" rx="2.500" fill="#D946EF"/><rect x="48" y="19" width="8" height="9" rx="2.500" fill="#E3BE5C"/><path d="M15 36v17M26 36v17M37 36v17M48 36v17" stroke="#B9AF9F" stroke-width="1.500"/><path d="M12 34h6v10h-6zM23 34h6v10h-6zM45 34h6v10h-6z" fill="#1B1522"/></svg></span><span class="kt"><b>Knopf-Detektive</b><p>Was macht welcher Knopf?</p></span>${I('weiter', 24)}</a>
        ${special(f)}
        <div class="ksec"><h2>${K().rakete ? 'Picos Sternenreise' : K().flug ? 'Picos Wolkenreich' : 'Deine Weltkarte'}</h2><a class="wk-mehr" href="#${K().rakete ? 'sterne' : K().flug ? 'wolken' : 'weltkarte'}">Zur Karte ${I('weiter', 18)}</a></div>
        <div class="wk-minis">${P.weltleiste(hilfeK())}</div>
        <div class="ksec"><h2>Oder heute lieber …</h2></div>
        <div class="g2 kmini kwahl">${frisch ? `<a class="card kfrisch" href="#k-lied-${frisch.id}"><span class="kst">${frisch.st}</span><span><small>Neu für dich</small><b>${frisch.t}</b><p>${frisch.s}</p></span></a>` : ''}<a class="card" href="#k-pfoten"><span class="kst">🐾</span><span><b>Pfoten aufwärmen</b><p>Schütteln, wischen, rund machen</p></span></a><a class="card" href="#k-frei"><span class="kst">🎹</span><span><b>Frei spielen</b><p>Ausprobieren oder eine Idee von Pico</p></span></a><a class="card" href="#k-spiel-mini"><span class="kst">⚡</span><span><b>Mini-Challenge</b><p>Fünf schnelle Runden mit Tönen, die du kennst</p></span></a>${lieblings() ? `<a class="card" href="#k-lied-${lieblings().id}"><span class="kst">${lieblings().st}</span><span><b>Nochmal spielen</b><p>${lieblings().t}${stars(lieblings().id) === 1 ? ': Schaffst du jetzt zwei Sterne?' : ', das kannst du schon'}</p></span></a>` : ''}<a class="card" href="#spiele"><span class="kst">🎯</span><span><b>Spiele</b><p>${klein() ? 'Tasten finden und Echo' : 'Tasten finden, Echo, Noten'}</p></span></a><a class="card" href="#sticker"><span class="kst">🦆</span><span><b>Sticker</b><p>${album().filter((x) => x.ok).length} von ${album().length} gesammelt</p></span></a><a class="card" href="handbuch.html"><span class="kst">📖</span><span><b>Dein Keyboard</b><p>Leuchttasten, Lieder und Spiele zu zweit</p></span></a></div><p class="keltern"><a href="#eltern">Für Eltern: Einstellungen und Tipps</a></p>`);
      m.className = 'm-kids'; m.querySelectorAll('[data-wahl]').forEach((a) => { a.onclick = () => { if (a.hash === '#sterne') wahlStern = +a.dataset.wahl; else if (a.hash === '#wolken') wahlWolke = +a.dataset.wahl; else wahlWelt = +a.dataset.wahl; }; }); m.querySelector('.kgo').addEventListener('click', () => P.audio.ctx());
      const tp = m.querySelector('.ktipp'), fuchs = m.querySelector('.kfuchs');
      let nr = 0; const weiter = () => { nr = nr + 1 >= tipps.length + P.PICO_TEXTE.tipps.length ? 0 : nr + 1; const r = zeige(nr); tp.classList.remove('ein'); void tp.offsetWidth; tp.classList.add('ein'); tp.textContent = r.text; fuchs.innerHTML = pico(r.pose); fuchs.classList.remove('hops'); void fuchs.offsetWidth; fuchs.classList.add('hops'); P.sag(tp.textContent); };
      fuchs.onclick = weiter; m.querySelector('[data-tipp]').onclick = weiter; m.querySelector('[data-vor]').onclick = () => P.sag(m.querySelector('.kblase b').textContent + ' ' + tp.textContent);
      P.begruesse(`${gruss} ${gr.text}`);
    }

    /* ---------- Weltkarte ---------- */
    function weltkarte() {
      const m = ctx.shell('weltkarte', '<div class="wk-host"></div>'); m.className = 'm-kids m-welt';
      const h = hilfe(); if (wahlWelt != null) h.wahl = wahlWelt; h.onWahl = (i) => { wahlWelt = i; };
      ctx.setLive(P.weltkarte(m.querySelector('.wk-host'), h));
    }
    // Zweite Karte. Beim ersten Mal steigt der Ballon auf, danach ist sie einfach da
    function wolken() {
      if (!wolkenAuf()) { location.hash = '#weltkarte'; return; }
      const m = ctx.shell('weltkarte', '<div class="wk-host"></div>'); m.className = 'm-kids m-welt';
      const h = hilfeW(), erst = flugreif(); if (erst) { K().flug = 1; P.save(); } else if (wahlWolke != null) h.wahl = wahlWolke; h.onWahl = (i) => { wahlWolke = i; }; h.flug = erst;
      ctx.setLive(P.weltkarte(m.querySelector('.wk-host'), h)); if (erst) P.sag(m.querySelector('.wk-sag').textContent);
    }
    // Dritte Karte. Beim ersten Mal startet die Rakete. Darunter die Konzertmappe: drei Lieblingslieder, immer spielbereit
    function sternkarte() {
      if (!sterneAuf()) { location.hash = '#weltkarte'; return; }
      const m = ctx.shell('weltkarte', '<div class="wk-host"></div><section class="kmappe"></section>'); m.className = 'm-kids m-welt';
      const h = hilfeS(), erst = raketenreif(); if (erst) { K().rakete = 1; P.save(); } else if (wahlStern != null) h.wahl = wahlStern; h.onWahl = (i) => { wahlStern = i; }; h.flug = erst;
      ctx.setLive(P.weltkarte(m.querySelector('.wk-host'), h)); if (erst) P.sag(m.querySelector('.wk-sag').textContent); mappe(m.querySelector('.kmappe'));
    }
    const mappenlieder = () => ST.filter((x) => istLied(x) && stars(x.id) >= 1 && offen(x));
    function mappe(host) {
      const l = (Array.isArray(K().mappe) ? K().mappe : []).slice(0, 3).map((id) => mappenlieder().find((x) => x.id === id));
      host.innerHTML = `<h2 class="sec">Deine Konzertmappe<small> · drei Lieblingslieder zum Vorspielen</small></h2><div class="g2e klist">${[0, 1, 2].map((i) => (l[i] ? `<div class="kmappe-platz">${karte(l[i])}<button type="button" class="btn2" data-m="${i}" aria-label="${l[i].t} tauschen">Tauschen</button></div>` : `<button type="button" class="card kli kmappe-leer" data-m="${i}"><span class="kst">➕</span><span><b>Lied aussuchen</b><p>Platz ${i + 1} ist noch frei</p></span></button>`)).join('')}</div><p class="kmappe-tipp">Spiel ab und zu eins davon deiner Familie vor.</p>`;
      host.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => {
        const i = +b.dataset.m, frei = mappenlieder().filter((x) => !l.some((y, k) => y && k !== i && y.id === x.id)).reverse();
        const c = P.sheetUp('Welches Lied kommt in die Mappe?', frei.length ? `<div class="kmappe-wahl">${frei.map((x) => `<button type="button" class="btn2" data-l="${x.id}">${x.st} ${x.t}</button>`).join('')}</div>` : '<p>Spiel erst ein Lied. Dann kannst du es hier hineinlegen.</p>');
        c.onclick = (e) => { const w = e.target.closest('[data-l]'); if (!w) return; const n = [0, 1, 2].map((k) => (k === i ? w.dataset.l : l[k] ? l[k].id : null)).filter(Boolean); K().mappe = n; P.save(); P.sheetDown(); mappe(host); };
      }; });
    }
    function planet(i) {
      const st = P.weltStand(hilfeS())[i], w = P.STERNE[i]; if (!sterneAuf()) { location.hash = '#sterne'; return; } wahlStern = i;
      const r = P.pico.sag('world_selected', { In: w.In, Akk: w.Akk, vorAkk: i ? P.STERNE[i - 1].akk : '', offen: st.offen, geschafft: st.geschafft, aktiv: i === hilfeS().aktiv }), zug = STE.filter((x) => x.zugabe && x.welt === i);
      const was = (x) => (sitzt(x) ? 'Sitzt' : stars(x.id) === GEUEBT ? (reif(x) ? 'Heute vorspielen' : 'Morgen vorspielen') : stars(x.id) ? 'Übe ich noch' : '');
      const zugabe = i === P.STERNE.length - 1 && stars(schlusslied(i, STEW).id) >= GEUEBT;
      const m = ctx.shell('weltkarte', `<a class="wk-zur" href="#sterne">${I('zurueck', 20)}Zur Sternenreise</a>
        <div class="wk-welt">${P.weltBild(w.id, 'wk-wbild')}<div><h1>${w.name}</h1><p>${w.text}</p><div class="wk-fs"><span>Fortschritt</span><i style="--p:${st.done / st.n * 100}%"></i><small>${st.done} / ${st.n} geübt</small></div></div></div>
        <div class="kpico wk-pz">${pico(r.pose)}<p>${r.text}</p></div><p class="khand"><span aria-hidden="true">🖐️</span><span><b>Deine Hände:</b> ${w.hand}</span></p>
        <ol class="g2e klist wk-missionen">${st.alle.map((x, k) => (offen(x) ? `<li><a class="card kli${istLied(x) ? ' klied' : ''}" href="#k-lied-${x.id}"><span class="kst">${x.st}</span><span><small>${was(x) ? `<em class="kuebe">${was(x)}</em> · ` : ''}${wasIst(x, k)}</small><b>${x.t}</b><p>${x.s}</p></span>${sterne(stars(x.id))}</a></li>` : `<li><button type="button" class="card kli zu${istLied(x) ? ' klied' : ''}" data-zu="${x.id}"><span class="kst">${I('schloss', 26)}</span><span><small>${wasIst(x, k)}</small><b>${x.t}</b><p>${istLied(x) ? 'Erst alle drei Übungen vorspielen' : 'Erst eine andere Übung schaffen'}</p></span></button></li>`)).join('')}</ol>
        ${zug.length ? `<h2 class="sec">Zugaben<small> · nur wenn du magst</small></h2><div class="g2e klist kzugabe">${zug.map((x) => (offen(x) ? karte(x) : `<div class="card kli zu"><span class="kst">${I('schloss', 26)}</span><span><b>${x.t}</b><p>Geht auf, wenn du die drei Übungen kannst</p></span></div>`)).join('')}</div>` : ''}${zugabe ? `<h2 class="sec">Dein Konzert<small> · such dir zwei Lieder der Reise dazu aus</small></h2><div class="g2e klist kkonzert">${STEW.filter((x) => istLied(x) && x.welt < i && offen(x)).map(karte).join('')}</div>` : ''}`);
      m.className = 'm-kids'; const sagt = m.querySelector('.wk-pz');
      m.querySelectorAll('[data-zu]').forEach((b) => { b.onclick = () => { const s = { pose: 'denk', text: P.PICO_TEXTE[istLied(STEW.find((x) => x.id === b.dataset.zu)) ? 'st_song_zu' : 'st_zu'][0] }; sagt.innerHTML = `${pico(s.pose)}<p role="status">${s.text}</p>`; sagt.classList.add('da'); P.sag(s.text); const d = insel(i, STEW).find((x) => offen(x) && !sitzt(x)), z = d && m.querySelector(`a[href="#k-lied-${d.id}"]`); if (z) { m.querySelectorAll('.leuchtet').forEach((e) => e.classList.remove('leuchtet')); void z.offsetWidth; z.classList.add('leuchtet'); } }; });
    }
    function wolkeninsel(i) {
      const st = P.weltStand(hilfeW())[i], w = st.w; if (st.spaeter || !wolkenAuf()) { location.hash = '#wolken'; return; } wahlWolke = i;
      const r = P.pico.sag('world_selected', { In: w.In, Akk: w.Akk, vorAkk: i ? P.WOLKEN[i - 1].akk : '', offen: st.offen, geschafft: st.geschafft, aktiv: i === hilfeW().aktiv });
      const was = (x) => (sitzt(x) ? 'Sitzt' : stars(x.id) === GEUEBT ? (reif(x) ? 'Heute ohne Licht zeigen' : 'Morgen ohne Licht zeigen') : stars(x.id) ? 'Übe ich noch' : '');
      const zugabe = i === P.WOLKEN.length - 1 && stars(schlusslied(i).id) >= GEUEBT; // Nach dem Konzert klatscht das Publikum
      const m = ctx.shell('weltkarte', `<a class="wk-zur" href="#wolken">${I('zurueck', 20)}Zum Wolkenreich</a>
        <div class="wk-welt">${P.weltBild(w.id, 'wk-wbild', w.emo)}<div><h1>${w.name}</h1><p>${w.text}</p><div class="wk-fs"><span>Fortschritt</span><i style="--p:${st.done / st.n * 100}%"></i><small>${st.done} / ${st.n} geübt</small></div></div></div>
        <div class="kpico wk-pz">${pico(r.pose)}<p>${r.text}</p></div>${w.id === 'sternwarte' && st.offen ? '<p class="khand kfernrohr"><span aria-hidden="true">🔭</span><span>Schau mal durchs Fernrohr: Da oben kreisen sechs Planeten!</span></p>' : ''}
        <ol class="g2e klist wk-missionen">${st.alle.map((x, k) => (offen(x) ? `<li><a class="card kli${istLied(x) ? ' klied' : ''}" href="#k-lied-${x.id}"><span class="kst">${x.st}</span><span><small>${was(x) ? `<em class="kuebe">${was(x)}</em> · ` : ''}${wasIst(x, k)}</small><b>${x.t}</b><p>${x.s}</p></span>${sterne(stars(x.id))}</a></li>` : `<li><button type="button" class="card kli zu${istLied(x) ? ' klied' : ''}" data-zu="${x.id}"><span class="kst">${I('schloss', 26)}</span><span><small>${wasIst(x, k)}</small><b>${x.t}</b><p>${istLied(x) ? 'Erst alle drei Übungen mit zwei Sternen' : 'Erst eine andere Übung schaffen'}</p></span></button></li>`)).join('')}</ol>${zugabe ? `<h2 class="sec">Zugabe!<small> · such dir zwei Lieder für dein Publikum aus</small></h2><div class="g2e klist kzugabe">${WOL.filter((x) => istLied(x) && x.welt < i && offen(x)).map(karte).join('')}</div>` : ''}`);
      m.className = 'm-kids'; const sagt = m.querySelector('.wk-pz');
      m.querySelectorAll('[data-zu]').forEach((b) => { b.onclick = () => { const s = P.pico.sag('cloud_locked', { lied: istLied(WOL.find((x) => x.id === b.dataset.zu)) }); sagt.innerHTML = `${pico(s.pose)}<p role="status">${s.text}</p>`; sagt.classList.add('da'); P.sag(s.text); const d = insel(i).find((x) => offen(x) && stars(x.id) < GEUEBT), z = d && m.querySelector(`a[href="#k-lied-${d.id}"]`); if (z) { m.querySelectorAll('.leuchtet').forEach((e) => e.classList.remove('leuchtet')); void z.offsetWidth; z.classList.add('leuchtet'); } }; });
    }
    function welt(id) {
      const wi = P.WOLKEN.findIndex((w) => w.id === id); if (wi >= 0) { wolkeninsel(wi); return; } const si = P.STERNE.findIndex((w) => w.id === id); if (si >= 0) { planet(si); return; }
      const i = P.WELTEN.findIndex((w) => w.id === id); if (i < 0 || !WEG.some((x) => x.welt === i)) { location.hash = '#weltkarte'; return; }
      const st = P.weltStand(hilfe())[i], w = st.w; wahlWelt = i;
      const r = P.pico.sag('world_selected', { In: w.In, Akk: w.Akk, vorAkk: i ? P.WELTEN[i - 1].akk : '', offen: st.offen, geschafft: st.geschafft, aktiv: i === naechste().welt });
      const m = ctx.shell('weltkarte', `<a class="wk-zur" href="#weltkarte">${I('zurueck', 20)}Zur Weltkarte</a>
        <div class="wk-welt">${P.weltBild(w.id, 'wk-wbild')}<div><h1>${w.name}</h1><p>${w.text}</p><div class="wk-fs"><span>Fortschritt</span><i style="--p:${st.n ? st.done / st.n * 100 : 0}%"></i><small>${st.done} / ${st.n} geschafft${st.neu ? `, ${st.neu} neu` : ''}</small></div></div></div>
        <div class="kpico wk-pz">${pico(r.pose)}<p>${r.text}</p></div>
        <ol class="g2e klist wk-missionen">${st.alle.map((x, k) => { const was = wasIst(x, k); return offen(x) ? `<li><a class="card kli${x.art === 'lied' ? ' klied' : ''}" href="#k-lied-${x.id}"><span class="kst">${x.st}</span><span><small>${kuer(x) ? '<em class="kneuzeichen">Neu</em> ' : ''}${was}</small><b>${x.t}</b><p>${x.s}</p></span>${sterne(stars(x.id))}</a></li>` : `<li><button type="button" class="card kli zu${x.art === 'lied' ? ' klied' : ''}" data-zu="${x.id}"><span class="kst">${I('schloss', 26)}</span><span><small>${was}</small><b>${x.t}</b><p>Erst „${zuerst(x).t}“ schaffen</p></span></button></li>`; }).join('')}</ol>`);
      m.className = 'm-kids';
      // Tipp auf eine gesperrte Aufgabe: Pico erklärt es, und die Aufgabe, die zuerst dran ist, leuchtet auf
      const sagt = m.querySelector('.wk-pz'), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
      m.querySelectorAll('[data-zu]').forEach((b) => { b.onclick = () => {
        const z = m.querySelector(`a[href="#k-lied-${zuerst(WEG.find((x) => x.id === b.dataset.zu)).id}"]`); if (!z) return;
        const r = P.pico.sag('task_locked'); sagt.innerHTML = `${pico(r.pose)}<p role="status">${r.text}</p>`; sagt.classList.add('da'); P.sag(r.text);
        m.querySelectorAll('.leuchtet').forEach((e) => e.classList.remove('leuchtet')); void z.offsetWidth; z.classList.add('leuchtet'); z.scrollIntoView({ block: 'center', behavior: ruhig ? 'auto' : 'smooth' });
      }; });
    }

    /* ---------- Alle Lieder ---------- */
    function lieder() {
      ctx.shell('lieder', `<div class="hd"><h1>Lieder</h1><p>${klein() ? 'Alle deine Lieder. Jedes hat drei Sterne.' : 'Die Lieder aus den Welten und Lieder zum freien Spielen. Jedes hat drei Sterne.'}</p></div>
        ${special(P.fest())}
        ${sterneAuf() ? `<h2 class="sec">Sternenreise<small> · Abschlusssongs</small></h2><div class="g2e klist">${STEW.filter(istLied).map(karte).join('')}</div>` : ''}
        ${wolkenAuf() ? `<h2 class="sec">Wolkenreich<small> · Abschlusssongs</small></h2><div class="g2e klist">${WOL.filter(istLied).map(karte).join('')}</div>` : ''}
        ${P.weltStand(hilfe()).filter((s) => !s.spaeter).map(({ w, i }) => `<h2 class="sec">${w.name}<small> · ${w.kurz}</small></h2><div class="g2e klist">${ST.filter((x) => !x.wolke).filter((x) => (x.art === 'lied' && x.welt === i) || (x.frei && !x.fest && !x.extra && x.ab === i)).map(karte).join('')}</div>`).join('')}`);
    }

    const reihe = (x) => (x.stern ? P.STERNE : x.wolke ? P.WOLKEN : P.WELTEN), zumOrt = (x) => (x.stern ? 'Zum Planeten' : 'Zur Insel'), naechsterOrt = (x) => (x.stern ? 'Nächster Planet' : 'Nächste Insel');
    const zurueckZu = (x) => (x.teil ? '#k-lied-' + x.teil : x.extra ? '#spiele' : x.frei ? '#lieder' : '#k-welt-' + reihe(x)[x.welt].id);
    // Nach einem Erfolg geht es direkt weiter: die nächste offene Aufgabe auf dem Weg
    const danach = (x) => { if (x && x.wolke) return danachWolke(x); if (!x || x.frei || stars(x.id) < 1 || flugreif()) return null; const n = WEG.slice(WEG.indexOf(x) + 1).find((y) => offen(y) && stars(y.id) < 1 && !kuer(y)) || naechste(); return n !== x && offen(n) && stars(n.id) < 1 ? n : null; };
    const weiter = (n) => { const h = '#k-lied-' + n.id; if (location.hash === h) lied(n.id); else location.hash = h; };

    /* ---------- Ein Lied spielen ---------- */
    // Sternenreise: nur so viele Tasten wie nötig, damit sie auch am iPhone groß genug bleiben. Ränder immer auf weißen Tasten
    const weite = (song) => { const l = song.notes.map((n) => n.m); let a = Math.min(60, ...l), b = Math.max(72, ...l); if (a < 57) a = 41; while (!P.isWhite(a)) a--; while (!P.isWhite(b)) b++; return [a, b]; };
    function lied(id, o = {}) {
      const x = ST.find((y) => y.id === id); if (!x || !offen(x)) { location.hash = '#start'; return; } if (x.stern && vorher(x, o)) return; if (x.typ === 'erfinden') { erfinden(x); return; } if (x.typ === 'runden') { runden(x); return; } if (x.typ) { spiel(x.id, x); return; }
      const song = P.build({ id: 'kid-' + x.id, title: x.t, by: '', lv: '', ch: '', ...(x.bau ? bauSong(x.bau) : x.song), notes: undefined }); if (x.tr) song.notes.forEach((n) => { n.m += x.tr; });
      const kl = klein(); if (kl) song.notes.forEach((n) => { n.f = 0; }); // jeder Finger ist richtig
      const solo = x.antwort && !o.stelle ? x.antwort : x.solo && !o.stelle ? soloToene().map((n) => ({ ...n, b: n.b + x.solo })) : null;
      // Wolkenreich: welcher Schritt dran ist. kann = Überholspur, das Entdecken entfällt. frei = sitzt schon oder wartet auf morgen
      const stuf = !!x.wolke, schritt = stuf ? (o.kann && !stars(x.id) ? 2 : schrittVon(x)) : 0, frei2 = stuf && (sitzt(x) || (schritt === SITZT && !reif(x))), stelle0 = stuf && o.stelle ? o.stelle : null; if (stelle0) nurStelle(song, stelle0);
      const tk = stuf && schritt >= taktAb(x), imTakt = stuf ? tk && !stelle0 : !!x.takt, alt0 = o.nochmal || stelle0 || o.kann ? null : P.punktFuer('#k-lied-' + id), alt = stuf && alt0 && (alt0.schritt !== schritt || !!alt0.flow !== imTakt) ? null : alt0;
      const bpm = o.bpm || (x.stern ? (x.tempo || [80])[0] : 0) || Math.max(50, Math.round(song.bpm * (stuf && x.takt && schritt === 2 ? .65 : .8) / 5) * 5);
      ctx.app.innerHTML = '<div class="full"></div>';
      const opt = {};
      const flow = alt ? !!alt.flow : o.flow != null ? o.flow : imTakt, zurueck = zurueckZu(x);
      const nurNoten = !!x.noten && (schritt > 1 || !!x.stern) && !stelle0, S = P.studio(ctx.app.firstElementChild, song, { onEvent: (t, d) => opt.onEvent && opt.onEvent(t, d), kids: true, solo, sheet: !!x.noten || !!x.blatt, liedblatt: !!x.stern && !!x.noten, tipp: !!x.stern && !stelle0, blind: nurNoten, noNames: nurNoten, tiere: kl || !!x.frei || (!x.wolke && x.welt < 3), oct: 2, dunkel: !stuf || stelle0 ? 0 : x.stern ? (tk ? 3 : 4) : frei2 ? 1 : [0, 0, 1, 3][schritt], tasten: x.stern ? weite(song) : kl && song.notes.every((n) => n.m >= 60 && n.m <= 71) ? [60, song.notes.some((n) => n.m > 69) ? 71 : 69] : null, hand: o.nur || x.hand || 'r', bpm, flow, punkt: alt, title: x.st + ' ' + x.t, sub: o.idee ? 'Vorspielen: ' + o.idee : stelle0 ? (x.stern ? 'Deine Kniffelstelle, mit Licht' : 'Die knifflige Stelle, mit Licht') : stuf ? (sitzt(x) ? 'Das sitzt schon. Spiel es, so oft du magst' : frei2 ? 'Üben. Den dritten Stern gibt es morgen' : `Schritt ${schritt} von 3: ${SCHRITT(x)[schritt - 1]}`) : flow ? 'Im Takt: spiel mit, wenn die Töne unten ankommen' : 'Drück die leuchtende Taste', back: () => { location.hash = zurueck; }, onDone: (pct) => (stelle0 ? stelleFertig(S, x, o) : stuf ? ergebnisSchritt(S, x, pct, schritt, o) : ergebnis(S, x, pct)) });
      ctx.setLive(S);
      // Pico im Kopf der Lektion: kurze Motivation zum Start, dann leise im Hintergrund
      const coach = S.coach = P.pico.coach(ctx.app.querySelector('.shead')), stopS = S.stop; S.stop = () => { coach.stop(); stopS(); };
      // Entdecken: Bei einer neuen Station erklärt Pico zuerst die eine neue Sache, mit Anhören oder direkt los
      const ln = lern(x), ks = S.kid = { hilfen: alt ? +alt.hilfen || 0 : 0, fehler: alt ? +alt.fehler || 0 : 0 }, stelle = S.punkt, hoer = () => { const d = ctx.app.querySelector('.demo'); if (d) d.click(); };
      S.punkt = () => { if (stelle0) return null; const p = stelle(); if (p) { p.t = x.t; Object.assign(p.d, ks); if (stuf) p.d.schritt = schritt; } return p; };
      const hb = !K().hb && !alt && !o.hoer && song.notes.some((n) => P.istB(n.m) && (x.hand === 'b' || n.h === (x.hand || 'r'))) ? HB_LIED + ' ' + HB : ''; if (hb) { K().hb = 1; P.save(); }
      const an = stuf && schritt > 1 && !stelle0 ? P.pico.sag('step_started', { stern: !!x.stern, takt: tk, noten: nurNoten, haende: x.hand === 'b', schritt, wieder: sitzt(x), morgen: frei2 }) : null;
      if (an && !hb) {
        if (alt || frei2 || o.nochmal || o.kann || o.bereit) { coach.show(an, 5200); P.sag(an.text); } else {
          S.over.className = 'over on'; S.over.innerHTML = `<div class="card res kres kintro">${wegPunkte(x, false)}<div class="kpico">${pico(an.pose)}<p>${an.text}</p></div><div class="row"><button class="btn" data-i="los">Los geht’s</button></div></div>`; P.sag(an.text);
          S.over.onclick = (e) => { if (!e.target.closest('[data-i]')) return; S.over.className = 'over'; S.over.innerHTML = ''; S.over.onclick = null; P.still(); S.zeichne(); };
        }
      } else if ((ln.neu && !stars(x.id) && !o.nochmal && !alt) || hb) {
        const neu = [ln.neu && !stars(x.id) ? ln.neu : '', hb].filter(Boolean).join(' ');
        S.over.className = 'over on';
        S.over.innerHTML = `<div class="card res kres kintro"><div class="kpico">${pico('hallo')}<p><b>Neu:</b> ${neu}</p></div><div class="row"><button class="btn2" data-i="hoer">${I('ton', 22)}Erst anhören</button><button class="btn" data-i="los">Los geht’s</button></div>${stuf && !stars(x.id) ? '<div class="row"><button class="btn2 kkann2" data-i="kann">' + (x.stern ? 'Ich probiere es gleich ohne Tipp' : 'Ich probiere es gleich ohne Licht') + '</button></div>' : ''}${x.teile ? `<div class="row kteile">${x.teile.map((t, i) => `<a class="btn2" href="#k-lied-${t}">Teil ${i + 1} üben</a>`).join('')}</div>` : ''}</div>`;
        P.sag(neu);
        S.over.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; S.over.className = 'over'; S.over.innerHTML = ''; S.over.onclick = null; P.still(); if (b.dataset.i === 'kann') { S.stop(); lied(x.id, { kann: true }); } else if (b.dataset.i === 'hoer') hoer(); else { const r = x.stern ? { pose: 'hallo', text: P.PICO_TEXTE.st_tipp[0] } : P.pico.sag('lesson_started', { flow }); coach.show(r, x.stern ? 6000 : 3200); if (x.stern) P.sag(r.text); } };
      } else { const start = P.pico.sag('lesson_started', { flow, neu: !stars(x.id) && !o.nochmal }); coach.show(start, 4200); if (!o.hoer) P.sag(start.text); if (o.hoer) setTimeout(hoer, 600); }
      let serie = 0, erster = true;
      coach.btn.onclick = () => { ks.hilfen++; coach.help(x.stern && !S.st.flow && !stelle0 ? { spiel: 'stern' } : { m: P.input.want.length ? P.input.want[0] : undefined, flow: S.st.flow }); };
      opt.onEvent = (t, d) => {
        if (t === 'correct_note' && !d.flow) P.hilfeAus();
        if (t === 'correct_note') { serie = d.clean ? serie + 1 : 0; if (erster && d.clean) { erster = false; coach.react('correct_note'); } else if (serie && serie % (kl ? 6 : 8) === 0) coach.react('success_streak', { n: serie }, { force: true }); }
        else if (t === 'incorrect_note') { serie = 0; ks.fehler++; if (d.slips >= 3 && d.slips % 3 === 0 && d.want && d.want.length) { ks.hilfen++; coach.react('repeated_trouble', { m: d.want[0] }, { force: true, ms: 5200 }); } else if (d.slips === 1 || d.flow) coach.react('incorrect_note'); }
        else if (t === 'missed_note') serie = 0;
        else if (t === 'late_note') coach.react('late_note');
      };
    }
    /* ---------- Picos Wolkenreich: drei Schritte je Aufgabe, je einen Stern ----------
       1 Entdecken (mit Licht), 2 Üben (Licht nur nach einem Fehler), 3 Zeigen (ohne Licht, frühestens am nächsten Tag).
       Takt-Aufgaben: erst Ton für Ton, dann langsam im Takt, dann im Takt und ohne Licht. Die Inseln behalten ihre bisherigen Regeln.
       Weiter geht es im Wolkenreich mit der Sternzahl der Eltern (Standard zwei, höchstens zwei), zwei Übungen sind immer offen. Der Abschlusssong verlangt genau die gewählte Zahl (Sternenreise: drei). */
    const SITZT = 3, GEUEBT = 2, sitzt = (x) => stars(x.id) >= SITZT, insel = (i, L = WOL) => L.filter((x) => x.welt === i && x.art !== 'lied'), schlusslied = (i, L = WOL) => L.find((x) => x.welt === i && x.art === 'lied'), wegVon = (x) => (x.stern ? STEW : WOL);
    // Eltern können die Freigabe auf 1, 2 oder 3 Sterne stellen. Neue Profile behalten den bisherigen 2-Sterne-Standard.
    const songSterne = () => [1, 2, 3].includes(K().wolkenSterne) ? K().wolkenSterne : 2;
    // Ab so vielen Sternen geht es weiter (nächste Übung und Insel). Nie mehr als zwei: den dritten gibt es erst am nächsten Tag
    const weiterAb = (x) => (x.stern ? GEUEBT : Math.min(GEUEBT, songSterne()));
    const wolkenSterneOption = () => { const n = songSterne(); return '<div class="opt kweg"><div><b id="ko-wolkenSterne">Sterne zum Weiterkommen</b><p>' + (n === 3 ? 'Nächste Übung und Insel ab 2 Sternen, der Abschlusssong erst mit 3 Sternen in jeder Übung.' : 'Nächste Übung, Abschlusssong und nächste Insel ab ' + n + ' ' + (n === 1 ? 'Stern' : 'Sternen') + '.') + '</p></div><div class="seg" role="group" aria-labelledby="ko-wolkenSterne">' + [1, 2, 3].map((x) => '<button type="button" data-songsterne="' + x + '" aria-pressed="' + (x === n) + '">' + x + ' ' + (x === 1 ? 'Stern' : 'Sterne') + '</button>').join('') + '</div></div>'; };
    // Ab welchem Schritt es im Takt gilt: im Wolkenreich ab dem zweiten bei Takt-Aufgaben, auf der Sternenreise immer beim Vorspielen
    const taktAb = (x) => (x.stern ? (x.typ ? 9 : 3) : x.takt ? 2 : 9);
    const inselnFertig = () => pflicht(WEG).every((x) => stars(x.id) >= 1);
    const wolkenAuf = () => !klein() && (!!K().offen || WOL.some((x) => roh(x.id) >= 1) || inselnFertig());
    // Der Abflug wird verdient. „Alle Lieder offen“ öffnet die Wolkenkarte zum Stöbern, der Weg bleibt auf den Inseln
    const flugreif = () => !klein() && !K().flug && inselnFertig();
    // Sternenreise: auf, wenn jede Wolkenaufgabe geübt und das Konzert gespielt ist
    const wolkenFertig = () => inselnFertig() && WOL.every((x) => stars(x.id) >= GEUEBT), sterneAuf = () => !klein() && (!!K().offen || STE.some((x) => roh(x.id) >= 1) || wolkenFertig()), raketenreif = () => !klein() && !K().rakete && wolkenFertig();
    const wolkeOffen = (x) => {
      const L = wegVon(x); if (!(x.stern ? sterneAuf() : wolkenAuf())) return false; if (K().offen || stars(x.id) >= 1) return true;
      const l = insel(x.welt, L); if (x.zugabe) return l.every((y) => stars(y.id) >= GEUEBT); if (x.art === 'lied') return l.every((y) => stars(y.id) >= (x.stern ? SITZT : songSterne()));
      // Die nächste Insel beginnt schon, während die vorige auf morgen wartet: erst ihre erste Übung, nach dem Abschlusssong zwei zugleich
      if (x.welt && !insel(x.welt - 1, L).every((y) => stars(y.id) >= weiterAb(y))) return false;
      const plaetze = x.welt && stars(schlusslied(x.welt - 1, L).id) < weiterAb(x) ? 1 : 2 + l.filter((y) => stars(y.id) >= weiterAb(y)).length;
      return l.indexOf(x) < plaetze;
    };
    // reif: Der zweite Stern ist von gestern oder älter, heute geht der dritte
    const reif = (x) => ((K().reif || {})[x.id] || '') < P.day(), schrittVon = (x) => Math.min(SITZT, stars(x.id) + 1);
    // Zuerst das von gestern ohne Licht (zugleich das Aufwärmen), dann Neues. Nichts davon: null, dann geht es morgen weiter
    const dran = (L) => (!(L === STEW ? sterneAuf() : wolkenAuf()) ? null : L.find((x) => stars(x.id) === GEUEBT && reif(x)) || L.find((x) => stars(x.id) === 1 && weiterAb(x) > 1) || L.find((x) => wolkeOffen(x) && stars(x.id) < 1) || L.find((x) => stars(x.id) === 1) || null), wolkeDran = () => dran(WOL);
    // Niemand hängt fest: ab zwei Fehlversuchen im selben Schritt übt Pico die knifflige Stelle, ab drei ist die Grenze 20 Punkte milder, ab sechs reicht Durchspielen
    const fehlt = (x, n) => (K().fehl || {})[x.id + '@' + n] || 0, grenze = (x, n) => (n === 1 || fehlt(x, n) >= 6 ? 0 : (x.stern && n >= SITZT ? (x.typ ? 80 : 60) : x.grenze || (x.typ || x.takt ? 60 : 80)) - (fehlt(x, n) >= 3 ? 20 : 0));
    // Ein Durchgang ist fertig. Sterne gehen nie verloren. Wer den ersten Schritt überspringt und danebenliegt, hat die Aufgabe trotzdem entdeckt
    const werte = (x, schritt, pct, echt, passt = true) => {
      const vor = stars(x.id), dran = schritt < SITZT || reif(x), gut = echt && passt && pct >= grenze(x, schritt), neu = !echt ? vor : Math.max(vor, gut && dran ? schritt : Math.min(1, schritt));
      if (echt) { if (!gut && passt && vor < schritt) (K().fehl = K().fehl || {})[x.id + '@' + schritt] = fehlt(x, schritt) + 1; if (neu === GEUEBT && vor < GEUEBT) (K().reif = K().reif || {})[x.id] = P.day(); K().stars[x.id] = Math.max(roh(x.id), neu); }
      return { gut, neu, vor, schwer: echt && !gut && vor < SITZT && fehlt(x, schritt) >= 2 };
    };
    // Was nach dieser Aufgabe kommt. Erst ab der gewählten Sternzahl (höchstens zwei), sonst übt das Kind hier weiter
    const danachWolke = (x) => { if (stars(x.id) < weiterAb(x)) return null; const n = dran(wegVon(x)); return n && n !== x ? n : null; };
    const SCHRITT = (x) => (x.stern && x.typ !== 'erfinden' ? (x.typ ? ['Erarbeiten, mit Tipp-Knopf', 'Können, ohne Tipp', 'Vorspielen, ohne Tipp'] : ['Erarbeiten, mit Tipp-Knopf', 'Können, ohne Tipp', 'Vorspielen, im Takt']) : x.typ ? x.typ === 'erfinden' ? ['Ausprobieren', 'Dein Stück finden', 'Vorspielen'] : x.typ !== 'echo' ? ['Entdecken, mit Leuchttasten', 'Üben, nur mit Noten', 'Zeigen, nur mit Noten'] : ['Entdecken, mit Licht', 'Üben, nach Gehör', 'Zeigen, nach Gehör'] : x.takt ? ['Entdecken, Ton für Ton', 'Üben, langsam im Takt', 'Zeigen, im Takt ohne Licht'] : x.noten ? ['Entdecken, mit Licht', 'Üben, nur mit Noten', 'Zeigen, nur mit Noten'] : ['Entdecken, mit Licht', 'Üben, Licht nur als Hilfe', 'Zeigen, ohne Licht']);
    const wegPunkte = (x, ende = true) => { const n = stars(x.id); return `<ol class="${ende ? 'ksterne ' : ''}kschritte" aria-label="${n} von 3 Schritten geschafft">${(x.stern ? ['Erarbeiten', 'Können', 'Vorspielen'] : ['Entdecken', 'Üben', 'Zeigen']).map((t, i) => `<li class="${i === n ? 'jetzt' : ''}"><i class="${i < n ? 'on' : ''}">${I('stern', 30, true)}</i>${t}</li>`).join('')}</ol>`; };
    // Knifflige Stelle: zwei Takte, zweimal hintereinander, mit Licht
    const nurStelle = (song, [a, b]) => { const t = song.beats || 4, von = (song.pick || 0) + (a - 1) * t - (a === 1 ? song.pick || 0 : 0), bis = (song.pick || 0) + b * t, l = song.notes.filter((n) => n.b >= von - .01 && n.b < bis - .01), w = (b - a + 1) * t; song.notes = [0, 1].flatMap((k) => l.map((n) => ({ ...n, b: n.b - von + k * w }))); song.end = 2 * w; song.pick = 0; song.chords = []; song.parts = null; song.griffe = false; };
    const stelleVon = (x) => { const h = (P.s.songs['kid-' + x.id] || {}).hart; return h && h[1] ? [h[0], h[1]] : [1, 2]; };
    function stelleFertig(S, x, o = {}) {
      const r = P.pico.sag('spot_done'); if (S.coach) S.coach.ruhe(); S.over.className = 'over on';
      S.over.innerHTML = `<div class="card res kres"><h2>Stelle geübt!</h2><div class="kpico">${pico(r.pose)}<p>${r.text}</p></div><div class="row"><button class="btn2" data-x="stelle">Stelle noch mal</button><button class="btn" data-x="ganz">Jetzt alles</button></div></div>`; P.sag(r.text);
      S.over.onclick = (e) => { const b = e.target.closest('[data-x]'); if (!b) return; S.stop(); lied(x.id, b.dataset.x === 'stelle' ? { nochmal: true, stelle: o.stelle || stelleVon(x), nur: o.nur, bpm: o.bpm } : { nochmal: true, direkt: true }); };
    }
    function ergebnisSchritt(S, x, pct, schritt, o = {}) {
      const echt = S.echt() >= .8, flow = S.st.flow, ks = S.kid || { hilfen: 0, fehler: 0 }, L = LOG(x.id + (flow ? '@t' : '')), vorher = L.last, ln = lern(x), hat = stars(x.id), wieder = hat >= SITZT, heute = hat === GEUEBT && !reif(x);
      const w = werte(x, schritt, pct, echt, schritt < taktAb(x) || flow), { gut, neu } = w; if (echt) merkLog(L, { pct, flow, fehler: ks.fehler, vorher, neu: gut ? neu : 0 }); P.save();
      const fertig3 = neu >= SITZT, sticker = !hat && neu > 0, nun = danachWolke(x), pau = genug(), tippt = !echt && P.input.src === 'touch', spaet = echt && !gut && flow && (S.st.spaet || 0) >= 2;
      const r = !echt ? P.pico.sag('lesson_completed', { echt }) : heute && gut ? P.pico.sag('step_started', { stern: !!x.stern, morgen: true }) : P.pico.sag('step_done', { stern: !!x.stern, gut, schritt, takt: !!x.takt || (!!x.stern && flow), lied: x.art === 'lied', schwer: w.schwer, wieder: wieder && gut, spaet, warten: !gut && schritt >= taktAb(x) && !flow }); if (S.coach) S.coach.ruhe();
      const h = !echt ? 'Toll probiert!' : gut ? (wieder || heute ? 'Super gespielt!' : fertig3 ? 'Das sitzt!' : schritt === 1 ? (x.stern ? 'Erarbeitet!' : 'Entdeckt!') : 'Gut geübt!') : 'Fast!', punkte = `${Math.floor(pct / 10)} von 10 Punkten.`;
      const p = !echt ? (S.echt() > 0 ? 'Sterne gibt es, wenn du alles von vorn bis hinten auf deinem Keyboard spielst.' : 'Sterne gibt es, wenn du auf deinem Keyboard spielst.') : schritt === 1 ? '' : punkte;
      const text = r.text + (pau ? ' ' + pau : ''), weiter1 = echt && neu === 1 && (gut || !hat), stelle = w.schwer && !x.takt && !x.stern, lahm = echt && !gut && (x.takt || x.stern) && flow, kannKniffel = !!x.stern && echt && !flow && takteVon(x) >= 4, kniffelt = kannKniffel && !heute && !wieder && (schritt === 1 ? ks.fehler + (S.st.tipps || 0) > 0 : !gut);
      const haupt = kniffelt ? ['kniffel', 'Kniffelstelle wählen'] : weiter1 ? ['schritt', x.stern ? 'Jetzt ohne Tipp' : 'Jetzt üben'] : stelle ? ['stelle', 'Stelle üben'] : lahm ? ['lahm', 'Langsamer im Takt'] : nun ? ['weiter', nun.welt !== x.welt ? naechsterOrt(x) : istLied(nun) ? 'Zum Abschlusssong' : 'Nächste Übung'] : tippt ? ['ein', 'Keyboard verbinden'] : ['nochmal', 'Noch mal'];
      S.over.className = 'over on';
      S.over.innerHTML = `<div class="card res kres${gut && fertig3 ? ' k3' : ''}">${wegPunkte(x)}<h2>${h}</h2>${p ? `<p>${p}</p>` : ''}${gut && fertig3 && !wieder && ln.kann ? `<p class="kkannjetzt">Das kannst du jetzt: <b>${ln.kann}</b></p>` : ''}${sticker ? `<div class="kneu"><span>${x.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(r.pose)}<p>${text}</p></div><div class="row">${haupt[0] === 'weiter' ? '' : '<button class="btn2" data-x="karte">' + zumOrt(x) + '</button>'}${kannKniffel && !kniffelt ? '<button class="btn2" data-x="kniffel">Kniffelstelle</button>' : ''}${haupt[0] === 'nochmal' ? '' : `<button class="btn2" data-x="nochmal">${kniffelt && weiter1 ? 'Weiter ohne Tipp' : 'Noch mal'}</button>`}<button class="btn" data-x="${haupt[0]}">${haupt[1]}</button></div></div>`;
      P.sag(text + (sticker ? ' Du hast einen neuen Sticker.' : ''));
      S.over.onclick = (ev) => { const b = ev.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; if (a === 'ein') { P.inputSheet(); return; } if (a === 'kniffel') { kniffel(S, x, w.schwer); return; } S.stop(); if (a === 'weiter') weiter(nun); else if (a === 'karte') location.hash = zurueckZu(x); else if (a === 'stelle') lied(x.id, { nochmal: true, stelle: stelleVon(x) }); else if (a === 'lahm') lied(x.id, { nochmal: true, direkt: true, bpm: Math.max(40, S.st.bpm - 10) }); else lied(x.id, { nochmal: true, direkt: true, ...(x.stern && flow ? { bpm: S.st.bpm, idee: o.idee } : {}) }); };
    }

    // Lernerfolg bewerten. 1 Stern: geschafft, auch mit Hilfe. 2: weitgehend allein. 3: sehr sicher oder sicher wiederholt.
    // Takt-Stationen geben im Warte-Modus nur den ersten Stern, ihre Fähigkeit ist ja der Takt.
    const bewerte = (L, o) => {
      const { pct, flow, hilfen, takt } = o;
      if (flow) return pct >= 85 || (pct >= 75 && L.gutT >= 1) ? 3 : pct >= 65 ? 2 : pct >= 40 ? 1 : 0;
      let n = 1; if (pct >= 75 && hilfen <= 1) n = 2; if ((pct >= 90 && !hilfen) || (pct >= 80 && L.gut >= 1)) n = 3; return takt ? 1 : n;
    };
    // Was Pico am Ende sagt, hängt vom echten Verhalten ab: besser als zuletzt, ganz allein, nicht aufgegeben
    const verhalten = (o) => (o.vorher != null && o.pct >= o.vorher + 15 && o.vorher < 90 ? 'besser' : o.fehler >= 6 && o.neu ? 'dran' : !o.hilfen && o.pct >= 90 ? 'allein' : null);
    // Auf dem kleinen Weg nennt Pico keine Punkte („Letztes Mal 6, jetzt 9“)
    const ohnePunkte = (art) => (klein() && art === 'besser' ? null : art);
    const merkLog = (L, o) => { L.n++; if (o.pct >= 75) { if (o.flow) L.gutT++; else L.gut++; } if (o.fehler >= 6 && o.neu) K().zaeh = 1; if (o.vorher != null && o.pct >= o.vorher + 15 && o.vorher < 90) K().besser = 1; L.last = o.pct; };
    function ergebnis(S, x, pct) {
      const echt = S.echt() >= .8, flow = S.st.flow, alt = stars(x.id), L = LOG(x.id + (flow ? '@t' : '')), ks = S.kid || { hilfen: 0, fehler: 0 }, vorher = L.last, ln = lern(x);
      const kl = klein(), neu = echt ? bewerte(L, { pct, flow, hilfen: ks.hilfen, takt: x.takt }) : 0;
      const art = echt ? ohnePunkte(verhalten({ pct, vorher, fehler: ks.fehler, hilfen: ks.hilfen, neu })) : null;
      if (echt) merkLog(L, { pct, flow, fehler: ks.fehler, vorher, neu });
      const best = Math.max(alt, neu); K().stars[x.id] = best; P.save();
      const sticker = alt === 0 && best > 0, leicht = echt && ((!flow && pct < 50) || (flow && pct < 65 && L.n >= 2));
      const h = !echt ? 'Toll probiert!' : neu === 3 ? 'Wow, ganz sicher!' : neu === 2 ? 'Super gespielt!' : neu === 1 ? 'Geschafft!' : 'Gut mitgespielt!';
      const p = !echt ? (S.echt() > 0 ? 'Sterne gibt es, wenn du alles von vorn bis hinten auf deinem Keyboard spielst.' : 'Sterne gibt es, wenn du auf deinem Keyboard spielst.') : kl ? 'Das ganze Lied, von vorn bis hinten.' : vorher != null && pct >= vorher && pct > 0 ? `Letztes Mal ${Math.floor(vorher / 10)}, heute ${Math.floor(pct / 10)} von 10 Punkten.` : pct < 50 ? (flow ? 'Du hast bis zum Ende mitgespielt.' : 'Du hast bis zum Ende gespielt.') : `${Math.floor(pct / 10)} von 10 Punkten.`;
      const pc = P.pico.sag('lesson_completed', { echt, sterne: neu, station: sticker, art: leicht && !neu ? 'leichter' : art, alt: vorher == null ? '' : Math.floor(vorher / 10), jetzt: Math.floor(pct / 10) }); if (S.coach) S.coach.ruhe(); if (echt && flow && !kl && pct < 65 && (S.st.spaet || 0) >= 2) Object.assign(pc, P.pico.sag('too_late'));
      const abflug = flugreif() && !x.frei; if (abflug) Object.assign(pc, P.pico.sag('fly'));
      const tipp = best >= 3 ? 'Alle drei Sterne. Du bist ein echter Profi!' : x.takt && !flow ? 'Im Takt gibt es mehr Sterne.' : flow ? 'Spiel es noch mal im Takt, du wirst jedes Mal sicherer.' : best === 1 ? 'Den zweiten Stern gibt es, wenn du es fast allein schaffst.' : 'Den dritten Stern gibt es, wenn es noch einmal so sicher klappt.';
      const pau = genug(), nun = danach(x), tippt = !echt && P.input.src === 'touch';
      S.over.className = 'over on';
      S.over.innerHTML = `<div class="card res kres${echt && neu === 3 ? ' k3' : ''}">${sterne(echt ? neu : 0, 40)}<h2>${h}</h2><p>${p}</p>${echt && neu && ln.kann ? `<p class="kkannjetzt">Das kannst du jetzt: <b>${ln.kann}</b></p>` : ''}${sticker ? `<div class="kneu"><span>${x.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(pc.pose)}<p>${pc.text}${echt && best < 3 ? ` <span class="kweiter">${tipp}</span>` : ''}${pau ? ' ' + pau : ''}</p></div><div class="row">${nun ? '' : `<button class="btn2" data-x="karte">${x.teil ? 'Zum ganzen Lied' : x.extra ? 'Zu den Spielen' : x.frei ? 'Zu den Liedern' : 'Zur Welt'}</button>`}${leicht ? `<button class="btn2" data-x="leicht">${flow ? 'Langsamer im Takt' : 'Erst anhören, dann spielen'}</button>` : ''}${(best >= 2 || x.takt) && !flow && !kl ? '<button class="btn2" data-x="takt">Im Takt</button>' : ''}<button class="${nun || tippt || abflug ? 'btn2' : 'btn'}" data-x="nochmal">Noch mal</button>${abflug ? '<button class="btn" data-x="flug">Abflug!</button>' : nun ? '<button class="btn" data-x="weiter">Nächste Aufgabe</button>' : tippt ? '<button class="btn" data-x="ein">Keyboard verbinden</button>' : ''}</div></div>`;
      P.sag(pc.text + (sticker ? ' Du hast einen neuen Sticker.' : '') + (pau ? ' ' + pau : ''));
      S.over.onclick = (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; if (a === 'ein') { P.inputSheet(); return; } S.stop(); if (a === 'flug') { location.hash = '#wolken'; return; } if (a === 'weiter') { weiter(nun); return; } if (a === 'karte') location.hash = zurueckZu(x); else if (a === 'leicht') lied(x.id, flow ? { nochmal: true, flow: true, bpm: Math.max(40, S.st.bpm - 10) } : { nochmal: true, hoer: true }); else lied(x.id, { nochmal: true, flow: a === 'takt' || (a === 'nochmal' && flow) }); };
    }

    /* ---------- Spiele ---------- */
    function spiele() {
      ctx.shell('spiele', `<div class="hd"><h1>Spiele</h1><p>Kurze Spiele für Ohren und Finger.${klein() ? '' : ' Jedes hat zehn oder acht Runden.'}</p></div><div class="g2e klist"><a class="card kli" href="#k-frei"><span class="kst">🎹</span><span><b>Frei spielen</b><p>Ausprobieren oder eine Idee von Pico</p></span></a><a class="card kli" href="#k-spiel-mini"><span class="kst">⚡</span><span><b>Mini-Challenge</b><p>Fünf schnelle Runden, ohne Sterne</p></span></a>${games().map((g) => `<a class="card kli" href="#k-spiel-${g.id}"><span class="kst">${g.st}</span><span><b>${g.t}</b><p>${g.s}${!klein() && (K().stufe || {})[g.id] ? `<br><small class="kstufe">Stufe ${K().stufe[g.id]} von 3</small>` : ''}</p></span>${sterne(gstars(g.id))}</a>`).join('')}</div>${klein() ? '' : `<h2 class="sec">Extra-Übungen<small> · wenn du mehr magst</small></h2><div class="g2e klist">${ST.filter((x) => x.extra).map(karte).join('')}</div>`}`);
    }
    // Spiele und Spiel-Aufgaben der Weltkarte (typ finden oder echo, eigener Tonvorrat und Rundenzahl)
    function spiel(id, auf, o = {}) {
      // Mini-Challenge: fünf Runden mit Tönen, die das Kind schon kennt, ohne Sterne und ohne Druck
      const MINI = { id: 'mini', t: 'Mini-Challenge', s: 'Fünf schnelle Runden mit Tönen, die du schon kennst', st: '⚡', N: 5, pool: bekannt() };
      const adr = (auf ? '#k-lied-' : '#k-spiel-') + id, alt = o.frisch ? null : P.punktFuer(adr); if (alt && alt.leicht) o = { leicht: true };
      if (id === 'trommel' && !auf) { trommel(); return; }
      const G0 = auf || (id === 'mini' ? MINI : GAMES.find((g) => g.id === id)); if (!G0) { location.hash = '#spiele'; return; }
      // Leichtere Runde nach einem schweren Durchgang: weniger Töne, weniger Runden
      const kl = klein(), G = o.leicht && !kl ? Object.assign({}, G0, { pool: (G0.pool || [60, 62, 64, 65, 67]).slice(0, 3), N: 6 }) : kl && !auf ? { ...G0, pool: bekannt(), N: 5 } : G0, mini = G.id === 'mini';
      const echo = auf ? G.typ === 'echo' : id === 'echo', weg = !!auf && G.typ === 'weg', noten = auf ? G.typ === 'noten' : id === 'noten', N = (G.folgen || []).length || G.N || (echo ? 8 : 10), stuf = !!(auf && auf.wolke), schritt = stuf ? (o.kann && !stars(auf.id) ? 2 : schrittVon(auf)) : 0, hell = !stuf || schritt === 1, typ = auf ? G.typ : id, lage = typ === 'lage', gruppe = typ === 'gruppe', frage = typ === 'frage', back = () => { location.hash = auf && G.extra ? '#spiele' : auf ? '#k-welt-' + reihe(G)[G.welt].id : id === 'mini' ? '#start' : '#spiele'; };
      const merk = mini ? { get: () => 0, set: () => {} } : auf ? { get: () => stars(G.id), set: (v) => { K().stars[G.id] = v; } } : { get: () => gstars(id), set: (v) => { K().games[id] = v; } };
      let hilfen = 0, fehler = 0, gezeigt = false, fertigG = false;
      ctx.app.innerHTML = '<div class="full"></div>'; const root = ctx.app.firstElementChild;
      root.innerHTML = `<div class="studio lite info kids kspiel"><header class="shead"><button class="back" aria-label="Zurück zu den Spielen">${I('zurueck', 22)}</button><div class="ttl"><h1>${G.st} ${G.t}</h1><p class="cnt"></p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen"></button>${window.WER ? WER.mini() : ''}</header><div class="stage"><div class="card say ask"></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), lage ? 48 : 60, lage ? 83 : kl && !noten && !gruppe ? 69 : 72, true); P.kidKeys(kb, (echo || kl || frage) && !lage && !gruppe && !weg);
      const coach = P.pico.coach(root.querySelector('.shead')); let serie = 0, erster = true;
      coach.btn.onclick = () => { hilfen++; if (weg && q) { zeig([q[hit]]); if (!P.liestSelbst) return; } if (noten && q != null) { zeigName(); return; } if (gruppe && q) zeigGruppe(); coach.help(echo || lage || gruppe || frage || weg ? { spiel: echo ? 'echo' : typ } : { m: q == null ? undefined : q }, true); };
      const ask = root.querySelector('.ask'), stat = root.querySelector('.stat'), timers = [], later = (f, ms) => timers.push(setTimeout(f, ms));
      const HILF = kl ? 1 : 2, lvl = !auf && !mini && !o.leicht && !kl ? (K().stufe || {})[id] : 0, pool = G.pool || (lvl ? STUFE_POOL[lvl] : !echo && fertig() >= 5 ? [60, 62, 64, 65, 67, 69, 71] : [60, 62, 64, 65, 67]);
      let da = new Set(), eigen = [], n = 0, ok = 0, q = null, hit = 0, slips = 0, patzer = 0, lock = true, tipp = 0, tippt = false;
      let vorletzt = null; const rnd = (a, not) => { if (a.length === 2) { const m = not != null && not === vorletzt ? a.find((y) => y !== not) : a[Math.floor(Math.random() * 2)]; vorletzt = not; return m; } // zwei Tasten: nicht stur im Wechsel, höchstens zweimal dieselbe
        let m; do { m = a[Math.floor(Math.random() * a.length)]; } while (m === not && a.length > 1); return m; };
      const zeigGruppe = () => { zeig(Object.keys(kb.keys).map(Number).filter((m) => GRUPPE[q].pcs.includes(pc(m)))); };
      const want = () => { if (frage) P.input.want = [60, 62, 64, 65, 67, 69, 71, 72]; else if (gruppe) P.input.want = GRUPPE[q].pcs.filter((x) => !da.has(x)).flatMap((x) => [48 + x, 60 + x, 72 + x]); else if (lage) { const a = q === 'tief' ? 36 : 72; P.input.want = Array.from({ length: 20 }, (_, i) => a + i).filter(P.isWhite); } else if (echo || weg) { P.input.want = [q[hit]]; } else { P.input.want = [q - 12, q, q + 12]; } P.input.size = 1; };
      const zeigName = (stumm) => { const e = ask.querySelector('.knote'); if (!e) return; const [tier, emo] = P.TIER(q); e.hidden = false; e.innerHTML = `${emo} Das ist ein <b>${P.name(q)}</b>, ${P.tierSatz(`${P.name(q)} wie ${tier}`)}.`; if (!stumm) P.hilf('Das ist ein ' + P.name(q) + '.'); };
      const zeig = (list) => { const mk = {}; list.forEach((m) => { mk[m] = { h: 'r', c: P.KC(m) }; }); kb.mark(mk); };
      // „Such den Hasen!“: Auf den Tasten stehen in diesem Spiel keine Tiere. Damit der Hase auch auf dem Bildschirm zu finden ist, zeigt ihn die B-Taste, solange Pico davon spricht
      const hase = (an) => { if (echo || kl || frage || weg) return; [71].forEach((m) => { if (kb.keys[m]) kb.keys[m].lastChild.innerHTML = an ? `<b>${P.tastenName(m)}</b><em>${P.TIER(m)[1]}</em>` : ''; }); };
      // Emma hört die Hilfe auch dort laut, wo sonst nur ein kurzer Text steht: beim zweiten Fehler in derselben Runde. Vorgespielt wird erst, wenn Pico fertig ist
      const hilfLaut = () => { if (P.liestSelbst && ++patzer === 2) { coach.react('help_requested', { spiel: echo ? 'echo' : typ }, { force: true, ms: 5200, laut: true }); return true; } return false; };
      const danachVor = (f, ms) => { const w = () => (P.hilfeLaut() ? later(w, 120) : f()); later(w, ms); };
      const vorspielen = () => { P.hilfeAus(true); lock = true; P.input.deaf = true; kb.mark({}); stat.textContent = 'Hör gut zu'; q.forEach((m, i) => { later(() => { P.audio.tone(m, .55); if (hell || (schritt === 2 && slips > 1)) zeig([m]); }, 300 + i * 650); later(() => kb.mark({}), 300 + i * 650 + 450); }); later(() => { P.input.deaf = false; lock = false; hit = 0; stat.textContent = 'Jetzt du!'; want(); }, 300 + q.length * 650 + 200); };
      const spielVor = (l, danach, s = 'Hör gut zu') => { P.hilfeAus(true); lock = true; P.input.deaf = true; P.input.want = []; stat.textContent = s; l.forEach((m, i) => { later(() => { P.audio.tone(m, .6); zeig([m]); }, 200 + i * 520); later(() => kb.mark({}), 200 + i * 520 + 400); }); later(() => { P.input.deaf = false; danach(); }, 200 + l.length * 520 + 250); };
      const treffer = (l) => { P.hilfeAus(); lock = true; if (tippt) tipp++; tippt = false; if (!slips) { ok++; serie++; if (erster) { erster = false; coach.react('correct_note'); } else if (serie === 4 || serie === 7) coach.react('success_streak', { n: serie }, { force: true }); } stat.textContent = slips ? 'Richtig!' : frage ? stat.textContent : 'Super, gleich gefunden!'; if (l) zeig(l); later(runde, frage ? 1500 : weg ? 1400 : 1000); };
      const daneben = (s) => { slips++; serie = 0; fehler++; stat.textContent = s; if (!hilfLaut() && slips === 1) coach.react('incorrect_note'); };
      // Neue Arten: hoch und tief, Tastengruppen, eigene Antwort
      const rundeNeu = () => {
        if (lage) {
          const hoeren = n <= N / 2, alt = q; q = Math.random() < .5 ? 'tief' : 'hoch'; if (n === 2 || n === N / 2 + 2) q = alt === 'tief' ? 'hoch' : 'tief'; // jede Hälfte enthält beides
          if (!hoeren) { ask.innerHTML = `<div class="kn" style="--kc:#8B74E8"><em>${q === 'tief' ? '🐳' : '🐭'}</em></div><p>${LAGE.spiel[q === 'tief' ? 0 : 1]}</p>`; lock = false; stat.textContent = ''; P.sag(LAGE.spiel[q === 'tief' ? 0 : 1]); want(); return; }
          const l = LAGE[q], m = l[Math.floor(Math.random() * l.length)];
          const vor = () => { P.hilfeAus(true); lock = true; P.input.deaf = true; stat.textContent = 'Hör gut zu'; P.audio.tone(m, 1.1); later(() => { P.input.deaf = false; lock = false; stat.textContent = ''; }, 900); };
          ask.innerHTML = `<p>War das tief oder hoch?</p><div class="klage"><button type="button" data-l="tief"><span aria-hidden="true">🐳</span><b>Tief</b></button><button type="button" data-l="hoch"><span aria-hidden="true">🐭</span><b>Hoch</b></button></div><div class="row"><button class="btn2" data-hear>${I('ton', 22)}Noch mal hören</button></div>`;
          ask.querySelector('[data-hear]').onclick = () => { if (!lock) vor(); };
          ask.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => { if (lock) return; P.practised(); if (b.dataset.l === q) { b.classList.add('gut'); treffer([m]); } else { daneben(q === 'tief' ? 'Hör noch mal: Es brummt.' : 'Hör noch mal: Es piepst.'); if (slips >= HILF) ask.querySelector(`[data-l=${q}]`).classList.add('tipp'); danachVor(vor, 700); lock = true; } }; });
          P.input.want = []; if (n === 1) { P.sag(LAGE.frage); lock = true; later(vor, 2600); } else vor(); return;
        }
        if (gruppe) {
          q = rnd(pool, q); da = new Set(); lock = false; stat.textContent = ''; const g = GRUPPE[q];
          ask.innerHTML = `<div class="kgruppe" aria-hidden="true">${[...g.bild].map((z) => `<i class="${z === '●' ? 's' : 'w'}"></i>`).join('')}</div><p>${g.frage}</p><div class="found">${g.pcs.length > 1 ? g.pcs.map(() => '<i></i>').join('') : ''}</div>`;
          P.sag(g.frage); want(); return;
        }
        const f = rnd(FRAGEN, q); q = f; eigen = [];
        ask.innerHTML = `<p>Pico fragt, du antwortest mit vier Tönen.</p><div class="found kfrage">${f.map((m) => `<i class="on" style="background:${P.KC(m)}"></i>`).join('')}<b aria-hidden="true">?</b></div><div class="found kantwort">${f.map(() => '<i></i>').join('')}<b aria-hidden="true">!</b></div><div class="row"><button class="btn2" data-hear>${I('ton', 22)}Frage noch mal</button></div>`;
        const los = () => { lock = false; eigen = []; ask.querySelectorAll('.kantwort i').forEach((e) => { e.className = ''; e.style.background = ''; }); stat.textContent = 'Jetzt du!'; want(); };
        ask.querySelector('[data-hear]').onclick = () => { if (!lock) spielVor(f, los); }; spielVor(f, los);
      };
      // Eine Taste in den neuen Arten
      const tasteNeu = (m) => {
        if (lage) { if (!P.input.want.length) { kb.press(m, true); return; } const wo = m < 60 ? 'tief' : m >= 72 ? 'hoch' : 'mitte'; kb.press(m, true, wo !== q); if (wo === q) treffer(null); else { daneben(wo === 'mitte' ? `Das ist die Mitte. Geh noch weiter nach ${q === 'tief' ? 'links' : 'rechts'}.` : q === 'tief' ? 'Das war hoch. Tief ist links.' : 'Das war tief. Hoch ist rechts.'); if (slips >= HILF) zeig(q === 'tief' ? [48, 50, 52, 53, 55] : [77, 79, 81, 83]); } return; }
        if (gruppe) {
          const g = GRUPPE[q], gut = g.pcs.includes(pc(m)); kb.press(m, true, !gut);
          if (!gut) { daneben(g.pcs.length > 1 ? (P.isWhite(m) ? 'Das ist eine weiße Taste. Such die schwarzen.' : `Das sind die ${q === 'zwei' ? 'drei. Such die zwei' : 'zwei. Such die drei'}.`) : P.isWhite(m) ? 'Das war ' + P.name(m) + '. Schau auf die schwarzen Tasten.' : 'Fast! Die weiße Taste links daneben.'); if (slips >= HILF) zeigGruppe(); return; }
          if (da.has(pc(m))) return; da.add(pc(m)); const l = ask.querySelectorAll('.found i')[da.size - 1]; if (l) l.className = 'on';
          if (da.size === g.pcs.length) treffer([...da].map((x) => 60 + x)); else want(); return;
        }
        kb.press(m, true); const i = ask.querySelectorAll('.kantwort i')[eigen.length]; if (!i) return; i.className = 'on'; i.style.background = P.KC(m); eigen.push(m); if (eigen.length < 4) return;
        const schluss = pc(m) === 0 ? 'Auf dem C klingt es fertig!' : 'Dein Ende klingt offen. Spannend!'; later(() => spielVor([...q, ...eigen], () => { stat.textContent = schluss; treffer(null); }, 'So klingt euer Stück'), 500); lock = true; P.input.want = [];
      };
      const runde = () => {
        P.hilfeAus(); if (n === N) { ende(); return; } n++; slips = patzer = 0; hit = 0; gezeigt = false; ask.classList.remove('k3'); kb.mark({}); hase(false); root.querySelector('.cnt').textContent = 'Runde ' + n + ' von ' + N;
        if (lage || gruppe || frage) { rundeNeu(); return; }
        if (echo) {
          const len = kl ? (n <= 3 ? 2 : 3) : n <= Math.ceil(N * .35) ? 2 : n <= Math.ceil(N * .75) ? 3 : 4; q = []; if (G.folgen) q = G.folgen[n - 1].slice(); else for (let i = 0; i < len; i++) q.push(rnd(pool, q[i - 1]));
          ask.innerHTML = `<p>${G.folgen ? `Pico spielt ${q.length} Töne. Der erste ist das <b>${P.name(q[0])}</b>.` : `Der Papagei spielt ${len} Töne. Spiel sie nach.`}</p><div class="found">${q.map(() => '<i></i>').join('')}</div><div class="row"><button class="btn2" data-hear>${I('ton', 22)}Noch mal hören</button></div>`;
          ask.querySelector('[data-hear]').onclick = () => { if (!lock) { if (!G.folgen) slips++; vorspielen(); } }; // Schlüsse darf das Kind so oft hören, wie es mag
          if (n === 1) { P.sag('Hör gut zu und spiel es nach.'); later(vorspielen, 1700); } else vorspielen();
        } else if (weg) {
          // Zwei Noten auf einem Blatt. Beim Entdecken leuchtet die erste Taste, danach entscheidet nur das Lesen
          q = G.folgen[n - 1].slice(); lock = false; stat.textContent = '';
          ask.innerHTML = `<p>${hell ? `Die erste Note ist das <b>${P.name(q[0])}</b>. ` : ''}Spiel beide Noten nacheinander. Schritt oder Sprung?</p><canvas class="brd kbrd" role="img" aria-label="Zwei Noten"></canvas><div class="found">${q.map(() => '<i></i>').join('')}</div>`;
          const cv = ask.querySelector('canvas'); requestAnimationFrame(() => P.sheet.board(cv, q, false, 'r')); if (hell) zeig([q[0]]);
          if (n === 1) P.sag('Spiel beide Noten nacheinander.'); want();
        } else if (noten) {
          q = rnd(G.je ? G.je[n - 1] || G.je[G.je.length - 1] : pool, q); lock = false; stat.textContent = '';
          ask.innerHTML = `<p>Welche Taste ist das?</p><canvas class="brd kbrd" role="img" aria-label="Eine Note"></canvas><p class="knote" hidden></p>`;
          requestAnimationFrame(() => P.sheet.board(ask.querySelector('canvas'), [q], false, 'r'));
          if (n === 1) P.sag('Schau dir die Note an. Welche Taste ist das?'); if (G.anker && hell) zeig(G.anker); want();
        } else {
          q = rnd(pool, q); const [tier, emo] = P.TIER(q), nm = P.name(q), hb = P.istB(q) && !K().hb; if (hb) { K().hb = 1; P.save(); if (P.input.src === 'touch') hase(true); } lock = false; stat.textContent = '';
          ask.innerHTML = `<div class="kn" style="--kc:${P.KC(q)}"><em>${emo}</em><b>${P.tastenName(q)}</b></div><p>Finde das ${nm}${hb ? '. ' + HB : (tier ? P.tierSatz(`, ${nm} wie ${tier}`) : '') + '.'}</p>`;
          P.sag('Finde das ' + nm + '.' + (hb ? ' ' + HB : tier ? P.tierSatz(' ' + nm + ' wie ' + tier + '.') : '')); want();
        }
      };
      const h = ({ m, on, src }) => {
        if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, 1);
        if (!on) { kb.press(m, false); return; } P.practised(); if (lock) { kb.press(m, true); return; } if (src === 'touch') tippt = true; if (lage || gruppe || frage) { tasteNeu(m); return; }
        const soll = echo || weg ? q[hit] : q, gut = pc(m) === pc(soll) && (!noten || pc(soll) !== 0 || (soll === 72 ? m >= 66 : m < 66)); kb.press(m, true, !gut);
        if (weg) {
          if (!gut) { daneben((P.isWhite(m) ? 'Das war ' + P.name(m) : 'Das war eine schwarze Taste') + '. Schau noch mal.'); if (slips >= HILF) zeig([soll]); return; }
          ask.querySelectorAll('.found i')[hit].className = 'on'; hit++; if (hit < q.length) { kb.mark({}); want(); return; }
          const weit = Math.abs(P.staff(q[1]).st - P.staff(q[0]).st) > 1; treffer(null); stat.textContent = weit ? 'Ein Sprung! Da war Platz dazwischen.' : 'Ein Schritt! Gleich daneben.'; return;
        }
        if (!gut) { slips++; serie = 0; fehler++; if (slips === 2 && !echo && !gezeigt && !kl) { gezeigt = true; hilfen++; } if (!echo && slips === HILF) coach.react('repeated_trouble', { m: q }, { force: true, ms: 5200 }); else if (!(echo && hilfLaut()) && slips === 1) coach.react('incorrect_note'); if (echo) { stat.textContent = 'Fast! Hör noch mal.'; ask.querySelectorAll('.found i').forEach((e) => { e.className = ''; }); danachVor(vorspielen, 700); lock = true; } else { stat.textContent = (P.isWhite(m) ? 'Das war ' + P.name(m) : 'Das war eine schwarze Taste') + '. Such weiter.'; if (slips >= HILF) { zeig([q]); if (P.istB(q)) hase(true); if (noten) zeigName(P.liestSelbst && slips === HILF); } } return; }
        if (echo) { ask.querySelectorAll('.found i')[hit].className = 'on'; hit++; if (hit < q.length) { want(); return; } }
        P.hilfeAus(); lock = true; if (tippt) tipp++; tippt = false; if (!slips) { ok++; serie++; if (erster) { erster = false; coach.react('correct_note'); } else if (serie === 4 || serie === 7) coach.react('success_streak', { n: serie }, { force: true }); } stat.textContent = G.folgen ? (pc(m) === 0 ? 'Das klingt fertig, das C ist zu Hause.' : 'Das klingt offen, wie eine Frage.') : slips ? 'Richtig!' : 'Super, gleich gefunden!'; zeig(echo ? [m] : [q]); later(runde, G.folgen ? 1900 : 1000);
      };
      const ende = () => {
        fertigG = true; lock = true; P.input.want = []; kb.mark({}); stat.textContent = '';
        const echt = P.input.src !== 'touch' && tipp <= N * (lage ? .1 : .2), // auf dem Bildschirm getippte Runden zählen nicht
          r = ok / N, L = mini ? { n: 0, gut: 0, last: null } : LOG(G.id + (o.leicht ? '@l' : '')), vorher = L.last, pct = Math.round(r * 100);
        // 1 Stern: Spiel geschafft. 2: weitgehend allein. 3: sehr sicher oder sicher wiederholt. Leichte Runde: der erste Stern.
        let neu = !echt ? 0 : r >= .9 && hilfen <= 1 || (r >= .8 && L.gut >= 1) ? 3 : r >= .7 && hilfen <= 1 ? 2 : 1; if (o.leicht) neu = Math.min(neu, 1);
        const heuteW = stuf && stars(auf.id) === GEUEBT && !reif(auf), altW = stuf ? stars(auf.id) : 0, ws = stuf ? werte(auf, schritt, pct, echt) : null; if (ws) neu = echt ? ws.neu : 0;
        const art = echt ? ohnePunkte(verhalten({ pct, vorher, fehler, hilfen, neu })) : null;
        if (echt && !mini) merkLog(L, { pct, flow: false, fehler, vorher, neu });
        const alt = stuf ? altW : merk.get(); if (!stuf) merk.set(Math.max(alt, neu)); const hoch = !auf && !mini && !kl && echt && neu === 3 && (lvl || 2) < 3; if (hoch) (K().stufe = K().stufe || {})[id] = (lvl || 2) + 1; P.save(); const sticker = !mini && !alt && neu;
        const schwer = echt && r < .6 && !o.leicht && !mini && !kl && !stuf;
        const t = !echt || frage ? 'Toll gespielt!' : mini ? (r >= .8 ? 'Challenge geschafft!' : 'Gut gespielt!') : neu === 3 ? 'Wow, ganz sicher!' : neu === 2 ? 'Super gemacht!' : 'Geschafft!';
        const pc = P.pico.sag('game_completed', { echt, sterne: neu, art: schwer ? 'leichter' : art, alt: vorher == null ? '' : Math.round(vorher / 10), jetzt: ok }), ln = lern(G0); if (stuf && echt) Object.assign(pc, heuteW && ws.gut ? P.pico.sag('step_started', { morgen: true }) : P.pico.sag('step_done', { gut: ws.gut, schritt, spiel: true, lesen: !echo, wieder: altW >= SITZT && ws.gut, schwer: false })); if (frage && echt) pc.text = 'Richtig gut gemacht!'; // hier gibt es kein Falsch, also auch kein Lob für „ohne Fehler“
        const nun = auf ? danach(auf) : null, tippt2 = !echt && P.input.src === 'touch'; coach.ruhe(); // Picos Sprechblase soll die Sterne nicht verdecken
        const pau = genug(); ask.classList.toggle('k3', echt && neu === 3 && !mini); ask.innerHTML = `${mini ? '' : stuf ? wegPunkte(auf) : sterne(neu, 40)}<h2>${stuf && echt ? (!ws.gut ? 'Fast!' : neu >= SITZT ? 'Das sitzt!' : schritt === 1 ? 'Entdeckt!' : 'Gut geübt!') : t}</h2><p>${kl ? (echo ? 'Alles nachgespielt!' : lage ? 'Gut hingehört!' : 'Alle Tasten gefunden!') : frage ? 'Vier Antworten, alle von dir erfunden.' : `Alle ${N} Runden geschafft${ok ? `, ${ok} davon gleich beim ersten Mal` : ''}.`}${!echt ? ' Sterne gibt es, wenn du auf deinem Keyboard spielst.' : !kl && vorher != null && !mini && pct >= vorher && pct > vorher ? ` Letztes Mal waren es ${Math.round(vorher * N / 100)}.` : ''}</p>${hoch ? `<p class="kkannjetzt">Nächstes Mal: <b>Stufe ${K().stufe[id]}</b> mit mehr Tönen</p>` : ''}${echt && neu && ln.kann && !mini && (!stuf || (neu >= SITZT && altW < SITZT)) ? `<p class="kkannjetzt">Das kannst du jetzt: <b>${ln.kann}</b></p>` : ''}${sticker ? `<div class="kneu"><span>${G.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(pc.pose)}<p>${pc.text}${pau ? ' ' + pau : ''}</p></div><div class="row">${nun ? '' : '<button class="btn2" data-b>Fertig</button>'}${schwer ? '<button class="btn2" data-l>Leichtere Runde</button>' : ''}<button class="${nun || tippt2 ? 'btn2' : 'btn'}" data-a>Noch mal</button>${nun ? `<button class="btn" data-w>${stuf ? (nun.welt !== auf.welt ? 'Nächste Insel' : istLied(nun) ? 'Zum Abschlusssong' : 'Nächste Übung') : 'Nächste Aufgabe'}</button>` : tippt2 ? '<button class="btn" data-ein>Keyboard verbinden</button>' : ''}</div>`;
        P.sag((stuf ? '' : t + ' ') + pc.text + (sticker ? ' Du hast einen neuen Sticker.' : '') + (pau ? ' ' + pau : ''));
        { const k = (s, fn) => { const b = ask.querySelector(s); if (b) b.onclick = fn; }; k('[data-b]', back); k('[data-w]', () => { stop(); weiter(nun); }); k('[data-ein]', () => P.inputSheet(ui)); } ask.querySelector('[data-a]').onclick = () => { if (stuf) { stop(); spiel(id, auf, { frisch: true, nochmal: true }); return; } coach.wach(); n = ok = serie = hilfen = fehler = tipp = 0; tippt = false; fertigG = false; erster = true; q = null; runde(); };
        const l = ask.querySelector('[data-l]'); if (l) l.onclick = () => { stop(); spiel(id, auf, { leicht: true, frisch: true }); };
      };
      const stop = () => { coach.stop(); timers.forEach(clearTimeout); P.input.deaf = false; P.still(); if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.save(); };
      root.querySelector('.back').onclick = back;
      const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
      P.input.handler = h; P.input.changed = ui; ctx.setLive({ stop, punkt: () => (n > 1 && !fertigG ? { t: G.t, wo: `Runde ${n} von ${N}`, d: { n, ok, serie, hilfen, fehler, leicht: !!o.leicht, ...(stuf ? { schritt } : {}) } } : null) }); P.audio.ctx();
      const ab = alt && alt.n > 1 && alt.n <= N && (!stuf || alt.schritt === schritt) ? alt : null; if (ab) { n = ab.n - 1; ok = P.clamp(+ab.ok || 0, 0, n); serie = +ab.serie || 0; hilfen = +ab.hilfen || 0; fehler = +ab.fehler || 0; }
      const an = stuf && schritt > 1 ? P.pico.sag('step_started', { spiel: true, lesen: !echo, wieder: sitzt(auf), morgen: schritt === SITZT && !sitzt(auf) && !reif(auf) }).text : '';
      const ein = lern(G0).neu && !merk.get() && !o.leicht && !ab ? lern(G0).neu : null;
      ask.innerHTML = `<div class="kn" style="--kc:#8B74E8"><em>${G.st}</em></div><p>${/[?!]$/.test(G.s) ? G.s : G.s + '.'}</p>${ein ? `<div class="kpico">${pico('hallo')}<p><b>Neu:</b> ${ein}</p></div>` : stuf && schritt > 1 ? `${wegPunkte(auf, false)}<div class="kpico">${pico('hallo')}<p>${an}</p></div>` : o.leicht ? `<div class="kpico">${pico('lob')}<p>Wir machen es leichter: nur drei Töne und sechs Runden.</p></div>` : ''}<div class="row"><button class="btn" data-go>${ab ? 'Weiter mit Runde ' + ab.n : 'Los geht’s'}</button></div>`;
      if (ein || an) P.sag(ein || an);
      ask.querySelector('[data-go]').onclick = () => { P.audio.ctx(); runde(); };
    }

    /* ---------- Picos Sternenreise ---------- */
    // Der eigene Song (kid.song): a und b = erster Akkord von Teil A und B, m = Melodie [Taste, Schlag, Länge], Schlag 0–8 Teil A, 8–16 Teil B.
    // Teil A endet fertig auf C, Teil B offen auf G. Bauplan: A A B A, jeder Teil zwei Takte
    const BAU = ['C', 'F', 'G', 'Am'], MEL0 = [[64, 0, 1], [67, 1, 1], [69, 2, 2], [67, 4, 1], [64, 5, 1], [60, 6, 2], [69, 8, 1], [67, 9, 1], [64, 10, 2], [62, 12, 1], [64, 13, 1], [67, 14, 2]];
    const bauDaten = () => { const s = K().song || {}; return { a: BAU.includes(s.a) ? s.a : 'C', b: BAU.includes(s.b) ? s.b : 'Am', ...(Array.isArray(s.m) && s.m.length ? { m: s.m } : {}) }; }, bauAkk = () => { const d = bauDaten(); return [d.a, 'C', d.b, 'G']; };
    const bauSong = (teil) => {
      const d = bauDaten(), form = [0, 0, 1, 0], ak = bauAkk(), ch = form.flatMap((t) => [ak[t * 2], ak[t * 2 + 1]]).map((a) => a + ':4').join(' '), N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const mel = d.m || MEL0, stueck = (t) => { const l = mel.filter((n) => n[1] >= t * 8 && n[1] < t * 8 + 8), q = l.length ? l : MEL0.filter((n) => n[1] >= t * 8 && n[1] < t * 8 + 8); let b = 0; const out = []; q.forEach(([m, s, len]) => { const an = s - t * 8, l1 = Math.min(len, 8 - an); if (an > b) out.push('-:' + (an - b)); out.push(N[m % 12] + (Math.floor(m / 12) - 1) + ':' + l1); b = an + l1; }); if (b < 8) out.push('-:' + (8 - b)); return out.join(' '); };
      const r = form.map(stueck).join('|'), l = P.griffZeile(ch), parts = ['Teil A', 'Noch mal A', 'Teil B', 'Wieder A'].map((n, i) => ({ n, e: i ? 2 : 1, b: i * 8, end: i * 8 + 8 }));
      return { r: teil === 'kette' ? '' : r, l: teil === 'plan' ? '' : l, ch, griffe: teil !== 'plan', band: 'pop', bpm: 65, parts };
    };
    const takteVon = (x) => { if (x.typ) return 0; const s = P.build({ ch: '', ...(x.bau ? bauSong(x.bau) : x.song), notes: undefined }); return Math.round((s.end - s.pick) / s.beats); };
    // Was vor einer Aufgabe kommt: Funkspruch (vor einer neuen Übung), Akkorde aussuchen (Akkordkette), Tempo und Klangidee (Vorspielen). true: Der Bildschirm ist schon belegt
    const IDEEN3 = [['🌙', 'wie ein Schlaflied'], ['🎉', 'wie ein Fest'], ['🤫', 'wie ein Geheimnis'], ['🌊', 'wie ruhiges Wasser']];
    function vorher(x, o) {
      if (o.bereit || o.nochmal || o.stelle || (!o.kann && P.punktFuer('#k-lied-' + x.id))) return false;
      if (!x.zugabe && !istLied(x) && !stars(x.id) && !o.gefunkt && !(K().funk || {})[x.id]) { runden(x, { funk: insel(x.welt, STEW)[0] === x ? P.FUNK[x.welt] : P.funkMix(), o }); return true; }
      if (x.bau === 'kette' && !o.gewaehlt && !o.kann) { ketteWaehlen(x, o); return true; }
      if (!x.typ && !o.kann && schrittVon(x) === SITZT && (reif(x) || sitzt(x))) { bereit(x, o); return true; }
      return false;
    }
    const karteVor = (x, html) => { const m = ctx.shell('weltkarte', `<a class="wk-zur" href="${zurueckZu(x)}">${I('zurueck', 20)}${zumOrt(x)}</a><div class="card kvorher">${html}</div>`); m.className = 'm-kids'; return m.querySelector('.kvorher'); };
    function ketteWaehlen(x, o) {
      const d = bauDaten(), T = P.PICO_TEXTE.st_kette[0]; let timers = [];
      const spiele = (l) => { timers.forEach(clearTimeout); timers = []; P.still(); P.audio.ctx(); l.forEach((a, i) => timers.push(setTimeout(() => P.griffToene(a).forEach((n) => P.audio.tone(n.m + 12, 1.1, .6)), i * 1000))); };
      const el = karteVor(x, `<h1>${x.st} ${x.t}</h1><div class="kpico">${pico('hallo')}<p>${T}</p></div>${[['a', 'Teil A', 'C', 'klingt fertig'], ['b', 'Teil B', 'G', 'klingt offen']].map(([k, n, e, w]) => `<div class="kkette" data-teil="${k}"><b>${n}</b><div class="seg" role="group" aria-label="${n}: erster Akkord">${BAU.map((a) => `<button type="button" data-a="${a}">${a}</button>`).join('')}</div><span aria-hidden="true">→</span><span class="kende"><b>${e}</b><small>${w}</small></span><button type="button" class="btn2" data-hoer="${k}">${I('ton', 20)}Anhören</button></div>`).join('')}<div class="row"><button type="button" class="btn2" data-alles>${I('ton', 20)}Alles anhören</button><button type="button" class="btn" data-los>Diese Akkorde spiele ich</button></div>`);
      const zeig = () => el.querySelectorAll('[data-teil]').forEach((t) => t.querySelectorAll('[data-a]').forEach((b) => b.setAttribute('aria-pressed', d[t.dataset.teil] === b.dataset.a))); zeig(); P.sag(T);
      ctx.setLive({ stop: () => { timers.forEach(clearTimeout); P.still(); } });
      el.onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return; const teil = b.closest('[data-teil]');
        if (b.dataset.a) { d[teil.dataset.teil] = b.dataset.a; zeig(); spiele([b.dataset.a, teil.dataset.teil === 'a' ? 'C' : 'G']); } else if (b.dataset.hoer) spiele([d[b.dataset.hoer], b.dataset.hoer === 'a' ? 'C' : 'G']); else if ('alles' in b.dataset) spiele([d.a, 'C', d.a, 'C', d.b, 'G', d.a, 'C']);
        else if ('los' in b.dataset) { K().song = { ...bauDaten(), a: d.a, b: d.b }; P.save(); timers.forEach(clearTimeout); lied(x.id, { ...o, gewaehlt: true, gefunkt: true, ...(schrittVon(x) < SITZT ? { bereit: true } : {}) }); }
      };
    }
    // Vorspielen: Das Kind wählt sein Tempo, beim Abschlusssong auch eine Klangidee. Beides ohne Bewertung
    function bereit(x, o) {
      const [a, z] = x.tempo || [60, 80], m = Math.round((a + z) / 10) * 5, T = P.PICO_TEXTE[istLied(x) ? 'st_bereit_lied' : 'st_bereit'][0]; let bpm = a, idee = null;
      const el = karteVor(x, `${wegPunkte(x, false)}<h1>${x.st} ${x.t}</h1><div class="kpico">${pico('begeistert')}<p>${T}</p></div><h2>Dein Tempo</h2><div class="seg kwahl3" role="group" aria-label="Tempo">${[[a, '🐢', 'Ruhig'], [m, '🐇', 'Mittel'], [z, '🚀', 'Flott']].map(([v, e, n]) => `<button type="button" data-bpm="${v}" aria-pressed="${v === a}"><span aria-hidden="true">${e}</span>${n}</button>`).join('')}</div>${istLied(x) ? `<h2>Wie soll es klingen?</h2><div class="kideen" role="group" aria-label="Klangidee">${IDEEN3.map(([e, n]) => `<button type="button" class="btn2" data-idee="${n}" aria-pressed="false"><span aria-hidden="true">${e}</span> ${n}</button>`).join('')}</div>` : ''}<div class="row"><button type="button" class="btn" data-los>Bühne frei!</button></div>`); P.sag(T); ctx.setLive({ stop: () => P.still() });
      el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.bpm) { bpm = +b.dataset.bpm; el.querySelectorAll('[data-bpm]').forEach((y) => y.setAttribute('aria-pressed', y === b)); } else if (b.dataset.idee) { idee = b.dataset.idee; el.querySelectorAll('[data-idee]').forEach((y) => y.setAttribute('aria-pressed', y === b)); } else if ('los' in b.dataset) lied(x.id, { ...o, bereit: true, bpm, idee }); };
    }
    // Kniffelstelle: Das Kind wählt zuerst selbst, danach sagt Pico, was er gehört hat
    function kniffel(S, x, schwer) {
      const n = takteVon(x), gross = n > 12 ? 4 : 2, l = []; for (let a = 1; a <= n; a += gross) l.push([a, Math.min(n, a + gross - 1)]); const T = P.PICO_TEXTE.st_kniffel[0], F = (t) => [].concat(t).reduce((s, k) => s + (S.st.err[k] || 0), 0);
      const summe = ([a, b]) => { let s = 0; for (let t = a; t <= b; t++) s += F(t); return s; }, best = l.slice().sort((p, q) => summe(q) - summe(p))[0];
      S.over.innerHTML = `<div class="card res kres kkniffel"><div class="kpico">${pico('denk')}<p>${T}</p></div><div class="kstellen" role="group" aria-label="Stellen im Stück">${l.map(([a, b], i) => `<button type="button" class="btn2" data-s="${i}">Takt ${a} bis ${b}</button>`).join('')}</div></div>`; P.sag(T);
      S.over.onclick = (e) => {
        const b = e.target.closest('[data-s]'); if (!b) return; const w = l[+b.dataset.s], gleich = summe(w) > 0 && summe(w) === summe(best), nix = !summe(best), t = P.PICO_TEXTE[nix ? 'st_kniffel_nix' : gleich ? 'st_kniffel_gleich' : 'st_kniffel_anders'][0], hart = (([a, z]) => { if (z - a < 2) return [a, z]; let g = a; for (let k = a; k < z; k++) if (F([k, k + 1]) > F([g, g + 1])) g = k; return [g, g + 1]; });
        const zwei = x.hand === 'b';
        S.over.innerHTML = `<div class="card res kres kkniffel"><div class="kpico">${pico(gleich ? 'begeistert' : 'hallo')}<p>${t}</p></div>${nix || gleich ? '' : `<p>Am meisten gestolpert: <b>Takt ${best[0]} bis ${best[1]}</b></p>`}<div class="row">${zwei ? '<button class="btn2" data-u="l">Nur links</button><button class="btn2" data-u="r">Nur rechts</button>' : ''}${nix || gleich ? '' : `<button class="btn2" data-u="p">Takt ${best[0]} bis ${best[1]}</button>`}<button class="btn" data-u="">Meine Stelle üben</button></div></div>`; P.sag(t);
        S.over.onclick = (ev) => { const c = ev.target.closest('[data-u]'); if (!c) return; const u = c.dataset.u; S.stop(); lied(x.id, { nochmal: true, stelle: hart(u === 'p' ? best : w), nur: u === 'l' || u === 'r' ? u : undefined, bpm: schwer ? Math.max(40, (x.tempo || [60])[0] - 10) : undefined }); };
      };
    }
    // Runden: hören und antippen, nachspielen, lesen, greifen. Auch für den Funkspruch vor einer neuen Übung (f.funk, ohne Sterne)
    function runden(x, f = {}) {
      const funk = f.funk, schritt = funk ? 1 : schrittVon(x), R = funk ? funk.r : x.runden(schritt), N = R.length, back = () => { location.hash = zurueckZu(x); };
      ctx.app.innerHTML = '<div class="full"></div>'; const root = ctx.app.firstElementChild, alleT = R.flatMap((r) => (r.seq ? r.seq.flat() : [])), tief = alleT.some((m) => m < 57);
      root.innerHTML = `<div class="studio lite info kids kspiel krunden${funk ? ' kfunk' : ''}"><header class="shead"><button class="back" aria-label="${zumOrt(x)}">${I('zurueck', 22)}</button><div class="ttl"><h1>${funk ? '📡 Funkspruch' : x.st + ' ' + x.t}</h1><p class="cnt">${funk ? 'Kurz aufwärmen, ohne Sterne' : ''}</p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen"></button>${window.WER ? WER.mini() : ''}</header><div class="stage"><div class="card say ask"></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), tief ? 41 : 59, Math.max(72, ...alleT), true); P.kidKeys(kb, true, false);
      const coach = P.pico.coach(root.querySelector('.shead')), ask = root.querySelector('.ask'), stat = root.querySelector('.stat'), timers = [], later = (fn, ms) => timers.push(setTimeout(fn, ms));
      let n = 0, ok = 0, teile = 0, gut = 0, fehler = 0, i = 0, slips = 0, patzer = false, da = new Set(), lock = true, tipp = 0, gesamt = 0, r = null, frei = [], tot = false, falsch = 0;
      const zeig = (l) => { const mk = {}; l.forEach((m) => { mk[m] = { h: 'r', c: P.KC(m) }; }); kb.mark(mk); };
      // Hilfe passend zur Runde: Bei „Hör und tippe an“ und beim freien Spielen gibt es keinen Knopf „Tipp“. Ab dem zweiten Fehler in einer Runde sagt Pico sie laut
      const womit = () => ({ spiel: r && r.a === 'wahl' ? 'wahl' : r && r.a === 'frei' ? 'erfinden' : 'stern' });
      const hilfLaut = () => { if (++falsch === 2) coach.react('help_requested', womit(), { force: true, ms: 5200, laut: true, warte: true }); };
      const klang = (l, bpm, danach) => { P.hilfeAus(true); lock = true; P.input.deaf = true; P.input.want = []; stat.textContent = 'Hör gut zu'; const s = 60 / bpm; let ende = 0; l.forEach(([t, b, d]) => { ende = Math.max(ende, b + d); later(() => t.forEach((m) => P.audio.tone(m, d * s, t.length > 1 ? .5 : .8)), 300 + b * s * 1000); }); later(() => { P.input.deaf = false; lock = false; stat.textContent = ''; if (danach) danach(); }, 400 + ende * s * 1000); };
      const want = () => { P.input.want = r.a === 'frei' ? [60, 62, 64, 65, 67, 69, 71, 72] : r.seq ? r.seq[i].filter((m) => !da.has(m)) : []; P.input.size = r.seq ? r.seq[i].length : 1; };
      const punkte = () => { const l = ask.querySelectorAll('.kseq i'); l.forEach((e, k) => { e.classList.toggle('on', k < i); e.classList.toggle('jetzt', k === i); }); };
      const hilfe = () => { if (lock || !r) return; if (r.a === 'wahl') { klang(r.klang, r.bpm); return; } if (r.a === 'frei') return; tipp++; patzer = true; zeig(r.seq[i]); };
      const fertigR = () => { P.hilfeAus(); lock = true; P.input.want = []; if (!slips && !patzer) ok++; stat.textContent = r.gut || (slips || patzer ? 'Geschafft!' : 'Super, gleich richtig!'); later(runde, r.gut ? 1900 : 1100); };
      const runde = () => {
        if (n === N) { ende(); return; } r = R[n++]; i = 0; slips = falsch = 0; patzer = false; da = new Set(); frei = []; kb.mark({}); if (!funk) root.querySelector('.cnt').textContent = `Runde ${n} von ${N}`; stat.textContent = '';
        if (r.a === 'wahl') {
          teile++; ask.innerHTML = `<p>${r.f}</p><div class="klage">${r.wahl.map(([k, e, t]) => `<button type="button" data-w="${k}"><span aria-hidden="true">${e}</span><b>${t}</b></button>`).join('')}</div><div class="row"><button class="btn2" data-hear>${I('ton', 22)}Noch mal hören</button></div>`;
          ask.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { if (lock) return; P.practised(); gesamt++; if (b.dataset.w === r.ok) { b.classList.add('gut'); if (!slips) gut++; fertigR(); } else { slips++; fehler++; klang(r.klang, r.bpm, () => { stat.textContent = r.hin; }); hilfLaut(); } }; });
          P.sag(r.f); klang(r.klang, r.bpm); if (n === 1 || r.f !== R[n - 2].f) { timers.forEach(clearTimeout); timers.length = 0; lock = true; later(() => klang(r.klang, r.bpm), 1700); }
          return;
        }
        if (r.a === 'frei') { ask.innerHTML = `<p>${r.f}</p><div class="found kseq">${Array(r.n).fill('<i></i>').join('')}</div>`; P.sag(r.f); lock = true; later(() => klang(r.klang, r.bpm, () => { stat.textContent = 'Jetzt du!'; want(); }), 2600); return; }
        teile += r.seq.length; const nm = (m) => P.name(m), hoeren = r.zeig === 'hoeren';
        ask.innerHTML = `<p>${r.f}</p>${r.zeig === 'noten' ? '<canvas class="brd kbrd" role="img" aria-label="Noten zum Lesen"></canvas>' : ''}<div class="kseq${r.akk ? ' kakk' : ''}">${r.seq.map((t, k) => `<i${r.akk || hoeren || r.zeig === 'noten' ? '' : ` style="--kc:${P.KC(t[0])}"`}>${r.akk ? r.akk[k] : r.zeig === 'noten' ? '' : hoeren ? (k ? '' : nm(t[0])) : r.suche === k ? '?' : nm(t[0])}</i>`).join('')}</div><div class="row">${hoeren ? `<button class="btn2" data-hear>${I('ton', 22)}Noch mal hören</button>` : ''}<button class="btn2" data-tipp>💡 Tipp</button></div>`;
        if (r.zeig === 'noten') { const cv = ask.querySelector('canvas'); requestAnimationFrame(() => P.sheet.board(cv, r.seq.map((t) => t[0]), false, 'r')); }
        P.sag(r.f); punkte(); const los = () => { lock = false; stat.textContent = 'Jetzt du!'; want(); };
        if (hoeren) { lock = true; later(() => klang(r.seq.map((t, k) => [t, k, .9]), 100, los), n === 1 ? 1900 : 1500); } else los();
      };
      const h = ({ m, on, src }) => {
        if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, 1); if (!on) { kb.press(m, false); return; } P.practised(); if (lock || !r || r.a === 'wahl') { kb.press(m, true); return; } gesamt++; if (src === 'touch') tipp += .001; if (src === 'touch') getippt++;
        if (r.a === 'frei') { kb.press(m, true); const e = ask.querySelectorAll('.kseq i')[frei.length]; if (!e) return; e.classList.add('on'); e.style.setProperty('--kc', P.KC(m)); frei.push(m); if (frei.length === r.n) { lock = true; P.input.want = []; stat.textContent = 'Eine schöne Antwort!'; later(runde, 1300); } return; }
        const T = r.seq[i]; if (!T.includes(m)) { kb.press(m, true, true); slips++; patzer = true; fehler++; stat.textContent = r.suche === i ? 'Das klingt schief. Such gleich daneben!' : P.oktave(m, T) || (P.isWhite(m) ? 'Das war ' + P.name(m) : 'Das war eine schwarze Taste') + (r.zeig === 'noten' ? '. Lies noch mal.' : '. Such weiter.'); if (slips % 4 === 0) zeig(T); hilfLaut(); return; }
        P.hilfeAus(); kb.press(m, true); da.add(m); if (da.size < T.length) { want(); return; }
        if (!patzer) gut++; const warPatzer = patzer; if (r.suche === i) { stat.textContent = 'Gefunden! Das ist das Fis.'; const e = ask.querySelectorAll('.kseq i')[i]; e.textContent = P.name(T[0]); P.sag(P.PICO_TEXTE.st_fis[0]); }
        i++; da = new Set(); patzer = false; kb.mark({}); punkte(); if (i < r.seq.length) { slips += warPatzer ? 1 : 0; want(); return; } patzer = warPatzer; fertigR();
      };
      let getippt = 0;
      const ende = () => {
        lock = true; P.input.want = []; kb.mark({}); stat.textContent = ''; coach.ruhe(); const pct = Math.round(gut / Math.max(1, teile) * 100);
        if (funk) {
          (K().funk = K().funk || {})[x.id] = 1; P.save(); const alt = pct < 70 && funk.rueck ? ALLE.find((y) => y.id === funk.rueck) : null, T = P.PICO_TEXTE[alt ? 'st_rueckflug' : 'st_funk_ok'][0];
          ask.innerHTML = `<h2>${alt ? 'Kleiner Rückflug?' : 'Funkspruch angekommen!'}</h2><div class="kpico">${pico(alt ? 'hallo' : 'lob')}<p>${T}</p></div><div class="row">${alt ? `<button class="btn2" data-alt>${alt.st} ${alt.t}</button>` : ''}<button class="btn" data-los>Weiter geht’s</button></div>`; P.sag(T);
          ask.querySelector('[data-los]').onclick = () => { stop(); lied(x.id, { ...f.o, gefunkt: true }); }; const a = ask.querySelector('[data-alt]'); if (a) a.onclick = () => { stop(); weiter(alt); }; return;
        }
        const echt = P.input.src !== 'touch' && getippt <= gesamt * .2, hat = stars(x.id), wieder = hat >= SITZT, heute = hat === GEUEBT && !reif(x), L = LOG(x.id), vorherP = L.last, w = werte(x, schritt, pct, echt); if (echt) merkLog(L, { pct, flow: false, fehler, vorher: vorherP, neu: w.neu }); P.save();
        const p = !echt ? P.pico.sag('lesson_completed', { echt }) : heute && w.gut ? P.pico.sag('step_started', { stern: true, morgen: true }) : P.pico.sag('step_done', { stern: true, spiel: true, gut: w.gut, schritt, wieder: wieder && w.gut }), nun = danachWolke(x), sticker = !hat && w.neu > 0, pau = genug(), text = p.text + (pau ? ' ' + pau : ''), ln = lern(x), mehr = w.neu === 1;
        ask.innerHTML = `<div class="kres">${wegPunkte(x)}<h2>${!echt ? 'Toll probiert!' : !w.gut ? 'Fast!' : w.neu >= SITZT ? 'Das sitzt!' : schritt === 1 ? 'Erarbeitet!' : 'Gut geübt!'}</h2><p>${echt ? `${Math.floor(pct / 10)} von 10 Punkten.` : 'Sterne gibt es, wenn du auf deinem Keyboard spielst.'}</p>${w.gut && w.neu >= SITZT && !wieder ? `<p class="kkannjetzt">Das kannst du jetzt: <b>${ln.kann}</b></p>` : ''}${sticker ? `<div class="kneu"><span>${x.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(p.pose)}<p>${text}</p></div><div class="row"><button class="btn2" data-b>${zumOrt(x)}</button><button class="${nun ? 'btn2' : 'btn'}" data-a>${mehr ? 'Jetzt ohne Tipp' : 'Noch mal'}</button>${nun ? `<button class="btn" data-n>${nun.welt !== x.welt ? naechsterOrt(x) : istLied(nun) ? 'Zum Abschlusssong' : 'Nächste Übung'}</button>` : ''}</div></div>`;
        P.sag(text + (sticker ? ' Du hast einen neuen Sticker.' : '')); ask.querySelector('[data-b]').onclick = back; ask.querySelector('[data-a]').onclick = () => { stop(); runden(x); }; const b = ask.querySelector('[data-n]'); if (b) b.onclick = () => { stop(); weiter(nun); };
      };
      ask.onclick = (e) => { if (e.target.closest('[data-tipp]')) { hilfe(); return; } if (e.target.closest('[data-hear]') && !lock) { if (r.a === 'wahl') klang(r.klang, r.bpm); else klang(r.seq.map((t, k) => [t, k, .9]), 100, () => { i = 0; da = new Set(); punkte(); want(); }); } };
      const stop = () => { if (tot) return; tot = true; timers.forEach(clearTimeout); coach.stop(); P.input.deaf = false; P.still(); if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.save(); };
      coach.btn.onclick = () => coach.help(womit(), true); root.querySelector('.back').onclick = back;
      const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
      P.input.handler = h; P.input.changed = ui; P.input.want = []; ctx.setLive({ stop });
      const neuT = !stars(x.id), an = funk ? P.PICO_TEXTE[insel(x.welt, STEW)[0] === x ? 'st_funk' : 'st_funk_mix'][0] : neuT ? lern(x).neu : P.pico.sag('step_started', { stern: true, spiel: true, schritt, wieder: sitzt(x), morgen: schritt === SITZT && !reif(x) && !sitzt(x) }).text;
      ask.innerHTML = `${!funk && !neuT ? wegPunkte(x, false) : `<div class="kn" style="--kc:#8B74E8"><em>${funk ? '📡' : x.st}</em></div>`}<div class="kpico">${pico('hallo')}<p>${!funk && neuT ? '<b>Neu:</b> ' : ''}${an}</p></div><div class="row">${funk ? '<button class="btn2" data-weg>Überspringen</button>' : ''}<button class="btn" data-go>Los geht’s</button></div>`; P.sag(an);
      ask.querySelector('[data-go]').onclick = () => { P.audio.ctx(); P.still(); runde(); }; const ws = ask.querySelector('[data-weg]'); if (ws) ws.onclick = () => { (K().funk = K().funk || {})[x.id] = 1; stop(); lied(x.id, { ...f.o, gefunkt: true }); };
    }

    /* ---------- Vier Takte erfinden, die Band spielt C, C, G, C. Hier gibt es kein Falsch: Es zählt, dass das Kind spielt.
       Das Stück bleibt in kid.solo ([Taste, Schlag, Länge] in Vierteln) und erklingt später in „Dein Konzert“ ---------- */
    const SOLO0 = [[64, 0, 1], [67, 1, 1], [69, 2, 1], [67, 3, 1], [64, 4, 2], [60, 6, 2], [62, 8, 1], [65, 9, 1], [64, 10, 1], [62, 11, 1], [60, 12, 4]];
    const soloDa = () => Array.isArray(K().solo) && K().solo.length > 0, soloToene = () => (soloDa() ? K().solo : SOLO0).map(([m, b, d]) => ({ m, b, d }));
    function erfinden(x) {
      const schritt = schrittVon(x), frei2 = sitzt(x) || (schritt === SITZT && !reif(x)), BPM = x.bau ? 65 : 80, B = 16, AK = x.bau ? bauAkk() : ['C', 'C', 'G', 'C'], GENUG_TOENE = 4, back = () => { location.hash = zurueckZu(x); };
      const song = P.build({ id: '', title: x.t, by: '', lv: '', r: '-:16', l: '', ch: AK.map((a) => a + ':4').join(' '), band: 'pop', bpm: BPM });
      ctx.app.innerHTML = '<div class="full"></div>'; const root = ctx.app.firstElementChild;
      root.innerHTML = `<div class="studio lite info kids kspiel kerfinden"><header class="shead"><button class="back" aria-label="Zurück zur Insel">${I('zurueck', 22)}</button><div class="ttl"><h1>${x.st} ${x.t}</h1><p class="cnt">${sitzt(x) ? 'Erfinde, so oft du magst' : `Schritt ${schritt} von 3: ${SCHRITT(x)[schritt - 1]}`}</p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen"></button>${window.WER ? WER.mini() : ''}</header><div class="stage"><div class="card say ask"></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), 60, 72, true); P.kidKeys(kb, true, false);
      const coach = P.pico.coach(root.querySelector('.shead')), ask = root.querySelector('.ask'), stat = root.querySelector('.stat');
      coach.btn.onclick = () => coach.help({ spiel: 'erfinden' });
      let raf = 0, pos = 0, last = 0, lauf = null, neu = [], tipp = 0, tot = false;
      const halt = () => { cancelAnimationFrame(raf); P.band.stop(); lauf = null; P.input.deaf = false; };
      const takte = () => `<ol class="ktakte" aria-hidden="true">${AK.map((a, i) => `<li><b>${x.bau ? `<small>${i < 2 ? 'Teil A' : 'Teil B'}</small> ` : ''}${a}</b>${'<i></i>'.repeat(4)}</li>`).join('')}</ol>`;
      // Töne, die immer zum Akkord passen, leuchten beim Erfinden der Songmelodie
      let pz = ''; const passend = (a) => { if (a === pz) return; pz = a; const T = P.griffToene(a).map((n) => pc(n.m)), mk = {}; [60, 62, 64, 65, 67, 69, 71, 72].filter((m) => T.includes(pc(m))).forEach((m) => { mk[m] = { h: 'r', c: P.KC(m) }; }); kb.mark(mk); };
      const zeigTakt = () => { const t = Math.floor(pos); root.querySelectorAll('.ktakte li').forEach((e, i) => e.classList.toggle('jetzt', t >= 0 && Math.floor(t / 4) === i)); root.querySelectorAll('.ktakte i').forEach((e, i) => { e.classList.toggle('an', i === t); e.classList.toggle('ton', neu.some((n) => Math.floor(n[1]) === i)); }); };
      // art „spiel“: das Kind spielt dazu. „hoeren“: Das Stück erklingt mit der Band
      const start = (art) => {
        halt(); P.audio.ctx(); P.still(); lauf = art; pz = ''; pos = art === 'spiel' ? -4 : -.5; last = performance.now(); if (art === 'spiel') { neu = []; tipp = 0; }
        P.input.deaf = art === 'hoeren'; P.input.want = art === 'spiel' ? [60, 62, 64, 65, 67, 69, 71, 72] : []; P.input.size = 1; P.band.at(pos, 0, art === 'spiel');
        ask.innerHTML = `<p>${art === 'spiel' ? 'Spiel, was dir gefällt. Falsch gibt es hier nicht!' : x.bau ? 'So klingt deine Melodie' : 'So klingt dein Zwischenspiel'}</p>${takte()}${art === 'spiel' ? '' : '<div class="row"><button class="btn2" data-e="stopp">Stopp</button></div>'}`;
        raf = requestAnimationFrame(tick);
      };
      const tick = (now) => {
        if (tot || !lauf) return; if (!root.isConnected) { stop(); return; }
        const a = pos; pos += Math.min(.12, (now - last) / 1000) * BPM / 60; last = now;
        P.band.run(song, pos, BPM, B, lauf === 'spiel' && P.input.src === 'mic' && !P.s.kopf);
        if (lauf === 'hoeren') { neu.forEach(([m, b, d]) => { if (b >= a && b < pos) { P.audio.tone(m, d * 60 / BPM, .8); kb.mark({ [m]: { h: 'r', c: P.KC(m) } }); } }); } else { stat.textContent = pos < 0 ? 'Gleich geht’s los' : 'Jetzt du!'; if (x.bau) passend(AK[P.clamp(Math.floor((pos + .4) / 4), 0, 3)]); }
        zeigTakt(); if (pos >= B) { const war = lauf; halt(); kb.mark({}); if (war === 'spiel') gespielt(); else wahl(); return; } raf = requestAnimationFrame(tick);
      };
      // Jeder Ton klingt bis zum nächsten, höchstens zwei Schläge
      const fertigSolo = () => { neu.sort((p, q) => p[1] - q[1]); neu = neu.filter((n, i) => !i || n[1] !== neu[i - 1][1]).map((n, i, l) => [n[0], n[1], Math.min(2, (l[i + 1] ? l[i + 1][1] : B) - n[1])]); };
      const gespielt = () => {
        fertigSolo(); stat.textContent = '';
        if (neu.length < GENUG_TOENE) { ask.innerHTML = `<div class="kpico">${pico('hallo')}<p>${P.PICO_TEXTE.erfinden_mehr[0]}</p></div><div class="row"><button class="btn" data-e="spiel">Noch mal</button></div>`; P.sag(P.PICO_TEXTE.erfinden_mehr[0]); return; }
        start('hoeren');
      };
      const wahl = () => { P.input.want = []; stat.textContent = ''; ask.innerHTML = `<div class="kpico">${pico('begeistert')}<p>${P.PICO_TEXTE.erfinden_wahl[0]}</p></div><div class="row"><button class="btn2" data-e="hoeren">Noch mal hören</button><button class="btn2" data-e="spiel">Neu erfinden</button><button class="btn" data-e="nehmen">Das nehme ich</button></div>`; P.sag(P.PICO_TEXTE.erfinden_wahl[0]); };
      const nehmen = () => {
        const echt = P.input.src !== 'touch' && tipp <= neu.length * .2, hat = stars(x.id), heute = hat === GEUEBT && !reif(x), wieder = hat >= SITZT; if (x.bau) K().song = { ...bauDaten(), m: neu.map((n) => n.slice()) }; else K().solo = neu.map((n) => n.slice()); const w = werte(x, schritt, 100, echt); if (echt) { const L = LOG(x.id); merkLog(L, { pct: 100, flow: false, fehler: 0, vorher: L.last, neu: w.neu }); } P.save();
        const r = !echt ? P.pico.sag('lesson_completed', { echt }) : { pose: 'jubel', text: P.PICO_TEXTE[x.bau ? 'st_melodie_ok' : wieder || heute ? 'erfinden_wieder' : w.neu >= SITZT ? 'erfinden_fertig' : w.neu === GEUEBT ? 'erfinden_morgen' : 'erfinden_ok'][0] }, nun = danachWolke(x), sticker = !hat && w.neu > 0, ln = lern(x); coach.ruhe();
        ask.innerHTML = `<div class="kres">${wegPunkte(x)}<h2>${!echt ? 'Toll probiert!' : w.neu >= SITZT ? 'Das ist deine Musik!' : 'Schön erfunden!'}</h2>${echt ? '' : '<p>Sterne gibt es, wenn du auf deinem Keyboard spielst.</p>'}${echt && w.neu >= SITZT && !wieder ? `<p class="kkannjetzt">Das kannst du jetzt: <b>${ln.kann}</b></p>` : ''}${sticker ? `<div class="kneu"><span>${x.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(r.pose)}<p>${r.text}</p></div><div class="row"><button class="btn2" data-e="karte">${zumOrt(x)}</button><button class="${nun ? 'btn2' : 'btn'}" data-e="spiel">Noch eins erfinden</button>${nun ? `<button class="btn" data-e="weiter">${istLied(nun) ? 'Zum Abschlusssong' : 'Nächste Übung'}</button>` : ''}</div></div>`;
        P.sag(r.text + (sticker ? ' Du hast einen neuen Sticker.' : '')); ask.dataset.nun = nun ? nun.id : '';
      };
      ask.onclick = (e) => { const b = e.target.closest('[data-e]'); if (!b) return; const a = b.dataset.e; if (a === 'spiel' || a === 'hoeren') start(a); else if (a === 'stopp') { halt(); kb.mark({}); wahl(); } else if (a === 'nehmen') nehmen(); else if (a === 'karte') back(); else if (a === 'weiter') { const n = [...WOL, ...STE].find((y) => y.id === ask.dataset.nun); stop(); weiter(n); } else if (a === 'alt') { neu = x.bau ? bauDaten().m.map((n) => n.slice()) : soloToene().map((n) => [n.m, n.b, n.d]); start('hoeren'); } };
      const h = ({ m, on, src }) => {
        if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, 1); kb.press(m, on); if (!on) return; P.practised(); if (lauf !== 'spiel') return;
        // Auf den nächsten halben Schlag gerückt. Das Mikrofon hört etwas später
        const b = Math.round((pos - (src === 'mic' ? .15 : .02) * BPM / 60) * 2) / 2; if (b < 0 || b >= B || m < 57 || m > 84) return; if (src === 'touch') tipp++; neu.push([m, b, 1]);
      };
      const stop = () => { if (tot) return; tot = true; halt(); coach.stop(); P.still(); if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.save(); };
      root.querySelector('.back').onclick = back;
      const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
      P.input.handler = h; P.input.changed = ui; P.input.want = []; ctx.setLive({ stop });
      const an = !stars(x.id) ? lern(x).neu : P.PICO_TEXTE[x.bau ? (schritt === SITZT || frei2 ? 'st_melodie_frei' : 'st_melodie_ueben') : frei2 ? 'erfinden_frei' : schritt === SITZT ? 'erfinden_zeigen' : 'erfinden_ueben'][0];
      ask.innerHTML = `${stars(x.id) ? wegPunkte(x, false) : `<div class="kn" style="--kc:#8B74E8"><em>${x.st}</em></div>`}<div class="kpico">${pico('hallo')}<p>${stars(x.id) ? '' : '<b>Neu:</b> '}${an}</p></div><div class="row">${(x.bau ? (K().song || {}).m : soloDa()) ? '<button class="btn2" data-e="alt">Mein letztes Stück hören</button>' : ''}<button class="btn" data-e="spiel">Los geht’s</button></div>`; P.sag(an);
    }

    /* ---------- Frei spielen: keine Aufgabe, keine Sterne, nur ausprobieren ---------- */
    function frei() {
      ctx.app.innerHTML = '<div class="full"></div>'; const root = ctx.app.firstElementChild;
      root.innerHTML = `<div class="studio lite info kids kspiel kfrei"><header class="shead"><button class="back" aria-label="Zurück zum Start">${I('zurueck', 22)}</button><div class="ttl"><h1>🎹 Frei spielen</h1><p class="cnt">Keine Aufgabe, keine Sterne</p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen"></button>${window.WER ? WER.mini() : ''}</header><div class="stage"><div class="card say ask"><div class="kpico">${pico('hallo')}<p>Hier darfst du einfach ausprobieren. Spiel, was dir einfällt! Ich sage dir, welcher Ton das war.</p></div><div class="row"><button class="btn2" data-idee>Pico, hast du eine Idee?</button></div><div class="kfreiton" hidden></div></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), 60, 72, true); P.kidKeys(kb, true);
      const ton = root.querySelector('.kfreiton'); let nr = Math.floor(Math.random() * IDEEN.length);
      root.querySelector('[data-idee]').onclick = () => { nr = (nr + 1) % IDEEN.length; const b = root.querySelector('.kpico'); b.innerHTML = pico('begeistert') + `<p>${IDEEN[nr]}</p>`; P.sag(IDEEN[nr]); };
      if (!K().entdeckt) { K().entdeckt = 1; P.save(); }
      const h = ({ m, on, src }) => {
        if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, 1); kb.press(m, on); if (!on) return; P.practised();
        const [tier, emo] = P.TIER(m); ton.hidden = false; ton.style.setProperty('--kc', P.KC(m)); ton.innerHTML = `<em>${emo || '🎵'}</em><b>${P.tastenName(m)}</b>${tier ? `<small>${tier}</small>` : ''}`; ton.classList.remove('hops'); void ton.offsetWidth; ton.classList.add('hops');
      };
      const stop = () => { if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.save(); };
      root.querySelector('.back').onclick = () => { location.hash = '#start'; };
      const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
      P.input.want = []; P.input.size = 1; P.input.handler = h; P.input.changed = ui; ctx.setLive({ stop }); P.audio.ctx();
    }

    /* ---------- Rhythmus-Trommel: Pico klopft auf dem C, das Kind klopft nach. Gewertet wird der Abstand zwischen den Schlägen ---------- */
    function trommel() {
      const MUSTER = [[1, 1, 1, 1], [2, 2], [1, 1, 2], [2, 1, 1], [.5, .5, 1, 2], [1, .5, .5, 2], [1, 2, 1], [.5, .5, .5, .5, 2]], N = 6, SCHLAG = 60 / 76 * 1000;
      const zeichen = (d) => (d >= 2 ? '<i class="tr-lang"></i>' : d >= 1 ? '<i class="tr-mittel"></i>' : '<i class="tr-kurz"></i>');
      ctx.app.innerHTML = '<div class="full"></div>'; const root = ctx.app.firstElementChild;
      root.innerHTML = `<div class="studio lite info kids kspiel ktrommel"><header class="shead"><button class="back" aria-label="Zurück zu den Spielen">${I('zurueck', 22)}</button><div class="ttl"><h1>🥁 Rhythmus-Trommel</h1><p class="cnt"></p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen"></button>${window.WER ? WER.mini() : ''}</header><div class="stage"><div class="card say ask"></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), 60, 72, true); P.kidKeys(kb, true);
      const ask = root.querySelector('.ask'), stat = root.querySelector('.stat'), timers = [], later = (f, ms) => timers.push(setTimeout(f, ms));
      let tipp = 0, n = 0, ok = 0, mu = null, schlaege = [], hoeren = false, fertigT = false, letzt = -1;
      const want = () => { P.input.want = [48, 60, 72]; P.input.size = 1; };
      const runde = () => {
        if (n === N) { ende(); return; } n++; schlaege = []; hoeren = false; root.querySelector('.cnt').textContent = 'Runde ' + n + ' von ' + N;
        let i; do { i = Math.floor(Math.random() * MUSTER.length); } while (i === letzt && MUSTER.length > 1); letzt = i; mu = MUSTER[i];
        ask.innerHTML = `<div class="kpico">${P.pico.bild('hallo')}<p>Hör zu! So klopfe ich.</p></div><div class="tr-muster" aria-hidden="true">${mu.map(zeichen).join('')}</div>`;
        stat.textContent = 'Hör gut zu'; P.input.deaf = true; let t = 500;
        mu.forEach((d) => { later(() => { P.audio.tone(60, .18); kb.mark({ 60: { h: 'r', c: P.KC(60) } }); }, t); later(() => kb.mark({}), t + 160); t += d * SCHLAG; });
        later(() => { P.input.deaf = false; hoeren = true; stat.textContent = 'Jetzt du! Klopf auf dem C'; ask.querySelector('p').textContent = 'Jetzt du! Klopf den Rhythmus auf dem C nach.'; want(); }, t + 200);
      };
      const pruefe = () => {
        hoeren = false; const soll = mu.slice(0, -1).map((d) => d * SCHLAG), ist = schlaege.slice(1).map((x, i) => x - schlaege[i]);
        const gut = soll.length === ist.length && soll.every((d, i) => Math.abs(ist[i] - d) <= Math.max(140, d * .25));
        if (gut) ok++; P.right(gut);
        ask.querySelector('p').textContent = gut ? 'Genau so! Super im Takt.' : 'Fast! Hör beim nächsten Mal auf die langen Töne.'; stat.textContent = '';
        later(runde, 1400);
      };
      const h = ({ m, on, src }) => {
        if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, .2); kb.press(m, on); if (!on || !hoeren || fertigT) return; P.practised();
        if (src === 'touch') tipp++; schlaege.push(performance.now()); if (schlaege.length === mu.length) pruefe(); else { clearTimeout(h.zeit); h.zeit = setTimeout(() => { if (hoeren) pruefe(); }, 2600); }
      };
      const ende = () => {
        fertigT = true; P.input.want = []; const echt = P.input.src !== 'touch' && tipp <= 4, r = ok / N;
        const neu = !echt ? 0 : r >= .9 ? 3 : r >= .66 ? 2 : 1, alt = gstars('trommel'); K().games.trommel = Math.max(alt, neu); P.save();
        ask.innerHTML = `${sterne(neu, 40)}<h2>${neu === 3 ? 'Wow, ganz im Takt!' : neu ? 'Super gemacht!' : 'Toll gespielt!'}</h2><p>${ok} von ${N} Rhythmen genau getroffen.${!echt ? ' Sterne gibt es, wenn du auf deinem Keyboard spielst.' : ''}</p><div class="row"><button class="btn2" data-x="b">Fertig</button><button class="btn" data-x="a">Noch mal</button></div>`;
        ask.onclick = (e) => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'b') location.hash = '#spiele'; else trommel(); };
      };
      const stop = () => { timers.forEach(clearTimeout); clearTimeout(h.zeit); if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.input.deaf = false; P.save(); };
      root.querySelector('.back').onclick = () => { location.hash = '#spiele'; };
      const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
      P.input.want = []; P.input.size = 1; P.input.handler = h; P.input.changed = ui; ctx.setLive({ stop }); P.audio.ctx();
      ask.innerHTML = `<div class="kpico">${P.pico.bild('hallo')}<p>Ich klopfe einen Rhythmus auf dem C. Hör gut zu und klopf ihn dann nach. Lange und kurze Töne zählen!</p></div><div class="row"><button class="btn" data-x="los">Los geht’s</button></div>`;
      ask.onclick = (e) => { if (e.target.closest('[data-x=los]')) { ask.onclick = null; P.audio.ctx(); runde(); } };
    }

    /* ---------- Sticker-Album ---------- */
    function sticker() {
      const a = album();
      // Das kann ich schon: was das Kind gelernt hat, in seinen Worten, in der Reihenfolge der Welten
      const kann = [...ALLE.filter((x) => roh(x.id) >= 1 && (!x.frei || x.extra)), ...GAMES.filter((g) => gstars(g.id) >= 1)].map((x) => lern(x).kann).filter((t, i, l) => t && l.indexOf(t) === i);
      ctx.shell('sticker', `<div class="hd"><h1>Deine Sticker</h1><p>${a.filter((x) => x.ok).length} von ${a.length} gesammelt. Jedes Lied und jedes Spiel bringt einen.</p></div>${kann.length ? `<section class="card kkann"><h2>Das kann ich schon</h2><ul>${kann.map((t) => `<li>${I('stern', 18, true)}<span>Ich kann ${t}.</span></li>`).join('')}</ul></section>` : ''}<div class="kfort" role="img" aria-label="${a.filter((x) => x.ok).length} von ${a.length} Stickern"><i style="width:${Math.round(a.filter((x) => x.ok).length / a.length * 100)}%"></i></div><ul class="kalbum">${[...a.filter((x) => x.ok), ...a.filter((x) => !x.ok)].map((x) => `<li class="${x.ok ? 'ok' : ''}"><span>${x.ok ? x.st : '?'}</span><small>${x.t}</small></li>`).join('')}</ul>`);
    }

    /* ---------- Für Eltern ---------- */
    function eltern() {
      const sw = (k, t, s, v) => `<div class="opt"><div><b id="ko-${k}">${t}</b><p>${s}</p></div><button class="sw" role="switch" aria-labelledby="ko-${k}" aria-checked="${!!v}" data-k="${k}"></button></div>`;
      const min = Math.round(P.s.sec / 60);
      const m = ctx.shell('eltern', `<div class="hd"><h1>Für Eltern</h1><p>Einstellungen, Stand und Tipps fürs Üben mit dem Yamaha EZ-310.</p></div>
        <div class="g3 st kstand"><div class="card"><div><b>${alle()}</b><p>Sterne von ${(sichtbar().length + album4().length) * 3}</p></div></div><div class="card"><div><b>${fertig()}</b><p>von ${WEG.length} Aufgaben</p></div></div><div class="card"><div><b>${min}</b><p>Minuten an ${tage()} Tagen</p></div></div></div>
        <section class="card opts"><h2>Einstellungen</h2>${P.liestSelbst ? sw('vorlesen', 'Pico spricht', 'Pico begrüßt und lobt laut. Aufgaben stehen als Text da. Klappt ein Ton öfter nicht oder tippt Emma auf Pico, hilft er laut. Die Stimme ist vom Computer erzeugt. Braucht den Ton am iPad.', P.s.vorlesen) : sw('vorlesen', 'Vorlesen', 'Die App sagt Aufgaben und Lob laut an. Braucht den Ton am iPad.', P.s.vorlesen)}
        ${sw('licht', 'Tasten am Keyboard leuchten', 'Nur per USB: die nächste Taste leuchtet am EZ-310 auf.', P.s.licht !== false)}
        <div class="opt kweg"><div><b>Darstellung</b><p>„System“ folgt der Einstellung des Geräts. Gilt für alle Profile auf diesem Gerät.</p></div>${THEMA.knoepfe()}</div>
        <div class="opt kweg"><div><b>Lernweg</b><p>${klein() ? 'Kleiner Weg: erst die Tasten kennenlernen, dann kurze Lieder mit wenigen Tasten, ohne Takt und ohne Noten.' : 'Großer Weg: sieben Welten mit Takt, Akkorden, beiden Händen und Noten. Danach geht das Wolkenreich auf.'} Sterne und Sticker bleiben beim Wechsel erhalten.</p></div><div class="seg" role="group" aria-label="Lernweg"><button data-weg="klein" aria-pressed="${klein()}">Klein</button><button data-weg="gross" aria-pressed="${!klein()}">Groß</button></div></div>
        ${sw('offen', 'Alle Lieder offen', 'Sonst geht die nächste Aufgabe erst mit einem Stern auf.', K().offen)}
        ${klein() ? '' : wolkenSterneOption()}
        <div class="opt"><div><b>${P.input.state}</b><p>Fürs Sterne-Sammeln: Mikrofon oder USB-MIDI.</p></div><button class="btn2" data-in>Ändern</button></div></section>${P.sicherungHtml()}<section class="card opts"><div class="opt"><div><b>Fortschritt zurücksetzen</b><p>Gilt nur für ${P.esc(P.s.name)}. Sterne, Sticker und Welten beginnen bei null. Davor entsteht eine Schutzkopie.</p></div><button class="btn2" data-reset>Zurücksetzen</button></div></section>
        <section class="card ktips"><h2>Tipps fürs Üben</h2>
        <h3>Das EZ-310 verbinden</h3><ul><li><b>Mit USB-Kabel:</b> Kabel in die Buchse „USB TO HOST“ hinten am EZ-310, dann bei „Womit spielst du?“ USB-MIDI wählen. So erkennt die App jeden Ton genau, und am EZ-310 leuchtet die nächste Taste auf. Am MacBook geht das in Chrome. Am iPad können Safari und Chrome kein MIDI, dort öffnet ihr PLAY 01 in der kostenlosen App „Web MIDI Browser“.</li><li><b>iPad ohne Kabel:</b> PLAY 01 hört übers Mikrofon zu. Das iPad nah ans Keyboard stellen, die Lautstärke am EZ-310 auf mittel, keine Begleitung und keinen Rhythmus laufen lassen.</li><li><b>Kopfhörer:</b> Steckt ein Kopfhörer im EZ-310, hört das iPad nichts mehr. Mit Kopfhörern also nur per USB spielen.</li><li><b>Klang:</b> Vorher die PIANO-Taste drücken und Transpose auf 0 lassen, sonst passen die Töne nicht zur App.</li></ul>
        <h3>So funktionieren die Sterne</h3><ul><li><b>1 Stern:</b> Lied oder Spiel geschafft, auch mit Hilfe und mehreren Versuchen. Damit geht die nächste Aufgabe auf.</li><li><b>2 Sterne:</b> Weitgehend allein, ab 75 von 100 Tönen auf Anhieb und höchstens einmal Hilfe von Pico.</li><li><b>3 Sterne:</b> Sehr sicher, ab 90 von 100 ohne Hilfe, oder ein zweites Mal sicher geschafft. Bei Takt-Liedern zählt das Spielen im Takt.</li><li><b>Nichts geht verloren:</b> Es zählt immer das beste Ergebnis. Keine Strafen, keine Serien, keine verlorenen Sterne nach Pausen.</li><li><b>Wenn es hakt:</b> Pico bietet eine leichtere Variante an: erst anhören, langsamer im Takt oder eine kleinere Runde.</li><li><b>Neu dazugekommen:</b> Aufgaben mit „Neu“ gab es noch nicht, als euer Kind dort war. Sie sind ein Angebot und halten nichts auf.</li><li><b>Hoch oder tief und Frage und Antwort:</b> Beim Hinhören zählt auch das Antippen der Bilder. Bei eigenen Antworten gibt es kein Falsch.</li><li><b>Aufbau der Welten:</b> Jede Welt hat 2–4 Aufgaben und zum Schluss ein Lied, das genau das Gelernte anwendet. Die übrigen Lieder stehen unter „Lieder“ zum freien Spielen.</li><li><b>Spiel-Aufgaben:</b> Bei „Taste finden“ und „Nachspielen“ gibt es 1 Stern ab 60 von 100 gleich richtigen Antworten (beim Nachspielen ab 50), 2 ab 80, 3 bei allen.</li><li><b>Im Takt:</b> Die nächste Taste wird kurz vorher schwach hell. Am besten drückt sie, wenn die Farbe voll wird.</li><li><b>Rhythmuswald:</b> Hier zählt der Takt. Die Aufgaben starten im Modus „Im Takt“: 1 Stern ab 60, 2 ab 80, 3 ab 95 von 100.</li><li><b>Nur echt gespielt:</b> Tippen auf dem Bildschirm ist zum Ausprobieren da und bringt keine Sterne. So zählt nur, was sie am Keyboard wirklich kann.</li></ul>
        ${klein() ? '' : `<h3>Das Wolkenreich</h3><ul><li><b>Wann:</b> Die zweite Karte geht auf, wenn jede Aufgabe auf allen sieben Inseln mindestens einen Stern hat. Die Inseln bleiben offen, nichts muss wiederholt werden.</li><li><b>Aufbau:</b> Jede Wolkeninsel hat drei Übungen und einen Abschlusssong, der genau das Geübte zusammensetzt.</li><li><b>1 Stern, Entdecken:</b> Einmal bis zum Ende, die richtige Taste leuchtet. Wer mag, überspringt das.</li><li><b>2 Sterne, Üben:</b> Die Taste leuchtet erst nach einem Fehler. Rund 8 von 10 Tönen stimmen auf Anhieb, im Takt und nach Gehör 6 von 10. Ab wie vielen Sternen es weitergeht, stellt ihr oben ein.</li><li><b>3 Sterne, Zeigen:</b> Ohne Licht und frühestens am nächsten Tag. Der Abschlusssong geht auf, wenn alle drei Übungen mindestens ${songSterne()} ${songSterne() === 1 ? 'Stern' : 'Sterne'} haben.</li><li><b>Wenn es hakt:</b> Nach zwei Versuchen übt Pico nur die knifflige Stelle, danach werden die Grenzen milder.</li></ul>`}
        ${klein() ? '' : `<h3>Picos Sternenreise</h3><ul><li><b>Wann:</b> Die dritte Karte geht auf, wenn alle Aufgaben im Wolkenreich zwei Sterne haben und das Konzert auf der Himmelsbühne gespielt ist.</li><li><b>Aufbau:</b> Sechs Planeten mit je drei Übungen und einem Abschlusssong. Freiwillige Zugaben halten nichts auf.</li><li><b>1 Stern, Erarbeiten:</b> Bis zum Ende mit dunklen Tasten. Der Knopf „Tipp“ zeigt die nächste Taste, so oft euer Kind mag.</li><li><b>2 Sterne, Können:</b> Rund 8 von 10 Tönen auf Anhieb, mit beiden Händen 7 von 10. Ein Tipp zählt nicht als Treffer.</li><li><b>3 Sterne, Vorspielen:</b> Frühestens am nächsten Tag, im Takt, 6 von 10. Das Tempo wählt euer Kind, langsam zählt voll. Beim Hören und Lesen sind es 8 von 10.</li><li><b>Kniffelstelle:</b> Nach einem Durchgang wählt euer Kind selbst, was schwer war, und übt nur diese Takte. Fragt ruhig nach: „Welche Stelle übst du morgen?“</li><li><b>Funkspruch:</b> Zwei kurze Aufgaben zum Aufwärmen, ohne Sterne. Klappt es nicht, schlägt Pico eine alte Aufgabe vor.</li><li><b>Was ihr hört, die App aber nicht:</b> Fingersatz, lockere Hände und die Klangidee, zum Beispiel „wie ein Schlaflied“. Schaut kurz hin. Eine einzelne Stunde bei einer Lehrkraft lohnt sich zum Start.</li><li><b>Am besten mit USB-Kabel:</b> Beim Schwanensee und bei weiten Lagen kann das Mikrofon einen Ton in der falschen Oktave überhören.</li></ul>`}
        <h3>Gut üben mit sieben</h3><ul><li><b>Kurz und oft:</b> Fünf bis zehn Minuten reichen, Pico erinnert einmal am Tag an eine Pause. Ein guter Ablauf: Pfoten aufwärmen, ein bekanntes Lied, eine neue Sache, ein Wunsch. Hört auf, solange es noch Spaß macht, am besten mit einem Lied, das sie schon kann.</li><li><b>Keine Serien:</b> Es gibt bewusst keine Tage in Folge, die reißen können. Der Regenbogen-Sticker zählt einfach Tage, an denen sie gespielt hat.</li><li><b>Sitzen:</b> So hoch, dass die Unterarme etwa waagerecht liegen, notfalls auf einem festen Kissen. Baumeln die Beine, hilft eine Fußbank.</li><li><b>Ständer:</b> Den X-Ständer stellen Erwachsene ein, am Gelenk kann man sich die Finger klemmen. Vorher das Keyboard herunternehmen.</li><li><b>Hände:</b> Die Hand rund halten, als läge ein kleiner Ball darunter. Der Daumen ist Finger 1 und liegt auf dem C.</li><li><b>Wenn es hakt:</b> Erst „Vorspielen“ anhören, dann im Warte-Modus Ton für Ton. Die App wartet, bis die richtige Taste kommt.</li><li><b>Loben:</b> Lobt das Dranbleiben, nicht nur die Sterne. Ein „Noch mal?“ nach einem Fehler ist ein Erfolg.</li></ul>
        <h3>Farben und Tiere</h3><p>Jeder Ton hat eine Farbe und ein Tier: ${[60, 62, 64, 65, 67, 69, 71].map((x) => `<span class="ktier" style="--kc:${P.KC(x)}">${P.name(x)} ${P.TIER(x)[1]} ${P.TIER(x)[0]}</span>`).join(' ')}. Es sind dieselben Tiere wie auf euren Aufklebern für die Tasten.</p><h3>B oder H?</h3><p>Es ist dieselbe Taste. Pico sagt immer <b>B</b>, das kleine <b>H</b> auf der Taste ist das Zeichen von eurem Aufkleber. Am leichtesten geht es mit dem Hasen: „Such den Hasen!“ In der Schule und in deutschen Notenbüchern heißt der Ton meist H. Die schwarze Taste links daneben heißt hier Ais.</p>
        <h3>Was das EZ-310 selbst kann</h3><ul><li><b>Leuchttasten:</b> Mit USB-Kabel steuert PLAY 01 sie selbst. Für die eingebauten Lieder und „Keys to Success“ zeigt das EZ-310 die Tasten auch ohne App an. Gut als Abwechslung.</li><li><b>Duo-Modus:</b> Teilt die Tastatur in zwei Hälften. So könnt ihr nebeneinander spielen, jeder in seiner Hälfte.</li></ul><p><a href="handbuch.html">Alles dazu im Handbuch zum EZ-310</a></p></section>`);
      P.sicherungWire(m); P.holenZeile(m);
      m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.weg) { K().weg = b.dataset.weg; if (window.WER.setzeFamilie) window.WER.setzeFamilie({ weg: { [P.wer]: b.dataset.weg } }); wahlWelt = null; P.save(); wegSetzen(); eltern(); const n = document.querySelector(`[data-weg=${b.dataset.weg}]`); if (n) n.focus(); return; } if (b.dataset.k === 'licht') { P.s.licht = P.s.licht === false; b.setAttribute('aria-checked', P.s.licht); P.save(); } else if (b.dataset.k === 'vorlesen') { P.s.vorlesen = !P.s.vorlesen; b.setAttribute('aria-checked', P.s.vorlesen); P.save(); if (P.s.vorlesen) P.sag(P.liestSelbst ? 'Hallo!' : 'Ich lese vor.'); } else if (b.dataset.k === 'offen') { K().offen = !K().offen; b.setAttribute('aria-checked', K().offen); P.save(); } else if ('songsterne' in b.dataset) { const n = Number(b.dataset.songsterne); if ([1, 2, 3].includes(n)) { K().wolkenSterne = n; P.save(); eltern(); } } else if ('in' in b.dataset) P.inputSheet(eltern); else if ('reset' in b.dataset) P.resetFragen(eltern); };
    }

    /* ---------- Pfoten aufwärmen ---------- */
    function pfoten(i = 0) {
      const p = PFOTEN[i], letzte = i === PFOTEN.length - 1, nx = naechste();
      const m = ctx.shell('start', `<div class="hd"><h1>Pfoten aufwärmen</h1><p>Schritt ${i + 1} von ${PFOTEN.length}</p></div><div class="card kpfoten"><div class="kpf ${p.k}" aria-hidden="true"><span>${pfote}</span><span>${pfote}</span><i></i></div><h2>${p.h}</h2><div class="kpico">${pico(letzte ? 'lob' : 'hallo')}<p>${p.t}</p></div><div class="row">${letzte ? '<a class="btn2" href="#start">Fertig</a>' : ''}${letzte ? `<a class="btn" href="#k-lied-${nx.id}">${istLied(nx) ? 'Zum Lied' : 'Zur Aufgabe'}</a>` : '<button class="btn" data-w>Weiter</button>'}</div></div>`);
      m.className = 'm-kids'; P.sag(p.t); const w = m.querySelector('[data-w]'); if (w) w.onclick = () => { P.still(); pfoten(i + 1); };
    }

    const V = { start, 'k-pfoten': () => pfoten(), weltkarte, wolken, sterne: sternkarte, lieder, spiele, sticker, eltern, 'k-frei': frei };
    const zeige = (h) => { const x = h.match(/^k-(lied|spiel|welt)-(.+)$/); if (x) ({ lied, spiel, welt })[x[1]](x[2]); else (V[h] || start)(); };
    P.stimmeLaden();
    return (h) => {
      P.still(true); wegSetzen(); // nach Zurücksetzen, Einspielen oder Abgleich gilt der Weg aus dem aktuellen Stand
      if (/^k-(lied-|spiel-|frei)/.test(h) && P.input.frageNoetig()) P.input.fragen().then(() => { if ((location.hash.slice(1) || 'start') === h) zeige(h); }); else zeige(h);
    };
  };
})();
