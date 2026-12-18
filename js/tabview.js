// Mitlauf-Ansicht: erkennt Tab-Zeilen und Takte im PDF und lässt die Markierung mitlaufen.
//
// Erkennung (für PDFs im Format der Übungsmappe und ähnliche):
//  1. Über jeder Tab-Zeile steht der Taktbereich als Text, z. B. „1–3“.
//  2. Darunter werden im Bild die Notenlinien (5er-Gruppe) und Tab-Linien (6er-Gruppe) gesucht.
//  3. Taktstriche = senkrechte Linien über die ganze Höhe der Tab-Linien.

export const MAP_VERSION = 4;
const ANALYSIS_WIDTH = 1200; // Pixelbreite für die Bildanalyse
const DARK = 230;            // Grauwert, ab dem ein Pixel als „Linie“ zählt

const LABEL_RE = /^(?:Takt\s*)?(\d{1,3})\s*[–—-]\s*(\d{1,3})$/i;
const SECTION_RE = /Takt\s*(\d{1,3})\s*[–—-]\s*(\d{1,3})/;

export async function analyzeTabs(doc) {
  // Schritt 1: Beschriftungen aller Seiten sammeln
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const scale = ANALYSIS_WIDTH / base.width;
    const vp = page.getViewport({ scale });
    const items = await readTextItems(page);
    const labels = [];
    const sections = [];
    const placed = items.map((it) => {
      const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
      return { str: (it.str || '').trim(), x, y, h: (it.height || Math.abs(it.transform[3]) || 8) * scale };
    });
    // Songteile: „… Takt 1–13“, Name = größte Schrift kurz darüber (z. B. „Intro“)
    for (const it of placed) {
      const m = it.str.match(SECTION_RE);
      if (!m) continue;
      const near = placed.filter((o) => o.y < it.y - 1 && o.y > it.y - 70 * scale && /[A-Za-zÄÖÜäöüß]/.test(o.str) && !SECTION_RE.test(o.str))
        .sort((u, v) => v.h - u.h)[0];
      sections.push({ name: near ? near.str : '', from: Number(m[1]), to: Number(m[2]) });
    }
    for (const item of items) {
      const m = (item.str || '').trim().match(LABEL_RE);
      if (!m) continue;
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (b < a || b - a > 16) continue;
      const [x, y] = vp.convertToViewportPoint(item.transform[4], item.transform[5]);
      const h = (item.height || Math.abs(item.transform[3]) || 8) * scale;
      labels.push({ a, b, x, base: y, top: y - h });
    }
    pages.push({ n, page, base, scale, vp, labels, sections });
  }
  // Nur Beschriftungen am linken Rand (nicht „Gain 3–4“ o. Ä. im Fließtext)
  const all = pages.flatMap((p) => p.labels);
  const sections = [];
  for (const sec of pages.flatMap((p) => p.sections)) {
    if (!sections.some((o) => o.from === sec.from && o.to === sec.to)) sections.push(sec);
  }
  sections.sort((a, b) => a.from - b.from);
  sections.forEach((sec, i) => { if (!sec.name) sec.name = `Teil ${i + 1}`; });
  if (!all.length) return { v: MAP_VERSION, systems: await scanWithoutLabels(pages), sections, auto: true };
  const minX = Math.min(...all.map((l) => l.x));
  for (const p of pages) p.labels = p.labels.filter((l) => l.x < minX + 10 * p.scale).sort((u, v) => u.base - v.base);

  // Schritt 2: Seiten mit Beschriftungen rendern und analysieren
  const systems = [];
  for (const p of pages) {
    if (!p.labels.length) continue;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(p.vp.width);
    canvas.height = Math.ceil(p.vp.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await p.page.render({ canvas, viewport: p.vp }).promise;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const W = img.width;
    const H = img.height;
    const dark = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < dark.length; i++, j += 4) {
      dark[i] = (img.data[j] * 0.299 + img.data[j + 1] * 0.587 + img.data[j + 2] * 0.114) < DARK ? 1 : 0;
    }
    for (let i = 0; i < p.labels.length; i++) {
      const l = p.labels[i];
      const top = Math.max(0, Math.round(l.base + 2));
      const next = p.labels[i + 1];
      const bot = Math.min(H, Math.round(next ? next.top - 2 : H * 0.95));
      const sys = findSystem(dark, W, top, bot);
      if (!sys) continue;
      const count = l.b - l.a + 1;
      let lines = sys.barlines;
      if (lines.length - 1 !== count) {
        // Fallback: gleichmäßig zwischen linkem und rechtem Rand verteilen
        const x0 = lines.length ? lines[0] : sys.left;
        const x1 = lines.length > 1 ? lines[lines.length - 1] : sys.right;
        lines = Array.from({ length: count + 1 }, (_, k) => x0 + ((x1 - x0) * k) / count);
      }
      const s = p.scale;
      systems.push({
        page: p.n,
        from: l.a,
        to: l.b,
        labelTop: l.top / s,
        staffTop: sys.staffTop / s,
        tabBottom: sys.tabBottom / s,
        bars: lines.slice(0, -1).map((x, k) => ({ bar: l.a + k, x0: x / s, x1: lines[k + 1] / s })),
        exact: sys.barlines.length - 1 === count
      });
    }
    canvas.width = canvas.height = 0;
  }
  return { v: MAP_VERSION, systems, sections };
}

