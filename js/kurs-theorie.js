// Theoriekurs der Gitarre: zwölf kurze Einheiten für Leute, die Songs spielen, aber keine Theorie kennen.
// Jedes Thema kommt genau einmal vor. Der Praxiskurs liegt in js/kurs-praxis.js, die Reihenfolge beider Kurse in js/lessons.js.
// Regeln für Texte: erst hören oder greifen, dann benennen. Ein Gedanke je Einheit, an bekannten Griffen und Songs erklärt, Fachwort höchstens in Klammern.
// Ohne Spielelemente: keine Superkraft, kein Konfetti, kein Klingelton.
import { phrase } from './phrase.js';

const OPEN = { e: 64, B: 59, G: 55, D: 50, A: 45, E: 40 };
const NR = { e: 1, B: 2, G: 3, D: 4, A: 5, E: 6 };
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const pos = (x) => [x[0], Number(x.slice(1))];
const midi = (x) => { const [s, f] = pos(x); return OPEN[s] + f; };
const grip = (t) => t.split(/[ +]/).map(midi);
// „G9“ Ton, „G9!“ Grundton, „G9*“ Stimmungston oder Zielton, „G9~“ blass
const dots = (text) => text.split(' ').map((w) => {
  const p = w.replace(/[!*~]/, ''); const [s, f] = pos(p);
  return { s: NR[s], f, t: NAMES[midi(p) % 12], ...(w.includes('!') ? { c: 'root' } : w.includes('*') ? { c: 'target' } : w.includes('~') ? { c: 'ghost' } : {}) };
});
const board = (from, to, text) => ({ frets: [from, to], dots: dots(text) });
const chords = (list, gap = 1.5) => ({ chords: list.map(grip), gap });
const seq = (text, gap = 0.6) => ({ seq: grip(text), gap });
const mc = (q, options, correct, why, play) => ({ q, options, correct, why, ...(play ? { play } : {}) });
const find = (q, hits, why, frets, strings = [1, 2, 3, 4, 5, 6], show = '') => ({ q, find: hits.split(' ').map((x) => { const [s, f] = pos(x); return [NR[s], f]; }), why, frets, strings, ...(show ? { show: dots(show) } : {}) });
const notes = (text) => text.split(' ').map((x) => [midi(x), `${x[0]}-Saite ${x.slice(1)}`]);
const c1 = (n) => [[0, n]];

// Offene Griffe und die kleinen Griffe für E-Dur
const G = 'E3 A2 D0 G0 B0 e3', C = 'A3 D2 G0 B1 e0', D = 'D0 G2 B3 e2', DSUS4 = 'D0 G2 B3 e3', DSUS2 = 'D0 G2 B3 e0', CADD9 = 'A3 D2 G0 B3 e3', GB3 = 'E3 A2 D0 G0 B3 e3', E7 = 'E0 A2 D0 G1 B0 e0', CISM = 'A4 D6 G6 B5', CISM7 = 'A4 D6 G4 B5', EM = 'E0 A2 D2 G0 B0 e0', E = 'E0 A2 D2 G1 B0 e0', A = 'A0 D2 G2 B2 e0', AM = 'A0 D2 G2 B1 e0';
const p = (t) => t.replaceAll(' ', '+');
export const FORMEN = [
  { n: 'E', t: 'D2! G1 B0', say: 'Aus deinem offenen E.' },
  { n: 'D', t: 'G4 B5! e4', say: 'Aus deinem offenen D, zwei Bünde höher.' },
  { n: 'C', t: 'D6 G4 B5!', say: 'Aus deinem offenen C, vier Bünde höher.' },
  { n: 'A', t: 'D9 G9! B9', say: 'Die Mitte von E als Barré im 7. Bund.' },
  { n: 'G', t: 'A11 D9 G9!', say: 'Aus deinem offenen G, neun Bünde höher.' }
].map((f) => ({ ...f, dots: dots(f.t), play: chords([f.t.replaceAll('!', '')], 1.6) }));

export const THEORIE = { id: 'theorie', title: 'Theorie', sub: 'Verstehen, was du längst spielst',
  lessons: ['k-toene', 'k-zuhause', 'k-stimmung', 'k-familie', 'k-zahlen', 'k-hoeren', 'k-solo', 'k-formen', 'k-luecke', 'k-fuenf', 'k-ort', 'k-farben'] };

