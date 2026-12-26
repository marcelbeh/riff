// „Beispiel ansehen“: Zwei Hände spielen eine Aufgabe vor. Nur für Erwachsene, wird erst beim ersten Antippen geladen.
// Bewegung der Hände: haende.js. Hier stehen Fenster, Tastatur, Kamera und Bedienung. Gespeichert wird nichts.
import * as T from '../../vendor/three/three-haende.min.js';
import { Hand, plane, pose, misch, durchsicht, druck, X, B, TIEF, istW, weich, mix } from './haende.js';

const P = window.P, V = (x, y, z) => new T.Vector3(x, y, z), AY = V(0, 1, 0);
const VOR = 1, NACH = 1.2, RUECK = 1.2;   // Schläge vor dem ersten Ton, nach dem letzten und für den Weg zurück
const st = { t: 0, an: true, hand: 'b', sicht: 'oben', tempo: .5, ton: true, dreh: 0 };
let D, $, box, ren, sz, cam, li, H, nr, bau = null, stueck = null, plan = {}, ton = [], zeigt = [], rand = { a: 0, b: 1 }, raf = 0, alt = 0, neu = true, offen = null;

/* ---------- Fenster ---------- */
const seg = (id, t, L) => `<div class="box seg" id="bsp-${id}" role="group" aria-label="${t}">${L.map(([v, n]) => `<button data-v="${v}">${n}</button>`).join('')}</div>`;
function fenster() {
  D = document.createElement('dialog'); D.className = 'bsp'; D.setAttribute('aria-labelledby', 'bsp-titel');
  D.innerHTML = `<header><div class="ttl"><h1 id="bsp-titel"></h1><p></p></div><button class="x" aria-label="Schließen">×</button></header>
    <div class="bsp-bild"><p class="bsp-lade" role="status">Die Hände kommen gleich …</p></div>
    <div class="bsp-unten"><p class="bsp-text"></p>
      <div class="bsp-lauf"><button class="rnd bsp-play"></button><input type="range" min="0" max="1000" value="0" aria-label="Stelle im Beispiel"><button class="box bsp-ton"></button></div>
      <div class="bsp-wahl">${seg('hand', 'Hand', [['l', 'Links'], ['b', 'Beide'], ['r', 'Rechts']])}${seg('sicht', 'Ansicht', [['oben', 'Von oben'], ['seite', 'Seite'], ['vorn', 'Von vorn']])}${seg('tempo', 'Tempo', [['0.25', 'Zeitlupe'], ['0.5', 'Langsam'], ['1', 'Normal']])}</div>
      <button class="btn bsp-du">Jetzt du</button></div>`;
  document.body.append(D); $ = (q) => D.querySelector(q); box = $('.bsp-bild');
  $('.x').onclick = schliesse; D.onclose = () => { if (!D.open) zu(); }; $('.bsp-du').onclick = () => { const f = offen && offen.jetzt; schliesse(); if (f) f(); };
  $('.bsp-play').onclick = () => { st.an = !st.an; ui(); };
  $('.bsp-ton').onclick = () => { st.ton = !st.ton; ui(); };
  $('.bsp-lauf input').oninput = (e) => { st.an = false; st.t = e.target.value / 1000 * ges(); ui(); };
  const gruppe = (id, f) => { $('#bsp-' + id).onclick = (e) => { const v = e.target.dataset.v; if (v) { f(v); ui(); } }; };
  gruppe('hand', (v) => { st.hand = v; if (H) handWahl(); }); gruppe('sicht', (v) => { st.sicht = v; st.dreh = 0; }); gruppe('tempo', (v) => { st.tempo = +v; });
  let zx = null; box.onpointerdown = (e) => { zx = e.clientX; box.setPointerCapture(e.pointerId); }; box.onpointermove = (e) => { if (zx === null) return; st.dreh -= (e.clientX - zx) * .006; zx = e.clientX; neu = true; }; box.onpointerup = box.onpointercancel = () => { zx = null; };
  D.onkeydown = (e) => { if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('.bsp-play').click(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden && offen) { st.an = false; ui(); } });
  addEventListener('hashchange', schliesse);
}
const ui = () => {
  $('.bsp-play').innerHTML = P.ic(st.an ? 'pause' : 'start', 26); $('.bsp-play').setAttribute('aria-label', st.an ? 'Anhalten' : 'Abspielen'); $('.bsp-ton').innerHTML = P.ic('ton', 20) + (st.ton ? 'Ton an' : 'Ton aus'); $('.bsp-ton').setAttribute('aria-pressed', st.ton);
  for (const k of ['hand', 'sicht', 'tempo']) D.querySelectorAll(`#bsp-${k} button`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(st[k]))); neu = true;
};

