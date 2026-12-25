// Gitarre von vorn beginnen: setzt nur den Fortschritt von Profil 1 an der Gitarre zurück. Vorher entsteht eine Schutzkopie.
// Bleibt: Keyboard samt Übungszeit, die Profile 2 bis 4, Songs, Tracks, Passagen (Name und Takte), Sounds, Notizen, Einstellungen.
// Rückgängig: play01.zurueck merkt sich je Bereich die Schutzkopie von davor, js/schutz.js hebt sie 30 Tage auf. Beim Zurückholen bleibt, was seitdem geübt wurde.
// Bereiche werden geleert statt gelöscht und in play01.neu gekennzeichnet, damit der Neubeginn auch auf den anderen Geräten gilt.
import * as db from './db.js';
import * as stats from './stats.js';
import { MERGE, leer } from './sicherung.js';
import { zusammen } from './abgleich.js';

const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const LEER = { 'riff.school': {}, 'riff.mess': { bend: {}, ex: {} }, 'riff.hals': {}, 'riff.ohr': { level: [0, 0, 0, 0, 0] }, 'riff.licks': {}, 'riff.bootcamp': { phase: 0, part: 0, bars: {}, goals: {}, days: {} } };

const setze = (k, x) => localStorage.setItem(k, JSON.stringify(x));
const tagVon = (at) => stats.dayKey(new Date(at));
const anteil = (x) => Object.fromEntries(Object.entries(x || {}).filter(([k]) => k !== 'keyboard')); // Zeit je Bereich ohne Keyboard

/* ---------- Rückgängig ---------- */
const MERK = 'play01.zurueck', FRIST = 30 * 864e5;
// Wer gleich zweimal zurücksetzt, soll trotzdem den Stand davor zurückbekommen: Eine Kopie ohne Fortschritt ersetzt die gemerkte nicht
export function merken(bereich, kopie, ohneFortschritt) { const m = lies(MERK); if (!kopie || (ohneFortschritt && m[bereich])) return; setze(MERK, { ...m, [bereich]: kopie.at }); }
export async function angebot(bereich) {
  const at = lies(MERK)[bereich]; if (!at || Date.now() - at > FRIST) return null;
  return (await window.SCHUTZ.liste()).find((k) => k.at === at) || null;
}
const erledigt = async (bereich) => { const m = lies(MERK); delete m[bereich]; setze(MERK, m); await window.SCHUTZ.kopie('nach dem Rückgängigmachen'); };
const vorher = async (bereich) => { const k = await angebot(bereich); if (!k || !await window.SCHUTZ.kopie('vor dem Rückgängigmachen')) throw new Error('Schutzkopie'); return k; };
// Zeiten: Am Tag des Zurücksetzens zählt beides zusammen, an allen anderen Tagen die längere (falls inzwischen eine Sicherung eingespielt wurde)
const zeiten = (jetzt, alt, tag) => { const r = { ...jetzt }; Object.entries(alt).forEach(([d, s]) => { const x = Number(r[d]) || 0; r[d] = Math.min(86400, d === tag ? x + s : Math.max(x, s)); }); return r; };
// Gemeinsame Übungszeit von Gitarre und Keyboard: nur der eigene Anteil kommt zurück
const uebungszeit = (kopie, keyboard) => {
  const text = (k) => { try { return JSON.parse(kopie.ls[k]) || {}; } catch (e) { return {}; } }, tag = tagVon(kopie.at);
  const t0 = text('riff.practice'), a0 = text('riff.practice.art'), t = lies('riff.practice'), a = lies('riff.practice.art');
  const kb = (x) => Number(x && x.keyboard) || 0, eigen = (g, x) => (keyboard ? kb(x) : Math.max(0, (Number(g) || 0) - kb(x)));
  new Set([...Object.keys(t0), ...Object.keys(a0)]).forEach((d) => {
    const alt = eigen(t0[d], a0[d]), hier = eigen(t[d], a[d]), neu = zeiten({ [d]: hier }, { [d]: alt }, tag)[d];
    if (neu > hier) t[d] = Math.min(86400, (Number(t[d]) || 0) + neu - hier);
    const teile = keyboard ? { keyboard: kb(a0[d]) } : anteil(a0[d]);
    Object.entries(teile).forEach(([n, s]) => { if (s > 0) a[d] = { ...a[d], [n]: zeiten({ x: (a[d] || {})[n] }, { x: s }, d === tag ? 'x' : '').x }; });
  });
  setze('riff.practice', t); setze('riff.practice.art', a);
};

export async function gitarreHolen() {
  stats.flush(); const kopie = await vorher('gitarre');
  Object.keys(LEER).forEach((k) => { let alt = null; try { alt = JSON.parse(kopie.ls[k]); } catch (e) { /* gab es nicht */ } if (!alt) return; const hier = lies(k), x = MERGE[k](hier, alt); if (k === 'riff.bootcamp') { x.phase = Math.max(x.phase, Number(alt.phase) || 0); if (x.phase !== hier.phase) x.part = Number(alt.part) || 0; } setze(k, x); });
  uebungszeit(kopie, false);
  if (localStorage.getItem('riff.punkt') == null && kopie.ls['riff.punkt']) localStorage.setItem('riff.punkt', kopie.ls['riff.punkt']);
  for (const [id, liste] of Object.entries(kopie.passages || {})) {
    const s = await db.get('songs', id); if (!s) continue;
    const alt = new Map(liste.map((p) => [p.id, p]));
    // Seitdem gelöschte Passagen bleiben gelöscht, neue bleiben erhalten. Das höhere sichere Tempo zählt
    await db.put('songs', { ...s, passages: (s.passages || []).map((p) => { const o = alt.get(p.id); if (!o) return p; const [vorn, hinten] = (p.lastAt || 0) >= (o.lastAt || 0) ? [p, o] : [o, p]; const x = { ...hinten, ...vorn, name: p.name, from: p.from, to: p.to }, safe = Math.max(p.safe || 0, o.safe || 0); if (safe) x.safe = safe; ['hist', 'ratings'].forEach((f) => { const l = [...(o[f] || []), ...(p[f] || [])]; if (l.length) x[f] = l; }); return x; }) });
  }
  await erledigt('gitarre');
}

