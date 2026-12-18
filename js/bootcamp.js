// John Mayer Guitar Bootcamp: Trainingsplan, Tagesmission und vorinstallierte Songs.
import * as db from './db.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'riff.bootcamp';
export const SDIABR = 'sdiabr';

export const PHASES = [
  { nr: 1, title: 'Fundament', sub: 'Ton, Stimmung, Bending mit Zielton', goals: ['Pentatonik Box 1 auswendig', 'Full-Bend trifft G♯ (±10 Cent)', 'Stimmen und Pegel vor jeder Aufnahme'], song: 'Slow Dancing · Takte 1–13' },
  { nr: 2, title: 'Rhythmus & Chuck', sub: 'Groove der Strophe, lückenlose Wechsel', goals: ['Badd11-Flackern bei 67 BPM', 'Chuck auf 2 und 4, satt und stumm', 'Übergänge 14 → 15 → 16 ohne Lücke'], song: 'Slow Dancing · Takte 14–19' },
  { nr: 3, title: 'Lead-Sprache', sub: 'Bendings, Vibrato, Fall-Bends', goals: ['Full-Bend halten mit Vibrato', 'Fall-Bend aus dem 14. Bund', 'Licks in Box 1 und 2 verbinden'], song: 'Slow Dancing · Takte 20–23' },
  { nr: 4, title: 'Der ganze Song', sub: 'Alles am Stück, mit Dynamik', goals: ['Durchlauf im Originaltempo 67', 'Leise Strophe, laute Soli', 'Aufnahme mit Coach-Feedback'], song: 'Slow Dancing · komplett' },
  { nr: 5, title: 'Take 2 & Solo', sub: 'Die zwei schweren Versionen', goals: ['Take 2 Takt für Takt sauber', 'Solo: jedes Bending auf Tonhöhe', 'Beides am Stück zum Band-Track'], song: 'Slow Dancing · Take 2 und Solo' }
];

export const WEEKS = [
  { name: 'Takt 14', long: 'Takt 14, das Badd11-Flackern', bpm: 50, from: 14, to: 14, tech: 'G-Saite, 11. Bund: ziehen bis G♯ (klingt wie der 13. Bund).' },
  { name: 'Takt 15', long: 'Takt 15, der Wechsel C♯m7 zu A', bpm: 55, from: 15, to: 15, tech: 'Zielton vorher anspielen, dann sicher treffen.' },
  { name: 'Takte 16–19', long: 'Takte 16 bis 19 mit F♯m11 und C♯m', bpm: 55, from: 16, to: 19, tech: 'Gezogenen Ton gleichmäßig pulsieren lassen.' },
  { name: 'Takte 1–19', long: 'Takte 1 bis 19 am Stück', bpm: 60, from: 1, to: 19, tech: 'Bending und Vibrato in den Licks anwenden.' }
];

const COACH = { date: '14. Dezember', notes: ['Aufnahme übersteuert: Eingang leiser stellen.', 'Gitarre ca. 10 Cent zu tief: vorher stimmen.', 'Full-Bend auf der G-Saite, 11. Bund, kommt nur halb hoch.'] };

const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
  return { week: 0, phase: 0, known: 13, goals: {}, days: {}, ...s };
}
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* privat */ } }

// Startadresse ins Practice Studio: Takte als Loop, Tempo der Woche
const studioHref = (songId, w) => (songId ? `#/song/${encodeURIComponent(songId)}/ueben?von=${w.from}&bis=${w.to}&bpm=${w.bpm}&name=${encodeURIComponent(w.name)}` : '#/studio');

function mission(w, song) {
  return [
    { k: 'warm', tag: 'Aufwärmen', min: 5, t: 'Pentatonik Box 1', s: 'C♯-Moll ab dem 9. Bund. Erst anhören, dann mitspielen.', href: '#/pentatonik' },
    { k: 'tech', tag: 'Technik', min: 5, t: 'Bending mit Zielton', s: w.tech, href: '#/tools' },
    { k: 'song', tag: 'Song', min: 10, t: w.long, s: w.from > 1 ? `Takte 1–13 einmal durch, dann der neue Teil bei ${w.bpm} BPM.` : `Alles am Stück bei ${w.bpm} BPM.`, href: song },
    { k: 'jam', tag: 'Frei spielen', min: 5, t: 'Ein Lick über den Backing-Track', s: 'Wenig Töne, viel Gefühl.', href: '#/pentatonik' }
  ];
}

