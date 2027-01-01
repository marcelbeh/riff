// Riffs & Licks: ausschließlich vollständige Licks, die über „Slow Dancing in a Burning Room“ funktionieren.
import * as db from './db.js';
import { SDIABR } from './bootcamp.js';
import { LICKS } from './licks.js';
import { Guitar } from './synth.js';
import { packKey } from './pack.js';
import { mountPhrase } from './phrase.js';
import { halsCard } from './hals.js';
import { ohrLink } from './ohr.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'riff.licks';
const LEVEL = { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer' };
const JAMS = [[2, 'C♯m · A · E', 'Intro'], [14, 'B · C♯m7 · A', 'Badd11-Teil'], [20, 'C♯m · A · E', 'Lead-Teil']];
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

const TEILE = [['licks', 'Licks', '#/pentatonik'], ['hals', 'Hals-Trainer', '#/pentatonik?hals'], ['ohr', 'Gehör', '#/pentatonik?ohr']];
const kopf = (teil) => `<div class="page-head"><div><h1>Trainieren</h1><div class="sub">Kurze Übungen für Finger, Griffbrett und Ohren</div></div></div>
    <nav class="seg tool-tabs tr-teile" aria-label="Was willst du trainieren?">${TEILE.map(([k, n, h]) => `<a href="${h}" ${k === teil ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;

export function renderPenta(main, { getCtx, teil = 'licks' }) {
  if (teil !== 'licks') { main.innerHTML = `<div class="wrap sc">${kopf(teil)}${teil === 'hals' ? halsCard() : ohrLink()}</div>`; return () => {}; }
  const guitar = new Guitar(getCtx);
  let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { done = {}; }
  let level = 0;
  let open = (LICKS.find((l) => !done[l.id]) || LICKS[0]).id;
  let ph = null;
  let jam = null; // { audio, url, timer, bar }

  function stopJam() {
    if (!jam) return;
    clearInterval(jam.timer); jam.audio.pause(); URL.revokeObjectURL(jam.url); jam = null;
    main.querySelectorAll('[data-jam]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    const m = main.querySelector('#ptMsg'); if (m) m.textContent = '';
  }
  async function startJam(bar) {
    const same = jam && jam.bar === bar;
    stopJam();
    if (same) return;
    if (ph) ph.stop();
    const msg = main.querySelector('#ptMsg');
    const s = await db.get('songs', SDIABR);
    const tr = s && (s.tracks || [])[0];
    const f = tr && await db.get('files', tr.fileId);
    if (!f) { msg.textContent = packKey() ? 'Der Track wird noch geladen. Versuch es gleich noch einmal.' : 'Der Track ist geschützt. Gib in den Einstellungen einmal deinen Code ein.'; return; }
    const url = URL.createObjectURL(new Blob([f.data], { type: f.type || 'audio/mpeg' }));
    const audio = new Audio(url);
    const sec = 240 / tr.bpm;
    const a = (tr.offset || 0) + (bar - 1) * sec;
    audio.currentTime = a;
    try { await audio.play(); } catch (e) { msg.textContent = 'Der Browser hat den Ton blockiert. Tipp noch einmal.'; return; }
    jam = { audio, url, bar, timer: setInterval(() => { if (audio.currentTime >= a + 4 * sec) audio.currentTime -= 4 * sec; }, 20) };
    main.querySelector(`[data-jam="${bar}"]`).setAttribute('aria-pressed', 'true');
    msg.textContent = `Takte ${bar} bis ${bar + 3} laufen im Kreis, ${tr.bpm} BPM. Spiel dein Lick darüber. Noch einmal tippen zum Stoppen.`;
  }

  function list() {
    if (ph) { ph.destroy(); ph = null; }
    const L = LICKS.filter((l) => !level || l.level === level);
    main.querySelector('#lk').innerHTML = L.map((l) => {
      const on = l.id === open;
      return `<article class="lk ${on ? 'open' : ''} ${done[l.id] ? 'ok' : ''}">
        <button class="lk-h" data-open="${l.id}" aria-expanded="${on}"><span class="sc-nr">${done[l.id] ? CHECK : LICKS.indexOf(l) + 1}</span><span class="lk-t"><b>${esc(l.name)}</b><span>${esc(l.where)}</span></span><span class="lk-l">${LEVEL[l.level]}</span></button>
        ${on ? `<div class="lk-b"><div id="ph"></div><dl class="wie two"><div><dt>Wie</dt><dd>${esc(l.how)}</dd></div><div><dt>Warum es passt</dt><dd>${esc(l.why)}</dd></div></dl>
          <div class="lk-f"><button class="btn" data-done="${l.id}" aria-pressed="${!!done[l.id]}">${done[l.id] ? 'Sitzt. Markierung entfernen' : 'Als „sitzt“ markieren'}</button>${l.from ? `<a class="btn" href="#/song/${SDIABR}/ueben?von=${l.from}&bis=${l.to}&bpm=50&name=${encodeURIComponent(l.name)}">Im Practice Studio</a>` : ''}</div></div>` : ''}
      </article>`;
    }).join('');
    const l = L.find((x) => x.id === open);
    if (l) ph = mountPhrase(main.querySelector('#ph'), l.bars, { guitar, tempi: [l.level === 3 ? 40 : 45] });
    main.querySelector('#lkN').textContent = `${LICKS.filter((x) => done[x.id]).length} von ${LICKS.length} sitzen`;
  }

  main.innerHTML = `<div class="wrap sc">
    ${kopf('licks')}
    <h2 class="tr-h">Riffs &amp; Licks</h2><p class="muted tr-sub">${LICKS.length} vollständige Licks für „Slow Dancing in a Burning Room“. Jedes dauert zwei Takte.</p>
    <div class="lk-bar"><div class="seg" role="group" aria-label="Schwierigkeit">${[[0, 'Alle'], [1, 'Leicht'], [2, 'Mittel'], [3, 'Schwer']].map(([k, n]) => `<button data-l="${k}" aria-pressed="${k === level}">${n}</button>`).join('')}</div><span id="lkN" aria-live="polite"></span></div>
    <div id="lk" class="lk-list"></div>
    <section class="lk-jam"><h2>Über den Studio-Track spielen</h2><p>Wenn ein Lick sitzt, probier es hier. Vier Takte laufen im Kreis.</p>
      <div>${JAMS.map(([b, c, n]) => `<button data-jam="${b}" aria-pressed="false"><b>${n}</b><span>${c}</span></button>`).join('')}</div><p id="ptMsg" role="status"></p></section>
  </div>`;
  main.querySelector('.sc').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.open) { open = open === b.dataset.open ? '' : b.dataset.open; list(); const h = main.querySelector(`[data-open="${b.dataset.open}"]`); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'nearest' }); }
    if (b.dataset.l) { level = Number(b.dataset.l); main.querySelectorAll('[data-l]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); const L = LICKS.filter((l) => !level || l.level === level); if (!L.some((l) => l.id === open)) open = L[0].id; list(); }
    if (b.dataset.done) { done[b.dataset.done] = !done[b.dataset.done]; try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (x) { /* privat */ } list(); }
    if (b.dataset.jam) startJam(Number(b.dataset.jam));
    if (b.dataset.a === 'play') stopJam();
  });
  list();
  return () => { stopJam(); if (ph) ph.destroy(); guitar.stop(); };
}
