// Interaktive Tab im eigenen Stil: zeichnet die gelesenen Noten selbst, läuft mit dem Track mit
// und reagiert auf Antippen (Note = Sprung, Taktnummer = Loop, Ziehen über Takte = Loop-Bereich).
const NS = 'http://www.w3.org/2000/svg';
const NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r1 = (v) => Math.round(v * 10) / 10;

// Dauer (in 32steln) in Notenwerte zerlegen; gehaltene Noten werden am Schlag geteilt
const VAL = { 1: [1, 0], 2: [2, 0], 3: [2, 1], 4: [4, 0], 6: [4, 1], 8: [8, 0], 12: [8, 1], 16: [16, 0], 24: [16, 1], 32: [32, 0] };
function split(t, d, tr) {
  if (tr) return [[t, Math.round(d * 1.5)]]; // Triole: Notenwert größer als die klingende Dauer
  const out = [];
  while (d > 0) {
    let p = d;
    if (!VAL[d] || (t % 8 && t % 8 + d > 8)) p = Math.min(d, 8 - (t % 8));
    if (!VAL[p]) p = [24, 16, 12, 8, 6, 4, 3, 2, 1].find((v) => v <= p);
    out.push([t, p]);
    t += p;
    d -= p;
  }
  return out;
}

function describe(b) {
  const list = b.ev.filter((e) => e.n.length).map((e) => e.n.map((n) => `${NAMES[n.s]} ${n.f}`).join(' und '));
  return `Takt ${b.bar}: ${list.join(', ') || 'Pause'}`;
}