const svg = (d, s = 18, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const check = svg('<path d="M5 12l5 5 9-10"/>', 16, 2.8);
const chev = svg('<path d="M9 6l6 6-6 6"/>');
const play = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const gear = svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>', 22);
const MODULES = [
  { img: 'technik-metronom', t: 'Bending-Check', s: 'Das Mikrofon zeigt, ob du den Zielton triffst', href: '#/tools' },
  { img: 'sound-amp', t: 'Sound', s: 'ToneX-Werte für Clean und Lead', href: '#/sound' },
  { img: 'riff-notizbuch', t: 'Riffs & Licks', s: '5 Boxen, 6 Licks zum Mitspielen', href: '#/pentatonik' },
  { img: 'songcover', t: 'Practice Studio', s: 'Tab, Loop und Tempo-Leiter', href: '#/studio' }
];
const PARTS = [['Intro', 1, 13], ['Badd11-Rhythmus', 14, 19], ['Lead', 20, 23], ['Rest des Songs', 24, 35]];
const BARS = 35;

// Bootcamp-Teil der Startseite. Gibt HTML zurück und bindet danach die Ereignisse.
export function bootcampHome(songs) {
  const s = load();
  const song = songs.find((x) => x.id === SDIABR) || songs.find((x) => /slow dancing/i.test(x.title || ''));
  const w = WEEKS[s.week] || WEEKS[0];
  const done = s.days[today()] || [];
  const start = studioHref(song && song.id, w);
  const rows = mission(w, start);
  const mins = rows.filter((r) => done.includes(r.k)).reduce((n, r) => n + r.min, 0);
  const next = rows.find((r) => !done.includes(r.k));
  const known = Math.max(0, Math.min(BARS, s.known));
  const html = `
  <section class="bc-hero">
    <div class="bc-hero-in">
      <div><p class="bc-name">John Mayer</p><h1>Guitar Bootcamp</h1></div>
      <p class="bc-focus">Heute: ${esc(w.long)} bei ${w.bpm} BPM.</p>
      <div class="bc-actions"><a class="btn amber" href="${start}">${play}Session starten</a><button class="btn" data-plan>Trainingsplan</button></div>
    </div>
    <div class="bc-pic" aria-hidden="true"></div>
    <a class="round bc-gear" href="#/einstellungen" aria-label="Einstellungen">${gear}</a>
  </section>
  <div class="bc-body">
  <section aria-labelledby="bc-song">
    <div class="bc-h"><div><h2 id="bc-song">Slow Dancing in a Burning Room</h2>
        <div class="bc-known"><button class="bc-step" data-known="-1" aria-label="Einen Takt weniger" ${known <= 0 ? 'disabled' : ''}>−</button><span aria-live="polite"><b>${known} von ${BARS}</b> Takten spielst du schon</span><button class="bc-step" data-known="1" aria-label="Einen Takt mehr" ${known >= BARS ? 'disabled' : ''}>+</button></div></div>
      <div class="seg bc-weeks" role="group" aria-label="Woche wählen">${WEEKS.map((x, i) => `<button data-bcw="${i}" aria-pressed="${i === s.week}">Woche ${i + 1}</button>`).join('')}</div></div>
    <div class="bc-bars" role="img" aria-label="Taktleiste: ${known} von ${BARS} Takten spielst du schon, Fokus der Woche: ${esc(w.name)}">${Array.from({ length: BARS }, (_, i) => `<i class="${i + 1 >= w.from && i + 1 <= w.to ? 'focus' : ''} ${i < known ? 'known' : ''}"></i>`).join('')}</div>
    <div class="bc-parts" style="grid-template-columns:${PARTS.map(([, a, b]) => `${b - a + 1}fr`).join(' ')}">${PARTS.map(([n, a, b]) => `<span>${n}, ${a}–${b}</span>`).join('')}</div>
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
    on('bcw', (x, v) => { x.week = Number(v); });
    on('known', (x, v) => { x.known = Math.max(0, Math.min(BARS, x.known + Number(v))); });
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
// Lädt Tab-PDF und Backing-Tracks einmal in den lokalen Speicher. Neue Tracks im Manifest werden nachgeladen.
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
    if (!song.pdfId && m.pdf) {
      try {
        const r = await fetch(m.pdf);
        if (r.ok) { const data = await r.arrayBuffer(); const id = db.uid(); await db.put('files', { id, name: m.pdf.split('/').pop(), type: 'application/pdf', data }); song.pdfId = id; song.tabMap = null; changed = true; }
      } catch (e) { console.warn('PDF', e); }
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
        if (!now.pdfId) { now.pdfId = song.pdfId; now.tabMap = null; }
      }
      const out = now || song;
      out.updatedAt = Date.now();
      await db.put('songs', out);
    }
  }
  if (changed) db.requestPersistence();
  return changed;
}
