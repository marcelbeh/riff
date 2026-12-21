// Tonerkennung übers Mikrofon. Reine Rechenfunktionen, ohne Browser testbar.
// Idee: Die App weiß, welche Töne sie erwartet, und prüft gezielt deren Obertöne.
P.hear = (() => {
  const N = 8192, F = 16384, win = new Float32Array(N), re = new Float32Array(F), im = new Float32Array(F), mag = new Float32Array(F / 2), rev = new Uint32Array(F), cs = new Float32Array(F / 2), sn = new Float32Array(F / 2);
  for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1));
  for (let i = 0, b = Math.log2(F); i < F; i++) { let r = 0; for (let k = 0; k < b; k++) r |= ((i >> k) & 1) << (b - 1 - k); rev[i] = r; }
  for (let i = 0; i < F / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / F); sn[i] = -Math.sin(2 * Math.PI * i / F); }
  const spectrum = (x) => {
    for (let i = 0; i < F; i++) { const j = rev[i]; re[i] = j < N ? x[j] * win[j] : 0; im[i] = 0; }
    for (let s = 2; s <= F; s <<= 1) { const h = s >> 1, st = F / s; for (let i = 0; i < F; i += s) for (let k = 0, t = 0; k < h; k++, t += st) { const a = i + k, b = a + h, xr = re[b] * cs[t] - im[b] * sn[t], xi = re[b] * sn[t] + im[b] * cs[t]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    for (let i = 0; i < F / 2; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]) * 4 / N;
    return mag;
  };
  let sr = 48000;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const at = (f) => { const b = f * F / sr, r = Math.max(1, b * .012), lo = Math.max(1, Math.round(b - r)), hi = Math.min(F / 2 - 1, Math.round(b + r)); let v = 0; for (let i = lo; i <= hi; i++) if (mag[i] > v) v = mag[i]; return v; };
  const energy = (m) => { const f = hz(m); return m < 57 ? at(f) * .5 + at(2 * f) + at(3 * f) * .8 + at(4 * f) * .5 : at(f) + at(2 * f) * .5 + at(3 * f) * .3; };
  // Klingt Ton m? alone = es wird nur dieser eine Ton erwartet, dann auch falsche Oktave ausschließen
  const present = (m, ref, alone) => {
    const f = hz(m), e = energy(m);
    if (e < ref * .16) return 0;
    if (e < 1.25 * Math.max(energy(m - 1), energy(m + 1))) return 0;
    const a1 = at(f), a2 = at(2 * f);
    if (m >= 57 && a1 < .12 * a2) return 0;
    if (alone) {
      const body = m < 57 ? Math.max(a1, a2) : a1;
      if (Math.max(at(1.5 * f), m >= 48 ? at(.5 * f) : 0, at(2.5 * f)) > .55 * body) return 0;
      if (Math.max(at(f * 2 / 3), at(f * 4 / 3)) > .55 * body) return 0;
    }
    return e;
  };
  const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
  class Listener {
    constructor() { this.reset(); }
    reset() { this.hist = new Map(); this.acc = new Map(); this.on = -1e9; this.lv = []; this.cand = 0; this.candN = 0; this.told = 0; this.floor = .004; }
    // samples: letzte 8192 Werte, t in Sekunden, want: noch erwartete Töne, size: wie viele gleichzeitig verlangt sind. Liefert erkannte Töne.
    feed(x, rate, t, want, listenAll, size = want.length) {
      sr = rate; const out = [];
      const now = rms(x, N - 1024, N); this.lv.push([t, now]); while (this.lv[0][0] < t - .16) this.lv.shift();
      const before = this.lv[0][1];
      if (now > this.floor && now > before * 1.3 && this.lv.length > 1) this.on = t;
      if (now < this.floor * .6) { this.hist.clear(); this.candN = 0; return out; }
      spectrum(x);
      let ref = 0; for (let m = 36; m <= 96; m++) { const e = energy(m); if (e > ref) ref = e; }
      const alone = size === 1;
      for (const m of want) {
        const e = present(m, ref, alone), last = this.acc.get(m) ?? -1e9;
        const h = this.hist.get(m) || []; h.push([t, e]); while (h.length && (h[0][0] < t - .45 || h[0][0] < last + .1)) h.shift(); this.hist.set(m, h);
        if (!e || t - last < .16) continue;
        const min = Math.min(...h.map((q) => q[1]));
        if ((this.on > last + .1 && t - this.on < .5) || (h.length > 2 && e > 1.9 * Math.max(min, ref * .02))) { this.acc.set(m, t); out.push(m); }
      }
      // Einzelner klarer Ton, der nicht erwartet war
      if (listenAll && alone) {
        let best = 0, be = 0; for (let m = 36; m <= 96; m++) { const e = present(m, ref, true); if (e > be) { be = e; best = m; } }
        if (best && be > ref * .6 && best === this.cand) this.candN++; else { this.cand = best; this.candN = 1; }
        const last = this.acc.get(best) ?? -1e9;
        if (best && this.candN === 4 && !want.some((m) => (m - best) % 12 === 0) && ![...this.acc].some(([m, a]) => t - a < .9 && (m - best) % 12 === 0) && this.on > last + .1 && t - this.on < .6 && this.told !== this.on) { this.told = this.on; this.acc.set(best, t); out.push(best); }
      }
      return out;
    }
  }
  return { Listener, N };
})();
