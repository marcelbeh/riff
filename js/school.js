// RIFF.-Gitarrenschule: Musik zuerst, Theorie in Häppchen, Spiele statt Prüfungen.
import { MODULES, LESSONS, STATIONS, LEVELS, OPEN } from './lessons.js';
import { MicPitch, freqToMidi, noteName } from './pitch.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nn = (m) => { const x = noteName(m); return `${x.name}${x.octave}`; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const posMidi = (s, f) => OPEN[s] + f;

// ---------- Fortschritt, XP, Level ----------
const KEY = 'riff.school';
export const progress = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
  get(id) { return this.all()[id] || {}; },
  set(id, patch) { const a = this.all(); a[id] = { ...(a[id] || {}), ...patch }; localStorage.setItem(KEY, JSON.stringify(a)); }
};
export function xp() { return Number(localStorage.getItem('riff.xp')) || 0; }
function addXp(n) { localStorage.setItem('riff.xp', String(xp() + n)); return xp(); }
export function level(x = xp()) {
  let i = 0;
  while (i + 1 < LEVELS.length && x >= LEVELS[i + 1][0]) i++;
  const [from, name] = LEVELS[i];
  const next = LEVELS[i + 1];
  return { nr: i + 1, name, from, to: next ? next[0] : null, pct: next ? (x - from) / (next[0] - from) : 1 };
}
const order = MODULES.flatMap((m) => m.lessons);
export function nextLesson() {
  const p = progress.all();
  const id = order.find((x) => !p[x] || !p[x].done) || null;
  return id ? { id, ...LESSONS[id] } : null;
}

// ---------- Gitarrenklang (Karplus-Strong) ----------
const cache = new Map();
function pluckBuffer(ctx, midi) {
  const key = `${ctx.sampleRate}:${midi}`;
  if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate;
  const period = sr / (440 * 2 ** ((midi - 69) / 12));
  const len = Math.floor(sr * 2.2);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const N = Math.floor(period);
  const frac = period - N + 0.5; // Allpass gleicht die Tiefpass-Verzögerung aus → exakte Tonhöhe
  const c = (1 - frac) / (1 + frac);
  const ring = new Float32Array(N);
  let prev = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; ring[i] = 0.55 * r + 0.45 * prev; prev = ring[i]; }
  const decay = midi < 40 ? 0.9992 : 0.9985;
  let idx = 0, apIn = 0, apOut = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx];
    const lp = decay * 0.5 * (a + ring[(idx + 1) % N]);
    const out = c * lp + apIn - c * apOut;
    apIn = lp; apOut = out;
    ring[idx] = out;
    d[i] = a;
    idx = (idx + 1) % N;
  }
  const fade = Math.floor(sr * 0.08);
  for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
  cache.set(key, buf);
  return buf;
}

export class Guitar {
  constructor(getCtx) { this.getCtx = getCtx; this.nodes = []; this.timers = []; }
  get ctx() { return this.getCtx(); }
  stop() {
    this.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* schon beendet */ } });
    this.timers.forEach(clearTimeout);
    this.nodes = []; this.timers = [];
  }
  note(midi, t, { dur = 1.6, gain = 0.5, bend = 0, bendAt = 0.35, bendTime = 0.28, dest } = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = pluckBuffer(ctx, midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.08);
    if (bend) {
      src.playbackRate.setValueAtTime(1, t + bendAt);
      src.playbackRate.linearRampToValueAtTime(2 ** (bend / 12), t + bendAt + bendTime);
    }
    src.connect(g).connect(dest || ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.6);
    this.nodes.push(src);
    if (this.nodes.length > 200) this.nodes.splice(0, 100);
  }
  at(t, fn) { this.timers.push(setTimeout(fn, Math.max(0, (t - this.ctx.currentTime) * 1000))); }
  // plant ein Beispiel ab Zeitpunkt t, liefert das Ende; onNote(index) zum Mitleuchten
  sched(item, t, onNote) {
    const gapOf = (k) => (Array.isArray(item.gap) ? item.gap[k] ?? 0.4 : item.gap || 0.4);
    let end = t;
    if (item.bend) { this.note(item.bend[0], t, { bend: item.bend[1], dur: 2 }); if (onNote) this.at(t, () => onNote(0)); end = t + 2.1; }
    else if (item.bends) { item.bends.forEach(([m, b], k) => { this.note(m, t + k * 2.4, { bend: b, dur: 2 }); if (onNote) this.at(t + k * 2.4, () => onNote(k)); }); end = t + item.bends.length * 2.4; }
    else if (item.chord) { item.chord.forEach((m, i) => this.note(m, t + i * 0.03, { gain: 0.4, dur: 2 })); if (onNote) this.at(t, () => onNote(0)); end = t + 1.6; }
    else if (item.chords) {
      let x = t;
      item.chords.forEach((ch, k) => { ch.forEach((m, i) => this.note(m, x + i * 0.025, { gain: 0.36, dur: 0.9 })); if (onNote) this.at(x, () => onNote(k)); x += gapOf(k); });
      end = x;
    } else if (item.seq) {
      let x = t;
      item.seq.forEach((m, k) => { this.note(m, x, { dur: Math.max(0.5, gapOf(k) * 1.6) }); if (onNote) this.at(x, () => onNote(k)); x += gapOf(k); });
      end = x;
    }
    if (item.then) end = this.sched(item.then, end + 0.15, null);
    return end;
  }
  play(item, onNote, onEnd) {
    this.stop();
    const end = this.sched(item, this.ctx.currentTime + 0.06, onNote);
    if (onEnd) this.at(end + 0.2, onEnd);
    return end;
  }
  ding() { const t = this.ctx.currentTime + 0.02; [72, 76, 79].forEach((m, i) => this.note(m, t + i * 0.06, { gain: 0.22, dur: 0.6 })); }
}

