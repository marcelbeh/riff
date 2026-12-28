// Picos Stimme: fertige Aufnahmen aus stimme/pico.bin (viele kurze MP3 hintereinander), Verzeichnis in stimme/pico.json.
// Gesprochen wird Satz für Satz. Fehlt ein Satz oder lässt sich die Datei nicht laden, liest die Stimme des Geräts den ganzen Text,
// damit nie zwei Stimmen gemischt klingen. Neue Texte aufnehmen: python3 tools/stimme.py (Texte: P.sprechtexte in kids.js).
// Emma kann lesen (P.liestSelbst): Pico spricht nur Begrüßung, Lob und Ausrufe, neue Welten und Ähnliches, mit eigener Stimme aus stimme/emma.bin.
// Welche Sätze das sind, steht in P.EMMA_SPRICHT (pico-texte.js). Hilfe (P.EMMA_HILFT) ist nur über P.hilf laut: bei wiederholten Fehlern und beim Tipp auf Pico. Alles andere bleibt still und steht als Text da, nie liest das Gerät. Aufnehmen: tools/stimme_emma.py
// Solange gesprochen wird (P.input.deaf = 'stimme'), achtet das Mikrofon nur auf den richtigen, ruhig stehenden Ton (hoeren.js, trotzRede).
(() => {
  let lauf = 0, quellen = [], timer = 0, paket = null;
  // Sätze trennen, auch „Letztes Mal 5, jetzt 8.“, damit nicht jede Zahlenkombination aufgenommen werden muss
  P.saetze = (t) => t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…]) |(?<=,) (?=jetzt )/).filter(Boolean);
  P.liestSelbst = P.wer === 'emma';
  const datei = P.liestSelbst ? 'emma' : 'pico';
  // Was Pico von einem Text laut sagt. Der Name steht nur auf dem Bildschirm: Er ist nicht aufgenommen, das Repo ist öffentlich
  let erlaubt = null, hilfeSatz = null;
  P.gesprochen = (t, alsHilfe) => { const l = P.saetze(t); if (!P.liestSelbst) return l; if (alsHilfe) { hilfeSatz = hilfeSatz || new Set(P.emmaHilfe()); return l.filter((s) => hilfeSatz.has(s)); } erlaubt = erlaubt || new Set(P.emmaTexte()); return l.map((s) => s.replace(/^(Guten Morgen|Guten Abend|Hallo|Psst) [^!,]+!$/, '$1!')).filter((s) => erlaubt.has(s)); };
  const hol = (f, art) => fetch('stimme/' + f).then((r) => { if (!r.ok) throw new Error(f); return r[art](); });
  P.stimmeLaden = () => paket || (paket = Promise.all([hol(datei + '.json', 'json'), hol(datei + '.bin', 'arrayBuffer')]).then(([ix, daten]) => { if (ix.bytes !== daten.byteLength) throw new Error('Stimme passt nicht zum Verzeichnis'); return { ix: ix.saetze, daten }; }).catch(() => { paket = null; return null; }));
  // Begrüßungen mit Namen: { Satz: MP3 in Base64 }, verschlüsselt (AES-GCM, die ersten 12 Bytes sind der IV). Ohne Schlüssel aus dem Familienkonto bleibt es bei der Stimme des Geräts
  let eigene = null;
  const eigeneLaden = () => {
    const s = ((window.WER && window.WER.familie ? window.WER.familie().stimme.familie : 0) || [])[0]; if (!s) return Promise.resolve({});
    const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
    return eigene || (eigene = hol('familie.bin', 'arrayBuffer').then(async (d) => { const k = await crypto.subtle.importKey('raw', b64(s), 'AES-GCM', false, ['decrypt']), o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12)))); return Object.fromEntries(Object.entries(o).map(([satz, m]) => [satz, b64(m).buffer])); }).catch(() => { eigene = null; return {}; }));
  };
  const ende = (nr) => { if (nr !== lauf) return; clearTimeout(timer); quellen = []; gruss = hilfe = false; if (P.input.deaf === 'stimme') P.input.deaf = false; };
  // gruss: läuft gerade die Begrüßung? Sie darf den Wechsel zur nächsten Ansicht überdauern (weich), sonst bliebe nach dem ersten Tipp nur ein halbes Wort
  // hilfe: Emma hört gerade Hilfe zu einem Ton. Sie endet, sobald der Ton gefunden ist (P.hilfeAus)
  let gruss = false, hilfe = false, warteHilfe = 0;
  P.still = (weich) => { if (weich === true && gruss) return; gruss = hilfe = false; clearInterval(warteHilfe); warteHilfe = 0; ende(lauf); lauf++; quellen.forEach((q) => { try { q.onended = null; q.stop(); } catch (e) { /* schon zu Ende */ } }); quellen = []; if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); };
  const melde = (text, quelle) => document.dispatchEvent(new CustomEvent('picosagt', { detail: { text, quelle } }));
  // Ersatz, falls eine Aufnahme fehlt: beste deutsche Stimme des Geräts. Die blechernen Eloquence-Stimmen von Apple zuletzt
  const besteStimme = () => {
    const wert = (x) => (/^de[-_]DE/i.test(x.lang) ? 4 : 0) + (/premium|enhanced|erweitert|natural|neural|siri/i.test(x.name + x.voiceURI) ? 8 : 0) + (/google|anna|petra|helena|katja|viktor/i.test(x.name) ? 2 : 0) - (/eloquence|eddy|flo\b|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley/i.test(x.name + x.voiceURI) ? 6 : 0);
    return speechSynthesis.getVoices().filter((x) => /^de/i.test(x.lang)).sort((x, y) => wert(y) - wert(x))[0];
  };
  const geraet = (t, nr) => {
    if (typeof speechSynthesis === 'undefined') { ende(nr); return; }
    try {
      const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = .92; u.pitch = 1.08;
      const v = besteStimme(); if (v) u.voice = v;
      u.onend = u.onerror = () => ende(nr); timer = setTimeout(() => ende(nr), 12000); melde(t, 'geraet'); speechSynthesis.speak(u);
    } catch (e) { ende(nr); }
  };
  const lies = (c, b) => new Promise((ja, nein) => { const p = c.decodeAudioData(b, ja, nein); if (p && p.catch) p.catch(nein); });
  P.sag = async (t, alsHilfe) => {
    if (!P.s.vorlesen || !t) return false;
    const satz = P.gesprochen(t, alsHilfe); if (!satz.length) return false; if (P.liestSelbst) t = satz.join(' ');
    P.still(); hilfe = !!alsHilfe && P.liestSelbst; const nr = lauf, r = P.audio.raum(); if (!P.input.deaf) P.input.deaf = 'stimme'; timer = setTimeout(() => ende(nr), 12000);
    try {
      const p = await P.stimmeLaden(), fehlt = p && !P.liestSelbst && satz.some((s) => !p.ix[s]), eig = fehlt ? await eigeneLaden() : {}, l = satz.map((s) => p && (p.ix[s] || eig[s])); if (nr !== lauf) return false;
      if (P.liestSelbst && (!r || !p || l.some((x) => !x))) { ende(nr); return false; }
      if (!r || !p || l.some((x) => !x)) { clearTimeout(timer); geraet(t, nr); return true; }
      const bufs = await Promise.all(l.map((x) => lies(r.c, x instanceof ArrayBuffer ? x.slice(0) : p.daten.slice(x[0], x[0] + x[1])))); if (nr !== lauf) return false;
      // Ohne Berührung darf der Browser noch keinen Ton abspielen. Dann lieber schweigen als später dazwischenreden
      if (r.c.state !== 'running') await Promise.race([r.c.resume(), new Promise((ja) => setTimeout(ja, 500))]).catch(() => {}); if (nr !== lauf) return false;
      if (r.c.state !== 'running') { ende(nr); return false; }
      const g = r.c.createGain(); g.gain.value = 1.5; g.connect(r.out); let zeit = r.c.currentTime + .03;
      bufs.forEach((b, i) => { const q = r.c.createBufferSource(); q.buffer = b; q.connect(g); q.start(zeit); zeit += b.duration + (/,$/.test(satz[i]) ? .08 : .26); // Atempause zwischen den Sätzen, nach Komma kurz
        quellen.push(q); });
      quellen[quellen.length - 1].onended = () => ende(nr); clearTimeout(timer); timer = setTimeout(() => ende(nr), (zeit - r.c.currentTime) * 1000 + 600); melde(t, 'aufnahme'); return true;
    } catch (e) { if (nr !== lauf) return false; clearTimeout(timer); if (P.liestSelbst) { ende(nr); return false; } geraet(t, nr); return true; }
  };
  // Hilfe laut sagen. Bei Leni wie jeder andere Text. warte: Erst zu Ende spielen lassen, was das Kind gerade hören soll
  P.hilf = (t, warte) => {
    if (!P.liestSelbst || !warte || P.input.deaf !== true) return P.sag(t, true);
    P.still(); if (!P.s.vorlesen) return Promise.resolve(false); const bis = Date.now() + 15000;
    warteHilfe = setInterval(() => { if (P.input.deaf === true && Date.now() < bis) return; clearInterval(warteHilfe); warteHilfe = 0; if (P.input.deaf !== true) P.sag(t, true); }, 80); return Promise.resolve(true);
  };
  P.hilfeLaut = () => hilfe || !!warteHilfe;
  // nurRede: Gleich wird etwas vorgespielt. Pico verstummt, aber eine Hilfe, die auf das Ende wartet, kommt danach trotzdem
  P.hilfeAus = (nurRede) => { if (nurRede ? hilfe : P.hilfeLaut()) P.still(); };
  // Begrüßung beim Ankommen. Safari spielt Ton erst nach einem Tipp auf dieser Seite: Dann begrüßt Pico beim ersten Tipp, egal wohin.
  // Höchstens einmal je halbe Stunde, damit er nicht bei jeder Rückkehr zur Startseite von vorn beginnt
  let wartet = null, versuch = 0;
  P.begruesse = async (t) => {
    if (!P.liestSelbst || !P.s.vorlesen) return;
    const K = 'play01.begruesst', jetzt = Date.now(); try { if (jetzt - (+sessionStorage.getItem(K) || 0) < 18e5) return; } catch (e) { /* ohne Sitzungsspeicher eben jedes Mal */ }
    if (wartet) { wartet.t = t; return; } wartet = { t };
    const los = async () => { const nr = ++versuch, p = P.sag(wartet.t); gruss = true; const ok = await p; if (!ok && nr === versuch) gruss = false; if (ok) { try { sessionStorage.setItem(K, String(Date.now())); } catch (e) { /* egal */ } } return ok; };
    const tipp = () => { removeEventListener('click', tipp, true); los().then(() => { wartet = null; }); };
    addEventListener('click', tipp, true); if (await los()) { removeEventListener('click', tipp, true); wartet = null; }
  };
})();
