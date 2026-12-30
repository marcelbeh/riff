// Alle Tabs und Backing-Tracks liegen verschlüsselt im öffentlichen Repo.
// Der Schlüssel steckt im Freischalt-Link und bleibt nur auf dem Gerät.
import * as db from './db.js';
import { importTrack, OWN_TABS, bandId } from './eigen.js';
const KEY = 'riff.key';
const KEY2 = 'riff.key2'; // zweiter Code: eigene Pakete (Solo-Fragmente, PLAY-01-Band der Kurzfassung) in content/extra
// name: eindeutige Bezeichnung, sub: Inhalt bzw. Herkunft der Tab
export const VERSIONS = [
  { id: 'sdiabr', name: 'Andy Hillier', sub: 'Kurzfassung' },
  { id: 'sdiabr-take2', name: 'Take 2', sub: 'Emanuel Hedberg' },
  { id: 'sdiabr-solo', name: 'Solo', sub: 'Mitte des Songs' },
  { id: 'sdiabr-rhythmus', name: 'iSlash', sub: 'Rhythmusgitarre' },
  { id: 'sdiabr-zero', name: 'Zero2Hero', sub: 'Kompletter Song' },
  { id: 'the-scientist', name: 'The Scientist', sub: 'Coldplay · Melodie', song: 'The Scientist' } // song: eigener Songtitel, sonst Slow Dancing
];
export const packKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
export const extraKey = () => { try { return localStorage.getItem(KEY2) || ''; } catch (e) { return ''; } };
export const unlockLink = () => `${location.origin}${location.pathname}#/frei/${[packKey(), extraKey()].filter(Boolean).join('.')}`;

// Fehlen Taktnummern oder Akkordliste, ergänzt sie die App. Ohne Nummern stehen Markierung und Mitspiel-Gitarre still.
// Gilt auch beim Öffnen: Eine ältere App-Version kann den Song ohne Nummern gespeichert haben
export const mitTakten = (tab) => (tab && tab.bars.some((b) => !b.bar) ? { ...tab, bars: tab.bars.map((b, i) => ({ ch: [], fit: 0, ...b, bar: i + 1 })) } : tab);

async function open(code, url) {
  const raw = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw Object.assign(new Error('Netz'), { net: true });
  const data = await r.arrayBuffer();
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
}
const manifest = async (code, dir = 'pack') => JSON.parse(new TextDecoder().decode(await open(code, `content/${dir}/index.bin`)));

// Code oder ganzer Link. Ergebnis: 'ok', 'falsch' oder 'netz'
export async function unlock(text) {
  const codes = String(text || '').trim().split('/').pop().split('.'); // ein Link kann beide Codes tragen
  if (codes.length > 2 || codes.some((c) => !/^[\w-]{22}$/.test(c))) return 'falsch';
  for (const code of codes) {
    let slot = '';
    for (const [key, dir] of [[KEY, 'pack'], [KEY2, 'extra']]) {
      if (slot) break;
      try { await manifest(code, dir); slot = key; } catch (e) { if (e.net || e instanceof TypeError) return 'netz'; }
    }
    if (!slot) return 'falsch';
    try { localStorage.setItem(slot, code); } catch (e) { /* privat */ }
  }
  return 'ok';
}

// Liegen alle Audiodateien dieser Tracks noch auf dem Gerät? Der Browser kann sie bei wenig Speicher löschen
const komplett = async (tracks) => { const da = new Set(await db.keys('files')); return (tracks || []).every((t) => da.has(t.fileId)); };

// Eigene Pakete laden und einstellen. Was schon da ist, bleibt; only: nur dieser Song, auch wenn er zurückgesetzt wurde
const DONE = 'riff.extra';
const done = () => { try { return JSON.parse(localStorage.getItem(DONE)) || []; } catch (e) { return []; } };
export async function seedExtra(only) {
  const code = extraKey();
  if (!code) return false;
  let changed = false;
  let list; try { list = await manifest(code, 'extra'); } catch (e) { return false; }
  for (const x of list) {
    const alteBand = OWN_TABS.includes(x.song) ? null : await db.get('songs', bandId(x.song));
    // Mitgelieferte Band, deren Dateien verschwunden sind: neu laden. Selbst geladene Tracks haben einen anderen Titel und bleiben
    const kaputt = !!alteBand && alteBand.title === 'PLAY 01 Band' && !(await komplett(alteBand.tracks));
    if (only ? x.song !== only : done().includes(x.id) && !kaputt) continue;
    const base = await db.get('songs', x.song);
    if (!base || !base.tab) continue; // erst die Grundfassung
    const band = alteBand;
    // ersetzt: ein früher mitgelieferter Track mit diesem Namen wird ausgetauscht, selbst geladene Tracks bleiben
    const alt = band && band.tracks.length && x.ersetzt && band.tracks.every((t) => [].concat(x.ersetzt).some((n) => String(t.name).startsWith(n)));
    try {
      if (!(base.before && OWN_TABS.includes(x.song)) && (!(band && band.tracks.length) || alt || kaputt)) {
        await importTrack(new Blob([await open(code, `content/extra/${x.src}`)]), x.song);
        if (!OWN_TABS.includes(x.song) && !kaputt) { const s = await db.get('songs', x.song); await db.put('songs', { ...s, view: { ...(s.view || {}), band: 'own' } }); }
        changed = true;
      }
      localStorage.setItem(DONE, JSON.stringify([...new Set([...done(), x.id])]));
    } catch (e) { console.warn('Paket', e); }
  }
  return changed;
}