// ---------- Groove (Drums, Bass, Akkorde) für die Jam-Station ----------
class Groove {
  constructor(guitar) { this.g = guitar; this.on = false; }
  get ctx() { return this.g.ctx; }
  noise() {
    if (!this._noise) {
      const ctx = this.ctx;
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this._noise = b;
    }
    return this._noise;
  }
  kick(t) {
    const ctx = this.ctx; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.32);
  }
  hit(t, freq, len, gain) {
    const ctx = this.ctx; const s = ctx.createBufferSource(); s.buffer = this.noise();
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + len + 0.02);
  }
  start(spec, onBeat) {
    this.stop();
    const ctx = this.ctx;
    this.out = ctx.createGain(); this.out.gain.value = 0.55; this.out.connect(ctx.destination);
    this.on = true; this.beat = 0; this.next = ctx.currentTime + 0.1;
    const spb = 60 / spec.bpm;
    this.timer = setInterval(() => {
      while (this.on && this.next < ctx.currentTime + 0.15) {
        const t = this.next;
        const bar = spec.bars[Math.floor(this.beat / 4) % spec.bars.length];
        const b = this.beat % 4;
        if (b === 0 || b === 2) this.kick(t);
        if (b === 1 || b === 3) this.hit(t, 1800, 0.14, 0.45);
        this.hit(t, 7000, 0.04, 0.16); this.hit(t + spb / 2, 7000, 0.03, 0.09);
        if (b === 0) bar.chord.forEach((m, i) => this.g.note(m, t + i * 0.02, { gain: 0.12, dur: spb * 3.5, dest: this.out }));
        bar.bass.filter(([pos]) => Math.floor(pos) === b).forEach(([pos, m]) => this.g.note(m, t + (pos - b) * spb, { gain: 0.75, dur: spb * 0.9, dest: this.out }));
        if (onBeat) this.g.at(t, () => onBeat(b));
        this.beat++;
        this.next += spb;
      }
    }, 25);
  }
  stop() { this.on = false; clearInterval(this.timer); if (this.out) { try { this.out.disconnect(); } catch (e) { /* ok */ } this.out = null; } }
}

