// Mitspiel-Gitarre: lässt die gelesenen Tab-Noten leise zum Backing-Track mitklingen.
// Klang: echte Aufnahmen einer Fender (FreePats „FSBS Electric Guitar Clean #1“, CC0) in assets/klang.
// Lassen sie sich nicht laden, springt die berechnete Saite (pluck) ein.
const OPEN = [64, 59, 55, 50, 45, 40]; // e B G D A E
const cache = new Map();
const BEND = { voll: 200, '1½': 300, '½': 100, '¼': 50 };
const TOENE = [[41, -3.6], [45, 2], [48, -0.8], [52, 2], [55, -7.7], [59, -1.6], [64, -0.7], [67, -0.5], [71, -0.5], [74, 2.7], [80, -0.7], [85, -1.1]]; // MIDI-Ton der Aufnahme, Verstimmung in Cent

// Gezupfte Saite (Karplus-Strong); rate gleicht die ganzzahlige Schleifenlänge aus
function pluck(ctx, midi) {
  const key = `${midi}@${ctx.sampleRate}`;
  if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate;
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const n = Math.max(8, Math.round(sr / freq + 0.5));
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
  const r = { buf, rate: (freq * (n - 0.5)) / sr };
  cache.set(key, r);
  return r;
}

const LAUT = 1.35; // gleicht die Aufnahmen an die Lautstärke der berechneten Saite an
let geladen = null; // alle Aufnahmen oder null
let laedt = null;
export function ladeKlang() {
  if (laedt) return laedt;
  laedt = (async () => {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new Off(1, 1, 44100);
    geladen = await Promise.all(TOENE.map(async ([midi, cents]) => {
      const r = await fetch(`./assets/klang/gitarre-${midi}.flac`);
      if (!r.ok) throw new Error(`Klang ${midi}: ${r.status}`);
      const data = await r.arrayBuffer();
      return { midi, cents, buf: await new Promise((ja, nein) => { const p = ctx.decodeAudioData(data, ja, nein); if (p && p.catch) p.catch(nein); }) };
    }));
    return true;
  })().catch((e) => { console.warn('Gitarrenklang', e); laedt = null; return false; }); // beim nächsten Song neu versuchen
  return laedt;
}

// Kleiner Raum: kurzer, dunkler werdender Nachhall, immer gleich gerechnet
function raum(ctx) {
  const n = Math.round(ctx.sampleRate * 1.3);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  let z = 7;
  const zufall = () => { z = (z * 16807) % 2147483647; return z / 1073741823.5 - 1; };
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let y = 0;
    for (let i = Math.round(0.012 * ctx.sampleRate); i < n; i++) { const k = i / n; y += (0.5 - 0.38 * k) * (zufall() - y); d[i] = y * Math.exp(-5.5 * k); }
  }
  return b;
}

