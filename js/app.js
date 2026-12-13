// RIFF. – persönliches Gitarren-Übungsstudio · Designsprache „Midnight Studio“
import * as db from './db.js';
import { Engine } from './audio.js';
import { renderPdf, clampZoom, loadDoc } from './pdfview.js';
import { analyzeTabs, createFollowView, MAP_VERSION } from './tabview.js';
import { bpmFromName, totalBars, position, formatTime, barToTime } from './grid.js';
import * as stats from './stats.js';
import { MicPitch, BendTracker, freqToMidi, noteName } from './pitch.js';
import { renderSheet } from './lyrics.js';
import { renderSchool, renderLesson, nextLesson } from './school.js';

export const APP_VERSION = '16';
const app = document.getElementById('app');
const dialog = document.getElementById('songDialog');
const engine = new Engine();
let cleanup = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const sortTracks = (tracks) => [...(tracks || [])].sort((a, b) => a.bpm - b.bpm);
const barsOf = (song) => (song.tabMap && song.tabMap.systems && song.tabMap.systems.length
  ? song.tabMap.systems[song.tabMap.systems.length - 1].to : null);
const targetOf = (song) => (song.tracks && song.tracks.length ? Math.max(...song.tracks.map((t) => t.bpm)) : null);
const initials = (title) => (title || '?').split(/\s+/).filter((w) => /^[A-Za-zÄÖÜäöü0-9]/.test(w) && !/^(in|a|the|of|for|der|die|das|und|and)$/i.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const pref = {
  get paper() { return localStorage.getItem('riff.paper') !== '0'; },
  set paper(v) { localStorage.setItem('riff.paper', v ? '1' : '0'); },
  get countIn() { return localStorage.getItem('riff.countin') !== '0'; },
  set countIn(v) { localStorage.setItem('riff.countin', v ? '1' : '0'); }
};
engine.countIn = pref.countIn;
const wideMQ = matchMedia('(min-width: 1100px) and (min-height: 640px)');
const setlists = {
  load() { try { return JSON.parse(localStorage.getItem('riff.sets')) || []; } catch (e) { return []; } },
  save(v) { localStorage.setItem('riff.sets', JSON.stringify(v)); }
};

// Fortschritt je Passage: sicheres Tempo im Verhältnis zum Original
function passagePct(song, p) {
  const t = targetOf(song);
  return t && p.safe ? Math.min(1, p.safe / t) : 0;
}
function songPct(song) {
  const ps = song.passages || [];
  if (!ps.length) return 0;
  return ps.reduce((n, p) => n + passagePct(song, p), 0) / ps.length;
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
}

function ago(ts) {
  if (!ts) return 'noch nicht geübt';
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return 'heute';
  if (d === 1) return 'gestern';
  if (d < 7) return `vor ${d} Tagen`;
  if (d < 14) return 'vor 1 Woche';
  return `vor ${Math.floor(d / 7)} Wochen`;
}

const I = {
  play: (c = '#101214', s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  pause: (c = '#101214', s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  full: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  shrink: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>',
  prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 5v14M19 6l-9 6 9 6z"/></svg>',
  next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 5v14M5 6l9 6-9 6z"/></svg>',
  loop: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 2l3 3-3 3M3 11V9a4 4 0 0 1 4-4h13M7 22l-3-3 3-3M21 13v2a4 4 0 0 1-4 4H4"/></svg>',
  bars: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20h4v-6H4zM10 20h4V9h-4zM16 20h4V4h-4z"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
  songs: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  progress: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 20h18M6 16l4-5 4 3 5-7"/></svg>',
  tools: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8D989E" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  school: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/></svg>',
  stage: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>',
  upload: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D99A45" stroke-width="2" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 21h14"/></svg>'
};

// ---------- Router ----------
async function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  if (dialog.open) dialog.close();
  const hash = location.hash || '#/home';
  const [path, query] = hash.slice(1).split('?');
  const params = new URLSearchParams(query || '');
  const parts = path.split('/').filter(Boolean);
  const alias = { heute: 'home', bibliothek: 'songs', tagebuch: 'fortschritt', songbook: 'songs' };
  let page = alias[parts[0]] || parts[0] || 'home';
  if (page === 'song' && parts[1]) {
    const id = decodeURIComponent(parts[1]);
    if (parts[2] === 'ueben' || parts[2] === 'songbook') { await showStudio(id, parts[2], params.get('p')); return; }
    await showShell('songs', (main, songs) => renderDetail(main, songs, id));
    return;
  }
  if (page === 'buehne' && parts[1]) {
    const set = setlists.load().find((x) => x.id === decodeURIComponent(parts[1]));
    const idx = Number(parts[2] || 0);
    const songId = set && set.songIds[idx];
    if (!songId || !(await db.get('songs', songId))) { location.replace('#/buehne'); return; }
    await showStudio(songId, 'songbook', null, { set, idx });
    return;
  }
  if (page === 'schule' && parts[1]) {
    await showShell('schule', (main) => {
      cleanup = renderLesson(main, decodeURIComponent(parts[1]), {
        getCtx: () => { engine.ensure(); return engine.ctx; },
        click: (t, accent) => engine.click(t, accent),
        toast
      });
    });
    return;
  }
  if (page === 'studio') {
    const songs = await db.getAll('songs');
    const last = songs.filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0] || songs[0];
    location.replace(last ? `#/song/${encodeURIComponent(last.id)}/ueben` : '#/songs');
    return;
  }
  const views = { home: renderHome, songs: renderSongs, buehne: renderStage, schule: renderSchool, fortschritt: renderProgress, tools: renderTools, einstellungen: renderSettings };
  if (!views[page]) page = 'home';
  await showShell(page, views[page]);
}
window.addEventListener('hashchange', route);

// ---------- Grundgerüst: Seitenleiste (iPad) / Tab-Leiste mit Studio-Taste (iPhone) ----------
async function showShell(page, render) {
  const songs = await db.getAll('songs');
  const nav = [['home', 'Home', I.home], ['songs', 'Songs', I.songs], ['buehne', 'Bühne', I.stage], ['schule', 'Schule', I.school], ['fortschritt', 'Fortschritt', I.progress], ['tools', 'Tools', I.tools]];
  const cur = (k) => (k === page ? 'aria-current="page"' : '');
  app.innerHTML = `
    <div class="shell">
      <nav class="sidebar" aria-label="Hauptnavigation">
        <div class="brand"><svg class="mark" aria-hidden="true" width="28" height="28" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50 91 C47 91 45 89 43 86 C33 72 17 52 17 34 C17 19 31 11 50 11 C69 11 83 19 83 34 C83 52 67 72 57 86 C55 89 53 91 50 91 Z" fill="var(--ivory)"/><path d="M42 60 V25 H52.5 A8.75 8.75 0 0 1 52.5 42.5 H42 M51.5 42.5 L61 60" fill="none" stroke="var(--amber)" stroke-width="8.5" stroke-linejoin="round" stroke-linecap="round"/></svg><span>RIFF<span class="dot">.</span></span></div>
        ${nav.slice(0, 2).map(([k, n, ic]) => `<a class="nav" href="#/${k}" ${cur(k)}>${ic}${n}</a>`).join('')}
        <a class="nav studio-link" href="#/studio">${I.play('#101214', 20)}Practice Studio</a>
        ${nav.slice(2).map(([k, n, ic]) => `<a class="nav" href="#/${k}" ${cur(k)}>${ic}${n}</a>`).join('')}
        <div class="bottom">
          <a class="nav" href="#/einstellungen" ${cur('einstellungen')}>${I.gear}Einstellungen</a>
          <div class="version">RIFF. Proberaum &amp; Bühne · Version ${APP_VERSION}</div>
        </div>
      </nav>
      <main class="main" id="main"></main>
      <nav class="tabbar" aria-label="Hauptnavigation">
        ${nav.slice(0, 2).map(([k, n, ic]) => `<a href="#/${k}" ${cur(k)}>${ic}${n}</a>`).join('')}
        <a class="studio-link" href="#/studio" aria-label="Practice Studio"><span>${I.play('#101214', 22)}</span></a>
        ${nav.slice(2, 4).map(([k, n, ic]) => `<a href="#/${k}" ${cur(k)}>${ic}${n}</a>`).join('')}
      </nav>
    </div>`;
  await render(app.querySelector('#main'), songs);
}

// ---------- Home ----------
function planFor(songs, minutes) {
  const share = { 15: [3, 8, 4], 30: [5, 15, 10], 60: [10, 30, 20] }[minutes] || [5, 15, 10];
  const all = songs.flatMap((s) => (s.passages || []).map((p) => ({ song: s, p })));
  const build = all.filter((x) => x.p.lastAt).sort((a, b) => b.p.lastAt - a.p.lastAt)[0] || all[0];
  const review = all.filter((x) => x !== build).sort((a, b) => (a.p.lastAt || 0) - (b.p.lastAt || 0))[0];
  const rows = [{ t: 'Aufwärmen · Bendings', s: 'Metronom in Tools', min: share[0], href: '#/tools' }];
  if (build) {
    const target = targetOf(build.song);
    rows.push({ t: `${build.p.name} · Tempo-Leiter`, s: `${build.song.title} · ${build.p.safe ? `sicher bis ${build.p.safe}` : 'noch kein sicheres Tempo'}${target ? ` · Ziel ${target}` : ''}`, min: share[1], href: `#/song/${encodeURIComponent(build.song.id)}/ueben?p=${encodeURIComponent(build.p.id)}`, now: true });
  }
  if (review) rows.push({ t: `${review.p.name} · Wiederholung`, s: `${review.song.title} · zuletzt ${ago(review.p.lastAt)}`, min: share[2], href: `#/song/${encodeURIComponent(review.song.id)}/ueben?p=${encodeURIComponent(review.p.id)}` });
  else if (songs.length) {
    const s = songs.slice().sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0))[0];
    rows.push({ t: `${s.title} · Durchlauf`, s: 'Ganzer Song im Songbook', min: share[2], href: `#/song/${encodeURIComponent(s.id)}/songbook` });
  }
  const used = rows.reduce((n, r) => n + r.min, 0);
  (rows.find((r) => r.now) || rows[rows.length - 1]).min += minutes - used;
  return rows;
}

