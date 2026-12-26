// Datenschutz im Wortsinn: läuft als erstes Skript auf jeder Seite, bevor ein Lernstand gelesen oder geschrieben wird.
//  1. Schutzkopie aller Stände in einem getrennten Speicher (IndexedDB „play01-schutz“): beim ersten Start, danach täglich,
//     vor jedem Einspielen und vor jedem Zurücksetzen. Die allererste Kopie bleibt immer erhalten.
//  2. Unlesbare Stände werden nie überschrieben: Die App hält an und bietet die Schutzkopie an.
//  3. Fehlt gegenüber der letzten Kopie etwas, meldet sie es.
//  4. Schlägt das Speichern fehl, sagt sie es.
(() => {
  const S = window.SCHUTZ = { halt: false, zu: false };
  let lager; try { lager = window.localStorage; lager.getItem('x'); } catch (e) { S.kopie = async () => null; S.liste = async () => []; return; } // kein Speicher: nichts zu schützen
  const MEINS = /^(riff|pianova)\./, BEHALTEN = 6;
  // Diese Einträge müssen ein lesbares Objekt sein
  const STAND = /^(pianova\.(v1|kids|leni|caro)|pianova\.song\..+|riff\.(school|hals|ohr|licks|practice|practice\.art|bootcamp|sound|notiz|mess))$/;
  const BEREICH = { 'pianova.v1': 'Keyboard von {marcel}', 'pianova.caro': 'Keyboard von {caro}', 'pianova.kids': 'Bereich von {emma}', 'pianova.leni': 'Bereich von {leni}', 'riff.practice': 'Übungszeit an der Gitarre', 'riff.practice.art': 'Übungszeit an der Gitarre', 'riff.school': 'Gitarrenschule', 'riff.mess': 'Messwerte an der Gitarre' };
  // Die Namen kommen aus js/wer.js, das nach diesem Skript läuft
  const bereich = (k) => BEREICH[k] && BEREICH[k].replace(/\{(\w+)\}/, (_, id) => { const p = window.WER && window.WER.LEUTE[id]; return p ? p.name.replace(/[&<>"]/g, '') : 'einem Profil'; });
  const lies = (t) => { try { const x = JSON.parse(t); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } };
  const abbild = () => { const r = {}; for (let i = 0; i < lager.length; i++) { const k = lager.key(i); if (MEINS.test(k)) r[k] = lager.getItem(k); } return r; };

  /* ---------- Schreiben überwachen ---------- */
  const roh = Storage.prototype.setItem, rohWeg = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) {
    if (this !== lager) return roh.call(this, k, v);
    if (S.zu && MEINS.test(k)) return undefined; // angehalten: nichts überschreiben
    try { return roh.call(this, k, v); } catch (e) { if (MEINS.test(k)) voll(); throw e; }
  };
  Storage.prototype.removeItem = function (k) { if (this === lager && S.zu && MEINS.test(k)) return undefined; return rohWeg.call(this, k); };

  /* ---------- Speicher der Kopien ---------- */
  const auf = (name, version, bau) => new Promise((ja, nein) => { const q = indexedDB.open(name, version); q.onupgradeneeded = () => { if (bau) bau(q.result); else q.transaction.abort(); }; q.onsuccess = () => ja(q.result); q.onerror = () => nein(q.error); });
  const db = () => auf('play01-schutz', 1, (d) => d.createObjectStore('kopien', { keyPath: 'at' }));
  const tu = async (mode, fn) => { const d = await db(); try { return await new Promise((ja, nein) => { const t = d.transaction('kopien', mode), q = fn(t.objectStore('kopien')); t.oncomplete = () => ja(q && q.result); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); } };
  // Passagen und sichere Tempi aus dem Gitarren-Studio. Gibt es die Datenbank noch nicht, wird sie hier nicht angelegt.
  const passagen = async () => { let d; try { d = await auf('riff', 1); } catch (e) { return {}; } try { return await new Promise((ja) => { const q = d.transaction('songs').objectStore('songs').getAll(); q.onsuccess = () => ja(Object.fromEntries(q.result.filter((s) => (s.passages || []).length).map((s) => [s.id, s.passages]))); q.onerror = () => ja({}); }); } catch (e) { return {}; } finally { d.close(); } };
  S.liste = async () => { try { return (await tu('readonly', (s) => s.getAll())).sort((a, b) => b.at - a.at); } catch (e) { return []; } };
  S.kopie = async (grund, daten = abbild()) => {
    try {
      const alle = await S.liste(), k = { at: Math.max(Date.now(), alle.length ? alle[0].at + 1 : 0), grund, ls: daten, passages: await passagen() };
      await tu('readwrite', (s) => s.put(k));
      const m = lies(lager.getItem('play01.zurueck')) || {}, noetig = Object.values(m).filter((at) => Date.now() - at < 30 * 864e5); // für „Rückgängig“ nach dem Zurücksetzen
      const weg = alle.slice(BEHALTEN - 1, -1).filter((x) => !noetig.includes(x.at)); // die älteste bleibt immer
      for (const x of weg) await tu('readwrite', (s) => s.delete(x.at));
      return k;
    } catch (e) { return null; }
  };

  /* ---------- Fehlt etwas? Nur Werte, die in der App nie kleiner werden ---------- */
  const zahl = (o) => Object.keys(o || {}).length, summe = (o) => Object.values(o || {}).reduce((n, x) => n + (Number(x) || 0), 0);
  const messe = (r) => {
    const m = {}, da = (k) => lies(r[k]) || {};
    ['pianova.v1', 'pianova.caro', 'pianova.kids', 'pianova.leni'].forEach((k) => { const x = da(k); m[k] = [zahl(x.lessons), Object.keys(x.songs || {}).filter((i) => !i.startsWith('eigen-')).length, zahl(x.days), zahl(x.ach), zahl(x.drills)]; });
    ['pianova.kids', 'pianova.leni'].forEach((k) => { const kid = da(k).kid || {}; m[k].push(summe(kid.stars), summe(kid.games), zahl(kid.log), zahl(kid.welten), ['entdeckt', 'besser', 'zaeh'].filter((f) => kid[f]).length); });
    m['riff.school'] = [zahl(da('riff.school'))]; m['riff.practice'] = [zahl(da('riff.practice'))]; return m;
  };
  S.fehlt = (alt, neu) => { const a = messe(alt), b = messe(neu); return Object.keys(a).filter((k) => a[k].some((n, i) => n > b[k][i])); };

  /* ---------- Zurückholen ---------- */
  // Nur zusammenführen: Neueres bleibt. Fehlt ein Stand ganz oder ist er unlesbar, kommt er wörtlich aus der Kopie.
  S.hole = async (k, vorher = true) => {
    if (vorher) await S.kopie('vor dem Zurückholen');
    const zusammen = {}, songs = {};
    S.zu = false;
    Object.entries(k.ls).forEach(([n, t]) => {
      if (lager.getItem(n) == null || (STAND.test(n) && !lies(lager.getItem(n)))) { roh.call(lager, n, t); return; }
      const x = lies(t); if (!x) return; if (n.startsWith('pianova.song.')) songs[n.slice(13)] = x; else zusammen[n] = x;
    });
    const m = await import(WO + 'sicherung.js'); await m.restore({ ls: zusammen, pianova: songs, passages: k.passages || {} }, false);
    S.zu = true; location.reload();
  };

  /* ---------- Meldungen ---------- */
  const WO = new URL('.', document.currentScript.src).href;
  const wann = (at) => new Date(at).toLocaleString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  S.wann = wann;
  const knopf = 'min-height:48px;padding:0 20px;border-radius:12px;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer;';
  const zeige = (titel, text, knoepfe) => {
    const los = () => {
      const alt = document.getElementById('schutz'); if (alt) alt.remove();
      const d = document.createElement('div'); d.id = 'schutz'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'schutz-t');
      d.style.cssText = 'position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:24px;overflow:auto;background:var(--schutz-grund,rgba(5,5,8,.92));font:17px/1.5 "DM Sans",system-ui,sans-serif;color:var(--schrift,#F5F2ED)';
      d.innerHTML = `<div style="max-width:520px;padding:28px;border:1px solid var(--linie-12,rgba(245,242,237,.16));border-radius:22px;background:var(--flaeche-1,#151519)"><h2 id="schutz-t" style="margin:0 0 10px;font-size:24px;line-height:1.25;color:var(--schrift,#F5F2ED)">${titel}</h2><p style="margin:0 0 22px;font-size:17px;color:var(--schrift-ruhig,#C9C4C0)">${text}</p><div data-knoepfe style="display:flex;flex-direction:column;gap:10px"></div></div>`;
      knoepfe.forEach(([t, fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = knopf + (i ? 'border:1px solid var(--linie-12,rgba(245,242,237,.18));background:none;color:var(--schrift,#F5F2ED)' : 'border:0;background:var(--kupfer,#C4834F);color:var(--schrift-dunkel,#0F0B12)'); b.onclick = () => { b.disabled = true; Promise.resolve(fn(d)).catch(() => { b.disabled = false; }); }; d.querySelector('[data-knoepfe]').append(b); });
      document.body.append(d); d.querySelector('button').focus();
    };
    if (document.body) los(); else document.addEventListener('DOMContentLoaded', los);
  };
  let gemeldet = false;
  function voll() {
    if (gemeldet) return; gemeldet = true;
    setTimeout(() => zeige('Speichern hat nicht geklappt', 'Der Speicher auf diesem Gerät ist voll oder gesperrt. Was du jetzt übst, geht beim Schließen verloren. Im privaten Fenster kann PLAY 01 nichts speichern. Sonst hilft es, auf dem Gerät Platz zu schaffen.', [['Verstanden', (d) => d.remove()]]));
  }
  const datei = (daten, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(daten)], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

  /* ---------- Beim Start ---------- */
  const jetzt = abbild(), kaputt = Object.keys(jetzt).filter((k) => STAND.test(k) && !lies(jetzt[k]));
  const namen = (l) => [...new Set(l.map((k) => bereich(k) || (k.startsWith('pianova.song.') ? 'eigene Songs' : 'Gitarre')))].join(', ');
  // Die Namen der Personen kommen aus wer.js, das erst nach dieser Datei lädt. Meldungen warten deshalb, bis die Seite gelesen ist
  const geladen = new Promise((ja) => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ja); else ja(); });
  if (kaputt.length) {
    S.halt = S.zu = true;
    S.liste().then(async (alle) => {
      await geladen;
      const gut = alle.find((k) => kaputt.every((n) => lies(k.ls[n]))) || alle.find((k) => kaputt.some((n) => lies(k.ls[n])));
      const ohne = async (d) => { if (!d.dataset.sicher) { d.dataset.sicher = 1; zeige('Wirklich ohne diesen Stand weiter?', `${namen(kaputt)} beginnt dann bei null. Die beschädigten Daten bleiben als Kopie auf dem Gerät.`, [['Zurück', () => location.reload()], ['Ohne diesen Stand weiter', async () => { if (!await S.kopie('beschädigt', jetzt)) throw new Error('Kopie'); S.zu = false; kaputt.forEach((k) => rohWeg.call(lager, k)); await S.kopie('Neubeginn'); S.zu = true; location.reload(); }]]); } };
      zeige('Ein Lernstand lässt sich nicht lesen', `Betroffen: ${namen(kaputt)}. PLAY 01 hat angehalten und nichts überschrieben. ${gut ? `Es gibt eine Schutzkopie von ${wann(gut.at)}.` : 'Eine Schutzkopie gibt es dafür noch nicht. Spiel nach dem Weitermachen deine Sicherungsdatei ein.'}`, [
        ...(gut ? [['Schutzkopie zurückholen', async () => { if (!await S.kopie('beschädigt', jetzt)) throw new Error('Kopie'); await S.hole(gut, false); }]] : []),
        ['Beschädigte Daten als Datei sichern', (d) => { datei(jetzt, 'PLAY-01-beschaedigt.json'); d.querySelectorAll('button').forEach((b) => { b.disabled = false; }); return Promise.reject(new Error('offen')); }],
        ['Ohne diesen Stand weiter', ohne]]);
    });
    return;
  }
  const tag = (at) => new Date(at).toDateString();
  S.bereit = (async () => {
    const alle = await S.liste(), letzte = alle.find((k) => k.grund !== 'beschädigt');
    if (letzte) {
      const weg = S.fehlt(letzte.ls, jetzt);
      if (weg.length) { await geladen; zeige('Es fehlen Daten', `Gegenüber der Schutzkopie von ${wann(letzte.at)} fehlt etwas: ${namen(weg)}. Beim Zurückholen bleibt alles Neuere erhalten.`, [['Zurückholen', () => S.hole(letzte)], ['So lassen', async (d) => { await S.kopie('so gelassen'); d.remove(); }]]); return; }
    }
    if (Object.keys(jetzt).length && (!letzte || tag(letzte.at) !== tag(Date.now()))) await S.kopie(letzte ? 'täglich' : 'erster Start', jetzt);
  })().catch(() => {});
})();
