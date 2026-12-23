// Spielprüfung mit Mikrofon: Töne treffen, im Takt spielen, Rhythmus, Bending, Vibrato.
// Alle Prüfungen geben { ok, title, lines } zurück. Ohne Mikrofon gibt es die Selbstprüfung.
import { MicPitch, BendTracker, freqToMidi, noteName } from './pitch.js';
import * as mess from './messung.js';
import { expected } from './phrase.js';
import { Band } from './synth.js';

const nm = (m) => noteName(m).name;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

// ---------- Auswertung (ohne Mikrofon testbar) ----------
// frames: [{ t, midi|null, level }] mit t in Sekunden ab dem ersten Schlag
export function rateTiming(frames, notes, spb, needLegato) {
  const voiced = frames.filter((f) => f.midi != null);
  const starts = [];
  notes.forEach((n, i) => {
    const t = n.beat * spb;
    const end = t + Math.max(0.35, n.len * spb) + 0.3;
    const fits = (f) => [n.midi, n.midi + n.bend].some((m) => Math.abs(f.midi - m) < 0.6 || Math.abs(Math.abs(f.midi - m) - 12) < 0.5);
    const hit = voiced.filter((f) => f.t > t - 0.25 && f.t < end && fits(f));
    if (hit.length >= 3) starts.push({ i, off: hit[0].t - t });
  });
  // Laufzeit von Ausgabe und Mikrofon herausrechnen: nur das Verhältnis der Töne zueinander zählt
  const lag = Math.max(-0.1, Math.min(0.4, median(starts.map((s) => s.off))));
  const tol = Math.min(0.24, spb * 0.22);
  const onTime = starts.filter((s) => Math.abs(s.off - lag) <= tol).length;
  const a = notes[0].beat * spb + lag;
  const b = (notes[notes.length - 1].beat) * spb + lag;
  const inside = frames.filter((f) => f.t >= a && f.t <= b);
  const sound = inside.length ? inside.filter((f) => f.level > 0.006).length / inside.length : 0;
  const tones = starts.length / notes.length;
  const time = onTime / notes.length;
  const ok = tones >= 0.75 && time >= 0.7 && (!needLegato || sound >= 0.85);
  const lines = [[`${starts.length} von ${notes.length} Tönen getroffen`, tones >= 0.75], [`${onTime} von ${notes.length} Tönen im Takt`, time >= 0.7]];
  if (needLegato) lines.push([`${Math.round(sound * 100)} % der Zeit klingt ein Ton (Ziel: 85 %)`, sound >= 0.85]);
  return { ok, lines };
}

export function attacks(frames) {
  const out = [];
  let last = -1;
  for (let i = 3; i < frames.length; i++) {
    const before = Math.min(...frames.slice(Math.max(0, i - 5), i).map((f) => f.level));
    if (frames[i].level > 0.012 && frames[i].level > before * 1.7 && frames[i].t - last > 0.11) { out.push(frames[i].t); last = frames[i].t; }
  }
  return out;
}
export function rateRhythm(frames, beats, spb) {
  const hits = attacks(frames);
  const before = hits.filter((t) => t < -0.3 && t > -4.2 * spb);
  const clicks = [-4, -3, -2, -1].filter((k) => before.some((t) => t - k * spb > -0.05 && t - k * spb < 0.3)).length;
  if (clicks >= 3) return { ok: false, leak: true, lines: [['Ich höre den Klick über das Mikrofon. Setz Kopfhörer auf und spiel in den vier Klicks vorher noch nicht.', false]] };
  const gap = Math.min(...beats.slice(1).map((b, i) => b - beats[i])) * spb;
  const tol = Math.min(0.13, gap * 0.35);
  // gemeinsame Verzögerung suchen, bei der die meisten Anschläge passen
  let best = { n: -1 };
  for (let lag = -0.05; lag <= 0.35; lag += 0.01) {
    const n = beats.filter((b) => hits.some((t) => Math.abs(t - b * spb - lag) <= tol)).length;
    const err = beats.reduce((q, b) => q + Math.min(tol, ...hits.map((t) => Math.abs(t - b * spb - lag))), 0);
    if (n > best.n || (n === best.n && err < best.err)) best = { n, err, lag };
  }
  const within = hits.filter((t) => t > best.lag - tol && t < (beats[beats.length - 1] + 0.5) * spb + best.lag).length;
  const extra = Math.max(0, within - beats.length);
  const ok = best.n / beats.length >= 0.75 && extra <= beats.length * 0.35;
  return { ok, lines: [[`${best.n} von ${beats.length} Anschlägen im Takt`, best.n / beats.length >= 0.75], [extra ? `${extra} zusätzliche Anschläge` : 'Keine Anschläge zu viel', extra <= beats.length * 0.35]] };
}

