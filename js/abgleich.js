// Regeln für den Online-Abgleich, ohne Netz und ohne Speicherzugriff, damit sie sich einzeln prüfen lassen.
// Verglichen werden immer drei Fassungen: b = beim letzten Abgleich, l = dieses Gerät, r = online.
//  * Erreichtes (Lektionen, Sterne, Bestwerte, Erfolge) wird nie weniger. Nur „Von vorn“ setzt es zurück, erkennbar an „neu“.
//  * Übungszeit vom selben Tag wird addiert, wenn auf zwei Geräten geübt wurde.
//  * Umschaltbares (Favoriten, „Sitzt“, Meilensteine, Passagen) übernimmt die Änderung gegenüber der letzten Fassung.
import { MERGE, PROFILE, FAMILIE, cleanPassage } from './sicherung.js';

export const KEYBOARD = PROFILE;
export const PASSAGEN = 'gitarre.passagen';
export const BEREICHE = Object.keys(MERGE);
export const PERSON = (k) => (k === FAMILIE ? 'familie' : k === 'pianova.caro' ? 'caro' : k === 'pianova.kids' ? 'emma' : k === 'pianova.leni' ? 'leni' : 'marcel');

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const eigen = (k) => /^eigen-/.test(k); // selbst geladene Songs bleiben auf dem Gerät
const filter = (o, fn) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => fn(k)));
// Gleicher Inhalt, egal in welcher Reihenfolge die Felder stehen
export const text = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((n) => [n, v[n]])) : v));
export const gleich = (a, b) => text(a) === text(b);

// Nur das, was online gehört: geprüfte Werte, ohne Einstellungen, eigene Songs und angefangene Übung
export function auszug(k, x) {
  if (x == null) return null;
  if (k === PASSAGEN) return Object.fromEntries(Object.entries(obj(x)).filter(([, l]) => Array.isArray(l) && l.length).map(([id, l]) => [id, l.map(cleanPassage).filter(Boolean)]));
  if (KEYBOARD.includes(k)) {
    const d = MERGE[k]({}, x); delete d.own; delete d.sec; d.songs = filter(d.songs, (n) => !eigen(n)); d.fav = d.fav.filter((n) => !eigen(n)).sort();
    if (d.kid) delete d.kid.offen;
    return d;
  }
  const d = MERGE[k](null, x); if (k === 'riff.bootcamp') delete d.days; return d;
}

const drei = (b, l, r, streit) => (gleich(l, b) ? r : gleich(r, b) ? l : streit(l, r));
const jeKey = (b, l, r, fn) => Object.fromEntries([...new Set([...Object.keys(obj(l)), ...Object.keys(obj(r))])].map((k) => [k, fn(obj(b)[k], obj(l)[k], obj(r)[k])]).filter(([, v]) => v !== undefined));
const menge = (b, l, r) => { const B = new Set(b || []), L = new Set(l || []), R = new Set(r || []); return [...new Set([...L, ...R])].filter((x) => (B.has(x) ? L.has(x) && R.has(x) : true)).sort(); };
const zeit = (b, l, r) => { const x = Number(b) || 0, p = Number(l) || 0, q = Number(r) || 0; return Math.min(86400, Math.round((x && p >= x && q >= x ? p + q - x : x || !p || !q ? Math.max(p, q) : Math.max(p, q)) * 10) / 10); };
// Zeit eines Tages, den es beim letzten Abgleich noch nicht gab: beide Geräte haben unabhängig geübt
const tage = (b, l, r) => jeKey(b, l, r, (x, y, z) => (b && x === undefined && y && z ? Math.min(86400, Math.round((y + z) * 10) / 10) : zeit(x, y, z)));

