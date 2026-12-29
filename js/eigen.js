// Eigener Backing-Track und eigene Tab: Das Paket (mehrere Tempi in einer Datei) wird auf dem Gerät eingespielt.
// Die Aufnahme liegt nur hier in der IndexedDB, nie im Repo und nicht in der Sicherung.
// Aufbau: „CNTM1\n“, Länge des Kopfs (uint32, little endian), Kopf als JSON, dann die MP3s hintereinander.
import * as db from './db.js';
const MAGIC = 'CNTM1\n';
export const OWN_SONGS = ['sdiabr']; // Versionen, für die es so ein Paket gibt
export const OWN_TABS = ['sdiabr-solo']; // hier ersetzt ein Paket Tab und Tracks zusammen
export const bandId = (song) => `${song}-band`;
export const EIGENER_SONG = /^eigen-g-[a-z0-9-]{1,32}$/; // selbst geladene Gitarren-Songs (Tab und Tracks in einer Datei)

const bad = (t) => Object.assign(new Error(t), { plain: true });

// Paket lesen und prüfen: Kopf, Trackliste und die Stelle, an der das erste MP3 beginnt
async function lies(file) {
  const buf = await file.arrayBuffer();
  const n = MAGIC.length;
  if (buf.byteLength < n + 4 || new TextDecoder().decode(buf.slice(0, n)) !== MAGIC) throw bad('Das ist kein PLAY-01-Trackpaket. Wähle die Datei mit der Endung „.continuum“.');
  const len = new DataView(buf).getUint32(n, true);
  let head; try { head = JSON.parse(new TextDecoder().decode(buf.slice(n + 4, n + 4 + len))); } catch (e) { throw bad('Die Datei ist beschädigt. Lade sie bitte noch einmal.'); }
  const list = Array.isArray(head.tracks) ? head.tracks : [];
  const ok = (list.length || head.kind === 'tab') && list.length < 20 && list.every((t) => t.bpm >= 30 && t.bpm <= 300 && t.offset >= 0 && t.offset < 60 && Number.isInteger(t.size) && t.size > 0);
  const at = n + 4 + len;
  if (!ok || at + list.reduce((x, t) => x + t.size, 0) !== buf.byteLength) throw bad('Die Datei ist unvollständig. Lade sie bitte noch einmal.');
  return { buf, head, list, at };
}
// MP3s ablegen, Ergebnis ist die Trackliste für den Song
async function ablegen({ buf, list, at }, key, id, stamp) {
  const tracks = [];
  for (const t of list) {
    const fileId = `eigen:${key}:${t.bpm}:${stamp}`; const name = String(t.name || `${t.bpm} BPM`).slice(0, 60);
    await db.put('files', { id: fileId, name, type: 'audio/mpeg', data: buf.slice(at, at + t.size) });
    at += t.size;
    tracks.push({ id: `${id}-${t.bpm}`, name, bpm: t.bpm, offset: t.offset, fileId });
  }
  return tracks;
}

