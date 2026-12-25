// PLAY 01: Hände, die Noten mit Fingersatz spielen. Alle Maße in Metern, Zeiten in Schlägen.
// Aufbau: plane() macht aus Noten einen Bewegungsplan, Hand.pose() löst daraus die Gelenke.
// Gerechnet wird immer wie für eine rechte Hand. Die linke ist gespiegelt (s = -1).
import * as T from '../../vendor/three/three-haende.min.js';
import MODELL from './haende-modell.js';

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const weich = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); };
const V = (x, y, z) => new T.Vector3(x, y, z), glocke = (t, m, b) => Math.exp(-(((t - m) / b) ** 2));

/* ---------- Tastatur ---------- */
export const B = .0235, WEISS = [0, 2, 4, 5, 7, 9, 11], istW = (m) => WEISS.includes(m % 12), TIEF = .009, SCHWARZ = .011;
const wNr = (m) => Math.floor(m / 12) * 7 + WEISS.indexOf(m % 12);
export const X = (m) => (istW(m) ? (wNr(m) - wNr(60)) * B : (wNr(m - 1) - wNr(60) + .5) * B);

/* ---------- Gelenke ---------- */
// Modell: Finger zeigen nach -y, Handrücken +x, kleiner Finger +z. In der Szene: Finger -z, Handrücken +y, kleiner Finger +x.
const NEUTRAL = [[0, .1, .1, .25, 0], [.05, .42, .62], [0, .45, .68], [-.02, .42, .66], [-.06, .36, .55]];
const GRENZE = [[[-.3, .3], [-.35, .62], [.05, .4], [.05, .35], [-.12, .12]], ...Array(4).fill([[-.42, .42], [-.35, 1.3], [.12, 1.6]])];
const SPIEL = [[.45, .5, .5, .5, .4], ...Array(4).fill([.3, .5, .5])];
const AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1), q1 = new T.Quaternion();
let ruhe, KETTE;
// Lage aller Gelenke eines Fingers im Handraum; raus: [{p,d}]
function lage(f, p, raus) {
  const K = KETTE[f]; let D = new T.Quaternion(), P = (f ? ruhe[K[0]].p : ruhe[K[0]].p).clone();
  for (let i = 0; i < K.length; i++) {
    const r = ruhe[K[i]]; if (i) P = ruhe[K[i]].p.clone().sub(ruhe[K[i - 1]].p).applyQuaternion(D).add(P);
    const R = new T.Quaternion();
    if (f === 0) { if (i === 0) R.setFromAxisAngle(AY, p[0]).multiply(q1.setFromAxisAngle(AX, -p[1])).multiply(q1.setFromAxisAngle(AZ, p[4])); else if (i < 3) R.setFromAxisAngle(AX, -p[i + 1]); }
    else if (i === 1) R.setFromAxisAngle(AY, p[0]).multiply(q1.setFromAxisAngle(AX, -p[1])); else if (i === 2) R.setFromAxisAngle(AX, -p[2]); else if (i === 3) R.setFromAxisAngle(AX, -p[2] * .6);
    D = D.multiply(r.q.clone().multiply(R).multiply(r.qi));
    if (raus) raus.push({ i: K[i], p: P.clone(), d: D.clone() });
  }
  return P;
}
// Winkel so wählen, dass die Fingerspitze das Ziel trifft und der Finger dabei möglichst natürlich bleibt
// fest: 0 = schwebt (darf ungenau sein), 1 = liegt auf der Taste
export function loese(f, ziel, fest) {
  const n0 = NEUTRAL[f], n = n0.length, s = SPIEL[f], G = GRENZE[f], g = 1 / (.0008 * (f ? 5 : 9) ** (1 - fest)), reg = .3;
  const kosten = (p, a) => g * g * a.distanceToSquared(ziel) + p.reduce((k, x, i) => k + reg * ((x - n0[i]) / s[i]) ** 2, 0);
  let p = n0.slice(), a = lage(f, p), c = kosten(p, a), mu = 30;
  for (let it = 0; it < 24; it++) {
    const e = [ziel.x - a.x, ziel.y - a.y, ziel.z - a.z], J = [], A = [], y = [];
    for (let j = 0; j < n; j++) { const h = p.slice(); h[j] += .002; const q = lage(f, h); J.push([(q.x - a.x) / .002, (q.y - a.y) / .002, (q.z - a.z) / .002]); }
    for (let i = 0; i < n; i++) { A.push([]); for (let j = 0; j < n; j++) A[i][j] = g * g * (J[i][0] * J[j][0] + J[i][1] * J[j][1] + J[i][2] * J[j][2]) + (i === j ? reg / s[i] ** 2 + mu : 0); y[i] = g * g * (J[i][0] * e[0] + J[i][1] * e[1] + J[i][2] * e[2]) + reg * (n0[i] - p[i]) / s[i] ** 2; }
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const q = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= q * A[i][j]; y[k] -= q * y[i]; }
    for (let i = n - 1; i >= 0; i--) { for (let j = i + 1; j < n; j++) y[i] -= A[i][j] * y[j]; y[i] /= A[i][i]; }
    // Schritt nur übernehmen, wenn er näher ans Ziel führt
    const p2 = p.map((x, i) => clamp(x + y[i], G[i][0], G[i][1])), a2 = lage(f, p2), c2 = kosten(p2, a2);
    if (c2 < c) { const fertig = c - c2 < 1e-4; p = p2; a = a2; c = c2; mu = Math.max(.5, mu / 4); if (fertig) break; } else mu *= 6;
  }
  return p;
}

