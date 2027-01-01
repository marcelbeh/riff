// Hör-Training: fünf Level, ganz ohne Gitarre. Vor jedem Level erst zwei Beispiele, dann acht Fragen.
import { Guitar } from './synth.js';
const KEY = 'riff.ohr';
const N = 8;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const dur = (r) => [r, r + 7, r + 12, r + 16, r + 19], moll = (r) => [r, r + 7, r + 12, r + 15, r + 19];
const SONG = { 'C♯m': [49, 56, 61, 64], A: [45, 52, 57, 61, 64], E: [40, 52, 56, 59, 64], B: [47, 54, 59, 63, 66] };
// Linien in C♯-Moll-Pentatonik: alle bis auf den letzten Ton
const LINES = [[68, 66, 64], [64, 66, 64], [71, 68, 66, 64], [61, 64, 66], [73, 71, 68], [66, 68, 64]];
const line = (notes) => ({ chords: [SONG['C♯m'], ...notes.map((m) => [m])], gap: 0.55 });
const bend = (m, amt) => ({ bends: [[m + 2, 0], [m, amt]] });

export const LEVELS = [
  { t: 'Höher oder tiefer?', q: 'Ist der zweite Ton höher oder tiefer?', say: 'Du hörst zwei Töne. Höher heißt auf dem Hals: weiter Richtung Korpus oder auf eine dünnere Saite.', opt: ['Höher', 'Tiefer'],
    ex: [['Höher', { seq: [57, 64], gap: 0.8 }], ['Tiefer', { seq: [64, 57], gap: 0.8 }]],
    make() { const a = rnd(52, 68), up = Math.random() < 0.5, d = rnd(1, 5); return { play: { seq: [a, up ? a + d : a - d], gap: 0.8 }, ok: up ? 0 : 1, why: `Der Unterschied war ${d === 1 ? 'nur ein Bund' : `${d} Bünde`}.` }; } },
  { t: 'Hell oder dunkel?', q: 'Klingt der Akkord hell oder dunkel?', say: 'Dur klingt hell und offen, Moll dunkel und nachdenklich. Den Unterschied macht ein einziger Ton, einen Bund tiefer.', opt: ['Hell (Dur)', 'Dunkel (Moll)'],
    ex: [['Hell', { chords: [dur(45)], gap: 1.8 }], ['Dunkel', { chords: [moll(45)], gap: 1.8 }]],
    make() { const r = rnd(41, 50), d = Math.random() < 0.5; return { play: { chords: [d ? dur(r) : moll(r)], gap: 1.8 }, ok: d ? 0 : 1, why: d ? 'Das war Dur, mit der hellen 3.' : 'Das war Moll, mit der dunklen ♭3.' }; } },
  { t: 'Kommt es nach Hause?', q: 'Klingt die Linie fertig oder bleibt sie offen?', say: 'Zuerst hörst du den Akkord C♯m, dein Zuhause. Endet die Linie danach auf C♯, klingt sie fertig. Endet sie woanders, fehlt noch etwas.', opt: ['Fertig', 'Offen'],
    ex: [['Fertig', line([68, 66, 64, 61])], ['Offen', line([68, 66, 64, 66])]],
    make() { const l = pick(LINES), home = Math.random() < 0.5; const end = home ? (l[l.length - 1] > 67 ? 73 : 61) : pick([66, 71].filter((x) => x !== l[l.length - 1])); return { play: line([...l, end]), ok: home ? 0 : 1, why: home ? 'Die Linie endet auf C♯, deinem Zuhause.' : `Die Linie endet auf ${end === 66 ? 'F♯' : 'B'}. Das will weiter.` }; } },
  { t: 'Sitzt das Bending?', q: 'Trifft das Bending den Zielton?', say: 'Zuerst hörst du den Zielton, dann das Bending. Es soll genau dort ankommen. Dieses Ohr brauchst du für jedes Solo.', opt: ['Sitzt', 'Zu tief'],
    ex: [['Sitzt', bend(66, 2)], ['Zu tief', bend(66, 1.2)]],
    make() { const m = pick([64, 66, 68, 71]), ok = Math.random() < 0.5; return { play: bend(m, ok ? 2 : pick([1, 1.2, 1.4])), ok: ok ? 0 : 1, why: ok ? 'Genau auf dem Zielton.' : 'Es kam nicht ganz oben an. Auf der Gitarre hieße das: noch etwas weiter schieben.' }; } },
  { t: 'Akkorde aus dem Song', q: 'Welcher Akkord kommt nach C♯m?', say: 'Du hörst erst C♯m, dann einen zweiten Akkord. A klingt tief und weich, E liegt am tiefsten und klingt weit, B drängt nach oben.', opt: ['A', 'E', 'B'],
    ex: ['A', 'E', 'B'].map((x) => [x, { chords: [SONG['C♯m'], SONG[x]], gap: 1.4 }]),
    make() { const i = rnd(0, 2); const n = 'AEB'[i]; return { play: { chords: [SONG['C♯m'], SONG[n]], gap: 1.4 }, ok: i, why: `Das war ${n}.` }; } }
];