export class Guide {
  // tab: Ergebnis von readTabs(); total: 32stel je Takt
  constructor(tab, total) {
    this.total = total;
    this.gain = null;
    this.level = 0;
    this.live = new Set();
    this.events = [];
    ladeKlang();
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
      this.gain = ctx.createGain(); // Regler GITARRE, dahinter läuft alles zusammen
      this.gain.connect(out);
      this.pluckIn = ctx.createBiquadFilter();
      this.pluckIn.type = 'lowpass';
      this.pluckIn.frequency.value = 3200;
      this.pluckIn.connect(this.gain);
      this.klangIn = ctx.createGain(); // Aufnahmen: direkt und mit etwas Raum
      this.klangIn.gain.value = LAUT;
      const hall = ctx.createConvolver();
      const anteil = ctx.createGain();
      hall.buffer = raum(ctx);
      anteil.gain.value = 0.2;
      this.klangIn.connect(this.gain);
      this.klangIn.connect(hall);
      hall.connect(anteil);
      anteil.connect(this.gain);
    }
    this.gain.gain.value = this.level;
  }

  setLevel(v) { this.level = v; if (this.gain) this.gain.gain.value = v; }

  // Eine Note bzw. einen Griff zum Zeitpunkt when anschlagen; dur in Sekunden
  strike(e, when, dur) {
    if (!this.ctx) return;
    const echt = geladen;
    const notes = e.stroke === 'u' ? e.n : [...e.n].reverse();
    // Taktschwerpunkte etwas kräftiger, dazu kleine, immer gleiche Unterschiede von Ton zu Ton
    const pos = e.at ? (e.at % 1) * this.total + 1e-6 : 0;
    const kraft = echt ? (pos % (this.total / 2) < 1e-3 ? 1 : pos % (this.total / 4) < 1e-3 ? 0.93 : 0.84) * (1 + 0.05 * Math.sin((e.at || 0) * 97.3)) : 1;
    const lvl = (0.5 / Math.sqrt(notes.length)) * kraft * (e.leg ? (echt ? 0.8 : 0.7) : 1);
    notes.forEach((n, i) => {
      const dead = n.f === 'X';
      const midi = OPEN[n.s] + (dead ? 5 : Number(n.f));
      const src = this.ctx.createBufferSource();
      const p = echt ? echt.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a)) : pluck(this.ctx, midi);
      const rate = echt ? 2 ** ((midi - p.midi) / 12 - p.cents / 1200) : p.rate;
      src.buffer = p.buf;
      const pitch = src.playbackRate;
      const at = (cents) => rate * 2 ** (cents / 1200);
      pitch.value = rate;
      const g = this.ctx.createGain();
      const t = when + i * 0.009;
      const hold = dead ? 0.03 : Math.max(0.12, e.stac ? dur * 0.6 : e.ring && !n.cut ? (dur * e.ring) / e.d : dur);
      if (echt && e.leg) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(lvl, t + 0.018); } // gebunden: ohne Plektrum
      else g.gain.setValueAtTime(lvl, t);
      g.gain.setValueAtTime(lvl, t + hold);
      if (echt) g.gain.setTargetAtTime(0, t + hold, dead ? 0.012 : 0.055); // ausklingen statt abschneiden
      else g.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.09);
      const gr = e.grace && e.grace.find((q) => q.s === n.s);
      if (gr) { pitch.setValueAtTime(at((Number(gr.f) - Number(n.f)) * 100), t); pitch.setValueAtTime(at(0), t + 0.06); }
      for (const q of e.chain || [{ bend: e.bend, release: e.release, vib: e.vib, from: 0, len: 1 }]) {
        const t0 = t + (e.chain ? (q.from / e.len) * dur : 0);
        const d = e.chain ? (q.len / e.len) * dur : dur;
        if (q.bend) {
          const c = BEND[q.bend] || 200;
          pitch.setValueAtTime(at(0), t0 + d * 0.12);
          pitch.linearRampToValueAtTime(at(c), t0 + d * 0.45);
          if (q.release) { pitch.setValueAtTime(at(c), t0 + d * 0.6); pitch.linearRampToValueAtTime(at(0), t0 + d * 0.9); }
        } else if (q.vib) {
          for (let u = 0.16, up = 1; u < d; u += 0.09, up = -up) pitch.linearRampToValueAtTime(at(up > 0 ? 28 : 0), t0 + u);
        }
      }
      src.connect(g);
      if (echt) {
        const hell = this.ctx.createBiquadFilter(); // leiser angeschlagen klingt dunkler
        hell.type = 'lowpass';
        hell.Q.value = 0.4;
        hell.frequency.value = e.leg ? 2400 : 3200 + 12600 * (kraft - 0.75);
        g.connect(hell);
        hell.connect(this.klangIn);
      } else g.connect(this.pluckIn);
      src.start(t, echt && e.leg ? 0.035 : 0);
      src.stop(t + hold + (echt ? 0.4 : 0.12));
      this.live.add(src);
      src.onended = () => this.live.delete(src);
    });
  }

  stop() { for (const s of this.live) { try { s.stop(); } catch (e) { /* schon aus */ } } this.live.clear(); }
}