/* ---------- Szene und Tastatur mit 61 Tasten ---------- */
const tasten = {}, schilder = {}, WEISS = new T.Color(.88, .84, .77), DUNKEL = new T.Color(.009, .008, .011), FARBE = { r: new T.Color(.46, .3, .95), l: new T.Color(.8, .27, .07) };
// Der Ton links vom C trägt wie überall in PLAY 01 beide Namen: groß den eingestellten, klein den anderen
const schild = (m, an) => { const s = P.name(m), k = s + an; if (!schilder[k]) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.fillStyle = an ? '#1d1a24' : '#8b8691'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 76px "DM Sans",sans-serif'; g.fillText(s, P.istB(m) ? 50 : 64, 68); if (P.istB(m)) { g.font = '700 44px "DM Sans",sans-serif'; g.fillText(s === 'H' ? 'B' : 'H', 98, 78); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; schilder[k] = new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }); } return schilder[k]; };
function szene() {
  ren = new T.WebGLRenderer({ antialias: true, alpha: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  sz = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, .05, 5); sz.add(new T.HemisphereLight(0xf0ebff, 0x4a3328, 1.5));
  li = new T.DirectionalLight(0xfff1e2, 2.6); li.castShadow = true; li.shadow.mapSize.set(2048, 2048); li.shadow.radius = 5; li.shadow.bias = -.0004; li.shadow.normalBias = .001; sz.add(li, li.target);
  const kante = new T.DirectionalLight(0xd8895a, .5); kante.position.set(.4, .15, -.4); sz.add(kante);
  const gW = new T.BoxGeometry(B - .0009, .018, .15).translate(0, -.009, .075), gS = new T.BoxGeometry(.0115, .012, .098).translate(0, .005, .049), gP = new T.PlaneGeometry(.015, .015);
  for (let m = 36; m <= 96; m++) {
    const w = istW(m), g = new T.Group(), mat = new T.MeshStandardMaterial({ color: w ? 0xf1ece4 : 0x17161b, roughness: w ? .38 : .3 }), k = new T.Mesh(w ? gW : gS, mat); k.receiveShadow = true; k.castShadow = !w; g.add(k); g.position.set(X(m), 0, -.15); sz.add(g); tasten[m] = { g, mat, w, d: -1 };
    if (w) { const p = new T.Mesh(gP, schild(m, false)); p.rotation.x = -Math.PI / 2; p.position.set(0, .0004, .1405); g.add(p); tasten[m].p = p; }
  }
}
// Einmal aufbauen, danach wiederverwenden. Geht etwas schief, darf der nächste Versuch neu beginnen
async function aufbau() {
  const r = new Hand(1, 0xa391dc, 0x6d35f0), l = new Hand(-1, 0xbd7a52, 0xb83c08);
  await Promise.all([r.laden(), l.laden(), document.fonts ? Promise.race([document.fonts.load('700 76px "DM Sans"'), new Promise((f) => setTimeout(f, 1500))]).catch(() => 0) : 0]);
  szene(); sz.add(r.wurzel, l.wurzel); nr = { r: [], l: [] };
  for (const h of ['l', 'r']) for (let f = 0; f < 5; f++) { const d = document.createElement('span'); d.className = 'bsp-nr ' + h; d.textContent = f + 1; d.setAttribute('aria-hidden', 'true'); box.append(d); nr[h].push(d); }
  ren.domElement.setAttribute('aria-hidden', 'true'); box.prepend(ren.domElement); H = { r, l }; new ResizeObserver(mass).observe(box);
}

/* ---------- Aufgabe übernehmen ---------- */
const ges = () => VOR + stueck.end + NACH + RUECK;
function lade(s) {
  stueck = s; const da = ['l', 'r'].filter((h) => s.notes.some((n) => n.h === h)); $('#bsp-hand').hidden = da.length < 2; st.hand = da.length < 2 ? da[0] : s.hand || 'b';
  plan = {}; da.forEach((h) => { plan[h] = plane(s.notes.filter((n) => n.h === h), h === 'r' ? 1 : -1); });
  for (const m in tasten) if (tasten[m].p) tasten[m].p.material = schild(+m, s.notes.some((n) => n.m === +m));
  st.t = 0; st.dreh = 0; kP = null; handWahl();
}
function handWahl() {
  zeigt = Object.keys(plan).filter((h) => st.hand === 'b' || h === st.hand);
  for (const h of ['l', 'r']) { H[h].wurzel.visible = zeigt.includes(h); nr[h].forEach((e) => { e.hidden = !zeigt.includes(h); }); }
  const xs = zeigt.flatMap((h) => plan[h].L.map((l) => l.anker * plan[h].s)); rand = { a: Math.min(...xs) - .075, b: Math.max(...xs) + .075 };
  zeigt.forEach((h) => plan[h].N.forEach((n) => { rand.a = Math.min(rand.a, X(n.m) - .03); rand.b = Math.max(rand.b, X(n.m) + .03); }));
  ton = zeigt.flatMap((h) => plan[h].N); const m = (rand.a + rand.b) / 2, w = Math.max(.25, (rand.b - rand.a) / 2 + .06);
  li.position.set(m - .22, .55, .12); li.target.position.set(m, 0, 0); Object.assign(li.shadow.camera, { left: -w, right: w, top: .3, bottom: -.3, near: .1, far: 1.4 }); li.shadow.camera.updateProjectionMatrix();
}

/* ---------- Kamera ---------- */
let kP = null, kZ = null, kB = .3, kH = .15, B0 = 1, H0 = 1;
function sicht() {
  const m = (rand.a + rand.b) / 2, w = rand.b - rand.a, s = zeigt[0] === 'l' ? 1 : -1;
  if (st.sicht === 'oben') return { c: V(m, .72, .11), z: V(m, .01, -.028), b: w + .02, h: .2 };
  if (st.sicht === 'vorn') return { c: V(m - .04, .24, -.68), z: V(m, .022, -.03), b: w + .02, h: .17 };
  if (zeigt.length > 1) return { c: V(m - .5, .36, .42), z: V(m, .015, -.02), b: w * .86, h: .2 };
  return { c: V(m + s * .52, .19, .25), z: V(m, .022, -.02), b: w * .62 + .10, h: .18 };
}
function mass() { if (!box.clientWidth || !box.clientHeight) return; B0 = box.clientWidth; H0 = box.clientHeight; ren.setSize(B0, H0, false); cam.aspect = B0 / H0; neu = true; }
function kamera(k) {
  const s = sicht(); if (!kP) { kP = s.c.clone(); kZ = s.z.clone(); kB = s.b; kH = s.h; } kP.lerp(s.c, k); kZ.lerp(s.z, k); kB = mix(kB, s.b, k); kH = mix(kH, s.h, k);
  const d = kP.clone().sub(kZ).applyAxisAngle(AY, st.dreh); cam.position.copy(kZ).add(d); cam.fov = 2 * Math.atan(Math.max(kB / cam.aspect, kH) / 2 / d.length()) * 180 / Math.PI; cam.lookAt(kZ); cam.updateProjectionMatrix();
  return kP.distanceTo(s.c) + Math.abs(kB - s.b) > .0008;
}

/* ---------- Hinweis unter dem Bild ---------- */
const FI = ['Daumen', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'kleine Finger'], DEN = (f) => (f === 4 ? 'kleinen Finger' : FI[f]), name = (m) => P.name(m, (stueck.notes.find((n) => n.m === m && n.be !== undefined) || {}).be ?? stueck.flat);
function hinweis(t) {
  if (t < 0) return 'Gleich geht es los. Schau auf die Zahlen an den Fingern.';
  const zwei = zeigt.length > 1, wer = (h) => (zwei ? (h === 'r' ? 'Rechts: ' : 'Links: ') : '');
  for (const h of ['r', 'l']) if (zeigt.includes(h)) for (const x of plan[h].texte) if (t >= x[0] && t < x[1]) {
    if (x[2] === 1) return `${wer(h)}Der Daumen geht unter dem ${DEN(x[3])} durch auf das ${name(x[4])}.`; if (x[2] === 2) return `${wer(h)}Der ${FI[x[3]]} greift über den Daumen auf das ${name(x[5])}.`; return `${wer(h)}Die ganze Hand rückt an einen neuen Platz.`; }
  const an = zeigt.map((h) => { const n = plan[h].N.filter((q) => t >= q.b - .02 && t < q.e); return n.length ? wer(h) + n.sort((a, b) => a.m - b.m).map((q) => `${name(q.m)} mit ${q.f + 1}`).join(', ') : ''; }).filter(Boolean);
  return an.length ? an.join('. ') + '.' : t < stueck.end ? 'Pause. Die Hand macht sich bereit.' : 'Fertig. Gleich beginnt es von vorn.';
}

/* ---------- Bild ---------- */
const p3 = V(0, 0, 0);
function zeichne() {
  const e = stueck.end + NACH, roh = st.t - VOR, rueck = roh > e, t = rueck ? 1e3 : roh, d = {};
  for (const h of zeigt) {
    const Q = plan[h], po = rueck ? misch(pose(Q, e), pose(Q, -VOR), weich(roh, e + .1, e + RUECK)) : pose(Q, roh), g = [0, 0, 0, 0, 0];
    if (!rueck) for (const n of Q.N) { if (n.b - 1 > t || n.e + 1 < t) continue; const k = druck(n, t); if (k > g[n.f]) g[n.f] = k; if (k > (d[n.m] ? d[n.m][0] : 0)) d[n.m] = [k, h]; }
    H[h].setze(po, g, rueck ? 0 : durchsicht(Q, t)).forEach((q, f) => { p3.copy(q); p3.y += .012; p3.project(cam); const E = nr[h][f]; E.style.transform = `translate(${(p3.x + 1) / 2 * B0}px,${(1 - p3.y) / 2 * H0}px)`; E.classList.toggle('an', g[f] > .5); });
  }
  for (const m in tasten) { const k = tasten[m], v = d[m] ? d[m][0] : 0, id = v + (d[m] ? d[m][1] : ''); if (k.d === id) continue; k.d = id; k.g.rotation.x = v * TIEF / .15; k.mat.color.copy(k.w ? WEISS : DUNKEL); if (v) k.mat.color.lerp(FARBE[d[m][1]], v * (k.w ? .62 : .8)); }
  const s = rueck ? 'Die Hände gehen zurück an den Anfang.' : hinweis(t), x = $('.bsp-text'); if (x.textContent !== s) x.textContent = s;
  ren.render(sz, cam);
}
function lauf(jetzt) {
  if (!offen) return; const dt = Math.min(.05, (jetzt - alt) / 1000 || 0); alt = jetzt;
  if (st.an) { const a = st.t - VOR; st.t += dt * st.tempo * stueck.bpm / 60; const b = st.t - VOR; if (st.ton) ton.forEach((n) => { if (a < n.b && b >= n.b) P.audio.tone(n.m, (n.e - n.b) * 60 / stueck.bpm / st.tempo, .75); }); if (st.t >= ges()) st.t = 0; $('.bsp-lauf input').value = st.t / ges() * 1000; neu = true; }
  const bew = kamera(1 - Math.exp(-dt * 6)); if (bew || neu) { neu = false; zeichne(); }
  raf = requestAnimationFrame(lauf);
}

/* ---------- Öffnen und schließen ---------- */
let halt = null;
function zu() {
  cancelAnimationFrame(raf); offen = null;
  // Hat inzwischen eine andere Ansicht übernommen, bleibt deren Eingabe
  if (halt) { if (!P.input.handler && halt.lebt()) P.input.handler = halt.h; if (P.input.deaf === 'beispiel') P.input.deaf = halt.d; halt = null; }
}
// Das Ereignis „close“ kommt auf langsamen Geräten spät. Die Eingabe soll sofort wieder zählen, deshalb zuerst aufräumen
function schliesse() { if (!D.open) return; zu(); D.close(); }
// s: { title, sub, notes, end, bpm, flat, hand }, jetzt: was „Jetzt du“ auslöst
export async function oeffne(s, jetzt) {
  if (P.kids) return; if (!D) fenster(); if (D.open) return;
  const ich = offen = { jetzt }; $('h1').textContent = s.title; $('header p').textContent = s.sub || ''; $('.bsp-text').textContent = '';
  // Solange das Beispiel läuft, zählt nichts als Spielen: weder Tasten noch das, was das Mikrofon hört
  halt = { h: P.input.handler, d: P.input.deaf, lebt: s.lebt || (() => true) }; P.input.handler = null; P.input.deaf = 'beispiel';
  P.audio.ctx(); st.an = !matchMedia('(prefers-reduced-motion: reduce)').matches; ui(); D.showModal(); $('.bsp-play').focus();
  try {
    if (!H) { bau = bau || aufbau(); await bau; $('.bsp-lade').hidden = true; }
    if (offen !== ich) return; lade(s); ui(); mass(); alt = performance.now(); raf = requestAnimationFrame(lauf);
  } catch (e) { bau = null; console.warn('Beispiel', e); schliesse(); P.toast('Das Beispiel lässt sich auf diesem Gerät gerade nicht zeigen. „Vorspielen“ geht weiterhin.'); }
}
// Nur für den Test tools/haende.py
export const test = { st, plan: () => plan, bereit: () => !!H && !!offen && !!stueck, zeige(t) { st.an = false; st.t = t + VOR; ui(); kamera(1); zeichne(); } };
