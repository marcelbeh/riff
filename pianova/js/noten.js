// Notenbild auf Canvas: rechte Hand violett oben, linke Hand kupfer unten
// Farben kommen aus tokens.css, damit sie zur hellen und dunklen Darstellung passen
P.COL = { get r() { return THEMA.farbe('note-r'); }, get l() { return THEMA.farbe('note-l'); } };
P.fit = (cv) => { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return { c, w: r.width, h: r.height }; };
P.sheet = (() => {
  const G = new Path2D('M21.1 -23.2C20.9 -23.9 21.1 -24 21.4 -24.3C27.4 -30 32 -37.1 32 -45.6C32 -50.5 30.7 -55.3 28.4 -58.7C27.6 -59.9 26.1 -61.5 25.5 -61.5C24.7 -61.5 23 -60 21.8 -58.8C17.7 -54.2 16.4 -47.2 16.4 -41.4C16.4 -38.1 16.7 -34.5 17.1 -32.2C17.2 -31.5 17.3 -31.4 16.6 -30.9C8.6 -24.2 0 -16.2 0 -4.9C0 4.9 6.7 14.1 20.4 14.1C21.7 14.1 23.1 14 24.2 13.8C24.9 13.7 25 13.6 25.1 14.3C25.8 18 26.6 22.9 26.6 25.5C26.6 33.8 21 34.8 17.7 34.8C14.7 34.8 13.2 33.9 13.2 33.2C13.2 32.8 13.7 32.6 15 32.3C16.7 31.8 18.8 30.2 18.8 27C18.8 23.9 16.8 21.3 13.4 21.3C9.6 21.3 7.4 24.2 7.4 27.7C7.4 31.4 9.6 36.8 18 36.8C21.8 36.8 29.1 35.2 29.1 25.6C29.1 22.5 28.1 17.1 27.4 13.7C27.3 13 27.4 13 28.2 12.7C33.8 10.5 37.6 5.7 37.6 -0.6C37.6 -7.8 32.3 -14.1 24.1 -14.1C22.6 -14.1 22.6 -14.1 22.5 -15.1ZM26.3 -52.8C28.2 -52.8 29.7 -51.3 29.7 -48.2C29.7 -42 24.4 -37 19.9 -33.1C19.5 -32.8 19.3 -32.8 19.2 -33.5C19 -35 18.9 -36.9 18.9 -38.7C18.9 -47.4 22.9 -52.8 26.3 -52.8ZM20.2 -14.7C20.4 -13.6 20.4 -13.7 19.4 -13.3C14.4 -11.6 11.3 -7.2 11.3 -2.5C11.3 2.6 13.9 6.2 17.7 7.4C18.1 7.6 18.8 7.8 19.2 7.8C19.7 7.8 19.9 7.5 19.9 7.2C19.9 6.8 19.4 6.6 19 6.4C16.7 5.4 15 3 15 0.4C15 -2.7 17.2 -5.2 20.6 -6.1C21.5 -6.3 21.6 -6.3 21.7 -5.7L24.5 11C24.6 11.6 24.6 11.6 23.7 11.8C22.8 12 21.7 12.1 20.6 12.1C10.8 12.1 4.5 6.7 4.5 -1.1C4.5 -4.4 5 -8.8 9.7 -14.1C13 -17.9 15.6 -19.9 18.3 -22.1C18.8 -22.5 18.9 -22.5 19 -21.8ZM24.1 -5.8C24 -6.4 24 -6.6 24.7 -6.6C29.2 -6.2 33 -2.4 33 2.6C33 6.1 30.9 9 27.7 10.5C27 10.9 26.9 10.9 26.8 10.2Z');
  const B = new Path2D('M14.1 -14.7C4.4 -14.7 0 -7.6 0 -2.2C0 2.3 2.4 6.2 6.9 6.2C10.4 6.2 12.8 3.7 12.8 0.2C12.8 -3.4 10.2 -5.6 7.4 -5.6C5.9 -5.6 5.4 -5.2 4.6 -5.2C3.9 -5.2 3.8 -5.7 3.8 -6.2C3.8 -8.5 7.1 -12.5 12.8 -12.5C18.8 -12.5 21.3 -6.7 21.3 2.1C21.3 17.7 13.6 26.4 0.6 33.9C0.1 34.2 -0.3 34.4 -0.3 34.9C-0.3 35.2 -0.1 35.6 0.4 35.6C0.7 35.6 1.1 35.4 1.4 35.3C15.2 28.6 29.7 18.6 29.7 1.6C29.7 -8.2 23.8 -14.7 14.1 -14.7ZM35.2 -10.1C33.5 -10.1 32.1 -8.7 32.1 -7C32.1 -5.3 33.5 -3.9 35.2 -3.9C37 -3.9 38.3 -5.3 38.3 -7C38.3 -8.7 37 -10.1 35.2 -10.1ZM35.3 4C33.5 4 32.3 5.3 32.3 7C32.3 8.7 33.5 10 35.3 10C37 10 38.3 8.7 38.3 7C38.3 5.3 37 4 35.3 4Z');
  const Y = (n, flat) => { const s = P.staff(n.m, flat); return n.h === 'r' ? [134 - (s.st - 30) * 7, s.acc] : [308 - (s.st - 18) * 7, s.acc]; };
  const lines = (c, w, one) => { c.strokeStyle = THEMA.farbe('note-linie'); c.lineWidth = 1.2; c.beginPath(); (one === 'r' ? [78] : one === 'l' ? [252] : [78, 252]).forEach((t) => { for (let i = 0; i < 5; i++) { c.moveTo(0, t + i * 14); c.lineTo(w, t + i * 14); } }); c.stroke(); };
  const note = (c, n, x, flat, o = {}) => {
    const [y, acc] = Y(n, flat), top = n.h === 'r' ? 78 : 252, bot = top + 56, col = P.COL[n.h];
    c.strokeStyle = THEMA.farbe('schrift-3'); c.lineWidth = 1.4; c.beginPath();
    for (let k = bot + 14; k <= y + .1; k += 14) { c.moveTo(x - 15, k); c.lineTo(x + 15, k); } for (let k = top - 14; k >= y - .1; k -= 14) { c.moveTo(x - 15, k); c.lineTo(x + 15, k); } c.stroke();
    if (o.bar) { c.fillStyle = col + '30'; c.beginPath(); c.roundRect(x, y - 7, Math.max(16, o.bar), 14, 7); c.fill(); }
    const d = n.d, open = d >= 1.9; c.strokeStyle = col; c.lineWidth = 2.6; c.fillStyle = open ? THEMA.farbe('grund-blatt') : col;
    c.beginPath(); c.ellipse(x, y, 9.3, 6.4, -.32, 0, 7); c.fill(); c.stroke();
    if (d < 3.9) { const up = y > top + 28 ? 1 : -1, sx = x + up * 9; c.lineWidth = 2.2; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx, y - up * 44); c.stroke(); let fl = d <= .27 ? 2 : d <= .8 ? 1 : 0; for (let i = 0; i < fl; i++) { const fy = y - up * (44 - i * 11); c.beginPath(); c.moveTo(sx, fy); c.quadraticCurveTo(sx + 4, fy + up * 9, sx + 12, fy + up * 17); c.stroke(); } }
    if ([.75, 1.5, 3, 6].some((q) => Math.abs(q - d) < .04)) { c.fillStyle = col; c.beginPath(); c.arc(x + 17, y - (Math.round((y - top) / 7) % 2 ? 0 : 5), 2.6, 0, 7); c.fill(); }
    if (acc) { c.fillStyle = col; c.font = '700 22px "DM Sans", sans-serif'; c.textAlign = 'center'; c.fillText(acc, x - 21, y + 7); }
  };
  const clefs = (c, one) => { c.fillStyle = THEMA.farbe('schrift'); if (one !== 'l') { c.save(); c.translate(24, 120); c.fill(G); c.restore(); } if (one !== 'r') { c.save(); c.translate(24, 266); c.fill(B); c.restore(); } };
  const BW = 104, HX = 300;
  const draw = (cv, song, pos, o) => {
    const { c, w, h } = P.fit(cv), k = o.eine ? Math.min(h / 165, w / 470) : h / 330, W = w / k, hx = Math.min(HX, W * .34); c.clearRect(0, 0, w, h); c.scale(k, k); c.translate(0, o.eine ? (h / k - 165) / 2 - 46 : -46);
    const nur = o.eine ? 'r' : undefined; lines(c, W, nur); // eine: nur das obere System, für Lieder der rechten Hand im Kinderbereich
    c.fillStyle = THEMA.farbe('note-jetzt'); c.beginPath(); c.roundRect(hx - 28, 50, 58, o.eine ? 152 : 322, 14); c.fill();
    const X = (b) => hx + (b - pos) * BW, b0 = pos - hx / BW - 1, b1 = pos + (W - hx) / BW + 1;
    c.font = '600 14px "DM Sans", sans-serif'; c.textAlign = 'left';
    for (let i = 0; ; i++) { const b = (song.pick ? song.pick - song.beats : 0) + i * song.beats; if (b > Math.min(b1, song.end + .01)) break; if (b < b0 || b < 0) continue; c.strokeStyle = THEMA.farbe('note-linie'); c.lineWidth = 1.6; c.beginPath(); c.moveTo(X(b) - 30, 78); c.lineTo(X(b) - 30, o.eine ? 134 : 308); c.stroke(); if (b < song.end - .01) { c.fillStyle = THEMA.farbe('schrift-3'); if (!o.blatt) c.fillText(i + (song.pick ? 0 : 1), X(b) - 24, 64); } }
    if (o.blatt) { c.textAlign = 'center'; c.font = '800 24px "DM Sans", sans-serif'; song.chords.forEach((e) => { const x = X(e.b); if (e.b < b0 || e.b > b1 || x < 104) return; c.fillStyle = P.COL.l; c.globalAlpha = e.b < pos - .05 && !song.chords.some((q) => q.b > e.b && q.b <= pos + .01) ? 1 : e.b < pos - .05 ? .4 : 1; c.fillText(P.chordName(e.n), x, 70); }); c.globalAlpha = 1; }
    const cur = new Map();
    for (const n of song.notes) { if (n.b > b1) break; if (o.blatt && n.h === 'l') continue; /* Liedblatt: links stehen nur Akkordzeichen */ if (n.b + n.d < b0) continue; const x = X(n.b); c.globalAlpha = o.hand !== 'b' && o.hand !== n.h ? .22 : n.b < pos - .05 ? .4 : 1; note(c, n, x, n.be ?? song.flat, { bar: Math.min(n.d * BW - 26, 900) });
      const kk = n.h + n.b.toFixed(2); if (!cur.has(kk)) cur.set(kk, { x, h: n.h, a: c.globalAlpha, n: [] }); cur.get(kk).n.push(n); }
    c.textAlign = 'center'; cur.forEach((g) => { c.globalAlpha = g.a; const y = g.h === 'r' ? 186 : 360; if (o.fingers && g.n[0].f) { c.fillStyle = P.COL[g.h]; c.font = '700 16px "DM Sans", sans-serif'; c.fillText(g.n.map((n) => n.f).join(' '), g.x, y - 20); } if (o.names) { c.fillStyle = THEMA.farbe('schrift'); c.font = '700 19px "DM Sans", sans-serif'; c.fillText(g.n.map((n) => P.nameVon(n, song)).join(' '), g.x, y); } });
    c.globalAlpha = 1; c.fillStyle = THEMA.farbe('grund-blatt'); c.fillRect(0, 40, 100, 340); lines(c, 100, nur); clefs(c, nur);
    c.fillStyle = THEMA.farbe('schrift'); c.font = '800 32px "DM Sans", sans-serif'; c.textAlign = 'center'; const [t, u] = Number.isInteger(song.beats) ? [song.beats, 4] : [song.beats * 2, 8]; (o.eine ? [106] : [106, 280]).forEach((y) => { c.fillText(t, 80, y); c.fillText(u, 80, y + 28); });
  };
  // Kleine Tafel mit einzelnen Noten für Erklärungen und Notenblitz
  const tafeln = new Map(); // für den Wechsel zwischen hell und dunkel
  addEventListener('thema', () => tafeln.forEach((a, cv) => { if (cv.isConnected) board(cv, ...a); else tafeln.delete(cv); }));
  const board = (cv, ms, names, clef) => {
    tafeln.forEach((a, k) => { if (!k.isConnected) tafeln.delete(k); }); tafeln.set(cv, [ms, names, clef]);
    const { c, w, h } = P.fit(cv), H = clef || (ms.length && (ms[0][0] || ms[0]) < 57 ? 'l' : 'r'), off = H === 'r' ? 38 : 212, k = h / 150, W = w / k; c.clearRect(0, 0, w, h); c.scale(k, k); c.translate(0, -off); lines(c, W, H); clefs(c, H);
    ms.forEach((q, i) => { const [m, d] = Array.isArray(q) ? q : [q, 1], x = 100 + (W - 120) * (i + .5) / ms.length; note(c, { m, h: H, d }, x, false); if (names) { c.fillStyle = THEMA.farbe('schrift'); c.font = '700 17px "DM Sans", sans-serif'; c.textAlign = 'center'; c.fillText(P.name(m), x, off + 145); } });
  };
  return { draw, board };
})();
