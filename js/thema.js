// Darstellung: System, Hell oder Dunkel. Läuft auf jeder Seite vor den CSS-Dateien, damit nichts in der falschen Farbe aufblitzt.
// Gilt für das Gerät, nicht für die Person, und steht in play01.thema ('hell' oder 'dunkel', ohne Eintrag gilt die Geräteeinstellung).
// Setzt data-thema am html-Element. Die Farben selbst stehen in tokens.css. Nach jedem Wechsel kommt das Ereignis „thema“, dann zeichnen die Canvas-Flächen neu.
(() => {
  const KEY = 'play01.thema', WAHL = { system: 'System', hell: 'Hell', dunkel: 'Dunkel' };
  const html = document.documentElement, geraet = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : { matches: false };
  const gueltig = (w) => (w === 'hell' || w === 'dunkel' ? w : 'system');
  const lies = () => { try { return gueltig(localStorage.getItem(KEY)); } catch (e) { return 'system'; } };
  let farben = {};
  const T = window.THEMA = { wahl: lies(), hell: false };
  // Farbe für Canvas und 3D: Name aus tokens.css ohne „--“
  T.farbe = (name) => farben[name] || (farben[name] = getComputedStyle(html).getPropertyValue('--' + name).trim());
  const knoepfe = () => document.querySelectorAll('[data-thema-wahl]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.themaWahl === T.wahl));
  const meta = (name, wert) => { const m = document.querySelector(`meta[name="${name}"]`); if (m && m.content !== wert) m.content = wert; };
  const anwenden = () => {
    const hell = T.wahl === 'hell' || (T.wahl === 'system' && geraet.matches), neu = hell ? 'hell' : 'dunkel', wechsel = html.dataset.thema !== neu;
    T.hell = hell; html.dataset.thema = neu; farben = {};
    meta('theme-color', hell ? '#F7F0E4' : '#0B0B0F');
    // Als App auf dem Home-Bildschirm: dunkle Uhrzeit auf hellem Grund. iOS liest das nur beim Start, bis dahin hilft der Streifen in tokens.css
    meta('apple-mobile-web-app-status-bar-style', hell ? 'default' : 'black-translucent');
    knoepfe();
    if (wechsel) dispatchEvent(new Event('thema'));
  };
  T.setze = (w) => {
    T.wahl = gueltig(w);
    try { if (T.wahl === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, T.wahl); } catch (e) { /* ohne Speicher gilt die Wahl bis zum Schließen */ }
    anwenden();
  };
  // Drei Knöpfe für die Einstellungen, kl: Klasse der Auswahlleiste im jeweiligen Bereich
  T.knoepfe = (kl = 'seg') => `<div class="${kl}" role="group" aria-label="Darstellung">${Object.entries(WAHL).map(([w, t]) => `<button type="button" data-thema-wahl="${w}" aria-pressed="${T.wahl === w}">${t}</button>`).join('')}</div>`;
  addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-thema-wahl]'); if (b) T.setze(b.dataset.themaWahl); });
  // Anderes Fenster hat umgestellt, oder das Gerät wechselt abends selbst
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { T.wahl = lies(); anwenden(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) { T.wahl = lies(); anwenden(); } });
  if (geraet.addEventListener) geraet.addEventListener('change', anwenden); else if (geraet.addListener) geraet.addListener(anwenden);
  anwenden();
})();
