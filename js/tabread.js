// Tab-Leser: macht aus den Tab-Zeilen im PDF echte Noten (Saite, Bund, Zeitpunkt, Technik, Akkorde).
// Läuft komplett auf dem Gerät. Grundlage sind die Zeilen und Taktstriche aus analyzeTabs().
import { FRET, CHORD, MARK } from './tabglyphs.js';

export const READ_VERSION = 1;
const GAP = 14;      // Ziel-Abstand der Tab-Linien in Pixeln, darauf sind die Zeichenvorlagen abgestimmt
const INK = 135;     // dunkler als das = Zeichen (Tab-Linien sind heller)

// Eine Tab-Zeile in einheitlicher Größe rendern und zusammenhängende Zeichen sammeln
export async function rasterSystem(doc, sys) {
  const page = await doc.getPage(sys.page);
  const gapPt = (sys.tabBottom - sys.staffTop) / 5;
  const k = GAP / gapPt;
  const x0 = sys.bars[0].x0 - gapPt * 2;
  const x1 = sys.bars[sys.bars.length - 1].x1 + gapPt;
  const y0 = sys.labelTop - gapPt * 0.5;
  const y1 = sys.tabBottom + gapPt * 1.2;
  const vp = page.getViewport({ scale: k, offsetX: -x0 * k, offsetY: -y0 * k });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((x1 - x0) * k);
  canvas.height = Math.ceil((y1 - y0) * k);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, viewport: vp }).promise;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const W = canvas.width;
  const H = canvas.height;
  const g = new Uint8Array(W * H);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = img[j] * 0.299 + img[j + 1] * 0.587 + img[j + 2] * 0.114;
  canvas.width = canvas.height = 0;
  const tabTop = (sys.staffTop - y0) * k;
  return { g, W, H, tabTop, bars: sys.bars.map((b) => ({ bar: b.bar, x0: (b.x0 - x0) * k, x1: (b.x1 - x0) * k })) };
}

export function components({ g, W, H }, ink = INK, yFrom = 0, yTo = H) {
  const seen = new Uint8Array(W * H);
  const out = [];
  const stack = [];
  for (let i = yFrom * W; i < yTo * W; i++) {
    if (seen[i] || g[i] >= ink) continue;
    seen[i] = 1;
    stack.push(i);
    let a = W, b = 0, c = H, d = 0, n = 0;
    while (stack.length) {
      const p = stack.pop();
      const x = p % W;
      const y = (p / W) | 0;
      n++;
      if (x < a) a = x;
      if (x > b) b = x;
      if (y < c) c = y;
      if (y > d) d = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx;
        const Y = y + dy;
        if (X < 0 || Y < yFrom || X >= W || Y >= yTo) continue;
        const q = Y * W + X;
        if (!seen[q] && g[q] < ink) { seen[q] = 1; stack.push(q); }
      }
    }
    if (n >= 3) out.push({ x: a, y: c, w: b - a + 1, h: d - c + 1, n });
  }
  return out;
}

// Zeichen auf 8×12 Graustufen bringen (Flächenmittel), damit es mit Vorlagen vergleichbar ist
export const TW = 8;
export const TH = 12;
export function glyph({ g, W }, c) {
  const v = new Float32Array(TW * TH);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    let s = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) {
      const x = c.x + Math.min(c.w - 1, ((i + (p + 0.5) / 4) / TW) * c.w);
      const y = c.y + Math.min(c.h - 1, ((j + (q + 0.5) / 4) / TH) * c.h);
      s += 255 - g[(y | 0) * W + (x | 0)];
    }
    v[j * TW + i] = s / 16 / 255;
  }
  return v;
}

const load = (list) => list.map(([ch, code]) => {
  const [hex, w, h] = code.split(',');
  return { ch, v: Float32Array.from(hex, (c) => parseInt(c, 16) / 15), w: Number(w), h: Number(h) };
});
const T = { fret: load(FRET), chord: load(CHORD), mark: load(MARK) };

function classify(r, c, set, limit, sizeWeight) {
  const v = glyph(r, c);
  let best = null;
  for (const t of set) {
    let d = sizeWeight * (((c.w - t.w) / 8) ** 2 + ((c.h - t.h) / 8) ** 2);
    for (let i = 0; i < v.length && d < limit; i++) d += (v[i] - t.v[i]) ** 2;
    if (d < limit && (!best || d < best.d)) best = { ch: t.ch, d };
  }
  return best;
}

