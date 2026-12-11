// PDF-Anzeige mit PDF.js (wird beim ersten Öffnen geladen und danach offline zwischengespeichert).
const VERSION = '3.11.174';
const BASE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${VERSION}/build/`;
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

// Rendert alle Seiten untereinander, jeweils erst wenn sie in Sicht kommen.
export async function renderPdf(container, arrayBuffer) {
  const lib = await loadLib();
  const doc = await lib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
  container.innerHTML = '';
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.min(container.clientWidth - 32, 900);
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting || e.target.dataset.done) continue;
      e.target.dataset.done = '1';
      drawPage(doc, Number(e.target.dataset.page), e.target, width, ratio);
    }
  }, { root: container, rootMargin: '600px 0px' });

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const canvas = document.createElement('canvas');
    canvas.dataset.page = String(i);
    canvas.setAttribute('aria-label', `Seite ${i} von ${doc.numPages}`);
    canvas.style.aspectRatio = `${vp.width} / ${vp.height}`;
    container.appendChild(canvas);
    observer.observe(canvas);
  }
  return { pages: doc.numPages, destroy: () => { observer.disconnect(); doc.destroy(); } };
}

async function drawPage(doc, num, canvas, width, ratio) {
  const page = await doc.getPage(num);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: (width / base.width) * ratio });
  canvas.width = Math.floor(vp.width);
  canvas.height = Math.floor(vp.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
}