/* ---------- Plan: von den Noten zur Bewegung ---------- */
const HAND = { y: .034, neig: -.10 }, TIEFE = [-.017, -.041, -.047, -.043, -.029], DICK = [.0085, .0098, .0116, .0112, .0094], Z_SCHWARZ = -.063;
const basisQ = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
const ab = (f) => (f - 2) * B;                                   // Finger 0 bis 4, gemessen vom Mittelfinger
const NACH = [0, -.019, 0, -.011, -.011];                        // wie weit die Finger beim Umgreifen zurückbleiben
const kanal = (v) => ({ v, k: [] }), wert = (c, t) => { let v = c.v; for (const [a, b, z] of c.k) { if (t <= a) continue; v = mix(v, z, weich(t, a, b)); } return v; };
function lageHand(anker, gier, zs, y, neig, roll) {
  const q = new T.Quaternion().setFromEuler(new T.Euler(neig, gier, roll, 'YXZ'));
  const p = V(anker, y, TIEFE[2] - zs).sub(V(.012, 0, -.075).applyAxisAngle(AY, gier));
  return { p, q: q.multiply(basisQ) };
}
// Beste Handhaltung für das Umgreifen: Finger p hält noch, der Daumen erreicht schon seine Taste
const griffe = new Map();
function griff(p, uP, topP, zP, uD, topD, zD, zs) {
  const key = [p, uP - uD, topP, topD, zs].map((x) => Math.round(x * 1e4)).join(); let r = griffe.get(key);
  if (!r) {
    let best = 1e9;
    for (let da = -.020; da < .0121; da += .004) for (let gier = .15; gier < .52; gier += .06) {
      const H = lageHand(uD + da, gier, zs, HAND.y - .005 + .5 * Math.max(topP, topD), HAND.neig, -.05), qi = H.q.clone().invert(); let c = .00002 * gier * gier;
      [[0, uD, topD, zD], [p, uP, topP, zP]].forEach(([f, u, top, z]) => { const ziel = V(u, DICK[f] + top - TIEF * (.15 + z) / .15, z).sub(H.p).applyQuaternion(qi); c += lage(f, loese(f, ziel, 1)).distanceToSquared(ziel); });
      if (c < best) { best = c; r = { da, gier }; }
    }
    griffe.set(key, r);
  }
  return { anker: uD + r.da, gier: r.gier };
}
// Beste Handhaltung für Akkorde: Anker, Drehung und Höhe so, dass alle Finger ihre Tasten erreichen
function akkord(n, anker, zs, hoch) {
  const key = 'a' + [anker - n[0].u, zs, ...n.flatMap((q) => [q.f, q.u - n[0].u, q.top])].map((x) => Math.round(x * 1e4)).join(); let r = griffe.get(key);
  if (!r) {
    let best = 1e9;
    for (let da = -.02; da < .021; da += .005) for (const gier of [-.24, -.12, 0, .12, .24]) for (const tief of [0, .006, .012]) for (const vor of [0, .012]) {
      const H = lageHand(anker + da, gier, zs + vor, HAND.y + hoch - tief, HAND.neig, 0), qi = H.q.clone().invert(); let c = .00002 * gier * gier + .003 * da * da + .004 * tief * tief + .003 * vor * vor;
      for (const q of n) { const z = V(q.u, DICK[q.f] + q.top - TIEF * (.15 + q.z) / .15, q.z).sub(H.p).applyQuaternion(qi); c += lage(q.f, loese(q.f, z, 1)).distanceToSquared(z); if (c > best) break; }
      if (c < best) { best = c; r = { da, gier, tief, vor }; }
    }
    griffe.set(key, r);
  }
  return r;
}
export function plane(noten, s) {
  const N = noten.map((n) => ({ m: n.m, b: n.b, d: n.d, f: n.f - 1, u: s * X(n.m), top: istW(n.m) ? 0 : SCHWARZ })).sort((a, b) => a.b - b.b || a.u - b.u), G = [];
  N.forEach((n) => { const g = G[G.length - 1]; if (g && Math.abs(g.b - n.b) < .02) g.n.push(n); else G.push({ b: n.b, n: [n] }); });
  G.forEach((g, i) => { g.dt = i < G.length - 1 ? G[i + 1].b - g.b : 2; g.vor = i ? g.b - G[i - 1].b : 2; g.k = clamp(g.vor, .2, 1); g.n.forEach((n) => { n.k = g.k; n.e = n.b + n.d; }); });
  // Umgreifen erkennen
  const art = G.map((g, i) => { const v = G[i - 1]; if (!v || g.n.length > 1 || v.n.length > 1) return ''; const p = v.n[0], q = g.n[0], du = q.u - p.u; if (du > 0 && du < 5 * B && q.f === 0 && p.f > 0) return 'unter'; if (du < 0 && du > -5 * B && p.f === 0 && q.f > 0) return 'ueber'; return ''; });
  // Lagen: solange die Hand mit einer Stellung auskommt, bleibt sie liegen
  const L = []; let akt = null;
  G.forEach((g, i) => {
    const A = g.n.map((n) => n.u - ab(n.f)), m = A.reduce((x, y) => x + y, 0) / A.length, tol = (g.n.length > 1 ? .4 : .62) * B;
    const anders = akt && g.n.length > 1 && G.slice(akt.von, i).some((h) => h.n.some((q) => g.n.some((n) => n.f === q.f && n.m !== q.m)));
    if (akt && !art[i] && !anders && Math.max(akt.lo, m - tol) <= Math.min(akt.hi, m + tol)) { akt.lo = Math.max(akt.lo, m - tol); akt.hi = Math.min(akt.hi, m + tol); akt.sum += m; akt.bis = i; } else L.push(akt = { von: i, bis: i, lo: m - tol, hi: m + tol, sum: m, art: art[i] });
  });
  L.forEach((l) => {
    l.anker = clamp(l.sum / (l.bis - l.von + 1), l.lo, l.hi); l.n = G.slice(l.von, l.bis + 1).flatMap((g) => g.n);
    l.zs = Math.max(0, ...l.n.filter((n) => n.top).map((n) => (TIEFE[n.f] - Z_SCHWARZ) * .8)); l.hoch = l.n.some((n) => n.top) ? .006 : 0;
    l.n.forEach((n) => { n.z = n.top ? Z_SCHWARZ : Math.max(-.047, TIEFE[n.f] - l.zs * .4); });
    l.ziel = [0, 1, 2, 3, 4].map((f) => { const e = l.n.find((n) => n.f === f); return e ? { u: e.u, z: e.z } : { u: l.anker + ab(f), z: Math.max(-.047, TIEFE[f] - l.zs * .4) }; });
    // unbenutzte Finger liegen zwischen ihren Nachbarn
    for (let f = 1; f < 5; f++) l.ziel[f].u = Math.max(l.ziel[f].u, l.ziel[f - 1].u + (f === 1 ? .012 : .017));
  });
  L.forEach((l) => {
    l.gier = l.tief = 0; if (!G.slice(l.von, l.bis + 1).some((g) => g.n.length > 1) && !l.n.some((q) => Math.abs(q.u - l.anker - ab(q.f)) > .5 * B)) return;
    const n = l.n.filter((q, i) => l.n.findIndex((w) => w.f === q.f && w.m === q.m) === i), w = akkord(n, l.anker, l.zs, l.hoch); l.anker += w.da; l.gier = w.gier; l.tief = w.tief; l.zs += w.vor;
  });
  const l0 = L[0], c = { anker: kanal(l0.anker), gier: kanal(l0.gier), zs: kanal(l0.zs), hoch: kanal(l0.hoch), tief: kanal(l0.tief), u: l0.ziel.map((z) => kanal(z.u)), z: l0.ziel.map((z) => kanal(z.z)) }, bogen = [], durch = [], texte = [];
  const setze = (k, a, b, v) => k.k.push([a, b, v]);
  const zurLage = (l, a, b, bz) => { setze(c.anker, a, b, l.anker); setze(c.gier, a, b, l.gier); setze(c.zs, a, b, l.zs); setze(c.hoch, a, b, l.hoch); setze(c.tief, a, b, l.tief); l.ziel.forEach((z, f) => { const v = (b - a) * [0, .13, 0, .04, .09][f]; setze(c.u[f], a + v, b, z.u); setze(c.z[f], a + v, b, z.z); if (f) bogen.push([f, a + v, b, bz, 0]); }); };
  for (let i = 1; i < L.length; i++) {
    const l = L[i], v = L[i - 1], g = G[l.von], h = G[l.von - 1], b0 = h.b, b1 = g.b, dt = b1 - b0, k = Math.min(1, dt), k2 = Math.min(1, g.dt);
    if (l.art) {
      const unter = l.art === 'unter', D = unter ? g.n[0] : h.n[0], F = unter ? h.n[0] : g.n[0], zs = Math.max(l.zs, v.zs) * .8, X1 = griff(F.f, F.u, F.top, F.z, D.u, D.top, D.z, zs);
      const a = unter ? Math.max(b0 - .4 * h.k, b1 - 1.4) : Math.max(b0 + .1 * k, b1 - 1.1), e = b1 - (unter ? .05 : .1) * k;
      setze(c.anker, a, e, X1.anker); setze(c.gier, a, e, X1.gier); setze(c.zs, a, e, zs); setze(c.tief, a, e, .005);
      for (let f = 1; f < 5; f++) if (f !== F.f) { setze(c.u[f], a, e, X1.anker + ab(f) + NACH[f] * X1.gier / .39 - (f < F.f ? .004 : 0)); setze(c.z[f], a, e, TIEFE[f] - zs * .4); }
      if (unter) { const w = N.filter((n) => n.f === 0 && n.b < b1 - .01).pop(), z1 = b1 - .14 * k; let z0 = Math.max(w ? Math.min(w.e, w.b + 9) + .06 : -9, b1 - 1.85); const nd = w && N.find((n) => n.b > w.b + .01); if (nd) z0 = Math.max(b1 - 1.85, Math.min(z0, nd.b + .12)); z0 = Math.min(z0, z1 - .35 * k); setze(c.u[0], z0, z1, D.u); setze(c.z[0], z0, z1, D.z); bogen.push([0, z0, z1, .004, -.013]); durch.push([Math.max(z0 + .1, b1 - 1.3), b1 + .5 * k2]); }
      else { setze(c.u[F.f], b1 - .62 * k, b1 - .12 * k, F.u); setze(c.z[F.f], b1 - .62 * k, b1 - .12 * k, F.z); bogen.push([F.f, b1 - .62 * k, b1 - .1 * k, .011, 0]); durch.push([b0, b1 + .6 * k2]); }
      h.n[0].e = Math.max(h.n[0].e, b1) === h.n[0].e || Math.abs(h.n[0].e - b1) < .06 ? b1 + .06 * Math.min(k, k2) : h.n[0].e;
      texte.push([Math.max(unter ? a : b0 + .15 * k, b0 - .1), b1 + .7 * k2, unter ? 1 : 2, F.f, D.m, F.m]);
      // Bei E F E F bleibt die Hand über dem Daumen stehen, statt hin und her zu springen
      const n = L[i + 1]; if (n && n.art && n.art !== l.art && l.von === l.bis && G[n.von].n[0].m === h.n[0].m) { l.anker = X1.anker; l.steht = true; continue; }
      zurLage(l, b1 + .02 * k2, b1 + .75 * k2, .012); bogen.push([0, b1 + .1 * k2, b1 + .8 * k2, .002, unter ? 0 : -.01]);
    } else {
      const weit = Math.abs(l.anker - v.anker), frei = Math.min(Math.max(...h.n.map((n) => n.e)), b1 - mix(.24, .42, clamp(weit / .1, 0, 1)) * k), a = Math.max(frei - .03, b1 - 1.2), e = b1 - .1 * k;
      N.forEach((n) => { if (n.b < b1 - .01 && n.e > frei) n.e = Math.max(n.b + .1, frei); });
      zurLage(l, a, e, clamp(.004 + weit * .1, .004, .016)); bogen.push([0, a, e, clamp(.003 + weit * .08, .003, .012), 0]);
      if (weit > 1.5 * B) texte.push([a, b1 + .3, 3]);
    }
  }
  // Ende jeder Note: gebunden zum nächsten Ton, vor einer Wiederholung rechtzeitig los
  N.forEach((n, i) => { const w = N.slice(i + 1).find((q) => q.b > n.b + .01 && (q.f === n.f || q.m === n.m)), g = G.find((q) => q.b > n.b + .01); if (g && Math.abs(n.e - g.b) < .03) n.e = g.b + .06 * g.k; if (w) n.e = Math.min(n.e, w.b - .2 * w.k); n.e = Math.max(n.e, n.b + .08); });
  return { N, G, L, c, bogen, durch, texte, s };
}
export const druck = (n, t) => weich(t, n.b - .1 * n.k, n.b) * (1 - weich(t, n.e, n.e + .14 * n.k));
const oben = (z) => SCHWARZ * weich(-z, .046, .054);

