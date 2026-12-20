// Hals-Trainer: kleines Spiel für das ganze Griffbrett. Fünf Skills, je fünf Level, acht Fragen pro Runde.
// Jede Frage zeigt einen Ausschnitt von sechs Bünden. Falsche Fragen kommen am Ende der Runde noch einmal.
import { OPEN } from './lessons.js';
import { noteName } from './pitch.js';
import { Guitar } from './synth.js';

const KEY = 'riff.hals';
const N = 8;
const ALL = [1, 2, 3, 4, 5, 6];
const SAITE = { 1: 'hohen e-Saite', 2: 'B-Saite', 3: 'G-Saite', 4: 'D-Saite', 5: 'A-Saite', 6: 'tiefen E-Saite' };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[rnd(0, a.length - 1)];
const midi = (s, f) => OPEN[s] + f;
const nm = (m) => noteName(m).name;
const mod = (x) => ((x % 12) + 12) % 12;
const LABEL = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
const cells = (from, strings) => strings.flatMap((s) => Array.from({ length: 6 }, (_, i) => [s, from + i]));

// Eine Frage: { text, hint, frets, strings, show, steps, done }
// steps = Liste der gesuchten Töne, jeweils { hits: [[s, f]], t }. ordered: in dieser Reihenfolge, sonst beliebig.
const GEN = {
  toene(l) {
    const [strings, lo, hi, sharp] = [[[5, 6], 0, 0, 0], [[5, 6], 5, 7, 0], [[3, 4], 0, 7, 0], [[1, 2], 0, 7, 0], [ALL, 0, 9, 1]][l];
    const s = pick(strings); const from = rnd(lo, hi); const f = from + rnd(0, 5);
    const t = nm(midi(s, f));
    if (!sharp && t.length > 1) return null;
    return { key: `${t}${s}${from}`, text: `Wo ist ${t} auf der ${SAITE[s]}?`, hint: 'Zähl von einem Ton aus, den du sicher kennst.', frets: [from, from + 5], strings: [s], show: [], steps: [{ hits: [[s, f]], t }], end: [midi(s, f)] };
  },
  abstaende(l) {
    const iv = pick([[7, 12], [3, 4], [3, 4, 5, 7], [9, 10, 11], [2, 3, 4, 5, 7, 9, 10, 11, 12]][l]);
    const s = pick(l < 2 ? [5, 6] : l < 4 ? [4, 5, 6] : [2, 3, 4, 5, 6]); const from = rnd(0, 9); const f = from + rnd(1, 4);
    const root = midi(s, f);
    const hits = cells(from, ALL).filter(([x, y]) => midi(x, y) === root + iv);
    if (!hits.length) return null;
    const name = { 2: 'die 2', 3: 'die ♭3 (dunkel)', 4: 'die 3 (hell)', 5: 'die 4', 7: 'die 5 (Powerchord)', 9: 'die 6', 10: 'die ♭7', 11: 'die 7', 12: 'die 8, also der Zwilling' }[iv];
    return { key: `${iv}${s}`, text: `Die 1 ist ${nm(root)}. Wo ist ${name}?`, hint: iv === 12 ? 'Zwei Saiten weiter, zwei oder drei Bünde höher.' : `Es sind ${iv} Bünde nach oben. Meist liegt der Ton auf der nächsten Saite.`, frets: [from, from + 5], strings: ALL, show: [{ s, f, t: '1', c: 'root' }], steps: [{ hits, t: iv === 12 ? '8' : LABEL[iv] }], end: [root, root + iv] };
  },
  dreiklaenge(l) {
    const DUR = ['Dur', [4, 7]], MOLL = ['Moll', [3, 7]];
    const [name, iv] = pick([[DUR], [MOLL], [DUR, MOLL], [DUR, MOLL], [DUR, MOLL, ['sus4', [5, 7]], ['sus2', [2, 7]], ['vermindert', [3, 6]]]][l]);
    const top = l < 2 ? 3 : l === 2 ? 1 : rnd(1, 4); const set = [top + 2, top + 1, top];
    const s = l < 3 ? top + 2 : pick(set); const from = rnd(0, 9); const f = from + rnd(0, 5);
    const root = midi(s, f);
    const others = set.filter((x) => x !== s);
    const steps = iv.map((i) => ({ hits: cells(from, others).filter(([x, y]) => mod(midi(x, y) - root) === i), t: LABEL[i] }));
    // Beide Töne müssen auf verschiedenen Saiten greifbar sein
    const ok = steps[0].hits.some(([a]) => steps[1].hits.some(([b]) => a !== b));
    if (!ok) return null;
    return { key: `${name}${s}${top}`, text: `Bau ${nm(root)}${name === 'Dur' ? '-Dur' : name === 'Moll' ? '-Moll' : ` ${name}`}: Tippe ${steps[0].t} und ${steps[1].t}.`, hint: `Je ein Ton auf den beiden freien Saiten. ${steps[0].t} liegt ${iv[0]} Bünde über der 1, ${steps[1].t} liegt ${iv[1]} Bünde über der 1.`, frets: [from, from + 5], strings: set, oneEach: true, show: [{ s, f, t: '1', c: 'root' }], steps, chord: true };
  },
  tonleitern(l) {
    const major = l >= 3; const set = major ? [0, 2, 4, 5, 7, 9, 11] : [0, 3, 5, 7, 10];
    // Level 1 und 2: die bekannte Box ab dem Grundton auf der tiefen E-Saite
    const r = l === 0 ? 9 : rnd(1, 10); const root = midi(6, r);
    const from = l < 2 ? r - 1 : rnd(0, 9);
    const inside = cells(from, ALL).filter(([x, y]) => set.includes(mod(midi(x, y) - root)) && (l > 1 || (y >= r - 1 && y <= r + 3)));
    const miss = []; const want = l === 4 ? 2 : 1;
    for (let guard = 0; miss.length < want && guard < 50; guard++) { const c = pick(inside); if (!miss.includes(c) && c[1] > from - (l < 2 ? 1 : 0)) miss.push(c); }
    if (miss.length < want) return null;
    const lab = ([x, y]) => LABEL[mod(midi(x, y) - root)];
    return { key: `${root}${from}`, text: `${nm(root)}-${major ? 'Dur-Tonleiter' : 'Moll-Pentatonik'}: ${want === 1 ? 'Ein Ton fehlt. Wo?' : 'Zwei Töne fehlen. Wo?'}`, hint: major ? 'Nur zwischen 3 und 4 und zwischen 7 und 1 ist es eng.' : l < 2 ? 'Auf jeder Saite liegen zwei Töne. Wo ist nur einer?' : 'Die Töne einer Saite liegen immer zwei oder drei Bünde auseinander. Wo klafft eine größere Lücke?', frets: [from, from + 5], strings: ALL, show: inside.filter((c) => !miss.includes(c)).map((c) => ({ s: c[0], f: c[1], t: lab(c), c: lab(c) === '1' ? 'root' : 'note' })), steps: miss.map((c) => ({ hits: [c], t: lab(c) })), end: inside.map(([x, y]) => midi(x, y)).filter((m, i, a) => a.indexOf(m) === i).sort((a, b) => a - b) };
  },
  arpeggios(l) {
    const T = { d: ['-Dur', [0, 4, 7, 12]], m: ['-Moll', [0, 3, 7, 12]], m7: ['m7', [0, 3, 7, 10, 12]], j: ['maj7', [0, 4, 7, 11, 12]], 7: ['7', [0, 4, 7, 10, 12]] };
    const [name, iv] = T[pick([['d'], ['m'], ['d', 'm'], ['m7'], ['m7', 'j', '7', 'd', 'm']][l])];
    const s = pick(l < 2 ? [5, 6] : [3, 4, 5, 6]); const from = rnd(0, 9); const f = from + rnd(0, 5); const root = midi(s, f);
    const steps = iv.map((i) => ({ hits: cells(from, ALL).filter(([x, y]) => midi(x, y) === root + i), t: i === 12 ? '8' : LABEL[i] }));
    if (steps.some((x) => !x.hits.length)) return null;
    return { key: `${name}${s}`, text: `Spiel ${nm(root)}${name} Ton für Ton: ${steps.map((x) => x.t).join(' – ')}`, hint: 'Immer zum nächsthöheren Ton. Oft liegt er eine Saite weiter.', frets: [from, from + 5], strings: ALL, ordered: true, show: [{ s, f, t: '1', c: 'root' }], steps: steps.slice(1), end: iv.map((i) => root + i) };
  }
};
export function question(skill, level) { for (let i = 0; i < 400; i++) { const q = GEN[skill](level); if (q) return q; } throw new Error(`Keine Frage: ${skill} ${level}`); }

