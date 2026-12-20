// Tagesplan: eine Zeitvorgabe für Startseite, Gitarrenschule und Pausen-Timer
const KEY = 'riff.schule.tag';
// Bausteine in Minuten. Ab 45 Minuten gehören Pausen zur Zeit dazu; geübt wird nie länger als 30 Minuten am Stück
const PLAN = {
  10: [['warm', 2], ['schule', 8]],
  15: [['warm', 3], ['schule', 12]],
  20: [['warm', 3], ['schule', 12], ['song', 5]],
  30: [['warm', 3], ['schule', 15], ['song', 7], ['jam', 5]],
  45: [['warm', 3], ['schule', 20], ['pause', 5], ['song', 12], ['jam', 5]],
  60: [['warm', 5], ['schule', 22], ['pause', 5], ['song', 18], ['jam', 10]],
  90: [['warm', 5], ['schule', 22], ['pause', 5], ['song', 23], ['pause', 5], ['schule2', 18], ['jam', 12]],
  120: [['warm', 5], ['schule', 22], ['pause', 5], ['song', 25], ['pause', 10], ['schule2', 22], ['pause', 5], ['song2', 12], ['jam', 14]]
};
export const CHOICES = Object.keys(PLAN).map(Number);
export const dayMin = () => { let m = 0; try { m = Number(localStorage.getItem(KEY)); } catch (e) { /* privat */ } return PLAN[m] ? m : 20; };
export const setDay = (m) => { try { localStorage.setItem(KEY, String(m)); } catch (e) { /* privat */ } };
export const rows = (m = dayMin()) => PLAN[m] || PLAN[20];
export const schoolMin = (m = dayMin()) => rows(m).filter(([k]) => k.startsWith('schule')).reduce((n, [, x]) => n + x, 0);
export const pauseMin = (m = dayMin()) => rows(m).filter(([k]) => k === 'pause').reduce((n, [, x]) => n + x, 0);
// Abschnitte für den Timer: so lange üben, dann so lange Pause (0 = Schluss)
export function blocks(m = dayMin()) {
  const out = []; let work = 0;
  rows(m).forEach(([k, x]) => { if (k === 'pause') { out.push({ work, pause: x }); work = 0; } else work += x; });
  out.push({ work, pause: 0 });
  return out;
}
const label = (m) => (m < 60 ? `${m} Min.` : `${String(m / 60).replace('.', ',')} Std.`);
export const daySeg = () => `<div class="seg day-seg" role="group" aria-label="Übungszeit pro Tag">${CHOICES.map((m) => `<button data-day="${m}" aria-pressed="${m === dayMin()}">${label(m)}</button>`).join('')}</div>`;