// Schwingt der Ton gleichmäßig? pts: [{ t, c }] c = Cent über dem gegriffenen Ton
export function rateVibrato(pts) {
  if (pts.length < 20 || pts[pts.length - 1].t - pts[0].t < 1.4) return { ok: false, why: 'Zu kurz. Lass den Ton mindestens zwei Sekunden klingen.' };
  const p = pts.filter((x) => x.t - pts[0].t > 0.3);
  const m = mean(p.map((x) => x.c));
  const s = p.map((x) => x.c).sort((a, b) => a - b);
  const width = s[Math.floor(s.length * 0.92)] - s[Math.floor(s.length * 0.08)];
  const cross = [];
  for (let i = 1; i < p.length; i++) if (p[i - 1].c < m && p[i].c >= m) cross.push(p[i].t);
  if (width < 14) return { ok: false, why: 'Der Ton bleibt fast gerade. Beweg ihn weiter nach oben.' };
  if (width > 130) return { ok: false, why: 'Die Bewegung ist zu groß. Halb so weit reicht.' };
  if (cross.length < 4) return { ok: false, why: 'Zu wenige Wellen. Es dürfen ruhig langsame sein, aber mindestens vier.' };
  const gaps = cross.slice(1).map((t, i) => t - cross[i]);
  const even = Math.max(...gaps.map((g) => Math.abs(g - mean(gaps)))) / mean(gaps);
  if (even > 0.65) return { ok: false, why: 'Die Wellen sind noch ungleich. Zähl innerlich „wa-wa-wa-wa“.' };
  return { ok: true, why: `${cross.length} gleichmäßige Wellen. Sauber.` };
}

