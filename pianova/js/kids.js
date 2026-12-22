// Kids-Modus fürs Keyboard: Schatzkarte, Lieder mit Sternen, zwei Spiele, Sticker und Tipps für Eltern.
// Sterne gibt es nur für Töne, die am echten Keyboard erkannt wurden (Mikrofon oder USB).
(() => {
  // Jeder Ton hat eine Farbe und ein Tier (C bis H). Schwarze Tasten bleiben grau.
  const COL = ['#E0574F', 0, '#E8925A', 0, '#E3BE5C', '#79B562', 0, '#4FB0BC', 0, '#8B74E8', 0, '#D46BB0'];
  const TIER = [['Chamäleon', '🦎'], 0, ['Dino', '🦕'], 0, ['Elefant', '🐘'], ['Frosch', '🐸'], 0, ['Giraffe', '🦒'], 0, ['Affe', '🐒'], 0, ['Hase', '🐇']];
  const pc = (m) => ((m % 12) + 12) % 12;
  P.KC = (m) => COL[pc(m)] || '#9CA3AF';
  P.TIER = (m) => TIER[pc(m)] || ['', ''];
  P.kidKeys = (kb, names = true) => { for (const m in kb.keys) { if (!P.isWhite(+m)) continue; const b = kb.keys[m]; b.style.setProperty('--kc', P.KC(+m)); b.lastChild.innerHTML = names ? `<b>${P.name(+m)}</b><em>${P.TIER(+m)[1]}</em>` : ''; } };

  // Vorlesen mit der deutschen Stimme des Geräts. Solange gesprochen wird, hört das Mikrofon weg.
  P.sag = (t) => {
    if (!P.s.vorlesen || typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = .92; u.pitch = 1.08;
      const v = speechSynthesis.getVoices().find((x) => /^de/i.test(x.lang)); if (v) u.voice = v;
      P.input.deaf = true; const off = () => { P.input.deaf = false; }; u.onend = u.onerror = off; setTimeout(off, 5000); speechSynthesis.speak(u);
    } catch (e) { P.input.deaf = false; }
  };

  const von = (id, o) => { const s = P.SONGS.find((x) => x.id === id) || {}; return { r: s.r, l: s.l, bpm: s.bpm, beats: s.beats, pick: s.pick, ...o }; };
  // Die Stationen der Schatzkarte, alles gemeinfrei oder für PLAY 01 geschrieben
  const ST = [
    { id: 'daumen', t: 'Daumen sagt Hallo', s: 'Zwei Tasten: C und D', st: '👍', stufe: 0, song: { r: 'C4 C C C|D D D D|C D C D|C:4', bpm: 70 } },
    { id: 'treppe', t: 'Die Treppe', s: 'Fünf Tasten rauf und runter', st: '🪜', stufe: 0, song: { r: 'C4 D E F|G:4|G F E D|C:4|C D E F|G:4|G F E D|C:4', bpm: 75 } },
    { id: 'frosch', t: 'Froschhüpfer', s: 'Über eine Taste springen', st: '🐸', stufe: 0, song: { r: 'C4 E G:2|G E C:2|C E G E|C:4|E G E G|C:4', bpm: 75 } },
    { id: 'entchen', t: 'Alle meine Entchen', s: 'Dein erstes echtes Lied', st: '🦆', stufe: 1, song: { r: 'C4 D E F|G:2 G:2|A A A A|G:4|A A A A|G:4|F F F F|E:2 E:2|D D D D|C:4', bpm: 90 } },
    { id: 'haenschen1', t: 'Hänschen klein', s: 'Mit der rechten Hand', st: '🎒', stufe: 1, song: von('haenschen', { l: '' }) },
    { id: 'lamm', t: 'Mary hat ein kleines Lamm', s: 'Drei Tasten reichen fast', st: '🐑', stufe: 1, song: von('lamm') },
    { id: 'jakob', t: 'Bruder Jakob', s: 'Ein Lied zum Kanon-Singen', st: '🔔', stufe: 1, song: von('jakob', { l: '' }) },
    { id: 'mauer', t: 'Auf der Mauer, auf der Lauer', s: 'Von C bis A, mit flinken Achteln', st: '🐞', stufe: 1, song: { r: 'C4:.5 C4:.5 C4:.5 D4:.5|E4:.5 E4:.5 E4:.5 E4:.5|D4:.5 C4:.5 D4:.5 E4:.5|C4 C4|E4:.5 E4:.5 E4:.5 F4:.5|G4:.5 G4:.5 G4:.5 G4:.5|F4:.5 E4:.5 F4:.5 G4:.5|E4 E4|G4:.5 G4:.5 G4:.5 G4:.5|A4:.5 A4:.5 A4|F4:.5 F4:.5 F4:.5 A4:.5|G4:.5 G4:.5 G4|C4:.5 C4:.5 C4:.5 D4:.5|E4:.5 E4:.5 E4:.5 E4:.5|D4:.5 C4:.5 D4:.5 E4:.5|C4 C4', bpm: 90, beats: 2 } },
    { id: 'sternlein', t: 'Weißt du, wie viel Sternlein stehen', s: 'Ein Lied für den Abend', st: '🌟', stufe: 1, song: { r: 'C4:.5 D4:.5|E4 E4 F4:.5 D4:.5|A4:.5 G4:.5 G4 E4:.5 G4:.5|G4:.5 F4:.5 F4 G4:.5 F4:.5|E4:2 C4:.5 D4:.5|E4 E4 F4:.5 D4:.5|A4:.5 G4:.5 G4 E4:.5 G4:.5|G4:.5 F4:.5 F4 G4:.5 F4:.5|E4:2 G4:.5 E4:.5|E4:.5 D4:.5 D4 A4:.5 F4:.5|F4:.5 E4:.5 E4 G4:.5 E4:.5|E4:.5 D4:.5 D4 A4:.5 F4:.5|F4:.5 E4:.5 E4 C4:.5 D4:.5|E4 E4 F4:.5 D4:.5|A4 G4 E4:.5 G4:.5|G4:.5 F4:.5 F4 G4:.5 F4:.5|E4:2', bpm: 90, beats: 3, pick: 1 } },
    { id: 'morgen', t: 'Morgen kommt der Weihnachtsmann', s: 'Mit dem A ganz oben', st: '🎅', stufe: 1, song: von('morgen', { l: '' }) },
    { id: 'ode1', t: 'Ode an die Freude', s: 'Ein Lied von Beethoven', st: '🎻', stufe: 1, song: von('ode1') },
    { id: 'haenschen2', t: 'Hänschen klein mit zwei Händen', s: 'Links spielt dazu', st: '🧸', stufe: 2, hand: 'b', song: von('haenschen') },
    { id: 'geburtstag', t: 'Happy Birthday', s: 'Zum Vorspielen beim Geburtstag', st: '🎂', stufe: 2, song: { r: 'G4:.75 G4:.25|A4 G4 C5|B4:2 G4:.75 G4:.25|A4 G4 D5|C5:2 G4:.75 G4:.25|G5 E5 C5|B4 A4 F5:.75 F5:.25|E5 C5 D5|C5:3', bpm: 90, beats: 3, pick: 1 } },
    // Weihnachts-Insel: immer offen, damit sie zum Fest etwas vorspielen kann
    { id: 'gloeckchen', t: 'Kling, Glöckchen, klingelingeling', s: 'Mit einer schwarzen Taste, dem Fis', st: '🛎️', stufe: 3, insel: true, song: { r: 'G4 E4:.5 C4:.5|G4:.25 A4:.25 G4:.25 A4:.25 G4:.5 -:.5|F4 D4:.5 G4:.5|E4 -:1|D4:.5 D4:.5 E4:.5 C4:.5|E4 D4:.5 -:.5|F4:.5 F4:.5 G4:.5 D4:.5|F4 E4:.5 -:.5|D4:.5 D4:.5 E4:.5 F#4:.5|G4 D4|E4:.5 A4:.5 G4:.5 F#4:.5|A4 G4:.5 -:.5|G4 E4:.5 F4:.5|G4:.25 A4:.25 G4:.25 A4:.25 G4:.5 -:.5|F4 D4:.5 D4:.5|C4 -:1', bpm: 80, beats: 2 } },
    { id: 'tannenbaum', t: 'O Tannenbaum', s: 'Ein Weihnachtslied im Dreiertakt', st: '🎄', stufe: 3, insel: true, tr: -5, song: von('tannen', { l: '', flat: false }) },
    { id: 'schnee', t: 'Leise rieselt der Schnee', s: 'Etwas höher, die Hand wandert mit', st: '❄️', stufe: 3, insel: true, song: { r: 'E5:2 E5 D5 E5 D5|C5:6|C5:2 A4 C5 B4 A4|G4:6|D5 C5 D5 F5 E5 D5|C5:6|D5:1.5 A4:.5 A4 B4 A4 B4|C5:6', bpm: 150, beats: 6 } },
    { id: 'ode2', t: 'Ode an die Freude mit zwei Händen', s: 'Die große Prüfung', st: '🏆', stufe: 2, hand: 'b', song: von('ode') }
  ];
  const STUFEN = ['Erste Tasten', 'Erste Lieder', 'Zwei Hände', 'Zu Weihnachten'];
  const WEG = ST.filter((x) => !x.insel);
  const GAMES = [
    { id: 'finden', t: 'Finde die Taste', s: 'Ich sage einen Ton, du findest ihn', st: '🎯' },
    { id: 'echo', t: 'Papagei-Echo', s: 'Hör zu und spiel es nach', st: '🦜' }
  ];

  // Pico, der kleine Klavier-Coach: lustig, motivierend, geduldig und ein bisschen frech
  // Je nach Lage eine andere Pose: hallo, lob, begeistert, denk (nachdenklich), jubel, tipp (Daumen hoch)
  const POSE = { tipp: 'pico-hallo.webp', hallo: 'pico-hallo.webp', lob: 'pico-lob.webp', begeistert: 'pico-begeistert.webp', denk: 'pico-denk.webp', jubel: 'pico-jubel.webp' };
  const pico = (p) => `<img src="bilder/${POSE[p] || POSE.tipp}" alt="" decoding="async">`;
  const TIPPS = [
    ['Spiel erst langsam. Schnell wird es von ganz allein.', 'tipp'],
    ['Das C findest du immer links neben den zwei schwarzen Tasten.', 'tipp'],
    ['Halte die Hand rund, als würdest du ein Ei halten. Aber nicht zerquetschen!', 'begeistert'],
    ['Falscher Ton? Passiert mir dauernd! Such einfach den richtigen.', 'denk'],
    ['Dein Daumen ist Finger 1, der kleine Finger ist Finger 5.', 'tipp'],
    ['Die schwarzen Tasten wohnen in Zweier- und Dreiergruppen. Wie kleine Inseln!', 'begeistert'],
    ['Ein neues Lied? Hör es dir erst mit „Vorspielen“ an.', 'tipp'],
    ['Ich hab Kopfhörer auf, aber ich höre trotzdem alles!', 'hallo'],
    ['Von C nach oben geht es so: C, D, E, F, G, A, H. Und dann wieder C.', 'tipp'],
    ['Eine Stelle ist schwer? Spiel sie dreimal ganz langsam. Dann klappt das.', 'denk'],
    ['E wie Elefant, G wie Giraffe. Und welches Tier wohnt auf dem A?', 'denk'],
    ['Mach mal Pause und schüttel die Hände aus. Wackel, wackel!', 'jubel'],
    ['Wetten, du schaffst heute einen Stern mehr als gestern?', 'begeistert'],
    ['Sing beim Spielen leise mit. Dann merkst du dir das Lied viel besser.', 'lob']
  ];
  let tippNr = 0;

  P.kidsInit = (ctx) => {
    const I = P.ic, K = () => P.s.kid || (P.s.kid = { stars: {}, games: {} });
    const stars = (id) => K().stars[id] || 0, gstars = (id) => K().games[id] || 0;
    const offen = (x) => { const i = WEG.indexOf(x); return !!x.insel || i <= 0 || !!K().offen || stars(WEG[i - 1].id) >= 1; };
    const fertig = () => WEG.filter((x) => stars(x.id) >= 1).length;
    const tage = () => Object.values(P.s.days).filter((s) => s >= 60).length;
    const alle = () => ST.reduce((n, x) => n + stars(x.id), 0) + GAMES.reduce((n, x) => n + gstars(x.id), 0);
    const sterne = (n, size = 20) => `<span class="ksterne" role="img" aria-label="${n} von 3 Sternen">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${I('stern', size, true)}</i>`).join('')}</span>`;
    // Sticker: einer je Lied und Spiel, dazu vier für Fleiß, ohne Druck durch Serien
    const EXTRA = [
      { st: '⭐', t: '10 Sterne', ok: () => alle() >= 10 },
      { st: '🌈', t: 'An 5 Tagen gespielt', ok: () => tage() >= 5 },
      { st: '🚀', t: '30 Minuten gespielt', ok: () => P.s.sec >= 1800 },
      { st: '💎', t: 'Der Schatz: alle Lieder', ok: () => fertig() === WEG.length }
    ];
    const album = () => [...ST.map((x) => ({ st: x.st, t: x.t, ok: stars(x.id) >= 1 })), ...GAMES.map((x) => ({ st: x.st, t: x.t, ok: gstars(x.id) >= 1 })), ...EXTRA.map((x) => ({ st: x.st, t: x.t, ok: x.ok() }))];
    const naechste = () => WEG.find((x) => offen(x) && stars(x.id) < 1) || WEG.find((x) => stars(x.id) < 3) || WEG[WEG.length - 1];

    /* ---------- Start mit Schatzkarte ---------- */
    function start() {
      const nx = naechste(), n = fertig(), name = (P.s.name || '').trim();
      const punkt = (x, nx) => { const o = offen(x), z = stars(x.id); return `<li class="${o ? '' : 'zu'}${x === nx ? ' jetzt' : ''}">${o ? `<a href="#k-lied-${x.id}">` : '<span>'}<span class="kpunkt">${o ? x.st : I('schloss', 26)}</span><span class="kname"><b>${x.t}</b>${o ? sterne(z, 16) : '<small>Noch zu</small>'}</span>${o ? '</a>' : '</span>'}</li>`; };
      const karte = WEG.map((x) => punkt(x, nx)).join(''), insel = ST.filter((x) => x.insel).map((x) => punkt(x)).join('');
      const h = new Date().getHours(), gruss = (h < 11 ? 'Guten Morgen' : h >= 18 ? 'Guten Abend' : 'Hallo') + (name ? ' ' + P.esc(name) : '') + '!';
      // Der erste Tipp passt zur Lage, danach kommen allgemeine Tipps der Reihe nach
      const lage = n === 0 ? ['Hi, ich bin Pico, dein Klavier-Coach! Wir starten mit „Daumen sagt Hallo“. Drück auf den großen Knopf!', 'hallo'] : P.input.src === 'touch' ? ['Psst! Steck dein Keyboard an, sonst kann ich deine Sterne nicht zählen.', 'denk'] : new Date().getMonth() === 11 && ST.filter((x) => x.insel).every((x) => !stars(x.id)) ? ['Bald ist Weihnachten! Wollen wir auf der Weihnachts-Insel üben?', 'begeistert'] : n === WEG.length ? ['Wow, du hast den Schatz gefunden! Jetzt jagen wir alle Sterne.', 'jubel'] : ['Hey, schön, dass du da bist! Schon ' + n + (n === 1 ? ' Station' : ' Stationen') + ' geschafft. Heute dran: „' + nx.t + '“.', 'hallo'];
      const tipps = [lage, ...TIPPS];
      const m = ctx.shell('start', `<div class="kfips"><button class="kfuchs" aria-label="Pico, noch ein Tipp">${pico(tipps[tippNr % tipps.length][1])}</button><div class="kblase" role="status"><b>${gruss}</b><p class="ktipp">${tipps[tippNr % tipps.length][0]}</p><div class="krow"><button class="kb" data-tipp>Noch ein Tipp</button><button class="kb" data-vor>${I('ton', 18)}<span>Vorlesen</span></button></div></div></div>
        <a class="card kgo" href="#k-lied-${nx.id}"><span class="kst">${nx.st}</span><span class="kt"><small>${n === WEG.length ? 'Hol dir alle Sterne' : 'Dein nächstes Lied'}</small><b>${nx.t}</b><p>${nx.s}</p></span><span class="kplay" aria-hidden="true">${I('start', 30)}</span></a>
        <div class="ksec"><h2>Deine Schatzkarte</h2><p>${n} von ${WEG.length} Stationen geschafft</p></div>
        <ol class="karte">${karte}<li class="kschatz${n === WEG.length ? ' auf' : ''}"><span><span class="kpunkt">💎</span><span class="kname"><b>Der Schatz</b><small>${n === WEG.length ? 'Gefunden!' : 'Am Ende der Karte'}</small></span></span></li></ol>
        <div class="ksec"><h2>Weihnachts-Insel</h2><p>Immer offen, zum Vorspielen am Fest</p></div>
        <ol class="karte kinsel">${insel}</ol>
        <div class="g2 kmini"><a class="card" href="#spiele"><span class="kst">🎯</span><span><b>Spiele</b><p>Tasten finden und Echo</p></span></a><a class="card" href="#sticker"><span class="kst">🦆</span><span><b>Sticker</b><p>${album().filter((x) => x.ok).length} von ${album().length} gesammelt</p></span></a></div>`);
      m.className = 'm-kids'; m.querySelector('.kgo').addEventListener('click', () => P.audio.ctx());
      const tp = m.querySelector('.ktipp'), fuchs = m.querySelector('.kfuchs');
      const weiter = () => { tippNr++; const [t, p] = tipps[tippNr % tipps.length]; tp.textContent = t; fuchs.innerHTML = pico(p); fuchs.classList.remove('hops'); void fuchs.offsetWidth; fuchs.classList.add('hops'); P.sag(tp.textContent); };
      fuchs.onclick = weiter; m.querySelector('[data-tipp]').onclick = weiter; m.querySelector('[data-vor]').onclick = () => P.sag(m.querySelector('.kblase b').textContent + ' ' + tp.textContent);
    }

    /* ---------- Alle Lieder ---------- */
    function lieder() {
      ctx.shell('lieder', `<div class="hd"><h1>Lieder</h1><p>Jedes Lied hat drei Sterne. Mit einem Stern geht die nächste Station auf.</p></div>${STUFEN.map((t, s) => `<h2 class="sec">${t}</h2><div class="g2e klist">${ST.map((x) => (x.stufe !== s ? '' : offen(x) ? `<a class="card kli" href="#k-lied-${x.id}"><span class="kst">${x.st}</span><span><b>${x.t}</b><p>${x.s}</p></span>${sterne(stars(x.id))}</a>` : `<div class="card kli zu"><span class="kst">${I('schloss', 26)}</span><span><b>${x.t}</b><p>Erst die Station davor schaffen</p></span></div>`)).join('')}</div>`).join('')}`);
    }

    /* ---------- Ein Lied spielen ---------- */
    function lied(id, o = {}) {
      const x = ST.find((y) => y.id === id); if (!x || !offen(x)) { location.hash = '#start'; return; }
      const song = P.build({ id: 'kid-' + x.id, title: x.t, by: '', lv: '', ch: '', ...x.song, notes: undefined }); if (x.tr) song.notes.forEach((n) => { n.m += x.tr; });
      const bpm = Math.max(50, Math.round(song.bpm * .8 / 5) * 5);
      ctx.app.innerHTML = '<div class="full"></div>';
      const S = P.studio(ctx.app.firstElementChild, song, { kids: true, oct: 2, hand: x.hand || 'r', bpm, flow: !!o.flow, title: x.st + ' ' + x.t, sub: o.flow ? 'Im Takt: spiel mit, wenn die Töne unten ankommen' : 'Drück die leuchtende Taste', back: () => { location.hash = '#start'; }, onDone: (pct) => ergebnis(S, x, pct) });
      ctx.setLive(S);
      P.sag(o.flow ? 'Jetzt im Takt. Drück auf Start und spiel mit.' : x.t + '. Drück die leuchtende Taste.');
    }
    function ergebnis(S, x, pct) {
      const echt = P.input.src !== 'touch', flow = S.st.flow, alt = stars(x.id);
      const neu = !echt ? 0 : flow ? (pct >= 80 ? 3 : pct >= 60 ? 1 : 0) : pct >= 95 ? 2 : pct >= 80 ? 1 : 0;
      const best = Math.max(alt, neu); K().stars[x.id] = best; P.save();
      const sticker = alt === 0 && best > 0;
      const h = !echt ? 'Toll probiert!' : neu === 3 ? 'Wow, im Takt!' : neu === 2 ? 'Super gespielt!' : neu === 1 ? 'Geschafft!' : 'Fast! Noch mal?';
      const p = !echt ? 'Sterne gibt es, wenn du auf deinem Keyboard spielst.' : pct >= 100 ? 'Alles richtig gespielt.' : `${Math.round(pct / 10)} von 10 Punkten.`;
      const spruch = !echt ? 'Toll! Jetzt noch am echten Keyboard, dann gibt es Sterne.' : neu === 3 ? 'Im Takt! Gib mir fünf!' : sticker ? 'Yeah, Station geschafft! Du bist klasse!' : neu === 2 ? 'Wow! Das klingt schon richtig gut!' : neu === 0 ? 'Fast! Die schwierige Stelle spielen wir noch mal ganz langsam. Ich warte auf dich.' : '';
      const tipp = best >= 3 ? 'Alle drei Sterne. Du bist ein echter Profi!' : best === 2 ? 'Für den dritten Stern spielst du im Takt. Traust du dich?' : best === 1 ? 'Den zweiten Stern gibt es, wenn fast alles klappt.' : 'Hör es dir mit „Vorspielen“ an und probier es noch mal.';
      S.over.className = 'over on';
      S.over.innerHTML = `<div class="card res kres">${sterne(echt ? Math.max(neu, 0) : 0, 40)}<h2>${h}</h2><p>${p}</p>${sticker ? `<div class="kneu"><span>${x.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(!echt ? 'tipp' : neu === 3 || sticker ? 'jubel' : neu === 2 ? 'begeistert' : neu === 1 ? 'lob' : 'denk')}<p>${spruch || tipp}</p></div><div class="row"><button class="btn2" data-x="karte">Zur Karte</button>${best >= 2 && !flow ? '<button class="btn2" data-x="takt">Im Takt</button>' : ''}<button class="btn" data-x="nochmal">Noch mal</button></div>${!echt ? '<button class="lnk" data-x="ein">Keyboard verbinden</button>' : ''}</div>`;
      P.sag(h + (sticker ? ' Du hast einen neuen Sticker.' : '') + ' ' + (spruch || tipp));
      S.over.onclick = (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; if (a === 'ein') { P.inputSheet(); return; } S.stop(); if (a === 'karte') location.hash = '#start'; else lied(x.id, { flow: a === 'takt' || (a === 'nochmal' && flow) }); };
    }

    /* ---------- Spiele ---------- */
    function spiele() {
      ctx.shell('spiele', `<div class="hd"><h1>Spiele</h1><p>Kurze Spiele für Ohren und Finger. Jedes hat zehn oder acht Runden.</p></div><div class="g2e klist">${GAMES.map((g) => `<a class="card kli" href="#k-spiel-${g.id}"><span class="kst">${g.st}</span><span><b>${g.t}</b><p>${g.s}</p></span>${sterne(gstars(g.id))}</a>`).join('')}</div>`);
    }
    function spiel(id) {
      const G = GAMES.find((g) => g.id === id); if (!G) { location.hash = '#spiele'; return; }
      const echo = id === 'echo', N = echo ? 8 : 10, back = () => { location.hash = '#spiele'; };
      ctx.app.innerHTML = '<div class="full"></div>'; const root = ctx.app.firstElementChild;
      root.innerHTML = `<div class="studio lite info kids kspiel"><header class="shead"><button class="back" aria-label="Zurück zu den Spielen">${I('zurueck', 22)}</button><div class="ttl"><h1>${G.st} ${G.t}</h1><p class="cnt"></p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen"></button></header><div class="stage"><div class="card say ask"></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), 60, 72, true); P.kidKeys(kb, echo);
      const ask = root.querySelector('.ask'), stat = root.querySelector('.stat'), timers = [], later = (f, ms) => timers.push(setTimeout(f, ms));
      const pool = !echo && fertig() >= 5 ? [60, 62, 64, 65, 67, 69, 71] : [60, 62, 64, 65, 67];
      let n = 0, ok = 0, q = null, hit = 0, slips = 0, lock = true;
      const rnd = (a, not) => { let m; do { m = a[Math.floor(Math.random() * a.length)]; } while (m === not && a.length > 1); return m; };
      const want = () => { if (echo) { P.input.want = [q[hit]]; } else { P.input.want = [q - 12, q, q + 12]; } P.input.size = 1; };
      const zeig = (list) => { const mk = {}; list.forEach((m) => { mk[m] = { h: 'r', c: P.KC(m) }; }); kb.mark(mk); };
      const vorspielen = () => { lock = true; P.input.deaf = true; kb.mark({}); stat.textContent = 'Hör gut zu'; q.forEach((m, i) => { later(() => { P.audio.tone(m, .55); zeig([m]); }, 300 + i * 650); later(() => kb.mark({}), 300 + i * 650 + 450); }); later(() => { P.input.deaf = false; lock = false; hit = 0; stat.textContent = 'Jetzt du!'; want(); }, 300 + q.length * 650 + 200); };
      const runde = () => {
        if (n === N) { ende(); return; } n++; slips = 0; hit = 0; kb.mark({}); root.querySelector('.cnt').textContent = 'Runde ' + n + ' von ' + N;
        if (echo) {
          const len = n <= 3 ? 2 : n <= 6 ? 3 : 4; q = []; for (let i = 0; i < len; i++) q.push(rnd([60, 62, 64, 65, 67], q[i - 1]));
          ask.innerHTML = `<p>Der Papagei spielt ${len} Töne. Spiel sie nach.</p><div class="found">${q.map(() => '<i></i>').join('')}</div><div class="row"><button class="btn2" data-hear>${I('ton', 22)}Noch mal hören</button></div>`;
          ask.querySelector('[data-hear]').onclick = () => { if (!lock) { slips++; vorspielen(); } };
          if (n === 1) { P.sag('Hör gut zu und spiel es nach.'); later(vorspielen, 1700); } else vorspielen();
        } else {
          q = rnd(pool, q); const [tier, emo] = P.TIER(q), nm = P.name(q); lock = false; stat.textContent = '';
          ask.innerHTML = `<div class="kn" style="--kc:${P.KC(q)}"><em>${emo}</em><b>${nm}</b></div><p>Finde das ${nm}, ${nm} wie ${tier}.</p>`;
          P.sag('Finde das ' + nm + '. ' + nm + ' wie ' + tier + '.'); want();
        }
      };
      const h = ({ m, on, src }) => {
        if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, 1);
        if (!on) { kb.press(m, false); return; } P.practised(); if (lock) { kb.press(m, true); return; }
        const soll = echo ? q[hit] : q, gut = pc(m) === pc(soll); kb.press(m, true, !gut);
        if (!gut) { slips++; if (echo) { stat.textContent = 'Fast! Hör noch mal.'; ask.querySelectorAll('.found i').forEach((e) => { e.className = ''; }); later(vorspielen, 700); lock = true; } else { stat.textContent = 'Das war ' + P.name(m) + '. Such weiter.'; if (slips >= 2) zeig([q]); } return; }
        if (echo) { ask.querySelectorAll('.found i')[hit].className = 'on'; hit++; if (hit < q.length) { want(); return; } }
        lock = true; if (!slips) ok++; stat.textContent = slips ? 'Richtig!' : 'Super, gleich gefunden!'; zeig(echo ? [m] : [q]); later(runde, 1000);
      };
      const ende = () => {
        lock = true; P.input.want = []; kb.mark({}); stat.textContent = '';
        const echt = P.input.src !== 'touch', neu = !echt ? 0 : echo ? (ok >= 8 ? 3 : ok >= 6 ? 2 : ok >= 4 ? 1 : 0) : (ok >= 10 ? 3 : ok >= 8 ? 2 : ok >= 6 ? 1 : 0), alt = gstars(id);
        K().games[id] = Math.max(alt, neu); P.save(); const sticker = !alt && neu;
        const t = !echt ? 'Toll gespielt!' : neu === 3 ? 'Perfekt!' : neu ? 'Gut gemacht!' : 'Fast! Noch mal?';
        ask.innerHTML = `${sterne(neu, 40)}<h2>${t}</h2><p>${ok} von ${N} gleich richtig.${!echt ? ' Sterne gibt es, wenn du auf deinem Keyboard spielst.' : ''}</p>${sticker ? `<div class="kneu"><span>${G.st}</span><b>Neuer Sticker!</b></div>` : ''}<div class="kpico">${pico(neu === 3 ? 'jubel' : neu ? 'lob' : echt ? 'denk' : 'tipp')}<p>${neu === 3 ? 'Wow, alles gleich richtig! Ich bin beeindruckt.' : neu ? 'Super! Noch eine Runde, und du knackst den nächsten Stern.' : echt ? 'Kein Problem. Übung macht den Meister, und ich übe mit dir.' : 'Am echten Keyboard gibt es Sterne. Probier es mal!'}</p></div><div class="row"><button class="btn2" data-b>Fertig</button><button class="btn" data-a>Noch mal</button></div>`;
        P.sag(t + (sticker ? ' Du hast einen neuen Sticker.' : ''));
        ask.querySelector('[data-b]').onclick = back; ask.querySelector('[data-a]').onclick = () => { n = ok = 0; q = null; runde(); };
      };
      const stop = () => { timers.forEach(clearTimeout); P.input.deaf = false; if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.save(); };
      root.querySelector('.back').onclick = back;
      const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
      P.input.handler = h; P.input.changed = ui; ctx.setLive({ stop }); P.audio.ctx();
      ask.innerHTML = `<div class="kn" style="--kc:#8B74E8"><em>${G.st}</em></div><p>${G.s}.</p><div class="row"><button class="btn" data-go>Los geht’s</button></div>`;
      ask.querySelector('[data-go]').onclick = () => { P.audio.ctx(); runde(); };
    }

    /* ---------- Sticker-Album ---------- */
    function sticker() {
      const a = album();
      ctx.shell('sticker', `<div class="hd"><h1>Deine Sticker</h1><p>${a.filter((x) => x.ok).length} von ${a.length} gesammelt. Jedes Lied und jedes Spiel bringt einen.</p></div><ul class="kalbum">${a.map((x) => `<li class="${x.ok ? 'ok' : ''}"><span>${x.ok ? x.st : '?'}</span><small>${x.t}</small></li>`).join('')}</ul>`);
    }

    /* ---------- Für Eltern ---------- */
    function eltern() {
      const sw = (k, t, s, v) => `<div class="opt"><div><b id="ko-${k}">${t}</b><p>${s}</p></div><button class="sw" role="switch" aria-labelledby="ko-${k}" aria-checked="${!!v}" data-k="${k}"></button></div>`;
      const min = Math.round(P.s.sec / 60);
      const m = ctx.shell('eltern', `<div class="hd"><h1>Für Eltern</h1><p>Einstellungen, Stand und Tipps fürs Üben mit dem Yamaha EZ-310.</p></div>
        <div class="g3 st kstand"><div class="card"><div><b>${alle()}</b><p>Sterne von ${(ST.length + GAMES.length) * 3}</p></div></div><div class="card"><div><b>${fertig()}</b><p>von ${WEG.length} Stationen</p></div></div><div class="card"><div><b>${min}</b><p>Minuten an ${tage()} Tagen</p></div></div></div>
        <section class="card opts"><h2>Einstellungen</h2><label class="opt"><div><b>Name deines Kindes</b><p>Steht auf der Startseite.</p></div><input id="kname" class="in" maxlength="30" value="${P.esc(P.s.name || '')}" placeholder="Name"></label>
        ${sw('vorlesen', 'Vorlesen', 'Die App sagt Aufgaben und Lob laut an. Braucht den Ton am iPad.', P.s.vorlesen)}
        ${sw('licht', 'Tasten am Keyboard leuchten', 'Nur per USB: die nächste Taste leuchtet am EZ-310 auf.', P.s.licht !== false)}
        ${sw('offen', 'Alle Lieder offen', 'Sonst geht die nächste Station erst mit einem Stern auf.', K().offen)}
        <div class="opt"><div><b>${P.input.state}</b><p>Fürs Sterne-Sammeln: Mikrofon oder USB-MIDI.</p></div><button class="btn2" data-in>Ändern</button></div>
        <div class="opt"><div><b>Zurück zum normalen Modus</b><p>Der Kids-Fortschritt bleibt getrennt gespeichert.</p></div><button class="btn2" data-kids="0">Wechseln</button></div></section>
        <section class="card ktips"><h2>Tipps fürs Üben</h2>
        <h3>Das EZ-310 verbinden</h3><ul><li><b>Mit USB-Kabel:</b> Kabel in die Buchse „USB TO HOST“ hinten am EZ-310, dann bei „Womit spielst du?“ USB-MIDI wählen. So erkennt die App jeden Ton genau, und am EZ-310 leuchtet die nächste Taste auf. Am MacBook geht das in Chrome. Am iPad können Safari und Chrome kein MIDI, dort öffnet ihr PLAY 01 in der kostenlosen App „Web MIDI Browser“.</li><li><b>iPad ohne Kabel:</b> PLAY 01 hört übers Mikrofon zu. Das iPad nah ans Keyboard stellen, die Lautstärke am EZ-310 auf mittel, keine Begleitung und keinen Rhythmus laufen lassen.</li><li><b>Kopfhörer:</b> Steckt ein Kopfhörer im EZ-310, hört das iPad nichts mehr. Mit Kopfhörern also nur per USB spielen.</li><li><b>Klang:</b> Vorher die PIANO-Taste drücken und Transpose auf 0 lassen, sonst passen die Töne nicht zur App.</li></ul>
        <h3>So funktionieren die Sterne</h3><ul><li><b>1 Stern:</b> Das Lied im Warte-Modus mit mindestens 80 von 100 richtigen Tönen. Damit geht die nächste Station auf.</li><li><b>2 Sterne:</b> Fast ohne Fehler, ab 95 von 100.</li><li><b>3 Sterne:</b> „Im Takt“ mit mindestens 80 von 100. Das Tempo ist dafür langsamer als im normalen Modus.</li><li><b>Nur echt gespielt:</b> Tippen auf dem Bildschirm ist zum Ausprobieren da und bringt keine Sterne. So zählt nur, was sie am Keyboard wirklich kann.</li></ul>
        <h3>Gut üben mit sieben</h3><ul><li><b>Kurz und oft:</b> Fünf bis zehn Minuten reichen. Hört auf, solange es noch Spaß macht, am besten mit einem Lied, das sie schon kann.</li><li><b>Keine Serien:</b> Es gibt bewusst keine Tage in Folge, die reißen können. Der Regenbogen-Sticker zählt einfach Tage, an denen sie gespielt hat.</li><li><b>Haltung:</b> Sitzhöhe so, dass die Unterarme etwa waagrecht liegen. Die Hand rund halten, als läge ein kleiner Ball darunter. Der Daumen ist Finger 1 und liegt auf dem C.</li><li><b>Wenn es hakt:</b> Erst „Vorspielen“ anhören, dann im Warte-Modus Ton für Ton. Die App wartet, bis die richtige Taste kommt.</li><li><b>Loben:</b> Lobt das Dranbleiben, nicht nur die Sterne. Ein „Noch mal?“ nach einem Fehler ist ein Erfolg.</li></ul>
        <h3>Farben und Tiere</h3><p>Jeder Ton hat eine Farbe und ein Tier: ${[60, 62, 64, 65, 67, 69, 71].map((x) => `<span class="ktier" style="--kc:${P.KC(x)}">${P.name(x)} ${P.TIER(x)[1]} ${P.TIER(x)[0]}</span>`).join(' ')}. Die Tiere helfen beim Merken. Wer mag, klebt kleine, ablösbare Farbpunkte vorn an die weißen Tasten von C bis H.</p>
        <h3>Was das EZ-310 selbst kann</h3><ul><li><b>Leuchttasten:</b> Mit USB-Kabel steuert PLAY 01 sie selbst. Für die eingebauten Lieder und „Keys to Success“ zeigt das EZ-310 die Tasten auch ohne App an. Gut als Abwechslung.</li><li><b>Duo-Modus:</b> Teilt die Tastatur in zwei Hälften. So könnt ihr nebeneinander spielen, jeder in seiner Hälfte.</li></ul></section>`);
      m.querySelector('#kname').oninput = (e) => { P.s.name = e.target.value.trim(); P.save(); };
      m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'licht') { P.s.licht = P.s.licht === false; b.setAttribute('aria-checked', P.s.licht); P.save(); } else if (b.dataset.k === 'vorlesen') { P.s.vorlesen = !P.s.vorlesen; b.setAttribute('aria-checked', P.s.vorlesen); P.save(); if (P.s.vorlesen) P.sag('Ich lese vor.'); } else if (b.dataset.k === 'offen') { K().offen = !K().offen; b.setAttribute('aria-checked', K().offen); P.save(); } else if ('in' in b.dataset) P.inputSheet(eltern); };
    }

    const V = { start, lieder, spiele, sticker, eltern };
    return (h) => { const x = h.match(/^k-(lied|spiel)-(.+)$/); if (x) (x[1] === 'lied' ? lied : spiel)(x[2]); else (V[h] || start)(); };
  };
})();