export function createTabPlayer(box, tab, { total = 32, zoom = 1, onSeek, onLoop, sections = [], fill: wide = false } = {}) {
  let opts = { zoom };
  let rows = [];
  const index = new Map(); // Taktnummer → { row, b, xs }
  let loop = null;
  let cur = { bar: 0, ev: -1 };
  let holdScroll = 0;
  let auto = false;
  let last = box.clientWidth;

  function geometry() {
    const cs = getComputedStyle(box);
    const width = Math.max(260, box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    const small = width < 560;
    const z = opts.zoom;
    const gap = (small ? 17 : 22) * z;
    return { width, gap, fs: (small ? 14 : 17) * z, small, top: (small ? 44 : 54) * z, padL: 14 * z, left: (small ? 16 : 26) * z, z };
  }

  // Mindestbreite je Ereignis, dazu Platz nach Notenlänge
  function spans(b, g) {
    return b.ev.map((e, i) => {
      const next = b.ev[i + 1];
      const wide = e.n.some((n) => n.f.length > 1 || n.ghost);
      const min = e.n.length ? g.fs * (wide ? 1.75 : 1.45) : g.fs * 1.3;
      return Math.max(min, g.fs * 0.92 * Math.sqrt(e.d)) + (next && next.grace ? g.fs * 1.3 : 0) + (e.n.some((n) => n.out) || (next && next.n.some((n) => n.slide === 'rein')) ? g.fs * 0.7 : 0);
    });
  }

  function build() {
    if (!box.isConnected) return;
    const g = geometry();
    rows = [];
    index.clear();
    const usable = g.width - g.left;
    let row = null;
    for (const b of tab.bars) {
      const sp = spans(b, g);
      const lead = g.padL + g.fs * 0.6 + (b.ev[0] && b.ev[0].grace ? g.fs * 1.2 : 0) + (b.ev[0] && b.ev[0].n.some((n) => n.slide === 'rein') ? g.fs * 0.6 : 0);
      const w = lead + sp.reduce((q, v) => q + v, 0);
      const sec = sections.find((s) => s.from === b.bar);
      if (!row || row.w + w > usable || sec) { row = { w: 0, bars: [], sec }; rows.push(row); }
      row.bars.push({ b, sp, lead, w });
      row.w += w;
    }
    box.innerHTML = '';
    for (const r of rows) {
      const fill = r.w / usable;
      // letzte, kurze Zeile eines Teils nicht übertrieben dehnen
      const k = Math.min(usable / r.w, fill < 0.45 && !wide ? 1.7 : 3);
      let x = g.left;
      if (r.sec) {
        const h = document.createElement('div');
        h.className = 'tp-sec';
        h.innerHTML = `<b>${esc(r.sec.name)}</b><span>Takt ${r.sec.from}–${r.sec.to}</span>`;
        box.appendChild(h);
      }
      for (const m of r.bars) {
        m.x0 = x;
        m.x1 = x + m.w * k;
        let q = x + m.lead * Math.min(k, 1.5);
        const room = m.x1 - q;
        const sum = m.sp.reduce((a, v) => a + v, 0);
        m.xs = m.sp.map((v) => { const at = q; q += (v / sum) * room; return at; });
        x = m.x1;
        index.set(m.b.bar, { r, m });
      }
      r.end = x;
      r.el = draw(r, g);
      box.appendChild(r.el);
    }
    cur = { bar: 0, ev: -1 };
    paintLoop();
  }

  // x-Position eines Zeitpunkts im Takt
  function xAt(m, t) {
    const { ev } = m.b;
    for (let i = ev.length - 1; i >= 0; i--) {
      if (t >= ev[i].t) {
        const x1 = i + 1 < ev.length ? m.xs[i + 1] : m.x1;
        return m.xs[i] + (x1 - m.xs[i]) * Math.min(1, (t - ev[i].t) / ev[i].d);
      }
    }
    return m.xs[0] || m.x0;
  }

  function draw(r, g) {
    const { gap, fs, z } = g;
    // Bending oder Bogen auf der hohen e-Saite: mehr Luft zur Akkordzeile
    const high = r.bars.some((m) => m.b.ev.some((e) => (e.bend || e.leg) && e.n.some((n) => n.s === 0)));
    const top = g.top + (high ? 20 * z : 0);
    const y = (s) => top + s * gap;
    const yb = y(5);
    const wave = (x0, x1, yy) => { const w = 6 * z; let d = `M${r1(x0)} ${r1(yy)}`; for (let q = x0, i = 0; q + w <= x1; q += w, i++) d += `q${r1(w / 2)} ${r1((i % 2 ? 4.5 : -4.5) * z)} ${r1(w)} 0`; return `<path class="tp-tech" d="${d}"/>`; };
    const stemTop = yb + gap * 0.85;
    const stemBot = stemTop + 24 * z;
    const H = stemBot + 26 * z;
    const o = [];
    for (const m of r.bars) o.push(`<rect class="tp-bar" data-bar="${m.b.bar}" x="${r1(m.x0)}" y="2" width="${r1(m.x1 - m.x0)}" height="${r1(H - 4)}" rx="8"/>`);
    for (let s = 0; s < 6; s++) {
      o.push(`<line class="tp-str" x1="${r1(g.left)}" x2="${r1(r.end)}" y1="${r1(y(s))}" y2="${r1(y(s))}" stroke-width="${r1(0.8 + s * 0.16)}"/>`);
      o.push(`<text class="tp-name" x="${r1(g.left - 9 * z)}" y="${r1(y(s))}" font-size="${r1(fs * 0.72)}">${NAMES[s]}</text>`);
    }
    o.push(`<line class="tp-line" x1="${r1(g.left)}" x2="${r1(g.left)}" y1="${r1(y(0))}" y2="${r1(yb)}"/>`);
    for (const m of r.bars) {
      o.push(`<line class="tp-line" x1="${r1(m.x1)}" x2="${r1(m.x1)}" y1="${r1(y(0))}" y2="${r1(yb)}"/>`);
      o.push(`<g class="tp-num" data-num="${m.b.bar}" role="button" tabindex="-1"><rect x="${r1(m.x0 + 2)}" y="4" width="${r1(30 * z)}" height="${r1(24 * z)}" rx="6"/><text x="${r1(m.x0 + 2 + 15 * z)}" y="${r1(4 + 12 * z)}" font-size="${r1(fs * 0.72)}">${m.b.bar}</text></g>`);
      const { ev } = m.b;
      for (const c of m.b.ch) {
        const x = Math.max(m.x0 + 38 * z, xAt(m, c.t) - fs * 0.4);
        o.push(`<text class="tp-ch" x="${r1(x)}" y="${r1(16 * z + 4)}" font-size="${r1(fs * 1.05)}">${esc(c.name)}</text>`);
      }
      const prevOn = (i, s) => { for (let k = i - 1; k >= 0; k--) { const n = ev[k].n.find((q) => q.s === s); if (n) return { x: m.xs[k], n }; } return null; };
      // Verbindungen zuerst, damit die Zahlen darüber liegen
      ev.forEach((e, i) => {
        const x = m.xs[i];
        const half = (n) => fs * (n.f.length > 1 ? 0.62 : 0.38) + 2 * z;
        for (const n of e.n) {
          if (n.slide === 'von' && !e.grace) {
            const p = prevOn(i, n.s);
            if (p) { const up = Number(n.f) >= Number(p.n.f) ? 1 : -1; o.push(`<line class="tp-tech" x1="${r1(p.x + half(p.n))}" x2="${r1(x - half(n))}" y1="${r1(y(n.s) + 4 * z * up)}" y2="${r1(y(n.s) - 4 * z * up)}"/>`); }
          } else if (n.slide === 'rein') o.push(`<line class="tp-tech" x1="${r1(x - half(n) - fs * 0.6)}" x2="${r1(x - half(n))}" y1="${r1(y(n.s) + (n.hi ? -4 : 5) * z)}" y2="${r1(y(n.s) + (n.hi ? 4 : -4) * z)}"/>`);
          if (n.out) o.push(`<line class="tp-tech" x1="${r1(x + half(n))}" x2="${r1(x + half(n) + fs * 0.6)}" y1="${r1(y(n.s) - 4 * z)}" y2="${r1(y(n.s) + 5 * z)}"/>`);
        }
        const arc = (x0, x1, s, txt, left) => {
          const yy = y(s) - fs * 0.62;
          o.push(`<path class="tp-tech" d="M${r1(x0)} ${r1(yy)}Q${r1((x0 + x1) / 2)} ${r1(yy - fs * 0.55)} ${r1(x1)} ${r1(yy)}"/>`);
          o.push(`<text class="tp-mark" x="${r1(left ? x0 - fs * 0.15 : (x0 + x1) / 2)}" y="${r1(yy - fs * (left ? 0.3 : 0.62))}" font-size="${r1(fs * 0.68)}">${txt}</text>`);
        };
        if (e.leg) {
          const n = e.n.find((q) => prevOn(i, q.s));
          if (n) arc(prevOn(i, n.s).x, x, n.s, e.leg);
        }
        if (e.grace) {
          for (const q of e.grace) o.push(`<text class="tp-grace" x="${r1(x - fs * 1.25)}" y="${r1(y(q.s))}" font-size="${r1(fs * 0.76)}">${q.f}</text>`);
          const sl = e.n.some((n) => n.slide) && !e.graceLeg;
          if (sl) for (const q of e.grace) { const to = e.n.find((n) => n.s === q.s); const up = to && Number(to.f) < Number(q.f) ? -1 : 1; o.push(`<line class="tp-tech" x1="${r1(x - fs * 0.85)}" x2="${r1(x - fs * 0.62)}" y1="${r1(y(q.s) + 4 * z * up)}" y2="${r1(y(q.s) - 4 * z * up)}"/>`); }
          else arc(x - fs * 1.25, x, e.grace[0].s, e.graceLeg || 'H', true);
        }
        if (e.bend) {
          const n = e.n[0];
          const x0 = x + half(n);
          const x1 = Math.min(x0 + fs * 1.3, (i + 1 < ev.length ? m.xs[i + 1] : m.x1) - fs * (e.release ? 1.1 : 0.35));
          const tip = Math.max(30 * z, y(n.s) - gap * 1.35);
          o.push(`<path class="tp-tech" d="M${r1(x0)} ${r1(y(n.s))}Q${r1(x1)} ${r1(y(n.s))} ${r1(x1)} ${r1(tip + 3)}" marker-end="url(#tpA)"/>`);
          if (e.release) { const x2 = x1 + fs * 0.75; o.push(`<path class="tp-tech" d="M${r1(x1)} ${r1(tip)}Q${r1(x2)} ${r1(tip)} ${r1(x2)} ${r1(y(n.s) - 4)}" marker-end="url(#tpA)"/>`); }
          o.push(`<text class="tp-mark" x="${r1(x1)}" y="${r1(tip - fs * 0.42)}" font-size="${r1(fs * 0.72)}">${e.bend}</text>`);
        }
        if (e.vib) o.push(wave(x + (e.n[0].ghost ? fs * 0.9 : fs * 0.7), Math.min(i + 1 < ev.length ? m.xs[i + 1] - fs * (ev[i + 1].grace ? 1.7 : 0.8) : m.x1 - 6 * z, x + fs * 7), y(e.n[0].s) - fs * (e.n[0].s ? 0.5 : 0.62)));
        if (e.stac) o.push(`<circle class="tp-dot" cx="${r1(x)}" cy="${r1(y(e.n[0].s) - fs * 0.86)}" r="${r1(1.9 * z)}"/>`);
        if (e.brush) { const s0 = e.n[0].s; const s1 = e.n[e.n.length - 1].s; o.push(`<line class="tp-tech" x1="${r1(x - fs)}" x2="${r1(x - fs)}" y1="${r1(y(s1) + 6 * z)}" y2="${r1(y(s0) - 8 * z)}" marker-end="url(#tpA)"/>`); }
      });
      ev.forEach((e, i) => {
        const x = m.xs[i];
        const id = `data-bar="${m.b.bar}" data-ev="${i}"`;
        if (!e.n.length) { o.push(rest(x, (y(2) + y(3)) / 2, e.tr ? Math.round(e.d * 1.5) : e.d, z)); return; }
        o.push(`<g class="tp-ev" ${id}><rect class="tp-hit" x="${r1(x - fs * 0.72)}" y="${r1(y(0) - gap / 2)}" width="${r1(fs * 1.44)}" height="${r1(gap * 6)}"/>`);
        for (const n of e.n) {
          const w = fs * (n.f.length > 1 ? 1.42 : 1.02) + (n.ghost ? fs * 0.5 : 0);
          o.push(`<rect class="tp-chip" x="${r1(x - w / 2)}" y="${r1(y(n.s) - fs * 0.6)}" width="${r1(w)}" height="${r1(fs * 1.2)}" rx="${r1(fs * 0.32)}"/><text class="tp-f${n.f === 'X' ? ' dead' : ''}" x="${r1(x)}" y="${r1(y(n.s))}" font-size="${r1(fs)}">${n.ghost ? `(${n.f})` : n.f === 'X' ? '×' : n.f}</text>`);
        }
        const px = e.stroke && e.pick ? x - fs * 0.22 * e.pick.length - 2 * z : x;
        if (e.pick) o.push(`<text class="tp-pick" x="${r1(e.stroke ? px + 7 * z : x)}" y="${r1(H - 12 * z)}" font-size="${r1(fs * 0.72)}" style="text-anchor:${e.stroke ? 'start' : 'middle'}">${e.pick}</text>`);
        if (e.stroke) o.push(e.stroke === 'd'
          ? `<path class="tp-stroke" d="M${r1(px - 4 * z)} ${r1(H - 8 * z)}v${r1(-8 * z)}h${r1(8 * z)}v${r1(8 * z)}"/>`
          : `<path class="tp-stroke" d="M${r1(px - 4 * z)} ${r1(H - 17 * z)}l${r1(4 * z)} ${r1(9 * z)}l${r1(4 * z)} ${r1(-9 * z)}"/>`);
        o.push('</g>');
      });
      rhythm(m, o, stemTop, stemBot, z);
    }
    o.push(`<line class="tp-head" x1="0" x2="0" y1="${r1(y(0) - gap * 0.7)}" y2="${r1(yb + gap * 0.7)}" visibility="hidden"/>`);
    const el = document.createElement('div');
    el.className = 'tp-row';
    el.innerHTML = `<svg xmlns="${NS}" width="${r1(g.width)}" height="${r1(H)}" viewBox="0 0 ${r1(g.width)} ${r1(H)}" role="group" aria-label="${esc(r.bars.map((m) => describe(m.b)).join('. '))}"><defs><marker id="tpA" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" class="tp-arrow"/></marker></defs>${o.join('')}</svg>`;
    r.head = el.querySelector('.tp-head');
    return el;
  }

  function rest(x, y, d, z) {
    const p = (s) => r1(s * z);
    if (d >= 16) return `<rect class="tp-rest fill" x="${r1(x - p(6))}" y="${r1(y - p(3))}" width="${p(12)}" height="${p(5)}" rx="1"/>`;
    const dot = d === 6 || d === 3 || d === 12 ? `<circle class="tp-rest fill" cx="${r1(x + p(8))}" cy="${r1(y)}" r="${p(1.6)}"/>` : '';
    if (d >= 8) return `${dot}<path class="tp-rest" d="M${r1(x - p(2))} ${r1(y - p(9))}l${p(5)} ${p(6)}q${-p(5)} ${p(4)} ${p(0.5)} ${p(9)}q${-p(7)} ${-p(1)} ${-p(3)} ${p(5)}"/>`;
    const dots = d >= 4 ? 1 : 2;
    let s = `<path class="tp-rest" d="M${r1(x + p(4))} ${r1(y - p(7))}L${r1(x - p(1))} ${r1(y + p(9))}"/>`;
    for (let i = 0; i < dots; i++) s += `<path class="tp-rest" d="M${r1(x - p(4) - i)} ${r1(y - p(6) + p(5) * i)}q${p(3)} ${p(4)} ${p(7 - i * 1.5)} ${-p(0.5)}"/><circle class="tp-rest fill" cx="${r1(x - p(4) - i)}" cy="${r1(y - p(6) + p(5) * i)}" r="${p(1.9)}"/>`;
    return s + dot;
  }

  // Notenhälse und Balken unter der Tab
  function rhythm(m, o, y0, y1, z) {
    const parts = [];
    m.b.ev.forEach((e) => {
      if (!e.n.length) { parts.push(null); return; }
      split(e.t, e.d, e.tr).forEach(([t, d], k, all) => parts.push({ t, tr: e.tr, unit: e.tr ? e.d * 3 : 0, trs: k === 0 && e.trs, x: k ? xAt(m, t) : m.xs[m.b.ev.indexOf(e)], v: VAL[d][0], dot: VAL[d][1], tied: k > 0, more: k < all.length - 1 }));
    });
    const beams = (v) => (v <= 1 ? 3 : v === 2 ? 2 : v === 4 ? 1 : 0);
    let group = [];
    const marked = m.b.ev.some((e) => e.trs); // Triolen mit gekennzeichnetem Anfang
    const flush = () => {
      if (!group.length) return;
      if (group[0].tr && (marked ? group.length > 1 : group.length === 3)) o.push(`<text class="tp-mark" x="${r1(marked ? (group[0].x + group[group.length - 1].x) / 2 : group[1].x)}" y="${r1(y0 - 7 * z)}" font-size="${r1(12 * z)}">3</text>`);
      if (group.length === 1) {
        const p = group[0];
        for (let b = 0; b < beams(p.v); b++) o.push(`<path class="tp-beam thin" d="M${r1(p.x)} ${r1(y1 - b * 6 * z)}q${r1(7 * z)} ${r1(-3 * z)} ${r1(6 * z)} ${r1(-11 * z)}"/>`);
      } else {
        for (let b = 0; b < 3; b++) {
          const yy = y1 - b * 5.5 * z;
          for (let i = 0; i < group.length; i++) {
            if (beams(group[i].v) <= b) continue;
            const nx = group[i + 1];
            if (nx && beams(nx.v) > b) o.push(`<line class="tp-beam" x1="${r1(group[i].x)}" x2="${r1(nx.x)}" y1="${r1(yy)}" y2="${r1(yy)}"/>`);
            else if (!(i > 0 && beams(group[i - 1].v) > b)) o.push(`<line class="tp-beam" x1="${r1(group[i].x)}" x2="${r1(group[i].x + (i ? -7 : 7) * z)}" y1="${r1(yy)}" y2="${r1(yy)}"/>`);
          }
        }
      }
      group = [];
    };
    parts.forEach((p, i) => {
      if (!p) { flush(); return; }
      if (p.v < 32) o.push(`<line class="tp-stem${p.tied ? ' tied' : ''}" x1="${r1(p.x)}" x2="${r1(p.x)}" y1="${r1(p.v >= 16 ? y0 + 10 * z : y0)}" y2="${r1(y1)}"/>`);
      if (p.dot) o.push(`<circle class="tp-dot" cx="${r1(p.x + 5 * z)}" cy="${r1(y0 + 4 * z)}" r="${r1(1.7 * z)}"/>`);
      if (p.more && parts[i + 1]) o.push(`<path class="tp-tie" d="M${r1(p.x + 2)} ${r1(y0 - 2)}Q${r1((p.x + parts[i + 1].x) / 2)} ${r1(y0 + 9 * z)} ${r1(parts[i + 1].x - 2)} ${r1(y0 - 2)}"/>`);
      if (p.v < 8) { if (group.length && (Math.floor(group[0].t / 8 + 0.01) !== Math.floor(p.t / 8 + 0.01) || !!group[0].tr !== !!p.tr || (p.tr && marked && p.trs) || (p.tr && !marked && (group.length === 3 || Math.abs(p.t / p.unit - Math.round(p.t / p.unit)) < 0.02)))) flush(); group.push(p); } else flush();
    });
    flush();
  }

  // ---------- Bewegung ----------
  const svgOf = (bar) => { const h = index.get(bar); return h ? h.r.el : null; };
  function paintLoop(range = loop) {
    box.classList.toggle('has-loop', !!range);
    for (const el of box.querySelectorAll('.tp-bar')) {
      const n = Number(el.dataset.bar);
      el.classList.toggle('in', !!range && n >= range.from && n <= range.to);
    }
    for (const el of box.querySelectorAll('.tp-num')) { const n = Number(el.dataset.num); el.classList.toggle('in', !!range && n >= range.from && n <= range.to); }
  }
  function scrollToBar(bar, smooth = true) {
    const el = svgOf(bar);
    if (!el) return;
    const lead = el.previousElementSibling && el.previousElementSibling.classList.contains('tp-sec') ? el.previousElementSibling : el;
    const top = Math.max(0, lead.offsetTop - 10);
    if (Math.abs(top - box.scrollTop) < 4) return;
    auto = true;
    box.scrollTo({ top, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
    setTimeout(() => { auto = false; }, 700);
  }
  function clear() {
    box.querySelectorAll('.tp-ev.on').forEach((e) => e.classList.remove('on'));
    box.querySelectorAll('.tp-bar.now').forEach((e) => e.classList.remove('now'));
    for (const r of rows) r.head.setAttribute('visibility', 'hidden');
  }

  function setPosition(barFloat, playing) {
    if (barFloat == null || barFloat < 1) { if (cur.bar) { clear(); cur = { bar: 0, ev: -1 }; } return; }
    const bar = Math.floor(barFloat + 1e-6);
    const hit = index.get(bar);
    if (!hit) return;
    const t = Math.max(0, (barFloat - bar) * total);
    const { r, m } = hit;
    if (cur.bar !== bar) {
      const old = index.get(cur.bar);
      box.querySelectorAll('.tp-bar.now').forEach((e) => e.classList.remove('now'));
      r.el.querySelector(`.tp-bar[data-bar="${bar}"]`).classList.add('now');
      if (!old || old.r !== r) {
        if (old) old.r.head.setAttribute('visibility', 'hidden');
        r.head.setAttribute('visibility', 'visible');
        if (playing && Date.now() > holdScroll) scrollToBar(bar);
      }
    }
    const x = xAt(m, t);
    r.head.setAttribute('transform', `translate(${r1(x)} 0)`);
    let ev = -1;
    for (let i = 0; i < m.b.ev.length; i++) if (t + 0.05 >= m.b.ev[i].t) ev = i;
    if (cur.bar !== bar || cur.ev !== ev) {
      box.querySelectorAll('.tp-ev.on').forEach((e) => e.classList.remove('on'));
      const el = r.el.querySelector(`.tp-ev[data-bar="${bar}"][data-ev="${ev}"]`);
      if (el) el.classList.add('on');
      cur = { bar, ev };
    }
  }

  // ---------- Eingaben ----------
  let drag = null;
  const barAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const el = t && t.closest && t.closest('[data-bar],[data-num]'); return el && box.contains(el) ? Number(el.dataset.bar || el.dataset.num) : 0; };
  function down(e) { if (e.pointerType === 'mouse' && e.button === 0) { const b = barAt(e); drag = b ? { a: b, b, moved: false, x: e.clientX, y: e.clientY } : null; } }
  function move(e) {
    if (!drag) return;
    const b = barAt(e);
    if (b && (b !== drag.b || (b === drag.a && drag.moved))) { drag.b = b; drag.moved = true; paintLoop({ from: Math.min(drag.a, b), to: Math.max(drag.a, b) }); }
  }
  let skipClick = false;
  function up() {
    if (drag && drag.moved) {
      skipClick = true;
      setTimeout(() => { skipClick = false; }, 60);
      if (onLoop) onLoop(Math.min(drag.a, drag.b), Math.max(drag.a, drag.b));
      else paintLoop();
    }
    drag = null;
  }
  function click(e) {
    if (skipClick) return;
    const num = e.target.closest('.tp-num');
    if (num) { const n = Number(num.dataset.num); if (onLoop) onLoop(n, n, e.shiftKey); return; }
    const ev = e.target.closest('.tp-ev');
    if (ev) { const bar = Number(ev.dataset.bar); const it = index.get(bar).m.b.ev[Number(ev.dataset.ev)]; if (onSeek) onSeek(bar + it.t / total, it); return; }
    const bar = e.target.closest('.tp-bar');
    if (bar && onSeek) onSeek(Number(bar.dataset.bar), null);
  }
  const user = () => { if (!auto) holdScroll = Date.now() + 4000; };
  box.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  box.addEventListener('click', click);
  box.addEventListener('wheel', user, { passive: true });
  box.addEventListener('touchmove', user, { passive: true });
  const ro = new ResizeObserver(() => { if (Math.abs(box.clientWidth - last) > 4) { last = box.clientWidth; build(); } });
  ro.observe(box);
  build();

  return {
    setPosition,
    setLoop(next) { loop = next ? { ...next } : null; paintLoop(); },
    showBar(bar) { scrollToBar(bar); },
    update(next) { opts = { ...opts, ...next }; const b = cur.bar; build(); if (b) scrollToBar(b, false); },
    destroy() {
      ro.disconnect();
      box.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      box.removeEventListener('click', click);
      box.removeEventListener('wheel', user);
      box.removeEventListener('touchmove', user);
    }
  };
}
