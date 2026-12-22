// Startseite („Heute“), Songabschnitte und Meilensteine. Der Lernweg selbst ist die Gitarrenschule.
import { logo } from './logo.js';
import { passedToday, openLessons, reviewLesson, theoryToday, theoryOpen, theoryCount } from './school.js';
import { ohrNext } from './ohr.js';
import { urlaub, setUrlaub, urlaubRows, urlaubSeg, urlaubMin, setUrlaubMin } from './urlaub.js';
import { nextSkill } from './hals.js';
import { LICKS } from './licks.js';
import { rows as planRows, dayMin, setDay, daySeg, pauseMin } from './plan.js';
import * as timer from './timer.js';
import * as stats from './stats.js';
import { INSTR } from './instrument.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'riff.bootcamp';
export const SDIABR = 'sdiabr';

export const PHASES = [
  { nr: 1, title: 'Fundament', sub: 'Ton, Stimmung, Bending mit Zielton', goals: ['Pentatonik Box 1 auswendig', 'Full-Bend trifft G♯ (±10 Cent)', 'Stimmen und Pegel vor jeder Aufnahme'], song: 'Intro · Takte 15–23' },
  { nr: 2, title: 'Rhythmus & Chuck', sub: 'Groove der Strophe, lückenlose Wechsel', goals: ['Strophe 1 bei 60 BPM', 'Chuck auf 2 und 4, satt und stumm', 'Wechsel Strophe → Refrain ohne Lücke'], song: 'Strophe und Refrain · Takte 24–37' },
  { nr: 3, title: 'Lead-Sprache', sub: 'Bendings, Vibrato, Fall-Bends', goals: ['Full-Bend halten mit Vibrato', 'Fall-Bend aus dem 14. Bund', 'Licks in Box 1 und 2 verbinden'], song: 'Solo und Bridge · Takte 56–67' },
  { nr: 4, title: 'Der ganze Song', sub: 'Alles am Stück, mit Dynamik', goals: ['Durchlauf im Originaltempo 67', 'Leise Strophe, laute Soli', 'Aufnahme mit Coach-Feedback'], song: 'Zero2Hero komplett · 132 Takte' },
  { nr: 5, title: 'Take 2 & Solo', sub: 'Die zwei schweren Versionen', goals: ['Take 2 Takt für Takt sauber', 'Solo: jedes Bending auf Tonhöhe', 'Beides am Stück zum Band-Track'], song: 'Slow Dancing · Take 2 und Solo' }
];

// Der komplette Song (Tab-Fassung „Zero2Hero“, eigene Taktzählung; die Schule nutzt die Kurzfassung mit 35 Takten): Abschnitte mit erstem und letztem Takt
export const ZERO = 'sdiabr-zero';
const PARTS = [['Live-Intro', 1, 14], ['Intro', 15, 23], ['Strophe 1', 24, 31], ['Refrain 1', 32, 37], ['Break', 38, 41], ['Strophe 2', 42, 49], ['Refrain 2', 50, 55], ['Solo', 56, 59], ['Bridge', 60, 67], ['Outro live', 68, 98], ['2. Gitarre: Intro, Break', 99, 103], ['2. Gitarre: Outro', 104, 132]];
const BARS = 132;
const size = ([, a, b]) => b - a + 1;
const takte = (a, b) => (a === b ? `Takt ${a}` : `Takte ${a}–${b}`);
// Heute dran: die nächsten zwei Takte im gewählten Abschnitt, danach der Abschnitt am Stück
function focus(s) {
  const part = PARTS[s.part] || PARTS[0];
  const [name, a, b] = part;
  const n = s.bars[s.part] || 0;
  const all = n >= size(part);
  const from = all ? a : a + n;
  const to = all ? b : Math.min(b, from + 1);
  return { name: `${name}, ${takte(from, to)}`, from, to, first: a, all, bpm: all ? 55 : 50 };
}

const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
  // Stand vor Version 46: zwei Ziele in Phase 2 sind neu, alte Haken dort nicht übernehmen
  if (!s.bars && s.goals && s.goals.p1) s.goals.p1 = s.goals.p1.filter((j) => j === 1);
  return { phase: 0, part: 0, bars: {}, goals: {}, days: {}, ...s };
}
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* privat */ } }

