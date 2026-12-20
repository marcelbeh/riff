// Bereich „Theorie“: 22 Einheiten für Anfänger in E-Dur / C♯-Moll, Format wie js/lessons.js.
// Regeln für neue Texte: erst hören oder ausprobieren, kurze Sätze, Fachwort höchstens am Ende in Klammern.
// power = „Superkraft“, die nach bestandener Einheit in der Übersicht steht. bonus = freiwillig.
// Themenfolge angelehnt an ein Gitarrenbuch, Texte, Beispiele und Übungen sind eigenständig.
import { phrase } from './phrase.js';

const OPEN = { e: 64, B: 59, G: 55, D: 50, A: 45, E: 40 };
const NR = { e: 1, B: 2, G: 3, D: 4, A: 5, E: 6 };
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
// „G9“ = G-Saite, 9. Bund
const pos = (x) => [x[0], Number(x.slice(1))];
const midi = (x) => { const [s, f] = pos(x); return OPEN[s] + f; };
const tones = (text) => text.split(' ').map(midi);
const grip = (text) => text.split('+').map(midi);
// Punkte fürs Griffbrett: „G9“, „G9!“ Grundton, „G9*“ Zielton, „G9=3“ eigene Beschriftung
const dots = (text) => text.split(' ').map((w) => {
  const [head, label] = w.split('=');
  const p = head.replace(/[!*]/, '');
  const [s, f] = pos(p);
  const o = { s: NR[s], f, t: label || NAMES[midi(p) % 12] };
  if (head.includes('!')) o.c = 'root';
  if (head.includes('*')) o.c = 'target';
  return o;
});
const board = (from, to, text) => ({ frets: [from, to], dots: dots(text) });
const seq = (text, gap = 0.5) => ({ seq: tones(text), gap });
const chords = (list, gap = 1.4) => ({ chords: list.map(grip), gap });
const mc = (q, options, correct, why, play) => ({ q, options, correct, why, ...(play ? { play } : {}) });
const find = (q, hits, why, frets = [7, 14], strings = [1, 2, 3, 4, 5, 6]) => ({ q, find: hits.split(' ').map((x) => { const [s, f] = pos(x); return [NR[s], f]; }), why, frets, strings });
const notes = (text) => text.split(' ').map((x) => [midi(x), `${x[0]}-Saite ${x.slice(1)}`]);
const E = [[0, 'E']], A = [[0, 'A']], CM = [[0, 'C♯m']];

export const THEORIE_STAGES = [
  { id: 'ta', title: 'Sofort loslegen', sub: 'Gitarre nehmen, ausprobieren, staunen', lessons: ['t-formen', 't-zufall', 't-ton'] },
  { id: 'tb', title: 'Das Griffbrett knacken', sub: 'Der Code dahinter ist kleiner, als du denkst', lessons: ['t-halbtoene', 't-oktaven', 't-durleiter', 't-intervalle'] },
  { id: 'tc', title: 'Akkorde mit Gefühl', sub: 'Hell, dunkel, spannend: Du stellst die Stimmung ein', lessons: ['t-farben', 't-stufen', 't-nummern', 't-umkehrungen'] },
  { id: 'td', title: 'Dein eigenes Solo', sub: 'Aus Tönen werden Geschichten', lessons: ['t-durlage', 't-muster', 't-formeln', 't-arpeggio'] },
  { id: 'te', title: 'Klingen wie ein Profi', sub: 'Zwei Gewohnheiten, die jeder sofort hört', lessons: ['t-daempfen', 't-ueben'] },
  { id: 'tf', title: 'Bonus für Neugierige', sub: 'Freiwillig. Spring hinein, wenn du Lust hast', bonus: true, lessons: ['t-quintenzirkel', 't-septakkorde', 't-tausch', 't-parallel', 't-kirchentoene'] }
];