export const KURS_THEORIE = {
  'k-toene': {
    title: 'Die Töne auf den dicken Saiten', goal: 'Du findest jeden Ton auf der E- und der A-Saite.', minutes: 10,
    learn: [
      { say: 'Wie die Saiten heißen, weißt du. Der Name gilt aber nur für die <b>leere Saite</b>. Sobald du greifst, bekommt der Ton einen anderen Namen.', play: seq('A0 A3', 1.2), board: board(0, 8, 'A0! A3*') },
      { say: 'Die Namen sind das Alphabet von <b>A bis G</b>, danach geht es wieder bei A los. Von Name zu Name sind es meist <b>zwei Bünde</b>.', play: seq('E3 E5 E7', 0.8), board: board(0, 8, 'E3 E5 E7') },
      { say: 'Nur <b>zwei Paare</b> liegen direkt nebeneinander: B und C, dazu E und F. Mehr Ausnahmen gibt es nicht. (Unser B heißt in deutschen Noten oft H.)', play: seq('E7 E8 E0 E1', 0.8), board: board(0, 8, 'E7* E8* E0* E1*') },
      { say: 'Damit kannst du die <b>dicke E-Saite</b> komplett lesen. Sprich beim Hören mit.', play: seq('E0 E1 E3 E5 E7 E8 E10 E12', 0.7), board: board(0, 12, 'E0! E1 E3 E5 E7 E8 E10 E12!') },
      { say: 'Auf der <b>A-Saite</b> ist es dasselbe, du startest nur bei A.', play: seq('A0 A2 A3 A5 A7 A8 A10 A12', 0.7), board: board(0, 12, 'A0! A2 A3 A5 A7 A8 A10 A12!') },
      { say: 'Merken musst du nur die Punkte 3, 5 und 7: <b>G, A, B</b> auf der dicken Saite, <b>C, D, E</b> auf der A-Saite. Der Rest liegt daneben. Und ein <b>♯</b> heißt: einen Bund höher.', play: seq('E3 E5 E7 A3 A5 A7', 0.7), board: board(0, 8, 'E3! E5! E7! A3! A5! A7!') }
    ],
    drill: { was: 'Die sechs Merkpunkte, danach die Töne gleich daneben.', wie: 'Sag jeden Namen laut, bevor du ihn spielst. Ein Finger genügt.', warum: 'Die tiefsten Töne geben deinen Akkorden den Namen. Darum lohnen sich genau diese zwei Saiten.', fehler: 'Jedes Mal ab der leeren Saite zählen. Such zuerst den nächsten Merkpunkt.', aufgabe: 'Spiel einen Song in normaler Stimmung und nenne nur den tiefsten Ton jedes Griffs. In Drop D liegen die Namen auf der dicken Saite zwei Bünde höher.', bars: phrase(['E3:4 E5:4 E7:8', 'A3:4 A5:4 A7:8', 'E7:4 E8:4 E10:8', 'A7:4 A8:4 A10:8'], [[]]), tempi: [40, 50, 60] },
    quiz: [
      find('Such das C auf der dicken E-Saite.', 'E8', 'B liegt im 7. Bund, C direkt daneben im 8.', [0, 12], [6]),
      find('Und jetzt das D auf der A-Saite.', 'A5', 'Der mittlere Merkpunkt: C, D, E auf 3, 5 und 7.', [0, 12], [5]),
      mc('Wie heißt der Ton auf der A-Saite im 8. Bund?', ['F', 'F♯', 'G'], 0, 'E liegt im 7. Bund, F direkt daneben.'),
      mc('Welche zwei Paare liegen direkt nebeneinander?', ['A–B und D–E', 'B–C und E–F', 'C–D und F–G'], 1, 'Überall sonst sind es zwei Bünde.')
    ],
    exam: { type: 'seq', say: 'Spiel G, A, B und C auf der dicken Saite, dann D und E auf der A-Saite.', notes: notes('E3 E5 E7 E8 A5 A7') },
    self: ['Ich nenne die sechs Merkpunkte, ohne nachzusehen.', 'Ich finde C auf beiden Saiten.', 'Ich zähle nicht mehr ab der leeren Saite.']
  },

  'k-zuhause': {
    title: 'Woher ein Akkord seinen Namen hat', goal: 'Du siehst an einem Griff, wie der Akkord heißt.', minutes: 9,
    learn: [
      { say: 'Wenn du „Good Riddance“ spielst, laufen die Finger von allein. Jetzt bekommt das, was sie tun, <b>Namen</b>.', play: chords([G, C, D], 1.3) },
      { say: 'Jeder Akkord heißt nach <b>einem Ton</b>. Bei deinem offenen G ist es das G, im Bild farbig. Es kommt dreimal vor. (Fachwort: Grundton.)', play: chords([G], 2), board: board(0, 5, 'E3! A2 D0 G0! B0 e3!') },
      { say: 'Beim Powerchord ist es ganz einfach: Der <b>tiefste Ton</b> gibt den Namen. Liegt er auf der A-Saite im 3. Bund, ist das ein C. Also heißt der Akkord <b>C5</b>. Die Saite selbst spielt keine Rolle.', play: chords(['A3 D5'], 1.8), board: board(0, 6, 'A3! D5') },
      { say: 'Beim Barré auf der dicken Saite gilt dasselbe. Im 1. Bund liegt F, also klingt <b>F</b>.', play: chords(['E1 A3 D3 G2 B1 e1'], 1.8), board: board(0, 5, 'E1! A3 D3! G2 B1 e1!') },
      { say: 'Schieb denselben Griff in den 3. Bund. Dort liegt G, also klingt <b>G</b>. Der Griff bleibt, nur der Name wandert mit.', play: chords(['E1 A3 D3 G2 B1 e1', 'E3 A5 D5 G4 B3 e3'], 1.6), board: board(0, 6, 'E3! A5 D5! G4 B3 e3!') }
    ],
    drill: { was: 'G, G, C und D als Powerchords. Das ist das Gerüst von „Good Riddance“.', wie: 'Greif wie gewohnt. Sag bei jedem Wechsel den Namen des tiefsten Tons.', warum: 'Wenn du den Grundton kennst, kannst du jeden Akkord benennen und wiederfinden.', fehler: 'Den Akkord nach der Saite nennen. Es zählt der gegriffene Ton.', aufgabe: 'Nimm einen Song mit Powerchords in normaler Stimmung und nenne die Akkorde beim Namen.', bars: phrase([`${p('E3 A5')}:16`, `${p('E3 A5')}:16`, `${p('A3 D5')}:16`, `${p('A5 D7')}:16`], ['G', 'G', 'C', 'D'].map(c1)), tempi: [60, 75, 90] },
    quiz: [
      find('Tippe den Grundton für einen A-Powerchord auf der dicken E-Saite an.', 'E5', 'E-Saite, 5. Bund ist ein A.', [0, 8], [6]),
      mc('Ein Powerchord beginnt auf der A-Saite im 5. Bund. Wie heißt er?', ['A5', 'D5', 'E5'], 1, 'Auf der A-Saite liegt im 5. Bund ein D.', chords(['A5 D7'], 1.6)),
      mc('Dein F-Barré rutscht vom 1. in den 5. Bund. Was klingt?', ['G', 'A', 'C'], 1, 'Auf der dicken Saite liegt im 5. Bund ein A.', chords(['E5 A7 D7 G6 B5 e5'], 1.8)),
      mc('Wonach heißt ein Akkord?', ['Nach seinem Grundton', 'Nach der Saite', 'Nach dem Bund'], 0, 'Der Grundton gibt den Namen.')
    ],
    exam: { type: 'seq', say: 'Spiel die Grundtöne G, C, D und E einzeln.', notes: notes('E3 A3 A5 A7') },
    self: ['Ich benenne einen Powerchord, ohne lange zu zählen.', 'Ich weiß, wie mein Barré in Bund 1, 3 und 5 heißt.', 'Ich kann in einem Satz sagen, was der Grundton ist.']
  },

  'k-stimmung': {
    title: 'Dur, Moll und Powerchord', goal: 'Du weißt, welcher Ton den Unterschied macht.', minutes: 9,
    learn: [
      { say: 'Spiel dein offenes E und danach Em. Du hebst nur <b>einen Finger</b>, und die Stimmung kippt.', play: chords([E, EM], 1.8) },
      { say: 'Es ist dieser eine Ton auf der G-Saite. Nennen wir ihn <b>Stimmungston</b>, das ist die Terz. Mit ihm klingt der Akkord hell, das heißt <b>Dur</b>.', play: chords([E], 2), board: board(0, 4, 'E0! A2 D2! G1* B0 e0!') },
      { say: 'Einen Bund tiefer klingt er dunkel. Das heißt <b>Moll</b>, geschrieben mit einem kleinen m: Em.', play: chords([EM], 2), board: board(0, 4, 'E0! A2 D2! G0* B0 e0!') },
      { say: 'Bei A und Am ist es genauso. Der Stimmungston wandert auf der B-Saite vom 2. in den 1. Bund.', play: chords([A, AM], 1.8), board: board(0, 4, 'A0! D2 G2! B2* B1* e0') },
      { say: 'Zähl die Namen im Bild: Sechs Saiten klingen, aber es sind nur <b>drei verschiedene Töne</b>, E, G♯ und B. Beim offenen G sind es G, B und D. Mehr als drei braucht kein einfacher Dur- oder Mollakkord. (In Zahlen: 1, 3 und 5.)', play: { seq: grip('E0 G1 B0'), gap: 0.6, then: chords([E], 2) }, board: board(0, 4, 'E0! A2 D2! G1* B0 e0!') },
      { say: 'Und der <b>Powerchord</b>? Er hat nur 1 und 5, der Stimmungston fehlt. Er ist weder Dur noch Moll und bleibt auch mit viel Verzerrung klar.', play: chords(['E0 A2 D2'], 2), board: board(0, 4, 'E0! A2 D2!') }
    ],
    drill: { was: 'E, Em, A und Am im Wechsel.', wie: 'Deine normalen offenen Griffe. Achte nur auf den einen Ton, der sich ändert.', warum: 'Dieser Unterschied kommt bei jedem Dur- und Mollakkord wieder, überall am Hals.', fehler: 'Den ganzen Griff neu denken. Es ändert sich nur ein Ton.', aufgabe: 'Such in einem deiner Songs einen Mollakkord und hör auf seine Stimmung.', bars: phrase([`${p(E)}:16`, `${p(EM)}:16`, `${p(A)}:16`, `${p(AM)}:16`], ['E', 'Em', 'A', 'Am'].map(c1)), tempi: [50, 65, 80] },
    quiz: [
      mc('Dur oder Moll?', ['Dur', 'Moll'], 1, 'Das war Em.', chords([EM], 2)),
      mc('Und hier?', ['Dur', 'Moll'], 0, 'Das war A-Dur.', chords([A], 2)),
      find('Das ist dein offenes E. Welcher Ton sinkt für Em um einen Bund?', 'G1', 'G-Saite, 1. Bund. Für Em klingt die leere G-Saite.', [0, 4], [1, 2, 3, 4, 5, 6], E),
      mc('Dein offenes G klingt auf sechs Saiten. Wie viele verschiedene Töne sind das?', ['Drei', 'Vier', 'Sechs'], 0, 'Grundton, Stimmungston und die 5. Alles andere sind Wiederholungen.')
    ],
    exam: { type: 'rhythm', bpm: 55, say: 'E, Em, A und Am, je ein Anschlag pro Takt. Die Griffe beurteilst du selbst.', bars: phrase([`${p(E)}:16`, `${p(EM)}:16`, `${p(A)}:16`, `${p(AM)}:16`], ['E', 'Em', 'A', 'Am'].map(c1)) },
    self: ['Ich höre den Unterschied zwischen Dur und Moll.', 'Ich zeige bei E und A den Stimmungston.', 'Ich weiß, was einem Powerchord fehlt.']
  },

  'k-hoeren': {
    title: 'Akkorde heraushören', goal: 'Du findest die Akkorde eines einfachen Songs mit dem Ohr.', minutes: 11,
    learn: [
      { say: 'Akkorde heraushören ist eine <b>feste Reihenfolge</b>, kein Rätselraten. Hör diese Folge an. In vier Schritten hast du sie.', play: chords([G, D, EM, C, G], 1.4) },
      { say: '<b>1. Das Zuhause.</b> Summ den Ton, auf dem der Song zur Ruhe kommt, und such ihn auf der dicken Saite. Hier ist es G.', play: { chords: [grip(D), grip(G)], gap: 1.6, then: seq('E3', 1.8) }, board: board(0, 5, 'E3!') },
      { say: '<b>2. Der Bass.</b> Hör nur auf den tiefsten Ton. Er ist meistens der Grundton. Hier geht er G, D, E, C.', play: { seq: grip('E3 D0 E0 A3'), gap: 0.9, then: chords([G, D, EM, C], 1.3) }, board: board(0, 5, 'E3! D0 E0 A3') },
      { say: '<b>3. Hell oder dunkel?</b> Der dritte Akkord klingt dunkler, also Moll: Em.', play: chords([D, EM, C], 1.6) },
      { say: '<b>4. Die Familie als Filter.</b> Ist G das Zuhause, sind G, C, D und Em die ersten Kandidaten. Du probierst also vier Akkorde, nicht alle.', play: chords([G, C, D, EM], 1.2) },
      { say: 'Passt einer fast? Dann probier seinen <b>dunklen oder hellen Bruder</b>. Sie teilen sich zwei von drei Tönen und werden leicht verwechselt.', play: chords([G, EM], 1.8) }
    ],
    drill: { was: 'Erst der Basston allein, dann der ganze Akkord: G, D, Em, C.', wie: 'Summ den Basston mit, bevor der Akkord kommt.', warum: 'Dein Ohr lernt, den Bass vom Rest zu trennen. Damit findest du die meisten Akkorde.', fehler: 'Auf die Melodie hören. Die verrät dir den Akkord viel seltener.', aufgabe: 'Nimm einen ruhigen Song, den du noch nie gespielt hast. Such zuerst nur das Zuhause, mehr nicht.', bars: phrase([`E3:4 ${p(G)}:12`, `D0:4 ${p(D)}:12`, `E0:4 ${p(EM)}:12`, `A3:4 ${p(C)}:12`], ['G', 'D', 'Em', 'C'].map(c1)), tempi: [50, 60, 75] },
    quiz: [
      mc('Kommt diese Folge zu Hause an?', ['Ja', 'Nein, sie bleibt offen'], 0, 'Sie endet auf G, dort kommt sie zur Ruhe.', chords([G, C, D, G], 1.4)),
      mc('Zuhause ist G, das hörst du zuerst. Welcher Akkord folgt?', ['C', 'Em'], 1, 'Er klingt dunkel, also Em.', chords([G, EM], 1.8)),
      mc('Und jetzt? Wieder zuerst G.', ['C', 'Em'], 0, 'Er bleibt hell, und der Bass wandert zu C.', chords([G, C], 1.8)),
      mc('Welche Folge ist das?', ['G – C – D – G', 'G – D – Em – C'], 1, 'Der dunkle Akkord an dritter Stelle verrät sie.', chords([G, D, EM, C], 1.4))
    ],
    exam: { type: 'rhythm', bpm: 55, say: 'G, D, Em und C, je ein Anschlag pro Takt. Hör dabei auf den Bass.', bars: phrase([`${p(G)}:16`, `${p(D)}:16`, `${p(EM)}:16`, `${p(C)}:16`], ['G', 'D', 'Em', 'C'].map(c1)) },
    self: ['Ich kann den Basston eines Akkords mitsummen.', 'Ich höre Moll, ohne auf die Finger zu schauen.', 'Ich habe bei einem neuen Song das Zuhause gefunden.'], link: ['#/schule/hoeren', 'Weiter mit dem Hör-Training']
  },

  'k-formen': {
    title: 'CAGED 1: Zwei Formen spielst du schon', goal: 'Du verstehst, was ein Barrégriff wirklich ist.', minutes: 9,
    learn: [
      { say: 'Spiel ein offenes E und danach F als Barré. Schau auf Mittel-, Ring- und kleinen Finger: Sie bilden <b>dieselbe Form</b>, nur einen Bund höher.', play: chords([E, 'E1 A3 D3 G2 B1 e1'], 1.7), board: board(0, 5, 'E1! A3 D3! G2 B1 e1!') },
      { say: 'Der Zeigefinger ersetzt nur den <b>Sattel</b>. Weil der Griff vom offenen E kommt, heißt er <b>E-Form</b>. Klingen tut er als F.' },
      { say: 'Jetzt E als Barré im 7. Bund. Nimm den Zeigefinger in Gedanken weg und schieb den Rest zum Sattel: Das ist dein offenes A. Also <b>A-Form</b>, Klang E.', play: chords([A, 'A7 D9 G9 B9 e7'], 1.7), board: board(5, 10, 'A7! D9 G9! B9 e7') },
      { say: 'Merksatz: Die <b>Form</b> sagt, wie der Griff aussieht. Der <b>Grundton</b> sagt, wie der Akkord heißt.' },
      { say: 'Ab jetzt reichen drei Saiten: D, G und B. So sehen beide Formen klein aus. Links die E-Form, rechts die A-Form, <b>beide sind E-Dur</b>.', play: chords(['D2 G1 B0', 'D9 G9 B9'], 1.7), board: board(0, 10, 'D2! G1 B0 D9 G9! B9') }
    ],
    drill: { was: 'E-Dur klein in der E-Form und in der A-Form.', wie: 'Unten wie beim offenen E. Oben liegt ein Finger flach über D, G und B im 9. Bund. Nur diese drei Saiten klingen.', warum: 'Kleine Griffe wechselst du schneller, und du siehst die Formen besser.', fehler: 'Alle sechs Saiten anschlagen. Hier zählen nur drei.', aufgabe: 'Spiel A als Barré im 5. Bund und sag, welche Form das ist. (Lösung: E-Form.)', bars: phrase([`${p('D2 G1 B0')}:16`, `${p('D9 G9 B9')}:16`], [c1('E')]), tempi: [50, 65, 80] },
    quiz: [
      mc('F als Barré im 1. Bund: Welche Form ist das?', ['F-Form', 'E-Form', 'A-Form'], 1, 'Es ist dein offenes E, einen Bund höher.'),
      mc('Dieselbe E-Form liegt im 5. Bund. Welcher Akkord klingt?', ['E', 'A', 'D'], 1, 'Der Grundton auf der E-Saite, 5. Bund, ist A.', chords(['E5 A7 D7 G6 B5 e5'], 2)),
      find('E-Dur in der kleinen A-Form. Tippe den Grundton E an.', 'G9', 'G-Saite, 9. Bund.', [5, 11], [2, 3, 4], 'D9~ G9~ B9~')
    ],
    exam: { type: 'rhythm', bpm: 55, say: 'E-Dur klein, erst unten, dann im 9. Bund. Zwei Runden.', bars: phrase([`${p('D2 G1 B0')}:16`, `${p('D9 G9 B9')}:16`, `${p('D2 G1 B0')}:16`, `${p('D9 G9 B9')}:16`], [c1('E')]) },
    self: ['Ich erkenne E-Form und A-Form in meinen Barrégriffen.', 'Ich spiele E-Dur klein an zwei Orten.', 'Ich kann den Unterschied zwischen Form und Klang erklären.']
  },

  'k-luecke': {
    title: 'CAGED 2: Die Lücke dazwischen', goal: 'Du findest den Weg von einer Form zur nächsten.', minutes: 10,
    learn: [
      { say: 'E-Dur kennst du unten am Sattel und oben im 9. Bund. Dazwischen liegt viel Hals. <b>Was ist dort?</b>', board: board(0, 10, 'D2! G1 B0 D9 G9! B9') },
      { say: 'Nimm die drei mittleren Saiten aus deinem <b>offenen C</b>.', play: chords(['D2 G0 B1'], 1.8), board: board(0, 7, 'D2 G0 B1!') },
      { say: 'Schieb alles vier Bünde höher: C, C♯, D, D♯, <b>E</b>. Auch die leere G-Saite wandert mit, dafür nimmst du jetzt den Zeigefinger. Das ist E-Dur in der <b>C-Form</b>.', play: chords(['D2 G0 B1', 'D3 G1 B2', 'D4 G2 B3', 'D5 G3 B4', 'D6 G4 B5'], 0.8), board: board(0, 7, 'D6 G4 B5!') },
      { say: 'Und so kommst du zur A-Form: Such das E in der Mitte, <b>A-Saite, 7. Bund</b>. Es gehört zu beiden Formen, wie ein Staffelstab.', play: { chords: [grip('D6 G4 B5'), grip('A7'), grip('D9 G9 B9')], gap: 1.3 }, board: board(3, 10, 'D6 G4 B5! A7! D9 G9! B9') },
      { say: 'Das klappt mit jedem Akkord. C-Dur: offenes C, dann der Ton <b>A-Saite, 3. Bund</b>, dann drei Saiten flach im 5. Bund.', play: { chords: [grip('D2 G0 B1'), grip('A3'), grip('D5 G5 B5')], gap: 1.3 }, board: board(0, 7, 'D2 G0 B1! A3! D5 G5! B5') }
    ],
    drill: { was: 'C-Form, gemeinsamer Ton, A-Form, gemeinsamer Ton.', wie: 'C-Form: Ringfinger D-Saite, Zeigefinger G-Saite, Mittelfinger B-Saite. Beim Wechsel schaust du nur auf den gemeinsamen Ton.', warum: 'So findest du die nächste Form, ohne Bünde zu zählen.', fehler: 'Den Ton in der Mitte überspringen. Er zeigt dir den Weg.', aufgabe: 'Mach dasselbe mit C-Dur: offenes C, A-Saite 3. Bund, 5. Bund flach.', bars: phrase([`${p('D6 G4 B5')}:8 A7:8`, `${p('D9 G9 B9')}:8 A7:8`], [c1('E')]), tempi: [50, 60, 70] },
    quiz: [
      find('E-Dur: Welcher Ton auf der A-Saite verbindet C-Form und A-Form?', 'A7', 'A-Saite, 7. Bund. Das ist der Grundton E.', [3, 10], [5], 'D6~ G4~ B5~ D9~ G9~ B9~'),
      mc('Du schiebst diese C-Form einen Bund höher. Welcher Akkord klingt?', ['F-Dur', 'C-Dur', 'E-Dur'], 0, 'Einen Bund über E liegt F.', chords(['D6 G4 B5', 'D7 G5 B6'], 1.5)),
      mc('Warum heißt sie C-Form, obwohl E klingt?', ['Weil sie vom offenen C-Griff kommt', 'Weil ein C darin steckt'], 0, 'Die Form sagt nur, wie der Griff aussieht.')
    ],
    exam: { type: 'seq', say: 'Zupf den Weg Ton für Ton: C-Form, gemeinsamer Ton, A-Form.', notes: notes('D6 G4 B5 A7 D9 G9 B9') },
    self: ['Ich greife E-Dur in der C-Form.', 'Ich finde den gemeinsamen Ton, ohne zu zählen.', 'Ich schaffe denselben Weg mit C-Dur.']
  },

  'k-fuenf': {
    title: 'CAGED 3: Alle fünf Formen', goal: 'Du siehst einen Akkord über den ganzen Hals.', minutes: 9,
    learn: [
      { say: 'Tippe die Formen von links nach rechts an. Es ist <b>immer derselbe Akkord</b>: E-Dur. Die blassen Punkte sind alle Töne, die dazugehören.', formen: true },
      { say: 'Den Hals hinauf kommen <b>E, D, C, A, G</b> und dann wieder E. Fang bei C an zu lesen, dann steht da <b>C A G E D</b>. Mehr steckt nicht hinter dem Wort.' },
      { say: 'Die Formen überschneiden sich. C- und D-Form teilen sich hier sogar zwei Töne. Das ist kein Fehler, es ist ja <b>derselbe Akkord</b>.', play: chords(['D6 G4 B5', 'G4 B5 e4'], 1.6), board: board(3, 8, 'D6 G4 B5! e4') },
      { say: 'Zum Spielen reichen dir <b>E-, C- und A-Form</b>. D- und G-Form zeigen dir, was dazwischen liegt.', play: chords(['D2 G1 B0', 'D6 G4 B5', 'D9 G9 B9'], 1.3), board: board(0, 10, 'D2! G1 B0 D6 G4 B5! D9 G9! B9') }
    ],
    drill: { was: 'E-Dur in drei Formen, hinauf und wieder hinunter.', wie: 'E-Form, C-Form, A-Form, C-Form. Je ein Takt, damit Zeit zum Umgreifen bleibt.', warum: 'Danach hast du für jeden Durakkord drei Orte zur Auswahl.', fehler: 'Hetzen. Such erst den Grundton, dann greif.', aufgabe: 'Spiel den offenen E-Bass dazu. So hörst du, dass der Akkord gleich bleibt.', bars: phrase([`${p('D2 G1 B0')}:16`, `${p('D6 G4 B5')}:16`, `${p('D9 G9 B9')}:16`, `${p('D6 G4 B5')}:16`], [c1('E')]), tempi: [50, 65, 80] },
    quiz: [
      mc('Du bist in der C-Form und gehst weiter nach oben. Was kommt?', ['D-Form', 'A-Form', 'E-Form'], 1, 'C, A, G, E, D: Nach C kommt A.'),
      find('Tippe E-Dur in der C-Form an, alle drei Töne.', 'D6 G4 B5', 'D-Saite 6, G-Saite 4, B-Saite 5.', [3, 8], [2, 3, 4]),
      mc('Was ist bei allen fünf Formen gleich?', ['Der Griff', 'Der Akkord', 'Der Bund'], 1, 'Fünf Formen, ein Akkord.')
    ],
    exam: { type: 'rhythm', bpm: 55, say: 'E-Form, C-Form, A-Form und zurück zur C-Form.', bars: phrase([`${p('D2 G1 B0')}:16`, `${p('D6 G4 B5')}:16`, `${p('D9 G9 B9')}:16`, `${p('D6 G4 B5')}:16`], [c1('E')]) },
    self: ['Ich spiele E-Dur in drei Formen ohne Bild.', 'Ich kenne die Reihenfolge der Formen.', 'Ich kann einem Freund erklären, was CAGED bedeutet.']
  },

  'k-familie': {
    title: 'Welche Akkorde zusammenpassen', goal: 'Du weißt, warum die Akkorde in deinen Songs zusammenpassen.', minutes: 10,
    learn: [
      { say: 'G, C, D und Em: Die Akkorde kennst du aus „Good Riddance“. (Dort hat das C noch einen Zusatzton.) Warum klingen sie so gut zusammen?', play: chords([G, C, D, EM], 1.3) },
      { say: 'Weil sie zur selben <b>Familie</b> gehören. Zuhause ist <b>G</b>. Dorthin will der Song am Ende zurück. (Fachwort: Tonart.)', play: chords([C, D, G], 1.4) },
      { say: 'Was sie verbindet: Alle ihre Töne kommen aus <b>derselben Tonleiter</b>. Sieben Töne, du kennst die Melodie seit der Schule: do, re, mi.', play: seq('e3 e5 e7 e8 e10 e12 e14 e15', 0.4), board: board(2, 15, 'e3! e5 e7 e8 e10 e12 e14 e15!') },
      { say: 'Jede Dur-Familie hat <b>drei helle</b> Akkorde, hier G, C und D. Jeder hat einen <b>dunklen Bruder, drei Bünde tiefer</b>: Em, Am und Bm.', play: chords([G, C, D, EM, AM, 'A2 D4 G4 B3 e2'], 1.1) },
      { say: '„Slow Dancing“ nutzt die Familie von <b>E</b>: hell sind E, A und B, dunkel C♯m, F♯m und G♯m. Der Song fühlt sich auf <b>C♯m</b> zu Hause, darum klingt er dunkler.', play: chords(['A4 D6 G6 B5', 'D7 G6 B5', 'D6 G4 B5'], 1.5) },
      { say: 'Die Familie ist eine <b>Hilfe, kein Gesetz</b>. Viele gute Songs leihen sich auch mal einen fremden Akkord.' }
    ],
    drill: { was: 'G, C, D und Em, je ein Takt. Danach fühlt sich G wie Ankommen an.', wie: 'Deine normalen offenen Griffe. Spiel am Ende noch einmal G und lass es ausklingen.', warum: 'Wenn du die Familie kennst, errätst du Akkorde schneller nach Gehör.', fehler: 'Die Liste auswendig lernen. Hör lieber, wo der Song zur Ruhe kommt.', aufgabe: 'Nimm einen Song, den du kannst. Auf welchem Akkord könnte er enden? Das ist meist sein Zuhause.', bars: phrase([`${p(G)}:16`, `${p(C)}:16`, `${p(D)}:16`, `${p(EM)}:16`], ['G', 'C', 'D', 'Em'].map(c1)), tempi: [60, 75, 90] },
    quiz: [
      mc('Welche drei hellen Akkorde gehören zur Familie von G?', ['G, C und D', 'G, A und B', 'G, E und F'], 0, 'Genau die Akkorde aus „Good Riddance“.'),
      mc('Welcher Akkord passt als dunkler dazu?', ['Em', 'C♯m', 'G♯m'], 0, 'Em ist der dunkle Bruder von G, drei Bünde tiefer.'),
      mc('Klingt das Ende nach Zuhause?', ['Ja', 'Nein, es fehlt noch etwas'], 1, 'Die Folge endet auf D. Das will weiter zu G.', chords([G, C, G, D], 1.3))
    ],
    exam: { type: 'rhythm', bpm: 60, say: 'G, C, D und G, je ein Anschlag pro Takt.', bars: phrase([`${p(G)}:16`, `${p(C)}:16`, `${p(D)}:16`, `${p(G)}:16`], ['G', 'C', 'D', 'G'].map(c1)) },
    self: ['Ich kenne die drei hellen Akkorde in der Familie von G.', 'Ich höre, wann ein Song zu Hause ankommt.', 'Ich habe bei einem eigenen Song das Zuhause gefunden.']
  },

  'k-zahlen': {
    title: 'Songs in Zahlen', goal: 'Du kannst eine Akkordfolge in eine andere Tonart schieben.', minutes: 9,
    learn: [
      { say: 'Musiker geben den Akkorden einer Familie <b>Nummern</b>. Das Zuhause ist die <b>1</b>. In G ist C die <b>4</b>, D die <b>5</b> und Em die <b>6</b>.', play: chords([G, C, D, EM], 1.2) },
      { say: 'Du zählst einfach die Buchstaben ab: <b>G</b> 1, A 2, B 3, <b>C</b> 4, <b>D</b> 5, <b>E</b> 6.', play: seq('E3 E5 E7 A3 A5 A7', 0.6), board: board(2, 8, 'E3! E5~ E7~ A3 A5 A7') },
      { say: '„Good Riddance“ beginnt also mit <b>1 – 4 – 5</b>. Und „Slow Dancing“? C♯m, A, E ist in der Familie von E <b>6 – 4 – 1</b>.', play: { chords: [grip(G), grip(C), grip(D), grip('A4 D6 G6 B5'), grip('D7 G6 B5'), grip('D6 G4 B5')], gap: 1.2 } },
      { say: 'Mit Zahlen erkennst du Muster wieder. Diese Folge steckt in sehr vielen Pop- und Rocksongs: <b>1 – 5 – 6 – 4</b>. In G sind das G, D, Em und C.', play: chords([G, D, EM, C], 1.3) },
      { say: 'Der Nutzen: Ist ein Song zu tief zum Singen, schiebst du alles hoch. Die <b>Zahlen bleiben</b>, nur die Namen ändern sich. 1 – 4 – 5 in G ist G, C, D. In A ist es A, D, E.', play: chords(['E3 A5', 'A3 D5', 'A5 D7', 'E5 A7', 'A5 D7', 'A7 D9'], 0.9) }
    ],
    drill: { was: '1 – 4 – 5 in G, danach dasselbe in A.', wie: 'Powerchords. Für A rutscht alles zwei Bünde höher. Sag beim Spielen die Zahlen.', warum: 'So spielst du einen Song in jeder Tonart, ohne ihn neu zu lernen.', fehler: 'Nur an die Bünde denken. Die Zahl sagt dir, welche Rolle der Akkord hat.', aufgabe: 'Schreib die Akkorde eines eigenen Songs in Zahlen auf.', bars: phrase([`${p('E3 A5')}:8 ${p('A3 D5')}:8`, `${p('A5 D7')}:16`, `${p('E5 A7')}:8 ${p('A5 D7')}:8`, `${p('A7 D9')}:16`], [[[0, 'G'], [8, 'C']], c1('D'), [[0, 'A'], [8, 'D']], c1('E')]), tempi: [55, 70, 85] },
    quiz: [
      mc('Zuhause ist G. Welche Nummer hat D?', ['4', '5', '6'], 1, 'G, A, B, C, D: Das ist der fünfte Buchstabe.'),
      mc('1 – 4 – 5 in A?', ['A – D – E', 'A – C – D', 'A – B – C'], 0, 'A 1, B 2, C♯ 3, D 4, E 5.'),
      mc('Welche Folge hörst du? Zuhause ist G.', ['1 – 4 – 5 – 1', '1 – 5 – 6 – 4'], 1, 'G, D, Em, C. Der dunkle Akkord an dritter Stelle verrät sie.', chords([G, D, EM, C], 1.3)),
      mc('Was bleibt gleich, wenn du einen Song höher spielst?', ['Die Namen', 'Die Zahlen'], 1, 'Darum sind Zahlen so praktisch.')
    ],
    exam: { type: 'rhythm', bpm: 60, say: '1 – 4 – 5 in G und danach in A.', bars: phrase([`${p('E3 A5')}:8 ${p('A3 D5')}:8`, `${p('A5 D7')}:16`, `${p('E5 A7')}:8 ${p('A5 D7')}:8`, `${p('A7 D9')}:16`], [[[0, 'G'], [8, 'C']], c1('D'), [[0, 'A'], [8, 'D']], c1('E')]) },
    self: ['Ich sage 1 – 4 – 5 in G mit Namen.', 'Ich schiebe eine Folge von G nach A.', 'Ich habe einen eigenen Song in Zahlen aufgeschrieben.']
  },

  'k-ort': {
    title: 'Alles an einem Ort', goal: 'Du spielst einen ganzen Songteil, ohne über den Hals zu springen.', minutes: 12,
    learn: [
      { say: 'Jetzt kommt alles zusammen. Statt ein Akkord an vielen Orten: <b>viele Akkorde an einem Ort</b>. Hör mal, wie verbunden das klingt.', play: chords(['D11 G9 B9', 'D11 G9 B10', 'D9 G9 B9'], 1.4) },
      { say: '<b>C♯m:</b> dein offenes Em, neun Bünde höher. Der Zeigefinger liegt flach im 9. Bund, der Ringfinger auf der D-Saite im 11.', play: chords(['D11 G9 B9'], 1.8), board: board(7, 12, 'D11! G9 B9') },
      { say: '<b>A:</b> Alles bleibt liegen, nur der Mittelfinger kommt auf B 10 dazu. Das ist die C-Form.', play: chords(['D11 G9 B9', 'D11 G9 B10'], 1.6), board: board(7, 12, 'D11 G9 B10!') },
      { say: '<b>E:</b> Finger weg, der Zeigefinger liegt flach. Das ist die A-Form. Drei Akkorde aus „Slow Dancing“, und die Hand blieb stehen.', play: chords(['D9 G9 B9'], 1.8), board: board(7, 12, 'D9 G9! B9') },
      { say: 'Fällt dir etwas auf? Beim E liegt jetzt das <b>B unten</b>, nicht das E. Der Akkord bleibt trotzdem E. Welcher seiner drei Töne unten liegt, ist egal. (Fachwort: Umkehrung.)', play: chords(['D2 G1 B0', 'D9 G9 B9'], 1.6), board: board(0, 10, 'D2! G1 B0 D9 G9! B9') },
      { say: 'Mit <b>G, C und D</b> geht es auch, ganz ohne offene Griffe: E-Form, A-Form, C-Form. Alles zwischen Bund 2 und 5. Im Bild siehst du G, blass daneben C und D.', play: chords(['D5 G4 B3', 'D5 G5 B5', 'D4 G2 B3'], 1.4), board: board(1, 6, 'D5! G4 B3 G5~ B5~ D4~ G2~') }
    ],
    drill: { was: 'C♯m, A und E im 9. Bund, im Rhythmus von „Slow Dancing“.', wie: 'Der Zeigefinger verlässt den 9. Bund nicht. Nur D, G und B klingen.', warum: 'Kurze Wege klingen weicher, und du hast den Kopf frei.', fehler: 'E kommt zu spät. Es liegt schon kurz nach der Zwei.', aufgabe: 'Spiel die Akkorde aus „Good Riddance“ nur zwischen Bund 2 und 5. (D 5 heißt: D-Saite, 5. Bund.) G: D 5, G 4, B 3. C: D 5, G 5, B 5. D: D 4, G 2, B 3.', bars: phrase([`${p('D11 G9 B9')}:16`, `${p('D11 G9 B10')}:6 ${p('D9 G9 B9')}:10`]), tempi: [40, 50, 60] },
    quiz: [
      find('Das ist C♯m. Welcher Ton auf der B-Saite macht daraus A-Dur?', 'B10', 'B-Saite, 10. Bund. Nur ein Ton ändert sich.', [7, 12], [2], 'D11 G9 B9'),
      find('Tippe E-Dur in dieser Lage an, alle drei Töne.', 'D9 G9 B9', 'Der flache Finger im 9. Bund, die A-Form.', [7, 12], [2, 3, 4]),
      mc('Warum klingen kurze Wege so verbunden?', ['Weil Töne liegen bleiben', 'Weil man leiser spielt'], 0, 'Gemeinsame Töne halten die Akkorde zusammen.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'C♯m, A und E im 9. Bund, zwei Runden.', bars: phrase([`${p('D11 G9 B9')}:16`, `${p('D11 G9 B10')}:6 ${p('D9 G9 B9')}:10`, `${p('D11 G9 B9')}:16`, `${p('D11 G9 B10')}:6 ${p('D9 G9 B9')}:10`]) },
    self: ['Meine Hand bleibt beim Wechsel im 9. Bund.', 'Ich spiele G, C und D zwischen Bund 2 und 5.', 'Ich erkenne in jedem Griff die Form.']
  },

  'k-farben': {
    title: 'Akkorde mit Farbe', goal: 'Du weißt, was sus, add und 7 bedeuten.', minutes: 10,
    learn: [
      { say: 'Greif dein offenes D und setz den kleinen Finger dazu, dann heb auch den Mittelfinger ab. <b>Das kennst du</b> bestimmt aus vielen Songs.', play: chords([D, DSUS4, D, DSUS2, D], 1) },
      { say: 'Bewegt hat sich nur der <b>Stimmungston</b>, hier auf der hohen e-Saite. Bund 2 ist D-Dur, Bund 3 heißt <b>Dsus4</b>, die leere Saite <b>Dsus2</b>.', play: chords([D, DSUS4, DSUS2], 1.6), board: board(0, 5, 'D0! G2 B3! e2* e3 e0') },
      { say: '<b>sus</b> heißt also: Der Stimmungston ist ausgetauscht. Der Akkord schwebt, bis du ihn zurückholst.', play: chords([DSUS4, D], 1.8) },
      { say: '<b>add</b> heißt: Ein Ton kommt dazu, der Rest bleibt. Das C in „Good Riddance“ ist so einer: <b>Cadd9</b>. Neu ist das D auf der B-Saite.', play: chords([C, CADD9], 1.8), board: board(0, 5, 'A3! D2 G0 B3* e3') },
      { say: 'Auch die <b>7</b> legt einen Ton dazu. Aus C♯m wird <b>C♯m7</b>, und der Klang wird weicher. Im Bild ist es das B auf der G-Saite.', play: chords([CISM, CISM7], 1.8), board: board(3, 8, 'A4! D6 G4* B5') },
      { say: 'Bei einem hellen Akkord macht dieselbe 7 <b>unruhig</b>. E7 will weiter, am liebsten zu A. Das ist der Motor im Blues.', play: chords([E7, A], 1.8), board: board(0, 4, 'E0! A2 D0* G1 B0 e0!') }
    ],
    drill: { was: 'Dsus4, D, Dsus2, D. Danach Cadd9 und G.', wie: 'Der D-Griff bleibt stehen, nur die hohe e-Saite ändert sich. Bei Cadd9 und G liegen Ringfinger und kleiner Finger fest auf B 3 und e 3.', warum: 'Mit einem Finger wird ein stehender Akkord lebendig. Und du weißt, was du tust.', fehler: 'Den ganzen Griff neu setzen. Es bewegt sich immer nur ein Ton.', aufgabe: 'Such in einem deiner Songs ein D und spiel vorher kurz Dsus4. Passt es?', bars: phrase([`${p(DSUS4)}:4 ${p(D)}:4 ${p(DSUS2)}:4 ${p(D)}:4`, `${p(CADD9)}:8 ${p(GB3)}:8`], [c1('D'), [[0, 'C'], [8, 'G']]]), tempi: [50, 60, 75] },
    quiz: [
      mc('Welcher Akkord schwebt?', ['Der erste', 'Der zweite'], 0, 'Erst Dsus4, dann löst sich die Spannung in D auf.', chords([DSUS4, D], 1.8)),
      find('Das ist D-Dur. Welcher Ton wird bei sus4 und sus2 ausgetauscht?', 'e2', 'Der Stimmungston auf der hohen e-Saite.', [0, 5], [1, 2, 3, 4], D),
      mc('Was bedeutet add?', ['Ein Ton kommt dazu', 'Ein Ton fällt weg', 'Der Akkord wird Moll'], 0, 'add wie „hinzufügen“. Der Stimmungston bleibt.'),
      mc('Welcher Akkord will unbedingt weiter?', ['E', 'E7'], 1, 'Die 7 macht den hellen Akkord unruhig.')
    ],
    exam: { type: 'rhythm', bpm: 55, say: 'Dsus4, D, Dsus2, D, dann Cadd9 und G. Die Griffe beurteilst du selbst.', bars: phrase([`${p(DSUS4)}:4 ${p(D)}:4 ${p(DSUS2)}:4 ${p(D)}:4`, `${p(CADD9)}:8 ${p(GB3)}:8`], [c1('D'), [[0, 'C'], [8, 'G']]]) },
    self: ['Ich höre, ob ein Akkord schwebt oder ruht.', 'Ich kann sus und add in je einem Satz erklären.', 'Ich habe eine Farbe in einem eigenen Song ausprobiert.']
  },

  'k-solo': {
    title: 'Warum deine Solo-Töne passen', goal: 'Du weißt, woher die Töne kommen, und findest eigene.', minutes: 11,
    learn: [
      { say: 'Ein Solo nach Tab zu spielen heißt: Jemand anderes hat die Töne ausgesucht. Hör zu: ein Akkord, dann ein paar Töne. <b>Warum passt das zusammen?</b>', play: { chords: [grip('A4 D6 G6 B5')], gap: 1.2, then: seq('D11 G9 G11 G9 D11', 0.45) } },
      { say: 'Aus diesem Muster kommen viele Töne im Lead-Teil von „Slow Dancing“. Es sind nur <b>fünf verschiedene</b>: C♯, E, F♯, G♯ und B. (Fachwort: Moll-Pentatonik.)', play: seq('E9 E12 A9 A11 D9 D11 G9 G11 B9 B12 e9 e12', 0.3), board: board(8, 13, 'E9! E12 A9 A11 D9 D11! G9 G11 B9 B12 e9! e12') },
      { say: 'Alle fünf gehören zur <b>Familie von E</b>, genau wie C♯m, A und E. Darum klingt keiner davon falsch.', play: { chords: [grip('A4 D6 G6 B5')], gap: 1, then: { seq: grip('D11 G9'), gap: 0.5, then: { chords: [grip('E5 D7 G6 B5')], gap: 1, then: { seq: grip('G9 D11'), gap: 0.5, then: { chords: [grip('A7 D9 G9 B9')], gap: 1, then: seq('B9 G9', 0.6) } } } } } },
      { say: 'Und jetzt schau genau hin: Mitten im Muster liegt ein kleiner <b>C♯m-Griff</b>. Es ist dein offenes Em auf D-, G- und B-Saite, neun Bünde höher. Auf diesen drei Tönen ruht dein Solo.', play: { chords: [grip('D11 G9 B9')], gap: 1.2, then: seq('D11 G9 B9', 0.5) }, board: board(8, 13, 'E9~ E12~ A9~ A11~ D9~ D11! G9* G11~ B9* B12~ e9~ e12~') },
      { say: 'Dasselbe Muster kann auch <b>hell</b> klingen. Bleibst du auf E stehen statt auf C♯, bist du beim hellen Bruder angekommen.', play: { seq: grip('G11 G9 D11'), gap: [0.5, 0.5, 1.8], then: { seq: grip('B12 B9 G9'), gap: [0.5, 0.5, 1.8] } }, board: board(8, 13, 'D11! G11 B12 B9 G9*') },
      { say: 'Schieben geht wie bei Barrégriffen: Der <b>erste Ton auf der dicken Saite</b> gibt den Namen. Im 5. Bund liegt A, also passt das Muster dort zu Am.', play: { chords: [grip(AM)], gap: 1.2, then: seq('D7 G5 G7 G5 D7', 0.45) }, board: board(4, 9, 'E5! E8 A5 A7 D5 D7! G5 G7 B5 B8 e5! e8') }
    ],
    drill: { was: 'Zwei Takte aus denselben Tönen. Der erste endet dunkel auf C♯, der zweite hell auf E.', wie: 'Zeigefinger im 9. Bund, Ringfinger im 11. Lass den letzten Ton jeweils lange stehen.', warum: 'Du hörst, dass der Schlusston entscheidet und nicht die Tonleiter.', fehler: 'Das Muster nur rauf und runter spielen. Das ist der Vorrat, noch keine Musik.', aufgabe: 'Spiel den Anfang eines Licks, das du auswendig kannst, und erfinde nur den Schluss neu. Lande auf C♯ oder E.', bars: phrase(['D11:2 G9:2 G11:4 G9:2 D11~:6', 'D9:2 D11:2 G9:2 G11:2 G9~:8']), tempi: [45, 50, 60] },
    quiz: [
      find('Tippe alle drei C♯ im Muster an.', 'E9 D11 e9', 'E 9, D 11 und e 9. Dort bist du zu Hause.', [8, 13]),
      mc('Du willst dasselbe Muster über Am spielen. In welchem Bund beginnt es?', ['Im 3. Bund', 'Im 5. Bund', 'Im 7. Bund'], 1, 'Auf der dicken Saite liegt A im 5. Bund.'),
      find('Das ist dein Muster, blass. Tippe den kleinen C♯m-Griff an.', 'D11 G9 B9', 'Dein offenes Em, neun Bünde höher.', [8, 13], [2, 3, 4], 'D9~ D11~ G9~ G11~ B9~ B12~'),
      mc('Wo endet diese Linie?', ['Dunkel, auf C♯', 'Hell, auf E'], 0, 'Der letzte Ton ist C♯, der Grundton von C♯m.', seq('G9 G11 G9 D11', 0.55))
    ],
    exam: { type: 'timing', bpm: 45, say: 'Beide Takte einmal durch. Ich achte auf Töne und Takt. Am besten mit Kopfhörern.', bars: phrase(['D11:2 G9:2 G11:4 G9:2 D11~:6', 'D9:2 D11:2 G9:2 G11:2 G9~:8']) },
    self: ['Ich finde im Muster den C♯m-Griff.', 'Ich höre, ob eine Linie dunkel oder hell endet.', 'Ich kann das Muster zu einem anderen Mollakkord schieben.'], link: ['#/schule/zieltoene', 'Dazu passt in der Praxis: Punktlandung']
  }
};
