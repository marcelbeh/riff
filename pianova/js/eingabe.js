// Eingabe: Bildschirmtasten, USB-MIDI, Mikrofon, Computertastatur. Alles landet bei P.input.handler({m, on, src})
P.input = (() => {
  const I = { src: 'touch', want: [], state: 'Bildschirmtasten', level: 0, hinweis: '' };
  const lager = { get() { try { return localStorage.getItem('play01.eingabe'); } catch (e) { return null; } }, set(v) { try { localStorage.setItem('play01.eingabe', v); } catch (e) { /* privat */ } } };
  /* Mikrofon schläft, wenn nichts zuhört: 20 s nach dem Verlassen einer Übung oder sofort im Hintergrund. Kommt eine Übung, wacht es wieder auf. */
  let handler = null, nap = 0, paused = false;
  const sleep = () => { if (I.src !== 'mic' || paused || handler) return; I.stopMic(); paused = true; I.level = 0; I.state = 'Mikrofon pausiert'; };
  const wake = async () => { if (!paused) return; paused = false; const r = await I.mic(); if (!r.ok) await I.touch(); if (I.changed) I.changed(); };
  Object.defineProperty(I, 'handler', { get: () => handler, set: (h) => { if (handler && handler !== h) I.loslassen(); handler = h; if (h) anbieten(); clearTimeout(nap); if (!h) weg(); if (h && I.src === 'mic' && !paused && !stream) I.mic().then((r) => { if (r.ok && I.changed) I.changed(); }); if (h) wake(); else nap = setTimeout(sleep, 20000); } });
  I.paused = () => paused;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(nap); if (I.src === 'mic' && !paused) { const h = handler; handler = null; sleep(); handler = h; } } else if (handler) wake(); });
  const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  // Gedrückte Tasten merken. Endet eine Verbindung oder hört gerade niemand zu, werden sie gelöst und bleiben nicht hängen
  const unten = new Map();
  I.emit = (m, on, src) => { if (on) P.audio.ctx(); if (on) unten.set(m, src); else unten.delete(m); if (I.handler) I.handler({ m, on, src }); };
  I.loslassen = (src) => { [...unten].forEach(([m, s]) => { if (!src || s === src) I.emit(m, false, s); }); };
  // Etwas stimmt mit der gewählten Eingabe nicht (oder wieder): in der Übung zeigen und einmal melden
  const melde = (t, wieder) => { if (I.hinweis === t) return; const vorher = I.hinweis; I.hinweis = t; if (t) P.toast(t); else if (vorher && wieder) P.toast(wieder); if (I.changed) I.changed(); };
  /* MIDI */
  let midi = null, lit = new Map(), wahl = 0; // wahl zählt mit, damit eine spätere Auswahl eine noch wartende Freigabe überholt
  const zuletzt = new Map(); // Ton: [Zeit, Anschluss] des letzten Anschlags
  const midiTon = (port, d) => {
    const [s, m, v] = d, t = s & 0xF0; if (I.src !== 'midi' || (t !== 0x90 && t !== 0x80)) return; // nur die gewählte Eingabe zählt
    if ((s & 15) === 9) return; // Kanal 10: Schlagzeug der Begleitung, keine gespielten Tasten
    if (t === 0x90 && v) {
      const jetzt = performance.now(), l = zuletzt.get(m); zuletzt.set(m, [jetzt, port.id]);
      if (l && jetzt - l[0] < 50 && (unten.has(m) || l[1] !== port.id)) return; // derselbe Anschlag doppelt gemeldet, z. B. über zwei Anschlüsse
      I.emit(m, true, 'midi');
    } else I.emit(m, false, 'midi');
  };
  const bind = () => {
    const names = [];
    midi.inputs.forEach((i) => { names.push(i.name || 'MIDI-Gerät'); i.onmidimessage = (e) => midiTon(i, e.data); });
    if (I.src === 'midi') {
      const war = I.ok; I.state = names.length ? names.join(', ') : 'Kein Keyboard gefunden'; I.ok = names.length > 0;
      if (!names.length) { I.loslassen('midi'); lit = new Map(); if (war) melde('Keyboard getrennt. Steck das Kabel wieder an.'); } else melde('', 'Das Keyboard ist wieder da.');
      if (I.changed) I.changed();
    }
    return names;
  };
  I.midi = async () => {
    if (!navigator.requestMIDIAccess) return { ok: false, msg: 'Dieser Browser kann kein MIDI. Auf dem MacBook geht es in Chrome. Am iPad geht USB nur in der App „Web MIDI Browser“, sonst nimm das Mikrofon.' };
    try { midi = await navigator.requestMIDIAccess(); } catch (e) { return { ok: false, msg: framed ? 'In dieser Vorschau ist MIDI gesperrt. Sobald PLAY 01 unter deiner eigenen Adresse liegt, geht es in Chrome.' : 'MIDI wurde nicht erlaubt. Du kannst es in den Website-Einstellungen von Chrome freigeben.' }; }
    wahl++; I.stopMic(); I.loslassen(); I.src = 'midi'; I.hinweis = ''; I.ok = false; midi.onstatechange = bind; const n = bind();
    return n.length ? { ok: true, msg: 'Verbunden: ' + n.join(', ') } : { ok: true, msg: 'MIDI ist bereit. Steck das Keyboard per USB an und schalte es ein.' };
  };
  // Leuchttasten: Das EZ-310 lässt Tasten leuchten, die per USB auf Kanal 1 (rechts) und 2 (links) ankommen.
  // Sehr leise Anschläge (Stärke 1), damit es kaum klingt. Nur bei MIDI und wenn eingeschaltet.
  const send = (d) => { if (midi) midi.outputs.forEach((o) => { try { o.send(d); } catch (e) { /* Gerät weg */ } }); };
  I.light = (marks) => {
    const on = I.src === 'midi' && midi && P.s.licht !== false, next = new Map();
    if (on) for (const k in marks) { const x = marks[k]; if (x && !x.done) next.set(+k, x.h === 'l' ? 1 : 0); }
    lit.forEach((ch, m) => { if (next.get(m) !== ch) send([0x80 | ch, m, 0]); });
    next.forEach((ch, m) => { if (lit.get(m) !== ch) send([0x90 | ch, m, 1]); });
    lit = next;
  };
  I.dark = () => I.light({});
  /* Mikrofon */
  let stream = null, timer = 0, still = 0;
  I.stopMic = () => { paused = false; clearInterval(timer); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
  // Aufnahme endete von außen (anderes Programm, Freigabe entzogen): ehrlich anzeigen
  const aus = () => { I.stopMic(); I.ok = false; I.level = 0; I.state = 'Mikrofon ist aus'; melde('Das Mikrofon ist aus. Wähle es oben neu aus.'); };
  addEventListener('pointerdown', () => { if (I.src === 'mic' && still) P.audio.ctx(); }, true);
  I.mic = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { ok: false, msg: 'Das Mikrofon ist hier nicht verfügbar.' };
    const w = ++wahl, c = P.audio.ctx(); // Tonausgabe noch im Antippen starten, sonst lässt Safari sie angehalten
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { return { ok: false, msg: framed ? 'In dieser Vorschau ist das Mikrofon gesperrt. Sobald PLAY 01 unter deiner eigenen Adresse liegt, geht es am iPad.' : 'Das Mikrofon wurde nicht erlaubt. Du kannst es in den Einstellungen von Safari freigeben.' }; }
    if (w !== wahl) { st.getTracks().forEach((t) => t.stop()); return { ok: false, msg: '' }; }
    I.dark(); I.stopMic(); I.loslassen(); P.audio.ctx(); stream = st; const an = c.createAnalyser();
    st.getTracks().forEach((t) => { t.onended = () => { if (stream === st) aus(); }; }); still = 0; an.fftSize = P.hear.N; an.smoothingTimeConstant = 0; c.createMediaStreamSource(st).connect(an);
    const buf = new Float32Array(P.hear.N), L = I.listener = new P.hear.Listener();
    timer = setInterval(() => {
      // Hört die App wirklich zu? Angehaltene Tonverarbeitung und beendete Aufnahme nicht als „hört zu“ anzeigen
      if (st.getTracks().some((t) => t.readyState === 'ended')) { aus(); return; }
      if (c.state !== 'running') { if (++still === 12) { I.ok = false; I.state = 'Mikrofon wartet'; melde('Das Mikrofon wartet. Tippe einmal auf den Bildschirm.'); } if (still % 12 === 0) c.resume().catch(() => {}); return; }
      if (still) { still = 0; I.ok = true; I.state = 'Mikrofon hört zu'; melde('', 'Das Mikrofon hört wieder zu.'); }
      an.getFloatTimeDomainData(buf); let p = 0; for (let i = buf.length - 1500; i < buf.length; i++) p = Math.max(p, Math.abs(buf[i])); I.level = p;
      // Solange Pico spricht, zählt nur der richtige, ruhig stehende Ton. Dann hört Pico auf zu reden. Beim Vorspielen hört das Mikrofon ganz weg
      const rede = I.deaf === 'stimme'; if (!I.handler || (I.deaf && !rede) || (rede && document.querySelector('.over.on'))) return;
      const da = L.feed(buf, c.sampleRate, performance.now() / 1000, I.want, true, I.size || I.want.length, rede); if (rede && da.length && P.still) P.still();
      da.forEach((m) => { I.emit(m, true, 'mic'); setTimeout(() => I.emit(m, false, 'mic'), 320); });
    }, 45);
    I.src = 'mic'; I.state = 'Mikrofon hört zu'; I.ok = true; melde(''); return { ok: true, msg: 'Das Mikrofon hört zu. Stell das Gerät nah ans Keyboard.' };
  };
  I.touch = async () => { wahl++; I.dark(); I.stopMic(); I.loslassen(); I.hinweis = ''; I.src = 'touch'; I.state = 'Bildschirmtasten'; I.ok = false; return { ok: true, msg: 'Du spielst auf den Bildschirmtasten.' }; };
  /* Eingabe dieses Geräts merken und beim nächsten Mal in der Übung wieder verbinden. Ohne vorhandene Freigabe fragt die App erst */
  I.waehle = async (k) => { const r = await I[k](); if (r.ok) lager.set(k); weg(); return r; };
  let gefragt = false, frage = null;
  const weg = () => { if (frage) frage.remove(); frage = null; };
  const anbieten = async () => {
    const k = lager.get(); if (gefragt || I.src !== 'touch' || !['mic', 'midi'].includes(k) || (k === 'midi' && !navigator.requestMIDIAccess)) return; gefragt = true;
    let frei = false; try { frei = (await navigator.permissions.query({ name: k === 'mic' ? 'microphone' : 'midi' })).state === 'granted'; } catch (e) { /* Browser sagt es nicht */ }
    if (I.src !== 'touch') return;
    if (frei && (await I[k]()).ok) { if (I.changed) I.changed(); return; }
    if (!handler) { gefragt = false; return; }
    frage = P.el(`<div class="einfrage" role="status"><span>${k === 'mic' ? 'Wieder mit Mikrofon?' : 'Wieder mit USB-Kabel?'}</span><button type="button" class="btn" data-ja>Ja</button><button type="button" class="btn2" data-nein>Nein</button></div>`);
    frage.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; if ('nein' in b.dataset) { weg(); return; } weg(); const r = await I.waehle(k); if (r.msg) P.toast(r.msg); if (I.changed) I.changed(); };
    document.body.append(frage);
  };
  // Kinder: Beim allerersten Mal auf diesem Gerät vor der Aufgabe fragen, worauf gespielt wird. Danach merkt es sich die App
  let gefragtKind = false;
  I.frageNoetig = () => P.kids && !gefragtKind && I.src === 'touch' && !lager.get();
  I.fragen = () => new Promise((ja) => {
    gefragtKind = true;
    const c = P.sheetUp('Worauf spielst du?', `<div class="kwo"><button type="button" data-wo="keys" autofocus><span aria-hidden="true">🎹</span><b>Auf dem Keyboard</b><small>Hier sammelst du Sterne</small></button><button type="button" data-wo="touch"><span aria-hidden="true">👆</span><b>Auf dem Bildschirm</b><small>Zum Ausprobieren, ohne Sterne</small></button></div><p class="msg" role="status" hidden></p>`);
    const d = c.closest('dialog'), aus = () => { d.removeEventListener('close', aus); if (P.still) P.still(); I.deaf = false; ja(); };
    d.addEventListener('close', aus); if (P.sag) P.sag('Worauf spielst du? Auf dem Keyboard oder auf dem Bildschirm?');
    const msg = c.querySelector('.msg'), sage = (t) => { msg.hidden = !t; msg.textContent = t; };
    c.onclick = async (e) => {
      const b = e.target.closest('[data-wo]'); if (!b) return;
      if (b.dataset.wo === 'touch') { await I.waehle('touch'); P.sheetDown(); return; }
      c.querySelectorAll('button').forEach((x) => { x.disabled = true; }); sage('Einen Moment …');
      // Kabel zuerst, wenn der Browser es kann und ein Keyboard angesteckt ist, sonst Mikrofon
      let r = null; if (navigator.requestMIDIAccess) { r = await I.midi(); if (r.ok && I.ok) lager.set('midi'); }
      if (!(r && r.ok && I.ok)) { r = await I.mic(); if (r.ok) lager.set('mic'); }
      if (r.ok) { P.sheetDown(); return; }
      await I.touch(); c.querySelectorAll('button').forEach((x) => { x.disabled = false; }); sage('Das hat nicht geklappt. Hol dir kurz Hilfe von einem Erwachsenen. ' + r.msg);
    };
  });
  /* Computertastatur: A bis K = C4 bis C5 */
  const KM = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, z: 68, y: 68, h: 69, u: 70, j: 71, k: 72 };
  const typing = (e) => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey;
  addEventListener('keydown', (e) => { const m = KM[e.key.toLowerCase()]; if (m && !e.repeat && !typing(e) && I.handler) I.emit(m, true, 'touch'); });
  addEventListener('keyup', (e) => { const m = KM[e.key.toLowerCase()]; if (m && !typing(e) && I.handler) I.emit(m, false, 'touch'); });
  return I;
})();