// Wie viele freigeschaltete Songs liegen noch nicht vollständig auf dem Gerät? Ohne Netz zählt, was die App fest kennt
export async function offen() {
  const code = packKey(); if (!code) return 0;
  const [songs, dateien] = [new Map((await db.getAll('songs')).map((s) => [s.id, s])), new Set(await db.keys('files'))];
  let soll; try { soll = await Promise.race([manifest(code), new Promise((ja, nein) => setTimeout(nein, 6000))]); } catch (e) { soll = VERSIONS; }
  return soll.filter((m) => { const s = songs.get(m.id); return !s || !(s.before || ((s.tab || (m.tracks && !m.tab)) && s.tracks.length >= (m.tracks || [1]).length && s.tracks.every((t) => dateien.has(t.fileId)))); }).length;
}

let running = null;
export const seedPack = () => (running = running || load().then(async (a) => (await seedExtra()) || a).finally(() => { running = null; }));
async function load() {
  const code = packKey();
  if (!code) return false;
  let list;
  try { list = await manifest(code); } catch (e) { return false; }
  let changed = false;
  for (const m of list) {
    const old = await db.get('songs', m.id);
    if (old && old.before) continue; // eigene Tab eingespielt
    if (old && (old.tab || !m.tab) && old.rev === m.rev && old.tracks.length === m.tracks.length && (await komplett(old.tracks))) continue;
    const tab = mitTakten(m.tab);
    const tracks = [];
    const store = async () => {
      const now = (await db.get('songs', m.id)) || { id: m.id, createdAt: Date.now(), passages: await adopt(m), view: { guide: 0 } };
      await db.put('songs', { ...now, title: m.title, artist: m.artist, beatsPerBar: 4, sections: m.sections, tab, orig: m.orig, rev: m.rev, tracks: [...tracks], updatedAt: Date.now() });
    };
    for (const t of m.tracks) {
      try {
        // Gleiche Datei schon auf dem Gerät? Dann nicht noch einmal laden
        const had = old && old.tracks.find((x) => x.src === t.src);
        const id = had ? had.fileId : `pack:${t.src}:${m.rev}`;
        if (!(await db.get('files', id))) await db.put('files', { id, name: t.name, type: 'audio/mpeg', data: await open(code, t.src) });
        tracks.push({ id: `${m.id}-${t.bpm}`, name: t.name, bpm: t.bpm, offset: t.offset, fileId: id, src: t.src });
        if (!(old && old.tab) && tracks.length === 1) await store(); // mit dem ersten Tempo kann es schon losgehen
      } catch (e) { console.warn('Track', e); }
    }
    await store();
    if (old && tracks.length === m.tracks.length) for (const t of old.tracks) if (!tracks.some((x) => x.fileId === t.fileId)) await db.del('files', t.fileId);
    changed = true;
  }
  // Bis Version 47 lagen diese Tracks offen im Repo: alte Kopien auf dem Gerät aufräumen
  if (changed) for (const b of [50, 55, 60, 64, 67]) await db.del('files', `seed:content/tracks/SDIABR_Backing_${b}bpm.mp3`);
  // Die Intro-Version gibt es nicht mehr (Version 80): Tab und Tracks vom Gerät entfernen
  const intro = await db.get('songs', 'sdiabr-intro');
  if (intro) { for (const t of intro.tracks || []) await db.del('files', t.fileId); await db.del('songs', intro.id); changed = true; }
  // Vorgänger von Zero2Hero (nur Outro) aufräumen
  const gone = await db.get('songs', 'sdiabr-outro');
  if (gone && (await db.get('songs', 'sdiabr-zero'))) {
    for (const t of gone.tracks || []) await db.del('files', t.fileId);
    await db.del('songs', gone.id);
    changed = true;
  }
  if (changed) db.requestPersistence();
  return changed;
}

// Übungsstand gleichnamiger Passagen aus der alten Outro-Version übernehmen
async function adopt(m) {
  const before = m.id === 'sdiabr-zero' ? await db.get('songs', 'sdiabr-outro') : null;
  if (!before) return m.passages;
  return m.passages.map((p) => {
    const o = (before.passages || []).find((x) => x.name === p.name);
    return o ? { ...o, id: p.id, from: p.from, to: p.to } : p;
  });
}