// ---------- Bedienung ----------
// Läuft in box, ruft done(ergebnis) bei jedem abgeschlossenen Versuch. Liefert eine Stopp-Funktion.
export function runExam(box, ex, { guitar, done }) {
  let mic = null;
  let timer = null;
  let dead = false;
  const band = new Band(guitar);
  const say = (h) => { const el = box.querySelector('#xSay'); if (el) el.innerHTML = h; };
  const stopMic = () => { if (mic) { mic.stop(); mic = null; } clearInterval(timer); band.close(); guitar.stop(); };
  const end = (res) => { stopMic(); if (!dead) done(res); };
  async function listen(fn) {
    mic = new MicPitch(fn);
    try { await mic.start(localStorage.getItem('riff.mic') || undefined); return !dead; } catch (e) {
      mic = null;
      say(e && e.name === 'NotAllowedError' ? 'Das Mikrofon ist gesperrt. Erlaube es in den Browser-Einstellungen oder nimm die Selbstprüfung.' : 'Kein Mikrofon gefunden. Nimm die Selbstprüfung.');
      return false;
    }
  }
  const ready = (label, extra = '') => { box.innerHTML = `<p class="x-say" id="xSay" role="status">${ex.say}</p>${extra}<button class="btn amber x-go" id="xGo">${label}</button>`; return box.querySelector('#xGo'); };

  if (ex.type === 'seq') {
    const go = ready('Prüfung starten', `<div class="x-notes">${ex.notes.map(([m, l]) => `<div class="x-n"><b>${nm(m)}</b><span>${l}</span></div>`).join('')}</div>`);
    go.onclick = async () => {
      go.disabled = true;
      let k = 0, recent = [], wrong = 0, lastWrong = 0, armed = 0;
      const els = [...box.querySelectorAll('.x-n')];
      const mark = () => els.forEach((e, i) => { e.classList.toggle('ok', i < k); e.classList.toggle('now', i === k); });
      const good = await listen((res, t) => {
        if (k >= ex.notes.length) return;
        if (!res || res.clarity < 0.75) { recent = []; return; }
        recent.push(freqToMidi(res.freq));
        if (recent.length > 6) recent.shift();
        if (recent.length < 5 || Math.max(...recent) - Math.min(...recent) > 0.35) return;
        const avg = mean(recent);
        if (Math.abs(avg - ex.notes[k][0]) <= 0.4) {
          k++; recent = []; armed = t; mark();
          if (k >= ex.notes.length) end({ ok: wrong <= 2, title: wrong <= 2 ? '' : 'Alle Töne gefunden, aber mit Umwegen', lines: [['Alle Töne gefunden', true], [wrong ? `${wrong} falsche Töne unterwegs (höchstens 2)` : 'Kein falscher Ton', wrong <= 2]] });
          else say(`Richtig. Jetzt <b>${nm(ex.notes[k][0])}</b>.`);
        } else if (t - lastWrong > 900 && t - armed > 900) {
          lastWrong = t; wrong++;
          const off = Math.round(avg - ex.notes[k][0]);
          say(`Gehört: <b>${nm(avg)}</b>. ${off === 0 ? (avg > ex.notes[k][0] ? 'Etwas zu hoch, bitte stimmen.' : 'Etwas zu tief, bitte stimmen.') : `${Math.abs(off)} ${Math.abs(off) === 1 ? 'Bund' : 'Bünde'} zu ${off > 0 ? 'hoch' : 'tief'}.`}`);
        }
      });
      if (!good) { go.disabled = false; return; }
      mark(); say(`Spiel <b>${nm(ex.notes[0][0])}</b> und lass den Ton klingen.`);
    };
  }

  if (ex.type === 'bend' || ex.type === 'vibrato') {
    const total = ex.type === 'bend' ? 5 : 4;
    const need = ex.type === 'bend' ? 3 : 2;
    const go = ready('Prüfung starten', `<div class="x-tries">${Array.from({ length: total }, () => '<i></i>').join('')}</div>`);
    go.onclick = async () => {
      go.disabled = true;
      const res = [];
      const add = (ok, why) => {
        if (res.length >= total || dead) return;
        box.querySelectorAll('.x-tries i')[res.length].className = ok ? 'ok' : 'no';
        res.push(ok);
        const n = res.filter(Boolean).length;
        say(why);
        if (n >= need || res.length >= total) { clearInterval(timer); if (mic) { mic.stop(); mic = null; } setTimeout(() => end({ ok: n >= need, lines: [[`${n} von ${res.length} Versuchen sauber, ${need} brauchst du`, n >= need], ...(n >= need ? [] : [[why, false]])] }), 1400); }
      };
      let fn;
      if (ex.type === 'bend') {
        const tr = new BendTracker({ onResult: (r) => {
          if (Math.abs(r.ref / 100 - ex.start) > 0.6) { say(`Das war ein anderer Startton (${nm(r.ref / 100)}). Dieser Versuch zählt nicht.`); return; }
          mess.bending(r.dev); const hit = Math.abs(r.dev) <= 30;
          const held = r.heldMs >= 450;
          add(hit && held, hit ? (held ? 'Getroffen und gehalten. Sauber.' : 'Getroffen, aber zu kurz. Bleib oben stehen.') : r.dev < 0 ? `Zu tief: Es fehlen ${-r.dev} Cent. Zieh weiter.` : `${r.dev} Cent zu hoch. Etwas weniger ziehen.`);
        } });
        tr.steps = ex.steps;
        fn = (r, t) => tr.push(r && r.clarity > 0.7 ? freqToMidi(r.freq) * 100 : null, t);
      } else {
        let pts = [], seen = 0;
        fn = (r, t) => {
          const c = r && r.clarity > 0.75 ? (freqToMidi(r.freq) - ex.start) * 100 : null;
          if (c != null && c > -60 && c < 170) { pts.push({ t: t / 1000, c }); seen = t; if (t / 1000 - pts[0].t > 3) { const v = rateVibrato(pts); pts = []; seen = 0; add(v.ok, v.why); hold = t + 900; } } else if (pts.length && t - seen > 250) { if (pts[pts.length - 1].t - pts[0].t > 0.6) { const v = rateVibrato(pts); add(v.ok, v.why); } pts = []; }
        };
        let hold = 0; const inner = fn; fn = (r, t) => { if (t > hold) inner(r, t); };
      }
      if (await listen(fn)) say(ex.type === 'bend' ? 'Ich höre zu. Ton kurz normal anspielen, dann ziehen und halten.' : 'Ich höre zu. Ton anschlagen, kurz warten, dann wellen lassen.'); else go.disabled = false;
    };
  }

  if (ex.type === 'timing' || ex.type === 'rhythm') {
    const go = ready(`Prüfung starten · ${ex.bpm} BPM`, '<div class="x-beats"><i></i><i></i><i></i><i></i></div>');
    go.onclick = async () => {
      go.disabled = true;
      const { ctx } = guitar; // im Tipp öffnen, sonst bleibt Safari stumm
      const frames = [];
      let begin = Infinity;
      const ok = await listen((r) => { if (begin < Infinity && mic) frames.push({ t: ctx.currentTime - begin, midi: r && r.clarity > 0.7 ? freqToMidi(r.freq) : null, level: mic.level }); });
      if (!ok) { go.disabled = false; return; }
      const spb = 60 / ex.bpm;
      const beats = ex.bars.length * 4;
      band.open();
      begin = ctx.currentTime + 0.5 + 4 * spb;
      for (let k = -4; k < beats; k++) band.click(begin + k * spb, (k + 4) % 4 === 0);
      const dots = [...box.querySelectorAll('.x-beats i')];
      timer = setInterval(() => {
        const p = (ctx.currentTime - begin) / spb;
        const b = Math.floor(p);
        dots.forEach((d, i) => d.classList.toggle('on', p >= -4 && i === ((b % 4) + 4) % 4));
        say(p < 0 ? `Einzähler … ${Math.max(1, Math.min(4, b + 5))}` : 'Jetzt spielen!');
        if (p > beats + 0.6) {
          const ev = expected(ex.bars);
          end(ex.type === 'timing' ? rateTiming(frames, ev, spb, ex.legato) : rateRhythm(frames, ev.map((e) => e.beat), spb));
        }
      }, 50);
    };
  }
  return () => { dead = true; stopMic(); };
}
