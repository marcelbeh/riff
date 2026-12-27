// Grundlagen: Tonnamen, Mini-Notenschrift für Songs, Fingersatz, Speicher
const P = window.P = {};
P.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
P.el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
P.clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Töne ---------- */
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
P.isWhite = (m) => [0, 2, 4, 5, 7, 9, 11].includes(((m % 12) + 12) % 12);
// Der Ton links vom C heißt in PLAY 01 „B“. Auf den Tasten-Aufklebern steht H, deshalb trägt die Taste zusätzlich ein kleines H (P.tastenName).
// Einstellung „A H C“ für Erwachsene: dann H mit kleinem B. Die schwarze Taste daneben heißt nie nur B, sondern A♯, B♭ oder Ais, sonst gäbe es zwei B
// Kinderbereich: schwarze Tasten heißen wie in den Aufgaben und beim Vorlesen (Fis, Ais).
// Das H steht dort als B, passend zu den Aufklebern auf dem Keyboard. Bei den Erwachsenen bleibt die Einstellung unter „Tonnamen“
const KINDER = { 1: 'Cis', 3: 'Dis', 6: 'Fis', 8: 'Gis', 10: 'Ais', 11: 'B' };
P.name = (m, flat) => {
  if (P.kids && KINDER[((m % 12) + 12) % 12]) return KINDER[((m % 12) + 12) % 12];
  const n = (flat ? FLAT : SHARP)[((m % 12) + 12) % 12];
  if (P.s && P.s.names === 'de') return n === 'B' ? 'H' : n;
  return n;
};
// Name eines Tons im Stück: Das geschriebene Vorzeichen gilt (Es in c-Moll, Fis in D-Dur), sonst die Tonart des Stücks
P.nameVon = (n, song) => P.name(n.m, n.be ?? song.flat);
P.istB = (m) => ((m % 12) + 12) % 12 === 11;
P.hz = (t = 'H') => `<small class="hz" aria-hidden="true">${t}</small>`;
P.tastenName = (m) => P.name(m) + (P.istB(m) ? P.hz(P.name(m) === 'H' ? 'B' : 'H') : '');
P.chordName = (c) => { if (!(P.s && P.s.names === 'de')) return c.replace('b', '♭').replace('#', '♯'); return c.replace(/^B(?!b)/, 'H').replace('#', '♯').replace('b', '♭'); };
// Stufe auf der Notenleiter (C4 = 28), Vorzeichen
P.staff = (m, flat) => { const n = (flat ? FLAT : SHARP)[m % 12]; return { st: (Math.floor(m / 12) - 1) * 7 + 'CDEFGAB'.indexOf(n[0]), acc: n[1] || '' }; };

