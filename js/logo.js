// Marke PLAY 01: Originallogo, freigestellt aus der gelieferten Grafik. Dieselben Dateien nutzt pianova/js/app.js.
export const NAME = 'PLAY 01';
export const SLOGAN = 'Your Music. Your Journey.';
export const FULL_NAME = `${NAME} – ${SLOGAN}`;
// withSub: ganzes Logo mit Unterzeile, sonst Zeichen und Schriftzug nebeneinander
export const logo = (withSub = true) => `<img class="logo" src="./assets/images/play01-${withSub ? 'logo' : 'quer'}.webp" width="${withSub ? 944 : 1035}" height="${withSub ? 567 : 190}" alt="" decoding="async">`;
