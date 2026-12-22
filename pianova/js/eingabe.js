// Eingabe: Bildschirmtasten, USB-MIDI, Mikrofon, Computertastatur. Alles landet bei P.input.handler({m, on, src})
P.input = (() => {
  const I = { src: 'touch', want: [], state: 'Bildschirmtasten', level: 0 };
  /* Mikrofon schläft, wenn nichts zuhört: 20 s nach dem Verlassen einer Übung oder sofort im Hintergrund. Kommt eine Übung, wacht es wieder auf. */
  let handler = null, nap = 0, paused = false;
  const sleep = () => { if (I.src !== 'mic' || paused || handler) return; I.stopMic(); paused = true; I.level = 0; I.state = 'Mikrofon pausiert'; };
  const wake = async () => { if (!paused) return; paused = false; const r = await I.mic(); if (!r.ok) await I.touch(); if (I.changed) I.changed(); };
  Object.defineProperty(I, 'handler', { get: () => handler, set: (h) => { handler = h; clearTimeout(nap); if (h) wake(); else nap = setTimeout(sleep, 20000); } });
  I.paused = () => paused;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(nap); if (I.src === 'mic' && !paused) { const h = handler; handler = null; sleep(); handler = h; } } else if (handler) wake(); });
  const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  I.emit = (m, on, src) => { if (on) P.audio.ctx(); if (I.handler) I.handler({ m, on, src }); };
  /* MIDI */
  let midi = null;
  const bind = () => {
    const names = [];
    midi.inputs.forEach((i) => { names.push(i.name || 'MIDI-Gerät'); i.onmidimessage = (e) => { const [s, m, v] = e.data, t = s & 0xF0; if (t === 0x90 && v) I.emit(m, true, 'midi'); else if (t === 0x80 || t === 0x90) I.emit(m, false, 'midi'); }; });
    if (I.src === 'midi') { I.state = names.length ? names.join(', ') : 'Kein Keyboard gefunden'; I.ok = names.length > 0; if (I.changed) I.changed(); }
    return names;
  };
  I.midi = async () => {
    if (!navigator.requestMIDIAccess) return { ok: false, msg: 'Dieser Browser kann kein MIDI. Auf dem MacBook geht es in Chrome. Am iPad geht USB nur in der App „Web MIDI Browser“, sonst nimm das Mikrofon.' };
    try { midi = await navigator.requestMIDIAccess(); } catch (e) { return { ok: false, msg: framed ? 'In dieser Vorschau ist MIDI gesperrt. Sobald PLAY 01 unter deiner eigenen Adresse liegt, geht es in Chrome.' : 'MIDI wurde nicht erlaubt. Du kannst es in den Website-Einstellungen von Chrome freigeben.' }; }
    I.stopMic(); I.src = 'midi'; midi.onstatechange = bind; const n = bind();
    return n.length ? { ok: true, msg: 'Verbunden: ' + n.join(', ') } : { ok: true, msg: 'MIDI ist bereit. Steck das Keyboard per USB an und schalte es ein.' };
  };
  // Leuchttasten: Das EZ-310 lässt Tasten leuchten, die per USB auf Kanal 1 (rechts) und 2 (links) ankommen.
  // Sehr leise Anschläge (Stärke 1), damit es kaum klingt. Nur bei MIDI und wenn eingeschaltet.
  let lit = new Map();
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
  let stream = null, timer = 0;
  I.stopMic = () => { paused = false; clearInterval(timer); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
  I.mic = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { ok: false, msg: 'Das Mikrofon ist hier nicht verfügbar.' };
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { return { ok: false, msg: framed ? 'In dieser Vorschau ist das Mikrofon gesperrt. Sobald PLAY 01 unter deiner eigenen Adresse liegt, geht es am iPad.' : 'Das Mikrofon wurde nicht erlaubt. Du kannst es in den Einstellungen von Safari freigeben.' }; }
    I.dark(); I.stopMic(); stream = st; const c = P.audio.ctx(), an = c.createAnalyser(); an.fftSize = P.hear.N; an.smoothingTimeConstant = 0; c.createMediaStreamSource(st).connect(an);
    const buf = new Float32Array(P.hear.N), L = I.listener = new P.hear.Listener();
    timer = setInterval(() => {
      an.getFloatTimeDomainData(buf); let p = 0; for (let i = buf.length - 1500; i < buf.length; i++) p = Math.max(p, Math.abs(buf[i])); I.level = p;
      if (!I.handler || I.deaf) return;
      L.feed(buf, c.sampleRate, performance.now() / 1000, I.want, true, I.size || I.want.length).forEach((m) => { I.emit(m, true, 'mic'); setTimeout(() => I.emit(m, false, 'mic'), 320); });
    }, 45);
    I.src = 'mic'; I.state = 'Mikrofon hört zu'; I.ok = true; return { ok: true, msg: 'Das Mikrofon hört zu. Stell das Gerät nah ans Keyboard.' };
  };
  I.touch = async () => { I.dark(); I.stopMic(); I.src = 'touch'; I.state = 'Bildschirmtasten'; I.ok = false; return { ok: true, msg: 'Du spielst auf den Bildschirmtasten.' }; };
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
    b.setAttribute('aria-label', P.name(m, flat) + (m < 60 ? ' tief' : m < 72 ? ' Mitte' : ' hoch'));
    b.innerHTML = '<i></i><span>' + (k.white && names ? P.name(m) : '') + '</span>'; host.append(b); keys[m] = b;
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