// Ohne Taktbeschriftung (z. B. Export von Ultimate Guitar oder Songsterr):
// alle Tab-Systeme der Seiten suchen und die Takte fortlaufend durchzählen.
async function scanWithoutLabels(pages) {
  const systems = [];
  let bar = 1;
  for (const p of pages) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(p.vp.width);
    canvas.height = Math.ceil(p.vp.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await p.page.render({ canvas, viewport: p.vp }).promise;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const W = img.width;
    const H = img.height;
    const dark = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < dark.length; i++, j += 4) {
      dark[i] = (img.data[j] * 0.299 + img.data[j + 1] * 0.587 + img.data[j + 2] * 0.114) < DARK ? 1 : 0;
    }
    const s = p.scale;
    let prevBottom = 0;
    for (const sys of findAllSystems(dark, W, H)) {
      const top = contentTop(dark, W, prevBottom, Math.round(sys.staffTop));
      prevBottom = Math.round(sys.tabBottom);
      const lines = sys.barlines;
      if (lines.length < 2) continue;
      const count = lines.length - 1;
      systems.push({
        page: p.n,
        from: bar,
        to: bar + count - 1,
        labelTop: top / s,
        staffTop: sys.staffTop / s,
        tabBottom: sys.tabBottom / s,
        bars: lines.slice(0, -1).map((x, k) => ({ bar: bar + k, x0: x / s, x1: lines[k + 1] / s })),
        exact: true
      });
      bar += count;
    }
    canvas.width = canvas.height = 0;
  }
  return systems;
}

// Oberkante einer Zeile samt Notensystem und Akkordnamen: unter der größten
// leeren Fläche zwischen der vorherigen Tab-Zeile und dem Notensystem darüber.
function contentTop(dark, W, from, tabTop) {
  const x0 = Math.round(W * 0.14); // Seitenrand und Beschriftung links außen ignorieren
  const x1 = Math.round(W * 0.9);
  const ink = (y) => { let n = 0; const o = y * W; for (let x = x0; x < x1; x++) n += dark[o + x]; return n; };
  // Notensystem (durchgehende Linien) über der Tab-Zeile suchen
  let staff = -1;
  let last = tabTop;
  for (let y = tabTop - 12; y > from + 8; y--) {
    if (ink(y) > (x1 - x0) * 0.6) { if (staff >= 0 && last - y > 25) break; staff = y; last = y; }
  }
  const end = staff >= 0 ? staff : tabTop;
  let best = [Math.max(from, end - 34), Math.max(from, end - 34)];
  let start = -1;
  for (let y = from + 3; y <= end; y++) {
    // Durchgehende Linien über dem Notensystem sind Nahtstellen im PDF, keine Noten
    const seam = y < end - 12 && [-2, -1, 0, 1, 2].some((d) => ink(y + d) > (x1 - x0) * 0.6);
    const blank = y < end && (seam || ink(y) < 2);
    if (blank && start < 0) start = y;
    if (!blank && start >= 0) { if (y - start > best[1] - best[0]) best = [start, y]; start = -1; }
  }
  return best[1];
}