// ---------- Griffbrett ----------
function board(el, { frets: [from, to], dots = [], tap = false, strings }) {
  const showOpen = from === 0;
  const first = showOpen ? 1 : from;
  const cols = to - first + 1;
  const left = showOpen ? 64 : 40;
  const fw = Math.max(48, Math.min(78, 760 / cols));
  const W = left + cols * fw + 24;
  const top = 26, sg = 30;
  const H = top + sg * 5 + 46;
  const sy = (s) => top + (s - 1) * sg;
  const fx = (f) => (f === 0 ? left - 26 : left + (f - first) * fw + fw / 2);
  let svg = `<svg class="fb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Griffbrett">`;
  [3, 5, 7, 9, 15].forEach((f) => { if (f >= first && f <= to) svg += `<circle cx="${fx(f)}" cy="${sy(3.5)}" r="6" class="fb-inlay"/>`; });
  if (12 >= first && 12 <= to) svg += `<circle cx="${fx(12)}" cy="${sy(2.5)}" r="6" class="fb-inlay"/><circle cx="${fx(12)}" cy="${sy(4.5)}" r="6" class="fb-inlay"/>`;
  for (let i = 0; i <= cols; i++) { const x = left + i * fw; svg += `<line x1="${x}" y1="${sy(1) - 4}" x2="${x}" y2="${sy(6) + 4}" class="${showOpen && i === 0 ? 'fb-nut' : 'fb-fret'}"/>`; }
  for (let s = 1; s <= 6; s++) {
    const dim = strings && !strings.includes(s);
    svg += `<line x1="${showOpen ? left - 40 : left}" y1="${sy(s)}" x2="${left + cols * fw}" y2="${sy(s)}" class="fb-string${dim ? ' dim' : ''}" style="stroke-width:${0.8 + s * 0.35}"/>`;
    svg += `<text x="${showOpen ? 12 : 14}" y="${sy(s) + 4}" class="fb-sname">${['e', 'B', 'G', 'D', 'A', 'E'][s - 1]}</text>`;
  }
  for (let f = first; f <= to; f++) svg += `<text x="${fx(f)}" y="${H - 12}" class="fb-num">${f}</text>`;
  if (tap) {
    for (let s = 1; s <= 6; s++) {
      if (strings && !strings.includes(s)) continue;
      for (let f = from; f <= to; f++) {
        const x = f === 0 ? left - 44 : left + (f - first) * fw;
        svg += `<rect class="fb-hit" data-s="${s}" data-f="${f}" x="${x}" y="${sy(s) - sg / 2}" width="${f === 0 ? 40 : fw}" height="${sg}"/>`;
      }
    }
  }
  svg += '<g class="fb-layer"></g><defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#D99A45"/></marker></defs></svg>';
  el.innerHTML = svg;
  const layer = el.querySelector('.fb-layer');
  const items = [];
  function add(d) {
    const x = fx(d.f), y = sy(d.s);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', `fb-dot ${d.c || 'note'}`);
    let inner = '';
    if (d.bend) inner += `<path d="M${x + 12} ${y - 6} q 12 -3 13 -15" class="fb-bend" marker-end="url(#arr)"/><text x="${x + 30}" y="${y - 16}" class="fb-bendlbl">${esc(d.bend)}</text>`;
    inner += `<circle cx="${x}" cy="${y}" r="${d.c === 'ghost' ? 6 : 13}"/>${d.t && d.c !== 'ghost' ? `<text x="${x}" y="${y + 4.5}">${esc(d.t)}</text>` : ''}`;
    g.innerHTML = inner;
    layer.appendChild(g);
    const it = { d, g, midi: posMidi(d.s, d.f) };
    items.push(it);
    return it;
  }
  dots.forEach(add);
  return {
    el, items, add,
    clear() { layer.innerHTML = ''; items.length = 0; },
    hot(fn) { items.forEach((it) => it.g.classList.toggle('hot', !!fn(it))); },
    pulse(it) { it.g.classList.remove('pop'); void it.g.getBBox(); it.g.classList.add('pop'); }
  };
}

