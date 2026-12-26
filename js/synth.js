// Klang der Übungen: gezupfte Saite (Karplus-Strong) mit Bending und Vibrato, dazu eine kleine Begleitband.
const cache = new Map();
function pluckBuffer(ctx, midi) {
  const key = `${ctx.sampleRate}:${midi}`;
  if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate;
  const period = sr / (440 * 2 ** ((midi - 69) / 12));
  const len = Math.floor(sr * 4);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const N = Math.floor(period);
  const frac = period - N + 0.5; // Allpass gleicht die Tiefpass-Verzögerung aus → exakte Tonhöhe
  const c = (1 - frac) / (1 + frac);
  const ring = new Float32Array(N);
  let prev = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; ring[i] = 0.55 * r + 0.45 * prev; prev = ring[i]; }
  const decay = midi < 40 ? 0.9994 : 0.9991;
  let idx = 0, apIn = 0, apOut = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx];
    const lp = decay * 0.5 * (a + ring[(idx + 1) % N]);
    const out = c * lp + apIn - c * apOut;
    apIn = lp; apOut = out;
    ring[idx] = out;
    d[i] = a;
    idx = (idx + 1) % N;
  }
  const fade = Math.floor(sr * 0.08);
  for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
  cache.set(key, buf);
  return buf;
}

export class Guitar {
  static lastSound = 0; // für die Übungszeit
  constructor(getCtx) { this.getCtx = getCtx; this.nodes = []; this.timers = []; }
  get ctx() { return this.getCtx(); }
  // Direkt im Tipp aufrufen: holt eine frische Tonausgabe, falls iOS die alte nach App-Wechsel, Anruf oder Mikrofon eingefroren hat
  wake() { if (this.getCtx.renew) this.getCtx.renew(false); return this.ctx; }
  // Läuft die Uhr der Tonausgabe nach 1,2 s nicht, ist sie eingefroren: neu aufbauen und onStuck melden
  watch(onStuck) {
    const { ctx } = this; const t0 = ctx.currentTime;
    clearTimeout(this.watcher);
    this.watcher = setTimeout(() => { if (ctx.currentTime > t0) return; if (this.getCtx.renew) this.getCtx.renew(true); onStuck(); }, 1200);
  }
  // Klänge vorab berechnen, damit die ersten Töne pünktlich kommen
  warm(list) { new Set(list).forEach((m) => { if (Number.isFinite(m)) pluckBuffer(this.ctx, m); }); }
  stop() {
    clearTimeout(this.watcher);
    this.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* schon beendet */ } });
    this.timers.forEach(clearTimeout);
    this.nodes = []; this.timers = [];
  }
  // curve(x) liefert die Verstimmung in Halbtönen, x = Sekunden seit Anschlag
  note(midi, t, { dur = 1.6, gain = 0.5, bend = 0, bendAt = 0.35, bendTime = 0.28, curve, dest } = {}) {
    if (!Number.isFinite(midi) || !(dur > 0)) return null;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = pluckBuffer(ctx, midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.06);
    if (bend && !curve) curve = (x) => bend * Math.max(0, Math.min(1, (x - bendAt) / bendTime));
    if (curve) {
      const n = Math.max(2, Math.ceil(dur * 80));
      try { src.playbackRate.setValueCurveAtTime(Float32Array.from({ length: n }, (_, i) => 2 ** (curve((i / (n - 1)) * dur) / 12)), t, dur); } catch (e) { /* dann ohne Bending, aber hörbar */ }
    }
    src.connect(g).connect(dest || ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.5);
    this.nodes.push(src);
    Guitar.lastSound = Date.now();
    if (this.nodes.length > 300) this.nodes.splice(0, 100);
    return src;
  }
  at(t, fn) { this.timers.push(setTimeout(fn, Math.max(0, (t - this.ctx.currentTime) * 1000))); }
  // plant ein Hörbeispiel ab Zeitpunkt t, liefert das Ende; onNote(index) zum Mitleuchten
  sched(item, t, onNote) {
    const gapOf = (k) => (Array.isArray(item.gap) ? item.gap[k] ?? 0.4 : item.gap || 0.4);
    let end = t;
    if (item.bends) { item.bends.forEach(([m, b], k) => { this.note(m, t + k * 2.6, { bend: b, dur: 2 }); if (onNote) this.at(t + k * 2.6, () => onNote(k)); }); end = t + item.bends.length * 2.6; }
    else if (item.chords) {
      let x = t;
      item.chords.forEach((ch, k) => { ch.forEach((m, i) => this.note(m, x + i * 0.025, { gain: 0.34, dur: gapOf(k) * 0.95 })); if (onNote) this.at(x, () => onNote(k)); x += gapOf(k); });
      end = x;
    } else if (item.seq) {
      let x = t;
      // dry: Töne kurz abgerissen (mit Lücke), sonst klingt jeder Ton bis zum nächsten
      item.seq.forEach((m, k) => { this.note(m, x, { dur: gapOf(k) * (item.dry ? 0.35 : 1) }); if (onNote) this.at(x, () => onNote(k)); x += gapOf(k); });
      end = x;
    } else if (item.vib) {
      const [m, depth, speed] = item.vib;
      this.note(m, t, { dur: 2.6, curve: (x) => (x < 0.5 ? 0 : depth * (0.5 - 0.5 * Math.cos((x - 0.5) * speed * 2 * Math.PI))) });
      if (onNote) this.at(t, () => onNote(0));
      end = t + 2.7;
    }
    if (item.then) end = this.sched(item.then, end + 0.25, null);
    return end;
  }
  play(item, onNote, onEnd) {
    this.stop();
    this.wake();
    const go = () => {
      const end = this.sched(item, this.ctx.currentTime + 0.06, onNote);
      if (onEnd) this.at(end + 0.2, onEnd);
      return end;
    };
    const end = go();
    this.watch(() => { this.stop(); go(); });
    return end;
  }
  ding() { const t = this.ctx.currentTime + 0.02; [73, 76, 80].forEach((m, i) => this.note(m, t + i * 0.06, { gain: 0.2, dur: 0.6 })); }
}

