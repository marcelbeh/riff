// Lektion „Gut sitzen, locker spielen“ (Kurs g, Schrittart „haltung“): drehbare Person am Keyboard mit X-Ständer und allgemeine Tipps.
// Wird erst geladen, wenn die Lektion offen ist. Die Bühne entsteht einmal und zieht danach von Schritt zu Schritt um. Gespeichert wird nichts.
import { Buehne, T, V, mix, MITTE, gelenke } from './figur.js';

const ruhig = matchMedia('(prefers-reduced-motion:reduce)');
const OK = { hoehe: .735, abstand: 0, lehn: .05, rund: .04, kopf: .10, blick: .30, schulter: 0, knick: 0, flach: 0, ellbogen: 0, fuss: 0 };
/* ---------- Inhalte: Pins sind [Stelle, Text, Fehler?, dx, dy] ---------- */
const SITZEN = {
  ok: ['So passt es', { }, [['schulter', 'Schultern locker', 0, 84, 24], ['ruecken', 'Rücken aufrecht', 0, -62, -8], ['ellbogen', 'Unterarm waagerecht', 0, 40, 62], ['fuss', 'Füße flach', 0, 84, 0]], '<h2>So passt es</h2><ul><li><b>Vordere Hälfte</b> der Bank, mittig vor dem Keyboard</li><li><b>Unterarme</b> etwa waagerecht, Ellbogen knapp vor dem Bauch</li><li><b>Schultern</b> hängen, der Nacken ist lang</li><li><b>Füße</b> stehen ganz auf dem Boden</li></ul>'],
  hoch: ['Zu hoch', { hoehe: .88, schulter: .04, knick: -.12, ellbogen: .45, blick: .16 }, [['schulter', 'Schultern hochgezogen', 1, 84, 30], ['ellbogen', 'Unterarm steigt an', 1, 34, 48]], '<h2>Das Keyboard steht zu hoch</h2><p>Du ziehst die Schultern hoch, um an die Tasten zu kommen. Das wird schnell anstrengend.</p><p class="los"><b>Lösung:</b> Ständer eine Raste tiefer oder die Bank höher.</p>'],
  tief: ['Zu niedrig', { hoehe: .645, lehn: .2, rund: .42, kopf: .22, blick: .62, knick: .28 }, [['ruecken', 'Rücken krumm', 1, -50, -20], ['gelenk', 'Handgelenk knickt', 1, 0, -58], ['knie', 'Knie stoßen an', 1, 20, 46]], '<h2>Das Keyboard steht zu niedrig</h2><p>Du beugst dich hinunter, die Handgelenke knicken ab und die Knie haben keinen Platz.</p><p class="los"><b>Lösung:</b> Ständer eine Raste höher stellen.</p>'],
  nah: ['Zu nah', { abstand: -.13, lehn: -.07, ellbogen: .75, knick: .10, blick: .42, fuss: .05 }, [['ellbogen', 'Ellbogen eingeklemmt', 1, 50, 44], ['brust', 'Kaum Platz', 1, 100, -50]], '<h2>Du sitzt zu nah</h2><p>Die Ellbogen stecken neben dem Körper fest. Hohe und tiefe Tasten erreichst du nur mit Verrenken.</p><p class="los"><b>Lösung:</b> Bank zurück, bis die Ellbogen leicht vor dem Körper sind.</p>'],
  weit: ['Zu weit weg', { abstand: .17, lehn: .26, rund: .16, kopf: .02, blick: .3 }, [['ellbogen', 'Arme gestreckt', 1, 20, 56], ['ruecken', 'Du kippst nach vorn', 1, -50, 0]], '<h2>Du sitzt zu weit weg</h2><p>Mit gestreckten Armen trägt die Schulter das ganze Gewicht, und du kippst nach vorn.</p><p class="los"><b>Lösung:</b> Heranrücken, bis die Arme wieder locker gebeugt sind.</p>'],
  krumm: ['Krummer Rücken', { lehn: .08, rund: .62, kopf: .34, blick: .78, schulter: .012 }, [['ruecken', 'Rücken rund', 1, -50, 10], ['ohr', 'Kopf hängt', 1, 30, -62]], '<h2>Der Rücken wird rund</h2><p>Das passiert fast allen, wenn sie auf die Finger oder ein flach liegendes iPad schauen.</p><p class="los"><b>Lösung:</b> iPad auf den Notenhalter stellen. Dann reicht ein kurzer Blick auf die Tasten.</p>'] };
