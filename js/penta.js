// Pentatonik & Licks: alle fünf Boxen der C♯-Moll-Pentatonik und Licks für „Slow Dancing“,
// zum Anhören (gezupfter Synth mit echten Bendings) und zum Mitspielen über den Backing-Track.
import * as db from './db.js';
import { SDIABR } from './bootcamp.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
const SNAME = { 1: 'e', 2: 'B', 3: 'G', 4: 'D', 5: 'A', 6: 'E' };
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const ROOT = 1; // C♯
const SCALE = { 0: '1', 3: '♭3', 5: '4', 7: '5', 10: '♭7' }; // Abstand zum Grundton → Stufe
const inScale = (m) => ((m - ROOT) % 12 + 12) % 12 in SCALE;
const KEY = 'riff.licks';

// Boxen: Bundbereich; pro Saite die zwei Töne der Pentatonik in diesem Bereich
export const BOXES = [
  { nr: 1, from: 9, to: 12, hint: 'Die Grundform. Grundton C♯ unter dem Zeigefinger auf der tiefen und hohen E-Saite (9. Bund). Fast alle Licks im Song liegen hier.' },
  { nr: 2, from: 11, to: 14, hint: 'Schließt rechts an Box 1 an. Ideal für Bendings auf der B-Saite (14. Bund) – klingt heller.' },
  { nr: 3, from: 13, to: 17, hint: 'Grundton auf der B-Saite (14. Bund) und A-Saite (16. Bund). Hoch und singend.' },
  { nr: 4, from: 16, to: 19, hint: 'Dieselbe Form wie 4–7, eine Oktave höher. Leiter zurück zu Box 1 (21. Bund) oder runter.' },
  { nr: 5, from: 6, to: 9, hint: 'Liegt direkt links von Box 1. Grundton auf der G-Saite (6. Bund) – praktisch für Läufe, die in Box 1 enden.' }
];
function boxNotes(b) {
  const out = [];
  for (let s = 6; s >= 1; s--) {
    let fs = [];
    for (let f = b.from; f <= b.to; f++) if (inScale(OPEN[s] + f)) fs.push(f);
    if (fs.length > 2) fs = b.nr === 3 ? fs.slice(-2) : fs.slice(0, 2);
    fs.forEach((f) => out.push({ s, f }));
  }
  return out;
}

// Licks: s = Saite (1 = hohe e), f = Bund, d = Länge in Sechzehnteln, b = Bending in Halbtönen,
// r = Release (Bending loslassen), v = Vibrato, h = Hammer-on/Pull-off, sl = Slide in den Ton
export const LICKS = [
  { id: 'seufzer', name: 'Der Mayer-Seufzer', box: 1, level: 1, where: 'Über C♯m7 · Strophe', tip: 'Ringfinger zieht, Mittel- und Zeigefinger schieben mit. Erst den 13. Bund anspielen – genau dahin ziehst du.',
    notes: [{ s: 3, f: 11, d: 6, b: 2, v: 1 }, { s: 3, f: 11, d: 2, b: 2, r: 1 }, { s: 3, f: 9, d: 2 }, { s: 4, f: 11, d: 6, v: 1 }] },
  { id: 'heimkehr', name: 'Heimkehr zum Grundton', box: 1, level: 1, where: 'Über Badd11 → C♯m7', tip: 'Langsam abwärts, jeden Ton ausklingen lassen. Der letzte Ton ist der Grundton – mit Vibrato.',
    notes: [{ s: 2, f: 12, d: 4, b: 2 }, { s: 2, f: 12, d: 2, b: 2, r: 1 }, { s: 2, f: 9, d: 2 }, { s: 3, f: 11, d: 2 }, { s: 3, f: 9, d: 2 }, { s: 4, f: 11, d: 8, v: 1 }] },
  { id: 'doppel', name: 'Doppelgriff-Slide', box: 1, level: 2, where: 'Über A → E · Intro-Gefühl', tip: 'Zeigefinger als kleiner Barré über B- und e-Saite. Rein-sliden, nicht neu anschlagen.',
    notes: [{ s: 2, f: 7, d: 2, chord: 1 }, { s: 1, f: 7, d: 2 }, { s: 2, f: 9, d: 4, sl: 1, chord: 1 }, { s: 1, f: 9, d: 4 }, { s: 2, f: 12, d: 4, chord: 1 }, { s: 1, f: 12, d: 4 }, { s: 2, f: 9, d: 8, chord: 1, v: 1 }, { s: 1, f: 9, d: 8 }] },
  { id: 'triller', name: 'Hammer-on-Kette', box: 1, level: 2, where: 'Füller zwischen den Akkorden', tip: 'Nur den ersten Ton anschlagen, der Rest kommt aus der Greifhand. Locker, nicht hämmern.',
    notes: [{ s: 3, f: 9, d: 1 }, { s: 3, f: 11, d: 1, h: 1 }, { s: 3, f: 9, d: 2, h: 1 }, { s: 4, f: 9, d: 1 }, { s: 4, f: 11, d: 1, h: 1 }, { s: 4, f: 9, d: 2, h: 1 }, { s: 5, f: 11, d: 8, v: 1 }] },
  { id: 'box2', name: 'Ausflug in Box 2', box: 2, level: 2, where: 'Steigerung vor dem Lead-Teil', tip: 'Oben in Box 2 starten und Saite für Saite runter. Endet auf dem Grundton C♯ (D-Saite, 11. Bund).',
    notes: [{ s: 1, f: 14, d: 2 }, { s: 1, f: 12, d: 2 }, { s: 2, f: 14, d: 2 }, { s: 2, f: 12, d: 2 }, { s: 3, f: 13, d: 2 }, { s: 3, f: 11, d: 2 }, { s: 4, f: 14, d: 2 }, { s: 4, f: 11, d: 6, v: 1 }] },
  { id: 'schrei', name: 'Der hohe Schrei', box: 2, level: 3, where: 'Höhepunkt im Lead-Teil', tip: 'B-Saite 12 einen Ganzton hoch zum Grundton C♯ und lange halten – erst ohne, dann mit Vibrato. Danach e-Saite 12 und 14.',
    notes: [{ s: 2, f: 12, d: 8, b: 2, v: 1 }, { s: 1, f: 12, d: 2 }, { s: 1, f: 14, d: 2 }, { s: 1, f: 12, d: 2 }, { s: 2, f: 14, d: 6, v: 1 }] }
];

