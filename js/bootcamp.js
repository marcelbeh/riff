// John Mayer Guitar Bootcamp: Trainingsplan, Tagesmission und vorinstallierte Songs.
import * as db from './db.js';
import * as stats from './stats.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'riff.bootcamp';
export const SDIABR = 'sdiabr';

export const PHASES = [
  { nr: 1, title: 'Fundament', sub: 'Ton, Stimmung, Bending mit Zielton', goals: ['Pentatonik Box 1 auswendig', 'Full-Bend trifft G♯ (±10 Cent)', 'Stimmen und Pegel vor jeder Aufnahme'], song: 'Slow Dancing · Takte 1–13' },
  { nr: 2, title: 'Rhythmus & Chuck', sub: 'Groove der Strophe, lückenlose Wechsel', goals: ['Badd11-Flackern bei 67 BPM', 'Chuck auf 2 und 4, satt und stumm', 'Übergänge 14 → 15 → 16 ohne Lücke'], song: 'Slow Dancing · Takte 14–19' },
  { nr: 3, title: 'Lead-Sprache', sub: 'Bendings, Vibrato, Fall-Bends', goals: ['Full-Bend halten mit Vibrato', 'Fall-Bend aus dem 14. Bund', 'Licks in Box 1 und 2 verbinden'], song: 'Slow Dancing · Takte 20–23' },
  { nr: 4, title: 'Der ganze Song', sub: 'Alles am Stück, mit Dynamik', goals: ['Durchlauf im Originaltempo 67', 'Leise Strophe, laute Soli', 'Aufnahme mit Coach-Feedback'], song: 'Slow Dancing · komplett' },
  { nr: 5, title: 'Zweiter Song', sub: 'Mayer akustisch', goals: ['Picking-Muster sauber', 'Akkordwechsel ohne Pause', 'Durchlauf am Stück'], song: 'The Age of Worry · Ibanez AW54' }
];

export const WEEKS = [
  { t: 'Woche 1', focus: 'Takt 14 · Badd11-Flackern', bpm: 50, tech: 'Bending: G-Saite 11 → Zielton G♯ (13. Bund)', goals: ['Takt 14 sauber bei 50 BPM', 'Pentatonik Box 1 auswendig', 'Takte 1–13 täglich als Warm-up'] },
  { t: 'Woche 2', focus: 'Takt 15 · C♯m7 → A', bpm: 55, tech: 'Bending: Zielton sicher treffen, vorher anspielen', goals: ['Wechsel Badd11 → C♯m7 → A ohne Blick', 'Takte 1–15 am Stück', 'Bendings treffen den Zielton'] },
  { t: 'Woche 3', focus: 'Takte 16–19 · F♯m11 und C♯m', bpm: 55, tech: 'Vibrato: gezogenen Ton gleichmäßig pulsieren lassen', goals: ['Takte 16–19 einzeln sauber', 'Vibrato auf gezogenem Ton', 'Takte 1–19 langsam durch'] },
  { t: 'Woche 4', focus: 'Takte 1–19 am Stück', bpm: 60, tech: 'Bending + Vibrato in den Licks anwenden', goals: ['Takte 1–19 bei 55–60 BPM', 'Aufnahme machen', 'Aufnahme an Claude schicken'] }
];

const COACH = { date: '14.12.', notes: ['Aufnahme übersteuert: Eingang leiser stellen', 'Gitarre ca. 10 Cent zu tief: vorher stimmen', 'Full-Bend G-Saite 11 kommt nur halb hoch'] };

const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
  return { week: 0, phase: 0, goals: {}, days: {}, ...s };
}
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* privat */ } }

function mission(s, songId) {
  const w = WEEKS[s.week];
  const song = songId ? `#/song/${encodeURIComponent(songId)}/ueben` : '#/songs';
  return [
    { k: 'warm', tag: 'Aufwärmen', min: 5, t: 'Pentatonik Box 1', s: 'C♯-Moll, 9. Bund · Box anhören, dann mitspielen', href: '#/pentatonik' },
    { k: 'tech', tag: 'Technik', min: 5, t: 'Bending mit Zielton', s: w.tech, href: '#/tools' },
    { k: 'song', tag: 'Song', min: 10, t: 'Slow Dancing in a Burning Room', s: `Takte 1–13 einmal, dann ${w.focus} bei ${w.bpm} BPM`, href: song, now: true },
    { k: 'jam', tag: 'Frei spielen', min: 5, t: 'Licks über den Backing-Track', s: 'Ein Lick aus Pentatonik & Licks, wenig Töne, viel Gefühl', href: '#/pentatonik' }
  ];
}