/* ---------- Bildschirm-Klaviatur ---------- */
P.kbd = (host, lo, hi, names, flat) => {
  const g = P.geo(lo, hi), keys = {}; host.innerHTML = ''; host.classList.add('kbd'); host.setAttribute('role', 'group'); host.setAttribute('aria-label', 'Keyboard');
  for (let m = lo; m <= hi; m++) {
    const k = g.k[m], b = document.createElement('button'); b.type = 'button'; b.className = k.white ? 'w' : 'b'; b.dataset.m = m; b.style.left = k.x * 100 + '%'; b.style.width = k.w * 100 + '%';
    b.setAttribute('aria-label', P.name(m, flat) + (P.istB(m) ? (P.name(m) === 'H' ? ', auch B genannt,' : ', auf dem Aufkleber H,') : '') + (m < 60 ? ' tief' : m < 72 ? ' Mitte' : ' hoch'));
    b.innerHTML = '<i></i><span>' + (k.white && names ? P.tastenName(m) : '') + '</span>'; host.append(b); keys[m] = b;
  }
  const down = new Map(), key = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const b = t && t.closest('.kbd button'); return b && host.contains(b) ? +b.dataset.m : 0; };
  host.onpointerdown = (e) => { const m = key(e); if (!m) return; e.preventDefault(); down.set(e.pointerId, m); P.input.emit(m, true, 'touch'); };
  const up = (e) => { const m = down.get(e.pointerId); if (m) { down.delete(e.pointerId); P.input.emit(m, false, 'touch'); } };
  host.onpointerup = host.onpointercancel = host.onpointerleave = up;
  host.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.m) { e.preventDefault(); if (!e.repeat) { P.input.emit(+e.target.dataset.m, true, 'touch'); setTimeout(() => P.input.emit(+e.target.dataset.m, false, 'touch'), 200); } } };
  return {
    g, keys, host,
    // marks: {m: {h, f, done}}
    mark(marks) { P.input.light(marks); for (const m in keys) { const b = keys[m], x = marks[m]; b.classList.toggle('r', !!x && x.h === 'r'); b.classList.toggle('l', !!x && x.h === 'l'); b.classList.toggle('done', !!x && !!x.done); b.firstChild.textContent = x && x.f ? x.f : ''; if (x && x.c) { b.style.setProperty('--c', x.c); b.style.setProperty('--d', x.c); } else { b.style.removeProperty('--c'); b.style.removeProperty('--d'); } } },
    press(m, on, bad) { const b = keys[m]; if (!b) return; b.classList.toggle('dn', on); b.classList.toggle('bad', on && !!bad); }
  };
};
