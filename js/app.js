// RIFF – persönliches Gitarren-Übungsstudio (Design „Raster“, iPad und iPhone)
import * as db from './db.js';
import { Engine } from './audio.js';
import { renderPdf, clampZoom, loadDoc } from './pdfview.js';
import { analyzeTabs, createFollowView, MAP_VERSION } from './tabview.js';
import { bpmFromName, totalBars, position, formatTime, barToTime } from './grid.js';
import * as stats from './stats.js';

export const APP_VERSION = '7';
const app = document.getElementById('app');
const dialog = document.getElementById('songDialog');
const engine = new Engine();
let cleanup = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const sortTracks = (tracks) => [...(tracks || [])].sort((a, b) => a.bpm - b.bpm);
const barsOf = (song) => (song.tabMap && song.tabMap.systems && song.tabMap.systems.length
  ? song.tabMap.systems[song.tabMap.systems.length - 1].to : null);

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

const ICON_PLAY = '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
const ICON_PAUSE = '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';

// ---------- Router ----------
async function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  if (dialog.open) dialog.close();
  const hash = location.hash || '#/heute';
  const [path, query] = hash.slice(1).split('?');
  const params = new URLSearchParams(query || '');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'song' && parts[1]) {
    await showStudio(decodeURIComponent(parts[1]), parts[2] === 'songbook' ? 'songbook' : 'ueben', params.get('p'));
    return;
  }
  const page = ['heute', 'bibliothek', 'songbook', 'fortschritt', 'tagebuch'].includes(parts[0]) ? parts[0] : 'heute';
  await showShell(page);
}
window.addEventListener('hashchange', route);

// ---------- Grundgerüst ----------
const NAV = [
  ['heute', 'Heute'], ['bibliothek', 'Bibliothek'], ['songbook', 'Songbook'], ['fortschritt', 'Fortschritt'], ['tagebuch', 'Tagebuch']
];

async function showShell(page) {
  document.body.style.background = 'var(--paper)';
  const songs = await db.getAll('songs');
  const last = songs.filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0];
  const lastPassage = last && (last.passages || []).slice().sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))[0];
  app.innerHTML = `
    <div class="shell">
      <nav class="sidebar" aria-label="Hauptnavigation">
        <div class="brand">RIFF</div>
        <div class="nav">${NAV.map(([k, n], i) => `<a href="#/${k}" ${k === page ? 'aria-current="page"' : ''}><span class="mono">${pad2(i + 1)}</span>${n}</a>`).join('')}</div>
        ${last ? `<a class="resume" href="#/song/${encodeURIComponent(last.id)}${lastPassage ? '?p=' + encodeURIComponent(lastPassage.id) : ''}">
          <span class="label">Weiter üben</span><strong>${esc(last.title)}</strong>
          <span class="mono">${lastPassage ? `${esc(lastPassage.name)} · T. ${lastPassage.from}–${lastPassage.to}` : ago(last.lastOpenedAt)}</span></a>` : ''}
        <div class="version">Version ${APP_VERSION}</div>
      </nav>
      <main class="main" id="main"></main>
      <nav class="tabbar" aria-label="Hauptnavigation">${NAV.map(([k, n]) => `<a href="#/${k}" ${k === page ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
    </div>`;
  const main = app.querySelector('#main');
  if (page === 'heute') renderToday(main, songs);
  else if (page === 'bibliothek') renderLibrary(main, songs);
  else if (page === 'songbook') renderSongbookList(main, songs);
  else if (page === 'fortschritt') renderProgress(main, songs);
  else renderJournal(main, songs);
}

// ---------- Heute ----------
function planFor(songs, minutes) {
  const share = { 15: [2, 3, 7, 3], 30: [5, 5, 15, 5], 60: [10, 10, 30, 10] }[minutes];
  const all = songs.flatMap((s) => (s.passages || []).map((p) => ({ song: s, p })));
  const recent = songs.filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0] || songs[0];
  const build = all.filter((x) => x.p.lastAt).sort((a, b) => b.p.lastAt - a.p.lastAt)[0] || all[0];
  const review = all.filter((x) => x !== build).sort((a, b) => (a.p.lastAt || 0) - (b.p.lastAt || 0))[0];
  const blocks = [];
  blocks.push({ kind: 'Aufwärmen', title: 'Einspielen mit Metronom', sub: 'Lockere Finger, saubere Bendings', min: share[0] });
  if (review) blocks.push({ kind: 'Wiederholung', title: `${review.song.title} · ${review.p.name}`, sub: `T. ${review.p.from}–${review.p.to} · zuletzt ${ago(review.p.lastAt)}`, min: share[1], href: `#/song/${encodeURIComponent(review.song.id)}?p=${encodeURIComponent(review.p.id)}`, action: 'Üben' });
  if (build) blocks.push({ kind: 'Baustelle', title: `${build.song.title} · ${build.p.name}`, sub: `T. ${build.p.from}–${build.p.to} · im Loop`, min: share[2], href: `#/song/${encodeURIComponent(build.song.id)}?p=${encodeURIComponent(build.p.id)}`, action: 'Üben' });
  if (recent) blocks.push({ kind: 'Durchlauf', title: `${recent.title} · ganzer Song`, sub: 'Songbook mit Backing-Track', min: share[3], href: `#/song/${encodeURIComponent(recent.id)}/songbook`, action: 'Songbook' });
  // Restzeit auf die Baustelle (oder den letzten Block) legen, wenn Blöcke fehlen
  const used = blocks.reduce((n, b) => n + b.min, 0);
  const target = blocks.find((b) => b.kind === 'Baustelle') || blocks[blocks.length - 1];
  if (target) target.min += minutes - used;
  return blocks;
}

