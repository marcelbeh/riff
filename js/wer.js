// Profile: Wer spielt? Läuft als erstes Skript auf jeder Seite (klassisch, vor allen anderen),
// legt die Person fest, bevor ein Stand gelesen wird, und zeichnet Auswahl und Profilknopf.
// Jede Person hat ihren eigenen Stand: Marcel riff.* und pianova.v1, Caro pianova.caro, Emma pianova.kids.
(() => {
  const PAUSE = 10 * 60 * 1000; // so lange geht es ohne neue Auswahl weiter
  const skript = document.currentScript, ORT = skript.dataset.ort, ROOT = new URL('../', skript.src).href;
  const LEUTE = {
    marcel: { name: 'Marcel', sub: 'Gitarre und Keyboard', instr: ['gitarre', 'keyboard'], stand: 'pianova.v1', bild: 'assets/images/hero-riff.webp' },
    caro: { name: 'Caro', sub: 'Keyboard', instr: ['keyboard'], stand: 'pianova.caro', bild: 'pianova/bilder/hero.webp' },
    emma: { name: 'Emma', sub: 'Spielen mit Pico', instr: ['keyboard'], kids: true, stand: 'pianova.kids', bild: 'pianova/assets/worldmap/pico/pico-weltkarte.webp' }
  };
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); return get(k) === String(v); } catch (e) { return false; } };
  const kurz = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* privat */ } }, del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* privat */ } } };

  const speicher = set('play01.test', '1'); // ohne Speicher (privates Fenster) gibt es keine Profile
  const vorher = get('play01.profil');
  const gewaehlt = Object.prototype.hasOwnProperty.call(LEUTE, vorher || '') ? vorher : null;
  const W = window.WER = { LEUTE, id: gewaehlt || 'marcel', halt: false, root: ROOT };
  Object.assign(W, LEUTE[W.id]);

  const pfad = () => location.href.split('?')[0].split('#')[0].replace(/index\.html$/, '').slice(ROOT.length) + location.hash;
  const geh = (rel) => { // auch neu laden, wenn sich nur der Teil hinter # ändert: der Stand gehört zur Person
    const url = new URL(rel, ROOT).href, ohne = (u) => u.split('#')[0].replace(/index\.html$/, '');
    if (ohne(url) === ohne(location.href)) { history.replaceState(null, '', url); location.reload(); } else location.replace(url);
  };
  const start = (id) => (id === 'marcel' && get('play01.zuletzt') !== 'keyboard' ? '#/home' : 'pianova/#start');
  const zurWahl = () => { W.halt = true; kurz.set('play01.ziel', pfad()); location.replace(ROOT + 'wer.html'); };
  const code = () => /^#\/frei\//.test(location.hash); // Freischalt-Link für die Gitarre

  W.waehle = (id) => {
    const ziel = kurz.get('play01.ziel') || ''; kurz.del('play01.ziel');
    const passt = ziel.startsWith('pianova/') || id === 'marcel';
    set('play01.profil', id); set('play01.aktiv', Date.now());
    geh(ziel && passt && (id === gewaehlt || !gewaehlt || ziel.startsWith('#/frei/')) ? ziel : start(id));
  };

  /* ---------- Beim Laden ---------- */
  const frisch = !kurz.get('play01.auf'); kurz.set('play01.auf', '1');
  if (ORT !== 'wahl' && speicher) {
    const lange = Date.now() - (Number(get('play01.aktiv')) || 0) > PAUSE, ort = get('play01.ort');
    if (!gewaehlt || lange || (code() && W.id !== 'marcel')) zurWahl();
    else if (frisch && !location.hash && ORT === 'gitarre' && ort != null && (W.id === 'marcel' || ort.startsWith('pianova/')) && ort !== pfad()) {
      if (ort.startsWith('pianova/')) { W.halt = true; location.replace(ROOT + ort); } else history.replaceState(null, '', ROOT + ort);
    } else if (!W.instr.includes(ORT)) { W.halt = true; location.replace(ROOT + start(W.id)); }
  }
  if (ORT !== 'wahl' && speicher && !W.halt) {
    if (W.id === 'marcel') set('play01.zuletzt', ORT);
    let zuletzt = Date.now();
    const merke = () => { if (!code()) set('play01.ort', pfad()); };
    const da = () => { zuletzt = Date.now(); set('play01.aktiv', zuletzt); };
    const pruefe = () => { if (document.hidden || W.halt) return; if (Date.now() - zuletzt > PAUSE) zurWahl(); else da(); };
    da(); merke(); setInterval(pruefe, 15000);
    addEventListener('hashchange', merke);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (Date.now() - zuletzt <= PAUSE) da(); } else pruefe(); });
    addEventListener('pageshow', (e) => { if (!e.persisted) return; if (get('play01.profil') !== W.id) location.reload(); else pruefe(); });
  }

  /* ---------- Auswahl und Profilknopf ---------- */
  const karte = (id, klein) => { const p = LEUTE[id]; return `<button type="button" class="wer-karte w-${id}" data-wer="${id}"${klein && id === W.id ? ' aria-current="true"' : ''}><span class="wer-bild" aria-hidden="true"><img src="${ROOT + p.bild}" alt="" decoding="async"></span><span class="wer-text"><b>${p.name}</b><small>${p.sub}</small></span>${klein && id === W.id ? '<svg class="wer-da" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : ''}</button>`; };
  W.karten = (klein) => Object.keys(LEUTE).map((id) => karte(id, klein)).join('');
  W.knopf = () => (W.kids
    ? `<a class="wer-knopf wer-tuer" href="${ROOT}wer.html" aria-label="Wechseln: Wer spielt?"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4H6v16h8M10 12h11M17 8l4 4-4 4"/></svg><b>Wechseln</b></a>`
    : `<button type="button" class="wer-knopf" data-werauf aria-haspopup="dialog" aria-label="Profil ${W.name}, wechseln"><span class="wer-bild w-${W.id}" aria-hidden="true"><img src="${ROOT + W.bild}" alt=""></span><b>${W.name}</b><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`);
  let dlg = null;
  const auf = () => {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'wer-dlg'; dlg.setAttribute('aria-labelledby', 'wer-t');
      dlg.innerHTML = `<header><h2 id="wer-t">Wer spielt?</h2><button type="button" class="wer-zu" aria-label="Schließen">×</button></header><div class="wer-liste">${W.karten(true)}</div>`;
      document.body.append(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.wer-zu')) dlg.close(); });
    }
    dlg.showModal(); dlg.querySelector('[aria-current]').focus();
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-werauf]')) { auf(); return; }
    const b = e.target.closest('[data-wer]'); if (!b) return;
    if (dlg && dlg.open && b.dataset.wer === W.id) { dlg.close(); return; }
    W.waehle(b.dataset.wer);
  });
})();
