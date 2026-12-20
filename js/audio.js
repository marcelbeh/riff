// Audio-Engine: Wiedergabe, Takt-Loop, Einzähler, Metronom, BPM-Wechsel am selben Takt.
import { barDuration, barToTime, timeToBar, mapTime, wrapLoop, beatsInWindow } from './grid.js';

const LOOKAHEAD = 0.15; // Sekunden, die das Metronom vorausplant

export class Engine {
  constructor() {
    this.ctx = null;
    this.vol = 1;
    this.clickVol = 0.0001;
    this.buffers = new Map(); // fileId -> AudioBuffer (höchstens 2 im Speicher)
    this.track = null;
    this.buffer = null;
    this.beatsPerBar = 4;
    this.src = null;
    this.playing = false;
    this.startCtx = 0;
    this.startPos = 0;
    this.pausedPos = 0;
    this.loop = null; // { from, to } in Takten, inklusive
    this.countIn = true;
    this.metronome = false;
    this.timer = null;
    this.scheduled = new Map();
    this.onEnded = null;
    this.onStuck = null; // Audioausgabe läuft trotz Play nicht an
    this.guide = null; // Mitspiel-Gitarre (guitar.js)
    this.guideDone = new Map();
  }

  // Für kurze Klänge (Schule, Licks, Hals-Trainer). force: Ausgabe ist sicher eingefroren
  renew(force) {
    if (!this.ctx || this.playing) return;
    if (force || this.stale || this.ctx.state === 'interrupted' || this.ctx.state === 'closed') this.release();
    this.stale = false;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = this.ctx = new AC();
      this.out = ctx.createGain();
      this.out.connect(ctx.destination);
      if (navigator.maxTouchPoints > 1) { // iPad/iPhone: stiller Player hebt die Stummschaltung durch den Lautlos-Modus auf
        this.player = new Audio(wav(() => 0, 1));
        this.player.loop = true;
        this.player.play().catch(() => {});
      }
      const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(this.out); return g; };
      this.trackGain = gain(this.vol);
      this.clickGain = gain(this.clickVol);
      this.countGain = gain(0.6); // Einzähler: feste Lautstärke, unabhängig vom Regler „Klick“
      // iPadOS: sonst schaltet der Stummschalter Web Audio stumm
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ältere Systeme */ }
    }
    // Safari kennt neben „suspended“ auch „interrupted“ (z. B. nach Wechsel des Audiogeräts)
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  // Tonausgabe verwerfen. Die nächste entsteht direkt beim Tipp auf Play: so verlangt es Safari,
  // und sie nimmt immer das gerade gewählte Ausgabegerät.
  release() {
    const { ctx } = this;
    if (!ctx) return;
    this.stopSource();
    if (this.guide) { this.guide.stop(); this.guide.gain = null; }
    if (this.player) { this.player.pause(); this.player = null; }
    this.ctx = null;
    try { ctx.close().catch(() => {}); } catch (e) { /* schon zu */ }
  }

  async decode(fileId, arrayBuffer) {
    if (this.buffers.has(fileId)) return this.buffers.get(fileId);
    // Entpacken ohne Tonausgabe, das darf schon vor dem ersten Tipp passieren
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    // Sehr lange Tracks mit kleinerer Abtastrate entpacken, sonst wird der Speicher am iPhone knapp
    const est = arrayBuffer.byteLength / 14000; // Sekunden bei 112 kbit/s
    const rate = est < 400 ? 44100 : est < 540 ? 32000 : 24000;
    if (est > 180) this.buffers.clear();
    let ctx;
    try { ctx = new OC(2, 1, rate); } catch (e) { ctx = new OC(2, 1, 44100); }
    const buf = await new Promise((resolve, reject) => {
      const p = ctx.decodeAudioData(arrayBuffer.slice(0), resolve, reject);
      if (p && p.catch) p.catch(reject);
    });
    // Speicher schonen: nur die zwei zuletzt benutzten Tracks behalten
    // Lange Tracks (ganzer Song) belegen entpackt über 100 MB: dann nur einen behalten
    const most = buf.duration > 180 ? 1 : 2;
    while (this.buffers.size >= most) this.buffers.delete(this.buffers.keys().next().value);
    this.buffers.set(fileId, buf);
    return buf;
  }

  get duration() { return this.buffer ? this.buffer.duration : 0; }

  loopRange(track = this.track) {
    if (!this.loop || !track) return null;
    const a = Math.max(0, barToTime(this.loop.from, track, this.beatsPerBar));
    const b = Math.min(this.duration, barToTime(this.loop.to + 1, track, this.beatsPerBar));
    return b - a > 0.05 ? [a, b] : null;
  }

  position() {
    if (!this.playing) return this.pausedPos;
    const now = this.ctx.currentTime;
    if (now < this.startCtx) return this.startPos; // während des Einzählers
    let pos = this.startPos + (now - this.startCtx);
    const r = this.loopRange();
    if (r) pos = wrapLoop(pos, r[0], r[1]);
    return Math.min(pos, this.duration);
  }

  inCountIn() { return this.playing && this.ctx && this.ctx.currentTime < this.startCtx; }

  play({ countIn = this.countIn } = {}) {
    if (!this.track || !this.buffer) return;
    const ctx = this.ensure();
    this.stopSource();
    let pos = this.pausedPos;
    const r = this.loopRange();
    if (r && (pos < r[0] || pos >= r[1])) pos = r[0];
    if (pos >= this.duration - 0.05 || pos < 0) pos = 0;
    // Leisen Vorlauf der Datei überspringen: gezählt wird über den Einzähler, Takt 1 kommt sofort
    pos = Math.max(pos, this.track.offset || 0);

    const lead = countIn ? barDuration(this.track.bpm, this.beatsPerBar) : 0;
    const when = ctx.currentTime + 0.06 + lead;
    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.connect(this.trackGain);
    if (r) { src.loop = true; src.loopStart = r[0]; src.loopEnd = r[1]; }
    src.onended = () => {
      if (this.src !== src) return;
      this.playing = false;
      this.pausedPos = 0;
      this.stopTimer();
      if (this.onEnded) this.onEnded();
    };
    src.start(when, pos);

    this.src = src;
    this.startCtx = when;
    this.startPos = pos;
    this.playing = true;
    this.scheduled.clear();

    if (lead) {
      const beat = 60 / this.track.bpm;
      for (let i = 0; i < this.beatsPerBar; i++) this.click(when - lead + i * beat, i === 0, this.countGain);
    }
    this.startTimer();
    this.watch(ctx);
  }

  // Steht die Audio-Uhr nach dem Start still, die Ausgabe verwerfen: der nächste Tipp baut sie neu auf
  watch(ctx) {
    const t0 = ctx.currentTime;
    clearTimeout(this.watcher);
    this.watcher = setTimeout(() => {
      if (!this.playing || this.ctx !== ctx || ctx.currentTime > t0) return;
      this.pausedPos = this.startPos;
      this.stopSource();
      this.playing = false;
      this.stopTimer();
      this.release();
      if (this.onStuck) this.onStuck();
    }, 1500);
  }

  pause() {
    if (!this.playing) return;
    this.pausedPos = this.position();
    this.stopSource();
    this.playing = false;
    this.stopTimer();
  }

  toggle() { if (this.playing) this.pause(); else { this.release(); this.play(); } }

  restartFrom(pos, opts) {
    const was = this.playing;
    this.stopSource();
    this.playing = false;
    this.stopTimer();
    this.pausedPos = Math.max(0, Math.min(pos, this.duration));
    if (was) this.play(opts);
  }

  seekBar(bar) {
    if (!this.track) return;
    this.restartFrom(barToTime(bar, this.track, this.beatsPerBar), { countIn: false });
  }

  // Neue BPM-Version: gleiche Stelle im Song, anderes Tempo
  setTrack(track, buffer) {
    const old = this.track;
    const pos = this.position();
    const was = this.playing;
    this.stopSource();
    this.playing = false;
    this.stopTimer();
    this.track = track;
    this.buffer = buffer;
    this.pausedPos = old ? Math.max(0, Math.min(mapTime(pos, old, track, this.beatsPerBar), buffer.duration)) : 0;
    if (was) this.play({ countIn: false });
  }

  setLoop(loop) {
    this.loop = loop;
    if (this.playing) {
      const r = this.loopRange();
      this.restartFrom(r ? r[0] : this.position(), { countIn: false });
    }
  }

  setVolume(v) { this.vol = v; if (this.ctx) this.trackGain.gain.value = v; }
  setClick(v) { this.clickVol = Math.max(0.0001, v); if (this.ctx) this.clickGain.gain.value = this.clickVol; }

  // Taktraster neu setzen: aktuelle Stelle = Beginn von Takt 1
  markBarOne() {
    if (!this.track) return null;
    const pos = this.position();
    this.track.offset = Math.round(pos * 1000) / 1000;
    return this.track.offset;
  }

  stopSource() {
    if (this.src) {
      this.src.onended = null;
      try { this.src.stop(); } catch (e) { /* schon gestoppt */ }
      this.src.disconnect();
      this.src = null;
    }
  }

  click(time, accent, out = this.clickGain) {
    const ctx = this.ctx;
    if (time < ctx.currentTime) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.value = accent ? 1760 : 1180;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(accent ? 1 : 0.6, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(g);
    g.connect(out);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  startTimer() {
    this.stopTimer();
    this.guideDone.clear();
    this.timer = setInterval(() => { this.scheduleClicks(); this.scheduleGuide(); }, 25);
  }

  stopTimer() {
    if (this.guide) this.guide.stop();
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // Zeitfenster der nächsten Millisekunden, am Loop-Ende in zwei Teile geteilt: [von, bis, Uhrzeit von „von“]
  lookahead() {
    const now = this.ctx.currentTime;
    if (now < this.startCtx) return this.startCtx - now < LOOKAHEAD ? [[this.startPos, this.startPos + LOOKAHEAD - (this.startCtx - now), this.startCtx]] : [];
    const pos = this.position();
    const r = this.loopRange();
    if (r && pos + LOOKAHEAD > r[1]) return [[pos, r[1], now], [r[0], r[0] + (pos + LOOKAHEAD - r[1]), now + (r[1] - pos)]];
    return [[pos, pos + LOOKAHEAD, now]];
  }

  // Tab-Noten mitklingen lassen
  scheduleGuide() {
    const g = this.guide;
    if (!g || !g.level || !this.playing) return;
    g.connect(this.ctx, this.out);
    const now = this.ctx.currentTime;
    const bd = barDuration(this.track.bpm, this.beatsPerBar);
    for (const [a, b, base] of this.lookahead()) {
      for (const e of g.events) {
        const t = barToTime(e.at, this.track, this.beatsPerBar);
        if (t < a - 0.002 || t >= b) continue;
        const at = base + (t - a);
        const key = `${e.at}@${Math.round(at * 10)}`;
        if (this.guideDone.has(key) || this.guideDone.has(`${e.at}@${Math.round(at * 10) - 1}`) || this.guideDone.has(`${e.at}@${Math.round(at * 10) + 1}`)) continue;
        this.guideDone.set(key, at);
        g.strike(e, Math.max(now, at), e.len * bd);
      }
    }
    for (const [key, at] of this.guideDone) if (at < now - 1) this.guideDone.delete(key);
  }

  // quiet: so viele Takte am Anfang des Tracks sind leer. Dort zählt der Klick weiter, damit es nie ganz still ist
  scheduleClicks() {
    const quiet = (this.track && this.track.quiet) || 0;
    if (!(this.metronome || quiet) || !this.playing) return;
    const now = this.ctx.currentTime;
    if (now < this.startCtx) return;
    const windows = this.lookahead();
    for (const [a, b, base] of windows) {
      for (const beat of beatsInWindow(a, b, this.track, this.beatsPerBar)) {
        const empty = quiet && beat.time < barToTime(1 + quiet, this.track, this.beatsPerBar) - 0.01;
        if (!this.metronome && !empty) continue;
        const at = base + (beat.time - a);
        const key = Math.round(at * 100);
        if (this.scheduled.has(key)) continue;
        this.scheduled.set(key, at);
        this.click(at, beat.downbeat, this.metronome ? this.clickGain : this.countGain);
      }
    }
    for (const [key, at] of this.scheduled) if (at < now - 1) this.scheduled.delete(key);
  }

  currentBar() {
    if (!this.track) return 0;
    return timeToBar(this.position(), this.track, this.beatsPerBar);
  }
}

// Kleine WAV-Datei im Speicher: f(t) liefert die Werte, sec ist die Länge
export function wav(f, sec, sr = 22050) {
  const n = Math.round(sec * sr);
  const v = new DataView(new ArrayBuffer(44 + n * 2));
  const txt = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f(i / sr))) * 32767, true);
  return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }));
}