// Akkordnamen sind fett gesetzt, kleine Spielanweisungen nicht
function bold({ g, W }, c) {
  let n = 0;
  for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) if (g[y * W + x] < 70) n++;
  return n > c.w * c.h * 0.14;
}

const cx = (c) => c.x + c.w / 2;
const cy = (c) => c.y + c.h / 2;

// Fünf Notenlinien über der Tab-Zeile suchen
function staffLines({ g, W, tabTop }) {
  const rows = [];
  for (let y = 0; y < tabTop - 25; y++) {
    let n = 0;
    for (let x = 40; x < W - 20; x++) if (g[y * W + x] < 225) n++;
    if (n > (W - 60) * 0.9) { if (rows.length && y - rows[rows.length - 1] <= 2) rows[rows.length - 1] = y; else rows.push(y); }
  }
  for (let i = rows.length - 5; i >= 0; i--) {
    const d = [0, 1, 2, 3].map((k) => rows[i + k + 1] - rows[i + k]);
    if (Math.max(...d) - Math.min(...d) <= 2 && d[0] >= 6 && d[0] <= 14) return { top: rows[i], bottom: rows[i + 4], gap: (rows[i + 4] - rows[i]) / 4 };
  }
  return null;
}

// Spalten in der Notenschrift, zu denen in der Tab nichts steht: Pausen und übergebundene Noten
function silentColumns(r, staff, taken) {
  if (!staff) return [];
  const { g, W } = r;
  const y0 = Math.max(0, Math.round(staff.top - staff.gap * 4));
  const y1 = Math.min(Math.round(r.tabTop - 28), Math.round(staff.bottom + staff.gap * 3));
  const out = [];
  const free = (x) => !taken.some((t) => Math.abs(t - x) < 13);
  // gefüllte Notenköpfe: Stellen, an denen ein 7×5-Feld komplett dunkel ist
  const solid = new Map();
  for (let y = y0 + 2; y < y1 - 2; y++) {
    let run = 0;
    for (let x = 60; x < W - 4; x++) {
      let ok = true;
      for (let q = -2; q <= 2 && ok; q++) if (g[(y + q) * W + x] >= INK) ok = false;
      if (ok) run++;
      if (!ok || x === W - 5) {
        const m0 = Math.round(x - run / 2 - 0.5);
        // Notenkopf steht frei, ein Balken läuft seitlich weiter
        const side = (q) => [-3, 0, 3].some((e) => g[(y + e) * W + q] < 110);
        if (run >= 6 && run <= 16 && !side(m0 - 13) && !side(m0 + 13)) { const m = Math.round(x - run / 2 - 0.5); solid.set(m, (solid.get(m) || 0) + 1); }
        run = 0;
      }
    }
  }
  const heads = [];
  for (const [x, n] of [...solid].sort((a, b) => a[0] - b[0])) {
    const last = heads[heads.length - 1];
    if (last && x - last.x / last.n < 9) { last.x += x * n; last.n += n; } else heads.push({ x: x * n, n });
  }
  for (const h of heads) { const x = h.x / h.n; if (h.n >= 2 && free(x)) out.push({ x, kind: 'tie' }); }
  const cands = components(r, INK, y0, y1);
  for (const c of cands) {
    if (c.w < 7 || c.w > 22 || c.h < 4 || c.x < 60) continue;
    const x = cx(c);
    if (!free(x) || out.some((o) => Math.abs(o.x - x) < 10)) continue;
    const inStaff = cy(c) > staff.top - 2 && cy(c) < staff.bottom + 4;
    const open = c.h > staff.gap * 3.1 && c.w >= 8 && c.w <= 16; // halbe Note mit Hals
    const rest = !open && inStaff && c.y >= staff.top - 3 && c.y + c.h <= staff.bottom + staff.gap * 1.3 && (c.h >= staff.gap * 1.4 || (c.n / (c.w * c.h) > 0.75 && c.h >= 4));
    if (rest) out.push({ x, kind: 'rest', stacked: cands.some((o) => o !== c && Math.abs(cx(o) - x) < 4 && o.h >= 5) });
    else if (open) out.push({ x, kind: 'tie' });
  }
  return out;
}

