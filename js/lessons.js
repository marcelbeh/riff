// Lehrplan der Gitarre: die beiden Kurse, der Zusatz und die Reihenfolge für die Startseite.
// Inhalte: js/kurs-theorie.js, js/kurs-praxis.js, js/theorie.js (ältere Einheiten zum Verstehen, t-…) und hier unten (Song und ältere Technik).
// Aufbau: learn (Verstehen) → drill (Üben) → quiz (Wissen prüfen) → exam (Spiel prüfen)
// Saiten wie in Tabs: 1 = hohe e-Saite … 6 = tiefe E-Saite. Töne als MIDI-Nummern (E2 = 40).
import { phrase, song } from './phrase.js';
import { THEORIE_LESSONS } from './theorie.js';
import { THEORIE, KURS_THEORIE } from './kurs-theorie.js';
import { PRAXIS, KURS_PRAXIS } from './kurs-praxis.js';

export const OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
// Zwei Kurse, jedes Thema einmal. Dazu Zusatz zum Nachschlagen, freiwillig und ohne Einfluss auf den Fortschritt.
export const KURSE = [THEORIE, PRAXIS];
export const ZUSATZ = [
  { id: 'nach', title: 'Nachschlagen', sub: 'Grundlagen, falls dir etwas fehlt', lessons: ['t-saiten', 't-ton', 't-ueben', 't-zufall'] },
  { id: 'song', title: 'Hilfen zum Song', sub: '„Slow Dancing in a Burning Room“, Kurzfassung mit 35 Takten', lessons: ['s-intro', 's-badd', 's-lead', 's-ganz'] },
  { id: 'spaeter', title: 'Für später', sub: 'Wenn du die Theorie durchhast und mehr willst', lessons: ['t-durlage', 't-septakkorde', 't-tausch', 't-kirchentoene'] }
];
// Reihenfolge für die Startseite: Theorie und Praxis im Wechsel. Die letzten beiden Praxis-Einheiten bauen auf der ganzen Theorie auf
export const WEG = [...THEORIE.lessons.slice(0, 6).flatMap((id, i) => [id, PRAXIS.lessons[i]]), ...THEORIE.lessons.slice(6), ...PRAXIS.lessons.slice(6)];
// Nicht mehr in den Kursen, weil ihr Inhalt dort aufgegangen ist (alte Links und Fortschritt bleiben gültig):
// t-halbtoene, t-wegweiser, t-intervalle, t-durleiter, t-stufen, t-nummern, t-umkehrungen, t-farben, t-formen, t-daempfen, t-muster, t-arpeggio, grundton, box, akkorde, legato

const d = (s, f, t, c, extra = {}) => ({ s, f, t, c, ...extra });
const HOME = [d(6, 9, 'C♯', 'root'), d(4, 11, 'C♯', 'root'), d(1, 9, 'C♯', 'root')];
const BOX = [d(6, 9, 'C♯', 'root'), d(6, 12, 'E'), d(5, 9, 'F♯'), d(5, 11, 'G♯'), d(4, 9, 'B'), d(4, 11, 'C♯', 'root'), d(3, 9, 'E'), d(3, 11, 'F♯'), d(2, 9, 'G♯'), d(2, 12, 'B'), d(1, 9, 'C♯', 'root'), d(1, 12, 'E')];
const CM = [d(6, 9, 'C♯', 'root'), d(4, 11, 'C♯', 'root'), d(3, 9, 'E'), d(2, 9, 'G♯')];
const AA = [d(4, 7, 'A', 'root'), d(3, 6, 'C♯'), d(2, 5, 'E')];
const EE = [d(4, 6, 'G♯'), d(3, 4, 'B'), d(2, 5, 'E', 'root')];
const B = (frets, dots) => ({ frets, dots });
const cm = [49, 61, 64, 68], a = [57, 61, 64], e = [56, 59, 64];
const studio = (from, to, name) => `#/song/sdiabr/ueben?von=${from}&bis=${to}&bpm=50&name=${encodeURIComponent(name)}`;
const mc = (q, options, correct, why, play, board) => ({ q, options, correct, why, play, board });
const find = (q, hits, why, opt = {}) => ({ q, find: hits, why, frets: [5, 14], strings: [1, 2, 3, 4, 5, 6], ...opt });

