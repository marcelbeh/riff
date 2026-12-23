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

// Begrüßung aus der Übungszeit (Gitarre zählt beide Instrumente): heute, gestern, Tage in Folge, wann zuletzt
export function verlauf() {
  const d = days(60), n = d.length, heute = d[n - 1].minutes, gestern = d[n - 2].minutes;
  let serie = 0; for (let i = n - (heute ? 1 : 2); i >= 0 && d[i].minutes; i--) serie++;
  let zuletzt = null; for (let i = n - 1; i >= 0; i--) if (d[i].minutes) { zuletzt = n - 1 - i; break; }
  return { heute, gestern, serie, zuletzt };
}
export const grussSatz = (v) => (v.heute ? `Heute schon ${v.heute} ${v.heute === 1 ? 'Minute' : 'Minuten'} geübt.` : v.serie >= 2 ? `${v.serie} Tage in Folge geübt. Weiter so!` : v.gestern ? `Gestern ${v.gestern} ${v.gestern === 1 ? 'Minute' : 'Minuten'} geübt. Schön, dass du da bist.` : v.zuletzt != null ? 'Schön, dass du wieder da bist.' : 'Bereit für die nächste Session?');

// Gemeinsame Meilensteine aus der Übungszeit (gleiche Regel wie im Keyboard: P.meilen). Nur gelesen, nichts gespeichert.
export const meilenRegel = (m, beide) => {
  const tage = Object.keys(m).filter((k) => m[k] >= 1).sort(), sum = Object.values(m).reduce((n, x) => n + x, 0);
  let best = 0, lauf = 0, vor = null; tage.forEach((k) => { const d = new Date(k + 'T12:00'); lauf = vor && Math.round((d - vor) / 864e5) === 1 ? lauf + 1 : 1; best = Math.max(best, lauf); vor = d; });
  const L = [['Erster Übungstag', tage.length >= 1, ''], ['7 Tage in Folge', best >= 7, `Bestwert ${best} ${best === 1 ? 'Tag' : 'Tage'}`], ['10 Stunden geübt', sum >= 600, `${Math.floor(sum / 60)} von 10 Std.`], ['30 Übungstage', tage.length >= 30, `${tage.length} von 30`]];
  if (beide) L.push(['Beide Instrumente gespielt', beide.g > 0 && beide.k > 0, beide.g > 0 ? 'Keyboard fehlt noch' : 'Gitarre fehlt noch']);
  return L;
};
export const meilenHtml = (L, sub) => `<section class="card meilen"><div class="meilen-h"><h2>Meilensteine</h2><span>${L.filter((x) => x[1]).length} von ${L.length}</span></div><p class="meilen-s">${sub}</p><ul>${L.map(([t, on, w]) => `<li class="${on ? 'on' : ''}"><i aria-hidden="true">${on ? '✓' : ''}</i><span><b>${t}</b>${on || !w ? '' : `<small>${w}</small>`}</span><span class="sr-only">${on ? 'erreicht' : 'noch offen'}</span></li>`).join('')}</ul></section>`;
export function meilen() {
  flush(); const data = load(), art = loadArt(), m = {}; let g = 0, k = 0;
  Object.keys(data).forEach((d) => { m[d] = Math.round(data[d] / 60); const kb = (art[d] && art[d].keyboard) || 0; k += kb; g += Math.max(0, data[d] - kb); });
  return meilenRegel(m, { g, k });
}