const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(x && x.level) ? x : { level: [] }; } catch (e) { return { level: [] }; } };
const stars = () => LEVELS.map((_, i) => load().level[i] || 0);
const save = (level) => { try { localStorage.setItem(KEY, JSON.stringify({ level })); } catch (e) { /* privat */ } };
const open = (st, i) => i === 0 || st[i - 1] > 0 || st[i] > 0;
export const ohrNext = () => { const st = stars(); const i = st.findIndex((x) => x < 2); return LEVELS[i < 0 ? 0 : i].t; };
const STAR = (on) => `<svg class="${on ? 'on' : ''}" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.800-5 4.600 1.300 6.700-6-3.400-6 3.400 1.300-6.700-5-4.600 6.800-.800z"/></svg>`;
const row = (n) => `<span class="hs-stars" role="img" aria-label="${n} von 3 Sternen">${[1, 2, 3].map((k) => STAR(n >= k)).join('')}</span>`;
const EAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0116 0v2M4 14h3v6H5a1 1 0 01-1-1zM20 14h-3v6h2a1 1 0 001-1z"/></svg>';
export function ohrLink() { const lv = stars().filter(Boolean).length; return `<a class="hs-link ohr-link" style="--c:var(--violett-schrift)" href="#/schule/hoeren">${EAR}<span><b>Hör-Training</b><small>Geht ohne Gitarre, zwei Minuten pro Runde</small></span><i>${lv === 5 ? 'Geschafft' : `Level ${lv + 1}`}</i></a>`; }

