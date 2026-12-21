// Marke PLAY 01: Originallogo, freigestellt aus der gelieferten Grafik. Dieselben Dateien nutzt pianova/js/app.js.
export const NAME = 'PLAY 01';
export const SLOGAN = 'Your Music. Your Journey.';
export const FULL_NAME = `${NAME} – ${SLOGAN}`;
// Am iPhone Zeichen und Schriftzug nebeneinander, sonst das ganze Logo mit Unterzeile
export const logo = () => `<picture><source media="(max-width:760px)" srcset="./assets/images/play01-quer.webp" width="1035" height="190"><img class="logo" src="./assets/images/play01-logo.webp" width="944" height="567" alt="" decoding="async"></picture>`;