// Rhythmus aus den Abständen: Notensatz rückt proportional zur Wurzel der Notendauer.
// Gesucht sind Dauern (in 32steln), die zusammen genau einen Takt ergeben und am besten passen.
const DUR = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32].map((d) => ({ d, s: Math.sqrt(d), c: 0 }));
// Letzte Note mit Haltebogen in eine zweite (deren Kopf nicht immer erkennbar ist)
const TIED = [[2, 4], [2, 8], [4, 8], [2, 16], [4, 16], [8, 16]].map(([a, b]) => ({ d: a + b, s: Math.sqrt(a) + Math.sqrt(b), c: 0.1 }));
const DUR_END = [...DUR, ...TIED];
function solveRhythm(cols, x1, total) {
  const n = cols.length;
  let best = null;
  for (let k = 8; k <= 64; k += 0.25) {
    // f[i][t] = beste Kosten, wenn Spalte i auf Zeit t beginnt
    const f = Array.from({ length: n + 1 }, () => new Map());
    let free = 0;
    for (let i = 0; i < n; i++) { f[i].set(0, { c: free, p: null }); if (!cols[i].kind) break; free += 0.5; }
    for (let i = 0; i < n; i++) {
      for (const [t, st] of f[i]) {
        if (best && st.c > best.c) continue;
        let skip = 0;
        for (let j = i + 1; j <= n; j++) {
          const gap = (j < n ? cols[j].x - (cols[j].grace ? 15 : 0) : x1) - cols[i].x;
          for (const { d, s: len, c: extra } of j === n ? DUR_END : DUR) {
            const e = t + d;
            if (e > total || (j === n) !== (e === total)) continue;
            const err = gap / k - len;
            // ungerade Lage auf dem Raster ist unwahrscheinlich
            const odd = (t % 2 && d > 1 ? 0.5 : 0) + (t % 4 === 2 && d > 2 && !(t % 8 === 2 && d === 6) ? 0.2 : 0) + (d === 1 ? 0.12 : 0) + (d % 2 && d > 1 ? 0.3 : 0) + (d >= 8 && t % 4 ? 0.06 : 0)
              // Wechselschlag: Abschläge auf den Achteln, Aufschläge dazwischen
              + ((cols[i].stroke === 'd' && t % 4) || (cols[i].stroke === 'u' && t % 4 !== 2) ? 0.35 : 0);
            const c = st.c + (j === n ? 0.35 : 1) * err * err + skip + odd + extra;
            const o = f[j].get(e);
            if (!o || c < o.c) f[j].set(e, { c, p: [i, t], d });
          }
          if (j < n && !cols[j].kind) break;
          skip += 0.5;
        }
      }
    }
    const end = f[n].get(total);
    if (end && (!best || end.c < best.c)) {
      const seq = [];
      let i = n;
      let t = total;
      while (i > 0 || t > 0) { const s = f[i].get(t); if (!s || !s.p) break; seq.unshift({ i: s.p[0], t: s.p[1], d: s.d }); [i, t] = s.p; }
      best = { c: end.c, k, seq };
    }
  }
  return best;
}

