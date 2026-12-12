// RIFF – Ausbaustufe 1: Bibliothek, Import, Song-Studio mit PDF und Player.
import * as db from './db.js';
import { Engine } from './audio.js';
import { renderPdf, clampZoom, loadDoc } from './pdfview.js';
import { analyzeTabs, createFollowView, MAP_VERSION } from './tabview.js';
import { bpmFromName, totalBars, position, formatTime, barToTime } from './grid.js';

const app = document.getElementById('app');
const dialog = document.getElementById('songDialog');
const engine = new Engine();
let view = null; // Aufräumfunktion der aktuellen Ansicht

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sortTracks = (tracks) => [...tracks].sort((a, b) => a.bpm - b.bpm);

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
}

const ICON_PLAY = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
const ICON_PAUSE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const ICON_MAX = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
const ICON_MIN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
const ICON_BACK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

// ---------- Router ----------
async function route() {
  if (view) { view(); view = null; }
  const m = location.hash.match(/^#\/song\/(.+)$/);
  if (m) await showStudio(decodeURIComponent(m[1]));
  else await showLibrary();
}
window.addEventListener('hashchange', route);

// ---------- Bibliothek ----------
async function showLibrary() {
  document.body.style.background = 'var(--paper)';
  const songs = (await db.getAll('songs')).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  app.innerHTML = `
    <div class="library">
      <header class="lib-head">
        <span class="brand">RIFF</span>
        <button class="btn primary" id="addSong">Song hinzufügen</button>
      </header>
      <h1>Bibliothek</h1>
      <div class="muted">${songs.length === 1 ? '1 Song' : songs.length + ' Songs'} · zuletzt geübt zuerst</div>
      ${songs.length ? `<div class="lib-grid">${songs.map(tile).join('')}</div>` : `
        <p class="empty">Noch keine Songs. Tippe auf „Song hinzufügen“ und wähle das Tab-PDF und deine Backing-Tracks aus. Das Tempo erkennt RIFF am Dateinamen, z.&nbsp;B. <span class="mono">Intro_70bpm.mp3</span>.</p>`}
    </div>`;
  app.querySelector('#addSong').onclick = () => openSongDialog(null);
}

function tile(s) {
  const bpms = sortTracks(s.tracks || []).map((t) => t.bpm).join(' · ');
  return `<a class="tile" href="#/song/${encodeURIComponent(s.id)}">
    <div class="tile-title">${esc(s.title)}</div>
    <div class="muted">${esc(s.artist || '–')}</div>
    <div class="tile-meta"><span class="mono">${bpms ? bpms + ' BPM' : 'keine Tracks'}</span><span class="muted">${s.pdfId ? 'Tab-PDF' : 'kein PDF'}</span></div>
  </a>`;
}

// ---------- Song anlegen / bearbeiten ----------
function openSongDialog(song) {
  const isNew = !song;
  const st = {
    title: song?.title || '', artist: song?.artist || '', beatsPerBar: song?.beatsPerBar || 4,
    tracks: (song?.tracks || []).map((t) => ({ ...t })),
    newTracks: [], removed: [], pdfFile: null
  };

  function render() {
    const rows = [
      ...st.tracks.map((t, i) => trackRow('old', i, t.name, t.bpm)),
      ...st.newTracks.map((t, i) => trackRow('new', i, t.name, t.bpm))
    ].join('');
    dialog.innerHTML = `
      <form class="dlg" method="dialog">
        <div class="dlg-head"><h2>${isNew ? 'Song hinzufügen' : 'Song bearbeiten'}</h2></div>
        <div class="dlg-body">
          <div class="row2">
            <label class="field">Titel<input type="text" name="title" value="${esc(st.title)}" required></label>
            <label class="field">Taktart<select name="bpb">${[3, 4, 6].map((n) => `<option value="${n}" ${n === st.beatsPerBar ? 'selected' : ''}>${n}/4</option>`).join('')}</select></label>
          </div>
          <label class="field">Künstler<input type="text" name="artist" value="${esc(st.artist)}"></label>
          <div class="field">Tab-PDF
            <div class="file-pick"><label class="btn">${song?.pdfId || st.pdfFile ? 'PDF ersetzen' : 'PDF wählen'}<input type="file" accept="application/pdf,.pdf" name="pdf" hidden></label>
            <span>${st.pdfFile ? esc(st.pdfFile.name) : song?.pdfId ? 'PDF vorhanden' : 'noch keins'}</span></div>
          </div>
          <div class="field">Backing-Tracks
            <div class="hint">Eine Datei je Tempo-Version, mit demselben Arrangement. Das Tempo wird aus dem Dateinamen gelesen, sonst bitte eintragen.</div>
            ${rows || '<div class="hint">Noch keine Tracks.</div>'}
            <div class="file-pick"><label class="btn">Tracks hinzufügen<input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.aif,.aiff" multiple name="tracks" hidden></label></div>
          </div>
        </div>
        <div class="dlg-foot">
          ${isNew ? '' : '<button type="button" class="btn danger" id="delSong" style="margin-right:auto">Song löschen</button>'}
          <button type="button" class="btn" id="cancel">Abbrechen</button>
          <button type="submit" class="btn primary" id="save">Speichern</button>
        </div>
      </form>`;
    bind();
  }

  function trackRow(kind, i, name, bpm) {
    return `<div class="track-row">
      <input type="text" aria-label="Name" data-kind="${kind}" data-i="${i}" data-f="name" value="${esc(name)}">
      <input type="number" aria-label="BPM" placeholder="BPM" inputmode="decimal" min="30" max="300" data-kind="${kind}" data-i="${i}" data-f="bpm" value="${bpm ?? ''}">
      <button type="button" class="icon-btn" aria-label="Track entfernen" data-remove="${kind}:${i}" style="border-color:#B9B9B2">×</button>
    </div>`;
  }

  function collect() {
    const f = dialog.querySelector('form').elements;
    st.title = f.namedItem('title').value.trim();
    st.artist = f.namedItem('artist').value.trim();
    st.beatsPerBar = Number(f.namedItem('bpb').value);
    dialog.querySelectorAll('[data-kind]').forEach((el) => {
      const list = el.dataset.kind === 'old' ? st.tracks : st.newTracks;
      const t = list[Number(el.dataset.i)];
      if (el.dataset.f === 'name') t.name = el.value.trim();
      else t.bpm = el.value === '' ? null : Number(el.value.replace(',', '.'));
    });
  }

  function bind() {
    const f = dialog.querySelector('form');
    const pdfInput = f.elements.namedItem('pdf');
    const trackInput = f.elements.namedItem('tracks');
    pdfInput.onchange = () => { collect(); st.pdfFile = pdfInput.files[0] || null; render(); };
    trackInput.onchange = () => {
      collect();
      for (const file of trackInput.files) st.newTracks.push({ file, name: file.name.replace(/\.[^.]+$/, ''), bpm: bpmFromName(file.name) });
      render();
    };
    dialog.querySelectorAll('[data-remove]').forEach((b) => {
      b.onclick = () => {
        collect();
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
      for (const t of song.tracks) await db.del('files', t.fileId);
      if (song.pdfId) await db.del('files', song.pdfId);
      await db.del('songs', song.id);
      dialog.close();
      location.hash = '#/';
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      collect();
      if (!st.title) { toast('Bitte einen Titel eingeben.'); return; }
      const all = [...st.tracks, ...st.newTracks];
      if (all.some((t) => !t.bpm || t.bpm < 30 || t.bpm > 300)) { toast('Bitte für jeden Track ein Tempo zwischen 30 und 300 BPM eintragen.'); return; }
      const saveBtn = dialog.querySelector('#save');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Speichert …';
      try {
        const now = Date.now();
        const out = song ? { ...song } : { id: db.uid(), createdAt: now, passages: [], lastTrackId: null };
        out.title = st.title;
        out.artist = st.artist;
        out.beatsPerBar = st.beatsPerBar;
        out.updatedAt = now;
        if (st.pdfFile) {
          const old = out.pdfId;
          out.pdfId = await db.saveFile(st.pdfFile);
          if (old) await db.del('files', old);
        }
        const added = [];
        for (const t of st.newTracks) added.push({ id: db.uid(), name: t.name || 'Track', bpm: t.bpm, offset: 0, fileId: await db.saveFile(t.file) });
        out.tracks = [...st.tracks, ...added];
        for (const t of st.removed) await db.del('files', t.fileId);
        await db.put('songs', out);
        db.requestPersistence();
        dialog.close();
        if (location.hash === `#/song/${encodeURIComponent(out.id)}`) route();
        else location.hash = `#/song/${encodeURIComponent(out.id)}`;
      } catch (err) {
        console.error(err);
        toast('Speichern fehlgeschlagen: ' + (err.message || err));
        saveBtn.disabled = false;
        saveBtn.textContent = 'Speichern';
      }
    };
  }

  render();
  dialog.showModal();
}

// ---------- Song-Studio ----------
async function showStudio(id) {
  const song = await db.get('songs', id);
  if (!song) { location.hash = '#/'; return; }
  document.body.style.background = 'var(--stage)';
  song.passages = song.passages || [];
  const bpb = song.beatsPerBar || 4;
  const tracks = sortTracks(song.tracks || []);

  engine.pause();
  engine.track = null;
  engine.buffer = null;
  engine.loop = null;
  engine.pausedPos = 0;
  engine.beatsPerBar = bpb;

  app.innerHTML = `
    <div class="studio">
      <header class="st-head">
        <a href="#/" class="icon-btn" aria-label="Zur Bibliothek">${ICON_BACK}</a>
        <div class="st-title"><h1>${esc(song.title)}</h1><div>${esc(song.artist || '')}${song.artist ? ' · ' : ''}${tracks.length === 1 ? '1 Tempo-Version' : tracks.length + ' Tempo-Versionen'} · ${bpb}/4</div></div>
        <div class="seg" role="group" aria-label="Zoom">
          <button id="zoomOut" aria-label="Tab verkleinern">−</button>
          <button id="zoomReset" aria-label="Zoom zurücksetzen">100 %</button>
          <button id="zoomIn" aria-label="Tab vergrößern">+</button>
        </div>
        <button class="toggle" id="modeBtn" aria-pressed="false" hidden>Mitlaufen</button>
        <button class="toggle" id="trimBtn" aria-pressed="false">Ränder weg</button>
        <button class="toggle" id="sideBtn" aria-pressed="true">Seitenleiste</button>
        <button class="btn" id="edit">Bearbeiten</button>
        <button class="icon-btn" id="maxBtn" aria-label="Tab maximieren" title="Tab maximieren">${ICON_MAX}</button>
      </header>
      <div class="st-body">
        <section class="pdf" id="pdf" aria-label="Tab">${song.pdfId ? '<div class="pdf-empty">PDF wird geladen …</div>' : '<div class="pdf-empty">Kein Tab-PDF.<br>Über „Bearbeiten“ hinzufügen.</div>'}</section>
        <aside class="side">
          <div class="card">
            <h2>LOOP</h2>
            <div class="bars-input">Takt <input type="number" id="from" min="1" value="1" inputmode="numeric"> bis <input type="number" id="to" min="1" value="4" inputmode="numeric"></div>
            <div class="btn-row"><button class="btn" id="loopBtn" aria-pressed="false">Loop an</button><button class="btn" id="savePassage">Als Passage</button></div>
          </div>
          <div class="card">
            <h2>PASSAGEN</h2>
            <div id="passages"></div>
          </div>
          <div class="card">
            <h2>TAKTRASTER</h2>
            <div class="bars-input">Takt 1 beginnt bei <input type="number" id="offset" step="0.01" min="0" inputmode="decimal"> s</div>
            <div class="btn-row"><button class="btn" id="markOne">Jetzt = Takt 1</button></div>
            <div class="grid-info" id="gridInfo"></div>
          </div>
        </aside>
      </div>
      <footer class="transport">
        <input type="range" class="seek" id="seek" min="1" max="1" step="1" value="1" aria-label="Takt wählen">
        <div class="tr-row">
          <button class="play" id="play" aria-label="Abspielen">${ICON_PLAY}</button>
          <div class="pos" id="pos">–</div>
          <div class="seg" role="group" aria-label="Tempo-Version" id="bpmSeg">
            ${tracks.map((t) => `<button data-track="${t.id}" aria-pressed="false" title="${esc(t.name)}">${t.bpm}</button>`).join('') || '<span class="loading" style="padding:0 12px">keine Tracks</span>'}
          </div>
          <span class="loading" id="loading"></span>
          <button class="icon-btn" id="minBtn" aria-label="Maximierung beenden" title="Maximierung beenden">${ICON_MIN}</button>
          <span class="spacer"></span>
          <button class="toggle" id="countIn" aria-pressed="${engine.countIn}">Einzähler</button>
          <button class="toggle" id="metro" aria-pressed="${engine.metronome}">Metronom</button>
          <input type="range" class="vol" id="vol" min="0" max="1.2" step="0.05" value="${engine.trackGain ? engine.trackGain.gain.value : 1}" aria-label="Lautstärke Track">
        </div>
      </footer>
    </div>`;

  const $ = (sel) => app.querySelector(sel);
  const save = () => { song.updatedAt = Date.now(); return db.put('songs', song); };
  let pdfHandle = null;
  let alive = true;
  let seeking = false;

  // Ansicht: Zoom, Ränder, Seitenleiste (pro Song gemerkt)
  song.view = { zoom: 1, trim: true, side: true, mode: 'follow', ...(song.view || {}) };
  let pdfDoc = null;
  let tabMap = null;
  let follow = null;
  const hasMap = () => !!(tabMap && tabMap.systems.length);
  function applyView() {
    $('#modeBtn').hidden = !hasMap();
    $('#modeBtn').setAttribute('aria-pressed', String(song.view.mode === 'follow'));
    $('#trimBtn').hidden = hasMap() && song.view.mode === 'follow';
    $('#zoomReset').textContent = Math.round(song.view.zoom * 100) + ' %';
    $('#trimBtn').setAttribute('aria-pressed', String(song.view.trim));
    $('#sideBtn').setAttribute('aria-pressed', String(song.view.side));
    app.querySelector('.side').hidden = !song.view.side;
  }
  function setZoom(z) {
    song.view.zoom = clampZoom(z);
    applyView();
    save();
    if (pdfHandle) pdfHandle.update({ zoom: song.view.zoom });
    if (follow) follow.update({ zoom: song.view.zoom });
  }
  applyView();
  $('#zoomIn').onclick = () => setZoom(song.view.zoom + 0.25);
  $('#zoomOut').onclick = () => setZoom(song.view.zoom - 0.25);
  $('#zoomReset').onclick = () => setZoom(1);
  $('#trimBtn').onclick = () => {
    song.view.trim = !song.view.trim;
    applyView();
    save();
    if (pdfHandle) pdfHandle.update({ trim: song.view.trim });
  };
  $('#sideBtn').onclick = () => { song.view.side = !song.view.side; applyView(); save(); };

  // Maximieren: nur Tab und schmale Spielleiste
  function setMax(on) {
    song.view.max = on;
    app.querySelector('.studio').classList.toggle('max', on);
    save();
    try {
      const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      const el = document.documentElement;
      if (!standalone) {
        if (on && !document.fullscreenElement && !document.webkitFullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
        if (!on && (document.fullscreenElement || document.webkitFullscreenElement)) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      }
    } catch (e) { /* Vollbild nicht verfügbar */ }
  }
  $('#maxBtn').onclick = () => setMax(true);
  $('#minBtn').onclick = () => setMax(false);
  if (song.view.max) app.querySelector('.studio').classList.add('max');
  $('#modeBtn').onclick = () => {
    song.view.mode = song.view.mode === 'follow' ? 'pages' : 'follow';
    applyView();
    save();
    mountTab();
  };

  // Tab: Mitlauf-Ansicht (Takte erkannt) oder Seitenansicht
  async function mountTab() {
    if (pdfHandle) { pdfHandle.destroy(); pdfHandle = null; }
    if (follow) { follow.destroy(); follow = null; }
    const box = $('#pdf');
    box.innerHTML = '';
    if (hasMap() && song.view.mode === 'follow') {
      follow = createFollowView(box, pdfDoc, tabMap, { zoom: song.view.zoom, onSeek: (bar) => engine.seekBar(bar) });
      follow.setLoop(engine.loop);
    } else {
      const h = await renderPdf(box, pdfDoc, { zoom: song.view.zoom, trim: song.view.trim, onZoom: setZoom });
      if (alive) pdfHandle = h; else h.destroy();
    }
  }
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
          $('#pdf').innerHTML = '<div class="pdf-empty">Takte werden erkannt …</div>';
          tabMap = await analyzeTabs(pdfDoc);
          tabMap.pdfId = song.pdfId;
          song.tabMap = tabMap;
          save();
          if (hasMap()) {
            const bars = tabMap.systems.reduce((n, sy) => n + sy.bars.length, 0);
            toast(`${bars} Takte in ${tabMap.systems.length} Tab-Zeilen erkannt`);
          }
        }
        if (!alive) return;
        applyView();
        await mountTab();
      } catch (e) {
        console.error(e);
        $('#pdf').innerHTML = `<div class="pdf-empty">PDF konnte nicht geöffnet werden: ${esc(e.message || e)}</div>`;
      }
    })();
  }

  // Track wählen (BPM-Version)
  async function selectTrack(track) {
    $('#loading').textContent = 'lädt …';
    try {
      const file = await db.get('files', track.fileId);
      const buf = await engine.decode(track.fileId, file.data);
      if (!alive) return;
      engine.setTrack(track, buf);
      song.lastTrackId = track.id;
      save();
      $('#bpmSeg').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.track === track.id)));
      updateGridCard();
      $('#loading').textContent = '';
    } catch (e) {
      console.error(e);
      $('#loading').textContent = 'Datei nicht lesbar';
    }
  }

  function updateGridCard() {
    const t = engine.track;
    if (!t) return;
    $('#offset').value = (t.offset || 0).toFixed(2);
    const bars = totalBars(engine.duration, t, bpb);
    $('#seek').max = String(bars);
    $('#gridInfo').textContent = `${t.bpm} BPM · ${bars} Takte · ${formatTime(engine.duration)}. Tipp: Track abspielen und auf der Eins von Takt 1 „Jetzt = Takt 1“ drücken, dann fein nachstellen.`;
  }

  $('#bpmSeg').onclick = (e) => {
    const b = e.target.closest('button[data-track]');
    if (!b) return;
    const t = song.tracks.find((x) => x.id === b.dataset.track);
    if (t && t !== engine.track) selectTrack(t);
  };

  // Transport
  $('#play').onclick = () => { engine.toggle(); };
  engine.onEnded = () => {};
  $('#countIn').onclick = (e) => { engine.countIn = !engine.countIn; e.currentTarget.setAttribute('aria-pressed', String(engine.countIn)); };
  $('#metro').onclick = (e) => { engine.metronome = !engine.metronome; e.currentTarget.setAttribute('aria-pressed', String(engine.metronome)); };
  $('#vol').oninput = (e) => engine.setVolume(Number(e.target.value));
  const seek = $('#seek');
  seek.addEventListener('pointerdown', () => { seeking = true; });
  seek.addEventListener('change', () => { seeking = false; engine.seekBar(Number(seek.value)); });

  // Loop
  function readLoop() {
    const from = Math.max(1, Math.floor(Number($('#from').value) || 1));
    const to = Math.max(from, Math.floor(Number($('#to').value) || from));
    $('#from').value = from;
    $('#to').value = to;
    return { from, to };
  }
  function setLoopUI(on) {
    const b = $('#loopBtn');
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
    b.textContent = on ? 'Loop aus' : 'Loop an';
    if (follow) follow.setLoop(engine.loop);
    renderPassages();
  }
  $('#loopBtn').onclick = () => {
    if (!engine.track) { toast('Erst einen Backing-Track hinzufügen.'); return; }
    if (engine.loop) { engine.setLoop(null); setLoopUI(false); }
    else { engine.setLoop(readLoop()); if (!engine.playing) engine.pausedPos = barToTime(engine.loop.from, engine.track, bpb); setLoopUI(true); }
  };
  ['#from', '#to'].forEach((sel) => {
    $(sel).onchange = () => { if (engine.loop) { engine.setLoop(readLoop()); if (follow) follow.setLoop(engine.loop); renderPassages(); } };
  });

  // Passagen
  function renderPassages() {
    const box = $('#passages');
    if (!song.passages.length) { box.innerHTML = '<div class="grid-info" style="margin-top:0">Noch keine Passagen. Loop-Bereich wählen und „Als Passage“ tippen.</div>'; return; }
    box.innerHTML = song.passages.map((p) => {
      const active = engine.loop && engine.loop.from === p.from && engine.loop.to === p.to;
      return `<div class="passage ${active ? 'active' : ''}">
        <button class="load" data-load="${p.id}"><div class="name">${esc(p.name)}</div><div class="bars mono">T. ${p.from}–${p.to}</div></button>
        <button class="del" data-del="${p.id}" aria-label="Passage ${esc(p.name)} löschen">×</button>
      </div>`;
    }).join('');
  }
  $('#passages').onclick = (e) => {
    const load = e.target.closest('[data-load]');
    const del = e.target.closest('[data-del]');
    if (load) {
      if (!engine.track) { toast('Erst einen Backing-Track hinzufügen.'); return; }
      const p = song.passages.find((x) => x.id === load.dataset.load);
      $('#from').value = p.from;
      $('#to').value = p.to;
      engine.setLoop({ from: p.from, to: p.to });
      if (!engine.playing && engine.track) engine.pausedPos = barToTime(p.from, engine.track, bpb);
      setLoopUI(true);
    } else if (del) {
      const p = song.passages.find((x) => x.id === del.dataset.del);
      if (!confirm(`Passage „${p.name}“ löschen?`)) return;
      song.passages = song.passages.filter((x) => x !== p);
      save();
      renderPassages();
    }
  };
  $('#savePassage').onclick = () => {
    const { from, to } = readLoop();
    const name = prompt('Name der Passage', `Takt ${from}–${to}`);
    if (!name) return;
    song.passages.push({ id: db.uid(), name: name.trim(), from, to });
    song.passages.sort((a, b) => a.from - b.from);
    save();
    renderPassages();
    toast('Passage gespeichert');
  };

  // Taktraster
  $('#offset').onchange = (e) => {
    if (!engine.track) return;
    const v = Math.max(0, Number(String(e.target.value).replace(',', '.')) || 0);
    engine.track.offset = v;
    save();
    updateGridCard();
  };
  $('#markOne').onclick = () => {
    if (!engine.playing || engine.inCountIn()) { toast('Erst den Track abspielen, dann auf der Eins von Takt 1 tippen.'); return; }
    const v = engine.markBarOne();
    save();
    updateGridCard();
    toast(`Takt 1 beginnt jetzt bei ${v.toFixed(2)} s`);
  };

  $('#edit').onclick = () => { engine.pause(); openSongDialog(song); };

  // Pedal / Tastatur: Leertaste und → = Start/Stopp, ← = zurück zum Loop-Anfang bzw. Taktanfang
  function onKey(e) {
    if (dialog.open || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'f' || e.key === 'F') { setMax(!song.view.max); return; }
    if (e.key === 'Escape' && song.view.max) { setMax(false); return; }
    if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); engine.toggle(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      if (!engine.track) return;
      const target = engine.loop ? engine.loop.from : Math.max(1, Math.floor(engine.currentBar()));
      engine.restartFrom(barToTime(target, engine.track, bpb), { countIn: engine.countIn });
    }
  }
  document.addEventListener('keydown', onKey);

  // Anzeige
  let raf = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    const playBtn = $('#play');
    const playing = engine.playing;
    if (playBtn.dataset.state !== String(playing)) {
      playBtn.dataset.state = String(playing);
      playBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
    }
    if (!engine.track) return;
    const pos = engine.position();
    const p = position(pos, engine.track, bpb);
    const label = engine.inCountIn() ? 'Einzählen …' : p.bar < 1 ? 'Vorlauf' : `Takt ${p.bar} · ${p.beat}/${bpb}`;
    $('#pos').innerHTML = `${label}<small>${formatTime(pos)} / ${formatTime(engine.duration)}</small>`;
    if (!seeking && p.bar >= 1) seek.value = String(p.bar);
    if (follow) follow.setPosition(engine.inCountIn() ? null : engine.currentBar(), playing);
  }
  tick();

  renderPassages();
  const start = tracks.find((t) => t.id === song.lastTrackId) || tracks[0];
  if (start) selectTrack(start);

  view = () => {
    alive = false;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey);
    engine.pause();
    if (pdfHandle) pdfHandle.destroy();
    if (follow) follow.destroy();
    if (pdfDoc) pdfDoc.destroy();
  };
}

// ---------- Start ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
route();
