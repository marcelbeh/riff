// Profilknopf und Schalter zwischen den Instrumenten. Die Gitarre gehört zu Profil 1 (js/wer.js), das Keyboard liegt im Ordner pianova/
export const WERK = () => window.WER.zeile();
export const INSTR = '<div class="instr" role="group" aria-label="Instrument"><span aria-current="true">Gitarre</span><a href="pianova/">Keyboard</a></div>';
// Zuletzt geübte Stelle im Gitarren-Studio: { id, bar, loop, from, to, at }
export const punkt = () => { try { const p = JSON.parse(localStorage.getItem('riff.punkt')); return p && typeof p === 'object' && Number(p.bar) >= 1 ? p : null; } catch (e) { return null; } };
