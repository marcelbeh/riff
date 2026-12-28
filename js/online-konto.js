// „Familie verwalten“: Profile (Name, Bild, Lernweg), Konto mit Abgleich und Datensicherung.
// Auf „Wer spielt?“ und, für die Erwachsenen, aus ihrem Profil heraus. Dort steckt der Stand der Person im Speicher der Seite:
// Abgeglichen wird dann alles außer ihrem Stand, und Anmelden und Einspielen laufen über „Wer spielt?“.
// Eine Rechenaufgabe hält die Kinder draußen. Sie ist eine Hürde, kein Passwort: Die Lernstände online schützt die Anmeldung.
import { konto, anmelden, abmelden, ersterAbgleich, abgleichen } from './online.js';
import { save, readBackup, restore, lastSave } from './sicherung.js';

const W = window.WER, WAHL = W.ort === 'wahl', $ = (s) => d.querySelector(s);
const d = document.createElement('dialog'); d.className = 'wer-dlg fam'; d.setAttribute('aria-labelledby', 'konto-t');
const GRUND = { falsch: 'E-Mail oder Passwort stimmt nicht.', zuoft: 'Zu viele Versuche. Warte bitte ein paar Minuten.', netz: 'Der Online-Speicher ist gerade nicht erreichbar. Prüf bitte die Internetverbindung.' };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (p, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = { profile: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.200a6.500 6.500 0 0 1 3.500 5.800"/>', konto: '<path d="M7 18a4.500 4.500 0 0 1-.6-8.960A6 6 0 0 1 18 10.200 3.900 3.900 0 0 1 17.500 18z"/>', daten: '<path d="M12 3v11M8 10.500l4 4 4-4M4 17v2.500A1.500 1.500 0 0 0 5.500 21h13a1.500 1.500 0 0 0 1.500-1.500V17"/>', vor: '<path d="M9 5l7 7-7 7"/>', zurueck: '<path d="M15 5l-7 7 7 7"/>', haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', schloss: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
const VORGABE = (id) => `Profil ${Object.keys(W.LEUTE).indexOf(id) + 1}`;
let a = 0, b = 0, reiter = 'profile', person = null, geaendert = false;

const kopf = (titel, zurueck) => `<header>${zurueck ? `<button type="button" class="fam-rund" data-zurueck aria-label="Zurück zu den Profilen">${svg(I.zurueck)}</button>` : ''}<h2 id="konto-t">${titel}</h2><button type="button" class="fam-rund wer-zu" aria-label="Schließen">${svg(I.x)}</button></header>`;

/* ---------- Rechenaufgabe ---------- */
const zufall = (von, bis, nicht) => { let x; do x = von + Math.floor(Math.random() * (bis - von + 1)); while (x === nicht); return x; };
function aufgabe(meldung = '') {
  a = zufall(12, 19, a); b = zufall(6, 9, b); d.classList.add('eng');
  d.innerHTML = `${kopf('Familie verwalten')}<form class="fam-tor" data-form="rechnen" novalidate><span class="fam-schloss">${svg(I.schloss, 28)}</span><p>Dieser Bereich ist für Erwachsene.<br>Bitte rechne kurz.</p><label class="fam-rechnen"><span>Wie viel ist ${a} × ${b}?</span><input name="ergebnis" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4"></label><p class="wer-meld" role="alert">${meldung}</p><button class="wer-tat">Weiter</button></form>`;
}

/* ---------- Profile ---------- */
const zeit = (id) => { const w = W.woche(id); return w.min ? `${w.min} Min. diese Woche` : W.zuletzt(id) ? 'Diese Woche noch Pause' : 'Noch nicht gestartet'; };
const wegVon = (id) => { let k = {}; try { k = JSON.parse(localStorage.getItem(W.LEUTE[id].stand)).kid || {}; } catch (e) { /* noch kein Stand */ } return W.weg(id) || (['klein', 'gross'].includes(k.weg) ? k.weg : id === 'leni' ? 'klein' : 'gross'); };
const rund = (key) => `<img src="${W.root}assets/profil/${key}-k.webp" alt="" width="176" height="176" decoding="async">`;
const liste = () => `<div class="fam-liste">${Object.entries(W.LEUTE).map(([id, p]) => `<button type="button" class="fam-p" data-person="${id}"><span class="fam-bild w-${id}">${rund(p.bildwahl)}</span><span class="fam-text"><b>${esc(p.name)}</b><small>${p.kids ? `Kind, ${wegVon(id) === 'klein' ? 'kleiner' : 'großer'} Lernweg` : p.sub}</small><small class="fam-zeit">${zeit(id)}</small></span>${svg(I.vor, 20)}</button>`).join('')}</div>${konto() ? '' : '<p class="fam-hinweis">Ohne Anmeldung gelten Namen und Bilder nur auf diesem Gerät.</p>'}<p class="wer-meld" role="status"></p>`;
function profil(id) {
  person = id; const p = W.LEUTE[id], w = W.woche(id), z = W.zuletzt(id), weg = wegVon(id), B = Object.entries(W.BILDER[p.kids ? 'kids' : 'gross']), gruppen = p.kids ? [['', B]] : [['Mama und Papa Pico', B.slice(10, 18)], ['Musik', B.slice(0, 10)], ['Pico', B.slice(18)]];
  d.innerHTML = `${kopf('Profil bearbeiten', true)}<form class="fam-form" data-form="profil"><div class="fam-inhalt">
    <div class="fam-kopf"><span class="fam-bild gross w-${id}">${rund(p.bildwahl)}</span><label>Name<input name="name" value="${p.eigen ? esc(p.name) : ''}" placeholder="${VORGABE(id)}" maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></div>
    <dl class="fam-werte"><div><dt>Diese Woche</dt><dd>${w.min} Min.</dd></div><div><dt>Übungstage</dt><dd>${w.tage}</dd></div><div><dt>Letzter Stand</dt><dd>${z ? esc(z.split(',')[0]) : 'Noch nichts'}</dd></div></dl>
    <fieldset><legend>Profilbild</legend>${gruppen.map(([titel, l]) => `${titel ? `<p class="fam-gruppe">${titel}</p>` : ''}<div class="fam-bilder">${l.map(([k, t]) => `<label><input type="radio" name="bild" value="${k}" aria-label="${t}"${k === p.bildwahl ? ' checked' : ''}><span>${rund(k)}<i>${svg(I.haken, 16)}</i></span></label>`).join('')}</div>`).join('')}</fieldset>
    ${p.kids ? `<fieldset><legend>Lernweg</legend><div class="fam-wege">${[['klein', 'Klein', 'Kurze, einfache Lieder für den Anfang'], ['gross', 'Groß', 'Mit Takt, Akkorden, beiden Händen und Noten']].map(([k, t, s]) => `<label><input type="radio" name="weg" value="${k}"${k === weg ? ' checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</div><p class="fam-hinweis">Sterne und Sticker bleiben beim Wechsel erhalten.</p></fieldset>` : ''}
    </div><footer><p class="wer-meld" role="status"></p><button class="wer-tat">Speichern</button></footer></form>`;
  d.scrollTop = 0;
}

/* ---------- Konto und Daten ---------- */
const kontoHtml = () => {
  const k = konto(), an = W.wolkeArt().includes('an');
  return k
    ? `<div class="fam-karte"><span class="fam-status${an ? ' an' : ''}">${svg(I.konto, 26)}</span><div><b>${esc(k.email)}</b><p class="wer-online-text" role="status">${W.onlineText()}</p></div></div><button type="button" class="wer-tat" data-jetzt>Jetzt abgleichen</button><button type="button" class="wer-tat zwei" data-weg>Auf diesem Gerät abmelden</button><p class="fam-hinweis">Abgeglichen werden Namen, Bilder und Lernstände aller Profile. Beim Abmelden bleibt auf diesem Gerät alles erhalten.</p>`
    : `<p>Ein Konto für die ganze Familie. Danach findet jeder seinen Stand auf allen Geräten, auf denen ihr angemeldet seid.</p><form data-form="anmelden"><label>E-Mail<input type="email" name="email" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Passwort<input type="password" name="passwort" autocomplete="current-password" required></label><p class="wer-meld" role="alert"></p><button class="wer-tat">Anmelden</button></form>`;
};
const datenHtml = () => { const t = lastSave(); return `<div class="fam-karte"><span class="fam-status${t ? ' an' : ''}">${svg(I.daten, 26)}</span><div><b>Sicherungsdatei</b><p class="fam-info" role="status">${t ? `Zuletzt gesichert am ${new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Auf diesem Gerät noch nicht gesichert.'}</p></div></div><button type="button" class="wer-tat" data-sichern>Jetzt sichern</button><button type="button" class="wer-tat zwei" data-einspielen>Sicherung einspielen</button><input type="file" accept=".json,application/json" hidden><p class="fam-hinweis">Die Datei enthält alle vier Profile. Beim Einspielen wird zusammengeführt, dabei geht nichts verloren.${WAHL ? '' : ' Dafür geht es kurz zu „Wer spielt?“.'}</p>`; };
const REITER = { profile: ['Profile', liste], konto: ['Konto', kontoHtml], daten: ['Sicherung', datenHtml] };
function inhalt(r = reiter) {
  reiter = r; person = null; d.classList.remove('eng');
  d.innerHTML = `${kopf('Familie verwalten')}<nav class="fam-reiter" aria-label="Bereiche">${Object.entries(REITER).map(([k, [t]]) => `<button type="button" data-reiter="${k}"${k === r ? ' aria-current="page"' : ''}>${svg(I[k], 20)}${t}</button>`).join('')}</nav><div class="fam-inhalt fam-${r}">${REITER[r][1]()}</div>`;
  d.scrollTop = 0;
}
const nurKonto = () => { if (d.open && reiter === 'konto' && $('.fam-konto')) $('.fam-konto').innerHTML = kontoHtml(); };
// Auf den Karten stehen danach die neuen Namen, Bilder und der neue letzte Stand
const karten = () => { W.ladeNamen(); const w = document.getElementById('wahl'); if (!w) return; const h = document.createElement('div'); h.innerHTML = W.karten(); if (h.innerHTML !== w.innerHTML && !w.querySelector('.wer-laedt')) { w.classList.add('ruhig'); w.innerHTML = h.innerHTML; } };
const alles = () => abgleichen(WAHL ? '' : W.id);

export const auf = () => { if (W.halte) W.halte(); reiter = 'profile'; geaendert = false; aufgabe(); if (!d.open) d.showModal(); $('[name=ergebnis]').focus(); };
document.body.append(d);
d.addEventListener('close', () => { // beim nächsten Öffnen wird wieder gerechnet
  d.innerHTML = ''; if (WAHL && location.hash) history.replaceState(null, '', location.pathname);
  if (!WAHL && geaendert) location.reload(); else if (W.weiter) W.weiter(); // im Profil: Name und Bild überall neu zeichnen
});
d.addEventListener('click', async (e) => {
  if (e.target === d || e.target.closest('.wer-zu')) { d.close(); return; }
  const t = e.target.closest('button'); if (!t) return; const x = t.dataset;
  if (x.reiter) { inhalt(x.reiter); $(`[data-reiter=${x.reiter}]`).focus(); }
  if (x.person) { profil(x.person); $('[data-zurueck]').focus(); }
  if ('zurueck' in x) { const id = person; inhalt('profile'); $(`[data-person=${id}]`).focus(); }
  if ('jetzt' in x) { t.disabled = true; t.textContent = 'Gleicht ab …'; await alles(); nurKonto(); }
  if ('weg' in x) { t.disabled = true; await alles(); await abmelden(); dispatchEvent(new CustomEvent('play01-online')); nurKonto(); }
  if ('sichern' in x) { const i = $('.fam-info'); try { await save(); i.textContent = 'Gesichert. Leg die Datei an einem Ort ab, den du wiederfindest.'; } catch (f) { if (f.name !== 'AbortError') i.textContent = 'Das Sichern hat nicht geklappt. Versuch es noch einmal.'; } }
  if ('einspielen' in x) { if (WAHL) $('input[type=file]').click(); else W.zurFamilie(); }
});
d.addEventListener('change', async (e) => {
  if (e.target.name === 'bild') { $('.fam-bild.gross').innerHTML = rund(e.target.value); return; }
  if (e.target.type !== 'file') return; const f = e.target.files[0], i = $('.fam-info'); e.target.value = ''; if (!f) return;
  try { await restore(await readBackup(f)); i.textContent = 'Eingespielt. Alle Stände sind zusammengeführt.'; karten(); } catch (x) { i.textContent = x.message || 'Das Einspielen hat nicht geklappt.'; }
});
d.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, t = f.querySelector('button.wer-tat'), m = f.querySelector('.wer-meld');
  if (f.dataset.form === 'rechnen') {
    if (Number(f.ergebnis.value.trim() || NaN) === a * b) { inhalt(); $('.fam-p').focus(); } else { aufgabe('Das stimmt nicht. Hier ist eine neue Aufgabe.'); $('[name=ergebnis]').focus(); }
    return;
  }
  if (f.dataset.form === 'profil') {
    const id = person, kids = W.LEUTE[id].kids, weg = kids && f.elements.weg.value !== wegVon(id) ? { [id]: f.elements.weg.value } : {};
    const gut = W.setzeFamilie({ namen: { [id]: f.elements.name.value }, bild: f.elements.bild.value ? { [id]: f.elements.bild.value } : {}, weg });
    if (!gut) { m.textContent = 'Das Speichern hat nicht geklappt. Der Speicher auf diesem Gerät ist voll oder gesperrt.'; return; }
    geaendert = true; karten(); inhalt('profile'); $(`[data-person=${id}]`).focus();
    const info = $('.wer-meld'); info.textContent = konto() ? 'Speichert …' : 'Gespeichert, auf diesem Gerät.'; if (!konto()) return;
    const online = await alles(); let s = {}; try { s = JSON.parse(localStorage.getItem('play01.status')) || {}; } catch (x) { /* leer */ }
    info.textContent = online || s.art === 'wartet' ? 'Gespeichert, auch für eure anderen Geräte.' : 'Auf diesem Gerät gespeichert. Der Abgleich folgt, sobald ihr wieder online seid.'; return;
  }
  t.disabled = true; t.textContent = 'Meldet an …'; m.textContent = '';
  try {
    await anmelden(f.email.value.trim(), f.passwort.value);
    if (!WAHL) { W.zurFamilie(); return; } // dort gleicht sich auch der eigene Stand ab
    t.textContent = 'Gleicht ab …'; await ersterAbgleich(); karten(); if (d.open) inhalt('konto');
  } catch (x) { m.textContent = GRUND[x.art] || 'Das hat nicht geklappt. Versuch es noch einmal.'; t.disabled = false; t.textContent = 'Anmelden'; }
  dispatchEvent(new CustomEvent('play01-online'));
});
addEventListener('play01-online', karten);
if (WAHL) { document.querySelector('.wer-wolke').onclick = auf; dispatchEvent(new CustomEvent('play01-online')); if (location.hash === '#konto') auf(); }