// ---------- Klang: gezupfte Saite (Karplus-Strong) mit Bending ----------
let ctx = null;
const cache = new Map();
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
function pluck(midi) {
  if (cache.has(midi)) return cache.get(midi);
  const c = ac(); const sr = c.sampleRate; const freq = 440 * 2 ** ((midi - 69) / 12);
  const n = Math.round(sr / freq); const len = Math.round(sr * 2.6);
  const buf = c.createBuffer(1, len, sr); const out = buf.getChannelData(0);
  const ring = new Float32Array(n); for (let i = 0; i < n; i++) ring[i] = Math.random() * 2 - 1;
  let p = 0; const damp = 0.996;
  for (let i = 0; i < len; i++) { const a = ring[p]; const b = ring[(p + 1) % n]; const v = damp * 0.5 * (a + b); out[i] = a; ring[p] = v; p = (p + 1) % n; }
  // weicher machen (Tiefpass) und Pegel
  let y = 0; for (let i = 0; i < len; i++) { y += 0.45 * (out[i] - y); out[i] = y * 0.55; }
  cache.set(midi, buf); return buf;
}
function noteAt(n, t, dur) {
  const c = ac(); const src = c.createBufferSource(); src.buffer = pluck(OPEN[n.s] + n.f);
  const g = c.createGain(); g.gain.setValueAtTime(n.h || n.sl ? 0.6 : 1, t); g.gain.setTargetAtTime(0.0001, t + dur * 0.92, 0.05);
  const det = src.detune;
  if (det) {
    if (n.sl) { det.setValueAtTime(-200, t); det.linearRampToValueAtTime(0, t + Math.min(0.09, dur * 0.4)); }
    if (n.b && !n.r) { det.setValueAtTime(0, t); det.linearRampToValueAtTime(n.b * 100, t + Math.min(0.22, dur * 0.45)); }
    if (n.b && n.r) { det.setValueAtTime(n.b * 100, t); det.linearRampToValueAtTime(0, t + dur * 0.8); }
    if (n.v) { const base = n.b && !n.r ? n.b * 100 : 0; const start = t + (n.b ? 0.3 : 0.12); for (let k = 0; start + k * 0.09 < t + dur; k++) det.linearRampToValueAtTime(base + (k % 2 ? -25 : 25), start + k * 0.09); }
  }
  src.connect(g).connect(c.destination); src.start(t); src.stop(t + dur + 0.1);
}
function playLick(l, bpm) {
  const c = ac(); const six = 60 / bpm / 4; let t = c.currentTime + 0.08; let total = 0;
  for (let i = 0; i < l.notes.length; i++) {
    const n = l.notes[i]; const dur = Math.max(0.12, n.d * six);
    noteAt(n, t, n.chord ? (l.notes[i + 1]?.d || n.d) * six : dur);
    if (n.chord) continue; // nächster Ton klingt gleichzeitig
    t += dur; total += dur;
  }
  return total;
}
function playBox(b, bpm) {
  const c = ac(); const six = 60 / bpm / 2; let t = c.currentTime + 0.08;
  const seq = boxNotes(b); [...seq, ...seq.slice(0, -1).reverse()].forEach((n) => { noteAt(n, t, six * 1.4); t += six; });
}