function renderToday(main, songs) {
  let minutes = Number(localStorage.getItem('riff.minutes')) || 30;
  const days = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const months = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const now = new Date();

  function draw() {
    const blocks = planFor(songs, minutes);
    const wk = stats.week();
    const max = Math.max(30, ...wk.map((d) => d.minutes));
    const total = wk.reduce((n, d) => n + d.minutes, 0);
    const daysPlayed = wk.filter((d) => d.minutes > 0).length;
    const first = blocks.find((b) => b.href);
    const recentSongs = songs.slice().sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0)).slice(0, 4);
    main.innerHTML = `
      <div class="page-head today-head">
        <div><div class="eyebrow">${days[now.getDay()]}, ${now.getDate()}. ${months[now.getMonth()]}</div><h1>Heute</h1></div>
        <span class="grow"></span>
        <div class="seg" role="group" aria-label="Übungszeit">${[15, 30, 60].map((m) => `<button data-min="${m}" aria-pressed="${m === minutes}">${m} Min</button>`).join('')}</div>
      </div>
      <div class="today">
        <section>
          <div class="section-title"><span class="label">Übungsplan</span><span class="mono">${minutes} Min · ${blocks.length} Blöcke</span></div>
          <div class="plan-bar">${blocks.map((b, i) => `<span class="${i === 0 ? 'light' : ''}" style="flex:${b.min}"></span>`).join('')}</div>
          ${songs.length ? blocks.map((b, i) => `
            <div class="block">
              <span class="nr">${pad2(i + 1)}</span>
              <div><div class="kind">${b.kind.toUpperCase()}</div><div class="title">${esc(b.title)}</div><div class="sub">${esc(b.sub)}</div></div>
              <span class="min">${b.min}′</span>
              <span class="act">${b.href ? `<a class="btn" href="${b.href}">${b.action}</a>` : ''}</span>
            </div>`).join('') : '<p class="empty">Noch keine Songs. Leg in der <a href="#/bibliothek" style="text-decoration:underline">Bibliothek</a> deinen ersten Song an.</p>'}
          ${first ? `<a class="start-bar" href="${first.href}"><span>Session starten</span><span class="mono">${minutes} Min →</span></a>` : ''}
          ${songs.length && !songs.some((s) => (s.passages || []).length) ? '<p class="hint" style="margin-top:14px">Tipp: Lege im Song-Studio Passagen an (Loop wählen → „Aktuellen Loop speichern“). Dann plant RIFF Baustelle und Wiederholung für dich.</p>' : ''}
        </section>
        <aside>
          <div class="section-title"><span class="label">Diese Woche</span><span class="mono">${stats.formatMinutes(total)} · ${daysPlayed}×</span></div>
          <div class="week">${wk.map((d) => `<div class="col"><div class="bar ${d.today && !d.minutes ? 'is-today' : ''}" style="height:${d.minutes ? Math.max(6, (d.minutes / max) * 100) : (d.today ? 24 : 2)}%"></div><span class="d ${d.today ? 'is-today' : ''}">${d.label}</span><span class="m">${d.minutes ? d.minutes + '′' : '–'}</span></div>`).join('')}</div>
          <p class="hint">Gezählt wird, solange ein Backing-Track läuft.</p>
          <div class="section-title"><span class="label">Deine Songs</span><a class="mono" href="#/bibliothek" style="text-decoration:underline">Alle</a></div>
          <div class="side-list">${recentSongs.map((s) => `<a href="#/song/${encodeURIComponent(s.id)}"><strong>${esc(s.title)}</strong><span class="mono">${ago(s.lastOpenedAt)}</span></a>`).join('') || '<p class="hint">–</p>'}</div>
        </aside>
      </div>`;
    main.querySelectorAll('[data-min]').forEach((b) => {
      b.onclick = () => { minutes = Number(b.dataset.min); localStorage.setItem('riff.minutes', String(minutes)); draw(); };
    });
  }
  draw();
}