// Akkorde des Songs: Basston und Griff
export const CHORDS = {
  'C♯m': [37, [56, 61, 64]], 'C♯m7': [37, [56, 59, 64]], A: [33, [57, 61, 64]], E: [40, [56, 59, 64]],
  Badd11: [35, [54, 59, 64]], B: [35, [54, 59, 63]], 'F♯m11': [30, [54, 59, 64]],
  G: [43, [55, 59, 62]], C: [36, [55, 60, 64]], D: [38, [57, 62, 66]], Em: [40, [55, 59, 64]], Am: [33, [57, 60, 64]]
};

export class Band {
  constructor(guitar) { this.g = guitar; this.out = null; }
  get ctx() { return this.g.ctx; }
  open() { this.close(); this.out = this.ctx.createGain(); this.out.gain.value = 0.55; this.out.connect(this.ctx.destination); }
  close() { if (this.out) { try { this.out.disconnect(); } catch (e) { /* ok */ } this.out = null; } }
  noise() {
    if (!this._noise || this._noise.sampleRate !== this.ctx.sampleRate) {
      const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this._noise = b;
    }
    return this._noise;
  }
  kick(t) {
    const { ctx } = this; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
    g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.32);
  }
  hit(t, freq, len, gain, type = 'highpass') {
    const { ctx } = this; const s = ctx.createBufferSource(); s.buffer = this.noise();
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + len + 0.02);
  }
  click(t, accent) { this.hit(t, accent ? 5200 : 3600, 0.045, accent ? 1.6 : 0.9, 'bandpass'); }
  drums(t, beat, spb) {
    if (beat % 2 === 0) this.kick(t); else this.hit(t, 1800, 0.14, 0.4);
    this.hit(t, 7000, 0.04, 0.15); this.hit(t + spb / 2, 7000, 0.03, 0.08);
  }
  chord(name, t, dur) {
    const c = CHORDS[name];
    if (!c) return;
    this.g.note(c[0], t, { gain: 0.7, dur: dur * 0.95, dest: this.out });
    c[1].forEach((m, i) => this.g.note(m, t + i * 0.02, { gain: 0.11, dur: dur * 0.95, dest: this.out }));
  }
}
