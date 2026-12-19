// Startseite: Trainingsplan, Tagesmission und vorinstallierte Songs.
import { logo, FULL_NAME } from './logo.js';
import * as db from './db.js';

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

// Der ganze Song in der Fassung „Zero2Hero“: Abschnitte mit erstem und letztem Takt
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

const COACH = { date: '14. Dezember', notes: ['Aufnahme übersteuert: Eingang leiser stellen.', 'Gitarre ca. 10 Cent zu tief: vorher stimmen.', 'Full-Bend auf der G-Saite, 11. Bund, kommt nur halb hoch.'] };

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

function mission(w, song) {
  return [
    { k: 'warm', tag: 'Aufwärmen', min: 5, t: 'Pentatonik Box 1', s: 'C♯-Moll ab dem 9. Bund. Erst anhören, dann mitspielen.', href: '#/schule/box' },
    { k: 'tech', tag: 'Technik', min: 5, t: 'Bending mit Zielton', s: 'G-Saite, 11. Bund: ziehen bis G♯ (klingt wie der 13. Bund).', href: '#/tools' },
    { k: 'song', tag: 'Song', min: 10, t: w.name, s: w.all ? `Den ganzen Abschnitt am Stück bei ${w.bpm} BPM.` : w.from > w.first ? `Ab Takt ${w.first} einmal durch, dann das neue Stück bei ${w.bpm} BPM.` : `Langsam anfangen, bei ${w.bpm} BPM.`, href: song },
    { k: 'jam', tag: 'Frei spielen', min: 5, t: 'Ein Lick über den Backing-Track', s: 'Wenig Töne, viel Gefühl.', href: '#/pentatonik' }
  ];
}