const check = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
const chev = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// Bootcamp-Teil der Startseite. Gibt HTML zurück und bindet danach die Ereignisse.
export function bootcampHome(songs) {
  const s = load();
  const song = songs.find((x) => x.id === SDIABR) || songs.find((x) => /slow dancing/i.test(x.title || ''));
  const done = s.days[today()] || [];
  const rows = mission(s, song && song.id);
  const ph = PHASES[s.phase];
  const g = s.goals[\`p\${s.phase}\`] || [];
  const pct = Math.round(((s.phase + g.length / ph.goals.length) / PHASES.length) * 100);
  const weekDays = stats.week();
  const activeWeek = WEEKS[s.week];
  const goalLabel = activeWeek ? activeWeek.focus : 'Dein nächster Song-Meilenstein';
  const C = 2 * Math.PI * 44;
  const html = \`
  <header class="bc-topbar" aria-label="RIFF Schnellnavigation">
    <a class="bc-search" href="#/songs"><span aria-hidden="true">⌕</span> In RIFF suchen … <kbd>⌘ K</kbd></a>
    <a class="bc-top-icon" href="#/fortschritt" aria-label="Fortschritt und Aktivität">♧<i></i></a>
    <a class="bc-avatar" href="#/einstellungen" aria-label="Einstellungen">M</a>
  </header>
  <section class="bc-hero">
    <div class="bc-hero-in">
      <div class="bc-eyebrow">JOHN MAYER</div>
      <h1 class="bc-title">Guitar Bootcamp</h1>
      <p class="bc-sub">Sound <span>·</span> Technik <span>·</span> Songs <span>·</span> Mindset</p>
      <p class="bc-description">Lerne den unverwechselbaren Stil von John Mayer –<br>von den wichtigsten Techniken über seinen<br>legendären Tone bis zu ganzen Songs.</p>
      <div class="bc-actions">
        <a class="btn amber" href="\${rows[2].href}"><span class="bc-play">▶</span>Training fortsetzen</a>
        <a class="btn bc-outline" href="#bc-plan"><span class="bc-book">▤</span>Bootcamp-Infos</a>
      </div>
    </div>
    <div class="bc-hero-signature" aria-hidden="true"><small>PRS SE</small><span>Silver Sky</span></div>
  </section>

  <section class="bc-dashboard-grid" aria-label="Dein Trainingsdashboard">
    <article class="bc-dashboard-card bc-progress-card">
      <h2>Dein Fortschritt</h2>
      <div class="bc-progress-content">
        <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label="Bootcamp-Fortschritt \${pct} Prozent">
          <circle cx="52" cy="52" r="44" fill="none" stroke="var(--track)" stroke-width="7"/>
          <circle class="bc-ring" cx="52" cy="52" r="44" fill="none" stroke="var(--amber)" stroke-width="7" stroke-linecap="round" transform="rotate(-90 52 52)" style="--to:\${(pct / 100) * C};--c:\${C}"/>
          <text x="52" y="59" text-anchor="middle" class="bc-ring-t">\${pct}%</text>
        </svg>
        <div><h3>Level \${s.phase + 1} · \${esc(ph.title)}</h3><p>\${g.length} von \${ph.goals.length} Zielen in dieser Phase</p></div>
      </div>
    </article>
    <article class="bc-dashboard-card bc-week-card">
      <div class="bc-card-heading"><h2>Trainingsplan</h2><span>Woche \${s.week + 1} von \${WEEKS.length}</span></div>
      <div class="bc-week-days">\${weekDays.map((d) => \`<div class="bc-day"><span>\${d.label}</span><b class="\${d.today ? 'today' : d.minutes > 0 ? 'done' : ''}" aria-label="\${d.minutes > 0 ? d.minutes + ' Minuten geübt' : d.today ? 'Heute' : 'Noch kein Training'}">\${d.minutes > 0 ? '✓' : d.today ? 'Do' : ''}</b></div>\`).join('')}</div>
    </article>
    <article class="bc-dashboard-card bc-goal-card">
      <div class="bc-goal-art" aria-hidden="true"></div>
      <div class="bc-goal-copy"><h2>Dein aktuelles Ziel</h2><h3>\${esc(song?.title || 'Slow Dancing in a Burning Room')}</h3><p>\${esc(goalLabel)} sicher spielen</p><div class="bc-goal-bar"><span style="width:\${pct}%"></span></div><b>\${pct}%</b></div>
    </article>
  </section>

  <section class="bc-desktop-modules">
    <div class="bc-desktop-module-main">
      <div class="bc-desktop-head"><h2>Aktuelle Trainingsmodule</h2><a href="#bc-plan">Alle Module anzeigen　→</a></div>
      <div class="bc-desktop-module-grid">
        <a class="bc-desktop-module" href="#/pentatonik"><img src="https://images.unsplash.com/photo-1520166012956-add9ba0835cb?auto=format&amp;fit=crop&amp;w=800&amp;q=85" alt="" loading="lazy"><span>TECHNIK</span><b>Mayer Essentials</b><small>Bending · Vibrato · Dynamics</small><em class="bc-module-check">✓</em></a>
        <a class="bc-desktop-module" href="#/tools"><img src="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&amp;fit=crop&amp;w=800&amp;q=85" alt="" loading="lazy"><span>SOUND</span><b>Der John-Mayer-Tone</b><small>Amp · Pedals · Einstellungen</small></a>
        <a class="bc-desktop-module" href="#/pentatonik"><img src="https://images.unsplash.com/photo-1558098329-a11cff621064?auto=format&amp;fit=crop&amp;w=800&amp;q=85" alt="" loading="lazy"><span>STYLE</span><b>Rhythm &amp; Feel</b><small>Groove · Timing · Phrasing</small></a>
        <a class="bc-desktop-module selected" href="\${rows[2].href}"><img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&amp;fit=crop&amp;w=800&amp;q=85" alt="" loading="lazy"><span>SONG</span><b>Slow Dancing …</b><small>Intro · Verses · Chorus · Solo</small><em>▶</em></a>
      </div>
    </div>
    <aside class="bc-desktop-quick"><h2>Schnellzugriff</h2><a href="#/tools"><span>♬</span>Metronom <i>›</i></a><a href="\${rows[2].href}"><span>▣</span>Backing Tracks <i>›</i></a><a href="#/tools"><span>☷</span>Tone-Presets <i>›</i></a><a href="#/pentatonik"><span>≋</span>Licks &amp; Phrasen <i>›</i></a></aside>
  </section>

  <section class="bc-plan" id="bc-plan">
    <div class="bc-h"><h2>Dein Trainingsplan</h2><span>Ziele antippen, wenn sie sitzen</span></div>
    <div class="bc-phases">\${PHASES.map((p, i) => {
      const gg = s.goals[\`p\${i}\`] || [];
      const st = i < s.phase ? 'past' : i === s.phase ? 'active' : 'next';
      return \`<article class="bc-phase \${st}">
        <div class="bc-ph-top"><span class="bc-num">\${p.nr}</span><span class="bc-chip">\${st === 'active' ? 'Jetzt dran' : st === 'past' ? 'Geschafft' : 'Danach'}</span></div>
        <h3>\${esc(p.title)}</h3><p>\${esc(p.sub)}</p>
        <ul>\${p.goals.map((x, j) => \`<li><button data-bcg="\${i}:\${j}" aria-pressed="\${gg.includes(j)}">\${gg.includes(j) ? check : ''}</button><span>\${esc(x)}</span></li>\`).join('')}</ul>
        <div class="bc-song">\${esc(p.song)}</div>
      </article>\`;
    }).join('')}</div>
  </section>\`;

  function bind(root, redraw) {
    root.querySelectorAll('[data-bcw]').forEach((b) => { b.onclick = () => { const x = load(); x.week = Number(b.dataset.bcw); save(x); redraw(); }; });
    root.querySelectorAll('[data-bcd]').forEach((b) => {
      b.onclick = () => {
        const x = load(); const t = today(); const a = (x.days = Object.fromEntries(Object.entries(x.days).filter(([d]) => d === t)))[t] || [];
        const k = b.dataset.bcd; x.days[t] = a.includes(k) ? a.filter((y) => y !== k) : [...a, k];
        save(x); redraw();
      };
    });
    root.querySelectorAll('[data-bcg]').forEach((b) => {
      b.onclick = () => {
        const [p, j] = b.dataset.bcg.split(':').map(Number);
        const x = load(); const a = x.goals[\`p\${p}\`] || [];
        x.goals[\`p\${p}\`] = a.includes(j) ? a.filter((y) => y !== j) : [...a, j];
        if (p === x.phase && x.goals[\`p\${p}\`].length === PHASES[p].goals.length && p < PHASES.length - 1) x.phase = p + 1;
        if (p < x.phase && x.goals[\`p\${p}\`].length < PHASES[p].goals.length) x.phase = p;
        save(x); redraw();
      };
    });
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
    const song = old || { id: m.id, createdAt: Date.now(), passages: m.passages || [], title: m.title, artist: m.artist, beatsPerBar: m.beatsPerBar || 4, lyrics: '', tracks: [] };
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
        const r = await fetch(t.src);
        if (!r.ok) continue;
        const data = await r.arrayBuffer(); const id = db.uid();
        await db.put('files', { id, name: t.src.split('/').pop(), type: 'audio/mpeg', data });
        song.tracks = [...(song.tracks || []), { id: db.uid(), name: t.name, bpm: t.bpm, offset: t.offset || 0, fileId: id, src: t.src }];
        changed = true;
      } catch (e) { console.warn('Track', e); }
    }
    if (!old || changed) { song.updatedAt = Date.now(); await db.put('songs', song); }
  }
  if (changed) db.requestPersistence();
  return changed;
}
