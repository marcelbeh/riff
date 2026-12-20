// Zwei Kurse mit demselben Ablauf: Gitarrenschule („Slow Dancing in a Burning Room“) und Theorie (für Anfänger).
// Jede Einheit: Lernen (Verstehen, Üben) und Prüfung (Wissen, Spielen).
import { STAGES, LESSONS as SONG_LESSONS, OPEN } from './lessons.js';
import { THEORIE_STAGES, THEORIE_LESSONS } from './theorie.js';
import { noteName } from './pitch.js';
import { Guitar } from './synth.js';
import { mountPhrase } from './phrase.js';
import { runExam } from './exam.js';
import { halsCard } from './hals.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const posMidi = (s, f) => OPEN[s] + f;
const DAY = 86400000;

// ---------- Fortschritt ----------
const KEY = 'riff.school';
export const progress = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
  get(id) { return this.all()[id] || {}; },
  set(id, patch) { const a = this.all(); a[id] = { ...(a[id] || {}), ...patch }; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* privat */ } }
};
const LESSONS = { ...SONG_LESSONS, ...THEORIE_LESSONS };
const COURSES = {
  schule: {
    path: 'schule', stages: STAGES, title: 'Gitarrenschule', sub: (n) => `In ${n} Einheiten zu „Slow Dancing in a Burning Room“. Ohne Zeitdruck.`,
    end: ['Alle Prüfungen bestanden', 'Du kannst den Song. Ab jetzt zählt nur noch dein Ausdruck.'],
    steps: ['Verstehen', 'Üben', 'Wissen', 'Spielen'], blocks: ['Lernen', 'Prüfung'], tags: ['Wissen', 'Spiel'],
    skip: 'Kann ich schon: zur Prüfung', drill: 'Jetzt üben', toQuiz: 'Zur Prüfung', quiz: 'Prüfung, Teil 1: Wissen', exam: 'Prüfung, Teil 2: Spielen', toExam: 'Weiter zur Spielprüfung', done: 'Einheit bestanden'
  },
  theorie: {
    path: 'theorie', stages: THEORIE_STAGES, title: 'Theorie zum Anfassen', sub: () => 'Erst hören, dann spielen. Kleine Aha-Momente, fast ohne Fachwörter.',
    end: ['Alle Superkräfte gesammelt', 'Du verstehst jetzt, warum Musik klingt, wie sie klingt.'],
    steps: ['Entdecken', 'Spielen', 'Quiz', 'Mission'], blocks: ['Ausprobieren', 'Superkraft holen'], tags: ['Quiz', 'Mission'],
    skip: 'Kenne ich schon: zum Quiz', drill: 'Jetzt du', toQuiz: 'Zum Mini-Quiz', quiz: 'Mini-Quiz', exam: 'Deine Mission', toExam: 'Weiter zur Mission', done: 'Superkraft freigeschaltet'
  }
};
const orderOf = (c) => c.stages.flatMap((s) => s.lessons);
const courseOf = (id) => (THEORIE_LESSONS[id] ? COURSES.theorie : COURSES.schule);
const passed = (p) => !!(p && p.quiz && p.exam);
export function nextLesson(c = COURSES.schule) {
  const order = orderOf(c);
  const all = progress.all();
  const id = order.find((x) => !passed(all[x]));
  return id ? { id, ...LESSONS[id] } : null;
}
// Wiederholen: die bestandene Einheit, die am längsten liegt (ab vier Tagen)
function refresh(all, c) {
  return orderOf(c).filter((id) => passed(all[id]) && Date.now() - (all[id].at || 0) > 4 * DAY).sort((a, b) => (all[a].at || 0) - (all[b].at || 0))[0];
}

