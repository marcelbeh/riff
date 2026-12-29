// PLAY 01 – persönliches Gitarren-Übungsstudio · Designsprache „Midnight Studio“
import * as db from './db.js';
import { Engine, wav } from './audio.js';
import { position, formatTime, barToTime } from './grid.js';
import * as stats from './stats.js';
import { INSTR, WERK } from './instrument.js';
import { MicPitch, BendTracker, freqToMidi, noteName } from './pitch.js';
import * as mess from './messung.js';
import { createTabPlayer } from './tabplay.js';
import { Guide } from './guitar.js';
import { renderSchool, renderCheck, renderLesson, board, confetti } from './school.js';
import { renderHals } from './hals.js';
import { renderOhr } from './ohr.js';
import { importTrack, importSong, removeSong, restoreTab, linkBand, fitBuffer, OWN_SONGS, OWN_TABS, EIGENER_SONG, bandId } from './eigen.js';
import { renderHeute, renderAbschnitte, markPause, upNext, SDIABR } from './bootcamp.js';
import { mountTimer, resting } from './timer.js';
import { logo, FULL_NAME } from './logo.js';
import { loadSong } from './phrase.js';
import { VERSIONS, packKey, extraKey, seedExtra, unlockLink, unlock, seedPack, offen } from './pack.js';
import { zeige as offlineZeige } from './offline.js';
import { renderPenta } from './penta.js';
import { renderSound, toolTabs } from './sound.js';
import { Guitar } from './synth.js';
import { renderFortschritt } from './fortschritt.js';
import { save, readBackup, restore, lastSave } from './sicherung.js';
import { punkt } from './instrument.js';
import { passagenMischen } from './abgleich.js';
import { fragen as zurueckFragen, angebot, holenFragen } from './zurueck.js';
import { SCIENTIST_TAB, SCIENTIST_SECTIONS } from './scientist-data.js';

