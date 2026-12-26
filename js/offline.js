// Offline-Betrieb: schaltet neue Versionen ein und zeigt in den Einstellungen, ob alles auf dem Gerät liegt. Der Speicher selbst steht in sw.js
const SW = 'serviceWorker' in navigator ? navigator.serviceWorker : null;

// Nur auf „Wer spielt?“: Dort übt niemand, also darf die neue Version sofort übernehmen
export function einschalten() {
  if (!SW) return;
  SW.register('sw.js').then((r) => {
    const los = (w) => { if (w && SW.controller) w.postMessage('einschalten'); };
    const warte = (w) => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') los(w); }); };
    los(r.waiting); warte(r.installing); r.addEventListener('updatefound', () => warte(r.installing));
  }).catch(() => {});
}

// Fragt den Service Worker. Ohne Antwort (gesperrtes Fenster, erster Start): null
const frage = async (art, ms) => {
  if (!SW) return null;
  const r = await SW.getRegistration(), w = r && r.active; if (!w) return null;
  return new Promise((ja) => { const k = new MessageChannel(), t = setTimeout(() => ja(null), ms); k.port1.onmessage = (e) => { clearTimeout(t); ja(e.data); }; w.postMessage(art, [k.port2]); });
};

const zahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
// songs: nur an der Gitarre. fehlt() nennt die Zahl fehlender Songs, laden() holt sie
export async function zeige(el, klasse, songs) {
  if (!el) return;
  const mal = (text, knopf) => { el.innerHTML = `<p class="offline-text" role="status">${text}</p>${knopf ? `<button type="button" class="${klasse}">${knopf}</button>` : ''}`; const b = el.querySelector('button'); if (b) b.onclick = laden; };
  const stand = async () => {
    const [a, s] = await Promise.all([frage('stand', 4000), songs ? songs.fehlt() : 0]);
    if (!a) return mal('Noch nicht bereit. Öffne PLAY 01 einmal mit Internet und warte einen Moment.', 'Noch einmal prüfen');
    const offen = [a.fehlt && zahl(a.fehlt, 'Datei', 'Dateien'), s && zahl(s, 'Song', 'Songs')].filter(Boolean);
    if (!offen.length) return mal(songs && !songs.frei ? 'Offline bereit. Die geschützten Songs kommen dazu, sobald du sie freischaltest.' : 'Offline bereit. Alles liegt auf diesem Gerät.');
    mal(`Es ${a.fehlt + s === 1 ? 'fehlt' : 'fehlen'} noch ${offen.join(' und ')}.${navigator.onLine ? '' : ' Zum Laden brauchst du Internet.'}`, 'Alles laden');
  };
  async function laden() {
    mal('Wird geladen. Lass PLAY 01 so lange offen.');
    await Promise.all([frage('laden', 180000), songs ? songs.laden() : 0]).catch(() => {});
    await stand();
  }
  mal('Wird geprüft …'); await stand();
}