/* ---------- Mini-Notenschrift: "E4 F G:2/5 C4+E4+G4:4/135 -:1 |" ---------- */
P.line = (txt, h) => {
  let b = 0, o = 4; const out = [];
  txt.split(/[\s|]+/).filter(Boolean).forEach((tok) => {
    const x = tok.match(/^([^:/]+)(?::([\d.]+))?(?:\/(\d+))?$/);
    if (!x) throw new Error('Notenschrift: ' + tok);
    const d = x[2] ? +x[2] : 1;
    if (x[1] !== '-') x[1].split('+').forEach((n, i) => {
      const q = n.match(/^([A-G])([#b]?)(\d?)$/);
      if (!q) throw new Error('Ton: ' + n);
      if (q[3]) o = +q[3];
      out.push({ h, m: 12 * (o + 1) + SEMI[q[1]] + (q[2] === '#' ? 1 : q[2] === 'b' ? -1 : 0), b, d, f: x[3] ? +(x[3][i] || 0) : 0, be: q[2] ? q[2] === 'b' : undefined });
    });
    b += d;
  });
  return { notes: out, len: b };
};
P.build = (s) => {
  if (s.notes) return s;
  const r = P.line(s.r || '', 'r'), l = P.line(s.l || '', 'l');
  P.fingers(r.notes, 'r'); P.fingers(l.notes, 'l');
  let b = 0;
  const ch = (s.ch || '').split(/\s+/).filter(Boolean).map((t) => { const [n, d] = t.split(':'), e = { n, b }; b += +(d || 1); return e; }).filter((e) => e.n !== '-');
  s.notes = [...r.notes, ...l.notes].sort((a, c) => a.b - c.b || a.m - c.m);
  s.end = Math.max(r.len, l.len); s.chords = ch; s.beats = s.beats || 4; s.pick = s.pick || 0;
  return s;
};
P.hands = (s) => { P.build(s); const r = s.notes.some((n) => n.h === 'r'), l = s.notes.some((n) => n.h === 'l'); return r && l ? 'b' : l ? 'l' : 'r'; };

/* ---------- Fingersatz-Vorschlag (kürzester Weg über fünf Finger) ---------- */
P.fingers = (notes, h) => {
  const g = []; notes.forEach((n) => { const p = g[g.length - 1]; if (p && Math.abs(p[0].b - n.b) < .02) p.push(n); else g.push([n]); });
  const s = h === 'r' ? 1 : -1;
  let run = [];
  const flush = () => {
    if (!run.length) return;
    const lo = Math.min(...run.map((n) => n.m)), hi = Math.max(...run.map((n) => n.m));
    let cost = [0, 1, 2, 3, 4, 5].map((f) => f === 0 ? 1e9 : run[0].f && run[0].f !== f ? 1e9 : (hi - lo <= 9 ? Math.abs((s > 0 ? run[0].m - lo : hi - run[0].m) / 1.8 - (f - 1)) : 0) + (f === 1 && !P.isWhite(run[0].m) ? 1 : 0));
    const back = [];
    for (let i = 1; i < run.length; i++) {
      const d = (run[i].m - run[i - 1].m) * s, nx = [1e9], bk = [0];
      for (let f = 1; f <= 5; f++) {
        let best = 1e9, from = 1;
        for (let p = 1; p <= 5; p++) {
          let c, df = f - p;
          if (!d) c = df ? 3 : 0;
          else if (!df) c = 5 + Math.abs(d) * .4;
          else if (Math.sign(df) === Math.sign(d)) c = Math.max(0, Math.abs(Math.abs(d) - Math.abs(df) * 1.75) - .8) * 1.2;
          else if (d > 0 && f === 1 && p < 5 && d < 4) c = 2.6;
          else if (d < 0 && p === 1 && f < 5 && d > -4) c = 2.6;
          else c = 14;
          if (f === 1 && !P.isWhite(run[i].m)) c += 1.2;
          c += f === 4 ? .1 : f === 5 ? .12 : 0;
          if (cost[p] + c < best) { best = cost[p] + c; from = p; }
        }
        if (run[i].f && run[i].f !== f) best = 1e9;
        nx.push(best); bk.push(from);
      }
      cost = nx; back.push(bk);
    }
    let f = 1; for (let k = 2; k <= 5; k++) if (cost[k] < cost[f]) f = k;
    for (let i = run.length - 1; i >= 0; i--) { run[i].f = f; if (i) f = back[i - 1][f]; }
    run = [];
  };
  g.forEach((c) => {
    if (c.length === 1) { run.push(c[0]); return; }
    flush(); if (c.every((n) => n.f)) return;
    const a = [...c].sort((x, y) => (x.m - y.m) * s), sp = Math.abs(a[a.length - 1].m - a[0].m);
    const set = a.length === 2 ? (sp <= 4 ? [1, 3] : [1, 5]) : a.length === 3 ? ((Math.abs(a[1].m - a[0].m) <= 3 && sp >= 8) || Math.abs(a[2].m - a[1].m) >= 5 ? [1, 2, 5] : [1, 3, 5]) : a.length === 4 ? [1, 2, 3, 5] : [1, 2, 3, 4, 5];
    a.forEach((n, i) => { n.f = set[i] || 0; });
  });
  flush();
};

/* ---------- Tastatur-Ausschnitt ---------- */
P.range = (notes, oct) => {
  let lo = 60, hi = 71;
  if (notes.length) { lo = Math.min(...notes.map((n) => n.m)); hi = Math.max(...notes.map((n) => n.m)); }
  lo = Math.max(36, Math.floor(lo / 12) * 12); hi = Math.min(96, Math.floor(hi / 12) * 12 + 11); if (hi === 96) hi = 96;
  while ((hi - lo + 1) / 12 < oct) { if (lo > 48 || hi >= 95) lo -= 12; else hi += 12; }
  return [Math.max(36, lo), Math.min(96, hi)];
};
P.geo = (lo, hi) => {
  const k = {}; let w = 0, n = 0; for (let m = lo; m <= hi; m++) if (P.isWhite(m)) n++;
  const u = 1 / n;
  for (let m = lo; m <= hi; m++) { if (P.isWhite(m)) { k[m] = { x: w * u, w: u, white: true, i: w }; w++; } else k[m] = { x: w * u - u * .31, w: u * .62, white: false }; }
  return { k, n };
};

/* ---------- Speicher (nur auf diesem Gerät) ---------- */
const mem = {};
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }, set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* egal */ } } };
// Wer spielt, legt js/wer.js vor diesem Skript fest. Jede Person hat ihren eigenen Speicher, er steht bis zum Neuladen fest.
const WER = window.WER || { id: 'marcel', name: 'Profil 1', stand: 'pianova.v1' };
P.wer = WER.id; P.kids = !!WER.kids; document.documentElement.classList.toggle('kids', P.kids); document.documentElement.classList.toggle('kidsmode', P.kids);
if (WER.halt) { ls.set = () => true; ls.del = () => {}; } // Seite wird gerade verlassen: nichts mehr schreiben
const KEY = WER.stand;
const fresh = () => ({ name: WER.name, names: P.kids ? 'de' : 'int', vorlesen: true, licht: true, kid: { stars: {}, games: {}, neu: {} }, keyNames: true, metro: true, other: true, band: true, bandVol: 1, kopf: false, echo: false, griffe: true, akkrechts: false, days: {}, sec: 0, lessons: {}, songs: {}, drills: {}, fav: [], ach: {}, own: [], last: null, punkt: null, run10: 0, plan: 20, heute: null, wdh: {} });
P.frisch = fresh;
let stand = ls.get(KEY); // was dieses Fenster zuletzt gelesen oder geschrieben hat
let saved = null; try { saved = JSON.parse(stand || 'null'); } catch (e) { /* neu anfangen */ }
P.s = Object.assign(fresh(), saved || {}, { name: WER.name });
P.first = !saved;
// Dieselbe Person kann in zwei Fenstern offen sein. Vor dem Schreiben wird deshalb nachgesehen, ob ein anderes Fenster gespeichert hat,
// und dessen Stand eingearbeitet (Regeln in js/abgleich.js). P.s und alles darin bleiben dieselben Objekte, laufende Übungen merken nichts.
const lesen = (t) => { try { const x = JSON.parse(t); return x && typeof x === 'object' && !Array.isArray(x) ? x : null; } catch (e) { return null; } };
const flach = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const uebernimm = (ziel, quelle) => { Object.keys(ziel).forEach((k) => { if (!(k in quelle)) delete ziel[k]; }); Object.keys(quelle).forEach((k) => { if (flach(ziel[k]) && flach(quelle[k])) uebernimm(ziel[k], quelle[k]); else ziel[k] = quelle[k]; }); };
const neuAm = () => { const n = lesen(ls.get('play01.neu')); return (n && n[KEY]) || 0; };
let regeln = null, regelnFehlen = false, offen = false, beginn = neuAm();
if (typeof document !== 'undefined' && document.currentScript) import(new URL('../../js/abgleich.js', document.currentScript.src).href).then((m) => { regeln = m; }, () => { regelnFehlen = true; }).then(() => { if (offen) P.save(); });
const schreib = () => { const t = JSON.stringify(P.s), ok = ls.set(KEY, t); if (ok) stand = t; offen = false; return ok; };
P.save = () => {
  if (P.zu) return true; both.flush();
  const jetzt = ls.get(KEY);
  if (jetzt !== stand && lesen(jetzt)) {
    if (neuAm() > beginn) { beginn = neuAm(); uebernimm(P.s, Object.assign(fresh(), lesen(jetzt), { name: WER.name })); stand = jetzt; return true; } // im anderen Fenster von vorn begonnen: das gilt
    if (!regeln && !regelnFehlen) { offen = true; return true; } // Regeln laden noch, gleich danach wird gespeichert
    if (regeln) uebernimm(P.s, Object.assign(regeln.zusammen(KEY, lesen(stand), P.s, lesen(jetzt)), { name: WER.name }));
  }
  return schreib();
};
// Tagesplan: was heute schon geschafft ist (kurs, song, uebung). Gilt nur für heute, am nächsten Tag ist alles wieder offen.
P.heuteOk = (art, was) => { const d = P.day(); if (!P.s.heute || P.s.heute.d !== d) P.s.heute = { d, ok: {} }; P.s.heute.ok[art] = was ? String(was).slice(0, 80) : 1; P.save(); };
P.heuteWas = (art) => (P.heuteHat(art) && typeof P.s.heute.ok[art] === 'string' ? P.s.heute.ok[art] : '');
// Wiederholung: geschaffte Lektion, deren Abstand abgelaufen ist. Abstand wächst mit jeder Wiederholung: 4, 10, 30 Tage.
P.faellig = () => { const heute = Date.parse(P.day()), out = []; P.KURSE.forEach((k) => k.lessons.forEach((l) => { const d = P.s.lessons[l.id]; if (!d || d === true) return; const n = (P.s.wdh || {})[l.id] || 0, tage = (heute - Date.parse(d)) / 864e5; if (tage >= [4, 10, 30][Math.min(n, 2)]) out.push({ k, l, tage }); })); return out.sort((a, b) => b.tage - a.tage)[0] || null; };
P.heuteHat = (art) => !!(P.s.heute && P.s.heute.d === P.day() && P.s.heute.ok && P.s.heute.ok[art]);
P.reset = () => {
  // Kennzeichen für den Online-Speicher: Ab hier gilt der neue Anfang, auch auf den anderen Geräten
  let neu = {}; try { neu = JSON.parse(ls.get('play01.neu')) || {}; } catch (e) { /* erster Neubeginn */ } beginn = Date.now(); neu = { ...neu, [KEY]: beginn };
  if (P.beide) { // Profil 1: auch der Keyboard-Anteil an der gemeinsamen Übungszeit, die Gitarre behält ihren
    both.flush(); const t = both.read('riff.practice'), a = both.read('riff.practice.art');
    Object.keys(a).forEach((k) => { const s = Number(a[k] && a[k].keyboard) || 0; if (!s) return; delete a[k].keyboard; const r = (Number(t[k]) || 0) - s; if (r >= 1) t[k] = r; else delete t[k]; if (!Object.keys(a[k]).length) delete a[k]; });
    ls.set('riff.practice', JSON.stringify(t)); ls.set('riff.practice.art', JSON.stringify(a)); neu['riff.practice'] = neu['riff.practice.art'] = beginn;
  }
  ls.set('play01.neu', JSON.stringify(neu));
  const own = P.s.own; P.s = Object.assign(fresh(), { own, name: P.s.name }); schreib();
};
// Angefangene Übung: eine Stelle je Person. h = Adresse, t = Titel, wo = lesbare Stelle, d = was die Übung zum Fortsetzen braucht.
// Jede Übung bietet dafür live.punkt() an. Nichts angefangen oder fertig: null, dann verschwindet eine alte Stelle derselben Übung.
P.punktFuer = (h) => { const p = P.s.punkt; return p && typeof p === 'object' && p.h === h && p.d ? p.d : null; };
P.merke = (h, live) => {
  if (!live || !live.punkt) return false;
  const x = live.punkt(); if (x) { P.s.punkt = { h, t: x.t, wo: x.wo, d: x.d, at: Date.now() }; return true; }
  if (P.s.punkt && P.s.punkt.h === h) P.s.punkt = null; return false;
};
P.day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// Bei Profil 1 zählen Gitarre und Keyboard zusammen (riff.practice). Die anderen zählen nur für sich
P.inRiff = typeof location !== 'undefined' && /\/riff\//.test(location.pathname);
P.beide = P.inRiff && P.wer === 'marcel';
const both = { read(k) { try { return JSON.parse(ls.get(k)) || {}; } catch (e) { return {}; } }, wait: 0,
  flush() { if (!P.beide) { both.wait = 0; return; } if (both.wait < .5) return; const k = P.day(), t = both.read('riff.practice'), a = both.read('riff.practice.art'); t[k] = (t[k] || 0) + both.wait; a[k] = a[k] || {}; a[k].keyboard = Math.round((a[k].keyboard || 0) + both.wait); both.wait = 0; ls.set('riff.practice', JSON.stringify(t)); ls.set('riff.practice.art', JSON.stringify(a)); } };