async function parseSystem(doc, sys) {
  const r = await rasterSystem(doc, sys);
  const { tabTop } = r;
  const staff = staffLines(r);
  const all = components(r);
  const inBar = (x) => r.bars.findIndex((b) => x >= b.x0 && x < b.x1);

  // Bundzahlen
  const chars = [];
  const lines = [];
  const parens = [];
  const brush = [];
  for (const c of all) {
    const y = cy(c);
    if (c.x < 50 || y < tabTop - 8 || y > tabTop + 5 * GAP + 8) continue;
    if (c.h >= 5 && c.h <= 12 && c.w >= 2 && c.w <= 11 && c.w < c.h + 0.5) {
      const s = Math.round((y - tabTop) / GAP) || 0;
      const m = Math.abs(y - tabTop - s * GAP) < 5 && s >= 0 && s < 6 ? classify(r, c, T.fret, 7, 0.4) : null;
      if (m && m.ch !== '/') { chars.push({ ...c, s, ch: m.ch }); continue; }
    }
    if (c.w >= 2 && c.w <= 5 && c.h >= 11 && c.h <= 17) parens.push(c);
    else if (c.w <= 10 && c.h >= 26 && r.bars.every((b) => Math.abs(c.x - b.x0) > 6 && Math.abs(c.x - b.x1) > 6)) brush.push(c);
    else if (c.w >= 5 && c.w <= 60 && c.h >= 3 && c.h <= 12) lines.push(c);
  }
  // Vorschlagnoten sind klein und blass gedruckt: zweiter Blick mit weicherer Schwelle
  for (const c of components(r, 165, Math.round(tabTop) - 7, Math.min(r.H, Math.round(tabTop + 5 * GAP) + 8))) {
    const s = Math.round((cy(c) - tabTop) / GAP) || 0;
    if (c.h < 6 || c.h > 9 || c.w < 3 || c.w > 6 || s < 0 || s > 5 || Math.abs(cy(c) - tabTop - s * GAP) > 3) continue;
    if (chars.some((o) => c.x < o.x + o.w + 2 && c.x + c.w > o.x - 2 && Math.abs(cy(o) - cy(c)) < 9)) continue;
    const m = classify(r, c, T.fret, 6, 0.1);
    if (m && /\d/.test(m.ch)) chars.push({ ...c, h: 7, s, ch: m.ch });
  }
  chars.sort((a, b) => a.s - b.s || a.x - b.x);
  const notes = [];
  for (const c of chars) {
    const p = notes[notes.length - 1];
    if (p && p.s === c.s && c.x - (p.x + p.w) < 6.5 && /\d/.test(c.ch) && /^\d$/.test(p.f)) { p.f += c.ch; p.w = c.x + c.w - p.x; p.h = Math.max(p.h, c.h); } else notes.push({ s: c.s, f: c.ch, x: c.x, y: c.y, w: c.w, h: c.h });
  }
  for (const n of notes) {
    n.grace = n.h <= 8;
    n.ghost = parens.some((p) => Math.abs(cy(p) - cy(n)) < 5 && (Math.abs(p.x + p.w - n.x) < 6 || Math.abs(p.x - n.x - n.w) < 6));
  }

  // Spalten
  const cols = [];
  for (const n of notes.filter((m) => !m.grace).sort((a, b) => cx(a) - cx(b))) {
    const last = cols[cols.length - 1];
    if (last && Math.abs(cx(n) - last.x) < 8) { last.n.push(n); last.x = last.n.reduce((q, m) => q + cx(m), 0) / last.n.length; } else cols.push({ x: cx(n), n: [n] });
  }
  for (const n of notes.filter((m) => m.grace)) {
    const c = cols.find((q) => q.x > cx(n) && q.x - cx(n) < 45);
    if (c) (c.grace = c.grace || []).push(n);
  }
  const graceX = notes.filter((m) => m.grace).map(cx);
  const near = (x, max) => cols.reduce((b, c) => (Math.abs(c.x - x) < max && (!b || Math.abs(c.x - x) < Math.abs(b.x - x)) ? c : b), null);
  const before = (x) => cols.filter((c) => c.x < x - 2 && inBar(c.x) === inBar(x)).pop();
  const after = (x) => cols.find((c) => c.x > x + 2);

  // Zeichen zwischen Noten- und Tab-Zeile: Anschlag, Hammer-on, Pull-off, Slide, Bending
  const mTop = Math.max(0, Math.round(tabTop - 46));
  const marks = components(r, 205, mTop, Math.round(tabTop - 3)).filter((c) => c.x > 45 && c.h >= 5 && c.h <= 24 && c.w <= 26)
    .map((c) => ({ ...c, m: classify(r, c, T.mark, 4.5, 1) })).filter((c) => c.m);
  for (const c of marks) {
    const x = cx(c);
    const col = near(x, 9);
    if (c.m.ch === 'd' || c.m.ch === 'u') { if (col) col.stroke = c.m.ch; continue; }
    if (c.m.ch === 'H' || c.m.ch === 'P') {
      const b = after(x - 3);
      if (b) { if (b.grace && !b.leg) b.graceLeg = c.m.ch; else b.leg = c.m.ch; }
    }
    if ((c.m.ch === 'f' || c.m.ch === 'q') && cy(c) < tabTop - 24) {
      const a = before(x + 6);
      if (a) {
        a.bend = c.m.ch === 'f' ? 'voll' : '¼';
        const yy = Math.round(tabTop - 18);
        for (let q = Math.round(x) + 5; q < x + 45 && q < r.W; q++) if (r.g[yy * r.W + q] < 170) { a.release = true; break; }
      }
    }
  }
  // Slides: schräge Striche neben den Zahlen
  for (const l of lines) {
    const s = Math.round((cy(l) - tabTop) / GAP);
    if (l.h < 3 || l.w / l.h > 9 || s < 0 || s > 5) continue;
    if (notes.some((n) => l.x < n.x + n.w && l.x + l.w > n.x && Math.abs(cy(n) - cy(l)) < 6)) continue;
    // Richtung und Geradheit prüfen (Bögen und Pfeile ausschließen)
    const px = [];
    for (let x = l.x; x < l.x + l.w; x++) { let a = 0; let q = 0; for (let y = l.y; y < l.y + l.h; y++) if (r.g[y * r.W + x] < INK) { a += y; q++; } if (q) px.push([x, a / q]); }
    if (px.length < 5) continue;
    const mx = px.reduce((q, p) => q + p[0], 0) / px.length;
    const my = px.reduce((q, p) => q + p[1], 0) / px.length;
    const sl = px.reduce((q, p) => q + (p[0] - mx) * (p[1] - my), 0) / px.reduce((q, p) => q + (p[0] - mx) ** 2, 0);
    const dev = Math.max(...px.map((p) => Math.abs(p[1] - my - sl * (p[0] - mx))));
    if (Math.abs(sl) < 0.08 || dev > 1.6) continue;
    const on = notes.filter((n) => n.s === s);
    const L = on.filter((n) => n.x + n.w <= l.x + 2 && l.x - n.x - n.w < 12).pop();
    const R = on.find((n) => n.x >= l.x + l.w - 2 && n.x - l.x - l.w < 12);
    if (R) R.slide = L ? 'von' : 'rein';
    else if (L) L.out = true;
  }
  for (const b of brush) { const c = after(cx(b)); if (c && b.w >= 5 && c.x - cx(b) < 30 && c.n.every((n) => n.x - b.x - b.w > 1)) c.brush = true; }

  // Akkordnamen über den Noten
  const chords = [];
  if (staff) {
    const t = components(r, 150, 0, Math.max(0, staff.top - 4)).filter((c) => bold(r, c) && c.h >= 5 && c.h <= 20 && c.w <= 21 && c.w >= 4)
      .map((c) => ({ ...c, m: c.h >= 8 ? classify(r, c, T.chord, 10, 0.6) : null })).sort((a, b) => a.x - b.x);
    for (const c of t) {
      const p = chords[chords.length - 1];
      // Bruchstück direkt hinter dem Grundton: ein blass gedrucktes Kreuz
      if (!c.m) { if (p && p.name.length === 1 && c.x - p.x1 < 5 && c.y > p.base - 16) { p.name += '♯'; p.x1 = c.x + c.w; } continue; }
      if (p && c.x - p.x1 < 13 && Math.abs(c.y + c.h - p.base) < 13) { p.name += c.m.ch; p.x1 = c.x + c.w; p.tall = Math.max(p.tall, c.h); } else chords.push({ tall: c.h, name: c.m.ch, x0: c.x, x1: c.x + c.w, base: c.y + c.h });
    }
  }
  const silent = silentColumns(r, staff, [...cols.map((c) => c.x), ...graceX]);
  return { r, cols, silent, chords, inBar };
}

