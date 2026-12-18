// Mitspiel-Gitarre: lässt die gelesenen Tab-Noten leise zum Backing-Track mitklingen.
const OPEN = [64, 59, 55, 50, 45, 40]; // e B G D A E
const cache = new Map();

// Gezupfte Saite (Karplus-Strong); rate gleicht die ganzzahlige Schleifenlänge aus
function pluck(ctx, midi) {
  const key = `${midi}@${ctx.sampleRate}`;
  if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate;
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const n = Math.max(8, Math.round(sr / freq - 0.5));
  const len = Math.round(sr * 2.6);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(n);
  for (let i = 0; i < n; i++) ring[i] = Math.random() * 2 - 1;
  let y = 0;
  let peak = 0;
  for (let i = 0, p = 0; i < len; i++) {
    const a = ring[p];
    ring[p] = 0.498 * (a + ring[(p + 1) % n]);
    p = (p + 1) % n;
    y += 0.45 * (a - y);
    out[i] = y;
    peak = Math.max(peak, Math.abs(y));
  }
  for (let i = 0; i < len; i++) out[i] /= peak;
  const r = { buf, rate: (freq * (n + 0.5)) / sr };
  cache.set(key, r);
  return r;
}

export class Guide {
  // tab: Ergebnis von readTabs(); total: 32stel je Takt
  constructor(tab, total) {
    this.total = total;
    this.gain = null;
    this.level = 0;
    this.live = new Set();
    this.events = [];
    for (const b of tab.bars) for (const e of b.ev) {
      if (!e.n.length) continue;
      const one = { ...e, at: b.bar + e.t / total, len: e.d / total };
      const prev = this.events[this.events.length - 1];
      if (prev && e.n.every((n) => n.tie)) { // gehaltener Ton: Verlauf an die letzte Note hängen
        prev.chain = [...(prev.chain || [{ ...prev, from: 0, len: prev.len }]), { bend: e.bend, release: e.release, vib: e.vib, from: prev.len, len: one.len }];
        prev.len += one.len;
      } else this.events.push(one);
    }
  }

  connect(ctx, out) {
    this.ctx = ctx;
    if (!this.gain) {
      this.gain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;
      this.gain.connect(lp);
      lp.connect(out);
    }
    this.gain.gain.value = this.level;
  }

  setLevel(v) { this.level = v; if (this.gain) this.gain.gain.value = v; }

  // Eine Note bzw. einen Griff zum Zeitpunkt when anschlagen; dur in Sekunden
  strike(e, when, dur) {
    if (!this.ctx) return;
    const notes = e.stroke === 'u' ? e.n : [...e.n].reverse();
    const lvl = 0.5 / Math.sqrt(notes.length);
    notes.forEach((n, i) => {
      const dead = n.f === 'X';
      const midi = OPEN[n.s] + (dead ? 5 : Number(n.f));
      const src = this.ctx.createBufferSource();
      const p = pluck(this.ctx, midi);
      src.buffer = p.buf;
      const pitch = src.playbackRate;
      const at = (cents) => p.rate * 2 ** (cents / 1200);
      pitch.value = p.rate;
      const g = this.ctx.createGain();
      const t = when + i * 0.009;
      const hold = dead ? 0.03 : Math.max(0.12, e.stac ? dur * 0.6 : e.ring && !n.cut ? (dur * e.ring) / e.d : dur);
      g.gain.setValueAtTime(lvl * (e.leg ? 0.7 : 1), t);
      g.gain.setValueAtTime(lvl * (e.leg ? 0.7 : 1), t + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.09);
      const gr = e.grace && e.grace.find((q) => q.s === n.s);
      if (gr) { pitch.setValueAtTime(at((Number(gr.f) - Number(n.f)) * 100), t); pitch.setValueAtTime(at(0), t + 0.06); }
      for (const q of e.chain || [{ bend: e.bend, release: e.release, vib: e.vib, from: 0, len: 1 }]) {
        const t0 = t + (e.chain ? (q.from / e.len) * dur : 0);
        const d = e.chain ? (q.len / e.len) * dur : dur;
        if (q.bend) {
          const c = { voll: 200, '1½': 300, '½': 100, '¼': 50 }[q.bend] || 200;
          pitch.setValueAtTime(at(0), t0 + d * 0.12);
          pitch.linearRampToValueAtTime(at(c), t0 + d * 0.45);
          if (q.release) { pitch.setValueAtTime(at(c), t0 + d * 0.6); pitch.linearRampToValueAtTime(at(0), t0 + d * 0.9); }
        } else if (q.vib) {
          for (let u = 0.16, up = 1; u < d; u += 0.09, up = -up) pitch.linearRampToValueAtTime(at(up > 0 ? 28 : 0), t0 + u);
        }
      }
      src.connect(g);
      g.connect(this.gain);
      src.start(t);
      src.stop(t + hold + 0.12);
      this.live.add(src);
      src.onended = () => this.live.delete(src);
    });
  }

  stop() { for (const s of this.live) { try { s.stop(); } catch (e) { /* schon aus */ } } this.live.clear(); }
}