export function mische(k, b, l, r) {
  if (l == null) return r; if (r == null) return l;
  if (gleich(l, r)) return l;
  if (k === PASSAGEN) {
    return jeKey(b, l, r, (x, y, z) => {
      if (!y) return z; if (!z) return y;
      const B = new Map((x || []).map((p) => [p.id, p])), Y = new Map(y.map((p) => [p.id, p])), Z = new Map(z.map((p) => [p.id, p])), aus = [];
      new Set([...Y.keys(), ...Z.keys()]).forEach((id) => { const p = Y.get(id), q = Z.get(id); if (p && q) aus.push(drei(B.get(id), p, q, () => ((q.lastAt || 0) > (p.lastAt || 0) ? q : p))); else if (!B.has(id)) aus.push(p || q); });
      const ort = new Map(); aus.forEach((p) => { const o = `${p.from}-${p.to}-${p.name}`, a = ort.get(o); if (!a || (p.lastAt || 0) > (a.lastAt || 0)) ort.set(o, p); });
      return [...ort.values()].sort((p, q) => p.from - q.from || p.to - q.to || (p.id < q.id ? -1 : 1));
    });
  }
  const B = b == null ? null : b;
  if (KEYBOARD.includes(k)) {
    const m = auszug(k, MERGE[k](l, r)); m.days = tage(B && obj(B.days), l.days, r.days); m.fav = menge(B && B.fav, l.fav, r.fav);
    // Schwierige Takte verschwinden, sobald der Song auf einem Gerät gelungen ist
    Object.keys(m.songs).forEach((s) => { const h = drei(obj(obj(B && B.songs)[s]).hart || null, obj(l.songs[s]).hart || null, obj(r.songs[s]).hart || null, () => m.songs[s].hart || null); if (h) m.songs[s].hart = h; else delete m.songs[s].hart; });
    // Eigenes Zwischenspiel, eigener Song und Konzertmappe: Das neue zählt, auch wenn es auf dem anderen Gerät entstand
    if (m.kid) ['solo', 'song', 'mappe'].forEach((f) => { const eins = (x) => obj(obj(x).kid)[f] || null, neu = drei(eins(B), eins(l), eins(r), (p, q) => p || q); if (neu) m.kid[f] = neu; else delete m.kid[f]; });
    return m;
  }
  // Messwerte: Summen und Anzahlen beider Geräte zählen zusammen
  if (k === 'riff.mess') { const plus = (x, y, z) => { const a = Number(x) || 0, p = Number(y) || 0, q = Number(z) || 0; return B && p >= a && q >= a ? p + q - a : Math.max(p, q); }; return { bend: jeKey(obj(B).bend, l.bend, r.bend, (x, y, z) => (!y ? z : !z ? y : B ? [0, 1, 2].map((i) => plus((x || [])[i], y[i], z[i])) : z[1] > y[1] ? z : y)), ex: jeKey(obj(B).ex, l.ex, r.ex, (x, y, z) => ({ ok: plus(obj(x).ok, obj(y).ok, obj(z).ok), fail: plus(obj(x).fail, obj(y).fail, obj(z).fail) })) }; }
  if (k === 'riff.practice') return tage(B, l, r);
  if (k === 'riff.practice.art') return jeKey(B, l, r, (x, y, z) => tage(B && obj(x), y, z));
  if (k === 'riff.licks') return jeKey(B, l, r, (x, y, z) => drei(!!x, !!y, !!z, () => true));
  if (k === 'riff.bootcamp') return { phase: drei(obj(B).phase, l.phase, r.phase, (x) => x), part: drei(obj(B).part, l.part, r.part, (x) => x), bars: jeKey(obj(B).bars, l.bars, r.bars, (x, y, z) => drei(x || 0, y || 0, z || 0, Math.max)), goals: jeKey(obj(B).goals, l.goals, r.goals, menge) };
  if (k === 'riff.sound') return { guitar: drei(obj(B).guitar, l.guitar, r.guitar, (x, y) => x || y), preset: drei(obj(B).preset, l.preset, r.preset, (x, y) => x || y), own: jeKey(obj(B).own, l.own, r.own, (x, y, z) => (y === undefined ? z : z === undefined ? y : drei(x, y, z, (p) => p))) };
  return MERGE[k](l, r); // Gitarrenschule, Hals, Gehör: höchster Stand. Notiz: die neuere
}

