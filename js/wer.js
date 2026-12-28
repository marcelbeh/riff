// Profile: Wer spielt? Läuft auf jeder Seite direkt nach schutz.js und vor allen anderen Skripten,
// legt die Person fest, bevor ein Stand gelesen wird, und zeichnet Auswahl und Profilknopf.
// Jede Person hat ihren eigenen Stand, siehe stand in LEUTE. Profil 1 hat zusätzlich riff.* für die Gitarre.
// Die gewählte Person gehört zum geöffneten Fenster (sessionStorage). Ein neues Fenster kennt niemanden und fragt deshalb immer.
(() => {
  const PAUSE = 10 * 60 * 1000; // so lange darf die App im Hintergrund sein, ohne neu zu fragen
  const skript = document.currentScript, ORT = skript.dataset.ort, ROOT = new URL('../', skript.src).href;
  const LEUTE = {
    marcel: { name: 'Profil 1', sub: 'Gitarre und Keyboard', instr: ['gitarre', 'keyboard'], stand: 'pianova.v1', bild: 'assets/images/profil-marcel.webp' },
    caro: { name: 'Profil 2', sub: 'Keyboard', instr: ['keyboard'], stand: 'pianova.caro', bild: 'assets/images/profil-caro.webp' },
    emma: { name: 'Profil 3', sub: 'Spielen mit Pico', instr: ['keyboard'], kids: true, stand: 'pianova.kids', bild: 'assets/images/profil-emma.webp' },
    leni: { name: 'Profil 4', sub: 'Spielen mit Pico', instr: ['keyboard'], kids: true, stand: 'pianova.leni', bild: 'assets/images/profil-leni.webp' }
  };
  // Profilbilder zur Auswahl (assets/profil: <Name>.webp für die Karte, <Name>-k.webp rund). Das erste Wort ist der Schlüssel, das zweite steht für Vorlesehilfen
  const PICO = { zoepfe: 'Pico mit pinken Zöpfen', spangen: 'Pico mit Haarspangen', prinzessin: 'Pico mit Krone', blumen: 'Pico mit Blumenkranz', ballett: 'Pico im Tutu', locken: 'Pico mit Locken', astronaut: 'Pico als Astronaut', held: 'Pico als Superheld', iro: 'Pico mit Irokesenfrisur', rock: 'Pico als Rockstar', dj: 'Pico mit Kopfhörern', sport: 'Pico beim Sport' };
  const ELTERN = { mamawelle: 'Mama Pico mit langen Haaren', mamabrille: 'Mama Pico mit Brille und Dutt', mamasommer: 'Mama Pico mit Sonnenhut', mamarockabilly: 'Mama Pico mit Haarband', papabart: 'Papa Pico mit Vollbart', papahut: 'Papa Pico mit Schnauzer und Hut', paparock: 'Papa Pico mit Sonnenbrille', papamuetze: 'Papa Pico mit Mütze' };
  const BILDER = {
    gross: { gitarre: 'E-Gitarre', keyboard: 'Keyboard', strat: 'Gitarre von Nahem', amp: 'Verstärker', spieler: 'Gitarrist am Abend', buehne: 'Bühne', klavier: 'Klavier mit Noten', noten: 'Notizbuch', abendrot: 'Am Keyboard im Abendlicht', abendgitarre: 'Gitarre im Abendlicht', ...ELTERN, ...PICO },
    kids: { pico: 'Pico am Keyboard', herz: 'Pico mit Herz', ...PICO, weihnachten: 'Pico zu Weihnachten', karneval: 'Pico im Karneval' }
  };
  const FRUEHER = ['hallo', 'jubel', 'lob', 'begeistert']; // nicht mehr zur Auswahl, wer eines hat, behält es
  Object.entries({ marcel: 'gitarre', caro: 'keyboard', emma: 'pico', leni: 'herz' }).forEach(([id, b]) => { LEUTE[id].bild0 = LEUTE[id].bild; LEUTE[id].bildvor = b; });
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  // Sperrt der Browser nur den Sitzungsspeicher, merkt sich das Fenster die Person in seinem Namen (window.name). Er gilt ebenfalls nur für dieses Fenster.
  // Sonst ginge die Auswahl verloren, und die App würde als Profil 1 starten und in dessen Stand schreiben
  const sitzung = (() => { try { sessionStorage.setItem('play01.test', '1'); return sessionStorage.getItem('play01.test') === '1'; } catch (e) { return false; } })();
  const NAME = 'play01:', fenster = () => { try { return window.name.startsWith(NAME) ? JSON.parse(window.name.slice(NAME.length)) || {} : {}; } catch (e) { return {}; } };
  const kurz = sitzung
    ? { get: (k) => sessionStorage.getItem(k), set(k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: (k) => sessionStorage.removeItem(k) }
    : { get: (k) => { const x = fenster()[k]; return x === undefined ? null : x; }, set(k, v) { window.name = NAME + JSON.stringify({ ...fenster(), [k]: String(v) }); return fenster()[k] === String(v); }, del(k) { const x = fenster(); delete x[k]; window.name = NAME + JSON.stringify(x); } };

  // Ohne Speicher (gesperrtes Fenster) gibt es keine Profile, die App startet dann wie früher
  const speicher = get('play01.test') !== null || set('play01.test', '1') ? kurz.set('play01.test', '1') : false;
  const kennt = (id) => Object.prototype.hasOwnProperty.call(LEUTE, id || '');
  const gewaehlt = kennt(kurz.get('play01.wer')) ? kurz.get('play01.wer') : null;
  // Namen und Lernwege legt „Familie verwalten“ fest (js/online-konto.js). Sie stehen nie im Code, nur auf dem Gerät und im Familienkonto:
  // play01.familie = { namen: { id: [Name, Zeit] }, weg: { id: ['klein' oder 'gross', Zeit] }, bild: { id: [Schlüssel aus BILDER, Zeit] }, stimme: { familie: [Schlüssel zu Picos Begrüßungen mit Namen, Zeit] } }
  const FAMILIE = 'play01.familie', VORGABE = Object.fromEntries(Object.keys(LEUTE).map((id) => [id, LEUTE[id].name]));
  const objekt = (t) => { try { const x = JSON.parse(t); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch (e) { return {}; } };
  const sauber = (t) => String(t == null ? '' : t).replace(/[^\p{L}\p{M}\p{N} .’'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
  const familie = () => { const f = objekt(get(FAMILIE)), o = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}); return { namen: o(f.namen), weg: o(f.weg), bild: o(f.bild), stimme: o(f.stimme) }; };
  const ladeNamen = () => {
    const f = familie();
    Object.keys(LEUTE).forEach((id) => {
      let n = sauber((f.namen[id] || [])[0]);
      if (!f.namen[id]) n = sauber(objekt(get(LEUTE[id].stand)).name); // früher stand der Name im Lernstand, er gilt weiter
      LEUTE[id].eigen = !!n && !/^Profil \d$/.test(n); LEUTE[id].name = LEUTE[id].eigen ? n : VORGABE[id];
      const p = LEUTE[id], liste = BILDER[p.kids ? 'kids' : 'gross'], b = (f.bild[id] || [])[0];
      p.bildwahl = typeof b === 'string' && (Object.prototype.hasOwnProperty.call(liste, b) || (p.kids && FRUEHER.includes(b))) ? b : p.bildvor;
      // Das vorgegebene Bild behält seinen eigenen Zuschnitt (wer.css), die anderen sind fertig zugeschnitten (Klasse pb)
      const fremd = p.bildwahl !== p.bildvor && !Object.values(LEUTE).some((x) => x.bildvor === p.bildwahl);
      p.pb = p.bildwahl !== p.bildvor; p.klein = p.pb ? `assets/profil/${p.bildwahl}-k.webp` : p.bild0;
      p.bild = !p.pb ? p.bild0 : fremd ? `assets/profil/${p.bildwahl}.webp` : Object.values(LEUTE).find((x) => x.bildvor === p.bildwahl).bild0;
    });
  };
  ladeNamen();
  // Auf „Wer spielt?“ übernimmt die Familie die Namen aus den Lernständen, damit sie auch auf die anderen Geräte kommen
  if (ORT === 'wahl' && !(window.SCHUTZ && window.SCHUTZ.halt)) {
    const f = familie(), neu = Object.keys(LEUTE).filter((id) => !f.namen[id] && LEUTE[id].eigen);
    if (neu.length) { neu.forEach((id) => { f.namen[id] = [LEUTE[id].name, 1]; }); set(FAMILIE, JSON.stringify(f)); }
  }

  const W = window.WER = { LEUTE, ort: ORT, id: gewaehlt || 'marcel', halt: false, root: ROOT };
  Object.assign(W, LEUTE[W.id]);
  W.sauber = sauber; W.familie = familie; W.BILDER = BILDER;
  W.ladeNamen = () => { ladeNamen(); Object.assign(W, LEUTE[W.id]); };
  W.weg = (id) => { const w = (familie().weg[id] || [])[0]; return w === 'klein' || w === 'gross' ? w : ''; };
  // namen, weg und bild: { id: Wert }. Gespeichert wird nur, was sich ändert, jede Angabe mit ihrer Zeit
  W.setzeFamilie = ({ namen = {}, weg = {}, bild = {} }) => {
    const f = familie(), at = Date.now();
    Object.entries(namen).forEach(([id, n]) => { const x = sauber(n); if (kennt(id) && x !== (LEUTE[id].eigen ? LEUTE[id].name : '')) f.namen[id] = [x, at]; });
    Object.entries(weg).forEach(([id, w]) => { if (kennt(id) && LEUTE[id].kids && W.weg(id) !== w) f.weg[id] = [w, at]; });
    Object.entries(bild).forEach(([id, b]) => { if (kennt(id) && LEUTE[id].bildwahl !== b && Object.prototype.hasOwnProperty.call(BILDER[LEUTE[id].kids ? 'kids' : 'gross'], b)) f.bild[id] = [b, at]; });
    const gut = set(FAMILIE, JSON.stringify(f)); W.ladeNamen(); return gut;
  };

  const pfad = () => location.href.split('?')[0].split('#')[0].replace(/index\.html$/, '').slice(ROOT.length) + location.hash;
  const geh = (rel) => { // auch neu laden, wenn sich nur der Teil hinter # ändert: der Stand gehört zur Person
    const url = new URL(rel, ROOT).href, ohne = (u) => u.split('#')[0].replace(/index\.html$/, '');
    if (ohne(url) === ohne(location.href)) { history.replaceState(null, '', url); location.reload(); } else location.replace(url);
  };
  const start = (id) => (id === 'marcel' && get('play01.zuletzt') !== 'keyboard' ? '#/home' : 'pianova/#start');
  // Wem gehört eine Adresse? Startseiten gehören niemandem, dort entscheidet allein die Auswahl
  const gehoert = (z) => (/^pianova\/handbuch\.html/.test(z) ? ['marcel', 'caro', 'emma', 'leni'] : /^pianova\/#(k-|weltkarte|wolken|sterne|lieder|spiele|sticker|eltern)/.test(z) ? ['emma', 'leni'] : /^(pianova\/(#start)?|#\/home|)$/.test(z) ? [] : z.startsWith('pianova/') ? ['marcel', 'caro'] : ['marcel']);
  // von: Person, die hier gerade gespielt hat. Nur sie landet danach wieder an dieser Stelle. Ohne von: Link oder Lesezeichen
  const zurWahl = (von) => { W.halt = true; kurz.set('play01.ziel', JSON.stringify({ pfad: pfad(), von: von || '' })); kurz.del('play01.wer'); location.replace(ROOT + 'wer.html'); };
  const code = () => /^#\/frei\//.test(location.hash); // Freischalt-Link für die Gitarre

  // Online-Speicher (js/online.js): vor dem Öffnen kurz auf den neuesten Stand warten, höchstens 2,5 Sekunden
  const abgleich = (id) => {
    const o = window.ONLINE; if (!o || !o.konto()) return null;
    const p = ORT === 'wahl' ? o.bereit : id === W.id ? null : o.geben().then(() => o.holen(W.id));
    return p && Promise.race([p, new Promise((ja) => setTimeout(ja, 2500))]).catch(() => {});
  };
  let laeuft = false;
  W.waehle = async (id) => {
    if (laeuft) return; const warte = abgleich(id);
    if (warte) { laeuft = true; document.querySelectorAll(`[data-wer="${id}"]`).forEach((b) => b.classList.add('wer-laedt')); await warte; laeuft = false; }
    let z = null; try { z = JSON.parse(kurz.get('play01.ziel')); } catch (e) { /* kein Ziel */ } kurz.del('play01.ziel');
    const hin = z && (z.von ? z.von === id : gehoert(z.pfad).includes(id));
    kurz.set('play01.wer', id); kurz.set('play01.aktiv', Date.now());
    geh(hin ? z.pfad : start(id));
  };

  /* ---------- Beim Laden ---------- */
  if (window.SCHUTZ && window.SCHUTZ.halt) W.halt = true; // erst den beschädigten Stand klären
  if (ORT !== 'wahl' && speicher && !W.halt) {
    if (!gewaehlt) zurWahl();
    else if (Date.now() - (Number(kurz.get('play01.aktiv')) || 0) > PAUSE) zurWahl(W.id); // z. B. wiederhergestellter Tab
    else if (code() && W.id !== 'marcel') zurWahl();
    else if (!W.instr.includes(ORT)) { W.halt = true; location.replace(ROOT + start(W.id)); }
  }
  if (ORT !== 'wahl' && speicher && !W.halt) {
    if (W.id === 'marcel') set('play01.zuletzt', ORT);
    // Den Browser bitten, die Stände bei Platzmangel nicht wegzuräumen. Gilt für alle Profile auf dem Gerät. Ob er zustimmt, entscheidet er selbst
    try { const s = navigator.storage; if (s && s.persist) s.persisted().then((ja) => ja || s.persist()).catch(() => {}); } catch (e) { /* kennt der Browser nicht */ }
    let zuletzt = Date.now();
    const da = () => { zuletzt = Date.now(); kurz.set('play01.aktiv', zuletzt); };
    // Läuft auch nach dem Aufwachen: Ist die letzte Meldung zu alt, war die App im Hintergrund oder das Gerät aus
    const pruefe = () => { if (document.hidden || W.halt) return; if (Date.now() - zuletzt > PAUSE) zurWahl(W.id); else da(); };
    da(); setInterval(pruefe, 15000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (Date.now() - zuletzt <= PAUSE) da(); } else pruefe(); });
    addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); // aus dem Zwischenspeicher zurück (Zurück-Geste): immer den aktuellen Stand laden
  }

  /* ---------- Online-Speicher: Zeile für die Einstellungen ---------- */
  const lies = (k) => { try { return JSON.parse(get(k)); } catch (e) { return null; } };
  W.onlineText = () => {
    const k = lies('play01.konto'), s = lies('play01.status') || {};
    if (!k) return s.art === 'abgemeldet' ? 'Bitte melde dich neu an. Bis dahin bleiben die Stände auf diesem Gerät.' : 'Aus. Die Stände liegen nur auf diesem Gerät.';
    const wann = s.at ? `Zuletzt abgeglichen: ${new Date(s.at).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} Uhr.` : 'Noch nicht abgeglichen.';
    return s.art === 'ok' || !s.art ? wann : s.art === 'wartet' ? `Auf einem anderen Gerät wurde auch geübt. Beides kommt beim nächsten Profilwechsel zusammen. ${wann}` : s.art === 'netz' ? `Gerade nicht erreichbar. Du kannst normal weiterüben. ${wann}` : `Der letzte Abgleich hat nicht geklappt. Auf diesem Gerät ist alles gespeichert. ${wann}`;
  };
  W.onlineHtml = (klasse) => `<p class="wer-online-text" role="status">${W.onlineText()}</p><button type="button" class="${klasse}" data-online>Familie verwalten</button>`;
  addEventListener('play01-online', () => document.querySelectorAll('.wer-online-text').forEach((e) => { e.textContent = W.onlineText(); }));

  /* ---------- Auswahl und Profilknopf ---------- */
  // Letzter Stand auf der Karte, nur gelesen: wann zuletzt geübt und wo es weitergeht. Nie ein Vorwurf.
  const json = (k) => { try { return JSON.parse(get(k)) || {}; } catch (e) { return {}; } };
  const tagKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const zuletzt = (id) => {
    const p = LEUTE[id], st = json(p.stand), tage = Object.keys(st.days || {}).filter((k) => st.days[k] > 0);
    if (id === 'marcel') { const r = json('riff.practice'); tage.push(...Object.keys(r).filter((k) => r[k] >= 60)); }
    const letzt = tage.filter((k) => /^\d{4}-\d\d-\d\d$/.test(k)).sort().pop(); if (!letzt) return '';
    const diff = Math.round((new Date(tagKey(new Date()) + 'T12:00') - new Date(letzt + 'T12:00')) / 864e5);
    const wann = diff <= 0 ? 'Heute' : diff === 1 ? 'Gestern' : diff < 7 ? `Vor ${diff} Tagen` : 'Zuletzt am ' + new Date(letzt + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
    const verb = p.kids ? 'gespielt' : 'geübt', sterne = p.kids ? Object.values((st.kid || {}).stars || {}).reduce((n, x) => n + (+x || 0), 0) : 0;
    const wo = st.punkt && st.punkt.t ? `, weiter bei „${String(st.punkt.t).slice(0, 40)}“` : sterne ? `, ${sterne} ${sterne === 1 ? 'Stern' : 'Sterne'}` : '';
    return (diff >= 7 ? wann : wann + ' ' + verb) + wo;
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  W.zuletzt = zuletzt;
  // Übungszeit dieser Woche (ab Montag) in Minuten und Zahl der Übungstage
  W.woche = (id) => {
    const h = new Date(), days = id === 'marcel' ? json('riff.practice') : json(LEUTE[id].stand).days || {}; let sek = 0, tage = 0;
    for (let i = 0; i <= (h.getDay() + 6) % 7; i++) { const s = Number(days[tagKey(new Date(h.getFullYear(), h.getMonth(), h.getDate() - i))]) || 0; sek += s; if (s >= 60) tage++; }
    return { min: Math.round(sek / 60), tage };
  };
  W.rund = (id) => `<span class="wer-bild w-${id}${LEUTE[id].pb ? ' pb' : ''}" aria-hidden="true"><img src="${ROOT + LEUTE[id].klein}" alt=""></span>`;
  // Wolke neben dem Profilknopf der Erwachsenen: Stand des Abgleichs und Zugang zu „Familie verwalten“. Bei den Kindern gibt es sie nicht
  W.wolkeArt = () => { const k = lies('play01.konto'), a = (lies('play01.status') || {}).art; return (k && (a === 'ok' || !a) ? ' an' : '') + (a === 'abgemeldet' || a === 'fehler' ? ' achtung' : ''); };
  const WOLKE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.2 3.9 3.9 0 0 1 17.5 18z"/><path class="w-ok" d="M9.2 13.4l2 2 3.6-3.8"/></svg>';
  W.wolke = () => (W.kids ? '' : `<button type="button" class="wer-wolke im-kopf${W.wolkeArt()}" data-online aria-haspopup="dialog" aria-label="Familie verwalten">${WOLKE}</button>`);
  W.zeile = () => `<div class="wer-zeile${W.instr.length > 1 ? ' zwei' : ''}">${W.knopf()}${W.wolke()}</div>`;
  addEventListener('play01-online', () => document.querySelectorAll('.wer-wolke').forEach((e) => { const a = W.wolkeArt(); e.classList.toggle('an', a.includes('an')); e.classList.toggle('achtung', a.includes('achtung')); }));
  const karte = (id, klein) => { const p = LEUTE[id]; return `<button type="button" class="wer-karte w-${id}" data-wer="${id}"${klein && id === W.id ? ' aria-current="true"' : ''}><span class="wer-bild${p.pb ? ' pb' : ''}" aria-hidden="true"><img src="${ROOT + (klein ? p.klein : p.bild)}" alt="" decoding="async"></span><span class="wer-text"><b>${esc(p.name)}</b><small>${p.sub}</small>${klein ? '' : (() => { const z = zuletzt(id); return z ? `<small class="wer-zuletzt">${esc(z)}</small>` : ''; })()}</span>${klein && id === W.id ? '<svg class="wer-da" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : ''}</button>`; };
  W.karten = (klein) => Object.keys(LEUTE).map((id) => karte(id, klein)).join('');
  W.knopf = () => `<button type="button" class="wer-knopf" data-werauf aria-haspopup="dialog" aria-label="Profil ${esc(W.name)}, wechseln">${W.rund(W.id)}<b>${esc(W.name)}</b><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
  // Klein im Kopf einer Übung: nur das Bild
  // Im Kids-Bereich ohne Bild: Das Bild der Kinder ist Pico, und Pico steht dort schon als Hilfe-Knopf
  W.mini = () => `<button type="button" class="wer-mini${W.kids ? ' wer-mini-tuer' : ''}" data-werauf aria-haspopup="dialog" aria-label="${esc(W.name)}, Profil wechseln">${W.kids ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4H6v16h8M10 12h11M17 8l4 4-4 4"/></svg>' : W.rund(W.id)}</button>`;
  // Die App kann hier eintragen, wie sie eine laufende Übung anhält (sagt, ob eine Stelle gespeichert wurde) und fortsetzt
  W.halte = null; W.weiter = null;
  let dlg = null;
  const auf = () => {
    const gemerkt = W.halte ? W.halte() : false;
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'wer-dlg'; dlg.setAttribute('aria-labelledby', 'wer-t');
      dlg.innerHTML = `<header><h2 id="wer-t">Wer spielt?</h2><button type="button" class="wer-zu" aria-label="Schließen">×</button></header><p class="wer-info" role="status"></p><div class="wer-liste">${W.karten(true)}</div>`;
      document.body.append(dlg);
      dlg.addEventListener('close', () => { if (W.weiter) W.weiter(); });
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.wer-zu')) dlg.close(); });
    }
    dlg.querySelector('.wer-info').textContent = gemerkt ? 'Deine Übung ist gespeichert.' : '';
    dlg.showModal(); dlg.querySelector('[aria-current]').focus();
  };
  W.zurFamilie = () => { kurz.set('play01.ziel', JSON.stringify({ pfad: pfad(), von: W.id })); location.href = ROOT + 'wer.html#konto'; };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-werauf]')) { auf(); return; }
    if (ORT !== 'wahl' && e.target.closest('[data-online]')) { // Erwachsene bleiben, wo sie sind. Aus dem Kids-Bereich geht es über „Wer spielt?“
      if (W.kids) W.zurFamilie(); else import(ROOT + 'js/online-konto.js').then((m) => m.auf()).catch(W.zurFamilie);
      return;
    }
    const b = e.target.closest('[data-wer]'); if (!b) return;
    if (dlg && dlg.open && b.dataset.wer === W.id) { dlg.close(); return; }
    W.waehle(b.dataset.wer);
  });
})();
