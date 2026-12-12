// RIFF.-Musikschule: Lehrplan-Übersicht und Lektions-Player
import { MODULES, LESSONS, PHASES, OPEN } from './lessons.js';
import { MicPitch, freqToMidi, noteName } from './pitch.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Fortschritt ----------
const KEY = 'riff.school';
export const progress = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
  get(id) { return this.all()[id] || {}; },
  set(id, patch) { const a = this.all(); a[id] = { ...(a[id] || {}), ...patch }; localStorage.setItem(KEY, JSON.stringify(a)); }
};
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
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const len = Math.floor(sr * 2.2);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const period = sr / freq;
  const N = Math.floor(period);
  const frac = period - N + 0.5; // Allpass gleicht die Verzögerung des Tiefpasses aus → exakte Tonhöhe
  const c = (1 - frac) / (1 + frac);
  const ring = new Float32Array(N);
  let prev = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; ring[i] = 0.55 * r + 0.45 * prev; prev = ring[i]; }
  const decay = Math.min(0.9985, 0.994 + (midi - 40) * -0.00004 + 0.0045);
  let idx = 0;
  let apIn = 0;
  let apOut = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx];
    const b = ring[(idx + 1) % N];
    const lp = decay * 0.5 * (a + b);
    const out = c * lp + apIn - c * apOut; // Allpass-Feinstimmung
    apIn = lp;
    apOut = out;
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
  constructor(getCtx) { this.getCtx = getCtx; this.nodes = []; }
  get ctx() { return this.getCtx(); }
  stop() { this.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* schon beendet */ } }); this.nodes = []; }
  note(midi, t, { dur = 1.6, gain = 0.5, bend = 0, bendAt = 0.35, bendTime = 0.28 } = {}) {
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
    src.connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.6);
    this.nodes.push(src);
  }
  // spielt ein Beispiel; onNote(i, zeit) zum Mitleuchten
  play(item, onNote) {
    this.stop();
    const ctx = this.ctx;
    let t = ctx.currentTime + 0.06;
    const fire = (i, at) => { if (onNote) setTimeout(() => onNote(i), Math.max(0, (at - ctx.currentTime) * 1000)); };
    let end = t;
    if (item.bend) {
      this.note(item.bend[0], t, { bend: item.bend[1], dur: 2.2 });
      fire(0, t);
      end = t + 2.2;
    } else if (item.chord) {
      item.chord.forEach((m, i) => this.note(m, t + i * 0.03, { gain: 0.4, dur: 2 }));
      fire(0, t);
      end = t + 2;
    } else if (item.chords) {
      item.chords.forEach((ch, k) => {
        ch.forEach((m, i) => this.note(m, t + i * 0.025, { gain: 0.38, dur: 0.9 }));
        fire(k, t);
        t += Array.isArray(item.gap) ? item.gap[k] : item.gap || 0.6;
      });
      end = t + 0.6;
    } else if (item.seq) {
      item.seq.forEach((m, k) => {
        const gap = Array.isArray(item.gap) ? item.gap[k] ?? 0.4 : item.gap || 0.4;
        this.note(m, t, { dur: Math.max(0.5, gap * 1.6) });
        fire(k, t);
        t += gap;
      });
      end = t + 0.5;
    }
    if (onNote) setTimeout(() => onNote(-1), Math.max(0, (end - ctx.currentTime) * 1000));
  }
}