export const APP_VERSION = '205'; // Build, zählt nur für die Technik
export const APP_NAME = '2.20'; // Version, die man sieht (vergibt tools/release.py beim Livestellen)
const app = document.getElementById('app');
const engine = new Engine();
let cleanup = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const span = (p) => (p.from === p.to ? `T. ${p.from}` : `T. ${p.from}–${p.to}`);
const pad2 = (n) => String(n).padStart(2, '0');
const sortTracks = (tracks) => [...(tracks || [])].sort((a, b) => a.bpm - b.bpm);
const SCIENTIST_ID = 'the-scientist';
const SCIENTIST_VERSION = { id: SCIENTIST_ID, name: 'The Scientist', sub: 'Coldplay · Melodie' };
// Nur die festen Versionen, in fester Reihenfolge
const allSongs = async () => { const l = await db.getAll('songs'); return VERSIONS.map((v) => l.find((x) => x.id === v.id)).filter(Boolean); };
// Selbst geladene Songs stehen nach den festen Versionen
const eigeneSongs = async () => (await db.getAll('songs')).filter((s) => s.own && EIGENER_SONG.test(s.id)).sort((a, b) => a.createdAt - b.createdAt);
const versionOf = (id, song) => (song && song.own ? song.title : (id === 'the-scientist' ? 'The Scientist' : (VERSIONS.find((v) => v.id === id) || VERSIONS[0]).name));
const clampZoom = (z) => Math.round(Math.min(3, Math.max(0.5, z)) * 20) / 20;
const tabOf = (song) => song.tab;
const barsOf = (song) => { const t = tabOf(song); return t ? t.bars.length : null; };
const targetOf = (song) => (song.tracks && song.tracks.length ? Math.max(...song.tracks.map((t) => t.bpm)) : null);
const pref = {
  get countIn() { return localStorage.getItem('riff.countin') !== '0'; },
  set countIn(v) { localStorage.setItem('riff.countin', v ? '1' : '0'); }
};
engine.countIn = pref.countIn;
engine.onStuck = () => toast('Die Tonausgabe hing. Tippe noch einmal auf Play.');
const wideMQ = matchMedia('(min-width: 1100px) and (min-height: 640px)');
// Fortschritt je Passage: sicheres Tempo im Verhältnis zum Original
const CLEAN = 5; // saubere Durchgänge in Folge, bis ein Tempo sitzt
function passagePct(song, p) {
  const t = targetOf(song);
  return t && p.safe ? Math.min(1, p.safe / t) : 0;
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
  play: (c = 'var(--auf-brand)', s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  pause: (c = 'var(--auf-brand)', s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  full: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  shrink: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>',
  prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 5v14M19 6l-9 6 9 6z"/></svg>',
  next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 5v14M5 6l9 6-9 6z"/></svg>',
  loop: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 2l3 3-3 3M3 11V9a4 4 0 0 1 4-4h13M7 22l-3-3 3-3M21 13v2a4 4 0 0 1-4 4H4"/></svg>',
  bars: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20h4v-6H4zM10 20h4V9h-4zM16 20h4V4h-4z"/></svg>',
  studio: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  sound: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 4v16M12 4v16M19 4v16" opacity=".45"/><circle cx="5" cy="15" r="2.4" fill="currentColor"/><circle cx="12" cy="8" r="2.4" fill="currentColor"/><circle cx="19" cy="13" r="2.4" fill="currentColor"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
  progress: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 20v-7M10 20V9M15 20V4M20 20v-9" stroke-linecap="round"/></svg>',
  tools: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  penta: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 5h18M3 9.5h18M3 14h18M3 18.5h18" opacity=".45"/><circle cx="7" cy="9.5" r="2" fill="currentColor"/><circle cx="13" cy="14" r="2" fill="currentColor"/><circle cx="17" cy="5" r="2" fill="currentColor"/></svg>',
  school: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/></svg>'
};

// Tonausgabe für alle kurzen Klänge. Nach App-Wechsel oder Mikrofon ist sie auf iPhone und iPad oft eingefroren
const audioCtx = () => engine.ensure();
audioCtx.renew = (force) => engine.renew(force);
document.addEventListener('visibilitychange', () => { if (document.hidden && navigator.maxTouchPoints > 1) engine.stale = true; });
window.addEventListener('mic-aus', () => { engine.stale = true; });

// Übungszeit außerhalb des Studios: zählt, solange die Seite offen ist und in den letzten zwei Minuten getippt oder etwas abgespielt wurde
let area = null;
let active = 0;
const alive = () => { active = Date.now(); };
['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, alive, { passive: true }));
setInterval(() => {
  if (!area || document.hidden || resting()) return;
  if (Date.now() - Math.max(active, Guitar.lastSound) < 120000) stats.addPractice(1, area);
}, 1000);

// Pausen-Timer über allen Seiten
const gong = new Guitar(audioCtx);
mountTimer({
  busy: () => engine.playing || Date.now() - Guitar.lastSound < 4000,
  chime: () => { try { if (engine.playing) engine.pause(); const { ctx } = gong; [64, 68, 71, 76].forEach((m, i) => gong.note(m, ctx.currentTime + 0.05 + i * 0.35, { gain: 0.45, dur: 2 })); } catch (e) { /* stumm */ } },
  onPause: (i) => { markPause(i); if ((location.hash || '#/home') === '#/home') route(); },
  nextName: () => { const n = upNext(); return n ? esc(n.t) : 'frei spielen, worauf du Lust hast'; },
  nextHref: () => { const n = upNext(); return n ? n.href : ''; }
});

// ---------- Router ----------
// Seitenwechsel laufen nacheinander, damit keiner den anderen überholt
let routing = Promise.resolve();
function route() { routing = routing.then(go).catch((e) => console.error(e)); return routing; }
async function go() {
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  const hash = location.hash || '#/home';
  const [path, query] = hash.slice(1).split('?');
  const params = new URLSearchParams(query || '');
  const parts = path.split('/').filter(Boolean);
  const alias = { heute: 'home', bibliothek: 'studio', songs: 'studio', songbook: 'studio', buehne: 'studio', tagebuch: 'fortschritt', theorie: 'schule', 'bc-plan': 'home' };
  let page = alias[parts[0]] || parts[0] || 'home';
  area = page === 'schule' && parts[1] ? (parts[1].startsWith('hals-') ? 'hals' : parts[1] === 'hoeren' ? 'ohr' : 'schule') : { pentatonik: 'licks', tools: 'werkzeug' }[page] || null;
  if (page === 'song' && parts[1]) {
    const id = decodeURIComponent(parts[1]);
    await showStudio(id, params.get('p'), params);
    return;
  }
  if (page === 'frei' && parts[1]) {
    const res = await unlock(parts[1]);
    history.replaceState(null, '', '#/studio');
    if (res === 'ok' && extraKey() && packKey()) { toast('Freigeschaltet. Solo und PLAY-01-Band werden geladen …'); seedPack().then((c) => { if (c && !engine.playing && location.hash.startsWith('#/song/')) { toast('Solo und PLAY-01-Band sind eingestellt.'); route(); } }); location.replace('#/song/sdiabr-solo/ueben'); return; }
    if (res === 'ok') { toast('Freigeschaltet. Tabs und Tracks werden geladen …'); location.replace('#/song/sdiabr/ueben'); return; }
    toast(res === 'netz' ? 'Keine Verbindung. Öffne den Link gleich noch einmal.' : 'Der Freischalt-Link ist unvollständig.');
    page = 'studio';
  }
  if (page === 'schule' || page === 'pentatonik') await loadSong();
  if (page === 'schule' && parts[1]) {
    const hals = parts[1].startsWith('hals-');
    await showShell(page, (main) => {
      if (hals) { cleanup = renderHals(main, parts[1].slice(5), { getCtx: audioCtx, board, confetti }); return; }
      if (parts[1] === 'check') { renderCheck(main); return; }
      if (parts[1] === 'hoeren') { cleanup = renderOhr(main, { getCtx: audioCtx, confetti }); return; }
      cleanup = renderLesson(main, decodeURIComponent(parts[1]), {
        getCtx: audioCtx, check: params.has('check')
      });
    });
    return;
  }
  if (page === 'studio') {
    const songs = [...(await allSongs()), ...(await eigeneSongs())];
    const last = songs.filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0] || songs[0];
    if (last) { location.replace(`#/song/${encodeURIComponent(last.id)}/ueben`); return; }
    location.replace(`#/song/${SDIABR}/ueben`);
    return;
  }
  const views = { sound: renderSound, pentatonik: (main) => { cleanup = renderPenta(main, { getCtx: audioCtx }); }, home: renderHeute, abschnitte: renderAbschnitte, schule: (main, songs) => renderSchool(main, songs, params.has('hals')), fortschritt: renderProgress, tools: renderTools, einstellungen: renderSettings };
  if (!views[page]) page = 'home';
  await showShell(page, views[page]);
}
window.addEventListener('hashchange', route);

// ---------- Grundgerüst: Seitenleiste (iPad) / Tab-Leiste mit Studio-Taste (iPhone) ----------
async function showShell(page, render) {
  const songs = await allSongs();
  const groups = [
    ['Üben', [['home', 'Start', I.home], ['schule', 'Kurse', I.school], ['studio', 'Songs', I.studio], ['pentatonik', 'Trainieren', I.penta]]],
    
    ['Mehr', [['fortschritt', 'Fortschritt', I.progress], ['tools', 'Werkzeuge', I.tools], ['einstellungen', 'Einstellungen', I.gear]]]
  ];
  const tabs = [['home', 'Start', I.home], ['schule', 'Kurse', I.school], ['studio', 'Songs', I.play('currentColor', 20)], ['pentatonik', 'Trainieren', I.penta], ['fortschritt', 'Fortschritt', I.progress]];
  const at = { abschnitte: 'studio', sound: 'tools' }[page] || page; // Unterseiten gehören zu diesem Menüpunkt
  const cur = (k) => (k === at ? 'aria-current="page"' : '');
  app.innerHTML = `
    <div class="shell">
      <nav class="sidebar" aria-label="Hauptnavigation">
        <a class="brand" href="#/home" aria-label="${FULL_NAME}">${logo()}</a>
        ${WERK()}
        ${INSTR}
        ${groups.map(([g, items]) => `<div class="nav-group"><span>${g}</span>${items.map(([k, n, ic]) => `<a class="nav" href="#/${k}" ${cur(k)}>${ic}${n}</a>`).join('')}</div>`).join('')}
      </nav>
      ${`<header class="mtop">${WERK()}${INSTR}<a class="round mgear" href="#/einstellungen" aria-label="Einstellungen"${page === 'einstellungen' ? ' aria-current="page"' : ''}>${I.gear}</a></header>`}
      <main class="main ${page === 'home' ? 'main-home' : ''}" id="main"></main>
      <nav class="tabbar" aria-label="Hauptnavigation">${tabs.map(([k, n, ic]) => `<a class="${k === 'studio' ? 'studio-link' : ''}" href="#/${k}" ${k === 'pentatonik' && at === 'tools' ? 'aria-current="page"' : cur(k)}><span>${ic}</span>${n}</a>`).join('')}</nav>
    </div>`;
  await render(app.querySelector('#main'), songs);
}

// ---------- Home ----------

// ---------- Fortschritt ----------
async function renderProgress(main, songs) {
  const eigene = await eigeneSongs();
  const rows = [...songs, ...eigene].flatMap((s) => (s.passages || []).map((q) => ({ s, q }))).sort((a, b) => (b.q.lastAt || 0) - (a.q.lastAt || 0)).map(({ s, q }) => ({
    href: `#/song/${encodeURIComponent(s.id)}/ueben?p=${encodeURIComponent(q.id)}`, name: q.name, sub: `${versionOf(s.id, s)} · ${span(q)} · ${ago(q.lastAt)}`, hist: q.hist || [], safe: q.safe, target: targetOf(s), pct: passagePct(s, q)
  }));
  renderFortschritt(main, rows, lastSave(), erfolge(songs));
}
// Erfolge aus der Kurzfassung (Andy Hillier) und dem Solo: ein Abschnitt zählt, wenn Passagen mit sicherem Tempo ihn ganz abdecken
function erfolge(songs) {
  const kurz = songs.find((s) => s.id === 'sdiabr'), solo = songs.find((s) => s.id === 'sdiabr-solo');
  const sitzt = (s, a, b, bpm = 1) => { if (!s) return false; const ok = new Set(); for (const p of s.passages || []) if ((p.safe || 0) >= bpm) for (let i = p.from; i <= p.to; i++) ok.add(i); for (let i = a; i <= b; i++) if (!ok.has(i)) return false; return true; };
  const sec = (n, a, b) => { const x = ((kurz && kurz.sections) || []).find((s) => s.name === n); return x ? [x.from, x.to] : [a, b]; };
  const nb = (s, d) => (s && s.tab && s.tab.bars ? s.tab.bars.length : d);
  const [i1, i2] = sec('Intro', 1, 13), [r1, r2] = sec('Badd11-Rhythmus', 14, 19), [l1, l2] = sec('Lead', 20, 23), [e1, e2] = sec('Rest des Songs', 24, 35);
  const K = nb(kurz, 35), S = nb(solo, 9), orig = (s) => (s && s.orig) || 67;
  return [
    ['Intro', 'sitzt', 'play', sitzt(kurz, i1, i2), `Kurzfassung, Takte ${i1}–${i2}`],
    ['Badd11-Rhythmus', 'sitzt', 'welle', sitzt(kurz, r1, r2), `Kurzfassung, Takte ${r1}–${r2}`],
    ['Lead-Teil', 'sitzt', 'bend', sitzt(kurz, l1, l2), `Kurzfassung, Takte ${l1}–${l2}`],
    ['Rest des Songs', 'sitzt', 'note', sitzt(kurz, e1, e2), `Kurzfassung, Takte ${e1}–${e2}`],
    ['Solo', 'sitzt', 'blitz', sitzt(solo, 1, S), `Solo, alle ${S} Takte`],
    ['Alles in', 'Originaltempo', 'stern', sitzt(kurz, 1, K, orig(kurz)) && sitzt(solo, 1, S, orig(solo)), 'Kurzfassung und Solo im Originaltempo']
  ];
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
    <div class="page-head"><div><h1>Werkzeuge</h1><div class="sub">Stimmgerät, Bending-Check und Metronom</div></div>${toolTabs('tools')}</div>
    <section class="card mic-bar">
      <span class="mic-dot" id="micDot"></span>
      <div style="flex:1;min-width:0"><div style="font-weight:700" id="micState">Mikrofon aus</div>
        <div class="muted" style="font-size:14px;margin-top:2px" id="micHint">Für Stimmgerät und Bending-Check. Am Mac am besten ToneX per USB als Eingang wählen – dann stören keine Raumgeräusche.</div></div>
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
        <div class="mono muted" style="font-size:14px;text-align:center" id="tnHz">— Hz</div>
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
        <p class="muted" style="font-size:13px;line-height:1.5;margin:0">So geht’s: Den Ausgangston kurz sauber anspielen, dann ziehen und oben halten. PLAY 01 erkennt den Startton selbst und misst, wie nah du am Zielton landest. Typisch bei John Mayer: Ganzton-Bending auf der B- oder G-Saite mit dem 3. Finger – 1. und 2. Finger schieben mit.</p>
      </section>
    </div>
    <section class="card" style="max-width:520px">
      <div style="display:flex;justify-content:space-between"><span class="label">Metronom</span><span class="mono muted" style="font-size:14px">4/4</span></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px">
        <button class="circle-btn" id="dn" aria-label="Langsamer">−</button>
        <div><div class="metro-bpm" id="bpm">${bpm}</div><div class="muted" style="font-size:14px;text-align:center;margin-top:4px">BPM</div></div>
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
      mess.bending(r.dev);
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
      g.fillStyle = THEMA.farbe('rand-haken');
      g.font = '13px Archivo, sans-serif';
      g.textAlign = 'center';
      g.fillText('Hier erscheint dein Bending als Kurve', w / 2, h / 2);
      return;
    }
    const lo = -60;
    const hi = bend.steps * 100 + 80;
    const y = (c) => h - 10 - ((c - lo) / (hi - lo)) * (h - 20);
    const tgt = bend.steps * 100;
    g.fillStyle = 'rgba(139, 92, 246, .28)';
    g.fillRect(0, y(tgt + 15), w, y(tgt - 15) - y(tgt + 15));
    g.setLineDash([4, 5]);
    g.lineWidth = 1;
    g.strokeStyle = THEMA.farbe('rand-haken');
    g.beginPath(); g.moveTo(0, y(0)); g.lineTo(w, y(0)); g.stroke();
    g.strokeStyle = THEMA.farbe('kupfer-hell');
    g.beginPath(); g.moveTo(0, y(tgt)); g.lineTo(w, y(tgt)); g.stroke();
    g.setLineDash([]);
    g.font = '600 11px Archivo, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = getComputedStyle(cv).getPropertyValue('--muted').trim() || '#585553';
    g.fillText(`START ${nn(ref)}`, 8, y(0) - 6);
    g.fillStyle = THEMA.farbe('kupfer-hell');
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

// ---------- Einstellungen ----------
async function renderSettings(main, songs) {
  let usage = '–';
  let persisted = false;
  try {
    const e = await navigator.storage.estimate();
    usage = e.usage > 1e9 ? `${(e.usage / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.round(e.usage / 1e6)} MB`;
    persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
  } catch (e) { /* nicht verfügbar */ }
  main.innerHTML = `<div class="wrap" style="max-width:640px">
    <div class="page-head"><h1>Einstellungen</h1></div>
    <div><div class="label" style="margin:0 4px 6px">Tontest</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Test A · wie im Studio</span><button class="btn soft" data-ton="a">Vier Töne</button></div>
        <div class="set-row"><span class="nm">Test B · normale Tondatei</span><button class="btn soft" data-ton="b">Vier Töne</button></div>
        <p class="muted" id="tonInfo" role="status" style="margin:0;padding:12px 16px;font-size:14px">Beide Tests müssen gleich klingen.</p>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Fußpedal</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Bild ab / Bild auf</span><span class="v">Play-Pause / zum Loop-Anfang</span></div>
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
    <div><div class="label" style="margin:0 4px 6px">Darstellung</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Hell oder dunkel</span>${THEMA.knoepfe()}</div>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Üben</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Einzähler (Standard)</span><button class="switch" role="switch" id="ci" aria-checked="${pref.countIn}" aria-label="Einzähler"></button></div>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Freischalten: geschützte Tabs und Tracks</div>
      <div class="set-group" id="ulBox">${packKey() ? '<div class="set-row"><span class="nm">Link für deine anderen Geräte</span><button class="btn soft" id="copyKey">Kopieren</button></div>' : ''}</div>${packKey() && !extraKey() ? '<div class="set-group" id="ulBox2" style="margin-top:8px"></div>' : ''}</div>
    <div><div class="label" style="margin:0 4px 6px">Online-Speicher</div><div class="set-group bk">${WER.onlineHtml('btn')}</div></div>
    <div><div class="label" style="margin:0 4px 6px">Offline</div><div class="set-group bk" id="offline"></div></div>
    <div id="sicherung"><div class="label" style="margin:0 4px 6px">Datensicherung</div>
      <div class="set-group bk">
        <p>Sichere die Stände aller vier Profile als Datei, zum Beispiel in iCloud Drive. Auf einem anderen Gerät eingespielt, wird jede Person nur mit sich selbst zusammengeführt. Es geht nichts verloren.</p>
        <div class="bk-b"><button class="btn amber" id="bkSave">Jetzt sichern</button><button class="btn" id="bkLoad">Sicherung einspielen</button><input type="file" id="bkFile" accept=".json,application/json" hidden></div>
        <p class="muted" id="bkInfo" role="status">${lastSave() ? `Letzte Sicherung: ${new Date(lastSave()).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Noch keine Sicherung auf diesem Gerät.'} Tabs, Tracks und dein Freischalt-Code sind nicht enthalten.</p>
        <div class="bk-s" id="bkSchutz"></div>
      </div></div>
    <div id="zurueck"><div class="label" style="margin:0 4px 6px">Fortschritt zurücksetzen</div>
      <div class="set-group bk">
        <p>Gilt nur für ${esc(window.WER.name)} an der Gitarre. Davor entsteht eine Schutzkopie. Das Keyboard setzt du in den <a href="pianova/#einstellungen">Keyboard-Einstellungen</a> zurück.</p>
        <div class="bk-b"><button class="btn" id="zurueckKnopf">Gitarre zurücksetzen</button></div>
        <div class="bk-s" id="holenBox"></div>
      </div></div>
    <div><div class="label" style="margin:0 4px 6px">Speicher und Version</div>
      <div class="set-group">
        <div class="set-row"><span class="nm">Belegter Speicher</span><span class="v">${usage}</span></div>
        <div class="set-row"><span class="nm">Dauerhaft gespeichert</span><span class="v ${persisted ? 'olive' : ''}">${persisted ? 'ja' : 'nein – App vom Home-Bildschirm starten'}</span></div>
      </div></div>
    <p class="mono muted" style="font-size:14px;text-align:center">PLAY 01 · Version ${APP_NAME}</p>
  </div>`;
  const info = (t) => { const el = main.querySelector('#bkInfo'); if (el) el.textContent = t; };
  window.SCHUTZ.liste().then((alle) => { // automatische Kopie auf diesem Gerät
    const el = main.querySelector('#bkSchutz'), k = alle.find((x) => x.grund !== 'beschädigt'); if (!el || !k) return;
    el.innerHTML = `<p class="muted">Automatische Schutzkopie auf diesem Gerät: ${window.SCHUTZ.wann(k.at)}. Sie schützt vor Fehlern in der App, ersetzt aber keine Datei an einem anderen Ort.</p><button class="btn soft">Schutzkopie zurückholen</button>`;
    el.querySelector('button').onclick = (e) => { if (e.target.dataset.sicher) { e.target.disabled = true; stats.flush(); window.SCHUTZ.hole(k); } else { e.target.dataset.sicher = 1; e.target.textContent = 'Jetzt zusammenführen? Neueres bleibt erhalten'; } };
  });
  offlineZeige(main.querySelector('#offline'), 'btn', { frei: !!packKey(), fehlt: offen, laden: seedPack });
  main.querySelector('#bkSave').onclick = async () => { stats.flush(); try { await save(); info('Gesichert. Leg die Datei an einem Ort ab, den du wiederfindest.'); } catch (e) { if (e.name !== 'AbortError') info('Das Sichern hat nicht geklappt. Versuch es noch einmal.'); } };
  main.querySelector('#zurueckKnopf').onclick = zurueckFragen;
  angebot('gitarre').then((k) => { const el = main.querySelector('#holenBox'); if (!el || !k) return; el.innerHTML = `<p class="muted">Zurückgesetzt am ${window.SCHUTZ.wann(k.at)}. Der Stand davor ist noch auf diesem Gerät.</p><button class="btn soft" id="holenKnopf">Rückgängig machen</button>`; el.querySelector('button').onclick = () => holenFragen(k); });
  main.querySelector('#bkLoad').onclick = () => main.querySelector('#bkFile').click();
  main.querySelector('#bkFile').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { stats.flush(); const skipped = await restore(await readBackup(f)); info(skipped ? `Eingespielt. ${skipped} Passagen aus dem Studio fehlen noch: Schalte zuerst die Tabs frei und spiel die Datei dann noch einmal ein.` : 'Eingespielt. Beide Stände sind jetzt zusammengeführt.'); } catch (err) { info(err.message || 'Das Einspielen hat nicht geklappt.'); }
  };
  if (packKey()) main.querySelector('#copyKey').onclick = async () => { try { await navigator.clipboard.writeText(unlockLink()); toast('Link kopiert. Öffne ihn auf dem anderen Gerät.'); } catch (e) { prompt('Link kopieren:', unlockLink()); } };
  else unlockForm(main.querySelector('#ulBox'), () => renderSettings(main, songs));
  if (main.querySelector('#ulBox2')) unlockForm(main.querySelector('#ulBox2'), () => { toast('Solo und PLAY-01-Band sind eingestellt.'); location.hash = '#/song/sdiabr-solo/ueben'; }, 'Code für Solo-Fragmente und Hillier-Track', 'Einmal pro Gerät. Beides wird danach automatisch geladen.');
  if (location.hash.includes('code=1') && main.querySelector('.unlock input')) setTimeout(() => { const el = main.querySelector('.unlock input'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 100);
  main.querySelectorAll('[data-ton]').forEach((b) => {
    b.onclick = () => {
      const say = (t) => { const el = main.querySelector('#tonInfo'); if (el) el.textContent = t; };
      engine.pause();
      engine.release();
      if (b.dataset.ton === 'b') {
        const a = new Audio(wav((t) => (t % 0.5 < 0.08 ? 0.5 * Math.sin(2 * Math.PI * (t < 0.5 ? 1760 : 1180) * t) : 0), 2));
        a.play().then(() => say('Test B läuft …'), (e) => say(`Test B: vom Browser blockiert (${e.name}).`));
        a.onended = () => say(`Test B: abgespielt${a.muted || a.volume < 0.1 ? ', aber stumm geschaltet' : ''}.`);
        return;
      }
      const ctx = engine.ensure();
      const t0 = ctx.currentTime;
      for (let i = 0; i < 4; i++) engine.click(t0 + 0.2 + i * 0.5, i === 0, engine.countGain);
      say('Test A läuft …');
      setTimeout(() => say(`Test A: Ton-Uhr ${ctx.currentTime > t0 ? 'läuft' : 'steht'} (${ctx.state}, ${ctx.sampleRate} Hz).`), 2300);
    };
  });
  main.querySelector('#ci').onclick = () => { pref.countIn = !pref.countIn; engine.countIn = pref.countIn; renderSettings(main, songs); };
}

// ---------- Versionen freischalten ----------
// Übersicht der Tastenkürzel, geöffnet mit ? (gleich aufgebaut wie im Keyboard-Studio)
function kuerzel(liste) {
  const d = document.createElement('dialog'); d.className = 'kbd-dlg'; d.setAttribute('aria-label', 'Tastenkürzel');
  d.innerHTML = `<h2>Tastenkürzel</h2><dl>${liste.map(([t, w]) => `<dt>${t.split(' ').map((x) => `<kbd>${esc(x)}</kbd>`).join('')}</dt><dd>${esc(w)}</dd>`).join('')}</dl><form method="dialog"><button class="btn">Fertig</button></form>`;
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.appendChild(d); d.showModal();
}

function unlockForm(box, done, label = 'Freischalt-Link oder Code', note = 'Einmal pro Gerät. Danach laufen alle sechs Tabs auch offline.') {
  box.innerHTML = `<form class="unlock"><label class="label" for="ulCode">${label}</label><div class="ul-row"><input id="ulCode" name="code" autocomplete="off" autocapitalize="off" spellcheck="false" required><button class="btn amber">Freischalten</button></div><p class="muted" role="status">${note}</p></form>`;
  const f = box.querySelector('form');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const st = f.querySelector('[role=status]');
    st.textContent = 'Wird geprüft …';
    const res = await unlock(f.code.value);
    if (res === 'falsch') { st.textContent = 'Der Code passt nicht. Kopiere am besten den ganzen Link.'; return; }
    if (res === 'netz') { st.textContent = 'Keine Verbindung. Versuch es gleich noch einmal.'; return; }
    st.textContent = 'Passt. Tabs und Tracks werden geladen …';
    await seedPack();
    done();
  };
}
async function showLocked(id) {
  const v = VERSIONS.find((x) => x.id === id);
  if (packKey()) { // Schlüssel ist da, Dateien fehlen noch
    await showShell('studio', (main) => { main.innerHTML = `<div class="wrap" style="max-width:640px"><div class="page-head"><h1>${esc(v.name)}</h1></div><p class="muted" role="status">Tab und Tracks werden geladen …</p></div>`; });
    const here = location.hash;
    const look = setInterval(async () => { // sobald das erste Tempo da ist, geht es los
      if (location.hash !== here || app.querySelector('.studio')) { clearInterval(look); return; }
      const s = await db.get('songs', id);
      if (s && s.tab && s.tracks.length && location.hash === here) { clearInterval(look); if (!app.querySelector('.studio')) route(); }
    }, 1000);
    seedPack().then(async () => { // läuft neben dem Seitenaufbau her
      if (location.hash !== here) return;
      const got = await db.get('songs', id);
      if (got && got.tab) { if (!app.querySelector('.studio')) route(); return; }
      const st = app.querySelector('#main [role=status]');
      if (st) st.textContent = 'Das hat nicht geklappt. Prüfe die Verbindung und lade PLAY 01 neu.';
    });
    return;
  }
  await showShell('studio', (main) => {
    // Ohne Code: erklären, was freigeschaltet wird, und wohin es ohne Code weitergeht
    main.innerHTML = `<div class="wrap" style="max-width:640px"><div class="page-head"><div><h1>${esc(v.name)}</h1><div class="sub">Diese Song-Fassung mit Tab und Backing-Tracks schaltest du einmal pro Gerät mit deinem Code frei. Danach läuft sie auch offline.</div></div></div><div id="ul"></div>
      <section class="ul-frei"><h2>Ohne Code weiterüben</h2><div class="ul-links"><a class="card" href="#/schule"><b>Kurse</b><span>Theorie und Praxis, Schritt für Schritt</span></a><a class="card" href="#/pentatonik"><b>Trainieren</b><span>Licks, Hals-Trainer, Gehör</span></a><a class="card" href="#/abschnitte"><b>Songabschnitte</b><span>Den Song Takt für Takt kennenlernen</span></a></div></section></div>`;
    unlockForm(main.querySelector('#ul'), route);
  });
}

// ---------- Practice Studio ----------
async function showStudio(id, passageId, params = new URLSearchParams()) {
  if (id === 'sdiabr-outro') { location.replace('#/song/sdiabr-zero/ueben'); return; }
  let song = await db.get('songs', id);
  if (id === SCIENTIST_ID && !song) {
    song = { id, title: 'The Scientist', artist: 'Coldplay', beatsPerBar: 4, orig: 72, tab: SCIENTIST_TAB, sections: SCIENTIST_SECTIONS, passages: [], tracks: [{ id: `${SCIENTIST_ID}-72`, name: 'Tab + Metronom', bpm: 72, offset: 0 }], view: { guide: 0, click: 0.25 }, createdAt: Date.now() };
    await db.put('songs', song);
  }
  if (!song || !song.tab || !(song.own || id === SCIENTIST_ID || VERSIONS.some((v) => v.id === id))) { if (VERSIONS.some((v) => v.id === id)) await showLocked(id); else location.replace('#/home'); return; }
  song.passages = song.passages || [];
  song.view = { zoom: 1, max: false, backing: false, ...(song.view || {}) };
  song.lastOpenedAt = Date.now();
  const bpb = song.beatsPerBar || 4;
  // Zwei Bands zur Wahl: die Studio-Band und der eigene Track (Kurzfassung: wird auf dem Gerät eingespielt)
  const canOwn = OWN_SONGS.includes(id);
  const ownTab = OWN_TABS.includes(id);
  if (ownTab) await linkBand(song);
  const own = id === SDIABR || canOwn ? await db.get('songs', bandId(id)) : null;
  const ownReady = !!(own && own.tracks.length);
  if (canOwn && ownReady) own.tracks.forEach((t) => { t.quiet = 1; }); // die Band setzt erst in Takt 2 ein
  const isOwn = () => ownReady && song.view.band === 'own';
  let tracks = sortTracks(isOwn() ? own.tracks : song.tracks);
  const target = targetOf(song);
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
  const songTab = tabOf(song);
  const wahl = [...VERSIONS, SCIENTIST_VERSION, ...(await eigeneSongs()).map((s) => ({ id: s.id, name: s.title, sub: s.artist || 'Eigener Song' }))];
  const jetzt = wahl.find((v) => v.id === song.id);
  let follow = null;
  let alive = true;
  let round = 1;
  let prevBar = 0;
  let rateStatus = '';

  // Tempo-Leiter: jede Stufe etwas höher, die letzte ist das Original
  const tempoBtns = () => tracks.map((t, i) => `<button data-act="tempo" data-id="${t.id}" aria-pressed="false" title="${esc(t.name)}" style="--i:${i}">${t.bpm}<small></small></button>`).join('');
  const zoom = (lbl) => `<div class="zoom"><button data-act="zoom-" aria-label="Tab verkleinern">−</button><span id="${lbl}">100%</span><button data-act="zoom+" aria-label="Tab vergrößern">+</button></div>`;

  app.innerHTML = `
    <div class="studio">
      <header class="s-head">
        <a class="round" href="#/home" aria-label="Zurück zur Übersicht">${I.back}</a>
        <div class="s-title"><div class="t">${esc(song.title || 'Slow Dancing in a Burning Room')}</div><div class="m" id="meta"></div></div>
        <nav class="ver" aria-label="Tab wählen">${wahl.map((v) => `<a href="#/song/${v.id}/ueben" ${v.id === song.id ? 'aria-current="page"' : ''}><b>${esc(v.name)}</b><small>${esc(v.sub)}</small></a>`).join('')}</nav>
        <label class="ver-pick"><span><b>${esc(jetzt.name)}</b><small>${esc(jetzt.sub)}</small></span><select aria-label="Tab wählen">${wahl.map((v) => `<option value="${v.id}" ${v.id === song.id ? 'selected' : ''}>${esc(v.name)} – ${esc(v.sub)}</option>`).join('')}</select></label>
        <span class="grow"></span>
        <span class="wide-only">${zoom('zoomLabel')}</span>
        <a class="btn wide-only" href="#/sound">${I.sound}Sound</a>
        <button class="round" data-act="max" aria-label="Tab im Vollbild">${I.full}</button>
        ${window.WER.mini()}
      </header>
      <div class="s-main">
        <div class="s-body"><div class="tab-wrap"><section class="tab" id="tab" aria-label="Interaktive Tab"><div class="tab-empty">Deine Tab wird vorbereitet …</div></section></div></div>
        <div class="ribbon" id="ribbon" aria-label="Songstruktur, tippen zum Springen"></div>
      </div>
      <aside class="deck" aria-label="Transport">
        <div class="readout"><div class="pos" id="pos">T.01<small>·1</small></div><div class="r"><div class="bpm" id="bpmR">–<small>BPM</small></div><div class="time" id="time">0:00 / 0:00</div></div></div>
        <div class="transport">
          <button class="tbtn sq" data-act="loop" aria-pressed="false" aria-label="Loop A–B">${I.loop}A–B</button>
          <button class="tbtn" data-act="prev" aria-label="Einen Takt zurück">${I.prev}</button>
          <button class="play" data-act="play" aria-label="Abspielen">${I.play('var(--auf-brand)', 32)}</button>
          <button class="tbtn" data-act="next" aria-label="Einen Takt vor">${I.next}</button>
          <button class="tbtn sq" data-act="countin" aria-pressed="false" aria-label="Einzähler"><b>1·4</b>Einz.</button>
        </div>
        ${ownReady || canOwn ? `<div class="band" role="group" aria-label="Backing-Track wählen"><span>Backing-Track</span><button data-act="band" data-b="riff">Studio-Band</button><button data-act="band" data-b="own">${ownReady ? (own.title === 'PLAY 01 Band' ? 'PLAY-01-Band' : 'Mein Track') : 'Eigener Track …'}</button>${canOwn ? '<input type="file" id="ownFile" hidden>' : ''}</div>` : ''}
        ${ownTab && !song.before ? '<div class="band one"><button data-act="extra">Solo in Fragmenten einstellen</button></div>' : ''}${ownTab ? '<input type="file" id="ownFile" hidden>' : ''}
        <div class="tempo-row"><div class="tempo" role="group" aria-label="Tempo-Leiter">${tempoBtns() || '<span class="loading" style="padding:14px">Keine Tracks</span>'}</div><button class="sq-btn" data-act="sheet" aria-label="Loop, Passagen und Taktraster">${I.bars}</button></div>
        <div class="loop-info" id="loopInfo"><button data-act="sheet"><b>A</b><span id="liA">T.01</span></button><button data-act="sheet"><b>B</b><span id="liB">T.04</span></button></div>
        <div class="mixer"><label>TRACK<input type="range" min="0" max="1.2" step="0.05" data-act="vol" value="${song.view.vol ?? 1}" aria-label="Lautstärke Track"></label><label>GITARRE<input type="range" min="0" max="1" step="0.05" data-act="guide" value="${song.view.guide || 0}" aria-label="Lautstärke Mitspiel-Gitarre"></label><label>KLICK<input type="range" min="0" max="1" step="0.05" data-act="click" value="${song.view.click || 0}" aria-label="Lautstärke Klick"></label></div>
        <div class="rate"><div class="hd"><b id="roundLbl">Wie war Durchgang 1?</b><span id="rateStatus"></span></div>
          <div class="btns"><button class="ok" data-act="rate" data-r="clean">Sauber</button><button data-act="rate" data-r="almost">Fast</button><button data-act="rate" data-r="shaky">Wackelig</button></div>
          <div class="dots" id="dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><p id="rateHint" aria-live="polite"></p></div>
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
          <div class="grid-info" id="gridInfo">Noch kein Track geladen.</div>${canOwn && ownReady ? '<button class="btn soft" style="width:100%;min-height:44px;margin-top:8px" data-act="own-new">Anderen Track vom Gerät laden</button>' : ''}${ownTab && song.before ? '<button class="btn soft" style="width:100%;min-height:44px;margin-top:8px" data-act="own-back">Ursprüngliches Solo zurückholen</button>' : ''}</div>
        <div><div class="label" style="margin-bottom:10px">Eigene Songs</div>
          <button class="btn soft" style="width:100%;min-height:44px" data-act="song-neu">Eigenen Song laden …</button>${song.own ? '<button class="btn soft" style="width:100%;min-height:44px;margin-top:8px" data-act="song-weg">Diesen Song vom Gerät entfernen</button>' : ''}<input type="file" id="songFile" hidden></div>
      </section>
        <div class="keys">Note antippen: hinspringen · Über Takte ziehen: Loop · <kbd>Leertaste</kbd> Play · <kbd>←</kbd><kbd>→</kbd> Takt · <kbd>A</kbd><kbd>B</kbd> Loop setzen · <kbd>L</kbd> Loop an/aus · <kbd>R</kbd> Loop-Anfang · <kbd>+</kbd><kbd>−</kbd> Tempo · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Bewerten · <kbd>F</kbd> Vollbild · <kbd>?</kbd> Alle Kürzel</div>
      </aside>
      <div class="sheet-bg" id="sheetBg" data-act="sheet-close" hidden></div>
      <div class="mini" aria-label="Spielleiste">
        <button class="play" data-act="play" aria-label="Abspielen">${I.play('var(--auf-brand)', 22)}</button>
        <div><div class="pos" id="miniPos">T.01</div><div class="sub" id="miniSub"></div></div>
        <span class="grow"></span>
        ${zoom('zoomLabel2')}
        <button class="round" data-act="max" id="miniExit" aria-label="Vollbild beenden">${I.shrink}</button>
      </div>
    </div>`;

  const root = app.querySelector('.studio');
  const onWide = () => syncUI();
  wideMQ.addEventListener('change', onWide);
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => root.querySelectorAll(sel);
  // Vor dem Schreiben nachsehen, ob ein zweites Fenster Passagen geändert hat, und sie einarbeiten statt überschreiben
  let passBasis = JSON.stringify(song.passages), reihe = Promise.resolve();
  const save = () => {
    song.updatedAt = Date.now();
    reihe = reihe.then(async () => {
      if (isOwn()) { // nie über einen inzwischen neu eingespielten Track schreiben
        const neu = await db.get('songs', own.id);
        if (!neu || neu.updatedAt === own.updatedAt) await db.put('songs', own);
      }
      const da = await db.get('songs', song.id);
      if (da && Array.isArray(da.passages) && JSON.stringify(da.passages) !== passBasis) {
        const hier = new Map(song.passages.map((p) => [p.id, p]));
        song.passages = passagenMischen(JSON.parse(passBasis), song.passages, da.passages).map((p) => { const h = hier.get(p.id); return h && h !== p ? Object.assign(h, p) : p; });
      }
      passBasis = JSON.stringify(song.passages); await db.put('songs', song);
    }).catch((e) => console.error(e));
    return reihe;
  };
  save();

  function totalBarCount() {
    return songTab.bars.length;
  }
  const currentPassage = () => engine.loop && song.passages.find((p) => p.from === engine.loop.from && p.to === engine.loop.to);

  function updateMeta() {
    const bars = totalBarCount();
    const p = currentPassage();
    $('#meta').innerHTML = p ? `${esc(p.name)} · <span class="mono">${span(p)}</span>${p.safe ? ` · sicher bis ${p.safe}` : ''}`
      : esc([song.own ? song.artist : versionOf(song.id), bars ? `${bars} Takte` : null, song.orig ? `Original ${song.orig} BPM` : target ? `Original ${target} BPM` : null].filter(Boolean).join(' · '));
  }

  // Songstruktur-Leiste
  function sectionsOrWhole() {
    const total = totalBarCount();
    const own = song.sections || [];
    const secs = own.length ? own : (total ? [{ name: 'Song', from: 1, to: total }] : []);
    return { secs, total: Math.max(total, secs.length ? secs[secs.length - 1].to : 0) };
  }
  function buildRibbon() {
    const { secs, total } = sectionsOrWhole();
    $('#ribbon').innerHTML = secs.map((s, i) => `<span class="seg-part" data-i="${i}" style="flex:${s.to - s.from + 1}">${esc(s.name)}</span>`).join('')
      + '<span class="loopbox" id="rLoop" hidden></span><span class="head" id="rHead" hidden></span>';
    $('#ribbon').dataset.total = String(total);
  }
  function paintRibbon(barFloat) {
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
    const box = $('#passages');
    if (!song.passages.length) { box.innerHTML = '<p class="muted" style="font-size:14px;margin:6px 0 0">Noch keine Passagen. Loop wählen und speichern.</p>'; return; }
    const cur = currentPassage();
    box.innerHTML = song.passages.map((p) => `<div class="passage ${p === cur ? 'on' : ''}">
        <button class="load" data-act="passage" data-id="${p.id}"><div class="n">${esc(p.name)}</div><div class="r">${span(p)}${p.safe ? ` · sicher ${p.safe}` : ''}${p.lastAt ? ' · ' + ago(p.lastAt) : ''}</div></button>
        <button class="del" data-act="del-passage" data-id="${p.id}" aria-label="Passage ${esc(p.name)} löschen">×</button>
      </div>`).join('');
  }

  // Alle Bedienelemente auf den aktuellen Stand bringen
  function syncUI() {
    const cp = currentPassage();
    $$('[data-act=tempo]').forEach((b) => {
      const t = tracks.find((x) => x.id === b.dataset.id);
      const now = !!engine.track && t === engine.track;
      const safe = !!(cp && cp.safe && cp.safe >= t.bpm);
      b.setAttribute('aria-pressed', String(now));
      b.classList.toggle('safe', safe);
      b.querySelector('small').textContent = safe ? 'sitzt' : t === tracks[tracks.length - 1] && tracks.length > 1 ? 'Orig.' : '';
    });
    $$('[data-act=band]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.b === 'own') === isOwn())));
    $$('[data-act=countin]').forEach((b) => b.setAttribute('aria-pressed', String(engine.countIn)));
    $$('.tbtn[data-act=loop]').forEach((b) => b.setAttribute('aria-pressed', String(!!engine.loop)));
    $$('.switch[data-act=loop]').forEach((b) => b.setAttribute('aria-checked', String(!!engine.loop)));
    const zl = `${Math.round(song.view.zoom * 100)}%`;
    $$('#zoomLabel, #zoomLabel2').forEach((el) => { el.textContent = zl; });
    root.classList.toggle('max', !!song.view.max);
    root.classList.toggle('with-mini', !!song.view.max);
    $('#miniExit').hidden = !song.view.max;
    $('#miniSub').textContent = [engine.track ? `${engine.track.bpm} BPM` : null, engine.loop ? `Loop ${engine.loop.from}–${engine.loop.to}` : null].filter(Boolean).join(' · ');
    {
      $('#bpmR').innerHTML = `${engine.track ? engine.track.bpm : '–'}<small>BPM</small>`;
      $('#lf').textContent = `T.${pad2(loopFrom)}`;
      $('#lt').textContent = `T.${pad2(loopTo)}`;
      $('#liA').textContent = `T.${pad2(loopFrom)}`;
      $('#liB').textContent = `T.${pad2(loopTo)}`;
      $('#loopInfo').classList.toggle('on', !!engine.loop);
      $('#sheet').hidden = !sheetOpen && !wideMQ.matches;
      $('#sheetBg').hidden = !sheetOpen;
      $('#roundLbl').textContent = `Wie war Durchgang ${round}?`;
      $('#rateStatus').textContent = rateStatus;
      const n = cp && engine.track && cp.streak && cp.streak.bpm === engine.track.bpm ? Math.min(CLEAN, cp.streak.n) : 0;
      $$('#dots i').forEach((d, i) => d.classList.toggle('on', i < n));
      const top = engine.track && tracks[tracks.length - 1] === engine.track;
      $('#rateHint').textContent = !cp ? 'Wähle eine Passage, dann zählt PLAY 01 deine sauberen Durchgänge.'
        : n >= CLEAN ? (top ? 'Das sitzt im Originaltempo. Zeit für eine Aufnahme.' : 'Dieses Tempo sitzt.')
          : n ? `Noch ${CLEAN - n} sauber, dann sitzt dieses Tempo.` : `${['', '', '', '', '', 'Fünf'][CLEAN]} saubere Durchgänge${top ? ', dann sitzt es.' : ', dann wird es schneller.'}`;
      if (engine.track) {
        const t = engine.track;
        $('#gridInfo').innerHTML = `Takt 1 bei ${(t.offset || 0).toFixed(2).replace('.', ',')} s<br>${bpb}/4 · ${t.bpm} BPM · ${esc(t.name)}`;
      }
      renderPassages();
      updateMeta();
    }
  }

  let trackError = '';
  async function selectTrack(track) {
    trackError = '';
    const ld = $('#loading');
    if (ld) ld.textContent = 'lädt …';
    try {
      if (id === SCIENTIST_ID) {
        const sampleRate = 8000;
        const duration = bpb * 60 * song.tab.bars.length / track.bpm + 0.25;
        const buf = new AudioBuffer({ length: Math.ceil(duration * sampleRate), numberOfChannels: 1, sampleRate });
        if (!alive) return;
        engine.setTrack(track, buf);
        engine.setVolume(song.view.vol ?? 1);
        engine.setClick((song.view.click || 0) * 1.4);
        song.lastTrackId = track.id;
        save();
        if (ld) ld.textContent = '';
        buildRibbon();
        syncUI();
        return;
      }
      let file = await db.get('files', track.fileId);
      if (!file && song.own) { if (ld) ld.textContent = 'Track fehlt'; trackError = 'Der Backing-Track fehlt auf diesem Gerät. Lade die Song-Datei noch einmal.'; toast(trackError); return; }
      if (!file) { // vom Gerät gelöscht, zum Beispiel bei wenig Speicher: neu holen
        toast('Der Backing-Track fehlt auf diesem Gerät und wird neu geladen …');
        await seedPack();
        if (!alive) return;
        file = await db.get('files', track.fileId);
        if (!file && isOwn()) { // die Band bekommt beim Laden neue Dateien
          const neu = await db.get('songs', bandId(id)), t = neu && neu.tracks.find((x) => x.bpm === track.bpm);
          if (t && (await db.get('files', t.fileId))) { route(); return; }
        }
        if (!alive) return;
        if (!file) { if (ld) ld.textContent = 'Track fehlt'; trackError = 'Der Backing-Track ließ sich nicht neu laden. Prüfe die Verbindung und den freien Speicher und öffne den Song dann noch einmal.'; toast(trackError); return; }
      }
      const full = await engine.decode(track.fileId, file.data);
      const buf = track.cut ? fitBuffer(full, track, bpb) : full;
      if (!alive) return;
      engine.setTrack(track, buf);
      engine.setVolume(song.view.vol ?? 1);
      engine.setClick((song.view.click || 0) * 1.4);
      song.lastTrackId = track.id;
      save();
      if (ld) ld.textContent = '';
      buildRibbon();
      syncUI();
    } catch (e) {
      console.error(e);
      if (ld) ld.textContent = 'Datei nicht lesbar';
      trackError = `Der Track „${track.name}“ lässt sich auf diesem Gerät nicht öffnen (${e && (e.name || e.message) || 'unbekannt'}).`;
      if (alive) toast(trackError);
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

  // Bewertung: fünf saubere Durchgänge in Folge = Tempo sicher, weiter zur nächsten Stufe
  function rate(r) {
    const p = currentPassage();
    if (!engine.track) return;
    if (!p) { toast('Speichere den Loop als Passage – dann merkt sich PLAY 01 deine Bewertung.'); return; }
    const bpm = engine.track.bpm;
    p.ratings = (p.ratings || []).slice(-199);
    p.ratings.push({ t: Date.now(), bpm, r });
    p.streak = p.streak && p.streak.bpm === bpm ? p.streak : { bpm, n: 0 };
    if (r === 'clean') p.streak.n += 1;
    if (r === 'shaky') p.streak.n = 0;
    if (r === 'clean' && p.streak.n >= CLEAN) {
      const first = !p.safe || bpm > p.safe;
      if (first) {
        p.safe = bpm;
        p.hist = (p.hist || []).concat({ d: stats.dayKey(), bpm });
      }
      const up = tracks.find((t) => t.bpm > bpm);
      if (up) selectTrack(up);
      rateStatus = `${bpm} BPM sicher ✓`;
      toast(up ? `${p.name} sitzt bei ${bpm} BPM. Weiter mit ${up.bpm}.` : `${p.name} sitzt bei ${bpm} BPM, dem höchsten Tempo!`);
    } else if (r === 'clean') rateStatus = `sauber ${p.streak.n}/${CLEAN}`;
    else if (r === 'almost') rateStatus = 'fast · gespeichert';
    else rateStatus = 'wackelig · Serie neu';
    p.lastAt = Date.now();
    save();
    syncUI();
  }

  function mountTab() {
    if (follow) { follow.destroy(); follow = null; }
    const box = $('#tab');
    box.innerHTML = '';
    const total = bpb * 8;
    {
      follow = createTabPlayer(box, songTab, {
        total, zoom: song.view.zoom, sections: song.sections || [],
        onSeek: (bar, ev) => {
          if (!engine.track) return;
          if (engine.loop && (bar < engine.loop.from || bar >= engine.loop.to + 1)) { toast('Der Takt liegt außerhalb des Loops. Mit L schaltest du den Loop aus.'); return; }
          engine.restartFrom(barToTime(bar, engine.track, bpb), { countIn: false });
          // Im Stand die angetippte Note kurz vorspielen
          if (ev && !engine.playing && engine.guide) {
            const ctx = engine.ensure();
            engine.guide.connect(ctx, engine.out);
            engine.guide.gain.gain.value = Math.max(0.5, engine.guide.level);
            engine.guide.strike(ev, ctx.currentTime + 0.02, Math.max(0.5, (ev.d / total) * (bpb * 60) / engine.track.bpm));
          }
        },
        onLoop: (from, to, extend) => {
          if (extend && engine.loop) { from = Math.min(from, engine.loop.from); to = Math.max(to, engine.loop.to); }
          if (engine.loop && engine.loop.from === from && engine.loop.to === to) { applyLoop(false); return; }
          loopFrom = from;
          loopTo = to;
          applyLoop(true);
        }
      });
      engine.guide = new Guide(songTab, total);
      engine.guide.setLevel(song.view.guide || 0);
    }
    follow.setLoop(engine.loop);
    if (engine.loop) follow.showBar(engine.loop.from);
  }
  function setZoom(z) {
    song.view.zoom = clampZoom(z);
    save();
    syncUI();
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
      case 'play': if (engine.track) engine.toggle(); else if (trackError) toast(trackError); else if (tracks.length) toast('Der Track wird noch geöffnet. Einen Moment, dann noch einmal Play.'); else { toast('Der Backing-Track fehlt noch und wird jetzt geladen …'); if (!tracks.length) seedPack().then((ok) => { if (!alive) return; if (ok) route(); else toast('Der Track ließ sich nicht laden. Prüfe die Verbindung.'); }); } break;
      case 'prev': if (engine.track) engine.seekBar(Math.max(1, bar() - 1)); break;
      case 'next': if (engine.track) engine.seekBar(Math.min(totalBarCount() || 999, bar() + 1)); break;
      case 'band': {
        if (b.dataset.b === 'own' && !ownReady) { getExtra(); break; }
        if ((b.dataset.b === 'own') === isOwn()) break;
        const bpm = engine.track ? engine.track.bpm : 0;
        song.view.band = b.dataset.b;
        tracks = sortTracks(isOwn() ? own.tracks : song.tracks);
        $('.tempo').innerHTML = tempoBtns();
        // Gleiche Stelle, nächstliegendes Tempo
        const t = tracks.reduce((x, y) => (!x || Math.abs(y.bpm - bpm) < Math.abs(x.bpm - bpm) ? y : x), null);
        syncUI();
        if (t) selectTrack(t);
        break;
      }
      case 'tempo': { const t = tracks.find((x) => x.id === b.dataset.id); if (t && t !== engine.track) selectTrack(t); break; }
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
        const name = prompt('Name der Passage', loopFrom === loopTo ? `Takt ${loopFrom}` : `Takt ${loopFrom}–${loopTo}`);
        if (!name) break;
        song.passages.push({ id: db.uid(), name: name.trim(), from: loopFrom, to: loopTo, lastAt: Date.now() });
        song.passages.sort((x, y) => x.from - y.from);
        save();
        if (!engine.loop) applyLoop(true);
        syncUI();
        toast('Passage gespeichert');
        break;
      }
      case 'own-new': $('#ownFile').click(); break;
      case 'song-neu': $('#songFile').click(); break;
      case 'song-weg':
        if (!confirm(`„${song.title}“ mit Tab, Tracks und Passagen von diesem Gerät entfernen?`)) break;
        engine.pause(); cleanup(); cleanup = null; // erst abbauen, sonst speichert das Studio den Song wieder
        reihe.then(() => removeSong(id)).then(() => { localStorage.removeItem('riff.punkt'); toast('Der Song ist entfernt.'); location.hash = '#/studio'; });
        break;
      case 'extra': getExtra(); break;
      case 'own-back': engine.pause(); restoreTab(id).then(() => { toast('Das ursprüngliche Solo ist zurück.'); if (alive) route(); }); break;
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
      default: break;
    }
  });
  {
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
    if (act === 'guide') { song.view.guide = Number(e.target.value); if (engine.guide) engine.guide.setLevel(song.view.guide); save(); }
    if (act === 'click') {
      song.view.click = Number(e.target.value);
      engine.ensure();
      engine.metronome = song.view.click > 0;
      engine.setClick(song.view.click * 1.4);
      save();
    }
  });

  const curBar = () => Math.max(1, Math.floor(engine.currentBar() + 1e-6));
  function stepTempo(dir) {
    if (!engine.track || tracks.length < 2) return;
    const i = tracks.findIndex((t) => t.id === engine.track.id);
    const t = tracks[Math.max(0, Math.min(tracks.length - 1, i + dir))];
    if (t && t !== engine.track) selectTrack(t);
  }
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const ae = document.activeElement;
    if (ae && (/SELECT|TEXTAREA/.test(ae.tagName) || (ae.tagName === 'INPUT' && ae.type !== 'range'))) return;
    const k = e.key;
    if (k === 'f' || k === 'F') { song.view.max = !song.view.max; save(); syncUI(); return; }
    if (k === 'Escape') { if (sheetOpen) { sheetOpen = false; syncUI(); } else if (song.view.max) { song.view.max = false; save(); syncUI(); } return; }
    if (['1', '2', '3'].includes(k)) { rate({ 1: 'clean', 2: 'almost', 3: 'shaky' }[k]); return; }
    if (k === '?') { e.preventDefault(); kuerzel([['Leertaste', 'Abspielen und anhalten'], ['← →', 'Einen Takt zurück oder vor'], ['A', 'Loop-Start auf diesen Takt'], ['B', 'Loop-Ende auf diesen Takt'], ['L', 'Loop an oder aus'], ['R', 'Zum Loop-Anfang, sonst zum Taktanfang'], ['+ −', 'Tempo schneller oder langsamer'], ['1 2 3', 'Durchgang bewerten: sauber, fast, wackelig'], ['F', 'Vollansicht der Tab'], ['Esc', 'Vollansicht oder Fenster schließen']]); return; }
    if (!engine.track) return;
    const restart = () => {
      const tgt = engine.loop ? engine.loop.from : curBar();
      engine.restartFrom(barToTime(tgt, engine.track, bpb), { countIn: engine.countIn });
    };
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
    if (playing && !engine.inCountIn()) stats.addPractice(dt, 'song');
    $$('[data-act=play]').forEach((pb) => {
      if (pb.dataset.state !== String(playing)) {
        pb.dataset.state = String(playing);
        const big = pb.closest('.mini') ? 22 : 32;
        pb.innerHTML = playing ? I.pause('var(--auf-brand)', big) : I.play('var(--auf-brand)', big);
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
    {
      $('#pos').innerHTML = counting ? 'Einz.' : `T.${pad2(bar)}<small>·${beat}</small>`;
      $('#time').textContent = `${formatTime(pos)} / ${formatTime(engine.duration)}`;
      paintRibbon(counting ? 0 : barF);
      if (engine.loop && playing && !counting) {
        if (prevBar && bar < prevBar) { round++; $('#roundLbl').textContent = `Wie war Durchgang ${round}?`; }
        prevBar = bar;
      }
    }
    $('#miniPos').innerHTML = counting ? 'Einz.' : `T.${pad2(bar)}<small>·${beat}</small>`;
    if (follow) follow.setPosition(counting ? null : barF, playing);
  }
  raf = requestAnimationFrame(tick);

  // Liegt verschlüsselt in der App: mit Code sofort laden, sonst erst zum Codefeld
  let getting = false;
  async function getExtra() {
    if (!extraKey()) { toast('Gib einmal den Code ein, dann wird alles automatisch geladen.'); location.hash = '#/einstellungen?code=1'; return; }
    if (getting) return;
    getting = true; engine.pause(); toast('Wird geladen …');
    const ok = await seedExtra(id);
    getting = false;
    if (!alive) return;
    if (ok) { toast('Ist eingestellt.'); route(); } else toast('Das hat nicht geklappt. Prüfe die Verbindung und versuch es noch einmal.');
  }
  if ($('#ownFile')) $('#ownFile').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    engine.pause(); toast(ownTab ? 'Deine Tab wird eingespielt …' : 'Dein Track wird eingespielt …');
    try {
      await importTrack(f, id);
      if (!ownTab) {
        song.view.band = 'own';
        const da = await db.get('songs', id);
        await db.put('songs', { ...da, view: { ...(da.view || {}), band: 'own' } });
      }
      // Wurde die Seite während der Dateiauswahl neu aufgebaut, trotzdem den neuen Stand zeigen
      if (!alive && !location.hash.startsWith(`#/song/${id}/`)) return;
      toast(ownTab ? 'Deine Tab ist eingestellt.' : 'Dein Track ist eingestellt.'); route();
    } catch (x) { toast(x.plain ? x.message : 'Das hat nicht geklappt. Ist auf dem Gerät noch genug Speicher frei?'); }
  };
  $('#songFile').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    engine.pause(); toast('Der Song wird geladen …');
    try {
      const neu = await importSong(f);
      toast('Der Song ist da.');
      if (location.hash.startsWith(`#/song/${neu}/`)) route(); else location.hash = `#/song/${neu}/ueben`;
    } catch (x) { toast(x.plain ? x.message : 'Das hat nicht geklappt. Ist auf dem Gerät noch genug Speicher frei?'); }
  };
  $('.ver-pick select').onchange = (e) => { location.hash = `#/song/${e.target.value}/ueben`; };
  mountTab();

  buildRibbon();
  syncUI();
  const wantBpm = Number(params.get('bpm')) || 0;
  const start = (wantBpm && tracks.find((t) => t.bpm === wantBpm)) || tracks.find((t) => t.id === song.lastTrackId) || tracks[tracks.length - 1];
  if (start) {
    selectTrack(start).then(() => {
      let p = passageId && song.passages.find((x) => x.id === passageId);
      const from = Math.floor(Number(params.get('von')));
      const to = Math.floor(Number(params.get('bis')));
      if (!p && from >= 1 && to >= from && to < 1000) { // Session aus dem Trainingsplan: Takte als Passage anlegen
        p = song.passages.find((x) => x.from === from && x.to === to);
        if (!p) {
          p = { id: db.uid(), name: (params.get('name') || (from === to ? `Takt ${from}` : `Takt ${from}–${to}`)).slice(0, 40), from, to };
          song.passages.push(p);
          song.passages.sort((x, y) => x.from - y.from);
        }
      }
      if (p) { loadPassage(p); return; }
      if (from >= 1 || wantBpm || !alive) return;
      const alt = punkt(); // dort weiter, wo die letzte Sitzung aufgehört hat
      if (!alt || alt.id !== id) return;
      const ganz = totalBarCount() || 999;
      if (alt.loop && alt.from >= 1 && alt.to >= alt.from && alt.to <= ganz) { loopFrom = alt.from; loopTo = alt.to; applyLoop(true); }
      if (alt.bar > 1 && alt.bar <= ganz) engine.seekBar(alt.bar);
      syncUI(); toast(`Weiter ab Takt ${alt.bar}.`);
    });
  }
  // Übungsstelle: Takt und Loop. Passagen und sichere Tempi werden ohnehin sofort gespeichert
  const merke = () => {
    if (!engine.track) return false;
    const bar = Math.min(totalBarCount() || 999, curBar()), da = bar > 1 || !!engine.loop;
    try { if (da) localStorage.setItem('riff.punkt', JSON.stringify({ id, bar, loop: !!engine.loop, from: loopFrom, to: loopTo, at: Date.now() })); else if ((punkt() || {}).id === id) localStorage.removeItem('riff.punkt'); } catch (e) { /* voll oder gesperrt */ }
    return da;
  };
  const weg = () => { if (document.hidden) merke(); };
  window.addEventListener('pagehide', merke); document.addEventListener('visibilitychange', weg);
  window.WER.halte = () => { const d = merke(); engine.pause(); stats.flush(); return d; };

  cleanup = () => {
    merke(); window.removeEventListener('pagehide', merke); document.removeEventListener('visibilitychange', weg); window.WER.halte = null;
    alive = false;
    cancelAnimationFrame(raf);
    stats.flush();
    document.removeEventListener('keydown', onKey);
    wideMQ.removeEventListener('change', onWide);
    engine.pause();
    engine.guide = null;
    try {
      if (follow) follow.destroy();
    } catch (err) { console.warn(err); }
  };
}

// ---------- Start ----------
window.addEventListener('pagehide', () => stats.flush());
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
route();
seedPack().then((changed) => { if (changed && !engine.playing && (app.querySelector('.ph-lock') || (location.hash || '#/home').match(/^#\/(home|heute|studio|song\/.*)?$/))) route(); });
