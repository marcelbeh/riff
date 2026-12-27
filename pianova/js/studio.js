// Lektionsstudio: fallende Töne, Warten, Im Takt, Vorspielen, Hände, Schleife, Tempo, Noten
// Ab v129: Songs ab Stufe 3 ohne benannte Teile bekommen Abschnitte zu je vier Takten zum Loopen
const autoTeile = (song) => { if (!song || !(song.st >= 3) || song.parts) return null; const beats = song.beats || 4, start = song.pick || 0, bars = Math.round((song.end - start) / beats); if (bars < 8) return null; const out = []; for (let a = 1; a <= bars; a += 4) { const e = Math.min(bars, a + 3); out.push({ n: `Takt ${a}–${e}`, b: start + (a - 1) * beats, end: start + e * beats }); } return out; };
P.studio = (root, song, opt = {}) => {
  P.build(song);
  const lite = !!opt.lite, I = P.ic, avail = P.hands(song), mitBand = !lite && P.band.fits(song), teile = (!lite && (song.parts || autoTeile(song))) || [];
  const st = { hand: avail === 'b' ? opt.hand || 'b' : avail, bpm: opt.bpm || song.bpm, flow: !!opt.flow, sheet: !!opt.sheet, loop: false, la: 1, lb: 4, run: null, pos: 0, gi: 0, hit: new Set(), wrong: null, miss: 0, ok: 0, err: {}, blind: false, total: 0, slip: false, done: false, from: 0, to: song.end, echt: new Set(), tipp: new Set(), daneben: 0, haelt: new Set() };
  const nBars = Math.max(1, Math.round((song.end - song.pick) / song.beats)), barAt = (b) => P.clamp(Math.floor((b - song.pick) / song.beats + 1e-6) + 1, 1, nBars), barPos = (n) => (n <= 1 ? 0 : song.pick + (n - 1) * song.beats);
  st.lb = Math.min(4, nBars);
  // Angefangene Runde: Einstellungen übernehmen, die Stelle folgt nach dem Aufbau
  const alt = opt.punkt || null; let tat = false;
  if (alt) { if (avail === 'b' && /^[lrb]$/.test(alt.hand)) st.hand = alt.hand; st.bpm = P.clamp(+alt.bpm || st.bpm, 30, 200); st.flow = !!alt.flow; st.sheet = !!alt.sheet; st.loop = !!alt.loop; st.la = P.clamp(+alt.la || 1, 1, nBars); st.lb = P.clamp(+alt.lb || st.lb, st.la, nBars); }
  root.innerHTML = `<div class="studio${lite ? ' lite' : ''}${opt.kids ? ' kids' : ''}">
    <header class="shead"><button class="back" aria-label="Zurück">${I('zurueck', 22)}</button><div class="ttl"><h1>${P.esc(opt.title || song.title)}</h1><p>${P.esc(opt.sub || [song.by, song.lv].filter(Boolean).join(', '))}</p></div><div class="stat" role="status"></div>${song.fit && !lite ? `<button class="inp fitb${song.duo ? ' duo' : ''}" aria-label="${song.duo ? 'Zusammen mit der Gitarre' : 'Passt zu diesen Songs'}">${I('songs', 22)}${song.duo ? '<span>Zu zweit</span>' : ''}</button>` : ''}<button class="inp ein" aria-label="Eingabe wählen"></button>${window.WER ? WER.mini() : ''}</header>
    <div class="tools">
      <div class="box tempo" role="group" aria-label="Tempo"><span>Tempo</span><button data-t="-5" aria-label="Langsamer">−</button><b></b><button data-t="5" aria-label="Schneller">+</button></div>
      ${lite ? '' : `<div class="box loop"><button class="lb" aria-label="Takte für die Wiederholung wählen"></button><button class="sw" role="switch" aria-label="Loop an"></button></div>`}
      ${opt.links ? `<button class="box links" aria-haspopup="dialog"><span>${opt.links.name}</span><b>${opt.links.wert}</b></button>` : ''}
      ${mitBand ? `<div class="box band"><button class="bb" aria-label="Band einstellen">Band</button><button class="sw" role="switch" aria-label="Band"></button></div>` : ''}
      <i class="gap"></i>
      <div class="box seg mode" role="group" aria-label="Spielweise"><button data-f="0">Warten</button><button data-f="1">Im Takt</button></div>
      ${avail === 'b' ? `<div class="box seg hand" role="group" aria-label="Welche Hand übst du?"><button data-h="l">Links</button><button data-h="r">Rechts</button><button data-h="b">Beide</button></div>` : ''}
      <div class="box nt"><span>Noten</span><button class="sw" role="switch" aria-label="Noten"></button></div>
      ${opt.haende && !P.kids ? `<button class="box bsp-auf" aria-label="${opt.blind ? 'Lösung' : 'Beispiel'} mit Händen ansehen">Hände</button>` : ''}
    </div>
    <canvas class="sheet" aria-label="Noten, rechte Hand violett, linke Hand kupfer" role="img"></canvas>
    <div class="fall"><canvas aria-hidden="true"></canvas><div class="over"></div></div><div class="glow"></div><div class="keys"></div>
    <footer class="sfoot"><span class="bar"></span><div class="prog"><i></i>${teile.slice(1).map((p) => `<u style="left:${p.b / song.end * 100}%"></u>`).join('')}<input type="range" min="0" max="1000" value="0" aria-label="Stelle im Stück"></div><button class="rnd" data-a="back" aria-label="Zurück">${I('rueck', 28)}</button><button class="demo"></button><button class="play"></button><button class="rnd" data-a="fwd" aria-label="Weiter">${I('vor', 28)}</button>${opt.tipp ? '<button class="box tippb">💡 Tipp</button>' : ''}<button class="box again">Von vorn</button>${lite ? '' : '<p class="tasten" aria-hidden="true"><kbd>Leertaste</kbd> Play · <kbd>←</kbd><kbd>→</kbd> Takt · <kbd>A</kbd><kbd>B</kbd> Loop setzen · <kbd>L</kbd> Loop · <kbd>R</kbd> Loop-Anfang · <kbd>+</kbd><kbd>−</kbd> Tempo · <kbd>?</kbd> Alle</p>'}</footer></div>`;
  const $ = (q) => root.querySelector(q), cvF = $('.fall canvas'), cvS = $('.sheet'), over = $('.over');
  // Tastenkürzel wie im Gitarren-Studio: Leertaste Play, Pfeile Takt zurück und vor, A und B Loop setzen, L Loop an oder aus, Plus und Minus Tempo, R Loop-Anfang (ohne Loop: von vorn)
  const taste = (e) => {
    if (!document.contains(root)) { document.removeEventListener('keydown', taste); return; }
    if (document.querySelector('dialog[open]')) return;
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    const klick = (q) => { const b = $(q); if (b && b.offsetParent !== null) { e.preventDefault(); b.click(); } };
    switch (e.key) {
      case ' ': klick('.play'); break;
      case 'ArrowLeft': e.preventDefault(); seek(barPos(Math.max(1, barAt(st.pos + .01) - 1))); break;
      case 'ArrowRight': e.preventDefault(); seek(barPos(Math.min(nBars, barAt(st.pos + .01) + 1))); break;
      case 'l': case 'L': klick('.loop .sw'); break;
      case '+': case '=': klick('.tempo [data-t="5"]'); break;
      case '-': case '_': klick('.tempo [data-t="-5"]'); break;
      case 'r': case 'R': if (st.loop && !lite) { e.preventDefault(); seek(barPos(st.la)); } else klick('.again'); break;
      case 'a': case 'A': if (!lite) { e.preventDefault(); st.la = barAt(st.pos + .01); st.lb = Math.max(st.la, st.lb); reset(true); } break;
      case '?': e.preventDefault(); { const L = [['Leertaste', 'Mitspielen und anhalten (Im Takt)'], ['← →', 'Einen Takt zurück oder vor'], ...(lite ? [] : [['A', 'Loop-Start auf diesen Takt'], ['B', 'Loop-Ende auf diesen Takt, Loop an'], ['L', 'Loop an oder aus']]), ['R', lite ? 'Von vorn' : 'Zum Loop-Anfang, ohne Loop von vorn'], ['+ −', 'Tempo schneller oder langsamer']]; P.sheetUp('Tastenkürzel', `<dl class="kbd-liste">${L.map(([t, w]) => `<dt>${t.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}</dt><dd>${w}</dd>`).join('')}</dl>`); } break;
      case 'b': case 'B': if (!lite) { e.preventDefault(); st.lb = barAt(st.pos + .01); st.la = Math.min(st.la, st.lb); st.loop = true; reset(true); } break;
      default:
    }
  };
  document.addEventListener('keydown', taste);
  const wide = root.clientWidth || innerWidth, [lo, hi] = opt.tasten || P.range(song.notes, opt.oct || (wide < 620 ? 2 : 3)), kb = P.kbd($('.keys'), lo, hi, P.s.keyNames && !opt.noNames, song.flat);
  if (opt.kids) P.kidKeys(kb, true, opt.tiere !== false);
  const kc = (n) => (opt.kids ? P.KC(n.m) : 0);
  let groups = [], act = [], raf = 0, last = 0, drawPos = 0, dead = false, timers = [];
  const later = (f, ms) => { const t = setTimeout(() => { if (!dead) f(); }, ms); timers.push(t); return t; };
  const mine = (n) => st.hand === 'b' || n.h === st.hand;
  // Lernereignisse nach außen melden (z. B. für Pico). Ändert nichts am Ablauf.
  const ev = (t, d) => { if (opt.onEvent) try { opt.onEvent(t, d || {}); } catch (e) { /* egal */ } };
  // Zu sehen und zu hören ist, was gewählt ist, auch beim Vorspielen
  const vis = mine;

  function prepare() {
    st.from = st.loop ? barPos(st.la) : 0; st.to = st.loop ? Math.min(song.end, barPos(st.lb) + song.beats + (st.lb === 1 && song.pick ? song.pick : 0)) : song.end;
    act = song.notes.filter((n) => mine(n) && n.b >= st.from - .01 && n.b < st.to - .01);
    groups = []; act.forEach((n) => { const g = groups[groups.length - 1]; if (g && n.b - g.b < .07) { if (!g.n.some((x) => x.m === n.m)) g.n.push(n); } else groups.push({ b: n.b, n: [n] }); });
  }
  // Problemtakte: Fehler je Takt zählen, die zwei schwierigsten Takte nebeneinander merken
  // Nur Noten: im Songstudio wählbar (Noten → Nur Noten → aus), im Notenkurs fest
  // dunkel (Wolkenreich): So viele Fehler am selben Ton braucht es, bis die Taste leuchtet. 0 = sie leuchtet immer. Im Takt: ab 3 bleibt sie dunkel
  const blind = () => !!opt.blind || st.blind;
  const fehler = (b) => { const t = barAt(b); st.err[t] = (st.err[t] || 0) + 1; };
  // Tempoleiter: 60, 80 und 100 % des Originaltempos, im Takt und ohne Loop geschafft
  const leiter = () => { if (lite || P.kids || !song.id) return ''; const t = ((P.s.songs[song.id] || {}).tempo) || 0; return `<p class="tleiter" aria-label="Tempoleiter">${[60, 80, 100].map((p) => `<span class="${t >= p ? 'ok' : ''}">${t >= p ? '✓ ' : ''}${p} %</span>`).join('')}</p>`; };
  const hartTakte = () => { if (nBars < 3) return null; let best = null; for (let t = 1; t < nBars; t++) { const n = (st.err[t] || 0) + (st.err[t + 1] || 0); if (n >= 2 && (!best || n > best.n)) best = { a: t, b: t + 1, n }; } return best; };
  function reset(keepPos) {
    P.band.stop();    timers.forEach(clearTimeout); timers = []; prepare(); st.run = null; st.hit = new Set(); st.wrong = null; st.miss = st.ok = st.daneben = 0; st.haelt.clear(); st.err = {}; st.slip = false; st.done = false; st.tippt = false; st.echt.clear(); st.tipp.clear(); song.notes.forEach((n) => { delete n.s; });
    st.gi = keepPos ? Math.max(0, groups.findIndex((g) => g.b >= st.pos - .01)) : 0; st.pos = groups[st.gi] ? groups[st.gi].b : st.from; if (!keepPos) drawPos = st.pos;
    over.className = 'over'; over.innerHTML = ''; ui(); kick();
  }
  const need = () => { const g = groups[st.gi]; return g ? g.n.filter((n) => !st.hit.has(n.m)) : []; };
  function expect() {
    P.input.deaf = st.run === 'demo' || (P.input.deaf === 'stimme' ? 'stimme' : false); // Pico spricht noch: weiter weghören
    if (st.run === 'flow') { const w = win(); P.input.want = act.filter((n) => !n.s && Math.abs(n.b - evalPos('mic')) < w).map((n) => n.m); P.input.size = act.filter((n) => Math.abs(n.b - evalPos('mic')) < w).length; if (opt.kids && !P.input.size) { const v = verpasst(evalPos('mic')).pop(); if (v) { P.input.want = [v.m]; P.input.size = 1; } } } else { P.input.want = need().map((n) => n.m); P.input.size = groups[st.gi] ? groups[st.gi].n.length : 0; }
  }
  const win = () => P.clamp(.28 * st.bpm / 60, .2, .48), evalPos = (src) => st.pos - (src === 'mic' ? .15 : src === 'midi' ? .01 : .03) * st.bpm / 60;

  // Kinder im Takt: Die Taste kündigt sich gut eine halbe Sekunde vorher an. Leuchtet sie erst im Moment des Anschlags, drückt das Kind immer zu spät
  const bald = (n) => !!opt.kids && st.run === 'flow' && !n.s && n.b >= st.from - .01 && st.pos < n.b - .02 && st.pos >= n.b - .6 * st.bpm / 60;
  // Verpasste Töne, die gleich danach doch noch kommen: zu spät, nicht falsch
  const verpasst = (e) => act.filter((n) => n.s === 'miss' && !n.spaet && e > n.b && e - n.b < 1.3 * st.bpm / 60);
  function marks() {
    const m = {}; if (st.done) { kb.mark(m); return; }
    if (st.run) {
      if (st.run === 'flow' && opt.dunkel > 2) { kb.mark(m); return; }
      song.notes.forEach((n) => { if (vis(n) && n.b >= st.from - .01 && st.pos >= n.b - .02 && st.pos < n.b + n.d - .06) m[n.m] = { h: n.h, f: opt.noNames ? 0 : n.f, done: n.s === 'ok', c: kc(n) }; });
      act.forEach((n) => { if (bald(n) && !m[n.m]) m[n.m] = { h: n.h, f: opt.noNames ? 0 : n.f, c: kc(n) }; });
      kb.mark(m); act.forEach((n) => { const k = kb.keys[n.m]; if (k) k.classList.toggle('bald', act.some((x) => x.m === n.m && bald(x)) && !act.some((x) => x.m === n.m && st.pos >= x.b - .02 && st.pos < x.b + x.d - .06)); }); return;
    }
    else if (groups[st.gi] && !blind() && (st.slips || 0) >= (opt.dunkel || 0)) groups[st.gi].n.forEach((n) => { m[n.m] = { h: n.h, f: n.f, done: st.hit.has(n.m), c: kc(n) }; });
    else if (groups[st.gi] && blind() && st.slips >= 2) groups[st.gi].n.forEach((n) => { m[n.m] = { h: n.h, f: n.f, done: st.hit.has(n.m) }; });
    kb.mark(m);
  }
  // Mit Griffen links heißt es „links C, rechts E“ statt einer langen Reihe von Tönen
  const griffText = (L) => { const l = L.filter((n) => n.h === 'l'); if (opt.kids && l.length && l.length < L.length && !(song.griffe && l.length > 2)) return 'links ' + l.map((n) => P.nameVon(n, song)).join(' und ') + ', rechts ' + L.filter((n) => n.h === 'r').map((n) => P.nameVon(n, song)).join(' und '); if (!song.griffe || l.length < 3) return ''; const c = song.chords.filter((x) => x.b <= l[0].b + .01).pop(), r = L.filter((n) => n.h === 'r'); return c ? `links ${P.chordName(c.n)}${r.length ? ', rechts ' + r.map((n) => P.nameVon(n, song)).join(' und ') : ''}` : ''; };
  let mk = '';
  function status() {
    const e = $('.stat'), L = need(), nm = opt.noNames ? (L.length > 1 ? 'die Noten' : 'die Note') : griffText(L) || L.map((n) => P.nameVon(n, song) + (opt.kids && opt.tiere !== false ? ' ' + P.TIER(n.m)[1] : '')).join(' und ');
    e.classList.toggle('warn', st.wrong != null && !st.run);
    const ak = opt.lead && song.chords && song.chords.length && groups[st.gi] ? song.chords.filter((c) => c.b <= groups[st.gi].b + .01).pop() : null;
    e.textContent = P.input.hinweis && !st.done && st.run !== 'demo' ? P.input.hinweis : ak && !st.done && !st.run && st.wrong == null ? 'Greif ' + P.chordName(ak.n) + ', in jeder Lage' : st.done ? 'Geschafft!' : st.run === 'demo' ? 'Hör zu und schau auf die Tasten' : st.run === 'flow' ? (st.pos < st.from ? 'Gleich geht’s los' : 'Spiel mit') : st.flow ? 'Bereit? Drück auf Start' : st.wrong != null && L.length ? P.oktave(st.wrong, L.map((n) => n.m)) || 'Das war ' + (opt.kids && !P.isWhite(st.wrong) ? 'eine schwarze Taste' : P.name(st.wrong, song.flat)) + '. Spiel ' + nm + '.' : L.length ? (opt.dunkel > 1 ? 'Du bist dran' : 'Ich warte auf ' + nm) : st.haelt.size && !st.run ? 'Fast! Lass ' + [...st.haelt].map((x) => (opt.kids && !P.isWhite(x) ? 'die schwarze Taste' : P.name(x, song.flat))).join(' und ') + ' wieder los.' : '';
  }
  function ui() {
    $('.tempo b').textContent = st.bpm;
    root.querySelectorAll('.mode button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.f === '1') === st.flow));
    root.querySelectorAll('.hand button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.h === st.hand));
    $('.nt .sw').setAttribute('aria-checked', st.sheet); if (!lite) $('.nt span').textContent = st.blind ? 'Nur Noten' : 'Noten'; $('.studio').classList.toggle('withsheet', st.sheet);
    if (!lite) { const tl = teile.find((p) => barAt(p.b) === st.la && barAt(p.end - 1) === st.lb); $('.lb').innerHTML = '<span class="lang">Loop: </span>' + P.esc(tl ? tl.n : st.la === st.lb ? 'Takt ' + st.la : 'Takt ' + st.la + '–' + st.lb); $('.loop .sw').setAttribute('aria-checked', st.loop); }
    if (mitBand) $('.band .sw').setAttribute('aria-checked', P.s.band);
    const p = $('.play'); p.hidden = !st.flow; p.innerHTML = I(st.run === 'flow' ? 'pause' : 'start', 32); p.setAttribute('aria-label', st.run === 'flow' ? 'Anhalten' : 'Mitspielen');
    const dm = $('.demo'); dm.innerHTML = st.run === 'demo' ? I('pause', 22) + 'Stopp' : I('start', 22) + (opt.tipp ? 'Anhören' : 'Vorspielen'); dm.classList.toggle('zwei', st.flow); $('.studio').classList.toggle('imtakt', st.flow); if (opt.tipp) $('.tippb').hidden = st.flow;
    const i = $('.ein'); i.innerHTML = I(P.input.src === 'mic' ? 'mikro' : P.input.src === 'midi' ? 'kabel' : 'tipp', 22); i.className = 'inp ein' + (P.input.ok ? ' ok' : '');
    status(); marks(); expect(); foot();
  }
  function foot() { const p = P.clamp(st.pos / song.end, 0, 1); $('.prog i').style.width = p * 100 + '%'; const r = $('.prog input'); if (document.activeElement !== r || st.run) r.value = p * 1000; const b = barAt(st.pos + .02); if (b !== foot.b) { foot.b = b; const tl = teile.find((x) => barPos(b) >= x.b - .01 && barPos(b) < x.end - .01); $('.bar').innerHTML = (tl ? `<b>${tl.n}</b>` : '') + `<span>Takt ${b} von ${nBars}</span>`; } }

  /* ---------- Zeichnen ---------- */
  function draw() {
    const { c, w, h } = P.fit(cvF), g = kb.g, pb = P.clamp(h / 5.2, 44, 110), pos = drawPos; c.clearRect(0, 0, w, h);
    for (let m = lo; m <= hi; m++) { const k = g.k[m]; if (!k.white) continue; c.fillStyle = k.i % 7 ? THEMA.farbe('bahn') : THEMA.farbe('bahn-c'); c.fillRect(Math.round(k.x * w), 0, 1, h); }
    const top = pos + h / pb; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.strokeStyle = THEMA.farbe('bahn-takt'); c.lineWidth = 1; for (let i = 0; i <= nBars; i++) { const b = barPos(i + 1); if (b > top || b < pos - 1) continue; const y = Math.round(h - (b - pos) * pb) + .5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    if (!blind()) for (const n of song.notes) {
      if (n.b > top) break; if (n.b + n.d < pos || !vis(n)) continue; if (st.loop && (n.b < st.from - .01 || n.b >= st.to - .01)) continue;
      const own = vis(n); if (!st.run && own && n.b < pos - .06 && groups[st.gi]) continue;
      const k = g.k[n.m]; if (!k) continue; const pad = k.white ? k.w * w * .1 : 1, x = k.x * w + pad, bw = k.w * w - 2 * pad, y1 = h - (n.b - pos) * pb, y0 = y1 - Math.max(12, n.d * pb - 5), col = kc(n) || P.COL[n.h];
      c.globalAlpha = !own ? .28 : n.s === 'miss' ? .3 : 1;
      if (own && (Math.abs(n.b - pos) < .06 || n.s === 'ok')) { c.shadowColor = col; c.shadowBlur = 22; }
      c.fillStyle = k.white || opt.kids ? col : n.h === 'r' ? THEMA.farbe('note-r-tief') : THEMA.farbe('note-l-tief'); c.beginPath(); c.roundRect(x, y0, bw, y1 - y0, Math.min(9, bw / 3)); c.fill(); c.shadowBlur = 0;
      if (y1 - y0 > 20 && bw > 15 && own) { c.fillStyle = k.white ? THEMA.farbe(opt.kids ? 'note-schrift-kids' : 'note-schrift') : THEMA.farbe('immer-hell'); c.font = '800 ' + (bw > 30 ? 18 : 12) + 'px "DM Sans", sans-serif'; c.fillText(P.nameVon(n, song), x + bw / 2, Math.min(y1, h) - 7); }
      c.globalAlpha = 1;
    }
    if (song.chords && song.chords.length) { c.textAlign = 'right'; song.chords.forEach((e) => { if (e.b > top || e.b < pos - .05) return; const y = Math.max(20, h - (e.b - pos) * pb - 8), t = P.chordName(e.n); c.font = '700 17px "DM Sans", sans-serif'; const tw = c.measureText(t).width; c.fillStyle = THEMA.farbe('akkord-grund'); c.beginPath(); c.roundRect(w - tw - 26, y - 18, tw + 18, 26, 8); c.fill(); c.fillStyle = THEMA.farbe('schrift'); c.fillText(t, w - 17, y); }); }
    if (teile.length) { c.textAlign = 'left'; c.font = '700 15px "DM Sans", sans-serif'; teile.forEach((e) => { if (e.b > top || e.b < pos - .05) return; const y = Math.max(20, h - (e.b - pos) * pb - 8), tw = c.measureText(e.n).width; c.fillStyle = THEMA.farbe('kupfer-hell'); c.beginPath(); c.roundRect(8, y - 18, tw + 18, 26, 8); c.fill(); c.fillStyle = THEMA.farbe('schrift-dunkel'); c.fillText(e.n, 17, y); }); }
    if (blind() && !st.done && !over.firstChild) { c.textAlign = 'center'; c.fillStyle = THEMA.farbe('schrift-3'); c.font = '600 18px "DM Sans", sans-serif'; c.fillText('Lies die Noten oben', w / 2, h / 2); }
    if (st.sheet) P.sheet.draw(cvS, song, drawPos, { hand: st.hand, fingers: !opt.noNames, names: !opt.noNames, eine: opt.kids && (avail === 'r' || !!opt.liedblatt), blatt: !!opt.liedblatt });
  }
  function kick() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0; if (dead) return; if (!root.isConnected) { stop(); return; }
    const dt = Math.min(.12, (now - last) / 1000); last = now;
    if (st.run) { advance(dt); drawPos = st.pos; } else { const d = st.pos - drawPos; drawPos = Math.abs(d) < .004 || matchMedia('(prefers-reduced-motion:reduce)').matches ? st.pos : drawPos + d * (1 - Math.exp(-dt * 13)); }
    draw(); foot();
    if (st.run || Math.abs(st.pos - drawPos) > .001) raf = requestAnimationFrame(tick);
  }
  function advance(dt) {
    const a = st.pos, b = a + dt * st.bpm / 60; st.pos = b;
    P.band.run(song, b, st.bpm, st.to, st.run === 'flow' && P.input.src === 'mic' && !P.s.kopf);
    if (st.run === 'flow' && P.s.metro && !P.band.an) { const k = Math.ceil(a - song.pick - 1e-9); if (k + song.pick < b && k + song.pick >= a) P.audio.click(((k % song.beats) + song.beats) % song.beats === 0); }
    for (const n of song.notes) {
      if (n.b >= b) break; if (n.b < a || n.b < st.from - .01 || n.b >= st.to - .01) continue;
      if (st.run === 'demo' ? vis(n) : !mine(n) && P.s.other && P.input.src !== 'mic') P.audio.tone(n.m, n.d * 60 / st.bpm, st.run === 'demo' ? .8 : .45);
    }
    // Eigenes Zwischenspiel der Kinder: erklingt in seiner Lücke von selbst
    if (opt.solo) for (const n of opt.solo) if (n.b >= a && n.b < b) P.audio.tone(n.m, n.d * 60 / st.bpm, .8);
    if (st.run === 'flow') { const e = evalPos(P.input.src), w = win(); act.forEach((n) => { if (!n.s && n.b < e - w) { n.s = 'miss'; st.miss++; fehler(n.b); P.right(false); ev('missed_note', { m: n.m }); } }); }
    const key = (st.run === 'demo' ? song.notes.filter(vis) : act).filter((n) => bald(n) || (b >= n.b - .02 && b < n.b + n.d - .06)).map((n) => n.m + (n.s || '') + (bald(n) ? 'v' : '')).join(); if (key !== mk) { mk = key; marks(); } expect();
    if ((b >= 0 && a < 0) || Math.floor(a) !== Math.floor(b)) status();
    if (b >= st.to + (st.run === 'flow' && !st.loop ? .4 : 0)) {
      if (st.loop) { if (st.run === 'flow') { act.forEach((n) => { delete n.s; }); st.ok = st.miss = st.daneben = 0; } st.pos = st.from + (b - st.to) - 1e-6; if (st.pos < st.from) st.pos = st.from; if (P.band.an) P.band.at(st.from); }
      else if (st.run === 'demo') endDemo();
      // Falsche Tasten zählen mit. Wer für einen verpassten Ton danebengreift, verliert ihn nur einmal
      else finish(st.ok / Math.max(1, act.length + Math.max(0, st.daneben - st.miss)));
    }
  }

  /* ---------- Spielen ---------- */
  // USB: Nach dem letzten richtigen Ton kurz warten. Kommt gleich danach noch eine falsche Taste, gehörte sie zum selben Griff
  const NACHZUG = 40; let offen = null;
  const passt = (g, m) => g.n.some((x) => (opt.lead ? (x.m - m) % 12 === 0 : x.m === m));
  const komplett = (g) => !!g && !st.haelt.size && g.n.every((x) => st.hit.has(x.m));
  function werten() { const o = offen; offen = null; if (!o) return; clearTimeout(o.t); if (!st.run && !st.flow && !st.done && groups[st.gi] === o.g && komplett(o.g)) geschafft(o.g, 'midi'); }
  function input({ m, on, src }) {
    if (src === 'touch' && on) P.audio.tone(m, 1.1); if (src === 'midi' && on && P.s.echo) P.audio.tone(m, 1.1);
    if (!on) {
      kb.press(m, false); if (offen && passt(offen.g, m)) werten();
      if (st.haelt.delete(m) && !st.run && !st.flow && !st.done) { const g = groups[st.gi]; if (st.hit.size && komplett(g)) geschafft(g, src); else { if (st.wrong === m && st.danach) st.wrong = [...st.haelt].pop() ?? null; status(); } }
      return;
    }
    if (over.classList.contains('block')) { kb.press(m, true); return; }
    if (st.run === 'demo') { if (src !== 'mic') kb.press(m, true); return; }
    P.practised(); tat = true;
    if (st.run === 'flow') {
      const e = evalPos(src), w = win(); let best = null; act.forEach((n) => { if (n.m === m && !n.s && Math.abs(n.b - e) <= w && (!best || Math.abs(n.b - e) < Math.abs(best.b - e))) best = n; });
      if (best) { best.s = 'ok'; st.ok++; (src === 'touch' ? st.tipp : st.echt).add(best); P.right(true); ev('correct_note', { clean: true, flow: true }); } else {
        const v = opt.kids && verpasst(e).find((n) => n.m === m); if (v) { v.spaet = true; st.spaet++; ev('late_note', { m }); kb.press(m, true); marks(); return; }
        // Übers Mikrofon nicht abziehen: Dort könnte es auch ein Geräusch gewesen sein
        if (src !== 'mic' && !act.some((n) => n.m === m && n.s === 'ok' && Math.abs(n.b - e) <= w)) st.daneben++;
        ev('incorrect_note', { flow: true, m, want: P.input.want.slice() });
      }
      kb.press(m, true, !best); marks(); return;
    }
    // Gehört die Taste schon zum nächsten Griff, ist der vorige fertig
    if (offen) { const nx = groups[st.gi + 1] || (st.loop && groups[0]); if (nx && passt(nx, m) && !passt(offen.g, m)) werten(); }
    if (st.flow || st.done) { kb.press(m, true); return; }
    const g = groups[st.gi]; if (!g) return;
    const n = g.n.find((x) => (opt.lead ? (x.m - m) % 12 === 0 && !st.hit.has(x.m) : x.m === m));
    if (!n) { if (st.hit.has(m) || (opt.lead && g.n.some((x) => (x.m - m) % 12 === 0))) { kb.press(m, true); return; } kb.press(m, true, true); if (src !== 'mic') st.haelt.add(m); st.wrong = m; st.danach = false; st.slips = (st.slips || 0) + 1; if (!st.slip) { st.slip = true; st.miss++; fehler(g.b); P.right(false); } ev('incorrect_note', { m, slips: st.slips, want: g.n.filter((x) => !st.hit.has(x.m)).map((x) => x.m) }); status(); marks(); return; }
    kb.press(m, true); st.hit.add(n.m); st.wrong = [...st.haelt].pop() ?? null; st.danach = true; /* der Hinweis bleibt, solange die falsche Taste gedrückt ist */ if (src === 'touch') st.tippt = true;
    // Ein Griff gilt erst, wenn genau seine Tasten gedrückt sind. Eine falsche Taste muss vorher los
    if (komplett(g)) { if (src !== 'midi') geschafft(g, src); else { if (offen) clearTimeout(offen.t); offen = { g, t: later(werten, NACHZUG) }; } return; }
    status(); marks(); expect(); kick();
  }
  function geschafft(g, src) {
    (st.tippt ? st.tipp : st.echt).add(st.gi); st.tippt = false; g.n.forEach((x) => { x.s = 'ok'; }); if (!st.slip) { st.ok++; P.right(true); } ev('correct_note', { clean: !st.slip });
    if (P.s.other && st.hand !== 'b' && src !== 'mic' && P.input.src !== 'mic') { const nx = groups[st.gi + 1], e = nx ? nx.b : st.to; song.notes.forEach((x) => { if (!mine(x) && x.b >= g.b - .06 && x.b < e - .06) later(() => P.audio.tone(x.m, x.d * 60 / st.bpm, .45), Math.max(0, (x.b - g.b) * 60000 / st.bpm)); }); }
    st.hit = new Set(); st.wrong = null; st.slip = false; st.slips = 0; st.gi++;
    if (st.gi >= groups.length) { if (st.loop) { groups.forEach((q) => q.n.forEach((x) => { delete x.s; })); st.gi = 0; st.pos = groups[0].b; drawPos = st.pos - .4; } else { st.pos = st.to; finish(st.ok / Math.max(1, groups.length)); return; } } else st.pos = groups[st.gi].b;
    if (!lite && song.id) remember();
    status(); marks(); expect(); kick();
  }
  // Tipp (Sternenreise): Die nächste Taste leuchtet. Dieser Ton zählt dann nicht als gleich gekonnt
  function tipp() { const g = groups[st.gi]; if (!g || st.run || st.done) return; if (st.flow) { demo(); return; } st.slips = Math.max(st.slips || 0, opt.dunkel || 0, 2); st.tipps = (st.tipps || 0) + 1; if (!st.slip) { st.slip = true; st.miss++; fehler(g.b); } marks(); status(); }
  function remember() { P.s.last = { t: 'song', id: song.id, pct: Math.round(st.pos / song.end * 100), hand: st.hand }; }
  function finish(q) {
    P.band.stop(true); st.run = null; st.done = true; const pct = Math.round(q * 100), good = pct >= 80; P.save();
    if (!lite && song.id) { if (!P.kids) P.heuteOk('song', song.title); remember(); P.s.last.pct = 100; const r = P.s.songs[song.id] = P.s.songs[song.id] || {}; const k = st.hand + (st.flow ? 't' : ''); r[k] = Math.max(r[k] || 0, pct); { const h = hartTakte(); if (h) r.hart = [h.a, h.b, P.day()]; else if (good && !st.loop) delete r.hart; } if (good && st.flow && !st.loop) r.tempo = Math.max(r.tempo || 0, Math.round(st.bpm / song.bpm * 100)); if (st.hand === avail && good) { if (!r.done) r.done = P.day(); P.award('song'); } P.save(); }
    ui(); kick();
    if (opt.onDone) { later(() => opt.onDone(pct), 500); return; }
    const next = st.hand === 'r' && avail === 'b' ? ['Jetzt die linke Hand', { hand: 'l' }] : st.hand === 'l' && avail === 'b' ? ['Jetzt beide Hände', { hand: 'b' }] : !st.flow && good ? ['Jetzt im Takt', { flow: true }] : st.flow && good && st.bpm < song.bpm + 20 ? ['Etwas schneller', { bpm: st.bpm + 10 }] : null;
    const hart = !lite && !P.kids && !(st.loop && st.lb - st.la <= 1) ? hartTakte() : null;
    over.className = 'over on'; over.innerHTML = `<div class="card res"><div class="stars" role="img" aria-label="${good ? (pct >= 95 ? 3 : 2) : 1} von 3 Sternen">${[1, 2, 3].map((i) => `<span class="${(i === 1 || (i === 2 && good) || pct >= 95) ? 'on' : ''}">${I('stern', 34)}</span>`).join('')}</div><h2>${pct >= 95 ? 'Stark gespielt!' : good ? 'Gut gemacht!' : 'Durchgespielt!'}</h2><p>${pct} % ${st.flow ? 'im Takt getroffen' : 'auf Anhieb richtig'}${good ? '' : '. Nimm das Tempo runter oder übe die Hände einzeln.'}</p>${hart ? `<p class="hart">Takt ${hart.a}–${hart.b} hat noch gehakt.</p>` : ''}${leiter()}${P.fuer()}<div class="row">${hart ? `<button class="btn2" data-x="hart">Takt ${hart.a}–${hart.b} üben</button>` : ''}<button class="btn2" data-x="again">Noch mal</button>${next ? `<button class="btn" data-x="next">${next[0]}</button>` : `<button class="btn" data-x="back">Zurück</button>`}</div></div>`;
    over.onclick = (e) => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'back') { leave(); return; } if (x.dataset.x === 'next') Object.assign(st, next[1]); if (x.dataset.x === 'hart') Object.assign(st, { la: hart.a, lb: hart.b, loop: true, bpm: Math.max(40, Math.round(st.bpm * .85)) }); reset(); };
  }
  function toggle() {
    P.audio.ctx(); if (!st.flow) { demo(); return; } if (st.run === 'demo') endDemo(); else if (st.run) { reset(); return; }
    if (st.done) reset(); song.notes.forEach((n) => { delete n.s; }); st.wrong = null; st.hit = new Set(); st.ok = st.miss = st.daneben = 0; st.err = {};
    { const s = groups[st.gi] ? barPos(barAt(groups[st.gi].b)) : st.from; st.spaet = 0; act.forEach((n) => { delete n.spaet; if (n.b < s - .01) n.s = 'aus'; }); st.echt.clear(); st.tipp.clear(); // Übersprungenes zählt nicht als getroffen
      st.pos = s === 0 && song.pick ? song.pick - 2 * song.beats : s - song.beats; st.run = 'flow'; if (mitBand && P.s.band) P.band.at(st.pos, s, true); }
    ui(); kick();
  }
  // Vorspielen: von vorn (oder ab Schleifenanfang), danach zurück an die Stelle, an der du warst
  let keep = null;
  function demo() {
    P.audio.ctx(); if (st.run === 'demo') { endDemo(); return; } if (st.run || st.done) reset();
    timers.forEach(clearTimeout); timers = []; keep = { gi: st.gi, ok: st.ok, miss: st.miss, slip: st.slip }; song.notes.forEach((n) => { delete n.s; }); st.wrong = null; st.hit = new Set();
    st.run = 'demo'; st.pos = drawPos = st.from - 1; if (mitBand && P.s.band) P.band.at(st.pos, st.from); ui(); kick();
  }
  function endDemo() { P.band.stop(st.pos >= st.to); st.run = null; if (keep) Object.assign(st, keep); keep = null; st.pos = groups[st.gi] ? groups[st.gi].b : st.from; ui(); kick(); }
  // Hand wechseln: Läuft gerade das Vorspielen, geht es an derselben Stelle mit der neuen Auswahl weiter
  function handWahl(h) {
    const p = st.run === 'demo' ? st.pos : null, wo = keep && groups[keep.gi] ? groups[keep.gi].b : st.from; st.hand = h; reset(); if (p === null) return;
    keep = { gi: Math.max(0, groups.findIndex((g) => g.b >= wo - .01)), ok: 0, miss: 0, slip: false };
    st.run = 'demo'; st.pos = drawPos = p; if (mitBand && P.s.band) P.band.at(p, st.from); ui(); kick();
  }
  const cur = () => (st.run === 'demo' ? Math.max(0, groups.findIndex((g) => g.b >= st.pos - .01)) : st.gi);
  function seek(b) { P.band.stop(); const r = st.run; st.run = null; timers.forEach(clearTimeout); st.done = false; over.className = 'over'; over.innerHTML = ''; st.hit = new Set(); st.wrong = null; let i = groups.findIndex((g) => g.b >= b - .01); if (i < 0) i = groups.length - 1; st.gi = i; st.pos = groups[i] ? groups[i].b : 0; groups.forEach((g, j) => { if (j >= i) g.n.forEach((n) => { delete n.s; }); }); if (r === 'demo') { st.run = 'demo'; if (mitBand && P.s.band) P.band.at(st.pos); } ui(); kick(); }
  function leave() { stop(); (opt.back || (() => { location.hash = '#songs'; }))(); }
  function stop() { if (dead) return; dead = true; P.band.stop(); cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect(); if (P.input.handler === input) { P.input.handler = null; P.input.want = []; P.input.size = 0; P.input.deaf = false; } song.notes.forEach((n) => { delete n.s; }); P.save(); }

  root.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.keys')) return;
    if (b.closest('.over')) return;
    if (b.classList.contains('back')) leave();
    else if (b.dataset.t) { st.bpm = P.clamp(Math.round((st.bpm + +b.dataset.t) / 5) * 5, 30, 200); ui(); }
    else if (b.dataset.f) { st.flow = b.dataset.f === '1'; reset(); }
    else if (b.dataset.h) handWahl(b.dataset.h);
    else if (b.closest('.nt')) { if (lite) st.sheet = !st.sheet; else if (!st.sheet) st.sheet = true; else if (!st.blind) st.blind = true; else { st.sheet = false; st.blind = false; } marks(); ui(); requestAnimationFrame(kick); }
    else if (b.closest('.band')) { if (b.classList.contains('sw')) { P.s.band = !P.s.band; P.save(); if (!P.s.band) P.band.stop(); else if (st.run) P.band.at(st.pos, st.pos); else if (!st.flow) P.toast('Die Band spielt beim Vorspielen und bei „Im Takt“ mit.'); ui(); } else bandSheet(); }
    else if (b.classList.contains('links')) { halte(); opt.links.waehle(barAt(st.pos + .01)); }
    else if (b.closest('.loop')) { if (b.classList.contains('sw')) { st.loop = !st.loop; reset(); } else pickLoop(); }
    else if (b.classList.contains('bsp-auf')) beispiel();
    else if (b.classList.contains('demo')) demo();
    else if (b.classList.contains('play')) toggle();
    else if (b.classList.contains('tippb')) tipp();
    else if (b.classList.contains('again')) reset();
    else if (b.dataset.a === 'back') seek(groups[Math.max(0, cur() - 1 - (st.run === 'demo' ? 1 : 0))].b);
    else if (b.dataset.a === 'fwd') seek(groups[Math.min(groups.length - 1, cur() + 1)].b);
    else if (b.classList.contains('fitb')) P.fitSheet(song);
    else if (b.classList.contains('inp')) P.inputSheet(ui);
  };
  $('.prog input').oninput = (e) => seek(e.target.value / 1000 * song.end);
  function pickLoop() {
    const step = (k, t) => `<div class="stp"><span>${t}</span><button data-k="${k}" data-d="-1" aria-label="${t} früher">−</button><b>${st[k]}</b><button data-k="${k}" data-d="1" aria-label="${t} später">+</button></div>`;
    const c = P.sheetUp('Welche Takte wiederholen?', `${teile.length ? `<div class="chips">${teile.map((p, i) => `<button class="chip" data-p="${i}">${p.n}</button>`).join('')}</div>` : ''}<div class="stps">${step('la', 'Von Takt')}${step('lb', 'Bis Takt')}</div><button class="btn wide" data-ok>Wiederholen</button>`);
    c.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) { const p = teile[+b.dataset.p]; st.la = barAt(p.b); st.lb = barAt(p.end - 1); st.loop = true; P.sheetDown(); reset(); return; } if (b.dataset.k) { const k = b.dataset.k; st[k] = P.clamp(st[k] + +b.dataset.d, 1, nBars); if (k === 'la') st.lb = Math.max(st.la, st.lb); else st.la = Math.min(st.la, st.lb); c.querySelectorAll('b').forEach((x, i) => { x.textContent = i ? st.lb : st.la; }); } if ('ok' in b.dataset) { st.loop = true; P.sheetDown(); reset(); } };
  }
  function bandSheet() {
    const c = P.sheetUp('Deine Band', `<p>Schlagzeug, Bass und ein Flächenklang spielen beim Vorspielen und bei „Im Takt“ mit. Bei „Warten“ macht die Band Pause.</p><div class="opt"><b>Lautstärke</b><div class="box seg">${['Leise', 'Mittel', 'Laut'].map((t, i) => `<button data-v="${i}">${t}</button>`).join('')}</div></div><div class="opt"><div><b>Ich trage Kopfhörer</b><p>Nur wichtig mit Mikrofon: Ohne Kopfhörer hört PLAY 01 die Band mit. Dann spielt nur das Schlagzeug, und zwar leise.</p></div><button class="sw" role="switch" aria-label="Ich trage Kopfhörer"></button></div>`);
    const zeig = () => { c.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === P.s.bandVol)); c.querySelector('.sw').setAttribute('aria-checked', P.s.kopf); };
    c.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) P.s.bandVol = +b.dataset.v; else P.s.kopf = !P.s.kopf; P.save(); zeig(); if (P.band.an && b.dataset.v) P.band.at(st.pos, st.pos); }; zeig();
  }
  // Zum Fortsetzen: „Warten“ geht mit den bisherigen Treffern weiter, „Im Takt“ beginnt die Runde neu mit denselben Einstellungen
  function punkt() {
    const p = keep || st, gi = st.flow ? 0 : p.gi; if (st.done || (st.flow ? !tat : !gi) || gi >= groups.length) return null;
    return { t: opt.title || song.title, wo: st.flow ? 'im Takt, von vorn' : 'ab Takt ' + barAt(groups[gi].b + .02), d: { gi, ok: st.flow ? 0 : p.ok, miss: st.flow ? 0 : p.miss, slip: !st.flow && !!p.slip, echt: st.flow ? 0 : st.echt.size, hand: st.hand, bpm: st.bpm, flow: st.flow, sheet: st.sheet, loop: st.loop, la: st.la, lb: st.lb, griffe: !!song.griffe } };
  }
  // Beispiel mit zwei Händen in 3D: wird erst beim Antippen geladen (beispiel.js). Laufendes hält an, die Stelle bei „Warten“ bleibt
  function beispiel(jetzt) {
    if (P.kids) return; halte(); const s = { title: opt.title || song.title, sub: opt.sub, notes: song.notes.map(({ h, m, b, d, f, be }) => ({ h, m, b, d, f, be })), end: song.end, bpm: st.bpm, flat: song.flat, hand: st.hand, lebt: () => !dead };
    import('./beispiel.js').then((B) => { if (!dead) B.oeffne(s, jetzt); }).catch(() => P.toast('Das Beispiel ließ sich nicht laden. Prüf kurz die Verbindung.'));
  }
  const halte = () => { if (st.run === 'demo') endDemo(); else if (st.run) reset(); };
  const ro = new ResizeObserver(() => { foot.b = 0; requestAnimationFrame(() => { if (!dead) { draw(); foot(); } }); }); ro.observe($('.fall'));
  P.input.handler = input; P.input.changed = () => { if (!dead) ui(); };
  reset();
  if (alt && !st.flow && alt.gi > 0 && alt.gi < groups.length) { st.gi = alt.gi; st.ok = P.clamp(+alt.ok || 0, 0, alt.gi); st.miss = Math.max(0, +alt.miss || 0); st.slip = !!alt.slip; st.pos = drawPos = groups[st.gi].b; ui(); kick(); }
  if (alt && !st.flow && st.gi > 0) for (let i = 0; i < Math.min(st.gi, alt.echt == null ? st.gi : +alt.echt || 0); i++) st.echt.add(i);
  // Anteil des Stücks, der wirklich auf dem Keyboard gespielt wurde (USB oder Mikrofon), für die Sterne der Kinder
  const echt = () => (st.flow ? (st.echt.size + st.tipp.size ? st.echt.size / (st.echt.size + st.tipp.size) : P.input.src === 'touch' ? 0 : 1) : st.echt.size / Math.max(1, groups.length));
  return { zeichne: kick, stop, toggle, beispiel, st, over, kb, input, punkt, halte, echt };
};