// ---------- Griffbrett ----------
export function board(el, { frets: [from, to], dots = [], tap = false, strings }) {
  const showOpen = from === 0;
  const first = showOpen ? 1 : from;
  const cols = to - first + 1;
  const left = showOpen ? 64 : 40;
  const room = el.clientWidth; // am Handy passt das ganze Griffbrett ins Bild
  const fw = room && room < 560 ? Math.max(34, (room - left - 36) / cols) : Math.max(48, Math.min(78, 760 / cols));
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
export function confetti() {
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


const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

// ---------- Übersicht ----------
export const renderTheorie = (main) => renderSchool(main, null, 'theorie');
export function renderSchool(main, _songs, kurs = 'schule') {
  const c = COURSES[kurs];
  const order = orderOf(c);
  const all = progress.all();
  const nx = nextLesson(c);
  const n = order.filter((id) => passed(all[id])).length;
  const re = refresh(all, c);
  const started = nx && all[nx.id] && all[nx.id].step;
  main.innerHTML = `<div class="wrap sc">
    <div class="page-head"><div><h1>${c.title}</h1><div class="sub">${c.sub(order.length)}</div></div></div>
    ${nx ? `<a class="sc-next" href="#/${c.path}/${nx.id}"><div><span>${started ? 'Hier geht es weiter' : n ? 'Deine nächste Einheit' : 'Hier fängst du an'}</span><h2>${esc(nx.title)}</h2><p>${esc(nx.goal)}</p><small>Etwa ${nx.minutes} Minuten · ${esc(nx.song)}</small></div><b class="btn amber">${started ? 'Weiter' : 'Starten'}</b></a>` : '<div class="sc-next"><div><span>Geschafft</span><h2>${c.end[0]}</h2><p>${c.end[1]}</p></div></div>'}
    <div class="sc-sum"><div class="sc-meter" role="img" aria-label="${n} von ${order.length} Einheiten bestanden">${order.map((id) => `<i class="${passed(all[id]) ? 'ok' : nx && nx.id === id ? 'now' : ''}"></i>`).join('')}</div><span><b>${n} von ${order.length}</b> Einheiten bestanden</span></div>
    ${kurs === 'theorie' ? halsCard() : ''}
    ${re ? `<a class="sc-re" href="#/${c.path}/${re}"><span><b>Zum Aufwärmen wiederholen:</b> ${esc(LESSONS[re].title)}</span><span>Öffnen</span></a>` : ''}
    ${c.stages.map((s) => `<section class="sc-stage"><div class="sc-sh"><h2>${esc(s.title)}</h2><p>${esc(s.sub)}</p></div>
      <div class="sc-list">${s.lessons.map((id) => {
        const L = LESSONS[id]; const p = all[id] || {}; const ok = passed(p);
        return `<a class="sc-row ${ok ? 'ok' : ''} ${nx && nx.id === id ? 'now' : ''}" href="#/${c.path}/${id}"><span class="sc-nr">${ok ? CHECK : order.indexOf(id) + 1}</span><span class="sc-tx"><b>${esc(L.title)}</b><span>${esc(ok && L.power ? L.power : L.goal)}</span><small>${esc(L.song)}</small></span><span class="sc-st"><i class="${p.quiz ? 'ok' : ''}">${c.tags[0]}</i><i class="${p.exam ? 'ok' : ''}">${c.tags[1]}</i></span></a>`;
      }).join('')}</div></section>`).join('')}
  </div>`;
}

// ---------- Eine Einheit ----------
const STEPS = ['learn', 'drill', 'quiz', 'exam'];
export function renderLesson(main, id, { getCtx }) {
  const L = LESSONS[id];
  if (!L) { location.replace('#/schule'); return () => {}; }
  const c = courseOf(id);
  const home = `#/${c.path}`;
  const guitar = new Guitar(getCtx);
  let off = null; // räumt den aktuellen Schritt auf
  const saved = progress.get(id);
  let si = passed(saved) ? 0 : Math.min(saved.step || 0, 3);
  const clear = () => { if (off) { off(); off = null; } guitar.stop(); };
  const go = (k) => { si = k; draw(); main.querySelector('.lesson').scrollIntoView({ block: 'start' }); };

  function draw() {
    clear();
    const p = progress.get(id);
    if (!passed(p)) progress.set(id, { step: si });
    const is = (k) => (k === 2 ? p.quiz : k === 3 ? p.exam : k === 0 ? p.learn : p.drill);
    const btn = (k) => `<button data-go="${k}" class="${is(k) ? 'ok' : ''}" ${k === si ? 'aria-current="step"' : ''}><span>${is(k) ? CHECK : k + 1}</span>${c.steps[k]}</button>`;
    main.innerHTML = `<div class="wrap lesson">
      <div class="lesson-top"><a class="round" href="${home}" aria-label="Zur Übersicht"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
        <div><h1 class="lesson-title">${esc(L.title)}</h1><div class="lesson-goal">${esc(L.goal)}</div></div></div>
      <div class="sc-steps"><div role="group" aria-label="Lerneinheit"><small>${c.blocks[0]}</small>${btn(0)}${btn(1)}</div><div role="group" aria-label="Prüfungseinheit"><small>${c.blocks[1]}</small>${btn(2)}${btn(3)}</div></div>
      <section class="card station" id="st"></section></div>`;
    main.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(Number(b.dataset.go)); });
    const box = main.querySelector('#st');
    ({ learn, drill, quiz, exam })[STEPS[si]](box);
  }

  // ----- Lernen 1 · Verstehen -----
  function learn(box) {
    let k = 0;
    const show = () => {
      guitar.stop();
      const s = L.learn[k];
      const last = k === L.learn.length - 1;
      box.innerHTML = `<div class="ln"><div class="ln-dots" role="img" aria-label="Schritt ${k + 1} von ${L.learn.length}">${L.learn.map((_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>
        <p class="ln-say">${s.say}</p>
        ${s.play ? '<button class="btn" id="lp">▶ Anhören</button>' : ''}
        ${s.board ? '<div class="fb-wrap" id="fb"></div>' : ''}</div>
        <div class="lesson-nav"><button class="btn" id="bk" ${k ? '' : 'hidden'}>Zurück</button>${k ? '' : `<button class="btn" id="skip">${c.skip}</button>`}<button class="btn amber" id="nx">${last ? c.drill : 'Weiter'}</button></div>`;
      let b = null;
      if (s.board) {
        b = board(box.querySelector('#fb'), { frets: s.board.frets, dots: s.board.dots });
        b.items.forEach((it) => { it.g.onclick = () => { guitar.play(it.d.bend ? { bends: [[it.midi, it.d.bend === '¼' ? 0.5 : 2]] } : { seq: [it.midi], gap: 1.4 }); b.pulse(it); }; });
      }
      const lp = box.querySelector('#lp');
      if (lp) lp.onclick = () => guitar.play(s.play, (i) => {
        if (!b) return;
        const m = s.play.seq ? s.play.seq[i] : s.play.chords ? s.play.chords[i] : s.play.bends ? s.play.bends[i][0] : s.play.vib[0];
        b.hot((it) => (Array.isArray(m) ? m.includes(it.midi) : it.midi === m));
      }, () => b && b.hot(() => false));
      const skip = box.querySelector('#skip');
      if (skip) skip.onclick = () => go(2);
      box.querySelector('#bk').onclick = () => { k--; show(); };
      box.querySelector('#nx').onclick = () => { if (last) { progress.set(id, { learn: true }); go(1); } else { k++; show(); } };
    };
    show();
  }

  // ----- Lernen 2 · Üben -----
  function drill(box) {
    const D = L.drill;
    box.innerHTML = `<dl class="wie"><div><dt>Was</dt><dd>${esc(D.was)}</dd></div><div><dt>Wie</dt><dd>${esc(D.wie)}</dd></div><div><dt>Warum</dt><dd>${esc(D.warum)}</dd></div></dl>
      <div id="ph"></div>
      <p class="dr-hint">Erst anhören, dann im Wechsel, dann allein. Nach drei sauberen Durchgängen geht es eine Tempostufe weiter. Bleib ruhig mehrere Tage auf einer Stufe.</p>
      <div class="dr-two"><div><b>Häufiger Fehler</b><p>${esc(D.fehler)}</p></div><div><b>Hausaufgabe</b><p>${esc(D.aufgabe)}</p></div></div>
      <div class="lesson-nav"><button class="btn" id="bk">Zurück</button><button class="btn amber" id="nx">${c.toQuiz}</button></div>`;
    const ph = mountPhrase(box.querySelector('#ph'), D.bars, { guitar, tempi: D.tempi, ladder: true, onStep: () => progress.set(id, { drill: true }) });
    off = () => ph.destroy();
    box.querySelector('#bk').onclick = () => go(0);
    box.querySelector('#nx').onclick = () => { progress.set(id, { drill: true }); go(2); };
  }

  // ----- Prüfung 1 · Wissen: vier Fragen, drei müssen beim ersten Versuch stimmen -----
  function quiz(box) {
    let k = 0, score = 0;
    const need = L.quiz.length - 1;
    const intro = () => {
      box.innerHTML = `<div class="x-intro"><h2>${c.quiz}</h2><p>${L.quiz.length} kurze Fragen. ${need} richtige Antworten reichen. Du kannst jederzeit wiederholen.</p><button class="btn amber" id="go">Los</button></div>`;
      box.querySelector('#go').onclick = show;
    };
    const next = () => { k++; if (k < L.quiz.length) show(); else finish(); };
    function verdict(ok, why) {
      if (ok) { score++; guitar.ding(); }
      const w = box.querySelector('#why');
      w.innerHTML = `<b>${ok ? pick(['Genau.', 'Richtig.', 'Stimmt.']) : 'Nicht ganz.'}</b> ${esc(why)}`;
      const n = box.querySelector('#qn');
      n.hidden = false; n.textContent = k < L.quiz.length - 1 ? 'Nächste Frage' : 'Ergebnis'; n.onclick = next;
      n.focus({ preventScroll: true });
    }
    function show() {
      guitar.stop();
      const Q = L.quiz[k];
      box.innerHTML = `<div class="x-q"><span class="x-cnt">Frage ${k + 1} von ${L.quiz.length}</span><h2>${esc(Q.q)}</h2>
        ${Q.play ? '<button class="btn" id="qp">▶ Anhören</button>' : ''}
        ${Q.find ? '<div class="fb-wrap tap" id="fb"></div>' : `<div class="x-opts">${Q.options.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join('')}</div>`}
        <p class="x-why" id="why" role="status"></p></div><div class="lesson-nav"><span></span><button class="btn amber" id="qn" hidden></button></div>`;
      const qp = box.querySelector('#qp');
      if (qp) qp.onclick = () => guitar.play(Q.play);
      if (Q.find) {
        const b = board(box.querySelector('#fb'), { frets: Q.frets, tap: true, strings: Q.strings, dots: Q.show || [] });
        const found = new Set(); let miss = 0, over = false;
        box.querySelector('#fb').addEventListener('click', (e) => {
          const h = e.target.closest('.fb-hit');
          if (!h || over) return;
          const s = Number(h.dataset.s), f = Number(h.dataset.f), key = `${s}:${f}`;
          if (found.has(key)) return;
          guitar.play({ seq: [posMidi(s, f)], gap: 1 });
          if (Q.find.some(([x, y]) => x === s && y === f)) {
            found.add(key);
            b.pulse(b.add({ s, f, t: noteName(posMidi(s, f)).name, c: 'target' }));
            if (found.size === Q.find.length) { over = true; setTimeout(() => verdict(miss === 0, Q.why), 350); } else box.querySelector('#why').textContent = `Noch ${Q.find.length - found.size}.`;
          } else {
            miss++;
            const it = b.add({ s, f, t: noteName(posMidi(s, f)).name, c: 'miss' });
            setTimeout(() => it.g.remove(), 900);
            box.querySelector('#why').textContent = `Das ist ${noteName(posMidi(s, f)).name}. Such weiter.`;
          }
        });
      } else {
        box.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => {
          const ok = Number(b.dataset.o) === Q.correct;
          box.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; });
          b.classList.add(ok ? 'ok' : 'no');
          box.querySelector(`[data-o="${Q.correct}"]`).classList.add('ok');
          verdict(ok, Q.why);
        }; });
      }
    }
    function finish() {
      const ok = score >= need;
      const before = passed(progress.get(id));
      if (ok) progress.set(id, { quiz: true, ...(before ? { at: Date.now() } : {}) });
      result(box, { ok, lines: [[`${score} von ${L.quiz.length} richtig`, ok]] }, { again: () => { k = 0; score = 0; show(); }, next: [c.toExam, () => go(3)], back: ['Noch einmal nachlesen', () => go(0)], tip: `Das ist normal. Lies die Schritte unter „${c.steps[0]}“ noch einmal in Ruhe, dann klappt es.` });
    }
    intro();
  }

  // ----- Prüfung 2 · Spielen -----
  function exam(box) {
    const X = L.exam;
    const self = () => {
      clear();
      box.innerHTML = `<div class="x-intro"><h2>${X.type === 'self' ? c.exam : 'Selbstprüfung'}</h2><p>${X.type === 'self' ? esc(X.say) : 'Sei ehrlich mit dir. Bestanden ist, wenn alle drei Punkte stimmen.'}</p>
        ${X.href ? `<a class="btn amber" href="${X.href}">Im Practice Studio öffnen</a>` : ''}
        <div class="tasks">${L.self.map((t) => `<label><input type="checkbox"><span>${esc(t)}</span></label>`).join('')}</div></div>
        <div class="lesson-nav">${X.type === 'self' ? '<button class="btn" id="bk">Noch einmal üben</button>' : '<button class="btn" id="bk">Zurück zur Mikrofon-Prüfung</button>'}<button class="btn amber" id="ok" disabled>Bestanden</button></div>`;
      const boxes = [...box.querySelectorAll('input')];
      boxes.forEach((b) => { b.onchange = () => { box.querySelector('#ok').disabled = !boxes.every((x) => x.checked); }; });
      box.querySelector('#bk').onclick = () => (X.type === 'self' ? go(1) : draw());
      box.querySelector('#ok').onclick = () => finish({ ok: true, lines: [['Selbst geprüft', true]] });
    };
    function finish(res) {
      clear();
      if (res.ok) progress.set(id, { exam: true, learn: true, drill: true, at: Date.now() });
      const p = progress.get(id);
      const all = passed(p);
      if (res.ok) main.querySelectorAll('[data-go]').forEach((b) => { if (b.dataset.go !== '2') { b.classList.add('ok'); b.firstElementChild.innerHTML = CHECK; } });
      if (all && res.ok) confetti();
      const nx = nextLesson(c);
      const forward = !p.quiz ? [`Noch offen: ${c.steps[2]}`, () => go(2)] : nx ? [`Nächste Einheit: ${nx.title}`, () => { location.hash = `${home}/${nx.id}`; }] : ['Zur Übersicht', () => { location.hash = home; }];
      result(box, { ...res, title: res.ok && all ? c.done : res.title, lines: res.ok && all && L.power ? [[L.power, true], ...res.lines] : res.lines }, { again: () => draw(), next: forward, back: ['Zurück zur Übung', () => go(1)], link: res.ok && L.link, tip: X.bars ? 'Das ist normal. Geh eine Tempostufe zurück, spiel drei ruhige Durchgänge und versuch es dann noch einmal.' : 'Das ist normal. Mach eine kurze Pause und üb noch ein paar Minuten ohne Prüfung.' });
    }
    if (X.type === 'self' || X.bars === null) { self(); return; }
    box.innerHTML = `<div class="x-intro"><h2>${c.exam}</h2></div><div id="xtab"></div><div id="xbox"></div><button class="x-self" id="xs">Ohne Mikrofon selbst prüfen</button>`;
    let ph = null;
    if (X.bars) {
      const t = box.querySelector('#xtab');
      ph = mountPhrase(t, X.bars, { guitar, tempi: [X.bpm] });
      t.classList.add('only-tab');
    }
    const stop = runExam(box.querySelector('#xbox'), X, { guitar, done: finish });
    off = () => { stop(); if (ph) ph.destroy(); };
    box.querySelector('#xs').onclick = self;
  }

  function result(box, res, { again, next, back, link, tip }) {
    box.innerHTML = `<div class="x-res ${res.ok ? 'ok' : ''}"><h2>${esc(res.title || (res.ok ? 'Bestanden' : res.leak ? 'Das zählt nicht' : 'Noch nicht ganz'))}</h2>
      <ul>${res.lines.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(t)}</li>`).join('')}</ul>
      ${res.ok ? '' : `<p>${esc(res.leak ? 'Dein Spiel wurde noch nicht bewertet.' : tip)}</p>`}
      ${link ? `<a href="${link[0]}">${esc(link[1])}</a>` : ''}</div>
      <div class="lesson-nav">${res.ok ? '<button class="btn" id="ag">Wiederholen</button>' : `<button class="btn" id="bk">${esc(back[0])}</button>`}<button class="btn amber" id="nx">${esc(res.ok ? next[0] : 'Noch einmal')}</button></div>`;
    const on = (q, f) => { const b = box.querySelector(q); if (b) b.onclick = f; };
    on('#ag', again); on('#bk', back[1]); on('#nx', res.ok ? next[1] : again);
  }

  draw();
  return clear;
}
