// Tonhöhenerkennung fürs Stimmgerät und den Bending-Check (YIN-Verfahren).

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export function noteName(midi) {
  const m = Math.round(midi);
  return { name: NAMES[((m % 12) + 12) % 12], octave: Math.floor(m / 12) - 1 };
}

export function freqToMidi(f, a4 = 440) { return 69 + 12 * Math.log2(f / a4); }
export function midiToFreq(m, a4 = 440) { return a4 * 2 ** ((m - 69) / 12); }

// YIN: liefert {freq, clarity, rms} oder null bei Stille/Rauschen
export function yin(buf, sampleRate, scratch, { threshold = 0.15, minF = 65, maxF = 1400, minRms = 0.006 } = {}) {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < minRms) return null;
  const tauMin = Math.max(2, Math.floor(sampleRate / maxF));
  const tauMax = Math.min(Math.floor(sampleRate / minF), Math.floor(buf.length / 2));
  const W = buf.length - tauMax;
  const d = scratch && scratch.length > tauMax ? scratch : new Float32Array(tauMax + 1);
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const diff = buf[i] - buf[i + tau];
      sum += diff * diff;
    }
    running += sum;
    d[tau] = running > 0 ? (sum * tau) / running : 1;
  }
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (d[t] < threshold) {
      while (t + 1 <= tauMax && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) {
    let best = tauMin;
    for (let t = tauMin; t <= tauMax; t++) if (d[t] < d[best]) best = t;
    if (d[best] > 0.35) return null;
    tau = best;
  }
  let refined = tau;
  if (tau > 1 && tau < tauMax) {
    const a = d[tau - 1], b = d[tau], c = d[tau + 1];
    const den = a - 2 * b + c;
    if (den !== 0) refined = tau + (a - c) / (2 * den);
  }
  return { freq: sampleRate / refined, clarity: 1 - d[tau], rms };
}

// Mikrofon (oder ToneX per USB) abhören und je Bildschirmbild eine Tonhöhe liefern
// iOS: „playback“ erlaubt kein Mikrofon, „play-and-record“ klingt danach leise. Darum hin und zurück
const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* ältere Systeme */ } };

export class MicPitch {
  constructor(onFrame) {
    this.onFrame = onFrame;
    this.running = false;
  }

  static async inputs() {
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      return all.filter((d) => d.kind === 'audioinput');
    } catch (e) { return []; }
  }

  async start(deviceId) {
    this.stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Dieser Browser erlaubt keinen Mikrofonzugriff.');
    session('play-and-record');
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.an = this.ctx.createAnalyser();
    this.an.fftSize = 4096;
    src.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    this.scratch = new Float32Array(2048);
    this.running = true;
    const tick = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      this.an.getFloatTimeDomainData(this.buf);
      let e = 0; // Pegel der letzten ~10 ms, für Anschläge
      for (let i = this.buf.length - 512; i < this.buf.length; i++) e += this.buf[i] * this.buf[i];
      this.level = Math.sqrt(e / 512);
      this.onFrame(yin(this.buf, this.ctx.sampleRate, this.scratch), performance.now());
    };
    tick();
    const track = this.stream.getAudioTracks()[0];
    return track ? track.label : '';
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      session('playback');
      window.dispatchEvent(new Event('mic-aus'));
    }
    if (this.ctx) this.ctx.close().catch(() => {});
    this.stream = null;
    this.ctx = null;
  }
}

// Wertet Bendings aus: Startton erkennen, Verlauf mitschreiben, erreichte Höhe bewerten
export class BendTracker {
  constructor({ onResult } = {}) {
    this.onResult = onResult;
    this.steps = 2; // Halbtonschritte: 1 = ½ Ton, 2 = Ganzton, 3 = 1½ Töne
    this.reset();
    this.trace = []; // {t, cents} absolute Cent (MIDI × 100)
  }

  reset() {
    this.state = 'idle';
    this.ref = null;
    this.recent = [];
    this.points = [];
    this.lastSeen = 0;
  }

  get target() { return this.ref == null ? null : this.ref + this.steps * 100; }

  push(cents, t) {
    if (cents != null) this.trace.push({ t, cents });
    while (this.trace.length && t - this.trace[0].t > 5000) this.trace.shift();

    if (cents == null) {
      if (this.state === 'note' && t - this.lastSeen > 280) this.finish();
      return;
    }
    this.lastSeen = t;
    if (this.state === 'idle') {
      this.recent.push(cents);
      if (this.recent.length > 8) this.recent.shift();
      if (this.recent.length >= 6) {
        const avg = this.recent.reduce((a, b) => a + b, 0) / this.recent.length;
        const spread = Math.max(...this.recent) - Math.min(...this.recent);
        if (spread < 30) {
          this.ref = Math.round(avg / 100) * 100;
          this.state = 'note';
          this.points = [];
          this.startT = t;
        }
      }
      return;
    }
    const rel = cents - this.ref;
    if (rel < -70 || rel > this.steps * 100 + 180) { this.finish(); this.push(cents, t); return; }
    this.points.push({ t, rel });
  }

  finish() {
    const pts = this.points;
    const ref = this.ref;
    this.reset();
    if (!pts.length) return;
    const target = this.steps * 100;
    // höchster Wert, der ~100 ms gehalten wurde (gleitender Median)
    let best = -Infinity;
    let heldMs = 0;
    for (let i = 0; i + 5 < pts.length; i++) {
      const win = pts.slice(i, i + 6).map((p) => p.rel).sort((a, b) => a - b);
      const med = (win[2] + win[3]) / 2;
      if (med > best) best = med;
    }
    if (!(best > 45)) return; // kein Bending, nur ein Ton
    for (let i = 1; i < pts.length; i++) {
      if (Math.abs(pts[i].rel - best) < 25) heldMs += pts[i].t - pts[i - 1].t;
    }
    const dev = Math.round(best - target);
    if (this.onResult) this.onResult({ ref, steps: this.steps, reached: Math.round(best), dev, heldMs: Math.round(heldMs) });
  }
}
