// Lehrplan der RIFF.-Musikschule.
// Saiten wie in Tabs: 1 = hohe e-Saite … 6 = tiefe E-Saite. Töne als MIDI-Nummern (E2 = 40).
// Phasen jeder Lektion: erklaeren → hoeren → sehen → verstehen → nachmachen → ueben

export const OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
export const PHASES = [
  ['erklaeren', 'Erklären'], ['hoeren', 'Hören'], ['sehen', 'Sehen'],
  ['verstehen', 'Verstehen'], ['nachmachen', 'Nachmachen'], ['ueben', 'Üben']
];

export const MODULES = [
  { id: 'm1', nr: 1, title: 'Griffbrett verstehen', sub: 'Töne, Halbtöne, Oktaven – die Landkarte deiner Gitarre', lessons: ['toene', 'halbton', 'oktaven'] },
  { id: 'm2', nr: 2, title: 'Intervalle', sub: 'Abstände hören und greifen', lessons: [], planned: ['Terz, Quinte, Oktave hören', 'Powerchords: die Quinte in der Praxis', 'Intervalle auf dem Griffbrett finden'] },
  { id: 'm3', nr: 3, title: 'Tonleitern', sub: 'Pentatonik, Blues-Tonleiter, Dur', lessons: ['penta1'], planned: ['Blues-Tonleiter: die Blue Note', 'Pentatonik Box 2 – raus aus der Box', 'Dur-Pentatonik: der helle Mayer-Sound'] },
  { id: 'm4', nr: 4, title: 'Akkorde', sub: 'Wie Akkorde gebaut sind und warum sie passen', lessons: [], planned: ['Dur und Moll: der Unterschied ist ein Ton', 'Stufen: I – IV – V', 'Septakkorde – der Blues-Sound', 'Triaden: kleine Akkorde, großer Effekt'] },
  { id: 'm5', nr: 5, title: 'Rhythmus & Timing', sub: 'Groove ist wichtiger als Tempo', lessons: [], planned: ['Viertel und Achtel', 'Shuffle und Triolen', 'Pausen spielen', 'Laid back: hinter dem Beat'] },
  { id: 'm6', nr: 6, title: 'Blues & John Mayer', sub: 'Phrasing, Bendings, Ausdruck', lessons: ['bendziel'], planned: ['Der 12-Takt-Blues', 'Vibrato mit Gefühl', 'Doublestops à la Mayer', 'Call & Response: Phrasing'] }
];

const n = (s, f) => OPEN[s] + f;

