// „Familie verwalten“ auf der Seite „Wer spielt?“: Namen und Lernwege der Profile, Online-Speicher und Datensicherung.
// Eine Rechenaufgabe hält die Kinder draußen. Sie ist eine Hürde, kein Passwort: Die Lernstände online schützt die Anmeldung.
import { konto, anmelden, abmelden, ersterAbgleich, abgleichen } from './online.js';
import { save, readBackup, restore, lastSave } from './sicherung.js';

const W = window.WER, wolke = document.querySelector('.wer-wolke'), $ = (s) => d.querySelector(s);
const zeichne = () => { const k = konto(); let s = {}; try { s = JSON.parse(localStorage.getItem('play01.status')) || {}; } catch (e) { /* leer */ } wolke.classList.toggle('an', !!k && (s.art === 'ok' || !s.art)); wolke.classList.toggle('achtung', s.art === 'abgemeldet' || s.art === 'fehler'); };
const d = document.createElement('dialog'); d.className = 'wer-dlg wer-konto'; d.setAttribute('aria-labelledby', 'konto-t');
const kopf = '<header><h2 id="konto-t">Familie verwalten</h2><button type="button" class="wer-zu" aria-label="Schließen">×</button></header>';
const GRUND = { falsch: 'E-Mail oder Passwort stimmt nicht.', zuoft: 'Zu viele Versuche. Warte bitte ein paar Minuten.', netz: 'Der Online-Speicher ist gerade nicht erreichbar. Prüf bitte die Internetverbindung.' };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VORGABE = (i) => `Profil ${i + 1}`;

/* ---------- Rechenaufgabe ---------- */
let a = 0, b = 0;
const zufall = (von, bis, nicht) => { let x; do x = von + Math.floor(Math.random() * (bis - von + 1)); while (x === nicht); return x; };
function aufgabe(meldung = '') {
  a = zufall(12, 19, a); b = zufall(6, 9, b);
  d.innerHTML = `${kopf}<form data-form="rechnen" novalidate><p>Dieser Bereich ist für Erwachsene. Bitte rechne kurz:</p><label class="fam-rechnen"><span>Wie viel ist ${a} × ${b}?</span><input name="ergebnis" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4"></label><p class="wer-meld" role="alert">${meldung}</p><button class="wer-tat">Weiter</button></form>`;
}

/* ---------- Inhalt ---------- */
const kontoHtml = () => {
  const k = konto();
  return k
    ? `<p>Angemeldet als ${esc(k.email)}. Namen und Lernstände aller Profile gleichen sich mit euren anderen Geräten ab.</p><p class="wer-online-text" role="status">${W.onlineText()}</p><button type="button" class="wer-tat zwei" data-jetzt>Jetzt abgleichen</button><button type="button" class="wer-tat zwei" data-weg>Auf diesem Gerät abmelden</button>`
    : `<p>Ein Konto für die ganze Familie. Danach findet jeder seinen Stand auf allen Geräten, auf denen ihr angemeldet seid.</p><form data-form="anmelden"><label>E-Mail<input type="email" name="email" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Passwort<input type="password" name="passwort" autocomplete="current-password" required></label><p class="wer-meld" role="alert"></p><button class="wer-tat">Anmelden</button></form>`;
};
const wegVon = (id) => { let k = {}; try { k = JSON.parse(localStorage.getItem(W.LEUTE[id].stand)).kid || {}; } catch (e) { /* noch kein Stand */ } return W.weg(id) || (['klein', 'gross'].includes(k.weg) ? k.weg : id === 'leni' ? 'klein' : 'gross'); };
const profileHtml = () => `<form data-form="profile">${Object.entries(W.LEUTE).map(([id, p], i) => `<fieldset class="fam-p w-${id}"><legend>${VORGABE(i)} · ${p.kids ? 'Kind' : p.sub}</legend><label>Name<input name="name-${id}" value="${p.eigen ? esc(p.name) : ''}" placeholder="${VORGABE(i)}" maxlength="20" autocomplete="off" spellcheck="false"></label>${p.kids ? `<label>Lernweg<select name="weg-${id}"><option value="klein">Klein: kurze, einfache Lieder</option><option value="gross"${wegVon(id) === 'gross' ? ' selected' : ''}>Groß: mit Takt, Akkorden und Noten</option></select></label>` : ''}</fieldset>`).join('')}<p class="wer-meld" role="status"></p><button class="wer-tat">Speichern</button></form>`;
function inhalt() {
  const t = lastSave();
  d.innerHTML = `${kopf}<section><h3>Profile</h3><p>${konto() ? 'Die Namen stehen nur in eurem Konto und auf euren Geräten.' : 'Ohne Anmeldung gelten die Namen nur auf diesem Gerät.'}</p>${profileHtml()}</section><section><h3>Online-Speicher</h3><div class="fam-konto">${kontoHtml()}</div></section><section><h3>Datensicherung</h3><p>Eine Datei mit allen Profilen. Beim Einspielen geht nichts verloren.</p><button type="button" class="wer-tat zwei" data-sichern>Jetzt sichern</button><button type="button" class="wer-tat zwei" data-einspielen>Sicherung einspielen</button><input type="file" accept=".json,application/json" hidden><p class="wer-meld fam-info" role="status">${t ? `Letzte Sicherung: ${new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}.` : ''}</p></section>`;
}
const nurKonto = () => { $('.fam-konto').innerHTML = kontoHtml(); };
// Auf den Karten stehen danach die neuen Namen und der neue letzte Stand
const karten = () => { W.ladeNamen(); const w = document.getElementById('wahl'), h = document.createElement('div'); h.innerHTML = W.karten(); if (h.textContent !== w.textContent && !w.querySelector('.wer-laedt')) { w.classList.add('ruhig'); w.innerHTML = h.innerHTML; } };

