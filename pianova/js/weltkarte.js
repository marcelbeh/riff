// Musikalische Weltkarte im Kids-Bereich. Fünf Welten über den vorhandenen Stationen, keine zweite Lernplattform:
// Fortschritt, Sterne und Freischaltung kommen aus kids.js (Stationen, Sterne, offen). Bilder kommen fertig von außen.
(() => {
  // Bilder: Pfade relativ zu pianova/. Nur Dateien in DA werden geladen, alle anderen zeigen einen neutralen Platzhalter.
  // Neues Bild liefern: Datei ablegen, Namen in DA eintragen und in sw.js (SHELL) ergänzen. Liste: assets/worldmap/README.md
  const A = 'assets/worldmap/';
  const ASSETS = {
    hintergrund: A + 'worldmap-background.webp',
    insel: { bandbuehne: A + 'bandbuehne.webp', schwarzeinseln: A + 'schwarzeinseln.webp', toninsel: A + 'toninsel.webp', rhythmuswald: A + 'rhythmuswald.webp', melodieberge: A + 'melodieberge.webp', akkordstadt: A + 'akkordstadt.webp', songuniversum: A + 'songuniversum.webp' },
    icon: { bandbuehne: A + 'icons/bandbuehne.webp', schwarzeinseln: A + 'icons/schwarzeinseln.webp', toninsel: A + 'icons/toninsel.webp', rhythmuswald: A + 'icons/rhythmuswald.webp', melodieberge: A + 'icons/melodieberge.webp', akkordstadt: A + 'icons/akkordstadt.webp', songuniversum: A + 'icons/songuniversum.webp' },
    pico: A + 'pico/pico-weltkarte.webp'
  };
  const DA = new Set([A + 'worldmap-background.webp', A + 'toninsel.webp', A + 'rhythmuswald.webp', A + 'melodieberge.webp', A + 'akkordstadt.webp', A + 'songuniversum.webp', ...['toninsel', 'rhythmuswald', 'melodieberge', 'akkordstadt', 'songuniversum'].map((n) => A + 'icons/' + n + '.webp'), A + 'pico/pico-weltkarte.webp', A + 'schwarzeinseln.webp', A + 'bandbuehne.webp', A + 'icons/schwarzeinseln.webp', A + 'icons/bandbuehne.webp',
    ...['wolkenhafen', 'trommelwolken', 'regenbogen', 'wolkenschloss', 'sternwarte', 'himmelsbuehne', 'pico-ballon', 'hintergrund-dunkel', 'hintergrund-hell'].map((n) => A + 'wolken/' + n + '.webp'), ...['mondtreppe', 'walzerplanet', 'schattenplanet', 'funkelplanet', 'sternenpost', 'galaxiebuehne', 'pico-rakete', 'hintergrund-dunkel', 'hintergrund-hell'].map((n) => A + 'sterne/' + n + '.webp')]);
  P.STERNE.forEach((w) => { ASSETS.insel[w.id] = A + 'sterne/' + w.id + '.webp'; }); // Sternenreise (sterne.js)
  // Wolkenreich (wolken.js): Bilder nach gleichem Muster, Namen aus der Grafik-Anweisung. Fehlt eins, steht dort eine gezeichnete Wolke mit Zeichen
  P.WOLKEN.forEach((w) => { ASSETS.insel[w.id] = A + 'wolken/' + w.id + '.webp'; });
  const HIMMEL = { dunkel: A + 'wolken/hintergrund-dunkel.webp', hell: A + 'wolken/hintergrund-hell.webp' }, BALLON = A + 'wolken/pico-ballon.webp', ALL = { dunkel: A + 'sterne/hintergrund-dunkel.webp', hell: A + 'sterne/hintergrund-hell.webp' }, RAKETE = A + 'sterne/pico-rakete.webp';
  const wolke = (cls, emo) => `<span class="${cls} wk-wolke" aria-hidden="true"><svg viewBox="0 0 200 150"><path class="fels" d="M48 92h104l-20 30-18 6-14 18-14-18-18-6z"/><path class="w1" d="M34 104a24 24 0 0 1 4-47 34 34 0 0 1 62-14 30 30 0 0 1 54 14 24 24 0 0 1 12 47z"/><path class="w2" d="M20 112a17 17 0 0 1 14-30 24 24 0 0 1 42-6 26 26 0 0 1 46 2 22 22 0 0 1 38 6 15 15 0 0 1 18 28z"/></svg><b>${emo}</b></span>`;
  const bild = (pfad, cls, alt = '') => (DA.has(pfad) ? `<img class="${cls}" src="${pfad}" alt="${alt}" decoding="async" draggable="false">` : `<span class="${cls} wk-ph" aria-hidden="true"></span>`);

  const icon = (id, cls, emo) => (emo && !DA.has(ASSETS.insel[id]) ? wolke(cls, emo) : DA.has(ASSETS.icon[id]) ? bild(ASSETS.icon[id], cls) : DA.has(ASSETS.insel[id]) ? `<span class="${cls} wk-icon-insel" aria-hidden="true"><img src="${ASSETS.insel[id]}" alt="" decoding="async" draggable="false"></span>` : bild(ASSETS.icon[id], cls));

  // Die fünf Welten. Lage auf der Karte in Prozent (x, y Mitte, w Breite), quer und hochkant getrennt
  P.WELTEN = [
    { id: 'toninsel', In: 'Auf der Toninsel', Akk: 'Die Toninsel', akk: 'die Toninsel', name: 'Toninsel', kurz: 'Töne & Tasten', text: 'Hier zeigen dir die schwarzen Tasten, wo die Töne wohnen. Zum Schluss spielst du Hänschen klein.', quer: [20, 44, 21], hoch: [66, 90, 38] },
    { id: 'rhythmuswald', In: 'Im Rhythmuswald', Akk: 'Den Rhythmuswald', akk: 'den Rhythmuswald', name: 'Rhythmuswald', kurz: 'Takt & Rhythmus', text: 'Hier spielst du im Takt: Viertel, Halbe und Achtel. Zum Schluss spielst du Bruder Jakob im Takt.', quer: [36, 25, 20], hoch: [32, 79, 38] },
    { id: 'melodieberge', In: 'In den Melodiebergen', Akk: 'Die Melodieberge', akk: 'die Melodieberge', name: 'Melodieberge', kurz: 'Melodien spielen', text: 'Hier spielst du Melodien mit Sprüngen und erfindest deine eigene. Zum Schluss: Alle meine Entchen.', quer: [52, 50, 22], hoch: [66, 67, 40] },
    { id: 'akkordstadt', In: 'In der Akkordstadt', Akk: 'Die Akkordstadt', akk: 'die Akkordstadt', name: 'Akkordstadt', kurz: 'Erste Akkorde', text: 'Hier spielt deine linke Hand: erst einzelne Töne, dann drei auf einmal. Zum Schluss: Hänschen klein mit zwei Händen.', quer: [71, 24, 20], hoch: [32, 55, 38] },
    { id: 'songuniversum', In: 'Im Songuniversum', Akk: 'Das Songuniversum', akk: 'das Songuniversum', name: 'Songuniversum', kurz: 'Ganze Songs', text: 'Hier kommen die hohen Töne und deine ersten Noten dazu. Zum Schluss spielst du Happy Birthday komplett.', quer: [87, 44, 19], hoch: [66, 43, 38] },
    // Ab v126: weitere Welten. Auf der Karte erscheinen sie erst, wenn ihr Inselbild geliefert ist; bis dahin über die Leiste darunter
    { id: 'schwarzeinseln', In: 'Auf den schwarzen Inseln', Akk: 'Die schwarzen Inseln', akk: 'die schwarzen Inseln', name: 'Schwarze Inseln', kurz: 'Schwarze Tasten', text: 'Hier entdeckst du die schwarzen Tasten: Fis, Ais und ihre Freunde. Zum Schluss spielst du ein Lied nur auf schwarzen Tasten.', quer: [66, 77, 15], hoch: [32, 31, 36] },
    { id: 'bandbuehne', In: 'Auf der Band-Bühne', Akk: 'Die Band-Bühne', akk: 'die Band-Bühne', name: 'Band-Bühne', kurz: 'Spielen mit Band', text: 'Hier spielst du mit einer echten Begleitband: Bass, Melodie und zum Schluss dein großer Auftritt.', quer: [87, 77, 15], hoch: [66, 19, 36] }
  ];

  // Texte für den kleinen Lernweg (kids.js, KLEIN). Welten ohne Stationen auf diesem Weg kommen „später“
  const KLEIN = {
    toninsel: { kurz: 'Meine ersten Lieder', text: 'Hier lernst du die Tasten kennen und spielst deine ersten Lieder. Zum Schluss sagt dein Daumen Hallo.' },
    rhythmuswald: { kurz: 'Lieder mit fünf Tasten', text: 'Hier warten heiße Brötchen und das Lämmchen auf dich. Zum Schluss summt das Bienchen.' },
    melodieberge: { kurz: 'Lieder, die alle kennen', text: 'Hier geht Hänschen auf Reisen, und der Kuckuck ruft. Zum Schluss: Alle meine Entchen.' }
  };
  // Zustand einer Welt aus den Stationen: offen, geschafft, aktiv, Fortschritt und Sterne
  // h.wolken: die zweite Karte. Dort zählt eine Aufgabe ab zwei Sternen als geübt
  const REIHE = (h) => (h.stern ? P.STERNE : h.wolken ? P.WOLKEN : P.WELTEN);
  P.weltStand = (h) => REIHE(h).map((welt, i) => {
    const alle = h.ST.filter((x) => x.welt === i && !x.frei), neu = alle.filter(h.kuer || (() => false)), weg = alle.filter((x) => !neu.includes(x)), erste = alle[0], spaeter = !erste, ab = h.wolken ? 2 : 1, w = h.wolken && spaeter ? { ...welt, text: 'Diese Insel liegt noch im Nebel. Da fliegen wir später hin.' } : !h.klein ? welt : spaeter ? { ...welt, kurz: 'Später', text: 'Da reisen wir später hin. Erst warten deine anderen Lieder auf dich.' } : { ...welt, ...KLEIN[welt.id] };
    // neu: Stationen, die erst dazukamen, als das Kind hier schon weiter war. Sie zählen nicht gegen die Welt
    const done = weg.filter((x) => h.sterne(x.id) >= ab).length, summe = weg.reduce((n, x) => n + h.sterne(x.id), 0);
    const offen = erste ? h.offen(erste) : false, geschafft = weg.length > 0 && weg.every((x) => h.sterne(x.id) >= ab);
    return { w, i, spaeter, alle, weg, offen, geschafft, done, neu: neu.length, n: weg.length, sterne: weg.length ? Math.floor(summe / weg.length) : 0, frei: h.ST.filter((x) => x.frei && x.ab === i).length, lied: alle.find((x) => x.art === 'lied') };
  });

  const stern = (n, s = 18) => `<span class="wk-st" role="img" aria-label="${n} von 3 Sternen">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${P.ic('stern', s, true)}</i>`).join('')}</span>`;
  const badge = (st) => (st.geschafft ? `<span class="wk-b ok" aria-hidden="true">${P.ic('haken', 16)}</span>` : !st.offen ? `<span class="wk-b zu" aria-hidden="true">${P.ic('schloss', 15)}</span>` : '');
  const status = (st) => (st.geschafft ? 'geschafft' : st.offen ? 'offen' : 'noch verschlossen');

  // Karte zeichnen. h: { ST, sterne(id), offen(x), aktiv (Index der Welt mit der nächsten Station), name, gesamt }
  // Auf der Karte: die fünf gezeichneten Inseln und jede weitere, sobald ihr Bild in DA steht
  const aufKarte = (st) => !!st.w.emo || st.i < 5 || DA.has(ASSETS.insel[st.w.id]);
  const angesagt = new Set(); // neue Welt nur einmal laut ansagen, nicht bei jedem Blick auf die Karte
  P.weltkarte = (host, h) => {
    const stand = P.weltStand(h), hoch = () => innerWidth < innerHeight || host.clientWidth < 700;
    let wahl = h.wahl != null ? h.wahl : h.aktiv;
    const gesehen = h.gesehen || {};
    const W = REIHE(h), hg = h.stern ? ALL : h.wolken ? HIMMEL : null, wahlKarte = h.auf ? `<div class="wk-wahl" role="group" aria-label="Welche Karte?"><a href="#weltkarte"${h.wolken ? '' : ' aria-current="page"'}>Inseln</a><a href="#wolken"${h.wolken && !h.stern ? ' aria-current="page"' : ''}>Wolken</a>${h.aufS ? `<a href="#sterne"${h.stern ? ' aria-current="page"' : ''}>Sterne</a>` : ''}</div>` : '';
    host.innerHTML = `<div class="wkarte${h.wolken ? ' wk-himmel' : ''}${h.stern ? ' wk-all' : ''}">
      ${wahlKarte}<div class="wk-kopf"><div><h1>${h.stern ? 'Picos Sternenreise' : h.wolken ? 'Picos Wolkenreich' : 'Die musikalische Weltkarte'}</h1><p>${h.stern ? 'Sechs Planeten. Du bist die Kapitänin und entscheidest, was du übst.' : h.wolken ? 'Jede Wolkeninsel hat drei Übungen und einen Abschlusssong.' : `Reise mit Pico durch ${['', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'][stand.length] || stand.length} Welten. Jede Welt hat eigene Aufgaben.`}</p></div><span class="wk-ges" aria-label="${h.gesamt} Sterne gesammelt">${P.ic('stern', 22, true)}<b>${h.gesamt}</b></span></div>
      <div class="wk-karte${h.flug ? ' wk-flug' : ''}">${hg ? (DA.has(hg.dunkel) ? bild(hg.dunkel, 'wk-bg nur-dunkel') + bild(hg.hell, 'wk-bg nur-hell') : '<span class="wk-himmelbild" aria-hidden="true"><i></i><i></i><i></i><i></i></span>') : bild(ASSETS.hintergrund, 'wk-bg')}${h.ballon ? '<button type="button" class="wk-ballon" aria-label="Ein Ballon hinter einer Wolke">🎈</button>' : ''}<svg class="wk-wege" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>
        ${stand.filter(aufKarte).map((st) => `<button class="wk-insel${st.offen ? '' : ' zu'}${st.geschafft ? ' ok' : ''}${st.i === h.aktiv ? ' aktiv' : ''}${st.offen && !gesehen[st.w.id] && st.i > 0 ? ' neu' : ''}" data-w="${st.i}" aria-label="${st.w.name}, ${st.spaeter ? (h.wolken ? 'noch im Nebel' : 'kommt später') : `${status(st)}, ${st.done} von ${st.n} Aufgaben`}" aria-pressed="${st.i === wahl}" style="--d:${st.i * -1.3}s">${st.w.emo && !DA.has(ASSETS.insel[st.w.id]) ? wolke('wk-ibild', st.w.emo) : bild(ASSETS.insel[st.w.id], 'wk-ibild')}<span class="wk-lab"><b>${st.w.name}</b>${badge(st)}${st.offen ? `<span class="wk-b wk-hin" aria-hidden="true">${P.ic('start', 15)}</span>` : ''}</span>${stern(st.sterne, 16)}</button>`).join('')}
        <div class="wk-pico">${h.stern && DA.has(RAKETE) ? bild(RAKETE, 'wk-pbild') : h.wolken && DA.has(BALLON) ? bild(BALLON, 'wk-pbild') : DA.has(ASSETS.pico) ? bild(ASSETS.pico, 'wk-pbild') : P.pico.bild(h.pose || 'hallo')}<p class="wk-sag" role="status"></p></div>
      </div>
      <div class="card wk-info" aria-live="polite"></div>
      <div class="wk-leiste" role="group" aria-label="Welten" style="--n:${stand.length}">${stand.map((st) => `<button data-w="${st.i}" class="${aufKarte(st) ? '' : 'wk-extra '}${st.offen ? '' : 'zu'}${st.geschafft ? ' ok' : ''}" aria-pressed="${st.i === wahl}">${icon(st.w.id, 'wk-icon', st.w.emo)}${badge(st)}<b>${st.w.name}</b><small>${st.w.kurz}</small></button>`).join('')}</div>
    </div>`;
    const karte = host.querySelector('.wk-karte'), svg = host.querySelector('.wk-wege'), info = host.querySelector('.wk-info'), sag = host.querySelector('.wk-sag');
    // Inseln an ihren Platz. Ragt eine samt Schild und Sternen unten hinaus (iPad hoch), rückt sie so weit hoch, dass alles zu sehen ist.
    // eng: Auf der breiten hohen Karte (iPad hoch) sind die Inseln etwas kleiner, sonst verdecken sie einander
    const lage = () => { const q = !hoch(), eng = !q && karte.clientWidth > 420 ? .8 : 1; karte.classList.toggle('hoch', !q); karte.classList.toggle('sieben', stand.filter(aufKarte).length > 5); host.querySelectorAll('.wk-insel').forEach((b) => { const [x, y, w] = W[+b.dataset.w][q ? 'quer' : 'hoch']; b.style.left = x + '%'; b.style.top = y + '%'; b.style.width = w * eng + '%'; const zuTief = b.offsetTop + b.offsetHeight / 2 + 8 - karte.clientHeight; if (zuTief > 0) b.style.top = `calc(${y}% - ${zuTief}px)`; }); wege(q); };
    // Verbindungswege: geschafft leuchtend, der nächste Weg fließt, verschlossene Wege gepunktet
    const wege = (q) => { svg.innerHTML = stand.slice(1).filter(aufKarte).map((st) => { const a = W[st.i - 1][q ? 'quer' : 'hoch'], b = st.w[q ? 'quer' : 'hoch'], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + (q ? 10 : 0), cx = q ? mx : mx + (b[0] > a[0] ? -12 : 12); const cls = stand[st.i - 1].geschafft && st.offen ? (st.geschafft ? 'ok' : 'flow') : 'zu'; return `<path class="${cls}" d="M${a[0]} ${a[1] + 4} Q${cx} ${my} ${b[0]} ${b[1] + 4}" vector-effect="non-scaling-stroke"/>`; }).join(''); };
    const zeig = (i, mitPico) => {
      wahl = i; const st = stand[i], vor = stand[i - 1];
      host.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.w === i));
      info.innerHTML = `${icon(st.w.id, 'wk-icon gross', st.w.emo)}<div class="wk-it"><h2>${st.w.name}</h2><p>${st.w.text}</p>${st.spaeter ? '' : `<div class="wk-fs"><span>Fortschritt</span><i style="--p:${st.n ? st.done / st.n * 100 : 0}%"></i><small>${st.done} / ${st.n} ${h.wolken ? 'geübt' : 'geschafft'}${st.neu ? `, ${st.neu} neu` : ''}</small></div>`}</div>${st.offen ? `<a class="btn wk-los" href="#k-welt-${st.w.id}">${P.ic('start', 22)}${h.stern ? 'Zum Planeten' : h.wolken ? 'Zur Insel' : 'Welt betreten'}</a>` : `<span class="wk-zu">${P.ic('schloss', 18)}${st.spaeter ? (h.wolken ? 'Noch im Nebel' : 'Kommt später') : `Erst ${vor ? vor.w.name : ''} ${h.wolken ? 'üben' : 'schaffen'}`}</span>`}`;
      if (mitPico !== false) { const r = P.pico.sag('world_selected', { In: st.w.In, Akk: st.w.Akk, vorAkk: vor ? vor.w.akk : '', offen: st.offen, spaeter: st.spaeter, nebel: h.wolken && st.spaeter, geschafft: st.geschafft, aktiv: i === h.aktiv }); sag.textContent = r.text; if (!DA.has(ASSETS.pico)) host.querySelector('.wk-pico img').src = 'bilder/' + P.pico.POSE[r.pose]; }
      sag.classList.toggle('geht', !!st.offen); sag.setAttribute('aria-label', sag.textContent + (st.offen ? ' Antippen, um in ' + st.w.akk + ' zu reisen.' : ''));
      if (h.onWahl) h.onWahl(i);
    };
    // Eine Insel, die schon gewählt ist, führt beim nächsten Tipp direkt hinein. Das Startzeichen am Namen zeigt das an
    host.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { const i = +b.dataset.w; if (i === wahl && stand[i].offen && b.classList.contains('wk-insel')) hin(); else zeig(i); }; });
    // Picos Sprechblase ist antippbar: sie führt in die Welt, von der Pico gerade spricht (wenn sie offen ist)
    sag.setAttribute('tabindex', '0'); sag.setAttribute('role', 'link');
    const hin = () => { const st = stand[wahl]; if (st && st.offen) location.hash = '#k-welt-' + st.w.id; };
    sag.onclick = hin; sag.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hin(); } };
    lage(); const ro = new ResizeObserver(lage); ro.observe(host);
    // Neu freigeschaltete Welt: kurz feiern und merken
    const neu = stand.find((st) => st.offen && st.i > 0 && !gesehen[st.w.id]);
    if (neu && neu.i === h.aktiv) wahl = neu.i; // Pico erzählt gleich davon, dann soll sie auch gewählt sein
    zeig(wahl, true);
    // Am iPhone passt die Karte nicht ganz ins Bild: zur gewählten Insel rollen, falls sie nicht ganz zu sehen ist (nach dem scrollTo der Seite).
    // Kein scrollIntoView: Das würde auch das Bild innerhalb der Karte verschieben
    requestAnimationFrame(() => { const b = host.querySelector(`.wk-insel[data-w="${wahl}"]`); if (!b) return; const r = b.getBoundingClientRect(), leiste = document.querySelector('nav'), n = leiste && leiste.getBoundingClientRect(), unten = n && n.top > innerHeight / 2 ? n.top : innerHeight; if (r.top < 0 || r.bottom > unten - 8) scrollBy(0, Math.min(r.top - 8, (r.top + r.bottom - unten) / 2)); });
    if (neu) { const r = P.pico.sag('world_unlocked', { In: neu.w.In }); sag.textContent = r.text; if (!DA.has(ASSETS.pico)) host.querySelector('.wk-pico img').src = 'bilder/' + P.pico.POSE[r.pose]; }
    if (neu && !h.flug && P.liestSelbst && !angesagt.has(neu.w.id)) { angesagt.add(neu.w.id); P.sag(sag.textContent); }
    if (h.flug) sag.textContent = P.pico.sag(h.stern ? 'rocket' : 'fly').text;
    { const b = host.querySelector('.wk-ballon'); if (b) b.onclick = () => { sag.textContent = P.pico.sag('balloon').text; sag.classList.remove('geht'); P.sag(sag.textContent); }; }
    if (h.merke) stand.forEach((st) => { if (st.offen) h.merke(st.w.id); });
    return { stop: () => ro.disconnect() };
  };

  // Kleine Weltenleiste, z. B. für die Startseite
  P.weltleiste = (h) => P.weltStand(h).map((st) => `<a href="#${h.stern ? 'sterne' : h.wolken ? 'wolken' : 'weltkarte'}" data-wahl="${st.i}" class="wk-mini${st.offen ? '' : ' zu'}${st.geschafft ? ' ok' : ''}${st.i === h.aktiv ? ' aktiv' : ''}">${icon(st.w.id, 'wk-icon', st.w.emo)}${badge(st)}<b>${st.w.name}</b><small>${st.spaeter ? (h.wolken ? 'Im Nebel' : 'Später') : `${st.done} / ${st.n}`}</small></a>`).join('');
  P.weltBild = (id, cls, emo) => (emo && !DA.has(ASSETS.insel[id]) ? wolke(cls, emo) : bild(ASSETS.insel[id], cls));
})();
