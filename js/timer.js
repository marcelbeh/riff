// Pausen-Timer: läuft beim Üben auf jeder Seite mit, meldet die Pause, zählt sie herunter und holt dich zurück.
// Gerechnet wird mit festen Endzeiten, damit er auch nach App-Wechsel oder Neuladen stimmt.
import { blocks, dayMin } from './plan.js';

const KEY = 'riff.timer';
const MIN = 60000;
const TIPS = ['Hände ausschütteln und Schultern kreisen lassen.', 'Steh kurz auf und trink etwas.', 'Streck die Finger sanft, ohne zu ziehen.', 'Leg die Gitarre weg und gönn deinen Ohren Ruhe.'];
let st = null; // { mode: 'work' | 'pause' | 'back' | 'end', i, min, end, left, hold }
let opt = {};
let pill, sheet, tick, lock;

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const save = () => { try { if (st) localStorage.setItem(KEY, JSON.stringify(st)); else localStorage.removeItem(KEY); } catch (e) { /* privat */ } };
const left = () => (st.hold ? st.left : Math.max(0, st.end - Date.now()));
const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const block = () => blocks(st.min)[st.i] || { work: 0, pause: 0 };

export const running = () => !!st && st.mode !== 'end';
export const resting = () => !!st && (st.mode === 'pause' || st.mode === 'back');
export const hasPauses = () => blocks(dayMin()).length > 1;