// ---------- Darstellung ----------
function fretboard(sel, labels) {
  const first = 1, last = 21; const W = 1100, H = 232, L = 34, R = 8, T = 46, B = 30;
  const cw = (W - L - R) / (last - first + 1);
  const fx = (f) => L + (f - first) * cw;          // linke Kante des Bundfelds f
  const sy = (s) => T + (s - 1) * ((H - T - B) / 5);
  const inBox = (f, s) => sel.some((b) => boxNotes(b).some((n) => n.s === s && n.f === f));
  let svg = `<svg class="pt-board" viewBox="0 0 ${W} ${H}" role="img" aria-label="Griffbrett mit C♯-Moll-Pentatonik">`;
  sel.forEach((b) => { const x = fx(b.from), w = (b.to - b.from + 1) * cw; svg += `<rect x="${x + 2}" y="${T - 16}" width="${w - 4}" height="${H - T - B + 32}" rx="10" class="pt-band"/><text x="${x + w / 2}" y="${T - 24}" class="pt-bandt">Box ${b.nr}</text>`; });
  for (let f = first; f <= last + 1; f++) svg += `<line x1="${fx(f)}" y1="${sy(1)}" x2="${fx(f)}" y2="${sy(6)}" class="${f === first ? 'pt-nut' : 'pt-fret'}"/>`;
  for (let s = 1; s <= 6; s++) svg += `<line x1="${fx(first)}" y1="${sy(s)}" x2="${fx(last + 1)}" y2="${sy(s)}" class="pt-str" style="stroke-width:${0.8 + s * 0.35}"/><text x="12" y="${sy(s) + 4}" class="pt-sn">${SNAME[s]}</text>`;
  [3, 5, 7, 9, 12, 15, 17, 19, 21].forEach((f) => { svg += `<text x="${fx(f) + cw / 2}" y="${H - 8}" class="pt-fn ${f === 12 ? 'pt-fn12' : ''}">${f}</text>`; });
  for (let s = 1; s <= 6; s++) {
    for (let f = first; f <= last; f++) {
      const m = OPEN[s] + f; if (!inScale(m)) continue;
      const on = inBox(f, s); const iv = ((m - ROOT) % 12 + 12) % 12; const root = iv === 0;
      const cx = fx(f) + cw / 2;
      const lbl = labels === 'stufe' ? SCALE[iv] : NOTES[m % 12];
      svg += `<g class="pt-dot ${on ? 'on' : ''} ${root ? 'root' : ''}"><circle cx="${cx}" cy="${sy(s)}" r="${on ? 13 : 8}"/>${on ? `<text x="${cx}" y="${sy(s) + 4}">${lbl}</text>` : ''}</g>`;
    }
  }
  return svg + '</svg>';
}
function tabOf(l) {
  // kleine Tab-Zeile: pro Ton eine Spalte
  const cols = [];
  for (let i = 0; i < l.notes.length; i++) {
    const n = l.notes[i]; const col = { 1: '', 2: '', 3: '', 4: '', 5: '', 6: '' };
    const mark = (x) => `${x.sl ? '/' : ''}${x.h ? (i && l.notes[i - 1].f < x.f ? 'h' : 'p') : ''}${x.f}${x.b && !x.r ? (x.b === 2 ? 'b' : '½b') : ''}${x.r ? 'r' : ''}${x.v ? '~' : ''}`;
    col[n.s] = mark(n);
    if (n.chord && l.notes[i + 1]) { const m = l.notes[++i]; col[m.s] = mark(m); }
    cols.push(col);
  }
  return `<div class="pt-tab" role="img" aria-label="Tab ${esc(l.name)}">${[1, 2, 3, 4, 5, 6].map((s) => `<div class="pt-tr"><span class="pt-ts">${SNAME[s]}</span>${cols.map((c) => `<span class="pt-tc">${c[s] ? `<b>${esc(c[s])}</b>` : ''}</span>`).join('')}</div>`).join('')}</div>`;
}

