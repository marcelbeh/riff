// Picos Stimme: fertige Aufnahmen aus stimme/pico.bin (viele kurze MP3 hintereinander), Verzeichnis in stimme/pico.json.
// Gesprochen wird Satz für Satz. Fehlt ein Satz oder lässt sich die Datei nicht laden, liest die Stimme des Geräts den ganzen Text,
// damit nie zwei Stimmen gemischt klingen. Neue Texte aufnehmen: python3 tools/stimme.py (Texte: P.sprechtexte in kids.js).
// Solange gesprochen wird (P.input.deaf = 'stimme'), achtet das Mikrofon nur auf den richtigen, ruhig stehenden Ton (hoeren.js, trotzRede).
(() => {
  let lauf = 0, quellen = [], timer = 0, paket = null;
  // Sätze trennen, auch „Letztes Mal 5, jetzt 8.“, damit nicht jede Zahlenkombination aufgenommen werden muss
  P.saetze = (t) => t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…]) |(?<=,) (?=jetzt )/).filter(Boolean);
  const hol = (f, art) => fetch('stimme/' + f).then((r) => { if (!r.ok) throw new Error(f); return r[art](); });
  P.stimmeLaden = () => paket || (paket = Promise.all([hol('pico.json', 'json'), hol('pico.bin', 'arrayBuffer')]).then(([ix, daten]) => { if (ix.bytes !== daten.byteLength) throw new Error('Stimme passt nicht zum Verzeichnis'); return { ix: ix.saetze, daten }; }).catch(() => { paket = null; return null; }));
  // Begrüßungen mit Namen: { Satz: MP3 in Base64 }, verschlüsselt (AES-GCM, die ersten 12 Bytes sind der IV). Ohne Schlüssel aus dem Familienkonto bleibt es bei der Stimme des Geräts
  let eigene = null;
  const eigeneLaden = () => {
    const s = ((window.WER && window.WER.familie ? window.WER.familie().stimme.familie : 0) || [])[0]; if (!s) return Promise.resolve({});
    const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
    return eigene || (eigene = hol('familie.bin', 'arrayBuffer').then(async (d) => { const k = await crypto.subtle.importKey('raw', b64(s), 'AES-GCM', false, ['decrypt']), o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12)))); return Object.fromEntries(Object.entries(o).map(([satz, m]) => [satz, b64(m).buffer])); }).catch(() => { eigene = null; return {}; }));
  };
  const ende = (nr) => { if (nr !== lauf) return; clearTimeout(timer); quellen = []; if (P.input.deaf === 'stimme') P.input.deaf = false; };
  P.still = () => { ende(lauf); lauf++; quellen.forEach((q) => { try { q.onended = null; q.stop(); } catch (e) { /* schon zu Ende */ } }); quellen = []; if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); };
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
  P.sag = async (t) => {
    if (!P.s.vorlesen || !t) return;
    P.still(); const nr = lauf, r = P.audio.raum(); if (!P.input.deaf) P.input.deaf = 'stimme'; timer = setTimeout(() => ende(nr), 12000);
    try {
      const p = await P.stimmeLaden(), satz = P.saetze(t), fehlt = p && satz.some((s) => !p.ix[s]), eig = fehlt ? await eigeneLaden() : {}, l = satz.map((s) => p && (p.ix[s] || eig[s])); if (nr !== lauf) return;
      if (!r || !p || l.some((x) => !x)) { clearTimeout(timer); geraet(t, nr); return; }
      const bufs = await Promise.all(l.map((x) => lies(r.c, x instanceof ArrayBuffer ? x.slice(0) : p.daten.slice(x[0], x[0] + x[1])))); if (nr !== lauf) return;
      // Ohne Berührung darf der Browser noch keinen Ton abspielen. Dann lieber schweigen als später dazwischenreden
      if (r.c.state !== 'running') await Promise.race([r.c.resume(), new Promise((ja) => setTimeout(ja, 500))]).catch(() => {}); if (nr !== lauf) return;
      if (r.c.state !== 'running') { ende(nr); return; }
      const g = r.c.createGain(); g.gain.value = 1.5; g.connect(r.out); let zeit = r.c.currentTime + .03;
      bufs.forEach((b, i) => { const q = r.c.createBufferSource(); q.buffer = b; q.connect(g); q.start(zeit); zeit += b.duration + (/,$/.test(satz[i]) ? .08 : .26); // Atempause zwischen den Sätzen, nach Komma kurz
        quellen.push(q); });
      quellen[quellen.length - 1].onended = () => ende(nr); clearTimeout(timer); timer = setTimeout(() => ende(nr), (zeit - r.c.currentTime) * 1000 + 600); melde(t, 'aufnahme');
    } catch (e) { if (nr === lauf) { clearTimeout(timer); geraet(t, nr); } }
  };
})();
