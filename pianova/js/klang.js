// Klang: einfacher Klavierton aus Obertönen, Klick, Vorspielen
P.audio = (() => {
  let c, out;
  const ctx = () => {
    if (!c) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      c = new C(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
      out = c.createGain(); out.gain.value = .66; out.connect(comp); comp.connect(c.destination);
    }
    if (c.state !== 'running') c.resume().catch(() => {});
    return c;
  };
  const tone = (m, d = 1.2, v = .8) => {
    try {
      if (!ctx()) return;
      const t = c.currentTime + .004, f = 440 * Math.pow(2, (m - 69) / 12), len = Math.max(.25, d) + .25, body = P.clamp(3.4 - (m - 36) * .035, 1.1, 3.4);
      const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9 + 900), t); lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 2.4), t + body);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .34, t + .005); g.gain.exponentialRampToValueAtTime(v * .15, t + .22); g.gain.setTargetAtTime(.0001, t + .22, body / 1.6); g.gain.setTargetAtTime(.0001, t + len - .2, .07);
      lp.connect(g); g.connect(out);
      [[1, 1, 0], [1, .35, 3], [2, .42, 0], [3, .2, 1], [4, .12, 0], [5, .06, 2], [6, .04, 0]].forEach(([k, a, det]) => { if (f * k > 12000) return; const o = c.createOscillator(), a2 = c.createGain(); o.frequency.value = f * k * (1 + k * k * .00012); o.detune.value = det; a2.gain.value = a * .5; o.connect(a2); a2.connect(lp); o.start(t); o.stop(t + len + .4); });
    } catch (e) { /* ohne Ton weiter */ }
  };
  const click = (strong) => { try { if (!ctx()) return; const t = c.currentTime + .002, o = c.createOscillator(), g = c.createGain(); o.frequency.value = strong ? 2900 : 2100; g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.0005, t + .05); o.connect(g); g.connect(out); o.start(t); o.stop(t + .06); } catch (e) { /* egal */ } };
  const raum = () => (ctx() ? { c, out } : null);
  return { ctx, tone, click, raum };
})();