// Ergebnis: Song-ID. Wirft einen Fehler mit lesbarem Text, dann bleibt alles wie vorher
export async function importTrack(file, want) {
  const paket = await lies(file); const { head } = paket;
  if (head.kind === 'song') throw bad('Das ist ein ganzer Song. Lade ihn mit „Eigenen Song laden“.');
  if (head.song !== want) throw bad('Dieser Track gehört zu einer anderen Version.');
  if (head.kind === 'tab') return importTab(head, want, bad);
  if (OWN_TABS.includes(want)) throw bad('In dieser Datei steckt keine Tab.');
  const id = bandId(want); const old = await db.get('songs', id); const stamp = Date.now();
  const tracks = await ablegen(paket, want, id, stamp);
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

// Begleitung der eigenen Tab: die Studio-Band der Kurzfassung (gleiche Akkordfolge ab Takt 1), dazu zwei langsamere Stufen.
// Es wird nur auf die vorhandenen Dateien verwiesen; kürzen und dehnen übernimmt fitBuffer beim Öffnen.
export async function bandTracks(song) {
  const base = await db.get('songs', 'sdiabr');
  const own = [...((base && base.tracks) || [])].sort((a, b) => a.bpm - b.bpm);
  if (!own.length) return [];
  const mk = (t, bpm) => ({ id: `${song.id}-eigen-${bpm}`, name: `Studio-Band ${bpm} BPM`, bpm, offset: (t.offset || 0) * (t.bpm / bpm), fileId: t.fileId, cut: { bpm: t.bpm, offset: t.offset || 0, bars: song.tab.bars.length } });
  return [...[40, 45].filter((b) => b < own[0].bpm).map((b) => mk(own[0], b)), ...own.map((t) => mk(t, t.bpm))];
}
const dropFiles = async (tracks) => { for (const t of tracks || []) if (String(t.fileId).startsWith('eigen:')) await db.del('files', t.fileId); };
// Beim Öffnen: Verweise auffrischen und frühere eigene Aufnahmen dieser Tab entfernen
export async function linkBand(song) {
  if (!song.before) return;
  const tracks = await bandTracks(song);
  if (!tracks.length) return;
  const old = song.tracks; song.tracks = tracks;
  if (JSON.stringify(old) !== JSON.stringify(tracks)) { await db.put('songs', song); await dropFiles(old); }
}

// Auf die Takte der Tab kürzen und bei Bedarf ohne Tonhöhenänderung verlangsamen (WSOLA)
export function fitBuffer(buf, track, beats = 4) {
  const { cut } = track; const sr = buf.sampleRate; const r = track.bpm / cut.bpm;
  const need = Math.min(buf.length, Math.round((cut.offset + (cut.bars * beats * 60) / cut.bpm + 0.5) * sr));
  const len = Math.floor(need / r);
  const out = new AudioBuffer({ length: len, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
  const src = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const dst = src.map((_, c) => out.getChannelData(c));
  if (r > 0.999) src.forEach((x, c) => dst[c].set(x.subarray(0, len)));
  else {
    const hop = Math.round(sr * 0.02); const win = hop * 2; const reach = Math.round(sr * 0.008);
    const w = Float32Array.from({ length: win }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win));
    const a = src[0]; let prev = 0;
    for (let o = 0; o + win <= len; o += hop) {
      const want = Math.round(o * r); let at = want;
      if (o) { // Stelle suchen, die am besten an das zuletzt Geschriebene anschließt
        const ref = prev + hop; let best = -Infinity;
        for (let k = -reach; k <= reach; k += 3) {
          const p = want + k; if (p < 0 || p + win > need || ref + win > buf.length) continue;
          let s = 0, e = 1e-9; for (let i = 0; i < win; i += 5) { s += a[p + i] * a[ref + i]; e += a[p + i] * a[p + i]; }
          const v = s / Math.sqrt(e); if (v > best) { best = v; at = p; }
        }
      }
      for (let c = 0; c < src.length; c++) for (let i = 0; i < win; i++) dst[c][o + i] += (src[c][at + i] || 0) * (o || i >= hop ? w[i] : 1);
      prev = at;
    }
  }
  const fade = Math.min(len, Math.round((0.45 / r) * sr));
  dst.forEach((x) => { for (let i = 0; i < fade; i++) x[len - 1 - i] *= i / fade; });
  // Ist Takt 1 leer? Dann zählt dort der Klick weiter
  const level = (t0, t1) => { let s = 0, n = 0; for (let i = Math.round(t0 * sr); i < Math.min(len, t1 * sr); i += 7) { s += dst[0][i] ** 2; n++; } return Math.sqrt(s / (n || 1)); };
  const bd = (beats * 60) / track.bpm;
  track.quiet = level(track.offset + bd * 0.4, track.offset + bd * 0.95) < 0.15 * level(track.offset + bd, track.offset + 3 * bd) ? 1 : 0;
  return out;
}

// Eigener Gitarren-Song: Tab, Teile und Tracks aus einer Datei. Alles bleibt nur auf diesem Gerät.
// Erneutes Laden ersetzt Tab und Tracks; Passagen, sichere Tempi und Einstellungen bleiben
export async function importSong(file) {
  const paket = await lies(file); const { head, list } = paket;
  if (head.kind !== 'song' || !EIGENER_SONG.test(head.song) || !list.length) throw bad('In dieser Datei steckt kein Gitarren-Song.');
  const tab = cleanTab(head.tab);
  if (!tab) throw bad('Die Tab in dieser Datei lässt sich nicht lesen.');
  const id = head.song; const old = await db.get('songs', id); const stamp = Date.now();
  const sections = cleanSections(head.sections, tab.bars.length);
  const tracks = await ablegen(paket, id, id, stamp);
  const passages = old && old.passages ? old.passages : sections.map((s) => ({ id: db.uid(), ...s }));
  await db.put('songs', { ...(old || { id, createdAt: stamp, view: { guide: 0 } }), own: true, title: String(head.title || 'Eigener Song').slice(0, 60), artist: String(head.artist || '').slice(0, 60), beatsPerBar: 4, orig: int(head.orig, 30, 300) ? head.orig : list[list.length - 1].bpm, tab, sections, passages, tracks, updatedAt: stamp });
  await dropFiles(old && old.tracks);
  db.requestPersistence();
  return id;
}
export async function removeSong(id) {
  const song = await db.get('songs', id);
  if (!song || !song.own) return;
  await db.del('songs', id);
  await dropFiles(song.tracks);
}
const cleanSections = (list, n) => (Array.isArray(list) ? list : []).filter((s) => int(s.from, 1, n) && int(s.to, s.from, n)).map((s) => ({ name: String(s.name).slice(0, 40), from: s.from, to: s.to }));

async function importTab(head, want, bad) {
  const tab = cleanTab(head.tab); const song = await db.get('songs', want);
  if (!OWN_TABS.includes(want) || !tab || !song) throw bad('Die Tab in dieser Datei lässt sich nicht lesen.');
  const n = tab.bars.length; const stamp = Date.now();
  const sections = cleanSections(head.sections, n);
  const tracks = await bandTracks({ id: want, tab });
  if (!tracks.length) throw bad('Die Studio-Band fehlt noch auf diesem Gerät.');
  // Die mitgelieferte Fassung samt Übungsstand bleibt liegen und lässt sich zurückholen
  const { tab: t0, sections: s0, passages: p0, tracks: r0, orig: o0 } = song;
  const before = song.before || { tab: t0, sections: s0, passages: p0, tracks: r0, orig: o0 };
  const passages = sections.map((s) => ({ id: db.uid(), ...s }));
  await db.put('songs', { ...song, tab, sections, passages, tracks, orig: Number(head.orig) || song.orig, before, lastTrackId: tracks[0].id, updatedAt: stamp });
  if (song.before) await dropFiles(song.tracks);
  db.requestPersistence();
  return want;
}

export async function restoreTab(id) {
  const song = await db.get('songs', id);
  if (!song || !song.before) return;
  const { before, ...rest } = song;
  await db.put('songs', { ...rest, ...before, lastTrackId: null, updatedAt: Date.now() });
  await dropFiles(song.tracks);
}
