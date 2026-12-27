// Picos Texte, getrennt von der Logik. Je Ereignis mehrere Varianten, damit sich nichts ständig wiederholt.
// Platzhalter (der Name steht schon in der Überschrift): {name} Name des Kindes, {lied} aktuelles Lied, {n} Zahl, {ton} Tonname, {tier} Tier zum Ton, {wo} Lage der Taste
P.PICO_TEXTE = {
  begruessung_neu: ['Ich bin Pico, dein Klavier-Coach. Schön, dass du da bist! Drück auf den großen Knopf.', 'Ich bin Pico. Lass uns zusammen Klavier spielen! Wir starten mit „{lied}“.'],
  begruessung_zurueck: ['Schön, dass du wieder da bist! Heute wartet „{lied}“ auf dich.', 'Da bist du ja! Bereit für eine kleine Runde Musik?', 'Heute wartet eine Aufgabe auf dich: „{lied}“.'],
  begruessung_pause: ['Schön, dich zu sehen! Wollen wir mit etwas Leichtem anfangen?', 'Ich hab dich vermisst! Spielen wir zusammen ein Lied, das du schon kannst?'],
  begruessung_viel: ['Schon {n} Aufgaben geschafft! Heute wartet „{lied}“ auf dich.', 'Du wirst immer besser. Weiter geht es mit „{lied}“.'],
  begruessung_schatz: ['Du hast den Schatz gefunden! Jetzt sammeln wir noch alle Sterne.'],
  begruessung_special: ['{gruss}'], // Texte je Fest in kids.js (FESTE)
  ohne_keyboard: ['Psst{name}! Steck dein Keyboard an, sonst kann ich deine Sterne nicht zählen.'],

  lektion_start: ['Los geht’s! Spiel ganz in Ruhe. Jeder Ton zählt.', 'Du schaffst das! Ich warte, bis du die leuchtende Taste drückst.', 'Auf geht’s! Wenn du magst, hör es dir erst mit „Vorspielen“ an.'],
  lektion_neu: ['Das ist neu für dich! Hör es dir zuerst mit „Vorspielen“ an.', 'Heute lernen wir etwas Neues. Ganz langsam, Ton für Ton.'],
  lektion_takt: ['Jetzt im Takt! Drück auf Start und spiel mit, wenn die Töne unten ankommen.', 'Im Takt spielen ist wie tanzen. Drück auf Start!'],

  richtig_erster: ['Genau richtig!', 'Den Ton hast du ganz alleine gefunden!', 'Ja, genau so!'],
  serie: ['Du hast den Dreh raus!', 'Wow, {n} Töne am Stück richtig!', 'Du wirst immer besser!', 'Läuft bei dir!'],
  falsch: ['Fast! Probier es noch einmal.', 'Kein Problem, such den richtigen Ton.', 'Hoppla! Noch mal, ganz in Ruhe.'],
  schwierig: ['Schau mal: Das {ton} liegt {wo}.', 'Kleiner Tipp: {ton} wie {tier}. Es liegt {wo}.', 'Ich helfe dir: Das {ton} findest du {wo}.'],

  hilfe_warten: ['Ich warte, bis du die leuchtende Taste drückst. Du hast alle Zeit der Welt.'],
  hilfe_takt: ['Spiel den Ton, wenn er unten an der Taste ankommt. Zu schwer? Dann nimm „Warten“.'],
  hilfe_echo: ['Hör genau hin. Mit „Noch mal hören“ spielt dir der Papagei die Töne noch einmal vor.'],
  hilfe_lage: ['Tief ist links und brummt. Hoch ist rechts und piepst.'],
  hilfe_gruppe: ['Schau auf die schwarzen Tasten: Mal stehen zwei zusammen, mal drei. Ich zeige sie dir.'],
  hilfe_frage: ['Spiel vier Töne, die dir gefallen. Falsch gibt es hier nicht!'],
  hilfe_ton: ['Gesucht ist das {ton}, {ton} wie {tier}. Es liegt {wo}.'],
  hinweis_b: ['Such den Hasen! Auf deinem Aufkleber steht ein H. Das B liegt direkt rechts neben den drei schwarzen Tasten.'], // statt schwierig und hilfe_ton, wenn das B gesucht wird

  ende_3: ['Wahnsinn! Das war perfekt!', 'Jaaaa! Drei Sterne! Gib mir fünf!'],
  ende_2: ['Richtig stark! Du bist auf einem super Weg!', 'Wow! Das klingt schon richtig gut!'],
  ende_1: ['Gut gemacht! Beim nächsten Mal klappt noch mehr.', 'Super gemacht! Der erste Stern ist deiner.'],
  ende_0: ['Gut mitgespielt! Im Takt ist das knifflig. Es wird jedes Mal leichter.', 'Das war mutig! Wenn du magst, probier es erst im Warte-Modus.'],
  // Verhalten statt Dauerlob: besser als zuletzt, ganz allein, drangeblieben, oder lieber leichter
  besser: ['Wow, das ging heute schon viel leichter! Letztes Mal {alt}, jetzt {jetzt}.', 'Hast du das gemerkt? Du bist besser als beim letzten Mal!'],
  allein: ['Das hast du ganz alleine geschafft! Ich musste gar nicht helfen.', 'Ganz allein und fast ohne Fehler. Richtig stark!'],
  dran: ['Du hast nicht aufgegeben. Das ist richtig stark!', 'Das war knifflig, und du bist drangeblieben. Super!'],
  leichter: ['Das war knifflig. Wollen wir es zusammen etwas leichter probieren?', 'Schwierige Stellen sind ganz normal. Probieren wir es leichter?'],
  ende_tippen: ['Toll probiert! Am echten Keyboard gibt es Sterne.'],
  station_geschafft: ['Geschafft! Die nächste Aufgabe ist offen!', 'Jaaaa! Das hast du geschafft!'],

  spiel_3: ['Wow, alles gleich richtig! Ich bin beeindruckt.'],
  spiel_gut: ['Super! Noch eine Runde, und du knackst den nächsten Stern.', 'Richtig gut gemacht!'],
  spiel_0: ['Kein Problem. Übung macht den Meister, und ich übe mit dir.'],
  spiel_tippen: ['Am echten Keyboard gibt es Sterne. Probier es mal!'],

  // Wolkenreich: Entdecken, Üben, Zeigen
  schritt_ueben: ['Jetzt üben wir. Die Tasten leuchten erst, wenn du Hilfe brauchst. Schau, welcher Ton von oben kommt.'],
  schritt_zeigen: ['Zeige mir, was du kannst! Die Tasten bleiben dunkel. Lass dir ruhig Zeit.'],
  schritt_ueben_takt: ['Jetzt spielen wir im Takt, aber ganz langsam. Drück auf Start!'],
  schritt_zeigen_takt: ['Zeige mir, was du kannst! Jetzt ist der Takt etwas schneller. Drück auf Start!'],
  schritt_frei: ['Das kannst du schon! Spiel es, so oft du magst.'],
  schritt_ok1: ['Du hast alle Töne entdeckt! Jetzt üben wir mit weniger Licht.'],
  schritt_ok1_takt: ['Du hast alle Töne entdeckt! Jetzt üben wir langsam im Takt.'],
  schritt_ok2: ['Das klappt schon richtig gut! Jetzt zeige es mir ganz allein.'],
  schritt_ok3: ['Das sitzt! Das hast du dir richtig erarbeitet.'],
  schritt_noch: ['Ein paar Töne waren noch knifflig. Spiel es noch mal, ganz in Ruhe.', 'Du bist nah dran! Noch einmal, und es geht schon leichter.'],
  schritt_noch_takt: ['Der Takt ist knifflig. Zähl leise mit und probier es noch mal.'],
  schritt_warten: ['Die Töne kannst du schon! Jetzt spiel sie noch im Takt.'],
  schritt_schwer: ['Eine Stelle ist besonders knifflig. Wollen wir nur die üben?'],
  schritt_schwer_takt: ['Das ist ganz schön schnell. Probieren wir es langsamer?'],
  schritt_wieder: ['Schön gespielt! Das kannst du richtig gut.'],
  spiel_ok2: ['Richtig gut! Noch so eine Runde, dann sitzt es.'],
  spiel_noch: ['Das wird schon! Spiel noch eine Runde, ganz in Ruhe.'],
  spiel_schwer: ['Das war knifflig. Magst du eine leichtere Runde probieren?'],
  stelle_fertig: ['Super, genau so übt man! Jetzt spielen wir wieder alles.'],
  schritt_morgen: ['Das klappt schon richtig gut! Morgen zeigst du es mir ganz ohne Licht.'],
  schritt_heute_frei: ['Das übst du heute schon super. Den letzten Stern gibt es morgen, ganz ohne Licht.'],
  schritt_ohne_licht: ['Zeig mir, was du seit gestern noch weißt! Die Tasten bleiben dunkel.'],
  spiel_nur_hoeren: ['Jetzt bleiben die Tasten dunkel. Hör ganz genau hin!'],
  insel_fertig: ['Der Abschlusssong sitzt! Diese Wolkeninsel gehört jetzt dir.'],
  flug: ['Schau mal, meine Fliegerbrille! Von hier oben sieht man noch viel mehr. Fliegst du mit ins Wolkenreich?'],
  ballon: ['Psst, da oben wartet etwas auf uns. Erst schaffen wir noch alle Inseln!'],
  wolke_zu: ['Hier ist noch Nebel. Üb erst die Aufgaben, die schon leuchten.'],
  wolke_song_zu: ['Der Abschlusssong wartet, bis du alle drei Übungen ohne Licht kannst.'],
  wolke_nebel: ['Diese Insel liegt noch im Nebel. Da fliegen wir später hin.'],
  zu_spaet: ['Du hast die Töne gefunden, nur ein bisschen spät. Drück schon, wenn die Taste gerade hell wird!'],
  spaeter: ['Ein bisschen früher drücken!', 'Fast! Trau dich, etwas eher zu drücken.'],

  welt_aktiv: ['Weiter geht’s! {In} wartet deine nächste Aufgabe.', 'Hier geht deine Reise weiter. {In} warten neue Aufgaben auf dich.'],
  welt_offen: ['{In} kannst du jederzeit üben.', 'Schön hier, oder? {In} kannst du alles noch mal spielen.'],
  welt_geschafft: ['{Akk} hast du geschafft! Holst du dir noch alle Sterne?'],
  welt_zu: ['Hier ist noch zu. Schaff zuerst {vorAkk}, dann öffnet sich der Weg!'],
  welt_spaeter: ['Da reisen wir später hin. Erst spielen wir deine Lieder!'],
  aufgabe_zu: ['Hier ist noch zu. Spiel zuerst die Aufgabe, die leuchtet!'],
  welt_neu: ['Juhu, ein neuer Weg ist frei! {In} warten neue Aufgaben.'],

  tipps: [
    'Spiel erst langsam. Schnell wird es von ganz allein.',
    'Das C findest du immer links neben den zwei schwarzen Tasten.',
    'Halte die Hand rund, als würdest du ein Ei halten. Aber nicht zerquetschen!',
    'Falscher Ton? Passiert mir dauernd! Such einfach den richtigen.',
    'Dein Daumen ist Finger 1, der kleine Finger ist Finger 5.',
    'Die schwarzen Tasten wohnen in Zweier- und Dreiergruppen. Wie kleine Inseln!',
    'Ein neues Lied? Hör es dir erst mit „Vorspielen“ an.',
    'Von C nach oben geht es so: C, D, E, F, G, A, B. Und dann wieder C.',
    'Eine Stelle ist schwer? Spiel sie dreimal ganz langsam. Dann klappt das.',
    'E wie Elefant, G wie Giraffe. Und welches Tier wohnt auf dem A?',
    'Mach mal Pause und schüttel die Hände aus. Wackel, wackel!',
    'Sing beim Spielen leise mit. Dann merkst du dir das Lied viel besser.'
  ],
  // Wo liegt welche Taste? Für konkrete Hilfe statt allgemeiner Sprüche
  lage: { 0: 'direkt links neben den zwei schwarzen Tasten', 2: 'zwischen den zwei schwarzen Tasten', 4: 'direkt rechts neben den zwei schwarzen Tasten', 5: 'direkt links neben den drei schwarzen Tasten', 7: 'zwischen der ersten und zweiten der drei schwarzen Tasten', 9: 'zwischen der zweiten und dritten der drei schwarzen Tasten', 11: 'direkt rechts neben den drei schwarzen Tasten', 6: 'auf der schwarzen Taste rechts neben dem F', 1: 'auf der schwarzen Taste rechts neben dem C', 3: 'auf der schwarzen Taste rechts neben dem D', 8: 'auf der schwarzen Taste rechts neben dem G', 10: 'auf der schwarzen Taste rechts neben dem A' }
};