export function renderOhr(main, { getCtx, confetti }) {
  const guitar = new Guitar(getCtx);
  const frame = (html) => { main.innerHTML = `<div class="wrap lesson hs" style="--c:var(--violett-schrift);--d:var(--hoeren-tief)"><div class="lesson-top"><a class="round" href="#/pentatonik?ohr" aria-label="Zur Übersicht"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a><div><h1 class="lesson-title">Hör-Training</h1><div class="lesson-goal">Hören, was passiert. Ganz ohne Gitarre.</div></div></div>${html}</div>`; };
  const $ = (q) => main.querySelector(q);

  function menu() {
    guitar.stop();
    const st = stars();
    frame(`<div class="hs-levels">${LEVELS.map((L, i) => `<button data-l="${i}" ${open(st, i) ? '' : 'disabled'}><i>${i + 1}</i><span><b>${L.t}</b>${open(st, i) ? '' : `<small>Hol dir erst einen Stern in Level ${i}</small>`}</span>${row(st[i])}</button>`).join('')}</div>`);
    main.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => intro(Number(b.dataset.l)); });
  }
  function intro(l) {
    guitar.stop();
    const L = LEVELS[l];
    frame(`<section class="card station"><div class="x-q"><span class="x-cnt">Erst anhören</span><h2>${L.t}</h2><p class="hs-say ohr-say">${L.say}</p><div class="x-opts">${L.ex.map(([t], i) => `<button data-x="${i}">▶ ${t}</button>`).join('')}</div></div></section>
      <div class="lesson-nav"><button class="btn" id="bk">Alle Level</button><button class="btn amber" id="go">Los</button></div>`);
    main.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => guitar.play(L.ex[b.dataset.x][1]); });
    $('#bk').onclick = menu; $('#go').onclick = () => play(l);
  }
  function play(l) {
    const L = LEVELS[l]; let k = 0, hit = 0, row3 = 0, lastOk = -1;
    const ask = () => {
      let Q = L.make();
      if (Q.ok === lastOk) { row3++; for (let g = 0; row3 >= 3 && Q.ok === lastOk && g < 40; g++) Q = L.make(); }
      if (Q.ok !== lastOk) { row3 = 1; lastOk = Q.ok; }
      frame(`<section class="card station"><div class="hs-top"><div class="hs-prog" role="img" aria-label="Frage ${k + 1} von ${N}">${Array.from({ length: N }, (_, i) => `<i class="${i < k ? 'ok' : i === k ? 'now' : ''}"></i>`).join('')}</div></div>
        <div class="x-q"><h2>${L.q}</h2><button class="btn" id="pl">▶ Anhören</button><div class="x-opts">${L.opt.map((o, i) => `<button data-o="${i}">${o}</button>`).join('')}</div><p class="x-why" id="why" role="status"></p></div></section>
        <div class="lesson-nav"><button class="btn" id="bk">Abbrechen</button><button class="btn amber" id="nx" hidden>${k === N - 1 ? 'Ergebnis' : 'Weiter'}</button></div>`);
      $('#pl').onclick = () => guitar.play(Q.play);
      $('#bk').onclick = menu;
      $('#nx').onclick = () => { k++; if (k < N) ask(); else end(); };
      main.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => {
        const ok = Number(b.dataset.o) === Q.ok; if (ok) hit++;
        main.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; });
        b.classList.add(ok ? 'ok' : 'no'); $(`[data-o="${Q.ok}"]`).classList.add('ok');
        $('#why').innerHTML = `<b>${ok ? pick(['Genau.', 'Richtig.', 'Gutes Ohr.']) : 'Nicht ganz.'}</b> ${Q.why}${ok ? '' : ' Hör es dir noch einmal an.'}`;
        $('#nx').hidden = false; $('#nx').focus({ preventScroll: true });
      }; });
      guitar.play(Q.play);
    };
    const end = () => {
      guitar.stop();
      const n = hit === N ? 3 : hit >= 7 ? 2 : hit >= 6 ? 1 : 0; // Raten allein soll nicht reichen
      const st = stars(); st[l] = Math.max(st[l], n); save(st);
      const more = n > 0 && l < LEVELS.length - 1;
      frame(`<section class="card station hs-end">${row(n)}<h2>${n === 3 ? 'Perfekte Runde' : n ? 'Level geschafft' : 'Fast. Noch eine Runde?'}</h2><p>${hit} von ${N} richtig gehört.</p>${n === 0 ? '<p>Für den ersten Stern brauchst du sechs. Hör dir vorher noch einmal die Beispiele an.</p>' : ''}</section>
        <div class="lesson-nav"><button class="btn" id="mn">Alle Level</button><button class="btn amber" id="ag">${more ? `Level ${l + 2}` : 'Noch einmal'}</button></div>`);
      if (n === 3) confetti(); if (n) guitar.ding();
      $('#mn').onclick = menu; $('#ag').onclick = () => intro(more ? l + 1 : l);
    };
    ask();
  }
  menu();
  return () => guitar.stop();
}