function haltung(P, t) {
  let y = 0, roll = 0; const c = P.c;
  for (const g of P.G) { if (Math.abs(g.b - t) > 1.6) continue; const k = g.k, f = g.n.reduce((a, n) => a + n.f, 0) / g.n.length; y += k * (.0022 * glocke(t, g.b - .3 * k, .16 * k) - .0026 * glocke(t, g.b + .06, .2 * k)); roll += (2 - f) * .022 * k * glocke(t, g.b + .15 * k, .38 * k); }
  const gier = wert(c.gier, t); roll = clamp(roll, -.05, .05) - .05 * gier / .39; y += .0006 * Math.sin(t * 2.1);
  return { ...lageHand(wert(c.anker, t), gier, wert(c.zs, t), HAND.y + y + wert(c.hoch, t) - wert(c.tief, t), HAND.neig - y * 6, roll), gier };
}
function ziel(P, f, t) {
  const c = P.c, hu = wert(c.u[f], t); let hz = wert(c.z[f], t), hoch = f ? .0065 + .0007 * Math.sin(t * 1.7 + f * 1.9) : .006, nb = 0, dr = 0, fest = 0;
  for (const [g, a, b, by, bz] of P.bogen) if (g === f && t > a && t < b) { const w = Math.sin(Math.PI * weich(t, a, b)); hoch += by * w; hz += bz * w; }
  let u = hu, z = hz, top = oben(hz), an = 0;
  for (const n of P.N) {
    if (n.b - 1 > t) break; if (n.e + 1 < t) continue; const k = n.k;
    if (n.f !== f) { if (f && Math.abs(n.f - f) === 1 && n.f) nb = Math.max(nb, druck(n, t)); continue; }
    const auf = weich(t, n.b - .24 * k, n.b - .1 * k), los = weich(t, n.e + .02, n.e + .3 * k);
    u = mix(mix(u, n.u, auf), hu, los); z = mix(mix(z, n.z, auf), hz, los); top = mix(mix(top, n.top, auf), oben(hz), los); an = mix(mix(an, 1, auf), 0, los);
    dr = Math.max(dr, druck(n, t)); fest = Math.max(fest, weich(t, n.b - .7 * k, n.b) * (1 - weich(t, n.e, n.e + .6 * k))); hoch += .0045 * k * glocke(t, n.b - .3 * k, .13 * k);
  }
  hoch -= .0022 * nb; z += .002 * dr;
  const r = V(u, DICK[f] + top + hoch * (1 - an) - dr * TIEF * (.15 + z) / .15, z); r.fest = fest; return r;
}
const winkel = (P, H, qi, f, t) => { const z = ziel(P, f, t); return loese(f, z.sub(H.p).applyQuaternion(qi), z.fest); };
// Winkel liegen auf einem festen Raster und werden weich gemittelt, damit kein Finger zuckt
const RASTER = .03, BREIT = .085;
export function pose(P, t) {
  const H = haltung(P, t), M = P.raster || (P.raster = new Map()), w = NEUTRAL.map((n) => n.map(() => 0)); let sum = 0;
  for (let i = Math.ceil((t - BREIT) / RASTER); i * RASTER < t + BREIT; i++) {
    let r = M.get(i); if (!r) { const q = i * RASTER, h = haltung(P, q), qi = h.q.clone().invert(); M.set(i, r = [0, 1, 2, 3, 4].map((f) => winkel(P, h, qi, f, q))); }
    const g = 1 - Math.abs(i * RASTER - t) / BREIT; sum += g; r.forEach((x, f) => x.forEach((y, j) => { w[f][j] += g * y; }));
  }
  return { p: H.p, q: H.q, g: H.gier, w: w.map((x) => x.map((y) => y / sum)) };
}
export const misch = (a, b, k) => { const p = a.p.clone().lerp(b.p, k); p.y += .03 * Math.sin(Math.PI * k); return { p, g: mix(a.g, b.g, k), q: a.q.clone().slerp(b.q, k), w: a.w.map((r, i) => r.map((v, j) => mix(v, b.w[i][j], k))) }; };

