// Kurse der Gitarre: Theorie (verstehen, was du spielst) und Praxis (besser klingen), dazu der Check, der Zusatz und der Hals-Trainer.
// Jede Einheit: Lernen (Verstehen, Üben) und Prüfung (Wissen, Spielen). Bewusst ohne Superkräfte, Konfetti und Klingelton.
import { KURSE, ZUSATZ, WEG, LESSONS, OPEN } from './lessons.js';
import { noteName } from './pitch.js';
import { Guitar } from './synth.js';
import { mountPhrase } from './phrase.js';
import { runExam } from './exam.js';
import { FORMEN } from './kurs-theorie.js';
import { PRAXIS } from './kurs-praxis.js';
import * as mess from './messung.js';
import { halsCard } from './hals.js';
import { ohrLink } from './ohr.js';
import { urlaub, setUrlaub } from './urlaub.js';
import { dayMin, setDay, schoolMin } from './plan.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const posMidi = (s, f) => OPEN[s] + f;
const DAY = 86400000;

// ---------- Fortschritt ----------
const KEY = 'riff.school';
export const progress = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
  get(id) { return this.all()[id] || {}; },
  set(id, patch) { const a = this.all(); a[id] = { ...(a[id] || {}), ...patch }; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* privat */ } }
};
const order = WEG; // beide Kurse im Wechsel, der Zusatz zählt nicht mit
const kursVon = (id) => KURSE.find((k) => k.lessons.includes(id));
const WORTE = {
  theorie: { steps: ['Verstehen', 'Üben', 'Prüfen', 'Anwenden'], kind: ['Am besten mit der Gitarre in der Hand', 'An deiner Gitarre ausprobieren', 'Prüfen, ob es klar ist', 'Auf der Gitarre zeigen'], skip: 'Kann ich schon: gleich prüfen', toQuiz: 'Weiter zum Prüfen', quiz: 'Verstanden?', exam: 'Anwenden', toExam: 'Weiter zum Anwenden' },
  praxis: { steps: ['Zeigen', 'Üben', 'Hinhören', 'Vorspielen'], kind: ['So soll es am Ende klingen', 'Langsam aufbauen, dann Musik machen', 'Das Ohr prüfen', 'Zeigen, dass es sitzt'], skip: 'Kann ich schon: gleich vorspielen', toQuiz: 'Weiter zum Hinhören', quiz: 'Kurz hinhören', exam: 'Vorspielen', toExam: 'Weiter zum Vorspielen' }
};
// ---------- Zeiten ----------
// Richtwerte in Minuten für einen Durchgang: Verstehen und Prüfen gehen ohne Gitarre, Üben und Anwenden brauchen sie
const EXAM_MIN = { 't-ueben': 15, 's-intro': 5, 's-lead': 5, 's-ganz': 10 };
const timeOf = (id) => {
  const L = LESSONS[id];
  const learn = Math.max(2, Math.round(L.learn.length * 0.6));
  const quiz = 2;
  const exam = EXAM_MIN[id] || 3;
  const drill = Math.max(5, L.minutes - learn - quiz);
  return { parts: [learn, drill, quiz, exam], theorie: learn + quiz, praxis: drill + exam, all: learn + drill + quiz + exam };
};
const sum = (ids) => ids.reduce((n, id) => n + timeOf(id).all, 0);
const dur = (m) => (m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`);
const r5 = (m) => Math.round(m / 5) * 5; // Summen nicht genauer angeben, als sie sind
function planText(rest, day) {
  if (!rest) return 'Alle Einheiten geschafft. Ab jetzt ist jede Minute Kür.';
  const d = Math.ceil(rest / schoolMin(day)); const w = Math.ceil(d / 5);
  return `Davon gehen ${schoolMin(day)} Minuten in die Kurse. Das sind noch etwa <b>${d} ${d === 1 ? 'Übungstag' : 'Übungstage'}</b>. Bei fünf Tagen pro Woche bist du in rund <b>${w} ${w === 1 ? 'Woche' : 'Wochen'}</b> durch.`;
}

const passed = (p) => !!(p && p.quiz && p.exam);
export function nextLesson() {
  const all = progress.all();
  const id = order.find((x) => !passed(all[x]));
  return id ? { id, ...LESSONS[id] } : null;
}
// Nächste offene Einheit im selben Kurs. Fehlt dafür noch Theorie (nach), geht es mit dem gemeinsamen Weg weiter
const nextIn = (k, all = progress.all()) => { const id = k && k.lessons.find((x) => !passed(all[x]) && (!LESSONS[x].nach || passed(all[LESSONS[x].nach]))); return id ? { id, ...LESSONS[id] } : null; };
// Für die Startseite: heute bestandene Einheit, sonst eine zum Auffrischen
const sameDay = (t) => t && new Date(t).toDateString() === new Date().toDateString();
const full = (id) => ({ id, ...LESSONS[id], kurs: (kursVon(id) || {}).title });
export function passedToday() { const all = progress.all(); return order.filter((x) => passed(all[x]) && sameDay(all[x].at)).sort((a, b) => all[a].at - all[b].at).map(full); }
export function openLessons() { const all = progress.all(); return order.filter((x) => !passed(all[x])).map((x) => ({ ...full(x), ready: !!(all[x] && all[x].quiz) })); }
// Urlaubsmodus: Verstehen und Prüfen gehen überall. Das Spielen bleibt für zu Hause offen
export function theoryToday() { const all = progress.all(); return order.filter((x) => all[x] && all[x].quiz && sameDay(all[x].qAt)).sort((a, b) => all[a].qAt - all[b].qAt).map(full); }
export function theoryOpen() { const all = progress.all(); return order.filter((x) => !(all[x] && all[x].quiz)).map(full); }
export function theoryCount() { const all = progress.all(); return { n: order.filter((x) => all[x] && all[x].quiz).length, all: order.length, wait: order.filter((x) => all[x] && all[x].quiz && !all[x].exam).length }; }
export function reviewLesson() { const id = refresh(progress.all()); return id ? { id, ...LESSONS[id] } : null; }
export function schoolCount() { const all = progress.all(); return { n: order.filter((id) => passed(all[id])).length, all: order.length }; }
// Wiederholen: bestandene Einheiten ab vier Tagen. Zuerst die schwachen (Fehlversuche in der Prüfung, Quiz nicht voll), dann die älteste
const schwach = (id, p) => mess.schwaeche(id) + (p.qs != null && p.qs < 100 ? 1 : 0);
function refresh(all) {
  return order.filter((id) => passed(all[id]) && Date.now() - (all[id].at || 0) > 4 * DAY).sort((a, b) => schwach(b, all[b]) - schwach(a, all[a]) || (all[a].at || 0) - (all[b].at || 0))[0];
}

// ---------- Griffbrett ----------
// full = ganzer Hals, passt immer in die Breite, mit Zielhilfe beim Antippen. zone = heller Bereich, um den es geht
export function board(el, { frets: [from, to], dots = [], tap = false, strings, full = false, zone }) {
  const showOpen = from === 0;
  const first = showOpen ? 1 : from;
  const cols = to - first + 1;
  const left = full ? 50 : showOpen ? 64 : 40;
  const room = el.clientWidth; // am Handy passt das ganze Griffbrett ins Bild
  const fw = full ? Math.max(20, Math.min(78, ((room || 760) - 12 - left - 8) / cols)) : room && room < 560 ? Math.max(34, (room - left - 36) / cols) : Math.max(48, Math.min(78, 760 / cols));
  const W = left + cols * fw + (full ? 8 : 24);
  const top = full ? 46 : 26, sg = full ? 34 : 30;
  const R = full ? Math.min(13, fw * 0.48) : 13;
  const H = top + sg * 5 + 46;
  const sy = (s) => top + (s - 1) * sg;
  const fx = (f) => (f === 0 ? left - (full ? 18 : 26) : left + (f - first) * fw + fw / 2);
  let svg = `<svg class="fb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Griffbrett">`;
  if (zone) { const x0 = zone[0] === 0 ? left - 34 : left + (zone[0] - first) * fw; svg += `<rect class="fb-zone" x="${x0}" y="${top - 18}" width="${left + (zone[1] - first + 1) * fw - x0}" height="${sg * 5 + 36}" rx="8"/>`; }
  if (full) svg += '<g class="fb-aim" visibility="hidden"><rect class="fb-col"/><circle r="5"/><rect class="fb-tag" y="2" width="64" height="24" rx="8"/><text y="19"></text></g>';
  [3, 5, 7, 9, 15].forEach((f) => { if (f >= first && f <= to) svg += `<circle cx="${fx(f)}" cy="${sy(3.5)}" r="6" class="fb-inlay"/>`; });
  if (12 >= first && 12 <= to) svg += `<circle cx="${fx(12)}" cy="${sy(2.5)}" r="6" class="fb-inlay"/><circle cx="${fx(12)}" cy="${sy(4.5)}" r="6" class="fb-inlay"/>`;
  for (let i = 0; i <= cols; i++) { const x = left + i * fw; svg += `<line x1="${x}" y1="${sy(1) - 4}" x2="${x}" y2="${sy(6) + 4}" class="${showOpen && i === 0 ? 'fb-nut' : 'fb-fret'}"/>`; }
  for (let s = 1; s <= 6; s++) {
    const dim = strings && !strings.includes(s);
    svg += `<line x1="${showOpen ? left - (full ? 34 : 40) : left}" y1="${sy(s)}" x2="${left + cols * fw}" y2="${sy(s)}" class="fb-string${dim ? ' dim' : full && strings && strings.length === 1 ? ' ask' : ''}" style="stroke-width:${0.8 + s * 0.35}"/>`;
    svg += `<text x="${full ? 7 : showOpen ? 12 : 14}" y="${sy(s) + 4}" class="fb-sname${full && strings && strings.length === 1 && !dim ? ' ask' : ''}">${['e', 'B', 'G', 'D', 'A', 'E'][s - 1]}</text>`;
  }
  for (let f = first; f <= to; f++) svg += `<text x="${fx(f)}" y="${H - 12}" class="fb-num">${f}</text>`;
  if (tap) {
    for (let s = 1; s <= 6; s++) {
      if (strings && !strings.includes(s)) continue;
      for (let f = from; f <= to; f++) {
        const x = f === 0 ? left - (full ? 38 : 44) : left + (f - first) * fw;
        svg += `<rect class="fb-hit" data-s="${s}" data-f="${f}" x="${x}" y="${sy(s) - sg / 2}" width="${f === 0 ? (full ? 38 : 40) : fw}" height="${sg}"/>`;
      }
    }
  }
  svg += '<g class="fb-layer"></g><defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--kupfer-hell)"/></marker></defs></svg>';
  el.innerHTML = svg;
  const layer = el.querySelector('.fb-layer');
  const items = [];
  function add(d) {
    const x = fx(d.f), y = sy(d.s);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', `fb-dot ${d.c || 'note'}`);
    let inner = '';
    if (d.bend) inner += `<path d="M${x + 12} ${y - 6} q 12 -3 13 -15" class="fb-bend" marker-end="url(#arr)"/><text x="${x + 30}" y="${y - 16}" class="fb-bendlbl">${esc(d.bend)}</text>`;
    inner += `<circle cx="${x}" cy="${y}" r="${d.c === 'ghost' ? 6 : R}"/>${d.t && d.c !== 'ghost' ? `<text x="${x}" y="${y + 4.5}">${esc(d.t)}</text>` : ''}`;
    g.innerHTML = inner;
    layer.appendChild(g);
    const it = { d, g, midi: posMidi(d.s, d.f) };
    items.push(it);
    return it;
  }
  dots.forEach(add);
  if (full && tap) aim(el, { left, fw, first, to, sy, fx, sg, W, strings: strings || [1, 2, 3, 4, 5, 6] });
  return {
    el, items, add,
    clear() { layer.innerHTML = ''; items.length = 0; },
    hot(fn) { items.forEach((it) => it.g.classList.toggle('hot', !!fn(it))); },
    pulse(it) { it.g.classList.remove('pop'); void it.g.getBBox(); it.g.classList.add('pop'); }
  };
}

// Zielhilfe: Beim Berühren leuchtet der Bund auf, die Nummer steht über dem Hals. Seitlich ziehen korrigiert, erst Loslassen zählt
function aim(el, { left, fw, first, to, sy, fx, sg, W, strings }) {
  const svg = el.querySelector('svg'), g = el.querySelector('.fb-aim');
  const [col, tag] = g.querySelectorAll('rect'), dot = g.querySelector('circle'), txt = g.querySelector('text');
  let at = null;
  const locate = (e) => {
    const r = svg.getBoundingClientRect(); const k = W / r.width;
    const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
    const f = x < left ? 0 : Math.min(to, first + Math.floor((x - left) / fw));
    const s = [...strings].sort((a, b) => Math.abs(sy(a) - y) - Math.abs(sy(b) - y))[0];
    at = { s, f };
    const cw = f === 0 ? 34 : fw, cx = fx(f); const tx = Math.max(34, Math.min(W - 34, cx));
    col.setAttribute('x', f === 0 ? left - 36 : cx - cw / 2); col.setAttribute('y', sy(1) - sg / 2); col.setAttribute('width', cw); col.setAttribute('height', sg * 6);
    dot.setAttribute('cx', cx); dot.setAttribute('cy', sy(s)); tag.setAttribute('x', tx - 32); txt.setAttribute('x', tx);
    txt.textContent = f === 0 ? 'Leer' : `Bund ${f}`;
    g.setAttribute('visibility', 'visible');
  };
  const stop = () => { at = null; g.setAttribute('visibility', 'hidden'); };
  svg.classList.add('aim');
  svg.addEventListener('pointerdown', (e) => { if (e.button) return; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } locate(e); });
  svg.addEventListener('pointermove', (e) => { if (at) locate(e); });
  svg.addEventListener('pointercancel', stop);
  svg.addEventListener('pointerup', () => { if (!at) return; const h = el.querySelector(`.fb-hit[data-s="${at.s}"][data-f="${at.f}"]`); stop(); if (h) h.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  svg.addEventListener('click', (e) => { if (e.isTrusted) e.stopPropagation(); }, true); // der echte Klick kommt nach dem Loslassen noch einmal
}

// ---------- Konfetti ----------
export function confetti() {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const cols = ['#D8895A', '#F5F2ED', '#A78BFA', '#B87333'];
  const ps = Array.from({ length: 130 }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 3, c: pick(cols), a: Math.random() * 6 }));
  const t0 = performance.now();
  (function f(now) {
    const k = (now - t0) / 1800;
    g.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach((p) => { p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.a += 0.2; g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); });
    if (k < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
}


const ZURUECK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

// ---------- Übersicht ----------
const OPENED = 'riff.schule.offen'; // welche Kapitel aufgeklappt sind (nur für diese Sitzung)
export function renderSchool(main, _songs, toHals) {
  const all = progress.all();
  const away = urlaub();
  const n = schoolCount().n;
  const re = refresh(all);
  const rest = sum(order.filter((id) => !passed(all[id])));
  let opened = []; try { opened = JSON.parse(sessionStorage.getItem(OPENED)) || []; } catch (e) { /* privat */ }
  const PFEIL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const zeile = (id, nr, W, jetzt) => { const L = LESSONS[id]; const p = all[id] || {}; const done = passed(p); const vor = L.nach && !done && !passed(all[L.nach]);
    return `<a class="sc-row ${done ? 'ok' : ''} ${jetzt ? 'now' : ''}" href="#/schule/${id}"><span class="sc-nr">${done ? CHECK : nr}</span><span class="sc-tx"><b>${esc(L.title)}</b><span>${esc(L.goal)}</span>${vor ? `<small>Vorher hilft in der Theorie: ${esc(LESSONS[L.nach].title)}</small>` : ''}</span><span class="sc-st"><b>${timeOf(id).all} Min.</b><i class="${p.quiz ? 'ok' : ''}">${W.steps[2]}</i><i class="${p.exam ? 'ok' : ''}">${W.steps[3]}</i></span></a>`; };
  const kurs = (k) => {
    const W = WORTE[k.id]; const ok = k.lessons.filter((id) => passed(all[id])).length; const zu = ok === k.lessons.length;
    const nx = away ? k.lessons.filter((id) => !(all[id] && all[id].quiz)).map(full)[0] : nextIn(k, all); const da = nx && all[nx.id] && all[nx.id].step;
    const offen = k.lessons.filter((id) => !passed(all[id])); const sitzt = k.lessons.filter((id) => passed(all[id]));
    const check = k.check && !away && k.check.some((id) => !passed(all[id]));
    return `<section class="card ku ku-${k.id}" aria-labelledby="ku-${k.id}"><div class="ku-h"><h2 id="ku-${k.id}">${esc(k.title)}</h2><span>${ok} von ${k.lessons.length}</span></div><p class="ku-s">${esc(k.sub)}</p>
      <div class="sc-meter" aria-hidden="true">${k.lessons.map((id) => `<i class="${passed(all[id]) ? 'ok' : nx && nx.id === id ? 'now' : ''}"></i>`).join('')}</div>
      ${nx ? `<a class="ku-n" href="#/schule/${nx.id}"><span><small>${da ? 'Hier geht es weiter' : ok ? 'Als Nächstes' : 'Hier fängst du an'} · ${away ? timeOf(nx.id).theorie : timeOf(nx.id).all} Min.</small><b>${esc(nx.title)}</b><em>${esc(nx.goal)}</em></span><b class="btn amber">${da ? 'Weiter' : 'Starten'}</b></a>` : `<p class="ku-fertig">${zu ? 'Alles geschafft.' : away ? 'Alles gelesen. Das Spielen wartet zu Hause.' : 'Für die letzten Einheiten hilft erst die Theorie.'}</p>`}
      ${check ? '<a class="sc-re" href="#/schule/check"><span><b>Was sitzt schon?</b> Check, etwa 10 Minuten</span><span>Öffnen</span></a>' : ''}
      <details class="ku-alle" data-id="${k.id}" ${opened.includes(k.id) ? 'open' : ''}><summary><span>Alle ${k.lessons.length} Einheiten</span>${PFEIL}</summary><div class="sc-list">${offen.map((id) => zeile(id, k.lessons.indexOf(id) + 1, W, nx && nx.id === id)).join('')}${sitzt.length && offen.length ? '<h3>Sitzt schon</h3>' : ''}${sitzt.map((id) => zeile(id, 0, W)).join('')}</div></details></section>`;
  };
  const zusatz = (z) => `<details class="sc-cap" data-id="${z.id}" ${opened.includes(z.id) ? 'open' : ''}><summary><span class="sc-ct"><b>${esc(z.title)}</b><small>${esc(z.sub)}</small></span><span class="sc-cn">${z.lessons.length} Einheiten</span>${PFEIL}</summary>
      <div class="sc-list">${z.lessons.map((id, i) => zeile(id, i + 1, WORTE.theorie)).join('')}</div></details>`;
  main.innerHTML = `<div class="wrap sc">
    <div class="page-head"><div><h1>Kurse</h1><div class="sub">Theorie erklärt dir, was du spielst. Praxis macht es besser. Du kannst beides mischen.</div></div></div>
    ${away ? `<div class="ur-bar"><span><b>Urlaubsmodus</b>${theoryCount().n} von ${order.length} Einheiten ohne Gitarre vorbereitet</span><button class="btn" id="urOff">Wieder zu Hause</button></div>` : ''}
    <div class="ku-zwei">${KURSE.map(kurs).join('')}</div>
    ${re ? `<a class="sc-re" href="#/schule/${re}"><span><b>Zum Auffrischen:</b> ${esc(LESSONS[re].title)}</span><span>Öffnen</span></a>` : ''}
    ${away ? '' : `<section class="sc-plan" aria-label="Zeitplan"><div><h2>Dein Zeitplan</h2><span>${n === order.length ? 'Fertig' : `Noch etwa ${dur(r5(rest))}`}</span></div>
      <p class="sc-tag">Du übst ${dayMin() < 60 ? dayMin() + ' Minuten' : String(dayMin() / 60).replace('.', ',') + ' Std.'} am Tag. <a href="#/home">Auf der Startseite ändern</a></p>
      <p id="plan" aria-live="polite">${planText(rest, dayMin())}</p><small>Gerechnet ist ein Durchgang pro Einheit. Für schwere Stellen darfst du ruhig mehrere Tage einplanen.</small></section>`}
    ${halsCard()}
    ${ohrLink()}
    <section aria-labelledby="ku-zus"><h2 class="ku-zh" id="ku-zus">Zusatz</h2><p class="muted ku-zs">Freiwillig. Zählt nicht zum Fortschritt.</p><div class="sc-caps">${ZUSATZ.map(zusatz).join('')}</div></section>
  </div>`;
  if (away) main.querySelector('#urOff').onclick = () => { setUrlaub(false); renderSchool(main, _songs, toHals); };
  if (toHals) requestAnimationFrame(() => main.querySelector('.hs-card').scrollIntoView());
  main.querySelectorAll('details[data-id]').forEach((el) => el.addEventListener('toggle', () => { try { sessionStorage.setItem(OPENED, JSON.stringify([...main.querySelectorAll('details[data-id][open]')].map((x) => x.dataset.id))); } catch (e) { /* privat */ } }));
}

// ---------- Check: Was sitzt schon? ----------
// Sechs Aufgaben aus der Praxis, jede einmal vorspielen. Bestanden heißt: Die Einheit ist erledigt. Nichts davon ist Pflicht
const versucht = new Set(); // nur für diese Sitzung
const nextCheck = () => PRAXIS.check.find((id) => !passed(progress.get(id)) && !versucht.has(id));
export function renderCheck(main) {
  const all = progress.all(); const nx = nextCheck(); const n = PRAXIS.check.filter((id) => passed(all[id])).length; const war = PRAXIS.check.some((id) => versucht.has(id));
  main.innerHTML = `<div class="wrap lesson"><div class="lesson-top"><a class="round" href="#/schule" aria-label="Zur Übersicht">${ZURUECK}</a><div><h1 class="lesson-title">Was sitzt schon?</h1><div class="lesson-goal">Sechs kurze Aufgaben, zusammen etwa 10 Minuten. Was klappt, ist erledigt. Der Rest wird dein Kurs.</div></div></div>
    <section class="card station"><div class="sc-list">${PRAXIS.check.map((id, i) => { const ok = passed(all[id]); return `<a class="sc-row ${ok ? 'ok' : ''} ${nx === id ? 'now' : ''}" href="#/schule/${id}?check"><span class="sc-nr">${ok ? CHECK : i + 1}</span><span class="sc-tx"><b>${esc(LESSONS[id].title)}</b><span>${ok ? 'Sitzt' : versucht.has(id) ? 'Bleibt in deinem Kurs' : esc(LESSONS[id].goal)}</span></span></a>`; }).join('')}</div>
    <p class="dr-hint">Stimm vorher deine Gitarre. Für die Aufgaben mit Klick sind Kopfhörer am besten. Du kannst jederzeit aufhören, es bleibt gespeichert, was sitzt.</p></section>
    <div class="lesson-nav"><a class="btn" href="#/schule">${nx ? 'Später' : 'Zu den Kursen'}</a>${nx ? `<a class="btn amber" href="#/schule/${nx}?check">${war || n ? 'Weiter' : 'Check starten'}</a>` : ''}</div></div>`;
}

// ---------- Eine Einheit ----------
const STEPS = ['learn', 'drill', 'quiz', 'exam'];
export function renderLesson(main, id, { getCtx, check = false }) {
  const L = LESSONS[id];
  if (!L) { location.replace('#/schule'); return () => {}; }
  const T = timeOf(id);
  const kurs = kursVon(id); const praxis = kurs === PRAXIS; const W = praxis ? WORTE.praxis : WORTE.theorie;
  check = check && PRAXIS.check.includes(id);
  const guitar = new Guitar(getCtx);
  let off = null; // räumt den aktuellen Schritt auf
  const saved = progress.get(id);
  const away = urlaub();
  let si = check ? 3 : passed(saved) ? 0 : Math.min(saved.step || 0, 3);
  if (check) { /* gleich vorspielen */ } else if (away && si % 2) si = saved.learn && !saved.quiz ? 2 : 0; // ohne Gitarre: nur Verstehen und Prüfen
  else if (!away && saved.quiz && !saved.exam && si !== 3) si = 1; // schon gelesen: gleich spielen
  const clear = () => { if (off) { off(); off = null; } guitar.stop(); };
  const go = (k) => { si = k; check = false; draw(); main.querySelector('.lesson').scrollIntoView({ block: 'start' }); };

  function draw() {
    clear();
    const p = progress.get(id);
    if (!passed(p) && !check) progress.set(id, { step: si });
    const is = (k) => (k === 2 ? p.quiz : k === 3 ? p.exam : k === 0 ? p.learn : p.drill);
    const btn = (k) => `<button data-go="${k}" class="${is(k) ? 'ok' : ''}" ${k === si ? 'aria-current="step"' : ''}><span>${is(k) ? CHECK : k + 1}</span><em>${W.steps[k]}<small>${away && k % 2 ? 'Zu Hause' : `${T.parts[k]} Min.`}</small></em></button>`;
    main.innerHTML = `<div class="wrap lesson">
      <div class="lesson-top"><a class="round" href="#/schule${check ? '/check' : ''}" aria-label="Zur Übersicht">${ZURUECK}</a>
        <div><h1 class="lesson-title">${esc(L.title)}</h1><div class="lesson-goal">${esc(L.goal)}</div><div class="lesson-time">${check ? `Check, Aufgabe ${PRAXIS.check.indexOf(id) + 1} von ${PRAXIS.check.length}` : away ? `Urlaubsmodus: etwa ${T.theorie} Minuten ohne Gitarre. ${W.steps[1]} und ${W.steps[3]} warten zu Hause.` : `${kurs ? `${kurs.title}, Einheit ${kurs.lessons.indexOf(id) + 1}. ` : ''}Etwa ${T.all} Minuten, davon ${T.praxis} mit Gitarre`}</div></div></div>
      ${check ? '' : `<div class="sc-steps"><div role="group" aria-label="Lernen"><small>Lernen</small>${btn(0)}${btn(1)}</div><div role="group" aria-label="Sicher werden"><small>Sicher werden</small>${btn(2)}${btn(3)}</div></div>
      <div class="lesson-kind ${si % 2 ? 'praxis' : ''}"><b>${si % 2 ? 'Mit Gitarre' : 'Hören und lesen'}</b> ${W.kind[si]}</div>`}
      <section class="card station" id="st"></section></div>`;
    main.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(Number(b.dataset.go)); });
    const box = main.querySelector('#st');
    ({ learn, drill, quiz, exam })[STEPS[si]](box);
  }

  // ----- Lernen 1 · Verstehen -----
  function learn(box) {
    let k = 0;
    const show = () => {
      guitar.stop();
      const s = L.learn[k];
      const last = k === L.learn.length - 1;
      box.innerHTML = `<div class="ln"><div class="ln-dots" role="img" aria-label="Schritt ${k + 1} von ${L.learn.length}">${L.learn.map((_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>
        <p class="ln-say">${s.say}</p>
        ${s.play ? '<button class="btn" id="lp">▶ Anhören</button>' : ''}
        ${s.formen ? `<div class="ln-formen" role="group" aria-label="Form wählen">${FORMEN.map((f, i) => `<button class="btn" data-form="${i}" aria-pressed="${!i}">${f.n}-Form</button>`).join('')}</div>` : ''}
        ${s.board || s.formen ? '<div class="fb-wrap" id="fb"></div>' : ''}${s.formen ? '<p class="ln-form" id="fsay" role="status"></p>' : ''}</div>
        <div class="lesson-nav"><button class="btn" id="bk" ${k ? '' : 'hidden'}>Zurück</button>${k ? '' : `<button class="btn" id="skip">${W.skip}</button>`}<button class="btn amber" id="nx">${last ? (away ? W.toQuiz : 'Jetzt du') : 'Weiter'}</button></div>`;
      let b = null;
      if (s.board) {
        b = board(box.querySelector('#fb'), { frets: s.board.frets, dots: s.board.dots });
        b.items.forEach((it) => { it.g.onclick = () => { guitar.play(it.d.bend ? { bends: [[it.midi, it.d.bend === '¼' ? 0.5 : 2]] } : { seq: [it.midi], gap: 1.4 }); b.pulse(it); }; });
      }
      if (s.formen) formen(box);
      const lp = box.querySelector('#lp');
      if (lp) lp.onclick = () => guitar.play(s.play, (i) => {
        if (!b) return;
        const m = s.play.seq ? s.play.seq[i] : s.play.chords ? s.play.chords[i] : s.play.bends ? s.play.bends[i][0] : s.play.vib[0];
        b.hot((it) => (Array.isArray(m) ? m.includes(it.midi) : it.midi === m));
      }, () => b && b.hot(() => false));
      const skip = box.querySelector('#skip');
      if (skip) skip.onclick = () => go(praxis && !away ? 3 : 2);
      box.querySelector('#bk').onclick = () => { k--; show(); };
      box.querySelector('#nx').onclick = () => { if (last) { progress.set(id, { learn: true }); go(away ? 2 : 1); } else { k++; show(); } };
    };
    show();
  }

  // Ein Akkord über den ganzen Hals: alle Töne blass, die gewählte Form leuchtet und klingt
  function formen(box) {
    const alle = [1, 2, 3, 4, 5, 6].flatMap((s) => Array.from({ length: 13 }, (_, f) => ({ s, f, c: 'ghost' }))).filter((d) => [4, 8, 11].includes(posMidi(d.s, d.f) % 12));
    const zeig = (i, ton) => {
      const F = FORMEN[i]; const da = (d) => F.dots.some((x) => x.s === d.s && x.f === d.f);
      const b = board(box.querySelector('#fb'), { frets: [0, 12], dots: [...alle.filter((d) => !da(d)), ...F.dots] });
      box.querySelectorAll('[data-form]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.form) === i)));
      box.querySelector('#fsay').textContent = `${F.n}-Form: ${F.say}`;
      if (ton) guitar.play(F.play);
      return b;
    };
    box.querySelectorAll('[data-form]').forEach((x) => { x.onclick = () => zeig(Number(x.dataset.form), true); });
    zeig(0, false);
  }

  // ----- Lernen 2 · Üben -----
  function drill(box) {
    const D = L.drill;
    box.innerHTML = `<dl class="wie"><div><dt>Was</dt><dd>${esc(D.was)}</dd></div><div><dt>Wie</dt><dd>${esc(D.wie)}</dd></div><div><dt>Warum</dt><dd>${esc(D.warum)}</dd></div></dl>
      ${D.plan ? `<div class="dr-plan"><b>So übst du: dreimal fünf Minuten</b><ol>${['Langsam und sauber', 'Im Takt', 'Musik machen'].map((t, i) => `<li><b>${t}</b><span>${esc(D.plan[i])}</span></li>`).join('')}</ol>${L.musik ? `<a class="btn" href="${L.musik[0]}">${esc(L.musik[1])}</a>` : ''}</div>` : ''}
      <div id="ph"></div>
      <p class="dr-hint">${praxis ? 'Such zuerst dein Grenztempo: Mit + schneller, bis es unsauber wird. Geh dann deutlich darunter und bau von dort auf. ' : ''}Erst anhören, dann im Wechsel, dann allein. Nach drei sauberen Durchgängen geht es eine Tempostufe weiter. Bleib ruhig mehrere Tage auf einer Stufe.</p>
      <div class="dr-two"><div><b>Häufiger Fehler</b><p>${esc(D.fehler)}</p></div>${D.hakt ? `<div><b>Wenn es hakt</b><p>${esc(D.hakt)}</p></div>` : ''}${D.aufgabe ? `<div><b>${kurs ? 'In deinen Songs' : 'Zum Weitermachen'}</b><p>${esc(D.aufgabe)}</p></div>` : ''}</div>
      <div class="lesson-nav"><button class="btn" id="bk">Zurück</button><button class="btn amber" id="nx">${W.toQuiz}</button></div>`;
    const ph = mountPhrase(box.querySelector('#ph'), D.bars, { guitar, tempi: D.tempi, ladder: true, onReady: () => go(1), onStep: () => progress.set(id, { drill: true }) });
    off = () => ph.destroy();
    box.querySelector('#bk').onclick = () => go(0);
    box.querySelector('#nx').onclick = () => { progress.set(id, { drill: true }); go(2); };
  }

  // ----- Prüfung 1 · Wissen: drei bis vier Fragen, eine darf danebengehen -----
  function quiz(box) {
    let k = 0, score = 0;
    const need = L.quiz.length - 1;
    const intro = () => {
      box.innerHTML = `<div class="x-intro"><h2>${W.quiz}</h2><p>${L.quiz.length} kurze Fragen. ${need} richtige Antworten reichen. Du kannst jederzeit wiederholen.</p><button class="btn amber" id="go">Los</button></div>`;
      box.querySelector('#go').onclick = show;
    };
    const next = () => { k++; if (k < L.quiz.length) show(); else finish(); };
    function verdict(ok, why) {
      if (ok) score++;
      const w = box.querySelector('#why');
      w.innerHTML = `<b>${ok ? pick(['Genau.', 'Richtig.', 'Stimmt.']) : 'Nicht ganz.'}</b> ${esc(why)}`;
      const n = box.querySelector('#qn');
      n.hidden = false; n.textContent = k < L.quiz.length - 1 ? 'Nächste Frage' : 'Ergebnis'; n.onclick = next;
      n.focus({ preventScroll: true });
    }
    function show() {
      guitar.stop();
      const Q = L.quiz[k];
      box.innerHTML = `<div class="x-q"><span class="x-cnt">Frage ${k + 1} von ${L.quiz.length}</span><h2>${esc(Q.q)}</h2>
        ${Q.play ? '<button class="btn" id="qp">▶ Anhören</button>' : ''}
        ${Q.find ? '<div class="fb-wrap tap" id="fb"></div>' : `<div class="x-opts">${Q.options.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join('')}</div>`}
        <p class="x-why" id="why" role="status"></p></div><div class="lesson-nav"><span></span><button class="btn amber" id="qn" hidden></button></div>`;
      const qp = box.querySelector('#qp');
      if (qp) qp.onclick = () => guitar.play(Q.play);
      if (Q.find) {
        const b = board(box.querySelector('#fb'), { frets: Q.frets, tap: true, strings: Q.strings, dots: Q.show || [] });
        const found = new Set(); let miss = 0, over = false;
        box.querySelector('#fb').addEventListener('click', (e) => {
          const h = e.target.closest('.fb-hit');
          if (!h || over) return;
          const s = Number(h.dataset.s), f = Number(h.dataset.f), key = `${s}:${f}`;
          if (found.has(key)) return;
          guitar.play({ seq: [posMidi(s, f)], gap: 1 });
          if (Q.find.some(([x, y]) => x === s && y === f)) {
            found.add(key);
            b.pulse(b.add({ s, f, t: noteName(posMidi(s, f)).name, c: 'target' }));
            if (found.size === Q.find.length) { over = true; setTimeout(() => verdict(miss === 0, Q.why), 350); } else box.querySelector('#why').textContent = `Noch ${Q.find.length - found.size}.`;
          } else {
            miss++;
            const it = b.add({ s, f, t: noteName(posMidi(s, f)).name, c: 'miss' });
            setTimeout(() => it.g.remove(), 900);
            box.querySelector('#why').textContent = `Das ist ${noteName(posMidi(s, f)).name}. Such weiter.`;
          }
        });
      } else {
        box.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => {
          const ok = Number(b.dataset.o) === Q.correct;
          box.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; });
          b.classList.add(ok ? 'ok' : 'no');
          box.querySelector(`[data-o="${Q.correct}"]`).classList.add('ok');
          verdict(ok, Q.why);
        }; });
      }
    }
    function finish() {
      const ok = score >= need;
      const before = passed(progress.get(id));
      progress.set(id, { qs: Math.round((score / L.quiz.length) * 100) }); if (ok) progress.set(id, { quiz: true, qAt: Date.now(), ...(before ? { at: Date.now() } : {}) });
      if (ok && away) {
        const nt = (kurs ? kurs.lessons.filter((x) => !progress.get(x).quiz).map(full)[0] : null) || theoryOpen()[0];
        result(box, { ok, title: 'Ohne Gitarre geschafft', lines: [[`${score} von ${L.quiz.length} richtig`, true], ...(before ? [] : [[`${W.steps[3]} wartet zu Hause auf dich`, false]])] }, { again: () => { k = 0; score = 0; show(); }, next: nt ? [`Weiter: ${nt.title}`, () => { location.hash = `#/schule/${nt.id}`; }] : ['Zur Übersicht', () => { location.hash = '#/schule'; }], back: ['', null], tip: '' });
        return;
      }
      result(box, { ok, lines: [[`${score} von ${L.quiz.length} richtig`, ok]] }, { again: () => { k = 0; score = 0; show(); }, next: [W.toExam, () => go(3)], back: ['Noch einmal nachlesen', () => go(0)], tip: `Das ist normal. Lies die Schritte unter „${W.steps[0]}“ noch einmal in Ruhe, dann klappt es.` });
    }
    intro();
  }

  // ----- Prüfung 2 · Spielen -----
  function exam(box) {
    const X = L.exam;
    const self = () => {
      clear();
      box.innerHTML = `<div class="x-intro"><h2>${X.type === 'self' ? W.exam : 'Selbstprüfung'}</h2><p>${X.type === 'self' ? esc(X.say) : 'Sei ehrlich mit dir. Bestanden ist, wenn alle drei Punkte stimmen.'}</p>
        ${X.href ? `<a class="btn amber" href="${X.href}">Im Practice Studio öffnen</a>` : ''}
        <div class="tasks">${L.self.map((t) => `<label><input type="checkbox"><span>${esc(t)}</span></label>`).join('')}</div></div>
        <div class="lesson-nav">${X.type === 'self' ? '<button class="btn" id="bk">Noch einmal üben</button>' : '<button class="btn" id="bk">Zurück zur Mikrofon-Prüfung</button>'}${check ? '<button class="btn" id="nein">Noch nicht</button>' : ''}<button class="btn amber" id="ok" disabled>Bestanden</button></div>`;
      const boxes = [...box.querySelectorAll('input')];
      boxes.forEach((b) => { b.onchange = () => { box.querySelector('#ok').disabled = !boxes.every((x) => x.checked); }; });
      box.querySelector('#bk').onclick = () => (X.type === 'self' ? go(1) : draw());
      box.querySelector('#ok').onclick = () => finish({ ok: true, lines: [['Selbst geprüft', true]] });
      if (check) box.querySelector('#nein').onclick = () => finish({ ok: false, lines: [['Selbst geprüft', false]] });
    };
    function finish(res) {
      clear();
      if (check && !res.leak) { // Check: bestanden heißt erledigt, sonst bleibt die Einheit einfach im Kurs
        if (res.ok) progress.set(id, { learn: true, drill: true, quiz: true, exam: true, at: Date.now() }); else versucht.add(id);
        const nc = nextCheck(); const wohin = nc ? `#/schule/${nc}?check` : '#/schule/check';
        result(box, { ...res, title: res.ok ? 'Sitzt' : 'Bleibt in deinem Kurs' }, { again: () => draw(), next: [nc ? 'Nächste Aufgabe' : 'Zum Ergebnis', () => { location.hash = wohin; }], back: [nc ? 'Nächste Aufgabe' : 'Zum Ergebnis', () => { location.hash = wohin; }], tip: 'Kein Problem. Genau dafür ist der Kurs da. Du kannst es auch gleich noch einmal versuchen.' });
        return;
      }
      if (!res.leak) mess.pruefung(id, !!res.ok);
      if (res.ok) progress.set(id, { exam: true, learn: true, drill: true, ...(praxis ? { quiz: true } : {}), at: Date.now() }); // in der Praxis zählt das Spielen, Hinhören ist Hilfe
      const p = progress.get(id);
      const all = passed(p);
      if (res.ok) main.querySelectorAll('[data-go]').forEach((b) => { if (b.dataset.go !== '2') { b.classList.add('ok'); b.firstElementChild.innerHTML = CHECK; } });
      const nx = (kurs && nextIn(kurs)) || nextLesson();
      const forward = !p.quiz ? [`Noch offen: ${W.steps[2]}`, () => go(2)] : nx ? [`Nächste Einheit: ${nx.title}`, () => { location.hash = `#/schule/${nx.id}`; }] : ['Zur Übersicht', () => { location.hash = '#/schule'; }];
      result(box, { ...res, title: res.ok && all ? 'Einheit geschafft' : res.title }, { again: () => draw(), next: forward, back: ['Zurück zur Übung', () => go(1)], link: res.ok && L.link, tip: X.bars ? 'Das ist normal. Geh eine Tempostufe zurück, spiel drei ruhige Durchgänge und versuch es dann noch einmal.' : 'Das ist normal. Mach eine kurze Pause und üb noch ein paar Minuten ohne Prüfung.' });
    }
    if (X.type === 'self' || X.bars === null) { self(); return; }
    box.innerHTML = `<div class="x-intro"><h2>${W.exam}</h2></div><div id="xtab"></div><div id="xbox"></div><button class="x-self" id="xs">Ohne Mikrofon selbst prüfen</button>`;
    let ph = null;
    if (X.bars) {
      const t = box.querySelector('#xtab');
      ph = mountPhrase(t, X.bars, { guitar, tempi: [X.bpm] });
      t.classList.add('only-tab');
    }
    const stop = runExam(box.querySelector('#xbox'), X, { guitar, done: finish });
    off = () => { stop(); if (ph) ph.destroy(); };
    box.querySelector('#xs').onclick = self;
  }

  function result(box, res, { again, next, back, link, tip }) {
    box.innerHTML = `<div class="x-res ${res.ok ? 'ok' : ''}"><h2>${esc(res.title || (res.ok ? 'Bestanden' : res.leak ? 'Das zählt nicht' : 'Noch nicht ganz'))}</h2>
      <ul>${res.lines.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(t)}</li>`).join('')}</ul>
      ${res.ok ? '' : `<p>${esc(res.leak ? 'Dein Spiel wurde noch nicht bewertet.' : tip)}</p>`}
      ${link ? `<a href="${link[0]}">${esc(link[1])}</a>` : ''}</div>
      <div class="lesson-nav">${res.ok ? '<button class="btn" id="ag">Wiederholen</button>' : `<button class="btn" id="bk">${esc(back[0])}</button>`}<button class="btn amber" id="nx">${esc(res.ok ? next[0] : 'Noch einmal')}</button></div>`;
    const on = (q, f) => { const b = box.querySelector(q); if (b) b.onclick = f; };
    on('#ag', again); on('#bk', back[1]); on('#nx', res.ok ? next[1] : again);
  }

  draw();
  return clear;
}
