// Tagesplan: eine Zeitvorgabe für Startseite und Gitarrenschule
const KEY = 'riff.schule.tag';
export const CHOICES = [10, 15, 20, 30];
// Minuten je Baustein. Die Schule ist immer der größte Teil
const SHARE = {
  10: { warm: 2, schule: 8 },
  15: { warm: 3, schule: 12 },
  20: { warm: 3, schule: 12, song: 5 },
  30: { warm: 3, schule: 15, song: 7, jam: 5 }
};
export const dayMin = () => { let m = 0; try { m = Number(localStorage.getItem(KEY)); } catch (e) { /* privat */ } return SHARE[m] ? m : 20; };
export const setDay = (m) => { try { localStorage.setItem(KEY, String(m)); } catch (e) { /* privat */ } };
export const share = (m = dayMin()) => SHARE[m] || SHARE[20];
export const daySeg = () => `<div class="seg day-seg" role="group" aria-label="Minuten pro Übungstag">${CHOICES.map((m) => `<button data-day="${m}" aria-pressed="${m === dayMin()}">${m} Min.</button>`).join('')}</div>`;
