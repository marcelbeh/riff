// Übungszeit pro Tag (lokal im Browser gespeichert): im Studio, solange ein Track läuft, sonst solange geübt wird.
const KEY = 'riff.practice';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Zusätzlich je Bereich: song, schule, hals, licks, werkzeug
const ART = 'riff.practice.art';
const loadArt = () => { try { return JSON.parse(localStorage.getItem(ART)) || {}; } catch (e) { return {}; } };
let byKind = {};
export function todayBy() { flush(); return loadArt()[dayKey()] || {}; }

let pending = 0;
let lastFlush = 0;
export function addPractice(seconds, kind = 'song') {
  if (!(seconds > 0) || seconds > 5) return; // Ausreißer (z. B. App im Hintergrund) ignorieren
  pending += seconds;
  byKind[kind] = (byKind[kind] || 0) + seconds;
  const now = Date.now();
  if (now - lastFlush > 5000) flush();
}

export function flush() {
  if (!pending) return;
  const data = load();
  const k = dayKey();
  data[k] = (data[k] || 0) + pending;
  const art = loadArt(); art[k] = art[k] || {};
  Object.entries(byKind).forEach(([a, s]) => { art[k][a] = Math.round((art[k][a] || 0) + s); });
  byKind = {};
  pending = 0;
  lastFlush = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(data)); localStorage.setItem(ART, JSON.stringify(art)); } catch (e) { /* voll oder gesperrt */ }
}

// Montag bis Sonntag der aktuellen Woche: [{ label, minutes, today }]
export function week() {
  flush();
  const data = load();
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const labels = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const k = dayKey(d);
    return { label, minutes: Math.round((data[k] || 0) / 60), today: k === dayKey(now), future: d > now && k !== dayKey(now) };
  });
}

export function formatMinutes(min) {
  if (min < 60) return `${min} Min.`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
}

// Die letzten n Tage (älteste zuerst): [{ key, minutes, date }]
export function days(n) {
  flush();
  const data = load();
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const k = dayKey(d);
    out.push({ key: k, date: d, minutes: Math.round((data[k] || 0) / 60) });
  }
  return out;
}

// Summe der laufenden Woche je Bereich, in Minuten
export function weekBy() {
  flush();
  const art = loadArt(); const total = load(); const now = new Date(); const out = {}; let known = 0, all = 0;
  for (let i = 0; i < (now.getDay() + 6) % 7 + 1; i++) {
    const d = new Date(now); d.setDate(now.getDate() - i); const k = dayKey(d);
    Object.entries(art[k] || {}).forEach(([a, s]) => { out[a] = (out[a] || 0) + s; known += s; });
    all += total[k] || 0;
  }
  if (all - known > 30) out.song = (out.song || 0) + all - known; // früher wurde nur das Studio gezählt
  return Object.entries(out).map(([k, s]) => ({ k, min: Math.round(s / 60) })).filter((x) => x.min > 0).sort((a, b) => b.min - a.min);
}

// Übungszeit der letzten n Tage je Instrument, in Minuten. Das Keyboard schreibt seinen Anteil als 'keyboard' in riff.practice.art.
export function byInstrument(n = 730) {
  flush();
  const data = load(), art = loadArt(), now = new Date(); let all = 0, kb = 0;
  for (let i = 0; i < n; i++) { const d = new Date(now); d.setDate(now.getDate() - i); const k = dayKey(d); all += data[k] || 0; kb += (art[k] && art[k].keyboard) || 0; }
  return { gitarre: Math.round(Math.max(0, all - kb) / 60), keyboard: Math.round(kb / 60) };
}