/* ---------- Eine sichtbare Hand ---------- */
export class Hand {
  constructor(s, farbe, spiel) { this.s = s; this.farbe = farbe; this.spiel = spiel; this.wurzel = new T.Group(); this.wurzel.scale.x = s; }
  laden() {
    const roh = Uint8Array.from(atob(MODELL), (c) => c.charCodeAt(0)).buffer;
    return new Promise((ok, nein) => new T.GLTFLoader().parse(roh, '', (gl) => { this.baue(gl); ok(this); }, nein));
  }
  baue(gl) {
    const hand = this.hand = new T.Group(), glut = this.glut = { value: [0, 0, 0, 0, 0] }, uC = { value: new T.Color(this.spiel) }; hand.add(gl.scene); this.wurzel.add(hand); let m; gl.scene.traverse((o) => { if (o.isSkinnedMesh) m = o; });
    const N = this.knochen = m.skeleton.bones, nach = (x) => N.findIndex((b) => b.name === x);
    if (!ruhe) { ruhe = N.map((b) => ({ p: b.position.clone(), q: b.quaternion.clone().normalize(), qi: b.quaternion.clone().normalize().invert() }));
      KETTE = [['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'], ...['index', 'middle', 'ring', 'pinky'].map((n) => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((k) => `${n}-finger-${k}`))].map((k) => k.map(nach)); }
  // Leuchten je Finger als Eckpunkt-Merkmal
  const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, fi = new Float32Array(n), fw = new Float32Array(n), dw = new Float32Array(n);
  for (let v = 0; v < n; v++) { const s = [0, 0, 0, 0, 0]; for (let c = 0; c < 4; c++) { const j = si.getComponent(v, c), w = sw.getComponent(v, c); KETTE.forEach((K, f) => { const a = K.indexOf(j); if (a >= (f ? 2 : 1)) s[f] += w * (a === (f ? 2 : 1) ? .55 : 1); if (!f && a >= 1) dw[v] += w; }); } const f = s.indexOf(Math.max(...s)); fi[v] = f; fw[v] = s[f]; }
  g.setAttribute('aF', new T.BufferAttribute(fi, 1)); g.setAttribute('aD', new T.BufferAttribute(dw, 1)); g.setAttribute('aW', new T.BufferAttribute(fw, 1));
  // Nagel: Lage jedes Punkts zur Fingerkuppe, der Rand entsteht im Shader
  const an = new Float32Array(n * 3).fill(-9), pos = g.attributes.position, KN = [[6.6, 7.2, -.5], [4.7, 5.6, -3], [4.8, 5.8, -4], [4.5, 5.5, -3.2], [3.9, 4.8, -2]];
  for (let v = 0; v < n; v++) { let w = 0; const K = KETTE[fi[v]], e = K.length; for (let c = 0; c < 4; c++) if (K.indexOf(si.getComponent(v, c)) >= e - 2) w += sw.getComponent(v, c); if (w < .25) continue; const b = ruhe[K[e - 1]], q = V(pos.getX(v), pos.getY(v), pos.getZ(v)).sub(b.p).applyQuaternion(b.qi).multiplyScalar(1000), k = KN[fi[v]]; an.set([q.x / k[0], q.y / 5.5, (q.z - k[2]) / k[1]], v * 3); }
  g.setAttribute('aN', new T.BufferAttribute(an, 3));
  const ix = g.index.array, A = [], D = []; for (let i = 0; i < ix.length; i += 3) (Math.max(dw[ix[i]], dw[ix[i + 1]], dw[ix[i + 2]]) > .02 ? D : A).push(ix[i], ix[i + 1], ix[i + 2]);
  const stoff = (o, daumen) => { const s = new T.MeshPhysicalMaterial({ color: this.farbe, roughness: .55, sheen: .5, sheenColor: 0xfff0ff, sheenRoughness: .5, ...o }); s.onBeforeCompile = (h) => { h.uniforms.uG = glut; h.uniforms.uC = uC; h.vertexShader = 'attribute float aF;attribute float aW;attribute float aD;uniform float uG[5];varying float vG;varying float vD;attribute vec3 aN;varying vec3 vN;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=aD;vN=aN;int gi=int(aF+.5);vG=aW*(gi==0?uG[0]:gi==1?uG[1]:gi==2?uG[2]:gi==3?uG[3]:uG[4]);'); h.fragmentShader = 'uniform vec3 uC;varying float vG;varying float vD;varying vec3 vN;\n' + h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat rn=pow(abs(vN.x),2.6)+pow(abs(vN.z),2.6);float nagel=(1.-smoothstep(.86,1.,rn))*smoothstep(.1,.3,vN.y);float falz=(1.-smoothstep(1.,1.45,rn))*smoothstep(.1,.3,vN.y)*(1.-nagel);\ndiffuseColor.rgb=mix(diffuseColor.rgb,uC,vG);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.5,.42,.5),nagel*.75)*(1.-.28*falz);diffuseColor.a=mix(diffuseColor.a,1.,max(vG,' + (daumen ? 'smoothstep(.15,.95,vD)' : '0.') + '));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,nagel);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uC*.55*vG;'); }; s.customProgramCacheKey = () => (daumen ? 'd' : 'h'); return s; };
  const teil = (idx, mat, ro, sch) => { const geo = g.clone(); geo.setIndex(idx); const s = new T.SkinnedMesh(geo, mat); s.bind(m.skeleton, m.bindMatrix); s.frustumCulled = false; s.renderOrder = ro; s.castShadow = sch; m.parent.add(s); return s; };
  const dau = stoff({ transparent: true }, true); teil(D, dau, 0, true);
  const tief = new T.MeshBasicMaterial({ colorWrite: false }); teil(A, tief, 1, true);
  const haut = stoff({ transparent: true }); haut.depthFunc = T.LessEqualDepth; teil(A, haut, 2, false); this.mats = [haut, dau]; tief.transparent = true;
  // Ärmel verdeckt das offene Handgelenk
    const pr = [[.0, .0], [.031, .0], [.0335, .003], [.0335, .012], [.0315, .016], [.034, .06], [.040, .2]].map((a) => new T.Vector2(a[0], a[1])), ar = new T.Mesh(new T.LatheGeometry(pr, 48), new T.MeshStandardMaterial({ color: 0x24222b, roughness: .85, side: T.DoubleSide }));
    ar.scale.set(.78, 1, 1.02); ar.castShadow = true; const arm = this.arm = new T.Group(); arm.position.set(.036, .058, .006); arm.add(ar); hand.add(arm); m.visible = false;
  }
  // Pose übernehmen; gibt die Fingerkuppen in der Szene zurück
  setze(P, glut, durch) {
    const { hand } = this; hand.position.copy(P.p); hand.quaternion.copy(P.q); this.arm.rotation.x = -.4 * P.g; const sp = [];
    P.w.forEach((w, f) => { const r = []; lage(f, w, r); r.forEach((o) => { this.knochen[o.i].position.copy(o.p); this.knochen[o.i].quaternion.copy(o.d).multiply(ruhe[o.i].q); }); sp.push(r[r.length - 1].p); });
    this.wurzel.updateMatrixWorld(true); this.mats.forEach((m) => { m.opacity = mix(1, .44, durch); }); glut.forEach((g, i) => { this.glut.value[i] = g; });
    return sp.map((p) => hand.localToWorld(p.clone()));
  }
}
export const durchsicht = (P, t) => { let d = 0; for (const [a, b] of P.durch) d = Math.max(d, weich(t, a, a + .4) * (1 - weich(t, b - .4, b))); return d; };
// Prüfwerte: Abstand jeder spielenden Kuppe zu ihrer Taste in Millimetern
export function pruefe(P) {
  let r = []; for (const g of P.G) { const t = g.b + .04, H = haltung(P, t), qi = H.q.clone().invert(); for (const n of g.n) { const z = ziel(P, n.f, t), soll = z.clone().setX(n.u), h = V(soll.x, soll.y, soll.z).sub(H.p).applyQuaternion(qi), p = lage(n.f, loese(n.f, h, 1)); r.push([+(p.distanceTo(h) * 1000).toFixed(1), n.m, n.f + 1, n.b, +(Math.abs(z.x - n.u) * 1000).toFixed(1), +druck(n, t).toFixed(2)]); } }
  return r.sort((a, b) => b[0] - a[0]);
}