const HAENDE = {
  ok: ['So passt es', { }, [['gelenk', 'Handgelenk gerade', 0, 0, -84], ['knoechel', 'Finger rund', 0, -40, -96]], '<h2>Wie über einem kleinen Ball</h2><ul><li><b>Finger</b> rund, sie tippen mit der Kuppe</li><li><b>Handrücken</b> und Unterarm bilden eine Linie</li><li><b>Daumen</b> liegt seitlich an der Kante auf</li><li><b>Nägel</b> kurz, sonst geht es nicht rund</li></ul>'],
  tief: ['Gelenk hängt', { knick: -.5 }, [['gelenk', 'Handgelenk hängt durch', 1, 0, 74]], '<h2>Das Handgelenk hängt durch</h2><p>Die Finger müssen nach oben arbeiten und ermüden schnell.</p><p class="los"><b>Lösung:</b> Unterarm anheben, bis er mit dem Handrücken auf einer Höhe ist. Nie auf der Keyboardkante ablegen.</p>'],
  hoch: ['Gelenk zu hoch', { knick: .55 }, [['gelenk', 'Handgelenk zu hoch', 1, 0, -70]], '<h2>Das Handgelenk steht zu hoch</h2><p>Die Hand hängt steil nach unten, die Finger stochern auf die Tasten.</p><p class="los"><b>Lösung:</b> Schultern fallen lassen und das Gelenk sinken lassen.</p>'],
  flach: ['Finger flach', { flach: 1, knick: -.08 }, [['knoechel', 'Finger gestreckt', 1, -30, -80]], '<h2>Die Finger liegen flach</h2><p>Gestreckte Finger sind langsamer, und schwarze Tasten sind schwer zu treffen.</p><p class="los"><b>Lösung:</b> Arm hängen lassen und schütteln. Die Form, die die Hand dann hat, legst du auf die Tasten.</p>'] };
const STAND = '<h2>X-Ständer einstellen</h2><ol><li><b>Keyboard herunternehmen.</b> Nie mit aufgelegtem Keyboard verstellen.</li><li><b>Sperre lösen,</b> Höhe wählen, hörbar einrasten lassen.</li><li><b>Keyboard mittig auflegen.</b> Beide Arme tragen gleich viel.</li><li><b>Wackeltest:</b> links, rechts, vorn leicht drücken.</li><li><b>Kabel</b> nach hinten legen, damit niemand hängen bleibt.</li></ol><p>Je höher der Ständer, desto schmaler steht er und desto eher wackelt er. Reicht die Höhe nicht, hilft oft eine andere Sitzhöhe.</p>';
const TIPPS = [['Beim Üben', [['Lieber kurz und oft', 'Zehn Minuten am Tag bringen mehr als eine lange Runde am Sonntag.'], ['Langsam anfangen', 'Erst schneller werden, wenn es dreimal hintereinander sauber klappt.'], ['Schwere Stellen einzeln', 'Zwei Takte als Schleife üben, danach wieder ins ganze Stück.'], ['Weiteratmen', 'Wer die Luft anhält, wird fest. Einmal ausatmen, dann weiter.']]],
  ['Keyboard und iPad', [['iPad auf den Notenhalter', 'Mittig, damit du den Kopf nicht drehst.'], ['Leise beginnen', 'Vor allem mit Kopfhörern erst leise, dann lauter.'], ['Alles aufgebaut lassen', 'Was bereitsteht, wird öfter gespielt.']]],
  ['Pausen', [['Alle 20 Minuten aufstehen', 'Kurz strecken, Schultern kreisen, Hände ausschütteln.'], ['Kalte Hände erst aufwärmen', 'Reiben oder warmes Wasser, dann mit einer leichten Übung beginnen.'], ['Mit etwas Schönem aufhören', 'Zum Schluss ein Lied, das du schon kannst.']]]];
const CHECK = ['Füße stehen flach', 'Ich sitze auf der vorderen Hälfte', 'Schultern sind locker', 'Unterarme sind waagerecht', 'Finger rund, Handgelenk gerade', 'Der Ständer wackelt nicht'];