// Ein Profil am Keyboard oder im Kids-Bereich. vorgabe = leerer Stand (P.frisch), damit geänderte Einstellungen erkannt werden
export async function profilHolen(bereich, vorgabe) {
  const kopie = await vorher(bereich), alt = JSON.parse(kopie.ls[bereich]), hier = lies(bereich);
  const x = zusammen(bereich, { ...vorgabe, own: alt.own || [] }, { ...vorgabe, ...hier }, { ...vorgabe, ...alt });
  x.days = zeiten(hier.days || {}, alt.days || {}, tagVon(kopie.at)); x.sec = Object.values(x.days).reduce((n, s) => n + s, 0);
  setze(bereich, x);
  if (bereich === 'pianova.v1') uebungszeit(kopie, true);
  await erledigt(bereich);
}
export { leer };

const ohneTempo = (l) => l.map(({ id, name, from, to }) => ({ id, name, from, to }));

export async function gitarreZurueck() {
  stats.flush();
  const S = window.SCHUTZ;
  const davor = S && await S.kopie('vor dem Zurücksetzen'); if (!davor) throw new Error('Schutzkopie');
  const songs = await db.getAll('songs');
  // Gesamtzeit und Zeit je Bereich: nur der Anteil vom Keyboard bleibt
  const art = lies('riff.practice.art'), zeit = {}, teil = {};
  Object.entries(art).forEach(([tag, x]) => { const s = Number(x && x.keyboard) || 0; if (s > 0) { zeit[tag] = s; teil[tag] = { keyboard: s }; } });
  const gesamt = lies('riff.practice');
  merken('gitarre', davor, !Object.keys(gesamt).some((d) => gesamt[d] - (zeit[d] || 0) >= 1) && ['riff.school', 'riff.licks', 'riff.hals'].every((k) => !Object.keys(lies(k)).length) && !songs.some((s) => (s.passages || []).some((p) => p.safe || p.lastAt)));
  const neu = { ...LEER, 'riff.practice': zeit, 'riff.practice.art': teil }, at = Date.now();
  localStorage.setItem('play01.neu', JSON.stringify({ ...lies('play01.neu'), ...Object.fromEntries([...Object.keys(neu), 'gitarre.passagen'].map((k) => [k, at])) }));
  Object.entries(neu).forEach(([k, x]) => localStorage.setItem(k, JSON.stringify(x)));
  localStorage.removeItem('riff.punkt');
  for (const s of songs) if ((s.passages || []).length) await db.put('songs', { ...s, passages: ohneTempo(s.passages) });
  // Passagen zu Songs, die auf diesem Gerät nicht freigeschaltet sind, stehen nur in der letzten Online-Fassung
  const b = lies('play01.basis'), p = b['gitarre.passagen']; if (p && p.d) { Object.keys(p.d).forEach((id) => { p.d[id] = ohneTempo(p.d[id]); }); localStorage.setItem('play01.basis', JSON.stringify(b)); }
  await S.kopie('nach dem Zurücksetzen');
}

const dialog = (titel, text, knopf, tun) => {
  const d = document.createElement('dialog'); d.className = 'kbd-dlg zur-dlg'; d.setAttribute('aria-labelledby', 'zur-t');
  d.innerHTML = `<h2 id="zur-t">${titel}</h2>${text.map((x) => `<p>${x}</p>`).join('')}<p class="zur-info" role="status"></p><div class="bk-b"><button class="btn" data-nein>Abbrechen</button><button class="btn amber" data-ja>${knopf}</button></div>`;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', async (e) => {
    if (e.target === d || e.target.closest('[data-nein]')) { if (!d.dataset.laeuft) d.close(); return; }
    if (!e.target.closest('[data-ja]') || d.dataset.laeuft) return;
    d.dataset.laeuft = 1;
    try { await tun(); location.hash = '#/home'; location.reload(); } catch (x) { delete d.dataset.laeuft; d.querySelector('.zur-info').textContent = 'Das hat nicht geklappt. Bitte versuch es noch einmal.'; }
  });
  d.addEventListener('cancel', (e) => { if (d.dataset.laeuft) e.preventDefault(); });
  document.body.append(d); d.showModal(); d.querySelector('[data-nein]').focus();
};
export const fragen = () => dialog('Gitarre wirklich von vorn?', ['Kurse, Prüfungen, Licks, sichere Tempi und deine Übungszeit an der Gitarre beginnen bei null, mit Online-Speicher auch auf euren anderen Geräten.', 'Songs, Passagen, Sounds und Notizen bleiben. Dein Keyboard und die anderen Profile sind nicht betroffen.', 'Auf diesem Gerät kannst du das 30 Tage lang rückgängig machen.'], 'Zurücksetzen', gitarreZurueck);
export const holenFragen = (kopie) => dialog('Stand zurückholen?', [`Dein Stand an der Gitarre vom ${window.SCHUTZ.wann(kopie.at)} kommt zurück. Was du seitdem geübt hast, bleibt erhalten.`], 'Zurückholen', gitarreHolen);