async function stayAwake(on) {
  try {
    if (on && !lock && !document.hidden && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    if (!on && lock) { const l = lock; lock = null; await l.release(); }
  } catch (e) { lock = null; }
}

export function begin() { st = { mode: 'work', i: 0, min: dayMin(), end: Date.now() + blocks(dayMin())[0].work * MIN, hold: false, left: 0 }; save(); closeSheet(); draw(); }
export function stop() { st = null; save(); closeSheet(); draw(); }
function hold() { if (st.hold) { st.end = Date.now() + st.left; st.hold = false; } else { st.left = left(); st.hold = true; } save(); openMenu(); draw(); }
function more(min) { st.mode = 'work'; st.end = Date.now() + min * MIN; st.hold = false; save(); closeSheet(); draw(); }
function pause() { st.mode = 'pause'; st.end = Date.now() + block().pause * MIN; st.hold = false; st.late = 0; save(); opt.onPause(st.i); openPause(); draw(); }
function next() { st.i++; st.mode = 'work'; st.end = Date.now() + block().work * MIN; st.hold = false; save(); closeSheet(); draw(); }

function run() {
  if (!st || st.hold) return;
  if (st.mode === 'work' && left() <= 0) {
    // Lange weg gewesen? Dann nicht mit einer alten Pause überfallen
    if (Date.now() - st.end > 30 * MIN) { stop(); return; }
    // Läuft gerade etwas, darf es bis zu einer Minute ausklingen
    if (opt.busy() && Date.now() - st.end < MIN) { draw(); return; }
    opt.chime();
    if (block().pause) pause(); else { st.mode = 'end'; save(); openEnd(); }
  } else if (st.mode === 'pause') {
    const t = sheet.querySelector('[data-clock]'); if (t) t.textContent = clock(left());
    if (left() <= 0) { st.mode = 'back'; save(); opt.chime(); openBack(); }
  }
  draw();
}

function draw() {
  clearInterval(tick); tick = 0;
  const on = !!st && st.mode !== 'end';
  if (on) tick = setInterval(run, 500);
  stayAwake(on);
  document.body.classList.toggle('has-timer', on);
  pill.hidden = !on || !sheet.hidden;
  if (!on) return;
  const ms = left();
  const what = st.mode === 'work' ? (block().pause ? 'Pause in' : 'Noch') : st.mode === 'pause' ? 'Pause' : 'Weiter üben';
  const t = st.mode === 'back' ? '' : ms > MIN ? `${Math.ceil(ms / MIN)} Min.` : ms > 0 ? clock(ms) : 'gleich';
  const html = `<span>${st.hold ? 'Angehalten' : what}</span><b>${t}</b>`;
  if (pill.dataset.h !== html) { pill.innerHTML = html; pill.dataset.h = html; }
  place();
}
// Im Studio sitzt der Timer rechts in der Titelzeile der Tab, dort verdeckt er nichts. Sonst bestimmt das CSS den Platz
function place() {
  const box = document.querySelector('.studio .s-main');
  const first = box && [...box.children].find((e) => e.offsetHeight > 120);
  const r = first && first.getBoundingClientRect();
  pill.classList.toggle('in-studio', !!r);
  pill.style.top = r ? `${Math.round(r.top + 7)}px` : '';
  pill.style.left = r ? `${Math.round(r.right - 8 - pill.offsetWidth)}px` : '';
}

// ---------- Fenster ----------
let before = null;
function show(html) {
  if (sheet.hidden) before = document.activeElement;
  sheet.innerHTML = `<div class="tm-box" role="dialog" aria-modal="true" aria-labelledby="tmT">${html}</div>`;
  sheet.hidden = false; pill.hidden = true;
  sheet.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => ACT[b.dataset.t](); });
  const f = sheet.querySelector('.btn'); if (f) f.focus({ preventScroll: true });
}
function closeSheet() { if (!sheet || sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ''; if (before && before.isConnected) before.focus({ preventScroll: true }); before = null; }
const ACT = {
  hold, stop, next, close: () => { closeSheet(); draw(); }, rest: () => pause(), two: () => more(2),
  go: () => { const h = opt.nextHref(); next(); if (h) location.hash = h; },
  done: () => { stop(); location.hash = '#/fortschritt'; }
};
function openMenu() {
  const b = block();
  show(`<h2 id="tmT">Dein Timer</h2><p>${st.hold ? 'Angehalten.' : b.pause ? `Nächste Pause in ${Math.max(1, Math.ceil(left() / MIN))} Minuten, sie dauert ${b.pause} Minuten.` : `Letzter Abschnitt, noch ${Math.max(1, Math.ceil(left() / MIN))} Minuten.`}</p>
    <button class="btn amber" data-t="close">Weiter üben</button><button class="btn" data-t="hold">${st.hold ? 'Timer fortsetzen' : 'Timer anhalten'}</button>${b.pause ? '<button class="btn" data-t="rest">Jetzt Pause machen</button>' : ''}<button class="btn" data-t="stop">Timer beenden</button>`);
}
function openPause() {
  show(`<h2 id="tmT">Zeit für eine Pause</h2><div class="tm-clock" data-clock role="timer">${clock(left())}</div><p>${TIPS[st.i % TIPS.length]}</p>
    <button class="btn amber" data-t="go">Pause überspringen</button><button class="btn" data-t="two">Noch 2 Minuten spielen</button><button class="btn" data-t="stop">Für heute aufhören</button>`);
}
function openBack() { show(`<h2 id="tmT">Pause vorbei</h2><p>Als Nächstes: <b>${opt.nextName()}</b>. Der Timer startet, wenn du bereit bist.</p><button class="btn amber" data-t="go">Weiter üben</button><button class="btn" data-t="stop">Für heute aufhören</button>`); }
function openEnd() { show('<h2 id="tmT">Geschafft für heute</h2><p>Die geplante Zeit ist um. Stark durchgehalten.</p><button class="btn amber" data-t="done">Fortschritt ansehen</button><button class="btn" data-t="stop">Schließen</button>'); }

// opt: busy() spielt gerade etwas? chime() Gong, onPause(i), nextName(), nextHref()
export function mountTimer(o) {
  opt = o;
  pill = document.createElement('button'); pill.className = 'tm-pill'; pill.hidden = true; pill.setAttribute('aria-label', 'Pausen-Timer öffnen');
  sheet = document.createElement('div'); sheet.className = 'tm-sheet'; sheet.hidden = true;
  document.body.append(pill, sheet);
  pill.onclick = () => { if (st.mode === 'pause') openPause(); else if (st.mode === 'back') openBack(); else openMenu(); };
  sheet.addEventListener('keydown', (e) => {
    e.stopPropagation(); // Tastenkürzel des Studios bleiben in der Pause aus
    if (e.key === 'Escape') { closeSheet(); draw(); }
    if (e.key === 'Tab') { const b = [...sheet.querySelectorAll('button')]; const i = b.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); b[b.length - 1].focus(); } else if (!e.shiftKey && i === b.length - 1) { e.preventDefault(); b[0].focus(); } }
  });
  window.addEventListener('resize', () => { if (st && !pill.hidden) place(); });
  window.addEventListener('hashchange', () => setTimeout(() => { if (st && !pill.hidden) place(); }, 60));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { run(); if (st) stayAwake(running()); } });
  const old = load();
  if (old && ['work', 'pause', 'back'].includes(old.mode) && blocks(old.min)[old.i] && (old.hold || Date.now() - old.end < 30 * MIN)) {
    st = old; if (st.mode === 'pause') openPause(); else if (st.mode === 'back') openBack();
  } else { st = null; save(); }
  draw(); run();
}