// Startadresse ins Practice Studio: Takte als Loop. Ohne Freischaltung fragt das Studio nach dem Code
const studioHref = (w) => `#/song/${ZERO}/ueben?von=${w.from}&bis=${w.to}&bpm=${w.bpm}&name=${encodeURIComponent(w.name)}`;

// Im Urlaub: Theorie, Hals-Trainer, Hören und Mitlesen
function awaySteps(s) {
  const w = focus(s); const art = stats.todayBy(); const man = s.days[today()] || [];
  const did = theoryToday(); const todo = theoryOpen(); const sk = nextSkill();
  const lesson = (i) => {
    if (did[i]) return { t: did[i].title, s: 'Heute geschafft', href: `#/schule/${did[i].id}`, auto: true };
    const L = todo[i - Math.min(i, did.length)];
    return L ? { t: L.title, s: L.goal, href: `#/schule/${L.id}`, auto: false } : { t: 'Lieblingseinheit noch einmal lesen', s: 'Alle Quizze sind schon geschafft.', href: '#/schule', auto: false };
  };
  const make = {
    theorie: () => ({ tag: 'Theorie', ...lesson(0) }),
    theorie2: () => ({ tag: 'Theorie, zweite Einheit', ...lesson(1) }),
    spiel: () => ({ tag: 'Hals-Trainer', t: sk.name, s: sk.sub, href: `#/schule/hals-${sk.id}`, auto: (art.hals || 0) >= 150 }),
    ohr: () => ({ tag: 'Hör-Training', t: ohrNext(), s: 'Am besten mit Kopfhörern.', href: '#/schule/hoeren', auto: (art.ohr || 0) >= 120 }),
    lesen: () => ({ tag: 'Mitlesen: Track hören, Tab verfolgen', t: w.name, s: 'Track abspielen, Regler GITARRE aufdrehen, mit den Augen folgen.', href: studioHref(w), auto: (art.song || 0) >= 180 })
  };
  return urlaubRows().map(([k, min]) => { const x = make[k](); const id = `u-${k}`; return { k: id, min, ...x, done: x.auto || man.includes(id) }; });
}