// ---------- Bibliothek ----------
function renderLibrary(main, songs) {
  songs.sort((a, b) => (b.lastOpenedAt || b.updatedAt || 0) - (a.lastOpenedAt || a.updatedAt || 0));
  const passages = songs.reduce((n, s) => n + (s.passages || []).length, 0);
  main.innerHTML = `
    <div class="page-head">
      <div><div class="eyebrow">${songs.length === 1 ? '1 Song' : songs.length + ' Songs'} · ${passages} Passagen</div><h1>Bibliothek</h1></div>
      <span class="grow"></span>
      <button class="btn primary wide" data-add>+ Song hinzufügen</button>
      <button class="icon-add" data-add aria-label="Song hinzufügen">+</button>
    </div>
    ${songs.length ? `
      <div class="cards">${songs.map((s, i) => `
        <a class="card" href="#/song/${encodeURIComponent(s.id)}">
          <div class="top"><span>${pad2(i + 1)}</span><span>${s.beatsPerBar || 4}/4${barsOf(s) ? ` · ${barsOf(s)} Takte` : ''}</span></div>
          <h2>${esc(s.title)}</h2><div class="artist">${esc(s.artist || '–')}</div>
          <div class="label" style="margin-top:12px;font-size:10px">Tempo-Versionen</div>
          <div class="chips">${sortTracks(s.tracks).map((t) => `<span class="chip">${t.bpm}</span>`).join('') || '<span class="hint">keine</span>'}</div>
          <div class="foot">${(s.passages || []).length} Passagen · ${s.pdfId ? 'Tab-PDF' : 'kein PDF'} · ${ago(s.lastOpenedAt)}</div>
        </a>`).join('')}
        <button class="card add" data-add><span class="plus">+</span>Song hinzufügen<span class="hint">Tab-PDF und Backing-Tracks</span></button>
      </div>
      <div class="phone-list">${songs.map((s) => `
        <a class="list-row" href="#/song/${encodeURIComponent(s.id)}">
          <div class="row1"><strong>${esc(s.title)}</strong><span class="mono" style="font-size:12px;color:var(--muted)">${(s.passages || []).length} P.</span></div>
          <div class="artist">${esc(s.artist || '–')}${barsOf(s) ? ` · ${barsOf(s)} Takte` : ''}</div>
          <div class="chips">${sortTracks(s.tracks).map((t) => `<span class="chip">${t.bpm}</span>`).join('')}</div>
        </a>`).join('')}</div>` : `
      <p class="empty">Noch keine Songs. Tippe auf „Song hinzufügen“ und wähle dein Tab-PDF und die Backing-Tracks. Das Tempo erkennt RIFF am Dateinamen, z.&nbsp;B. <span class="mono">Intro_70bpm.mp3</span>.</p>`}`;
  main.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => openSongDialog(null); });
}

// ---------- Songbook-Liste ----------
function renderSongbookList(main, songs) {
  songs.sort((a, b) => a.title.localeCompare(b.title, 'de'));
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Ganze Songs spielen, Backing-Track optional</div><h1>Songbook</h1></div></div>
    <div style="margin-top:6px">${songs.map((s) => {
      const secs = (s.tabMap && s.tabMap.sections) || [];
      return `<a class="list-row" href="#/song/${encodeURIComponent(s.id)}/songbook">
        <div class="row1"><strong>${esc(s.title)}</strong><span class="mono" style="font-size:12px;color:var(--muted)">${barsOf(s) ? barsOf(s) + ' Takte' : ''}</span></div>
        <div class="artist">${esc(s.artist || '–')}${secs.length ? ' · ' + secs.map((x) => esc(x.name)).join(' · ') : ''}</div>
      </a>`;
    }).join('') || '<p class="empty">Noch keine Songs in der Bibliothek.</p>'}</div>`;
}

// ---------- Fortschritt / Tagebuch (Vorstufe) ----------
function renderProgress(main, songs) {
  const wk = stats.week();
  const total = wk.reduce((n, d) => n + d.minutes, 0);
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Sicheres Tempo je Passage · Damals und heute</div><h1>Fortschritt</h1></div></div>
    <p class="empty" style="margin-top:24px">Tempo-Kurven, „Damals und heute“ und fällige Wiederholungen kommen mit dem Fokus-Modus: Dort bewertest du jeden Durchgang (sauber, fast, wackelig), und daraus errechnet RIFF dein sicheres Tempo.</p>
    <div class="section-title"><span class="label">Bisher erfasst</span><span class="mono">diese Woche ${stats.formatMinutes(total)}</span></div>
    <div class="side-list">${songs.map((s) => `<a href="#/song/${encodeURIComponent(s.id)}"><strong>${esc(s.title)}</strong><span class="mono">${(s.passages || []).length} Passagen · ${ago(s.lastOpenedAt)}</span></a>`).join('') || '<p class="hint">Noch keine Songs.</p>'}</div>`;
}

