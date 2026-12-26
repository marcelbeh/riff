// Lehrplan der Gitarrenschule: Reihenfolge aller Einheiten, dazu die Einheiten zu Technik, Rhythmus und Song.
// Die Einheiten zum Verstehen (Kennung t-…) liegen in js/theorie.js. power = „Superkraft“ nach bestandener Einheit.
// Aufbau: learn (Verstehen) → drill (Üben) → quiz (Wissen prüfen) → exam (Spiel prüfen)
// Saiten wie in Tabs: 1 = hohe e-Saite … 6 = tiefe E-Saite. Töne als MIDI-Nummern (E2 = 40).
import { phrase, song } from './phrase.js';
import { THEORIE_LESSONS } from './theorie.js';
import { KOMPAKT_LESSONS } from './kompakt.js';

export const OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
// Ein Weg vom ersten Ton bis zum ganzen Song. skills = passende Spiele im Hals-Trainer, bonus = freiwillig.
export const STAGES = [
  { id: 'los', title: 'Loslegen', sub: 'Gitarre nehmen, ausprobieren, staunen', lessons: ['t-saiten', 't-formen', 't-zufall', 't-ton', 't-ueben'] },
  { id: 'hals', title: 'Das Griffbrett knacken', sub: 'Der Code dahinter ist kleiner, als du denkst', skills: ['toene', 'tonleitern'], lessons: ['t-halbtoene', 't-wegweiser', 'grundton', 'box', 't-durleiter', 't-durlage'] },
  { id: 'akk', title: 'Akkorde mit Gefühl', sub: 'Hell, dunkel, spannend: Du stellst die Stimmung ein', skills: ['abstaende', 'dreiklaenge'], lessons: ['t-intervalle', 't-farben', 't-stufen', 't-nummern', 'akkorde', 't-umkehrungen'] },
  { id: 'rhy', title: 'Rhythmus und Ruhe', sub: 'Saubere Töne, trockener Schlag, kleine Füller', lessons: ['lueckenlos', 't-daempfen', 'chuck', 'fuellen'] },
  { id: 'aus', title: 'Töne, die singen', sub: 'Drei Handgriffe, die dein Spiel lebendig machen', lessons: ['legato', 'bending', 'vibrato'] },
  { id: 'solo', title: 'Dein eigenes Solo', sub: 'Aus Tönen werden Geschichten', skills: ['arpeggios'], lessons: ['pausen', 't-muster', 'zieltoene', 't-arpeggio', 'lick'] },
  { id: 'song', title: 'Der Song', sub: '„Slow Dancing in a Burning Room“ in der Kurzfassung, 35 Takte', lessons: ['s-intro', 's-badd', 's-lead', 's-ganz'] },
  { id: 'bonus', title: 'Bonus für Neugierige', sub: 'Freiwillig. Spring hinein, wenn du Lust hast', bonus: true, lessons: ['t-septakkorde', 't-tausch', 't-kirchentoene'] }
];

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

  lueckenlos: {
    title: 'Töne ohne Loch', goal: 'Zwischen deinen Tönen entstehen keine Pausen mehr.', power: 'Klebstoff-Finger: Deine Töne halten zusammen', song: 'Takte 1–13', minutes: 12,
    learn: [
      { say: 'Hör den Unterschied. Beide Male dieselben Töne, einmal mit Löchern, einmal verbunden.', play: { seq: [64, 66, 68, 66], gap: 0.7, dry: 1, then: { seq: [64, 66, 68, 66], gap: 0.7 } } },
      { say: 'Das Loch entsteht, weil der Finger <b>zu früh loslässt</b>. Der neue Finger ist noch unterwegs, der alte schon weg.' },
      { say: 'Die Regel: <b>Erst wenn der neue Ton klingt, darf der alte Finger gehen.</b> Auf derselben Saite bleibt der Zeigefinger einfach liegen.', play: { seq: [64, 66, 64, 66], gap: 0.7 }, board: B([8, 13], [d(3, 9, 'E'), d(3, 11, 'F♯')]) },
      { say: 'Langsam hört man Löcher besonders gut. Darum ist <b>langsam hier schwerer als schnell</b>, und genau darum übst du so.' }
    ],
    drill: { was: 'Vier Töne, die sich wie eine Stimme anhören.', wie: 'Zeigefinger auf G 9 liegen lassen, während der Ringfinger G 11 greift. Beim Saitenwechsel den alten Ton bis zum letzten Moment halten.', warum: 'Der Song ist langsam. Jede Lücke fällt auf, jeder verbundene Ton klingt sofort nach Profi.', fehler: 'Die Finger fliegen weit hoch. Einen Zentimeter über der Saite ist genug.', aufgabe: 'Nimm dich einmal mit dem Handy auf und achte nur auf die Löcher.', bars: phrase(['G9:4 G11:4 B9:4 G11:4', 'G9:4 D11:4 G9~:8']), tempi: [40, 45, 50] },
    quiz: [
      mc('Wo sind Löcher zwischen den Tönen?', ['Hier sind Löcher', 'Hier ist alles verbunden'], 0, 'Jeder Ton reißt ab, bevor der nächste kommt.', { seq: [61, 64, 66, 64], gap: 0.7, dry: 1 }),
      mc('Und hier?', ['Hier sind Löcher', 'Hier ist alles verbunden'], 1, 'Ein Ton reicht dem nächsten die Hand.', { seq: [61, 64, 66, 64], gap: 0.7 }),
      mc('Wann darf der alte Finger loslassen?', ['Kurz bevor der neue Ton kommt', 'Wenn der neue Ton klingt'], 1, 'Sonst entsteht die Lücke.'),
      mc('Was hilft am meisten gegen Löcher?', ['Schneller spielen', 'Finger nah an der Saite lassen', 'Fester drücken'], 1, 'Kurze Wege, weniger Hektik.')
    ],
    exam: { type: 'timing', legato: true, bpm: 45, say: 'Spiel die Übung einmal durch. Ich achte auf die Töne, den Takt und darauf, dass es durchklingt. Am besten mit Kopfhörern, dann stört der Klick nicht.', bars: phrase(['G9:4 G11:4 B9:4 G11:4', 'G9:4 D11:4 G9~:8']) },
    self: ['Auf einer Aufnahme höre ich keine Löcher zwischen den Tönen.', 'Ich bleibe bei 45 BPM im Takt.', 'Der letzte Ton klingt bis zum Schluss.']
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

  chuck: {
    title: 'Tschak! Du bist das Schlagzeug', goal: 'Du spielst das trockene „Tschak“, das den Song trägt.', power: 'Ein-Mann-Band: Gitarre und Schlagzeug zugleich', song: 'Takte 2, 4 und 7', minutes: 12,
    learn: [
      { say: 'Zähl gleichmäßig <b>eins – zwei – drei – vier</b>. In diesem Song sitzt auf der <b>Zwei</b> und der <b>Vier</b> ein kurzer, stummer Schlag: der Chuck.' },
      { say: 'Dämpfen kannst du schon, jetzt wird ein Rhythmus daraus: Die Greifhand <b>liegt locker auf den Saiten</b>, ohne sie herunterzudrücken. Anschlagen ergibt „Tschak“ statt Ton.' },
      { say: 'In der Tab steht dafür ein <b>×</b>. Die Anschlagshand bewegt sich genauso wie beim Akkord, nur die Greifhand lässt nach.' },
      { say: 'Der Chuck ersetzt das Schlagzeug. Darum muss er <b>pünktlich</b> sein, nicht laut.' }
    ],
    drill: { was: 'Bass, Tschak, Akkord, Tschak. Im zweiten Takt dieselbe Idee mit A und E.', wie: 'Nach dem Akkord die Finger nur entspannen, nicht abheben. Das Handgelenk der Anschlagshand schwingt durch.', warum: 'Mit dem Chuck klingt eine einzelne Gitarre wie Gitarre und Schlagzeug zusammen.', fehler: 'Beim Tschak klingelt ein Oberton. Leg zwei Finger flach auf, dann ist Ruhe.', aufgabe: 'Eine Minute nur Chucks auf 2 und 4 zum laufenden Klick.', bars: phrase(['E9:4 BX+GX+DX:4 B9+G9+D11:4 BX+GX+DX:4', 'B5+G6+D7:4 BX+GX+DX:2 B5+G4+D6:6 BX+GX+DX:4']), tempi: [40, 45, 50] },
    quiz: [
      mc('Auf welchen Zählzeiten sitzt der Chuck?', ['Eins und Drei', 'Zwei und Vier'], 1, 'Genau da, wo beim Schlagzeug die kleine Trommel liegt.'),
      mc('Was macht die Greifhand beim Chuck?', ['Saiten loslassen', 'Saiten nur berühren', 'Fest zudrücken'], 1, 'Berühren dämpft, Loslassen lässt die leeren Saiten klingen.'),
      mc('Was bedeutet × in der Tab?', ['Pause', 'Gedämpfter Anschlag', 'Lauter Anschlag'], 1, 'Du schlägst an, aber es kommt kein Ton.'),
      mc('Ein Chuck soll vor allem …', ['laut sein', 'pünktlich sein'], 1, 'Er ist deine kleine Trommel.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'Zwei Runden mit Chuck. Ich prüfe, ob die Anschläge im Takt liegen. Bitte mit Kopfhörern.', bars: phrase(['E9:4 BX+GX+DX:4 B9+G9+D11:4 BX+GX+DX:4', 'B5+G6+D7:4 BX+GX+DX:2 B5+G4+D6:6 BX+GX+DX:4', 'E9:4 BX+GX+DX:4 B9+G9+D11:4 BX+GX+DX:4', 'B5+G6+D7:4 BX+GX+DX:2 B5+G4+D6:6 BX+GX+DX:4']) },
    self: ['Meine Chucks sind trocken, ohne Ton.', 'Sie liegen genau auf 2 und 4.', 'Der Akkord danach klingt sofort wieder voll.']
  },

  fuellen: {
    title: 'Was zwischen den Akkorden passiert', goal: 'Du verbindest die Akkorde mit den Doppelgriffen aus dem Intro.', power: 'Lückenfüller: Zwischen deinen Akkorden passiert etwas', song: 'Takte 4–5', minutes: 15,
    learn: [
      { say: 'Mayer spielt selten nur Akkorde. In die Lücken setzt er <b>zwei Töne auf einmal</b>, die sich bewegen.', play: { chords: [[64, 61], [63, 59], [61, 56], [59, 54]], gap: [0.6, 0.6, 0.6, 1.2] } },
      { say: 'Die ersten zwei Griffe: <b>G 9 mit D 11</b>, dann <b>G 8 mit D 9</b>. Zeigefinger oben, Ringfinger unten, dann mit der Hand ein Stück nach links.', play: { chords: [[64, 61], [63, 59]], gap: 1 }, board: B([7, 12], [d(3, 9, 'E'), d(4, 11, 'C♯', 'root'), d(3, 8, 'D♯', 'target'), d(4, 9, 'B', 'target')]) },
      { say: 'Danach dasselbe eine Saite tiefer: <b>D 11 mit A 11</b>, dann <b>D 9 mit A 9</b>. Beides mit einem flachen Finger.', play: { chords: [[61, 56], [59, 54]], gap: 1 }, board: B([7, 12], [d(4, 11, 'C♯', 'root'), d(5, 11, 'G♯'), d(4, 9, 'B', 'target'), d(5, 9, 'F♯', 'target')]) },
      { say: 'Der Schluss führt hinunter zum <b>E-Griff im 4. Bund</b>. Die kleine Zahl vor der großen heißt: kurz antippen und den Ringfinger aufklopfen.' }
    ],
    drill: { was: 'Takte 4 und 5 aus dem Song: Bass, Chuck, vier Doppelgriffe, Landung auf E.', wie: 'Teile es: erst nur die vier Doppelgriffe, dann Bass und Chuck davor, zuletzt die Landung.', warum: 'Die Doppelgriffe laufen abwärts und ziehen das Ohr zum nächsten Akkord.', fehler: 'Der Weg vom 9. in den 4. Bund kommt zu spät. Schau schon auf den 4. Bund, während D 9 noch klingt.', aufgabe: 'Den Sprung 9. → 4. Bund zehnmal ohne Tempo.', get bars() { return song(4, 5); }, tempi: [35, 40, 45] },
    quiz: [
      mc('In welche Richtung laufen die Doppelgriffe?', ['Aufwärts', 'Abwärts'], 1, 'Sie führen hinunter zum nächsten Akkord.', { chords: [[64, 61], [63, 59], [61, 56], [59, 54]], gap: [0.6, 0.6, 0.6, 1.2] }),
      find('Tippe den zweiten Doppelgriff an: ein Stück links von G 9 und D 11.', [[3, 8], [4, 9]], 'G 8 und D 9.', { frets: [7, 12], strings: [3, 4, 5] }),
      mc('Wohin schaust du kurz vor dem Sprung?', ['Auf den 9. Bund', 'Schon auf den 4. Bund'], 1, 'Die Augen sind schneller als die Hand.'),
      mc('Was heißt die kleine Zahl vor der großen?', ['Kurz antippen, dann aufklopfen', 'Diesen Ton weglassen'], 0, 'Ein Vorschlag mit Hammer-on.')
    ],
    exam: { type: 'self', say: 'Spiel Takt 4 und 5 bei 40 BPM dreimal hintereinander zum Studio-Track. Danach prüfst du dich ehrlich selbst. Mehrere Töne gleichzeitig kann das Mikrofon nicht sicher beurteilen.', href: studio(4, 5, 'Takte 4–5') },
    self: ['Alle vier Doppelgriffe klingen mit beiden Tönen.', 'Der Sprung zum 4. Bund kommt ohne Pause.', 'Drei Durchgänge hintereinander ohne Stehenbleiben.']
  },

  bending: {
    title: 'Ziehen mit Ziel', goal: 'Dein Bending kommt genau an und nicht nur auf halbem Weg.', power: 'Punktzieher: Dein Bending kommt an', song: 'Takte 20–22 und fast jedes Lick', minutes: 12,
    learn: [
      { say: 'Zweimal dasselbe Bending. Das erste kommt an, das zweite bleibt zu tief.', play: { bends: [[66, 2], [66, 1.4]] }, board: B([8, 14], [d(3, 11, 'F♯', 'root', { bend: '1' }), d(3, 13, 'G♯', 'target')]) },
      { say: 'Der Zielton liegt <b>zwei Bünde höher</b>. Für G 11 ist das G 13. Spiel ihn zuerst ganz normal, dann weiß dein Ohr, wohin.', play: { seq: [68], gap: 1.4, then: { bends: [[66, 2]] } }, board: B([8, 14], [d(3, 11, 'F♯', 'root', { bend: '1' }), d(3, 13, 'G♯', 'target')]) },
      { say: 'Nie mit einem Finger allein: <b>Ringfinger auf dem Ton, Mittel- und Zeigefinger dahinter</b>. Alle drei schieben.' },
      { say: 'Die Bewegung kommt aus dem <b>Handgelenk</b>, wie beim Drehen eines Türknaufs. Der Daumen hält oben am Hals dagegen.' },
      { say: 'Oben angekommen: <b>stehen bleiben</b>. Wer sofort loslässt, klingt unsicher.' }
    ],
    drill: { was: 'Zielton G 13 spielen, Pause, dann G 11 auf dieselbe Höhe ziehen.', wie: 'Drei Finger schieben die Saite nach oben zu den tiefen Saiten. Langsam ziehen und hinhören.', warum: 'G♯ gehört zu C♯m und zu E. Darum passt dieses eine Bending fast überall im Song.', fehler: 'Es kommt nur halb hoch. Fast immer fehlen die zwei Helfer-Finger.', aufgabe: 'Zehn Bendings am Tag, jedes Mal vorher den Zielton spielen. Hör auf, wenn die Fingerkuppen brennen.', bars: phrase(['G13:6 -:2 G11b:8', 'G13:6 -:2 G11b:8']), tempi: [40, 45, 50] },
    quiz: [
      mc('Kommt dieses Bending an?', ['Ja', 'Nein, zu tief'], 1, 'Es fehlt mehr als ein Viertelton.', { seq: [68], gap: 1.2, then: { bends: [[66, 1.45]] } }),
      mc('Und dieses?', ['Ja', 'Nein, zu tief'], 0, 'Genau auf dem Zielton.', { seq: [68], gap: 1.2, then: { bends: [[66, 2]] } }),
      find('Du ziehst B 12 um einen Ganzton. Tippe den Zielton an.', [[2, 14]], 'B 14, das ist C♯.', { frets: [8, 15], strings: [1, 2, 3], show: [d(2, 12, 'B', 'root', { bend: '1' })] }),
      mc('Wie viele Finger schieben?', ['Einer', 'Drei'], 1, 'Ringfinger plus zwei Helfer.')
    ],
    exam: { type: 'bend', start: 66, steps: 2, say: 'G-Saite, 11. Bund: Ton kurz normal anspielen, dann einen Ganzton ziehen und halten. Fünf Versuche, drei müssen sitzen. Vorher stimmen.' },
    self: ['Ziehen und gegriffener Zielton klingen gleich hoch.', 'Ich halte den Ton oben mindestens eine halbe Sekunde.', 'Drei von fünf Versuchen sitzen.']
  },

  vibrato: {
    title: 'Den Ton atmen lassen', goal: 'Lange Töne leben bei dir, statt einfach stehen zu bleiben.', power: 'Tonatmer: Lange Töne leben bei dir', song: 'Alle langen Töne im Lead-Teil', minutes: 10,
    learn: [
      { say: 'Ein gerader Ton und einer mit Vibrato. Welcher klingt nach einem Menschen?', play: { seq: [61], gap: 2, then: { vib: [61, 0.45, 4.5] } }, board: B([8, 13], [d(4, 11, 'C♯', 'root')]) },
      { say: 'Vibrato ist eine Reihe <b>winziger, gleich großer Bendings</b>: hoch, zurück, hoch, zurück. Immer wieder ganz zum Ausgangston.' },
      { say: 'Warte einen Moment, bevor du anfängst. <b>Erst der Ton, dann die Welle.</b> Das klingt ruhig und sicher.', play: { vib: [64, 0.45, 4.5] }, board: B([8, 13], [d(3, 9, 'E')]) },
      { say: 'Gleichmäßig ist wichtiger als schnell. Vier ruhige Wellen schlagen zehn nervöse.', play: { vib: [61, 0.9, 8], then: { vib: [61, 0.4, 4.2] } } }
    ],
    drill: { was: 'Zwei lange Töne: C♯ auf D 11, danach E auf G 9.', wie: 'Ringfinger auf D 11, die anderen dahinter. Das Handgelenk dreht in kleinen Bewegungen.', warum: 'Der Song ist so langsam, dass jeder lange Ton im Rampenlicht steht.', fehler: 'Es zittert statt zu schwingen. Halbier das Tempo der Bewegung.', aufgabe: 'Zum Klick üben: zwei Wellen pro Schlag, eine Minute lang.', bars: phrase(['D11~:16', 'G9~:16']), tempi: [40, 45, 50] },
    quiz: [
      mc('Welches Vibrato klingt ruhiger?', ['Das erste', 'Das zweite'], 1, 'Das zweite schwingt langsam und gleichmäßig.', { vib: [61, 1.1, 8.5], then: { vib: [61, 0.4, 4.2] } }),
      mc('Wann beginnt das Vibrato?', ['Sofort mit dem Anschlag', 'Einen Moment später'], 1, 'Erst der Ton, dann die Welle.'),
      mc('Wohin geht der Ton nach jeder Welle zurück?', ['Zum Ausgangston', 'Irgendwo dazwischen'], 0, 'Sonst klingt es verstimmt.'),
      mc('Was zählt am meisten?', ['Schnelligkeit', 'Gleichmäßigkeit'], 1, 'Ruhige, gleiche Wellen.')
    ],
    exam: { type: 'vibrato', start: 61, say: 'D-Saite, 11. Bund: Ton anschlagen, kurz warten, dann gleichmäßig wellen lassen, drei Sekunden lang. Vier Versuche, zwei müssen sitzen.' },
    self: ['Ich höre mindestens vier gleich lange Wellen.', 'Der Ton kehrt jedes Mal zum Ausgang zurück.', 'Der Ton stirbt nicht vorher ab.']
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

  pausen: {
    title: 'Frage, Antwort, Stille', goal: 'Du spielst Sätze statt Tonleitern.', power: 'Geschichtenerzähler: Du spielst Sätze', song: 'Alles zwischen den Gesangszeilen', minutes: 12,
    learn: [
      { say: 'Gute Licks sind gebaut wie ein Gespräch. Erst eine <b>Frage</b>, die offen endet …', play: { seq: [61, 64, 66, 64], gap: [0.45, 0.45, 0.9, 1.4] } },
      { say: '… dann eine <b>Antwort</b>, die zur Ruhe kommt.', play: { seq: [61, 64, 66, 64], gap: [0.45, 0.45, 0.9, 1.8], then: { seq: [64, 61, 59], gap: [0.45, 0.45, 2] } } },
      { say: 'Die <b>Pause dazwischen</b> ist der wichtigste Teil. Sie gibt dem Zuhörer Zeit, und dir auch.' },
      { say: 'Übung ohne Gitarre: Sing oder summ eine kurze Zeile, atme, antworte dir selbst. <b>Was du singen kannst, kannst du auch spielen.</b>' }
    ],
    drill: { was: 'Vier Töne Frage, drei Töne Antwort, beide Takte beginnen mit einer Pause.', wie: 'Zähl die Pause laut mit und atme dabei ein. Erst danach spielen.', warum: 'Im Song antwortet die Gitarre dem Gesang. Ohne Pausen gäbe es nichts zu beantworten.', fehler: 'Zu früh einsteigen. Wenn es sich zu lang anfühlt, ist es meistens genau richtig.', aufgabe: 'Erfinde eine eigene Antwort mit drei Tönen aus deiner Lage.', bars: phrase(['-:4 D11:2 G9:2 G11:4 G9~:4', '-:2 G9:2 D11:2 D9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Frage oder Antwort?', ['Frage, es bleibt offen', 'Antwort, es ist fertig'], 1, 'Sie endet auf C♯, dem Zuhause.', { seq: [66, 64, 61], gap: [0.5, 0.5, 1.8] }),
      mc('Und das?', ['Frage, es bleibt offen', 'Antwort, es ist fertig'], 0, 'Sie endet auf F♯ und wartet.', { seq: [61, 64, 66], gap: [0.5, 0.5, 1.8] }),
      mc('Was machst du in der Pause?', ['Nichts, einfach warten', 'Innerlich weiterzählen und atmen'], 1, 'So kommst du pünktlich zurück.'),
      mc('Mehr Töne machen ein Lick …', ['immer besser', 'nicht unbedingt besser'], 1, 'Mayers stärkste Stellen haben oft nur drei oder vier Töne.')
    ],
    exam: { type: 'timing', bpm: 45, say: 'Frage und Antwort einmal durch. Achte auf den pünktlichen Einstieg nach der Pause. Am besten mit Kopfhörern.', bars: phrase(['-:4 D11:2 G9:2 G11:4 G9~:4', '-:2 G9:2 D11:2 D9~:10']) },
    self: ['Ich steige nach der Pause genau auf der Zwei ein.', 'Die Pause ist wirklich still, nichts klingt nach.', 'Frage und Antwort klingen wie zwei verschiedene Sätze.']
  },

  zieltoene: {
    title: 'Punktlandung', goal: 'Dein langer Ton passt immer zum Akkord darunter.', power: 'Punktlander: Der letzte Ton sitzt immer', song: 'Intro, Strophe und Solo', minutes: 12,
    learn: [
      { say: 'Hör genau hin: zweimal <b>fast dieselben Töne</b>. Erst klingt es nach Sonne, dann nach Regen.', play: { chords: [[52, 56, 59]], gap: 0.9, then: { seq: [68, 66, 64], gap: [0.4, 0.4, 1.5], then: { chords: [[49, 52, 56]], gap: 0.9, then: { seq: [68, 64, 61], gap: [0.4, 0.4, 1.6] } } } } },
      { say: 'Das Geheimnis ist der <b>letzte Ton</b>. Auf E wird es hell, auf C♯ dunkel. Am besten klingt er, wenn er <b>zum Akkord darunter gehört</b>. Darum hat jeder Akkord seinen Landeplatz.' },
      { say: 'Über <b>C♯m</b> lande auf <b>C♯</b> (D 11).', play: { chords: [cm], gap: 1, then: { seq: [61], gap: 1.8 } }, board: B([8, 13], [d(4, 11, 'C♯', 'root'), d(3, 9, 'E'), d(2, 9, 'G♯')]) },
      { say: 'Über <b>A</b> lande auf <b>E</b> (G 9) oder bleib auf C♯.', play: { chords: [a], gap: 1, then: { seq: [64], gap: 1.8 } }, board: B([8, 13], [d(3, 9, 'E', 'target'), d(4, 11, 'C♯', 'root')]) },
      { say: 'Über <b>E</b> lande auf <b>G♯</b> (B 9) oder B (D 9).', play: { chords: [e], gap: 1, then: { seq: [68], gap: 1.8 } }, board: B([8, 13], [d(2, 9, 'G♯', 'target'), d(4, 9, 'B', 'target')]) },
      { say: 'Drei Akkorde, drei Landeplätze: <b>C♯ → E → G♯</b>. Dazwischen darfst du wandern, wie du willst.', play: { seq: [61, 64, 68], gap: [1.2, 1.2, 2] } }
    ],
    drill: { was: 'Nur die Landeplätze: C♯ über C♯m, E über A, G♯ über E.', wie: 'Spiel sie genau im Moment des Akkordwechsels und lass sie stehen.', warum: 'So klingt ein Solo, als würde es die Akkorde kennen. Das ist einer der größten Unterschiede zwischen Üben und Musik.', fehler: 'G♯ kommt zu spät. Auch hier liegt der Wechsel auf „zwei UND“.', aufgabe: 'Im Player auf „Allein“ stellen und zwischen den Landeplätzen eigene Töne ergänzen.', bars: phrase(['D11~:16', 'G9:6 B9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Welcher Landeplatz passt am besten zu C♯m?', ['C♯', 'F♯'], 0, 'C♯ ist der Grundton des Akkords.'),
      find('Der Akkord ist E. Tippe G♯ auf der B-Saite an.', [[2, 9]], 'B-Saite, 9. Bund.', { frets: [8, 13], strings: [2, 3, 4] }),
      mc('Passt der letzte Ton zum Akkord?', ['Ja, er ruht', 'Nein, er reibt'], 0, 'E über A: ein Ton aus dem Akkord.', { chords: [a], gap: 1.2, then: { seq: [66, 64], gap: [0.5, 1.8] } }),
      mc('Wann landest du?', ['Irgendwann im Takt', 'Genau beim Akkordwechsel'], 1, 'Dann fällt es am stärksten auf.')
    ],
    exam: { type: 'timing', bpm: 45, say: 'Zwei Runden Landeplätze. Es zählt, dass der richtige Ton genau beim Wechsel kommt. Am besten mit Kopfhörern.', bars: phrase(['D11~:16', 'G9:6 B9~:10', 'D11~:16', 'G9:6 B9~:10']) },
    self: ['Ich weiß zu jedem der drei Akkorde einen Landeplatz auswendig.', 'Ich treffe ihn genau beim Wechsel.', 'Ich kann dazwischen eigene Töne spielen und komme trotzdem an.']
  },

  lick: {
    title: 'Dein erstes komplettes Lick', goal: 'Bending, Vibrato, Landeplatz: alles in zwei Takten.', power: 'Lick-Baumeister: Dein erstes Lick steht', song: 'Intro, Strophe und Solo', minutes: 15,
    learn: [
      { say: 'Jetzt kommt alles zusammen. Das Lick heißt <b>Seufzer und Heimkehr</b>. Du kennst jeden einzelnen Baustein schon.' },
      { say: '<b>Baustein 1:</b> das Bending auf G 11 mit Vibrato. Das ist der Seufzer.', play: { bends: [[66, 2]] }, board: B([8, 14], [d(3, 11, 'F♯', 'root', { bend: '1' }), d(3, 13, 'G♯', 'target')]) },
      { say: '<b>Baustein 2:</b> über G 9 nach Hause zu D 11.', play: { seq: [64, 61], gap: [0.6, 1.8] }, board: B([8, 13], [d(3, 9, 'E'), d(4, 11, 'C♯', 'root')]) },
      { say: '<b>Baustein 3:</b> D 9, D 11 und der Landeplatz G 9 auf dem E-Akkord.', play: { seq: [59, 61, 64], gap: [0.6, 1, 1.8] }, board: B([8, 13], [d(4, 9, 'B'), d(4, 11, 'C♯', 'root'), d(3, 9, 'E', 'target')]) },
      { say: 'Lern erst jeden Baustein für sich. Dann 1 und 2 zusammen, dann alles.' }
    ],
    drill: { was: 'Das ganze Lick über C♯m, A und E.', wie: 'Beginn mit „Im Wechsel“: Die App spielt vor, du antwortest.', warum: 'Es beginnt laut und endet leise. Diese kleine Geschichte macht aus Tönen ein Lick.', fehler: 'Das Bending zu kurz halten. Es dauert anderthalb Schläge.', aufgabe: 'Spiel das Lick einmal ganz leise und einmal kräftig. Welche Version gefällt dir besser?', bars: phrase(['G11b~:6 G9:2 D11~:8', 'D9:2 D11:4 G9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Auf welchem Ton landet das Bending?', ['G♯', 'C♯'], 0, 'G 11 plus Ganzton ist G♯.', { bends: [[66, 2]] }),
      mc('Warum endet das Lick auf E?', ['Weil der Akkord dort E ist', 'Weil E der höchste Ton ist'], 0, 'Ein Landeplatz, genau beim Wechsel.'),
      find('Tippe den letzten Ton des Licks an.', [[3, 9]], 'G-Saite, 9. Bund.', { frets: [8, 13], strings: [2, 3, 4] }),
      mc('Wie übst du ein neues Lick?', ['Gleich im Originaltempo', 'In Bausteinen, langsam'], 1, 'Erst einzeln, dann zusammensetzen.')
    ],
    exam: { type: 'timing', bpm: 45, say: 'Das ganze Lick einmal durch, bei 45 BPM. Ich achte auf Töne und Takt. Am besten mit Kopfhörern.', bars: phrase(['G11b~:6 G9:2 D11~:8', 'D9:2 D11:4 G9~:10']) },
    self: ['Das Bending kommt oben an.', 'Ich spiele das Lick dreimal hintereinander ohne Fehler.', 'Der letzte Ton kommt genau beim E-Akkord.'], link: ['#/pentatonik', 'Weitere Licks für den Song']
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

export const LESSONS = { ...THEORIE_LESSONS, ...KOMPAKT_LESSONS, ...SONG_LESSONS };