export const THEORIE_LESSONS = {
  't-halbtoene': {
    title: 'Der Geheimcode der Bünde', goal: 'Du findest jeden Ton auf einer Saite.', power: 'Codeknacker: Du kannst das Griffbrett lesen', song: 'Hilft dir überall', minutes: 10,
    learn: [
      { say: 'Gute Nachricht: In der ganzen Musik gibt es nur <b>zwölf Töne</b>. Jeder Bund ist einer. Nach zwölf Bünden geht es wieder von vorn los.', play: seq('e0 e12', 1.2), board: board(0, 12, 'e0! e12!') },
      { say: 'Sieben davon heißen wie das Alphabet: A B C D E F G. Meist liegen <b>zwei Bünde</b> dazwischen. (In deutschen Noten heißt das B oft H.)', play: seq('e0 e1 e3 e5 e7 e8 e10 e12', 0.5), board: board(0, 12, 'e0! e1 e3 e5 e7 e8 e10 e12!') },
      { say: 'Der Code hat nur <b>zwei Ausnahmen</b>: E und F kleben aneinander, B und C auch. Eselsbrücke: <b>E</b>in <b>F</b>reund, <b>B</b>este <b>C</b>rew.', board: board(0, 12, 'e0*=E e1*=F e7*=B e8*=C') },
      { say: 'Und das <b>♯</b>? Heißt nur: einen Bund höher. C♯ ist also der Bund direkt nach C. Fertig.' }
    ],
    drill: { was: 'Die Töne ohne Vorzeichen auf der hohen e-Saite, hoch und wieder runter.', wie: 'Sprich jeden Namen laut mit. Ein Finger genügt, es geht um den Kopf.', warum: 'Wer eine Saite lesen kann, kann alle lesen. Die Abstände sind überall gleich.', fehler: 'Bei E–F und B–C zwei Bünde springen. Dort ist es nur einer.', aufgabe: 'Jeden Tag eine andere Saite, von der leeren Saite bis Bund 12.', bars: phrase(['e0:2 e1:2 e3:2 e5:2 e7:2 e8:2 e10:4', 'e12:2 e10:2 e8:2 e7:2 e5:2 e3:2 e1:2 e0:2'], [[]]), tempi: [40, 50, 60] },
    quiz: [
      mc('Wie viele Bünde liegen zwischen E und F?', ['Einer', 'Zwei'], 0, 'E–F ist eine der beiden Ausnahmen.'),
      find('Tippe das G auf der hohen e-Saite an.', 'e3', 'Von E über F (1) zwei Bünde weiter: Bund 3.', [0, 7], [1]),
      mc('Welcher Ton liegt einen Bund über C?', ['D', 'C♯', 'B'], 1, 'Ein Bund höher heißt: Kreuz davor.')
    ],
    exam: { type: 'seq', say: 'Spiel E, F, G, A, B auf der hohen e-Saite.', notes: notes('e0 e1 e3 e5 e7') },
    self: ['Ich kenne die beiden Ausnahmen auswendig.', 'Ich finde auf der hohen e-Saite jeden Ton ohne Vorzeichen.', 'Ich kann die Namen beim Spielen mitsprechen.']
  },

  't-oktaven': {
    title: 'Jeder Ton hat einen Zwilling', goal: 'Du findest denselben Ton blitzschnell an drei Stellen.', power: 'Zwillingsfinder: ein Ton, viele Orte', song: 'Hilft beim Wechsel nach oben', minutes: 8,
    learn: [
      { say: 'Hör dir diese beiden Töne an. Verschieden hoch und trotzdem <b>irgendwie gleich</b>. Es sind Zwillinge: beide heißen A.', play: seq('E5 D7', 1.1), board: board(4, 11, 'E5! D7!') },
      { say: 'Die Schatzkarte dazu: Von den dicken Saiten aus <b>zwei Saiten weiter, zwei Bünde höher</b>. Das klappt mit jedem Ton.', play: seq('A7 G9', 1.1), board: board(4, 11, 'E5! D7! A7* G9*') },
      { say: 'Weiter oben sind es <b>drei Bünde</b>. Die B-Saite ist ein kleiner Quertreiber, sie ist anders gestimmt.', play: seq('D7 B10', 1.1), board: board(4, 11, 'D7! B10!') }
    ],
    drill: { was: 'Das A auf drei Saiten.', wie: 'Zeigefinger auf E 5, Ringfinger auf D 7. Für B 10 rutschst du mit der Hand nach oben.', warum: 'Du brauchst nur die Töne der tiefen E-Saite zu kennen. Den Rest liefern die Zwillinge.', fehler: 'Die Saite dazwischen klingt mit. Dämpf sie mit der Spitze des Zeigefingers.', aufgabe: 'Würfle einen Ton aus und finde ihn in zehn Sekunden an drei Stellen.', bars: phrase(['E5:4 D7:4 B10:4 D7:4', 'E5:4 D7:4 B10~:8'], [A]), tempi: [40, 50, 60] },
    quiz: [
      find('E-Saite 7 ist ein B. Tippe den Zwilling auf der D-Saite an.', 'D9', 'Zwei Saiten weiter, zwei Bünde höher.', [5, 12], [4]),
      find('D-Saite 9 ist ein B. Wo liegt der Zwilling auf der B-Saite?', 'B12', 'Ab der D-Saite sind es drei Bünde.', [7, 14], [2]),
      mc('Tiefe E-Saite, 8. Bund ist C. Was ist hohe e-Saite, 8. Bund?', ['Auch C', 'G', 'F'], 0, 'Beide Saiten heißen E.')
    ],
    exam: { type: 'seq', say: 'Spiel das A an drei Stellen und wieder zurück.', notes: notes('E5 D7 B10 D7') },
    self: ['Ich kenne beide Zwillings-Griffe.', 'Ich finde A, C und E je an drei Stellen.', 'Die Saite dazwischen bleibt stumm.']
  },

  't-durleiter': {
    title: 'Die Melodie, die jeder kennt', goal: 'Du baust eine Tonleiter an jeder beliebigen Stelle.', power: 'Baumeister: Tonleitern auf jedem Ton', song: 'Daraus ist dein Song gemacht', minutes: 10,
    learn: [
      { say: 'Do, re, mi, fa, so … Das kennst du seit dem Kindergarten. Genau das ist eine <b>Dur-Tonleiter</b>. Hör mal rein.', play: seq('e0 e2 e4 e5 e7 e9 e11 e12', 0.5), board: board(0, 12, 'e0! e2 e4 e5 e7 e9 e11 e12!') },
      { say: 'Ihr Bauplan: immer zwei Bünde weiter. Nur an <b>zwei Stellen ist es eng</b>: zwischen 3 und 4 und zwischen 7 und 8.', play: seq('e4 e5 e11 e12', 0.8), board: board(0, 12, 'e0!=1 e2=2 e4*=3 e5*=4 e7=5 e9=6 e11*=7 e12!=8') },
      { say: 'Jetzt ein fieses Experiment: Hör auf dem <b>vorletzten Ton</b> auf. Kribbelt es? Dein Ohr will unbedingt noch einen Schritt weiter. Mit diesem Kribbeln arbeitet fast jeder Song.', play: { seq: tones('e7 e9 e11 e12'), gap: [0.5, 0.5, 1.8, 1.8] } }
    ],
    drill: { was: 'E-Dur auf der hohen e-Saite, hoch und runter.', wie: 'Zähl laut die Zahlen von 1 bis 8 statt der Tonnamen.', warum: 'Mit diesen Zahlen versteckst du später Akkorde und Melodien hinter einem einfachen Code.', fehler: 'Die engen Stellen vergessen. Nach der 3 und nach der 7 kommt nur ein Bund.', aufgabe: 'Bau dieselbe Leiter auf der A-Saite ab Bund 0. Das ist A-Dur.', bars: phrase(['e0:2 e2:2 e4:2 e5:2 e7:2 e9:2 e11:4', 'e12:2 e11:2 e9:2 e7:2 e5:2 e4:2 e2:2 e0:2'], [E]), tempi: [40, 50, 60] },
    quiz: [
      mc('Wo liegen die beiden engen Stellen?', ['3–4 und 7–8', '2–3 und 5–6', '4–5 und 6–7'], 0, 'Überall sonst sind es zwei Bünde.'),
      mc('Klingt diese Leiter fertig?', ['Ja', 'Nein, der letzte Ton fehlt'], 1, 'Sie hört auf der 7 auf.', { seq: tones('e0 e2 e4 e5 e7 e9 e11'), gap: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 1.5] }),
      find('Tippe die 3 von E-Dur auf der hohen e-Saite an.', 'e4', 'Zwei Ganztöne über E: G♯.', [0, 7], [1])
    ],
    exam: { type: 'seq', say: 'Spiel die E-Dur-Tonleiter auf der hohen e-Saite aufwärts.', notes: notes('e0 e2 e4 e5 e7 e9 e11 e12') },
    self: ['Ich kann den Bauplan auswendig.', 'Ich finde A-Dur auf der A-Saite allein.', 'Ich höre, dass die 7 zur 8 zieht.']
  },

  't-intervalle': {
    title: 'Fröhlich oder traurig? Ein Bund entscheidet', goal: 'Du hörst und greifst den Unterschied zwischen hell und dunkel.', power: 'Stimmungsohr: Du hörst hell und dunkel', song: 'Powerchords in fast jedem Rocksong', minutes: 10,
    learn: [
      { say: 'Erst nur hören: Welcher Klang ist <b>fröhlich</b>, welcher <b>traurig</b>?', play: chords(['A7+D6', 'A7+D5'], 1.8) },
      { say: 'Der Unterschied ist <b>ein einziger Bund</b>. Nennen wir ihn den <b>Stimmungston</b>. (Musiker sagen Terz, weil es der dritte Ton der Leiter ist.)', play: chords(['A7+D6', 'A7+D5'], 1.8), board: board(4, 11, 'A7!=1 D6*=3 D5*=♭3') },
      { say: 'Lässt du den Stimmungston weg, bleibt pure Kraft: der <b>Powerchord</b>. Weder fröhlich noch traurig, einfach laut. Er besteht aus 1 und 5.', play: chords(['A7+D9', 'A7+D9+G9'], 1.5), board: board(4, 11, 'A7!=1 D9=5 G9!=8') },
      { say: 'Die Zahlen sagen nur, der <b>wievielte Ton der Leiter</b> es ist. Die 5 heißt auch Quinte, die 8 Oktave. Das war schon die ganze Geheimsprache.', play: seq('A7 D6 D9 G9', 0.6), board: board(4, 11, 'A7!=1 D6*=3 D9=5 G9!=8') }
    ],
    drill: { was: 'Von der 1 zur 3, zur 5 und zur 8.', wie: 'Mittelfinger auf A 7, Zeigefinger auf D 6. Für D 9 und G 9 nimmst du den kleinen Finger.', warum: 'Aus diesen vier Tönen bestehen alle Dur-Akkorde.', fehler: 'Nur Formen greifen. Sing den zweiten Ton vorher, dann lernt das Ohr mit.', aufgabe: 'Spiel abwechselnd D 6 und D 5 zum tiefen Ton und sag „hell“ oder „dunkel“.', bars: phrase(['A7:4 D6:4 A7:4 D9:4', 'A7:4 G9:4 D9:4 A7~:4'], [E]), tempi: [40, 45, 50] },
    quiz: [
      mc('Hell oder dunkel?', ['Hell', 'Dunkel'], 1, 'Das war E und G.', chords(['A7+D5'], 1.8)),
      mc('Und hier?', ['Hell', 'Dunkel'], 0, 'Das war E und G♯.', chords(['A7+D6'], 1.8)),
      find('A-Saite 7 ist die 1. Tippe die 5 auf der D-Saite an.', 'D9', 'Der Powerchord-Griff: eine Saite weiter, zwei Bünde höher.', [4, 11], [4]),
      mc('Was fehlt einem Powerchord?', ['Die 1', 'Der Stimmungston', 'Die 5'], 1, 'Darum klingt er weder fröhlich noch traurig.')
    ],
    exam: { type: 'seq', say: 'Spiel 1, 3, 5 und 8.', notes: notes('A7 D6 D9 G9') },
    self: ['Ich höre den Unterschied zwischen hell und dunkel.', 'Ich greife 1, 3, 5 und 8, ohne zu suchen.', 'Ich kann erklären, was ein Powerchord ist.']
  },

  't-quintenzirkel': {
    title: 'Die Nachbarschafts-Karte', goal: 'Du findest zu jedem Akkord sofort passende Freunde.', power: 'Kartenleser: passende Akkorde in Sekunden', song: 'A, E und B rund um den Song', minutes: 10,
    learn: [
      { say: 'Stell dir eine Straße vor: <b>C – G – D – A – E – B</b>. Wer nebeneinander wohnt, versteht sich gut.', play: seq('A3 D5 D0 A0 E0 A2', 0.7) },
      { say: '<b>E wohnt zwischen A und B.</b> Hör, wie gut die drei zusammen klingen. Damit kannst du schon unzählige Rock- und Bluessongs begleiten.', play: chords(['E0+A2+D2', 'A0+D2+G2', 'A2+D4+G4', 'E0+A2+D2'], 1.3) },
      { say: 'Jeder helle Akkord hat einen <b>dunklen Bruder, drei Bünde tiefer</b>. Zu E gehört C♯m. Genau dieses Paar trägt deinen Song.', play: chords(['A7+D6+G4', 'A4+D2+G1'], 1.6) },
      { say: 'Diese Karte heißt <b>Quintenzirkel</b>. Auswendig lernen musst du sie nicht. Nachbarn finden reicht.' }
    ],
    drill: { was: 'E, A, B und zurück zu E als Powerchords.', wie: 'Nur Abschläge, mit dem Handballen leicht gedämpft.', warum: 'Diese drei Akkorde tragen unzählige Rock- und Blues-Songs.', fehler: 'Den Kreis auswendig lernen wollen. Drei Nachbarn reichen.', aufgabe: 'Finde die drei Nachbarn von G und spiel sie. (Lösung: C, G, D.)', bars: phrase(['E0+A2+D2:8 A0+D2+G2:8', 'A2+D4+G4:8 E0+A2+D2:8'], [[[0, 'E'], [8, 'A']], [[0, 'B'], [8, 'E']]]), tempi: [45, 55, 65] },
    quiz: [
      mc('Welche Dur-Akkorde sind die Nachbarn von E?', ['A und B', 'D und G', 'C und F'], 0, 'Einer links, einer rechts.'),
      mc('Wie heißt der dunkle Bruder von E?', ['Am', 'C♯m', 'Bm'], 1, 'Drei Bünde tiefer.'),
      mc('Du spielst in G. Welche Akkorde passen sicher?', ['C und D', 'A♯ und F♯'], 0, 'Die Nachbarn von G im Kreis.')
    ],
    exam: { type: 'rhythm', bpm: 50, say: 'E, A, B, E im Takt. Die Griffe beurteilst du selbst. Kopfhörer helfen.', bars: phrase(['E0+A2+D2:8 A0+D2+G2:8', 'A2+D4+G4:8 E0+A2+D2:8'], [[[0, 'E'], [8, 'A']], [[0, 'B'], [8, 'E']]]) },
    self: ['Ich kann zu E und G die Nachbarn nennen.', 'Ich finde den dunklen Bruder drei Bünde tiefer.', 'Die Wechsel klappen ohne Pause.']
  },

  't-durlage': {
    title: 'Alles unter einer Hand', goal: 'Du bekommst zwei neue Töne für deine Licks.', power: 'Vielfarbig: sieben statt fünf Töne', song: 'Dieselbe Stelle wie deine Licks', minutes: 10,
    learn: [
      { say: 'Deine Hand bleibt am 9. Bund stehen. Und trotzdem hast du <b>alle sieben Töne</b> der Leiter direkt unter den Fingern.', play: seq('G9 G11 B9 B10 B12 e9 e11 e12', 0.45), board: board(8, 13, 'G9! G11 B9 B10* B12 e9 e11* e12!') },
      { say: 'Fünf davon spielst du in deinen Licks längst. Neu sind nur die <b>zwei grünen</b>: A und D♯. Sie sind das Gewürz.', play: seq('B12 B10 B9 G9 e12 e11 e12', 0.5), board: board(8, 13, 'B10* e11*') },
      { say: 'Nach unten geht es genauso weiter. Nur bei <b>G 8</b> streckst du den Zeigefinger kurz zurück.', play: seq('E12 A9 A11 A12 D9 D11 G8 G9', 0.45), board: board(8, 13, 'E12! A9 A11 A12 D9 D11 G8* G9!') }
    ],
    drill: { was: 'Eine Oktave E-Dur hoch und runter.', wie: 'Kleiner Finger auf E 12 und A 12, Ringfinger auf A 11 und D 11. Wechselschlag.', warum: 'A und D♯ machen deine Licks melodischer.', fehler: 'Die Hand springt für G 8 zurück. Nur der Finger streckt sich.', aufgabe: 'Nimm ein Lick, das du kennst, und bau einmal das A auf B 10 ein.', bars: phrase(['E12:2 A9:2 A11:2 A12:2 D9:2 D11:2 G8:2 G9:2', 'G9:2 G8:2 D11:2 D9:2 A12:2 A11:2 A9:2 E12:2'], [E]), tempi: [40, 45, 50] },
    quiz: [
      mc('Welche zwei Töne sind neu?', ['A und D♯', 'G und C', 'F♯ und B'], 0, 'Fünf plus zwei macht sieben.'),
      find('Tippe das neue A auf der B-Saite an.', 'B10', 'B-Saite, 10. Bund.', [8, 13], [2]),
      find('Wo liegen die beiden E in der unteren Oktave?', 'E12 G9', 'Start auf E 12, Ziel auf G 9.', [8, 13], [3, 4, 5, 6])
    ],
    exam: { type: 'seq', say: 'E-Dur in der Lage, eine Oktave aufwärts.', notes: notes('E12 A9 A11 A12 D9 D11 G8 G9') },
    self: ['Ich spiele die Oktave hoch und runter, ohne hinzusehen.', 'Meine Hand bleibt in der Lage.', 'Ich weiß, welche zwei Töne neu sind.']
  },

  't-muster': {
    title: 'Schluss mit rauf und runter', goal: 'Aus einer langweiligen Leiter wird eine Melodie.', power: 'Musterbrecher: Tonleitern klingen bei dir nach Musik', song: 'Material für eigene Fills', minutes: 10,
    learn: [
      { say: 'Erst die Leiter, dann <b>dieselben Töne gemischt</b>. Welche Version würdest du auf einer Bühne spielen?', play: { seq: tones('G9 G11 B9 B10 B12'), gap: 0.4, then: seq('G9 B9 G11 B10 B9 B12', 0.4) } },
      { say: 'Der Trick heißt <b>Hüpfen</b>: einen Ton überspringen, einen zurück. 1–3, 2–4, 3–5.', play: seq('G9 B9 G11 B10 B9 B12', 0.45), board: board(8, 13, 'G9!=1 G11=2 B9=3 B10=4 B12=5') },
      { say: 'Oder <b>Anlauf nehmen</b>: 1–2–3, 2–3–4, 3–4–5. Das hörst du in vielen Rocksoli.', play: seq('G9 G11 B9 G11 B9 B10 B9 B10 B12', 0.32) },
      { say: 'Wichtig: <b>früh aufhören</b>. Zwei, drei Hüpfer, dann ein langer Ton. So klingt es nach Absicht und nicht nach Übung.' }
    ],
    drill: { was: 'Vier Hüpfer nach oben, dann drei Töne nach Hause.', wie: 'Langsam und gleichmäßig. Der letzte Ton bekommt Vibrato.', warum: 'Sprünge machen neugierig. Das Ohr will wissen, wohin es geht.', fehler: 'Zu schnell. Muster brauchen Gleichmaß, nicht Tempo.', aufgabe: 'Erfinde ein Zahlenmuster aus vier Tönen und spiel es ab drei verschiedenen Tönen.', bars: phrase(['G9:2 B9:2 G11:2 B10:2 B9:2 B12:2 B10:2 e9:2', 'B12:4 B9:4 G9~:8'], [E]), tempi: [40, 45, 50] },
    quiz: [
      mc('Was hörst du?', ['Leiter der Reihe nach', 'Hüpfer'], 1, 'Jeder zweite Ton wird übersprungen.', seq('G9 B9 G11 B10', 0.5)),
      mc('Wie geht der Anlauf weiter? 1–2–3, 2–3–4, …', ['3–4–5', '4–5–6', '1–3–5'], 0, 'Immer beim nächsten Ton neu ansetzen.'),
      mc('Was macht ein Muster musikalisch?', ['Es komplett durchspielen', 'Früh abbrechen und einen Ton stehen lassen'], 1, 'Der lange Ton gibt dem Muster ein Ziel.')
    ],
    exam: { type: 'timing', bpm: 40, say: 'Die Hüpfer einmal durch. Am besten mit Kopfhörern.', bars: phrase(['G9:2 B9:2 G11:2 B10:2 B9:2 B12:2 B10:2 e9:2', 'B12:4 B9:4 G9~:8'], [E]) },
    self: ['Ich spiele die vier Hüpfer gleichmäßig.', 'Ich habe ein eigenes Muster gefunden.', 'Ich beende Muster mit einem langen Ton.']
  },

  't-formeln': {
    title: 'Der Stimmungs-Trick', goal: 'Dieselben Töne klingen bei dir mal fröhlich, mal traurig.', power: 'Stimmungswechsler: gleiche Töne, anderes Gefühl', song: 'C♯m und E im Song', minutes: 10,
    learn: [
      { say: 'Hör genau hin. Zweimal <b>fast dieselben Töne</b>. Erst klingt es nach Sonne, dann nach Regen.', play: { chords: [grip('A7+D6+G4')], gap: 0.9, then: { seq: tones('B9 G11 G9'), gap: [0.4, 0.4, 1.5], then: { chords: [grip('A4+D2+G1')], gap: 0.9, then: { seq: tones('B9 G9 D11'), gap: [0.4, 0.4, 1.6] } } } } },
      { say: 'Das Geheimnis ist der <b>letzte Ton</b>. Landest du auf E, wird es hell. Landest du auf C♯, wird es dunkel.', play: seq('G9 D11', 1.5), board: board(8, 13, 'D11!=C♯ G9*=E G11 B9 B12') },
      { say: 'Der Akkord darunter hilft mit. <b>Über E landest du auf E, über C♯m auf C♯.</b> Dazwischen machst du, was du willst.' },
      { say: 'Du brauchst also <b>keine zwei Skalen</b>. Ein Muster, zwei Stimmungen. (E-Dur und C♯-Moll teilen sich einfach dieselben Töne.)' }
    ],
    drill: { was: 'Fast dieselbe Linie zweimal: erst über E, dann über C♯m.', wie: 'Takt 1 endet auf E (G 9), Takt 2 auf C♯ (D 11).', warum: 'Du kannst mit einem Muster zwei Stimmungen spielen. Mehr Skalen brauchst du dafür nicht.', fehler: 'Immer auf demselben Ton landen. Hör auf den Akkord.', aufgabe: 'Spiel ein Lick, das du kennst, einmal mit Ende auf E und einmal auf C♯.', bars: phrase(['G9:2 G11:2 B9:2 G11:2 G9~:8', 'G9:2 G11:2 B9:2 G9:2 D11~:8'], [E, CM]), tempi: [40, 45, 50] },
    quiz: [
      mc('Du willst es dunkel. Auf welchem Ton landest du?', ['E', 'C♯'], 1, 'C♯ ist das dunkle Zuhause, E das helle.'),
      mc('Was entscheidet über die Stimmung?', ['Das Tempo', 'Akkord und letzter Ton'], 1, 'Die Töne allein entscheiden es nicht.'),
      find('Der Akkord ist E. Tippe den Heimatton auf der G-Saite an.', 'G9', 'E liegt auf G 9.', [8, 13], [3])
    ],
    exam: { type: 'timing', bpm: 45, say: 'Beide Enden hintereinander. Der Landeton soll genau auf die Drei kommen.', bars: phrase(['G9:2 G11:2 B9:2 G11:2 G9~:8', 'G9:2 G11:2 B9:2 G9:2 D11~:8'], [E, CM]) },
    self: ['Ich spiele dieselbe Linie einmal hell und einmal dunkel.', 'Ich lande bewusst auf E oder auf C♯.', 'Ich höre, wann das Ende passt.']
  },

  't-stufen': {
    title: 'Die Akkord-Familie', goal: 'Du weißt, welche Akkorde immer gut zusammen klingen.', power: 'Familienkenner: Deine Akkorde passen immer', song: 'C♯m, A und E', minutes: 12,
    learn: [
      { say: 'Warum klingen manche Akkorde zusammen so gut? Weil sie <b>zur selben Familie</b> gehören. Hier ist die Familie von E:', play: chords(['A7+D6+G4', 'A9+D7+G6', 'A11+D9+G8', 'A12+D11+G9', 'A14+D13+G11', 'A16+D14+G13'], 0.95) },
      { say: 'Drei sind <b>hell: E, A und B</b>. Drei sind <b>dunkel: C♯m, F♯m und G♯m</b>. Mit diesen sechs kannst du Hunderte Songs spielen.' },
      { say: 'Ein Akkord ist übrigens kein Hexenwerk: <b>ein Ton, einer wird übersprungen, der nächste, wieder überspringen, noch einer.</b> 1, 3, 5. Fertig.', play: { seq: tones('A7 D6 G4'), gap: 0.6, then: chords(['A7+D6+G4'], 1.6) }, board: board(3, 8, 'A7!=1 D6*=3 G4=5') },
      { say: 'Und noch besser: Den hellen Griff kannst du <b>einfach verschieben</b>. Bund 7 ist E, Bund 12 ist A, Bund 14 ist B. Drei Akkorde, ein Griff.', play: chords(['A7+D6+G4', 'A12+D11+G9', 'A14+D13+G11'], 1.2) }
    ],
    drill: { was: 'E, A, B, A, E mit einem einzigen Griff.', wie: 'Der Dur-Griff bleibt stehen und wandert am Hals entlang. A liegt bei Bund 12, B bei 14.', warum: 'Du begleitest einen ganzen Song und brauchst nur einen Griff.', fehler: 'Alle sechs Saiten anschlagen. Nur A, D und G sollen klingen.', aufgabe: 'Schieb den Griff frei herum, bis dir eine Folge gefällt. Schreib dir die Bünde auf.', bars: phrase(['A7+D6+G4:8 A12+D11+G9:8', 'A14+D13+G11:8 A12+D11+G9:4 A7+D6+G4:4'], [[[0, 'E'], [8, 'A']], [[0, 'B'], [8, 'A'], [12, 'E']]]), tempi: [40, 45, 50] },
    quiz: [
      mc('Welche drei sind in der Familie von E hell?', ['E, F♯ und G♯', 'E, A und B', 'E, C und D'], 1, 'Alle drei mit demselben Griff spielbar.'),
      mc('Und welcher Akkord gehört dunkel dazu?', ['C♯m', 'Cm', 'Dm'], 0, 'Mit C♯m beginnt sogar dein Song.'),
      mc('Wie wird aus E ganz schnell A?', ['Neuen Griff lernen', 'Denselben Griff zu Bund 12 schieben'], 1, 'Ein Griff, drei Akkorde.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'E, A, B, A, E im Takt. Die Griffe beurteilst du selbst.', bars: phrase(['A7+D6+G4:8 A12+D11+G9:8', 'A14+D13+G11:8 A12+D11+G9:4 A7+D6+G4:4'], [[[0, 'E'], [8, 'A']], [[0, 'B'], [8, 'A'], [12, 'E']]]) },
    self: ['Ich kenne die drei hellen und drei dunklen Akkorde der Familie.', 'Ich schiebe den Griff sicher zwischen Bund 7, 12 und 14.', 'Nur drei Saiten klingen, der Rest ist still.']
  },

  't-nummern': {
    title: 'Der Vier-Akkorde-Trick', goal: 'Du entlarvst die Akkordfolge hinter unzähligen Hits.', power: 'Hit-Entschlüssler: Du hörst Songs in Zahlen', song: 'Intro: 6 – 4 – 1', minutes: 10,
    learn: [
      { say: 'Kommt dir das bekannt vor? <b>Unzählige Pop- und Rocksongs</b> benutzen genau diese vier Akkorde.', play: chords(['A7+D9', 'A2+D4', 'A4+D6', 'E5+A7'], 1.2) },
      { say: 'Studiomusiker in Nashville schreiben dafür nur Zahlen auf: <b>1 – 5 – 6 – 4</b>. Die 1 ist das Zuhause, hier E. Dann ist 4 = A, 5 = B und 6 = C♯m.', play: chords(['A7+D9', 'A2+D4', 'A4+D6', 'E5+A7'], 1.2) },
      { say: 'Auch dein John-Mayer-Song ist so ein Code: <b>6 – 4 – 1</b>. Also C♯m, A, E.', play: { chords: [grip('A4+D6+G4+B5'), grip('E5+D7+G6+B5'), grip('A7+D6+G4+B5')], gap: [2, 0.9, 1.6] } },
      { say: 'Das Geniale: In einer anderen Tonart bleiben die <b>Zahlen gleich</b>. In G heißt 1 – 5 – 6 – 4 dann G, D, Em, C. Einmal gelernt, überall gespielt.' }
    ],
    drill: { was: '1 – 5 – 6 – 4 als Powerchords in E.', wie: 'Sag beim Wechsel die Zahl, nicht den Namen.', warum: 'Wenn eine Sängerin sagt „einen Ton tiefer, bitte“, verschiebst du nur die 1.', fehler: 'Nur die Griffe merken. Dann ist jede neue Tonart wieder neu.', aufgabe: 'Spiel dieselbe Folge in G. Die Zahlen bleiben, die Namen ändern sich.', bars: phrase(['A7+D9:8 A2+D4:8', 'A4+D6:8 E5+A7:8'], [[[0, 'E'], [8, 'B']], [[0, 'C♯m'], [8, 'A']]]), tempi: [45, 55, 65] },
    quiz: [
      mc('C♯m – A – E in Zahlen?', ['1 – 4 – 5', '6 – 4 – 1', '2 – 5 – 1'], 1, 'Die 1 ist E.'),
      mc('6 – 4 – 1 mit G als Zuhause?', ['Em – C – G', 'Am – F – C', 'Bm – G – D'], 0, 'G ist 1, C ist 4, Em ist 6.'),
      mc('G – C – D mit G als Zuhause?', ['1 – 4 – 5', '1 – 5 – 6'], 0, 'Die drei hellen aus der Familie.')
    ],
    exam: { type: 'rhythm', bpm: 50, say: '1 – 5 – 6 – 4 im Takt.', bars: phrase(['A7+D9:8 A2+D4:8', 'A4+D6:8 E5+A7:8'], [[[0, 'E'], [8, 'B']], [[0, 'C♯m'], [8, 'A']]]) },
    self: ['Ich kann die Intro-Akkorde in Zahlen sagen.', 'Ich spiele 1 – 5 – 6 – 4 in E und in G.', 'Ich habe einen eigenen Lieblingssong in Zahlen aufgeschrieben.']
  },

  't-septakkorde': {
    title: 'Der Samt-Akkord', goal: 'Ein Ton mehr, und es klingt nach Soul.', power: 'Samtpfote: Deine Akkorde klingen nach Soul', song: 'C♯m7 im schwebenden Teil', minutes: 10,
    learn: [
      { say: 'Erst der normale Akkord, dann <b>derselbe mit Samt</b>. Hörst du, wie er weicher wird?', play: chords(['A4+D6+G6+B5', 'A4+D6+G4+B5'], 1.8) },
      { say: 'Es kommt nur <b>ein Ton dazu</b>, der grüne. Darum steht eine kleine 7 im Namen: C♯m7.', play: chords(['A4+D6+G4+B5'], 1.8), board: board(3, 8, 'A4!=1 D6=5 G4*=7 B5=3') },
      { say: 'Bei hellen Akkorden klingt es <b>verträumt</b>, wie ein Sonntagmorgen. Das ist Amaj7.', play: chords(['E5+D6+G6+B5'], 2.2), board: board(3, 8, 'E5!=1 D6*=7 G6=3 B5=5') },
      { say: 'Und einer ist <b>ungeduldig</b>: B7. Er will unbedingt weiter zu E. Da ist es wieder, das Kribbeln.', play: chords(['A2+D4+G2+B4', 'A7+D9+G9+B9'], 1.8) }
    ],
    drill: { was: 'C♯m7 und Amaj7 im Wechsel.', wie: 'C♯m7: Barré im 4. Bund, Ringfinger D 6, Mittelfinger B 5. Amaj7: A auf E 5, dann D 6, G 6, B 5. Die A-Saite dämpfst du ab.', warum: 'Diese beiden klingen sofort nach Soul und Blues-Ballade.', fehler: 'Bei Amaj7 klingt die A-Saite mit. Lehn den Finger auf E 5 leicht dagegen.', aufgabe: 'Ersetz in einem Song, den du kennst, einen Moll-Akkord durch m7.', bars: phrase(['A4+D6+G4+B5:8 A4+D6+G4+B5:8', 'E5+D6+G6+B5:8 E5+D6+G6+B5:8'], [[[0, 'C♯m7']], A]), tempi: [40, 45, 50] },
    quiz: [
      mc('Welcher Akkord will am stärksten weiter?', ['Emaj7', 'B7', 'C♯m7'], 1, 'Er will nach Hause zu E.'),
      mc('Mit oder ohne Samt?', ['C♯m', 'C♯m7'], 1, 'Der zusätzliche Ton B macht ihn offener.', chords(['A4+D6+G4+B5'], 2)),
      find('Tippe den Samt-Ton von C♯m7 auf der G-Saite an.', 'G4', 'Das B auf G 4.', [3, 8], [3])
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'C♯m7 und Amaj7, je zwei Anschläge.', bars: phrase(['A4+D6+G4+B5:8 A4+D6+G4+B5:8', 'E5+D6+G6+B5:8 E5+D6+G6+B5:8'], [[[0, 'C♯m7']], A]) },
    self: ['Ich höre, ob der Samt-Ton dabei ist.', 'Bei Amaj7 ist die A-Saite stumm.', 'Ich weiß, warum B7 nach E will.']
  },

  't-farben': {
    title: 'Ein Finger, fünf Gefühle', goal: 'Du änderst die Stimmung, indem du nur einen Finger bewegst.', power: 'Gefühlsregler: fünf Stimmungen, ein Griff', song: 'Füller zwischen Akkorden', minutes: 12,
    learn: [
      { say: 'Das ist dein Startklang: <b>E-Dur</b>, hell und freundlich. Der grüne Punkt ist der Stimmungston. Nur der bewegt sich gleich.', play: chords(['G9+B9+e7'], 1.8), board: board(5, 12, 'G9!=1 B9*=3 e7=5') },
      { say: 'Einen Bund runter: <b>Herbst</b>. Das ist Moll.', play: chords(['G9+B9+e7', 'G9+B8+e7'], 1.6), board: board(5, 12, 'G9!=1 B8*=♭3 e7=5') },
      { say: 'Einen Bund rauf: <b>Spannung</b>, wie vor dem Refrain. Lös sie wieder auf, das tut gut. (Heißt sus4.)', play: chords(['G9+B10+e7', 'G9+B9+e7'], 1.5), board: board(5, 12, 'G9!=1 B10*=4 e7=5') },
      { say: 'Zwei Bünde runter: <b>weiter Himmel</b>, offen und modern. (Heißt sus2.)', play: chords(['G9+B7+e7', 'G9+B9+e7'], 1.5), board: board(5, 12, 'G9!=1 B7*=2 e7=5') },
      { say: 'Und zum Spaß noch der <b>Krimi-Akkord</b>. Den brauchst du selten, aber er ist herrlich gruselig. (Heißt vermindert.)', play: chords(['G9+B8+e6'], 2), board: board(5, 12, 'G9!=1 B8*=♭3 e6*=♭5') }
    ],
    drill: { was: 'sus4, Dur, sus2, Dur. Nur die B-Saite bewegt sich.', wie: 'Zeigefinger flach im 7. Bund über e und B, Ringfinger auf G 9. Der Mittelfinger greift B 9, der kleine Finger B 10. Für sus2 hebst du den Mittelfinger ab. Noch zu schwer? Spiel nur G- und B-Saite, das klingt auch.', warum: 'Damit wird ein stehender Akkord lebendig, ohne dass du wechselst.', fehler: 'Den ganzen Griff neu setzen. G- und e-Saite bleiben liegen.', aufgabe: 'Erzähl eine kleine Geschichte nur mit den Stimmungen: hell, Spannung, hell, Himmel.', bars: phrase(['G9+B10+e7:4 G9+B9+e7:4 G9+B7+e7:4 G9+B9+e7:4', 'G9+B10+e7:8 G9+B9+e7:8'], [E]), tempi: [40, 50, 60] },
    quiz: [
      mc('Welcher Ton macht aus hell dunkel?', ['Der Stimmungston', 'Die 5', 'Die 1'], 0, 'Einen Bund tiefer genügt.'),
      mc('Was hörst du?', ['Dur', 'Moll', 'sus4'], 2, 'Er schwebt und wartet auf die Auflösung.', chords(['G9+B10+e7'], 2)),
      mc('Und jetzt?', ['Dur', 'Moll', 'sus4'], 1, 'Der Stimmungston ist einen Bund tiefer.', chords(['G9+B8+e7'], 2)),
      find('E-Dur auf den hohen Saiten: Tippe den Stimmungston an.', 'B9', 'G♯ auf der B-Saite.', [5, 12], [2])
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'sus4, Dur, sus2, Dur im Takt.', bars: phrase(['G9+B10+e7:4 G9+B9+e7:4 G9+B7+e7:4 G9+B9+e7:4', 'G9+B10+e7:8 G9+B9+e7:8'], [E]) },
    self: ['Ich finde den Stimmungston sofort.', 'Ich spiele Dur, Moll, sus2 und sus4 aus einem Griff.', 'Ich erkenne sus4 am Klang.']
  },

  't-umkehrungen': {
    title: 'Faule Finger', goal: 'Drei Akkorde, und deine Hand bleibt fast stehen.', power: 'Faulpelz-Profi: kurze Wege, großer Klang', song: 'C♯m – A – E', minutes: 10,
    learn: [
      { say: 'Profis springen nicht wild über den Hals. Sie sind <b>klug faul</b>. Hör mal: drei Akkorde, kaum Bewegung.', play: chords(['G9+B9+e9', 'G9+B10+e9', 'G9+B9+e7'], 1.3) },
      { say: '<b>C♯m:</b> Leg den Zeigefinger flach über drei Saiten im 9. Bund. Das war schon der Akkord.', play: chords(['G9+B9+e9'], 1.8), board: board(6, 12, 'G9 B9 e9!') },
      { say: '<b>A:</b> Zeigefinger bleibt liegen. Nur ein Finger kommt dazu, auf Bund 10.', play: chords(['G9+B10+e9'], 1.8), board: board(6, 12, 'G9 B10* e9') },
      { say: '<b>E:</b> Den Griff kennst du aus „Ein Finger, fünf Gefühle“.', play: chords(['G9+B9+e7'], 1.8), board: board(6, 12, 'G9! B9 e7*') },
      { say: 'Warum geht das? Ein Akkord bleibt derselbe, egal <b>welcher seiner Töne unten liegt</b>. Du suchst dir einfach die bequemste Fassung aus. (Fachwort: Umkehrung.)' }
    ],
    drill: { was: 'C♯m, A und E in einer Lage, im Rhythmus des Songs.', wie: 'Für C♯m und A liegt der Zeigefinger flach im 9. Bund. Für E wechselst du in den Griff aus „Ein Finger, fünf Gefühle“.', warum: 'Kurze Wege klingen weicher, und deine Licks liegen direkt daneben.', fehler: 'E kommt zu spät. Es liegt auf „zwei UND“.', aufgabe: 'Such B-Dur in derselben Gegend. (Lösung: G 11, B 12, e 11.)', bars: phrase(['G9+B9+e9:16', 'G9+B10+e9:6 G9+B9+e7:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Wie viele Finger bewegst du von C♯m zu A?', ['Einen', 'Drei'], 0, 'Genau das ist der Trick.'),
      find('C♯m liegt im 9. Bund. Welcher Ton auf der B-Saite macht daraus A?', 'B10', 'Aus G♯ wird A.', [6, 12], [2]),
      mc('Welcher Ton bleibt bei C♯m, A und E liegen?', ['G 9, das E', 'e 9, das C♯'], 0, 'E steckt in allen drei Akkorden.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'C♯m, A und E, zwei Runden.', bars: phrase(['G9+B9+e9:16', 'G9+B10+e9:6 G9+B9+e7:10', 'G9+B9+e9:16', 'G9+B10+e9:6 G9+B9+e7:10']) },
    self: ['Meine Hand bleibt beim Wechsel fast stehen.', 'Alle drei Saiten klingen in jedem Griff.', 'Ich finde E-Dur an drei Stellen am Hals.']
  },

  't-kirchentoene': {
    title: 'Ein Ton, ein anderer Film', goal: 'Du holst mit einem einzigen Ton eine völlig neue Stimmung.', power: 'Filmmusiker: ein Ton, neue Szene', song: 'Neue Farbe über C♯m', minutes: 12,
    learn: [
      { say: 'Film 1: <b>traurig</b>. Film 2: <b>cool, Sonnenbrille auf</b>. Der Unterschied ist ein einziger Ton.', play: { seq: tones('D11 D13 G9 G11 B9 B10 B12 e9'), gap: 0.38, then: seq('D11 D13 G9 G11 B9 B11 B12 e9', 0.38) } },
      { say: 'Der coole Ton liegt auf der <b>B-Saite im 11. Bund</b>. Spiel ihn über C♯m, einmal kurz, wie eine Prise Salz. (Der Klang heißt dorisch.)', play: seq('B9 B11 B12 B11 B9 G9 D11', 0.4), board: board(8, 14, 'D11! D13 G9 G11 B9 B11* B12 e9!') },
      { say: 'Film 3: <b>Roadmovie</b>. In der hellen Leiter rutscht ein Ton tiefer, e 10 statt e 11. Das klingt nach Blues und altem Rock. (Heißt mixolydisch.)', play: seq('G9 G11 B9 B10 B12 e9 e10 e12', 0.38), board: board(8, 14, 'G9! G11 B9 B10 B12 e9 e10* e12!') },
      { say: 'Es gibt noch mehr solcher Filme, sie heißen zusammen <b>Kirchentonleitern</b>. Such dir einen aus und genieß ihn ein paar Wochen.' }
    ],
    drill: { was: 'Die coole Leiter hoch, dann zurück nach Hause.', wie: 'Halt das A♯ auf B 11 bewusst etwas länger im Ohr. Es ist der Farbton.', warum: 'Ein Farbton an der richtigen Stelle sagt mehr als eine ganze Skala.', fehler: 'Alle Leitern auf einmal lernen. Nimm dir einen und koste ihn aus.', aufgabe: 'Spiel ein Moll-Lick und ersetz einen Ton durch B 11. Achtung: Über dem A-Akkord reibt das A♯, also nur über C♯m.', bars: phrase(['D11:2 D13:2 G9:2 G11:2 B9:2 B11:2 B12:2 e9:2', 'B12:2 B11:2 B9:4 G9:2 D11~:6'], [CM]), tempi: [40, 45, 50] },
    quiz: [
      mc('Wie viele Töne musst du für den coolen Klang ändern?', ['Einen', 'Drei', 'Alle'], 0, 'B 11 statt B 10. Mehr nicht.'),
      find('Tippe den coolen Ton auf der B-Saite an.', 'B11', 'A♯, B-Saite 11.', [8, 14], [2]),
      mc('Welcher Film ist das?', ['Roadmovie', 'Traurig'], 0, 'Hell, aber mit dem tieferen Blueston.', seq('G9 B9 B12 e10 B12 G9', 0.4))
    ],
    exam: { type: 'timing', bpm: 40, say: 'Die coole Leiter hoch und nach Hause.', bars: phrase(['D11:2 D13:2 G9:2 G11:2 B9:2 B11:2 B12:2 e9:2', 'B12:2 B11:2 B9:4 G9:2 D11~:6'], [CM]) },
    self: ['Ich höre den Unterschied zwischen traurig und cool.', 'Ich finde B 11 und e 10 sofort.', 'Ich streue den Ton gezielt ein.']
  },

  't-arpeggio': {
    title: 'Solo spielen wie gemalt', goal: 'Man hört die Akkorde, obwohl nur du spielst.', power: 'Akkordmaler: Dein Solo erzählt den Song', song: 'C♯m – A – E', minutes: 12,
    learn: [
      { say: 'Hier spielt nur eine Gitarre, Ton für Ton. Trotzdem hörst du <b>die Akkorde mit</b>. Wie geht das?', play: seq('D11 G9 B9 e9 B9 G9 D11 G9 B10 G9 B9 G9', 0.38) },
      { say: 'Ganz einfach: Greif den Akkord in Gedanken und spiel seine Töne <b>nacheinander</b>. Wie Perlen auf einer Kette. (Fachwort: Arpeggio.)', play: { chords: [grip('G9+B9+e9')], gap: 1.2, then: seq('D11 G9 B9 e9', 0.45) }, board: board(8, 13, 'D11! G9 B9 e9!') },
      { say: 'Kommt der <b>A-Akkord</b>, tauschst du nur eine Perle: Bund 9 wird zu Bund 10.', play: seq('D11 G9 B10 e9', 0.45), board: board(8, 13, 'D11 G9 B10* e9') },
      { say: 'Bei <b>E</b> nimmst du diese hier. Jetzt hast du alle drei Akkorde im Solo.', play: seq('G9 B9 B12', 0.5), board: board(8, 13, 'G9! B9 B12') }
    ],
    drill: { was: 'Die Perlen von C♯m, A und E.', wie: 'Heb jeden Finger ab, sobald der nächste Ton klingt. Es soll wie eine Melodie klingen, nicht wie ein Akkord.', warum: 'So spielst du Soli, die auch ohne Begleitung nach dem Song klingen.', fehler: 'Die Töne verschwimmen. G 9 und B 9 nicht als Barré liegen lassen, sondern den Finger abrollen.', aufgabe: 'Stell den Player auf „Allein“ und verbinde die Perlen mit eigenen Tönen.', bars: phrase(['D11:2 G9:2 B9:2 e9:2 B9:4 G9:4', 'D11:2 G9:2 B10:2 B12:2 B9:2 G9~:6']), tempi: [40, 45, 50] },
    quiz: [
      mc('Wie malst du einen Akkord im Solo?', ['Seine Töne nacheinander spielen', 'Möglichst schnell spielen'], 0, 'Perlen auf einer Kette.'),
      find('Von C♯m zu A: Welcher Ton auf der B-Saite ist neu?', 'B10', 'Das A.', [8, 13], [2]),
      mc('Welcher Akkord steckt in dieser Linie?', ['E', 'A'], 0, 'E, G♯, B.', seq('G9 B9 B12 B9 G9', 0.45))
    ],
    exam: { type: 'timing', bpm: 45, say: 'Die Perlen von C♯m, A und E. Am besten mit Kopfhörern.', bars: phrase(['D11:2 G9:2 B9:2 e9:2 B9:4 G9:4', 'D11:2 G9:2 B10:2 B12:2 B9:2 G9~:6']) },
    self: ['Ich finde die Perlen von allen drei Akkorden.', 'Die Töne klingen einzeln, nichts verschwimmt.', 'Ich kann eigene Töne dazwischen streuen.']
  },

  't-tausch': {
    title: 'Teuer klingen, einfach spielen', goal: 'Du klingst nach Jazz und spielst nur, was du schon kannst.', power: 'Trickser: einfach gespielt, teuer geklungen', song: 'Soul-Klang über C♯m und A', minutes: 12,
    learn: [
      { say: 'Klingt nach viel Übung, oder? Dabei sind es <b>nur die Perlen von E</b>, gespielt über C♯m.', play: { chords: [grip('A4+D6')], gap: 0.5, then: seq('G9 B9 B12 B9 G9', 0.5) } },
      { say: 'So geht der Tausch: Läuft <b>C♯m</b>, spielst du die Töne von <b>E</b>. Der grüne Ton bringt den Samt-Klang.', play: { chords: [grip('A4+D6')], gap: 0.5, then: seq('G9 B9 B12 B9', 0.5) }, board: board(8, 13, 'G9! B9 B12*') },
      { say: 'Läuft <b>A</b>, spielst du die Töne von <b>C♯m</b>. Klingt sofort verträumt.', play: { chords: [grip('E5+A7')], gap: 0.5, then: seq('D11 G9 B9 G9', 0.5) }, board: board(8, 13, 'D11! G9 B9*') },
      { say: 'Warum es klappt: Die Akkorde <b>teilen sich zwei von drei Tönen</b>. Sie sind fast Zwillinge, deshalb merkt niemand den Tausch.' }
    ],
    drill: { was: 'Die Perlen von E über C♯m, dann die von C♯m über A.', wie: 'Lass B 12 im ersten Takt einen ganzen Schlag stehen. Das ist der Ton, der den Klang verändert.', warum: 'Du spielst Bekanntes und klingst trotzdem neu.', fehler: 'Zu viele Töne. Der Farbton braucht Platz.', aufgabe: 'Nimm dich auf: einmal normal, einmal getauscht. Was gefällt dir besser?', bars: phrase(['G9:2 B9:2 B12:4 B9:2 G9:2 D11:4', 'D11:2 G9:2 B9:2 B12:4 B9~:6']), tempi: [40, 45, 50] },
    quiz: [
      mc('Über C♯m spielst du die Töne von E. Wie klingt es?', ['Weicher, wie C♯m7', 'Schief'], 0, 'Das B bringt den Samt dazu.'),
      mc('Welche Töne nimmst du über A?', ['Die von C♯m', 'Die von D', 'Die von G'], 0, 'C♯m und A teilen sich zwei Töne.'),
      find('Tippe den Ton an, der über C♯m den Samt bringt.', 'B12', 'Das B auf der B-Saite.', [8, 13], [2])
    ],
    exam: { type: 'timing', bpm: 45, say: 'Beide Tausch-Takte einmal durch.', bars: phrase(['G9:2 B9:2 B12:4 B9:2 G9:2 D11:4', 'D11:2 G9:2 B9:2 B12:4 B9~:6']) },
    self: ['Ich kann die Tausch-Regel in einem Satz sagen.', 'Ich höre den weicheren Klang.', 'Ich habe den Trick in einem eigenen Solo benutzt.']
  },

  't-zufall': {
    title: 'Dein Geburtstag als Melodie', goal: 'Du erfindest eine Melodie, ganz ohne Ahnung von Theorie.', power: 'Ideenmaschine: Dir fällt immer etwas ein', song: 'Neue Fills über E', minutes: 10,
    learn: [
      { say: 'Jeder Ton bekommt eine <b>Nummer von 1 bis 8</b>. Mehr musst du nicht wissen.', play: seq('G9 G11 B9 B10 B12 e9 e11 e12', 0.4), board: board(8, 13, 'G9!=1 G11=2 B9=3 B10=4 B12=5 e9=6 e11=7 e12!=8') },
      { say: 'Jetzt würfeln wir: <b>5 3 6 5 2 3 2 1</b>. Einfach abspielen. Klingt schon nach etwas, oder?', play: seq('B12 B9 e9 B12 G11 B9 G11 G9', 0.4) },
      { say: 'Und jetzt dieselben Töne, aber <b>manche lang, manche kurz</b>. Auf einmal ist es eine Melodie.', play: { seq: tones('B12 B9 e9 B12 G11 B9 G11 G9'), gap: [0.8, 0.4, 0.8, 0.4, 0.8, 0.4, 0.4, 1.8] } },
      { say: 'Du bist dran: Nimm dein <b>Geburtsdatum</b>. Bei 0 machst du Pause, die 9 liegt auf der hohen Saite im 14. Bund. Behalte nur, was dir gefällt.' }
    ],
    drill: { was: 'Die Zahlenreihe 5 3 6 5 2 3 2 1 mit Rhythmus.', wie: 'Sprich zuerst die Zahlen im Rhythmus, dann spiel sie.', warum: 'So entstehen Sprünge, auf die du beim Rauf- und Runterspielen nicht kommst.', fehler: 'Alles behalten wollen. Aussortieren gehört dazu.', aufgabe: 'Nimm dein Geburtsdatum als Melodie und such dir die schönsten vier Töne heraus.', bars: phrase(['B12:4 B9:2 e9:4 B12:2 G11:4', 'B9:2 G11:2 G9~:12'], [E]), tempi: [40, 50, 60] },
    quiz: [
      mc('Was macht aus einer Zufallsreihe Musik?', ['Mehr Töne', 'Rhythmus und Pausen'], 1, 'Dieselben Töne, aber mit langen und kurzen.'),
      find('Tippe die 6 an.', 'e9', 'C♯ auf e 9.', [8, 13], [1, 2, 3]),
      mc('Welche Zahlen hörst du?', ['1 – 3 – 5', '1 – 2 – 3', '5 – 3 – 1'], 0, 'Immer ein Ton übersprungen, aufwärts.', seq('G9 B9 B12', 0.6))
    ],
    exam: { type: 'timing', bpm: 45, say: 'Die Zahlenmelodie einmal durch. Am besten mit Kopfhörern.', bars: phrase(['B12:4 B9:2 e9:4 B12:2 G11:4', 'B9:2 G11:2 G9~:12'], [E]) },
    self: ['Ich finde jede Zahl von 1 bis 8, ohne zu zählen.', 'Ich habe aus einer eigenen Zahl eine Melodie gemacht.', 'Ich habe aussortiert und vier Töne behalten.']
  },

  't-formen': {
    title: 'Das Zauberkästchen', goal: 'Vier Töne, und du spielst auf dem ganzen Hals.', power: 'Halswanderer: eine Form, drei Orte', song: 'Vom Bass bis in die hohe Lage', minutes: 10,
    learn: [
      { say: 'Vergiss kurz alle Notennamen. Merk dir nur dieses <b>Kästchen aus vier Tönen</b>. Spiel sie in beliebiger Reihenfolge. Falsch geht hier kaum.', play: seq('D9 D11 G9 G11 D11', 0.5), board: board(6, 15, 'D9 D11! G9 G11') },
      { say: 'Jetzt der Trick: Dasselbe Kästchen gibt es <b>tief unten noch einmal</b>. Gleiche Form, dunkler Klang.', play: seq('E7 E9 A7 A9 E9', 0.5), board: board(6, 15, 'E7 E9! A7 A9') },
      { say: 'Und <b>ganz oben</b>. Da, wo die Soli wohnen.', play: seq('B12 B14 e12 e14 B14', 0.5), board: board(6, 15, 'B12 B14! e12 e14') },
      { say: 'Du brauchst nur drei Zahlen: <b>7, 9, 12</b>. Dort beginnt jeweils das Kästchen. Hör mal, wie das am Stück klingt.', play: seq('E7 E9 A7 A9 D9 D11 G9 G11 B12 B14 e12 e14', 0.28), board: board(6, 15, 'E7 E9! A7 A9 D9 D11! G9 G11 B12 B14! e12 e14') }
    ],
    drill: { was: 'Durch alle drei Kästchen nach oben, Landung auf C♯.', wie: 'In jedem Kästchen Zeigefinger und Ringfinger. Die Hand rutscht erst, wenn der letzte Ton seine volle Länge hatte.', warum: 'Du kommst aus der Box heraus, ohne eine neue Skala zu lernen.', fehler: 'Beim Lagenwechsel hetzen. Schau schon auf den Zielbund, bevor du losrutschst.', aufgabe: 'Erfinde ein Motiv aus drei Tönen und spiel es in allen drei Kästchen.', bars: phrase(['E7:2 E9:2 A7:2 A9:2 D9:2 D11:2 G9:2 G11:2', 'B12:2 B14:2 e12:4 B14~:8'], [CM]), tempi: [40, 45, 50] },
    quiz: [
      mc('In welchen Bünden beginnen die drei Kästchen?', ['7, 9 und 12', '5, 7 und 9', '9, 11 und 14'], 0, 'Von tief nach hoch.'),
      find('Tippe das C♯ im hohen Kästchen an.', 'B14', 'B-Saite, 14. Bund.', [11, 15], [1, 2]),
      mc('Warum klingt das Motiv in allen dreien gleich?', ['Es sind dieselben Töne in anderer Oktave', 'Das ist Zufall'], 0, 'Immer B, C♯, E und F♯.')
    ],
    exam: { type: 'timing', bpm: 40, say: 'Durch alle drei Kästchen nach oben.', bars: phrase(['E7:2 E9:2 A7:2 A9:2 D9:2 D11:2 G9:2 G11:2', 'B12:2 B14:2 e12:4 B14~:8'], [CM]) },
    self: ['Ich finde alle drei Kästchen sofort.', 'Der Lagenwechsel klingt flüssig.', 'Ich spiele ein eigenes Motiv an drei Orten.']
  },

  't-parallel': {
    title: 'Drei Farben für dein Solo', goal: 'Du tauschst einen Ton und dein Lick klingt neu.', power: 'Farbmischer: drei Stimmungen, ein Lick', song: 'Alle C♯m-Stellen', minutes: 12,
    learn: [
      { say: 'Das ist dein <b>gewohntes Lick-Material</b> über C♯m. Merk dir den Klang.', play: { chords: [grip('A4+D6')], gap: 0.5, then: seq('D11 G9 G11 B9 B12', 0.4) }, board: board(7, 13, 'D11! G9 G11 B9 B12') },
      { say: 'Tausch einen Ton: <b>G 8 statt G 9</b>. Plötzlich geht ein Fenster auf.', play: { chords: [grip('A4+D6')], gap: 0.5, then: seq('D11 G8 G11 B9 B12', 0.4) }, board: board(7, 13, 'D11! G8* G11 B9 B12') },
      { say: 'Oder diesen: <b>B 10 statt B 9</b>. Jetzt klingt es nach Sehnsucht.', play: { chords: [grip('A4+D6')], gap: 0.5, then: seq('D11 G9 G11 B10 B12', 0.4) }, board: board(7, 13, 'D11! G9 G11 B10* B12') },
      { say: 'Kurz Farbe, dann <b>zurück nach Hause</b>. Der Wechsel macht es spannend. (Dahinter stecken die Pentatoniken G♯m und F♯m.)' }
    ],
    drill: { was: 'Takt 1 vertraut, Takt 2 mit offenem Fenster.', wie: 'In Takt 2 streckt sich der Zeigefinger auf G 8, der Ringfinger oder kleine Finger nimmt G 11.', warum: 'Gleiche Bewegung, neuer Klang. Das ist der billigste Trick für interessantere Soli.', fehler: 'Nur noch in der Farbe bleiben. Sie wirkt durch den Kontrast.', aufgabe: 'Spiel dieselbe Übung mit Sehnsucht: B 10 statt B 9.', bars: phrase(['D11:2 G9:2 G11:2 B9:2 G11:2 G9:2 D11:4', 'D11:2 G8:2 G11:2 B9:2 G11:2 G8:2 D11~:4'], [CM]), tempi: [40, 45, 50] },
    quiz: [
      mc('Wie viele Töne tauschst du für eine neue Farbe?', ['Einen', 'Alle fünf'], 0, 'Mehr braucht es nicht.'),
      mc('Vertraut oder luftig?', ['Vertraut', 'Luftig'], 1, 'G 8 statt G 9.', { chords: [grip('A4+D6')], gap: 0.5, then: seq('D11 G8 G11 B9', 0.5) }),
      find('Tippe den luftigen Ton auf der G-Saite an.', 'G8', 'D♯, G-Saite 8.', [7, 13], [3])
    ],
    exam: { type: 'timing', bpm: 40, say: 'Beide Takte, erst vertraut, dann mit Farbe.', bars: phrase(['D11:2 G9:2 G11:2 B9:2 G11:2 G9:2 D11:4', 'D11:2 G8:2 G11:2 B9:2 G11:2 G8:2 D11~:4'], [CM]) },
    self: ['Ich weiß, welcher Ton sich jeweils ändert.', 'Ich höre den Unterschied der drei Farben.', 'Ich kehre nach der Farbe zum vertrauten Klang zurück.']
  },

  't-ton': {
    title: 'Vier Sounds aus einem Ton', goal: 'Du veränderst deinen Klang, ohne einen Regler anzufassen.', power: 'Klangzauberer: Dein Ton kommt aus den Händen', song: 'Jeder lange Ton', minutes: 8,
    learn: [
      { say: 'Experiment: Spiel diesen einen Ton. Einmal <b>ganz nah am Steg</b>, einmal <b>dort, wo der Hals anfängt</b>. Hörst du es? Wie zwei verschiedene Gitarren.', board: board(8, 13, 'D11!') },
      { say: 'Es schnarrt? Rutsch mit dem Finger <b>näher an das Metallstäbchen</b>, das Richtung Korpus liegt. Plötzlich brauchst du kaum noch Kraft.' },
      { say: 'Jetzt das Plektrum: so festhalten, dass man es dir <b>gerade noch aus der Hand ziehen</b> könnte. Locker klingt besser.' },
      { say: 'Schultern runter, weiteratmen. <b>Wenn etwas wehtut, mach Pause.</b> Durchbeißen bringt hier nichts.' }
    ],
    drill: { was: 'Viermal C♯, jeder Anschlag an einer anderen Stelle. Dann ein langer Ton mit Vibrato.', wie: 'Wandere vom Steg Richtung Hals. Dieselbe Lautstärke, nur der Ort ändert sich.', warum: 'Wer seinen Klang mit der Hand steuert, klingt über jeden Amp nach sich selbst.', fehler: 'Gleich am Amp drehen. Erst die Hände, dann die Regler.', aufgabe: 'Such deinen Lieblingsort für die Anschlagshand und spiel dort ein Lick, das du kennst.', bars: phrase(['D11:4 D11:4 D11:4 D11:4', 'D11~:16'], [CM]), tempi: [40, 50] },
    quiz: [
      mc('Wo klingt der Anschlag am wärmsten?', ['Nah am Steg', 'Über dem Halstonabnehmer'], 1, 'Am Steg wird es dünn und bissig.'),
      mc('Wo greifst du im Bund?', ['Dicht hinter dem Bundstäbchen', 'Genau in der Mitte'], 0, 'Weniger Kraft, weniger Schnarren.'),
      mc('Dein Handgelenk schmerzt. Was tust du?', ['Weiterspielen, das gibt sich', 'Pause machen und die Haltung prüfen'], 1, 'Schmerz ist ein Stoppsignal. Bleibt er, frag einen Arzt.')
    ],
    exam: { type: 'self', say: 'Spiel einen Ton viermal, jedes Mal mit anderem Klang. Hör genau hin.' },
    self: ['Ich höre einen klaren Unterschied zwischen Steg und Hals.', 'Ich greife mit so wenig Kraft wie möglich.', 'Schultern und Handgelenk bleiben locker.']
  },

  't-daempfen': {
    title: 'Der unsichtbare Profi-Trick', goal: 'Es klingt nur der Ton, den du spielen willst.', power: 'Ruhepol: kein Krach zwischen den Tönen', song: 'Wichtig bei Verzerrung', minutes: 10,
    learn: [
      { say: 'Was unterscheidet Profis wirklich? Oft nicht das Tempo, sondern die <b>Stille zwischen den Tönen</b>. Dreh mal den Gain auf und spiel einen Ton: Was brummt da alles mit?' },
      { say: 'Gegen die <b>dicken Saiten</b> hilft der Handballen der Anschlagshand. Einfach locker ablegen.' },
      { say: 'Gegen die <b>dünnen Saiten</b> hilft der Zeigefinger. Er liegt flach und berührt sie ganz leicht. Die × bleiben stumm.', board: board(8, 13, 'G9! B9=× e9=×') },
      { say: 'Ton beenden? <b>Nur den Druck lösen</b>, den Finger liegen lassen. Wer abhebt, lässt die leere Saite klingeln.' },
      { say: 'Scheppert es immer am selben Bund, bist vermutlich nicht du schuld. Dann braucht die <b>Gitarre eine Einstellung</b>.' }
    ],
    drill: { was: 'Ton, Stille, Ton, Stille. Das × ist ein stummer Schlag.', wie: 'Nach jedem Ton nur den Druck lösen. Beide Hände dämpfen mit.', warum: 'Saubere Pausen lassen dein Spiel sofort professioneller klingen.', fehler: 'Beim × klingelt ein Oberton. Leg einen zweiten Finger dazu.', aufgabe: 'Spiel ein Lick mit viel Verzerrung und halt danach alles still. Hörst du noch etwas?', bars: phrase(['D11:2 DX:2 G9:2 GX:2 B9:2 BX:2 G9:2 GX:2', 'D11:4 DX:4 D11~:8'], [CM]), tempi: [40, 50, 60] },
    quiz: [
      mc('Wer dämpft die tieferen Saiten?', ['Der Handballen der Anschlagshand', 'Der kleine Finger'], 0, 'Die höheren übernimmt der Zeigefinger.'),
      mc('Wie beendest du einen Ton sauber?', ['Finger schnell abheben', 'Druck lösen, Finger liegen lassen'], 1, 'Sonst klingt die leere Saite.'),
      mc('Es schnarrt immer nur im 12. Bund. Woran liegt es vermutlich?', ['An der Einstellung der Gitarre', 'An zu wenig Verzerrung'], 0, 'Saitenlage und Hals prüfen lassen.')
    ],
    exam: { type: 'self', say: 'Spiel die Übung mit verzerrtem Sound. In den Pausen soll es wirklich still sein.' },
    self: ['In den Pausen ist es still, auch mit Verzerrung.', 'Beide Hände dämpfen, ohne dass ich daran denke.', 'Beim Loslassen klingt keine leere Saite.']
  },

  't-ueben': {
    title: 'Der 15-Minuten-Plan', goal: 'Du wirst besser, auch wenn kaum Zeit ist.', power: 'Dranbleiber: 15 Minuten reichen dir', song: 'Für jeden Song', minutes: 8,
    learn: [
      { say: '<b>Fünfmal 15 Minuten schlagen einmal zwei Stunden.</b> Dein Kopf übt in den Pausen heimlich weiter.' },
      { say: 'Dein Plan: <b>3 Minuten</b> warm werden. <b>5 Minuten</b> eine harte Nuss. <b>5 Minuten</b> einfach Musik machen. <b>2 Minuten</b> dein Lieblingsstück zum Schluss.' },
      { say: 'Geheimtipp für harte Nüsse: <b>Fang hinten an.</b> Erst der Schluss, dann der Takt davor. So wird es beim Spielen immer leichter statt schwerer.', play: { seq: tones('D9 D11 G9'), gap: [0.4, 0.8, 1.2], then: { seq: tones('B12 B9 G11 G9 D11 D9 D11 G9'), gap: [0.4, 0.4, 0.8, 0.4, 1.2, 0.4, 0.8, 1.6] } } },
      { say: 'Und jetzt stell dir vor: Du stehst im Gitarrenladen, jemand drückt dir eine Gitarre in die Hand. <b>Was spielst du?</b> Leg dir eine Minute zurecht, die immer sitzt.' }
    ],
    drill: { was: 'Diese zwei Takte von hinten lernen.', wie: 'Erst nur Takt 2, dreimal sauber. Dann Takt 1 davor. Erst danach schneller.', warum: 'Der Schluss bleibt den Zuhörern im Ohr. Den kannst du dann am besten.', fehler: 'Nach jedem Fehler von vorn anfangen. Dann übst du immer nur den Anfang.', aufgabe: 'Nimm dich heute 30 Sekunden auf und in vier Wochen noch einmal. Vergleich beides.', bars: phrase(['B12:2 B9:2 G11:4 G9:2 D11~:6', 'D9:2 D11:4 G9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Was bringt mehr?', ['Einmal pro Woche zwei Stunden', 'Fünfmal pro Woche 15 Minuten'], 1, 'Finger und Kopf lernen zwischen den Einheiten weiter.'),
      mc('Welches Ziel ist gut?', ['Ich will schneller werden', 'Das Lick dreimal sauber bei 50 BPM'], 1, 'Du merkst sofort, ob du es geschafft hast.'),
      mc('Wo fängst du bei einer schweren Stelle an?', ['Immer ganz vorn', 'Beim letzten Takt'], 1, 'Dann spielst du ins Bekannte hinein.')
    ],
    exam: { type: 'self', say: 'Stell einen Wecker auf 15 Minuten und geh den Plan einmal durch.' },
    self: ['Ich habe den 15-Minuten-Plan einmal komplett gemacht.', 'Ich habe ein Ziel für diese Woche aufgeschrieben.', 'Ich habe eine Minute Musik, die immer sitzt.']
  }
};
