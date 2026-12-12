// Songtext mit Akkorden darstellen.
// Unterstützt: Akkordzeilen über dem Text (wie bei Ultimate Guitar),
// Akkorde im Text in eckigen Klammern ([G]Text, ChordPro) und Abschnitte
// wie „[Refrain]“, „Strophe 1:“ oder „{c: Bridge}“.

const CHORD = /^\(?[A-H](?:#|b|♯|♭|is|es)?(?:maj|min|m|dim|aug|sus|add|°|ø|\+)?\d*(?:sus\d*|add\d*|maj\d*|[b#]\d+)*(?:\/[A-H](?:#|b|♯|♭)?)?\)?$/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const isChord = (t) => CHORD.test(t.trim());

export function isChordLine(line) {
  const toks = line.trim().split(/\s+/).filter((t) => t && !/^[|/\-–x0-9.:]+$/.test(t));
  return toks.length > 0 && toks.every(isChord);
}

function headerOf(line) {
  const t = line.trim();
  let m = t.match(/^\{(?:c|comment|title|t|start_of_\w+)\s*:?\s*([^}]*)\}$/i);
  if (m) return m[1].trim() || null;
  m = t.match(/^\[([^\]]+)\]$/);
  if (m && !isChord(m[1])) return m[1].trim();
  m = t.match(/^#+\s*(.+)$/);
  if (m) return m[1].trim();
  if (/^[A-Za-zÄÖÜäöüß0-9 .'’()-]{2,28}:$/.test(t)) return t.slice(0, -1);
  return null;
}

function inlineLine(line) {
  const parts = line.split(/\[([^\]]+)\]/);
  if (parts.length === 1) return `<div class="ly-line">${esc(line) || '&nbsp;'}</div>`;
  let html = parts[0] ? `<span class="ly-seg"><b>&nbsp;</b>${esc(parts[0])}</span>` : '';
  for (let i = 1; i < parts.length; i += 2) {
    const text = parts[i + 1] || '';
    html += `<span class="ly-seg"><b>${esc(parts[i])}</b>${text ? esc(text).replace(/ /g, '&nbsp;') : '&nbsp;'}</span>`;
  }
  return `<div class="ly-line ly-inline">${html}</div>`;
}

export function renderSheet(text) {
  const lines = String(text || '').replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
  const mono = lines.some((l) => l.trim() && isChordLine(l));
  const out = [];
  let open = false;
  const openSec = (name) => {
    if (open) out.push('</section>');
    out.push(`<section class="ly-sec">${name ? `<h3>${esc(name)}</h3>` : ''}`);
    open = true;
  };
  let blank = 0;
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) { blank++; continue; }
    const h = headerOf(line);
    if (h != null) { openSec(h); blank = 0; continue; }
    if (!open || blank >= 1) { if (!open || blank >= 2) openSec(''); else out.push('<div class="ly-gap"></div>'); }
    blank = 0;
    if (/^\{(end_of_\w+|eo\w)\}$/i.test(line.trim())) continue;
    if (isChordLine(line)) out.push(`<div class="ly-chords">${esc(line)}</div>`);
    else if (/\[[^\]]+\]/.test(line)) out.push(inlineLine(line));
    else out.push(`<div class="ly-line">${esc(line)}</div>`);
  }
  if (open) out.push('</section>');
  return `<div class="ly ${mono ? 'mono' : ''}">${out.join('')}</div>`;
}
