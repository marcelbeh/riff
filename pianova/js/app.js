// Ansichten und Navigation
(() => {
  const D = {
    start: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', kurse: '<path d="M2 9l10-5 10 5-10 5zM6 11.500v5c3.500 3 8.500 3 12 0v-5M22 9v6"/>', songs: '<path d="M9 18V6l11-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>', werkzeuge: '<path d="M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.770-3.770a6 6 0 0 1-7.940 7.940l-6.910 6.910a2.120 2.120 0 0 1-3-3l6.910-6.910a6 6 0 0 1 7.940-7.940z"/>', uebungen: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.500"/>', fortschritt: '<path d="M5 20v-7M10 20V9M15 20V4M20 20v-9"/>', play: '<path d="M8 5v14l11-7z"/>', einstellungen: '<circle cx="12" cy="12" r="3"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/>',
    zurueck: '<path d="M15 5l-7 7 7 7"/>', karte: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>', weiter: '<path d="M9 5l7 7-7 7"/>', haken: '<path d="M5 12l5 5 9-10"/>', uhr: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>', schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', stern: '<path d="M12 3l2.800 6 6.500.700-4.900 4.400 1.400 6.500L12 17.200 6.200 20.600l1.400-6.500L2.700 9.700 9.200 9z"/>', feuer: '<path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2 3.500C12 8 12.500 5 12 2z"/>', lupe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16l4.500 4.500"/>', laden: '<path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/>', herz: '<path d="M12 20S3.500 14.500 3.500 8.800A4.500 4.500 0 0112 6.500a4.500 4.500 0 018.500 2.300C20.500 14.500 12 20 12 20z"/>', weg: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', mikro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', kabel: '<path d="M8 3v5M16 3v5M6 8h12v4a6 6 0 01-12 0zM12 18v3"/>', tipp: '<path d="M9 11V5a2 2 0 014 0v6l5 1.500c1 .3 1.500 1 1.300 2L18.500 20H10l-4-5c1-1.300 2-1 3 0z"/>', ton: '<path d="M4 10v4h4l5 4V6l-5 4zM16.500 9a4 4 0 010 6"/>', gitarre: '<path d="M20 3l-7.500 7.500M18 2.500L21.500 6M12.500 10.500c-1.500-1.500-4-1.500-5 .2-.5 1-1 1.300-2 1.500C3 12.700 2 15 3 17.500 4 20 6.500 22 9 21c2-.8 2.300-2 2.500-3 .2-1 .6-1.500 1.500-2 1.800-1 1.500-3.500-.5-5.500z"/><circle cx="8.500" cy="15.500" r="1.500"/>', keyboard: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M7.300 6v7M12 6v7M16.700 6v7M7.300 13v5M12 13v5M16.700 13v5"/>'
  };
  const F = { start2: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>', rueck: '<path d="M5 5h2.500v14H5zM20 5v14L9 12z"/>', vor: '<path d="M16.500 5H19v14h-2.500zM4 5v14l11-7z"/>' };
  P.ic = (n, s = 24, fill) => (n === 'start' ? (n = 'start2') : 0, F[n] ? `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${F[n]}</svg>` : `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D[n === 'haus' ? 'start' : n]}</svg>`);
  const I = P.ic, app = document.getElementById('app');
  // Marke PLAY 01, dieselben Dateien wie in js/logo.js
  const logo = () => `<picture><source media="(max-width:760px)" srcset="../assets/images/play01-quer.webp" width="1035" height="190"><img class="logo" src="../assets/images/play01-logo.webp" width="944" height="567" alt="" decoding="async"></picture>`;
  // Eigene Bilder: Datei nach pianova/bilder/ legen, hier den Namen eintragen, dazu in sw.js (SHELL).
  // Leer = gezeichneter Platzhalter. hero etwa 9:4, alle anderen 16:9.
  const BILD = { hero: 'hero.webp', kurse: 'kurse.webp', songs: 'songs.webp', uebungen: 'uebungen.webp', pop: 'pop.webp', klassiker: 'klassiker.webp', eigene: 'eigene.webp' };
  const KLEIN = { kurse: 1, songs: 1, uebungen: 1, pop: 1, klassiker: 1, eigene: 1 };
  const bild = (k, ersatz) => { if (!BILD[k]) return ersatz; if (!KLEIN[k]) return `<img src="bilder/${BILD[k]}" alt="" width="1400" height="612" decoding="async">`; const n = BILD[k].replace('.webp', ''); return `<img src="bilder/${n}-640.webp" srcset="bilder/${n}-640.webp 640w, bilder/${BILD[k]} 1200w" sizes="(max-width:760px) 45vw, 290px" alt="" width="1200" height="675" loading="lazy" decoding="async">`; };
  const KNAV = [['Spielen', [['start', 'Start', 'haus'], ['weltkarte', 'Weltkarte', 'karte'], ['lieder', 'Lieder', 'songs'], ['spiele', 'Spiele', 'uebungen'], ['sticker', 'Sticker', 'stern']]], ['Mehr', [['eltern', 'Für Eltern', 'einstellungen']]]];
  const NAV = P.kids ? KNAV : [['Üben', [['start', 'Start', 'haus'], ['kurse', 'Kurse'], ['songs', 'Songs', 'play'], ['uebungen', 'Trainieren'], ['werkzeuge', 'Werkzeuge']]], ['Mehr', [['einstellungen', 'Einstellungen']]]];
  // Unterseiten gehören zu einem Menüpunkt, darüber steht der Weg zurück
  const UNTER = { fortschritt: ['start', 'Start'], akkorde: ['werkzeuge', 'Werkzeuge'] };
  const hoch = (k) => `<a class="zur" href="#${UNTER[k][0]}"><span aria-hidden="true">‹</span> ${UNTER[k][1]}</a>`;
  // Profilknopf und, nur wer beide Instrumente spielt, der Schalter
  const WR = window.WER;
  const swt = () => (WR ? WR.zeile() : '') + (P.beide ? '<div class="instr" role="group" aria-label="Instrument"><a href="../">Gitarre</a><span aria-current="true">Keyboard</span></div>' : '');
  let live = null;
  const shell = (cur, html) => {
    app.innerHTML = `<div class="shell"><aside class="${P.beide ? 'mit-instr' : ''}"><a class="brand" href="#start" aria-label="PLAY 01, Keyboard">${logo()}</a>${swt()}<nav aria-label="Hauptmenü">${NAV.map(([g, l]) => `<div class="grp"><span>${g}</span>${l.map(([k, t, i]) => `<a href="#${k}" class="n-${k}"${k === (!P.kids && UNTER[cur] ? UNTER[cur][0] : cur) ? ' aria-current="page"' : ''}>${k === 'songs' && !P.kids ? `<i class="pill">${I(i || k, 20)}</i>` : I(i || k, 20)}<span>${t}</span></a>`).join('')}</div>`).join('')}</nav><a class="gear" href="#${P.kids ? 'eltern' : 'einstellungen'}" aria-label="${P.kids ? 'Für Eltern' : 'Einstellungen'}">${I('einstellungen', 22)}</a></aside><main class="m-${cur}">${html}</main></div>`;
    return app.querySelector('main');
  };
  const cover = (s) => {
    const a = s.notes.filter((n) => n.b < 32).slice(0, 90), end = Math.max(...a.map((e) => e.b + e.d)), lo = Math.min(...a.map((e) => e.m)), hi = Math.max(...a.map((e) => e.m)), k = 216 / end;
    return `<svg class="cov" viewBox="0 0 240 104" preserveAspectRatio="none" aria-hidden="true">${a.map((e) => `<rect x="${(12 + e.b * k).toFixed(1)}" y="${(88 - (e.m - lo) / Math.max(10, hi - lo) * 76).toFixed(1)}" width="${Math.max(3, e.d * k - 2).toFixed(1)}" height="7" rx="3" fill="var(--note-${e.h})"/>`).join('')}</svg>`;
  };
  const ring = (p, s = 104) => `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 100 100" role="img" aria-label="${p} Prozent"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B5CF6"/><stop offset=".5" stop-color="#C44BB0"/><stop offset="1" stop-color="#E8905A"/></linearGradient></defs><circle cx="50" cy="50" r="42" fill="none" stroke="var(--ton-2)" stroke-width="10"/>${p ? `<circle cx="50" cy="50" r="42" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${p * 2.639} 263.9" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="57" text-anchor="middle" font-size="20" font-weight="700" fill="var(--schrift)">${p} %</text></svg>`;
  const songAll = () => [...P.SONGS.map((s) => P.build(s)), ...P.s.own.map((o) => P.own.get(o.id)).filter(Boolean)];
  const learned = () => songAll().filter((s) => (P.s.songs[s.id] || {}).done).length;

  /* ---------- Start ---------- */
  // Gezeichnete Platzhalter, bis eigene Bilder da sind
  const tasten = (n, an = {}) => { let w = '', b = ''; for (let i = 0; i < n; i++) { w += `<rect x="${i * 34 + 1}" width="32" height="170" rx="3" fill="${an[i] || 'url(#kw)'}"/>`; if (![2, 6].includes(i % 7) && i < n - 1) b += `<rect x="${23.8 + i * 34}" width="20.400" height="105" rx="3" fill="url(#kb)"/>`; } return w + b; };
  const TON = '<defs><linearGradient id="kw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33212A"/><stop offset=".5" stop-color="#EDB48F"/><stop offset="1" stop-color="#F5F2ED"/></linearGradient><linearGradient id="kb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040404"/><stop offset="1" stop-color="#231D2A"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#D8895A" stop-opacity=".5"/><stop offset="1" stop-color="#D8895A" stop-opacity="0"/></radialGradient><radialGradient id="gp"><stop offset="0" stop-color="#7C4DE0" stop-opacity=".45"/><stop offset="1" stop-color="#7C4DE0" stop-opacity="0"/></radialGradient></defs>';
  const HERO = `<svg viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice">${TON}<ellipse cx="640" cy="200" rx="420" ry="300" fill="url(#gp)"/><ellipse cx="720" cy="330" rx="380" ry="200" fill="url(#gl)"/><g transform="matrix(1.450 -.24 -.62 .98 190 400)">${[[2, 60, 120, 'l'], [4, 200, 90, 'l'], [6, 40, 70, 'r'], [7, 140, 100, 'r'], [9, 30, 150, 'r'], [11, 220, 80, 'r'], [12, 70, 110, 'r'], [14, 170, 120, 'l'], [16, 50, 90, 'r']].map(([i, y, h, c]) => `<rect x="${i * 34 + 4}" y="${-y - h}" width="26" height="${h}" rx="7" fill="${P.COL[c]}" opacity="${(1 - y / 330).toFixed(2)}"/>`).join('')}<rect x="-20" y="-12" width="700" height="9" fill="#D8895A"/>${tasten(19, { 2: '#D8895A', 6: '#8B5CF6', 9: '#8B5CF6' })}</g></svg>`;
  const ART = {
    kurse: `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">${TON}<rect width="320" height="180" fill="#17141D"/><ellipse cx="160" cy="70" rx="200" ry="90" fill="url(#gl)"/><g transform="translate(-9 62)">${tasten(10, { 2: '#8B5CF6', 4: '#8B5CF6', 6: '#8B5CF6' })}</g></svg>`,
    songs: `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#17141D"/>${[[20, 96, 60, 'l'], [92, 120, 60, 'l'], [164, 104, 60, 'l'], [236, 128, 60, 'l'], [20, 60, 26, 'r'], [54, 48, 26, 'r'], [92, 36, 44, 'r'], [146, 48, 26, 'r'], [182, 60, 26, 'r'], [218, 30, 26, 'r'], [252, 42, 48, 'r']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="9" rx="4.500" fill="${P.COL[c]}"/>`).join('')}</svg>`,
    uebungen: '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#17141D"/><g fill="none" stroke-width="9"><circle cx="160" cy="90" r="66" stroke="#372D44"/><circle cx="160" cy="90" r="43" stroke="#7C4DE0"/><circle cx="160" cy="90" r="20" stroke="#D8895A"/></g></svg>'
  };
  const week = () => {
    const d = new Date(), o = (d.getDay() + 6) % 7, t = P.day(), l = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((n, i) => { const k = P.day(new Date(d.getFullYear(), d.getMonth(), d.getDate() - o + i)); return { n, now: k === t, sec: P.s.days[k] || 0, on: P.didDay(k) }; }), max = Math.max(600, ...l.map((x) => x.sec));
    return { min: Math.round(l.reduce((a, x) => a + x.sec, 0) / 60), html: l.map((x) => `<li class="${x.now ? 'today' : ''}${x.on ? ' on' : ''}"><i style="height:${Math.max(4, x.sec / max * 64).toFixed(0)}px"></i>${x.n}</li>`).join('') };
  };
  function start() {
    const k = P.kursNow(), kz = P.zaehlt(k), li = kz.find((l) => !P.s.lessons[l.id]) || k.lessons[0], last = P.s.last, lastSong = last && last.t === 'song' && P.song(last.id), st = P.streak(), did = P.didDay(P.day()), w = week();
    const hand = { l: 'Linke Hand', r: 'Rechte Hand', b: 'Beide Hände' }, me = stufe(), sg = lastSong || P.SONGS.find((x) => x.st === me && !(P.s.songs[x.id] || {}).done) || P.SONGS[0];
    const ub = [...RUN, ...DR], ue = ub.find((x) => P.s.drills[x.id] == null) || ub[new Date().getDate() % ub.length];
    const rows = [
      { art: 'kurs', ic: 'kurse', href: '#lektion-' + li.id, t: li.title, s: k.title + ', ' + li.sub, r: 'Kurs' },
      { art: 'song', ic: 'songs', href: '#song-' + sg.id, t: sg.title, s: lastSong ? hand[last.hand] || 'Zuletzt gespielt' : 'Passt zu deiner Stufe', r: lastSong ? last.pct + ' %' : 'Song' },
      { art: 'uebung', ic: 'uebungen', href: '#uebung-' + ue.id, t: ue.title, s: ue.sub, r: 'Übung' }
    ];
    // Wiederholen: eine geschaffte Lektion, deren Abstand abgelaufen ist (4, 10, dann 30 Tage), oder sie wurde heute schon wiederholt
    const wl = P.faellig(); if (wl || P.heuteHat('wdh')) rows.push({ art: 'wdh', ic: 'kurse', href: wl ? '#lektion-' + wl.l.id : '#kurse', t: wl ? wl.l.title : '', s: wl ? 'Wiederholen, damit es sitzt' : '', r: 'Wiederholen' });
    // Tagesplan: die Minuten verteilen sich auf Kurs, Song und Übung. Erledigtes bekommt einen Haken und rückt nach hinten.
    const plan = [10, 15, 20, 30, 45, 60].includes(P.s.plan) ? P.s.plan : 20, ANT = { kurs: .45, song: .35, uebung: .2 };
    const mw = rows.some((x) => x.art === 'wdh') ? Math.max(2, Math.round(plan * .1)) : 0, mk = Math.round(plan * ANT.kurs) - mw, ms = Math.round(plan * ANT.song), MIN = { kurs: mk, song: ms, wdh: mw, uebung: Math.max(2, plan - mk - ms - mw) };
    rows.forEach((x) => { x.min = MIN[x.art]; x.ok = P.heuteHat(x.art); if (x.ok && P.heuteWas(x.art)) x.t = P.heuteWas(x.art); });
    if (lastSong) rows.unshift(rows.splice(1, 1)[0]);
    const offen = rows.filter((x) => !x.ok), alles = !offen.length, pk = P.s.punkt, go = pk ? { href: pk.h, t: `${pk.t}, ${pk.wo}` } : offen[0] || rows[0], n = kz.filter((l) => P.s.lessons[l.id]).length;
    shell('start', `<header class="hero"><div class="hin"><h1>Hallo${WER.eigen ? ` <b>${P.esc(P.s.name)}!</b>` : '!'}</h1><p>${alles ? 'Für heute ist dein Plan geschafft.' : P.grussSatz(P.verlauf())}</p><a class="go" href="${go.href}"><i>${I('start', 24)}</i><span><b>${pk ? 'Weiter' : last || Object.keys(P.s.lessons).length ? 'Weiterlernen' : 'Jetzt starten'}</b><small>${P.esc(go.t)}</small></span>${I('weiter', 22)}</a><a class="geraetknopf" href="handbuch.html#knoepfe"><i aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2.5"/><circle cx="6.4" cy="8.4" r="1.4"/><path d="M11 8.4h2M16.5 8.4h2M2 12.500h20M7 12.500V20M12 12.500V20M17 12.500V20"/></svg></i><span><b>Dein Yamaha EZ-310</b><small>Was macht welcher Knopf?</small></span>${I('weiter', 22)}</a></div><div class="pic" aria-hidden="true">${bild('hero', HERO)}</div></header>
      <div class="body"><div class="cols"><section class="heute"><div class="bh"><h2>Heute</h2><span>${alles ? 'Alles geschafft' : `${offen.reduce((n, x) => n + x.min, 0)} Min.`}</span></div><div class="plan" role="group" aria-label="Wie lange übst du heute?">${[10, 15, 20, 30, 45, 60].map((m) => `<button type="button" data-plan="${m}" aria-pressed="${m === plan}">${m === 60 ? '1 Std.' : m + ' Min.'}</button>`).join('')}</div>${[...offen, ...rows.filter((x) => x.ok)].map((x, i) => `<a class="nrow${x.ok ? ' ok' : !i ? ' now' : ''}" href="${x.href}"><span class="or">${I(x.ok ? 'haken' : x.ic, 24)}</span><span class="t"><b>${P.esc(x.t)}</b><small>${x.ok ? 'Heute geschafft' : P.esc(x.s)}</small></span><span class="r">${x.ok ? x.r : x.min + ' Min.'}</span>${I('weiter', 20)}</a>`).join('')}${alles ? '<p class="heute-fertig">Für heute ist dein Plan geschafft. Alles Weitere ist Zugabe.</p>' : ''}</section>
      <div class="side"><a class="card" href="#kurse"><div class="bh"><h2>Dein Kurs</h2><span>${n} von ${kz.length} Lektionen</span></div><div class="segs">${kz.map((l) => `<i class="${P.s.lessons[l.id] ? 'on' : l === li ? 'nx' : ''}"></i>`).join('')}</div><p>${k.title}</p></a>
      <a class="card" href="#fortschritt"><div class="bh"><h2>Deine Woche</h2><span>${w.min} Min.</span></div><ul class="wk">${w.html}</ul><p>${st ? `${st === 1 ? '1 Tag' : st + ' Tage'} in Folge${did ? '' : ', heute noch üben'}` : 'Heute ist ein guter Tag zum Anfangen.'}</p></a></div></div>
      <div class="g3">${[['kurse', 'Kurse', 'Schritt für Schritt von null'], ['songs', 'Songs', 'Von der ersten Taste bis zum Song'], ['uebungen', 'Trainieren', 'Zwei Minuten zwischendurch']].map(([h, t, x]) => `<a class="tile" href="#${h}"><span class="pic" aria-hidden="true">${bild(h, ART[h])}</span><b>${t}</b><small>${x}</small></a>`).join('')}</div></div>`);
    const pl = app.querySelector('.plan'); if (pl) pl.onclick = (e) => { const b = e.target.closest('[data-plan]'); if (!b) return; P.s.plan = +b.dataset.plan; P.save(); start(); };
  }

  /* ---------- Kurse ---------- */
  function kurse() {
    const next = P.zaehlt(P.kursNow()).find((l) => !P.s.lessons[l.id]);
    shell('kurse', `<div class="hd"><h1>Kurse</h1><p>Kurze Lektionen, eine nach der anderen.</p></div>${P.KURSE.map((k, i) => `${k.zusatz && !P.KURSE[i - 1].zusatz ? '<div class="hd"><h2>Zusatz</h2><p>Für später: links Bass, rechts Akkorde. Gut zum Singen, zur Gitarre oder am Klavier.</p></div>' : ''}<section class="card kurs"><header>${ring(P.kursPct(k), 72)}<div><h2>${k.title}</h2><p>${k.sub}</p>${k.needs && P.kursPct(P.KURSE.find((x) => x.id === k.needs)) < 100 ? `<p class="needs">Setzt voraus: ${P.KURSE.find((x) => x.id === k.needs).title}</p>` : ''}</div></header><ol>${k.lessons.map((l, i) => { const d = P.s.lessons[l.id]; return `<li><a href="#lektion-${l.id}"${l === next ? ' class="nx"' : ''}><span class="no ${d ? 'on' : ''}">${d ? I('haken', 18) : i + 1}</span><span><b>${l.title}</b><small>${l.sub}</small></span>${I('weiter', 20)}</a></li>`; }).join('')}</ol></section>`).join('')}`);
  }
  function lektion(id) {
    const L = P.lesson(id); if (!L) { location.hash = '#kurse'; return; }
    app.innerHTML = '<div class="full" id="lk"></div>'; const root = app.firstElementChild, alt = P.punktFuer('#lektion-' + id); let i = alt && alt.i > 0 && alt.i < L.l.steps.length ? alt.i : 0, cur = null, fertig = false;
    const dots = () => `<div class="dots" aria-label="Schritt ${i + 1} von ${L.l.steps.length}">${L.l.steps.map((_, j) => `<i class="${j < i ? 'was' : j === i ? 'on' : ''}"></i>`).join('')}</div>`;
    const back = () => { location.hash = '#kurse'; };
    const nextStep = () => { i++; if (i < L.l.steps.length) step(); else done(); };
    const stopCur = () => { if (cur) cur.stop(); cur = null; };
    live = { stop: stopCur, punkt: () => (i && !fertig ? { t: L.l.title, wo: `Schritt ${i + 1} von ${L.l.steps.length}`, d: { i } } : null), halte: () => { if (cur && cur.halte) cur.halte(); } };
    // Erklärkarte über leuchtenden Tasten
    const panel = (s, body, keys, handler, btn) => {
      stopCur(); const w = root.clientWidth || innerWidth, small = w < 620, all = keys.length ? keys : [{ m: 60 }], [lo, hi] = P.range(all, small ? 2 : 3);
      root.innerHTML = `<div class="studio lite info"><header class="shead"><button class="back" aria-label="Zurück zu den Kursen">${I('zurueck', 22)}</button><div class="ttl"><h1>${L.l.title}</h1><p>${L.k.title}</p></div>${dots()}${WR ? WR.mini() : ''}</header><div class="stage"><div class="card say"><h2>${s.h}</h2><p>${s.p}</p>${body || ''}<div class="row">${btn}</div></div></div><div class="glow"></div><div class="keys"></div></div>`;
      const kb = P.kbd(root.querySelector('.keys'), lo, hi, P.s.keyNames); const m = {}; keys.forEach((k) => { m[k.m] = k; }); kb.mark(m);
      const h = (e) => { if (e.src !== 'mic' && e.on && (e.src !== 'midi' || P.s.echo)) P.audio.tone(e.m, 1.2); if (e.on) P.practised(); kb.press(e.m, e.on, handler && e.on ? handler(e.m, kb) === false : false); };
      P.input.handler = h; P.input.want = []; P.input.size = 1; cur = { stop() { if (P.input.handler === h) P.input.handler = null; } };
      root.querySelector('.back').onclick = back; const cv = root.querySelector('.say canvas'); if (cv) { const dr = () => P.sheet.board(cv, s.sheet, true, s.clef); requestAnimationFrame(dr); if (document.fonts) document.fonts.ready.then(dr); } return kb;
    };
    // Haltung: Person am Keyboard (haltung.js), wird erst hier geladen
    const haltung = (s) => {
      stopCur(); let a = null, weg = false; const ende = i === L.l.steps.length - 1;
      root.innerHTML = `<div class="studio lite hal-seite"><header class="shead"><button class="back" aria-label="Zurück zu den Kursen">${I('zurueck', 22)}</button><div class="ttl"><h1>${s.h}</h1><p>${L.l.title}</p></div>${dots()}${WR ? WR.mini() : ''}</header><div class="hal-host"></div><footer class="hal-fuss">${i ? '<button class="btn2" data-vor>Zurück</button>' : ''}<button class="btn" data-next>${ende ? 'Lektion abschließen' : 'Weiter'}</button></footer></div>`;
      root.querySelector('.back').onclick = back; root.querySelector('[data-next]').onclick = nextStep; const v = root.querySelector('[data-vor]'); if (v) v.onclick = () => { i--; step(); };
      const host = root.querySelector('.hal-host'); cur = { stop() { weg = true; if (a) a.stop(); } };
      import('./haltung.js').then((H) => { if (!weg) a = H.schritt(host, s.thema); }).catch(() => { if (!weg) host.innerHTML = '<p class="hal-lade">Diese Seite ließ sich nicht laden. Prüf kurz die Verbindung.</p>'; });
    };
    function step() {
      const s = L.l.steps[i];
      if (s.t === 'haltung') { haltung(s); return; }
      if (s.t === 'info') { panel(s, s.sheet ? '<canvas class="brd" role="img" aria-label="Noten"></canvas>' : '', s.keys, null, `${s.keys.length > 1 ? `<button class="btn2" data-hear>${I('ton', 22)}Anhören</button>` : ''}<button class="btn" data-next>Weiter</button>`); root.querySelector('[data-next]').onclick = nextStep; const h = root.querySelector('[data-hear]'); if (h) h.onclick = () => { const ch = s.keys.length === 3 && s.keys.every((k) => k.f); s.keys.forEach((k, j) => setTimeout(() => P.audio.tone(k.m, ch ? 1.6 : .7), ch ? 0 : j * 420)); }; return; }
      if (s.t === 'find') {
        const got = new Set(); const kb = panel(s, `<div class="found">${Array(s.n).fill('<i></i>').join('')}</div>`, [{ m: 48 }, { m: 72 }], (m) => { if (m % 12 !== s.pc) { root.querySelector('.say p').textContent = 'Das war ' + P.name(m) + '. Such die zwei schwarzen Tasten, dann eins links davor.'; P.right(false); return false; } if (!got.has(m)) { got.add(m); P.right(true); const mk = {}; got.forEach((x) => { mk[x] = { h: 'r' }; }); kb.mark(mk); root.querySelectorAll('.found i')[got.size - 1].className = 'on'; root.querySelector('.say p').textContent = got.size < s.n ? 'Genau. Noch ' + (s.n - got.size) + '.' : 'Alle gefunden!'; if (got.size === s.n) { const b = root.querySelector('[data-next]'); b.hidden = false; } } return true; }, '<button class="btn" data-next hidden>Weiter</button>');
        kb.mark({}); if (!P.s.keyNames) { /* ohne Namen */ } root.querySelectorAll('.keys span').forEach((x) => { x.textContent = ''; }); root.querySelector('[data-next]').onclick = nextStep; return;
      }
      stopCur(); const base = s.song ? P.fassung(P.song(s.song), s.griffe ? 'griffe' : 'original') : P.build(Object.assign({}, { title: s.h, r: s.r, l: s.l, ch: s.ch, bpm: s.bpm, beats: s.beats }));
      const S = cur = P.studio(root, base, { lite: true, title: L.l.title, sub: s.h, hand: s.hand, bpm: s.bpm, flow: s.flow, sheet: s.sheet, blind: s.blind, noNames: s.noNames, lead: s.lead, haende: true, back, onDone(pct) {
        const good = pct >= (s.flow ? 50 : 60), lastOne = i === L.l.steps.length - 1;
        S.over.className = 'over on'; S.over.innerHTML = `<div class="card say"><h2>${pct >= 95 ? 'Perfekt!' : good ? 'Gut gemacht!' : 'Geschafft!'}</h2><p>${pct} % ${s.flow ? 'im Takt getroffen' : 'auf Anhieb richtig'}. ${good ? '' : 'Noch eine Runde macht es sicherer. '}</p><div class="row"><button class="${good ? 'btn2' : 'btn'}" data-x="a">Noch mal</button><button class="${good ? 'btn' : 'btn2'}" data-x="n">${lastOne ? 'Lektion abschließen' : 'Weiter'}</button></div></div>`;
        S.over.onclick = (e) => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'a') root.querySelector('.again').click(); else nextStep(); };
      } });
      root.querySelector('.shead .stat').insertAdjacentHTML('beforebegin', dots());
      S.over.className = 'over on block'; S.over.innerHTML = `<div class="card say"><h2>${s.h}</h2><p>${s.p}</p><div class="row"><button class="btn2" data-x="h">${I('ton', 22)}Vorspielen</button>${P.kids ? '' : `<button class="btn2" data-x="v">${I('start', 20)}${s.blind ? 'Lösung ansehen' : 'Beispiel ansehen'}</button>`}<button class="btn" data-x="g">Los geht’s</button></div></div>`;
      S.over.onclick = (e) => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'v') { S.beispiel(() => { const g = S.over.querySelector('[data-x=g]'); if (g) g.click(); }); return; } S.over.className = 'over'; S.over.innerHTML = ''; if (x.dataset.x === 'h') { const f = S.st.flow; S.st.flow = false; S.toggle(); S.st.flow = f; } else if (s.flow) S.toggle(); };
    }
    function done() {
      fertig = true; stopCur(); const neu = !P.s.lessons[id]; if (!neu && P.s.lessons[id] !== P.day()) { P.s.wdh[id] = (P.s.wdh[id] || 0) + 1; P.heuteOk('wdh', L.l.title); } P.s.lessons[id] = P.day(); if (neu) P.heuteOk('kurs', L.l.title); P.award('lektion'); if (P.kursPct(L.k) === 100) P.award('kurs');
      const n = L.next, kd = P.kursPct(L.k) === 100;
      root.innerHTML = `<div class="fin"><div class="card res">${ring(P.kursPct(L.k), 128)}<h2>${kd ? 'Kurs geschafft!' : 'Lektion geschafft!'}</h2><p>${L.l.title}${n ? '. Als Nächstes: ' + n.title : ''}</p>${L.l.ziel ? `<p class="passt">Das kannst du jetzt: <b>${P.esc(L.l.ziel)}</b></p>` : ''}${L.l.passt && P.song(L.l.passt) ? `<p class="passt">Jetzt passt dazu: <a href="#song-${L.l.passt}">${P.esc(P.song(L.l.passt).title)}</a></p>` : ''}${P.fuer()}<div class="row"><a class="btn2" href="#kurse">Zur Übersicht</a>${n ? `<a class="btn" href="#lektion-${n.id}">Nächste Lektion</a>` : ''}</div></div></div>`;
    }
    step();
  }

  /* ---------- Songs ---------- */
  const CATS = [['a', 'Alle Songs', 's0', '<path d="M0 130V92l50-26 44 22 50-34 76 40v36z" fill="#24182A"/><path d="M110 84V58M110 66c-14 0-18-8-18-14 12 0 18 5 18 14zM110 60c12 0 16-8 16-14-11 0-16 5-16 14z" stroke="#F0C3A3" stroke-width="4" fill="#F0C3A3"/>'], ['m', 'Pop & Rock', 's1', '<path d="M20 0l34 130h-40zM110 0l26 130H84zM200 0l-34 130h40z" fill="#fff" fill-opacity=".14"/><g fill="#0B0B0F"><rect y="104" width="220" height="30"/>' + Array.from({ length: 12 }, (_, i) => `<circle cx="${6 + i * 19}" cy="${102 + (i * 5) % 7}" r="10"/>`).join('') + '<rect x="60" y="74" width="5" height="30" rx="2"/><rect x="146" y="70" width="5" height="34" rx="2"/></g>'], ['k', 'Klassiker', 's2', '<circle cx="110" cy="62" r="16" fill="#F0C3A3"/><path d="M0 84l52-34 40 30 38-22 90 34v38H0z" fill="#1E1826"/><rect y="98" width="220" height="32" fill="#0F0E14"/>'], ['e', 'Eigene Songs', 's3', '<g stroke="#F0C3A3" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M110 56V24M97 36l13-13 13 13M84 50v18h52V50"/></g>']];
  const artText = (x) => { const f = x.own ? x : P.fassung(x, P.artVon(x)), h = P.hands(f); return P.melodie(x) ? (f.griffe ? 'rechts Melodie, links Akkorde' : h === 'b' ? (P.spielart(x) ? 'rechts Melodie, links Bass' : 'Klavierstück, beide Hände') : 'rechts Melodie') : f.griffe ? 'Begleitung, Akkorde links' : h === 'l' ? 'Begleitung, nur Bass' : h === 'b' ? 'Begleitung, rechts Akkorde, links Bass' : 'Begleitung, Akkorde rechts'; };
  let cat = 'a', ganz = false, mel = false; const auf = {}; // auf- und zugeklappte Stufen
  // Deine Stufe: die erste, in der noch nicht die Hälfte sitzt
  // Die Stufe sinkt nie: neue leichte Songs dürfen eine erreichte Stufe nicht zurücksetzen (P.s.stufe = höchste erreichte)
  const stufe = () => { let r = 5; for (let i = 1; i <= 5; i++) { const l = P.SONGS.filter((x) => x.st === i && (P.s.stufe != null || !x.neu)); if (l.filter((x) => (P.s.songs[x.id] || {}).done).length < l.length / 2) { r = i; break; } } if (!P.kids && r > (P.s.stufe || 0)) { P.s.stufe = r; P.save(); } return Math.max(r, P.kids ? 0 : P.s.stufe || 0); };
  function songs() {
    const m = shell('songs', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['s0', '#B87333', '#2A1A20'], ['s1', '#6D3FD0', '#2A1840'], ['s2', '#43286E', '#B87333'], ['s3', '#372D44', '#17141D']].map(([i, a, b]) => `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}<linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity="0"/><stop offset="1" stop-opacity=".75"/></linearGradient></defs></svg><div class="hd two"><div><h1>Songs</h1><p>Deine Songs, von der ersten Taste bis zum richtigen Song.</p></div><label class="find">${I('lupe', 20)}<input type="search" id="suche" aria-label="Songs suchen" placeholder="Songs suchen"></label></div><div class="cats">${CATS.map(([k, t, g, art]) => `<button data-c="${k}"><svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="220" height="130" fill="url(#${g})"/>${art}<rect y="40" width="220" height="90" fill="url(#sh)"/></svg>${bild({ a: 'songs', m: 'pop', k: 'klassiker', e: 'eigene' }[k], '')}<span>${t.replace('&', '&amp;')}</span></button>`).join('')}</div><div class="chips filt"><button class="chip mel" aria-pressed="false">Mit Melodie</button><button class="chip ganz" aria-pressed="false">Ganze Songs mit Band</button></div><div class="list"></div>`);
    const list = m.querySelector('.list'), q = m.querySelector('#suche');
    const row = (x) => { const f = P.s.fav.includes(x.id), r = P.s.songs[x.id] || {}, best = Math.max(0, ...Object.values(r).filter((v) => typeof v === 'number')); return `<div class="card song"><a class="hit" href="#song-${x.id}" aria-label="${P.esc(x.title)} spielen"></a>${cover(x)}<div class="t"><b>${P.esc(x.title)}</b>${P.ausMidi(x) ? ' <span class="midi">MIDI</span>' : ''}<p>${x.own ? P.esc(x.by) : P.esc(x.by) + ', ' + artText(x)}</p>${x.parts ? `<p class="fit">${P.band.fits(P.build(x)) ? 'Mit Band, ' + (x.parts.length - 1) : x.parts.length} Teile, etwa ${(Math.round(P.build(x).end / x.bpm * 2) / 2).toLocaleString('de-DE')} Min.</p>` : x.fit ? `<p class="fit">Passt zu ${P.esc(x.fit.map((f) => f[0]).join(', '))}</p>` : ''}${x.zeile ? `<p class="fit">${P.esc(x.zeile)}</p>` : ''}<p hidden></p></div>${r.done ? `<span class="tag">Gelernt</span>` : best ? `<span class="tag dim">${best} %</span>` : ''}<button class="fav" data-f="${x.id}" aria-pressed="${f}" aria-label="Favorit: ${P.esc(x.title)}">${I('herz', 26, f)}</button>${x.own ? `<button class="fav" data-d="${x.id}" aria-label="${P.esc(x.title)} entfernen">${I('weg', 24)}</button>` : ''}<span class="pl">${I('start', 26)}</span></div>`; };
    // Eigene Kategorie unter den Stufen: Songs zum Zusammenspielen mit der Gitarre (Feld duo), bei der Suche stehen sie in ihrer Stufe
    const begleitung = (l) => { if (!l.length) return ''; const ok = l.filter((x) => (P.s.songs[x.id] || {}).done).length; return `<details class="stufe" data-st="g"${ganz || mel || auf.g ? ' open' : ''}><summary><span class="no${ok === l.length ? ' on' : ''}">${I(ok === l.length ? 'haken' : 'gitarre', 18)}</span><span class="t"><b>Begleitung Gitarre</b><small>Zu zweit, in der Tonart der Gitarre</small></span><span class="cnt">${ok} von ${l.length}</span>${I('weiter', 20)}</summary><div class="list">${l.map(row).join('')}</div></details>`; };
    const draw = () => {
      const s = q.value.trim().toLowerCase(), all = songAll().filter((x) => (s ? (x.title + ' ' + x.by + ' ' + (x.fit || []).map((f) => f[0] + ' ' + f[1]).join(' ')).toLowerCase().includes(s) : cat === 'e' ? x.own : x.own ? false : cat === 'a' || x.cat === cat)).filter((x) => s || cat === 'e' || ((!ganz || x.parts) && (!mel || P.melodie(x)))), me = stufe(); m.querySelector('.ganz').setAttribute('aria-pressed', ganz); m.querySelector('.mel').setAttribute('aria-pressed', mel); m.querySelector('.filt').hidden = !!s || cat === 'e';
      m.querySelectorAll('.cats button').forEach((b) => b.setAttribute('aria-pressed', !s && b.dataset.c === cat));
      list.innerHTML = (cat === 'e' && !s ? `<label class="drop"><span class="or">${I('laden', 44)}</span><b>MIDI- oder MusicXML-Datei laden</b><span>PLAY 01 macht daraus fallende Töne. Die Datei bleibt auf deinem Gerät.</span><input type="file" id="datei" accept=".mid,.midi,.xml,.musicxml,.mxl,audio/midi"></label>` : '') + (cat === 'e' && !s ? all.map(row).join('') : P.STUFEN.map(([n, d], k) => {
        const l = all.filter((x) => x.st === k + 1 && (s || !x.duo)); if (!l.length) return ''; const ok = l.filter((x) => (P.s.songs[x.id] || {}).done).length, open = s || ganz || mel || (auf[k + 1] ?? k + 1 === me);
        return `<details class="stufe" data-st="${k + 1}"${open ? ' open' : ''}><summary><span class="no${ok === l.length ? ' on' : k + 1 === me ? ' me' : ''}">${ok === l.length ? I('haken', 18) : k + 1}</span><span class="t"><b>${n}</b><small>${d}</small></span><span class="cnt">${ok} von ${l.length}</span>${I('weiter', 20)}</summary><div class="list">${l.map(row).join('')}</div></details>`;
      }).join('') + begleitung(s ? [] : all.filter((x) => x.duo)) + all.filter((x) => s && x.own).map(row).join('')) + (s && !all.length ? '<p class="none">Nichts gefunden. Unter „Eigene Songs“ kannst du ihn selbst laden.</p>' : '');
      const d = list.querySelector('#datei'); if (d) d.onchange = () => { if (d.files[0]) load(d.files[0]); d.value = ''; };
    };
    list.addEventListener('toggle', (e) => { if (e.target.dataset.st && !q.value.trim() && !ganz && !mel) auf[e.target.dataset.st] = e.target.open; }, true);
    m.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ganz')) { ganz = !ganz; draw(); return; }
      if (b.classList.contains('mel')) { mel = !mel; draw(); return; }
      if (b.dataset.c) { cat = b.dataset.c; q.value = ''; draw(); }
      if (b.dataset.f) { const i = P.s.fav.indexOf(b.dataset.f); if (i < 0) P.s.fav.push(b.dataset.f); else P.s.fav.splice(i, 1); P.save(); draw(); }
      if (b.dataset.d) { const o = P.s.own.find((x) => x.id === b.dataset.d), c = P.sheetUp('Song entfernen?', `<p>„${P.esc(o.title)}“ wird von diesem Gerät gelöscht. Die Datei selbst behältst du.</p><div class="row"><button class="btn2" data-no>Behalten</button><button class="btn" data-ok>Entfernen</button></div>`); c.onclick = (ev) => { const x = ev.target.closest('button'); if (!x) return; if ('ok' in x.dataset) { P.own.del(o.id); draw(); } P.sheetDown(); }; }
    };
    q.oninput = draw; draw();
    async function load(file) {
      let raw; try { raw = await P.load.file(file); } catch (e) { P.toast(e instanceof RangeError ? 'Die Datei ist beschädigt oder unvollständig.' : e.message || 'Die Datei konnte ich nicht lesen.'); return; }
      const g = P.load.guess(raw.parts), O = [['r', 'Rechte Hand'], ['l', 'Linke Hand'], ['teilen', 'Auf beide aufteilen'], ['aus', 'Weglassen']];
      const c = P.sheetUp('Song laden', `<label class="fld"><span>Titel</span><input id="imp-titel" value="${P.esc(raw.title)}"></label><div class="trs">${raw.parts.map((p, i) => `<label class="tr"><span><b>${P.esc(p.name || 'Spur ' + (i + 1))}</b><small>${p.notes.length} Töne</small></span><select data-i="${i}" aria-label="Hand für Spur ${i + 1}">${O.map(([v, t]) => `<option value="${v}"${g[i] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div><p class="hint">Wiederholungszeichen in Noten werden nicht mitgespielt.</p><button class="btn wide" data-ok>Fertig, üben</button>`);
      c.querySelector('[data-ok]').onclick = () => { try { const s = P.load.finish(raw, [...c.querySelectorAll('select')].map((x) => x.value), c.querySelector('#imp-titel').value.trim()), r = P.own.add(s); P.sheetDown(); if (!r.ok) P.toast('Der Speicher ist voll. Der Song bleibt nur bis zum Schließen da.'); location.hash = '#song-' + r.id; } catch (e) { P.toast(e.message); } };
    }
  }
  // Lieder gibt es in zwei Fassungen (griffe.js): links Akkorde oder links Bass. Beide teilen sich den Lernstand
  function song(id) {
    const s = P.song(id); if (!s) { location.hash = '#songs'; return; }
    const w = P.spielart(s), alt = P.punktFuer('#song-' + id), leer = P.hands(s) === 'r';
    const wort = (g) => (w === 'melodie' ? ['Links', g ? 'Akkorde' : leer ? 'aus' : 'Bass'] : ['Akkorde', g ? 'links' : 'rechts']);
    const los = (art, punkt) => {
      app.innerHTML = '<div class="full"></div>'; const f = P.fassung(s, art), g = !!f.griffe, [name, wert] = wort(g);
      live = P.studio(app.firstElementChild, f, { punkt, links: w ? { name, wert, waehle: () => wahl(g) } : null });
    };
    const wahl = (g) => {
      const T = w === 'melodie'
        ? [['griffe', 'Links Akkorde', 'So spielt man Keyboard: links greifst du den Akkord, rechts die Melodie. Den Bass kann die Band übernehmen.'], ['original', leer ? 'Links aus' : 'Links Bass', leer ? 'Nur die Melodie mit der rechten Hand.' : 'Links nur einzelne tiefe Töne. Leichter zum Einstieg.']]
        : [['griffe', 'Akkorde links', 'So spielt man Keyboard: Die linke Hand greift, die rechte ist frei für eine Melodie.'], ['original', 'Akkorde rechts', 'Links kommt der Bass dazu. Gut, wenn jemand singt oder Gitarre spielt.']];
      const c = P.sheetUp(w === 'melodie' ? 'Was spielt die linke Hand?' : 'Welche Hand greift die Akkorde?', `<div class="artw">${T.map(([a, t, x]) => `<button data-art="${a}" aria-pressed="${(a === 'griffe') === g}"><b>${t}</b><span>${x}</span></button>`).join('')}</div>`);
      c.onclick = (e) => { const b = e.target.closest('[data-art]'); if (!b) return; P.sheetDown(); const a = b.dataset.art; if ((a === 'griffe') === g) return; if (w === 'melodie') P.s.griffe = a === 'griffe'; else P.s.akkrechts = a !== 'griffe'; live.stop(); P.s.punkt = P.s.punkt && P.s.punkt.h === '#song-' + id ? null : P.s.punkt; P.save(); los(a, null); };
    };
    // Angefangene Runde: in der Fassung weiter, in der sie begonnen wurde
    los(alt ? (alt.griffe ? 'griffe' : 'original') : P.artVon(s), alt);
    if (alt && live.punkt()) P.toast(`Weiter ${live.punkt().wo}. „Von vorn“ startet neu.`);
  }

  /* ---------- Akkordblatt ---------- */
  // Alle Griffe für die linke Hand. Zwischen Taste 42 (F♯) und 53 (F) liegt jeder Ton genau einmal, so entsteht je Akkord eine Lage, dieselbe wie in griffe.js
  const ART_AK = { dur: ['Dur', '', [0, 4, 7]], moll: ['Moll', 'm', [0, 3, 7]], sept: ['Septakkord', '7', [0, 4, 7, 10]] };
  const WURZEL = { dur: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], moll: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'] }; WURZEL.sept = WURZEL.dur;
  const HALB = [0, 2, 4, 5, 7, 9, 11], BUCHST = 'CDEFGAB';
  P.akkord = (w, art) => {
    const i = BUCHST.indexOf(w[0]), r = (HALB[i] + (w[1] === '#' ? 1 : w[1] === 'b' ? 11 : 0)) % 12;
    const t = ART_AK[art][2].map((iv, k) => { const j = (i + k * 2) % 7, pc = (r + iv) % 12, v = (pc - HALB[j] + 18) % 12 - 6; return { m: 42 + (pc + 6) % 12, n: BUCHST[j] + (v > 0 ? '#' : v < 0 ? 'b' : '') }; }).sort((a, b) => a.m - b.m);
    const f = t.length === 4 ? [5, 3, 2, 1] : t[1].m - t[0].m >= 5 ? [5, 2, 1] : [5, 3, 1];
    return { name: w + ART_AK[art][1], toene: t.map((x, k) => ({ ...x, f: f[k] })) };
  };
  const griffBild = (a) => {
    const an = new Map(a.toene.map((x) => [x.m, x.f])); let w = '', s = '', x = 0;
    for (let m = 41; m <= 53; m++) {
      const weiss = P.isWhite(m), f = an.get(m), cx = weiss ? x + 11 : x;
      const r = weiss ? `<rect x="${x + .5}" y=".5" width="21" height="71" rx="3" fill="${f ? 'var(--l)' : '#F5F2ED'}" stroke="#0B0B0F"/>` : `<rect x="${x - 7}" y=".5" width="14" height="44" rx="2" fill="${f ? 'var(--l)' : '#151519'}" stroke="#0B0B0F"/>`;
      const z = f ? `<text x="${cx}" y="${weiss ? 64 : 37}" text-anchor="middle" font-size="12" font-weight="800" fill="#0B0B0F">${f}</text>` : '';
      if (weiss) { w += r + z; x += 22; } else s += r + z;
    }
    return `<svg viewBox="0 0 ${x} 72" aria-hidden="true">${w}${s}</svg>`;
  };
  let akArt = 'dur';
  function akkorde() {
    const karte = (w) => { const a = P.akkord(w, akArt); return `<li class="card"><h2>${P.chordName(a.name)}</h2>${griffBild(a)}<p>${a.toene.map((x) => P.chordName(x.n)).join(' · ')}</p></li>`; };
    shell('akkorde', `<div class="hd">${hoch('akkorde')}<h1>Akkordblatt</h1><p>Griffe für die linke Hand. Die Zahlen sind die Finger: 1 ist der Daumen, 5 der kleine Finger.</p></div><div class="chips" role="group" aria-label="Akkordart">${Object.entries(ART_AK).map(([k, v]) => `<button type="button" class="chip" data-ak="${k}" aria-pressed="${k === akArt}">${v[0]}</button>`).join('')}</div><ul class="akblatt">${WURZEL[akArt].map(karte).join('')}</ul>`);
    app.querySelector('.chips').onclick = (e) => { const b = e.target.closest('[data-ak]'); if (b) { akArt = b.dataset.ak; akkorde(); } };
  }

  /* ---------- Übungen ---------- */
  const UMK = { C: [[60, 64, 67], [64, 67, 72], [55, 60, 64]], F: [[53, 57, 60], [57, 60, 65], [60, 65, 69]], G: [[55, 59, 62], [59, 62, 67], [62, 67, 71]], Am: [[57, 60, 64], [60, 64, 69], [64, 69, 72]] };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)], CH = { C: [60, 64, 67], G: [59, 62, 67], Am: [60, 64, 69], F: [60, 65, 69], Dm: [62, 65, 69], Em: [59, 64, 67] };
  const DR = [
    { id: 'tasten', icon: 'keyboard', title: 'Tastenfinder', sub: 'Name lesen, Taste drücken', ask: 'Wo ist das?', next: () => { const m = rnd([60, 62, 64, 65, 67, 69, 71]); return { key: m, big: P.name(m), want: [m], any: true }; } },
    { id: 'blitz', icon: 'songs', title: 'Notenblitz', sub: 'Note sehen, Taste drücken', ask: 'Welche Taste ist das?', next: () => { const m = rnd([60, 62, 64, 65, 67, 69, 71, 72]); return { key: m, sheet: [m], want: [m] }; } },
    { id: 'bass', icon: 'songs', title: 'Notenblitz links', sub: 'Dasselbe im Bassschlüssel', ask: 'Welche Taste ist das?', lo: 48, next: () => { const m = rnd([48, 50, 52, 53, 55]); return { key: m, sheet: [m], want: [m] }; } },
    { id: 'blitz2', icon: 'songs', title: 'Notenblitz weit', sub: 'Von G unten bis C oben, mit Hilfslinien', ask: 'Welche Taste ist das?', lo: 55, hi: 72, next: () => { const m = rnd([55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72]); return { key: m, sheet: [m], clef: 'r', want: [m] }; } },
    { id: 'gemischt', icon: 'songs', title: 'Notenblitz beide Zeilen', sub: 'Mal Violin-, mal Bassschlüssel', ask: 'Welche Taste ist das?', lo: 48, hi: 72, next: () => { const m = rnd([48, 50, 52, 53, 55, 57, 60, 62, 64, 65, 67, 69, 71]); return { key: m, sheet: [m], clef: m < 58 ? 'l' : 'r', want: [m] }; } },
    { id: 'griffe', icon: 'uebungen', title: 'Griffe rechts', sub: 'C, G, Am, F und zwei mehr', ask: 'Greif diesen Akkord mit rechts', next: () => { const n = rnd(Object.keys(CH)); return { key: n, big: P.chordName(n), want: CH[n] }; } },
    { id: 'griffel', icon: 'uebungen', title: 'Griffe links', sub: 'C, G, F, Am, Dm und Em wie am Keyboard', ask: 'Greif diesen Akkord mit links', lo: 43, next: () => { const n = rnd(['C', 'G', 'F', 'Am', 'Dm', 'Em']); return { key: n, big: P.chordName(n), want: P.griffToene(n).map((x) => x.m) }; } },
    { id: 'umkehr', icon: 'uebungen', title: 'Umkehrungen greifen', sub: 'C, F, G und Am in allen drei Lagen', ask: 'Greif diesen Akkord in dieser Lage', next: () => { const n = rnd(['C', 'F', 'G', 'Am']), u = rnd([0, 1, 2]), g = UMK[n][u]; return { key: n + u, big: P.chordName(n) + ['', ', 1. Umkehrung', ', 2. Umkehrung'][u], want: g }; } },
    { id: 'ohr', icon: 'ton', title: 'Hör-Echo', sub: 'Drei Töne hören und nachspielen', ask: 'Spiel nach, was du hörst. Es beginnt immer mit C.', next: () => { const a = [60, rnd([62, 64, 65, 67]), rnd([60, 62, 64, 65, 67])]; return { key: a.join(), hear: a, want: a, seq: true }; } }
  ];
  const RUN = [
    { id: 'fuenf', haende: true, title: 'Fünf-Finger-Lauf', sub: 'Macht die Hände locker', s: { r: 'C4/1 D/2 E/3 F/4|G/5 F/4 E/3 D/2|C/1 E/3 D/2 F/4|E/3 G/5 F/4 D/2|C:4/1', l: 'C3/5 D/4 E/3 F/2|G/1 F/2 E/3 D/4|C/5 E/3 D/4 F/2|E/3 G/1 F/2 D/4|C:4/5', bpm: 70 } },
    { id: 'wechsel', haende: true, title: 'Akkordwechsel', sub: 'C, G, Am, F im Klick', flow: true, s: { r: 'C4+E4+G4:2/135 C4+E4+G4:2/135|B3+D4+G4:2/125 B3+D4+G4:2/125|C4+E4+A4:2/125 C4+E4+A4:2/125|C4+F4+A4:2/135 C4+F4+A4:2/135|C4+E4+G4:4/135', ch: 'C:4 G:4 Am:4 F:4 C:4', bpm: 60 } },
    { id: 'unabhaengig', haende: true, title: 'Links hält, rechts läuft', sub: 'Unabhängige Hände', s: { r: 'C4/1 D/2 E/3 F/4|G/5 E/3 F/4 D/2|E/3 C/1 D/2 E/3|C:4/1', l: 'C3:4/5|G3:4/1|C3:2/5 G3:2/1|C3:4/5', bpm: 60 } },
    { id: 'tonleiter', haende: true, title: 'Tonleiter-Trainer', sub: 'C-Dur mit beiden Händen, Daumen drunter', s: { r: 'C4/1 D/2 E/3 F/1|G/2 A/3 B/4 C5/5|C5/5 B4/4 A/3 G/2|F/1 E/3 D/2 C/1', l: 'C3/5 D/4 E/3 F/2|G/1 A/3 B/2 C4/1|C4/1 B3/2 A/3 G/1|F/2 E/3 D/4 C/5', bpm: 55 } },
    { id: 'recho', title: 'Rhythmus-Echo', sub: 'Erst hören, dann im Takt nachspielen', flow: true, s: { r: 'C4:1.5 C:.5 C:2|C:.5 C:.5 C C:2|C:1.5 C:.5 C:.5 C:.5 C|C:4', bpm: 70 } },
    { id: 'rlesen', title: 'Rhythmus lesen', sub: 'Nur Noten, ein Ton, punktiert und mit Pausen', flow: true, sheet: true, blind: true, s: { r: 'G4 G:.5 G:.5 G -:1|G:1.5 G:.5 G:2|-:1 G G:.5 G:.5 G|G:3 -:1', bpm: 65 } },
    { id: 'puls', title: 'Klopf im Takt', sub: 'Ein Ton, viele Rhythmen', flow: true, s: { r: 'G4/3 G/3 G/3 G/3|G:2/3 G:2/3|G/3 G:.5/3 G:.5/3 G/3 G/3|G:.5/3 G:.5/3 G/3 G:2/3|G/3 G/3 G:2/3', bpm: 75 } }
  ];
  const exZeile = (href, ic, t, s, b) => `<a class="card ex" href="${href}"><span class="or">${I(ic, 30)}</span><span><b>${t}</b><p>${s}</p></span>${b ? `<span class="tag dim">${b}</span>` : ''}${I('weiter', 22)}</a>`;
  const exGruppe = (t, z) => `<h2 class="sec">${t}</h2><div class="g2e">${z.join('')}</div>`;
  function uebungen() {
    const lauf = (r) => exZeile('#uebung-' + r.id, r.flow ? 'uhr' : 'tipp', r.title, r.sub, P.s.drills[r.id] ? P.s.drills[r.id] + ' %' : '');
    const quiz = (r) => exZeile('#uebung-' + r.id, r.icon, r.title, r.sub, P.s.drills[r.id] != null ? P.s.drills[r.id] + ' von 10' : '');
    const GR = ['griffe', 'griffel', 'umkehr'], OHR = ['ohr']; // alles andere sind Tasten und Noten
    shell('uebungen', `<div class="hd"><h1>Trainieren</h1><p>Kurze Übungen für Finger, Takt, Noten und Ohren. Zwei Minuten reichen.</p></div>${exGruppe('Finger und Takt', RUN.map(lauf))}${exGruppe('Tasten und Noten', DR.filter((r) => ![...GR, ...OHR].includes(r.id)).map(quiz))}${exGruppe('Griffe', DR.filter((r) => GR.includes(r.id)).map(quiz))}${exGruppe('Gehör', DR.filter((r) => OHR.includes(r.id)).map(quiz))}`);
  }
  function werkzeuge() {
    shell('werkzeuge', `<div class="hd"><h1>Werkzeuge</h1><p>Was du beim Spielen zur Hand haben willst.</p></div>${exGruppe('Akkorde', [exZeile('#akkorde', 'keyboard', 'Griffe für links', 'Das Akkordblatt: Dur, Moll und Septakkorde'), exZeile('../reference.html?von=keyboard&tab=akkorde', 'keyboard', 'Alle Akkorde', 'Elf Arten mit Umkehrungen, links und rechts')])}${exGruppe('Mehr zum Nachschlagen', [exZeile('../reference.html?von=keyboard&tab=skalen', 'fortschritt', 'Skalen', 'Tonleitern auf der Klaviatur'), exZeile('handbuch.html?von=werkzeuge', 'kurse', 'Handbuch zum EZ-310', 'Knöpfe, Leuchttasten und alle 152 Songs')])}`);
  }
  function uebung(id) {
    const r = RUN.find((x) => x.id === id), d = DR.find((x) => x.id === id); app.innerHTML = '<div class="full"></div>'; const root = app.firstElementChild, back = () => { location.hash = '#uebungen'; };
    if (r) { const S = live = P.studio(root, P.build({ title: r.title, ...r.s }), { lite: true, title: r.title, sub: r.sub, flow: r.flow, sheet: r.sheet, blind: r.blind, haende: !!r.haende, punkt: P.punktFuer('#uebung-' + id), back, onDone(p) { P.s.drills[id] = Math.max(P.s.drills[id] || 0, p); P.heuteOk('uebung', r.title); S.over.className = 'over on'; S.over.innerHTML = `<div class="card say"><h2>${p >= 80 ? 'Gut gemacht!' : 'Geschafft!'}</h2><p>${p} % ${S.st.flow ? 'im Takt getroffen' : 'auf Anhieb richtig'}. Dein Bestwert: ${P.s.drills[id]} %.</p>${P.fuer()}<div class="row"><button class="btn2" data-x="b">Fertig</button><button class="btn" data-x="a">Noch mal</button></div></div>`; S.over.onclick = (e) => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'b') { S.stop(); back(); } else root.querySelector('.again').click(); }; } }); return; }
    if (!d) { back(); return; }
    const alt = P.punktFuer('#uebung-' + id); let n = alt && alt.n > 1 && alt.n <= 10 ? alt.n - 1 : 0, ok = n ? P.clamp(+alt.ok || 0, 0, n) : 0, fertig = false, q, hit = [], slips = 0, lock = false; const timers = [];
    root.innerHTML = `<div class="studio lite info"><header class="shead"><button class="back" aria-label="Zurück zu den Übungen">${I('zurueck', 22)}</button><div class="ttl"><h1>${d.title}</h1><p class="cnt"></p></div><div class="stat" role="status"></div><button class="inp" aria-label="Eingabe wählen">${I('tipp', 22)}</button>${WR ? WR.mini() : ''}</header><div class="stage"><div class="card say ask"></div></div><div class="glow"></div><div class="keys"></div></div>`;
    const small = (root.clientWidth || innerWidth) < 620, [lo, hi] = P.range([{ m: d.lo || 59 }, { m: d.hi || (d.lo ? 60 : 72) }], small ? 2 : 3), kb = P.kbd(root.querySelector('.keys'), lo, small && !d.lo && d.id !== 'griffe' && d.id !== 'blitz' ? hi : hi, false), ask = root.querySelector('.ask'), stat = root.querySelector('.stat');
    const play = () => { P.input.deaf = true; q.hear.forEach((m, i) => timers.push(setTimeout(() => P.audio.tone(m, .6), 150 + i * 520))); timers.push(setTimeout(() => { P.input.deaf = false; }, 150 + q.hear.length * 520 + 300)); };
    const want = () => { P.input.want = q.seq ? [q.want[hit.length]] : q.any ? [q.want[0] - 12, q.want[0], q.want[0] + 12] : q.want.filter((m) => !hit.includes(m)); P.input.size = q.seq || q.any ? 1 : q.want.length; };
    const next = () => {
      if (n === 10) { end(); return; } n++; let p = q; do { q = d.next(); } while (p && p.key === q.key); hit = []; slips = 0; lock = false; kb.mark({}); stat.textContent = ''; root.querySelector('.cnt').textContent = 'Aufgabe ' + n + ' von 10';
      ask.innerHTML = `<p>${d.ask}</p>${q.big ? `<strong>${q.big}</strong>` : ''}${q.sheet ? '<canvas class="brd" role="img" aria-label="Eine Note"></canvas>' : ''}${q.hear ? `<div class="found">${q.hear.map(() => '<i></i>').join('')}</div><div class="row"><button class="btn2" data-hear>${I('ton', 22)}Noch mal hören</button></div>` : ''}`;
      if (q.sheet) requestAnimationFrame(() => P.sheet.board(ask.querySelector('canvas'), q.sheet, false, q.clef)); if (q.hear) { ask.querySelector('[data-hear]').onclick = play; play(); } want();
    };
    const hint = () => { const m = {}; (q.seq ? [q.want[hit.length]] : q.want).forEach((x) => { m[x] = { h: x < 57 ? 'l' : 'r', done: !q.seq && hit.includes(x) }; }); kb.mark(m); };
    const h = ({ m, on, src }) => {
      if (on && (src === 'touch' || (src === 'midi' && P.s.echo))) P.audio.tone(m, 1); if (!on) { kb.press(m, false); return; } P.practised(); if (lock) { kb.press(m, true); return; }
      const good = q.seq ? m === q.want[hit.length] : q.any ? m % 12 === q.want[0] % 12 : q.want.includes(m); kb.press(m, true, !good);
      if (!good) { slips++; if (slips === 1) P.right(false); stat.textContent = P.oktave(m, q.want) || (d.id === 'tasten' || d.id === 'griffe' || d.id === 'griffel' ? 'Das war ' + P.name(m) : 'Noch nicht'); if (slips >= 2) hint(); return; }
      if (q.seq || !hit.includes(m)) hit.push(m); if (q.hear) ask.querySelectorAll('.found i')[hit.length - 1].className = 'on'; if (slips >= 2) hint();
      if (q.seq || !q.any ? hit.length >= q.want.length : true) { lock = true; if (!slips) { ok++; P.right(true); } stat.textContent = q.sheet ? 'Richtig, ' + P.name(m) : 'Richtig!'; const mk = {}; (q.any ? [m] : q.want).forEach((x) => { mk[x] = { h: x < 57 ? 'l' : 'r' }; }); kb.mark(mk); timers.push(setTimeout(next, 750)); } else want();
    };
    const stop = () => { timers.forEach(clearTimeout); P.input.deaf = false; if (P.input.handler === h) { P.input.handler = null; P.input.want = []; P.input.size = 0; } P.save(); };
    const end = () => { fertig = true; P.s.drills[id] = Math.max(P.s.drills[id] || 0, ok); P.heuteOk('uebung', d.title); kb.mark({}); lock = true; P.input.want = []; stat.textContent = ''; ask.innerHTML = `<h2>${ok >= 9 ? 'Stark!' : ok >= 6 ? 'Gut gemacht!' : 'Geschafft!'}</h2><p>${ok} von 10 auf Anhieb richtig. Dein Bestwert: ${P.s.drills[id]}.</p>${P.fuer()}<div class="row"><button class="btn2" data-b>Fertig</button><button class="btn" data-a>Noch mal</button></div>`; ask.querySelector('[data-b]').onclick = back; ask.querySelector('[data-a]').onclick = () => { n = ok = 0; fertig = false; next(); }; };
    root.querySelector('.back').onclick = back; const inp = root.querySelector('.inp'), ui = () => { inp.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); inp.className = 'inp' + (P.input.ok ? ' ok' : ''); }; inp.onclick = () => P.inputSheet(ui); ui();
    P.input.handler = h; P.input.changed = ui; live = { stop, punkt: () => (n > 1 && !fertig ? { t: d.title, wo: `Aufgabe ${n} von 10`, d: { n, ok } } : null) }; next();
  }

  /* ---------- Fortschritt ---------- */
  function fortschritt() {
    const k = P.kursNow(), n = songAll().length, g = learned(), st = P.streak(), les = Object.keys(P.s.lessons).length, zeit = P.zeit(), min = zeit.alle;
    shell('fortschritt', `<div class="hd">${hoch('fortschritt')}<h1>Dein Fortschritt</h1><p>Sieh, wie du dich entwickelst.</p></div><div class="g2 eq"><a class="card big" href="#kurse">${ring(P.kursPct(k), 112)}<span><b>Kurs</b><p>${k.title}</p></span>${I('weiter', 22)}</a><a class="card big" href="#songs">${ring(Math.round(g / n * 100), 112)}<span><b>Songs</b><p>${g} von ${n} gelernt</p></span>${I('weiter', 22)}</a></div><div class="g3 st"><div class="card"><span class="or">${I('uhr', 30)}</span><div><b>${min}</b><p>${min === 1 ? 'Minute' : 'Minuten'} geübt${zeit.geteilt ? ', beide Instrumente' : ''}</p>${zeit.geteilt && zeit.gitarre ? `<small class="fo-davon">davon Keyboard ${zeit.keyboard}, Gitarre ${zeit.gitarre}</small>` : ''}</div></div><div class="card"><span class="or">${I('feuer', 30, 1)}</span><div><b>${st === 1 ? '1 Tag' : st + ' Tage'}</b><p>in Folge</p></div></div><div class="card"><span class="or">${I('fortschritt', 30)}</span><div><b>${les}</b><p>${les === 1 ? 'Lektion' : 'Lektionen'} geschafft</p></div></div></div>${P.meilenHtml(P.meilen(), P.beide ? 'Über Gitarre und Keyboard zusammen' : 'Deine Übungszeit am Keyboard')}<section class="card erf"><h2>Erfolge</h2><p>Deine Meilensteine am Keyboard</p><ul>${P.ACH.map(([id, a, b, ic]) => { const on = P.s.ach[id]; return `<li class="${on ? 'on' : ''}"><svg width="92" height="100" viewBox="0 0 92 100" role="img" aria-label="${on ? 'Erreicht' : 'Noch offen'}"><path d="M46 4l38 22v48L46 96 8 74V26z" fill="${on ? 'var(--kupfer-flaeche)' : 'var(--grund-blatt)'}" stroke="${on ? 'var(--kupfer-hell)' : 'var(--ton-3)'}" stroke-width="3" stroke-linejoin="round"/><g transform="translate(26 30) scale(1.67)" fill="none" stroke="${on ? 'var(--kupfer-hover)' : 'var(--schrift-4)'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${D[ic]}</g></svg><span>${a}<br>${b}</span></li>`; }).join('')}</ul></section>`);
  }

  /* ---------- Einstellungen ---------- */
  function einstellungen() {
    const sw = (k, t, s) => `<div class="opt"><div><b id="o-${k}">${t}</b><p>${s}</p></div><button class="sw" role="switch" aria-labelledby="o-${k}" aria-checked="${!!P.s[k]}" data-s="${k}"></button></div>`;
    const m = shell('einstellungen', `<div class="hd"><h1>Einstellungen</h1></div><section class="card opts"><h2>Eingabe und Gerät</h2><div class="opt"><div><b>${P.input.state}</b><p>Am iPad hört PLAY 01 übers Mikrofon zu. Am MacBook geht dein Keyboard per USB in Chrome.</p></div><button class="btn2" data-in>Ändern</button></div>${sw('echo', 'Ton auch bei MIDI', 'PLAY 01 spielt den Klang selbst, wenn dein Keyboard stumm ist.')}${sw('licht', 'Tasten am Keyboard leuchten', 'Nur per USB: PLAY 01 lässt am Yamaha EZ-310 die nächste Taste aufleuchten.')}<div class="opt"><div><b>Handbuch zum EZ-310</b><p>Leuchttasten, Keys to Success, alle 152 Songs und der Duo-Modus, kurz erklärt.</p></div><a class="btn2" href="handbuch.html">Öffnen</a></div></section><section class="card opts"><h2>Üben</h2>${sw('metro', 'Klick im Takt', 'Tickt mit, wenn du „Im Takt“ spielst.')}${sw('other', 'Andere Hand mitspielen', 'Übst du nur eine Hand, spielt PLAY 01 die andere leise dazu. Mit Mikrofon ist das aus.')}</section><section class="card opts"><h2>Anzeige</h2><div class="opt"><div><b>Darstellung</b><p>„System“ folgt der Einstellung des Geräts. Gilt für alle Profile auf diesem Gerät.</p></div>${THEMA.knoepfe('box seg')}</div><div class="opt"><div><b>Tonnamen</b><p>B und H sind dieselbe Taste. In Songs und Akkorden aus dem Netz steht fast immer B, in deutschen Notenbüchern und auf den Aufklebern H. Der andere Name steht klein auf der Taste.</p></div><div class="box seg" role="group" aria-label="Tonnamen"><button data-n="int" aria-pressed="${P.s.names !== 'de'}">A B C</button><button data-n="de" aria-pressed="${P.s.names === 'de'}">A H C</button></div></div>${sw('keyNames', 'Namen auf den Tasten', 'Schalte sie aus, sobald du dich sicher fühlst.')}</section>${P.sicherungHtml()}<section class="card opts"><div class="opt"><div><b>Fortschritt zurücksetzen</b><p>Gilt nur für ${P.esc(P.s.name)} am Keyboard. Lektionen, Zeiten und Erfolge beginnen bei null. Eigene Songs bleiben.</p></div><button class="btn2" data-reset>Zurücksetzen</button></div></section><p class="hint">Kein Ton am iPad? Schau, ob der Stummmodus aus ist. Alles, was du hier übst, bleibt auf diesem Gerät.</p><p class="hint ver" id="ver"></p>`);
    fetch('../sw.js').then((r) => r.text()).then((t) => { const v = /VERSION = '([\d.]+)'/.exec(t), e = document.getElementById('ver'); if (v && e) e.textContent = 'PLAY 01 · Version ' + v[1]; }).catch(() => {});
    P.sicherungWire(m);
    P.holenZeile(m);
    m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { P.s[b.dataset.s] = !P.s[b.dataset.s]; b.setAttribute('aria-checked', P.s[b.dataset.s]); P.save(); } if (b.dataset.n) { P.s.names = b.dataset.n; P.save(); m.querySelectorAll('[data-n]').forEach((x) => x.setAttribute('aria-pressed', x === b)); } if ('in' in b.dataset) P.inputSheet(einstellungen); if ('reset' in b.dataset) P.resetFragen(einstellungen); };
  }

  // Rückgängig nach dem Zurücksetzen: Zeile unter dem Knopf, solange die Schutzkopie von davor da ist (Regeln in js/zurueck.js)
  const zur = () => import('../../js/zurueck.js');
  P.holenZeile = (m) => {
    const nach = m.querySelector('[data-reset]'), z = nach && nach.closest('.opt'); if (!z || !window.SCHUTZ) return;
    zur().then((x) => x.angebot(WER.stand)).then((k) => {
      if (!k || !z.isConnected || z.parentNode.querySelector('[data-holen]')) return;
      const r = P.el(`<div class="opt"><div><b>Rückgängig machen</b><p>Zurückgesetzt am ${window.SCHUTZ.wann(k.at)}.</p></div><button class="btn2" data-holen>Zurückholen</button></div>`);
      r.querySelector('button').onclick = () => {
        const c = P.sheetUp('Stand zurückholen?', `<p>Der Stand von ${P.esc(P.s.name)} vom ${window.SCHUTZ.wann(k.at)} kommt zurück. Was seitdem geübt wurde, bleibt erhalten.</p><p class="msg" role="status" hidden></p><div class="row"><button class="btn2" data-no>Abbrechen</button><button class="btn" data-ok>Zurückholen</button></div>`);
        c.onclick = async (ev) => {
          const b = ev.target.closest('button'); if (!b) return; if (!('ok' in b.dataset)) { P.sheetDown(); return; }
          c.querySelectorAll('button').forEach((e) => { e.disabled = true; });
          try { P.save(); P.zu = true; await (await zur()).profilHolen(WER.stand, P.frisch()); location.reload(); } catch (e) { P.zu = false; c.querySelectorAll('button').forEach((e2) => { e2.disabled = false; }); c.querySelector('.msg').hidden = false; c.querySelector('.msg').textContent = 'Das hat nicht geklappt. Bitte versuch es noch einmal.'; }
        };
      };
      z.after(r);
    }).catch(() => {});
  };
  // Zurücksetzen mit Rückfrage und Schutzkopie davor. Gilt immer nur für die eigene Person
  P.resetFragen = (danach) => { const c = P.sheetUp('Wirklich von vorn?', `<p>Dein Fortschritt beginnt bei null, mit Online-Speicher auch auf euren anderen Geräten.</p>${window.SCHUTZ ? '<p>Auf diesem Gerät lässt sich das 30 Tage lang rückgängig machen.</p>' : ''}<div class="row"><button class="btn2" data-no>Abbrechen</button><button class="btn" data-ok>Zurücksetzen</button></div>`); c.onclick = (ev) => { const x = ev.target.closest('button'); if (!x) return; if ('ok' in x.dataset) { const W = window.SCHUTZ; P.save(); Promise.all([W ? W.kopie('vor dem Zurücksetzen') : null, zur().catch(() => null)]).then(([k, z]) => { if (z) z.merken(WER.stand, k, z.leer(P.s)); P.reset(); danach(); P.toast('Alles auf Anfang.'); if (W) W.kopie('nach dem Zurücksetzen'); }).catch(() => P.toast('Das hat nicht geklappt.')); } P.sheetDown(); }; };

  /* ---------- Sicherung: dieselbe Datei wie bei der Gitarre, alle vier Profile ---------- */
  P.fuer = () => `<p class="fuer">Gespeichert bei ${P.esc(P.s.name)}</p>`;
  P.sicherungHtml = () => (P.inRiff ? `<section class="card opts online"><h2>Online-Speicher</h2>${WER.onlineHtml('btn2')}</section><section class="card opts offline"><h2>Offline</h2><div data-offline></div></section><section class="card opts sich"><h2>Datensicherung</h2><p>Die Datei enthält alle vier Profile. Beim Einspielen wird jede Person nur mit sich selbst zusammengeführt.</p><div class="row"><button class="btn" data-bk="save">Jetzt sichern</button><button class="btn2" data-bk="load">Sicherung einspielen</button><input type="file" accept=".json,application/json" hidden></div><p class="bkinfo" role="status"></p></section>` : '');
  P.sicherungWire = (m) => {
    const o = m.querySelector('[data-offline]'); if (o) import('../../js/offline.js').then((x) => x.zeige(o, 'btn2')).catch(() => { o.textContent = 'Das lässt sich gerade nicht prüfen.'; });
    const el = m.querySelector('.sich'); if (!el) return; const file = el.querySelector('input'), info = (t) => { el.querySelector('.bkinfo').textContent = t; }, mod = import('../../js/sicherung.js');
    mod.then((s) => { const t = s.lastSave(); info(t ? `Letzte Sicherung: ${new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Noch keine Sicherung auf diesem Gerät.'); }).catch(() => info('Die Sicherung lässt sich gerade nicht laden.'));
    el.querySelector('[data-bk=save]').onclick = async () => { P.save(); try { await (await mod).save(); info('Gesichert. Leg die Datei an einem Ort ab, den du wiederfindest.'); } catch (e) { if (e.name !== 'AbortError') info('Das Sichern hat nicht geklappt. Versuch es noch einmal.'); } };
    el.querySelector('[data-bk=load]').onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files[0]; file.value = ''; if (!f) return;
      try { const s = await mod, d = await s.readBackup(f); P.save(); await s.restore(d); P.zu = true; info('Eingespielt. Alle Stände sind zusammengeführt.'); setTimeout(() => location.reload(), 1200); } catch (e) { info(e.message || 'Das Einspielen hat nicht geklappt.'); }
    };
  };

  /* ---------- Dialoge ---------- */
  const dlg = document.getElementById('dlg');
  P.sheetUp = (t, html) => { dlg.innerHTML = `<div class="dl card"><header><h2>${t}</h2><button class="x" aria-label="Schließen">×</button></header><div class="bd"></div></div>`; const b = dlg.querySelector('.bd'); b.innerHTML = html; if (!dlg.open) dlg.showModal(); return b; };
  P.sheetDown = () => dlg.close();
  dlg.onclick = (e) => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); };
  // Zu welchen Songs passt die Akkordfolge, und um wie viel muss das Keyboard transponieren?
  // Songs mit dem Feld „duo“ passen Takt für Takt zum Gitarrenteil: Keyboard-Takt 1 = Takt 2 der Tab
  P.duoSheet = (s) => P.sheetUp('Zusammen mit der Gitarre', `<ul class="duol"><li><b>Tonart</b>Gleich wie bei Andy Hillier. Lass „Transpose“ am Keyboard auf 0.</li><li><b>Einsatz</b>Dein Takt 1 ist Takt 2 der Gitarren-Tab. Takt 1 ist dort leer: Zählt ihn gemeinsam laut vor.</li><li><b>Tempo</b>Beide gleich: zum Üben 60, wie im Original ${s.bpm}.</li><li><b>Band</b>Lass sie nur auf einem Gerät laufen.</li></ul><p class="hint">Die PLAY-01-Band der Gitarre spielt in Tab-Takt 25 und am Schluss andere Akkorde als die Tab. Ohne Band oder mit eigenem Backing Track passt alles zusammen.</p>`);
  P.fitSheet = (s) => s.duo ? P.duoSheet(s) : P.sheetUp('Passt zu diesen Songs', `<ul class="fits">${s.fit.map(([t, b, n]) => `<li><span><b>${P.esc(t)}</b><small>${P.esc(b)}</small></span><em>${n ? 'Transpose ' + (n > 0 ? '+' : '−') + Math.abs(n) : 'passt direkt'}</em></li>`).join('')}</ul><p>Du spielst immer dieselben Tasten. Willst du zur Originalaufnahme mitspielen, stell am Keyboard „Transpose“ auf den Wert.</p><p class="hint">Stell Transpose wieder auf 0, bevor du in PLAY 01 übst, sonst erkennt es die Tasten nicht. Hier lernst du die Akkorde, nicht die Melodie.${s.parts ? ' Das ist eine kurze Fassung: Zur Aufnahme passt sie Teil für Teil, aber nicht von Anfang bis Ende.' : ''}</p>`);
  P.inputSheet = (cb) => {
    const o = [['touch', 'tipp', 'Bildschirmtasten', 'Direkt hier tippen, zum Ausprobieren'], ['mic', 'mikro', 'Mikrofon', 'Fürs iPad: PLAY 01 hört deinem Keyboard zu'], ['midi', 'kabel', 'USB-MIDI', 'Fürs MacBook in Chrome: am genauesten']];
    const c = P.sheetUp('Womit spielst du?', `<div class="ins">${o.map(([k, i, t, s]) => `<button data-k="${k}" aria-pressed="${P.input.src === k}"><span class="or">${I(i, 28)}</span><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div><p class="msg" role="status">${P.input.src !== 'touch' ? P.esc(P.input.state) : ''}</p>`);
    c.onclick = async (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const msg = c.querySelector('.msg'); msg.textContent = 'Moment …'; const r = await P.input.waehle(b.dataset.k); if (!r.msg) return; msg.textContent = r.msg; c.querySelectorAll('[data-k]').forEach((x) => x.setAttribute('aria-pressed', P.input.src === x.dataset.k)); if (cb) cb(); };
  };

  const KR = P.kids && P.kidsInit({ shell, app, setLive: (x) => { live = x; } });
  const V = { start, kurse, songs, uebungen, werkzeuge, akkorde, fortschritt, einstellungen };
  // Übungsstelle sichern: beim Verlassen, beim Wegwischen und beim Profilwechsel
  let hier = '';
  const merke = () => P.merke(hier, live);
  if (WR) {
    let griff = null;
    WR.halte = () => { const g = merke(); P.save(); if (live && live.halte) live.halte(); griff = P.input.handler; if (griff) P.input.handler = null; return g; };
    WR.weiter = () => { if (griff && live) P.input.handler = griff; griff = null; };
  }
  const sichern = () => { merke(); P.save(); };
  function route() {
    merke(); if (live) live.stop(); live = null; hier = location.hash || '#start'; if (dlg.open) dlg.close(); P.input.dark(); if (KR) { KR(location.hash.slice(1) || 'start'); scrollTo(0, 0); return; } const h = location.hash.slice(1) || 'start', x = h.match(/^(song|lektion|uebung)-(.+)$/);
    if (x) ({ song, lektion, uebung })[x[1]](x[2]); else (V[h] || start)(); scrollTo(0, 0);
  }
  addEventListener('hashchange', route); addEventListener('pagehide', sichern); document.addEventListener('visibilitychange', () => { if (document.hidden) sichern(); });
  route();
})();
