// PDF-Anzeige mit PDF.js (wird beim ersten Öffnen geladen und danach offline zwischengespeichert).
// Unterstützt Zoom und automatisches Abschneiden weißer Ränder.
const VERSION = '3.11.174';
const BASE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${VERSION}/build/`;
const MAX_CANVAS_WIDTH = 3200; // Speicher schonen auf dem iPad
let libPromise = null;

function loadLib() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!libPromise) {
    libPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = BASE + 'pdf.min.js';
      s.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      s.onerror = () => { libPromise = null; reject(new Error('PDF.js konnte nicht geladen werden (offline?)')); };
      document.head.appendChild(s);
    });
  }
  return libPromise;
}

// Bereich mit Inhalt finden (in PDF-Einheiten), weiße Ränder weg.
async function contentBox(page) {
  const base = page.getViewport({ scale: 1 });
  const scale = 400 / base.width;
  const vp = page.getViewport({ scale });
  const c = document.createElement('canvas');
  c.width = Math.ceil(vp.width);
  c.height = Math.ceil(vp.height);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i] + data[i + 1] + data[i + 2] < 690) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: base.width, h: base.height };
  const pad = 8; // Pixel bei 400 px Breite
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width, x1 + pad); y1 = Math.min(height, y1 + pad);
  return { x: x0 / scale, y: y0 / scale, w: (x1 - x0) / scale, h: (y1 - y0) / scale };
}

export async function renderPdf(container, arrayBuffer, options = {}) {
  const lib = await loadLib();
  const doc = await lib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
  const boxes = new Map();
  let opts = { zoom: 1, trim: true, ...options };
  let observer = null;

  async function boxFor(num, page) {
    if (!opts.trim) {
      const v = page.getViewport({ scale: 1 });
      return { x: 0, y: 0, w: v.width, h: v.height };
    }
    if (!boxes.has(num)) boxes.set(num, await contentBox(page));
    return boxes.get(num);
  }

  function cssWidth() {
    return Math.max(200, Math.round((container.clientWidth - 24) * opts.zoom));
  }

  async function draw(canvas) {
    const num = Number(canvas.dataset.page);
    const page = await doc.getPage(num);
    const box = await boxFor(num, page);
    const width = cssWidth();
    const ratio = Math.min(window.devicePixelRatio || 1, 2, MAX_CANVAS_WIDTH / width);
    const scale = (width / box.w) * ratio;
    const vp = page.getViewport({ scale, offsetX: -box.x * scale, offsetY: -box.y * scale });
    canvas.width = Math.floor(box.w * scale);
    canvas.height = Math.floor(box.h * scale);
    canvas.style.width = width + 'px';
    canvas.style.aspectRatio = `${box.w} / ${box.h}`;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  }

  async function build() {
    const scrollRatio = container.scrollHeight ? container.scrollTop / container.scrollHeight : 0;
    if (observer) observer.disconnect();
    container.innerHTML = '';
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || e.target.dataset.done) continue;
        e.target.dataset.done = '1';
        draw(e.target);
      }
    }, { root: container, rootMargin: '800px 0px' });
    const width = cssWidth();
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const v = page.getViewport({ scale: 1 });
      const box = opts.trim && boxes.has(i) ? boxes.get(i) : { w: v.width, h: v.height };
      const canvas = document.createElement('canvas');
      canvas.dataset.page = String(i);
      canvas.setAttribute('aria-label', `Seite ${i} von ${doc.numPages}`);
      canvas.style.width = width + 'px';
      canvas.style.aspectRatio = `${box.w} / ${box.h}`;
      container.appendChild(canvas);
      observer.observe(canvas);
    }
    container.scrollTop = scrollRatio * container.scrollHeight;
  }

  // Zwei-Finger-Zoom (Safari auf dem iPad): Vorschau per CSS, danach scharf neu zeichnen
  let gestureStart = 1;
  const onStart = (e) => { e.preventDefault(); gestureStart = opts.zoom; };
  const onChange = (e) => {
    e.preventDefault();
    const w = Math.round((container.clientWidth - 24) * clampZoom(gestureStart * e.scale));
    container.querySelectorAll('canvas').forEach((c) => { c.style.width = w + 'px'; });
  };
  const onEnd = (e) => {
    e.preventDefault();
    const z = clampZoom(gestureStart * e.scale);
    if (options.onZoom) options.onZoom(z);
    else update({ zoom: z });
  };
  container.addEventListener('gesturestart', onStart);
  container.addEventListener('gesturechange', onChange);
  container.addEventListener('gestureend', onEnd);

  let lastWidth = container.clientWidth;
  const resize = new ResizeObserver(() => {
    if (Math.abs(container.clientWidth - lastWidth) > 4) { lastWidth = container.clientWidth; build(); }
  });
  resize.observe(container);

  function update(next) {
    opts = { ...opts, ...next };
    return build();
  }

  await build();
  return {
    pages: doc.numPages,
    update,
    destroy: () => {
      if (observer) observer.disconnect();
      resize.disconnect();
      container.removeEventListener('gesturestart', onStart);
      container.removeEventListener('gesturechange', onChange);
      container.removeEventListener('gestureend', onEnd);
      doc.destroy();
    }
  };
}

export function clampZoom(z) {
  return Math.round(Math.min(3, Math.max(0.5, z)) * 20) / 20;
}
