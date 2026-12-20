// Eigener Backing-Track und eigene Tab: Das Paket (mehrere Tempi in einer Datei) wird auf dem Gerät eingespielt.
// Die Aufnahme liegt nur hier in der IndexedDB, nie im Repo und nicht in der Sicherung.
// Aufbau: „CNTM1\n“, Länge des Kopfs (uint32, little endian), Kopf als JSON, dann die MP3s hintereinander.
import * as db from './db.js';
const MAGIC = 'CNTM1\n';
export const OWN_SONGS = ['sdiabr']; // Versionen, für die es so ein Paket gibt
export const OWN_TABS = ['sdiabr-solo']; // hier ersetzt ein Paket Tab und Tracks zusammen
export const bandId = (song) => `${song}-band`;

// Ergebnis: Song-ID. Wirft einen Fehler mit lesbarem Text, dann bleibt alles wie vorher
export async function importTrack(file, want) {
  const buf = await file.arrayBuffer();
  const bad = (t) => Object.assign(new Error(t), { plain: true });
  const n = MAGIC.length;
  if (buf.byteLength < n + 4 || new TextDecoder().decode(buf.slice(0, n)) !== MAGIC) throw bad('Das ist kein Continuum-Trackpaket. Wähle die Datei mit der Endung „.continuum“.');
  const len = new DataView(buf).getUint32(n, true);
  let head; try { head = JSON.parse(new TextDecoder().decode(buf.slice(n + 4, n + 4 + len))); } catch (e) { throw bad('Die Datei ist beschädigt. Lade sie bitte noch einmal.'); }
  const list = Array.isArray(head.tracks) ? head.tracks : [];
  const ok = list.length && list.length < 20 && list.every((t) => t.bpm >= 30 && t.bpm <= 300 && t.offset >= 0 && t.offset < 60 && Number.isInteger(t.size) && t.size > 0);
  let at = n + 4 + len;
  if (!ok || at + list.reduce((x, t) => x + t.size, 0) !== buf.byteLength) throw bad('Die Datei ist unvollständig. Lade sie bitte noch einmal.');
  if (head.song !== want) throw bad('Dieser Track gehört zu einer anderen Version.');
  if (head.kind === 'tab') return importTab(head, buf, at, want, bad);
  if (OWN_TABS.includes(want)) throw bad('In dieser Datei steckt keine Tab.');
  const id = bandId(want); const old = await db.get('songs', id); const stamp = Date.now();
  const tracks = [];
  for (const t of list) {
    const fileId = `eigen:${want}:${t.bpm}:${stamp}`; const name = String(t.name || `${t.bpm} BPM`).slice(0, 60);
    await db.put('files', { id: fileId, name, type: 'audio/mpeg', data: buf.slice(at, at + t.size) });
    at += t.size;
    tracks.push({ id: `${id}-${t.bpm}`, name, bpm: t.bpm, offset: t.offset, fileId });
  }
  await db.put('songs', { id, title: String(head.title || 'Eigener Track').slice(0, 60), tracks, updatedAt: stamp });
  for (const t of (old && old.tracks) || []) await db.del('files', t.fileId);
  db.requestPersistence();
  return id;
}

// Die Tab wird als SVG gezeichnet: nur bekannte Felder mit erlaubten Werten übernehmen
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const FRET = /^(\d{1,2}|X)$/;
function cleanTab(tab) {
  const bars = tab && Array.isArray(tab.bars) ? tab.bars : [];
  if (!bars.length || bars.length > 300) return null;
  const note = (n) => { if (!n || !int(n.s, 0, 5) || !FRET.test(n.f)) throw new Error('Note'); const o = { s: n.s, f: String(n.f) }; if (n.slide === 'von' || n.slide === 'rein') o.slide = n.slide; for (const k of ['ghost', 'tie', 'out']) if (n[k] === true) o[k] = true; return o; };
  try {
    return { bars: bars.map((b, i) => {
      let t = 0;
      const ev = b.ev.map((e) => {
        if (!int(e.d, 1, 32) || e.t !== t) throw new Error('Rhythmus');
        t += e.d;
        const o = { t: e.t, d: e.d, n: e.n.map(note) };
        if (['voll', '1½', '½', '¼'].includes(e.bend)) o.bend = e.bend;
        if (e.leg === 'H' || e.leg === 'P') o.leg = e.leg;
        for (const k of ['release', 'vib', 'stac']) if (e[k] === true) o[k] = true;
        if (Array.isArray(e.grace)) o.grace = e.grace.map(note);
        return o;
      });
      if (t !== 32) throw new Error('Takt');
      return { bar: i + 1, ev, ch: (b.ch || []).map((c) => ({ t: Number(c.t) || 0, name: String(c.name).slice(0, 12) })), fit: 0 };
    }) };
  } catch (e) { return null; }
}

async function importTab(head, buf, start, want, bad) {
  const tab = cleanTab(head.tab); const song = await db.get('songs', want);
  if (!OWN_TABS.includes(want) || !tab || !song) throw bad('Die Tab in dieser Datei lässt sich nicht lesen.');
  const n = tab.bars.length; const stamp = Date.now(); const tracks = []; let at = start;
  const sections = (head.sections || []).filter((s) => int(s.from, 1, n) && int(s.to, s.from, n)).map((s) => ({ name: String(s.name).slice(0, 40), from: s.from, to: s.to }));
  for (const t of head.tracks) {
    const fileId = `eigen:${want}:${t.bpm}:${stamp}`; const name = String(t.name || `${t.bpm} BPM`).slice(0, 60);
    await db.put('files', { id: fileId, name, type: 'audio/mpeg', data: buf.slice(at, at + t.size) });
    at += t.size;
    tracks.push({ id: `${want}-eigen-${t.bpm}`, name, bpm: t.bpm, offset: t.offset, fileId, quiet: int(t.quiet, 0, 4) ? t.quiet : 0 });
  }
  // Die mitgelieferte Fassung samt Übungsstand bleibt liegen und lässt sich zurückholen
  const { tab: t0, sections: s0, passages: p0, tracks: r0, orig: o0 } = song;
  const before = song.before || { tab: t0, sections: s0, passages: p0, tracks: r0, orig: o0 };
  const passages = sections.map((s) => ({ id: db.uid(), ...s }));
  await db.put('songs', { ...song, tab, sections, passages, tracks, orig: Number(head.orig) || song.orig, before, lastTrackId: tracks[0].id, updatedAt: stamp });
  if (song.before) for (const t of song.tracks) await db.del('files', t.fileId);
  db.requestPersistence();
  return want;
}

export async function restoreTab(id) {
  const song = await db.get('songs', id);
  if (!song || !song.before) return;
  const { before, ...rest } = song;
  await db.put('songs', { ...rest, ...before, lastTrackId: null, updatedAt: Date.now() });
  for (const t of song.tracks) await db.del('files', t.fileId);
}
