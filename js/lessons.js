// Lehrplan der Gitarrenschule – Musik zuerst, Theorie in kleinen Häppchen.
// Saiten wie in Tabs: 1 = hohe e-Saite … 6 = tiefe E-Saite. Töne als MIDI-Nummern (E2 = 40).
// Jede Lektion hat sechs Stationen:
//   hook (Hör mal) → story (Kapiert) → hunt (Griffbrett-Jagd) → ear (Ohr-Duell) → play (Dein Einsatz) → jam (Jam)

export const OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
export const STATIONS = [
  ['hook', 'Hör mal'], ['story', 'Kapiert'], ['hunt', 'Finden'],
  ['ear', 'Ohr-Duell'], ['play', 'Dein Einsatz'], ['jam', 'Jam']
];
export const LEVELS = [
  [0, 'Zimmer-Gitarrist'], [120, 'Garagen-Gitarrist'], [300, 'Kneipen-Gitarrist'],
  [550, 'Club-Gitarrist'], [900, 'Bühnen-Profi'], [1400, 'Blues-Legende']
];

export const MODULES = [
  { id: 'm1', nr: 1, title: 'Dein Griffbrett', sub: 'Vom Saiten-Wirrwarr zur Landkarte', lessons: ['toene', 'halbton', 'oktaven'] },
  { id: 'm2', nr: 2, title: 'Abstände hören', sub: 'Warum manche Töne zusammen gut klingen', lessons: [], planned: ['Powerchords: zwei Töne, voller Sound', 'Terz: fröhlich oder traurig?', 'Intervalle blind finden'] },
  { id: 'm3', nr: 3, title: 'Solo-Werkzeug', sub: 'Die Tonleitern, aus denen Solos gebaut sind', lessons: ['penta1'], planned: ['Die Blue Note: der eine schmutzige Ton', 'Raus aus der Box', 'Dur-Pentatonik: der helle Mayer-Sound'] },
  { id: 'm4', nr: 4, title: 'Akkorde knacken', sub: 'Was in einem Akkord steckt', lessons: [], planned: ['Dur oder Moll? Ein Ton macht’s', 'I – IV – V: das Gerüst von tausend Songs', 'Septakkorde: der Blues-Sound', 'Triaden: kleine Griffe, großer Effekt'] },
  { id: 'm5', nr: 5, title: 'Groove', sub: 'Timing schlägt Tempo', lessons: [], planned: ['Achtel, die grooven', 'Shuffle: der Blues-Rhythmus', 'Pausen spielen', 'Laid back: hinter dem Beat'] },
  { id: 'm6', nr: 6, title: 'Blues & John Mayer', sub: 'Phrasing, Bendings, Gefühl', lessons: ['bendziel'], planned: ['Der 12-Takt-Blues', 'Vibrato mit Gefühl', 'Doublestops à la Mayer', 'Call & Response'] }
];

const AM_GROOVE = {
  bpm: 76,
  bars: [
    { chord: [57, 60, 64, 67], bass: [[0, 33], [1.5, 33], [2, 40], [3, 43]] },
    { chord: [57, 60, 64, 67], bass: [[0, 33], [1.5, 33], [2, 45], [3, 43]] },
    { chord: [50, 57, 60, 65], bass: [[0, 38], [1.5, 38], [2, 45], [3, 48]] },
    { chord: [57, 60, 64, 67], bass: [[0, 33], [1.5, 33], [2, 40], [3, 31]] }
  ]
};
const EM_GROOVE = {
  bpm: 84,
  bars: [
    { chord: [52, 55, 59, 62], bass: [[0, 28], [1.5, 28], [2, 35], [3, 38]] },
    { chord: [52, 55, 59, 62], bass: [[0, 28], [1.5, 28], [2, 40], [3, 38]] }
  ]
};
const BOX1 = [
  { s: 6, f: 5, t: 'A', c: 'root' }, { s: 6, f: 8, t: 'C' },
  { s: 5, f: 5, t: 'D' }, { s: 5, f: 7, t: 'E' },
  { s: 4, f: 5, t: 'G' }, { s: 4, f: 7, t: 'A', c: 'root' },
  { s: 3, f: 5, t: 'C' }, { s: 3, f: 7, t: 'D' },
  { s: 2, f: 5, t: 'E' }, { s: 2, f: 8, t: 'G' },
  { s: 1, f: 5, t: 'A', c: 'root' }, { s: 1, f: 8, t: 'C' }
];