const SONG_LESSONS = {
  grundton: {
    title: 'Dein Zuhause heißt C♯', goal: 'Du findest den Grundton des Songs an drei Stellen, ohne zu suchen.', power: 'Heimatfinder: Du verläufst dich nie', song: 'Basis für alle Takte', minutes: 10,
    learn: [
      { say: 'Der ganze Song dreht sich um einen Ton: <b>C♯</b>. Landest du dort, klingt es fertig. Hör mal auf den letzten Ton.', play: { seq: [68, 64, 61], gap: [0.6, 0.6, 1.8] }, board: B([8, 13], [d(2, 9, 'G♯'), d(3, 9, 'E'), d(4, 11, 'C♯', 'root')]) },
      { say: 'Endet dieselbe Linie woanders, bleibt sie offen. Als würde jemand mitten im Satz aufhören.', play: { seq: [68, 64, 66], gap: [0.6, 0.6, 1.8] }, board: B([8, 13], [d(2, 9, 'G♯'), d(3, 9, 'E'), d(3, 11, 'F♯')]) },
      { say: 'C♯ wohnt gleich dreimal in deiner Nähe: <b>tiefe E-Saite 9</b>, <b>D-Saite 11</b>, <b>hohe e-Saite 9</b>. Alle liegen unter einer Hand.', play: { seq: [49, 61, 73], gap: 0.9 }, board: B([8, 13], HOME) },
      { say: 'Erkennst du den Zwilling wieder? Von den dicken Saiten aus gilt immer: <b>zwei Saiten weiter, zwei Bünde höher</b>. Hier mit A.', play: { seq: [45, 57], gap: 1.1 }, board: B([4, 10], [d(6, 5, 'A', 'root'), d(4, 7, 'A', 'root')]) },
      { say: 'Für die Übung bleibt deine Hand stehen: <b>Zeigefinger im 9. Bund, Ringfinger im 11.</b> In dieser Lage spielst du fast den ganzen Song.' }
    ],
    drill: { was: 'Die drei C♯ nacheinander, jeder Ton einen Schlag lang.', wie: 'Zeigefinger für die beiden 9. Bünde, Ringfinger für D 11. Schau nur die erste Minute auf die Finger.', warum: 'Wer das Zuhause blind findet, kann sich beim Solo nicht mehr verlaufen.', fehler: 'Die Hand rutscht mit. Lass den Daumen hinten am Hals stehen.', aufgabe: 'Zwei Minuten am Tag: C♯ an allen drei Stellen, Augen zu.', bars: phrase(['E9:4 D11:4 e9:4 D11:4', 'E9:4 D11:4 e9~:8']), tempi: [40, 45, 50] },
    quiz: [
      find('Tippe alle drei C♯ in deiner Lage an.', [[6, 9], [4, 11], [1, 9]], 'E 9, D 11 und e 9.', { frets: [8, 13] }),
      mc('Kommt diese Linie nach Hause?', ['Ja, sie klingt fertig', 'Nein, sie bleibt offen'], 0, 'Sie endet auf C♯.', { seq: [64, 66, 64, 61], gap: [0.5, 0.5, 0.5, 1.6] }),
      find('Tiefe E-Saite, Bund 7 ist ein B. Tippe den Zwilling auf der D-Saite an.', [[4, 9]], 'Zwei Saiten weiter, zwei Bünde höher.', { frets: [6, 11], strings: [4], show: [d(6, 7, 'B', 'root')] }),
      mc('Welcher Finger greift D 11?', ['Zeigefinger', 'Ringfinger', 'Kleiner Finger'], 1, 'Zeigefinger im 9., Ringfinger im 11. Bund.')
    ],
    exam: { type: 'seq', say: 'Spiel die vier Töne der Reihe nach. Es gibt kein Tempo. Höchstens zwei falsche Töne sind erlaubt.', notes: [[49, 'E-Saite 9'], [61, 'D-Saite 11'], [73, 'e-Saite 9'], [61, 'D-Saite 11']] },
    self: ['Ich finde alle drei C♯, ohne Bünde abzuzählen.', 'Jeder Ton klingt klar, nichts schnarrt.', 'Meine Hand bleibt dabei an derselben Stelle.']
  },

  box: {
    title: 'Fünf Töne für fast jedes Lick', goal: 'Du kennst die Töne, aus denen die Licks des Songs gebaut sind.', power: 'Lick-Vorrat: fünf Töne, tausend Ideen', song: 'Takte 6–12 und 20–22', minutes: 12,
    learn: [
      { say: 'Dein Zauberkästchen bekommt Zuwachs. Fast alle Licks des Songs kommen aus <b>fünf Tönen</b>: C♯, E, F♯, G♯ und B. (Fachwort: Moll-Pentatonik, „penta“ heißt fünf.)', play: { seq: [61, 64, 66, 68, 71, 73], gap: 0.5 }, board: B([8, 13], BOX.slice(5)) },
      { say: 'Auf dem Griffbrett ergibt das ein Muster mit <b>zwei Tönen pro Saite</b>. Links immer der Zeigefinger.', play: { seq: [49, 52, 54, 56, 59, 61, 64, 66, 68, 71, 73, 76], gap: 0.32 }, board: B([8, 13], BOX) },
      { say: 'Für den Song brauchst du zuerst nur die <b>drei mittleren Saiten</b>: D, G und B. Sechs Töne, mehr nicht.', play: { seq: [59, 61, 64, 66, 68, 71], gap: 0.5 }, board: B([8, 13], BOX.slice(4, 10)) },
      { say: 'Bund 12 auf der B-Saite greifst du mit dem <b>Ringfinger oder kleinen Finger</b>. Nimm den, der weniger Kraft braucht.' }
    ],
    drill: { was: 'Die sechs mittleren Töne hoch und wieder zurück bis C♯.', wie: 'Im Wechsel ab und auf anschlagen. Zeigefinger im 9., Ringfinger im 11. Bund.', warum: 'Du lernst keine Tonleiter zum Vorführen, sondern den Vorrat für alle Licks danach.', fehler: 'Zu fest drücken. Finde den leichtesten Druck, bei dem der Ton noch klar ist.', aufgabe: 'Fünf Durchgänge täglich, immer mit dem langsamsten Tempo anfangen.', bars: phrase(['D9:2 D11:2 G9:2 G11:2 B9:4 B12:4', 'B9:2 G11:2 G9:2 D9:2 D11~:8']), tempi: [40, 45, 50] },
    quiz: [
      find('Wo liegt das E auf der G-Saite?', [[3, 9]], 'G-Saite, 9. Bund.', { frets: [8, 13], strings: [2, 3, 4] }),
      find('Finde beide B auf D- und B-Saite.', [[4, 9], [2, 12]], 'D 9 und B 12.', { frets: [8, 13], strings: [2, 3, 4] }),
      mc('Welcher Ton gehört nicht zu den fünf?', ['E', 'G♯', 'D'], 2, 'Die fünf sind C♯, E, F♯, G♯ und B.'),
      find('Hör zu und tippe den Ton an.', [[2, 9]], 'Das war G♯, B-Saite 9.', { frets: [8, 13], strings: [2, 3, 4], play: { seq: [61, 68], gap: [0.7, 1.4] } })
    ],
    exam: { type: 'seq', say: 'Die sechs mittleren Töne aufwärts. Nimm dir Zeit, jeder Ton darf klingen.', notes: [[59, 'D 9'], [61, 'D 11'], [64, 'G 9'], [66, 'G 11'], [68, 'B 9'], [71, 'B 12']] },
    self: ['Ich spiele die sechs Töne hoch und runter, ohne auf ein Bild zu schauen.', 'Kein Ton ist abgewürgt.', 'Ich kann auf C♯ anhalten, wenn ich will.']
  },

  akkorde: {
    title: 'Die drei Akkorde deines Songs', goal: 'Du greifst die drei Akkorde, auf denen Intro, Strophe und Solo stehen.', power: 'Songfundament: Die drei Akkorde sitzen', song: 'Takte 6–7', minutes: 12,
    learn: [
      { say: 'Das Intro wiederholt eine kleine Reise über zwei Takte: ein Takt <b>C♯m</b>, dann <b>A</b> und <b>E</b>.', play: { chords: [cm, a, e], gap: [2.2, 1, 1.8] } },
      { say: '<b>C♯m</b>: Zeigefinger flach über B und G im 9. Bund, Ringfinger auf D 11. Den Bass E 9 greifst du vorher einzeln mit dem Zeigefinger.', play: { chords: [cm], gap: 2 }, board: B([8, 13], CM) },
      { say: '<b>A</b>: Zeigefinger B 5, Mittelfinger G 6, Ringfinger D 7. Eine schräge Treppe.', play: { chords: [a], gap: 2 }, board: B([4, 9], AA) },
      { say: '<b>E</b>: Zeigefinger G 4, Mittelfinger B 5, Ringfinger D 6. Die Hand rutscht nur einen Bund nach unten.', play: { chords: [e], gap: 2 }, board: B([3, 8], EE) },
      { say: 'Der Trick beim Wechsel: <b>Alle Finger zusammen</b> aufsetzen, nicht nacheinander. Stell dir den nächsten Griff vor, bevor du loslässt.' }
    ],
    drill: { was: 'Ein Takt C♯m, dann A und E. Jeder Akkord wird nur einmal angeschlagen.', wie: 'Vor dem Anschlag den Griff in Ruhe setzen. Zuerst nur die Wechsel ohne Anschlag üben.', warum: 'A kommt auf die Eins, E schon kurz nach der Zwei. Dieses Vorziehen gibt dem Song seinen schwebenden Gang.', fehler: 'E kommt zu spät. Zähl „eins und zwei UND“, auf dem letzten „und“ liegt E.', aufgabe: 'Zehn langsame Wechsel A → E am Tag, ohne Tempo.', bars: phrase(['E9:4 B9+G9+D11:12', 'B5+G6+D7:6 B5+G4+D6:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Welcher Akkord ist das?', ['C♯m', 'A', 'E'], 1, 'Das war A.', { chords: [a], gap: 2 }),
      mc('Hell oder dunkel: Welcher der drei klingt traurig?', ['C♯m', 'A', 'E'], 0, 'Das „m“ steht für Moll, den dunklen Klang. Sein Stimmungston liegt einen Bund tiefer.', { chords: [cm, a, e], gap: 1.4 }),
      find('Tippe die drei Töne des A-Griffs an.', [[4, 7], [3, 6], [2, 5]], 'D 7, G 6, B 5.', { frets: [3, 9], strings: [2, 3, 4] }),
      mc('Wann kommt E im zweiten Takt?', ['Auf der Drei', 'Auf dem „und“ nach der Zwei', 'Auf der Vier'], 1, 'E wird vorgezogen.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'Spiel zwei Runden C♯m, A, E. Ich prüfe, ob deine Anschläge im Takt liegen. Die Griffe beurteilst du selbst. Kopfhörer sind hier wichtig.', bars: phrase(['E9:4 B9+G9+D11:12', 'B5+G6+D7:6 B5+G4+D6:10', 'E9:4 B9+G9+D11:12', 'B5+G6+D7:6 B5+G4+D6:10']) },
    self: ['In jedem Griff klingt jede Saite, wenn ich sie einzeln zupfe.', 'Der Wechsel A → E klappt fünfmal hintereinander.', 'Ich bleibe bei 45 BPM im Takt.']
  },

  legato: {
    title: 'Zwei Töne, ein Anschlag', goal: 'Du spielst zwei Töne mit einem Anschlag.', power: 'Sparfuchs: zwei Töne, ein Anschlag', song: 'Takte 6, 8, 19 und 21', minutes: 12,
    learn: [
      { say: '<b>Hammer-on</b>: ersten Ton anschlagen, den zweiten mit dem Ringfinger aufklopfen. In der Tab steht H.', play: { seq: [59, 61], gap: [0.45, 1.6] }, board: B([8, 13], [d(4, 9, 'B'), d(4, 11, 'C♯', 'root')]) },
      { say: '<b>Pull-off</b>: der Rückweg. Beide Finger liegen schon. Der Ringfinger zupft beim Loslassen leicht nach unten. In der Tab steht P.', play: { seq: [66, 64], gap: [0.45, 1.6] }, board: B([8, 13], [d(3, 11, 'F♯'), d(3, 9, 'E')]) },
      { say: '<b>Slide</b>: der Finger rutscht mit Druck zum nächsten Bund. Der Ton reißt dabei nicht ab.', play: { seq: [64, 66, 68], gap: [0.35, 0.35, 1.4] }, board: B([8, 14], [d(3, 11, 'F♯'), d(3, 13, 'G♯', 'target')]) },
      { say: 'Wichtig: Der zweite Ton soll <b>genauso laut</b> sein wie der erste. Schnell aufklopfen hilft mehr als fest.' }
    ],
    drill: { was: 'Drei Hammer-ons aufwärts, zwei Pull-offs abwärts.', wie: 'Pro Saite nur ein Anschlag. Der Zeigefinger bleibt die ganze Zeit liegen.', warum: 'Weniger Anschläge machen die Linie weich. Das ist der Grund, warum seine Füller so gesungen klingen.', fehler: 'Der geklopfte Ton ist zu leise. Ziel mit der Fingerkuppe knapp hinter das Bundstäbchen.', aufgabe: 'Pro Saite zehn Hammer-ons und zehn Pull-offs, ganz langsam.', bars: phrase(['A9:1 hA11:3 D9:1 hD11:3 G9:1 hG11:3 G9:4', 'G11:1 pG9:3 D11:1 pD9:3 A11~:8']), tempi: [40, 45, 50] },
    quiz: [
      mc('Wie oft schlägst du bei einem Hammer-on an?', ['Einmal', 'Zweimal'], 0, 'Der zweite Ton kommt aus der Greifhand.'),
      mc('Was muss beim Pull-off vorher schon liegen?', ['Nur der obere Finger', 'Beide Finger'], 1, 'Sonst hat der zweite Ton keinen Platz zum Landen.'),
      mc('Bleibt beim Slide der Druck auf der Saite?', ['Ja', 'Nein'], 0, 'Ohne Druck reißt der Ton ab.'),
      find('Hammer-on von A 9. Tippe den Zielton auf derselben Saite an.', [[5, 11]], 'A 11, so wie in Takt 6.', { frets: [8, 13], strings: [3, 4, 5], show: [d(5, 9, 'F♯', 'root')] })
    ],
    exam: { type: 'timing', bpm: 40, say: 'Spiel die Übung einmal durch. Ich achte auf Töne und Takt. Am besten mit Kopfhörern.', bars: phrase(['A9:1 hA11:3 D9:1 hD11:3 G9:1 hG11:3 G9:4', 'G11:1 pG9:3 D11:1 pD9:3 A11~:8']) },
    self: ['Geklopfte und angeschlagene Töne sind fast gleich laut.', 'Ich schlage pro Saite nur einmal an.', 'Bei 40 BPM bleibe ich im Takt.']
  },

  's-intro': {
    title: 'Das Intro am Stück', goal: 'Takte 1 bis 13 ohne Stehenbleiben, ruhig und lückenlos.', power: 'Türöffner: Das Intro erkennt jeder sofort', song: 'Takte 1–13', minutes: 20,
    learn: [
      { say: 'Das Intro besteht aus <b>zwei Takten, die sich immer wiederholen</b>: C♯m, dann A und E. Nur die Füller dazwischen ändern sich.' },
      { say: 'Teile es in drei Stücke: <b>Takte 1–5</b>, <b>6–9</b> und <b>10–13</b>. Jedes Stück endet auf E.' },
      { say: 'Übe besonders die <b>Nahtstellen</b>: letzter Ton des einen, erster Ton des nächsten Stücks. Dort entstehen die meisten Pausen.' },
      { say: 'Wenn ein Fehler passiert: <b>weiterspielen</b>. Einen falschen Ton vergisst man, eine Pause hört jeder.' }
    ],
    drill: { was: 'Das Mittelstück, Takte 6 bis 9.', wie: 'Takt 6 und 7 einzeln, dann verbinden. Danach 8 und 9.', warum: 'Hier steckt alles drin, was du im Rhythmus-Teil gelernt hast: Bass, Akkord, Hammer-on, Doppelgriffe.', fehler: 'Im Füller schneller werden. Der Klick ist dein Freund.', aufgabe: 'Jeden Tag ein anderes Stück des Intros zuerst üben, nicht immer vorne anfangen.', get bars() { return song(6, 9); }, tempi: [40, 45, 50] },
    quiz: [
      mc('Wie viele Takte hat das Muster, das sich wiederholt?', ['Zwei', 'Vier', 'Dreizehn'], 0, 'C♯m, dann A und E.'),
      mc('Wo entstehen die meisten Pausen?', ['Mitten im Füller', 'An den Nahtstellen'], 1, 'Darum übst du sie extra.'),
      mc('Du verspielst dich. Was tust du?', ['Von vorn beginnen', 'Im Takt weiterspielen'], 1, 'Der Takt geht vor.'),
      mc('Welcher Akkord ist das?', ['C♯m', 'A', 'E'], 2, 'Das war E, hier endet jedes Stück.', { chords: [e], gap: 2 })
    ],
    exam: { type: 'self', say: 'Öffne das Practice Studio und spiel Takte 1 bis 13 bei 50 BPM zum Track. Drei Anläufe hast du. Danach prüfst du dich ehrlich selbst.', href: studio(1, 13, 'Intro') },
    self: ['Ein Durchgang ohne Stehenbleiben.', 'Die Chucks auf der Zwei sind trocken und pünktlich.', 'An den Nahtstellen höre ich keine Pause.']
  },

  's-badd': {
    title: 'Der schwebende Teil', goal: 'Das Flackern zwischen zwei Tönen läuft gleichmäßig durch.', power: 'Schwebekünstler: Dein Handgelenk bleibt locker', song: 'Takte 14–19', minutes: 15,
    learn: [
      { say: 'Hier heißt der Akkord <b>Badd11</b>. Klingt kompliziert, ist aber ein Griff mit offener e-Saite.', play: { chords: [[59, 63, 66, 64]], gap: 2.2 }, board: B([6, 11], [d(4, 9, 'B', 'root'), d(3, 8, 'D♯'), d(2, 7, 'F♯'), d(2, 9, 'G♯', 'target')]) },
      { say: 'Zeigefinger B 7, Mittelfinger G 8, Ringfinger D 9. Der <b>kleine Finger</b> tippt auf B 9, immer an und aus. Das ist das Flackern.', play: { chords: [[59, 63, 66, 64], [59, 63, 68, 64], [59, 63, 66, 64], [59, 63, 68, 64]], gap: 0.45 } },
      { say: 'Die Anschlagshand macht <b>gleichmäßig ab und auf</b>, sechzehn Mal im Takt. Ganz locker aus dem Handgelenk, leise.' },
      { say: 'Im nächsten Takt lässt du <b>B- und e-Saite leer</b> klingen und greifst nur G 9 mit D 11, dann G 6 mit D 7.', play: { chords: [[61, 64, 59, 64], [57, 61, 59, 64]], gap: [1, 2] }, board: B([5, 12], [d(4, 11, 'C♯', 'root'), d(3, 9, 'E'), d(4, 7, 'A', 'target'), d(3, 6, 'C♯', 'target')]) }
    ],
    drill: { was: 'Takte 14 und 15: ein Takt Flackern, ein Takt C♯m7 und A.', wie: 'Erst nur die Anschlagshand auf dem stehenden Griff. Dann den kleinen Finger dazu.', warum: 'Der Griff bleibt fast gleich, nur ein Ton bewegt sich. So entsteht das Schweben.', fehler: 'Der Unterarm verkrampft. Dann sofort Pause, ausschütteln, 5 BPM langsamer.', aufgabe: 'Zwei Minuten Flackern am Tag, so leise wie möglich.', get bars() { return song(14, 15); }, tempi: [35, 40, 45, 50] },
    quiz: [
      mc('Welcher Finger macht das Flackern?', ['Zeigefinger', 'Kleiner Finger'], 1, 'Er tippt auf B 9.'),
      find('Tippe den Ton an, der an- und ausgeht.', [[2, 9]], 'B-Saite, 9. Bund.', { frets: [6, 11], strings: [2, 3, 4], show: [d(4, 9, 'B', 'root'), d(3, 8, 'D♯'), d(2, 7, 'F♯')] }),
      mc('Der Unterarm wird hart. Was nun?', ['Durchhalten', 'Pause und langsamer weiter'], 1, 'Locker bleibt nur, wer rechtzeitig aufhört.'),
      mc('Welche Saiten klingen in Takt 15 leer?', ['E und A', 'B und e'], 1, 'Sie geben den offenen Klang.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'Takte 14 und 15 bei 45 BPM. Ich prüfe, ob deine Anschläge gleichmäßig sind. Kopfhörer sind hier wichtig.', get bars() { return song(14, 15); } },
    self: ['Die Anschläge sind gleichmäßig laut und gleich lang.', 'Der Wechsel zu C♯m7 kommt pünktlich auf die Eins.', 'Mein Arm bleibt nach vier Durchgängen locker.']
  },

  's-lead': {
    title: 'Der Lead-Teil', goal: 'Du spielst die vier Takte, die alle kennen, mit Gefühl statt mit Hektik.', power: 'Gänsehaut-Garant: Du spielst den berühmtesten Teil', song: 'Takte 20–23', minutes: 20,
    learn: [
      { say: 'Der Teil beginnt mit <b>einem einzigen langen Ton</b>: B 14, gezogen und langsam wieder heruntergelassen.', play: { bends: [[73, 2]] }, board: B([8, 15], [d(2, 14, 'C♯', 'root', { bend: '1' }), d(2, 12, 'B'), d(2, 9, 'G♯')]) },
      { say: 'Danach geht es <b>zurück in deine Lage</b> ab dem 9. Bund. Das Bending auf G 11 kennst du schon.', play: { bends: [[66, 2]] }, board: B([8, 14], [d(3, 11, 'F♯', 'root', { bend: '1' }), d(3, 13, 'G♯', 'target')]) },
      { say: 'Neu ist das <b>Viertelton-Bending</b> (¼) auf e 12: nur ein Hauch, bis der Ton leicht schief und bluesig klingt.', play: { bends: [[76, 0.5]] }, board: B([8, 14], [d(1, 12, 'E', 'root', { bend: '¼' })]) },
      { say: 'Takt 22 ist die schnellste Stelle. Lern sie zuletzt und <b>erst ohne Bendings</b>.' }
    ],
    drill: { was: 'Die erste Hälfte, Takte 20 und 21.', wie: 'Das erste Bending hochziehen, warten, dann ganz langsam herunterlassen. Zähl dabei mit.', warum: 'Alles Laute wirkt nur, weil davor Ruhe war. Gönn dem ersten Ton seine volle Länge.', fehler: 'Zu früh weiterspielen. Der erste Ton dauert zwei Schläge.', aufgabe: 'Takt 22 ohne Bendings bei 35 BPM, fünfmal am Tag.', get bars() { return song(20, 21); }, tempi: [35, 40, 45, 50] },
    quiz: [
      mc('Wie lange dauert der erste Ton?', ['Einen halben Schlag', 'Zwei Schläge'], 1, 'Nimm dir die Zeit.'),
      find('Tippe den Startton des Lead-Teils an.', [[2, 14]], 'B-Saite, 14. Bund.', { frets: [8, 15], strings: [1, 2, 3] }),
      mc('Was bedeutet ¼ über einem Ton?', ['Ganz wenig ziehen', 'Einen Ganzton ziehen'], 0, 'Nur ein Hauch.', { bends: [[76, 0.5]] }),
      mc('Welche Stelle lernst du zuletzt?', ['Takt 20', 'Takt 22'], 1, 'Die schnellste Stelle kommt am Ende dran.')
    ],
    exam: { type: 'self', say: 'Spiel Takte 20 bis 23 bei 50 BPM zum Track im Practice Studio. Nimm dich dabei auf und hör es einmal an. Dann prüfst du dich ehrlich selbst.', href: studio(20, 23, 'Lead-Teil') },
    self: ['Das erste Bending kommt oben an und geht langsam zurück.', 'Takt 22 bleibt im Tempo, auch wenn kleine Fehler drin sind.', 'Auf der Aufnahme höre ich mindestens einen Ton mit Vibrato.']
  },

  's-ganz': {
    title: 'Das große Finale', goal: 'Alle 35 Takte der Kurzfassung am Stück. Dafür war alles davor.', power: 'Bühnenreif: ein ganzer Song am Stück', song: 'Takte 1–35', minutes: 25,
    learn: [
      { say: 'Du kennst jetzt jeden Teil. Es fehlt nur noch der <b>große Bogen</b>: leise beginnen, zum Lead-Teil wachsen, am Ende loslassen.' },
      { say: 'Markier dir die Übergänge: <b>13 → 14</b>, <b>19 → 20</b> und <b>23 → 24</b>. Übe nur diese drei, jeweils einen Takt davor und danach.' },
      { say: 'Tempo: <b>50 BPM reicht</b>. Das Original hat 67. Geh erst schneller, wenn 50 sich langweilig anfühlt.' },
      { say: 'Und wenn etwas schiefgeht: lächeln, <b>weiterspielen</b>. Auf der Bühne merkt es fast niemand.' }
    ],
    drill: { was: 'Der schwierigste Übergang: Takte 19 und 20, vom Rhythmus in den Lead-Teil.', wie: 'Auf E stehen bleiben, die Pause nutzen und die Hand schon zum 9. Bund schicken.', warum: 'Die Pause ist geschrieben, damit du Zeit hast. Benutze sie.', fehler: 'In der Pause aufs Griffbrett starren und den Takt verlieren. Weiterzählen.', aufgabe: 'Einmal pro Woche den ganzen Song aufnehmen und mit der letzten Aufnahme vergleichen.', get bars() { return song(19, 20); }, tempi: [40, 45, 50] },
    quiz: [
      mc('Wie beginnt der Song?', ['Laut und voll', 'Leise und ruhig'], 1, 'Dann hast du Platz zum Wachsen.'),
      mc('Wann gehst du über 50 BPM?', ['Morgen', 'Wenn 50 sich leicht anfühlt'], 1, 'Tempo kommt von selbst.'),
      mc('Wo ist der lauteste Moment?', ['Im Intro', 'Im Lead-Teil'], 1, 'Darauf läuft alles zu.'),
      mc('Ein Fehler passiert. Was zählt?', ['Der Takt läuft weiter', 'Der Ton wird wiederholt'], 0, 'Immer der Takt.')
    ],
    exam: { type: 'self', say: 'Das große Finale: alle 35 Takte bei 50 BPM zum Track. Nimm dich auf, hör es dir in Ruhe an und prüf dich dann selbst.', href: studio(1, 35, 'Ganzer Song') },
    self: ['Einmal von Takt 1 bis 35, ohne stehen zu bleiben.', 'Das Intro ist hörbar leiser als der Lead-Teil.', 'Ich habe an mindestens einer Stelle Gänsehaut gehabt.'], link: ['#/abschnitte', 'Weiter geht es mit dem kompletten Song, 132 Takte']
  }
};

export const LESSONS = { ...THEORIE_LESSONS, ...SONG_LESSONS, ...KURS_THEORIE, ...KURS_PRAXIS };
