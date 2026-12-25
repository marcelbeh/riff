// Lektion „Gut sitzen, locker spielen“ (haltung.js): Eine Person am Keyboard mit X-Ständer. Maße in Metern. Vorn (zum Keyboard hin) ist -z, die Tastenvorderkante liegt bei z = 0.
// Der Mensch ist ein fertiges Modell (Microsoft Rocketbox, MIT), figur(p) stellt seine Knochen aus wenigen Zahlen: Tastenhöhe, Abstand, Rücken, Kopf, Schultern, Handgelenk.
import * as T from '../../vendor/three/three-haende.min.js';
import MENSCH from './figur-modell.js';
import { Hand, X, B, TIEF, istW, loese, mix } from './haende.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);
const BG = Object.getPrototypeOf(T.LatheGeometry), AX = V(1, 0, 0), AY = V(0, 1, 0);
const stoff = (color, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
export const FARBE = { haut: 0xcb9276, pulli: 0x8a78b8, hose: 0x4a4856, schuh: 0xe9e2d8, haar: 0x35241d, metall: 0x9b97a6, gummi: 0x1c1b21, sitz: 0xa8683f, gehaeuse: 0x232129 };

/* ---------- Grundformen ---------- */
const rohr = (r, mat) => { const m = new T.Mesh(new T.LatheGeometry([[0, -.5], [r, -.5], [r, .5], [0, .5]].map((a) => new T.Vector2(...a)), 18), mat); m.castShadow = m.receiveShadow = true; m.von = (a, b) => { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(AY, d.divideScalar(l)); return m; }; return m; };
// Quader mit abgerundeten Längskanten, Länge in x
const balken = (l, h, t, r, mat) => { const p = [], q = [[h / 2 - r, t / 2 - r, 0], [-h / 2 + r, t / 2 - r, 1], [-h / 2 + r, -t / 2 + r, 2], [h / 2 - r, -t / 2 + r, 3]]; q.forEach(([y, z, k]) => { for (let i = 0; i <= 5; i++) { const w = (k + i / 5) * Math.PI / 2; p.push([y + Math.cos(w) * r, z + Math.cos(Math.PI / 2 - w) * r * (1)]); } });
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

/* ---------- Mensch: fertiges Modell, die Knochen werden hier gestellt ---------- */
const bildTextur = (src, farbe) => new Promise((ok, nein) => { const i = new Image(); i.onload = () => { const t = new T.CanvasTexture(i); t.flipY = false; t.wrapS = t.wrapT = 1000; t.anisotropy = 8; if (farbe) t.colorSpace = T.SRGBColorSpace; ok(t); }; i.onerror = () => nein(new Error(src)); i.src = new URL('../' + src, import.meta.url).href; });
class Mensch {
  async laden() {
    const roh = Uint8Array.from(atob(MENSCH), (c) => c.charCodeAt(0)).buffer, [gl, k, kr, h, hr, o] = await Promise.all([new Promise((ok, nein) => new T.GLTFLoader().parse(roh, '', ok, nein)), bildTextur('bilder/figur-koerper.webp', 1), bildTextur('bilder/figur-koerper-relief.webp'), bildTextur('bilder/figur-kopf.webp', 1), bildTextur('bilder/figur-kopf-relief.webp'), bildTextur('bilder/figur-haar.webp', 1)]);
    const g = this.g = new T.Group(); g.add(gl.scene); g.rotation.y = Math.PI; g.updateMatrixWorld(true);
    const mat = { koerper: new T.MeshStandardMaterial({ map: k, normalMap: kr, roughness: .88, side: T.DoubleSide }), kopf: new T.MeshStandardMaterial({ map: h, normalMap: hr, roughness: .62 }), haar: new T.MeshStandardMaterial({ map: o, roughness: .7, transparent: true, alphaTest: .25, side: T.DoubleSide }) };
    this.b = {}; gl.scene.traverse((q) => { if (q.isMesh) { q.material = mat[q.material.name.split('.')[0]] || mat.koerper; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; } if (q.isBone) { const n = q.name.replace(/^Bip01_?/, '').replace(/_/g, ' ').trim(); this.b[n] = { k: q, q0: q.getWorldQuaternion(new T.Quaternion()), p0: q.getWorldPosition(V(0, 0, 0)) }; } });
    this.laecheln();
  }
  // Leichtes Lächeln: Mundwinkel nach oben und außen
  laecheln() { for (const [n, s] of [['L', -1], ['R', 1]]) for (const [m, x, y] of [['MouthCorner', .003, .0045], ['Cheek', .001, .002]]) { const { k, p0 } = this.b[n + m]; k.position.copy(k.parent.worldToLocal(p0.clone().add(V(s * x, y, 0)))); } }
  ort(n) { const k = this.b[n].k; k.updateWorldMatrix(true, false); return k.getWorldPosition(V(0, 0, 0)); }
  // Knochen aus der Ruhelage um d drehen (d gilt im Raum, nicht im Knochen)
  dreh(n, d) { const { k, q0 } = this.b[n]; k.parent.updateWorldMatrix(true, false); k.quaternion.copy(k.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(d.clone().multiply(q0))); }
  neige(n, w) { this.dreh(n, new T.Quaternion().setFromAxisAngle(AX, -w)); this.w = w; }
  // Becken so setzen, dass die Hüftgelenke an der Stelle h liegen
  start(h) { const { k, p0 } = this.b.Pelvis; k.parent.updateWorldMatrix(true, false); k.position.copy(k.parent.worldToLocal(h.clone())); }
  schulter(n, s, w) { this.dreh(n + ' Clavicle', new T.Quaternion().setFromAxisAngle(V(0, 0, 1), s * w).multiply(new T.Quaternion().setFromAxisAngle(AX, -this.w * 0))); }
  // Zwei Knochen auf ein Ziel ausrichten, pol zeigt, wohin das Gelenk dazwischen knickt. Gibt das Gelenk zurück
  zwei(a, b, c, ziel, pol) {
    const B0 = this.b, S = this.ort(a), l1 = B0[a].p0.distanceTo(B0[b].p0), l2 = B0[b].p0.distanceTo(B0[c].p0), d = ziel.clone().sub(S), D = Math.min(d.length(), l1 + l2 - .002), e = d.normalize(), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), g = S.clone().addScaledVector(e, x).addScaledVector(pol.clone().projectOnPlane(e).normalize(), h), Z = S.clone().addScaledVector(e, D);
    const richt = (n, m, v) => this.dreh(n, new T.Quaternion().setFromUnitVectors(B0[m].p0.clone().sub(B0[n].p0).normalize(), v.normalize())); richt(a, b, g.clone().sub(S)); richt(b, c, Z.sub(g)); return g;
  }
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
    this.mensch = new Mensch(); await this.mensch.laden(); sz.add(this.mensch.g);
    // Hände aus dem Übungsbeispiel, hier in Hautfarbe
    this.hand = [new Hand(1, FARBE.haut, FARBE.haut), new Hand(-1, FARBE.haut, FARBE.haut)]; await Promise.all(this.hand.map((q) => q.laden())); this.hand.forEach((q) => { kb.add(q.wurzel); q.arm.visible = false; q.wurzel.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); });
  }
  figur(p) {
    const y0 = p.hoehe, hz = .455 + p.abstand, hy = SITZ + .092, A = this.anker = {};
    this.kb.position.y = y0; this.st.setze(y0 - .0765); this.bank.z = hz + .055; this.bank.setze(SITZ - .062); this.polster.position.set(KX, SITZ - .033, hz + .055);
    this.kb.updateMatrixWorld(true);
    const M = this.mensch, w0 = p.lehn - p.rund * .3, w1 = p.lehn + p.rund * .25, w2 = p.lehn + p.rund * .7, w3 = p.lehn + p.rund, kopf = w3 * .3 + p.blick;
    M.start(V(KX, hy, hz)); M.neige('Pelvis', w0); M.neige('Spine', w0); M.neige('Spine1', w1); M.neige('Spine2', w2); M.neige('Neck', w3 * .75 + p.kopf * .8); M.neige('Head', kopf);
    A.kopf = M.ort('Head').add(V(0, .08, 0)); A.ohr = M.ort('Head').add(V(.075, .08, 0)); A.ruecken = M.ort('Spine2').add(V(0, -.05, .12)); A.brust = M.ort('Spine2').add(V(0, .02, -.10));
    [[1, 'R', X(72) + 2 * B], [-1, 'L', -(X(48) + 2 * B)]].forEach(([s, n, an], i) => {
      const H = this.hand[i]; H.setze(handpose(an, p.knick, p.flach), [0, 0, 0, 0, 0], 0); const hg = H.hand.localToWorld(V(.030, .040, .004));
      M.schulter(n, s, p.schulter * 9);
      const sc = M.ort(n + ' UpperArm'), el = M.zwei(n + ' UpperArm', n + ' Forearm', n + ' Hand', hg, V(s * (.22 + .7 * p.ellbogen), -1, .75));
      if (s === 1) { A.schulter = sc; A.ellbogen = el; A.gelenk = hg; A.knoechel = H.hand.localToWorld(V(.02, -.03, .01)); }
      const fu = V(KX + s * .115, .100, hz - .375 + p.fuss), kn = M.zwei(n + ' Thigh', n + ' Calf', n + ' Foot', fu, V(s * .1, .7, -1)); M.dreh(n + ' Foot', new T.Quaternion().setFromAxisAngle(AY, -s * .06)); M.dreh(n + ' Toe0', new T.Quaternion().setFromAxisAngle(AY, -s * .06));
      if (s === 1) { A.knie = kn; A.fuss = V(fu.x, .06, fu.z - .09); }
    });
    A.kreuz = V(MITTE, (y0 - .08) / 2, -.12); A.sitz = V(KX + .26, SITZ - .03, hz + .055); A.tasten = V(MITTE + .44, y0, -.02); A.pad = V(MITTE, y0 + .12, -.35);
    this.winkel = Math.atan2(A.gelenk.y - A.ellbogen.y, A.ellbogen.z - A.gelenk.z) * 180 / Math.PI; return A;
  }
}
export { T, mix, MITTE, KX };