function renderJournal(main) {
  const wk = stats.week().filter((d) => d.minutes > 0).reverse();
  main.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Aufnahmen und Meilensteine</div><h1>Tagebuch</h1></div></div>
    <p class="empty" style="margin-top:24px">Aufnahmen über den Backing-Track und Meilensteine kommen in einer der nächsten Ausbaustufen. Bis dahin siehst du hier deine Übungstage.</p>
    <div class="section-title"><span class="label">Übungstage diese Woche</span></div>
    <div class="side-list">${wk.map((d) => `<a><strong>${d.label}</strong><span class="mono">${stats.formatMinutes(d.minutes)}</span></a>`).join('') || '<p class="hint">Diese Woche noch nicht geübt.</p>'}</div>`;
}

// ---------- Song hinzufügen / bearbeiten ----------
function openSongDialog(song) {
  const isNew = !song;
  const st = {
    title: song?.title || '', artist: song?.artist || '', beatsPerBar: song?.beatsPerBar || 4,
    tracks: (song?.tracks || []).map((t) => ({ ...t })), newTracks: [], removed: [], pdfFile: null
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
          <button type="submit" class="btn primary right" id="save">${isNew ? 'Hinzufügen' : 'Sichern'}</button>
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

// ---------- Song-Studio (Üben) und Songbook ----------
async function showStudio(id, mode, passageId) {
  const song = await db.get('songs', id);
  if (!song) { location.hash = '#/bibliothek'; return; }
  document.body.style.background = 'var(--stage)';
  song.passages = song.passages || [];
  song.view = { zoom: 1, side: true, max: false, backing: false, ...(song.view || {}) };
  song.lastOpenedAt = Date.now();
  const bpb = song.beatsPerBar || 4;
  const tracks = sortTracks(song.tracks);
  const isBook = mode === 'songbook';
  const trackOn = () => !isBook || song.view.backing;

  engine.pause();
  engine.track = null;
  engine.buffer = null;
  engine.loop = null;
  engine.pausedPos = 0;
  engine.beatsPerBar = bpb;

  let loopFrom = 1;
  let loopTo = Math.min(4, barsOf(song) || 4);
  let sheetOpen = false;
  let pdfDoc = null;
  let tabMap = null;
  let follow = null;
  let pdfHandle = null;
  let alive = true;
  let currentSection = -1;

  const tempoButtons = () => tracks.map((t) => `<button data-act="tempo" data-id="${t.id}" aria-pressed="false" title="${esc(t.name)}">${t.bpm}</button>`).join('');
  const toggleButtons = () => `
    <button class="dbtn" data-act="countin" aria-pressed="false">Einzähler</button>
    <button class="dbtn" data-act="metro" aria-pressed="false">Metronom</button>
    ${isBook ? '' : '<button class="dbtn blue" data-act="loop" aria-pressed="false">Loop</button>'}`;
  const vol = () => `<label class="vol">Lautst. <input type="range" min="0" max="1.2" step="0.05" data-act="vol" value="${engine.trackGain ? engine.trackGain.gain.value : 1}" aria-label="Lautstärke"></label>`;
  const modeSeg = `<div class="dseg" role="group" aria-label="Modus">
      <button data-act="mode" data-v="ueben" aria-pressed="${!isBook}">Üben</button>
      <button data-act="mode" data-v="songbook" aria-pressed="${isBook}">Songbook</button></div>`;
  const backingSwitch = `<button class="switch" role="switch" data-act="backing" aria-checked="${!!song.view.backing}">Backing-Track<i></i></button>`;

  app.innerHTML = `
    <div class="studio dark ${isBook ? 'songbook' : ''}">
      <header class="st-head">
        <a class="back" href="${isBook ? '#/songbook' : '#/bibliothek'}"><b>‹</b><span>${isBook ? 'Songbook' : 'Bibliothek'}</span></a>
        <div class="st-title"><div class="t">${esc(song.title)}</div><div class="m" id="meta"></div></div>
        <span class="grow"></span>
        ${modeSeg}
        <span class="grow"></span>
        ${isBook ? `<span class="wide-only">${backingSwitch}</span>` : `
          <div class="zoom wide-only"><button data-act="zoom-" aria-label="Verkleinern">−</button><span id="zoomLabel">100 %</span><button data-act="zoom+" aria-label="Vergrößern">+</button></div>
          <button class="dbtn wide-only panel-btn" data-act="panel" aria-pressed="true">Seitenleiste</button>`}
        <button class="dbtn" data-act="max" aria-label="Maximieren"><span class="ico"></span><span class="wide-only">Maximieren</span></button>
      </header>
      <div class="st-phone-bar">
        ${modeSeg}
        ${isBook ? `<div class="chiprow" id="chips"></div><div class="pb-row">${backingSwitch}</div>` : '<div style="height:10px"></div>'}
      </div>
      <div class="st-body">
        ${isBook ? '<nav class="sections" aria-label="Songablauf"><span class="label">Songablauf</span><div id="secList"></div></nav>' : ''}
        <section class="tab dark" id="tab" aria-label="Tab">${song.pdfId ? '<div class="tab-empty">PDF wird geladen …</div>' : '<div class="tab-empty">Kein Tab-PDF.<br>Über „Song bearbeiten“ hinzufügen.</div>'}</section>
        ${isBook ? '' : `
        <aside class="side" id="side" aria-label="Loop, Passagen und Taktraster">
          <div class="sheet-head"><strong>Loop &amp; Passagen</strong><button class="dbtn" data-act="sheet-close">Fertig</button></div>
          <div class="sheet-transport">
            <div class="tempo">${tempoButtons()}</div>
            <div class="toggles">${toggleButtons()}</div>
            ${vol()}
          </div>
          <div>
            <div class="side-row"><span class="label">Loop</span><button class="dbtn blue" data-act="loop" aria-pressed="false" id="loopBtn">Loop aus</button></div>
            <div class="loop-steps">
              <div class="stepper" id="stepFrom"><button data-act="lf-" aria-label="Loop-Anfang früher">−</button><span id="lf">01</span><button data-act="lf+" aria-label="Loop-Anfang später">+</button></div>
              <span class="bis">bis</span>
              <div class="stepper" id="stepTo"><button data-act="lt-" aria-label="Loop-Ende früher">−</button><span id="lt">04</span><button data-act="lt+" aria-label="Loop-Ende später">+</button></div>
            </div>
          </div>
          <div>
            <div class="label" style="margin-bottom:6px">Passagen</div>
            <div id="passages"></div>
            <button class="dashed" data-act="save-passage">+ Aktuellen Loop speichern</button>
          </div>
          <div>
            <div class="label" style="margin-bottom:12px">Taktraster</div>
            <button class="big-outline" data-act="mark-one">Jetzt = Takt 1</button>
            <div class="fine"><button class="dbtn" data-act="off-">−0,02 s</button><button class="dbtn" data-act="off+">+0,02 s</button></div>
            <div class="grid-info" id="gridInfo">Noch kein Track geladen.</div>
          </div>
          <button class="dbtn" data-act="edit" style="align-self:flex-start">Song bearbeiten</button>
        </aside>`}
      </div>
      ${isBook ? '' : '<button class="sheet-handle" data-act="sheet" id="sheetHandle"></button>'}
      <footer class="transport" id="transport" ${trackOn() ? '' : 'hidden'}>
        <div class="cells-row"><span>T. 1</span><div class="cells" id="cells"></div><span id="cellsEnd"></span></div>
        <div class="tr-row">
          <button class="play" data-act="play" aria-label="Abspielen">${ICON_PLAY}</button>
          <div class="posbox"><div class="pos" id="pos">T.01</div><div class="time" id="time">0:00 / 0:00</div></div>
          <span class="max-bpm" id="maxBpm"></span>
          <div class="tempo">${tempoButtons() || '<span class="loading">keine Tracks</span>'}<span class="unit">BPM</span></div>
          <span class="loading" id="loading"></span>
          <div class="vline"></div>
          <div class="toggles">${toggleButtons()}</div>
          ${isBook ? '' : '<button class="dbtn blue loop-chip" data-act="loop" aria-pressed="false" id="loopChip">Loop</button><button class="dbtn sheet-open" data-act="sheet">Passagen ⌃</button>'}
          <span class="grow"></span>
          ${vol()}
          ${isBook ? '' : '<button class="bpm-chip" data-act="sheet" id="bpmChip">–<small>BPM ⌃</small></button>'}
          <button class="dbtn min-btn" data-act="max"><span class="ico"></span>Verkleinern</button>
        </div>
      </footer>
    </div>`;

  const root = app.querySelector('.studio');
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => root.querySelectorAll(sel);
  const save = () => { song.updatedAt = Date.now(); return db.put('songs', song); };
  save();

  function totalBarCount() {
    const fromMap = tabMap && tabMap.systems.length ? tabMap.systems[tabMap.systems.length - 1].to : 0;
    const fromTrack = engine.track && engine.buffer ? totalBars(engine.duration, engine.track, bpb) : 0;
    return fromMap || fromTrack || 0;
  }

  function updateMeta() {
    const bars = totalBarCount();
    const top = tracks.length ? Math.max(...tracks.map((t) => t.bpm)) : null;
    $('#meta').textContent = [song.artist, `${bpb}/4`, bars ? `${bars} Takte` : null, top ? `bis ${top} BPM` : null].filter(Boolean).join(' · ');
  }

  // Taktleiste unten
  let lastCellBar = -1;
  let cellsDirty = true;
  function buildCells() {
    const n = totalBarCount();
    $('#cells').innerHTML = Array.from({ length: n }, (_, i) => `<i data-bar="${i + 1}" title="Takt ${i + 1}"></i>`).join('');
    $('#cellsEnd').textContent = n || '';
    cellsDirty = true;
  }
  function paintCells(bar) {
    if (bar === lastCellBar && !cellsDirty) return;
    lastCellBar = bar;
    cellsDirty = false;
    const cells = $('#cells').children;
    for (let i = 0; i < cells.length; i++) {
      const b = i + 1;
      cells[i].className = b === bar ? 'now' : engine.loop && b >= engine.loop.from && b <= engine.loop.to ? 'loop' : b < bar ? 'done' : '';
    }
  }

  function renderPassages() {
    if (isBook) return;
    const box = $('#passages');
    if (!song.passages.length) { box.innerHTML = '<p class="hint">Noch keine Passagen. Loop-Bereich wählen und speichern.</p>'; return; }
    box.innerHTML = song.passages.map((p) => {
      const on = engine.loop && engine.loop.from === p.from && engine.loop.to === p.to;
      return `<div class="passage ${on ? 'on' : ''}">
        <button class="load" data-act="passage" data-id="${p.id}"><div class="n">${esc(p.name)}</div><div class="r">T. ${p.from}–${p.to}${p.lastAt ? ' · ' + ago(p.lastAt) : ''}</div></button>
        <button class="del" data-act="del-passage" data-id="${p.id}" aria-label="Passage ${esc(p.name)} löschen">×</button>
      </div>`;
    }).join('');
  }

  function renderSections() {
    if (!isBook) return;
    const secs = (tabMap && tabMap.sections) || [];
    $('#secList').innerHTML = secs.map((s, i) => `<button data-act="section" data-i="${i}"><span class="mono">${pad2(i + 1)}</span>${esc(s.name)}<span class="r">T. ${s.from}–${s.to}</span></button>`).join('')
      || `<p class="hint" style="padding:0 20px;color:var(--stage-muted)">${tabMap ? 'Keine Songteile im PDF gefunden.' : '…'}</p>`;
    $('#chips').innerHTML = secs.map((s, i) => `<button data-act="section" data-i="${i}">${esc(s.name)}</button>`).join('');
  }

  // Alle Bedienelemente auf den aktuellen Stand bringen (manche gibt es doppelt: Leiste und Sheet)
  function syncUI() {
    $$('[data-act=tempo]').forEach((b) => b.setAttribute('aria-pressed', String(!!engine.track && b.dataset.id === engine.track.id)));
    $$('[data-act=countin]').forEach((b) => b.setAttribute('aria-pressed', String(engine.countIn)));
    $$('[data-act=metro]').forEach((b) => b.setAttribute('aria-pressed', String(engine.metronome)));
    $$('[data-act=loop]').forEach((b) => b.setAttribute('aria-pressed', String(!!engine.loop)));
    $$('[data-act=backing]').forEach((b) => b.setAttribute('aria-checked', String(!!song.view.backing)));
    if (!isBook) {
      $('#loopBtn').textContent = engine.loop ? 'Loop an' : 'Loop aus';
      $('#lf').textContent = pad2(loopFrom);
      $('#lt').textContent = pad2(loopTo);
      $('#stepFrom').classList.toggle('on', !!engine.loop);
      $('#stepTo').classList.toggle('on', !!engine.loop);
      $('#loopChip').textContent = `Loop ${pad2(loopFrom)}–${pad2(loopTo)}`;
      $('#sheetHandle').textContent = `Loop T. ${pad2(loopFrom)}–${pad2(loopTo)}${engine.loop ? '' : ' (aus)'} · Passagen · Taktraster`;
      $('#bpmChip').innerHTML = `${engine.track ? engine.track.bpm : '–'}<small>BPM ⌃</small>`;
      $('#zoomLabel').textContent = Math.round(song.view.zoom * 100) + ' %';
      $$('[data-act=panel]').forEach((b) => b.setAttribute('aria-pressed', String(song.view.side)));
      $('#side').classList.toggle('open', sheetOpen);
      const compact = window.matchMedia('(max-width: 760px), (max-height: 520px) and (min-width: 600px)').matches;
      $('#side').hidden = !compact && !song.view.side;
      if (engine.track) {
        const t = engine.track;
        $('#gridInfo').innerHTML = `Takt 1 bei ${(t.offset || 0).toFixed(2).replace('.', ',')} s<br>${bpb}/4 · ${t.bpm} BPM · ${esc(t.name)}`;
      }
    }
    $('#maxBpm').textContent = engine.track ? `${engine.track.bpm} BPM` : '';
    root.classList.toggle('max', !!song.view.max);
    $('#transport').hidden = !trackOn();
    cellsDirty = true;
    renderPassages();
  }

  // Track (Tempo-Version) laden
  async function selectTrack(track) {
    $('#loading').textContent = 'lädt …';
    try {
      const file = await db.get('files', track.fileId);
      const buf = await engine.decode(track.fileId, file.data);
      if (!alive) return;
      engine.setTrack(track, buf);
      song.lastTrackId = track.id;
      save();
      $('#loading').textContent = '';
      updateMeta();
      if (!$('#cells').children.length) buildCells();
      syncUI();
    } catch (e) {
      console.error(e);
      $('#loading').textContent = 'Datei nicht lesbar';
    }
  }

  function applyLoop(on) {
    if (!engine.track) { toast('Erst einen Backing-Track hinzufügen.'); return; }
    if (loopTo < loopFrom) loopTo = loopFrom;
    if (on) {
      engine.setLoop({ from: loopFrom, to: loopTo });
      if (!engine.playing) engine.pausedPos = barToTime(loopFrom, engine.track, bpb);
    } else engine.setLoop(null);
    if (follow) follow.setLoop(engine.loop);
    syncUI();
  }

  function loadPassage(p) {
    loopFrom = p.from;
    loopTo = p.to;
    p.lastAt = Date.now();
    save();
    applyLoop(true);
    if (follow) follow.showBar(p.from);
  }

  // Tab: Mitlauf-Ansicht oder Seitenansicht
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

  function highlightSection(i) {
    $$('[data-act=section]').forEach((b) => b.classList.toggle('now', Number(b.dataset.i) === i));
  }

  // Ein Klick-Handler für alles
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.tagName === 'INPUT') return;
    const act = b.dataset.act;
    const passage = () => song.passages.find((x) => x.id === b.dataset.id);
    switch (act) {
      case 'play': if (engine.track) engine.toggle(); else toast('Keine Backing-Tracks – über „Song bearbeiten“ hinzufügen.'); break;
      case 'tempo': { const t = song.tracks.find((x) => x.id === b.dataset.id); if (t && t !== engine.track) selectTrack(t); break; }
      case 'countin': engine.countIn = !engine.countIn; syncUI(); break;
      case 'metro': engine.metronome = !engine.metronome; syncUI(); break;
      case 'loop': applyLoop(!engine.loop); break;
      case 'lf-': loopFrom = Math.max(1, loopFrom - 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'lf+': loopFrom = Math.min(loopTo, loopFrom + 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'lt-': loopTo = Math.max(loopFrom, loopTo - 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'lt+': loopTo = Math.min(totalBarCount() || 999, loopTo + 1); if (engine.loop) applyLoop(true); else syncUI(); break;
      case 'passage': { const p = passage(); if (p) loadPassage(p); break; }
      case 'del-passage': {
        const p = passage();
        if (p && confirm(`Passage „${p.name}“ löschen?`)) { song.passages = song.passages.filter((x) => x !== p); save(); renderPassages(); }
        break;
      }
      case 'save-passage': {
        const name = prompt('Name der Passage', `Takt ${loopFrom}–${loopTo}`);
        if (!name) break;
        song.passages.push({ id: db.uid(), name: name.trim(), from: loopFrom, to: loopTo, lastAt: Date.now() });
        song.passages.sort((x, y) => x.from - y.from);
        save();
        renderPassages();
        toast('Passage gespeichert');
        break;
      }
      case 'mark-one':
        if (!engine.playing || engine.inCountIn()) { toast('Erst abspielen, dann genau auf der Eins von Takt 1 tippen.'); break; }
        engine.markBarOne(); save(); syncUI(); toast('Taktraster gesetzt'); break;
      case 'off-': case 'off+':
        if (!engine.track) break;
        engine.track.offset = Math.max(0, Math.round(((engine.track.offset || 0) + (act === 'off+' ? 0.02 : -0.02)) * 100) / 100);
        save(); syncUI(); break;
      case 'zoom-': setZoom(song.view.zoom - 0.25); break;
      case 'zoom+': setZoom(song.view.zoom + 0.25); break;
      case 'panel': song.view.side = !song.view.side; save(); syncUI(); break;
      case 'max': song.view.max = !song.view.max; save(); syncUI(); break;
      case 'sheet': sheetOpen = !sheetOpen; syncUI(); break;
      case 'sheet-close': sheetOpen = false; syncUI(); break;
      case 'mode': if (b.dataset.v !== mode) location.hash = `#/song/${encodeURIComponent(song.id)}${b.dataset.v === 'songbook' ? '/songbook' : ''}`; break;
      case 'backing':
        song.view.backing = !song.view.backing;
        if (!song.view.backing) engine.pause();
        save();
        syncUI();
        if (song.view.backing && !engine.track && tracks.length) selectTrack(tracks.find((t) => t.id === song.lastTrackId) || tracks[tracks.length - 1]);
        break;
      case 'section': { const i = Number(b.dataset.i); if (follow) follow.showSection(i); currentSection = i; highlightSection(i); break; }
      case 'edit': engine.pause(); openSongDialog(song); break;
      default: break;
    }
  });
  $('#cells').addEventListener('click', (e) => {
    const c = e.target.closest('[data-bar]');
    if (c && engine.track) engine.seekBar(Number(c.dataset.bar));
  });
  root.addEventListener('input', (e) => {
    if (e.target.dataset.act === 'vol') {
      engine.setVolume(Number(e.target.value));
      $$('[data-act=vol]').forEach((x) => { if (x !== e.target) x.value = e.target.value; });
    }
  });

  // Pedal / Tastatur
  function onKey(e) {
    if (dialog.open || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'f' || e.key === 'F') { song.view.max = !song.view.max; save(); syncUI(); return; }
    if (e.key === 'Escape') { if (sheetOpen) { sheetOpen = false; syncUI(); } else if (song.view.max) { song.view.max = false; save(); syncUI(); } return; }
    if (!trackOn() || !engine.track) return;
    if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); engine.toggle(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      const target = engine.loop ? engine.loop.from : Math.max(1, Math.floor(engine.currentBar()));
      engine.restartFrom(barToTime(target, engine.track, bpb), { countIn: engine.countIn });
    }
  }
  document.addEventListener('keydown', onKey);
  const onResize = () => syncUI();
  window.addEventListener('resize', onResize);

  // Anzeige pro Bild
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
        pb.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
        pb.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
      }
    });
    if (!engine.track) return;
    const pos = engine.position();
    const p = position(pos, engine.track, bpb);
    const total = totalBarCount();
    const compact = window.matchMedia('(max-width: 760px), (max-height: 520px) and (min-width: 600px)').matches || root.classList.contains('max');
    const bar = Math.max(1, p.bar);
    $('#pos').innerHTML = engine.inCountIn() ? 'Einz.' : compact ? `T.${pad2(bar)}<small>/${total}</small>` : `T.${pad2(bar)}<small>.${Math.max(1, p.beat)}</small>`;
    $('#time').textContent = `${formatTime(pos)} / ${formatTime(engine.duration)}`;
    paintCells(p.bar);
    if (follow) follow.setPosition(engine.inCountIn() || !trackOn() ? null : engine.currentBar(), playing);
    if (isBook && tabMap && tabMap.sections && trackOn() && p.bar >= 1) {
      const i = tabMap.sections.findIndex((s) => p.bar >= s.from && p.bar <= s.to);
      if (i !== currentSection && i >= 0) { currentSection = i; highlightSection(i); }
    }
  }
  raf = requestAnimationFrame(tick);

  // PDF laden und Takte erkennen (Ergebnis wird pro Song gespeichert)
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
        updateMeta();
        buildCells();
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

  updateMeta();
  renderSections();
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
    window.removeEventListener('resize', onResize);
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
