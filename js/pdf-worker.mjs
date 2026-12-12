// PDF-Worker mit Safari-Ergänzungen: erst die Polyfills, dann der eigentliche PDF.js-Worker.
import './polyfills.js';
import '../vendor/pdfjs/pdf.worker.min.mjs';