/* ---------- Letzter Schritt: Tipps und Check ---------- */
function tipps(host) {
  host.innerHTML = `<div class="hal-tipps"><section class="card hal-check"><h2>Kurzer Check vor dem Spielen</h2>${CHECK.map((t) => `<label><input type="checkbox"><span>${t}</span></label>`).join('')}<p role="status"></p></section>${TIPPS.map(([t, L]) => `<section><h2>${t}</h2><ul>${L.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ul></section>`).join('')}<section><h2>Wenn etwas wehtut: aufhören</h2><p>Müde Finger sind am Anfang normal, Schmerzen, Kribbeln oder Taubheit nicht. Dann Pause machen und Sitz und Ständer prüfen. Kommt es immer wieder, lass es ärztlich abklären.</p></section></div>`;
  host.onchange = () => { const n = host.querySelectorAll('input:checked').length; host.querySelector('[role=status]').textContent = n === CHECK.length ? 'Alles bereit. Viel Spaß beim Spielen!' : n ? `${n} von ${CHECK.length}` : ''; };
  return { stop() {} };
}

/* ---------- Bühne: entsteht einmal ---------- */
const SICHT = { seite: ['Seite', 1.5, .05], schraeg: ['Schräg', 2.18, .16], vorn: ['Vorn', 2.95, .12] };
const st = { tab: 'sitzen', wahl: 'ok', sicht: 'schraeg', dreh: 0, h: .735 };
let ren, sz, cam, bu, bau = null, bereit = false, D = null, box, ist = { ...OK }, von = ist, zu = ist, t0 = 0, A, ka = null, raf = 0, pins = [];
const $ = (q) => D.querySelector(q);
function buehne() {
  ren = new T.WebGLRenderer({ antialias: true, alpha: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
  const c = ren.domElement; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Person am Keyboard auf einem X-Ständer'); c.addEventListener('webglcontextrestored', () => zeige());
  sz = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, .05, 20); sz.add(new T.HemisphereLight(0xf4efff, 0x6a5248, 2.5));
  const li = new T.DirectionalLight(0xfff1e2, 2.5); li.position.set(2.1, 2.7, -.55); li.target.position.set(0, .6, .1); li.castShadow = true; li.shadow.mapSize.set(2048, 2048); Object.assign(li.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: .5, far: 6 }); li.shadow.bias = -.0005; li.shadow.normalBias = .012; li.shadow.radius = 4; sz.add(li, li.target);
  const rand = new T.DirectionalLight(0xd9d0ff, .7); rand.position.set(.6, 1.4, 2.4); sz.add(rand);
  const boden = new T.Mesh(new T.LatheGeometry([[0, 0], [1.12, 0], [1.14, -.012], [1.12, -.03]].map((a) => new T.Vector2(...a)), 90), new T.MeshStandardMaterial({ color: 0x37333f, roughness: .9, side: T.DoubleSide })); boden.position.set(MITTE, 0, .12); boden.receiveShadow = true; sz.add(boden);
  bu = new Buehne(); return bu.bauen(sz).then(() => { bereit = true; });
}
const soll = () => ({ ...OK, ...(st.tab === 'sitzen' ? SITZEN[st.wahl][1] : st.tab === 'haende' ? HAENDE[st.wahl][1] : ((h) => ({ hoehe: h, schulter: Math.max(0, h - .775) * .45, ellbogen: Math.max(0, h - .755) * 4, knick: Math.max(0,   .695 - h) * 4, rund: .04 + Math.max(0,   .695 - h) * 6, lehn: .05 + Math.max(0,   .695 - h) * 2, blick: .3 + Math.max(0,   .695 - h) * 5 }))(st.h)) });
function kameraZiel() {
  const as = box.clientWidth / box.clientHeight, [, az, ho] = SICHT[st.sicht]; let c, r, w = az + st.dreh, h = ho;
  if (st.tab === 'haende') { c = A ? A.gelenk.clone().add(V(-.0, .0, -.035)) : V(.2, .75, 0); r = .155; w = 1.5 + (st.sicht === 'schraeg' ? .5 : st.sicht === 'vorn' ? 1.2 : 0) + st.dreh; h = .16; } else { c = V(.05, st.sicht === 'vorn' ? .77 : .72, .13); r = .90; }
  const f = Math.tan(13 * Math.PI / 180), b = st.tab === 'haende' ? r : mix(.60, .60, Math.abs(Math.cos(w))) , d = Math.max(r / f, b / (f * as)) * 1.02; return { c, d, w, h };
}
const zeige = () => { if (!raf) raf = requestAnimationFrame(bild); };
function groesse() { if (!D || !box.clientWidth || !box.clientHeight) return; ren.setSize(box.clientWidth, box.clientHeight, false); cam.aspect = box.clientWidth / box.clientHeight; cam.updateProjectionMatrix(); ka = null; zeige(); }
function bild(t) {
  raf = 0; if (!bereit || !D) return; const k = ruhig.matches ? 1 : Math.min(1, (t - t0) / 650), e = k * k * (3 - 2 * k); let weiter = k < 1;
  for (const q in zu) ist[q] = mix(von[q], zu[q], e); A = bu.figur(ist);
  const z = kameraZiel(); if (!ka || ruhig.matches) ka = z; else { const g = .16; let r = 0; for (const q of ['d', 'w', 'h']) { r += Math.abs(z[q] - ka[q]); ka[q] = mix(ka[q], z[q], g); } r += ka.c.distanceTo(z.c); ka.c.lerp(z.c, g); if (r > .002) weiter = true; }
  cam.position.set(ka.c.x + Math.sin(ka.w) * Math.cos(ka.h) * ka.d, ka.c.y + Math.sin(ka.h) * ka.d, ka.c.z + Math.cos(ka.w) * Math.cos(ka.h) * ka.d); cam.lookAt(ka.c); cam.updateMatrixWorld(); ren.render(sz, cam); marken(); if (st.tab === 'stand') messung();
  if (weiter) zeige();
}
const auf = (p) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * box.clientWidth, (1 - q.y) / 2 * box.clientHeight]; };
function marken() {
  const W = box.clientWidth, H = box.clientHeight, belegt = []; let s = '';
  const f = st.tab === 'stand' ? passt() !== 0 : st.wahl !== 'ok', farbe = f ? '#e39a6c' : '#b79dff';
  const zug = (P) => { s += `<polyline points="${P.map((p) => auf(p).map((v) => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${farbe}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 7"/>`; };
  if (st.tab !== 'haende') zug([A.schulter, A.ellbogen, A.gelenk].map((p) => p)); else zug([A.ellbogen, A.gelenk, A.knoechel].map((p) => p));
  pins.forEach(([wo, , , dx, dy], i) => { const el = $('.hal-pins').children[i], [x, y] = auf(A[wo]), b = el.offsetWidth, h = el.offsetHeight, vz = Math.sin(ka.w) < 0 ? -1 : 1, g = W < 520 ? .72 : 1.15; let px = Math.min(W - b - 8, Math.max(8, x + dx * vz * g - b / 2)), py = Math.min(H - h - 8, Math.max(62, y + dy * g - h / 2));
    for (const q of belegt) if (Math.abs(px - q[0]) < (b + q[2]) / 2 + 40 && Math.abs(py - q[1]) < h + 4) py = Math.min(H - h - 8, q[1] + h + 6); belegt.push([px, py, b]);
    el.style.transform = `translate(${px}px,${py}px)`; s += `<line x1="${x}" y1="${y}" x2="${px + b / 2}" y2="${py + h / 2}" stroke="var(--pin-linie)" stroke-opacity=".7" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="5" fill="${farbe}" stroke="#15131a" stroke-width="2"/>`; });
  $('.hal-linie').innerHTML = s;
}
const passt = () => (st.h > .79 ? 1 : st.h < .695 ? -1 : 0);
function messung() { const w = passt(), cm = Math.round(st.h * 100); $('output').textContent = cm + ' cm'; $('.hal-urteil').textContent = !w ? 'Passt: Unterarme fast waagerecht.' : w > 0 ? 'Zu hoch: Die Unterarme steigen an.' : 'Zu niedrig: Die Unterarme fallen ab.'; }

