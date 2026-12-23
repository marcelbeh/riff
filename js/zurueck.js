// Gitarre von vorn beginnen: setzt nur Marcels Fortschritt an der Gitarre zurück. Vorher entsteht eine Schutzkopie.
// Bleibt: Keyboard samt Übungszeit, Caro, Emma, Leni, Songs, Tracks, Passagen (Name und Takte), Sounds, Notizen, Einstellungen.
// Bereiche werden geleert statt gelöscht und in play01.neu gekennzeichnet, damit der Neubeginn auch auf den anderen Geräten gilt.
import * as db from './db.js';
import * as stats from './stats.js';

const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const LEER = { 'riff.school': {}, 'riff.mess': { bend: {}, ex: {} }, 'riff.hals': {}, 'riff.ohr': { level: [0, 0, 0, 0, 0] }, 'riff.licks': {}, 'riff.bootcamp': { phase: 0, part: 0, bars: {}, goals: {}, days: {} } };

const ohneTempo = (l) => l.map(({ id, name, from, to }) => ({ id, name, from, to }));

export async function gitarreZurueck() {
  stats.flush();
  const S = window.SCHUTZ;
  if (!S || !await S.kopie('vor dem Zurücksetzen')) throw new Error('Schutzkopie');
  const songs = await db.getAll('songs');
  // Gesamtzeit und Zeit je Bereich: nur der Anteil vom Keyboard bleibt
  const art = lies('riff.practice.art'), zeit = {}, teil = {};
  Object.entries(art).forEach(([tag, x]) => { const s = Number(x && x.keyboard) || 0; if (s > 0) { zeit[tag] = s; teil[tag] = { keyboard: s }; } });
  const neu = { ...LEER, 'riff.practice': zeit, 'riff.practice.art': teil }, at = Date.now();
  localStorage.setItem('play01.neu', JSON.stringify({ ...lies('play01.neu'), ...Object.fromEntries([...Object.keys(neu), 'gitarre.passagen'].map((k) => [k, at])) }));
  Object.entries(neu).forEach(([k, x]) => localStorage.setItem(k, JSON.stringify(x)));
  localStorage.removeItem('riff.punkt');
  for (const s of songs) if ((s.passages || []).length) await db.put('songs', { ...s, passages: ohneTempo(s.passages) });
  // Passagen zu Songs, die auf diesem Gerät nicht freigeschaltet sind, stehen nur in der letzten Online-Fassung
  const b = lies('play01.basis'), p = b['gitarre.passagen']; if (p && p.d) { Object.keys(p.d).forEach((id) => { p.d[id] = ohneTempo(p.d[id]); }); localStorage.setItem('play01.basis', JSON.stringify(b)); }
  await S.kopie('nach dem Zurücksetzen');
}

export function fragen() {
  const d = document.createElement('dialog'); d.className = 'kbd-dlg zur-dlg'; d.setAttribute('aria-labelledby', 'zur-t');
  d.innerHTML = `<h2 id="zur-t">Gitarre wirklich von vorn?</h2><p>Kurse, Prüfungen, Licks, sichere Tempi und deine Übungszeit an der Gitarre beginnen bei null, mit Online-Speicher auch auf euren anderen Geräten.</p><p>Songs, Passagen, Sounds und Notizen bleiben. Dein Keyboard, Caro, Emma und Leni sind nicht betroffen.</p><p class="zur-info" role="status"></p><div class="bk-b"><button class="btn" data-nein>Abbrechen</button><button class="btn amber" data-ja>Zurücksetzen</button></div>`;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', async (e) => {
    if (e.target === d || e.target.closest('[data-nein]')) { if (!d.dataset.laeuft) d.close(); return; }
    if (!e.target.closest('[data-ja]') || d.dataset.laeuft) return;
    d.dataset.laeuft = 1;
    try { await gitarreZurueck(); location.hash = '#/home'; location.reload(); } catch (x) { delete d.dataset.laeuft; d.querySelector('.zur-info').textContent = 'Das hat nicht geklappt. Bitte versuch es noch einmal.'; }
  });
  d.addEventListener('cancel', (e) => { if (d.dataset.laeuft) e.preventDefault(); });
  document.body.append(d); d.showModal(); d.querySelector('[data-nein]').focus();
}
