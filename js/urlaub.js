// Urlaubsmodus: ein Tagesplan, für den man keine Gitarre braucht
const KEY = 'riff.urlaub'; const DAY = 'riff.urlaub.tag';
const PLAN = {
  10: [['theorie', 5], ['spiel', 5]],
  15: [['theorie', 6], ['spiel', 5], ['ohr', 4]],
  20: [['theorie', 6], ['spiel', 5], ['ohr', 4], ['lesen', 5]],
  30: [['theorie', 6], ['spiel', 6], ['ohr', 5], ['theorie2', 6], ['lesen', 7]]
};
export const urlaub = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
export const setUrlaub = (on) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* privat */ } };
export const urlaubMin = () => { let m = 0; try { m = Number(localStorage.getItem(DAY)); } catch (e) { /* privat */ } return PLAN[m] ? m : 15; };
export const setUrlaubMin = (m) => { try { localStorage.setItem(DAY, String(m)); } catch (e) { /* privat */ } };
export const urlaubRows = () => PLAN[urlaubMin()];
export const urlaubSeg = () => `<div class="seg day-seg" role="group" aria-label="Zeit pro Urlaubstag">${Object.keys(PLAN).map((m) => `<button data-uday="${m}" aria-pressed="${Number(m) === urlaubMin()}">${m} Min.</button>`).join('')}</div>`;