// ---------- Griffbrett-Diagramm ----------
export function fretboardSVG(step) {
  const [from, to] = step.frets;
  const showOpen = from === 0;
  const first = showOpen ? 1 : from;
  const cols = to - first + 1;
  const left = showOpen ? 64 : 40;
  const fw = Math.max(48, Math.min(78, 760 / cols));
  const W = left + cols * fw + 20;
  const top = 26;
  const sg = 30;
  const H = top + sg * 5 + 46;
  const sy = (s) => top + (s - 1) * sg;
  const fx = (f) => (f === 0 ? left - 26 : left + (f - first) * fw + fw / 2);
  let svg = `<svg class="fb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Griffbrett, Bund ${from} bis ${to}">`;
  // Einlagen
  [3, 5, 7, 9, 15, 17].forEach((f) => { if (f >= first && f <= to) svg += `<circle cx="${fx(f)}" cy="${sy(3.5)}" r="6" class="fb-inlay"/>`; });
  if (12 >= first && 12 <= to) svg += `<circle cx="${fx(12)}" cy="${sy(2.5)}" r="6" class="fb-inlay"/><circle cx="${fx(12)}" cy="${sy(4.5)}" r="6" class="fb-inlay"/>`;
  // Bundstäbe
  for (let i = 0; i <= cols; i++) {
    const x = left + i * fw;
    const nut = showOpen && i === 0;
    svg += `<line x1="${x}" y1="${sy(1) - 4}" x2="${x}" y2="${sy(6) + 4}" class="${nut ? 'fb-nut' : 'fb-fret'}"/>`;
  }
  // Saiten
  for (let s = 1; s <= 6; s++) {
    svg += `<line x1="${showOpen ? left - 40 : left}" y1="${sy(s)}" x2="${left + cols * fw}" y2="${sy(s)}" class="fb-string" style="stroke-width:${0.8 + s * 0.35}"/>`;
    svg += `<text x="${showOpen ? 12 : 14}" y="${sy(s) + 4}" class="fb-sname">${['e', 'B', 'G', 'D', 'A', 'E'][s - 1]}</text>`;
  }
  // Bundnummern
  for (let f = first; f <= to; f++) svg += `<text x="${fx(f)}" y="${H - 12}" class="fb-num">${f}</text>`;
  // Punkte
  step.dots.forEach((d, i) => {
    const x = fx(d.f);
    const y = sy(d.s);
    if (d.bend) {
      svg += `<path d="M${x + 12} ${y - 6} q 12 -3 13 -15" class="fb-bend" marker-end="url(#arr)"/><text x="${x + 30}" y="${y - 16}" class="fb-bendlbl">${esc(d.bend)}</text>`;
    }
    const r = d.c === 'ghost' ? 6 : 13;
    svg += `<g class="fb-dot ${d.c || 'note'}" data-i="${i}"><circle cx="${x}" cy="${y}" r="${r}"/>${d.t && d.c !== 'ghost' ? `<text x="${x}" y="${y + 4.5}">${esc(d.t)}</text>` : ''}</g>`;
  });
  svg += '<defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#D99A45"/></marker></defs></svg>';
  return svg;
}
const dotMidi = (d) => OPEN[d.s] + d.f;

// ---------- Lehrplan-Übersicht ----------
export function renderSchool(main) {
  const p = progress.all();
  const nx = nextLesson();
  const total = order.length;
  const done = order.filter((id) => p[id] && p[id].done).length;
  main.innerHTML = `<div class="wrap">
    <div class="page-head"><div><div class="sub">Erklären · Hören · Sehen · Verstehen · Nachmachen · Üben</div><h1>Musikschule</h1></div></div>
    ${nx ? `<a class="card school-next" href="#/schule/${nx.id}">
      <div style="min-width:0"><div class="k">${done ? 'WEITER MIT' : 'STARTE HIER'}</div><h2>${esc(nx.title)}</h2><div class="muted" style="font-size:14px;margin-top:4px">${esc(nx.goal)} · ca. ${nx.minutes} Min</div></div>
      <span class="btn amber">Lektion starten</span></a>` : '<section class="card"><h2 style="margin:0">Alle verfügbaren Lektionen geschafft! 🎸</h2><p class="muted">Neue Lektionen kommen nach und nach dazu.</p></section>'}
    <div class="school-stat mono muted">${done} von ${total} Lektionen abgeschlossen</div>
    <div class="modules">${MODULES.map((m) => {
      const mDone = m.lessons.filter((id) => p[id] && p[id].done).length;
      return `<section class="card module">
        <div class="mod-hd"><span class="mod-nr mono">${String(m.nr).padStart(2, '0')}</span><div style="min-width:0"><h2>${esc(m.title)}</h2><div class="muted" style="font-size:13px;margin-top:2px">${esc(m.sub)}</div></div>
          ${m.lessons.length ? `<span class="mono olive" style="margin-left:auto;font-size:12px">${mDone}/${m.lessons.length}</span>` : ''}</div>
        ${m.lessons.map((id) => {
          const L = LESSONS[id];
          const st = p[id] || {};
          return `<a class="lesson-row ${st.done ? 'done' : ''}" href="#/schule/${id}"><span class="ls">${st.done ? '✓' : ''}</span><div style="min-width:0;flex:1"><div class="t">${esc(L.title)}</div><div class="s">${esc(L.goal)}</div></div><span class="m mono">${L.minutes}′</span></a>`;
        }).join('')}
        ${(m.planned || []).map((t) => `<div class="lesson-row planned"><span class="ls"></span><div style="flex:1"><div class="t">${esc(t)}</div></div><span class="m">bald</span></div>`).join('')}
      </section>`;
    }).join('')}</div>
  </div>`;
}

