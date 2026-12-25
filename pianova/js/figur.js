// Lektion „Gut sitzen, locker spielen“ (haltung.js): Eine Person am Keyboard mit X-Ständer. Maße in Metern. Vorn (zum Keyboard hin) ist -z, die Tastenvorderkante liegt bei z = 0.
// Die Figur ist eine Gliederpuppe aus Holz mit den Maßen eines 1,80 m großen Menschen, figur(p) stellt ihre Gelenke aus wenigen Zahlen: Tastenhöhe, Abstand, Rücken, Kopf, Schultern, Handgelenk.
import * as T from '../../vendor/three/three-haende.min.js';
import { Hand, X, B, istW, loese, mix } from './haende.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);
const BG = Object.getPrototypeOf(T.LatheGeometry), AX = V(1, 0, 0), AY = V(0, 1, 0);
const stoff = (color, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
export const FARBE = { haut: 0xc08a55, pulli: 0x8a78b8, hose: 0x4a4856, schuh: 0xe9e2d8, haar: 0x35241d, metall: 0x9b97a6, gummi: 0x1c1b21, sitz: 0xa8683f, gehaeuse: 0x232129 };

/* ---------- Grundformen ---------- */
const rohr = (r, mat) => { const m = new T.Mesh(new T.LatheGeometry([[0, -.5], [r, -.5], [r, .5], [0, .5]].map((a) => new T.Vector2(...a)), 32), mat); m.castShadow = m.receiveShadow = true; m.von = (a, b) => { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(AY, d.divideScalar(l)); return m; }; return m; };
// Quader mit abgerundeten Längskanten, Länge in x
const balken = (l, h, t, r, mat) => { const p = [], q = [[h / 2 - r, t / 2 - r, 0], [-h / 2 + r, t / 2 - r, 1], [-h / 2 + r, -t / 2 + r, 2], [h / 2 - r, -t / 2 + r, 3]]; q.forEach(([y, z, k]) => { for (let i = 0; i <= 10; i++) { const w = (k + i / 10) * Math.PI / 2; p.push([y + Math.cos(w) * r, z + Math.cos(Math.PI / 2 - w) * r * (1)]); } });
  const n = p.length, v = [], ix = []; for (const x of [-l / 2, l / 2]) p.forEach(([y, z]) => v.push(x, y, z)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(i, j, n + i, j, n + j, n + i); } for (let i = 1; i < n - 1; i++) ix.push(0, i + 1, i, n, n + i, n + i + 1);
  let g = new BG(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); const M = mat.clone(); M.side = T.DoubleSide; const m = new T.Mesh(g, M); m.castShadow = m.receiveShadow = true; return m; };

/* ---------- X-Ständer: zwei gekreuzte Rohrpaare, höher heißt schmaler ---------- */
class XStaender {
  constructor(sz, lang, tief, z, x, r) {
    Object.assign(this, { lang, tief, z, x, r }); const M = stoff(FARBE.metall, .35, .5), G = stoff(FARBE.gummi, .9); this.g = new T.Group(); sz.add(this.g); const neu = (q, m) => { const o = rohr(q, m); this.g.add(o); return o; };
    this.kreuz = [0, 1, 2, 3].map(() => neu(r, M)); this.quer = [0, 1, 2, 3].map(() => neu(r, M)); this.enden = Array.from({ length: 8 }, () => neu(r * 1.35, G)); this.knauf = neu(r * 2.6, G); this.bolzen = neu(r * 1.2, stoff(0xd8895a, .4, .3));
  }
  setze(h) {
    const { lang, tief, z, x, r } = this, u = r * 1.3, o = h - r, w = Math.sqrt(Math.max(.01, lang ** 2 - (o - u) ** 2)) / 2; this.w = w; let k = 0;
    [[1, .011], [-1, -.011]].forEach(([s, dz]) => [-1, 1].forEach((v) => this.kreuz[k++].von(V(x - s * w, u, z + v * r * 3.2 + dz), V(x + s * w, o, z + v * r * 3.2 + dz))));
    k = 0; let e = 0; [[-w, u], [w, u], [-w, o], [w, o]].forEach(([dx, y]) => { const a = V(x + dx, y, z - tief / 2), b = V(x + dx, y, z + tief / 2); this.quer[k++].von(a, b); this.enden[e++].von(a, V(a.x, a.y, a.z + .035)); this.enden[e++].von(V(b.x, b.y, b.z - .035), b); });
    this.knauf.von(V(x, (u + o) / 2, z - r * 5.5), V(x, (u + o) / 2, z + r * 5.5)); this.bolzen.von(V(x, (u + o) / 2, z + r * 5.4), V(x, (u + o) / 2, z + r * 7));
  }
}

/* ---------- Gliederpuppe ---------- */
// Lage der Gelenke im Stehen, gemessen an einem 1,80 m großen Menschen: [übergeordnetes Gelenk, x, y, z]
const RUHE = {
  'Pelvis': ['', -0.0, 0.895, -0.0],
  'Spine': ['Pelvis', 0.0, 1.015, 0.002],
  'Spine1': ['Spine', 0.0, 1.168, 0.009],
  'Spine2': ['Spine1', 0.0, 1.321, 0.02],
  'Neck': ['Spine2', 0.0, 1.521, 0.012],
  'Head': ['Neck', 0.0, 1.587, -0.008],
  'L Clavicle': ['Spine2', -0.073, 1.459, 0.024],
  'L UpperArm': ['L Clavicle', -0.21, 1.428, 0.025],
  'L Forearm': ['L UpperArm', -0.416, 1.23, 0.019],
  'L Hand': ['L Forearm', -0.588, 1.046, -0.081],
  'L Thigh': ['Pelvis', -0.088, 0.895, 0.0],
  'L Calf': ['L Thigh', -0.109, 0.497, -0.016],
  'L Foot': ['L Calf', -0.117, 0.102, 0.015],
  'L Toe0': ['L Foot', -0.151, 0.002, -0.119],
  'R Clavicle': ['Spine2', 0.073, 1.459, 0.024],
  'R UpperArm': ['R Clavicle', 0.21, 1.428, 0.025],
  'R Forearm': ['R UpperArm', 0.416, 1.23, 0.019],
  'R Hand': ['R Forearm', 0.588, 1.046, -0.081],
  'R Thigh': ['Pelvis', 0.088, 0.895, -0.0],
  'R Calf': ['R Thigh', 0.109, 0.497, -0.016],
  'R Foot': ['R Calf', 0.117, 0.102, 0.015],
  'R Toe0': ['R Foot', 0.151, 0.002, -0.119]
};
// Holz: Maserung läuft längs, einmal gezeichnet
function maserung(hell, dunkel, saat) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; x.fillStyle = hell; x.fillRect(0, 0, 512, 512); let r = saat; const z = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) { const px = z() * 512, w = .6 + z() * z() * 7, a = 3 + z() * 9, f = 1 + Math.floor(z() * 2), ph = z() * 6.28; x.strokeStyle = dunkel; x.globalAlpha = .05 + z() * .13; x.lineWidth = w; for (const o of [-512, 0, 512]) { x.beginPath(); for (let y = 0; y <= 512; y += 16) x.lineTo(px + o + Math.sin(y / 512 * 6.2832 * f + ph) * a, y); x.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = 1000; t.anisotropy = 8; return t;
}
// Gedrechseltes Teil. S: Ringe aus [Mittelpunkt, halbe Breite, halbe Tiefe], quer: Richtung der Breite, dreh: Drehung des Querschnitts am Ende
const RUND = 40, FEIN = 8;
function form(S, quer, mat, dreh = 0, boden = null, rund = .6) {
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), R = [], L = S.length;
  for (let i = 0; i < L - 1; i++) for (let k = 0; k < FEIN + (i === L - 2 ? 1 : 0); k++) { const q = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(L - 1, i + 2)]], t = k / FEIN, w = (g) => cr(g(q[0]), g(q[1]), g(q[2]), g(q[3]), t); R.push([V(w((s) => s[0].x), w((s) => s[0].y), w((s) => s[0].z)), w((s) => s[1]), w((s) => s[2])]); }
  // Enden rund schließen
  const kappe = (E, r) => { const o = [], h = Math.min(E[1], E[2]) * rund; for (let i = 1; i <= 7; i++) { const w = i / 7 * Math.PI / 2, c = Math.max(.002, Math.cos(w)); o.push([E[0].clone().addScaledVector(r, Math.sin(w) * h), E[1] * c, E[2] * c]); } return o; }, n0 = R.length;
  const A = [...kappe(R[0], R[0][0].clone().sub(R[1][0]).normalize()).reverse(), ...R, ...kappe(R[n0 - 1], R[n0 - 1][0].clone().sub(R[n0 - 2][0]).normalize())], n = A.length, p = [], uv = [], ix = []; let lg = 0;
  for (let i = 0; i < n; i++) {
    const t = A[Math.min(i + 1, n - 1)][0].clone().sub(A[Math.max(i - 1, 0)][0]).normalize(), s = quer.clone().addScaledVector(t, -quer.dot(t)).normalize().applyAxisAngle(t, dreh * Math.min(1, Math.max(0, i / (n - 1)))), v = t.clone().cross(s); if (i) lg += A[i][0].distanceTo(A[i - 1][0]);
    for (let j = 0; j <= RUND; j++) { const w = j / RUND * 2 * Math.PI, q = A[i][0].clone().addScaledVector(s, Math.cos(w) * A[i][1]).addScaledVector(v, Math.sin(w) * A[i][2]); if (boden !== null) q.y = Math.max(boden, q.y); p.push(q.x, q.y, q.z); uv.push(j / RUND, lg * 3); if (i < n - 1 && j < RUND) { const a = i * (RUND + 1) + j, c = a + RUND + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } }
  }
  const g = new BG(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals();
  // Naht: Normalen am ersten und letzten Punkt jedes Rings angleichen
  const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * (RUND + 1), b = a + RUND, m = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, m.x, m.y, m.z); N.setXYZ(b, m.x, m.y, m.z); }
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
class Puppe {
  constructor() {
    const holz = new T.MeshPhysicalMaterial({ map: maserung('#cf9c68', '#7d4a22', 7), roughness: .5, clearcoat: .25, clearcoatRoughness: .45 }), nuss = new T.MeshPhysicalMaterial({ map: maserung('#8f5a35', '#4a2a17', 91), roughness: .42, clearcoat: .35, clearcoatRoughness: .35 });
    this.g = new T.Group(); this.b = {}; const p0 = {}, b = this.b;
    for (const [n, [e, x, y, z]] of Object.entries(RUHE)) { const k = new T.Group(); p0[n] = V(x, y, z); k.position.copy(p0[n]); if (e) { k.position.sub(p0[e]); b[e].k.add(k); } else this.g.add(k); b[n] = { k, p0: p0[n], q0: new T.Quaternion() }; }
    const an = (n, m) => { b[n].k.add(m); return m; }, kugel = (n, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const p = []; for (let i = 0; i <= 28; i++) { const w = i / 28 * Math.PI; p.push(new T.Vector2(Math.sin(w) * r, -Math.cos(w) * r)); } const m = an(n, new T.Mesh(new T.LatheGeometry(p, 40), nuss)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; return m; };
    // Rumpf: Becken, Lende, Rippen, Brustkorb. Jedes Teil dreht um seinen Wirbel, so sieht man die Rundung des Rückens
    const ry = (n, L) => an(n, form(L.map(([y, w, t, z = 0]) => [V(0, y - p0[n].y, z - p0[n].z), w, t]), AX, holz));
    ry('Pelvis', [[.845, .092, .074, .006], [.875, .142, .098, .008], [.920, .163, .108, .008], [.965, .158, .102, .004], [1.003, .130, .086, 0]]);
    kugel('Spine', .078, 0, 1.030 - p0.Spine.y, 0 - p0.Spine.z, 1.36, .62, 1);
    ry('Spine', [[1.056, .116, .078, -.002], [1.085, .132, .090, -.004], [1.125, .134, .092, -.004], [1.152, .120, .080, -.002]]);
    kugel('Spine1', .080, 0, 1.172 - p0.Spine1.y, 0 - p0.Spine1.z, 1.34, .5, 1);
    ry('Spine1', [[1.194, .124, .084, -.002], [1.225, .142, .098, -.004], [1.270, .148, .102, -.004], [1.298, .134, .090, -.002]]);
    kugel('Spine2', .084, 0, 1.316 - p0.Spine2.y, .002 - p0.Spine2.z, 1.42, .5, 1);
    ry('Spine2', [[1.338, .138, .094, 0], [1.372, .160, .110, -.004], [1.415, .168, .113, -.002], [1.448, .156, .102, .004], [1.472, .118, .080, .010]]);
    // Hals und Kopf
    kugel('Neck', .046, 0, -.012, .004);
    an('Neck', form([[V(0, .014, .002), .041, .041], [V(0, .045, -.008), .043, .044], [V(0, .072, -.018), .041, .042]], AX, holz));
    kugel('Head', .040, 0, .012, .006);
    const K = [[-.112, .018, .020, -.041], [-.105, .035, .040, -.038], [-.086, .050, .058, -.029], [-.055, .061, .074, -.017], [-.015, .071, .087, -.006], [.030, .076, .095, .002], [.066, .0715, .089, .005], [.092, .058, .072, .006], [.109, .038, .047, .006], [.117, .018, .022, .006]], hk = an('Head', form(K.map(([y, w, t, z]) => [V(0, .108 + y, z - .006), w, t]), AX, holz, 0, null, .2));
    // Gesicht nur angedeutet: Nasenrücken und Augenmulden zeigen die Blickrichtung
    const hp = hk.geometry.attributes.position, G = (d, r) => Math.exp(-((d / r) ** 2)); for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i) - .108, z = hp.getZ(i); if (z > -.02) continue; const nase = G(x, .010) * (y > -.026 ? G(y + .022, .042) : G(y + .026, .010)) * .014, auge = (G(x - .031, .017) + G(x + .031, .017)) * G(y - .016, .014) * .003, braue = G(Math.abs(x) - .028, .022) * G(y - .038, .010) * .003; hp.setZ(i, z - nase + auge - braue); } hk.geometry.computeVertexNormals();
    for (const [s, q] of [['L', -1], ['R', 1]]) {
      const n = (x) => s + ' ' + x, v = (x, y) => p0[n(y)].clone().sub(p0[n(x)]), glied = (x, y, L, dreh = 0) => { const d = v(x, y), e = d.clone().normalize(), a = v('UpperArm', 'Forearm').cross(v('Forearm', 'Hand')).normalize(), k = v('Thigh', 'Calf').cross(v('Calf', 'Foot')).normalize(), hl = /Arm|arm/.test(x) ? a : k, vo = hl.clone().cross(e); return an(n(x), form(L.map(([t, w, h, o = 0]) => [d.clone().multiplyScalar(t).addScaledVector(vo, o), w, h]), hl, holz, dreh)); };
      // Schulter
      an(n('Clavicle'), form([[v('Clavicle', 'UpperArm').multiplyScalar(-.05).add(V(0, -.012, 0)), .040, .056], [v('Clavicle', 'UpperArm').multiplyScalar(.35).add(V(0, -.006, 0)), .042, .054], [v('Clavicle', 'UpperArm').multiplyScalar(.74), .036, .043]], V(0, 1, 0), holz)); kugel(n('UpperArm'), .047);
      // Arm: Oberarm, Ellbogen, Unterarm. Der Unterarm wird zum Handgelenk flach und dreht sich mit der Hand
      glied('UpperArm', 'Forearm', [[.15, .040, .043], [.30, .046, .050, .002], [.52, .044, .049, .003], [.74, .037, .040], [.875, .032, .034]]); kugel(n('Forearm'), .0345);
      glied('Forearm', 'Hand', [[.12, .034, .036], [.26, .041, .043, .001], [.48, .038, .038], [.72, .031, .028], [.93, .029, .0215]], q * -1.72); kugel(n('Hand'), .0255);
      // Bein: Hüfte, Oberschenkel, Knie, Wade hinten kräftiger, Knöchel
      kugel(n('Thigh'), .066); glied('Thigh', 'Calf', [[.13, .072, .076], [.28, .080, .084, .002], [.50, .073, .077, .004], [.74, .060, .062, .003], [.875, .051, .053]]); kugel(n('Calf'), .0485);
      glied('Calf', 'Foot', [[.125, .046, .049], [.27, .054, .058, -.008], [.45, .050, .053, -.007], [.70, .037, .039, -.002], [.905, .031, .034]]); kugel(n('Foot'), .0325);
      // Fuß: Ferse, Spann, Ballen, Zehen auf einer flachen Sohle
      const r = v('Foot', 'Toe0').setY(0).normalize(), qu = V(0, 1, 0).cross(r).normalize(), u = -p0[n('Foot')].y; an(n('Foot'), form([[-.052, .030, .034, .028], [-.022, .034, .052, .030], [.020, .036, .056, .028], [.070, .040, .044, .022], [.120, .046, .031, .014], [.165, .043, .023, .010], [.192, .030, .017, .008]].map(([a, w, h, y]) => [r.clone().multiplyScalar(a).setY(u + y), w, h]), qu, holz, 0, u));
    }
  }
  ort(n) { const k = this.b[n].k; k.updateWorldMatrix(true, false); return k.getWorldPosition(V(0, 0, 0)); }
  // Knochen aus der Ruhelage um d drehen (d gilt im Raum, nicht im Knochen)
  dreh(n, d) { const { k, q0 } = this.b[n]; k.parent.updateWorldMatrix(true, false); k.quaternion.copy(k.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(d.clone().multiply(q0))); }
  neige(n, w) { this.dreh(n, new T.Quaternion().setFromAxisAngle(AX, -w)); this.w = w; }
  // Becken so setzen, dass die Hüftgelenke an der Stelle h liegen
  start(h) { const { k } = this.b.Pelvis; k.parent.updateWorldMatrix(true, false); k.position.copy(k.parent.worldToLocal(h.clone())); }
  schulter(n, s, w) { this.dreh(n + ' Clavicle', new T.Quaternion().setFromAxisAngle(V(0, 0, 1), s * w).multiply(new T.Quaternion().setFromAxisAngle(AX, -this.w * 0))); }
  // Zwei Knochen auf ein Ziel ausrichten, pol zeigt, wohin das Gelenk dazwischen knickt. Gibt das Gelenk zurück.
  // Ellbogen und Knie sind Scharniere: Beide Knochen drehen so, dass ihre Beugeachse genau senkrecht auf der Ebene des Gelenks steht
  zwei(a, b, c, ziel, pol) {
    const B0 = this.b, S = this.ort(a), r1 = B0[b].p0.clone().sub(B0[a].p0), r2 = B0[c].p0.clone().sub(B0[b].p0), l1 = r1.length(), l2 = r2.length(), achse = r1.clone().cross(r2).normalize();
    const d = ziel.clone().sub(S), D = Math.min(d.length(), l1 + l2 - .002), e = d.normalize(), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), quer = pol.clone().projectOnPlane(e).normalize(), g = S.clone().addScaledVector(e, x).addScaledVector(quer, h), Z = S.clone().addScaledVector(e, D), neu = quer.clone().cross(e).normalize();
    const lage = (v, n) => { const u = v.clone().normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(u, n.clone().cross(u), n)); }, richt = (n, von, nach) => this.dreh(n, lage(nach, neu).multiply(lage(von, achse).invert())); richt(a, r1, g.clone().sub(S)); richt(b, r2, Z.sub(g)); return g;
  }
}