// headEnd: Ende von Schlüssel und Vorzeichen am Zeilenanfang, davor gibt es keine Pausen
function buildBars({ r, cols, silent, chords, inBar }, beats, headEnd) {
  const total = beats * 8;
  return r.bars.map((b, i) => {
    const mine = cols.filter((c) => inBar(c.x) === i);
    const cs = [...mine, ...silent.filter((c) => inBar(c.x) === i && (i > 0 ? c.x > b.x0 + 12 : c.x > headEnd && (!c.stacked || c.x > mine[0].x) && (!mine.length || c.x > mine[0].x || c.x < mine[0].x - 20)))].sort((u, v) => u.x - v.x);
    const sol = cs.length ? solveRhythm(cs, b.x1, total) : null;
    const ev = [];
    if (sol) {
      for (const q of sol.seq) {
        const c = cs[q.i];
        if (c.kind === 'tie' && ev.length) { const l = ev[ev.length - 1]; if (l.n.length) { l.d += q.d; continue; } }
        const e = { t: q.t, d: q.d, n: (c.n || []).sort((u, v) => u.s - v.s).map((m) => ({ s: m.s, f: m.f, ...(m.ghost ? { ghost: 1 } : {}), ...(m.slide ? { slide: m.slide } : {}), ...(m.out ? { out: 1 } : {}) })) };
        e.x = c.x;
        if (c.grace) e.grace = c.grace.map((m) => ({ s: m.s, f: m.f }));
        for (const key of ['stroke', 'leg', 'graceLeg', 'bend', 'release', 'brush']) if (c[key]) e[key] = c[key];
        ev.push(e);
        c.t = q.t;
      }
    }
    const ch = chords.filter((c) => /^[A-G]/.test(c.name) && c.tall >= 13 && inBar((c.x0 + c.x1) / 2) === i).map((c) => {
      const m = (c.x0 + c.x1) / 2;
      // Akkord gehört zum nächsten Griffwechsel in der Nähe, sonst zur nächsten Note
      const key = (e) => e.n.map((q) => q.s + ':' + q.f).join();
      const dist = (e, k) => Math.abs(e.x - m) - (k === 0 || key(ev[k - 1]) !== key(e) ? 60 : 0);
      const at = ev.reduce((u, e, k) => (u < 0 || dist(e, k) < dist(ev[u], u) ? k : u), -1);
      return { i: Math.max(0, at), name: c.name.replace(/♯+/g, '♯') };
    });
    return { bar: b.bar, xs: ev.filter((e) => e.n.length).map((e) => e.x), ev, ch, fit: sol ? Math.round(sol.c * 100) / 100 : null };
  });
}