export const LESSONS = {
  toene: {
    title: 'Das Griffbrett ist eine Landkarte',
    teaser: 'Nach 15 Minuten findest du jeden Ton auf den zwei dicken Saiten.',
    minutes: 15,
    stations: {
      hook: {
        line: 'Dieses Riff besteht aus genau vier Tönen auf einer einzigen Saite. Gleich weißt du, welche – und findest sie blind.',
        play: { seq: [40, 40, 43, 45, 40, 40, 46, 45, 40, 43, 40], gap: [0.22, 0.22, 0.22, 0.45, 0.22, 0.22, 0.22, 0.45, 0.22, 0.22, 0.8] },
        board: { frets: [0, 7], dots: [{ s: 6, f: 0, t: 'E', c: 'root' }, { s: 6, f: 3, t: 'G' }, { s: 6, f: 5, t: 'A' }, { s: 6, f: 6, t: 'A♯' }] }
      },
      story: [
        { say: 'Musik hat nur <b>sieben Buchstaben</b>: C D E F G A B. Danach fängt alles von vorne an – nur höher.', play: { seq: [48, 50, 52, 53, 55, 57, 59, 60], gap: 0.28 } },
        { say: 'Auf der Gitarre ist <b>jeder Bund ein Mini-Schritt</b> nach oben. Ein Halbton.', play: { seq: [40, 41, 42, 43, 44, 45], gap: 0.25 }, board: { frets: [0, 5], dots: [0, 1, 2, 3, 4, 5].map((f) => ({ s: 6, f })) } },
        { say: 'Zwischen fast allen Buchstaben liegt ein Extra-Ton. Nur <b>E–F</b> und <b>B–C</b> sind direkte Nachbarn – ohne Lücke.', play: { seq: [40, 41, 47, 48], gap: 0.5 }, board: { frets: [0, 12], dots: [[0, 'E'], [1, 'F'], [3, 'G'], [5, 'A'], [7, 'B'], [8, 'C'], [10, 'D'], [12, 'E']].map(([f, t]) => ({ s: 6, f, t })) } },
        { say: 'Dein Trick: <b>drei Anker</b> auf der dicken E-Saite. G im 3., A im 5., C im 8. Bund. Von dort zählst du dich überall hin.', play: { seq: [43, 45, 48], gap: 0.5 }, board: { frets: [0, 12], dots: [{ s: 6, f: 3, t: 'G', c: 'root' }, { s: 6, f: 5, t: 'A', c: 'root' }, { s: 6, f: 8, t: 'C', c: 'root' }] } },
        { say: 'Und die A-Saite? Gleiches Spiel: <b>C im 3., D im 5., E im 7.</b> Bund. Damit kennst du das halbe Griffbrett.', play: { seq: [48, 50, 52], gap: 0.5 }, board: { frets: [0, 12], dots: [{ s: 5, f: 3, t: 'C', c: 'root' }, { s: 5, f: 5, t: 'D', c: 'root' }, { s: 5, f: 7, t: 'E', c: 'root' }] } }
      ],
      hunt: {
        frets: [0, 12], strings: [5, 6],
        rounds: [
          { say: 'Wo ist das <b>A</b> auf der E-Saite?', find: [[6, 5]] },
          { say: 'Finde <b>beide C</b> – auf E- und A-Saite.', find: [[6, 8], [5, 3]] },
          { say: 'Alle <b>A</b>s! Auf beiden Saiten, bis Bund 12.', find: [[6, 5], [5, 0], [5, 12]] },
          { say: 'Nur hören: Welcher Ton ist das? Tipp ihn auf der E-Saite an.', audio: 43, find: [[6, 3]] },
          { say: 'Und dieser hier – auf der A-Saite.', audio: 50, find: [[5, 5]] }
        ]
      },
      ear: { title: 'Kleiner oder großer Schritt?', kinds: ['steps'], rounds: 8 },
      play: {
        line: 'Gitarre in die Hand! Spiel die drei Anker auf der dicken E-Saite – Continuum hört zu.',
        targets: [{ midi: 43, label: 'G · 3. Bund' }, { midi: 45, label: 'A · 5. Bund' }, { midi: 48, label: 'C · 8. Bund' }, { midi: 46, label: 'Bonus: A♯ · 6. Bund' }]
      },
      jam: {
        line: 'Groove läuft! Spiel nur auf der dicken E-Saite: <b>E, G, A, B, D</b>. Mehr brauchst du nicht für ein Riff.',
        groove: EM_GROOVE,
        board: { frets: [0, 12], dots: [{ s: 6, f: 0, t: 'E', c: 'root' }, { s: 6, f: 3, t: 'G' }, { s: 6, f: 5, t: 'A' }, { s: 6, f: 7, t: 'B' }, { s: 6, f: 10, t: 'D' }, { s: 6, f: 12, t: 'E', c: 'root' }] },
        challenges: ['Spiel nur E und G', 'Wiederhol ein kurzes Riff 4×', 'Mach eine ganze Takt-Pause', 'Ende auf dem E']
      }
    }
  },

  halbton: {
    title: 'Wie weit muss ich ziehen?',
    teaser: 'Bendings, die singen statt jaulen.',
    minutes: 15,
    stations: {
      hook: {
        line: 'Zweimal dasselbe Bending. Eins singt, eins jault. Nach dieser Lektion spielst du immer das erste.',
        play: { bends: [[67, 2], [67, 1.55]] },
        board: { frets: [5, 12], dots: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 10, t: 'A', c: 'target' }] }
      },
      story: [
        { say: '<b>Ein Bund = ein Halbton.</b> Der kleinste Schritt in der Musik.', play: { seq: [67, 68], gap: 0.6 }, board: { frets: [5, 12], dots: [{ s: 2, f: 8, t: 'G' }, { s: 2, f: 9, t: 'G♯' }] } },
        { say: '<b>Zwei Bünde = ein Ganzton.</b> Doppelt so weit.', play: { seq: [67, 69], gap: 0.6 }, board: { frets: [5, 12], dots: [{ s: 2, f: 8, t: 'G' }, { s: 2, f: 10, t: 'A', c: 'target' }] } },
        { say: 'Ein Bending ist ein Bund-Sprung <b>ohne Bund</b>: Du ziehst, bis es klingt wie zwei Bünde höher.', play: { bend: [67, 2] }, board: { frets: [5, 12], dots: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 10, t: 'A', c: 'target' }] } },
        { say: 'Profi-Trick <b>„Ohr-Navi“</b>: Erst den Zielton greifen, dann ziehen. Dein Ohr weiß jetzt, wo es hin soll.', play: { seq: [69], gap: 0.9, then: { bend: [67, 2] } } },
        { say: 'Die Kraft kommt aus dem <b>Handgelenk</b>, wie beim Türklinke-Drehen. Ringfinger zieht, Zeige- und Mittelfinger schieben mit.' }
      ],
      hunt: {
        frets: [3, 12], strings: [1, 2, 3],
        rounds: [
          { say: 'B-Saite, 8. Bund, Ganzton-Bending. Wo liegt der Zielton <b>gegriffen</b>?', find: [[2, 10]], show: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }] },
          { say: 'G-Saite, 7. Bund, Ganzton. Wo ist das Ziel?', find: [[3, 9]], show: [{ s: 3, f: 7, t: 'D', c: 'root', bend: '1' }] },
          { say: 'Hohe e-Saite, 5. Bund, nur ein <b>Halbton</b>. Wohin?', find: [[1, 6]], show: [{ s: 1, f: 5, t: 'A', c: 'root', bend: '½' }] },
          { say: 'Hör zu: Auf diesem Ton landet ein Ganzton-Bending der B-Saite. Wo wurde <b>gestartet</b>?', audio: 66, find: [[2, 5]] }
        ]
      },
      ear: { title: 'Singt es oder jault es?', kinds: ['bend', 'steps'], rounds: 8 },
      play: {
        line: 'Ohr-Navi in Aktion: erst gegriffen, dann gezogen. Continuum sagt dir, ob du ankommst.',
        targets: [{ midi: 69, label: 'A · B-Saite 10. Bund (greifen)' }, { midi: 69, label: 'Jetzt: 8. Bund auf A ziehen' }, { midi: 64, label: 'Bonus: G-Saite 7. Bund auf E ziehen' }]
      },
      jam: {
        line: 'Langsamer Groove in A-Moll. Deine Aufgabe: <b>auf jede Eins</b> das Bending G → A, oben halten, wackeln lassen.',
        groove: AM_GROOVE,
        board: { frets: [3, 11], dots: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 10, t: 'A', c: 'target' }, { s: 1, f: 5, t: 'A' }, { s: 2, f: 5, t: 'E' }, { s: 3, f: 7, t: 'D', bend: '1' }] },
        challenges: ['Bending 2 Schläge halten', 'Vibrato oben dazu', 'Langsam wieder runter lassen', 'Mit Pause davor – Spannung!']
      }
    }
  },

  oktaven: {
    title: 'Zwei Etagen, ein Ton',
    teaser: 'Oktaven: fetter Sound und eine Abkürzung übers Griffbrett.',
    minutes: 15,
    stations: {
      hook: {
        line: 'Klingt nach Jazz-Club, oder? Das sind immer nur zwei Finger – derselbe Ton, zwei Etagen übereinander.',
        play: { chords: [[45, 57], [48, 60], [50, 62], [52, 64], [50, 62], [48, 60], [45, 57]], gap: [0.35, 0.35, 0.35, 0.7, 0.35, 0.35, 0.9] },
        board: { frets: [3, 10], dots: [{ s: 6, f: 5, t: 'A', c: 'root' }, { s: 4, f: 7, t: 'A', c: 'target' }] }
      },
      story: [
        { say: 'Eine <b>Oktave</b> ist derselbe Ton – nur doppelt so hoch. Zusammen klingt es wie ein einziger, fetter Ton.', play: { chord: [45, 57] } },
        { say: '<b>Muster 1:</b> zwei Saiten höher, zwei Bünde weiter. Funktioniert von der E- und der A-Saite.', play: { seq: [45, 57], gap: 0.6 }, board: { frets: [3, 10], dots: [{ s: 6, f: 5, t: 'A', c: 'root' }, { s: 4, f: 7, t: 'A', c: 'target' }, { s: 5, f: 5, t: 'D', c: 'root' }, { s: 3, f: 7, t: 'D', c: 'target' }] } },
        { say: '<b>Muster 2:</b> Sobald du über die B-Saite springst, <b>drei Bünde</b> weiter. Die B-Saite ist der Querkopf unter den Saiten.', play: { seq: [55, 67], gap: 0.6 }, board: { frets: [3, 10], dots: [{ s: 4, f: 5, t: 'G', c: 'root' }, { s: 2, f: 8, t: 'G', c: 'target' }] } },
        { say: 'Der Zeigefinger <b>dämpft die Saite dazwischen</b> ab – dann darfst du voll über alle Saiten schlagen.' }
      ],
      hunt: {
        frets: [3, 12], strings: [1, 2, 3, 4, 5, 6],
        rounds: [
          { say: 'Hier ist ein A. Wo liegt die <b>Oktave</b> darüber?', show: [{ s: 6, f: 5, t: 'A', c: 'root' }], find: [[4, 7]] },
          { say: 'Oktave zu diesem D?', show: [{ s: 5, f: 5, t: 'D', c: 'root' }], find: [[3, 7]] },
          { say: 'Achtung, B-Saite! Oktave zu diesem G?', show: [{ s: 4, f: 5, t: 'G', c: 'root' }], find: [[2, 8]] },
          { say: 'Und zu diesem C?', show: [{ s: 5, f: 3, t: 'C', c: 'root' }], find: [[3, 5]] },
          { say: 'Profi-Runde: Oktave zu diesem E – über die B-Saite.', show: [{ s: 3, f: 9, t: 'E', c: 'root' }], find: [[1, 12]] }
        ]
      },
      ear: { title: 'Oktave oder nicht?', kinds: ['octave'], rounds: 8 },
      play: {
        line: 'Spiel die Oktaven einzeln nacheinander – unten, dann oben.',
        targets: [{ midi: 45, label: 'A · E-Saite 5' }, { midi: 57, label: 'A · D-Saite 7' }, { midi: 50, label: 'D · A-Saite 5' }, { midi: 62, label: 'D · G-Saite 7' }]
      },
      jam: {
        line: 'Oktaven-Jam! Wander mit dem Oktavgriff zwischen <b>A, C, D und E</b> – kräftig anschlagen, Zeigefinger dämpft.',
        groove: AM_GROOVE,
        board: { frets: [3, 12], dots: [{ s: 6, f: 5, t: 'A', c: 'root' }, { s: 4, f: 7, t: 'A', c: 'root' }, { s: 6, f: 8, t: 'C' }, { s: 4, f: 10, t: 'C' }, { s: 5, f: 5, t: 'D' }, { s: 3, f: 7, t: 'D' }, { s: 5, f: 7, t: 'E' }, { s: 3, f: 9, t: 'E' }] },
        challenges: ['Nur A und C', 'Rutschen statt springen', 'Rhythmus: lang – kurz – kurz', 'Ende auf A']
      }
    }
  },

  penta1: {
    title: 'Die Box, aus der alle Solos kommen',
    teaser: 'Fünf Töne, ein Griffmuster – und du kannst improvisieren.',
    minutes: 20,
    stations: {
      hook: {
        line: 'Jeder einzelne Ton in diesem Lick kommt aus einem Griffmuster, das in eine Hand passt. Heute gehört es dir.',
        play: { seq: [69, 72, 69, 67, 64, 67, 64, 62, 57], gap: [0.2, 0.2, 0.2, 0.42, 0.2, 0.2, 0.2, 0.42, 0.9] },
        board: { frets: [3, 10], dots: BOX1 }
      },
      story: [
        { say: '<b>Penta</b> heißt fünf. Die A-Moll-Pentatonik hat nur fünf Töne: <b>A C D E G</b>.', play: { seq: [57, 60, 62, 64, 67, 69], gap: 0.3 } },
        { say: 'Auf dem Griffbrett sieht das so aus – die berühmte <b>Box 1</b> im 5. Bund. Pro Saite genau zwei Töne.', play: { seq: [45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72], gap: 0.22 }, board: { frets: [3, 10], dots: BOX1 } },
        { say: '<b>Ein Finger pro Bund:</b> Zeigefinger im 5., Ringfinger im 7., kleiner Finger im 8. Bund.' },
        { say: 'Die drei amberfarbenen <b>A sind dein Zuhause</b>. Wenn eine Phrase dort endet, klingt sie fertig.', play: { seq: [64, 67, 64, 62, 57], gap: 0.3 }, board: { frets: [3, 10], dots: BOX1 } },
        { say: 'Das Beste: In der Box gibt es <b>keine falschen Töne</b>. Du kannst dich ganz aufs Feeling konzentrieren.' }
      ],
      hunt: {
        frets: [3, 10], strings: [1, 2, 3, 4, 5, 6],
        rounds: [
          { say: 'Finde <b>alle drei A</b> in der Box.', find: [[6, 5], [4, 7], [1, 5]] },
          { say: 'Wo sind die <b>E</b>s?', find: [[5, 7], [2, 5]] },
          { say: 'Hör zu und tipp den Ton in der Box an.', audio: 60, find: [[3, 5]] },
          { say: 'Noch einer – hör genau hin.', audio: 67, find: [[2, 8]] },
          { say: 'Finale: alle <b>G</b>s der Box.', find: [[4, 5], [2, 8]] }
        ]
      },
      ear: { title: 'Kommt das Lick nach Hause?', kinds: ['home'], rounds: 8 },
      play: {
        line: 'Die Box aufwärts, die ersten sechs Töne. Ganz langsam – Continuum wartet auf dich.',
        targets: [{ midi: 45, label: 'A · E 5' }, { midi: 48, label: 'C · E 8' }, { midi: 50, label: 'D · A 5' }, { midi: 52, label: 'E · A 7' }, { midi: 55, label: 'G · D 5' }, { midi: 57, label: 'A · D 7' }]
      },
      jam: {
        line: 'Dein erstes Solo. Groove in A-Moll, die ganze Box gehört dir. Tipp: <b>weniger Töne, mehr Pausen</b>.',
        groove: AM_GROOVE,
        board: { frets: [3, 10], dots: BOX1 },
        challenges: ['Nur 3 Töne benutzen', 'Jede Phrase endet auf A', 'Frage (hoch) & Antwort (tief)', '1 Takt Pause zwischen Phrasen']
      }
    }
  },

  bendziel: {
    title: 'Ziehen mit Ziel',
    teaser: 'Die zwei Bendings, die nach John Mayer klingen.',
    minutes: 20,
    stations: {
      hook: {
        line: 'Hör, wie das Bending am Ende „ankommt“. Das ist kein Zufall – das ist Theorie, die man fühlt.',
        play: { seq: [69, 72, 69], gap: 0.3, then: { bend: [67, 2] } },
        board: { frets: [3, 11], dots: [{ s: 1, f: 5, t: 'A' }, { s: 1, f: 8, t: 'C' }, { s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 10, t: 'A', c: 'target' }] }
      },
      story: [
        { say: 'Gute Bendings landen auf einem <b>Ton der Tonleiter</b>. In der Box gibt es zwei Klassiker.' },
        { say: '<b>D → E</b> auf der G-Saite, 7. Bund. Ganzton. Klingt sehnsüchtig, offen.', play: { bend: [62, 2] }, board: { frets: [3, 11], dots: [{ s: 3, f: 7, t: 'D', c: 'root', bend: '1' }, { s: 3, f: 9, t: 'E', c: 'target' }] } },
        { say: '<b>G → A</b> auf der B-Saite, 8. Bund. Landet auf dem Grundton – wie ein Satz mit Punkt.', play: { bend: [67, 2] }, board: { frets: [3, 11], dots: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }, { s: 2, f: 10, t: 'A', c: 'target' }] } },
        { say: 'Geheimwaffe <b>Blues-Curl</b>: das C auf der hohen e-Saite nur einen Hauch ziehen. Ein Viertelton – pures Blues-Gefühl.', play: { bend: [72, 0.5] }, board: { frets: [3, 11], dots: [{ s: 1, f: 8, t: 'C', c: 'root', bend: '¼' }] } },
        { say: 'Mayer-Rezept: <b>ziehen, oben halten, dann erst Vibrato</b>. Nicht sofort wackeln!' }
      ],
      hunt: {
        frets: [3, 11], strings: [1, 2, 3],
        rounds: [
          { say: 'Zielton für dieses Bending – wo liegt er gegriffen?', show: [{ s: 3, f: 7, t: 'D', c: 'root', bend: '1' }], find: [[3, 9]] },
          { say: 'Und für dieses?', show: [{ s: 2, f: 8, t: 'G', c: 'root', bend: '1' }], find: [[2, 10]] },
          { say: 'Hör zu: Auf welchem Ton landet das Bending? Tipp ihn gegriffen an – er liegt zweimal hier.', audioBend: [62, 2], find: [[3, 9], [2, 5]] }
        ]
      },
      ear: { title: 'Sauber gelandet?', kinds: ['bend'], rounds: 8 },
      play: {
        line: 'Greif den amberfarbenen Ton, zieh bis zum Ziel. Continuum hakt ab, sobald du ankommst.',
        targets: [{ midi: 64, label: 'G-Saite 7 → auf E ziehen' }, { midi: 69, label: 'B-Saite 8 → auf A ziehen' }]
      },
      jam: {
        line: 'Bending-Jam: Mix die zwei Klassiker mit Box-Tönen. Jede Phrase endet mit <b>G → A</b>.',
        groove: AM_GROOVE,
        board: { frets: [3, 10], dots: BOX1.map((d) => ((d.s === 3 && d.f === 7) || (d.s === 2 && d.f === 8) ? { ...d, bend: '1' } : d)) },
        challenges: ['D → E, dann G → A', 'Bending 2 Schläge halten', 'Blues-Curl auf dem hohen C', 'Ende: G → A mit Vibrato']
      }
    }
  }
};