/* ---------- Ein Schritt der Lektion ---------- */
const gruppe = (q, L, akt, f) => { $(q).innerHTML = L.map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === akt}">${n}</button>`).join(''); $(q).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; f(b.dataset.k); const n = $(`${q} [data-k="${b.dataset.k}"]`); if (n) n.focus({ preventScroll: true }); }; };
function ui(neu = true) {
  const W = st.tab === 'sitzen' ? SITZEN : st.tab === 'haende' ? HAENDE : null;
  gruppe('.hal-sicht', Object.entries(SICHT).map(([k, v]) => [k, v[0]]), st.sicht, (k) => { st.sicht = k; st.dreh = 0; ui(false); });
  $('.hal-wahl').hidden = !W; if (W) { const x = $('.hal-wahl').scrollLeft; gruppe('.hal-wahl', Object.entries(W).map(([k, v]) => [k, v[0]]), st.wahl, (k) => { st.wahl = k; ui(); }); $('.hal-wahl').scrollLeft = x; }
  if (neu) {
    $('.hal-sag').innerHTML = W ? W[st.wahl][3] : `<div class="card hal-hoehe"><div><label for="hal-h">Höhe der Tasten</label><output for="hal-h"></output></div><input id="hal-h" type="range" min="64" max="88" step=".5" value="${st.h * 100}"><b class="hal-urteil" role="status"></b><p>Beispiel: 1,80 m große Person, Bank 44 cm hoch. Bei dir zählt der Unterarm, nicht die Zahl.</p></div>` + STAND;
    if (!W) $('#hal-h').oninput = (e) => { st.h = e.target.value / 100; von = zu = soll(); zeige(); };
    pins = W ? W[st.wahl][2] : [['kreuz', 'Sperre eingerastet', 0, 70, 46]]; $('.hal-pins').innerHTML = pins.map((p) => `<span class="hal-pin${p[2] ? ' f' : ''}">${p[1]}</span>`).join(''); von = { ...ist }; zu = soll(); t0 = performance.now();
  }
  zeige();
}
// host: leerer Kasten der Lektion, thema: sitzen, haende, stand oder tipps
export function schritt(host, thema) {
  if (thema === 'tipps') return tipps(host);
  host.innerHTML = '<div class="hal"><div class="hal-bild"><p class="hal-lade" role="status">Die Person nimmt gerade Platz …</p><svg class="hal-linie" aria-hidden="true"></svg><div class="hal-pins"></div><div class="hal-sicht" role="group" aria-label="Ansicht"></div></div><div class="hal-text"><div class="hal-wahl" role="group" aria-label="Beispiel"></div><div class="hal-sag" aria-live="polite"></div></div></div>';
  const ich = D = host.firstElementChild; box = $('.hal-bild'); Object.assign(st, { tab: thema, wahl: 'ok', dreh: 0, sicht: thema === 'stand' ? 'vorn' : thema === 'haende' ? 'seite' : 'schraeg' }); ka = null; ui();
  let zx = null; box.onpointerdown = (e) => { if (!e.target.closest('button')) { zx = e.clientX; box.setPointerCapture(e.pointerId); } }; box.onpointermove = (e) => { if (zx === null) return; st.dreh -= (e.clientX - zx) * .008; zx = e.clientX; zeige(); }; box.onpointerup = box.onpointercancel = () => { zx = null; };
  const ro = new ResizeObserver(groesse);
  (bau = bau || new Promise((r) => r(buehne()))).then(() => { if (D !== ich) return; $('.hal-lade').remove(); box.prepend(ren.domElement); ro.observe(box); groesse(); })
    .catch((e) => { bau = null; console.warn('Haltung', e); if (D === ich) $('.hal-lade').textContent = 'Die 3D-Ansicht lässt sich auf diesem Gerät gerade nicht zeigen. Der Text darunter hilft dir trotzdem.'; });
  return { stop() { ro.disconnect(); if (D === ich) { D = null; cancelAnimationFrame(raf); raf = 0; } } };
}
// Nur für den Test tools/haltung.py
export const test = { st, ui, bereit: () => bereit && !!D && !$('.hal-lade'), sofort() { von = zu; Object.assign(ist, zu); t0 = -1e6; ka = null; bild(1e9); return bu.winkel; }, gelenke: () => gelenke(bu) };