// Übungszeit der letzten 730 Tage wie auf der Gitarren-Seite: gesamt und je Instrument, in Minuten
P.zeit = () => {
  if (!P.beide) return { alle: Math.round(P.s.sec / 60), keyboard: Math.round(P.s.sec / 60), gitarre: 0, geteilt: false };
  both.flush(); const t = both.read('riff.practice'), a = both.read('riff.practice.art'), d = new Date(); let all = 0, kb = 0;
  for (let i = 0; i < 730; i++) { const k = P.day(d); all += t[k] || 0; kb += (a[k] && a[k].keyboard) || 0; d.setDate(d.getDate() - 1); }
  return { alle: Math.round(all / 60), keyboard: Math.round(kb / 60), gitarre: Math.round(Math.max(0, all - kb) / 60), geteilt: true };
};
P.didDay = (k) => !!P.s.days[k] || (P.beide && both.read('riff.practice')[k] >= 60);
P.verlauf = () => {
  const t = P.beide ? both.read('riff.practice') : P.s.days, d = new Date(), m = (k) => Math.round((t[k] || 0) / 60), tag = (i) => { const x = new Date(d); x.setDate(d.getDate() - i); return P.day(x); };
  const heute = m(tag(0)), gestern = m(tag(1)); let serie = 0; for (let i = heute ? 0 : 1; i < 60 && m(tag(i)); i++) serie++;
  let zuletzt = null; for (let i = 0; i < 60; i++) if (m(tag(i))) { zuletzt = i; break; }
  return { heute, gestern, serie, zuletzt };
};
// Gemeinsame Meilensteine wie bei der Gitarre (stats.meilen): Profil 1 über beide Instrumente, Profil 2 über das Keyboard
P.meilenRegel = (m, beide) => {
  const tage = Object.keys(m).filter((k) => m[k] >= 1).sort(), sum = Object.values(m).reduce((n, x) => n + x, 0);
  let best = 0, lauf = 0, vor = null; tage.forEach((k) => { const d = new Date(k + 'T12:00'); lauf = vor && Math.round((d - vor) / 864e5) === 1 ? lauf + 1 : 1; best = Math.max(best, lauf); vor = d; });
  const L = [['Erster Übungstag', tage.length >= 1, ''], ['7 Tage in Folge', best >= 7, `Bestwert ${best} ${best === 1 ? 'Tag' : 'Tage'}`], ['10 Stunden geübt', sum >= 600, `${Math.floor(sum / 60)} von 10 Std.`], ['30 Übungstage', tage.length >= 30, `${tage.length} von 30`]];
  if (beide) L.push(['Beide Instrumente gespielt', beide.g > 0 && beide.k > 0, beide.g > 0 ? 'Keyboard fehlt noch' : 'Gitarre fehlt noch']);
  return L;
};
P.meilenHtml = (L, sub) => `<section class="card meilen"><div class="meilen-h"><h2>Meilensteine</h2><span>${L.filter((x) => x[1]).length} von ${L.length}</span></div><p class="meilen-s">${sub}</p><ul>${L.map(([t, on, w]) => `<li class="${on ? 'on' : ''}"><i aria-hidden="true">${on ? '✓' : ''}</i><span><b>${t}</b>${on || !w ? '' : `<small>${w}</small>`}</span><span class="sr-only">${on ? 'erreicht' : 'noch offen'}</span></li>`).join('')}</ul></section>`;
P.meilen = () => {
  if (!P.beide) { const m = {}; Object.keys(P.s.days).forEach((d) => { m[d] = Math.round(P.s.days[d] / 60); }); return P.meilenRegel(m); }
  both.flush(); const t = both.read('riff.practice'), a = both.read('riff.practice.art'), m = {}; let g = 0, k = 0;
  Object.keys(t).forEach((d) => { m[d] = Math.round(t[d] / 60); const kb = (a[d] && a[d].keyboard) || 0; k += kb; g += Math.max(0, t[d] - kb); });
  return P.meilenRegel(m, { g, k });
};
P.grussSatz = (v) => (v.heute ? `Heute schon ${v.heute} ${v.heute === 1 ? 'Minute' : 'Minuten'} geübt.` : v.serie >= 2 ? `${v.serie} Tage in Folge geübt. Weiter so!` : v.gestern ? `Gestern ${v.gestern} ${v.gestern === 1 ? 'Minute' : 'Minuten'} geübt. Schön, dass du da bist.` : v.zuletzt != null ? 'Schön, dass du wieder da bist.' : 'Bereit für die nächste Session?');
P.streak = () => { const d = new Date(); let n = 0; if (!P.didDay(P.day(d))) d.setDate(d.getDate() - 1); while (P.didDay(P.day(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
let lastHit = 0, dirtySec = 0;
// Übungszeit: Pausen über 20 Sekunden zählen nicht mit
// Richtiger Ton, falsche Oktave: sagt, in welche Richtung es geht. Sonst leer
P.oktave = (m, soll) => { const s = soll.filter((x) => x !== m && (x - m) % 12 === 0).sort((x, y) => Math.abs(x - m) - Math.abs(y - m))[0]; if (s == null) return ''; const n = Math.abs(s - m) / 12, zahl = n === 1 ? 'eine Oktave' : n + ' Oktaven'; return P.kids ? `Fast! Das ${P.name(s)} ist weiter ${s > m ? 'rechts' : 'links'}.` : `Richtiger Ton, aber ${zahl} zu ${s > m ? 'tief' : 'hoch'}.`; };
P.practised = () => {
  const t = Date.now(), g = (t - lastHit) / 1000; lastHit = t;
  const k = P.day(), add = g < 20 ? g : 1;
  P.s.sec += add; P.s.days[k] = Math.round(((P.s.days[k] || 0) + add) * 10) / 10; dirtySec += add; both.wait += add;
  if (dirtySec > 5 || g > 20) { dirtySec = 0; P.save(); }
  if (P.streak() >= 7) P.award('woche');
};
P.right = (ok) => { P.s.run10 = ok ? P.s.run10 + 1 : 0; if (P.s.run10 >= 10) P.award('zehn'); };
P.ACH = [['lektion', 'Erste Lektion', 'geschafft', 'kurse'], ['song', 'Erster Song', 'gelernt', 'songs'], ['zehn', 'Zehn Töne', 'ohne Fehler', 'stern'], ['woche', '7 Tage', 'in Folge', 'feuer'], ['kurs', 'Kurs', 'geschafft', 'schloss']];
P.award = (id) => { if (P.kids || P.s.ach[id]) return; P.s.ach[id] = P.day(); P.save(); const a = P.ACH.find((x) => x[0] === id); P.toast('Erfolg: ' + a[1] + ' ' + a[2]); };
P.toast = (t) => { const e = document.getElementById('toast'); e.textContent = t; e.className = 'on'; clearTimeout(P.tt); P.tt = setTimeout(() => { e.className = ''; }, 3800); };

/* ---------- Eigene Songs ---------- */
P.own = {
  add(song) {
    const id = 'eigen-' + Date.now().toString(36);
    const d = { title: song.title, by: song.by, quelle: song.quelle, bpm: song.bpm, beats: song.beats, pick: song.pick, flat: song.flat, end: song.end, n: song.notes.map((n) => [n.h === 'r' ? 1 : 0, n.m, +n.b.toFixed(3), +n.d.toFixed(3), n.f || 0]) };
    const ok = ls.set('pianova.song.' + id, JSON.stringify(d)); P.s.own.push({ id, title: d.title, by: d.by }); P.save();
    return { id, ok };
  },
  get(id) {
    const meta = P.s.own.find((o) => o.id === id); if (!meta) return null;
    try { const d = JSON.parse(ls.get('pianova.song.' + id)); return { ...d, id, own: true, lv: 'Eigener Song', chords: [], notes: d.n.map(([h, m, b, dd, f]) => ({ h: h ? 'r' : 'l', m, b, d: dd, f })) }; } catch (e) { return null; }
  },
  del(id) { ls.del('pianova.song.' + id); P.s.own = P.s.own.filter((o) => o.id !== id); delete P.s.songs[id]; P.s.fav = P.s.fav.filter((x) => x !== id); if (P.s.last && P.s.last.id === id) P.s.last = null; P.save(); }
};
// Stammt der Song aus einer MIDI-Datei? Vor dem Feld „quelle“ geladene Songs: MIDI hatte immer „Eigene Datei“ als Angabe
P.ausMidi = (s) => s.quelle ? s.quelle === 'midi' : !!s.own && s.by === 'Eigene Datei';
P.song = (id) => { const s = P.SONGS.find((x) => x.id === id); return s ? P.build(s) : P.own.get(id); };
