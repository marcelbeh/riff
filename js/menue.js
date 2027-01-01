// Menü der Gitarre: die Übersicht „Werkzeuge“, die Songliste und der Weg zurück von Unterseiten.
import { importSong } from './eigen.js';
import { VERSIONS, packKey } from './pack.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (d) => `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const SCHLUESSEL = '<path d="M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.770-3.770a6 6 0 0 1-7.940 7.940l-6.910 6.910a2.120 2.120 0 0 1-3-3l6.910-6.910a6 6 0 0 1 7.940-7.940z"/>';
const PFEIL = ic('<path d="M9 5l7 7-7 7"/>');
const BILD = {
  stimmen: ic('<path d="M4 18a8 8 0 0 1 16 0M12 18l3.500-6.500"/><circle cx="12" cy="18" r="1.200"/>'),
  metronom: ic('<path d="M8 21h8l-2.500-17h-3zM12 15l5-9M7.500 16h9"/>'),
  sound: ic('<path d="M5 20v-6M5 10V4M12 20v-9M12 7V4M19 20v-4M19 12V4M3 14h4M10 7h4M17 16h4"/>'),
  akkorde: ic('<path d="M5 4h14M5 4v16M9.700 4v16M14.300 4v16M19 4v16M5 9.300h14M5 14.700h14"/><circle cx="9.700" cy="12" r="1.700" fill="currentColor"/><circle cx="14.300" cy="6.700" r="1.700" fill="currentColor"/>'),
  skalen: ic('<path d="M4 20v-4M8 20v-7M12 20v-10M16 20V7M20 20V4"/>'),
  brett: ic('<path d="M3 6h18M3 12h18M3 18h18M8 4v16M15 4v16"/><circle cx="11.500" cy="12" r="1.800" fill="currentColor"/>'),
  song: ic('<path d="M9 18V6l11-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>'),
  takte: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14M15 5v14"/>'),
  schloss: ic('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  play: ic('<path d="M8 5v14l11-7z" fill="currentColor"/>')
};
const zeile = (href, bild, t, s, rechts = '') => `<a class="card mz" href="${href}">${BILD[bild]}<span><b>${esc(t)}</b><small>${esc(s)}</small></span>${rechts ? `<em>${esc(rechts)}</em>` : ''}${PFEIL}</a>`;
const gruppe = (t, rows) => `<section class="mz-g"><h2>${esc(t)}</h2><div class="mz-l">${rows.join('')}</div></section>`;
// Weg zurück zur Übersicht, steht über dem Titel jeder Unterseite
export const zur = (href, name) => `<a class="mz-zur" href="${href}"><span aria-hidden="true">‹</span> ${name}</a>`;

export function renderWerkzeuge(main) {
  const ref = (tab) => `reference.html?von=gitarre&tab=${tab}`;
  main.innerHTML = `<div class="wrap mz-w"><div class="page-head"><div><h1>Werkzeuge</h1><div class="sub">Was du beim Spielen zur Hand haben willst</div></div></div>
    ${gruppe('Vor dem Spielen', [zeile('#/tools', 'stimmen', 'Stimmgerät', 'Dazu der Bending-Check'), zeile('#/tools?metronom', 'metronom', 'Metronom', 'Klick in deinem Tempo'), zeile('#/sound', 'sound', 'Sound', 'ToneX-Werte für Clean und Lead')])}
    ${gruppe('Nachschlagen', [zeile(ref('akkorde'), 'akkorde', 'Akkorde', 'Griffe für jeden Grundton'), zeile(ref('skalen'), 'skalen', 'Skalen', 'Mit allen Positionen'), zeile(ref('brett'), 'brett', 'Griffbrett', 'Jeder Ton auf jeder Saite')])}</div>`;
}

// alle: freigeschaltete feste Versionen, eigene: selbst geladene Songs
export function renderSongs(main, alle, eigene, toast) {
  const link = (id) => `#/song/${encodeURIComponent(id)}/ueben`;
  const name = (v) => v.song || 'Slow Dancing in a Burning Room';
  const last = [...alle, ...eigene].filter((s) => s.lastOpenedAt).sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)[0];
  const lv = last && VERSIONS.find((v) => v.id === last.id);
  const fest = (v) => { const da = alle.some((s) => s.id === v.id && s.tab); return zeile(link(v.id), da ? 'song' : 'schloss', v.song || v.name, v.sub, da ? '' : packKey() ? 'Lädt noch' : 'Mit Code'); };
  const songs = [...new Set(VERSIONS.map(name))];
  main.innerHTML = `<div class="wrap mz-w"><div class="page-head"><div><h1>Songs</h1><div class="sub">Such dir aus, was du spielen willst</div></div></div>
    ${last ? `<div class="mz-l">${zeile(link(last.id), 'play', 'Zuletzt gespielt', lv ? (lv.song ? lv.song : `${name(lv)}, ${lv.name}`) : last.title).replace('card mz', 'card mz mz-jetzt')}</div>` : ''}
    ${songs.map((n) => { const l = VERSIONS.filter((v) => name(v) === n); return l.length > 1 ? gruppe(n, [...l.map(fest), zeile('#/abschnitte', 'takte', 'Songabschnitte', 'Alle 132 Takte im Überblick')]) : ''; }).join('')}
    ${gruppe('Weitere Songs', VERSIONS.filter((v) => v.song).map(fest))}
    ${gruppe('Eigene Songs', [...eigene.map((s) => zeile(link(s.id), 'song', s.title, s.artist || 'Selbst geladen')), '<button type="button" class="btn soft mz-neu">Eigenen Song laden …</button><input type="file" id="mzFile" hidden>'])}</div>`;
  const file = main.querySelector('#mzFile');
  main.querySelector('.mz-neu').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0]; file.value = '';
    if (!f) return;
    toast('Der Song wird geladen …');
    try { const id = await importSong(f); toast('Der Song ist da.'); location.hash = link(id); } catch (x) { toast(x.plain ? x.message : 'Das hat nicht geklappt. Ist auf dem Gerät noch genug Speicher frei?'); }
  };
}
