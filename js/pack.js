// Die Versionen außer „Andy Hillier“ liegen verschlüsselt im öffentlichen Repo (fremde Aufnahme, fremdes Arrangement).
// Der Schlüssel steckt im Freischalt-Link und bleibt nur auf dem Gerät.
import * as db from './db.js';
const KEY = 'riff.key';
// name: eindeutige Bezeichnung, sub: Inhalt bzw. Herkunft der Tab
export const VERSIONS = [
  { id: 'sdiabr', name: 'Andy Hillier', sub: 'Ganzer Song' },
  { id: 'sdiabr-intro', name: 'Intro', sub: 'Andy Hillier, T. 1–13' },
  { id: 'sdiabr-take2', name: 'Take 2', sub: 'Emanuel Hedberg' },
  { id: 'sdiabr-solo', name: 'Solo', sub: 'Mitte des Songs' },
  { id: 'sdiabr-rhythmus', name: 'iSlash', sub: 'Rhythmusgitarre' },
  { id: 'sdiabr-outro', name: 'Zero2Hero', sub: 'Outro-Soli' }
];
export const packKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
export const unlockLink = () => `${location.origin}${location.pathname}#/frei/${packKey()}`;

async function open(code, url) {
  const raw = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw Object.assign(new Error('Netz'), { net: true });
  const data = await r.arrayBuffer();
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
}
const manifest = async (code) => JSON.parse(new TextDecoder().decode(await open(code, 'content/pack/index.bin')));

// Code oder ganzer Link. Ergebnis: 'ok', 'falsch' oder 'netz'
export async function unlock(text) {
  const code = String(text || '').trim().split('/').pop();
  if (!/^[\w-]{22}$/.test(code)) return 'falsch';
  try { await manifest(code); } catch (e) { return e.net || e instanceof TypeError ? 'netz' : 'falsch'; }
  try { localStorage.setItem(KEY, code); } catch (e) { /* privat */ }
  return 'ok';
}

let running = null;
export const seedPack = () => (running = running || load().finally(() => { running = null; }));
async function load() {
  const code = packKey();
  if (!code) return false;
  let list;
  try { list = await manifest(code); } catch (e) { return false; }
  let changed = false;
  for (const m of list) {
    const old = await db.get('songs', m.id);
    if (old && old.rev === m.rev && old.tracks.length === m.tracks.length) continue;
    const tracks = [];
    for (const t of m.tracks) {
      try {
        // Gleiche Datei schon auf dem Gerät? Dann nicht noch einmal laden
        const had = old && old.tracks.find((x) => x.src === t.src);
        const id = had ? had.fileId : `pack:${t.src}:${m.rev}`;
        if (!(await db.get('files', id))) await db.put('files', { id, name: t.name, type: 'audio/mpeg', data: await open(code, t.src) });
        tracks.push({ id: `${m.id}-${t.bpm}`, name: t.name, bpm: t.bpm, offset: t.offset, fileId: id, src: t.src });
      } catch (e) { console.warn('Track', e); }
    }
    const now = (await db.get('songs', m.id)) || { id: m.id, createdAt: Date.now(), passages: m.passages, view: { guide: 0 } };
    await db.put('songs', { ...now, title: m.title, artist: m.artist, beatsPerBar: 4, sections: m.sections, tab: m.tab, orig: m.orig, rev: m.rev, tracks, updatedAt: Date.now() });
    if (old && tracks.length === m.tracks.length) for (const t of old.tracks) if (!tracks.some((x) => x.fileId === t.fileId)) await db.del('files', t.fileId);
    changed = true;
  }
  if (changed) db.requestPersistence();
  return changed;
}
