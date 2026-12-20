// Eine kurze Phrase zum Üben: Tab, die mitläuft, dazu Gitarre und Begleitung im frei wählbaren, langsamen Tempo.
import { createTabPlayer } from './tabplay.js';
import { Band } from './synth.js';
import * as db from './db.js';
import { packKey } from './pack.js';

export const OPEN = [64, 59, 55, 50, 45, 40]; // e B G D A E
const STR = { e: 0, B: 1, G: 2, D: 3, A: 4, E: 5 };
const BEND = { voll: 2, '½': 1, '¼': 0.5 };

// Kurzschrift: „G11b~:8“ = G-Saite, 11. Bund, Ganzton-Bending, Vibrato, acht Sechzehntel.
// Davor: / Slide, h Hammer-on, p Pull-off. Danach: b Ganzton, q Viertelton, r loslassen, ~ Vibrato. + = zusammen, - = Pause
export function bar(nr, text, ch = []) {
  let t = 0;
  const ev = text.trim().split(/\s+/).map((tok) => {
    const [body, len] = tok.split(':');
    const e = { t, d: Number(len) * 2, n: [] };
    t += e.d;
    if (body === '-') return e;
    for (const part of body.split('+')) {
      const m = part.match(/^([/hp]?)([eBGDAE])(\d+|X)([bqr~]*)$/);
      if (!m) throw new Error(`Tab: ${tok}`);
      const n = { s: STR[m[2]], f: m[3] };
      if (m[1] === '/') n.slide = 'von';
      if (m[1] === 'h') e.leg = 'H';
      if (m[1] === 'p') e.leg = 'P';
      if (m[4].includes('b')) e.bend = 'voll';
      if (m[4].includes('q')) e.bend = '¼';
      if (m[4].includes('r')) e.release = true;
      if (m[4].includes('~')) e.vib = true;
      e.n.push(n);
    }
    return e;
  });
  if (t !== 32) throw new Error(`Takt ${nr} hat ${t / 2} statt 16 Sechzehntel: ${text}`);
  return { bar: nr, ev, ch: ch.map(([x, name]) => ({ t: x * 2, name })), fit: 0 };
}
// Die Songtakte liegen verschlüsselt im Repo und nach dem Freischalten auf dem Gerät
let SONG = null;
export async function loadSong() { if (!SONG) { const s = await db.get('songs', 'sdiabr').catch(() => null); SONG = (s && s.tab) || null; } }
const SOFT = [[0, 'C♯m']];
const HARD = [[0, 'A'], [6, 'E']];
// Harmonie der Songtakte für die Begleitung (wo die Tab keine Akkordnamen trägt)
const songChords = (nr) => {
  const b = SONG.bars[nr - 1];
  if (nr === 13) return [[0, 'E']];
  if (nr < 13 || (nr >= 18 && nr <= 23) || nr >= 30) return nr % 2 === 0 ? SOFT : HARD;
  if (nr === 25) return [[0, 'B'], [6, 'F♯m11']];
  return b.ch.map((c) => [c.t / 2, c.name]);
};
// null, solange die Tab auf diesem Gerät fehlt
export const song = (from, to) => {
  if (!SONG) return null;
  const out = [];
  for (let n = from; n <= to; n++) out.push({ ...SONG.bars[n - 1], ch: songChords(n).map(([x, name]) => ({ t: x * 2, name })) });
  return out;
};
export const phrase = (lines, chords = [SOFT, HARD]) => lines.map((l, i) => bar(i + 1, l, chords[i % chords.length]));

// Erwartete Töne einer einstimmigen Phrase: [Zeit in Schlägen, Dauer, Tonhöhe, Bending]
export function expected(bars) {
  const out = [];
  bars.forEach((b, i) => b.ev.forEach((e) => { if (e.n.length) out.push({ beat: i * 4 + e.t / 8, len: e.d / 8, midi: e.n[0].f === 'X' ? null : OPEN[e.n[0].s] + Number(e.n[0].f), bend: BEND[e.bend] || 0 }); }));
  return out;
}

// Bundzahl, auch aus Schreibweisen wie „(9)“; × ergibt NaN
const fret = (n) => parseInt(String(n.f).replace(/[^0-9]/g, ''), 10);