export const SKILLS = [
  { id: 'toene', name: 'Töne', sub: 'Finde jeden Ton auf dem Hals', c: '#E79A80', d: '#A85F49', icon: '<path d="M9 18V5l10-2v12"/><circle cx="6.500" cy="18" r="2.800" fill="currentColor"/><circle cx="16.500" cy="15" r="2.800" fill="currentColor"/>', levels: ['Dicke Saiten, unten', 'Dicke Saiten, oben', 'Mittlere Saiten', 'Dünne Saiten', 'Ganzer Hals mit ♯'] },
  { id: 'abstaende', name: 'Abstände', sub: 'Von der 1 zum richtigen Ton', c: '#A6C792', d: '#6C8C5A', icon: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>', levels: ['5 und 8', 'Hell oder dunkel', '♭3, 3, 4 und 5', '6, ♭7 und 7', 'Alles gemischt'] },
  { id: 'dreiklaenge', name: 'Dreiklänge', sub: 'Bau Akkorde aus drei Tönen', c: '#6FBFBB', d: '#3E8582', icon: '<path d="M12 4l9 16H3z"/>', levels: ['Dur', 'Moll', 'Dünne Saiten', 'Die 1 liegt irgendwo', 'Mit sus und vermindert'] },
  { id: 'tonleitern', name: 'Tonleitern', sub: 'Welcher Ton fehlt im Muster?', c: '#E9BD70', d: '#A97F37', icon: '<path d="M4 20v-5M9.500 20v-9M15 20V8M20.500 20V4"/>', levels: ['Deine Lick-Box', 'Box überall', 'Ganzer Hals', 'Dur-Tonleiter', 'Zwei Töne fehlen'] },
  { id: 'arpeggios', name: 'Arpeggios', sub: 'Akkorde Ton für Ton spielen', c: '#C6A2CC', d: '#8A6791', icon: '<circle cx="5" cy="18" r="2" fill="currentColor"/><circle cx="10" cy="13" r="2" fill="currentColor"/><circle cx="15" cy="9" r="2" fill="currentColor"/><circle cx="20" cy="5" r="2" fill="currentColor"/>', levels: ['Dur', 'Moll', 'Hell und dunkel', 'Samt-Akkorde (m7)', 'Alles gemischt'] }
];

// ---------- Fortschritt: Sterne je Level ----------
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* privat */ } };
const stars = (id) => Array.from({ length: 5 }, (_, i) => (load()[id] || [])[i] || 0);
const open = (st, i) => i === 0 || st[i - 1] > 0 || st[i] > 0;
const icon = (d, s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const STAR = (on) => `<svg class="${on ? 'on' : ''}" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.800-5 4.600 1.300 6.700-6-3.400-6 3.400 1.300-6.700-5-4.600 6.800-.800z"/></svg>`;
const row = (n) => `<span class="hs-stars" role="img" aria-label="${n} von 3 Sternen">${[1, 2, 3].map((k) => STAR(n >= k)).join('')}</span>`;

const sumOf = (id) => stars(id).reduce((a, b) => a + b, 0);
export const starCount = () => SKILLS.reduce((n, s) => n + sumOf(s.id), 0);
// Aufwärmen: der Skill mit den wenigsten Sternen
export const nextSkill = () => [...SKILLS].sort((a, b) => sumOf(a.id) - sumOf(b.id))[0];
export function halsCard() {
  const total = starCount();
  return `<section class="hs-card" aria-label="Hals-Trainer"><div class="hs-h"><div><h2>Hals-Trainer</h2><p>Das Spiel für zwischendurch, zwei Minuten pro Runde.</p></div><span>${STAR(true)}<b>${total}</b> von 75</span></div>
    <div class="hs-tiles">${SKILLS.map((s) => { const st = stars(s.id); const lv = st.filter(Boolean).length; return `<a class="hs-tile" style="--c:${s.c};--d:${s.d}" href="#/schule/hals-${s.id}">${icon(s.icon)}<span><b>${s.name}</b><small>${s.sub}</small></span><i>${lv === 5 ? 'Geschafft' : `Level ${lv + 1}`}</i></a>`; }).join('')}</div></section>`;
}

// Verweis aus einem Kapitel der Schule auf das passende Spiel
export function halsLink(id) {
  const s = SKILLS.find((x) => x.id === id); const lv = stars(id).filter(Boolean).length;
  return `<a class="hs-link" style="--c:${s.c}" href="#/schule/hals-${id}">${icon(s.icon, 22)}<span><b>Spiel dazu: ${s.name}</b><small>${s.sub}</small></span><i>${lv === 5 ? 'Geschafft' : `Level ${lv + 1}`}</i></a>`;
}

// ---------- Spiel ----------
export function renderHals(main, id, { getCtx, board, confetti }) {
  const S = SKILLS.find((s) => s.id === id);
  if (!S) { location.replace('#/schule'); return () => {}; }
  const guitar = new Guitar(getCtx);
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const clear = () => { timers.forEach(clearTimeout); timers.clear(); guitar.stop(); };
  const frame = (html) => {
    main.innerHTML = `<div class="wrap lesson hs" style="--c:${S.c};--d:${S.d}"><div class="lesson-top"><a class="round" href="#/schule" aria-label="Zur Übersicht"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a><div><h1 class="lesson-title">${S.name}</h1><div class="lesson-goal">${S.sub}</div></div></div>${html}</div>`;
  };

  function menu() {
    clear();
    const st = stars(id);
    frame(`<div class="hs-levels">${S.levels.map((n, i) => `<button data-l="${i}" ${open(st, i) ? '' : 'disabled'}><i>${i + 1}</i><span><b>${n}</b>${open(st, i) ? '' : `<small>Hol dir erst einen Stern in Level ${i}</small>`}</span>${row(st[i])}</button>`).join('')}</div>`);
    main.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => play(Number(b.dataset.l)); });
  }

  function play(level) {
    clear();
    const list = []; let last = '';
    while (list.length < N) { let q = question(id, level); for (let g = 0; q.key === last && g < 10; g++) q = question(id, level); last = q.key; list.push(q); }
    let k = 0, clean = 0, combo = 0, best = 0;

    function show() {
      if (k >= list.length) { finish(); return; }
      const q = list[k];
      const again = k >= N;
      frame(`<section class="card station hs-game"><div class="hs-top"><div class="hs-prog" role="img" aria-label="Frage ${k + 1} von ${list.length}">${list.map((_, i) => `<i class="${i < k ? 'ok' : i === k ? 'now' : ''}"></i>`).join('')}</div><b class="hs-combo" aria-live="polite">${combo > 1 ? `${combo} in Folge` : ''}</b></div>
        ${again ? '<span class="hs-again">Noch einmal, diesmal klappt es</span>' : ''}<h2>${q.text}</h2><div class="fb-wrap tap" id="fb"></div><p class="x-why" id="why" role="status"></p></section>
        <div class="lesson-nav"><button class="btn" id="tip">Tipp</button><button class="btn amber" id="nx" hidden>Weiter</button></div>`);
      const el = main.querySelector('#fb'), why = main.querySelector('#why');
      const b = board(el, { frets: q.frets, tap: true, strings: q.strings, dots: q.show });
      const todo = [...q.steps]; const got = []; const used = new Set(q.show.map((d) => `${d.s}:${d.f}`));
      const usedStrings = new Set(q.oneEach ? q.show.map((d) => d.s) : []);
      let miss = 0, over = false, helped = false;
      const good = (st) => st.hits.filter(([s, f]) => !used.has(`${s}:${f}`) && !(q.oneEach && usedStrings.has(s)));
      // Nur Treffer zulassen, mit denen die Frage lösbar bleibt (zwei Töne auf zwei Saiten)
      const solvable = (st, s) => !q.oneEach || todo.filter((x) => x !== st).every((x) => good(x).some(([y]) => y !== s));
      function glow() { const st = todo[0]; const h = good(st).find(([s]) => solvable(st, s)); if (!h) return; const it = b.add({ s: h[0], f: h[1], t: '?', c: 'ghost' }); it.g.classList.add('hs-glow'); later(() => it.g.remove(), 1500); }
      main.querySelector('#tip').onclick = () => { if (over) return; why.textContent = q.hint; if (helped) glow(); helped = true; };
      main.querySelector('#nx').onclick = () => { clear(); k++; show(); };
      el.addEventListener('click', (e) => {
        const h = e.target.closest('.fb-hit');
        if (!h || over) return;
        const s = Number(h.dataset.s), f = Number(h.dataset.f), key = `${s}:${f}`;
        if (used.has(key)) return;
        guitar.play({ seq: [midi(s, f)], gap: 1 });
        const st = (q.ordered ? todo.slice(0, 1) : todo).find((x) => good(x).some(([y, z]) => y === s && z === f) && solvable(x, s));
        if (!st) {
          miss++; combo = 0; main.querySelector('.hs-combo').textContent = '';
          const it = b.add({ s, f, t: nm(midi(s, f)), c: 'miss' });
          later(() => it.g.remove(), 900);
          const diff = todo.length === 1 && todo[0].hits.length === 1 && todo[0].hits[0][0] === s ? todo[0].hits[0][1] - f : 0;
          why.textContent = diff ? `Das ist ${nm(midi(s, f))}. Geh ${diff > 0 ? 'höher' : 'tiefer'}.` : `Das ist ${nm(midi(s, f))}. Probier weiter.`;
          if (miss >= 3) glow();
          return;
        }
        used.add(key); if (q.oneEach) usedStrings.add(s);
        todo.splice(todo.indexOf(st), 1); got.push(midi(s, f));
        b.pulse(b.add({ s, f, t: st.t, c: 'target' }));
        if (todo.length) { why.textContent = q.ordered ? `Gut. Jetzt die ${todo[0].t}.` : 'Gut. Noch einer.'; return; }
        over = true;
        const ok = miss === 0 && !helped;
        if (!again) { if (ok) { clean++; combo++; best = Math.max(best, combo); } else { combo = 0; list.push(q); } }
        why.innerHTML = `<b>${ok ? pick(['Genau!', 'Sitzt!', 'Stark!', 'Ja!']) : 'Geschafft.'}</b>`;
        if (ok && combo > 1 && !again) main.querySelector('.hs-combo').textContent = `${combo} in Folge`;
        const nx = main.querySelector('#nx'); nx.hidden = false; nx.focus({ preventScroll: true });
        main.querySelector('#tip').hidden = true;
        later(() => { if (q.chord) guitar.play({ chords: [[midi(q.show[0].s, q.show[0].f), ...got].sort((x, y) => x - y)], gap: 1.6 }); else if (q.end.length > 1) guitar.play({ seq: q.end, gap: q.end.length > 6 ? 0.14 : 0.3 }); }, 450);
      });
    }

    function finish() {
      clear();
      const n = clean === N ? 3 : clean >= 6 ? 2 : clean >= 4 ? 1 : 0;
      const d = load(); d[id] = stars(id); const before = d[id][level]; d[id][level] = Math.max(before, n); save(d);
      const more = n > 0 && level < 4;
      frame(`<section class="card station hs-end">${row(n)}<h2>${n === 3 ? 'Perfekte Runde' : n === 2 ? 'Richtig gut' : n === 1 ? 'Level geschafft' : 'Fast. Noch eine Runde?'}</h2><p>${clean} von ${N} auf Anhieb gefunden.${best > 2 ? ` Deine längste Serie: ${best}.` : ''}</p>${n === 0 ? '<p>Für den ersten Stern brauchst du vier. Nimm dir ruhig Zeit, hier läuft keine Uhr.</p>' : n < 3 ? `<p>Für ${n === 2 ? 'den dritten Stern: alle acht' : 'zwei Sterne: sechs von acht'}.</p>` : ''}</section>
        <div class="lesson-nav"><button class="btn" id="${more ? 'ag' : 'mn'}">${more ? 'Noch einmal' : 'Alle Level'}</button><button class="btn amber" id="${more ? 'up' : 'ag'}">${more ? `Level ${level + 2}` : 'Noch einmal'}</button></div>`);
      if (n === 3) confetti(); if (n) guitar.ding();
      const on = (q, f) => { const x = main.querySelector(q); if (x) x.onclick = f; };
      on('#ag', () => play(level)); on('#up', () => play(level + 1)); on('#mn', menu);
    }
    show();
  }
  menu();
  return clear;
}
