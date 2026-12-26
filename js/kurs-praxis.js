// Praxiskurs der Gitarre: acht Einheiten, die dein Spiel besser machen. Erklärt wird nur, was die Finger brauchen, Harmonielehre steht im Theoriekurs.
// Aufbau je Einheit: erst hören, wohin es geht, dann Bausteine, dann über Musik anwenden.
// plan = dreimal fünf Minuten: langsam und sauber, im Takt, Musik machen. hakt = Hilfe, wenn es nicht vorangeht: wenige Töne im Zieltempo und dann verlängern, oder sich selbst aufnehmen und filmen. musik = Ziel für den letzten Block. nach = Theorie-Einheit, die vorher dran sein sollte.
import { phrase } from './phrase.js';

const OPEN = { e: 64, B: 59, G: 55, D: 50, A: 45, E: 40 };
const NR = { e: 1, B: 2, G: 3, D: 4, A: 5, E: 6 };
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const pos = (x) => [x[0], Number(x.slice(1))];
const midi = (x) => { const [s, f] = pos(x); return OPEN[s] + f; };
const grip = (t) => t.split(/[ +]/).map(midi);
// „G9“ Ton, „G9!“ Grundton, „G9*“ Zielton, „G9^“ Bending, „G9=×“ eigene Beschriftung
const dots = (text) => text.split(' ').map((w) => {
  const [head, label] = w.split('='); const p = head.replace(/[!*^]/g, ''); const [s, f] = pos(p);
  return { s: NR[s], f, t: label || NAMES[midi(p) % 12], ...(head.includes('!') ? { c: 'root' } : head.includes('*') ? { c: 'target' } : {}), ...(head.includes('^') ? { bend: '1' } : {}) };
});
const board = (from, to, text) => ({ frets: [from, to], dots: dots(text) });
const seq = (text, gap = 0.5, more = {}) => ({ seq: grip(text), gap, ...more });
const chord = (text, then, gap = 1.1) => ({ chords: [grip(text)], gap, ...(then ? { then } : {}) });
const mc = (q, options, correct, why, play) => ({ q, options, correct, why, ...(play ? { play } : {}) });
const find = (q, hits, why, frets, strings = [1, 2, 3, 4, 5, 6], show = '') => ({ q, find: hits.split(' ').map((x) => { const [s, f] = pos(x); return [NR[s], f]; }), why, frets, strings, ...(show ? { show: dots(show) } : {}) });
const studio = (from, to, name) => `#/song/sdiabr/ueben?von=${from}&bis=${to}&bpm=50&name=${encodeURIComponent(name)}`;
const JAM = ['#/pentatonik', 'Zum Studio-Track'];
const CM = 'D11 G9 B9', A = 'D11 G9 B10', E = 'D9 G9 B9'; // C♯m, A und E im 9. Bund

export const PRAXIS = { id: 'praxis', title: 'Praxis', sub: 'Besser klingen, Handgriff für Handgriff',
  lessons: ['lueckenlos', 'chuck', 'fuellen', 'bending', 'vibrato', 'pausen', 'zieltoene', 'lick'], check: ['lueckenlos', 'chuck', 'fuellen', 'bending', 'vibrato', 'pausen'] };