export const LESSONS = {
  toene: {
    title: 'Die zwölf Töne',
    goal: 'Du findest jeden Ton auf der tiefen E- und der A-Saite.',
    minutes: 15,
    steps: [
      { phase: 'erklaeren', type: 'explain', title: 'Das musikalische Alphabet',
        what: 'Es gibt nur sieben Stammtöne: <b>C D E F G A B</b>. Danach geht es wieder von vorn los. Zwischen den meisten Stammtönen liegt noch ein Zwischenton – insgesamt sind es <b>12 Töne</b>.',
        how: 'Auf der Gitarre ist <b>ein Bund = ein Halbton</b>. Zwischen zwei Stammtönen liegen meistens zwei Bünde. Ausnahme: <b>E–F</b> und <b>B–C</b> liegen direkt nebeneinander, nur ein Bund.',
        why: 'Wenn du weißt, wo die Töne liegen, musst du Licks nicht mehr auswendig lernen wie Telefonnummern. Du siehst plötzlich, <i>warum</i> ein Griff dort liegt, wo er liegt.' },
      { phase: 'hoeren', type: 'listen', title: 'So klingen die Töne nacheinander',
        text: 'Hör dir zuerst alle 12 Halbtöne auf der tiefen E-Saite an, dann nur die Stammtöne. Achte darauf: Von E nach F und von B nach C ist der Schritt kleiner.',
        items: [
          { label: 'Alle 12 Halbtöne (E bis E)', seq: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52], gap: 0.32 },
          { label: 'Nur die Stammtöne', seq: [40, 41, 43, 45, 47, 48, 50, 52], gap: 0.45 },
          { label: 'Kleiner Schritt: E → F', seq: [40, 41], gap: 0.7 },
          { label: 'Großer Schritt: F → G', seq: [41, 43], gap: 0.7 }
        ] },
      { phase: 'sehen', type: 'fretboard', title: 'Die Töne auf E- und A-Saite',
        text: 'Amber = Stammtöne, grau = Zwischentöne. Merk dir zuerst die Anker: <b>G im 3.</b>, <b>A im 5.</b> und <b>C im 8. Bund</b> der tiefen E-Saite. Auf der A-Saite: <b>C im 3.</b>, <b>D im 5.</b>, <b>E im 7. Bund</b>.',
        frets: [0, 12],
        dots: [
          ...[[0, 'E'], [1, 'F'], [3, 'G'], [5, 'A'], [7, 'B'], [8, 'C'], [10, 'D'], [12, 'E']].map(([f, t]) => ({ s: 6, f, t, c: 'root' })),
          ...[2, 4, 6, 9, 11].map((f) => ({ s: 6, f, c: 'ghost' })),
          ...[[0, 'A'], [2, 'B'], [3, 'C'], [5, 'D'], [7, 'E'], [8, 'F'], [10, 'G'], [12, 'A']].map(([f, t]) => ({ s: 5, f, t, c: 'note' })),
          ...[1, 4, 6, 9, 11].map((f) => ({ s: 5, f, c: 'ghost' }))
        ],
        playable: true,
        note: 'Die Zwischentöne haben zwei Namen: F♯ (Fis) ist dasselbe wie G♭ (Ges). Der Ton zwischen A und B heißt A♯ bzw. B♭. (In alten deutschen Notenbüchern heißt B übrigens „H“.)' },
      { phase: 'verstehen', type: 'quiz', title: 'Kurzer Check', questions: [
        { q: 'Welcher Ton liegt im 5. Bund der tiefen E-Saite?', options: ['G', 'A', 'B', 'C'], correct: 1, why: 'E (0) → F (1) → F♯ (2) → G (3) → G♯ (4) → A (5).' },
        { q: 'Zwischen welchen Stammtönen liegt nur ein Halbton?', options: ['E–F und B–C', 'C–D und F–G', 'A–B und D–E'], correct: 0, why: 'E–F und B–C sind die beiden Stellen ohne Zwischenton – auf der Gitarre direkt benachbarte Bünde.' },
        { q: 'Wo liegt das C auf der A-Saite?', options: ['1. Bund', '3. Bund', '5. Bund', '8. Bund'], correct: 1, why: 'A (0) → A♯ (1) → B (2) → C (3). B–C ist nur ein Halbton.' },
        { q: 'Hör genau: Welcher Schritt ist das?', audio: { seq: [47, 48], gap: 0.7 }, options: ['Halbton (1 Bund)', 'Ganzton (2 Bünde)'], correct: 0, why: 'Das war B → C, nur ein Bund Abstand.' }
      ] },
      { phase: 'nachmachen', type: 'play', title: 'Spiel die Anker-Töne',
        text: 'Mikrofon an und spiel nacheinander diese Töne auf der <b>tiefen E-Saite</b>. RIFF hört zu und hakt ab.',
        targets: [{ midi: 43, label: 'G · 3. Bund' }, { midi: 45, label: 'A · 5. Bund' }, { midi: 48, label: 'C · 8. Bund' }, { midi: 50, label: 'D · A-Saite 5. Bund' }] },
      { phase: 'ueben', type: 'practice', title: 'Töne-Training (5 Minuten)', bpm: 60,
        text: 'Langsam ist richtig. Sprich jeden Ton laut aus, während du ihn spielst – so verknüpft dein Kopf Klang, Name und Ort.',
        tasks: [
          'Tiefe E-Saite: Bund 0 bis 12 hoch und runter, jeden Ton laut benennen.',
          'Dasselbe auf der A-Saite.',
          'Suchspiel: Denk dir einen Stammton (z. B. D) und finde ihn auf beiden Saiten in unter 3 Sekunden.',
          'Bonus: Die tiefe E- und die hohe e-Saite sind gleich – du kennst jetzt also schon drei Saiten!'
        ] }
    ]
  },

  halbton: {
    title: 'Halbton und Ganzton',
    goal: 'Du verstehst, wie weit ein Bending gehen muss – und hörst den Unterschied.',
    minutes: 15,
    steps: [
      { phase: 'erklaeren', type: 'explain', title: 'Die Maßeinheit der Musik',
        what: 'Ein <b>Halbton</b> ist der kleinste Abstand zwischen zwei Tönen: <b>1 Bund</b>. Ein <b>Ganzton</b> sind zwei Halbtöne: <b>2 Bünde</b>.',
        how: 'Beim Bending ersetzt du die Bünde durch Ziehen: Ein <b>Halbton-Bending</b> muss so klingen wie der nächste Bund, ein <b>Ganzton-Bending</b> wie zwei Bünde höher. Trick: Spiel den Zielton vorher einmal gegriffen an, dann weiß dein Ohr, wohin.',
        why: 'Ein Bending, das zu tief landet, klingt schief – das hört jeder, auch ohne Theorie. John Mayer zieht fast immer exakt auf den Zielton und hält ihn dann mit Vibrato.' },
      { phase: 'hoeren', type: 'listen', title: 'Halbton, Ganzton, Bending',
        text: 'Hör dir den Unterschied an. Das letzte Beispiel ist absichtlich zu wenig gezogen – so soll es <i>nicht</i> klingen.',
        items: [
          { label: 'Halbton: G → G♯', seq: [67, 68], gap: 0.7 },
          { label: 'Ganzton: G → A', seq: [67, 69], gap: 0.7 },
          { label: 'Ganzton-Bending G → A (richtig)', bend: [67, 2] },
          { label: 'Bending zu tief (falsch)', bend: [67, 1.55] }
        ] },
      { phase: 'sehen', type: 'fretboard', title: 'Bending auf der B-Saite',
        text: 'Du greifst das <b>G im 8. Bund</b> der B-Saite (Amber) und ziehst es so weit, bis es klingt wie das <b>A im 10. Bund</b> (grün). Der Pfeil zeigt: Ganzton = 1.',
        frets: [5, 12],
        dots: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 9, c: 'ghost' }, { s: 2, f: 10, t: 'A', c: 'target' }],
        playable: true },
      { phase: 'verstehen', type: 'quiz', title: 'Kurzer Check', questions: [
        { q: 'Wie viele Bünde entsprechen einem Ganzton?', options: ['1', '2', '3'], correct: 1, why: 'Ganzton = 2 Halbtöne = 2 Bünde.' },
        { q: 'Du ziehst die B-Saite im 8. Bund einen Ganzton. Wie soll es klingen?', options: ['Wie der 9. Bund', 'Wie der 10. Bund', 'Wie der 12. Bund'], correct: 1, why: '8 + 2 Bünde = 10. Bund.' },
        { q: 'Hör hin: Halbton oder Ganzton?', audio: { seq: [64, 66], gap: 0.7 }, options: ['Halbton', 'Ganzton'], correct: 1, why: 'E → F♯ sind zwei Bünde: ein Ganzton.' },
        { q: 'Hör hin: War das Bending sauber?', audio: { bend: [67, 1.55] }, options: ['Ja, sauber auf dem Zielton', 'Nein, zu tief'], correct: 1, why: 'Es fehlte fast ein Viertelton – typischer Anfängerfehler. Lösung: mehr Finger zum Schieben nehmen.' }
      ] },
      { phase: 'nachmachen', type: 'play', title: 'Erst greifen, dann ziehen',
        text: 'Spiel zuerst beide Töne gegriffen, dann das Bending. Für das Bending: <b>Ringfinger</b> im 8. Bund, Zeige- und Mittelfinger liegen dahinter und schieben mit. Zieh, bis RIFF das A erkennt.',
        targets: [{ midi: 67, label: 'G · B-Saite 8. Bund' }, { midi: 69, label: 'A · B-Saite 10. Bund' }, { midi: 69, label: 'Bending: 8. Bund auf A ziehen' }] },
      { phase: 'ueben', type: 'practice', title: 'Bending-Training', bpm: 60,
        text: 'Kurz, aber jeden Tag. Zehn saubere Bendings bringen mehr als hundert schiefe.',
        tasks: [
          'Zielton zuerst: 10. Bund anspielen, dann 8. Bund ziehen, bis es gleich klingt.',
          'Drei Finger nutzen: Der Ringfinger zieht, Zeige- und Mittelfinger schieben mit. Die Kraft kommt aus dem Handgelenk (wie Türklinke drehen).',
          'Im Bending-Check (Tools): 10 Ganzton-Bendings – Ziel: 7 von 10 „Getroffen“.'
        ],
        link: { href: '#/tools', label: 'Bending-Check öffnen' } }
    ]
  },

  oktaven: {
    title: 'Oktaven finden',
    goal: 'Du findest zu jedem Ton blitzschnell die Oktave – zwei Griffmuster reichen.',
    minutes: 15,
    steps: [
      { phase: 'erklaeren', type: 'explain', title: 'Gleicher Ton, eine Etage höher',
        what: 'Eine <b>Oktave</b> ist derselbe Ton, nur höher (genau 12 Halbtöne). A und das nächste A klingen fast wie ein Ton.',
        how: '<b>Muster 1</b> (von E- oder A-Saite): zwei Saiten höher, <b>zwei Bünde</b> weiter. <b>Muster 2</b> (von D- oder G-Saite): zwei Saiten höher, <b>drei Bünde</b> weiter – weil die B-Saite einen Halbton tiefer gestimmt ist als die anderen Abstände.',
        why: 'Mit Oktaven findest du jeden Ton an mehreren Stellen. Und Oktav-Licks klingen dick und warm – ein Klassiker im Jazz und auch bei Mayer.' },
      { phase: 'hoeren', type: 'listen', title: 'So klingt eine Oktave',
        text: 'Erst nacheinander, dann zusammen. Fast wie ein einziger, voller Ton.',
        items: [
          { label: 'A → A (nacheinander)', seq: [45, 57], gap: 0.8 },
          { label: 'A + A (zusammen)', chord: [45, 57] },
          { label: 'D + D (zusammen)', chord: [50, 62] },
          { label: 'Oktav-Melodie', chords: [[43, 55], [45, 57], [48, 60], [45, 57]], gap: 0.6 }
        ] },
      { phase: 'sehen', type: 'fretboard', title: 'Die zwei Oktav-Muster',
        text: '<b>Muster 1:</b> A im 5. Bund der E-Saite → A im 7. Bund der D-Saite. Ebenso D (A-Saite, 5.) → D (G-Saite, 7.). <b>Muster 2:</b> G auf der G-Saite (12.) → G auf der hohen e-Saite (15.) – drei Bünde weiter.',
        frets: [3, 15],
        dots: [
          { s: 6, f: 5, t: 'A', c: 'root' }, { s: 4, f: 7, t: 'A', c: 'target' },
          { s: 5, f: 5, t: 'D', c: 'root' }, { s: 3, f: 7, t: 'D', c: 'target' },
          { s: 3, f: 12, t: 'G', c: 'root' }, { s: 1, f: 15, t: 'G', c: 'target' }
        ],
        playable: true },
      { phase: 'verstehen', type: 'quiz', title: 'Kurzer Check', questions: [
        { q: 'G liegt im 3. Bund der tiefen E-Saite. Wo ist die Oktave auf der D-Saite?', options: ['3. Bund', '5. Bund', '7. Bund'], correct: 1, why: 'Muster 1: zwei Saiten höher, zwei Bünde weiter → 3 + 2 = 5.' },
        { q: 'Wie viele Halbtöne hat eine Oktave?', options: ['7', '8', '12'], correct: 2, why: 'Alle 12 Töne, dann ist man wieder beim selben Ton.' },
        { q: 'Warum ist Muster 2 (ab G-Saite) um einen Bund verschoben?', options: ['Die B-Saite ist eine große Terz statt einer Quarte über der G-Saite gestimmt', 'Die G-Saite ist dicker', 'Das ist reine Geschmackssache'], correct: 0, why: 'Alle Saiten sind im Quartabstand gestimmt – außer G → B. Dieser eine Halbton Unterschied verschiebt jedes Muster, das über die B-Saite geht.' }
      ] },
      { phase: 'nachmachen', type: 'play', title: 'Oktaven spielen',
        text: 'Spiel die Töne einzeln nacheinander. Tipp für später: Beim Oktavgriff dämpft die Unterseite des Zeigefingers die Saite dazwischen ab.',
        targets: [{ midi: 45, label: 'A · E-Saite 5. Bund' }, { midi: 57, label: 'A · D-Saite 7. Bund' }, { midi: 50, label: 'D · A-Saite 5. Bund' }, { midi: 62, label: 'D · G-Saite 7. Bund' }] },
      { phase: 'ueben', type: 'practice', title: 'Oktav-Wanderung', bpm: 60,
        text: 'Zeigefinger auf der tiefen Saite, Ringfinger zwei Saiten höher. Die Saite dazwischen wird abgedämpft – dann kannst du kräftig über alle Saiten schlagen.',
        tasks: [
          'Oktavgriff auf der E-Saite von F (1. Bund) bis E (12. Bund) schieben, jeden Ton laut benennen.',
          'Dasselbe von der A-Saite aus.',
          'Mit Abdämpfen: kräftig über alle Saiten anschlagen – es dürfen nur die zwei Oktav-Töne klingen.'
        ] }
    ]
  },

  penta1: {
    title: 'Moll-Pentatonik · Box 1',
    goal: 'Du spielst die A-Moll-Pentatonik im 5. Bund und weißt, wo die Grundtöne liegen.',
    minutes: 20,
    steps: [
      { phase: 'erklaeren', type: 'explain', title: 'Fünf Töne für tausend Solos',
        what: '<b>Penta</b> heißt fünf: Die Pentatonik hat nur fünf Töne. In <b>A-Moll</b> sind das <b>A C D E G</b>. „Box 1“ ist das bekannteste Griffmuster dafür, zwischen dem 5. und 8. Bund.',
        how: 'Zeigefinger liegt im <b>5. Bund</b>, Ringfinger im <b>7.</b>, kleiner Finger im <b>8. Bund</b>. Pro Saite spielst du genau zwei Töne. Die <b>Grundtöne A</b> (amber) sind deine Heimat: tiefe E-Saite 5, D-Saite 7, hohe e-Saite 5.',
        why: 'Fast jedes Blues- und Rock-Solo nutzt diese Box – auch John Mayer, vor allem in langsamen Bluesnummern. Mit nur fünf Tönen gibt es kaum „falsche“ Töne, so kannst du dich voll auf Ausdruck und Timing konzentrieren.' },
      { phase: 'hoeren', type: 'listen', title: 'Die Box im Ohr',
        text: 'Hör die Tonleiter hoch und runter, danach ein kleines Lick nur aus diesen Tönen.',
        items: [
          { label: 'Box 1 aufwärts', seq: [45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72], gap: 0.3 },
          { label: 'Box 1 abwärts', seq: [72, 69, 67, 64, 62, 60, 57, 55, 52, 50, 48, 45], gap: 0.3 },
          { label: 'Kleines Blues-Lick', seq: [69, 72, 69, 67, 64, 67, 64, 62, 57], gap: [0.22, 0.22, 0.22, 0.45, 0.22, 0.22, 0.22, 0.45, 0.8] }
        ] },
      { phase: 'sehen', type: 'fretboard', title: 'Box 1 auf dem Griffbrett',
        text: 'Amber = Grundton A. Tipp auf „Abspielen“ – die Töne leuchten in Spielreihenfolge auf. Fingersatz: 5. Bund Zeigefinger, 7. Bund Ringfinger, 8. Bund kleiner Finger.',
        frets: [3, 10],
        dots: [
          { s: 6, f: 5, t: 'A', c: 'root' }, { s: 6, f: 8, t: 'C', c: 'note' },
          { s: 5, f: 5, t: 'D', c: 'note' }, { s: 5, f: 7, t: 'E', c: 'note' },
          { s: 4, f: 5, t: 'G', c: 'note' }, { s: 4, f: 7, t: 'A', c: 'root' },
          { s: 3, f: 5, t: 'C', c: 'note' }, { s: 3, f: 7, t: 'D', c: 'note' },
          { s: 2, f: 5, t: 'E', c: 'note' }, { s: 2, f: 8, t: 'G', c: 'note' },
          { s: 1, f: 5, t: 'A', c: 'root' }, { s: 1, f: 8, t: 'C', c: 'note' }
        ],
        playable: true, order: 'scale' },
      { phase: 'verstehen', type: 'quiz', title: 'Kurzer Check', questions: [
        { q: 'Wie viele Töne hat eine Pentatonik?', options: ['5', '7', '12'], correct: 0, why: 'Penta = fünf. Die normale Tonleiter hat sieben.' },
        { q: 'Welche Töne gehören zur A-Moll-Pentatonik?', options: ['A C D E G', 'A B C D E', 'A C E G B'], correct: 0, why: 'A C D E G – Grundton, kleine Terz, Quarte, Quinte, kleine Septime.' },
        { q: 'Wo liegen die Grundtöne A in Box 1?', options: ['E-Saite 5, D-Saite 7, e-Saite 5', 'A-Saite 5, G-Saite 5', 'Nur auf der B-Saite'], correct: 0, why: 'Drei A in der Box: tief, mittel, hoch. Solos klingen „fertig“, wenn sie auf einem davon landen.' },
        { q: 'Hör hin: Endet dieses Lick auf dem Grundton?', audio: { seq: [64, 67, 64, 62, 57], gap: 0.35 }, options: ['Ja', 'Nein'], correct: 0, why: 'Der letzte Ton ist das A auf der D-Saite (7. Bund) – deshalb klingt es abgeschlossen.' }
      ] },
      { phase: 'nachmachen', type: 'play', title: 'Die ersten sechs Töne',
        text: 'Spiel die Box aufwärts, langsam, Ton für Ton – auf den drei tiefen Saiten.',
        targets: [
          { midi: 45, label: 'A · E 5' }, { midi: 48, label: 'C · E 8' }, { midi: 50, label: 'D · A 5' },
          { midi: 52, label: 'E · A 7' }, { midi: 55, label: 'G · D 5' }, { midi: 57, label: 'A · D 7' }
        ] },
      { phase: 'ueben', type: 'practice', title: 'Box 1 in Achteln', bpm: 60,
        text: 'Zwei Töne pro Klick (Achtel). Wechselschlag: ab – auf – ab – auf. Erst wenn es dreimal sauber läuft, das Tempo erhöhen.',
        tasks: [
          'Box 1 hoch und runter, Achtel bei 60 BPM. Immer auf dem A anfangen und enden.',
          'Sauber? Dann 70 und 80 BPM.',
          'Improvisieren: Nur die oberen drei Saiten, langsam, mit Pausen. Jede Phrase endet auf einem A.',
          'Bonus: Leg einen A-Moll-Backing-Track in RIFF an und spiel darüber.'
        ] }
    ]
  },

  bendziel: {
    title: 'Bending-Ziele in der Pentatonik',
    goal: 'Du weißt, auf welche Töne man in Box 1 zieht – und warum das so gut klingt.',
    minutes: 20,
    steps: [
      { phase: 'erklaeren', type: 'explain', title: 'Ziehen mit Ziel',
        what: 'Ein Bending landet idealerweise auf einem <b>Ton der Tonleiter</b>. In Box 1 sind die Klassiker: <b>D → E</b> (G-Saite, 7. Bund) und <b>G → A</b> (B-Saite, 8. Bund) – beides Ganzton-Bendings.',
        how: 'Zielton zuerst gegriffen anspielen, dann ziehen, oben <b>halten</b>, erst dann Vibrato. Bonus: Das C (hohe e-Saite, 8. Bund) nur einen Hauch ziehen – der „Blues-Curl“, ein Viertelton.',
        why: 'G → A landet auf dem <b>Grundton</b> – das Ohr hört eine Auflösung, wie ein Satz mit Punkt. Genau dieses „Ankommen“ macht Mayers Phrasing so singend.' },
      { phase: 'hoeren', type: 'listen', title: 'Drei Bendings',
        text: 'Hör, wie unterschiedlich sich die Ziele anfühlen. Das letzte ist wieder absichtlich zu tief.',
        items: [
          { label: 'D → E (G-Saite, 7. Bund)', bend: [62, 2] },
          { label: 'G → A (B-Saite, 8. Bund) – Auflösung', bend: [67, 2] },
          { label: 'Blues-Curl auf C (¼ Ton)', bend: [72, 0.5] },
          { label: 'G → A, aber zu tief', bend: [67, 1.5] }
        ] },
      { phase: 'sehen', type: 'fretboard', title: 'Die Bending-Punkte in Box 1',
        text: 'Amber = wo du greifst, grün = wo der Ton hin soll. Der Pfeil zeigt die Bending-Weite.',
        frets: [3, 11],
        dots: [
          { s: 3, f: 7, t: 'D', c: 'root', bend: '1' }, { s: 3, f: 9, t: 'E', c: 'target' },
          { s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 10, t: 'A', c: 'target' },
          { s: 1, f: 8, t: 'C', c: 'root', bend: '¼' },
          { s: 1, f: 5, t: 'A', c: 'note' }, { s: 2, f: 5, t: 'E', c: 'note' }
        ],
        playable: true },
      { phase: 'verstehen', type: 'quiz', title: 'Kurzer Check', questions: [
        { q: 'Ein Ganzton-Bending von D (G-Saite, 7. Bund) landet auf …', options: ['E', 'F', 'F♯'], correct: 0, why: 'D + 2 Halbtöne = E – ein Ton der Pentatonik.' },
        { q: 'Warum klingt das Bending G → A so „fertig“?', options: ['A ist der Grundton – das Ohr hört eine Auflösung', 'Weil es der höchste Ton ist', 'Weil die B-Saite dünner ist'], correct: 0, why: 'Wer auf dem Grundton landet, beendet den musikalischen Satz.' },
        { q: 'Hör hin: Sauber oder zu tief?', audio: { bend: [67, 2] }, options: ['Sauber', 'Zu tief'], correct: 0, why: 'Genau auf dem A gelandet.' },
        { q: 'Und dieses?', audio: { bend: [62, 1.6] }, options: ['Sauber', 'Zu tief'], correct: 1, why: 'Knapp daneben ist auch daneben – das Ohr merkt es sofort.' }
      ] },
      { phase: 'nachmachen', type: 'play', title: 'Zieh auf den Zielton',
        text: 'Greif den amberfarbenen Ton und zieh, bis RIFF den Zielton erkennt. Dann oben halten.',
        targets: [{ midi: 64, label: 'G-Saite 7. Bund → auf E ziehen' }, { midi: 69, label: 'B-Saite 8. Bund → auf A ziehen' }] },
      { phase: 'ueben', type: 'practice', title: 'Ziehen, halten, singen lassen', bpm: 60,
        text: 'Das Ziel ist nicht Geschwindigkeit, sondern dass jeder gezogene Ton „singt“.',
        tasks: [
          'Je 5× D → E und G → A: Zielton gegriffen vorspielen, dann ziehen.',
          'Bending oben 2 Klicks halten, dann leichtes Vibrato (das Bending ein wenig nachlassen und wieder ziehen).',
          'Mini-Lick: e-Saite 5 (A) → B-Saite 8 auf A ziehen → loslassen → G-Saite 7 → D-Saite 7 (A). Langsam, mit Pausen.',
          'Kontrolle im Bending-Check: 7 von 10 getroffen.'
        ],
        link: { href: '#/tools', label: 'Bending-Check öffnen' } }
    ]
  }
};

export function midiOf(s, f) { return n(s, f); }