// Ergebnis in den vollen Stand des Geräts zurückschreiben. Einstellungen, eigene Songs und angefangene Übung bleiben
export function einsetzen(k, voll, m) {
  if (!KEYBOARD.includes(k)) return k === 'riff.bootcamp' ? { ...obj(voll), ...m } : m;
  const v = obj(voll), x = { ...v, ...m };
  x.sec = Object.values(m.days).reduce((n, s) => n + s, 0);
  x.songs = { ...m.songs, ...filter(v.songs, eigen) };
  x.fav = [...m.fav, ...(Array.isArray(v.fav) ? v.fav : []).filter((n) => eigen(String(n)))];
  if (m.kid) x.kid = { neu: {}, ...obj(v.kid), ...m.kid };
  return x;
}

// Nur Rückschritte ausgleichen: l bleibt führend, aber Erreichtes aus der letzten gemeinsamen Fassung b geht nicht verloren
export const ohneVerlust = (k, b, l) => (b == null || l == null ? l : mische(k, b, l, b));

// Zwei Fenster derselben Person am Keyboard: ganzer Stand samt Einstellungen, eigenen Songs und angefangener Übung.
// b = was dieses Fenster zuletzt gelesen oder geschrieben hat, l = Arbeitsspeicher, r = was inzwischen im Speicher steht
export function zusammen(k, b, l, r) {
  const B = obj(b), L = obj(l), R = obj(r), m = mische(k, auszug(k, B), auszug(k, L), auszug(k, R));
  const kopie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const x = jeKey(B, L, R, (p, q, s) => drei(p, q, s, (u, v) => (v === undefined ? u : u === undefined ? v : u))); // Einstellungen: die Änderung zählt, bei Streit dieses Fenster
  const neuer = drei(B.punkt || null, L.punkt || null, R.punkt || null, (u, v) => (u && v ? ((v.at || 0) > (u.at || 0) ? v : u) : u)); x.punkt = neuer || null;
  const ids = (o) => (Array.isArray(o.own) ? o.own : []).map((e) => e.id), bleibt = new Set(menge(ids(B), ids(L), ids(R)));
  x.own = [...new Map([...(R.own || []), ...(L.own || [])].map((e) => [e.id, e])).values()].filter((e) => bleibt.has(e.id));
  Object.assign(x, m); x.sec = Object.values(m.days).reduce((n, s) => n + s, 0);
  const eig = (o) => filter(o.songs, (id) => eigen(id) && bleibt.has(id));
  x.songs = { ...m.songs, ...jeKey(eig(B), eig(L), eig(R), (p, q, s) => (!q ? s : !s ? q : drei(p, q, s, (u, v) => jeKey(p, u, v, (g, h, i) => (h === undefined ? i : i === undefined ? h : typeof h === 'number' && typeof i === 'number' ? Math.max(h, i) : h)))))};
  const fe = (o) => (Array.isArray(o.fav) ? o.fav : []).map(String).filter((id) => eigen(id) && bleibt.has(id));
  x.fav = [...m.fav, ...menge(fe(B), fe(L), fe(R))];
  if (m.kid) x.kid = { ...jeKey(B.kid, L.kid, R.kid, (p, q, s) => drei(p, q, s, (u, v) => (v === undefined ? u : u === undefined ? v : u))), ...m.kid };
  return kopie(x);
}

// Passagen eines Songs aus zwei Fenstern des Gitarren-Studios
export const passagenMischen = (b, l, r) => { const x = (a) => (a && a.length ? { s: a } : {}); if (!l.length || !r.length) { const weg = new Set((b || []).map((p) => p.id)); return [...l, ...r].filter((p) => !weg.has(p.id)); } return mische(PASSAGEN, x(b), x(l), x(r)).s || []; };