// Das offene Ende der Hand rundet sich in die Kugel des Handgelenks (im Handknochen zeigt +z zum Ellbogen)
function handwurzel(o) {
  const zu = o.skeleton.boneInverses[0].clone().multiply(o.bindMatrix), auf = zu.clone().invert(), p = o.geometry.attributes.position, n = o.geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(zu), t = Math.min(1, Math.max(0, (v.z + .026) / .034)); if (!t) continue; const d = 1 - .42 * t * t; v.x *= d; v.y *= d; v.z -= .004 * t; v.applyMatrix4(auf); p.setXYZ(i, v.x, v.y, v.z); const m = V(n.getX(i), n.getY(i), n.getZ(i)).transformDirection(zu); m.z += .7 * t; m.normalize().transformDirection(auf); n.setXYZ(i, m.x, m.y, m.z); }
}

/* ---------- Ganze Szene ---------- */
const DICK = [.0085, .0098, .0116, .0112, .0094], TIEFE = [-.017, -.041, -.047, -.043, -.029], MITTE = .0823, KX = MITTE - .036;
const basisQ = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
// Hand auf fünf weißen Tasten. knick: Handgelenk hoch (+) oder tief (-), flach: Finger gestreckt
function handpose(anker, knick, flach) {
  const neig = -.10 - knick, y = .034 - .022 * flach + .012 * Math.max(0, knick), zu = -.018 * flach, q = new T.Quaternion().setFromEuler(new T.Euler(neig, 0, 0, 'YXZ')), p = V(anker, y, -.047).sub(V(.012, 0, -.075 + zu));
  p.y += Math.sin(knick) * .05; q.multiply(basisQ); const qi = q.clone().invert();
  const w = [0, 1, 2, 3, 4].map((f) => loese(f, V(anker + (f - 2) * B, DICK[f], TIEFE[f] - .010 * flach).sub(p).applyQuaternion(qi), 1)); return { p, q, g: 0, w };
}
export const SITZ = .44;
export class Buehne {
  async bauen(sz) {
    this.sz = sz; 
    // Keyboard
    const kb = this.kb = new T.Group(); sz.add(kb); const G = stoff(FARBE.gehaeuse, .5), add = (m, x, y, z) => { m.position.set(x, y, z); kb.add(m); return m; };
    add(balken(.945, .058, .385, .018, G), MITTE, -.047, -.178); add(balken(.945, .04, .20, .012, G), MITTE, .002, -.262);
    add(new T.Mesh(new T.BoxGeometry(.048, .03, .175), G), MITTE - .4485, -.008, -.077); add(new T.Mesh(new T.BoxGeometry(.048, .03, .175), G), MITTE + .4485, -.008, -.077);
    add(new T.Mesh(new T.BoxGeometry(.15, .002, .055), stoff(0x7d6bd0, .3)), MITTE, .0225, -.25);
    for (const s of [-1, 1]) { add(new T.Mesh(new T.BoxGeometry(.17, .002, .1), stoff(0x141318, .95)), MITTE + s * .37, .0225, -.262); for (let i = 0; i < 6; i++) add(new T.Mesh(new T.BoxGeometry(.017, .004, .010), stoff(0x57536a, .5)), MITTE + s * (.105 + (i % 3) * .026), .0235, i < 3 ? -.235 : -.268); }
    const gW = new T.BoxGeometry(B - .0012, .018, .15).translate(0, -.009, -.075), gS = new T.BoxGeometry(.0115, .012, .098).translate(0, .005, -.101), mW = stoff(0xf1ece4, .38), mS = stoff(0x17161b, .3);
    for (let m = 36; m <= 96; m++) { const t = new T.Mesh(istW(m) ? gW : gS, istW(m) ? mW : mS); t.position.x = X(m); t.castShadow = !istW(m); t.receiveShadow = true; kb.add(t); }
    // iPad auf dem Notenhalter
    const pad = this.pad = new T.Group(); pad.position.set(MITTE, .024, -.335); pad.rotation.x = -.32; kb.add(pad); const pk = new T.Mesh(new T.BoxGeometry(.262, .19, .007), stoff(0x77737f, .45, .3)); pk.position.y = .096; pk.castShadow = true; pad.add(pk);
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 368; x.fillStyle = '#15131c'; x.fillRect(0, 0, 512, 368); [[60, 60, 80, 0], [130, 130, 60, 0], [200, 40, 110, 0], [300, 90, 90, 1], [370, 30, 70, 1], [430, 150, 80, 1]].forEach(([a, b, h, r]) => { x.fillStyle = r ? '#9a76f5' : '#d8895a'; x.fillRect(a, b, 32, h); }); for (let i = 0; i < 15; i++) { x.fillStyle = '#eee8df'; x.fillRect(6 + i * 33.5, 280, 31, 82); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const bild = new T.Mesh(new T.PlaneGeometry(.246, .176), new T.MeshBasicMaterial({ map: tx })); bild.position.set(0, .096, .0039); pad.add(bild);
    // Ständer und Bank
    this.st = new XStaender(sz, .86, .40, -.185, MITTE, .0135); this.bank = new XStaender(sz, .56, .30, 0, KX, .011); this.polster = balken(.52, .065, .30, .025, stoff(FARBE.sitz, .7)); sz.add(this.polster);
    this.mensch = new Puppe(); sz.add(this.mensch.g);
    // Hände aus dem Übungsbeispiel, hier in Holzfarbe, ohne Nägel
    this.hand = [new Hand(1, FARBE.haut, FARBE.haut), new Hand(-1, FARBE.haut, FARBE.haut)]; await Promise.all(this.hand.map((q) => q.laden())); this.hand.forEach((q) => { kb.add(q.wurzel); q.arm.visible = false; q.wurzel.traverse((o) => { if (o.isMesh) o.receiveShadow = true; const a = o.geometry && o.geometry.attributes.aN; if (a) a.array.fill(-9); if (o.isSkinnedMesh) handwurzel(o); }); });
  }
  figur(p) {
    const y0 = p.hoehe, hz = .455 + p.abstand, hy = SITZ + .092, A = this.anker = {};
    this.kb.position.y = y0; this.st.setze(y0 - .0765); this.bank.z = hz + .055; this.bank.setze(SITZ - .062); this.polster.position.set(KX, SITZ - .033, hz + .055);
    this.kb.updateMatrixWorld(true);
    const M = this.mensch, w0 = p.lehn - p.rund * .3, w1 = p.lehn + p.rund * .25, w2 = p.lehn + p.rund * .7, w3 = p.lehn + p.rund, kopf = w3 * .3 + p.blick;
    M.start(V(KX, hy, hz)); M.neige('Pelvis', w0); M.neige('Spine', w0); M.neige('Spine1', w1); M.neige('Spine2', w2); M.neige('Neck', w3 * .75 + p.kopf * .8); M.neige('Head', kopf);
    A.kopf = M.ort('Head').add(V(0, .08, 0)); A.ohr = M.ort('Head').add(V(.075, .08, 0)); A.ruecken = M.ort('Spine2').add(V(0, -.05, .12)); A.brust = M.ort('Spine2').add(V(0, .02, -.10));
    [[1, 'R', X(72) + 2 * B], [-1, 'L', -(X(48) + 2 * B)]].forEach(([s, n, an], i) => {
      const H = this.hand[i]; H.setze(handpose(an, p.knick, p.flach), [0, 0, 0, 0, 0], 0); H.hand.updateWorldMatrix(true, true); const hg = H.knochen[0].getWorldPosition(V(0, 0, 0)); // echtes Handgelenk
      M.schulter(n, s, p.schulter * 9);
      const sc = M.ort(n + ' UpperArm'), el = M.zwei(n + ' UpperArm', n + ' Forearm', n + ' Hand', hg, V(s * (.22 + .7 * p.ellbogen), -1, .75));
      if (s === 1) { A.schulter = sc; A.ellbogen = el; A.gelenk = hg; A.knoechel = H.hand.localToWorld(V(.02, -.03, .01)); }
      const fu = V(KX + s * .115, .100, hz - .375 + p.fuss), kn = M.zwei(n + ' Thigh', n + ' Calf', n + ' Foot', fu, V(s * .1, .7, -1)); const zeh = new T.Quaternion().setFromAxisAngle(AY, s * .16); M.dreh(n + ' Foot', zeh); M.dreh(n + ' Toe0', zeh);
      if (s === 1) { A.knie = kn; A.fuss = V(fu.x, .06, fu.z - .09); }
    });
    A.kreuz = V(MITTE, (y0 - .08) / 2, -.12); A.sitz = V(KX + .26, SITZ - .03, hz + .055); A.tasten = V(MITTE + .44, y0, -.02); A.pad = V(MITTE, y0 + .12, -.35);
    this.winkel = Math.atan2(A.gelenk.y - A.ellbogen.y, A.ellbogen.z - A.gelenk.z) * 180 / Math.PI; return A;
  }
}
// Prüfwerte für tools/haltung.py: Beugung in Grad (0 = gestreckt), Lücken in Millimetern, Höhe der Fußgelenke
export function gelenke(b) {
  const M = b.mensch, r = {}, w = (a, c, d) => c.clone().sub(a).angleTo(d.clone().sub(c)) * 180 / Math.PI;
  [['R', 0], ['L', 1]].forEach(([n, i]) => {
    const o = (x) => M.ort(n + ' ' + x), H = b.hand[i], hg = H.knochen[0].getWorldPosition(V(0, 0, 0)), mf = H.knochen.find((k) => k.name === 'middle-finger-phalanx-proximal').getWorldPosition(V(0, 0, 0)), nk = o('Hand').sub(o('Forearm')), ach = (x) => V(0, 0, 1).applyQuaternion(M.b[n + ' ' + x].k.getWorldQuaternion(new T.Quaternion()));
    r[n] = { ellbogen: w(o('UpperArm'), o('Forearm'), o('Hand')), knie: w(o('Thigh'), o('Calf'), o('Foot')), handgelenk: w(o('Forearm'), o('Hand'), mf), luecke: hg.distanceTo(o('Hand')) * 1000, fuss: o('Foot').y, ellbogenHinten: o('Forearm').sub(o('UpperArm').add(o('Hand')).multiplyScalar(.5)).z, knieVorn: o('Thigh').add(o('Foot')).multiplyScalar(.5).sub(o('Calf')).z, knieAussen: Math.abs(o('Calf').x - o('Foot').x) };
  });
  return r;
}
export { T, mix, MITTE, KX };