// Die Bausteine für heute, passend zur gewählten Zeit. Was die App selbst merkt, hakt sie selbst ab
function steps(s) {
  if (urlaub()) return awaySteps(s);
  const w = focus(s);
  const art = stats.todayBy();
  const man = s.days[today()] || [];
  const did = passedToday(); const todo = openLessons(); const again = reviewLesson();
  const sk = nextSkill();
  const part = PARTS[s.part] || PARTS[0]; const till = part[1] + Math.max(1, Math.min(size(part), (s.bars[s.part] || 0) + (w.all ? 0 : 2))) - 1;
  let sits = {}; try { sits = JSON.parse(localStorage.getItem('riff.licks')) || {}; } catch (e) { /* leer */ }
  const lick = LICKS.find((x) => !sits[x.id]) || LICKS[0];
  const plan = planRows();
  const songMin = (k) => (plan.find((x) => x[0] === k) || [0, 0])[1];
  // i-te Einheit des Tages: schon geschafft, sonst die nächste offene
  const lesson = (i) => {
    if (did[i]) return { t: did[i].title, s: 'Heute geschafft', href: `#/schule/${did[i].id}`, auto: true };
    const L = todo[i - Math.min(i, did.length)] || again;
    return { t: L ? L.title : 'Lieblingseinheit wiederholen', s: L ? (L.ready ? 'Die Theorie hast du schon. Jetzt spielst du es.' : L.goal) : 'Such dir aus, was dir Spaß macht.', href: L ? `#/schule/${L.id}` : '#/schule', auto: false };
  };
  const make = {
    warm: () => ({ tag: 'Aufwärmen', t: `Hals-Trainer: ${sk.name}`, s: sk.sub, href: `#/schule/hals-${sk.id}`, auto: (art.hals || 0) >= 90 }),
    schule: () => ({ tag: 'Gitarrenschule', ...lesson(0) }),
    schule2: () => ({ tag: 'Gitarrenschule, zweite Einheit', ...lesson(1) }),
    song: () => ({ tag: 'Kompletter Song', t: w.name, s: w.all ? `Den ganzen Abschnitt am Stück bei ${w.bpm} BPM.` : w.from > w.first ? `Ab Takt ${w.first} einmal durch, dann das neue Stück bei ${w.bpm} BPM.` : `Langsam anfangen, bei ${w.bpm} BPM.`, href: studioHref(w), auto: (art.song || 0) >= songMin('song') * 60 }),
    song2: () => ({ tag: 'Kompletter Song, am Stück', t: `${part[0]}, ${takte(part[1], till)}`, s: 'Alles zusammen, was du in diesem Abschnitt schon kannst.', href: studioHref({ ...w, from: part[1], to: till, name: `${part[0]}, ${takte(part[1], till)}` }), auto: (art.song || 0) >= (songMin('song') + songMin('song2')) * 60 }),
    jam: () => ({ tag: 'Frei spielen', t: `Lick: ${lick.name}`, s: 'Über den Backing-Track. Wenig Töne, viel Gefühl.', href: '#/pentatonik', auto: (art.licks || 0) >= 180 })
  };
  let p = 0;
  return plan.map(([k, min]) => {
    if (k === 'pause') { const id = `p${p++}`; return { k: id, pause: true, t: 'Pause', min, done: man.includes(id) }; }
    const x = make[k](); return { k, min, ...x, done: x.auto || man.includes(k) };
  }).map((x, i, all) => (x.pause && !x.done && all.slice(i + 1).some((y) => !y.pause && y.done) ? { ...x, done: true } : x)); // weitergespielt heißt: Pause ist vorbei
}
// Für den Timer: Pause abhaken und sagen, was danach kommt
export function markPause(i) { const x = load(); const t = today(); const d = x.days[t] || []; if (!d.includes(`p${i}`)) x.days = { [t]: [...d, `p${i}`] }; save(x); }
// Nach einer Pause geht es mit dem Teil danach weiter, auch wenn davor etwas offen blieb
const pickNext = (list) => { const from = list.findLastIndex((x) => x.pause && x.done) + 1; const open = (x) => !x.pause && !x.done; return list.slice(from).find(open) || list.find(open) || null; };
export const upNext = () => pickNext(steps(load()));