export function renderPenta(main) {
  let st = { boxes: [1], labels: 'ton', bpm: 70, filter: 0 };
  let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { done = {}; }
  let audio = null, url = null, loopTimer = null, playingId = null;

  async function backing(bar) {
    stopBacking();
    const song = await db.get('songs', SDIABR);
    const tr = song && (song.tracks || [])[0];
    if (!tr) { main.querySelector('#ptMsg').textContent = 'Kein Backing-Track gefunden. Öffne einmal die Startseite, dann lädt Continuum ihn nach.'; return; }
    const f = await db.get('files', tr.fileId);
    url = URL.createObjectURL(new Blob([f.data], { type: f.type || 'audio/mpeg' }));
    audio = new Audio(url);
    const bar1 = tr.offset || 0; const sec = 60 / tr.bpm * (song.beatsPerBar || 4);
    const a = bar1 + (bar - 1) * sec, b = bar1 + (bar + 5) * sec; // 6 Takte im Loop
    audio.currentTime = a;
    try { await audio.play(); } catch (e) { return; }
    loopTimer = setInterval(() => { if (audio && audio.currentTime >= b) audio.currentTime = a; }, 50);
    main.querySelector('#ptMsg').textContent = `Backing läuft: Takte ${bar}–${bar + 5} im Loop (${tr.bpm} BPM). Spiel die Licks frei darüber.`;
    draw(false);
  }
  function stopBacking() {
    if (loopTimer) clearInterval(loopTimer); loopTimer = null;
    if (audio) { audio.pause(); audio = null; }
    if (url) { URL.revokeObjectURL(url); url = null; }
  }

  function draw(full = true) {
    const sel = BOXES.filter((b) => st.boxes.includes(b.nr));
    const licks = LICKS.filter((l) => !st.filter || l.box === st.filter);
    const html = `<div class="wrap bc-wrap">
      <div class="page-head"><div><div class="sub">C♯-Moll-Pentatonik · passt über den ganzen Song</div><h1>Pentatonik & Licks</h1></div></div>

      <section class="pt-card">
        <div class="pt-ctrl">
          <div class="seg" role="group" aria-label="Boxen">${BOXES.map((b) => `<button data-box="${b.nr}" aria-pressed="${st.boxes.includes(b.nr)}">Box ${b.nr}</button>`).join('')}<button data-box="all" aria-pressed="${st.boxes.length === 5}">Alle</button></div>
          <div class="seg" role="group" aria-label="Beschriftung"><button data-lbl="ton" aria-pressed="${st.labels === 'ton'}">Tonnamen</button><button data-lbl="stufe" aria-pressed="${st.labels === 'stufe'}">Stufen</button></div>
        </div>
        <div class="pt-boardwrap">${fretboard(sel, st.labels)}</div>
        <div class="pt-legend"><span><i class="root"></i>Grundton C♯</span><span><i></i>Ton der Box</span><span><i class="off"></i>Pentatonik außerhalb der Box</span></div>
        ${sel.length === 1 ? `<div class="pt-boxinfo"><p><b>Box ${sel[0].nr} · Bund ${sel[0].from}–${sel[0].to}.</b> ${esc(sel[0].hint)}</p><button class="btn" data-playbox="${sel[0].nr}">${'▶'} Box anhören</button></div>` : ''}
      </section>

      <section class="pt-how">
        <h2>So funktionieren die Boxen</h2>
        <ol>
          <li><b>Fünf Töne, fünf Formen.</b> Die C♯-Moll-Pentatonik hat nur C♯, E, F♯, G♯ und B. Die fünf Boxen sind dieselben Töne – nur an anderen Stellen des Griffbretts.</li>
          <li><b>Pro Saite zwei Töne.</b> Jede Box passt unter eine Hand: Zeigefinger links, Ring- oder kleiner Finger rechts. Kein Rutschen nötig.</li>
          <li><b>Die Boxen hängen zusammen.</b> Die rechte Spalte einer Box ist die linke der nächsten. So wanderst du über das ganze Griffbrett, ohne den Faden zu verlieren.</li>
          <li><b>Der Grundton ist dein Zuhause.</b> Ein Lick klingt „fertig“, wenn er auf C♯ endet. Die goldenen Punkte zeigen dir, wo.</li>
          <li><b>Mayer-Trick:</b> Dieselben fünf Töne sind auch die E-Dur-Pentatonik. Landest du auf E statt auf C♯, klingt es sofort heller und „süßer“.</li>
        </ol>
      </section>

      <section class="pt-licks">
        <div class="bc-h"><h2>Licks für Slow Dancing</h2>
          <div class="pt-ctrl">
            <div class="seg" role="group" aria-label="Filter"><button data-f="0" aria-pressed="${!st.filter}">Alle</button><button data-f="1" aria-pressed="${st.filter === 1}">Box 1</button><button data-f="2" aria-pressed="${st.filter === 2}">Box 2</button></div>
            <label class="pt-bpm">Tempo <input type="range" min="40" max="110" step="5" value="${st.bpm}" id="ptBpm" aria-label="Tempo"> <b id="ptBpmV">${st.bpm}</b> BPM</label>
          </div>
        </div>
        <div class="pt-jam">
          <span>Praxis-Test: Backing-Track laufen lassen und die Licks frei darüber spielen.</span>
          <div class="pt-jam-b">
            <button class="btn ${audio ? '' : 'amber'}" data-jam="1">Intro · T. 1–6</button>
            <button class="btn" data-jam="14">Badd11 · T. 14–19</button>
            <button class="btn" data-jam="20">Lead · T. 20–25</button>
            ${audio ? '<button class="btn amber" data-jam="stop">■ Stopp</button>' : ''}
          </div>
          <div class="pt-msg" id="ptMsg" role="status"></div>
        </div>
        <div class="pt-grid">${licks.map((l) => `<article class="pt-lick ${done[l.id] ? 'sitzt' : ''}">
          <div class="pt-lh"><div><div class="bc-tag">Box ${l.box} · ${'●'.repeat(l.level)}${'○'.repeat(3 - l.level)} · ${esc(l.where)}</div><h3>${esc(l.name)}</h3></div>
            <button class="bc-chk" data-done="${l.id}" aria-pressed="${!!done[l.id]}" aria-label="${esc(l.name)} sitzt">${done[l.id] ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : ''}</button></div>
          ${tabOf(l)}
          <p class="pt-tip">${esc(l.tip)}</p>
          <div class="pt-lb"><button class="btn amber" data-play="${l.id}">▶ Anhören</button><button class="btn" data-show="${l.box}">Box ${l.box} zeigen</button></div>
        </article>`).join('')}</div>
        <p class="pt-key">Tab-Zeichen: b = Bending (Ganzton), r = loslassen, ~ = Vibrato, / = reinsliden, h/p = Hammer-on/Pull-off. Zwei Zahlen übereinander = Doppelgriff.</p>
      </section>
    </div>`;
    const keepMsg = main.querySelector('#ptMsg')?.textContent || '';
    main.innerHTML = html;
    if (!full) main.querySelector('#ptMsg').textContent = keepMsg;
    bind();
  }
  function saveDone() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* privat */ } }
  function bind() {
    main.querySelectorAll('[data-box]').forEach((b) => { b.onclick = () => {
      const v = b.dataset.box;
      if (v === 'all') st.boxes = st.boxes.length === 5 ? [1] : [1, 2, 3, 4, 5];
      else { const n = Number(v); st.boxes = st.boxes.length === 5 ? [n] : st.boxes.includes(n) ? (st.boxes.length > 1 ? st.boxes.filter((x) => x !== n) : st.boxes) : [...st.boxes, n].sort(); }
      draw(false);
    }; });
    main.querySelectorAll('[data-lbl]').forEach((b) => { b.onclick = () => { st.labels = b.dataset.lbl; draw(false); }; });
    main.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { st.filter = Number(b.dataset.f); draw(false); }; });
    main.querySelectorAll('[data-show]').forEach((b) => { b.onclick = () => { st.boxes = [Number(b.dataset.show)]; draw(false); main.querySelector('.pt-card').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    main.querySelectorAll('[data-done]').forEach((b) => { b.onclick = () => { const id = b.dataset.done; done[id] = !done[id]; saveDone(); draw(false); }; });
    main.querySelectorAll('[data-playbox]').forEach((b) => { b.onclick = () => playBox(BOXES.find((x) => x.nr === Number(b.dataset.playbox)), st.bpm); });
    main.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => {
      const l = LICKS.find((x) => x.id === b.dataset.play); if (!l || playingId) return;
      playingId = l.id; b.classList.add('is-on'); const sec = playLick(l, st.bpm);
      setTimeout(() => { playingId = null; b.classList.remove('is-on'); }, sec * 1000 + 300);
    }; });
    main.querySelectorAll('[data-jam]').forEach((b) => { b.onclick = () => { if (b.dataset.jam === 'stop') { stopBacking(); main.querySelector('#ptMsg').textContent = ''; draw(false); } else backing(Number(b.dataset.jam)); }; });
    const r = main.querySelector('#ptBpm'); if (r) r.oninput = () => { st.bpm = Number(r.value); main.querySelector('#ptBpmV').textContent = r.value; };
  }
  draw();
  return () => stopBacking();
}
