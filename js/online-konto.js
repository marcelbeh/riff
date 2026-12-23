// Dialog „Online-Speicher“ auf der Seite „Wer spielt?“: anmelden, Stand ansehen, abmelden.
import { konto, anmelden, abmelden, ersterAbgleich, abgleichen } from './online.js';

const W = window.WER, wolke = document.querySelector('.wer-wolke');
const zeichne = () => { const k = konto(); let s = {}; try { s = JSON.parse(localStorage.getItem('play01.status')) || {}; } catch (e) { /* leer */ } wolke.classList.toggle('an', !!k && (s.art === 'ok' || !s.art)); wolke.classList.toggle('achtung', s.art === 'abgemeldet' || s.art === 'fehler'); };
const d = document.createElement('dialog'); d.className = 'wer-dlg wer-konto'; d.setAttribute('aria-labelledby', 'konto-t');
const kopf = '<header><h2 id="konto-t">Online-Speicher</h2><button type="button" class="wer-zu" aria-label="Schließen">×</button></header>';
const GRUND = { falsch: 'E-Mail oder Passwort stimmt nicht.', zuoft: 'Zu viele Versuche. Warte bitte ein paar Minuten.', netz: 'Der Online-Speicher ist gerade nicht erreichbar. Prüf bitte die Internetverbindung.' };
const email = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function inhalt() {
  const k = konto();
  d.innerHTML = kopf + (k
    ? `<p>Angemeldet als ${email(k.email)}. Lernstände von Marcel, Caro, Emma und Leni gleichen sich mit euren anderen Geräten ab.</p><p class="wer-online-text" role="status">${W.onlineText()}</p><button type="button" class="wer-tat" data-jetzt>Jetzt abgleichen</button><button type="button" class="wer-tat zwei" data-weg>Auf diesem Gerät abmelden</button>`
    : `<p>Ein Konto für die ganze Familie. Danach findet jeder seinen Stand auf allen Geräten, auf denen ihr angemeldet seid.</p><form><label>E-Mail<input type="email" name="email" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Passwort<input type="password" name="passwort" autocomplete="current-password" required></label><p class="wer-meld" role="alert"></p><button class="wer-tat">Anmelden</button></form>`);
}
const auf = () => { inhalt(); if (!d.open) d.showModal(); };
document.body.append(d);
wolke.onclick = auf;
d.addEventListener('close', () => { if (location.hash) history.replaceState(null, '', location.pathname); });
d.addEventListener('click', async (e) => {
  if (e.target === d || e.target.closest('.wer-zu')) { d.close(); return; }
  const b = e.target.closest('button'); if (!b) return;
  if ('jetzt' in b.dataset) { b.disabled = true; b.textContent = 'Gleicht ab …'; await abgleichen(); inhalt(); }
  if ('weg' in b.dataset) { b.disabled = true; await abgleichen(); await abmelden(); zeichne(); inhalt(); }
});
d.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, b = f.querySelector('button'), m = f.querySelector('.wer-meld');
  b.disabled = true; b.textContent = 'Meldet an …'; m.textContent = '';
  try { await anmelden(f.email.value.trim(), f.passwort.value); b.textContent = 'Gleicht ab …'; await ersterAbgleich(); inhalt(); } catch (x) { m.textContent = GRUND[x.art] || 'Das hat nicht geklappt. Versuch es noch einmal.'; b.disabled = false; b.textContent = 'Anmelden'; }
  zeichne();
});
addEventListener('play01-online', zeichne); zeichne();
// Nach dem Holen steht auf den Karten der neue letzte Stand
addEventListener('play01-online', () => { const w = document.getElementById('wahl'), h = document.createElement('div'); h.innerHTML = W.karten(); if (h.textContent !== w.textContent && !w.querySelector('.wer-laedt')) { w.classList.add('ruhig'); w.innerHTML = h.innerHTML; } });
if (location.hash === '#konto') auf();
