// Datensicherung als Datei, alle vier Profile in einer. Jede Person wird nur mit sich selbst zusammengeführt. Einspielen führt zusammen und löscht nie etwas, damit iPhone und iPad
// sich gegenseitig ergänzen. Der Freischalt-Code und die geschützten Tabs sind nie enthalten.
import * as db from './db.js';

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const num = (x, lo = 0, hi = 1e14) => { const n = Number(x); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const okKey = (k) => /^[\w.:-]{1,80}$/.test(k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
const keys = (...o) => [...new Set(o.flatMap((x) => Object.keys(obj(x))))].filter(okKey);
const mapKeys = (a, b, fn) => Object.fromEntries(keys(a, b).map((k) => [k, fn(obj(a)[k], obj(b)[k])]));
const maxNum = (a, b) => Math.max(num(a), num(b));

// Je Bereich: wie zwei Stände zusammenkommen (a = hier, b = Datei). Alles wird dabei auf erlaubte Werte geprüft
const EIGEN = /^eigen-[a-z0-9]{1,24}$/; // selbst geladene Keyboard-Songs
const tagText = (d) => /^\d{4}-\d\d-\d\d$/.test(d);
const keyboard = (a, b) => MERGE['pianova.v1'](a, b);
// Lernprotokoll der Kids-Stationen: Schlüssel dürfen „@t“ enthalten, je Station zählt der weitere Stand
const protokoll = (a, b) => {
  const p = obj(a), q = obj(b), n = (x) => num(obj(x).n, 0, 1e5);
  return Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => /^[\w.:@-]{1,80}$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k)).map((k) => {
    const neuer = obj(n(q[k]) > n(p[k]) ? q[k] : p[k]), l = neuer.last;
    return [k, { n: Math.max(n(p[k]), n(q[k])), gut: Math.max(num(obj(p[k]).gut, 0, 1e5), num(obj(q[k]).gut, 0, 1e5)), gutT: Math.max(num(obj(p[k]).gutT, 0, 1e5), num(obj(q[k]).gutT, 0, 1e5)), last: l == null ? null : num(l, 0, 100) }];
  }));
};
// Lektionen: Das Datum gehört zur letzten Wiederholung (wdh zählt sie). Weiter ist, wer öfter wiederholt hat, sonst zählt das spätere Datum
const lektionen = (p, q) => {
  const n = (s, k) => num(obj(s.wdh)[k], 0, 1e4), lessons = mapKeys(p.lessons, q.lessons, (x, y) => [x, y]);
  const wdh = {}; Object.keys(lessons).forEach((k) => { const [x, y] = lessons[k].map((d) => (tagText(d) ? d : '')), i = n(p, k), j = n(q, k); lessons[k] = (!x || !y || i === j ? [x, y].sort()[1] : i > j ? x : y) || undefined; if (i || j) wdh[k] = Math.max(i, j); });
  return { lessons, wdh };
};
// Schwierige Takte eines Songs: [von, bis, Tag], die neuere Angabe zählt
const hart = (x, y) => { const o = (h) => (Array.isArray(h) && h.length === 3 && tagText(h[2]) ? [num(h[0], 1, 999), num(h[1], 1, 999), h[2]] : null), a = o(x), b = o(y); return !a ? b : !b ? a : b[2] > a[2] ? b : a; };
const liedStand = (x, y, date) => { const r = {}; keys(x, y).forEach((k) => { const m = obj(x)[k], n = obj(y)[k]; if (k === 'hart') { const h = hart(m, n); if (h) r.hart = h; } else r[k] = typeof (m ?? n) === 'string' ? date(m, n) : Math.max(num(m, 0, k === 'tempo' ? 300 : 100), num(n, 0, k === 'tempo' ? 300 : 100)); }); return r; };
// Heute schon Geschafftes: am selben Tag zusammen, sonst der spätere Tag
const heute = (x, y) => { const o = (h) => (tagText(obj(h).d) ? { d: h.d, ok: Object.fromEntries(keys(h.ok).map((k) => [k, typeof h.ok[k] === 'string' ? h.ok[k].slice(0, 80) : 1])) } : null), a = o(x), b = o(y); return !a ? b : !b ? a : a.d === b.d ? { d: a.d, ok: { ...b.ok, ...a.ok } } : a.d > b.d ? a : b; };
// Häkchen im Gitarrenplan gelten nur für heute: vom selben Tag zusammen, ältere aus der Datei zählen nicht
const datum = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const haken = (x, y) => { const t = datum(), l = (o) => (Array.isArray(obj(o)[t]) ? obj(o)[t] : []).map(String).filter(okKey), neu = l(y); return neu.length ? { ...obj(x), [t]: [...new Set([...l(x), ...neu])] } : obj(x); };
// Familie verwalten: je Angabe zählt die spätere. stimme.familie: Schlüssel zu Picos Begrüßungen mit Namen (pianova/stimme/familie.bin)
const angabe = (x, gut) => (Array.isArray(x) && typeof x[0] === 'string' && gut(x[0]) ? [x[0], num(x[1])] : null);
const angaben = (p, q, gut) => Object.fromEntries(keys(p, q).map((k) => { const a = angabe(obj(p)[k], gut), b = angabe(obj(q)[k], gut); return [k, !a ? b : !b ? a : b[1] > a[1] || (b[1] === a[1] && b[0] > a[0]) ? b : a]; }).filter(([, v]) => v));
export const FAMILIE = 'play01.familie';
export const MERGE = {
  [FAMILIE]: (a, b) => { const p = obj(a), q = obj(b); return { namen: angaben(p.namen, q.namen, (n) => n.length <= 20 && !/[<>&"]/.test(n)), weg: angaben(p.weg, q.weg, (w) => w === 'klein' || w === 'gross'), bild: angaben(p.bild, q.bild, (x) => /^[a-z]{2,16}$/.test(x)), stimme: angaben(p.stimme, q.stimme, (s) => /^[A-Za-z0-9+/]{43}=$/.test(s)) }; },
  // Profil 1 am Keyboard: Lektionen, Bestwerte und Erfolge zusammenführen, Einstellungen vom eigenen Gerät behalten
  'pianova.v1': (a, b) => {
    const p = obj(a), q = obj(b); const date = (x, y) => [x, y].filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort()[0]; const list = (x) => (Array.isArray(x) ? x : []);
    const days = mapKeys(p.days, q.days, (x, y) => Math.max(num(x, 0, 86400), num(y, 0, 86400)));
    const own = new Map(); [...list(p.own), ...list(q.own)].forEach((o) => { const id = String(obj(o).id); if (EIGEN.test(id) && !own.has(id)) own.set(id, { id, title: String(o.title || 'Eigener Song').slice(0, 120), by: String(o.by || '').slice(0, 120) }); });
    return { ...p, days, sec: Object.values(days).reduce((n, x) => n + x, 0), own: [...own.values()],
      ...lektionen(p, q), ...(p.stufe || q.stufe ? { stufe: Math.max(num(p.stufe, 0, 5), num(q.stufe, 0, 5)) } : {}), heute: heute(p.heute, q.heute), ach: mapKeys(p.ach, q.ach, date),
      drills: mapKeys(p.drills, q.drills, (x, y) => Math.max(num(x, 0, 100), num(y, 0, 100))),
      songs: mapKeys(p.songs, q.songs, (x, y) => liedStand(x, y, date)),
      fav: [...new Set([...list(p.fav), ...list(q.fav)].map(String))].filter(okKey) };
  },
  // Profil 2 am Keyboard: gleiche Regeln, eigener Stand
  'pianova.caro': (a, b) => keyboard(a, b),
  // Profil 3: wie oben, dazu alles aus dem Kids-Bereich
  'pianova.kids': (a, b) => {
    const r = keyboard(a, b), p = obj(obj(a).kid), q = obj(obj(b).kid), st = (x, y) => Math.max(num(x, 0, 3), num(y, 0, 3));
    const kid = { ...p, stars: mapKeys(p.stars, q.stars, st), games: mapKeys(p.games, q.games, st), offen: !!p.offen, log: protokoll(p.log, q.log), welten: mapKeys(p.welten, q.welten, () => 1) };
    const wolkenSterne = [p.wolkenSterne, q.wolkenSterne].find((n) => [1, 2, 3].includes(n)); if (wolkenSterne) kid.wolkenSterne = wolkenSterne;
    ['entdeckt', 'besser', 'zaeh', 'hb', 'flug', 'rakete'].forEach((k) => { if (p[k] || q[k]) kid[k] = 1; });
    const seit = [p.besucht, q.besucht].filter(tagText).sort()[0]; if (seit) kid.besucht = seit;
    // Wolkenreich: Versuche je Schritt, und seit wann eine Aufgabe zwei Sterne hat (der dritte geht frühestens am nächsten Tag)
    if (p.fehl || q.fehl) kid.fehl = Object.fromEntries([...new Set([...Object.keys(obj(p.fehl)), ...Object.keys(obj(q.fehl))])].filter((k) => /^[\w-]{1,80}@[1-3]$/.test(k)).map((k) => [k, Math.max(num(obj(p.fehl)[k], 0, 999), num(obj(q.fehl)[k], 0, 999))]));
    if (p.reif || q.reif) kid.reif = Object.fromEntries(Object.entries(mapKeys(p.reif, q.reif, (x, y) => [x, y].filter(tagText).sort()[0])).filter(([, v]) => v));
    // Eigenes Zwischenspiel: das vom eigenen Gerät, sonst das andere
    const solo = [p.solo, q.solo].map((l) => (Array.isArray(l) ? l.filter((n) => Array.isArray(n) && n.length === 3 && n.every((v) => typeof v === 'number' && v >= 0 && v <= 127)).slice(0, 64) : [])).find((l) => l.length); if (solo) kid.solo = solo; else delete kid.solo;
    // Sternenreise: eigener Song (Akkorde und Melodie), Konzertmappe, erledigte Funksprüche
    const toene = (l) => (Array.isArray(l) ? l.filter((n) => Array.isArray(n) && n.length === 3 && n.every((v) => typeof v === 'number' && v >= 0 && v <= 127)).slice(0, 64) : []), AK = ['C', 'F', 'G', 'Am'];
    const eigener = [p.song, q.song].map((s) => { const o = obj(s), m = toene(o.m); return AK.includes(o.a) && AK.includes(o.b) ? { a: o.a, b: o.b, ...(m.length ? { m } : {}) } : null; }).find(Boolean); if (eigener) kid.song = eigener; else delete kid.song;
    const mappe = [p.mappe, q.mappe].map((l) => (Array.isArray(l) ? l.filter((s) => typeof s === 'string' && /^[\w-]{1,80}$/.test(s)).slice(0, 3) : [])).find((l) => l.length); if (mappe) kid.mappe = mappe; else delete kid.mappe;
    if (p.funk || q.funk) kid.funk = mapKeys(p.funk, q.funk, () => 1);
    if (p.stufe || q.stufe) kid.stufe = mapKeys(p.stufe, q.stufe, (x, y) => Math.max(num(x, 0, 3), num(y, 0, 3)));
    r.kid = kid; return r;
  },
  // Profil 4: gleiche Regeln wie Profil 3, eigener Stand
  'pianova.leni': (a, b) => MERGE['pianova.kids'](a, b),
  'riff.school': (a, b) => mapKeys(a, b, (x, y) => { const p = obj(x), q = obj(y); const r = { step: Math.max(num(p.step, 0, 3), num(q.step, 0, 3)) }; ['learn', 'drill', 'quiz', 'exam'].forEach((f) => { if (p[f] || q[f]) r[f] = true; }); const at = maxNum(p.at, q.at); if (at) r.at = at; const qa = maxNum(p.qAt, q.qAt); if (qa) r.qAt = qa; const qs = q.qs == null || (p.qs != null && Math.max(num(p.qAt), num(p.at)) >= Math.max(num(q.qAt), num(q.at))) ? p.qs : q.qs; if (qs != null) r.qs = num(qs, 0, 100); return r; }),
  'riff.mess': (a, b) => { const p = obj(a), q = obj(b), drei = (x) => (Array.isArray(x) && x.length === 3 ? x.map((n) => num(n, 0, 1e6)) : null); return { bend: mapKeys(p.bend, q.bend, (x, y) => { const m = drei(x), n = drei(y); return !m ? n : !n ? m : m[1] >= n[1] ? m : n; }), ex: mapKeys(p.ex, q.ex, (x, y) => ({ ok: Math.max(num(obj(x).ok, 0, 999), num(obj(y).ok, 0, 999)), fail: Math.max(num(obj(x).fail, 0, 999), num(obj(y).fail, 0, 999)) })) }; },
  'riff.hals': (a, b) => mapKeys(a, b, (x, y) => [0, 1, 2, 3, 4].map((i) => Math.max(num((x || [])[i], 0, 3), num((y || [])[i], 0, 3)))),
  'riff.ohr': (a, b) => ({ level: [0, 1, 2, 3, 4].map((i) => Math.max(num((obj(a).level || [])[i], 0, 3), num((obj(b).level || [])[i], 0, 3))) }),
  'riff.licks': (a, b) => mapKeys(a, b, (x, y) => !!(x || y)),
  'riff.practice': (a, b) => mapKeys(a, b, (x, y) => Math.max(num(x, 0, 86400), num(y, 0, 86400))),
  'riff.practice.art': (a, b) => mapKeys(a, b, (x, y) => mapKeys(x, y, (m, n) => Math.max(num(m, 0, 86400), num(n, 0, 86400)))),
  'riff.bootcamp': (a, b) => {
    const p = obj(a), q = obj(b); const list = (x) => (Array.isArray(x) ? x : []);
    const own = a != null;
    return { phase: num(own ? p.phase : q.phase, 0, 4), part: num(own ? p.part : q.part, 0, 11), bars: mapKeys(p.bars, q.bars, (x, y) => Math.max(num(x, 0, 132), num(y, 0, 132))), goals: mapKeys(p.goals, q.goals, (x, y) => [...new Set([...list(x), ...list(y)].map((n) => num(n, 0, 9)))]), days: haken(p.days, q.days) };
  },
  'riff.sound': (a, b) => {
    const p = obj(a), q = obj(b); const amp = (v) => (Array.isArray(v) && v.length === 5 ? v.map((n) => num(n, 0, 10)) : null);
    const own = {}; keys(q.own, p.own).forEach((k) => { const v = amp(obj(p.own)[k]) || amp(obj(q.own)[k]); if (v) own[k] = v; });
    const pick = (k) => String(p[k] || q[k] || '').slice(0, 20); return { guitar: pick('guitar'), preset: pick('preset'), own };
  },
  'riff.notiz': (a, b) => { const p = obj(a), q = obj(b); const x = num(q.at) > num(p.at) ? q : p; return { text: String(x.text || '').slice(0, 4000), at: num(x.at) }; }
};
// Einstellungen, Elternschalter und angefangene Übung gehören zum Gerät. Aus der Datei kommen sie nur, wenn die Person hier noch nichts geübt hat.
// Ein Stand mit reinen Vorgaben zählt als leer: Er entsteht schon, wenn man die App zum Einspielen öffnet
export const leer = (x) => { const s = obj(x), k = obj(s.kid), n = (o) => Object.keys(obj(o)).length; return !Object.values(obj(s.days)).some((t) => Number(t) > 0) && ![s.lessons, s.songs, s.drills, s.ach, k.stars, k.games, k.log].some(n); };
const SCHALTER = ['vorlesen', 'licht', 'keyNames', 'metro', 'other', 'band', 'kopf', 'echo', 'griffe', 'akkrechts'];
const einfach = (v) => (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean' || v === null || (typeof v === 'string' && v.length <= 80);
const stelle = (x) => {
  const p = obj(x); if (!/^#[\w-]{1,80}$/.test(p.h) || typeof p.t !== 'string' || typeof p.wo !== 'string') return null;
  return { h: p.h, t: p.t.slice(0, 120), wo: p.wo.slice(0, 120), d: Object.fromEntries(Object.entries(obj(p.d)).filter(([k, v]) => okKey(k) && (einfach(v) || (Array.isArray(v) && v.length <= 200 && v.every(einfach))))), at: num(p.at) };
};
export function einstellungen(ziel, quelle) {
  const q = obj(quelle), r = { ...ziel };
  SCHALTER.forEach((k) => { if (typeof q[k] === 'boolean') r[k] = q[k]; });
  if (['de', 'int'].includes(q.names)) r.names = q.names;
  if (typeof q.bandVol === 'number') r.bandVol = num(q.bandVol, 0, 2);
  if (typeof q.plan === 'number') r.plan = num(q.plan, 5, 120);
  const p = stelle(q.punkt); if (p) r.punkt = p;
  if (r.kid && obj(q.kid).offen === true) r.kid = { ...r.kid, offen: true };
  if (r.kid && [1, 2, 3].includes(obj(q.kid).wolkenSterne) && ![1, 2, 3].includes(obj(r.kid).wolkenSterne)) r.kid = { ...r.kid, wolkenSterne: obj(q.kid).wolkenSterne };
  if (r.kid && ['klein', 'gross'].includes(obj(q.kid).weg)) r.kid = { ...r.kid, weg: q.kid.weg };
  return r;
}
export const PROFILE = ['pianova.v1', 'pianova.caro', 'pianova.kids', 'pianova.leni'];
// Angefangene Stelle im Gitarren-Studio
const gitarrenStelle = (x) => { const p = obj(x); return okKey(String(p.id)) && num(p.bar) >= 1 ? { id: String(p.id), bar: num(p.bar, 1, 9999), loop: !!p.loop, from: p.from == null ? null : num(p.from, 1, 9999), to: p.to == null ? null : num(p.to, 1, 9999), at: num(p.at) } : null; };
// Persönliche Einstellungen gelten nur, wenn hier noch nichts steht
const PLAIN = ['riff.schule.tag', 'riff.metro', 'riff.a4', 'riff.bendSteps'];

export const cleanPassage = (p) => {
  const q = obj(p); if (!okKey(String(q.id))) return null;
  const out = { ...q, id: String(q.id), name: String(q.name || 'Passage').slice(0, 80), from: num(q.from, 1, 999), to: num(q.to, 1, 999) };
  ['safe', 'lastAt'].forEach((k) => { if (k in out) out[k] = out[k] == null ? null : num(out[k], 0, 1e14); });
  return out;
};

// Töne: [rechte Hand 0/1, Tonhöhe, Beginn, Dauer, Finger]
const cleanSong = (v) => {
  const s = obj(v); if (!Array.isArray(s.n) || !s.n.length) return null;
  const n = s.n.filter(Array.isArray).slice(0, 50000).map((x) => [num(x[0], 0, 1), Math.round(num(x[1], 36, 96)), num(x[2], 0, 1e5), num(x[3], .05, 1e4), Math.round(num(x[4], 0, 5))]);
  return { title: String(s.title || 'Eigener Song').slice(0, 120), by: String(s.by || '').slice(0, 120), ...(['midi', 'noten'].includes(s.quelle) ? { quelle: s.quelle } : {}), bpm: num(s.bpm, 20, 300), beats: num(s.beats, 1, 16), pick: num(s.pick, 0, 16), flat: !!s.flat, end: num(s.end, 1, 1e5), n };
};

export async function collect() {
  const ls = {};
  [...Object.keys(MERGE), ...PLAIN, 'riff.punkt'].forEach((k) => { const v = read(k); if (v != null) ls[k] = v; });
  const pianova = {}; // Töne der selbst geladenen Keyboard-Songs
  ['pianova.v1', 'pianova.caro'].flatMap((k) => { const own = obj(ls[k]).own; return Array.isArray(own) ? own : []; }).forEach((o) => { const v = read('pianova.song.' + o.id); if (v) pianova[o.id] = v; });
  const passages = {};
  for (const s of await db.getAll('songs')) if ((s.passages || []).length) passages[s.id] = s.passages;
  // Kennung bleibt „continuum“, damit ältere Sicherungen weiter passen
  return { app: 'continuum', format: 1, at: Date.now(), ls, passages, pianova };
}

export async function save() {
  const day = datum();
  const file = new File([JSON.stringify(await collect())], `PLAY-01-Sicherung-${day}.json`, { type: 'application/json' });
  const touch = navigator.maxTouchPoints > 1;
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] }); // iPhone, iPad: „In Dateien sichern“ oder AirDrop
  else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  try { localStorage.setItem('riff.sicherung', String(Date.now())); } catch (e) { /* privat */ }
}
export const lastSave = () => { try { return Number(localStorage.getItem('riff.sicherung')) || 0; } catch (e) { return 0; } };

// Prüfen, bevor etwas geändert wird
export async function readBackup(file) {
  if (!file || file.size > 5e6) throw new Error('Diese Datei ist keine PLAY-01-Sicherung.');
  let d; try { d = JSON.parse(await file.text()); } catch (e) { throw new Error('Diese Datei ist keine PLAY-01-Sicherung.'); }
  if (!d || d.app !== 'continuum' || d.format !== 1 || typeof d.ls !== 'object') throw new Error('Diese Datei ist keine PLAY-01-Sicherung.');
  return d;
}
export async function restore(d, kopie = true) {
  if (kopie && window.SCHUTZ) await window.SCHUTZ.kopie('vor dem Einspielen');
  const ohneGitarre = read('riff.punkt') == null && !Object.values(obj(read('riff.practice'))).some((t) => Number(t) > 0);
  Object.entries(MERGE).forEach(([k, fn]) => {
    if (d.ls[k] == null) return;
    const hier = read(k), x = fn(hier, d.ls[k]);
    localStorage.setItem(k, JSON.stringify(PROFILE.includes(k) && leer(hier) ? einstellungen(x, d.ls[k]) : x));
  });
  const g = ohneGitarre && gitarrenStelle(d.ls['riff.punkt']); if (g) localStorage.setItem('riff.punkt', JSON.stringify(g));
  PLAIN.forEach((k) => { if (read(k) == null && Number.isFinite(Number(d.ls[k])) && d.ls[k] != null) localStorage.setItem(k, String(Number(d.ls[k]))); });
  Object.entries(obj(d.pianova)).forEach(([id, v]) => { const c = EIGEN.test(id) && read('pianova.song.' + id) == null && cleanSong(v); if (c) localStorage.setItem('pianova.song.' + id, JSON.stringify(c)); });
  let skipped = 0;
  for (const [id, list] of Object.entries(obj(d.passages))) {
    if (!Array.isArray(list)) continue;
    const s = await db.get('songs', id);
    if (!s) { skipped += list.length; continue; }
    const mine = new Map((s.passages || []).map((p) => [String(p.id), p]));
    list.map(cleanPassage).filter(Boolean).forEach((p) => { const o = mine.get(p.id); if (!o || num(p.lastAt) > num(o.lastAt)) mine.set(p.id, p); });
    await db.put('songs', { ...s, passages: [...mine.values()] });
  }
  return skipped;
}