export function playEvent(g, band, e, t, per) { // per = Sekunden je 32stel
  const dur = e.d * per;
  if (!e.n.length) return;
  if (e.n.every((n) => !Number.isFinite(fret(n)))) { band.hit(t, 900, 0.05, 0.9, 'bandpass'); return; }
  const gain = (e.leg ? 0.34 : 0.5) / Math.sqrt(e.n.length);
  e.n.forEach((n, i) => {
    const midi = OPEN[n.s] + fret(n);
    if (!Number.isFinite(midi)) return; // gedämpfte Saite im Griff
    const grace = (e.grace || []).find((q) => q.s === n.s);
    const amt = i === 0 ? BEND[e.bend] || 0 : 0;
    const up = Math.min(0.26, dur * 0.4);
    const vibFrom = amt ? up + 0.25 : 0.3;
    const curve = (x) => {
      let v = 0;
      if (n.slide) v -= 2 * Math.max(0, 1 - x / Math.min(0.1, dur * 0.4));
      if (grace) v += x < 0.07 ? Number(grace.f) - Number(n.f) : 0;
      if (amt) v += amt * (x < up ? x / up : e.release && x > dur * 0.6 ? Math.max(0, 1 - (x - dur * 0.6) / (dur * 0.3)) : 1);
      if (e.vib && x > vibFrom) v += (amt ? -0.3 : 0.3) * (0.5 - 0.5 * Math.cos((x - vibFrom) * 5 * 2 * Math.PI));
      if (n.out && x > dur * 0.7) v -= 3 * ((x - dur * 0.7) / (dur * 0.3));
      return v;
    };
    const bendy = n.slide || grace || amt || e.vib || n.out;
    g.note(midi, t + (e.stroke === 'u' ? e.n.length - 1 - i : i) * (e.n.length > 2 ? 0.012 : 0), { gain: gain * (n.ghost ? 0.4 : 1), dur, curve: bendy ? curve : null });
  });
}

const NOTE = { hoeren: 'Die App spielt vor. Hör zu und schau auf die Tab.', wechsel: 'Einmal die App, einmal du. Immer im Wechsel.', allein: 'Nur die Begleitung. Die Gitarre bist du.' };