function renderHome(main, songs) {
  let minutes = Number(localStorage.getItem('riff.minutes')) || 30;
  const now = new Date();
  const days = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const months = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const h = now.getHours();
  const hello = h < 11 ? 'Guten Morgen.' : h < 18 ? 'Guten Tag.' : 'Guten Abend.';
  const last = songs.filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0] || songs[0];
  const lp = last && (last.passages || []).slice().sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))[0];

  const school = nextLesson();
  function draw() {
    const plan = planFor(songs, minutes);
    const wk = stats.week();
    const max = Math.max(20, ...wk.map((d) => d.minutes));
    const total = wk.reduce((n, d) => n + d.minutes, 0);
    const played = wk.filter((d) => d.minutes > 0).length;
    const target = last && targetOf(last);
    const pct = lp ? passagePct(last, lp) : last ? songPct(last) : 0;
    main.innerHTML = `<div class="wrap">
      <div class="page-head">
        <div><div class="sub">${days[now.getDay()]}, ${now.getDate()}. ${months[now.getMonth()]}</div><h1>${hello}</h1></div>
        <a class="round" href="#/einstellungen" aria-label="Einstellungen">${I.gear}</a>
      </div>
      <div class="two-col">
        <div style="display:flex;flex-direction:column;gap:18px">
          ${last ? `<section class="card resume-card">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
              <div style="min-width:0"><div class="k">WEITER ÜBEN</div><h2>${esc(last.title)}</h2>
                <div class="muted" style="font-size:13px;margin-top:4px">${esc(last.artist || '–')}${lp ? ` · ${esc(lp.name)} · <span class="mono">T. ${lp.from}–${lp.to}</span>` : ''}</div></div>
              <div class="ring" role="img" aria-label="Sicheres Tempo ${lp && lp.safe ? lp.safe : 0} von ${target || '–'} BPM" style="background:conic-gradient(var(--olive) 0 ${Math.round(pct * 100)}%, var(--track) ${Math.round(pct * 100)}% 100%)"><div><b>${lp && lp.safe ? lp.safe : '–'}</b><small>/${target || '–'}</small></div></div>
            </div>
            <div style="display:flex;gap:10px">
              <a class="btn amber" style="flex:1" href="#/song/${encodeURIComponent(last.id)}/ueben${lp ? '?p=' + encodeURIComponent(lp.id) : ''}">${I.play('#101214', 16)}Weiterüben</a>
              <a class="btn" href="#/song/${encodeURIComponent(last.id)}">Song</a>
            </div>
          </section>` : `<section class="card"><p class="empty" style="margin:0">Willkommen bei RIFF<span class="dot">.</span> Leg in <a href="#/songs" class="amber">Songs</a> deinen ersten Song mit Tab-PDF und Backing-Tracks an.</p></section>`}
          <section>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <span class="label">Heute · ${minutes} Min</span>
              <div class="seg" role="group" aria-label="Übungszeit">${[15, 30, 60].map((m) => `<button data-min="${m}" aria-pressed="${m === minutes}">${m}</button>`).join('')}</div>
            </div>
            ${plan.map((r) => `<a class="plan-row" href="${r.href}"><span class="st ${r.now ? 'now' : ''}"></span><div class="grow" style="min-width:0"><div class="t">${esc(r.t)}</div><div class="s">${esc(r.s)}</div></div><span class="m ${r.now ? 'now' : ''}">${r.min}′</span></a>`).join('')}
          </section>
        </div>
        <div style="display:flex;flex-direction:column;gap:18px">
          ${school ? `<a class="card home-school" href="#/schule/${school.id}"><span class="ic">${I.school}</span><div style="min-width:0"><div class="label">Gitarrenschule</div><div style="font-weight:700;margin-top:4px">${esc(school.title)}</div><div class="muted" style="font-size:12px;margin-top:2px">${esc(school.teaser)} · ca. ${school.minutes} Min</div></div></a>` : ''}
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="label">Diese Woche</span><span class="mono olive" style="font-size:13px">${stats.formatMinutes(total)} · ${played} ${played === 1 ? 'Tag' : 'Tage'}</span></div>
            <div class="week">${wk.map((d) => `<div class="col"><div class="b ${d.today ? 'is-today' : d.minutes ? '' : 'zero'}" style="height:${d.minutes ? Math.max(8, (d.minutes / max) * 100) : 5}%"></div><span class="${d.today ? 'is-today' : ''}">${d.label}</span></div>`).join('')}</div>
          </section>
          <section class="card">
            <div class="label" style="margin-bottom:6px">Deine Songs</div>
            ${songs.slice().sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0)).slice(0, 4).map((s) => `<a class="row" href="#/song/${encodeURIComponent(s.id)}"><span class="nm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.title)}</span><span class="r">${ago(s.lastOpenedAt)}</span></a>`).join('') || '<p class="muted" style="margin:0;font-size:14px">Noch keine Songs.</p>'}
          </section>
        </div>
      </div></div>`;
    main.querySelectorAll('[data-min]').forEach((b) => { b.onclick = () => { minutes = Number(b.dataset.min); localStorage.setItem('riff.minutes', String(minutes)); draw(); }; });
  }
  draw();
}

// ---------- Songs ----------
function renderSongs(main, songs) {
  let filter = 'alle';
  let q = '';
  const passages = songs.reduce((n, s) => n + (s.passages || []).length, 0);
  const lastId = (songs.filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0] || {}).id;
  main.innerHTML = `<div class="wrap">
    <div class="page-head">
      <div><div class="sub">${songs.length === 1 ? '1 Song' : songs.length + ' Songs'} · ${passages} Passagen</div><h1>Meine Songs</h1></div>
      <button class="round" style="width:48px;height:48px;border-radius:24px;background:var(--amber);color:var(--bg)" data-add aria-label="Song hinzufügen">${I.plus}</button>
    </div>
    <label class="search">${I.search}<input type="search" id="q" placeholder="Song oder Künstler" aria-label="Songs durchsuchen"></label>
    <div class="chips" role="group" aria-label="Filter">
      ${[['alle', 'Alle'], ['arbeit', 'In Arbeit'], ['repertoire', 'Repertoire'], ['neu', 'Ohne Passagen']].map(([k, n]) => `<button class="chip" data-f="${k}" aria-pressed="${k === filter}">${n}</button>`).join('')}
    </div>
    <div class="song-grid" id="list"></div>
    <button class="import-card" data-add><span class="ic">${I.upload}</span><div><div style="font-size:15px;font-weight:700">Song importieren</div><div class="muted" style="font-size:12px;margin-top:2px">Tab-PDF und Backing-Tracks aus Dateien, AirDrop oder dem Teilen-Menü</div></div></button>
  </div>`;
  const list = main.querySelector('#list');
  function draw() {
    const shown = songs
      .filter((s) => {
        const ps = s.passages || [];
        const pct = songPct(s);
        if (filter === 'arbeit') return ps.length && pct < 1;
        if (filter === 'repertoire') return ps.length && pct >= 1;
        if (filter === 'neu') return !ps.length;
        return true;
      })
      .filter((s) => !q || `${s.title} ${s.artist}`.toLowerCase().includes(q))
      .sort((a, b) => (b.lastOpenedAt || b.updatedAt || 0) - (a.lastOpenedAt || a.updatedAt || 0));
    list.innerHTML = shown.map((s) => {
      const pct = Math.round(songPct(s) * 100);
      const tempi = sortTracks(s.tracks).map((t) => t.bpm).join(' · ');
      const top = (s.passages || []).slice().sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))[0];
      return `<a class="song-card" href="#/song/${encodeURIComponent(s.id)}">
        <div class="mono-tile ${s.id === lastId ? 'now' : ''}"><b>${esc(initials(s.title))}</b><small>${targetOf(s) || '–'}</small></div>
        <div style="flex:1;min-width:0">
          <div class="tt"><b>${esc(s.title)}</b><span class="mono olive" style="font-size:12px">${(s.passages || []).length ? pct + '%' : ''}</span></div>
          <div class="meta">${esc(s.artist || '–')}${barsOf(s) ? ` · ${barsOf(s)} Takte` : ''}${tempi ? ` · ${tempi}` : ''}</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <div class="stat">${top ? `${esc(top.name)}${top.safe ? ` sicher bei ${top.safe} BPM` : ''} · ${ago(top.lastAt)}` : 'Noch keine Passagen'}</div>
        </div></a>`;
    }).join('') || `<p class="empty">${songs.length ? 'Kein Song passt zum Filter.' : 'Noch keine Songs. Tippe auf „+“ und wähle dein Tab-PDF und die Backing-Tracks. Das Tempo erkennt RIFF am Dateinamen, z. B. <span class="mono">Intro_70bpm.mp3</span>.'}</p>`;
    main.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
  }
  main.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; draw(); }; });
  main.querySelector('#q').oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
  main.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => openSongDialog(null); });
  draw();
}

// ---------- Song Detail ----------
function renderDetail(main, songs, id) {
  const song = songs.find((s) => s.id === id);
  if (!song) { main.innerHTML = '<div class="wrap"><p class="empty">Song nicht gefunden.</p><a class="btn" href="#/songs">Zu den Songs</a></div>'; return; }
  const secs = (song.tabMap && song.tabMap.sections) || [];
  const bars = barsOf(song);
  const target = targetOf(song);
  const ps = song.passages || [];
  const secPct = (sec) => {
    const inside = ps.filter((p) => p.from >= sec.from && p.to <= sec.to);
    return inside.length ? inside.reduce((n, p) => n + passagePct(song, p), 0) / inside.length : 0;
  };
  const avg = Math.round(songPct(song) * 100);
  main.innerHTML = `<div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <a href="#/songs" style="display:flex;align-items:center;gap:4px;min-height:44px;font-weight:600">${I.back}Songs</a>
      <button class="btn soft" id="edit" style="min-height:44px">Bearbeiten</button>
    </div>
    <section>
      <div class="muted" style="font-size:13px">${esc(song.artist || '–')}</div>
      <h1 class="detail-title">${esc(song.title)}</h1>
      <div class="facts">${[target ? `${target} BPM` : null, `${song.beatsPerBar || 4}/4`, bars ? `${bars} T.` : null, `${(song.tracks || []).length} Tempi`, song.pdfId ? 'Tab-PDF' : 'kein PDF', song.lyrics ? 'Songtext' : null].filter(Boolean).map((f) => `<span>${f}</span>`).join('')}</div>
    </section>
    <div class="cta">
      <a class="btn amber" href="#/song/${encodeURIComponent(song.id)}/ueben">${I.play('#101214', 16)}Üben starten</a>
      <a class="btn" href="#/song/${encodeURIComponent(song.id)}/songbook">Songbook</a>
    </div>
    <div class="two-col">
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="label">Songstruktur</span><span class="mono olive" style="font-size:12px">${ps.length ? `Ø ${avg} % sicher` : ''}</span></div>
        ${secs.length ? `<div class="struct-bar">${secs.map((s) => `<span style="flex:${s.to - s.from + 1}"><i style="width:${Math.round(secPct(s) * 100)}%"></i></span>`).join('')}</div>
          ${secs.map((s, i) => `<a class="row" href="#/song/${encodeURIComponent(song.id)}/songbook"><span class="nr">${pad2(i + 1)}</span><span class="nm">${esc(s.name)}</span><span class="r">T. ${s.from}–${s.to}</span></a>`).join('')}`
        : `<p class="muted" style="font-size:14px;line-height:1.5">${song.pdfId ? 'Songteile werden beim ersten Öffnen im Studio aus dem PDF erkannt.' : 'Füge ein Tab-PDF hinzu, dann erkennt RIFF Takte und Songteile.'}</p>`}
      </section>
      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="card">
          <div class="label" style="margin-bottom:4px">Passagen</div>
          ${ps.map((p) => `<a class="row" href="#/song/${encodeURIComponent(song.id)}/ueben?p=${encodeURIComponent(p.id)}"><span class="nm">${esc(p.name)}</span><span class="r">T. ${p.from}–${p.to}</span><span class="r ${p.safe ? 'olive' : ''}" style="width:56px;text-align:right">${p.safe ? p.safe + ' BPM' : '–'}</span></a>`).join('') || '<p class="muted" style="font-size:14px;margin:6px 0 0">Noch keine. Im Studio einen Loop wählen und speichern.</p>'}
        </section>
        <section class="card">
          <div class="label" style="margin-bottom:4px">Backing-Tracks</div>
          ${sortTracks(song.tracks).map((t) => `<div class="row"><span class="nm mono" style="font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.name)}</span><span class="r">Takt 1 bei ${(t.offset || 0).toFixed(2).replace('.', ',')} s</span><span class="mono" style="font-size:18px;font-weight:700;width:44px;text-align:right;color:${t.bpm === target ? 'var(--amber)' : 'var(--ivory)'}">${t.bpm}</span></div>`).join('') || '<p class="muted" style="font-size:14px;margin:6px 0 0">Keine Tracks.</p>'}
        </section>
      </div>
    </div>
  </div>`;
  main.querySelector('#edit').onclick = () => openSongDialog(song);
}

// ---------- Fortschritt ----------
function renderProgress(main, songs) {
  const wk = stats.week();
  const weekMin = wk.reduce((n, d) => n + d.minutes, 0);
  const played = wk.filter((d) => d.minutes > 0).length;
  const all = songs.flatMap((s) => (s.passages || []).map((p) => ({ s, p })));
  const done = all.filter((x) => passagePct(x.s, x.p) >= 1).length;
  const hist = stats.days(84);
  const maxM = Math.max(10, ...hist.map((d) => d.minutes));
  const shade = (m) => (!m ? 'var(--track)' : m < maxM * 0.25 ? '#C9D3BF' : m < maxM * 0.5 ? '#A3B394' : m < maxM * 0.75 ? '#7E8F73' : '#5E6E52');
  main.innerHTML = `<div class="wrap">
    <div class="page-head"><div><div class="sub">Sicheres Tempo · Übungszeit</div><h1>Fortschritt</h1></div></div>
    <div class="kpis">
      <div class="kpi"><b>${stats.formatMinutes(weekMin).replace(' Min', '′')}</b><div>diese Woche</div></div>
      <div class="kpi"><b>${played}<small>/7</small></b><div>Übungstage</div></div>
      <div class="kpi"><b class="olive">${done}<small>/${all.length}</small></b><div>Passagen im Ziel</div></div>
    </div>
    <div class="two-col">
      <section class="card">
        <div class="label">Sicheres Tempo je Passage</div>
        ${all.length ? all.sort((a, b) => (b.p.lastAt || 0) - (a.p.lastAt || 0)).map(({ s, p }) => {
          const t = targetOf(s);
          const pc = passagePct(s, p);
          return `<a class="prow" href="#/song/${encodeURIComponent(s.id)}/ueben?p=${encodeURIComponent(p.id)}"><div style="min-width:0"><div class="nm">${esc(p.name)}</div><div class="sg">${esc(s.title)} · T. ${p.from}–${p.to}</div></div><div class="v ${pc >= 1 ? 'olive' : ''}">${p.safe || '–'}<span class="muted"> / ${t || '–'}</span></div><div class="bar"><i style="width:${Math.round(pc * 100)}%"></i></div></a>`;
        }).join('') : '<p class="muted" style="font-size:14px;line-height:1.5">Noch keine Passagen. Im Practice Studio: Loop wählen, als Passage speichern und jeden Durchgang mit „Sauber“, „Fast“ oder „Wackelig“ bewerten. Nach drei sauberen Durchgängen in Folge zählt das Tempo als sicher.</p>'}
      </section>
      <section class="card">
        <div style="display:flex;justify-content:space-between"><span class="label">Letzte 12 Wochen</span><span class="muted" style="font-size:11px">Minuten pro Tag</span></div>
        <div class="heat">${hist.map((d) => `<i style="background:${shade(d.minutes)}" title="${d.key}: ${d.minutes} Min"></i>`).join('')}</div>
      </section>
    </div>
  </div>`;
}

// ---------- Tools: Metronom ----------
function renderTools(main) {
  let bpm = Number(localStorage.getItem('riff.metro')) || 80;
  let running = false;
  let timer = null;
  let next = 0;
  let beat = 0;
  const taps = [];
  let a4 = Number(localStorage.getItem('riff.a4')) || 440;
  const STRINGS = [['E', 40], ['A', 45], ['D', 50], ['G', 55], ['B', 59], ['e', 64]];
  main.innerHTML = `<div class="wrap">
    <div class="page-head"><div><div class="sub">Stimmgerät · Bending-Check · Metronom</div><h1>Tools</h1></div></div>
    <section class="card mic-bar">
      <span class="mic-dot" id="micDot"></span>
      <div style="flex:1;min-width:0"><div style="font-weight:700" id="micState">Mikrofon aus</div>
        <div class="muted" style="font-size:12px;margin-top:2px" id="micHint">Für Stimmgerät und Bending-Check. Am Mac am besten ToneX per USB als Eingang wählen – dann stören keine Raumgeräusche.</div></div>
      <select id="micSel" class="mic-sel" aria-label="Audio-Eingang" hidden></select>
      <button class="btn amber" id="micGo">Mikrofon starten</button>
    </section>
    <div class="two-col tools-grid">
      <section class="card tuner">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="label">Stimmgerät</span>
          <div class="zoom a4"><button id="a4dn" aria-label="Kammerton tiefer">−</button><span id="a4">A = ${a4} Hz</span><button id="a4up" aria-label="Kammerton höher">+</button></div></div>
        <div class="tn-note"><b id="tnNote">–</b><small id="tnOct"></small></div>
        <div class="tn-meter" aria-hidden="true"><div class="tn-scale">${Array.from({ length: 11 }, (_, i) => `<i class="${i === 5 ? 'mid' : ''}"></i>`).join('')}</div><span class="tn-needle" id="tnNeedle"></span></div>
        <div class="tn-read"><span>zu tief</span><span class="mono" id="tnCents">— ct</span><span>zu hoch</span></div>
        <div class="tn-strings" id="tnStrings">${STRINGS.map(([n, m]) => `<span data-m="${m}">${n}</span>`).join('')}</div>
        <div class="mono muted" style="font-size:12px;text-align:center" id="tnHz">— Hz</div>
      </section>
      <section class="card bend">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="label">Bending-Check</span>
          <div class="seg" role="group" aria-label="Bending-Weite">${[[1, '½ Ton'], [2, '1 Ton'], [3, '1½ Töne']].map(([v, l]) => `<button data-steps="${v}" aria-pressed="${v === 2}">${l}</button>`).join('')}</div></div>
        <div class="bd-head">
          <div><small>START</small><b id="bdFrom">–</b></div><span class="bd-arrow">→</span><div><small>ZIEL</small><b id="bdTo" class="amber">–</b></div>
          <div class="bd-live" id="bdLive">Ton anspielen, dann ziehen</div>
        </div>
        <canvas id="bdGraph" class="bd-graph" aria-label="Tonhöhenverlauf"></canvas>
        <div class="bd-sum" id="bdSum"></div>
        <div id="bdRes"></div>
        <p class="muted" style="font-size:13px;line-height:1.5;margin:0">So geht’s: Den Ausgangston kurz sauber anspielen, dann ziehen und oben halten. RIFF erkennt den Startton selbst und misst, wie nah du am Zielton landest. Typisch bei John Mayer: Ganzton-Bending auf der B- oder G-Saite mit dem 3. Finger – 1. und 2. Finger schieben mit.</p>
      </section>
    </div>
    <section class="card" style="max-width:520px">
      <div style="display:flex;justify-content:space-between"><span class="label">Metronom</span><span class="mono muted" style="font-size:12px">4/4</span></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px">
        <button class="circle-btn" id="dn" aria-label="Langsamer">−</button>
        <div><div class="metro-bpm" id="bpm">${bpm}</div><div class="muted" style="font-size:12px;text-align:center;margin-top:4px">BPM</div></div>
        <button class="circle-btn" id="up" aria-label="Schneller">+</button>
      </div>
      <div class="beats" id="beats"><i></i><i></i><i></i><i></i></div>
      <div style="display:flex;gap:10px;margin-top:16px"><button class="btn" style="flex:1" id="tap">Tap-Tempo</button><button class="btn amber" style="flex:1" id="go">Start</button></div>
    </section>
  </div>`;
  const $ = (s) => main.querySelector(s);

  // ----- Metronom -----
  const dots = [...main.querySelectorAll('#beats i')];
  const show = () => { $('#bpm').textContent = bpm; localStorage.setItem('riff.metro', String(bpm)); };
  const set = (v) => { bpm = Math.max(30, Math.min(260, Math.round(v))); show(); };
  $('#dn').onclick = () => set(bpm - 1);
  $('#up').onclick = () => set(bpm + 1);
  $('#tap').onclick = () => {
    const t = performance.now();
    if (taps.length && t - taps[taps.length - 1] > 2000) taps.length = 0;
    taps.push(t);
    if (taps.length > 5) taps.shift();
    if (taps.length >= 2) set(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
  };
  function schedule() {
    const ctx = engine.ctx;
    while (next < ctx.currentTime + 0.12) {
      const b = beat % 4;
      engine.click(next, b === 0);
      const at = next;
      setTimeout(() => dots.forEach((d, i) => d.classList.toggle('on', i === b)), Math.max(0, (at - ctx.currentTime) * 1000));
      next += 60 / bpm;
      beat++;
    }
  }
  $('#go').onclick = () => {
    running = !running;
    $('#go').textContent = running ? 'Stopp' : 'Start';
    if (running) {
      engine.ensure();
      next = engine.ctx.currentTime + 0.08;
      beat = 0;
      timer = setInterval(schedule, 25);
    } else {
      clearInterval(timer);
      dots.forEach((d) => d.classList.remove('on'));
    }
  };

  // ----- Stimmgerät -----
  const setA4 = (v) => { a4 = Math.max(430, Math.min(450, v)); localStorage.setItem('riff.a4', String(a4)); $('#a4').textContent = `A = ${a4} Hz`; };
  $('#a4dn').onclick = () => setA4(a4 - 1);
  $('#a4up').onclick = () => setA4(a4 + 1);
  const hist = [];
  let lastHeard = 0;
  function showTuner(freq, t) {
    if (freq) {
      hist.push(freq);
      if (hist.length > 5) hist.shift();
      lastHeard = t;
    } else if (t - lastHeard > 600) {
      hist.length = 0;
      $('#tnNote').textContent = '–';
      $('#tnOct').textContent = '';
      $('#tnCents').textContent = '— ct';
      $('#tnHz').textContent = '— Hz';
      $('.tuner').classList.remove('in', 'live');
      $$('#tnStrings span').forEach((s) => s.classList.remove('on'));
      return;
    } else return;
    const f = [...hist].sort((a, b) => a - b)[Math.floor(hist.length / 2)];
    const midi = freqToMidi(f, a4);
    const m = Math.round(midi);
    const c = Math.round((midi - m) * 100);
    const n = noteName(m);
    $('#tnNote').textContent = n.name;
    $('#tnOct').textContent = n.octave;
    $('#tnCents').textContent = `${c > 0 ? '+' : ''}${c} ct`;
    $('#tnHz').textContent = `${f.toFixed(1).replace('.', ',')} Hz`;
    $('#tnNeedle').style.left = `${50 + Math.max(-50, Math.min(50, c))}%`;
    $('.tuner').classList.add('live');
    $('.tuner').classList.toggle('in', Math.abs(c) <= 5);
    $$('#tnStrings span').forEach((s) => s.classList.toggle('on', Number(s.dataset.m) === m));
  }
  const $$ = (s) => main.querySelectorAll(s);

  // ----- Bending-Check -----
  const results = [];
  const bend = new BendTracker({
    onResult(r) {
      results.unshift(r);
      if (results.length > 6) results.pop();
      drawResults();
    }
  });
  bend.steps = Number(localStorage.getItem('riff.bendSteps')) || 2;
  $$('[data-steps]').forEach((b) => {
    b.setAttribute('aria-pressed', String(Number(b.dataset.steps) === bend.steps));
    b.onclick = () => {
      bend.steps = Number(b.dataset.steps);
      localStorage.setItem('riff.bendSteps', String(bend.steps));
      $$('[data-steps]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    };
  });
  const nn = (cents) => { const n = noteName(cents / 100); return `${n.name}${n.octave}`; };
  const stepName = (s) => ({ 1: '½ Ton', 2: 'Ganzton', 3: '1½ Töne' }[s]);
  function verdict(dev) {
    if (Math.abs(dev) <= 15) return ['ok', 'Getroffen ✓'];
    return [Math.abs(dev) <= 35 ? 'near' : 'off', `${Math.abs(dev)} ct zu ${dev < 0 ? 'tief' : 'hoch'}`];
  }
  function drawResults() {
    $('#bdRes').innerHTML = results.map((r) => {
      const [cls, txt] = verdict(r.dev);
      return `<div class="bd-row ${cls}"><b class="mono">${nn(r.ref)} → ${nn(r.ref + r.steps * 100)}</b><span>${stepName(r.steps)} · erreicht +${r.reached} ct${r.heldMs < 150 ? ' · kaum gehalten' : ''}</span><span class="v">${txt}</span></div>`;
    }).join('');
    const hits = results.filter((r) => Math.abs(r.dev) <= 15).length;
    $('#bdSum').innerHTML = results.length ? `<b>${hits} von ${results.length}</b> getroffen · Ø ${Math.round(results.reduce((n, r) => n + r.dev, 0) / results.length)} ct` : '';
  }
  const cv = $('#bdGraph');
  const g = cv.getContext('2d');
  function drawGraph(now) {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const last = bend.trace[bend.trace.length - 1];
    const ref = bend.ref ?? (last ? Math.round(last.cents / 100) * 100 : null);
    if (ref == null) {
      g.fillStyle = '#68747B';
      g.font = '13px Archivo, sans-serif';
      g.textAlign = 'center';
      g.fillText('Hier erscheint dein Bending als Kurve', w / 2, h / 2);
      return;
    }
    const lo = -60;
    const hi = bend.steps * 100 + 80;
    const y = (c) => h - 10 - ((c - lo) / (hi - lo)) * (h - 20);
    const tgt = bend.steps * 100;
    g.fillStyle = 'rgba(101, 116, 92, .28)';
    g.fillRect(0, y(tgt + 15), w, y(tgt - 15) - y(tgt + 15));
    g.setLineDash([4, 5]);
    g.lineWidth = 1;
    g.strokeStyle = '#68747B';
    g.beginPath(); g.moveTo(0, y(0)); g.lineTo(w, y(0)); g.stroke();
    g.strokeStyle = '#D99A45';
    g.beginPath(); g.moveTo(0, y(tgt)); g.lineTo(w, y(tgt)); g.stroke();
    g.setLineDash([]);
    g.font = '600 11px Archivo, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = getComputedStyle(cv).getPropertyValue('--muted').trim() || '#4F5A55';
    g.fillText(`START ${nn(ref)}`, 8, y(0) - 6);
    g.fillStyle = '#D99A45';
    g.fillText(`ZIEL ${nn(ref + tgt)}`, 8, y(tgt) - 6);
    g.strokeStyle = getComputedStyle(cv).getPropertyValue('--ivory').trim() || '#18201D';
    g.lineWidth = 2.5;
    g.lineJoin = 'round';
    g.beginPath();
    let prevT = null;
    for (const p of bend.trace) {
      const x = w - ((now - p.t) / 5000) * w;
      const c = Math.max(lo - 40, Math.min(hi + 40, p.cents - ref));
      if (prevT == null || p.t - prevT > 120) g.moveTo(x, y(c)); else g.lineTo(x, y(c));
      prevT = p.t;
    }
    g.stroke();
  }
  function showBendLive(cents) {
    if (bend.ref != null) {
      $('#bdFrom').textContent = nn(bend.ref);
      $('#bdTo').textContent = nn(bend.target);
    }
    if (bend.ref == null || cents == null) { $('#bdLive').textContent = bend.ref == null ? 'Ton anspielen, dann ziehen' : '…'; $('#bdLive').className = 'bd-live'; return; }
    const rel = Math.round(cents - bend.ref);
    if (rel < 40) { $('#bdLive').textContent = 'Startton erkannt – jetzt ziehen'; $('#bdLive').className = 'bd-live'; return; }
    const [cls, txt] = verdict(rel - bend.steps * 100);
    $('#bdLive').textContent = `+${rel} ct · ${txt}`;
    $('#bdLive').className = `bd-live ${cls}`;
  }

  // ----- Mikrofon -----
  const mic = new MicPitch((res, t) => {
    const ok = res && res.clarity > 0.75;
    const cents = ok ? freqToMidi(res.freq, a4) * 100 : null;
    showTuner(ok ? res.freq : null, t);
    bend.push(cents, t);
    showBendLive(cents);
    drawGraph(t);
  });
  async function fillInputs(label) {
    const list = await MicPitch.inputs();
    const sel = $('#micSel');
    if (list.length < 2) { sel.hidden = true; return; }
    const cur = localStorage.getItem('riff.mic') || '';
    sel.innerHTML = list.map((d, i) => `<option value="${esc(d.deviceId)}" ${d.deviceId === cur || (!cur && d.label === label) ? 'selected' : ''}>${esc(d.label || `Eingang ${i + 1}`)}</option>`).join('');
    sel.hidden = false;
  }
  async function startMic() {
    $('#micGo').disabled = true;
    try {
      const label = await mic.start(localStorage.getItem('riff.mic') || undefined);
      $('#micState').textContent = 'Hört zu';
      $('#micHint').textContent = label || 'Mikrofon aktiv';
      $('#micDot').classList.add('on');
      $('#micGo').textContent = 'Stoppen';
      fillInputs(label);
    } catch (e) {
      console.warn(e);
      localStorage.removeItem('riff.mic');
      $('#micState').textContent = 'Kein Zugriff aufs Mikrofon';
      $('#micHint').textContent = e && e.name === 'NotAllowedError'
        ? 'Zugriff wurde abgelehnt. Safari: Einstellungen für diese Website → Mikrofon → Erlauben. Chrome: Schloss-Symbol links in der Adresszeile.'
        : String((e && e.message) || e);
    }
    $('#micGo').disabled = false;
  }
  function stopMic() {
    mic.stop();
    $('#micState').textContent = 'Mikrofon aus';
    $('#micDot').classList.remove('on');
    $('#micGo').textContent = 'Mikrofon starten';
    showTuner(null, Infinity);
  }
  $('#micGo').onclick = () => (mic.running ? stopMic() : startMic());
  $('#micSel').onchange = (e) => { localStorage.setItem('riff.mic', e.target.value); if (mic.running) startMic(); };
  drawGraph(performance.now());
  cleanup = () => { clearInterval(timer); mic.stop(); };
}

// ---------- Bühne: Setlisten ----------
function renderStage(main, songs) {
  const byId = Object.fromEntries(songs.map((s) => [s.id, s]));
  let list = setlists.load().map((x) => ({ ...x, songIds: x.songIds.filter((id) => byId[id]) }));
  const store = () => setlists.save(list);
  function draw() {
    main.innerHTML = `<div class="wrap">
      <div class="page-head">
        <div><div class="sub">Setlisten für den Auftritt · gedacht fürs iPad</div><h1>Bühne</h1></div>
        <button class="btn amber" data-new>${I.plus}Neue Setliste</button>
      </div>
      ${list.length ? '' : `<section class="card"><p class="muted" style="margin:0;font-size:15px;line-height:1.55">Noch keine Setliste. Leg eine an, füge deine Songs in der Reihenfolge des Auftritts hinzu und starte sie auf dem iPad. Auf der Bühne zeigt RIFF jeden Song groß mit Songstruktur und Tabs – umblättern per Fußpedal oder Tipp an den Rand.</p></section>`}
      ${list.map((set) => `<section class="card set-card" data-set="${set.id}">
        <div class="set-hd">
          <div style="min-width:0"><h2>${esc(set.name)}</h2><div class="muted" style="font-size:13px;margin-top:2px">${set.songIds.length === 1 ? '1 Song' : set.songIds.length + ' Songs'}</div></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
            <button class="btn soft" data-rename>Umbenennen</button>
            <button class="btn danger" data-del>Löschen</button>
            ${set.songIds.length ? `<a class="btn amber" href="#/buehne/${encodeURIComponent(set.id)}/0">${I.play('#101214', 16)}Auftritt starten</a>` : ''}
          </div>
        </div>
        <div>${set.songIds.map((id, i) => `<div class="row">
          <span class="nr">${pad2(i + 1)}</span>
          <a class="nm" href="#/buehne/${encodeURIComponent(set.id)}/${i}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(byId[id].title)}</a>
          <span class="r wide-only">${esc(byId[id].artist || '')}</span>
          <button class="ib" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Nach oben">↑</button>
          <button class="ib" data-down="${i}" ${i === set.songIds.length - 1 ? 'disabled' : ''} aria-label="Nach unten">↓</button>
          <button class="ib" data-rm="${i}" aria-label="Aus Setliste entfernen">×</button>
        </div>`).join('')}</div>
        <select class="add-song" data-add aria-label="Song zur Setliste hinzufügen">
          <option value="">+ Song hinzufügen …</option>
          ${songs.map((s) => `<option value="${s.id}">${esc(s.title)}${s.artist ? ' – ' + esc(s.artist) : ''}</option>`).join('')}
        </select>
      </section>`).join('')}
      <section class="card">
        <div class="label">Auf der Bühne</div>
        <ul class="tips">
          <li><b>Fußpedal:</b> Bluetooth-Pedal (z. B. AirTurn, PageFlip) im Tastaturmodus. Rechts/„Bild ab“ blättert weiter, links/„Bild auf“ zurück. Am Ende eines Songs geht es zum nächsten.</li>
          <li><b>Ohne Pedal:</b> Tipp an den rechten oder linken Rand der Tabs.</li>
          <li><b>Sperre:</b> Das Schloss oben rechts verhindert versehentliches Tippen. Zum Entsperren zweimal tippen.</li>
          <li><b>Display:</b> Bleibt während des Auftritts an.</li>
          <li><b>Vollbild:</b> Auf dem iPad in Safari „Teilen → Zum Home-Bildschirm“, dann startet RIFF ohne Browserleiste.</li>
          <li><b>Hinweis:</b> Songs liegen noch je Gerät. Bis der Sync kommt, die Songs auch auf dem iPad anlegen.</li>
        </ul>
      </section>
    </div>`;
  }
  main.onclick = (e) => {
    if (e.target.closest('[data-new]')) {
      const name = prompt('Name der Setliste', `Auftritt ${new Date().toLocaleDateString('de-DE')}`);
      if (name && name.trim()) { list.push({ id: db.uid(), name: name.trim(), songIds: [] }); store(); draw(); }
      return;
    }
    const card = e.target.closest('[data-set]');
    if (!card) return;
    const set = list.find((x) => x.id === card.dataset.set);
    const b = e.target.closest('button');
    if (!set || !b) return;
    if (b.hasAttribute('data-rename')) { const n = prompt('Neuer Name', set.name); if (n && n.trim()) set.name = n.trim(); }
    else if (b.hasAttribute('data-del')) { if (!confirm(`Setliste „${set.name}“ löschen? Die Songs bleiben erhalten.`)) return; list = list.filter((x) => x !== set); }
    else if (b.dataset.up) { const i = Number(b.dataset.up); [set.songIds[i - 1], set.songIds[i]] = [set.songIds[i], set.songIds[i - 1]]; }
    else if (b.dataset.down) { const i = Number(b.dataset.down); [set.songIds[i + 1], set.songIds[i]] = [set.songIds[i], set.songIds[i + 1]]; }
    else if (b.dataset.rm) set.songIds.splice(Number(b.dataset.rm), 1);
    else return;
    store();
    draw();
  };
  main.onchange = (e) => {
    const sel = e.target.closest('[data-add]');
    if (!sel || !sel.value) return;
    const set = list.find((x) => x.id === sel.closest('[data-set]').dataset.set);
    set.songIds.push(sel.value);
    store();
    draw();
  };
  draw();
}

// ---------- Einstellungen ----------
async function renderSettings(main) {
  let usage = '–';
  let persisted = false;
  try {
    const e = await navigator.storage.estimate();
    usage = e.usage > 1e9 ? `${(e.usage / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.round(e.usage / 1e6)} MB`;
    persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
  } catch (e) { /* nicht verfügbar */ }
  main.innerHTML = `<div class="wrap" style="max-width:640px">
    <div class="page-head"><h1>Einstellungen</h1></div>
    <div><div class="label" style="margin:0 4px 6px">Üben</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Tab-Darstellung</span><div class="seg"><button data-paper="0" aria-pressed="${!pref.paper}">Nacht</button><button data-paper="1" aria-pressed="${pref.paper}">Papier</button></div></div>
        <div class="set-row"><span class="nm">Einzähler (Standard)</span><button class="switch" role="switch" id="ci" aria-checked="${pref.countIn}" aria-label="Einzähler"></button></div>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Tastatur am Mac (Üben)</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Leertaste</span><span class="v">Play / Pause</span></div>
        <div class="set-row"><span class="nm">← →</span><span class="v">Takt zurück / vor</span></div>
        <div class="set-row"><span class="nm">A · B</span><span class="v">Loop-Start / -Ende auf aktuellen Takt</span></div>
        <div class="set-row"><span class="nm">L · R</span><span class="v">Loop an/aus · zum Loop-Anfang</span></div>
        <div class="set-row"><span class="nm">+ −</span><span class="v">Nächste Tempo-Version</span></div>
        <div class="set-row"><span class="nm">1 · 2 · 3</span><span class="v">Sauber · Fast · Wackelig</span></div>
        <div class="set-row"><span class="nm">F</span><span class="v">Vollbild</span></div>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Fußpedal (Bühne &amp; Üben)</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Bühne: rechts / links</span><span class="v">Weiter- / zurückblättern</span></div>
        <div class="set-row"><span class="nm">Üben: Bild ab / Bild auf</span><span class="v">Play-Pause / zum Loop-Anfang</span></div>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Daten</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Belegter Speicher</span><span class="v">${usage}</span></div>
        <div class="set-row"><span class="nm">Dauerhaft gespeichert</span><span class="v ${persisted ? 'olive' : ''}">${persisted ? 'ja' : 'nein – App vom Home-Bildschirm starten'}</span></div>
      </div></div>
    <p class="mono muted" style="font-size:12px;text-align:center">RIFF<span class="dot">.</span> Midnight Studio · Version ${APP_VERSION} · Daten nur auf diesem Gerät</p>
  </div>`;
  main.querySelectorAll('[data-paper]').forEach((b) => { b.onclick = () => { pref.paper = b.dataset.paper === '1'; renderSettings(main); }; });
  main.querySelector('#ci').onclick = () => { pref.countIn = !pref.countIn; engine.countIn = pref.countIn; renderSettings(main); };
}

// ---------- Song hinzufügen / bearbeiten ----------
function openSongDialog(song) {
  const isNew = !song;
  const st = {
    title: song?.title || '', artist: song?.artist || '', beatsPerBar: song?.beatsPerBar || 4,
    tracks: (song?.tracks || []).map((t) => ({ ...t })), newTracks: [], removed: [], pdfFile: null, lyrics: song?.lyrics || ''
  };
  const BPB = [[4, '4/4'], [3, '3/4'], [6, '6/8'], [12, '12/8']];

  function valid() {
    return st.title.trim() && [...st.tracks, ...st.newTracks].every((t) => t.bpm >= 30 && t.bpm <= 300);
  }
  function refreshValid() {
    const b = dialog.querySelector('#save');
    if (b) b.disabled = !valid();
  }

  function render() {
    const rows = [...st.tracks.map((t, i) => ['old', i, t]), ...st.newTracks.map((t, i) => ['new', i, t])];
    dialog.innerHTML = `
      <form class="dlg" method="dialog">
        <div class="dlg-head">
          <button type="button" class="left" id="cancel">Abbrechen</button>
          <h2>${isNew ? 'Song hinzufügen' : 'Song bearbeiten'}</h2>
          <button type="submit" class="btn amber right" id="save">${isNew ? 'Hinzufügen' : 'Sichern'}</button>
        </div>
        <div class="dlg-body">
          <div class="two">
            <label><span class="f-label">TITEL</span><input class="f-input" type="text" name="songTitle" value="${esc(st.title)}" autocomplete="off"></label>
            <label><span class="f-label">KÜNSTLER</span><input class="f-input" type="text" name="songArtist" value="${esc(st.artist)}" autocomplete="off"></label>
          </div>
          <div><span class="f-label">TAKTART</span>
            <div class="seg taktart" role="group" aria-label="Taktart">${BPB.map(([n, l]) => `<button type="button" data-bpb="${n}" aria-pressed="${n === st.beatsPerBar}">${l}</button>`).join('')}</div>
          </div>
          <div><span class="f-label">TAB-PDF</span>
            <div class="file-row"><span class="doc"></span>
              <div style="min-width:0"><div class="name">${st.pdfFile ? esc(st.pdfFile.name) : song?.pdfId ? 'PDF vorhanden' : 'Noch kein PDF'}</div>
              <div class="sub">${st.pdfFile || song?.pdfId ? 'Tab-Zeilen und Takte werden beim Öffnen erkannt' : 'Optional, aber nötig für die Mitlauf-Ansicht'}</div></div>
              <label class="btn">${st.pdfFile || song?.pdfId ? 'Ändern' : 'Wählen'}<input type="file" accept="application/pdf,.pdf" name="pdf" hidden></label>
            </div>
          </div>
          <div><span class="f-label">SONGTEXT &amp; AKKORDE · FÜR SONGBOOK UND BÜHNE</span>
            <textarea class="f-input f-text" name="lyrics" rows="7" spellcheck="false" placeholder="Optional. Einfach einfügen, z. B.&#10;&#10;[Strophe 1]&#10;G        D&#10;Erste Zeile des Textes&#10;&#10;Refrain:&#10;[C]Akkorde auch [G]so im Text">${esc(st.lyrics)}</textarea>
            <div class="muted" style="font-size:12px;margin-top:6px;line-height:1.5">Akkordzeilen über dem Text, Akkorde in [eckigen Klammern] und Abschnitte wie „[Refrain]“ oder „Strophe 1:“ werden erkannt.</div>
          </div>
          <div>
            <div class="audio-head"><span class="f-label" style="margin:0">AUDIODATEIEN</span><span>Tempo aus dem Dateinamen, z. B. Intro_70bpm.mp3</span></div>
            ${rows.map(([kind, i, t]) => {
              const need = !(t.bpm >= 30 && t.bpm <= 300);
              const note = kind === 'old' ? 'Gespeichert' : need ? 'Kein Tempo im Namen · bitte eintragen' : 'Aus Dateiname erkannt';
              return `<div class="audio-row">
                <div style="min-width:0"><div class="name">${esc(t.name)}</div><div class="sub ${need ? 'need' : ''}">${note}</div></div>
                <div class="bpm-box ${need ? 'need' : ''}"><input type="text" inputmode="numeric" aria-label="Tempo für ${esc(t.name)}" data-kind="${kind}" data-i="${i}" value="${t.bpm ?? ''}" placeholder="–"><span>BPM</span></div>
                <button type="button" class="x" aria-label="${esc(t.name)} entfernen" data-remove="${kind}:${i}">×</button>
              </div>`;
            }).join('')}
            <label class="add-files" style="margin-top:12px">+ Audiodateien wählen<input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.aif,.aiff" multiple name="tracks" hidden></label>
          </div>
          ${isNew ? '' : '<button type="button" class="btn danger" id="delSong" style="align-self:flex-start">Song löschen</button>'}
        </div>
      </form>`;
    bind();
    refreshValid();
  }

  function bind() {
    const f = dialog.querySelector('form');
    const el = f.elements;
    el.namedItem('songTitle').oninput = (e) => { st.title = e.target.value; refreshValid(); };
    el.namedItem('songArtist').oninput = (e) => { st.artist = e.target.value; };
    el.namedItem('lyrics').oninput = (e) => { st.lyrics = e.target.value; };
    dialog.querySelectorAll('[data-bpb]').forEach((b) => { b.onclick = () => { st.beatsPerBar = Number(b.dataset.bpb); render(); }; });
    dialog.querySelectorAll('[data-kind]').forEach((inp) => {
      inp.oninput = () => {
        const list = inp.dataset.kind === 'old' ? st.tracks : st.newTracks;
        const v = Number(inp.value.replace(',', '.'));
        list[Number(inp.dataset.i)].bpm = inp.value.trim() === '' || !isFinite(v) ? null : v;
        inp.parentElement.classList.toggle('need', !(v >= 30 && v <= 300));
        refreshValid();
      };
    });
    el.namedItem('pdf').onchange = (e) => { st.pdfFile = e.target.files[0] || null; render(); };
    el.namedItem('tracks').onchange = (e) => {
      for (const file of e.target.files) st.newTracks.push({ file, name: file.name, bpm: bpmFromName(file.name) });
      render();
    };
    dialog.querySelectorAll('[data-remove]').forEach((b) => {
      b.onclick = () => {
        const [kind, i] = b.dataset.remove.split(':');
        if (kind === 'old') st.removed.push(st.tracks.splice(Number(i), 1)[0]);
        else st.newTracks.splice(Number(i), 1);
        render();
      };
    });
    dialog.querySelector('#cancel').onclick = () => dialog.close();
    const delBtn = dialog.querySelector('#delSong');
    if (delBtn) delBtn.onclick = async () => {
      if (!confirm(`„${song.title}“ mit allen Dateien löschen?`)) return;
      for (const t of song.tracks || []) await db.del('files', t.fileId);
      if (song.pdfId) await db.del('files', song.pdfId);
      await db.del('songs', song.id);
      dialog.close();
      location.hash = '#/bibliothek';
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!valid()) return;
      const saveBtn = dialog.querySelector('#save');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Speichert …';
      try {
        const now = Date.now();
        const out = song ? { ...song } : { id: db.uid(), createdAt: now, passages: [] };
        out.title = st.title.trim();
        out.artist = st.artist.trim();
        out.beatsPerBar = st.beatsPerBar;
        out.lyrics = st.lyrics.trim() ? st.lyrics : '';
        out.updatedAt = now;
        if (st.pdfFile) {
          const old = out.pdfId;
          out.pdfId = await db.saveFile(st.pdfFile);
          out.tabMap = null;
          if (old) await db.del('files', old);
        }
        const added = [];
        for (const t of st.newTracks) added.push({ id: db.uid(), name: t.name.replace(/\.[^.]+$/, ''), bpm: t.bpm, offset: 0, fileId: await db.saveFile(t.file) });
        out.tracks = [...st.tracks, ...added];
        for (const t of st.removed) await db.del('files', t.fileId);
        await db.put('songs', out);
        db.requestPersistence();
        dialog.close();
        const target = `#/song/${encodeURIComponent(out.id)}`;
        if (location.hash.startsWith(target)) route(); else location.hash = target;
      } catch (err) {
        console.error(err);
        toast('Speichern fehlgeschlagen: ' + (err.message || err));
        saveBtn.disabled = false;
        saveBtn.textContent = isNew ? 'Hinzufügen' : 'Sichern';
      }
    };
  }

  render();
  dialog.showModal();
}