const svg = (d, s = 18, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const check = svg('<path d="M5 12l5 5 9-10"/>', 16, 2.8);
const chev = svg('<path d="M9 6l6 6-6 6"/>');
const play = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const gear = svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>', 22);
const MODULES = [
  { img: 'technik-metronom', t: 'Gitarrenschule', s: '16 Einheiten bis zum ganzen Song', href: '#/schule' },
  { img: 'sound-amp', t: 'Sound', s: 'ToneX-Werte für Clean und Lead', href: '#/sound' },
  { img: 'riff-notizbuch', t: 'Riffs & Licks', s: '14 komplette Licks für den Song', href: '#/pentatonik' },
  { img: 'songcover', t: 'Practice Studio', s: 'Tab, Loop und Tempo-Leiter', href: '#/studio' }
];

// Oberer Teil der Startseite. Gibt HTML zurück und bindet danach die Ereignisse.
export function bootcampHome() {
  const s = load();
  const w = focus(s);
  const done = s.days[today()] || [];
  const start = studioHref(w);
  const rows = mission(w, start);
  const mins = rows.filter((r) => done.includes(r.k)).reduce((n, r) => n + r.min, 0);
  const next = rows.find((r) => !done.includes(r.k));
  const part = PARTS[s.part] || PARTS[0];
  const kn = (i) => Math.min(size(PARTS[i]), s.bars[i] || 0);
  const here = kn(s.part);
  const known = PARTS.reduce((n, _, i) => n + kn(i), 0);
  const html = `
  <section class="bc-hero">
    <div class="bc-hero-in">
      <h1 class="bc-logo"><span class="vh">${FULL_NAME}</span>${logo('hero')}</h1>
      <p class="bc-focus">Heute: ${esc(w.name)} bei ${w.bpm} BPM.</p>
      <div class="bc-actions"><a class="btn amber" href="${start}">${play}Session starten</a><button class="btn" data-plan>Trainingsplan</button></div>
    </div>
    <div class="bc-pic" aria-hidden="true"></div>
    <a class="round bc-gear" href="#/einstellungen" aria-label="Einstellungen">${gear}</a>
  </section>
  <div class="bc-body">
  <section aria-labelledby="bc-song">
    <div class="bc-h"><h2 id="bc-song">Slow Dancing in a Burning Room</h2><span>Zero2Hero, kompletter Song</span></div>
    <p class="bc-total" aria-live="polite"><b>${known} von ${BARS}</b> Takten spielst du schon</p>
    <div class="bc-bars" aria-hidden="true" style="grid-template-columns:${PARTS.map((x) => `minmax(0, ${size(x)}fr)`).join(' ')}">${PARTS.map((x, i) => `<i class="${i === s.part ? 'focus' : ''}"><b style="width:${(kn(i) / size(x)) * 100}%"></b></i>`).join('')}</div>
    <div class="bc-known"><span aria-live="polite">${esc(part[0])}: <b>${here} von ${size(part)}</b> Takten</span><button class="bc-step" data-known="-1" aria-label="Einen Takt weniger" ${here <= 0 ? 'disabled' : ''}>−</button><button class="bc-step" data-known="1" aria-label="Einen Takt mehr" ${here >= size(part) ? 'disabled' : ''}>+</button></div>
    <div class="bc-parts" role="group" aria-label="Abschnitt wählen">${PARTS.map((x, i) => `<button data-part="${i}" aria-pressed="${i === s.part}"><b>${x[0]}</b><span>${takte(x[1], x[2])}</span><em>${kn(i) >= size(x) ? 'Sitzt' : `${kn(i)}/${size(x)}`}</em></button>`).join('')}</div>
  </section>

  <div class="bc-grid">
    <section aria-labelledby="bc-today">
      <div class="bc-h"><h2 id="bc-today">Heute im Studio</h2><span aria-live="polite">${mins === 25 ? 'Alles geschafft. Stark.' : mins ? `Noch ${25 - mins} Minuten` : 'Vier Blöcke, 25 Minuten'}</span></div>
      <div class="bc-meter" aria-hidden="true"><i style="width:${mins * 4}%"></i></div>
      ${rows.map((r) => {
        const on = done.includes(r.k);
        return `<div class="bc-row ${r === next ? 'now' : ''} ${on ? 'done' : ''}">
          <button class="bc-chk" data-bcd="${r.k}" aria-pressed="${on}" aria-label="${esc(r.t)} erledigt"><span>${on ? check : ''}</span></button>
          <a href="${r.href}"><span class="bc-tx"><small>${esc(r.tag)}</small><b>${esc(r.t)}</b><span>${esc(r.s)}</span></span><span class="bc-min">${r.min} Min</span>${chev}</a></div>`;
      }).join('')}
    </section>
    <section class="bc-coach" aria-labelledby="bc-coach"><h2 id="bc-coach">Notiz vom Coach</h2><p>Zu deiner Aufnahme vom ${COACH.date}</p>
      <ol>${COACH.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ol><a href="#/tools">Bending-Check öffnen ${chev}</a></section>
  </div>

  <section aria-labelledby="bc-mod"><h2 id="bc-mod">Gezielt üben</h2>
    <div class="bc-mods">${MODULES.map((m) => `<a href="${m.href}"><img src="./assets/images/${m.img}.webp" alt="" width="1448" height="1086" loading="lazy"><span><b>${esc(m.t)}</b><small>${esc(m.s)}</small></span></a>`).join('')}</div>
  </section>

  <section id="bc-plan" aria-labelledby="bc-planh" tabindex="-1"><div class="bc-h"><h2 id="bc-planh">Dein Weg in fünf Phasen</h2><span>Ziele antippen, wenn sie sitzen</span></div>
    <ol class="bc-phases">${PHASES.map((p, i) => {
      const gg = s.goals[`p${i}`] || [];
      const full = gg.length === p.goals.length;
      return `<li class="${full ? 'past' : i === s.phase ? 'active' : ''}"><small>${full ? 'Geschafft' : i === s.phase ? 'Jetzt dran' : esc(p.song)}</small><h3>${esc(p.title)}</h3><p>${esc(p.sub)}</p>
        ${p.goals.map((x, j) => `<button data-bcg="${i}:${j}" aria-pressed="${gg.includes(j)}"><span>${gg.includes(j) ? check : ''}</span>${esc(x)}</button>`).join('')}</li>`;
    }).join('')}</ol>
  </section>`;

  function bind(root, redraw) {
    const scrollPlan = () => {
      const el = root.querySelector('#bc-plan');
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      el.focus({ preventScroll: true });
    };
    root.querySelector('[data-plan]').onclick = scrollPlan;
    // Ändern, speichern, neu zeichnen – der Fokus bleibt auf der gedrückten Taste
    const on = (attr, change) => root.querySelectorAll(`[data-${attr}]`).forEach((b) => {
      b.onclick = () => {
        const v = b.dataset[attr];
        const x = load();
        change(x, v);
        save(x);
        redraw();
        const again = root.querySelector(`[data-${attr}="${v}"]`);
        if (again) again.focus({ preventScroll: true });
      };
    });
    const flip = (a, v) => (a.includes(v) ? a.filter((y) => y !== v) : [...a, v]);
    on('part', (x, v) => { x.part = Number(v); });
    on('known', (x, v) => { x.bars = { ...x.bars, [x.part]: Math.max(0, Math.min(size(PARTS[x.part]), (x.bars[x.part] || 0) + Number(v))) }; });
    on('bcd', (x, v) => { const t = today(); x.days = { [t]: flip(x.days[t] || [], v) }; });
    on('bcg', (x, v) => {
      const [p, j] = v.split(':').map(Number);
      x.goals[`p${p}`] = flip(x.goals[`p${p}`] || [], j);
      // Jetzt dran = erste Phase mit offenem Ziel
      const open = PHASES.findIndex((ph, i) => (x.goals[`p${i}`] || []).length < ph.goals.length);
      x.phase = open < 0 ? PHASES.length - 1 : open;
    });
    return { scrollPlan };
  }
  return { html, bind };
}

// ---------- Vorinstallierte Songs (content/songs.json) ----------
// Lädt die Backing-Tracks einmal in den lokalen Speicher. Neue Tracks im Manifest werden nachgeladen.
export async function seedSongs() {
  let list;
  try {
    const res = await fetch('content/songs.json', { cache: 'no-cache' });
    if (!res.ok) return false;
    list = await res.json();
  } catch (e) { return false; }
  let changed = false;
  for (const m of list) {
    const old = await db.get('songs', m.id);
    if (old && JSON.stringify(old.sections) !== JSON.stringify(m.sections)) { old.sections = m.sections; await db.put('songs', old); }
    const song = old || { id: m.id, createdAt: Date.now(), passages: m.passages || [], title: m.title, artist: m.artist, beatsPerBar: m.beatsPerBar || 4, sections: m.sections, tracks: [] };
    if (song.pdfId) { // PDF wird nicht mehr gebraucht
      await db.del('files', song.pdfId);
      for (const k of ['pdfId', 'tabMap', 'tab']) delete song[k];
      changed = true;
    }
    const have = new Set((song.tracks || []).map((t) => t.src || t.name));
    for (const t of m.tracks || []) {
      if (have.has(t.src)) continue;
      try {
        // Am Handy bricht ein Download schon mal ab: bis zu drei Versuche
        let r = null;
        for (let n = 0; n < 3 && !(r && r.ok); n++) {
          if (n) await new Promise((o) => setTimeout(o, 800 * n));
          r = await fetch(t.src).catch(() => null);
        }
        if (!r || !r.ok) continue;
        const data = await r.arrayBuffer(); const id = `seed:${t.src}`;
        await db.put('files', { id, name: t.src.split('/').pop(), type: 'audio/mpeg', data });
        song.tracks = [...(song.tracks || []), { id: db.uid(), name: t.name, bpm: t.bpm, offset: t.offset || 0, fileId: id, src: t.src }];
        changed = true;
      } catch (e) { console.warn('Track', e); }
    }
    if (!old || changed) {
      // Während des Ladens kann im Studio weitergeübt worden sein: nur Dateien ergänzen, Rest behalten
      const now = await db.get('songs', m.id);
      if (now) {
        const known = new Set((now.tracks || []).map((t) => t.src || t.name));
        now.tracks = [...(now.tracks || []), ...(song.tracks || []).filter((t) => !known.has(t.src || t.name))];
        for (const k of ['pdfId', 'tabMap', 'tab']) delete now[k];
      }
      const out = now || song;
      out.updatedAt = Date.now();
      await db.put('songs', out);
    }
  }
  if (changed) db.requestPersistence();
  return changed;
}
