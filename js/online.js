// Online-Speicher: gleicht die Lernstände über ein Familienkonto zwischen den Geräten ab (Supabase, Tabellen in server/online-stand.sql).
// Das Gerät bleibt führend: Üben und Speichern gehen immer zuerst lokal, auch ohne Internet.
//  holen()  Fremde Änderungen einarbeiten. Nur auf „Wer spielt?“ und beim Personenwechsel, nie während eine Übung den Stand im Speicher hält.
//  geben()  Eigene Änderungen hochladen, jederzeit. War ein anderes Gerät schneller, ändert es nichts und wartet auf das nächste Holen.
import * as db from './db.js';
import { BEREICHE, KEYBOARD, PASSAGEN, PERSON, auszug, mische, ohneVerlust, einsetzen, gleich } from './abgleich.js';

const lokal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const setze = (k, v) => localStorage.setItem(k, JSON.stringify(v));
// Der Schlüssel ist öffentlich gedacht. Den Schutz machen Anmeldung und Zugriffsregeln der Datenbank
const SERVER = (lokal && lies('play01.testserver')) || 'https://raccmnmchetebsiihpbz.supabase.co';
const KEY = 'sb_publishable_z7OauST7FixodIHsNjt2-w_osJJl1K1';
const KONTO = 'play01.konto', BASIS = 'play01.basis', SCHUB = 'play01.schub', NEU = 'play01.neu', STATUS = 'play01.status';
const ALLE = [...BEREICHE, PASSAGEN];

class Fehler extends Error { constructor(art) { super(art); this.art = art; } }
const ruf = async (pfad, opt = {}, ms = 12000) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(SERVER + pfad, { ...opt, signal: c.signal, headers: { apikey: KEY, 'Content-Type': 'application/json', ...opt.headers } }); } catch (e) { throw new Fehler('netz'); } finally { clearTimeout(t); }
};

