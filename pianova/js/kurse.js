// Kurse: jede Lektion besteht aus kurzen Schritten.
// info = erklären (Tasten leuchten, frei ausprobieren), find = Taste suchen, play = spielen, haltung = Person am Keyboard in 3D (haltung.js)
// Hauptweg (seit 2.5): erst rechts die Melodie, dann links die Akkorde, dann beides. zusatz = Kurse daneben, links Bass und rechts Akkorde.
// Kennungen der Lektionen bleiben beim Umordnen gleich, daran hängt der Lernstand.
// frei: Lektion kam später dazu. Wer den Kurs schon begonnen hat, muss sie nicht nachholen (P.zaehlt)
const H5 = [{ m: 60, h: 'r', f: 1 }, { m: 62, h: 'r', f: 2 }, { m: 64, h: 'r', f: 3 }, { m: 65, h: 'r', f: 4 }, { m: 67, h: 'r', f: 5 }];
const L5 = [{ m: 48, h: 'l', f: 5 }, { m: 50, h: 'l', f: 4 }, { m: 52, h: 'l', f: 3 }, { m: 53, h: 'l', f: 2 }, { m: 55, h: 'l', f: 1 }];
const K = (h, ...a) => a.map(([m, f]) => ({ m, f, h }));
const GR = P.griffZeile; // Griffe für die linke Hand (griffe.js)
P.KURSE = [
  { id: 'g', title: 'Die Grundlagen', sub: 'Rechts die Melodie, links die Akkorde: von null bis zum ersten Lied', lessons: [
    { id: 'g0', frei: true, title: 'Gut sitzen, locker spielen', sub: 'Sitz, Hände, Ständer und Tipps', steps: [
      { t: 'haltung', thema: 'sitzen', h: 'Dein Sitz' }, { t: 'haltung', thema: 'haende', h: 'Deine Hände' },
      { t: 'haltung', thema: 'stand', h: 'Dein Ständer' }, { t: 'haltung', thema: 'tipps', h: 'Allgemeine Tipps' }] },
    { id: 'g1', title: 'Wo ist das C?', sub: 'Tasten finden', steps: [
      { t: 'info', h: 'Schau auf die schwarzen Tasten', p: 'Sie stehen immer in Gruppen: zwei, dann drei, dann wieder zwei. Dieses Muster wiederholt sich über das ganze Keyboard. Es ist deine Landkarte.', keys: K('r', [61], [63], [73], [75]) },
      { t: 'info', h: 'Das C liegt links vor der Zweiergruppe', p: 'Such zwei schwarze Tasten. Die weiße Taste direkt links davor ist ein C. Tipp die leuchtenden Tasten ruhig an: Alle heißen C und klingen verwandt, nur höher oder tiefer.', keys: K('r', [48], [60], [72]) },
      { t: 'find', h: 'Finde drei verschiedene C', p: 'Egal in welcher Reihenfolge.', pc: 0, n: 3 },
      { t: 'info', h: 'Dein Mittelpunkt', p: 'Das C in der Mitte ist dein Startplatz. Dort sitzt gleich der Daumen deiner rechten Hand.', keys: K('r', [60, 1]) }] },
    { id: 'g2', title: 'Deine rechte Hand', sub: 'Fünf Finger, fünf Tasten', steps: [
      { t: 'info', h: 'Jeder Finger hat eine Nummer', p: 'Daumen 1, Zeigefinger 2, Mittelfinger 3, Ringfinger 4, kleiner Finger 5. Leg die Finger locker auf die violetten Tasten, als läge ein kleiner Ball in der Hand.', keys: H5 },
      { t: 'play', h: 'Einmal hinauf', p: 'Die Töne fallen auf ihre Taste. PLAY 01 wartet, bis du die richtige triffst.', r: 'C4:1/1 D/2 E/3 F/4|G:4/5', bpm: 60 },
      { t: 'play', h: 'Hinauf und wieder herunter', p: 'Lass die Finger auf ihren Tasten liegen. Nur der Finger bewegt sich, nicht die Hand.', r: 'C4/1 D/2 E/3 F/4|G/5 F/4 E/3 D/2|C:4/1', bpm: 60 },
      { t: 'play', h: 'Mit kleinen Sprüngen', p: 'Jetzt überspringst du mal eine Taste. Die Zahl zeigt dir den Finger.', r: 'C4/1 E/3 D/2 F/4|E/3 G/5 F/4 D/2|C:4/1', bpm: 60 }] },
    { id: 'g3', passt: 'auclair', title: 'Deine erste Melodie', sub: 'Hänschen klein', steps: [
      { t: 'info', h: 'Du kannst sie schon', p: 'Alle Töne liegen unter deinen fünf Fingern. Du musst die Hand nicht bewegen.', keys: H5 },
      { t: 'play', h: 'Der Anfang', p: 'Lange Balken heißen: Taste länger halten.', r: 'G4/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 D/2 E/3 F/4|G/5 G/5 G:2/5', bpm: 70 },
      { t: 'play', h: 'Und der Schluss', p: 'Fast gleich, nur das Ende ist neu.', r: 'G4/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 E/3 G/5 G/5|C:4/1', bpm: 70 },
      { t: 'play', h: 'Am Stück', p: 'Acht Takte ohne Pause. Lass dir Zeit.', r: 'G4/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 D/2 E/3 F/4|G/5 G/5 G:2/5|G/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 E/3 G/5 G/5|C:4/1', bpm: 70 }] },
    { id: 'g4', title: 'Lang und kurz', sub: 'Im Takt spielen', steps: [
      { t: 'info', h: 'Zähl bis vier', p: 'Klopf mit dem Fuß: eins, zwei, drei, vier. Vier Schläge sind ein Takt. Ein kurzer Balken dauert einen Schlag, ein langer zwei oder vier.', keys: K('r', [60, 1]) },
      { t: 'play', h: 'Erst ohne Eile', p: 'Hier wartet PLAY 01 noch auf dich.', r: 'C4/1 C/1 C:2/1|E/3 E/3 E:2/3|G/5 E/3 C/1 E/3|C:4/1', bpm: 60 },
      { t: 'play', h: 'Jetzt mit Klick', p: 'Diesmal läuft es weiter. Vier Klicks zählen vor, dann geht es los. Danebengreifen macht nichts, spiel einfach weiter.', flow: true, r: 'C4/1 C/1 C:2/1|E/3 E/3 E:2/3|G/5 E/3 C/1 E/3|C:4/1', bpm: 60 }] },
    { id: 'k1', title: 'Links Akkorde, rechts Melodie', sub: 'Dein erster Akkord: C', steps: [
      { t: 'info', h: 'Zwei Hände, zwei Aufgaben', p: 'Am Keyboard spielt die rechte Hand die Melodie. Das kannst du schon. Die linke greift dazu die Akkorde. Bass und Schlagzeug kann die Band im Keyboard übernehmen.', keys: [...P.griffToene('C'), ...H5] },
      { t: 'info', h: 'Dein erster Griff links: C', p: 'Ein Akkord ist mehrere Tasten auf einmal. Kleiner Finger auf G, Zeigefinger auf C, Daumen auf E. Auch links ist der Daumen die 1 und der kleine Finger die 5. Links ist in PLAY 01 immer kupferfarben.', keys: P.griffToene('C') },
      { t: 'info', h: 'Du kennst C, E, G?', p: 'Das ist derselbe Akkord, nur anders gestapelt. Mit dem G unten liegen die nächsten Griffe direkt daneben, und deine Hand muss kaum springen. Greif hier deshalb G, C und E.', keys: K('l', [48, 5], [52, 3], [55, 1]) },
      { t: 'play', h: 'Erst einzeln, dann zusammen', p: 'Leg die drei Finger hin und drück sie nacheinander. Danach alle auf einmal.', l: 'G2/5 C3/2 E3/1 -:1|G2+C3+E3:4/521|G2/5 C3/2 E3/1 -:1|G2+C3+E3:4/521', bpm: 60 },
      { t: 'play', h: 'Vier Mal C', p: 'Erst die Finger hinlegen, dann alle drei zusammen drücken. Das Handgelenk bleibt locker.', l: GR('C:4 C:4 C:2 C:2 C:4'), ch: 'C:16', bpm: 60 }] },
    { id: 'k2', title: 'C und G', sub: 'Der erste Wechsel links', steps: [
      { t: 'info', h: 'Der kleine Finger bleibt liegen', p: 'G heißt: G, B und D. Das G hast du schon unter dem kleinen Finger. Der Mittelfinger geht auf B, der Daumen rückt auf D.', keys: P.griffToene('G') },
      { t: 'play', h: 'Hin und her', p: 'Lass dir Zeit. Schau beim Wechsel auf den Daumen: E, D, E, D.', l: GR('C:4 G:4 C:4 G:4 C:4'), ch: 'C:4 G:4 C:4 G:4 C:4', bpm: 60 },
      { t: 'play', h: 'Im Takt', p: 'Der neue Akkord kommt genau auf die Eins. Lös die Hand kurz davor.', flow: true, l: GR('C:4 G:4 C:4 G:4 C:4'), ch: 'C:4 G:4 C:4 G:4 C:4', bpm: 60 }] },
    { id: 'k3', passt: 'lamm', title: 'Dein erstes Lied mit beiden Händen', sub: 'Mary Had a Little Lamb', steps: [
      { t: 'play', h: 'Links halten, rechts laufen', p: 'Der Akkord bleibt vier Schläge liegen, die rechte Hand spielt darüber.', r: 'C4/1 D/2 E/3 F/4|G/5 F/4 E/3 D/2|C:4/1', l: GR('C:4 G:4 C:4'), ch: 'C:4 G:4 C:4', bpm: 55 },
      { t: 'play', h: 'Zuerst nur die Melodie', p: 'Alle Töne liegen unter deinen fünf Fingern.', song: 'lamm', griffe: true, hand: 'r', bpm: 65 },
      { t: 'play', h: 'Dann nur die Akkorde', p: 'Zwei Griffe reichen für das ganze Lied.', song: 'lamm', griffe: true, hand: 'l', bpm: 65 },
      { t: 'play', h: 'Und jetzt zusammen', p: 'Auf der Eins drückst du beides gleichzeitig, danach läuft nur rechts weiter.', song: 'lamm', griffe: true, hand: 'b', bpm: 55 }] }] },
  { id: 'k', title: 'Spielen wie am Keyboard', sub: 'Mehr Akkorde, mehr Lieder, dazu die Band', lessons: [
    { id: 'k4', passt: 'entchen', title: 'F kommt dazu', sub: 'Alle meine Entchen', steps: [
      { t: 'info', h: 'Das C in der Mitte bleibt', p: 'F heißt hier: A, C und F. Das C klingt schon im C-Griff, jetzt nimmt es der Mittelfinger. Kleiner Finger auf A, Daumen auf F.', keys: P.griffToene('F') },
      { t: 'play', h: 'C und F', p: 'Außen rücken kleiner Finger und Daumen je eine Taste nach rechts.', l: GR('C:4 F:4 C:4 F:4 C:4'), ch: 'C:4 F:4 C:4 F:4 C:4', bpm: 60 },
      { t: 'play', h: 'C, F und G', p: 'Von F nach G geht die ganze Hand nach links. Mit diesen drei Akkorden kannst du Hunderte Lieder begleiten.', l: GR('C:4 F:4 G:4 C:4'), ch: 'C:4 F:4 G:4 C:4', bpm: 60 },
      { t: 'play', h: 'Das Lied, nur links', p: 'Die Akkorde wechseln fast in jedem Takt.', song: 'entchen', griffe: true, hand: 'l', bpm: 65 },
      { t: 'play', h: 'Mit Melodie', p: 'Für das A streckt sich die rechte Hand ein Stück nach oben.', song: 'entchen', griffe: true, hand: 'b', bpm: 60 }] },
    { id: 'k5', passt: 'nacht', title: 'Am dazu: die vier Akkorde', sub: 'Pop mit der linken Hand', steps: [
      { t: 'info', h: 'Von C nach Am: nur ein Ton ist neu', p: 'C und E bleiben, unten rückt das G auf das A. Der Mittelfinger übernimmt das C.', keys: P.griffToene('Am') },
      { t: 'play', h: 'Langsam durch', p: 'C, Am, F, G. Die Hand bleibt die ganze Zeit in derselben Gegend.', l: GR('C:4 Am:4 F:4 G:4 C:4'), ch: 'C:4 Am:4 F:4 G:4 C:4', bpm: 60 },
      { t: 'play', h: 'Die Popfolge im Takt', p: 'C, G, Am, F. Wechsle lieber etwas zu früh als zu spät.', flow: true, l: GR('C:4 G:4 Am:4 F:4 C:4'), ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 60 },
      { t: 'play', h: 'Ein Popstück, nur links', p: '„Nachtfahrt“ braucht genau diese vier Akkorde.', song: 'nacht', griffe: true, hand: 'l', bpm: 65 },
      { t: 'play', h: 'Mit Melodie', p: 'Die Melodie bleibt unter deinen fünf Fingern. Der Akkord kommt immer auf die Eins.', song: 'nacht', griffe: true, hand: 'b', bpm: 55 }] },
    { id: 'k6', passt: 'morgen', title: 'Zwei Akkorde in einem Takt', sub: 'Morgen kommt der Weihnachtsmann', steps: [
      { t: 'play', h: 'Wechsel auf die Drei', p: 'Zähl mit: eins, zwei, drei, vier. Auf eins und auf drei kommt ein Griff.', l: GR('C:2 G:2 C:2 G:2 F:2 C:2 G:2 C:2'), ch: 'C:2 G:2 C:2 G:2 F:2 C:2 G:2 C:2', bpm: 55 },
      { t: 'play', h: 'Das Lied, nur links', p: 'Erst die Griffe, bis sie ohne Nachdenken kommen.', song: 'morgen', griffe: true, hand: 'l', bpm: 60 },
      { t: 'play', h: 'Beide Hände', p: 'Wenn es hakt: Tempo runter oder noch mal nur links.', song: 'morgen', griffe: true, hand: 'b', bpm: 55 }] },
    { id: 'k7', passt: 'ode', title: 'Ode an die Freude mit Akkorden', sub: 'Ein ganzes Lied wie am Keyboard', steps: [
      { t: 'play', h: 'Zuerst die Melodie', p: 'In der Mitte streckt sich der Daumen einmal nach links zum tiefen G.', song: 'ode', griffe: true, hand: 'r', bpm: 65 },
      { t: 'play', h: 'Die Griffe', p: 'Nur C und G. Hör, wie die Melodie im Kopf mitläuft.', song: 'ode', griffe: true, hand: 'l', bpm: 65 },
      { t: 'play', h: 'Melodie und Akkorde', p: 'Beides kannst du jetzt einzeln. Fang langsam an.', song: 'ode', griffe: true, hand: 'b', bpm: 60 },
      { t: 'play', h: 'Im Takt', p: 'Jetzt läuft es durch. Triffst du einen Griff nicht, spiel rechts einfach weiter.', flow: true, song: 'ode', griffe: true, hand: 'b', bpm: 60 }] },
    { id: 'k9', passt: 'haenschen', title: 'G7: der Akkord, der nach Hause will', sub: 'Hänschen klein', steps: [
      { t: 'info', h: 'Ein vierter Ton dazu', p: 'Zum G-Griff kommt das F, direkt neben dem E. Finger 5, 3, 2 und 1 auf G, B, D und F. Der Akkord heißt G7 und klingt, als wolle er weiter.', keys: P.griffToene('G7') },
      { t: 'play', h: 'Hin und zurück nach C', p: 'Der Daumen rutscht nur eine Taste, vom F zum E. Hör, wie die Musik beim C ankommt.', l: GR('C:4 G7:4 C:4 G7:4 C:4'), ch: 'C:4 G7:4 C:4 G7:4 C:4', bpm: 55 },
      { t: 'play', h: 'Hänschen klein, nur links', p: 'Zwei Griffe für das ganze Stück.', l: GR('C:4 G7:4 C:4 C:4 C:4 G7:4 C:4 C:4'), ch: 'C:4 G7:4 C:12 G7:4 C:8', bpm: 65 },
      { t: 'play', h: 'Mit Melodie', p: 'Im zweiten Takt spielt auch die Melodie das F. Deshalb passt G7 hier so gut.', r: 'G4/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 D/2 E/3 F/4|G/5 G/5 G:2/5|G/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 E/3 G/5 G/5|C:4/1', l: GR('C:4 G7:4 C:4 C:4 C:4 G7:4 C:4 C:4'), ch: 'C:4 G7:4 C:12 G7:4 C:8', bpm: 55 }] },
    { id: 'k8', title: 'Mit der Band im EZ-310', sub: 'Dein Keyboard spielt mit', steps: [
      { t: 'play', h: 'Noch einmal die Griffe', p: 'C, Am, F, G im Takt. Genau so steuerst du gleich die Band.', flow: true, l: GR('C:4 Am:4 F:4 G:4 C:4'), ch: 'C:4 Am:4 F:4 G:4 C:4', bpm: 70 },
      { t: 'info', h: 'Ein Finger oder drei', p: 'Ab Werk steht das EZ-310 auf SmartChd: Links reicht dann der Grundton. Für deine Griffe drückst du FINGERING TYPE, wählst mit +/YES „Multi“ und verlässt das Menü mit SHIFT.', keys: P.griffToene('C') },
      { t: 'info', h: 'So startet die Band', p: '1. SONG/STYLE drücken, bis STYLE leuchtet, und eine Gruppe wählen, etwa POP.<br>2. ACMP ON/OFF einschalten.<br>3. SYNC START drücken.<br>4. Links C greifen: Die Band legt los und folgt jedem neuen Griff.<br>Lass PLAY 01 dabei nicht über das Mikrofon zuhören, es hört sonst die Band.', keys: P.griffToene('C') }] }] },
  { id: 'h', title: 'Die Hand verlässt ihren Platz', sub: 'Lagenwechsel, Daumenuntersatz und die C-Dur-Tonleiter', lessons: [
    { id: 'h1', title: 'Die Hand wandert', sub: 'Eine neue Fünftonlage', steps: [
      { t: 'info', h: 'Fünf Finger, neuer Platz', p: 'Bisher lag dein Daumen immer auf dem C. Jetzt setzt du ihn auf das G. Die Form der Hand bleibt gleich, nur der Platz ist neu.', keys: K('r', [67, 1], [69, 2], [71, 3], [72, 4], [74, 5]) },
      { t: 'play', h: 'In der neuen Lage', p: 'G, A, B, C, D. Die Zahl zeigt dir den Finger.', r: 'G4/1 A/2 B/3 C5/4|D5:2/5 C5:2/4|B4/3 A/2 B/3 A/2|G:4/1', bpm: 60 },
      { t: 'play', h: 'Umsetzen in der Pause', p: 'Erst in der C-Lage, dann nutzt du die Pause und setzt die ganze Hand um.', r: 'C4/1 D/2 E/3 F/4|G:2/5 -:2|G4/1 A/2 B/3 C5/4|D5:4/5', bpm: 55 }] },
    { id: 'h2', title: 'Daumen drunter', sub: 'Der Trick für lange Läufe', steps: [
      { t: 'info', h: 'Der Daumen geht unter der Hand durch', p: 'Nach dem Mittelfinger auf dem E schiebt sich der Daumen unter der Hand hindurch auf das F. Der Arm bleibt ruhig, das Handgelenk hebt sich nicht.', keys: K('r', [64, 3], [65, 1]) },
      { t: 'play', h: 'Nur E und F', p: 'Mittelfinger, Daumen, Mittelfinger, Daumen. Ganz langsam, ohne Ruck.', r: 'E4/3 F/1 E/3 F/1|E/3 F/1 G/2 F/1|E:4/3', bpm: 50 },
      { t: 'play', h: 'Acht Töne mit einer Hand', p: 'Ab dem F spielt die Hand in der neuen Lage weiter.', r: 'C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5', bpm: 50 }] },
    { id: 'h3', title: 'Finger drüber', sub: 'Abwärts über den Daumen', steps: [
      { t: 'info', h: 'Der Mittelfinger klettert über den Daumen', p: 'Abwärts ist es umgekehrt: Nach dem Daumen auf dem F greift der Mittelfinger über ihn hinweg auf das E.', keys: K('r', [65, 1], [64, 3]) },
      { t: 'play', h: 'Nur F und E', p: 'Daumen, Mittelfinger, Daumen, Mittelfinger.', r: 'F4/1 E/3 F/1 E/3|F/1 G/2 F/1 E/3|F:4/1', bpm: 50 },
      { t: 'play', h: 'Von oben herunter', p: 'Acht Töne abwärts, der Übergang liegt zwischen F und E.', r: 'C5/5 B4/4 A/3 G/2|F/1 E/3 D/2 C/1', bpm: 50 }] },
    { id: 'h4', title: 'Die C-Dur-Tonleiter rechts', sub: 'Hinauf und herunter am Stück', steps: [
      { t: 'info', h: 'Deine erste Tonleiter', p: 'Acht weiße Tasten von C bis C. Fingersatz 1 2 3, Daumen drunter, 1 2 3 4 5. Abwärts genau umgekehrt.', keys: K('r', [60, 1], [62, 2], [64, 3], [65, 1], [67, 2], [69, 3], [71, 4], [72, 5]) },
      { t: 'play', h: 'Ganz langsam', p: 'PLAY 01 wartet auf jeden Ton.', r: 'C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5|C5/5 B4/4 A/3 G/2|F/1 E/3 D/2 C/1', bpm: 50 },
      { t: 'play', h: 'Jetzt im Takt', p: 'Gleichmäßig wie ein Uhrwerk. Lieber langsam und ruhig als schnell und holprig.', flow: true, r: 'C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5|C5/5 B4/4 A/3 G/2|F/1 E/3 D/2 C/1', bpm: 60 }] },
    { id: 'h5', title: 'Die C-Dur-Tonleiter links', sub: 'Gespiegelt, mit Finger drüber', steps: [
      { t: 'info', h: 'Links beginnt der kleine Finger', p: 'Fingersatz 5 4 3 2 1, dann greift der Mittelfinger über den Daumen auf das A: 3 2 1. Abwärts geht der Daumen drunter.', keys: K('l', [48, 5], [50, 4], [52, 3], [53, 2], [55, 1], [57, 3], [59, 2], [60, 1]) },
      { t: 'play', h: 'Hinauf und herunter', p: 'Die linke Hand braucht etwas länger. Das ist normal.', l: 'C3/5 D/4 E/3 F/2|G/1 A/3 B/2 C4/1|C4/1 B3/2 A/3 G/1|F/2 E/3 D/4 C/5', bpm: 50 }] },
    { id: 'h6', title: 'Beide Hände, eine Tonleiter', sub: 'Die Daumen sind nie gleichzeitig dran', steps: [
      { t: 'info', h: 'Zwei Fingersätze zugleich', p: 'Beide Hände spielen dieselben Töne, eine Oktave auseinander. Achte auf die Daumen: Sie wechseln nie zur gleichen Zeit.', keys: [...K('r', [60, 1], [64, 3], [65, 1]), ...K('l', [48, 5], [55, 1], [57, 3])] },
      { t: 'play', h: 'Erst hinauf', p: 'Sehr langsam. Jeder Ton zugleich in beiden Händen.', r: 'C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5|C5:4/5', l: 'C3/5 D/4 E/3 F/2|G/1 A/3 B/2 C4/1|C4:4/1', bpm: 45 },
      { t: 'play', h: 'Hinauf und herunter', p: 'Das ist dein Abschluss. Die Tonleiter wird dich ab jetzt jeden Tag aufwärmen.', r: 'C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5|C5/5 B4/4 A/3 G/2|F/1 E/3 D/2 C/1', l: 'C3/5 D/4 E/3 F/2|G/1 A/3 B/2 C4/1|C4/1 B3/2 A/3 G/1|F/2 E/3 D/4 C/5', bpm: 45 }] }] },
  { id: 'v', title: 'Akkorde verstehen', sub: 'Dur und Moll, Umkehrungen, kurze Wege und Stufen', lessons: [
    { id: 'v1', title: 'Dur und Moll bauen', sub: 'Ein Ton macht den Unterschied', steps: [
      { t: 'info', h: 'So ist ein Dur-Akkord gebaut', p: 'Zum Verstehen liegt der Grundton jetzt unten: C, dann vier Halbtöne höher E, dann drei Halbtöne höher G. Das ist die Grundstellung. Zähl ruhig die schwarzen Tasten mit.', keys: K('l', [48, 5], [52, 3], [55, 1]) },
      { t: 'info', h: 'Moll: der mittlere Ton rutscht', p: 'Nimm den mittleren Ton einen Halbton tiefer. Aus C-Dur wird c-Moll: C, Es (E♭) und G. Er klingt sofort dunkler.', keys: K('l', [48, 5], [51, 3], [55, 1]) },
      { t: 'play', h: 'Hell und dunkel im Wechsel', p: 'Nur der Mittelfinger bewegt sich.', l: 'C3+E3+G3:2/531 C3+Eb3+G3:2/531|C3+E3+G3:2/531 C3+Eb3+G3:2/531|D3+F#3+A3:2/531 D3+F3+A3:2/531|C3+E3+G3:4/531', bpm: 60 }] },
    { id: 'v2', title: 'Drei Lagen von C', sub: 'Umkehrungen', steps: [
      { t: 'info', h: 'Dein C-Griff ist eine Umkehrung', p: 'C, E und G bleiben C-Dur, egal welcher Ton unten liegt. Liegt C unten, heißt das Grundstellung. Liegt E unten, erste Umkehrung. Liegt G unten, zweite Umkehrung. Das ist der Griff, den du schon kennst.', keys: P.griffToene('C') },
      { t: 'play', h: 'Die Treppe hinauf', p: 'Dein Griff, dann die Grundstellung, dann die erste Umkehrung.', l: 'G2+C3+E3:4/521|C3+E3+G3:4/531|E3+G3+C4:4/531|E3+G3+C4:4/531', bpm: 55 },
      { t: 'play', h: 'Und wieder hinunter', p: 'Die Hand springt nicht, sie rutscht.', l: 'E3+G3+C4:4/531|C3+E3+G3:4/531|G2+C3+E3:4/521|G2+C3+E3:4/521', bpm: 55 }] },
    { id: 'v3', title: 'Kurze Wege', sub: 'Akkorde wechseln ohne zu springen', steps: [
      { t: 'play', h: 'Der lange Weg', p: 'C, F, G und C, jedes Mal in Grundstellung. Die ganze Hand muss springen. Probier es einmal, damit du den Unterschied spürst.', l: 'C3+E3+G3:4/531|F3+A3+C4:4/531|G3+B3+D4:4/531|C3+E3+G3:4/531', ch: 'C:4 F:4 G:4 C:4', bpm: 50 },
      { t: 'info', h: 'Gemeinsame Töne bleiben liegen', p: 'Von C nach F bleibt das C, die anderen zwei Finger rücken eine Taste weiter: A, C, F. Zum G bleibt das G aus dem C-Griff unten: G, B, D. So kennst du es schon, jetzt weißt du warum.', keys: P.griffToene('F') },
      { t: 'play', h: 'Der kurze Weg', p: 'Dieselben Akkorde, die Hand bleibt fast an ihrem Platz.', l: GR('C:4 F:4 G:4 C:4'), ch: 'C:4 F:4 G:4 C:4', bpm: 60 },
      { t: 'play', h: 'Mit Am dazu', p: 'C, F, G und Am liegen direkt nebeneinander.', l: GR('C:4 F:4 G:4 C:4 Am:4 F:4 G:4 C:4'), ch: 'C:4 F:4 G:4 C:4 Am:4 F:4 G:4 C:4', bpm: 60 }] },
    { id: 'v4', title: 'Vier neue Griffe', sub: 'Dm, Em, D und E', steps: [
      { t: 'info', h: 'Moll und Dur, ein Ton Unterschied', p: 'Dm heißt D, F und A. Für D-Dur rutscht nur das F auf die schwarze Taste Fis (F♯). Bei Em und E ist es genauso: G oder Gis (G♯).', keys: K('l', [50, 5], [54, 3], [57, 1]) },
      { t: 'play', h: 'Moll und Dur im Wechsel', p: 'In Grundstellung hörst und siehst du den Unterschied am besten. Achte auf den Mittelfinger.', l: 'D3+F3+A3:2/531 D3+F#3+A3:2/531|E3+G3+B3:2/531 E3+G#3+B3:2/531|D3+F3+A3:2/531 E3+G3+B3:2/531|C3+E3+G3:4/531', bpm: 60 },
      { t: 'play', h: 'So greifst du sie im Lied', p: 'Dieselben Akkorde, umgekehrt gestapelt, damit die Wege kurz bleiben.', l: GR('Dm:4 D:4 Em:4 E:4 Am:4'), ch: 'Dm:4 D:4 Em:4 E:4 Am:4', bpm: 55 }] },
    { id: 'v5', title: 'Die Stufen', sub: 'Warum vier Akkorde für so viele Songs reichen', steps: [
      { t: 'info', h: 'Akkorde haben Nummern', p: 'In C-Dur ist C die Stufe I, F die IV, G die V und Am die vi. Viele Popsongs spielen I, V, vi, IV. Wer die Nummern kennt, kann dieselbe Folge in jeder Tonart spielen.', keys: P.griffToene('C') },
      { t: 'play', h: 'I, V, vi, IV in C-Dur', p: 'Eine der bekanntesten Folgen im Pop.', l: GR('C:4 G:4 Am:4 F:4 C:4'), ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 65 },
      { t: 'play', h: 'Dieselbe Folge in G-Dur', p: 'Jetzt ist G die I, D die V, Em die vi und C die IV. Es klingt vertraut, nur in einer anderen Tonart.', l: GR('G:4 D:4 Em:4 C:4 G:4'), ch: 'G:4 D:4 Em:4 C:4 G:4', bpm: 60 }] },
    { id: 'v6', title: 'Der Septakkord', sub: 'Spannung, die nach Hause will', steps: [
      { t: 'info', h: 'Warum G7 weiterwill', p: 'G7 kennst du schon: G, B, D und F. Zwischen B und F entsteht die Spannung. Zum C löst sie sich: Das F fällt ins E, das B steigt ins C. Das nennt man Kadenz.', keys: P.griffToene('G7') },
      { t: 'play', h: 'Spannung und Auflösung', p: 'C, F, G7, C. Achte darauf, wie das F zum E fällt.', l: GR('C:4 F:4 G7:4 C:4'), ch: 'C:4 F:4 G7:4 C:4', bpm: 60 },
      { t: 'play', h: 'Zwei Akkorde in einem Takt', p: 'Von F nach G7 bleibt der Daumen auf dem F liegen.', l: GR('C:4 G7:4 C:4 F:2 G7:2 C:4'), ch: 'C:4 G7:4 C:4 F:2 G7:2 C:4', bpm: 55 }] }] },
  { id: 'n', title: 'Noten lesen', sub: 'Vom ersten Notenbild bis zum Stück mit beiden Händen', lessons: [
    { id: 'n1', title: 'Höher heißt höher', sub: 'Noten sind eine Treppe', steps: [
      { t: 'info', h: 'Du kennst das schon', p: 'Steht eine Note weiter oben, liegt die Taste weiter rechts. Eine Stufe auf der Treppe ist eine weiße Taste. Mehr steckt erst mal nicht dahinter.', keys: H5, sheet: [60, 62, 64, 65, 67] },
      { t: 'play', h: 'Schau mal nach oben', p: 'Die Töne fallen wie immer. Oben siehst du dieselben Töne als Noten.', sheet: true, r: 'C4/1 D/2 E/3 F/4|G/5 F/4 E/3 D/2|C:4/1', bpm: 55 }] },
    { id: 'n2', title: 'C, E und G erkennen', sub: 'Drei Ankerpunkte', steps: [
      { t: 'info', h: 'C hat einen eigenen Strich', p: 'Das mittlere C hängt unter den fünf Linien an einem kurzen Strich. E sitzt auf der untersten Linie, G auf der zweiten.', keys: K('r', [60, 1], [64, 3], [67, 5]), sheet: [60, 64, 67] },
      { t: 'play', h: 'Jetzt ohne fallende Töne', p: 'Nur Noten, nur drei Töne. Der Name steht noch darunter.', sheet: true, blind: true, r: 'C4/1 E/3 G/5 E/3|C/1 G/5 E/3 G/5|C:4/1', bpm: 55 }] },
    { id: 'n3', title: 'D und F dazwischen', sub: 'Die Lücken füllen', steps: [
      { t: 'info', h: 'Zwischen den Linien', p: 'D hängt direkt unter der untersten Linie. F sitzt im ersten Zwischenraum.', keys: K('r', [62, 2], [65, 4]), sheet: [62, 65] },
      { t: 'play', h: 'Alle fünf', p: 'Die Namen sind jetzt weg. Zähl notfalls vom C aus hoch.', sheet: true, blind: true, noNames: true, r: 'C4/1 D/2 E/3 D/2|F/4 E/3 D/2 F/4|G/5 F/4 E/3 D/2|C:4/1', bpm: 55 }] },
    { id: 'n4', title: 'Wie lange?', sub: 'Notenwerte sehen', steps: [
      { t: 'info', h: 'Je leerer, desto länger', p: 'Voll mit Hals: ein Schlag. Hohl mit Hals: zwei Schläge. Hohl ohne Hals: vier Schläge. Ein Fähnchen halbiert.', keys: K('r', [67, 5]), sheet: [[67, 1], [67, 2], [67, 4], [67, .5]] },
      { t: 'play', h: 'Mit Klick', p: 'Achte auf voll und hohl.', sheet: true, flow: true, r: 'G4/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 E/3 G/5 G/5|C:4/1', bpm: 55 }] },
    { id: 'n5', title: 'Die untere Zeile', sub: 'Bassschlüssel für links', steps: [
      { t: 'info', h: 'Eine zweite Treppe', p: 'Unten stehen die Töne der linken Hand. C sitzt im zweiten Zwischenraum, G im vierten.', keys: K('l', [48, 5], [55, 1]), sheet: [48, 55] },
      { t: 'play', h: 'Links lesen', p: 'Nur Noten, nur linke Hand.', sheet: true, blind: true, l: 'C3:2/5 G3:2/1|C3/5 D/4 E/3 F/2|G/1 F/2 E/3 D/4|C:4/5', bpm: 55 }] },
    { id: 'n6', title: 'Ein Lied vom Blatt', sub: 'Hänschen klein in Noten', steps: [
      { t: 'play', h: 'Du liest Noten', p: 'Keine fallenden Töne, keine Namen. Du kennst das Lied, das hilft.', sheet: true, blind: true, noNames: true, r: 'G4/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 D/2 E/3 F/4|G/5 G/5 G:2/5|G/5 E/3 E:2/3|F/4 D/2 D:2/2|C/1 E/3 G/5 G/5|C:4/1', bpm: 60 }] },
    { id: 'n7', title: 'Über das G hinaus', sub: 'A, B und das obere C', steps: [
      { t: 'info', h: 'Die Treppe geht weiter', p: 'Über dem G kommen A im zweiten Zwischenraum, B (in deutschen Noten H) auf der mittleren Linie und das obere C im dritten Zwischenraum. Deine Hand rutscht dafür nach rechts: Der Daumen sitzt jetzt auf dem G.', keys: K('r', [67, 1], [69, 2], [71, 3], [72, 4], [74, 5]), sheet: [67, 69, 71, 72] },
      { t: 'play', h: 'Mit Namen', p: 'Die Töne fallen nicht mehr. Unter den Noten stehen noch die Namen.', sheet: true, blind: true, r: 'G4/1 A/2 B/3 C5/4|D5:2/5 C5:2/4|B4/3 A/2 B/3 G/1|A/2 B/3 C5:2/4|B4/3 A/2 G:2/1', bpm: 55 },
      { t: 'play', h: 'Ohne Namen', p: 'Orientier dich an der Note auf der mittleren Linie, dem B.', sheet: true, blind: true, noNames: true, r: 'G4/1 B/3 A/2 C5/4|B4/3 D5/5 C5:2/4|A4/2 C5/4 B4/3 A/2|G:4/1', bpm: 55 }] },
    { id: 'n8', title: 'Unter dem C', sub: 'Hilfslinien nach unten', steps: [
      { t: 'info', h: 'Unter dem mittleren C', p: 'Das B (in deutschen Noten H) hängt direkt unter dem C-Strich, A sitzt auf einer zweiten kleinen Linie, G darunter. Diese kurzen Striche heißen Hilfslinien. Hier sitzt der Daumen auf dem tiefen G.', keys: K('r', [55, 1], [57, 2], [59, 3], [60, 4], [62, 5]), sheet: [59, 57, 55], clef: 'r' },
      { t: 'play', h: 'Hinunter und zurück', p: 'Zähl die kleinen Striche: einer ist C, dann kommen B, A und G.', sheet: true, blind: true, r: 'C4/4 B3/3 A3/2 G3/1|A3/2 B3/3 C4:2/4|D4/5 C4/4 B3/3 A3/2|G3:4/1', bpm: 55 }] },
    { id: 'n9', title: 'Kreuz und b', sub: 'Die schwarzen Tasten lesen', steps: [
      { t: 'info', h: 'Ein Zeichen vor der Note', p: 'Ein Kreuz (♯) heißt: die schwarze Taste rechts daneben. Aus F wird Fis. Ein b (♭) heißt: die schwarze Taste links daneben. Aus E wird Es (E♭).', keys: K('r', [65], [66]), sheet: [65, 66] },
      { t: 'play', h: 'Eine Melodie mit Fis', p: 'Das Kreuz steht nur vor dem Fis. Alles andere bleibt weiß.', sheet: true, blind: true, r: 'D4/1 E/2 F#/3 G/4|A:2/5 G:2/4|F#/3 E/2 F#/3 D/1|E/2 F#/3 G:2/4|A/5 F#/3 D:2/1', bpm: 55 }] },
    { id: 'n10', title: 'Der Dreiertakt', sub: 'Walzer lesen', steps: [
      { t: 'info', h: 'Die Zahlen am Anfang', p: 'Steht oben eine 3, hat jeder Takt drei Schläge, wie bei einem Walzer. Die halbe Note mit Punkt dauert genau drei Schläge.', keys: K('r', [67, 5]), sheet: [[67, 1], [67, 2], [67, 3]] },
      { t: 'play', h: 'Eins, zwei, drei', p: 'Mit Klick. Betone innerlich die Eins.', sheet: true, flow: true, beats: 3, r: 'C4/1 E/3 G/5|G:3/5|E/3 G/5 E/3|C:3/1|D/2 F/4 D/2|E:2/3 C/1|D/2 E/3 D/2|C:3/1', bpm: 75 }] },
    { id: 'n11', title: 'Beide Zeilen zugleich', sub: 'Oben rechts, unten links', steps: [
      { t: 'info', h: 'Zwei Zeilen, eine Klammer', p: 'Oben liest du die rechte Hand, unten die linke. Was genau übereinander steht, spielst du zusammen.', keys: [...L5.filter((k) => k.m === 48 || k.m === 55), ...H5] },
      { t: 'play', h: 'Erst mit Namen', p: 'Links bleibt lange liegen, rechts läuft.', sheet: true, blind: true, r: 'C4/1 D/2 E/3 F/4|G:4/5|G/5 F/4 E/3 D/2|C:4/1', l: 'C3:4/5|G3:4/1|G3:4/1|C3:4/5', bpm: 50 },
      { t: 'play', h: 'Dann ohne', p: 'Lies zuerst die untere Note, dann die obere.', sheet: true, blind: true, noNames: true, r: 'E4/3 E/3 F/4 G/5|G/5 F/4 E/3 D/2|C/1 C/1 D/2 E/3|E:1.5/3 D:.5/2 D:2/2', l: 'C3:4/5|G3:4/1|C3:4/5|G3:4/1', bpm: 50 }] },
    { id: 'n12', title: 'Ein Stück vom Blatt', sub: 'Ode an die Freude mit beiden Händen', steps: [
      { t: 'play', h: 'Rechts vom Blatt', p: 'Die ganze Melodie, nur Noten.', song: 'ode', hand: 'r', sheet: true, blind: true, noNames: true },
      { t: 'play', h: 'Beide Hände vom Blatt', p: 'Das ist dein Abschluss im Notenkurs. Nimm dir Zeit, PLAY 01 wartet auf dich.', song: 'ode', hand: 'b', sheet: true, blind: true, noNames: true }] }] },
  { id: 'z', zusatz: true, title: 'Bass mit der linken Hand', sub: 'Links einzelne tiefe Töne, rechts die Melodie', lessons: [
    { id: 'g5', title: 'Deine linke Hand', sub: 'Alles gespiegelt', steps: [
      { t: 'info', h: 'Hier beginnt der kleine Finger', p: 'Bisher hat deine linke Hand Akkorde gegriffen. Jetzt spielt sie einzelne Töne. Der kleine Finger sitzt auf dem tieferen C, der Daumen auf dem G.', keys: L5 },
      { t: 'play', h: 'Hinauf und herunter', p: 'Die linke Hand ist am Anfang träger. Das geht allen so.', l: 'C3/5 D/4 E/3 F/2|G/1 F/2 E/3 D/4|C:4/5', bpm: 55 },
      { t: 'play', h: 'Zwei wichtige Töne', p: 'C und G. Damit spielst du gleich den Bass zu einem Lied.', l: 'C3:2/5 G:2/1|C:2/5 G:2/1|C/5 G/1 C/5 G/1|C:4/5', bpm: 60 }] },
    { id: 'g6', passt: 'ode1', title: 'Bass und Melodie', sub: 'Links ein tiefer Ton, rechts die Melodie', steps: [
      { t: 'info', h: 'Links hält, rechts spielt', p: 'Die linke Hand drückt eine Taste und bleibt liegen. Rechts läuft die Melodie darüber.', keys: [...L5.filter((k) => k.m === 48 || k.m === 55), ...H5] },
      { t: 'play', h: 'Ein Ton links, vier rechts', p: 'Wo beide Balken gleichzeitig ankommen, drückst du zusammen.', r: 'C4/1 D/2 E/3 F/4|G/5 F/4 E/3 D/2|C:4/1', l: 'C3:4/5|G3:4/1|C3:4/5', bpm: 55 },
      { t: 'play', h: 'Ode an die Freude, erste Zeile', p: 'Beethoven mit beiden Händen. Wenn es hakt: noch mal von vorn, ohne Hetze.', r: 'E4/3 E/3 F/4 G/5|G/5 F/4 E/3 D/2|C/1 C/1 D/2 E/3|E:1.5/3 D:.5/2 D:2/2', l: 'C3:4/5|G3:4/1|C3:4/5|G3:4/1', bpm: 60 }] },
    { id: 'g8', passt: 'ode', title: 'Ein ganzes Lied mit Bass', sub: 'Ode an die Freude', steps: [
      { t: 'play', h: 'Zuerst nur rechts', p: 'Die ganze Melodie. In der Mitte streckt sich der Daumen einmal nach links zum tiefen G.', song: 'ode', hand: 'r' },
      { t: 'play', h: 'Dann nur links', p: 'Lange Töne, wenige Wechsel.', song: 'ode', hand: 'l' },
      { t: 'play', h: 'Und jetzt beide', p: 'Das ist die Abschlussprüfung, und du darfst sie so oft spielen, wie du willst.', song: 'ode', hand: 'b' }] }] },
  { id: 'a', zusatz: true, title: 'Begleiten zum Singen', sub: 'Pop und Rock ohne Melodie: rechts Akkorde, links Bass', lessons: [
    { id: 'g7', title: 'C mit der rechten Hand', sub: 'Drei Tasten auf einmal', steps: [
      { t: 'info', h: 'Eine Taste drücken, eine auslassen', p: 'Beim Singen oder zur Gitarre greift die rechte Hand die Akkorde. C, E und G ergeben C-Dur, hier mit dem C unten. Finger 1, 3 und 5, alle gleichzeitig.', keys: K('r', [60, 1], [64, 3], [67, 5]) },
      { t: 'play', h: 'Viermal C-Dur', p: 'Erst die Finger hinlegen, dann alle zusammen drücken.', r: 'C4+E4+G4:4/135|C4+E4+G4:4/135|C4+E4+G4:2/135 C4+E4+G4:2/135|C4+E4+G4:4/135', ch: 'C:16', bpm: 60 },
      { t: 'play', h: 'Mit Bass', p: 'Links dazu das tiefe C. So klingt schon eine richtige Begleitung, auch ohne Melodie.', r: 'C4+E4+G4:2/135 C4+E4+G4:2/135|C4+E4+G4:2/135 C4+E4+G4:2/135|C4+E4+G4:4/135', l: 'C3:4/5|C3:4/5|C3:4/5', ch: 'C:12', bpm: 60 }] },
    { id: 'a1', title: 'C und G rechts', sub: 'Der erste Wechsel', steps: [
      { t: 'info', h: 'G liegt fast unter der Hand', p: 'Für G rutschen nur zwei Finger ein Stück nach links. Das obere G bleibt liegen. Dieser Trick macht Wechsel leicht.', keys: K('r', [59, 1], [62, 2], [67, 5]) },
      { t: 'play', h: 'Hin und her', p: 'Schau schon während des einen Griffs auf den nächsten.', r: 'C4+E4+G4:4/135|B3+D4+G4:4/125|C4+E4+G4:4/135|B3+D4+G4:4/125|C4+E4+G4:4/135', ch: 'C:4 G:4 C:4 G:4 C:4', bpm: 60 }] },
    { id: 'a2', title: 'Am und F', sub: 'Die zwei anderen', steps: [
      { t: 'info', h: 'Am: von C-Dur nur ein Ton anders', p: 'Der kleine Finger wandert vom G zum A. Schon klingt es nachdenklicher. Das kleine m steht für Moll.', keys: K('r', [60, 1], [64, 2], [69, 5]) },
      { t: 'info', h: 'F: wieder nur ein Ton weiter', p: 'Vom E zum F. Der Daumen bleibt die ganze Zeit auf dem C.', keys: K('r', [60, 1], [65, 3], [69, 5]) },
      { t: 'play', h: 'C, Am, F', p: 'Bei jedem Wechsel bewegt sich nur ein Finger wirklich.', r: 'C4+E4+G4:4/135|C4+E4+A4:4/125|C4+F4+A4:4/135|C4+E4+A4:4/125|C4+E4+G4:4/135', ch: 'C:4 Am:4 F:4 Am:4 C:4', bpm: 60 }] },
    { id: 'a3', title: 'Die vier Akkorde', sub: 'C, G, Am, F', steps: [
      { t: 'info', h: 'Eine der bekanntesten Folgen im Pop', p: 'Unzählige Popsongs laufen über genau diese vier Akkorde. Wenn du sie flüssig wechselst, kannst du sehr viel begleiten.', keys: K('r', [60, 1], [64, 3], [67, 5]) },
      { t: 'play', h: 'Langsam durch', p: 'Vier Schläge pro Akkord.', r: 'C4+E4+G4:4/135|B3+D4+G4:4/125|C4+E4+A4:4/125|C4+F4+A4:4/135|C4+E4+G4:4/135', ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 60 },
      { t: 'play', h: 'Im Takt', p: 'Jetzt mit Klick. Wechsle lieber zu früh als zu spät.', flow: true, r: 'C4+E4+G4:4/135|B3+D4+G4:4/125|C4+E4+A4:4/125|C4+F4+A4:4/135|C4+E4+G4:4/135', ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 60 }] },
    { id: 'a4', title: 'Bass dazu', sub: 'Die linke Hand legt das Fundament', steps: [
      { t: 'info', h: 'Links nur ein Ton', p: 'Die linke Hand spielt den Ton, nach dem der Akkord heißt: C, G, A, F. Mehr braucht es nicht.', keys: K('l', [48, 1], [43, 4], [45, 3], [41, 5]) },
      { t: 'play', h: 'Nur der Bass', p: '', l: 'C3:4/1|G2:4/4|A2:4/3|F2:4/5|C3:4/1', ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 60 },
      { t: 'play', h: 'Beide Hände', p: 'Bass und Akkord fallen zusammen.', r: 'C4+E4+G4:4/135|B3+D4+G4:4/125|C4+E4+A4:4/125|C4+F4+A4:4/135|C4+E4+G4:4/135', l: 'C3:4/1|G2:4/4|A2:4/3|F2:4/5|C3:4/1', ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 55 }] },
    { id: 'a5', title: 'Es fängt an zu grooven', sub: 'Akkorde im Puls', steps: [
      { t: 'play', h: 'Auf jeden Schlag', p: 'Rechts vier Mal pro Takt, links ein langer Ton. Handgelenk locker lassen.', r: ['C4+E4+G4/135', 'B3+D4+G4/125', 'C4+E4+A4/125', 'C4+F4+A4/135'].map((c) => [c, c, c, c].join(' ')).join('|') + '|C4+E4+G4:4/135', l: 'C3:4/1|G2:4/4|A2:4/3|F2:4/5|C3:4/1', ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 70 },
      { t: 'play', h: 'Der ganze Song', p: 'Erst lang, dann halb, dann im Puls.', song: 'vier', hand: 'b' }] },
    { id: 'a6', title: 'Jetzt wird es Rock', sub: 'Quinten und treibende Achtel', steps: [
      { t: 'info', h: 'Zwei Töne reichen', p: 'Daumen und kleiner Finger, der Rest bleibt frei. Das ist der Powerchord, den du von der Gitarre kennst.', keys: K('r', [57, 1], [64, 5]) },
      { t: 'play', h: 'Das Riff', p: 'Die Hand behält ihre Form und wandert als Ganzes.', song: 'quinten', hand: 'r' },
      { t: 'play', h: 'Achtel im Bass', p: 'Links läuft der Motor, rechts kommen die Akkorde.', song: 'rock', hand: 'b' }] }] },
  { id: 'b', zusatz: true, title: 'Begleiten wie ein Profi', sub: 'Nur nach Akkordsymbolen spielen, mit eigenen Mustern', lessons: [
    { id: 'b1', title: 'Das Leadsheet', sub: 'Nur Akkordsymbole', steps: [
      { t: 'info', h: 'So sehen viele Songs aus', p: 'Im Leadsheet stehen nur die Akkorde. Welche Lage du greifst, entscheidest du selbst. PLAY 01 zählt jede Lage und jede Oktave.', keys: K('r', [60, 1], [64, 3], [67, 5]) },
      { t: 'play', h: 'Nur nach Symbolen', p: 'Lies das Symbol und greif den Akkord. Nimm den kürzesten Weg.', lead: true, blind: true, r: 'C4+E4+G4:4/135|B3+D4+G4:4/125|C4+E4+A4:4/125|C4+F4+A4:4/135', ch: 'C:4 G:4 Am:4 F:4', bpm: 60 },
      { t: 'play', h: 'Eine neue Folge', p: 'Dieselben Griffe, andere Reihenfolge.', lead: true, blind: true, r: 'C4+E4+A4:4/125|C4+F4+A4:4/135|C4+E4+G4:4/135|B3+D4+G4:4/125', ch: 'Am:4 F:4 C:4 G:4', bpm: 60 }] },
    { id: 'b2', title: 'Gebrochene Akkorde', sub: 'Ein Ton nach dem anderen', steps: [
      { t: 'info', h: 'Der Akkord wird zur Bewegung', p: 'Statt alle drei Töne zugleich spielst du sie nacheinander: unten, Mitte, oben, Mitte. So klingt eine Ballade.', keys: K('r', [60, 1], [64, 3], [67, 5]) },
      { t: 'play', h: 'C und Am gebrochen', p: 'Gleichmäßige Achtel.', flow: true, r: 'C4:.5/1 E:.5/3 G:.5/5 E:.5/3 C:.5/1 E:.5/3 G:.5/5 E:.5/3|C4:.5/1 E:.5/2 A:.5/5 E:.5/2 C:.5/1 E:.5/2 A:.5/5 E:.5/2|C4:.5/1 F:.5/3 A:.5/5 F:.5/3 C:.5/1 F:.5/3 A:.5/5 F:.5/3|B3:.5/1 D4:.5/2 G:.5/5 D:.5/2 B3:.5/1 D4:.5/2 G:.5/5 D:.5/2', l: 'C3:4/1|A2:4/3|F2:4/5|G2:4/4', bpm: 70 }] },
    { id: 'b3', title: 'Der Walzer', sub: 'Bass, Akkord, Akkord', steps: [
      { t: 'info', h: 'Eins, zwei, drei', p: 'Links spielt auf der Eins den Bass, rechts auf zwei und drei den Akkord. Das ist die Begleitung für jeden Dreiertakt.', keys: [...K('l', [48, 5]), ...K('r', [64, 3], [67, 5])] },
      { t: 'play', h: 'C, F, G, C im Walzer', p: 'Locker aus dem Handgelenk.', flow: true, beats: 3, r: '-:1 E4+G4/35 E4+G4/35|-:1 F4+A4/24 F4+A4/24|-:1 D4+G4/25 D4+G4/25|-:1 E4+G4/35 E4+G4/35', l: 'C3/1 -:2|F2/5 -:2|G2/4 -:2|C3/1 -:2', bpm: 90 }] },
    { id: 'b4', title: 'Der Pop-Rhythmus', sub: 'Eins, zwei-und, vier', steps: [
      { t: 'info', h: 'Ein Muster für viele Songs', p: 'Der Akkord kommt auf eins, auf das Und nach zwei und auf vier. Links hält den Bass. Das treibt, ohne zu hetzen.', keys: K('r', [60, 1], [64, 3], [67, 5]) },
      { t: 'play', h: 'Mit den vier Akkorden', p: 'Zähl leise mit: eins, zwei und, drei, vier.', flow: true, r: 'C4+E4+G4:1.5/135 C4+E4+G4:1.5/135 C4+E4+G4:1/135|B3+D4+G4:1.5/125 B3+D4+G4:1.5/125 B3+D4+G4:1/125|C4+E4+A4:1.5/125 C4+E4+A4:1.5/125 C4+E4+A4:1/125|C4+F4+A4:1.5/135 C4+F4+A4:1.5/135 C4+F4+A4:1/135', l: 'C3:4/1|G2:4/4|A2:4/3|F2:4/5', bpm: 75 }] },
    { id: 'b5', title: 'Dein eigenes Muster', sub: 'Leadsheet mit Begleitung', steps: [
      { t: 'info', h: 'Jetzt entscheidest du', p: 'Hier stehen wieder nur die Symbole. Spiel jeden Akkord so, wie es dir gefällt: als Griff, gebrochen oder im Pop-Rhythmus. Danach probier „Stand by Me“ oder „Let It Be“ im Songstudio mit Band.', keys: K('r', [60, 1], [64, 3], [67, 5]) },
      { t: 'play', h: 'Die Folge aus „Stand by Me“', p: 'Nur Symbole. Jede Lage zählt.', lead: true, blind: true, r: 'C4+E4+G4:4/135|C4+E4+A4:4/125|C4+F4+A4:4/135|B3+D4+G4:4/125|C4+E4+G4:4/135', ch: 'C:4 Am:4 F:4 G:4 C:4', bpm: 70 }] }] }
];
P.lesson = (id) => { for (const k of P.KURSE) { const i = k.lessons.findIndex((l) => l.id === id); if (i >= 0) return { k, i, l: k.lessons[i], next: k.lessons[i + 1] || null }; } return null; };
P.zaehlt = (k) => { const an = k.lessons.some((l) => P.s.lessons[l.id]); return k.lessons.filter((l) => !l.frei || !an || P.s.lessons[l.id]); };
P.kursPct = (k) => { const z = P.zaehlt(k); return Math.round(z.filter((l) => P.s.lessons[l.id]).length / z.length * 100); };
// Lernziel je Lektion („Das kannst du jetzt“) und Voraussetzung je Kurs (ab v127)
P.ZIELE = {
  g0: 'Du sitzt gut, hältst die Hände locker und stellst den Ständer richtig ein.', g1: 'Du findest jedes C auf der Tastatur.', g2: 'Deine rechte Hand spielt fünf Töne mit festem Fingersatz.', g3: 'Du spielst eine ganze Melodie mit der rechten Hand.', g4: 'Du hältst lange und kurze Töne im Takt.',
  g5: 'Deine linke Hand spielt fünf Töne und die Bässe C und G.', g6: 'Beide Hände spielen zusammen: links hält, rechts läuft.', g7: 'Du greifst C-Dur mit der rechten Hand.', g8: 'Du spielst „Ode an die Freude“ mit beiden Händen.',
  k1: 'Du greifst C-Dur mit der linken Hand.', k2: 'Du wechselst links zwischen C und G.', k3: 'Du spielst ein ganzes Lied: rechts Melodie, links Akkorde.', k4: 'Du greifst links C, F und G.', k5: 'Du spielst links die vier Akkorde der Popmusik und ein Stück damit.', k6: 'Du wechselst links zweimal im Takt.', k7: 'Du spielst die „Ode an die Freude“ mit Akkorden links.', k9: 'Du greifst G7 und führst ihn zurück nach C.', k8: 'Du steuerst mit deinen Griffen die Band im EZ-310.',
  h1: 'Du setzt die Hand in eine neue Lage um.', h2: 'Der Daumen geht ruhig unter der Hand durch.', h3: 'Der Mittelfinger greift abwärts über den Daumen.', h4: 'Du spielst die C-Dur-Tonleiter rechts, auch im Takt.', h5: 'Du spielst die C-Dur-Tonleiter links.', h6: 'Du spielst die C-Dur-Tonleiter mit beiden Händen.',
  a1: 'Du wechselst zwischen C und G.', a2: 'Du greifst Am und F.', a3: 'Du spielst die vier Akkorde der Popmusik im Takt.', a4: 'Die linke Hand spielt den Bass zu den Akkorden.', a5: 'Du spielst Akkorde im Puls eines Songs.', a6: 'Du spielst Quinten und treibende Achtel.',
  v1: 'Du baust Dur- und Moll-Akkorde selbst.', v2: 'Du greifst C-Dur in drei Lagen.', v3: 'Du wechselst Akkorde auf dem kürzesten Weg.', v4: 'Du greifst Dm, Em, D und E.', v5: 'Du spielst I, V, vi, IV in zwei Tonarten.', v6: 'Du weißt, warum G7 nach C will, und spielst die Kadenz.',
  b1: 'Du spielst Akkorde nur nach Symbolen.', b2: 'Du spielst Akkorde gebrochen in Achteln.', b3: 'Du begleitest im Walzer.', b4: 'Du begleitest im Pop-Rhythmus.', b5: 'Du begleitest eine Folge nach Leadsheet.',
  n1: 'Du siehst, ob eine Note höher oder tiefer ist.', n2: 'Du erkennst C, E und G in Noten.', n3: 'Du liest D und F zwischen den Linien.', n4: 'Du liest ganze, halbe und Viertelnoten.', n5: 'Du liest die linke Hand im Bassschlüssel.', n6: 'Du spielst ein Lied nur nach Noten.',
  n7: 'Du liest A, B und das obere C.', n8: 'Du liest Noten unter dem mittleren C.', n9: 'Du liest Kreuz und b.', n10: 'Du liest den Dreiertakt.', n11: 'Du liest beide Systeme zugleich.', n12: 'Du spielst ein Stück mit beiden Händen vom Blatt.'
};
P.KURSE.forEach((k) => { k.needs = { k: 'g', h: 'g', v: 'k', z: 'g', a: 'z', b: 'a' }[k.id]; k.lessons.forEach((l) => { if (P.ZIELE[l.id]) l.ziel = P.ZIELE[l.id]; }); });
// Empfehlung: nach den Grundlagen kommt Noten lesen bis n4 im Wechsel mit dem Hauptkurs, damit Lesen und Spielen zusammen wachsen
P.kursNow = () => {
  const haupt = P.KURSE.filter((k) => k.id !== 'n' && !k.zusatz).find((k) => P.kursPct(k) < 100), n = P.KURSE.find((k) => k.id === 'n'), g = P.KURSE[0];
  const nFrueh = n && n.lessons.slice(0, 4).filter((l) => P.s.lessons[l.id]).length < 4, alle = Object.keys(P.s.lessons).filter((x) => !g.lessons.some((l) => l.id === x)).length; // gewechselt wird erst nach den Grundlagen
  if (haupt && haupt !== g && nFrueh && alle % 2 === 1) return n;
  return haupt || P.KURSE.find((k) => P.kursPct(k) < 100) || P.KURSE[P.KURSE.length - 1];
};
