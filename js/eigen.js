// Eigener Backing-Track: Das Paket (mehrere Tempi in einer Datei) wird auf dem Gerät eingespielt.
// Die Aufnahme liegt nur hier in der IndexedDB, nie im Repo und nicht in der Sicherung.
// Aufbau: „CNTM1\n“, Länge des Kopfs (uint32, little endian), Kopf als JSON, dann die MP3s hintereinander.
import * as db from './db.js';
const MAGIC = 'CNTM1\n';
export const OWN_SONGS = ['sdiabr']; // Versionen, für die es so ein Paket gibt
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