/* ---------- Anmeldung ---------- */
export const konto = () => lies(KONTO);
const merkeKonto = (j, email) => setze(KONTO, { email, uid: j.user.id, zugang: j.access_token, neu: j.refresh_token, bis: Date.now() + (j.expires_in - 60) * 1000 });
export async function anmelden(email, passwort) {
  const r = await ruf('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: passwort }) });
  if (r.status === 400 || r.status === 401 || r.status === 422) throw new Fehler('falsch');
  if (!r.ok) throw new Fehler(r.status === 429 ? 'zuoft' : 'netz');
  const j = await r.json(), alt = localStorage.getItem('play01.basis.von');
  if (alt !== j.user.id) { localStorage.removeItem(BASIS); localStorage.removeItem(SCHUB); localStorage.setItem('play01.basis.von', j.user.id); }
  merkeKonto(j, email);
}
export async function abmelden() {
  const k = konto(); localStorage.removeItem(KONTO); localStorage.removeItem(STATUS);
  if (k) try { await ruf('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + k.zugang } }, 4000); } catch (e) { /* offline: hier ist es trotzdem abgemeldet */ }
}
const zugang = async (frisch) => {
  const k = konto(); if (!k) throw new Fehler('abgemeldet');
  if (!frisch && Date.now() < k.bis) return k.zugang;
  const r = await ruf('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: k.neu }) });
  if (r.status === 400 || r.status === 401 || r.status === 403) { if (konto() && konto().neu === k.neu) localStorage.removeItem(KONTO); throw new Fehler('abgemeldet'); }
  if (!r.ok) throw new Fehler('netz');
  if (!konto()) throw new Fehler('abgemeldet'); // inzwischen abgemeldet
  const j = await r.json(); merkeKonto(j, k.email); return j.access_token;
};
const tabelle = async (frage, opt = {}) => {
  const los = async (frisch) => ruf('/rest/v1/staende' + frage, { ...opt, headers: { Authorization: 'Bearer ' + await zugang(frisch), ...opt.headers } });
  let r = await los(false); if (r.status === 401) r = await los(true);
  if (r.status === 409) return null; // gibt es schon: ein anderes Gerät war schneller
  if (!r.ok) throw new Fehler(r.status === 401 ? 'abgemeldet' : 'netz');
  return r.json();
};

/* ---------- Stand dieses Geräts ---------- */
const songs = async () => { const m = new Map(); for (const s of await db.getAll('songs')) m.set(s.id, s); return m; };
// Passagen zu Songs, die hier noch nicht freigeschaltet sind, kennt nur die letzte Fassung. Ein Song ganz ohne Passagen gilt als frisch geladen, nicht als geleert.
const passagen = (alle, b) => { const r = {}; alle.forEach((s, id) => { if ((s.passages || []).length) r[id] = s.passages; }); Object.entries(b || {}).forEach(([id, l]) => { if (!r[id]) r[id] = l; }); return Object.keys(r).length ? auszug(PASSAGEN, r) : null; };
const neu = (k) => Number((lies(NEU) || {})[k]) || 0;
const setzeNeu = (k, at) => setze(NEU, { ...lies(NEU), [k]: at });
const hier = (k, alle, b) => (k === PASSAGEN ? passagen(alle, b) : auszug(k, lies(k)));

const basis = () => lies(BASIS) || {};
const setzeBasis = (k, x) => { const b = basis(); if (x) b[k] = x; else delete b[k]; setze(BASIS, b); };
const status = (art) => { try { setze(STATUS, { art, at: art === 'ok' ? Date.now() : ((lies(STATUS) || {}).at || 0) }); } catch (e) { /* voll */ } dispatchEvent(new CustomEvent('play01-online')); };

let kette = Promise.resolve();
const nacheinander = (fn) => { const los = () => (navigator.locks ? navigator.locks.request('play01-online', fn) : fn()); kette = kette.then(los, los); return kette; };
const versuche = (fn) => nacheinander(async () => {
  if (!konto() || (window.SCHUTZ && window.SCHUTZ.halt)) return false;
  try { const ok = await fn(); if (ok) status('ok'); return ok; } catch (e) { status(e.art || 'fehler'); return false; }
});

/* ---------- Holen ---------- */
// ohne: Person, die gerade spielt. Ihr Stand steckt im Speicher der Seite und bleibt unberührt
export const holen = (ohne = '') => versuche(async () => {
  const zeilen = new Map((await tabelle('?select=bereich,daten,fassung,schub')).map((z) => [z.bereich, z])), S = window.SCHUTZ;
  let sauber = true;
  for (const k of ALLE) {
    if (PERSON(k) === ohne) continue;
    const z = zeilen.get(k); let b = basis()[k];
    if (!z) { if (b) setzeBasis(k, null); continue; }
    // Hochgeladen, aber die Antwort kam nicht mehr an: dann ist das die letzte gemeinsame Fassung
    const offen = (lies(SCHUB) || {})[k]; if (offen && z.schub === offen.id) { b = { f: z.fassung, d: offen.d, neu: offen.neu }; setzeBasis(k, b); }
    // Nichts Neues online. Fehlt hier aber etwas, das beim letzten Abgleich da war, kommt es trotzdem zurück
    if (b && b.f === z.fassung && (k === PASSAGEN || (lies(k) != null && ((b.neu || 0) !== neu(k) || gleich(ohneVerlust(k, b.d, auszug(k, lies(k))), auszug(k, lies(k))))))) continue;
    const dNeu = Number(z.daten.neu) || 0, r = auszug(k, z.daten.d), bd = b && (b.neu || 0) === dNeu ? b.d : null;
    if (dNeu > neu(k) && S) await S.kopie('vor einem Neubeginn von einem anderen Gerät');
    const alle = k === PASSAGEN ? await songs() : null;
    // Ab hier ohne Wartezeit bis zum Schreiben, damit nichts dazwischenkommt
    const voll = k === PASSAGEN ? null : lies(k), l = hier(k, alle, bd), fremd = dNeu > neu(k), eigenes = dNeu < neu(k);
    const m = fremd ? r : eigenes ? l : mische(k, bd, l, r);
    if (!gleich(m, l)) {
      if (k === PASSAGEN) { for (const [id, liste] of Object.entries(m)) { const s = alle.get(id); if (s && !gleich(s.passages, liste)) await db.put('songs', { ...s, passages: liste }); } } else {
        const x = einsetzen(k, voll, m); if (fremd && KEYBOARD.includes(k)) { x.last = null; x.punkt = null; x.run10 = 0; }
        const nachher = JSON.stringify(x);
        // Sicherung gegen eigene Fehler: Ein Abgleich darf Erreichtes nie verringern
        if (!fremd && S && S.fehlt && voll && S.fehlt({ [k]: JSON.stringify(voll) }, { [k]: nachher }).length) { sauber = false; continue; }
        localStorage.setItem(k, nachher);
      }
    }
    if (fremd) { setzeNeu(k, dNeu); if (S) await S.kopie('nach einem Neubeginn von einem anderen Gerät'); }
    setzeBasis(k, { f: z.fassung, d: r, neu: dNeu });
  }
  if (!sauber) throw new Fehler('fehler');
  return true;
});

/* ---------- Geben ---------- */
export const geben = (eilig = false) => versuche(async () => {
  const alle = await songs(); let veraltet = false;
  for (const k of ALLE) {
    const b = basis()[k], n = neu(k), roh = hier(k, alle, b && b.d);
    // Online wird Erreichtes nie weniger, außer nach „Von vorn beginnen“ (neu)
    const l = b && (b.neu || 0) === n ? ohneVerlust(k, b.d, roh) : roh;
    if (l == null || (b && gleich(l, b.d) && (b.neu || 0) === n)) continue;
    const id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()), body = JSON.stringify({ ...(b ? {} : { bereich: k }), daten: { neu: n, d: l }, schub: id });
    setze(SCHUB, { ...lies(SCHUB), [k]: { id, d: l, neu: n } });
    const r = await tabelle((b ? `?bereich=eq.${k}&fassung=eq.${b.f}&` : '?') + 'select=fassung', { method: b ? 'PATCH' : 'POST', headers: { Prefer: 'return=representation' }, body, keepalive: eilig && body.length < 20000 });
    if (r && r.length) setzeBasis(k, { f: r[0].fassung, d: l, neu: n }); else veraltet = true;
  }
  if (veraltet) { status('wartet'); return false; }
  return true;
});

export const abgleichen = async (ohne) => { const h = await holen(ohne); return h ? geben() : false; };
// Vor dem allerersten Abgleich auf einem Gerät
export const ersterAbgleich = async () => { if (window.SCHUTZ) await window.SCHUTZ.kopie('vor dem ersten Online-Abgleich'); return abgleichen(); };

/* ---------- Von selbst ---------- */
let speicher = true; try { localStorage.getItem('x'); } catch (e) { speicher = false; } // gesperrtes Fenster: kein Abgleich
if (speicher && window.WER && !window.WER.halt) {
  const wahl = window.WER.ort === 'wahl';
  window.ONLINE = { konto, holen, geben, abgleichen, bereit: wahl ? abgleichen() : Promise.resolve() };
  if (!wahl) { setTimeout(() => geben(), 4000); setInterval(() => { if (!document.hidden) geben(); }, 20000); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) geben(true); else if (wahl) window.ONLINE.bereit = abgleichen(); });
  addEventListener('online', () => { if (wahl) window.ONLINE.bereit = abgleichen(); else geben(); });
}