const auf = () => { aufgabe(); if (!d.open) d.showModal(); $('[name=ergebnis]').focus(); };
document.body.append(d);
wolke.onclick = auf;
d.addEventListener('close', () => { d.innerHTML = ''; if (location.hash) history.replaceState(null, '', location.pathname); }); // beim nächsten Öffnen wird wieder gerechnet
d.addEventListener('click', async (e) => {
  if (e.target === d || e.target.closest('.wer-zu')) { d.close(); return; }
  const t = e.target.closest('button'); if (!t) return;
  if ('jetzt' in t.dataset) { t.disabled = true; t.textContent = 'Gleicht ab …'; await abgleichen(); if (d.open) nurKonto(); }
  if ('weg' in t.dataset) { t.disabled = true; await abgleichen(); await abmelden(); zeichne(); if (d.open) nurKonto(); }
  if ('sichern' in t.dataset) { const i = $('.fam-info'); try { await save(); i.textContent = 'Gesichert. Leg die Datei an einem Ort ab, den du wiederfindest.'; } catch (x) { if (x.name !== 'AbortError') i.textContent = 'Das Sichern hat nicht geklappt. Versuch es noch einmal.'; } }
  if ('einspielen' in t.dataset) $('input[type=file]').click();
});
d.addEventListener('change', async (e) => {
  if (e.target.type !== 'file') return; const f = e.target.files[0], i = $('.fam-info'); e.target.value = ''; if (!f) return;
  try { await restore(await readBackup(f)); i.textContent = 'Eingespielt. Alle Stände sind zusammengeführt.'; karten(); } catch (x) { i.textContent = x.message || 'Das Einspielen hat nicht geklappt.'; }
});
d.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, t = f.querySelector('button.wer-tat'), m = f.querySelector('.wer-meld');
  if (f.dataset.form === 'rechnen') {
    if (Number(f.ergebnis.value.trim() || NaN) === a * b) { inhalt(); d.scrollTop = 0; $('.wer-zu').focus(); } else { aufgabe('Das stimmt nicht. Hier ist eine neue Aufgabe.'); $('[name=ergebnis]').focus(); }
    return;
  }
  if (f.dataset.form === 'profile') {
    const namen = {}, weg = {}; Object.entries(W.LEUTE).forEach(([id, p]) => { namen[id] = f['name-' + id].value; if (p.kids && f['weg-' + id].value !== wegVon(id)) weg[id] = f['weg-' + id].value; });
    const gut = W.setzeFamilie({ namen, weg }); karten();
    Object.entries(W.LEUTE).forEach(([id, p]) => { f['name-' + id].value = p.eigen ? p.name : ''; }); // so, wie es gespeichert ist
    if (!gut) { m.textContent = 'Das Speichern hat nicht geklappt. Der Speicher auf diesem Gerät ist voll oder gesperrt.'; return; }
    if (!konto()) { m.textContent = 'Gespeichert, auf diesem Gerät.'; return; }
    t.disabled = true; m.textContent = 'Speichert …'; const online = await abgleichen(); t.disabled = false;
    m.textContent = online ? 'Gespeichert, auch für eure anderen Geräte.' : 'Auf diesem Gerät gespeichert. Der Abgleich folgt, sobald ihr wieder online seid.'; return;
  }
  t.disabled = true; t.textContent = 'Meldet an …'; m.textContent = '';
  try { await anmelden(f.email.value.trim(), f.passwort.value); t.textContent = 'Gleicht ab …'; await ersterAbgleich(); karten(); if (d.open) inhalt(); } catch (x) { m.textContent = GRUND[x.art] || 'Das hat nicht geklappt. Versuch es noch einmal.'; t.disabled = false; t.textContent = 'Anmelden'; }
  zeichne();
});
addEventListener('play01-online', () => { zeichne(); karten(); }); zeichne();
if (location.hash === '#konto') auf();