// ---------- Konfetti ----------
function confetti() {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const cols = ['#D99A45', '#E8E4DC', '#8FA083', '#B87C33'];
  const ps = Array.from({ length: 130 }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 3, c: pick(cols), a: Math.random() * 6 }));
  const t0 = performance.now();
  (function f(now) {
    const k = (now - t0) / 1800;
    g.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach((p) => { p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.a += 0.2; g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); });
    if (k < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
}

// ---------- Ohr-Duell: Runden erzeugen ----------
const SCALE = [45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72];
function makeRound(kind) {
  if (kind === 'steps') {
    const a = 43 + Math.floor(Math.random() * 25);
    const big = Math.random() < 0.5;
    return { audio: { seq: [a, a + (big ? 2 : 1)], gap: 0.6 }, options: ['Kleiner Schritt', 'Großer Schritt'], correct: big ? 1 : 0, why: big ? 'Ganzton – zwei Bünde.' : 'Halbton – ein Bund.' };
  }
  if (kind === 'bend') {
    const m = pick([62, 67, 64, 69]);
    const ok = Math.random() < 0.5;
    const amt = ok ? 2 : pick([1.45, 1.55, 1.65]);
    return { audio: { bend: [m, amt] }, options: ['Singt', 'Jault'], correct: ok ? 0 : 1, why: ok ? 'Genau auf dem Zielton.' : `Zu wenig gezogen – es fehlten etwa ${Math.round((2 - amt) * 100)} Cent.` };
  }
  if (kind === 'octave') {
    const a = 43 + Math.floor(Math.random() * 14);
    const yes = Math.random() < 0.5;
    const b = yes ? a + 12 : a + pick([7, 10, 11, 13, 5]);
    return { audio: { seq: [a, b], gap: 0.55, then: { chord: [a, b] } }, options: ['Oktave', 'Anderer Ton'], correct: yes ? 0 : 1, why: yes ? 'Derselbe Ton, eine Etage höher.' : 'Klingt zusammen nicht wie ein Ton – keine Oktave.' };
  }
  const len = 4 + Math.floor(Math.random() * 2);
  let i = 5 + Math.floor(Math.random() * 5);
  const seq = [];
  for (let k = 0; k < len - 1; k++) { seq.push(SCALE[i]); i = Math.max(0, Math.min(SCALE.length - 1, i + pick([-2, -1, -1, 1, 1, 2]))); }
  const home = Math.random() < 0.5;
  const last = home ? pick([57, 69, 45]) : pick([60, 62, 64, 67, 55]);
  seq.push(last);
  return { audio: { seq, gap: [...seq.slice(1).map(() => 0.26), 0.9] }, options: ['Kommt nach Hause', 'Bleibt offen'], correct: home ? 0 : 1, why: home ? `Endet auf A (${nn(last)}) – fühlt sich fertig an.` : `Endet auf ${nn(last)} – klingt nach „Fortsetzung folgt“.` };
}

// ---------- Übersicht ----------
export function renderSchool(main) {
  const p = progress.all();
  const nx = nextLesson();
  const lv = level();
  main.innerHTML = `<div class="wrap">
    <div class="page-head"><div><div class="sub">Musik zuerst. Theorie in Häppchen.</div><h1>Gitarrenschule</h1></div></div>
    <section class="card lv-card">
      <div class="lv-badge mono">${lv.nr}</div>
      <div style="flex:1;min-width:0"><div class="lv-name">${esc(lv.name)}</div>
        <div class="lv-bar"><i style="width:${Math.round(lv.pct * 100)}%"></i></div>
        <div class="muted mono" style="font-size:12px;margin-top:6px">${xp()} XP${lv.to ? ` · noch ${lv.to - xp()} bis Level ${lv.nr + 1}` : ' · höchstes Level!'}</div></div>
    </section>
    ${nx ? `<a class="card school-next" href="#/schule/${nx.id}">
      <div style="min-width:0"><div class="k">${p[nx.id] && p[nx.id].station ? 'WEITERMACHEN' : 'NÄCHSTE SESSION'}</div><h2>${esc(nx.title)}</h2><div class="muted" style="font-size:14px;margin-top:4px">${esc(nx.teaser)} · ca. ${nx.minutes} Min</div></div>
      <span class="btn amber">Los geht’s ▶</span></a>` : '<section class="card"><h2 style="margin:0">Alles geschafft, was es bisher gibt! 🎸</h2><p class="muted">Neue Sessions kommen nach und nach dazu.</p></section>'}
    <div class="modules">${MODULES.map((m) => `<section class="card module">
      <div class="mod-hd"><span class="mod-nr mono">${String(m.nr).padStart(2, '0')}</span><div style="min-width:0"><h2>${esc(m.title)}</h2><div class="muted" style="font-size:13px;margin-top:2px">${esc(m.sub)}</div></div></div>
      ${m.lessons.map((id) => {
        const L = LESSONS[id];
        const st = p[id] || {};
        const stars = st.stars || 0;
        return `<a class="lesson-row ${st.done ? 'done' : ''}" href="#/schule/${id}"><span class="ls">${st.done ? '✓' : '▶'}</span><div style="min-width:0;flex:1"><div class="t">${esc(L.title)}</div><div class="s">${esc(L.teaser)}</div></div><span class="stars" aria-label="${stars} von 3 Sternen">${[1, 2, 3].map((k) => `<i class="${k <= stars ? 'on' : ''}">★</i>`).join('')}</span></a>`;
      }).join('')}
      ${(m.planned || []).map((t) => `<div class="lesson-row planned"><span class="ls"></span><div style="flex:1"><div class="t">${esc(t)}</div></div><span class="m">bald</span></div>`).join('')}
    </section>`).join('')}</div>
  </div>`;
}

// ---------- Session-Player ----------
export function renderLesson(main, id, { getCtx, toast }) {
  const L = LESSONS[id];
  if (!L) { location.replace('#/schule'); return () => {}; }
  const guitar = new Guitar(getCtx);
  const groove = new Groove(guitar);
  let mic = null;
  let timers = [];
  const saved = progress.get(id);
  let si = Math.min(saved.station || 0, STATIONS.length - 1);
  let earned = 0;
  let starsFromEar = saved.stars || 0;

  function stopAll() {
    guitar.stop(); groove.stop();
    if (mic) { mic.stop(); mic = null; }
    timers.forEach(clearInterval); timers = [];
  }
  function gain(n, why) {
    earned += n;
    addXp(n);
    const chip = main.querySelector('#xpChip');
    if (chip) { chip.textContent = `+${earned} XP`; chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }
    if (why) toast(`+${n} XP · ${why}`);
  }

  function draw() {
    stopAll();
    progress.set(id, { station: si });
    const [key] = STATIONS[si];
    const st = L.stations[key];
    const last = si === STATIONS.length - 1;
    main.innerHTML = `<div class="wrap lesson">
      <div class="lesson-top">
        <a class="round" href="#/schule" aria-label="Zur Übersicht"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 5l-7 7 7 7"/></svg></a>
        <div style="min-width:0;flex:1"><div class="muted" style="font-size:12px">${esc(MODULES.find((m) => m.lessons.includes(id)).title)}</div><div class="lesson-title">${esc(L.title)}</div></div>
        <span class="xp-chip mono" id="xpChip">${earned ? `+${earned} XP` : `${xp()} XP`}</span>
      </div>
      <ol class="path" aria-label="Stationen">${STATIONS.map(([k, n], i) => `<li class="${i < si ? 'past' : i === si ? 'now' : ''}"><button data-go="${i}"><span class="dot"></span><span class="nm">${n}</span></button></li>`).join('')}</ol>
      <section class="card station st-${key}" id="st"></section>
      <div class="lesson-nav">
        <button class="btn" id="prev" ${si === 0 ? 'disabled' : ''}>Zurück</button>
        <button class="btn amber" id="next">${last ? 'Session beenden 🎸' : `Weiter: ${STATIONS[si + 1][1]} →`}</button>
      </div>
    </div>`;
    const box = main.querySelector('#st');
    ({ hook, story, hunt, ear, play, jam })[key](box, st);
    main.querySelector('#prev').onclick = () => { if (si > 0) { si--; draw(); } };
    main.querySelector('#next').onclick = () => {
      if (last) { finish(); return; }
      si++; draw();
      main.querySelector('.lesson').scrollIntoView({ block: 'start' });
    };
    main.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { si = Number(b.dataset.go); draw(); }; });
  }

  function finish() {
    const wasDone = progress.get(id).done;
    if (!wasDone) gain(50);
    progress.set(id, { done: true, station: 0, stars: Math.max(progress.get(id).stars || 0, starsFromEar), doneAt: Date.now() });
    stopAll();
    confetti();
    guitar.ding();
    const lv = level();
    const nx = nextLesson();
    main.querySelector('#st').innerHTML = `<div class="finish">
      <div class="big">🎸</div><h2>Session geschafft!</h2>
      <p class="step-text">${wasDone ? 'Wiederholung zählt – so wird’s automatisch.' : `+${earned} XP in dieser Session.`} Du bist <b>${esc(lv.name)}</b> (Level ${lv.nr}).</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn amber" href="#/schule">Zur Übersicht</a>${nx ? `<a class="btn" href="#/schule/${nx.id}">Nächste Session ▶</a>` : ''}</div></div>`;
    main.querySelector('.lesson-nav').hidden = true;
    main.querySelectorAll('.path li').forEach((li) => { li.className = 'past'; });
  }

  // ----- 1 · Hör mal -----
  function hook(box, st) {
    box.innerHTML = `<div class="hook">
      <button class="hook-play" id="hp" aria-label="Abspielen"><span>▶</span></button>
      <p class="hook-line">${st.line}</p></div>
      <div class="fb-wrap" id="fb"></div>`;
    const b = board(box.querySelector('#fb'), { frets: st.board.frets, dots: st.board.dots });
    const btn = box.querySelector('#hp');
    const go = () => {
      btn.classList.add('on');
      guitar.play(st.play, (k) => {
        const m = st.play.seq ? st.play.seq[k] : st.play.chords ? st.play.chords[k] : st.play.bends ? st.play.bends[k][0] : st.play.bend ? st.play.bend[0] : null;
        b.hot((it) => (Array.isArray(m) ? m.includes(it.midi) : it.midi === m));
      }, () => { btn.classList.remove('on'); b.hot(() => false); });
    };
    btn.onclick = go;
    b.items.forEach((it) => { it.g.onclick = () => { guitar.play({ seq: [it.midi] }); b.pulse(it); }; });
    setTimeout(go, 350);
  }

  // ----- 2 · Kapiert (Coach in Häppchen) -----
  function story(box, st) {
    let k = 0;
    box.innerHTML = '<div class="chat" id="chat"></div><div class="fb-wrap" id="fb" hidden></div><div class="chat-next"><span class="muted mono" id="cnt"></span><button class="btn amber" id="aha">Aha! →</button></div>';
    const chat = box.querySelector('#chat');
    const fbEl = box.querySelector('#fb');
    let b = null;
    let hasBoard = false;
    function show() {
      const s = st[k];
      box.querySelector('#cnt').textContent = `${k + 1} / ${st.length}`;
      chat.querySelectorAll('.bubble').forEach((x) => x.classList.add('old'));
      const div = document.createElement('div');
      div.className = 'bubble';
      div.innerHTML = `<span class="coach mono">RIFF</span><p>${s.say}</p>${s.play ? '<button class="mini-play">▶ anhören</button>' : ''}`;
      chat.appendChild(div);
      hasBoard = !!s.board;
      if (s.board) {
        fbEl.hidden = false;
        b = board(fbEl, { frets: s.board.frets, dots: s.board.dots });
        b.items.forEach((it) => { it.g.onclick = () => { guitar.play(it.d.bend ? { bend: [it.midi, it.d.bend === '¼' ? 0.5 : it.d.bend === '½' ? 1 : 2] } : { seq: [it.midi] }); b.pulse(it); }; });
      }
      const playIt = () => guitar.play(s.play, (i) => {
        if (!b || !hasBoard) return;
        const m = s.play.seq ? s.play.seq[i] : s.play.chord || (s.play.bend && s.play.bend[0]);
        b.hot((it) => (Array.isArray(m) ? m.includes(it.midi) : it.midi === m));
      }, () => b && b.hot(() => false));
      const mp = div.querySelector('.mini-play');
      if (mp) { mp.onclick = playIt; setTimeout(playIt, 250); }
      const aha = box.querySelector('#aha');
      if (k === st.length - 1) { aha.textContent = 'Alles klar ✓'; aha.onclick = () => { gain(10, 'Theorie kapiert'); main.querySelector('#next').click(); }; }
    }
    box.querySelector('#aha').onclick = () => { if (k < st.length - 1) { k++; show(); } };
    show();
  }

  // ----- 3 · Griffbrett-Jagd -----
  function hunt(box, st) {
    let r = 0, found = [], misses = 0;
    const t0 = performance.now();
    box.innerHTML = `<div class="game-hd"><span class="mono" id="hRound"></span><span class="mono" id="hTime">0,0 s</span></div>
      <p class="hunt-say" id="hSay"></p><div class="hunt-tools"><button class="btn soft" id="hAudio" hidden>▶ nochmal hören</button><span class="muted" id="hLeft"></span></div>
      <div class="fb-wrap tap" id="fb"></div>`;
    const b = board(box.querySelector('#fb'), { frets: st.frets, tap: true, strings: st.strings });
    const timer = setInterval(() => { const el = box.querySelector('#hTime'); if (el) el.textContent = `${((performance.now() - t0) / 1000).toFixed(1).replace('.', ',')} s`; }, 100);
    timers.push(timer);
    function round() {
      const R = st.rounds[r];
      found = [];
      b.clear();
      (R.show || []).forEach((d) => b.add(d));
      box.querySelector('#hRound').textContent = `Runde ${r + 1} / ${st.rounds.length}`;
      box.querySelector('#hSay').innerHTML = R.say;
      box.querySelector('#hLeft').textContent = R.find.length > 1 ? `${R.find.length} zu finden` : '';
      const ab = box.querySelector('#hAudio');
      const snd = R.audio ? { seq: [R.audio] } : R.audioBend ? { bend: R.audioBend } : null;
      ab.hidden = !snd;
      if (snd) { ab.onclick = () => guitar.play(snd); setTimeout(() => guitar.play(snd), 300); }
    }
    box.querySelector('#fb').addEventListener('click', (e) => {
      const h = e.target.closest('.fb-hit');
      if (!h || r >= st.rounds.length) return;
      const s = Number(h.dataset.s), f = Number(h.dataset.f);
      const R = st.rounds[r];
      const hit = R.find.some(([a, c]) => a === s && c === f);
      if (hit && !found.some(([a, c]) => a === s && c === f)) {
        found.push([s, f]);
        guitar.play({ seq: [posMidi(s, f)] });
        b.pulse(b.add({ s, f, t: noteName(posMidi(s, f)).name, c: 'target' }));
        const left = R.find.length - found.length;
        box.querySelector('#hLeft').textContent = left ? `noch ${left}` : '';
        if (!left) {
          r++;
          if (r < st.rounds.length) setTimeout(round, 700);
          else {
            clearInterval(timer);
            const secs = (performance.now() - t0) / 1000;
            const best = progress.get(id).huntBest;
            const record = !best || secs < best;
            if (record) progress.set(id, { huntBest: secs });
            const pts = Math.max(10, 30 - misses * 3);
            gain(pts);
            guitar.ding();
            setTimeout(() => {
              box.querySelector('#hSay').innerHTML = `<b>Alle gefunden!</b> ${secs.toFixed(1).replace('.', ',')} s${misses ? ` · ${misses} Fehlgriff${misses > 1 ? 'e' : ''}` : ' · ohne Fehlgriff!'}${record ? ' · <span class="amber">Neuer Rekord!</span>' : ` · Rekord: ${best.toFixed(1).replace('.', ',')} s`} · +${pts} XP`;
              box.querySelector('#hLeft').innerHTML = '<button class="btn soft" id="again">Nochmal auf Zeit</button>';
              box.querySelector('#again').onclick = () => draw();
            }, 400);
          }
        }
      } else if (!hit) {
        misses++;
        guitar.play({ seq: [posMidi(s, f)] });
        const it = b.add({ s, f, t: noteName(posMidi(s, f)).name, c: 'miss' });
        setTimeout(() => it.g.remove(), 700);
      }
    });
    round();
  }

  // ----- 4 · Ohr-Duell -----
  function ear(box, st) {
    const rounds = Array.from({ length: st.rounds }, () => makeRound(pick(st.kinds)));
    let r = 0, score = 0, streak = 0, best = 0, locked = false;
    box.innerHTML = `<div class="game-hd"><span class="mono" id="eRound"></span><span class="mono streak" id="eStreak"></span></div>
      <h2 class="ear-title">${esc(st.title)}</h2>
      <button class="ear-play" id="ePlay"><span>▶</span>Nochmal anhören</button>
      <div class="ear-opts" id="eOpts"></div><p class="ear-why" id="eWhy"></p>
      <div class="ear-dots">${rounds.map(() => '<i></i>').join('')}</div>`;
    const dots = [...box.querySelectorAll('.ear-dots i')];
    function show() {
      const R = rounds[r];
      locked = false;
      box.querySelector('#eRound').textContent = `Runde ${r + 1} / ${rounds.length}`;
      box.querySelector('#eStreak').textContent = streak >= 2 ? `🔥 ${streak} in Folge` : '';
      box.querySelector('#eWhy').textContent = '';
      box.querySelector('#eOpts').innerHTML = R.options.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join('');
      box.querySelector('#ePlay').onclick = () => guitar.play(R.audio);
      setTimeout(() => guitar.play(R.audio), 300);
      box.querySelectorAll('[data-o]').forEach((b) => {
        b.onclick = () => {
          if (locked) return;
          locked = true;
          const ok = Number(b.dataset.o) === R.correct;
          b.classList.add(ok ? 'ok' : 'no');
          if (!ok) box.querySelector(`[data-o="${R.correct}"]`).classList.add('ok');
          dots[r].className = ok ? 'ok' : 'no';
          if (ok) { score++; streak++; best = Math.max(best, streak); guitar.ding(); } else streak = 0;
          box.querySelector('#eWhy').innerHTML = `<b>${ok ? pick(['Genau!', 'Treffer!', 'Gutes Ohr!', 'Yes!']) : 'Knapp daneben.'}</b> ${esc(R.why)}`;
          setTimeout(() => {
            r++;
            if (r < rounds.length) { show(); return; }
            const stars = score >= rounds.length ? 3 : score >= rounds.length - 2 ? 2 : score >= rounds.length / 2 ? 1 : 0;
            starsFromEar = Math.max(starsFromEar, stars);
            const pts = score * 3;
            gain(pts);
            if (stars === 3) confetti();
            box.innerHTML = `<div class="finish"><div class="stars big-stars">${[1, 2, 3].map((k) => `<i class="${k <= stars ? 'on' : ''}">★</i>`).join('')}</div>
              <h2>${score} von ${rounds.length} richtig</h2><p class="step-text">Beste Serie: ${best} · +${pts} XP</p>
              <button class="btn" id="again">Neue Runde</button></div>`;
            box.querySelector('#again').onclick = () => draw();
          }, ok ? 1100 : 2000);
        };
      });
    }
    show();
  }

  // ----- 5 · Dein Einsatz (Mikrofon) -----
  function play(box, st) {
    let k = 0, recent = [], lastWrong = 0;
    box.innerHTML = `<p class="hook-line" style="font-size:20px">${st.line}</p>
      <div class="targets">${st.targets.map((t, i) => `<div class="tg ${i === 0 ? 'now' : ''}" data-t="${i}"><b class="mono">${esc(nn(t.midi))}</b><span>${esc(t.label)}</span></div>`).join('')}</div>
      <div class="heard"><span class="mic-dot" id="mDot"></span><span id="heard">Mikrofon aus</span><span class="grow"></span><button class="btn soft" id="hint">▶ Vorspielen</button><button class="btn amber" id="micOn">Mikrofon starten</button></div>
      <p class="muted" style="font-size:12px;margin:0">Kein Mikrofon zur Hand? Einfach weiter – du kannst jederzeit zurückkommen.</p>`;
    const tgs = [...box.querySelectorAll('.tg')];
    const heard = box.querySelector('#heard');
    const mark = () => tgs.forEach((t, j) => { t.classList.toggle('ok', j < k); t.classList.toggle('now', j === k); });
    box.querySelector('#hint').onclick = () => { if (k < st.targets.length) guitar.play({ seq: [st.targets[k].midi] }); };
    const btn = box.querySelector('#micOn');
    btn.onclick = async () => {
      if (mic) { mic.stop(); mic = null; btn.textContent = 'Mikrofon starten'; box.querySelector('#mDot').classList.remove('on'); heard.textContent = 'Mikrofon aus'; return; }
      mic = new MicPitch((res, t) => {
        if (k >= st.targets.length) return;
        if (!res || res.clarity < 0.75) { recent = []; return; }
        recent.push(freqToMidi(res.freq));
        if (recent.length > 6) recent.shift();
        if (recent.length < 5 || Math.max(...recent) - Math.min(...recent) > 0.35) return;
        const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const target = st.targets[k].midi;
        const cents = Math.round((avg - target) * 100);
        if (Math.abs(cents) <= 40) {
          heard.innerHTML = `<b class="olive">${esc(nn(Math.round(avg)))} – ${pick(['sitzt!', 'perfekt!', 'genau der!', 'yes!'])}</b>`;
          k++; recent = []; mark();
          if (k >= st.targets.length) {
            mic.stop(); mic = null;
            box.querySelector('#mDot').classList.remove('on');
            gain(25, 'alles getroffen');
            confetti();
            heard.innerHTML = '<b class="olive">Alles getroffen! 🎸</b> Jetzt wird gejammt.';
            btn.textContent = 'Nochmal';
            btn.onclick = () => draw();
          }
        } else if (t - lastWrong > 900) {
          lastWrong = t;
          const off = Math.round(avg - target);
          heard.innerHTML = `Gehört: <b>${esc(nn(Math.round(avg)))}</b> – ${off === 0 ? (cents > 0 ? 'etwas zu hoch' : 'etwas zu tief') : Math.abs(off) === 12 ? 'eine Oktave daneben' : `${Math.abs(off)} ${Math.abs(off) === 1 ? 'Bund' : 'Bünde'} zu ${off > 0 ? 'hoch' : 'tief'}`}`;
        }
      });
      try {
        await mic.start(localStorage.getItem('riff.mic') || undefined);
        btn.textContent = 'Stoppen';
        box.querySelector('#mDot').classList.add('on');
        heard.textContent = 'Hört zu … spiel den markierten Ton';
      } catch (e) {
        mic = null;
        heard.textContent = e && e.name === 'NotAllowedError' ? 'Mikrofon nicht erlaubt – in den Browser-Einstellungen freigeben.' : 'Mikrofon nicht verfügbar.';
      }
    };
  }

  // ----- 6 · Jam -----
  function jam(box, st) {
    let bpm = st.groove.bpm;
    box.innerHTML = `<p class="hook-line" style="font-size:20px">${st.line}</p>
      <div class="jam-bar"><button class="hook-play small" id="jGo" aria-label="Groove starten"><span>▶</span></button>
        <div class="beats" id="jBeats"><i></i><i></i><i></i><i></i></div>
        <div class="zoom"><button id="jDn" aria-label="Langsamer">−</button><span class="mono" id="jBpm">${bpm} BPM</span><button id="jUp" aria-label="Schneller">+</button></div>
        <span class="grow"></span><button class="btn soft" id="jMic">🎤 Töne mitleuchten</button></div>
      <div class="fb-wrap" id="fb"></div>
      <div class="label" style="margin-top:4px">Challenges – antippen, wenn geschafft</div>
      <div class="chal">${st.challenges.map((c, i) => `<button data-c="${i}">${esc(c)}</button>`).join('')}</div>`;
    const b = board(box.querySelector('#fb'), { frets: st.board.frets, dots: st.board.dots });
    b.items.forEach((it) => { it.g.onclick = () => { guitar.note(it.midi, guitar.ctx.currentTime + 0.01); b.pulse(it); }; });
    const beats = [...box.querySelectorAll('#jBeats i')];
    const goBtn = box.querySelector('#jGo');
    const start = () => groove.start({ ...st.groove, bpm }, (k) => beats.forEach((d, j) => d.classList.toggle('on', j === k)));
    goBtn.onclick = () => {
      if (groove.on) { groove.stop(); goBtn.classList.remove('on'); goBtn.innerHTML = '<span>▶</span>'; beats.forEach((d) => d.classList.remove('on')); }
      else { start(); goBtn.classList.add('on'); goBtn.innerHTML = '<span>❚❚</span>'; }
    };
    const setBpm = (v) => { bpm = Math.max(50, Math.min(140, v)); box.querySelector('#jBpm').textContent = `${bpm} BPM`; if (groove.on) start(); };
    box.querySelector('#jDn').onclick = () => setBpm(bpm - 4);
    box.querySelector('#jUp').onclick = () => setBpm(bpm + 4);
    const done = new Set();
    box.querySelectorAll('[data-c]').forEach((c) => {
      c.onclick = () => {
        if (done.has(c.dataset.c)) return;
        done.add(c.dataset.c);
        c.classList.add('ok');
        guitar.ding();
        gain(5);
        if (done.size === st.challenges.length) { confetti(); toast('Alle Challenges geschafft!'); }
      };
    });
    const micBtn = box.querySelector('#jMic');
    let hold = 0;
    micBtn.onclick = async () => {
      if (mic) { mic.stop(); mic = null; micBtn.classList.remove('on'); b.hot(() => false); return; }
      mic = new MicPitch((res, t) => {
        if (res && res.clarity > 0.8) { const m = Math.round(freqToMidi(res.freq)); b.hot((it) => it.midi === m); hold = t; }
        else if (t - hold > 350) b.hot(() => false);
      });
      try { await mic.start(localStorage.getItem('riff.mic') || undefined); micBtn.classList.add('on'); } catch (e) { mic = null; toast('Mikrofon nicht verfügbar.'); }
    };
  }

  draw();
  return stopAll;
}