// ---------- Practice Studio (Üben) und Songbook ----------
async function showStudio(id, mode, passageId, stage = null) {
  const song = await db.get('songs', id);
  if (!song) { location.hash = '#/songs'; return; }
  song.passages = song.passages || [];
  song.view = { zoom: 1, max: false, backing: false, ...(song.view || {}) };
  song.lastOpenedAt = Date.now();
  const bpb = song.beatsPerBar || 4;
  const tracks = sortTracks(song.tracks);
  const target = targetOf(song);
  const isBook = mode === 'songbook';
  const trackOn = () => !isBook || song.view.backing;
  const maxOn = () => !stage && !!song.view.max;
  const hasText = !!(song.lyrics && song.lyrics.trim());
  const canToggle = isBook && hasText && !!song.pdfId;
  let textView = isBook && hasText && (!song.pdfId || !!song.view.text);
  const viewSeg = canToggle ? `<div class="seg" role="group" aria-label="Ansicht"><button data-act="view" data-v="tabs" aria-pressed="false">Tabs</button><button data-act="view" data-v="text" aria-pressed="false">Text</button></div>` : '';
  const nextSong = stage && stage.set.songIds[stage.idx + 1] ? await db.get('songs', stage.set.songIds[stage.idx + 1]) : null;

  engine.pause();
  engine.track = null;
  engine.buffer = null;
  engine.loop = null;
  engine.pausedPos = 0;
  engine.beatsPerBar = bpb;
  engine.countIn = pref.countIn;
  engine.metronome = (song.view.click || 0) > 0;

  let loopFrom = 1;
  let loopTo = Math.min(4, barsOf(song) || 4);
  let sheetOpen = false;
  let pdfDoc = null;
  let tabMap = null;
  let follow = null;
  let pdfHandle = null;
  let alive = true;
  let currentSection = -1;
  let round = 1;
  let prevBar = 0;
  let rateStatus = '';

  const tempoBtns = tracks.map((t) => `<button data-act="tempo" data-id="${t.id}" aria-pressed="false" title="${esc(t.name)}">${t.bpm}${t.bpm === target && tracks.length > 1 ? '<small>ORIG.</small>' : ''}</button>`).join('');
  const modeSeg = `<div class="seg" role="group" aria-label="Modus">
      <button data-act="mode" data-v="ueben" aria-pressed="${!isBook}">Üben</button>
      <button data-act="mode" data-v="songbook" aria-pressed="${isBook}">Songbook</button></div>`;
  const backing = `<button class="switch" role="switch" data-act="backing" aria-checked="${!!song.view.backing}" aria-label="Backing-Track"></button>`;
  const zoom = (lbl) => `<div class="zoom"><button data-act="zoom-" aria-label="Tab verkleinern">−</button><span id="${lbl}">100%</span><button data-act="zoom+" aria-label="Tab vergrößern">+</button></div>`;

  app.innerHTML = `
    <div class="studio ${isBook ? 'book' : ''} ${stage ? 'stage' : ''}">
      ${stage ? `<header class="s-head">
        <a class="round" href="#/buehne" aria-label="Auftritt beenden">${I.back}</a>
        <div class="s-title"><div class="t">${esc(song.title)}</div><div class="m"><span class="amber mono">${stage.idx + 1} / ${stage.set.songIds.length}</span> · ${nextSong ? `Nächster: ${esc(nextSong.title)}` : 'Letzter Song'}</div></div>
        <span class="grow"></span>
        <button class="round" data-act="song-prev" ${stage.idx === 0 ? 'disabled' : ''} aria-label="Vorheriger Song">${I.prev}</button>
        <button class="round" data-act="song-next" ${nextSong ? '' : 'disabled'} aria-label="Nächster Song">${I.next}</button>
        ${viewSeg}
        ${tracks.length ? `<span class="wide-only" style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:600">Backing ${backing}</span>` : ''}
        <span class="wide-only">${zoom('zoomLabel')}</span>
        <button class="round lock-btn" data-act="lock" aria-label="Bildschirm sperren" aria-pressed="false">${I.lock}</button>
      </header>` : `<header class="s-head">
        <a class="round" href="#/song/${encodeURIComponent(song.id)}" aria-label="Zum Song">${I.back}</a>
        <div class="s-title"><div class="t">${esc(song.title)}</div><div class="m" id="meta"></div></div>
        <span class="grow wide-only"></span>
        ${isBook && canToggle ? `<span class="wide-only">${viewSeg}</span>` : ''}
        <span class="wide-only">${modeSeg}</span>
        ${isBook ? `<span class="wide-only" style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:600">Backing-Track ${backing}</span>` : `<span class="wide-only">${zoom('zoomLabel')}</span>`}
        <button class="round" data-act="max" aria-label="Tab im Vollbild">${I.full}</button>
      </header>`}
      <div class="s-main">
        <div class="s-modebar">${stage ? '' : modeSeg}${canToggle && !stage ? viewSeg : ''}${isBook ? `<div class="chips" id="chips"></div><div class="bk">Backing-Track ${backing}</div>` : ''}</div>
        <div class="s-body">
          ${isBook ? '<nav class="sections" id="secList" aria-label="Songablauf"></nav>' : ''}
          <div class="tab-wrap">${hasText && isBook ? `<section class="lyrics" id="lyrics" aria-label="Songtext">${renderSheet(song.lyrics)}</section>` : ''}<section class="tab ${stage || !pref.paper ? 'dark' : ''}" id="tab" aria-label="Tab">${song.pdfId ? '<div class="tab-empty">PDF wird geladen …</div>' : '<div class="tab-empty">Kein Tab-PDF.<br>Über „Song bearbeiten“ hinzufügen.</div>'}</section>
          ${stage ? '<button class="edge l" data-act="page-back" aria-label="Zurückblättern"></button><button class="edge r" data-act="page-fwd" aria-label="Weiterblättern"></button>' : ''}</div>
        </div>
        ${isBook ? '' : '<div class="ribbon" id="ribbon" aria-label="Songstruktur – tippen zum Springen"></div>'}
      </div>
      ${isBook ? '' : `
      <aside class="deck" aria-label="Transport">
        <div class="readout"><div class="pos" id="pos">T.01<small>·1</small></div><div class="r"><div class="bpm" id="bpmR">–<small>BPM</small></div><div class="time" id="time">0:00 / 0:00</div></div></div>
        <div class="transport">
          <button class="tbtn sq" data-act="loop" aria-pressed="false" aria-label="Loop A–B">${I.loop}A–B</button>
          <button class="tbtn" data-act="prev" aria-label="Einen Takt zurück">${I.prev}</button>
          <button class="play" data-act="play" aria-label="Abspielen">${I.play('#101214', 32)}</button>
          <button class="tbtn" data-act="next" aria-label="Einen Takt vor">${I.next}</button>
          <button class="tbtn sq" data-act="countin" aria-pressed="false" aria-label="Einzähler"><b>1·4</b>Einz.</button>
        </div>
        <div class="tempo-row"><div class="tempo" role="group" aria-label="Tempo-Versionen">${tempoBtns || '<span class="loading" style="padding:14px">Keine Tracks</span>'}</div><button class="sq-btn" data-act="sheet" aria-label="Loop, Passagen und Taktraster">${I.bars}</button></div>
        <div class="loop-info" id="loopInfo"><button data-act="sheet"><b>A</b><span id="liA">T.01</span></button><button data-act="sheet"><b>B</b><span id="liB">T.04</span></button></div>
        <div class="mixer"><label>TRACK<input type="range" min="0" max="1.2" step="0.05" data-act="vol" value="${song.view.vol ?? 1}" aria-label="Lautstärke Track"></label><label>KLICK<input type="range" min="0" max="1" step="0.05" data-act="click" value="${song.view.click || 0}" aria-label="Lautstärke Klick"></label></div>
        <div class="rate"><div class="hd"><b id="roundLbl">Durchgang 1 · Wie war’s?</b><span id="rateStatus"></span></div>
          <div class="btns"><button class="ok" data-act="rate" data-r="clean">Sauber</button><button data-act="rate" data-r="almost">Fast</button><button data-act="rate" data-r="shaky">Wackelig</button></div></div>
        <span class="loading" id="loading"></span>
      <section class="sheet" id="sheet" aria-label="Loop, Passagen und Taktraster" hidden>
        <div class="hd"><strong>Loop &amp; Passagen</strong><button class="btn soft" style="min-height:44px" data-act="sheet-close">Fertig</button></div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span class="label">Loop A–B</span><button class="switch" role="switch" data-act="loop" aria-checked="false" aria-label="Loop an"></button></div>
          <div class="steppers">
            <div class="stepper"><span class="label">Start · A</span><div class="row2"><button data-act="lf-" aria-label="A früher">−</button><b id="lf">T.01</b><button data-act="lf+" aria-label="A später">+</button></div></div>
            <div class="stepper"><span class="label">Ende · B</span><div class="row2"><button data-act="lt-" aria-label="B früher">−</button><b id="lt">T.04</b><button data-act="lt+" aria-label="B später">+</button></div></div>
          </div>
        </div>
        <div><div class="label" style="margin-bottom:4px">Passagen</div><div id="passages"></div><button class="dashed" data-act="save-passage">+ Aktuellen Loop speichern</button></div>
        <div><div class="label" style="margin-bottom:10px">Taktraster</div>
          <button class="btn" style="width:100%" data-act="mark-one">Jetzt = Takt 1</button>
          <div style="display:flex;gap:8px;margin-top:8px"><button class="btn soft mono" style="flex:1;min-height:44px" data-act="off-">−0,02 s</button><button class="btn soft mono" style="flex:1;min-height:44px" data-act="off+">+0,02 s</button></div>
          <div class="grid-info" id="gridInfo">Noch kein Track geladen.</div></div>
        <button class="btn soft" data-act="edit">Song bearbeiten</button>
      </section>
        <div class="keys"><kbd>Leertaste</kbd> Play · <kbd>←</kbd><kbd>→</kbd> Takt · <kbd>A</kbd><kbd>B</kbd> Loop setzen · <kbd>L</kbd> Loop an/aus · <kbd>R</kbd> Loop-Anfang · <kbd>+</kbd><kbd>−</kbd> Tempo · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Bewerten · <kbd>F</kbd> Vollbild</div>
      </aside>
      <div class="sheet-bg" id="sheetBg" data-act="sheet-close" hidden></div>`}
      <div class="mini" aria-label="Spielleiste">
        <button class="play" data-act="play" aria-label="Abspielen">${I.play('#101214', 22)}</button>
        <div><div class="pos" id="miniPos">T.01</div><div class="sub" id="miniSub"></div></div>
        <span class="grow"></span>
        ${zoom('zoomLabel2')}
        <button class="round" data-act="max" id="miniExit" aria-label="Vollbild beenden">${I.shrink}</button>
      </div>
      ${stage ? '<div class="lock-layer" hidden></div>' : ''}
    </div>`;

  const root = app.querySelector('.studio');
  const onWide = () => syncUI();
  wideMQ.addEventListener('change', onWide);
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => root.querySelectorAll(sel);
  const save = () => { song.updatedAt = Date.now(); return db.put('songs', song); };
  save();

  function totalBarCount() {
    const fromMap = tabMap && tabMap.systems.length ? tabMap.systems[tabMap.systems.length - 1].to : 0;
    const fromTrack = engine.track && engine.buffer ? totalBars(engine.duration, engine.track, bpb) : 0;
    return fromMap || fromTrack || 0;
  }
  const currentPassage = () => engine.loop && song.passages.find((p) => p.from === engine.loop.from && p.to === engine.loop.to);

  function updateMeta() {
    const bars = totalBarCount();
    const p = currentPassage();
    $('#meta').innerHTML = p ? `${esc(p.name)} · <span class="mono">T. ${p.from}–${p.to}</span>${p.safe ? ` · sicher bis ${p.safe}` : ''}`
      : esc([song.artist, `${bpb}/4`, bars ? `${bars} Takte` : null, target ? `Original ${target} BPM` : null].filter(Boolean).join(' · '));
  }

  // Songstruktur-Leiste
  function sectionsOrWhole() {
    const total = totalBarCount();
    const secs = (tabMap && tabMap.sections && tabMap.sections.length) ? tabMap.sections : (total ? [{ name: 'Song', from: 1, to: total }] : []);
    return { secs, total: Math.max(total, secs.length ? secs[secs.length - 1].to : 0) };
  }
  function buildRibbon() {
    if (isBook) return;
    const { secs, total } = sectionsOrWhole();
    $('#ribbon').innerHTML = secs.map((s, i) => `<span class="seg-part" data-i="${i}" style="flex:${s.to - s.from + 1}">${esc(s.name)}</span>`).join('')
      + '<span class="loopbox" id="rLoop" hidden></span><span class="head" id="rHead" hidden></span>';
    $('#ribbon').dataset.total = String(total);
  }
  function paintRibbon(barFloat) {
    if (isBook) return;
    const total = Number($('#ribbon').dataset.total || 0);
    if (!total) return;
    const lp = $('#rLoop');
    if (engine.loop) {
      lp.hidden = false;
      lp.style.left = `${((engine.loop.from - 1) / total) * 100}%`;
      lp.style.width = `${((engine.loop.to - engine.loop.from + 1) / total) * 100}%`;
    } else lp.hidden = true;
    const hd = $('#rHead');
    if (barFloat >= 1) { hd.hidden = false; hd.style.left = `${Math.min(100, ((barFloat - 1) / total) * 100)}%`; }
    const { secs } = sectionsOrWhole();
    const i = secs.findIndex((s) => barFloat >= s.from && barFloat < s.to + 1);
    $$('#ribbon .seg-part').forEach((el) => el.classList.toggle('now', Number(el.dataset.i) === i));
  }

  function renderPassages() {
    if (isBook) return;
    const box = $('#passages');
    if (!song.passages.length) { box.innerHTML = '<p class="muted" style="font-size:14px;margin:6px 0 0">Noch keine Passagen. Loop wählen und speichern.</p>'; return; }
    const cur = currentPassage();
    box.innerHTML = song.passages.map((p) => `<div class="passage ${p === cur ? 'on' : ''}">
        <button class="load" data-act="passage" data-id="${p.id}"><div class="n">${esc(p.name)}</div><div class="r">T. ${p.from}–${p.to}${p.safe ? ` · sicher ${p.safe}` : ''}${p.lastAt ? ' · ' + ago(p.lastAt) : ''}</div></button>
        <button class="del" data-act="del-passage" data-id="${p.id}" aria-label="Passage ${esc(p.name)} löschen">×</button>
      </div>`).join('');
  }

  function renderSections() {
    if (!isBook) return;
    const secs = (tabMap && tabMap.sections) || [];
    $('#secList').innerHTML = '<span class="label" style="padding:4px 12px 8px">Songablauf</span>' + (secs.map((s, i) => `<button data-act="section" data-i="${i}"><span class="mono">${pad2(i + 1)}</span>${esc(s.name)}<span class="r">T. ${s.from}–${s.to}</span></button>`).join('')
      || `<p class="muted" style="padding:0 12px;font-size:13px">${tabMap ? 'Keine Songteile im PDF gefunden.' : '…'}</p>`);
    if ($('#chips')) $('#chips').innerHTML = secs.map((s, i) => `<button class="chip" data-act="section" data-i="${i}">${esc(s.name)}</button>`).join('');
  }
  function highlightSection(i) {
    $$('[data-act=section]').forEach((b) => b.classList.toggle(b.classList.contains('chip') ? 'on' : 'now', Number(b.dataset.i) === i));
  }

  // Alle Bedienelemente auf den aktuellen Stand bringen
  function syncUI() {
    $$('[data-act=tempo]').forEach((b) => b.setAttribute('aria-pressed', String(!!engine.track && b.dataset.id === engine.track.id)));
    $$('[data-act=countin]').forEach((b) => b.setAttribute('aria-pressed', String(engine.countIn)));
    $$('.tbtn[data-act=loop]').forEach((b) => b.setAttribute('aria-pressed', String(!!engine.loop)));
    $$('.switch[data-act=loop]').forEach((b) => b.setAttribute('aria-checked', String(!!engine.loop)));
    $$('[data-act=backing]').forEach((b) => b.setAttribute('aria-checked', String(!!song.view.backing)));
    const zl = `${Math.round(song.view.zoom * 100)}%`;
    $$('#zoomLabel, #zoomLabel2').forEach((el) => { el.textContent = zl; });
    root.classList.toggle('max', maxOn());
    root.classList.toggle('text-view', textView);
    $$('[data-act=view]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.v === 'text') === textView)));
    if ($('#lyrics')) { $('#lyrics').hidden = !textView; $('#lyrics').style.setProperty('--lyz', song.view.zoom); }
    $('#tab').hidden = textView;
    root.classList.toggle('with-mini', maxOn() || (isBook && !!song.view.backing));
    $('#miniExit').hidden = !maxOn();
    $('#miniSub').textContent = [engine.track ? `${engine.track.bpm} BPM` : null, engine.loop ? `Loop ${engine.loop.from}–${engine.loop.to}` : null].filter(Boolean).join(' · ');
    if (!isBook) {
      $('#bpmR').innerHTML = `${engine.track ? engine.track.bpm : '–'}<small>BPM</small>`;
      $('#lf').textContent = `T.${pad2(loopFrom)}`;
      $('#lt').textContent = `T.${pad2(loopTo)}`;
      $('#liA').textContent = `T.${pad2(loopFrom)}`;
      $('#liB').textContent = `T.${pad2(loopTo)}`;
      $('#loopInfo').classList.toggle('on', !!engine.loop);
      $('#sheet').hidden = !sheetOpen && !wideMQ.matches;
      $('#sheetBg').hidden = !sheetOpen;
      $('#roundLbl').textContent = `Durchgang ${round} · Wie war’s?`;
      $('#rateStatus').textContent = rateStatus;
      if (engine.track) {
        const t = engine.track;
        $('#gridInfo').innerHTML = `Takt 1 bei ${(t.offset || 0).toFixed(2).replace('.', ',')} s<br>${bpb}/4 · ${t.bpm} BPM · ${esc(t.name)}`;
      }
      renderPassages();
      updateMeta();
    }
  }

  async function selectTrack(track) {
    const ld = $('#loading');
    if (ld) ld.textContent = 'lädt …';
    try {
      const file = await db.get('files', track.fileId);
      const buf = await engine.decode(track.fileId, file.data);
      if (!alive) return;
      engine.setTrack(track, buf);
      engine.setVolume(song.view.vol ?? 1);
      engine.clickGain.gain.value = Math.max(0.0001, (song.view.click || 0) * 1.4);
      song.lastTrackId = track.id;
      save();
      if (ld) ld.textContent = '';
      buildRibbon();
      syncUI();
    } catch (e) {
      console.error(e);
      if (ld) ld.textContent = 'Datei nicht lesbar';
    }
  }

  function applyLoop(on) {
    if (!engine.track) { toast('Erst einen Backing-Track hinzufügen.'); return; }
    if (loopTo < loopFrom) loopTo = loopFrom;
    if (on) {
      engine.setLoop({ from: loopFrom, to: loopTo });
      if (!engine.playing) engine.pausedPos = barToTime(loopFrom, engine.track, bpb);
    } else engine.setLoop(null);
    round = 1;
    rateStatus = '';
    if (follow) follow.setLoop(engine.loop);
    syncUI();
  }

  function loadPassage(p) {
    loopFrom = p.from;
    loopTo = p.to;
    p.lastAt = Date.now();
    save();
    applyLoop(true);
    rateStatus = p.safe ? `sicher bis ${p.safe}` : '';
    syncUI();
    if (follow) follow.showBar(p.from);
  }

  // Bewertung: drei saubere Durchgänge in Folge = Tempo sicher
  function rate(r) {
    const p = currentPassage();
    if (!engine.track) return;
    if (!p) { toast('Speichere den Loop als Passage – dann merkt sich RIFF deine Bewertung.'); return; }
    const bpm = engine.track.bpm;
    p.ratings = (p.ratings || []).slice(-199);
    p.ratings.push({ t: Date.now(), bpm, r });
    p.streak = p.streak && p.streak.bpm === bpm ? p.streak : { bpm, n: 0 };
    if (r === 'clean') p.streak.n += 1;
    if (r === 'shaky') p.streak.n = 0;
    if (r === 'clean' && p.streak.n >= 3 && (!p.safe || bpm > p.safe)) {
      p.safe = bpm;
      p.hist = (p.hist || []).concat({ d: stats.dayKey(), bpm });
      rateStatus = `${bpm} BPM sicher ✓`;
      toast(bpm >= (target || bpm) ? `${p.name} sitzt im Originaltempo!` : `${p.name} sicher bei ${bpm} BPM – nächste Stufe?`);
    } else if (r === 'clean') rateStatus = `sauber ${Math.min(3, p.streak.n)}/3`;
    else if (r === 'almost') rateStatus = 'fast · gespeichert';
    else rateStatus = 'wackelig · Serie neu';
    p.lastAt = Date.now();
    save();
    syncUI();
  }

  async function mountTab() {
    if (pdfHandle) { pdfHandle.destroy(); pdfHandle = null; }
    if (follow) { follow.destroy(); follow = null; }
    const box = $('#tab');
    box.innerHTML = '';
    if (tabMap && tabMap.systems.length) {
      follow = createFollowView(box, pdfDoc, tabMap, { zoom: song.view.zoom, showSections: isBook, onSeek: (bar) => { if (engine.track) engine.seekBar(bar); } });
      follow.setLoop(engine.loop);
    } else {
      const h = await renderPdf(box, pdfDoc, { zoom: song.view.zoom, trim: true, onZoom: setZoom });
      if (alive) pdfHandle = h; else h.destroy();
    }
  }
  function setZoom(z) {
    song.view.zoom = clampZoom(z);
    save();
    syncUI();
    if (pdfHandle) pdfHandle.update({ zoom: song.view.zoom });
    if (follow) follow.update({ zoom: song.view.zoom });
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT') return;
    if (b.tagName === 'BUTTON') b.blur();
    const act = b.dataset.act;
    const passage = () => song.passages.find((x) => x.id === b.dataset.id);
    const bar = () => Math.max(1, Math.floor(engine.currentBar() + 1e-6));
    switch (act) {
      case 'play': if (engine.track) engine.toggle(); else toast('Keine Backing-Tracks – über „Song bearbeiten“ hinzufügen.'); break;
      case 'prev': if (engine.track) engine.seekBar(Math.max(1, bar() - 1)); break;
      case 'next': if (engine.track) engine.seekBar(Math.min(totalBarCount() || 999, bar() + 1)); break;
      case 'tempo': { const t = song.tracks.find((x) => x.id === b.dataset.id); if (t && t !== engine.track) selectTrack(t); break; }
      case 'countin': engine.countIn = !engine.countIn; syncUI(); break;
      case 'loop': applyLoop(!engine.loop); break;
      case 'lf-': loopFrom = Math.max(1, loopFrom - 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'lf+': loopFrom = Math.min(loopTo, loopFrom + 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'lt-': loopTo = Math.max(loopFrom, loopTo - 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'lt+': loopTo = Math.min(totalBarCount() || 999, loopTo + 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'passage': { const p = passage(); if (p) { loadPassage(p); sheetOpen = false; syncUI(); } break; }
      case 'del-passage': {
        const p = passage();
        if (p && confirm(`Passage „${p.name}“ löschen?`)) { song.passages = song.passages.filter((x) => x !== p); save(); syncUI(); }
        break;
      }
      case 'save-passage': {
        const name = prompt('Name der Passage', `Takt ${loopFrom}–${loopTo}`);
        if (!name) break;
        song.passages.push({ id: db.uid(), name: name.trim(), from: loopFrom, to: loopTo, lastAt: Date.now() });
        song.passages.sort((x, y) => x.from - y.from);
        save();
        if (!engine.loop) applyLoop(true);
        syncUI();
        toast('Passage gespeichert');
        break;
      }
      case 'rate': rate(b.dataset.r); break;
      case 'mark-one':
        if (!engine.playing || engine.inCountIn()) { toast('Erst abspielen, dann genau auf der Eins von Takt 1 tippen.'); break; }
        engine.markBarOne(); save(); syncUI(); toast('Taktraster gesetzt'); break;
      case 'off-': case 'off+':
        if (!engine.track) break;
        engine.track.offset = Math.max(0, Math.round(((engine.track.offset || 0) + (act === 'off+' ? 0.02 : -0.02)) * 100) / 100);
        save(); syncUI(); break;
      case 'zoom-': setZoom(song.view.zoom - 0.25); break;
      case 'zoom+': setZoom(song.view.zoom + 0.25); break;
      case 'max': song.view.max = !song.view.max; save(); syncUI(); break;
      case 'sheet': sheetOpen = !sheetOpen; syncUI(); break;
      case 'sheet-close': sheetOpen = false; syncUI(); break;
      case 'mode': if (b.dataset.v !== mode) location.hash = `#/song/${encodeURIComponent(song.id)}/${b.dataset.v}`; break;
      case 'backing':
        song.view.backing = !song.view.backing;
        if (!song.view.backing) engine.pause();
        save();
        syncUI();
        if (song.view.backing && !engine.track && tracks.length) selectTrack(tracks.find((t) => t.id === song.lastTrackId) || tracks[tracks.length - 1]);
        break;
      case 'section': { const i = Number(b.dataset.i); if (follow) follow.showSection(i); currentSection = i; highlightSection(i); break; }
      case 'edit': engine.pause(); sheetOpen = false; syncUI(); openSongDialog(song); break;
      case 'view': textView = b.dataset.v === 'text'; song.view.text = textView; save(); syncUI(); break;
      case 'page-fwd': turnPage(1); break;
      case 'page-back': turnPage(-1); break;
      case 'song-prev': gotoSong(stage.idx - 1); break;
      case 'song-next': gotoSong(stage.idx + 1); break;
      case 'lock':
        if (!locked) { setLock(true); toast('Gesperrt – Pedal funktioniert weiter. Zum Entsperren zweimal aufs Schloss tippen.'); }
        else if (Date.now() - unlockArmed < 2500) { setLock(false); unlockArmed = 0; }
        else { unlockArmed = Date.now(); toast('Nochmal tippen zum Entsperren'); }
        break;
      default: break;
    }
  });
  if (!isBook) {
    $('#ribbon').addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const total = Number(e.currentTarget.dataset.total || 0);
      if (!total || !engine.track) return;
      engine.seekBar(Math.min(total, Math.max(1, Math.floor(((e.clientX - r.left) / r.width) * total) + 1)));
    });
  }
  root.addEventListener('input', (e) => {
    const act = e.target.dataset.act;
    if (act === 'vol') { song.view.vol = Number(e.target.value); engine.setVolume(song.view.vol); save(); }
    if (act === 'click') {
      song.view.click = Number(e.target.value);
      engine.ensure();
      engine.metronome = song.view.click > 0;
      engine.clickGain.gain.value = Math.max(0.0001, song.view.click * 1.4);
      save();
    }
  });

  // Bühne: blättern, Songwechsel, Sperre, Display an
  let locked = false;
  let unlockArmed = 0;
  let wake = null;
  function gotoSong(i) {
    if (!stage) return;
    if (i < 0) { toast('Das ist der erste Song.'); return; }
    if (i >= stage.set.songIds.length) { toast('Ende der Setliste.'); return; }
    location.hash = `#/buehne/${encodeURIComponent(stage.set.id)}/${i}`;
  }
  function turnPage(dir) {
    const box = textView ? $('#lyrics') : $('#tab');
    const atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 8;
    const atTop = box.scrollTop <= 4;
    if (dir > 0 && atEnd) { gotoSong(stage.idx + 1); return; }
    if (dir < 0 && atTop) { gotoSong(stage.idx - 1); return; }
    box.scrollBy({ top: dir * box.clientHeight * 0.85, behavior: 'smooth' });
  }
  function setLock(v) {
    locked = v;
    root.classList.toggle('locked', v);
    $('.lock-layer').hidden = !v;
    $('.lock-btn').setAttribute('aria-pressed', String(v));
    $('.lock-btn').setAttribute('aria-label', v ? 'Entsperren (zweimal tippen)' : 'Bildschirm sperren');
  }
  async function keepAwake() {
    try {
      if (alive && 'wakeLock' in navigator && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen');
    } catch (e) { /* nicht unterstützt */ }
  }
  const onVisible = () => { if (document.visibilityState === 'visible') keepAwake(); };
  if (stage) { keepAwake(); document.addEventListener('visibilitychange', onVisible); }

  const curBar = () => Math.max(1, Math.floor(engine.currentBar() + 1e-6));
  function stepTempo(dir) {
    if (!engine.track || tracks.length < 2) return;
    const i = tracks.findIndex((t) => t.id === engine.track.id);
    const t = tracks[Math.max(0, Math.min(tracks.length - 1, i + dir))];
    if (t && t !== engine.track) selectTrack(t);
  }
  function onKey(e) {
    if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
    const ae = document.activeElement;
    if (ae && (/SELECT|TEXTAREA/.test(ae.tagName) || (ae.tagName === 'INPUT' && ae.type !== 'range'))) return;
    const k = e.key;
    if (stage) {
      if (['PageDown', 'ArrowRight', 'ArrowDown'].includes(k)) { e.preventDefault(); turnPage(1); }
      else if (['PageUp', 'ArrowLeft', 'ArrowUp'].includes(k)) { e.preventDefault(); turnPage(-1); }
      else if (k === ' ' && engine.track && trackOn()) { e.preventDefault(); engine.toggle(); }
      return;
    }
    if (k === 'f' || k === 'F') { song.view.max = !song.view.max; save(); syncUI(); return; }
    if (k === 'Escape') { if (sheetOpen) { sheetOpen = false; syncUI(); } else if (song.view.max) { song.view.max = false; save(); syncUI(); } return; }
    if (!isBook && ['1', '2', '3'].includes(k)) { rate({ 1: 'clean', 2: 'almost', 3: 'shaky' }[k]); return; }
    if (!trackOn() || !engine.track) return;
    const restart = () => {
      const tgt = engine.loop ? engine.loop.from : curBar();
      engine.restartFrom(barToTime(tgt, engine.track, bpb), { countIn: engine.countIn });
    };
    if (isBook) {
      if (k === ' ' || k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); engine.toggle(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); restart(); }
      return;
    }
    switch (k) {
      case ' ': case 'PageDown': e.preventDefault(); engine.toggle(); break;
      case 'PageUp': case 'r': case 'R': e.preventDefault(); restart(); break;
      case 'ArrowLeft': e.preventDefault(); engine.seekBar(Math.max(1, curBar() - 1)); break;
      case 'ArrowRight': e.preventDefault(); engine.seekBar(Math.min(totalBarCount() || 999, curBar() + 1)); break;
      case 'a': case 'A': loopFrom = curBar(); if (loopTo < loopFrom) loopTo = loopFrom; applyLoop(true); toast(`Loop-Start: Takt ${loopFrom}`); break;
      case 'b': case 'B': loopTo = Math.max(loopFrom, curBar()); applyLoop(true); toast(`Loop-Ende: Takt ${loopTo}`); break;
      case 'l': case 'L': applyLoop(!engine.loop); break;
      case '+': case '=': stepTempo(1); break;
      case '-': case '_': stepTempo(-1); break;
      default: break;
    }
  }
  document.addEventListener('keydown', onKey);

  let raf = 0;
  let lastT = performance.now();
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = (now - lastT) / 1000;
    lastT = now;
    const playing = engine.playing;
    if (playing && !engine.inCountIn()) stats.addPractice(dt);
    $$('[data-act=play]').forEach((pb) => {
      if (pb.dataset.state !== String(playing)) {
        pb.dataset.state = String(playing);
        const big = pb.closest('.mini') ? 22 : 32;
        pb.innerHTML = playing ? I.pause('#101214', big) : I.play('#101214', big);
        pb.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
      }
    });
    if (!engine.track) return;
    const pos = engine.position();
    const p = position(pos, engine.track, bpb);
    const barF = engine.currentBar();
    const bar = Math.max(1, p.bar);
    const beat = Math.max(1, p.beat);
    const counting = engine.inCountIn();
    if (!isBook) {
      $('#pos').innerHTML = counting ? 'Einz.' : `T.${pad2(bar)}<small>·${beat}</small>`;
      $('#time').textContent = `${formatTime(pos)} / ${formatTime(engine.duration)}`;
      paintRibbon(counting ? 0 : barF);
      if (engine.loop && playing && !counting) {
        if (prevBar && bar < prevBar) { round++; $('#roundLbl').textContent = `Durchgang ${round} · Wie war’s?`; }
        prevBar = bar;
      }
    }
    $('#miniPos').innerHTML = counting ? 'Einz.' : `T.${pad2(bar)}<small>·${beat}</small>`;
    if (follow) follow.setPosition(counting || !trackOn() ? null : barF, playing);
    if (isBook && tabMap && tabMap.sections && trackOn() && p.bar >= 1) {
      const i = tabMap.sections.findIndex((s) => p.bar >= s.from && p.bar <= s.to);
      if (i !== currentSection && i >= 0) { currentSection = i; highlightSection(i); }
    }
  }
  raf = requestAnimationFrame(tick);

  if (song.pdfId) {
    (async () => {
      try {
        const f = await db.get('files', song.pdfId);
        if (!f || !alive) return;
        pdfDoc = await loadDoc(f.data);
        if (!alive) return;
        if (song.tabMap && song.tabMap.v === MAP_VERSION && song.tabMap.pdfId === song.pdfId) {
          tabMap = song.tabMap;
        } else {
          $('#tab').innerHTML = '<div class="tab-empty">Takte werden erkannt …</div>';
          try {
            tabMap = await analyzeTabs(pdfDoc);
          } catch (err) {
            console.error(err);
            toast('Takte konnten nicht erkannt werden – zeige die PDF-Seiten.');
            tabMap = { v: MAP_VERSION, systems: [], sections: [], error: String((err && err.message) || err) };
          }
          tabMap.pdfId = song.pdfId;
          song.tabMap = tabMap;
          save();
          if (tabMap.systems.length) toast(`${tabMap.systems.reduce((n, s) => n + s.bars.length, 0)} Takte in ${tabMap.systems.length} Tab-Zeilen erkannt`);
        }
        if (!alive) return;
        buildRibbon();
        renderSections();
        syncUI();
        await mountTab();
      } catch (e) {
        console.error(e);
        const where = String((e && e.stack) || '').split('\n').slice(0, 3).join('\n');
        $('#tab').innerHTML = `<div class="tab-empty">PDF konnte nicht geöffnet werden: ${esc(e.message || e)}<br><span class="mono" style="font-size:11px;white-space:pre-wrap">${esc(where)}</span><br><span style="font-size:12px">RIFF Version ${APP_VERSION}</span></div>`;
      }
    })();
  }

  renderSections();
  buildRibbon();
  syncUI();
  const start = tracks.find((t) => t.id === song.lastTrackId) || tracks[tracks.length - 1];
  if (start && trackOn()) {
    selectTrack(start).then(() => {
      const p = passageId && song.passages.find((x) => x.id === passageId);
      if (p) loadPassage(p);
    });
  }

  cleanup = () => {
    alive = false;
    cancelAnimationFrame(raf);
    stats.flush();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisible);
    wideMQ.removeEventListener('change', onWide);
    if (wake) { wake.release().catch(() => {}); wake = null; }
    engine.pause();
    try {
      if (pdfHandle) pdfHandle.destroy();
      if (follow) follow.destroy();
      if (pdfDoc) {
        if (typeof pdfDoc.destroy === 'function') pdfDoc.destroy();
        else if (pdfDoc.loadingTask) pdfDoc.loadingTask.destroy();
      }
    } catch (err) { console.warn(err); }
  };
}

// ---------- Start ----------
window.addEventListener('pagehide', () => stats.flush());
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
route();
