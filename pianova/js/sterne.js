// Picos Sternenreise: die dritte Karte im Kids-Bereich. Sie geht auf, wenn alle Aufgaben im Wolkenreich zwei Sterne haben (kids.js, wolkenFertig).
// Inseln = kennenlernen, Wolken = können, Sterne = selbst musizieren: Die Tasten bleiben dunkel, das Kind holt sich Hilfe mit dem Tipp-Knopf,
// wählt seine Kniffelstelle selbst und spielt den dritten Stern im Takt, in seinem Tempo.
// Feste Regel wie im Wolkenreich, geprüft in tools/sterne.py: Im Abschlusssong kommt nichts vor, was nicht vorher geübt wurde.
(() => {
  // hand: eine Sache, auf die die Hände auf diesem Planeten achten
  P.STERNE = [
    { id: 'mondtreppe', In: 'Auf der Mondtreppe', Akk: 'Die Mondtreppe', akk: 'die Mondtreppe', name: 'Mondtreppe', kurz: 'Die Hand wandert', text: 'Hier zieht deine rechte Hand um: von unten nach oben und zurück. Am Ende spielst du eine berühmte Melodie aus der Neuen Welt.', hand: 'Dein Arm trägt die Hand weiter. Die Finger müssen sich nicht strecken.', quer: [13, 32, 17], hoch: [28, 88, 33] },
    { id: 'walzerplanet', In: 'Auf dem Walzerplaneten', Akk: 'Den Walzerplaneten', akk: 'den Walzerplaneten', name: 'Walzerplanet', kurz: 'Eins, zwei, drei', text: 'Hier dreht sich alles im Dreiertakt. Am Ende spielst du den Donauwalzer mit beiden Händen.', hand: 'Links bekommt die Eins Gewicht. Zwei und drei bleiben ganz leicht.', quer: [32, 28, 17], hoch: [71, 77, 33] },
    { id: 'schattenplanet', In: 'Auf dem Schattenplaneten', Akk: 'Den Schattenplaneten', akk: 'den Schattenplaneten', name: 'Schattenplanet', kurz: 'Hell und dunkel', text: 'Hier klingt die Musik geheimnisvoll und dunkel. Am Ende spielst du die Melodie vom Schwanensee.', hand: 'Alle fünf Finger spielen gleich stark und reichen sich die Töne weiter.', quer: [51, 29, 17], hoch: [28, 65, 33] },
    { id: 'funkelplanet', In: 'Auf dem Funkelplaneten', Akk: 'Den Funkelplaneten', akk: 'den Funkelplaneten', name: 'Funkelplanet', kurz: 'Das Fis', text: 'Hier fängt ein Lied auf einem anderen Ton an, und du findest heraus, was dann fehlt. Am Ende spielst du Happy Birthday mit beiden Händen.', hand: 'Fürs Fis rückt deine Hand ein Stück näher an die schwarzen Tasten.', quer: [58, 68, 17], hoch: [71, 54, 33] },
    { id: 'sternenpost', In: 'Bei der Sternenpost', Akk: 'Die Sternenpost', akk: 'die Sternenpost', name: 'Sternenpost', kurz: 'Vom Liedblatt', text: 'Hier kommen Lieder als Brief an: Noten und Akkordzeichen. Am Ende spielst du einen ganzen Popsong vom Liedblatt.', hand: 'Deine Augen bleiben auf dem Blatt. Die Finger finden die Tasten allein.', quer: [77, 70, 17], hoch: [28, 42, 33] },
    { id: 'galaxiebuehne', In: 'Auf der Galaxiebühne', Akk: 'Die Galaxiebühne', akk: 'die Galaxiebühne', name: 'Galaxiebühne', kurz: 'Dein eigener Song', text: 'Hier schreibst du deinen eigenen Song: Akkorde, Melodie und Bauplan. Am Ende führst du ihn mit der Band auf.', hand: 'Zwischen zwei Teilen der Melodie atmet deine Hand kurz mit.', quer: [85, 28, 17], hoch: [71, 31, 33] }
  ];
  const G = P.GRIFFE_L, lied = (id) => P.SONGS.find((x) => x.id === id) || {};
  // Griffe links aus den Akkorden, in jedem Takt neu. walzer: tiefster Ton auf die Eins, die beiden anderen auf zwei und drei
  const griffe = (ch, beats = 4, pick = 0, walzer = false) => {
    let b = 0; const out = []; ch.split(/\s+/).forEach((t) => {
      const [n, d] = t.split(':'), ende = b + +(d || beats);
      while (b < ende - .01) {
        const takt = b < pick - .01 ? pick : pick + (Math.floor((b - pick) / beats + 1e-6) + 1) * beats, e = Math.min(ende, takt), len = e - b; b = e;
        if (n === '-') { out.push(`-:${len}`); continue; }
        const [a, f] = G[n].split('/'), T = a.split('+');
        out.push(walzer && len === 3 ? `${T[0]}:1/${f[0]} ${T.slice(1).join('+')}:1/${f.slice(1)} ${T.slice(1).join('+')}:1/${f.slice(1)}` : `${a}:${len}/${f}`);
      }
    }); return out.join('|');
  };
  const beide = (r, ch, { l, walzer, ...o } = {}) => ({ r, l: griffe(l || ch, o.beats, o.pick, walzer), ch, griffe: true, ...o }), links = (ch, { walzer, ...o } = {}) => ({ l: griffe(ch, o.beats, o.pick, walzer), ch, griffe: true, ...o }); // l: Akkorde links, wenn sie später einsetzen als in der Band
  // Ein vorhandenes Lied der App mit Griffen links
  const ausApp = (id, o = {}) => { const s = P.build({ ...lied(id), notes: undefined }), name = (m) => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12] + (Math.floor(m / 12) - 1); let b = 0; const r = []; s.notes.filter((n) => n.h === 'r').forEach((n) => { if (o.end && n.b >= o.end - .01) return; if (n.b > b + .01) r.push('-:' + (n.b - b)); r.push(name(n.m) + ':' + n.d); b = n.b + n.d; }); let t = 0; const ch = (s.ch || '').split(/\s+/).filter(Boolean).map((x) => { const [n, d] = x.split(':'), len = Math.min(+(d || 1), Math.max(0, (o.end || 1e9) - t)); t += len; return len > 0 ? `${n}:${len}` : ''; }).filter(Boolean).join(' '); const { end, ...rest } = o; return beide(r.join(' '), ch, { beats: s.beats, pick: s.pick, band: s.band, ...rest }); };

  /* ---------- Die Lieder ---------- */
  const LARGO = 'E4:1.5/3 G:.5/5 G:2/5|E:1.5/3 D:.5/2 C:2/1|D:1.5/2 E:.5/3 G:1.5/5 E:.5/3|D:4/2|E4:1.5/3 G:.5/5 G:2/5|E:1.5/3 D:.5/2 C:2/1|D:1.5/2 E:.5/3 D:1.5/2 C:.5/1|C:4/1', MITTE = 'A4:1.5/2 C5:.5/4 C5:2/4|B4/3 G/1 A:2/2|A/2 C5/4 B4/3 G/1|A:4/2';
  const DONAU = 'C4|C E G|G:2 -|-:3|-:2 C4|C E G|G:2 -|-:3|-:2 B3|B3 D4 A|A:2 -|-:3|-:2 B3|B3 D4 A|A:2 -|-:3|-:3';
  // Die Antworten der Geigen spielt die App in die Pausen. Melodie und Antworten nach der ABC-Notenschrift von John Chambers abgeglichen (in D-Dur, hier in C)
  const ANTWORT = [[79, 6], [76, 9], [79, 18], [77, 21], [81, 30], [77, 33], [81, 42], [76, 45]].flatMap(([m, b]) => [{ m, b, d: 1 }, { m, b: b + 1, d: 2 }]);
  const SCHWAN = 'E5:2/5 A4:.5/1 B:.5/2 C5:.5/3 D:.5/4|E:1.5/5 C:.5/3 E:1.5/5 C:.5/3|E:1.5/5 A4:.5/2 C5:.5/4 A4:.5/2 F:.5/1 C5:.5/4|A4:2/2 -:.5 D5:.5/4 C:.5/3 B4:.5/2';
  const HBG = 'D4:.75 D:.25|E D G|F#:2 D:.75 D:.25|E D A|G:2 D:.75 D:.25|D5 B4 G|F# E C5:.75 C5:.25|B4 G A|G:3', HBG_CH = '-:1 G:3 D:6 G:6 C:3 G:2 D:1 G:3';
  const S1M = 'E4:.5 E:.5 E D C|C:1.5 D:.5 C:2|E:.5 E:.5 E G E|D:3 -|E:.5 E:.5 E D C|A:1.5 G:.5 F:2|G E:.5 D:.5 C E|D:3 -', S1R = 'G4:1.5 G:.5 G E|D:1.5 D:.5 D G|E:1.5 E:.5 E C|A:2 G:2|G:1.5 G:.5 G C5|B4:1.5 A:.5 G D|E:1.5 D:.5 C E|A:1.5 G:.5 F D';
  const MENUETT = 'D5 G4:.5 A:.5 B:.5 C5:.5|D5 G4 G|E5 C:.5 D:.5 E:.5 F#:.5|G5 G4 G|C5 D:.5 C:.5 B4:.5 A:.5|B C5:.5 B4:.5 A:.5 G:.5|', MEN2 = 'F#4 G:.5 A:.5 B:.5 G:.5|A:3|', MEN3 = 'A4 B:.5 A:.5 G:.5 F#:.5|G:3';

  /* ---------- Runden: kurze Aufgaben zum Hören, Lesen und Greifen (kids.js, runden) ----------
     a 'wahl': hören und ein Bild antippen. a 'spiel': seq nacheinander spielen, jede Stelle ein Ton oder ein Griff.
     zeig: 'name' Tonnamen, 'noten' Notenblatt, 'akkord' Akkordzeichen, 'hoeren' vorspielen. suche: diese Stelle nennt Pico nicht, das Kind findet sie */
  const ton = (l) => l.map((x) => (Array.isArray(x) ? x : [x])), GR = { C: [43, 48, 52], G: [43, 47, 50], F: [45, 48, 53], Am: [45, 48, 52], D: [42, 45, 50] };
  const sp = (f, l, o = {}) => ({ a: 'spiel', f, seq: ton(l), zeig: 'name', ...o }), gr = (f, l, o = {}) => ({ a: 'spiel', f, seq: l.map((n) => GR[n]), akk: l, zeig: 'akkord', ...o });
  // Marsch und Walzer als kleine Klangbeispiele: [Töne, Schlag, Länge]
  const marsch = (t) => [0, 1].flatMap((k) => [[[48 + t], k * 4, .4], [[55 + t, 60 + t, 64 + t], k * 4 + 1, .4], [[43 + t], k * 4 + 2, .4], [[55 + t, 60 + t, 64 + t], k * 4 + 3, .4]]);
  const walzer = (t) => [0, 1, 2].flatMap((k) => [[[k === 1 ? 43 + t : 48 + t], k * 3, .8], [[55 + t, 60 + t, 64 + t], k * 3 + 1, .4], [[55 + t, 60 + t, 64 + t], k * 3 + 2, .4]]);
  const ZD = [['marsch', '🥁', 'Marsch'], ['walzer', '💃', 'Walzer']], zd = (ok, t) => ({ a: 'wahl', f: 'Marsch oder Walzer?', klang: ok === 'marsch' ? marsch(t) : walzer(t), bpm: 130, wahl: ZD, ok, gut: ok === 'marsch' ? 'Genau! Eins, zwei, eins, zwei.' : 'Genau! Eins, zwei, drei.', hin: 'Hör noch mal und klopf leise mit.' });
  const HD = [['hell', '☀️', 'Hell'], ['dunkel', '🌙', 'Dunkel']], hd = (ok, t) => { const T = (ok === 'hell' ? [48, 52, 55] : [48, 51, 55]).map((m) => m + t); return { a: 'wahl', f: 'Klingt das hell oder dunkel?', klang: [...T.map((m, i) => [[m + 12], i, 1]), [T.map((m) => m + 12), 3, 3]], bpm: 110, wahl: HD, ok, gut: ok === 'hell' ? 'Ja, das klingt hell. Man sagt dazu Dur.' : 'Ja, das klingt dunkel. Man sagt dazu Moll.', hin: 'Hör noch mal. Klingt es wie Sonne oder wie Nacht?' }; };
  const SF = [['passt', '😊', 'Passt'], ['schief', '🤪', 'Schief']], sf = (ok) => ({ a: 'wahl', f: 'Passt der letzte Ton?', klang: [[62, 0, .7], [62, .75, .2], [64, 1, .9], [62, 2, .9], [67, 3, .9], [ok === 'passt' ? 66 : 65, 4, 1.8]].map(([m, b, d]) => [[m], b, d]), bpm: 90, wahl: SF, ok, gut: ok === 'passt' ? 'Ja, das Fis passt.' : 'Gut gehört! Das war das F, es klingt hier schief.', hin: 'Hör noch mal auf den letzten Ton.' });
  const BLATT = [ // je Schritt neue kleine Melodien. Im ersten Schritt sind es Bausteine aus dem Abschlusssong
    [[60, 62, 64], [67, 69, 71, 72], [64, 64, 62, 60], [60, 62, 60, 64], [64, 64, 67, 64], [64, 62, 64, 62], [60, 69, 67, 65], [65, 67, 64, 62], [60, 64, 62], [72, 71, 69, 67]],
    [[67, 69, 71], [72, 71, 69], [60, 64, 67, 72], [69, 67, 64, 62], [65, 69, 72, 71], [64, 67, 69, 67], [62, 65, 69], [72, 69, 67, 64], [71, 67, 62], [60, 65, 69, 72]],
    [[72, 71, 72], [69, 71, 67], [64, 65, 67, 69], [60, 67, 69, 72], [71, 69, 65, 62], [67, 72, 71, 69], [62, 67, 71], [69, 72, 67, 64], [65, 64, 69], [60, 62, 67, 72]]
  ].map((l) => l.map((x, i) => sp(i ? 'Lies und spiel.' : 'Lies die Noten und spiel sie nacheinander.', x, { zeig: 'noten' })));

  /* ---------- Funksprüche: kurzes Aufwärmen mit alten Bekannten, ohne Sterne. rueck: passende alte Aufgabe für den Rückflug ---------- */
  P.FUNK = [
    { rueck: 'w-leiter', r: [sp('Die Himmelsleiter: hinauf bis zum hohen C.', [60, 62, 64, 65, 67, 69, 71, 72]), gr('Greif links F und G.', ['F', 'G'])] },
    { rueck: 'w-tuerme', r: [sp('Der Anfang von Happy Birthday.', [67, 67, 69, 67, 72, 71]), gr('Greif links C, G und wieder C.', ['C', 'G', 'C'])] },
    { rueck: 'w-schluss', r: [sp('Nieselregen auf dem A: sechs schnelle Tropfen.', [69, 69, 69, 69, 69, 69]), sp('Hör gut zu und spiel es nach.', [69, 71, 72], { zeig: 'hoeren' })] },
    { rueck: 'geburtstag', r: [sp('Happy Birthday, so wie du es kennst.', [67, 67, 69, 67, 72, 71]), sp('Finde das Fis, rechts neben dem F.', [66])] },
    { rueck: 'w-leucht', r: [sp('Lies die vier Noten.', [60, 64, 67, 65], { zeig: 'noten' }), gr('Greif links Am und F.', ['Am', 'F'])] },
    { rueck: 'antwort', r: [{ a: 'frei', f: 'Pico fragt. Antworte mit vier Tönen, die dir gefallen.', klang: [60, 62, 64, 67].map((m, i) => [[m], i, .9]), bpm: 110, n: 4 }, sp('Hör gut zu und spiel es nach.', [64, 62, 60], { zeig: 'hoeren' })] }
  ];
  // Vor den weiteren Übungen: gemischt aus Lesen und Hören
  P.funkMix = () => { const w = (l) => l[Math.floor(Math.random() * l.length)]; return { rueck: null, r: [sp('Lies die drei Noten.', w([[60, 64, 62], [67, 65, 64], [60, 62, 67], [64, 67, 65]]), { zeig: 'noten' }), sp('Hör gut zu und spiel es nach.', w([[60, 62, 64], [67, 69, 67], [64, 62, 60], [60, 64, 67]]), { zeig: 'hoeren' })] }; };

  // tempo: [Start, Ziel] für den dritten Stern im Takt. bau: der Song entsteht aus dem, was das Kind erfunden hat (kid.song)
  const x = (id, welt, o) => ({ id, welt, art: 'aufgabe', grenze: o.hand && o.hand !== 'r' ? 70 : 80, ...o });
  P.STERNENWEG = [
    x('s-umzug', 0, { t: 'Umziehen', s: 'Rechts von unten nach oben und zurück', st: '🪜', tempo: [50, 65], blatt: true, song: { r: 'C4/1 D/2 E/3 G/5|G4/1 A/2 B/3 C5/4|C5/4 B4/3 A/2 G/1|G/5 E/3 D/2 C/1|E4:1.5/3 G:.5/5 G:2/5|E:1.5/3 D:.5/2 C:2/1|A4:2/2 C5:2/4|A4:2/2 E:2/3|D:1.5/2 E:.5/3 G:1.5/5 E:.5/3|D/2 E/3 D/2 C/1|C:4/1' },
      neu: 'Deine Hand zieht um! Unten liegt der Daumen auf dem C. Oben liegt er auf dem G, und du erreichst das hohe C.', kann: 'mit der rechten Hand umziehen' }),
    x('s-mondgriffe', 0, { hand: 'l', t: 'Mondgriffe', s: 'Links F und G im Wechsel', st: '🌗', tempo: [50, 65], song: links('F:4 F:4 G:4 G:4 F:4 G:4 F:2 G:2 F:2 G:2 G:2 F:2 C:4 C:4 G:4 C:4 F:4 C:4'),
      neu: 'F und G wohnen direkt nebeneinander. Links wechselst du zwischen den beiden, manchmal sogar zweimal in einem Takt.', kann: 'links schnell zwischen F und G wechseln' }),
    x('s-mitte', 0, { hand: 'b', t: 'Hoch oben', s: 'Der Mittelteil, erst rechts, dann mit beiden Händen', st: '🌌', tempo: [50, 65], song: beide(`${MITTE}|${MITTE}`, 'F:4 G:2 F:2 F:2 G:2 F:4 F:4 G:2 F:2 F:2 G:2 F:4', { l: '-:16 F:4 G:2 F:2 F:2 G:2 F:4' }),
      neu: 'Das ist die Mitte vom neuen Lied, ganz oben auf der Treppe. Zuerst spielt die rechte Hand allein, dann kommt die linke dazu.', kann: 'oben mit beiden Händen spielen' }),
    x('s-largo', 0, { art: 'lied', hand: 'b', t: 'Aus der Neuen Welt', s: 'Eine Melodie von Antonín Dvořák', st: '🌙', tempo: [50, 65], song: beide(`${LARGO}|${MITTE}|${LARGO}`, 'C:8 G:8 C:8 G:4 C:4 F:4 G:2 F:2 F:2 G:2 F:4 C:8 G:8 C:8 G:4 C:4', { band: 'ballade', parts: [{ n: 'Unten', e: 1, b: 0, end: 32 }, { n: 'Oben', e: 1, b: 32, end: 48 }, { n: 'Wieder unten', e: 2, b: 48, end: 80 }] }),
      neu: 'Dein Abschlusssong auf der Mondtreppe! Hör ihn dir an und summ einmal leise mit. In der Mitte zieht deine Hand nach oben.', kann: 'ein langes Lied mit beiden Händen spielen' }),

    x('s-dreier', 1, { typ: 'runden', t: 'Marsch oder Walzer?', s: 'Erst hören, dann rechts den Anfang spielen', st: '🎠', runden: () => [zd('marsch', 0), zd('walzer', 0), zd('walzer', 2), zd('marsch', 5), zd('walzer', 5), sp('So beginnt der Walzer.', [60, 60, 64, 67]), sp('Und noch zweimal das G.', [64, 67, 67]), sp('Vom G zurück zum C.', [67, 67, 60, 60]), sp('Jetzt alles am Stück.', [60, 60, 64, 67, 67]), sp('Und gleich noch einmal, die ganze Zeile.', [60, 60, 64, 67, 67, 60, 60, 64, 67, 67])],
      neu: 'Ein Marsch zählt eins, zwei. Ein Walzer zählt eins, zwei, drei. Schunkel ruhig mit, dann spürst du den Unterschied.', kann: 'Marsch und Walzer unterscheiden' }),
    x('s-walzerlinks', 1, { hand: 'l', t: 'Die Walzerhand', s: 'Links: tief, hoch, hoch', st: '🎡', tempo: [75, 110], song: links('C:3 C:3 C:3 C:3 G:3 G:3 G:3 G:3 C:3 C:3 G:3 G:3 C:3 C:3', { beats: 3, walzer: true }),
      neu: 'So tanzt die linke Hand: Auf die Eins spielt der kleine Finger allein. Auf zwei und drei kommen die beiden anderen Tasten dazu.', kann: 'links einen Walzer begleiten' }),
    x('s-walzerbeide', 1, { hand: 'b', t: 'Zusammen tanzen', s: 'Rechts die zweite Hälfte, links der Walzer', st: '💃', tempo: [75, 110], song: beide('B3|B3 D4 A|A:2 -|-:3|-:2 B3|B3 D4 A|A:2 -|-:3|-:2 G4|G:2 B3|B3 D4 A|A:2 -|-:3|-:3', '-:1 G:36 C:3', { l: '-:13 G:9 G:15 C:3', beats: 3, pick: 1, walzer: true }),
      neu: 'Jetzt kommt die zweite Hälfte vom Walzer. Zuerst spielt nur rechts, dann tanzt die linke Hand mit.', kann: 'einen Walzer mit beiden Händen spielen' }),
    x('s-donau', 1, { art: 'lied', hand: 'b', t: 'An der schönen blauen Donau', s: 'Der Donauwalzer von Johann Strauss', st: '🌊', tempo: [75, 110], antwort: ANTWORT, song: beide(DONAU, '-:1 C:15 G:24 C:9', { beats: 3, pick: 1, walzer: true, band: 'walzer' }),
      neu: 'Der berühmteste Walzer der Welt! Rechts spielst du die Frage, und in deinen Pausen antworten die Geigen. Summ zuerst einmal mit.', kann: 'den Donauwalzer spielen' }),

    x('s-dunkel', 2, { typ: 'runden', t: 'Ein Ton ändert alles', s: 'Hell oder dunkel? Dann greifst du beides', st: '🌘', runden: () => [hd('hell', 0), hd('dunkel', 0), hd('dunkel', 5), hd('hell', 2), hd('dunkel', 2), gr('Greif den hellen C-Akkord.', ['C']), gr('Nur das G rückt zum A. Das ist Am.', ['Am']), gr('Von hell nach dunkel.', ['C', 'Am']), gr('Von dunkel nach hell.', ['Am', 'C']), gr('Hin und zurück.', ['Am', 'C', 'Am'])],
      neu: 'Manche Akkorde klingen hell wie die Sonne, andere dunkel wie die Nacht. Dabei ändert sich nur ein einziger Ton.', kann: 'hell und dunkel hören und greifen' }),
    x('s-schattengriffe', 2, { hand: 'l', t: 'Schattengriffe', s: 'Links Am und F im Wechsel', st: '🦇', tempo: [55, 75], song: links('Am:4 Am:4 F:4 F:4 Am:4 F:4 Am:4 Am:2 F:2 Am:4 Am:2 F:2 Am:4'),
      neu: 'Von Am zu F wandert nur ein Finger: Der Daumen rückt vom E zum F. Die anderen beiden bleiben liegen.', kann: 'links zwischen Am und F wechseln' }),
    x('s-fuenf', 2, { hand: 'b', t: 'Fünf Finger im Mondlicht', s: 'Rechts vom A bis zum hohen E', st: '🖐️', tempo: [55, 75], song: beide(`A4/1 B/2 C5/3 D/4|E:2/5 A4:2/1|E5:2/5 C:2/3|E:1.5/5 A4:.5/2 C5:.5/4 A4:.5/2 F:.5/1 C5:.5/4|${SCHWAN}|E5:2/5 A4:2/1`, 'Am:14 F:2 Am:10 F:2 Am:8', { l: '-:16 Am:10 F:2 Am:8' }),
      neu: 'Deine fünf Finger liegen auf A, B, C, D und E. Erst spielt rechts allein, dann legt links den dunklen Akkord darunter.', kann: 'schnelle Töne in Moll spielen' }),
    x('s-schwan', 2, { art: 'lied', hand: 'b', t: 'Schwanensee', s: 'Das Thema von Pjotr Tschaikowsky', st: '🦢', tempo: [55, 75], song: beide(`${SCHWAN}|${SCHWAN.split('|').slice(0, 3).join('|')}|A4:4/2`, 'Am:10 F:2 Am:14 F:2 Am:4'),
      neu: 'Ein Schwan gleitet über einen dunklen See. Links bleibt fast immer Am liegen, rechts singt die Melodie. Summ zuerst leise mit.', kann: 'das Thema aus „Schwanensee“ spielen' }),

    x('s-schief', 3, { typ: 'runden', t: 'Der schiefe Ton', s: 'Happy Birthday fängt woanders an', st: '🤪', runden: () => [sp('Erst so, wie du es kennst: ab dem G.', [67, 67, 69, 67, 72, 71]), sp('Fang jetzt beim D an. Beim Fragezeichen probierst du: Was klingt richtig?', [62, 62, 64, 62, 67, 66], { suche: 5 }), sf('schief'), sf('passt'), sp('Die erste Zeile mit dem Fis.', [62, 62, 64, 62, 67, 66]), sp('Die zweite Zeile. Sie braucht kein Fis.', [62, 62, 64, 62, 69, 67]), sp('Vom Fis zum D.', [66, 62, 62]), sp('Rund ums Fis.', [67, 66, 64]), sp('Jetzt mit geschlossenen Augen!', [62, 62, 64, 62, 67, 66]), sp('Beide Zeilen am Stück.', [62, 62, 64, 62, 67, 66, 62, 62, 64, 62, 69, 67])],
      neu: 'Ein Lied kann auf jedem Ton anfangen. Aber dann passt eine Taste plötzlich nicht mehr. Findest du heraus, welche?', kann: 'das Fis hören und finden' }),
    x('s-dgriff', 3, { hand: 'l', t: 'Der Funkelgriff', s: 'Links G, D und C', st: '💎', tempo: [60, 90], song: links('G:3 G:3 D:3 D:3 G:3 D:3 G:3 G:2 D:1 G:3 C:3 G:3 C:3 G:2 D:1 G:3', { beats: 3 }),
      neu: 'Neu ist der D-Akkord mit dem Fis ganz unten. Der Daumen bleibt auf dem D liegen, die anderen beiden rutschen.', kann: 'links G, D und C greifen' }),
    x('s-spruenge', 3, { hand: 'b', t: 'Große Funkelsprünge', s: 'Der Auftakt und der Sprung zum hohen D', st: '🚀', tempo: [60, 90], song: beide('D4:.75 D:.25|D5 B4 G|F# E C5:.75 C5:.25|B4 G A|G:2 D4:.75 D:.25|D5 B4 G|F# E C5:.75 C5:.25|B4 G A|G:3', '-:1 G:3 C:3 G:2 D:1 G:6 C:3 G:2 D:1 G:3', { l: '-:13 G:3 C:3 G:2 D:1 G:3', beats: 3, pick: 1 }),
      neu: 'Jetzt kommt der höchste Sprung: vom D bis zum hohen D. Schau vorher hin, dann springt die Hand von allein.', kann: 'große Sprünge mit beiden Händen spielen' }),
    x('s-hbg', 3, { art: 'lied', hand: 'b', t: 'Happy Birthday in G', s: 'Mit beiden Händen, zum Mitsingen', st: '🎂', tempo: [60, 90], song: beide(HBG, HBG_CH, { beats: 3, pick: 1, band: 'walzer' }),
      neu: 'In dieser Lage kann deine ganze Familie bequem mitsingen. Sing es zuerst selbst einmal, dann spielst du es mit beiden Händen.', kann: '„Happy Birthday“ zum Mitsingen begleiten' }),

    x('s-blatt', 4, { typ: 'runden', t: 'Post vom Mars', s: 'Kleine Melodien lesen, die du nicht kennst', st: '✉️', runden: (n) => BLATT[Math.min(n, 3) - 1],
      neu: 'Hier kommt Post mit Noten. Neu sind A, B und das hohe C ganz oben. Lies erst alles, dann spiel.', kann: 'Noten bis zum hohen C lesen' }),
    x('s-zeichen', 4, { typ: 'runden', t: 'Geheimzeichen', s: 'Akkordzeichen lesen und sofort greifen', st: '🔤', runden: () => [gr('Am, der dunkle Akkord.', ['Am']), gr('F.', ['F']), gr('C.', ['C']), gr('G.', ['G']), gr('Zwei Zeichen hintereinander.', ['Am', 'F']), gr('Und noch zwei.', ['C', 'G']), gr('Zurück zum Anfang.', ['G', 'Am']), gr('Vom F zum C.', ['F', 'C']), gr('Vier Akkorde. Damit gehen ganz viele Popsongs!', ['Am', 'F', 'C', 'G']), gr('Und einmal von der Mitte aus.', ['C', 'G', 'Am', 'F'])],
      neu: 'Über den Noten stehen Buchstaben. Jeder ist ein ganzer Akkord für deine linke Hand. Ein kleines m heißt: dunkel.', kann: 'Akkordzeichen lesen und greifen' }),
    x('s-zeile', 4, { hand: 'b', noten: true, t: 'Zeile für Zeile', s: 'Erst die Melodie lesen, dann die Akkorde dazu', st: '📜', tempo: [65, 95], song: beide(S1R, 'C:4 G:4 Am:4 F:4 C:4 G:4 Am:4 F:4', { l: '-:16 C:4 G:4 Am:4 F:4', band: 'pop' }),
      neu: 'So lernt man ein Lied vom Blatt: zuerst nur die Melodie. In der zweiten Zeile kommen die Akkorde dazu.', kann: 'ein Lied Zeile für Zeile vom Blatt lernen' }),
    x('s-lichter', 4, { art: 'lied', hand: 'b', noten: true, t: 'Lichter der Stadt', s: 'Ein Popsong, nur vom Liedblatt', st: '🌃', tempo: [65, 95], song: beide(`${S1M}|${S1R}`, 'Am:4 F:4 C:4 G:4 Am:4 F:4 C:4 G:4 C:4 G:4 Am:4 F:4 C:4 G:4 Am:4 F:4', { band: 'pop', parts: [{ n: 'Strophe', e: 1, b: 0, end: 32 }, { n: 'Refrain', e: 2, b: 32, end: 64 }] }),
      neu: 'Ein echtes Liedblatt, so wie es Keyboarder benutzen: oben die Akkordzeichen, darunter die Melodie. Alles davon kannst du lesen.', kann: 'einen Popsong vom Liedblatt spielen' }),

    x('s-kette', 5, { hand: 'l', bau: 'kette', t: 'Die Akkordkette', s: 'Such dir die Akkorde für deinen Song aus', st: '⛓️', tempo: [65, 90],
      neu: 'Du schreibst einen eigenen Song! Zuerst suchst du aus, wie Teil A und Teil B anfangen. Hör dir an, was dir gefällt.', kann: 'eigene Akkorde aussuchen und spielen' }),
    x('s-melodie', 5, { typ: 'erfinden', bau: 'melodie', t: 'Deine Melodie', s: 'Erfinde die Töne zu deinen Akkorden', st: '🎶',
      neu: 'Jetzt bekommt dein Song eine Melodie. Die hellen Tasten passen immer zum Akkord. Zwei Takte sind Teil A, zwei Takte sind Teil B.', kann: 'eine Melodie zu Akkorden erfinden' }),
    x('s-bauplan', 5, { bau: 'plan', t: 'Der Bauplan', s: 'A, A, B, A: So wird daraus ein Song', st: '📐', tempo: [65, 90],
      neu: 'Fast jeder Song hat einen Bauplan. Deiner heißt: A, A, B, A. Teil B hört offen auf, wie eine Frage. Teil A kommt zurück und klingt fertig.', kann: 'einen Song mit Bauplan spielen' }),
    x('s-eigen', 5, { art: 'lied', hand: 'b', bau: 'ganz', t: 'Mein Song', s: 'Acht Takte, die nur dir gehören', st: '🌟', tempo: [65, 90],
      neu: 'Das ist dein eigener Song! Links deine Akkorde, rechts deine Melodie. Niemand auf der Welt hat diesen Song vor dir gespielt.', kann: 'deinen eigenen Song spielen' })
  ];
  // Zugaben: freiwillige Lieder je Planet. Sie gehen auf, wenn dort alle drei Übungen zwei Sterne haben, und halten nichts auf
  const kids = { voegel: 'C4:1.5 E:.5 G C5|A4 C5:.5 A4:.5 G:2|F:1.5 G:.5 E C|D:2 C:2|G G F F|E G:.5 E:.5 D:2|G G F F|E G:.5 E:.5 D:2|C4:1.5 E:.5 G C5|A4 C5:.5 A4:.5 G:2|F:1.5 G:.5 E C|D:2 C:2', haeschen: 'C4 D E F|G:2 G:2|A:2 C5 A4|G:4|G F F F|F E E:2|E D D D|D C C:2|C E G:2|G E C:2', augustin: 'G4:1.5 A:.5 G:.5 F:.5|E C C|D G3 G|E4 C C|G:1.5 A:.5 G:.5 F:.5|E C C|D G3 G|C4:3|D4 G3 G|E4 C C|D G3 G|E4 C C|G:1.5 A:.5 G:.5 F:.5|E C C|D G3 G|C4:3' };
  const z = (id, welt, o) => ({ id: 'sz-' + id, welt, art: 'lied', zugabe: true, hand: 'b', grenze: 70, kann: `„${o.t}“ spielen`, ...o });
  P.STERNENWEG.push(
    z('voegel', 0, { t: 'Alle Vögel sind schon da', s: 'Hinauf bis zum hohen C', st: '🐦', tempo: [60, 90], song: beide(kids.voegel, 'C:4 F:2 C:2 F:2 C:2 G:2 C:2 C:2 G:2 C:2 G:2 C:2 G:2 C:2 G:2 C:4 F:2 C:2 F:2 C:2 G:2 C:2') }),
    z('haeschen', 0, { hand: 'r', t: 'Häschen in der Grube', s: 'Nur mit der rechten Hand', st: '🐰', tempo: [75, 110], song: { r: kids.haeschen } }),
    z('augustin', 1, { t: 'O du lieber Augustin', s: 'Ein leichter Tanz im Dreiertakt', st: '🎭', tempo: [75, 110], song: beide(kids.augustin, 'C:6 G:3 C:3 C:6 G:3 C:3 G:3 C:3 G:3 C:3 C:6 G:3 C:3', { beats: 3, walzer: true, band: 'walzer' }) }),
    z('bonnie', 1, { hand: 'r', t: 'My Bonnie', s: 'Schwerer: eine lange Melodie für rechts', st: '⛵', tempo: [80, 120], song: { r: lied('bonnie').r, ch: lied('bonnie').ch, beats: 3, pick: 1, band: 'walzer' } }),
    z('seemann', 2, { t: 'Seemannslied', s: 'Mit dem neuen Akkord Dm', st: '🏴‍☠️', tempo: [60, 95], song: ausApp('drunken', { end: 32 }) }),
    z('scarborough', 2, { hand: 'r', t: 'Scarborough Fair', s: 'Eine alte, dunkle Melodie für rechts', st: '🌿', tempo: [70, 100], song: ((s) => ({ r: s.r, beats: s.beats, pick: s.pick }))(lied('scar')) }),
    z('menuett', 3, { hand: 'r', t: 'Menuett in G', s: 'Schwerer: ein alter Tanz für rechts', st: '👑', tempo: [60, 95], song: { r: MENUETT + MEN2 + MENUETT + MEN3, ch: 'G:6 C:3 G:3 C:3 G:3 D:6 G:6 C:3 G:3 C:3 G:3 D:3 G:3', beats: 3, band: 'walzer' } }),
    z('kumbaya', 4, { noten: true, t: 'Kumbaya', s: 'Vom Liedblatt, ganz ruhig', st: '🔥', tempo: [55, 75], song: ausApp('kumbaya', { end: 33 }) }),
    z('michael', 4, { noten: true, t: 'Michael vom Liedblatt', s: 'Das kennst du, jetzt mit Akkorden', st: '🛶', tempo: [65, 95], song: ausApp('michael', { end: 34 }) }),
    z('nacht', 5, { t: 'Nachtfahrt', s: 'Ein Vorbild für deinen eigenen Song', st: '🌃', tempo: [60, 80], song: beide(lied('nacht').r, lied('nacht').ch, { band: 'pop' }) })
  );
  // wolke: dieselben drei Schritte und Sternregeln wie im Wolkenreich (kids.js). stern: dritte Karte
  P.STERNENWEG = P.STERNENWEG.map((y) => ({ wolke: true, stern: true, ...y, song: y.song && { l: '', ...y.song, bpm: y.tempo ? y.tempo[0] : 80 } }));
})();