// Eng gesetzte Takte ohne Anschlagzeichen: gleiches Muster wie ein Takt, dessen Anschläge bekannt sind
function repeatPatterns(bars) {
  const ref = bars.filter((b) => b.ev.length > 5 && b.ev.filter((e) => e.stroke).length >= b.ev.length - 2);
  for (const b of bars) {
    if (b.fit == null || b.fit < 0.2 || b.ev.some((e) => e.stroke) || b.ev.some((e) => !e.n.length)) continue;
    const rel = (xs) => xs.map((x) => (x - xs[0]) / (xs[xs.length - 1] - xs[0]));
    const a = rel(b.xs);
    let best = null;
    for (const o of ref) {
      if (o.ev.length !== b.ev.length) continue;
      const d = Math.max(...rel(o.xs).map((x, i) => Math.abs(x - a[i])));
      if (d < 0.04 && (!best || d < best.d)) best = { d, o };
    }
    if (best) b.ev.forEach((e, i) => { e.t = best.o.ev[i].t; e.d = best.o.ev[i].d; });
  }
}

// Alle Zeilen lesen. onProgress(fertig, gesamt)
export async function readTabs(doc, map, beats, onProgress) {
  const parsed = [];
  for (let i = 0; i < map.systems.length; i++) {
    parsed.push(await parseSystem(doc, map.systems[i]));
    if (onProgress) onProgress(i + 1, map.systems.length);
  }
  const firsts = parsed.map((p) => (p.cols[0] ? p.cols[0].x : Infinity));
  const headEnd = Math.min(...firsts) + 6;
  const bars = parsed.flatMap((p) => buildBars(p, beats, headEnd));
  repeatPatterns(bars);
  for (const b of bars) b.ch = b.ch.map((c) => ({ t: b.ev[c.i] ? b.ev[c.i].t : 0, name: c.name }));
  for (const b of bars) { delete b.xs; for (const e of b.ev) delete e.x; }
  return { v: READ_VERSION, bars, notes: bars.reduce((n, b) => n + b.ev.reduce((m, e) => m + e.n.length, 0), 0) };
}
