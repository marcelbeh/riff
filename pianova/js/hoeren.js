// Tonerkennung übers Mikrofon. Reine Rechenfunktionen, ohne Browser testbar.
// Idee: Die App weiß, welche Töne sie erwartet, und prüft gezielt deren Obertöne.
P.hear = (() => {
  const N = 8192, F = 16384, win = new Float32Array(N), re = new Float32Array(F), im = new Float32Array(F), mag = new Float32Array(F / 2), rev = new Uint32Array(F), cs = new Float32Array(F / 2), sn = new Float32Array(F / 2);
  // Fenster mit spätem Gipfel: Neue Töne zählen früher, die App reagiert schneller
  for (let i = 0; i < N; i++) { const x = i / (N - 1), a = .64; win[i] = x < a ? .5 - .5 * Math.cos(Math.PI * x / a) : .5 + .5 * Math.cos(Math.PI * (x - a) / (1 - a)); }
  for (let i = 0, b = Math.log2(F); i < F; i++) { let r = 0; for (let k = 0; k < b; k++) r |= ((i >> k) & 1) << (b - 1 - k); rev[i] = r; }
  for (let i = 0; i < F / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / F); sn[i] = -Math.sin(2 * Math.PI * i / F); }
  const spectrum = (x) => {
    for (let i = 0; i < F; i++) { const j = rev[i]; re[i] = j < N ? x[j] * win[j] : 0; im[i] = 0; }
    for (let s = 2; s <= F; s <<= 1) { const h = s >> 1, st = F / s; for (let i = 0; i < F; i += s) for (let k = 0, t = 0; k < h; k++, t += st) { const a = i + k, b = a + h, xr = re[b] * cs[t] - im[b] * sn[t], xi = re[b] * sn[t] + im[b] * cs[t]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    for (let i = 0; i < F / 2; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]) * 4 / N;
    return mag;
  };
  // So nah (in Rasterschritten, rund 15 Hz) lassen sich zwei Teiltöne nicht trennen. In tiefen Griffen liegen die Grundtöne nur etwa 25 Hz auseinander
  const BREIT = 5;
  let sr = 48000, S = mag; // S = Spektrum, in dem gerade gesucht wird
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const at = (f) => { const b = f * F / sr, r = Math.max(1, b * .012), lo = Math.max(1, Math.round(b - r)), hi = Math.min(F / 2 - 1, Math.round(b + r)); let v = 0; for (let i = lo; i <= hi; i++) if (S[i] > v) v = S[i]; return v; };
  const energy = (m) => { const f = hz(m); return m < 57 ? at(f) * .5 + at(2 * f) + at(3 * f) * .8 + at(4 * f) * .5 : at(f) + at(2 * f) * .5 + at(3 * f) * .3; };
  // Ragt der stärkste Teilton aus seiner Umgebung heraus? Rauschen und Stimmen tun das nicht. Mitverlangte Töne (andere) zählen nicht zur Umgebung
  const klar = (m, andere = []) => {
    const f = hz(m); let k = 1, v = 0; for (let i = 1; i <= 3; i++) { const e = at(i * f); if (e > v) { v = e; k = i; } }
    const b = k * f * F / sr, w = Math.max(14, b * .05), lo = Math.max(1, Math.round(b - w)), hi = Math.min(F / 2 - 1, Math.round(b + w)); let s = 0, n = 0; for (let i = lo; i <= hi; i++) { const x = i * sr / F; if (Math.abs(i - b) > BREIT && andere.some((o) => { const q = Math.round(x / hz(o)); return q >= 1 && Math.abs(x - q * hz(o)) < BREIT * sr / F; })) continue; s += S[i]; n++; }
    return v > 2.6 * s / n;
  };
  // Wie gut erklärt Ton m das Spektrum? Mittel über sechs Teiltöne, abzüglich dessen, was dazwischen klingt. Die Wurzel macht einzelne schwache Teiltöne unwichtig
  const passt = (m) => { const f = hz(m); let v = 0; for (let k = 1; k <= 6; k++) v += Math.sqrt(at(k * f)) * (k < 4 ? 1 : .6); let z = 0; for (const k of [.5, 1.5, 2.5]) if (k * f > 60) z += Math.sqrt(at(k * f)); return v - .8 * z; };
  const nah = (x, y) => Math.abs(x / y - 1) < .022;
  // Teiltöne von m, die kein anderer verlangter Ton auch hat. Nur sie beweisen, dass m selbst klingt. Höhere Teiltöne sind dafür zu schwach
  const eigene = (m, andere) => [1, 2].filter((k) => !andere.some((o) => { const q = k * hz(m) / hz(o), n = Math.round(q); return n >= 1 && n <= 8 && nah(q, n); }));
  // Klingt Ton m? andere = Töne, die gleichzeitig verlangt sind. ref = stärkster Ton
  const present = (m, ref, andere) => {
    const f = hz(m), e = energy(m);
    if (e < ref * .16) return 0;
    if (e < 1.25 * Math.max(energy(m - 1), energy(m + 1)) && !andere.some((o) => Math.abs(o - m) === 1)) return 0;
    const a = [0, 1, 2, 3, 4, 5].map((k) => (k ? at(k * f) : 0));
    // Schwacher Grundton (Raum, Lautsprecher, Mikrofon): Der 3. und 5. Teilton beweisen, dass es nicht die Oktave darüber ist
    const duenn = m >= 57 && a[1] < .12 * a[2]; if (duenn && Math.max(a[3], a[5]) < G.duenn * a[2]) return 0;
    if (!klar(m, andere)) return 0;
    // Eine Oktave höher gespielt: Dann fehlen die ungeraden Teiltöne
    if (Math.max(a[1], a[3], a[5]) < .16 * Math.max(a[2], a[4])) return 0;
    // Tiefer gespielt (Oktave, Duodezime, Quinte): Dann klingen Teiltöne zwischen denen von m, die kein verlangter Ton erklärt
    const body = m < 57 || duenn ? Math.max(a[1], a[2]) : a[1], fremd = (x) => !andere.some((o) => { const n = Math.round(x / hz(o)); return n >= 1 && Math.abs(x - n * hz(o)) < Math.max(.022 * n * hz(o), BREIT * sr / F); });
    const stark = (x, g) => x > 60 && fremd(x) && at(x) > g * body;
    if (stark(.5 * f, G.okt) || stark(1.5 * f, G.okt) || stark(2.5 * f, G.okt)) return 0;
    if (stark(f * 2 / 3, G.quint) || stark(f * 4 / 3, G.quint)) return 0;
    if (andere.length) {
      const k = eigene(m, andere); // Oktaven haben keine eigenen Teiltöne: dann reicht, dass der Ton mitklingt
      if (k.length) { const best = Math.max(...k.map((i) => a[i])), all = Math.max(...andere.map((o) => Math.max(at(hz(o)), at(2 * hz(o)))), a[1], a[2]); if (best < G.akk * all) return 0; }
    }
    return e;
  };
  /* Gegenprobe: Welche Tasten erklären den neuen Klang? Er wird in alle Tasten von C2 bis G#6 gleichzeitig zerlegt, nicht nur in die erwarteten.
     Braucht es dafür eine Taste, die niemand verlangt hat, dann wurde daneben gegriffen oder eine Taste zu viel gedrückt.
     KLANG: Stärke der ersten 14 Teiltöne für jede vierte Taste ab C2, gemessen an den Aufnahmen „Salamander Grand Piano“ von Alexander Holm (CC BY). */
  const KLANG = '24 79 29 21 18 10 9 1 5 5 7 3 12 6|67 50 29 19 18 12 11 1 5 4 6 3 6 5|78 41 33 13 13 11 10 1 3 5 4 3 3 5|83 41 27 8 6 7 6 1 3 3 2 2 1 2|55 57 36 21 11 9 16 1 6 3 3 4 1 1|46 73 18 26 14 11 15 3 7 3 2 3 0 1|63 73 10 13 11 5 8 2 2 2 0 1 0 0|79 55 15 10 6 4 10 2 0 1 0 0 0 0|92 30 11 7 4 5 5 1 0 0 0 0 0 0|94 18 21 7 10 7 1 0 0 0 0 0 0 0|98 12 7 4 5 1 0 0 0 0 0 0 0 0|99 10 2 1 0 0 0 0 0 0 0 0 0 0|97 22 1 0 0 0 0 0 0 0 0 0 0 0|99 6 0 0 0 0 0 0 0 0 0 0 0 0|100 2 0 0 0 0 0 0 0 0 0 0 0 0'.split('|').map((z) => z.split(' ').map(Number));
  const VON = 36, BIS = 92, HOCH = .6, SCHRITT = 2, vorlagen = new Map();
  const teil = (m, k) => k * hz(m) * Math.sqrt(1 + 2e-4 * k * k); // Saiten sind steif: hohe Teiltöne liegen etwas über dem glatten Vielfachen
  // Kurz nach dem Anschlag füllt der Ton erst einen Teil des Fensters, seine Gipfel sind dann breiter. Deshalb eigene Vorlagen je Alter
  const vorlage = (alter) => {
    const n0 = Math.min(N, Math.max(2048, Math.round(alter * sr / 1024) * 1024)), key = sr + ':' + n0; if (vorlagen.has(key)) return vorlagen.get(key);
    const form = new Float32Array(61); for (let d = -30; d <= 30; d++) { let a = 0, b = 0; const w = 2 * Math.PI * d / F; for (let i = N - n0; i < N; i += 4) { a += win[i] * Math.cos(w * i); b += win[i] * Math.sin(w * i); } form[d + 30] = Math.sqrt(a * a + b * b); }
    const mitte = form[30], b0 = Math.round(70 * F / sr), nb = Math.floor((Math.round(2800 * F / sr) - b0) / SCHRITT) + 1, V = [];
    for (let m = VON; m <= BIS; m++) {
      const v = new Float32Array(nb), q = (m - VON) / 4, z = Math.min(KLANG.length - 2, q | 0);
      for (let k = 1; k <= 14; k++) { const c = teil(m, k) * F / sr, a = KLANG[z][k - 1] * (1 - q + z) + KLANG[z + 1][k - 1] * (q - z); for (let j = Math.max(0, Math.ceil((c - 28 - b0) / SCHRITT)); j < nb && b0 + j * SCHRITT <= c + 28; j++) { const y = b0 + j * SCHRITT - c + 30, y0 = Math.min(59, y | 0), l = a * (form[y0] * (1 - y + y0) + form[y0 + 1] * (y - y0)) / mitte; v[j] += l * l; } }
      let s = 0; for (let j = 0; j < nb; j++) { v[j] = Math.pow(v[j], HOCH / 2); s += v[j] * v[j]; } s = Math.sqrt(s) || 1; for (let j = 0; j < nb; j++) v[j] /= s; V.push(v);
    }
    const paar = V.map(() => new Float32Array(V.length)); for (let a = 0; a < V.length; a++) for (let b = a; b < V.length; b++) { let s = 0; for (let j = 0; j < nb; j++) s += V[a][j] * V[b][j]; paar[a][b] = paar[b][a] = s; }
    const r = { V, paar, b0, nb }; vorlagen.set(key, r); return r;
  };
  // Wie stark klingt jede Taste? Kleinste Abweichung ohne negative Stärken, Taste für Taste verbessert
  const zerlege = (alter) => {
    const { V, paar, b0, nb } = vorlage(alter), y = new Float32Array(nb), M = V.length, c = new Float32Array(M), h = new Float32Array(M); let max = 0;
    for (let j = 0; j < nb; j++) { const i = b0 + j * SCHRITT, x = Math.max(S[i - 1], S[i], S[i + 1]); y[j] = x; if (x > max) max = x; } if (!max) return h; for (let j = 0; j < nb; j++) y[j] = Math.pow(y[j] / max, HOCH);
    for (let a = 0; a < M; a++) { let s = 0; for (let j = 0; j < nb; j++) s += V[a][j] * y[j]; c[a] = h[a] = s; }
    for (let q = 0; q < 40; q++) for (let a = 0; a < M; a++) { let r = c[a] - .02; const g = paar[a]; for (let b = 0; b < M; b++) if (b !== a) r -= g[b] * h[b]; h[a] = r > 0 ? r : 0; }
    return h;
  };
  // Oktave, Duodezime und so weiter: Diese Töne stecken als Teiltöne in jedem Klavierton. Sie beweisen keine zweite Taste
  const steckt = (a, b) => [12, 19, 24, 28, 31, 34, 36].includes(Math.abs(a - b));
  const HS = 1.6;
  const REDE = 5; // so viele Messungen (je 45 ms) muss ein Ton stehen, während Pico spricht
  const G = { okt: .14, quint: .55, akk: .08, neu: .3, anstieg: 2.2, sprung: 1.7, duenn: .22, ruhig: .007, klarweg: .2, fremd: .3, fremdTief: .36, allein: .42, locker: 1.3, warte: .19, wenig: .1, ober: .02, rest: .6, schmier: .8, genug: .3, nachbar: .15, sicher: .8 };
  // Tonhöhe des Gipfels nahe f, genauer als das Raster
  const gipfel = (f) => { const b = f * F / sr, w = Math.max(3, b * .035), lo = Math.max(2, Math.round(b - w)), hi = Math.round(b + w); let p = lo; for (let i = lo; i <= hi; i++) if (S[i] > S[p]) p = i; const x = S[p - 1], y = S[p], z = S[p + 1], q = x - 2 * y + z; return (p + (q ? .5 * (x - z) / q : 0)) * sr / F; };
  // Steht der Ton still? Ein Klavierton tut das, eine Stimme gleitet
  const steht = (m) => { const f = hz(m), k = at(f) >= at(2 * f) ? 1 : 2; return Math.abs(gipfel(k * f) / (k * f) - 1) < G.ruhig; };
  const hell = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) { const d = x[i] - 2 * x[i - 2] + x[i - 4]; s += d * d; } return Math.sqrt(s / (b - a)); };
  const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
  /* Jeder Anschlag gibt höchstens eine Notengruppe frei. Gesucht wird nur in dem, was seit dem Anschlag dazugekommen ist:
     Vom Spektrum wird das von kurz davor abgezogen, ein noch klingender Ton zählt so nicht noch einmal. */
  class Listener {
    constructor() { this.reset(); }
    reset() { this.acc = new Map(); this.on = -1e9; this.start = -1e9; this.used = -1e9; this.steigt = false; this.lv = []; this.alt = []; this.vor = null; this.cand = 0; this.candN = 0; this.told = 0; this.floor = .0004; /* sehr leise: Am iPad kommt oft nur wenig Pegel an. Ob es ein Ton ist, entscheidet das Spektrum */ }
    // samples: letzte 8192 Werte, t in Sekunden, want: noch erwartete Töne, size: wie viele gleichzeitig verlangt sind. Liefert erkannte Töne.
    // rede: Pico spricht gerade. Dann zählt ein Ton erst, wenn er über mehrere Messungen ruhig steht, und Falsches wird nicht gemeldet
    feed(x, rate, t, want, listenAll, size = want.length, rede = false) {
      sr = rate; const out = [];
      const now = rms(x, N - 1024, N), letzter = this.lv.length ? this.lv[this.lv.length - 1][1] : 0; const h = hell(x, N - 1024, N); this.lv.push([t, now, h]); while (this.lv[0][0] < t - .16) this.lv.shift();
      const tief = Math.min(...this.lv.map((q) => q[1])), hoch = this.lv.map((q) => q[2]), hTief = Math.min(...hoch), hs = h > HS * this.lv[0][2] && h > this.floor * .02, steigt = now > this.floor && (now > this.lv[0][1] * 1.3 || hs) && this.lv.length > 1;
      spectrum(x); const voll = Float32Array.from(mag);
      // Nachzügler und Schwebungen in einem noch offenen Griff sind kein neuer Anschlag
      const offen = size > 1 && this.start > this.used && t - this.start > .05 && t - this.start < .3 && this.seit < this.start;
      if (steigt && !offen && (!this.steigt || (t - this.start > .12 && (now > 1.3 * letzter && now > 1.3 * tief || h > HS * hoch[hoch.length - 2] && h > HS * hTief)))) { this.start = t; this.vor = this.alt[Math.max(0, this.alt.length - 2)] || null; this.candN = 0; this.anschlaege = (this.anschlaege || 0) + 1; }
      if (steigt) this.on = t; this.steigt = steigt;
      this.alt.push(voll); voll.t = t; if (this.alt.length > 7) this.alt.shift();
      if (now < this.floor * .6) { this.candN = 0; this.cand = 0; return out; }
      const spitze = Math.max(...this.lv.map((q) => q[1])); if (steigt) this.sprung = Math.max(this.start === t ? 0 : this.sprung || 0, spitze / Math.max(tief, 1e-6), Math.max(...hoch) / Math.max(hTief, 1e-7));
      const frisch = t - this.start < .55 && this.start > this.used, diff = this.diff = this.diff || new Float32Array(F / 2);
      const gegen = (vor) => { if (vor) for (let i = 0; i < F / 2; i++) diff[i] = Math.max(0, voll[i] - vor[i]); else diff.set(voll); S = diff; let r = 0; for (let m = 36; m <= 96; m++) { const e = energy(m); if (e > r) r = e; } return r; };
      S = voll; let refVoll = 0; voll.e = new Float32Array(97); for (let m = 36; m <= 96; m++) { const e = voll.e[m] = energy(m); if (e > refVoll) refVoll = e; }
      if (size > 1) { if (!this.gruppe || this.gruppe.length !== size || !want.every((m) => this.gruppe.includes(m))) { this.gruppe = want.slice(); this.seit = t; this.anschlaege = 0; } } else this.gruppe = null;
      if (rede) return this.trotzRede(voll, refVoll, t, want, size); this.probe = this.redeFuer = null;
      for (const m of want) {
        const last = this.acc.get(m) ?? -1e9; if (t - last < .16 || last >= this.start && frisch) continue;
        const andere = size > 1 ? this.gruppe.filter((o) => o !== m) : [];
        S = voll; if (!klar(m, andere)) continue;
        const ganz = voll.e[m]; let ja = false;
        // Weg 1: neuer Anschlag, und der Ton ist seitdem dazugekommen
        if (frisch) { const r = gegen(this.vor), e = r > refVoll * .06 ? present(m, r, andere) : 0; ja = e > ganz * G.neu; }
        // Weg 2: Der Ton selbst steigt deutlich an, auch wenn ein anderer noch laut klingt
        if (!ja) { const nach = this.alt.filter((x) => x.e && x !== voll && x.t >= this.used + (t - last < 1.5 ? .15 : 0)); if (nach.length > 1) { const v = nach.reduce((p, x) => (x.e[m] < p.e[m] ? x : p)); S = voll; const tiefer = !andere.includes(m - 12) && at(hz(m - 12)) > .3 * at(hz(m)); if (!tiefer && ganz > G.anstieg * v.e[m]) { const r = gegen(v); ja = r > refVoll * .1 && present(m, r, andere) > ganz * .5; } } }
        // Weg 3: derselbe Ton noch einmal angeschlagen. Er klingt durchgehend, also darf kein anderer Ton dazugekommen sein
        if (!ja && frisch && t - this.start > .08 && t - last < 1.5 && this.sprung > G.sprung && this.vor && ganz > .7 * (this.vor.e ? this.vor.e[m] : 0)) {
          const r = gegen(this.vor); let fremd = 0; for (let o = 36; o <= 96; o++) if (o !== m && !andere.includes(o) && energy(o) > fremd && present(o, r, [])) fremd = energy(o);
          S = voll; ja = fremd < .35 * ganz && !!present(m, refVoll, andere);
        }
        // Weg 4: neuer Anschlag, und von allen Tasten in der Nähe erklärt genau diese am besten, was dazugekommen ist
        if (!ja && size === 1 && frisch && t - this.start > .08) {
          const r = gegen(this.vor), p = passt(m); let best = 0; for (let o = Math.max(36, m - 12); o <= Math.min(96, m + 12); o++) if (o !== m) best = Math.max(best, passt(o));
          if (r > refVoll * .04 && energy(m) > .25 * r && p > 1.15 * best) { ja = true; }
        }
        // Weg 5: Die Zerlegung zeigt genau die verlangten Tasten und sonst keine. Hilft bei tiefen Griffen, deren Teiltöne ineinanderlaufen
        if (!ja && size > 1 && frisch && t - this.start >= G.warte && !andere.some((o) => o < m && steckt(o, m)) && gegen(this.vor) > refVoll * .1 && this.zerlegt(this.gruppe, gegen, t, voll).h[m - VON] > G.genug * this.zer.max) ja = true;
        if (ja && !this.sauber(m, size > 1 ? this.gruppe : [m], gegen, t, voll)) ja = false;
        if (ja) { this.acc.set(m, t); out.push(m); }
      }
      // Griff: Alle anderen Töne kamen mit diesem Anschlag, nur einer ist unsicher. Dann reicht, dass er mitklingt und kein Nachbar stärker ist.
      // Bei zwei Tönen (Bass und Melodie) gilt das erst ab dem zweiten Anschlag
      const nochmal = this.gruppe && this.start > this.seit + .4;
      if (this.gruppe && (size > 2 || nochmal) && want.length - out.length === 1 && t - this.start > .13 && t - this.start < .6) {
        const m = want.find((x) => !out.includes(x)), andere = this.gruppe.filter((o) => o !== m);
        if (andere.every((o) => (this.acc.get(o) ?? -1e9) >= (nochmal ? this.seit : this.start))) {
          const nahe = (x) => andere.some((o) => { const n = Math.round(x / hz(o)); return n >= 1 && Math.abs(x - n * hz(o)) < Math.max(.022 * x, BREIT * sr / F); }), r = gegen(this.vor), e = energy(m), frei = [1, 2, 3, 4, 5].filter((k) => !nahe(k * hz(m))), eigen = Math.max(0, ...frei.map((k) => at(k * hz(m)))), rest = Math.max(...andere.map((o) => at(hz(o)) + at(2 * hz(o)))); let nb = 0; for (const d of [-2, -1, 1, 2]) if (!nahe(hz(m + d))) nb = Math.max(nb, energy(m + d));
          // Der Ton gehörte schon zum Griff davor: Er kommt kaum neu dazu. Dann reicht, dass er jetzt im ganzen Klang deutlich da ist
          if (t - (this.acc.get(m) ?? -1e9) < 4 && t - this.start >= G.warte) { S = voll; const h = zerlege(1); let hm = 0; for (const o of this.gruppe) hm = Math.max(hm, h[o - VON]); gegen(this.vor); if (h[m - VON] > G.genug * hm && h[m - VON] > Math.max(h[m - VON - 1], h[m - VON + 1]) && this.sauber(m, this.gruppe, gegen, t, voll, true)) { this.acc.set(m, t); out.push(m); } }
          if (!out.includes(m) && (!frei.length || eigen > .1 * rest) && e > .08 * r && e > .9 * nb && this.sauber(m, this.gruppe, gegen, t, voll)) { this.acc.set(m, t); out.push(m); }
        }
      }
      // Alle verlangten Töne da: Dieser Anschlag ist verbraucht
      if (want.length && out.length === want.length) this.used = t;
      // Einzelner klarer Ton, der nicht erwartet war, auch in der falschen Oktave
      if (listenAll && size === 1 && frisch && !out.length) {
        const ref = gegen(this.vor); let best = 0, be = 0; for (let m = 36; m <= 96; m++) { const e = present(m, ref, []); if (e > be) { be = e; best = m; } }
        if (best && be > ref * .6 && best === this.cand) this.candN++; else { this.cand = best; this.candN = 1; }
        const oberton = [...this.acc].some(([o, z]) => { const q = hz(best) / hz(o), n = Math.round(q); return t - z < 4 && n >= 2 && n <= 8 && nah(q, n); }); // gehört zu einem Ton, der noch klingt
        if (best && !oberton && this.candN === 4 && !want.includes(best) && this.told !== this.start && t - (this.acc.get(best) ?? -1e9) > .9 && !want.some((m) => energy(m) > .6 * be && (m - best) % 12)) { this.told = this.start; this.used = t; this.acc.set(best, t); out.push(best); }
      }
      // Griff mit einer falschen Taste: sagen, welche es war. Nur wenn es über drei Messungen eindeutig ist
      if (listenAll && this.gruppe && !out.length && frisch && t - this.start >= G.warte && this.told !== this.start) {
        const x = this.zerlegt(this.gruppe, gegen, t, voll);
        if (x.fremd > G.sicher && x.wer === this.cand) this.candN++; else { this.cand = x.fremd > G.sicher ? x.wer : 0; this.candN = 1; }
        if (this.cand && this.candN === 3) { this.told = this.start; out.push(this.cand); }
      }
      S = mag; return out;
    }
    // Gehört alles, was seit dem Anschlag klingt, zu den verlangten Tönen? Eindeutig: sofort. Im Zweifel hört die App bis G.warte weiter zu und entscheidet dann
    sauber(m, gruppe, gegen, t, voll, war = false) {
      const x = this.zerlegt(gruppe, gegen, t, voll), alt = t - this.start; const unter = gruppe.filter((o) => o < m && steckt(o, m)), nah = unter.some((o) => m - o < 24);
      // Steckt m als Teilton in einem tieferen Ton? Ab zwei Oktaven Abstand lässt sich trotzdem hören, ob die Taste gespielt wurde. Darunter klingt beides gleich
      if (!war && !nah && x.h[m - VON] < (unter.length ? (this.anschlaege > 2 ? 0 : G.ober) : G.wenig) * x.max) return false;
      const grenze = gruppe.length < 2 ? G.allein : (Math.min(...gruppe) < 57 ? G.fremdTief : G.fremd) * (this.anschlaege > 4 ? 2 : this.anschlaege > 2 ? G.locker : 1);
      // Klingt eine Nachbartaste stärker als m selbst, wurde sie gespielt. Das gilt auch, wenn sie als Teilton in einem anderen Ton stecken könnte
      if (!war) for (const d of [-2, -1, 1, 2]) { const v = x.h[m + d - VON] || 0, st = gruppe.some((o) => o !== m && steckt(o, m + d)); if (!gruppe.includes(m + d) && v > G.nachbar * x.max && v > (st ? 2 : 1) * x.h[m - VON] && !(st && this.anschlaege > 2)) return false; }
      return x.fremd < G.klarweg || (alt >= G.warte && x.fremd < grenze);
    }
    zerlegt(gruppe, gegen, t, voll) {
      const k = gruppe.join(), z = this.zer; if (z && z.voll === voll && z.k === k) return z;
      const vorher = S; gegen(this.vor); const h = zerlege(t - this.start + .02); S = vorher;
      const unten = Math.min(...gruppe) - 15, oben = Math.min(86, Math.max(...gruppe) + 15); /* weiter weg greift niemand aus Versehen, dort liegt nur Rauschen */ let max = 1e-6, fremd = 0, wer = 0; for (const m of gruppe) max = Math.max(max, h[m - VON] || 0);
      for (let m = VON; m <= BIS; m++) { const eben = this.acc.get(m) ?? -1e9, v = h[m - VON] * (eben < this.start && this.start - eben < 4 ? G.rest : 1) * (m < 52 && gruppe.some((o) => Math.abs(o - m) === 1) ? G.schmier : 1); /* klingt vom letzten Griff nach */ if (v > fremd && m > unten && m < oben && !gruppe.includes(m) && !gruppe.some((o) => steckt(o, m))) { fremd = v; wer = m; } }
      return this.zer = { voll, k, h, max, fremd: fremd / max, wer };
    }
    trotzRede(voll, ref, t, want, size) {
      // Nur ein Ton, der seit der Aufgabe lauter geworden ist: Ein noch klingender alter Ton zählt nicht
      const k = want.join(); if (this.redeFuer !== k) { this.redeFuer = k; this.tiefst = new Map(); this.probe = null; }
      S = voll; let da = 0;
      for (const m of want) {
        const e = voll.e[m], tief = Math.min(e, this.tiefst.get(m) ?? e); this.tiefst.set(m, tief);
        if (!da && size === 1 && e > G.anstieg * tief && t - (this.acc.get(m) ?? -1e9) > .5 && present(m, ref, []) && steht(m)) da = m;
      }
      S = mag; const p = this.probe; if (!da || !p || p.m !== da) { if (p && !da && ++p.l <= 2) return []; /* kurze Störung durch die Stimme */ this.probe = da ? { m: da, n: 1, l: 0 } : null; return []; }
      if (++p.n < REDE) return [];
      this.probe = null; this.redeFuer = null; this.acc.set(da, t); this.used = t; return [da];
    }
  }
  return { Listener, N, G };
})();