// Bedienelement: Tab + Play + Tempo + Rolle. tempi = langsame Stufen, onClean(stufe) nach drei sauberen Durchgängen
export function mountPhrase(el, bars, { guitar, tempi = [40, 50, 60], ladder = false, onStep, onReady } = {}) {
  if (!bars) {
    // Tab kommt noch: nachsehen, bis sie da ist
    const wait = packKey() && onReady ? setInterval(async () => { if (!el.isConnected) { clearInterval(wait); return; } await loadSong(); if (SONG) { clearInterval(wait); onReady(); } }, 1200) : 0;
    el.innerHTML = packKey() ? '<p class="ph-lock" role="status">Diese Songstelle wird gerade geladen …</p>' : '<div class="ph-lock"><p>Diese Stelle stammt direkt aus dem Song und ist geschützt. Gib einmal deinen Code ein, dann ist sie da.</p><a class="btn amber" href="#/einstellungen">Code eingeben</a></div>';
    return { stop() {}, destroy() { clearInterval(wait); } };
  }
  const band = new Band(guitar);
  let bpm = tempi[0];
  let mode = 'hoeren';
  let run = null;
  let clean = 0;
  el.innerHTML = `<div class="ph">
    <div class="ph-tab"></div>
    <div class="ph-bar">
      <button class="ph-play" data-a="play" aria-label="Abspielen"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></button>
      <div class="seg ph-mode" role="group" aria-label="Wer spielt">${[['hoeren', 'Anhören'], ['wechsel', 'Im Wechsel'], ['allein', 'Allein']].map(([k, n]) => `<button data-m="${k}" aria-pressed="${k === mode}">${n}</button>`).join('')}</div>
      <div class="ph-bpm" role="group" aria-label="Tempo"><button data-a="dn" aria-label="Langsamer">−</button><span><b>${bpm}</b> BPM</span><button data-a="up" aria-label="Schneller">+</button></div>
    </div>
    <p class="ph-note" role="status">${NOTE[mode]}</p>
    ${ladder ? `<div class="ph-ladder"><ol>${tempi.map((x) => `<li><b>${x}</b> BPM</li>`).join('')}</ol><button class="btn" data-a="clean">War sauber</button><span class="ph-count" aria-live="polite"></span></div>` : ''}
  </div>`;
  const q = (s) => el.querySelector(s);
  const note = q('.ph-note');
  const first = bars[0].bar;
  const tab = createTabPlayer(q('.ph-tab'), { bars }, { total: 32, fill: true, onSeek: (pos, e) => { if (e && !run) playEvent(guitar, (band.open(), band), e, guitar.ctx.currentTime + 0.03, 60 / bpm / 8); } });

  function rungs() {
    if (!ladder) return;
    const i = tempi.indexOf(bpm);
    el.querySelectorAll('.ph-ladder li').forEach((li, k) => { li.className = k < i ? 'past' : k === i ? 'now' : ''; });
    q('.ph-count').textContent = `${clean} von 3 sauberen Durchgängen`;
  }
  function icon(on) {
    const b = q('[data-a=play]');
    b.setAttribute('aria-label', on ? 'Stopp' : 'Abspielen');
    b.innerHTML = on ? '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 7h10v10H7z"/></svg>' : '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  }
  function stop() {
    if (!run) return;
    clearInterval(run.timer); cancelAnimationFrame(run.raf);
    run = null;
    guitar.stop(); band.close(); tab.setPosition(null); icon(false);
    note.textContent = NOTE[mode];
  }
  function start(retry) {
    stop();
    const ctx = guitar.wake();
    guitar.warm(bars.flatMap((b) => b.ev.flatMap((e) => e.n.map((n) => OPEN[n.s] + fret(n)))));
    band.open();
    const per = 60 / bpm / 8;
    const t0 = ctx.currentTime + 0.15;
    const lead = mode === 'allein' ? 4 : 0; // Einzähler nur, wenn du anfängst
    const begin = t0 + lead * 8 * per;
    const len = bars.length * 32;
    const list = []; // eine Runde
    bars.forEach((b, i) => {
      b.ev.forEach((e) => list.push({ at: i * 32 + e.t, e }));
      b.ch.forEach((c, k) => list.push({ at: i * 32 + c.t, chord: c.name, d: (b.ch[k + 1] ? b.ch[k + 1].t : 32) - c.t }));
      for (let k = 0; k < 4; k++) list.push({ at: i * 32 + k * 8, beat: k });
    });
    list.sort((a, b) => a.at - b.at);
    for (let k = 0; k < lead; k++) band.click(t0 + k * 8 * per, k === 0);
    const me = run = { i: 0, round: 0 };
    const guide = (r) => mode === 'hoeren' || (mode === 'wechsel' && r % 2 === 0);
    const tick = () => {
      while (run === me) {
        const x = list[me.i];
        const t = begin + (me.round * len + x.at) * per;
        if (t > ctx.currentTime + 0.2) break;
        // Ein Fehler in einem Ton darf nie die ganze Wiedergabe anhalten
        try { if (x.e) { if (guide(me.round)) playEvent(guitar, band, x.e, t, per); } else if (x.chord) band.chord(x.chord, t, x.d * per); else band.drums(t, x.beat, 8 * per); } catch (e) { console.warn('Tab-Ton übersprungen', e); }
        if (++me.i >= list.length) { me.i = 0; me.round++; }
      }
    };
    me.timer = setInterval(tick, 25);
    let shown = '';
    const draw = () => {
      if (run !== me) return;
      if (!el.isConnected) { stop(); return; }
      me.raf = requestAnimationFrame(draw);
      const p = (ctx.currentTime - begin) / per;
      let txt;
      if (p < 0) txt = !lead ? NOTE[mode] : `Gleich du: ${Math.min(4, Math.max(1, Math.floor(p / 8) + 5))}`;
      else {
        tab.setPosition(first + (p % len) / 32, true);
        txt = mode === 'wechsel' ? (Math.floor(p / len) % 2 ? 'Jetzt du!' : 'Hör zu …') : NOTE[mode];
      }
      if (txt !== shown) { note.textContent = shown = txt; note.classList.toggle('you', txt === 'Jetzt du!'); }
    };
    draw(); tick(); icon(true);
    guitar.watch(() => { if (run !== me) return; if (!retry) start(true); else { stop(); note.textContent = 'Der Ton war blockiert. Tipp noch einmal auf Abspielen.'; } });
  }
  function tempo(v) { bpm = Math.max(30, Math.min(80, v)); clean = 0; q('.ph-bpm b').textContent = bpm; rungs(); if (run) start(false); }
  el.querySelector('.ph').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.m) { mode = b.dataset.m; el.querySelectorAll('[data-m]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); note.textContent = NOTE[mode]; if (run) start(false); }
    if (b.dataset.a === 'play') { if (run) stop(); else start(false); }
    if (b.dataset.a === 'dn') tempo(bpm - 5);
    if (b.dataset.a === 'up') tempo(bpm + 5);
    if (b.dataset.a === 'clean') {
      clean++;
      if (clean >= 3) {
        const next = tempi.find((x) => x > bpm);
        if (next) { tempo(next); note.textContent = `Stark. Weiter mit ${next} BPM.`; } else { stop(); rungs(); note.textContent = 'Alle Tempostufen sauber. Du bist bereit für die Prüfung.'; if (onStep) onStep(); }
        return;
      }
      rungs();
    }
  });
  rungs();
  return { stop, destroy() { stop(); tab.destroy(); } };
}