function findAllSystems(dark, W, H) {
  const rows = [];
  for (let y = 0; y < H; y++) {
    let sum = 0;
    const o = y * W;
    for (let x = 0; x < W; x++) sum += dark[o + x];
    if (sum / W > 0.25) rows.push(y);
  }
  const ys = [];
  for (const y of rows) {
    if (ys.length && y - ys[ys.length - 1].end <= 2) ys[ys.length - 1].end = y;
    else ys.push({ start: y, end: y });
  }
  const mids = ys.map((g) => (g.start + g.end) / 2);
  const out = [];
  // sechs Linien mit gleichem Abstand = ein Tab-System
  for (let i = 0; i + 5 < mids.length; i++) {
    const d = [];
    for (let k = 0; k < 5; k++) d.push(mids[i + k + 1] - mids[i + k]);
    const avg = d.reduce((a, b) => a + b, 0) / 5;
    if (avg < 4 || avg > 30 || Math.max(...d) - Math.min(...d) > 2.5) continue;
    const t0 = Math.round(mids[i]);
    const t1 = Math.round(mids[i + 5]);
    const sys = findSystem(dark, W, t0 - 2, t1 + 3);
    if (!sys || sys.barlines.length < 2) continue; // z. B. Notenbalken knapp über den Tab-Linien
    out.push(sys);
    i += 5;
  }
  return out;
}

// Text einer Seite lesen, ohne „for await“ (in Safari nicht für Streams verfügbar)
async function readTextItems(page) {
  const reader = page.streamTextContent().getReader();
  const items = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value && value.items) items.push(...value.items);
  }
  return items;
}

function findSystem(dark, W, top, bot) {
  if (bot - top < 20) return null;
  // Waagerechte Linien: Zeilen, die zu über 50 % dunkel sind
  const rows = [];
  for (let y = top; y < bot; y++) {
    let sum = 0;
    const o = y * W;
    for (let x = 0; x < W; x++) sum += dark[o + x];
    if (sum / W > 0.25) rows.push(y);
  }
  const lines = [];
  for (const y of rows) {
    const last = lines[lines.length - 1];
    if (last && y - last.end <= 2) last.end = y;
    else lines.push({ start: y, end: y });
  }
  const ys = lines.map((g) => Math.round((g.start + g.end) / 2));
  const groups = [];
  for (const y of ys) {
    const g = groups[groups.length - 1];
    if (g && y - g[g.length - 1] < 25) g.push(y);
    else groups.push([y]);
  }
  const tabs = groups.filter((g) => g.length >= 6);
  if (!tabs.length) return null;
  const tab = tabs[tabs.length - 1];
  const staff = groups.find((g) => g.length === 5 && g[0] < tab[0]);
  const t0 = tab[0];
  const t1 = tab[tab.length - 1];
  // Taktstriche: Spalten, die über die ganze Höhe der Tab-Linien dunkel sind
  const cols = [];
  const height = t1 - t0 + 1;
  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let y = t0; y <= t1; y++) sum += dark[y * W + x];
    if (sum / height > 0.95) cols.push(x);
  }
  const bl = [];
  for (const x of cols) {
    const last = bl[bl.length - 1];
    if (last && x - last.end <= 3) last.end = x;
    else bl.push({ start: x, end: x });
  }
  let barlines = bl.map((g) => (g.start + g.end) / 2);
  // Doppelstriche zusammenfassen
  barlines = barlines.filter((x, i) => i === 0 || x - barlines[i - 1] > W * 0.02);
  // Linker/rechter Rand der Tab-Linien
  let left = 0;
  let right = W - 1;
  const mid = Math.round((t0 + t1) / 2);
  const rowOf = (y) => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (dark[y * W + x]) { if (a < 0) a = x; b = x; } return [a, b]; };
  [left, right] = rowOf(t0);
  if (left < 0) [left, right] = rowOf(mid);
  return { staffTop: staff ? staff[0] : t0, tabBottom: t1, barlines, left, right };
}