const svg = (d, s = 18, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const check = svg('<path d="M5 12l5 5 9-10"/>', 16, 2.8);
const chev = svg('<path d="M9 6l6 6-6 6"/>');
const play = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const gear = svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>', 22);
const MODULES = [
  { img: 'riff-notizbuch', t: 'Hals-Trainer', s: 'Töne und Formen als Spiel', href: '#/schule?hals' },
  { img: 'technik-metronom', t: 'Stimmen & Metronom', s: 'Dazu der Bending-Check', href: '#/tools' },
  { img: 'sound-amp', t: 'Sound', s: 'ToneX-Werte für Clean und Lead', href: '#/sound' },
  { img: 'songcover', t: 'Songabschnitte', s: 'Alle 132 Takte im Überblick', href: '#/abschnitte' }
];
const partBars = (s, i) => Math.min(size(PARTS[i]), s.bars[i] || 0);
export function knownBars() { const s = load(); return { known: PARTS.reduce((n, _, i) => n + partBars(s, i), 0), all: BARS }; }
const strip = (s) => `<div class="bc-bars" aria-hidden="true" style="grid-template-columns:${PARTS.map((x) => `minmax(0, ${size(x)}fr)`).join(' ')}">${PARTS.map((x, i) => `<i class="${i === s.part ? 'focus' : ''}"><b style="width:${(partBars(s, i) / size(x)) * 100}%"></b></i>`).join('')}</div>`;
// Ändern, speichern, neu zeichnen – der Fokus bleibt auf der gedrückten Taste
const wire = (root, redraw, attr, change) => root.querySelectorAll(`[data-${attr}]`).forEach((el) => {
  el.onclick = () => {
    const v = el.dataset[attr];
    const x = load();
    change(x, v);
    save(x);
    redraw();
    const again = root.querySelector(`[data-${attr}="${v}"]`);
    if (again) again.focus({ preventScroll: true });
  };
});
const flip = (a, v) => (a.includes(v) ? a.filter((y) => y !== v) : [...a, v]);

// ---------- Startseite ----------
// Name aus den Einstellungen im Keyboard-Teil, sonst der voreingestellte
const wer = () => { try { const d = JSON.parse(localStorage.getItem('pianova.v1')); return d && typeof d.name === 'string' ? d.name : 'Marcel'; } catch (e) { return 'Marcel'; } };
export function renderHeute(main) {
  const s = load();
  const away = urlaub(); const th = away ? theoryCount() : null;
  const rows = steps(s);
  const total = rows.reduce((n, x) => n + x.min, 0);
  const left = !rows.some((x) => !x.done && !x.pause) ? 0 : rows.filter((x) => !x.done).reduce((n, x) => n + x.min, 0);
  const next = pickNext(rows);
  const pm = away ? 0 : pauseMin();
  const { known } = knownBars();
  const wk = stats.week();
  const max = Math.max(20, ...wk.map((d) => d.minutes));
  main.innerHTML = `<div class="bc">
  <section class="bc-hero">
    <div class="bc-hero-in">
      <div class="bc-logo" aria-hidden="true">${logo()}</div>
      <h1 class="bc-hallo">Hallo${wer() ? ` <b>${esc(wer())}!</b>` : '!'}</h1>
      <p class="bc-focus">${next ? 'Bereit für die nächste Session?' : 'Für heute ist alles geschafft. Stark.'}</p>
      <div class="bc-actions">${next ? `<a class="go" id="goOn" href="${next.href}"><i>${play}</i><span><b>${rows.some((x) => x.done) ? 'Weiter üben' : away ? 'Loslegen' : 'Üben starten'}</b><small>${esc(next.t)}</small></span>${chev}</a>` : '<a class="btn" href="#/schule">Noch mehr üben</a>'}</div>
    </div>
    <div class="bc-pic" aria-hidden="true"></div>
    <a class="round bc-gear" href="#/einstellungen" aria-label="Einstellungen">${gear}</a>
    <div class="instr-top">${INSTR}</div>
  </section>
  <div class="bc-body">
  <div class="bc-grid">
    <section aria-labelledby="bc-today">
      <div class="bc-h"><h2 id="bc-today">Heute</h2><span aria-live="polite">${left ? (left === total ? stats.formatMinutes(total) : `Noch ${stats.formatMinutes(left)}`) : 'Alles geschafft'}</span></div>
      ${away ? `<div class="ur-bar"><span><b>Urlaubsmodus</b>Alles hier geht ohne Gitarre.</span><button class="btn" data-ur="0">Wieder zu Hause</button></div>${urlaubSeg()}` : daySeg()}
      <div class="bc-meter" aria-hidden="true"><i style="width:${((total - left) / total) * 100}%"></i></div>
      ${pm ? `<p class="bc-pn">${pm} Minuten Pause sind eingerechnet. ${timer.running() ? 'Der Timer läuft mit.' : 'Mit „Üben starten“ läuft der Pausen-Timer mit.'}</p>` : ''}
      ${rows.map((x) => x.pause ? `<div class="bc-pause ${x.done ? 'done' : ''}"><span>Pause</span><span>${x.min} Min.</span></div>` : `<div class="bc-row ${x === next ? 'now' : ''} ${x.done ? 'done' : ''}">
          <button class="bc-chk" data-bcd="${x.k}" aria-pressed="${x.done}" ${x.auto ? 'disabled' : ''} aria-label="${esc(x.t)} erledigt"><span>${x.done ? check : ''}</span></button>
          <a href="${x.href}"><span class="bc-tx"><small>${esc(x.tag)}</small><b>${esc(x.t)}</b><span>${esc(x.s)}</span></span><span class="bc-min">${x.min} Min.</span>${chev}</a></div>`).join('')}
      ${away ? '' : `<div class="ur-foot"><a class="bc-tune" href="#/tools">Vorher kurz stimmen ${chev}</a><button class="bc-tune" data-ur="1">Ohne Gitarre unterwegs? ${chev}</button></div>`}
    </section>
    <div class="bc-side">
      ${away ? `<a class="bc-card" href="#/schule"><div class="bc-h"><h2>Deine Theorie</h2><span>${th.n} von ${th.all}</span></div><div class="bc-meter" style="margin:0" aria-hidden="true"><i style="width:${(th.n / th.all) * 100}%"></i></div><p>${th.wait ? `${th.wait === 1 ? 'Eine Mission wartet' : `${th.wait} Missionen warten`} zu Hause` : 'Zur Gitarrenschule'} ${chev}</p></a>` : `<a class="bc-card" href="#/abschnitte"><div class="bc-h"><h2>Dein Song</h2><span>${known} von ${BARS} Takten</span></div>${strip(s)}<p>Dran: ${esc(focus(s).name)} ${chev}</p></a>`}
      <a class="bc-card" href="#/fortschritt"><div class="bc-h"><h2>Deine Woche</h2><span>${stats.formatMinutes(wk.reduce((n, d) => n + d.minutes, 0))}</span></div>
        <div class="week">${wk.map((d) => `<div class="col"><div class="b ${d.today ? 'is-today' : d.minutes ? '' : 'zero'}" style="height:${d.minutes ? Math.max(8, (d.minutes / max) * 100) : 5}%"></div><span class="${d.today ? 'is-today' : ''}">${d.label}</span></div>`).join('')}</div></a>
    </div>
  </div>
  <section aria-labelledby="bc-mod"><h2 id="bc-mod">Schnell hin</h2>
    <div class="bc-mods">${MODULES.map((m) => `<a href="${m.href}"><img src="./assets/images/${m.img}.webp" alt="" width="1448" height="1086" loading="lazy"><span><b>${esc(m.t)}</b><small>${esc(m.s)}</small></span></a>`).join('')}</div>
  </section>
  </div></div>`;
  const redraw = () => renderHeute(main);
  wire(main, redraw, 'bcd', (x, v) => { const t = today(); x.days = { [t]: flip(x.days[t] || [], v) }; });
  const go = main.querySelector('#goOn');
  if (go && !away) go.onclick = () => { if (timer.hasPauses() && !timer.running()) timer.begin(); };
  main.querySelectorAll('[data-ur]').forEach((el) => { el.onclick = () => { if (timer.running()) timer.stop(); setUrlaub(el.dataset.ur === '1'); redraw(); window.scrollTo(0, 0); const b = main.querySelector('[data-ur]'); if (b) b.focus({ preventScroll: true }); }; });
  main.querySelectorAll('[data-uday]').forEach((el) => { el.onclick = () => { setUrlaubMin(el.dataset.uday); redraw(); main.querySelector(`[data-uday="${urlaubMin()}"]`).focus({ preventScroll: true }); }; });
  main.querySelectorAll('[data-day]').forEach((el) => { el.onclick = () => { if (timer.running() && Number(el.dataset.day) !== dayMin()) timer.stop(); setDay(el.dataset.day); redraw(); main.querySelector(`[data-day="${dayMin()}"]`).focus({ preventScroll: true }); }; });
}

// ---------- Songabschnitte ----------
export function renderAbschnitte(main) {
  const s = load();
  const w = focus(s);
  const part = PARTS[s.part] || PARTS[0];
  const here = partBars(s, s.part);
  const { known } = knownBars();
  main.innerHTML = `<div class="wrap bc-song">
    <div class="page-head"><div><h1>Songabschnitte</h1><div class="sub">„Slow Dancing in a Burning Room“, kompletter Song mit ${BARS} Takten</div></div></div>
    <p class="bc-total" aria-live="polite"><b>${known} von ${BARS}</b> Takten spielst du schon</p>
    ${strip(s)}
    <div class="bc-known"><span aria-live="polite">${esc(part[0])}: <b>${here} von ${size(part)}</b> Takten</span><button class="bc-step" data-known="-1" aria-label="Einen Takt weniger" ${here <= 0 ? 'disabled' : ''}>−</button><button class="bc-step" data-known="1" aria-label="Einen Takt mehr" ${here >= size(part) ? 'disabled' : ''}>+</button></div>
    <a class="btn amber" href="${studioHref(w)}">${play}${esc(w.name)} üben</a>
    <div class="bc-parts" role="group" aria-label="Abschnitt wählen">${PARTS.map((x, i) => `<button data-part="${i}" aria-pressed="${i === s.part}"><b>${x[0]}</b><span>${takte(x[1], x[2])}</span><em>${partBars(s, i) >= size(x) ? 'Sitzt' : `${partBars(s, i)}/${size(x)}`}</em></button>`).join('')}</div>
    <p class="bc-hint">Zur Taktzählung: Hier zählt der komplette Song (Tab „Zero2Hero“). Schule und Licks nutzen die Kurzfassung mit 35 Takten (Tab „Andy Hillier“). Darum beginnt das Intro dort bei Takt 1 und hier bei Takt 15.</p></div>`;
  const redraw = () => renderAbschnitte(main);
  wire(main, redraw, 'part', (x, v) => { x.part = Number(v); });
  wire(main, redraw, 'known', (x, v) => { x.bars = { ...x.bars, [x.part]: Math.max(0, Math.min(size(PARTS[x.part]), (x.bars[x.part] || 0) + Number(v))) }; });
}

// ---------- Meilensteine (auf der Seite Fortschritt) ----------
// Kurznamen und Zeichen für die Darstellung als Abzeichen
const KURZ = [['Box 1 auswendig', 'Full-Bend auf G♯', 'Stimmen und Pegel'], ['Strophe bei 60 BPM', 'Chuck auf 2 und 4', 'Wechsel ohne Lücke'], ['Bend mit Vibrato', 'Fall-Bend 14. Bund', 'Box 1 und 2 verbinden'], ['Durchlauf in 67 BPM', 'Leise und laut', 'Aufnahme mit Feedback'], ['Take 2 sauber', 'Solo-Bendings', 'Am Stück zur Band']];
const ZEICHEN = ['<circle cx="6" cy="8" r="2"/><circle cx="12" cy="14" r="2"/><circle cx="18" cy="8" r="2"/><path d="M3 4h18M3 20h18"/>', '<path d="M8 21h8l-2-17h-4z"/><path d="M12 15l5-8"/>', '<path d="M5 19c4 0 6-4 7-9l1-5"/><path d="M10 7l3-3 3 3"/>', '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4"/>'];
const hex = (on, d) => `<svg width="64" height="70" viewBox="0 0 92 100" aria-hidden="true"><path d="M46 4l38 22v48L46 96 8 74V26z" fill="${on ? '#2A1A20' : '#0F0E14'}" stroke="${on ? '#D8895A' : '#473D53'}" stroke-width="3.500" stroke-linejoin="round"/><g transform="translate(26 30) scale(1.67)" fill="none" stroke="${on ? '#E8A077' : '#9095A1'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
export function milestones(root) {
  const s = load();
  const all = PHASES.flatMap((p, i) => p.goals.map((x, j) => ({ x, i, j, on: (s.goals[`p${i}`] || []).includes(j) })));
  root.innerHTML = `<div class="erf-h"><h2>Erfolge</h2><span>${all.filter((g) => g.on).length} von ${all.length}</span></div><p class="erf-s">Deine Meilensteine an der Gitarre. Tipp einen an, wenn du ihn geschafft hast.</p>
    <div class="erf-g">${PHASES.map((p, i) => `<div><b>${p.nr} ${esc(p.title)}</b><ul>${p.goals.map((x, j) => { const on = (s.goals[`p${i}`] || []).includes(j); return `<li><button data-bcg="${i}:${j}" aria-pressed="${on}" aria-label="${esc(x)}" title="${esc(x)}">${hex(on, ZEICHEN[i])}<span>${esc(KURZ[i][j])}</span></button></li>`; }).join('')}</ul></div>`).join('')}</div>`;
  wire(root, () => milestones(root), 'bcg', (x, v) => { const [p, j] = v.split(':').map(Number); x.goals[`p${p}`] = flip(x.goals[`p${p}`] || [], j); });
}