export const KURS_PRAXIS = {
  lueckenlos: {
    title: 'Sauber spielen', goal: 'Es klingt nur, was klingen soll, und dazwischen ist kein Loch.', song: 'Takte 1–13', minutes: 15,
    learn: [
      { say: 'Hör den Unterschied. Beide Male <b>dieselben vier Töne</b>, einmal mit Löchern, einmal verbunden.', play: seq('G9 G11 B9 G11', 0.7, { dry: 1, then: seq('G9 G11 B9 G11', 0.7) }) },
      { say: 'Das Loch entsteht, weil ein Finger zu früh loslässt. <b>Erst wenn der neue Ton klingt, darf der alte Finger gehen.</b> Auf derselben Saite bleibt der Zeigefinger einfach liegen.', play: seq('G9 G11 G9 G11', 0.7), board: board(8, 13, 'G9 G11') },
      { say: 'Jetzt das Gegenteil, die Stille. Gegen die <b>dicken Saiten</b> hilft der Handballen der Anschlagshand. Leg ihn locker ab.' },
      { say: 'Gegen die <b>dünnen Saiten</b> hilft der Zeigefinger. Er liegt flach und berührt sie leicht. Die × bleiben stumm.', board: board(8, 13, 'G9! B9=× e9=×') },
      { say: 'Ton beenden? <b>Nur den Druck lösen</b>, der Finger bleibt auf der Saite. Wer abhebt, lässt die leere Saite klingeln.' }
    ],
    drill: { was: 'Zwei Takte verbunden, danach zwei Takte Ton und Stille. Das × ist ein stummer Schlag.', wie: 'Finger dicht über den Saiten lassen. Beim × nur den Druck lösen, nicht abheben.', warum: '„Slow Dancing“ ist langsam. Jede Lücke und jedes Klingeln fällt dort auf.', fehler: 'Gleich schneller spielen. Langsam hörst du die Löcher, schnell überspielst du sie.',
      hakt: 'Nimm nur zwei Töne im Zieltempo. Sind sie verbunden, häng den dritten an, dann den vierten.',
      plan: ['Nur Takt 1 und 2, so langsam, dass kein Loch bleibt.', 'Alle vier Takte zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Ein Riff, das du liebst, mit verzerrtem Sound. In den Pausen soll es still sein.'],
      bars: phrase(['G9:4 G11:4 B9:4 G11:4', 'G9:4 D11:4 G9~:8', 'D11:2 DX:2 G9:2 GX:2 B9:2 BX:2 G9:2 GX:2', 'D11:4 DX:4 D11~:8']), tempi: [40, 45, 50] },
    quiz: [
      mc('Wo sind Löcher zwischen den Tönen?', ['Hier sind Löcher', 'Hier ist alles verbunden'], 0, 'Jeder Ton reißt ab, bevor der nächste kommt.', seq('D11 G9 G11 G9', 0.7, { dry: 1 })),
      mc('Und hier?', ['Hier sind Löcher', 'Hier ist alles verbunden'], 1, 'Ein Ton reicht dem nächsten die Hand.', seq('D11 G9 G11 G9', 0.7)),
      mc('Wie beendest du einen Ton sauber?', ['Finger schnell abheben', 'Druck lösen, Finger liegen lassen'], 1, 'Sonst klingt die leere Saite.')
    ],
    exam: { type: 'timing', legato: true, bpm: 45, say: 'Spiel die zwei Takte einmal durch. Ich achte auf die Töne, den Takt und darauf, dass es durchklingt. Am besten mit Kopfhörern, dann stört der Klick nicht.', bars: phrase(['G9:4 G11:4 B9:4 G11:4', 'G9:4 D11:4 G9~:8']) },
    self: ['Auf einer Aufnahme höre ich keine Löcher zwischen den Tönen.', 'In den Pausen ist es still, auch mit Verzerrung.', 'Bei 45 BPM bleibe ich im Takt.']
  },

  chuck: {
    title: 'Chuck und Groove', goal: 'Dein „Tschak“ sitzt trocken auf der Zwei und der Vier.', song: 'Takte 2, 4 und 7', minutes: 15,
    learn: [
      { say: 'Der Chuck ist der stumme Schlag in vielen Mayer-Songs. Er sitzt auf der <b>Zwei</b> und der <b>Vier</b>, genau wie die kleine Trommel. Zähl laut mit: eins, <b>tschak</b>, drei, <b>tschak</b>.' },
      { say: 'Die Greifhand <b>lässt nur den Druck los</b> und bleibt auf den Saiten liegen. Angeschlagen ergibt das „Tschak“ statt Ton. In der Tab steht dafür ein ×.' },
      { say: 'Die Anschlagshand macht <b>dieselbe Bewegung wie beim Akkord</b>. Sie hält nie an, auch nicht in Pausen. So bleibt der Takt in der Hand.' },
      { say: 'Klingelt beim Tschak noch ein Ton? Dann berührt nur ein Finger die Saiten. Leg <b>zwei Finger flach</b> auf, dann ist Ruhe.' }
    ],
    drill: { was: 'Bass, Tschak, Akkord, Tschak. Im zweiten Takt dieselbe Idee mit A und E.', wie: 'Nach dem Akkord die Finger nur entspannen. Das Handgelenk der Anschlagshand schwingt durch.', warum: 'Mit dem Chuck klingt eine einzelne Gitarre wie Gitarre und Schlagzeug zusammen.', fehler: 'Den Tschak laut spielen. Er muss pünktlich sein, nicht laut.',
      hakt: 'Film deine Greifhand in Zeitlupe. Hebt sie beim Tschak ab? Sie soll liegen bleiben.',
      plan: ['Nur Tschak auf der Zwei und der Vier, ohne Akkorde.', 'Beide Takte zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Nimm einen eigenen Song mit vier Akkorden und spiel ihn mit Chuck.'],
      bars: phrase(['E9:4 BX+GX+DX:4 B9+G9+D11:4 BX+GX+DX:4', 'B5+G6+D7:4 BX+GX+DX:2 B5+G4+D6:6 BX+GX+DX:4']), tempi: [40, 45, 50] },
    quiz: [
      mc('Auf welchen Zählzeiten sitzt der Chuck?', ['Eins und Drei', 'Zwei und Vier'], 1, 'Genau da, wo beim Schlagzeug die kleine Trommel liegt.'),
      mc('Was macht die Greifhand beim Chuck?', ['Saiten loslassen', 'Saiten nur berühren', 'Fest zudrücken'], 1, 'Berühren dämpft, Loslassen lässt die leeren Saiten klingen.'),
      mc('Ein Chuck soll vor allem …', ['laut sein', 'pünktlich sein'], 1, 'Er ist deine kleine Trommel.')
    ],
    exam: { type: 'rhythm', bpm: 45, say: 'Zwei Runden mit Chuck. Ich prüfe, ob die Anschläge im Takt liegen. Bitte mit Kopfhörern.', bars: phrase(['E9:4 BX+GX+DX:4 B9+G9+D11:4 BX+GX+DX:4', 'B5+G6+D7:4 BX+GX+DX:2 B5+G4+D6:6 BX+GX+DX:4', 'E9:4 BX+GX+DX:4 B9+G9+D11:4 BX+GX+DX:4', 'B5+G6+D7:4 BX+GX+DX:2 B5+G4+D6:6 BX+GX+DX:4']) },
    self: ['Meine Chucks sind trocken, ohne Ton.', 'Sie liegen genau auf der Zwei und der Vier.', 'Der Akkord danach klingt sofort wieder voll.'],
    musik: [studio(2, 5, 'Chuck im Intro'), 'Takte 2–5 im Practice Studio']
  },

  fuellen: {
    title: 'Füller zwischen den Akkorden', goal: 'Zwischen deinen Akkorden passiert etwas, ganz ohne Hektik.', song: 'Takte 4–8', minutes: 16,
    learn: [
      { say: 'Hör zu: ein Akkord, dann ein <b>kleiner Lauf</b>, dann der nächste Akkord. Mehr ist ein Füller nicht.', play: chord(CM, seq('D9 D11 G9 G11', 0.28, { then: chord(A, null, 1.6) })) },
      { say: 'Weich klingt er durch wenige Anschläge. <b>Hammer-on:</b> ersten Ton anschlagen, den zweiten mit dem Ringfinger aufklopfen. In der Tab steht H.', play: seq('D9 D11', [0.45, 1.6]), board: board(8, 13, 'D9 D11!') },
      { say: '<b>Pull-off:</b> der Rückweg. Beide Finger liegen schon, der Ringfinger zupft beim Loslassen leicht nach unten. In der Tab steht P.', play: seq('G11 G9', [0.45, 1.6]), board: board(8, 13, 'G11 G9') },
      { say: 'Voller klingt es mit <b>zwei Tönen auf einmal</b>. G 9 mit D 11, dann G 8 mit D 9. Die Hand rutscht ein Stück nach links.', play: { chords: [grip('G9 D11'), grip('G8 D9')], gap: 1 }, board: board(7, 12, 'G9 D11! G8* D9*') },
      { say: 'Das Wichtigste: Der nächste Akkord kommt <b>pünktlich</b>. Wird es eng, lass lieber Töne weg.' }
    ],
    drill: { was: 'Zwei Takte Hammer-ons und Pull-offs, dann zwei Takte Doppelgriffe.', wie: 'Der Zeigefinger bleibt liegen, der Ringfinger klopft aus kurzer Höhe. Schnell aufklopfen hilft mehr als fest.', warum: 'Beide Handgriffe stecken in den Füllern von „Slow Dancing“.', fehler: 'Der geklopfte Ton ist zu leise. Ziel knapp hinter das Bundstäbchen.',
      hakt: 'Spiel nur das erste Tonpaar im Zieltempo, dann zwei Paare, dann den ganzen Takt.',
      plan: ['Nur Takt 1 und 2. Beide Töne eines Paares gleich laut.', 'Alle vier Takte zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Takte 4 und 5 im Studio. Erst nur die Akkorde, dann mit Füller.'],
      bars: phrase(['A9:1 hA11:3 D9:1 hD11:3 G9:1 hG11:3 G9:4', 'G11:1 pG9:3 D11:1 pD9:3 A11~:8', 'G9+D9:1 hG9+D11:3 B9+G9:4 G9+D11:8', 'G9+D11:6 B9+G9:6 G9+D9:4']), tempi: [40, 45, 50] },
    quiz: [
      mc('Wie oft schlägst du bei einem Hammer-on an?', ['Einmal', 'Zweimal'], 0, 'Der zweite Ton kommt aus der Greifhand.'),
      mc('Was muss beim Pull-off vorher schon liegen?', ['Nur der obere Finger', 'Beide Finger'], 1, 'Sonst hat der zweite Ton keinen Platz zum Landen.'),
      mc('Der Füller wird zu lang. Was tust du?', ['Den Akkord später spielen', 'Töne weglassen'], 1, 'Der Akkord kommt immer pünktlich.')
    ],
    exam: { type: 'timing', bpm: 40, say: 'Spiel die zwei Takte mit Hammer-ons und Pull-offs einmal durch. Ich achte auf Töne und Takt. Am besten mit Kopfhörern.', bars: phrase(['A9:1 hA11:3 D9:1 hD11:3 G9:1 hG11:3 G9:4', 'G11:1 pG9:3 D11:1 pD9:3 A11~:8']) },
    self: ['Geklopfte und angeschlagene Töne sind fast gleich laut.', 'Bei den Doppelgriffen klingen immer beide Töne.', 'Der Akkord nach dem Füller kommt pünktlich.'],
    musik: [studio(4, 5, 'Takte 4–5'), 'Takte 4–5 im Practice Studio']
  },

  bending: {
    title: 'Bending, das ankommt', goal: 'Dein gezogener Ton trifft genau die richtige Höhe.', song: 'Takte 20–22 und viele Licks', minutes: 15,
    learn: [
      { say: 'Zweimal dasselbe Bending. Das erste kommt an, das zweite bleibt <b>zu tief</b>. Genau das hört man bei jedem Solo sofort.', play: { bends: [[66, 2], [66, 1.4]] }, board: board(8, 14, 'G11!^ G13*') },
      { say: 'Darum erst das Ohr, dann die Hand. Der Zielton liegt <b>zwei Bünde höher</b>. Spiel G 13 ganz normal und merk ihn dir. Dann zieh G 11 dorthin.', play: { seq: [68], gap: 1.4, then: { bends: [[66, 2]] } }, board: board(8, 14, 'G11!^ G13*') },
      { say: 'Nie mit einem Finger allein: <b>Ringfinger auf dem Ton, Mittel- und Zeigefinger dahinter</b>. Alle drei schieben.' },
      { say: 'Die Kraft kommt aus dem <b>Handgelenk</b>, wie beim Drehen eines Türknaufs. Der Daumen hält oben am Hals dagegen.' },
      { say: 'Oben angekommen: <b>stehen bleiben</b>. Wer sofort loslässt, klingt unsicher.' }
    ],
    drill: { was: 'Zielton, Pause, Bending auf dieselbe Höhe. Im zweiten Takt wird daraus Musik.', wie: 'Drei Finger schieben die Saite nach oben zu den dicken Saiten. Langsam ziehen und hinhören.', warum: 'G♯ gehört zu C♯m und zu E. Darum passt dieses eine Bending fast überall im Song.', fehler: 'Es kommt nur halb hoch. Fast immer fehlen die zwei Helfer-Finger.',
      hakt: 'Nimm Zielton und Bending direkt nacheinander auf. Auf der Aufnahme hörst du sofort, was fehlt.',
      plan: ['Zehnmal Zielton und Bending, ohne Tempo. Hör auf, wenn die Fingerkuppen brennen.', 'Beide Takte zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Nur dieses eine Bending über den Track. Such die Stelle, an der es am besten klingt.'],
      bars: phrase(['G13:6 -:2 G11b:8', 'G11b~:6 G9:2 D11~:8']), tempi: [40, 45, 50] },
    quiz: [
      mc('Kommt dieses Bending an?', ['Ja', 'Nein, zu tief'], 1, 'Es fehlt mehr als ein Viertelton.', { seq: [68], gap: 1.2, then: { bends: [[66, 1.45]] } }),
      mc('Und dieses?', ['Ja', 'Nein, zu tief'], 0, 'Genau auf dem Zielton.', { seq: [68], gap: 1.2, then: { bends: [[66, 2]] } }),
      find('Du ziehst B 12 um zwei Bünde hoch. Tippe den Zielton an.', 'B14', 'B 14, das ist C♯.', [8, 15], [1, 2, 3], 'B12!^')
    ],
    exam: { type: 'bend', start: 66, steps: 2, say: 'G-Saite, 11. Bund: Ton kurz normal anspielen, dann zwei Bünde hoch ziehen und halten. Fünf Versuche, drei müssen sitzen. Vorher stimmen.' },
    self: ['Bending und gegriffener Zielton klingen gleich hoch.', 'Ich halte den Ton oben mindestens eine halbe Sekunde.', 'Drei von fünf Versuchen sitzen.'],
    musik: JAM
  },

  vibrato: {
    title: 'Vibrato, das atmet', goal: 'Deine langen Töne schwingen ruhig und gleichmäßig.', song: 'Alle langen Töne im Lead-Teil', minutes: 14,
    learn: [
      { say: 'Ein gerader Ton und einer mit Vibrato. <b>Welcher klingt nach einem Menschen?</b>', play: { seq: [61], gap: 2, then: { vib: [61, 0.45, 4.5] } }, board: board(8, 13, 'D11!') },
      { say: 'Vibrato ist eine Reihe <b>winziger, gleich großer Bendings</b>: hoch, zurück, hoch, zurück. Immer wieder ganz zum Ausgangston.' },
      { say: 'Warte einen Moment, bevor du anfängst. <b>Erst der Ton, dann die Welle.</b> Das klingt ruhig und sicher.', play: { vib: [64, 0.45, 4.5] }, board: board(8, 13, 'G9') },
      { say: 'Gleichmäßig ist wichtiger als schnell. Vier ruhige Wellen schlagen zehn nervöse.', play: { vib: [61, 0.9, 8], then: { vib: [61, 0.4, 4.2] } } }
    ],
    drill: { was: 'Zwei lange Töne, danach ein kurzer Satz mit einem langen Ton am Ende.', wie: 'Ringfinger auf D 11, die anderen dahinter. Das Handgelenk dreht in kleinen Bewegungen.', warum: 'Am Vibrato erkennt man einen Gitarristen oft schon nach einem Ton.', fehler: 'Es zittert, statt zu schwingen. Halbier das Tempo der Bewegung.',
      hakt: 'Spiel vor dem Spiegel. Dreht sich das Handgelenk, oder wackelt nur der Finger?',
      plan: ['Zwei Wellen pro Schlag, nur auf D 11. Schüttel die Hand zwischendurch aus.', 'Alle vier Takte zum Klick. Die Welle beginnt erst nach dem Anschlag.', 'Drei lange Töne über den Track. Mehr nicht, aber jeder soll leben.'],
      bars: phrase(['D11~:16', 'G9~:16', 'D9:2 D11:2 G9:4 D11~:8', 'G9:2 G11:4 G9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Welches Vibrato klingt ruhiger?', ['Das erste', 'Das zweite'], 1, 'Das zweite schwingt langsam und gleichmäßig.', { vib: [61, 1.1, 8.5], then: { vib: [61, 0.4, 4.2] } }),
      mc('Wann beginnt das Vibrato?', ['Sofort mit dem Anschlag', 'Einen Moment später'], 1, 'Erst der Ton, dann die Welle.'),
      mc('Wohin geht der Ton nach jeder Welle zurück?', ['Zum Ausgangston', 'Irgendwo dazwischen'], 0, 'Sonst klingt es verstimmt.')
    ],
    exam: { type: 'vibrato', start: 61, say: 'D-Saite, 11. Bund: Ton anschlagen, kurz warten, dann gleichmäßig wellen lassen, drei Sekunden lang. Vier Versuche, zwei müssen sitzen.' },
    self: ['Ich höre mindestens vier gleich lange Wellen.', 'Der Ton kehrt jedes Mal zum Ausgang zurück.', 'Der Ton stirbt nicht vorher ab.'],
    musik: JAM
  },

  pausen: {
    title: 'Frage und Antwort', goal: 'Du spielst Sätze statt Tonleitern.', song: 'Alles zwischen den Gesangszeilen', minutes: 15,
    learn: [
      { say: 'Für ein gutes Solo reichen <b>vier Töne</b>: D 9, D 11, G 9 und G 11. Hör, was damit geht.', play: { seq: grip('D11 G9 G11 G9'), gap: [0.45, 0.45, 0.9, 1.6], then: { seq: grip('G9 D11 D9 D11'), gap: [0.45, 0.45, 0.45, 1.8] } }, board: board(8, 13, 'D9 D11! G9 G11') },
      { say: 'Das waren zwei Sätze. Erst eine <b>Frage</b>, die offen endet, dann eine <b>Antwort</b>, die zur Ruhe kommt.', play: { seq: grip('D11 G9 G11'), gap: [0.45, 0.45, 1.6], then: { seq: grip('G11 G9 D11'), gap: [0.45, 0.45, 1.8] } } },
      { say: 'Die <b>Pause dazwischen</b> ist der wichtigste Teil. Atme dort ein, wie beim Sprechen.' },
      { say: 'So wird aus einer Idee ein Solo: <b>gleicher Anfang, anderes Ende.</b> Du brauchst nicht ständig neue Töne.', play: { seq: grip('D11 G9 G11 G9'), gap: [0.4, 0.4, 0.8, 1.3], then: { seq: grip('D11 G9 G11 B9'), gap: [0.4, 0.4, 0.8, 1.3], then: { seq: grip('D11 G9 G11 D11'), gap: [0.4, 0.4, 0.8, 1.8] } } } },
      { say: 'Und wenn dir nichts einfällt: Sing oder summ eine kurze Zeile. <b>Was du singen kannst, kannst du auch spielen.</b>' }
    ],
    drill: { was: 'Vier Töne Frage, drei Töne Antwort. Beide Takte beginnen mit einer Pause.', wie: 'Zähl die Pause laut mit und atme dabei ein. Erst danach spielen.', warum: 'Im Song antwortet die Gitarre dem Gesang. Ohne Pausen gäbe es nichts zu beantworten.', fehler: 'Zu früh einsteigen. Fühlt es sich zu lang an, ist es meistens genau richtig.',
      hakt: 'Nimm dich auf und sprich beim Anhören mit. Wo du keine Luft bekommst, fehlt eine Pause.',
      plan: ['Frage und Antwort ohne Tempo, die Pause laut mitzählen.', 'Beide Takte zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Über den Track: Behalte die Frage und erfinde drei eigene Antworten.'],
      bars: phrase(['-:4 D11:2 G9:2 G11:4 G9~:4', '-:2 G9:2 D11:2 D9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Frage oder Antwort?', ['Frage, es bleibt offen', 'Antwort, es ist fertig'], 1, 'Sie kommt auf C♯ zur Ruhe, dem Zuhause.', { seq: [66, 64, 61], gap: [0.5, 0.5, 1.8] }),
      mc('Und das?', ['Frage, es bleibt offen', 'Antwort, es ist fertig'], 0, 'Sie endet auf F♯ und wartet.', { seq: [61, 64, 66], gap: [0.5, 0.5, 1.8] }),
      mc('Wie machst du aus einer Idee drei?', ['Dreimal ganz andere Töne spielen', 'Gleicher Anfang, anderes Ende'], 1, 'So erkennt der Zuhörer deine Idee wieder.')
    ],
    exam: { type: 'timing', bpm: 45, say: 'Frage und Antwort einmal durch. Achte auf den pünktlichen Einstieg nach der Pause. Am besten mit Kopfhörern.', bars: phrase(['-:4 D11:2 G9:2 G11:4 G9~:4', '-:2 G9:2 D11:2 D9~:10']) },
    self: ['Ich steige nach der Pause pünktlich ein.', 'Die Pause ist wirklich still, nichts klingt nach.', 'Frage und Antwort klingen wie zwei verschiedene Sätze.'],
    musik: JAM
  },

  zieltoene: {
    title: 'Punktlandung', goal: 'Dein langer Ton passt immer zum Akkord darunter.', song: 'Intro, Strophe und Solo', minutes: 16, nach: 'k-solo',
    learn: [
      { say: 'Hier spielt nur eine Gitarre, Ton für Ton. Trotzdem hörst du <b>die Akkorde mit</b>. Das lernst du jetzt.', play: seq('D11 G9 B9 G9 D11 G9 B10 G9 B9 G9', 0.42) },
      { say: 'Der Trick ist der <b>Landeplatz</b>: Beim Akkordwechsel spielst du einen Ton, der zum neuen Akkord gehört. Über <b>C♯m</b> ist das C♯ auf D 11.', play: chord(CM, seq('D11', 1.8)), board: board(8, 13, 'D11! G9 B9') },
      { say: 'Über <b>A</b> landest du auf E, das ist G 9. Oder du nimmst das A auf B 10.', play: chord(A, seq('G9', 1.8)), board: board(8, 13, 'D11 G9* B10!') },
      { say: 'Über <b>E</b> landest du auf G♯, das ist B 9. Diesen Ton kennst du: Er macht E zu Dur.', play: chord(E, seq('B9', 1.8)), board: board(8, 13, 'D9 G9! B9*') },
      { say: 'Fällt dir etwas auf? Die Landeplätze sind <b>die drei kleinen Griffe</b> aus „Alles an einem Ort“. Du spielst ihre Töne nur nacheinander. (Fachwort: Arpeggio.)', play: { chords: [grip(CM)], gap: 1, then: seq('D11 G9 B9', 0.4, { then: { chords: [grip(A)], gap: 1, then: seq('D11 G9 B10', 0.4, { then: { chords: [grip(E)], gap: 1, then: seq('D9 G9 B9', 0.4) } }) } }) } }
    ],
    drill: { was: 'Erst nur die Landeplätze C♯, E und G♯. Danach mit den Tönen der Griffe dazwischen.', wie: 'Der Landeton kommt genau mit dem Akkordwechsel. In Takt 3 und 4 jeden Finger abheben, sobald der nächste Ton klingt.', warum: 'So klingt ein Solo, als würde es die Akkorde kennen.', fehler: 'G♯ kommt zu spät. Der Wechsel zu E liegt schon kurz nach der Zwei.',
      hakt: 'Spiel nur den letzten Ton vor dem Wechsel und den Landeton. Sitzt das, häng vorne einen Ton an.',
      plan: ['Nur Takt 1 und 2. Sag den Akkord laut, bevor du landest.', 'Alle vier Takte zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Über den Track: Spiel, was du willst, aber lande bei jedem Wechsel richtig.'],
      bars: phrase(['D11~:16', 'G9:6 B9~:10', 'D11:2 G9:2 B9:4 G9:2 D11:6', 'G9:2 B10:4 B9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Passt der letzte Ton zum Akkord?', ['Ja, er ruht', 'Nein, er reibt'], 0, 'E über A: ein Ton aus dem Akkord.', chord('E5 A7 D7 G6', { seq: grip('G11 G9'), gap: [0.5, 1.8] }, 1.2)),
      find('Der Akkord ist E. Tippe den Landeplatz G♯ auf der B-Saite an.', 'B9', 'B-Saite, 9. Bund.', [8, 13], [2, 3, 4]),
      mc('Wann landest du?', ['Irgendwann im Takt', 'Genau beim Akkordwechsel'], 1, 'Dann fällt es am stärksten auf.')
    ],
    exam: { type: 'timing', bpm: 45, say: 'Zwei Runden Landeplätze. Es zählt, dass der richtige Ton genau beim Wechsel kommt. Am besten mit Kopfhörern.', bars: phrase(['D11~:16', 'G9:6 B9~:10', 'D11~:16', 'G9:6 B9~:10']) },
    self: ['Ich weiß zu jedem der drei Akkorde einen Landeplatz auswendig.', 'Ich treffe ihn genau beim Wechsel.', 'Ich kann dazwischen eigene Töne spielen und komme trotzdem an.'],
    musik: JAM
  },

  lick: {
    title: 'Dein eigenes Solo', goal: 'Du spielst ein fertiges Lick und machst daraus vier eigene Takte.', song: 'Intro, Strophe und Solo', minutes: 18, nach: 'k-solo',
    learn: [
      { say: 'Hör erst das ganze Lick. Es heißt <b>Seufzer und Heimkehr</b>, und du kannst jeden Baustein schon.', play: { bends: [[66, 2]], then: { seq: grip('G9 D11'), gap: [0.4, 1.4], then: { seq: grip('D9 D11 G9'), gap: [0.4, 0.8, 1.8] } } } },
      { say: '<b>Baustein 1, der Seufzer:</b> das Bending auf G 11 mit Vibrato.', play: { bends: [[66, 2]] }, board: board(8, 14, 'G11!^ G13*') },
      { say: '<b>Baustein 2, die Heimkehr:</b> über G 9 nach Hause zu D 11.', play: { seq: grip('G9 D11'), gap: [0.6, 1.8] }, board: board(8, 13, 'G9 D11!') },
      { say: '<b>Baustein 3, die Punktlandung:</b> D 9, D 11 und dann G 9, genau auf dem E-Akkord.', play: { seq: grip('D9 D11 G9'), gap: [0.6, 1, 1.8] }, board: board(8, 13, 'D9 D11! G9*') },
      { say: 'Und jetzt deins: <b>Das Lick ist die Frage. Erfinde zwei Takte Antwort.</b> Gleicher Anfang oder ganz andere Töne, aber mit einer Pause und einer Punktlandung.' }
    ],
    drill: { was: 'Das ganze Lick über C♯m, A und E.', wie: 'Beginn mit „Im Wechsel“: Die App spielt vor, du antwortest. Erst mit dem Lick, dann mit eigenen Tönen.', warum: 'Es beginnt laut und endet leise. Diese kleine Geschichte macht aus Tönen ein Lick.', fehler: 'Das Bending zu kurz halten. Es dauert anderthalb Schläge.',
      hakt: 'Bau das Lick im Zieltempo auf: erst nur das Bending, dann bis G 9, dann bis nach Hause.',
      plan: ['Jeden Baustein einzeln, dann 1 und 2, dann alle drei.', 'Das ganze Lick zum Klick. Dreimal sauber, dann eine Stufe weiter.', 'Lick, eigene Antwort, Lick, eigene Antwort über den Track. Nimm dich dabei auf.'],
      bars: phrase(['G11b~:6 G9:2 D11~:8', 'D9:2 D11:4 G9~:10']), tempi: [40, 45, 50] },
    quiz: [
      mc('Auf welchem Ton landet das Bending?', ['G♯', 'C♯'], 0, 'G 11 plus zwei Bünde ist G♯.', { bends: [[66, 2]] }),
      find('Tippe den letzten Ton des Licks an.', 'G9', 'G-Saite, 9. Bund. Das ist E, genau auf dem E-Akkord.', [8, 13], [2, 3, 4]),
      mc('Was macht deine Antwort zu Musik?', ['Möglichst viele Töne', 'Eine Pause und ein klares Ziel'], 1, 'Wenige Töne mit Ziel wirken stärker als viele ohne.')
    ],
    exam: { type: 'timing', bpm: 45, say: 'Das ganze Lick einmal durch, bei 45 BPM. Ich achte auf Töne und Takt. Am besten mit Kopfhörern. Deine eigene Antwort beurteilst du selbst.', bars: phrase(['G11b~:6 G9:2 D11~:8', 'D9:2 D11:4 G9~:10']) },
    self: ['Das Bending kommt oben an.', 'Der letzte Ton kommt genau beim E-Akkord.', 'Ich habe zwei eigene Takte Antwort gespielt.'],
    musik: JAM, link: ['#/pentatonik', 'Weitere Licks für den Song']
  }
};