// ---------- Lektions-Player ----------
export function renderLesson(main, id, { getCtx, click, toast }) {
  const L = LESSONS[id];
  if (!L) { location.replace('#/schule'); return () => {}; }
  const guitar = new Guitar(getCtx);
  let mic = null;
  let metro = null;
  const saved = progress.get(id);
  let i = Math.min(saved.step || 0, L.steps.length - 1);

  function stopAll() {
    guitar.stop();
    if (mic) { mic.stop(); mic = null; }
    if (metro) { clearInterval(metro.timer); metro = null; }
  }

  function draw() {
    stopAll();
    progress.set(id, { step: i, startedAt: saved.startedAt || Date.now() });
    const step = L.steps[i];
    const phaseIdx = PHASES.findIndex(([k]) => k === step.phase);
    const isLast = i === L.steps.length - 1;
    main.innerHTML = `<div class="wrap lesson">
      <div class="lesson-top">
        <a class="round" href="#/schule" aria-label="Zur Übersicht"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 5l-7 7 7 7"/></svg></a>
        <div style="min-width:0"><div class="muted" style="font-size:12px">Musikschule · ${esc(MODULES.find((m) => m.lessons.includes(id)).title)}</div><div class="lesson-title">${esc(L.title)}</div></div>
      </div>
      <ol class="phases" aria-label="Phasen">${PHASES.map(([k, name], pi) => {
        const firstStep = L.steps.findIndex((s) => s.phase === k);
        return `<li class="${pi < phaseIdx ? 'past' : pi === phaseIdx ? 'now' : ''}"><button data-go="${firstStep}" ${firstStep < 0 ? 'disabled' : ''}><b>${pi + 1}</b>${name}</button></li>`;
      }).join('')}</ol>
      <section class="card step" id="step">${renderStep(step)}</section>
      <div class="lesson-nav">
        <button class="btn" id="prev" ${i === 0 ? 'disabled' : ''}>Zurück</button>
        <span class="mono muted" style="font-size:12px">${i + 1} / ${L.steps.length}</span>
        <button class="btn amber" id="next">${isLast ? 'Lektion abschließen ✓' : 'Weiter'}</button>
      </div>
    </div>`;
    bindStep(step);
    main.querySelector('#prev').onclick = () => { if (i > 0) { i--; draw(); window.scrollTo(0, 0); } };
    main.querySelector('#next').onclick = () => {
      if (isLast) {
        progress.set(id, { done: true, doneAt: Date.now(), step: 0 });
        toast(`„${L.title}“ abgeschlossen – stark!`);
        location.hash = '#/schule';
        return;
      }
      i++;
      draw();
      main.querySelector('.lesson').scrollIntoView({ block: 'start' });
    };
    main.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { i = Number(b.dataset.go); draw(); }; });
  }

  function renderStep(s) {
    const head = `<div class="step-k mono">${PHASES.find(([k]) => k === s.phase)[1].toUpperCase()}</div><h2 class="step-title">${esc(s.title)}</h2>`;
    if (s.type === 'explain') {
      return `${head}<div class="wwk">
        <div><span class="mono">WAS</span><p>${s.what}</p></div>
        <div><span class="mono">WIE</span><p>${s.how}</p></div>
        <div><span class="mono">WARUM</span><p>${s.why}</p></div></div>`;
    }
    if (s.type === 'listen') {
      return `${head}<p class="step-text">${s.text}</p><div class="listen">${s.items.map((it, k) => `<button class="listen-btn" data-play="${k}"><span class="pl">▶</span>${esc(it.label)}</button>`).join('')}</div>`;
    }
    if (s.type === 'fretboard') {
      return `${head}<p class="step-text">${s.text}</p><div class="fb-wrap">${fretboardSVG(s)}</div>
        ${s.playable ? '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn amber" id="fbPlay">▶ Abspielen</button><span class="muted" style="font-size:13px;align-self:center">oder einzelne Punkte antippen</span></div>' : ''}
        ${s.note ? `<p class="muted" style="font-size:13px;line-height:1.5;margin:0">${s.note}</p>` : ''}`;
    }
    if (s.type === 'quiz') {
      return `${head}<div class="quiz">${s.questions.map((q, qi) => `<div class="q" data-q="${qi}">
        <div class="qq">${esc(q.q)}${q.audio ? ` <button class="btn soft q-audio" data-audio="${qi}">▶ Anhören</button>` : ''}</div>
        <div class="qo">${q.options.map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div>
        <div class="qw" hidden></div></div>`).join('')}</div>
        <div class="quiz-score mono" id="qScore"></div>`;
    }
    if (s.type === 'play') {
      return `${head}<p class="step-text">${s.text}</p>
        <div class="targets">${s.targets.map((t, k) => `<div class="tg ${k === 0 ? 'now' : ''}" data-t="${k}"><b class="mono">${esc(noteLabel(t.midi))}</b><span>${esc(t.label)}</span></div>`).join('')}</div>
        <div class="heard"><span class="mic-dot" id="mDot"></span><span id="heard">Mikrofon aus</span><span class="grow"></span><button class="btn soft" id="hint">▶ Vorspielen</button><button class="btn amber" id="micOn">Mikrofon starten</button></div>
        <p class="muted" style="font-size:12px;margin:0">Kein Mikrofon zur Hand? Einfach „Weiter“ – du kannst die Übung jederzeit wiederholen.</p>`;
    }
    if (s.type === 'practice') {
      const done = progress.get(id).tasks || {};
      return `${head}<p class="step-text">${s.text}</p>
        <ul class="tasks">${s.tasks.map((t, k) => `<li><label><input type="checkbox" data-task="${k}" ${done[`${i}:${k}`] ? 'checked' : ''}><span>${esc(t)}</span></label></li>`).join('')}</ul>
        <div class="p-metro"><span class="label">Metronom</span><div class="zoom"><button id="mDn" aria-label="Langsamer">−</button><span id="mBpm" class="mono">${s.bpm} BPM</span><button id="mUp" aria-label="Schneller">+</button></div><div class="beats" id="mBeats"><i></i><i></i><i></i><i></i></div><button class="btn amber" id="mGo">Start</button></div>
        ${s.link ? `<a class="btn" href="${s.link.href}">${esc(s.link.label)}</a>` : ''}`;
    }
    return head;
  }

  function noteLabel(m) { const x = noteName(m); return `${x.name}${x.octave}`; }

  function bindStep(s) {
    const box = main.querySelector('#step');
    if (s.type === 'listen') {
      box.querySelectorAll('[data-play]').forEach((b) => {
        b.onclick = () => {
          box.querySelectorAll('.listen-btn').forEach((x) => x.classList.remove('on'));
          b.classList.add('on');
          guitar.play(s.items[Number(b.dataset.play)], (k) => { if (k < 0) b.classList.remove('on'); });
        };
      });
    }
    if (s.type === 'fretboard') {
      const dots = [...box.querySelectorAll('.fb-dot')];
      const real = s.dots.map((d, k) => ({ d, k })).filter((x) => x.d.c !== 'ghost' && x.d.c !== 'target');
      const seqList = s.order === 'scale' ? [...real].sort((a, b) => dotMidi(a.d) - dotMidi(b.d)) : real;
      dots.forEach((g) => {
        g.onclick = () => {
          const d = s.dots[Number(g.dataset.i)];
          guitar.play(d.bend ? { bend: [dotMidi(d), d.bend === '¼' ? 0.5 : d.bend === '½' ? 1 : 2] } : { seq: [dotMidi(d)] });
          g.classList.add('hot');
          setTimeout(() => g.classList.remove('hot'), 500);
        };
      });
      const pb = box.querySelector('#fbPlay');
      if (pb) pb.onclick = () => {
        const hasBend = seqList.some((x) => x.d.bend);
        if (hasBend) {
          let t = 0;
          seqList.forEach((x) => {
            setTimeout(() => { if (!document.body.contains(pb)) return; dots[x.k].dispatchEvent(new Event('click')); }, t);
            t += x.d.bend ? 2300 : 600;
          });
          return;
        }
        guitar.play({ seq: seqList.map((x) => dotMidi(x.d)), gap: 0.38 }, (k) => {
          dots.forEach((g) => g.classList.remove('hot'));
          if (k >= 0) dots[seqList[k].k].classList.add('hot');
        });
      };
    }
    if (s.type === 'quiz') {
      let right = 0;
      let answered = 0;
      box.querySelectorAll('.q').forEach((qel) => {
        const q = s.questions[Number(qel.dataset.q)];
        const ab = qel.querySelector('[data-audio]');
        if (ab) ab.onclick = () => guitar.play(q.audio);
        qel.querySelectorAll('[data-o]').forEach((b) => {
          b.onclick = () => {
            if (qel.classList.contains('answered')) return;
            qel.classList.add('answered');
            const ok = Number(b.dataset.o) === q.correct;
            b.classList.add(ok ? 'ok' : 'no');
            qel.querySelector(`[data-o="${q.correct}"]`).classList.add('ok');
            const w = qel.querySelector('.qw');
            w.hidden = false;
            w.innerHTML = `<b>${ok ? 'Richtig!' : 'Nicht ganz.'}</b> ${esc(q.why)}`;
            answered++;
            if (ok) right++;
            if (answered === s.questions.length) box.querySelector('#qScore').textContent = `${right} von ${s.questions.length} richtig${right === s.questions.length ? ' – perfekt!' : ''}`;
          };
        });
      });
    }
    if (s.type === 'play') {
      let k = 0;
      let recent = [];
      let lastWrong = 0;
      const tgs = [...box.querySelectorAll('.tg')];
      const heard = box.querySelector('#heard');
      const mark = () => tgs.forEach((t, j) => { t.classList.toggle('ok', j < k); t.classList.toggle('now', j === k); });
      box.querySelector('#hint').onclick = () => { if (k < s.targets.length) guitar.play({ seq: [s.targets[k].midi] }); };
      const btn = box.querySelector('#micOn');
      btn.onclick = async () => {
        if (mic) { mic.stop(); mic = null; btn.textContent = 'Mikrofon starten'; box.querySelector('#mDot').classList.remove('on'); heard.textContent = 'Mikrofon aus'; return; }
        mic = new MicPitch((res, t) => {
          if (k >= s.targets.length) return;
          if (!res || res.clarity < 0.75) { recent = []; return; }
          const m = freqToMidi(res.freq);
          recent.push(m);
          if (recent.length > 6) recent.shift();
          if (recent.length < 5) return;
          const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
          if (Math.max(...recent) - Math.min(...recent) > 0.35) return;
          const target = s.targets[k].midi;
          const cents = Math.round((avg - target) * 100);
          if (Math.abs(cents) <= 40) {
            heard.innerHTML = `<b class="olive">${esc(noteLabel(Math.round(avg)))} – richtig!</b>`;
            k++;
            recent = [];
            mark();
            if (k >= s.targets.length) {
              heard.innerHTML = '<b class="olive">Alles getroffen! 🎸</b> Weiter zum Üben.';
              mic.stop(); mic = null;
              btn.textContent = 'Nochmal';
              box.querySelector('#mDot').classList.remove('on');
              btn.onclick = () => { k = 0; mark(); draw(); };
            }
          } else if (t - lastWrong > 900) {
            lastWrong = t;
            const r = Math.round(avg);
            const off = Math.round(avg - target);
            heard.innerHTML = `Gehört: <b>${esc(noteLabel(r))}</b> – ${off === 0 ? `${cents > 0 ? 'etwas zu hoch' : 'etwas zu tief'}` : `${Math.abs(off) === 12 ? 'eine Oktave daneben' : `${Math.abs(off)} Bund${Math.abs(off) === 1 ? '' : 'e'} zu ${off > 0 ? 'hoch' : 'tief'}`}`}`;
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
    if (s.type === 'practice') {
      box.querySelectorAll('[data-task]').forEach((c) => {
        c.onchange = () => {
          const t = progress.get(id).tasks || {};
          t[`${i}:${c.dataset.task}`] = c.checked;
          progress.set(id, { tasks: t });
        };
      });
      let bpm = s.bpm;
      const dots = [...box.querySelectorAll('#mBeats i')];
      const showB = () => { box.querySelector('#mBpm').textContent = `${bpm} BPM`; };
      box.querySelector('#mDn').onclick = () => { bpm = Math.max(30, bpm - 5); showB(); };
      box.querySelector('#mUp').onclick = () => { bpm = Math.min(220, bpm + 5); showB(); };
      box.querySelector('#mGo').onclick = (e) => {
        if (metro) { clearInterval(metro.timer); metro = null; e.target.textContent = 'Start'; dots.forEach((d) => d.classList.remove('on')); return; }
        const ctx = getCtx();
        metro = { next: ctx.currentTime + 0.08, beat: 0 };
        metro.timer = setInterval(() => {
          while (metro && metro.next < ctx.currentTime + 0.12) {
            const b = metro.beat % 4;
            click(metro.next, b === 0);
            const at = metro.next;
            setTimeout(() => dots.forEach((d, j) => d.classList.toggle('on', j === b)), Math.max(0, (at - ctx.currentTime) * 1000));
            metro.next += 60 / bpm;
            metro.beat++;
          }
        }, 25);
        e.target.textContent = 'Stopp';
      };
    }
  }

  draw();
  return stopAll;
}