// ---------- Anzeige ----------

export function createFollowView(container, doc, map, { zoom = 1, onSeek, showSections = false } = {}) {
  const ratioCap = 2;
  let opts = { zoom };
  let strips = [];
  let sectionEls = [];
  let observer = null;
  let current = { sys: -1, bar: -1 };
  let loop = null;
  let userScrollUntil = 0;
  let autoScrolling = false;

  function cssWidth() {
    const cs = getComputedStyle(container);
    const room = container.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return Math.max(300, Math.floor(room * opts.zoom));
  }

  function cropOf(sys) {
    const x0 = sys.bars[0].x0 - 2;
    const x1 = sys.bars[sys.bars.length - 1].x1 + 6;
    const y0 = Math.min(sys.labelTop, sys.staffTop - 30) - 4;
    const y1 = sys.tabBottom + 12;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  async function draw(strip) {
    const page = await doc.getPage(strip.sys.page);
    const c = strip.crop;
    const width = cssWidth();
    const ratio = Math.min(window.devicePixelRatio || 1, ratioCap, 3200 / width);
    const scale = (width / c.w) * ratio;
    const vp = page.getViewport({ scale, offsetX: -c.x * scale, offsetY: -c.y * scale });
    strip.canvas.width = Math.floor(c.w * scale);
    strip.canvas.height = Math.floor(c.h * scale);
    await page.render({ canvas: strip.canvas, viewport: vp }).promise;
  }

  function build() {
    if (observer) observer.disconnect();
    container.innerHTML = '';
    const width = cssWidth();
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const s = strips[Number(e.target.dataset.i)];
        if (e.isIntersecting && !s.drawn) { s.drawn = true; draw(s); }
      }
    }, { root: container, rootMargin: '1200px 0px' });
    const secs = showSections ? (map.sections || []) : [];
    let nextSec = 0;
    sectionEls = [];
    strips = map.systems.map((sys, i) => {
      while (nextSec < secs.length && secs[nextSec].from <= sys.to) {
        const sec = secs[nextSec];
        const h = document.createElement('div');
        h.className = 'section-head';
        h.innerHTML = `<span class="mono">${String(nextSec + 1).padStart(2, '0')}</span><strong></strong><span class="mono">T. ${sec.from}–${sec.to}</span>`;
        h.querySelector('strong').textContent = sec.name;
        container.appendChild(h);
        sectionEls.push(h);
        nextSec++;
      }
      const crop = cropOf(sys);
      const el = document.createElement('div');
      el.className = 'strip';
      el.dataset.i = String(i);
      el.style.width = width + 'px';
      el.style.aspectRatio = `${crop.w} / ${crop.h}`;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-label', `Takte ${sys.from} bis ${sys.to}`);
      const loopLayer = document.createElement('div');
      loopLayer.className = 'loop-layer';
      const hi = document.createElement('div');
      hi.className = 'bar-hi';
      hi.hidden = true;
      const head = document.createElement('div');
      head.className = 'playhead';
      head.hidden = true;
      el.append(canvas, loopLayer, hi, head);
      container.appendChild(el);
      observer.observe(el);
      return { sys, crop, el, canvas, loopLayer, hi, head, drawn: false };
    });
    current = { sys: -1, bar: -1 };
    renderLoop();
  }

  const pct = (v, total) => (v / total) * 100 + '%';
  function placeBar(strip, target, bar, yFull) {
    const c = strip.crop;
    target.style.left = pct(bar.x0 - c.x, c.w);
    target.style.width = pct(bar.x1 - bar.x0, c.w);
    const yTop = yFull ? 0 : strip.sys.staffTop - 6 - c.y;
    target.style.top = pct(Math.max(0, yTop), c.h);
    target.style.bottom = pct(Math.max(0, c.y + c.h - (strip.sys.tabBottom + 6)), c.h);
  }

  function renderLoop() {
    for (const s of strips) {
      s.loopLayer.innerHTML = '';
      if (!loop) continue;
      for (const bar of s.sys.bars) {
        if (bar.bar < loop.from || bar.bar > loop.to) continue;
        const d = document.createElement('div');
        d.className = 'loop-bar';
        placeBar(s, d, bar);
        s.loopLayer.appendChild(d);
      }
    }
  }

  function locate(barNo) {
    for (let i = 0; i < strips.length; i++) {
      const bar = strips[i].sys.bars.find((b) => b.bar === barNo);
      if (bar) return { i, bar };
    }
    return null;
  }

  function scrollToStrip(i, smooth = true) {
    const el = strips[i].el;
    const top = el.offsetTop - 8;
    autoScrolling = true;
    container.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
    setTimeout(() => { autoScrolling = false; }, 700);
  }

  // barFloat: z. B. 5.5 = Mitte von Takt 5; null = keine Markierung
  function setPosition(barFloat, playing) {
    if (barFloat == null || barFloat < 1) {
      if (current.sys >= 0) { strips[current.sys].hi.hidden = true; strips[current.sys].head.hidden = true; }
      current = { sys: -1, bar: -1 };
      return;
    }
    const barNo = Math.floor(barFloat);
    const hit = locate(barNo);
    if (!hit) return;
    const s = strips[hit.i];
    if (current.sys !== hit.i || current.bar !== barNo) {
      if (current.sys >= 0 && current.sys !== hit.i) { strips[current.sys].hi.hidden = true; strips[current.sys].head.hidden = true; }
      placeBar(s, s.hi, hit.bar);
      s.hi.hidden = false;
      s.head.hidden = false;
      if (current.sys !== hit.i && playing && Date.now() > userScrollUntil) scrollToStrip(hit.i);
      current = { sys: hit.i, bar: barNo };
    }
    const frac = barFloat - barNo;
    const c = s.crop;
    const x = hit.bar.x0 + (hit.bar.x1 - hit.bar.x0) * frac;
    s.head.style.left = pct(x - c.x, c.w);
    s.head.style.top = pct(Math.max(0, s.sys.staffTop - 6 - c.y), c.h);
    s.head.style.bottom = pct(Math.max(0, c.y + c.h - (s.sys.tabBottom + 6)), c.h);
  }

  function onClick(e) {
    const el = e.target.closest('.strip');
    if (!el || !onSeek) return;
    const s = strips[Number(el.dataset.i)];
    const r = el.getBoundingClientRect();
    const x = s.crop.x + ((e.clientX - r.left) / r.width) * s.crop.w;
    const bar = s.sys.bars.find((b) => x >= b.x0 && x < b.x1) || (x < s.sys.bars[0].x0 ? s.sys.bars[0] : s.sys.bars[s.sys.bars.length - 1]);
    onSeek(bar.bar);
  }
  function onUserScroll() { if (!autoScrolling) userScrollUntil = Date.now() + 4000; }
  container.addEventListener('click', onClick);
  container.addEventListener('touchmove', onUserScroll, { passive: true });
  container.addEventListener('wheel', onUserScroll, { passive: true });

  let lastWidth = container.clientWidth;
  const resize = new ResizeObserver(() => {
    if (Math.abs(container.clientWidth - lastWidth) > 4) { lastWidth = container.clientWidth; build(); }
  });
  resize.observe(container);

  build();

  return {
    setPosition,
    setLoop(next) { loop = next ? { ...next } : null; renderLoop(); },
    showBar(barNo) { const hit = locate(barNo); if (hit) scrollToStrip(hit.i); },
    showSection(i) {
      const el = sectionEls[i];
      if (!el) return;
      autoScrolling = true;
      container.scrollTo({ top: Math.max(0, el.offsetTop - 8), behavior: 'smooth' });
      setTimeout(() => { autoScrolling = false; }, 700);
    },
    update(next) { opts = { ...opts, ...next }; build(); },
    destroy() {
      if (observer) observer.disconnect();
      resize.disconnect();
      container.removeEventListener('click', onClick);
      container.removeEventListener('touchmove', onUserScroll);
      container.removeEventListener('wheel', onUserScroll);
    }
  };
}
