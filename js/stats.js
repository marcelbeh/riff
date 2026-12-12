// Übungszeit pro Tag (lokal im Browser gespeichert). Gezählt wird, solange ein Track läuft.
const KEY = 'riff.practice';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let pending = 0;
let lastFlush = 0;
export function addPractice(seconds) {
  if (!(seconds > 0) || seconds > 5) return; // Ausreißer (z. B. App im Hintergrund) ignorieren
  pending += seconds;
  const now = Date.now();
  if (now - lastFlush > 5000) flush();
}

export function flush() {
  if (!pending) return;
  const data = load();
  const k = dayKey();
  data[k] = (data[k] || 0) + pending;
  pending = 0;
  lastFlush = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* voll oder gesperrt */ }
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
  if (min < 60) return `${min} Min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m}` : `${h} h`;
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
