// Eigene Songs laden: MIDI, MusicXML, MXL. Alles bleibt auf dem Gerät.
P.load = (() => {
  const GM = ['Klavier', 'Glockenspiel', 'Orgel', 'Gitarre', 'Bass', 'Zupf- und Streichinstrument', 'Streicher und Chor', 'Bläser', 'Saxofon und Holzbläser', 'Flöte', 'Synthesizer, Melodie', 'Synthesizer, Fläche', 'Effekte', 'Weltinstrumente', 'Schlaginstrumente', 'Geräusche'];
  const midi = (buf) => {
    const d = new DataView(buf); let p = 0; const s4 = () => { let s = ''; for (let i = 0; i < 4; i++) s += String.fromCharCode(d.getUint8(p++)); return s; };
    if (s4() !== 'MThd') throw new Error('Das ist keine MIDI-Datei.');
    const hl = d.getUint32(p); p += 4; const nt = d.getUint16(p + 2), div = d.getUint16(p + 4); p += hl;
    if (div & 0x8000) throw new Error('Diese MIDI-Datei hat kein Taktraster.');
    const parts = new Map(), tempi = []; let bpm = 0, beats = 0, fifths = 0, title = '';
    for (let t = 0; t < nt && p < d.byteLength - 8; t++) {
      const id = s4(), len = d.getUint32(p); p += 4; const end = Math.min(d.byteLength, p + len); if (id !== 'MTrk') { p = end; continue; }
      let tick = 0, run = 0, name = ''; const open = new Map(), klang = {};
      const v = () => { let n = 0, b; do { b = d.getUint8(p++); n = (n << 7) | (b & 127); } while (b & 128); return n; };
      while (p < end) {
        tick += v(); let s = d.getUint8(p); if (s & 128) p++; else s = run;
        if (s === 0xFF) {
          const ty = d.getUint8(p++), l = v();
          if (ty === 0x51) tempi.push([tick / div, 6e7 / ((d.getUint8(p) << 16) | d.getUint16(p + 1))]);
          if (ty === 0x58 && !beats) beats = d.getUint8(p) * 4 / (1 << d.getUint8(p + 1));
          if (ty === 0x59) fifths = d.getInt8(p);
          if (ty === 3) { name = new TextDecoder('latin1').decode(new Uint8Array(buf, p, l)).trim(); if (t === 0 && !title) title = name; }
          p += l;
        } else if (s === 0xF0 || s === 0xF7) { const l = v(); p += l; } else {
          run = s; const c = s & 15, ty = s >> 4, a = d.getUint8(p++), b = ty === 12 || ty === 13 ? 0 : d.getUint8(p++), k = c * 128 + a; if (ty === 12) klang[c] = a;
          if (ty === 9 || ty === 8) {
            const o = open.get(k); if (o) { o.d = Math.max(.1, tick / div - o.b); open.delete(k); }
            if (ty === 9 && b && c !== 9) { const pk = t + ':' + c, n = { m: a, b: tick / div, d: 1 }; if (!parts.has(pk)) parts.set(pk, { name: '', notes: [], klang: klang[c] || 0 }); parts.get(pk).notes.push(n); parts.get(pk).tr = t; open.set(k, n); }
          }
        }
      }
      parts.forEach((x) => { if (x.tr === t) x.name = name; }); p = end;
    }
    if ([...parts.values()].some((x) => x.tr === 0)) title = '';
    const list = [...parts.values()].filter((x) => x.notes.length); if (!list.length) throw new Error('In der Datei sind keine Töne.');
    // Tempo: das, was im Song am längsten gilt. Manche Dateien beginnen mit einem kurzen Vorlauf in anderem Tempo
    tempi.sort((a, b) => a[0] - b[0]); const ab = Math.min(...list.map((x) => x.notes[0].b)), bis = Math.max(...list.map((x) => x.notes[x.notes.length - 1].b)), dauer = new Map();
    tempi.forEach(([b, v], i) => { const e = i + 1 < tempi.length ? tempi[i + 1][0] : bis, l = Math.min(e, bis) - Math.max(b, ab), k = Math.round(v); if (l > 0) dauer.set(k, (dauer.get(k) || 0) + l); });
    bpm = dauer.size ? [...dauer].sort((a, b) => b[1] - a[1])[0][0] : tempi.length ? tempi[0][1] : 0;
    // Heißen mehrere Spuren gleich (oder gar nicht), hilft das Instrument beim Auswählen
    list.forEach((x) => { if (list.length > 1 && (!x.name || list.some((y) => y !== x && y.name === x.name))) x.inst = GM[x.klang >> 3]; }); const zahl = {};
    list.forEach((x) => { if (x.inst) { zahl[x.inst] = (zahl[x.inst] || 0) + 1; x.name = x.inst + (zahl[x.inst] > 1 ? ' ' + zahl[x.inst] : ''); } });
    list.forEach((x) => x.notes.forEach((n) => { n.b = Math.round(n.b * 24) / 24; n.d = Math.max(1 / 12, Math.round(n.d * 24) / 24); }));
    return { title, quelle: 'midi', by: 'Eigene Datei', bpm: Math.round(bpm || 100), beats: beats || 4, pick: 0, flat: fifths < 0, parts: list };
  };
  const xml = (txt) => {
    const doc = new DOMParser().parseFromString(txt, 'application/xml'); if (doc.querySelector('parsererror') || !doc.querySelector('score-partwise')) throw new Error('Diese MusicXML-Datei konnte ich nicht lesen.');
    const q = (e, s) => { const x = e.querySelector(s); return x ? x.textContent.trim() : ''; }, S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    let bpm = 0, beats = 0, fifths = 0, pick = 0; const parts = [];
    doc.querySelectorAll('score-partwise > part').forEach((pt) => {
      const nm = [...doc.querySelectorAll('score-part')].find((x) => x.id === pt.id), st = {}; let div = 1, start = 0, cur = 4; const ties = new Map();
      [...pt.children].forEach((me, mi) => {
        let pos = start, last = start, max = start;
        [...me.children].forEach((e) => {
          if (e.tagName === 'attributes') { if (q(e, 'divisions')) div = +q(e, 'divisions'); if (q(e, 'fifths')) fifths = +q(e, 'fifths'); if (q(e, 'beats')) { cur = +q(e, 'beats') * 4 / +q(e, 'beat-type'); beats = beats || cur; } }
          if (!bpm) { const so = e.tagName === 'sound' ? e : e.querySelector('sound[tempo]'); if (so && so.getAttribute('tempo')) bpm = +so.getAttribute('tempo'); }
          const dur = +q(e, 'duration') / div || 0;
          if (e.tagName === 'backup') pos -= dur; else if (e.tagName === 'forward') pos += dur;
          else if (e.tagName === 'note' && !e.querySelector('grace')) {
            const chord = e.querySelector('chord'), b = chord ? last : pos;
            if (!chord) { last = pos; pos += dur; }
            if (e.querySelector('pitch') && dur) {
              const m = 12 * (+q(e, 'octave') + 1) + S[q(e, 'step')] + (+q(e, 'alter') || 0), staff = q(e, 'staff') || '1', T = [...e.children].filter((x) => x.tagName === 'tie').map((x) => x.getAttribute('type')), k = staff + ':' + m, o = ties.get(k);
              if (T.includes('stop') && o) { o.d += dur; if (!T.includes('start')) ties.delete(k); } else { const n = { m, b, d: dur, f: +q(e, 'fingering') || 0 }; (st[staff] = st[staff] || []).push(n); if (T.includes('start')) ties.set(k, n); }
            }
          }
          max = Math.max(max, pos);
        });
        if (mi === 0 && max - start < cur - .01) pick = max - start;
        start = max;
      });
      Object.keys(st).sort().forEach((k, i) => parts.push({ name: (nm ? q(nm, 'part-name') : '') + (Object.keys(st).length > 1 ? (i ? ', untere Zeile' : ', obere Zeile') : ''), notes: st[k], staff: Object.keys(st).length > 1 ? +k : 0 }));
    });
    if (!parts.length) throw new Error('In der Datei sind keine Töne.');
    return { title: q(doc, 'work-title') || q(doc, 'movement-title'), quelle: 'noten', by: q(doc, 'creator[type=composer]') || 'Eigene Datei', bpm: Math.round(bpm || 90), beats: beats || 4, pick, flat: fifths < 0, parts };
  };
  const mxl = async (buf) => {
    const d = new DataView(buf); let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Diese MXL-Datei ist beschädigt.');
    let p = d.getUint32(e + 16, true); const n = d.getUint16(e + 10, true), files = [];
    for (let i = 0; i < n; i++) { const nl = d.getUint16(p + 28, true); files.push({ name: new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)), how: d.getUint16(p + 10, true), size: d.getUint32(p + 20, true), off: d.getUint32(p + 42, true) }); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
    const f = files.find((x) => /\.(xml|musicxml)$/i.test(x.name) && !/^META-INF/i.test(x.name)); if (!f) throw new Error('In der MXL-Datei stecken keine Noten.');
    const o = f.off + 30 + d.getUint16(f.off + 26, true) + d.getUint16(f.off + 28, true), raw = new Uint8Array(buf, o, f.size);
    return xml(f.how ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw));
  };
  // Vorschlag, welche Spur welche Hand spielt
  const guess = (ps) => {
    const avg = (x) => x.notes.reduce((a, n) => a + n.m, 0) / x.notes.length, r = ps.map(() => 'aus');
    if (ps.length === 1) return ['teilen'];
    if (ps.length === 2) return avg(ps[0]) >= avg(ps[1]) ? ['r', 'l'] : ['l', 'r'];
    const st = ps.findIndex((x) => x.staff === 1), pi = ps.map((x, i) => [i, /piano|klavier|keys|keyboard/i.test(x.name)]).filter((x) => x[1]).map((x) => x[0]);
    if (st >= 0 && ps[st + 1] && ps[st + 1].staff === 2) { r[st] = 'r'; r[st + 1] = 'l'; } else if (pi.length === 1) r[pi[0]] = 'teilen'; else if (pi.length > 1) { const [a, b] = avg(ps[pi[0]]) >= avg(ps[pi[1]]) ? pi : [pi[1], pi[0]]; r[a] = 'r'; r[b] = 'l'; }
    else { let m = ps.findIndex((x) => /melod|vocal|gesang|voice|lead/i.test(x.name)); if (m < 0) m = ps.reduce((b, x, i) => (avg(x) > avg(ps[b]) ? i : b), 0); r[m] = 'r'; }
    return r;
  };
  const finish = (raw, roles, title) => {
    let notes = [];
    raw.parts.forEach((p, i) => {
      if (roles[i] === 'aus') return;
      if (roles[i] !== 'teilen') { p.notes.forEach((n) => notes.push({ f: 0, ...n, h: roles[i] })); return; }
      const g = new Map(); p.notes.forEach((n) => { const k = n.b.toFixed(2); if (!g.has(k)) g.set(k, []); g.get(k).push(n); });
      // eine Spur: an der größten Lücke rund ums mittlere C trennen
      g.forEach((c) => { c.sort((a, b) => a.m - b.m); let cut = 60; if (c.length > 1 && c[c.length - 1].m - c[0].m > 12) { let gap = 0; for (let k = 1; k < c.length; k++) if (c[k].m - c[k - 1].m > gap) { gap = c[k].m - c[k - 1].m; cut = c[k].m; } } c.forEach((n) => notes.push({ f: 0, ...n, h: n.m >= cut ? 'r' : 'l' })); });
    });
    if (!notes.length) throw new Error('Wähle mindestens eine Spur für eine Hand.');
    const seen = new Set();
    notes = notes.map((n) => { let m = n.m; while (m < 36) m += 12; while (m > 96) m -= 12; return { ...n, m }; }).sort((a, b) => a.b - b.b || a.m - b.m).filter((n) => { const k = n.m + '@' + n.b.toFixed(2); if (seen.has(k)) return false; seen.add(k); return true; });
    const bar = raw.beats, first = notes[0].b, skip = raw.pick ? 0 : Math.floor(first / bar) * bar; notes.forEach((n) => { n.b -= skip; });
    P.fingers(notes.filter((n) => n.h === 'r'), 'r'); P.fingers(notes.filter((n) => n.h === 'l'), 'l');
    const last = Math.max(...notes.map((n) => n.b + n.d));
    return { title: title || raw.title || 'Eigener Song', quelle: raw.quelle, by: raw.by, bpm: raw.bpm, beats: raw.beats, pick: raw.pick, flat: raw.flat, notes, end: raw.pick + Math.ceil((last - raw.pick) / bar - .02) * bar };
  };
  const file = async (f) => {
    const buf = await f.arrayBuffer(), h = new Uint8Array(buf.slice(0, 4)), base = f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ');
    const raw = h[0] === 77 && h[1] === 84 ? midi(buf) : h[0] === 80 && h[1] === 75 ? await mxl(buf) : xml(new TextDecoder(h[0] === 255 ? 'utf-16le' : h[0] === 254 ? 'utf-16be' : 'utf-8').decode(buf));
    if (!raw.title || /^(track|untitled|unbenannt)/i.test(raw.title)) raw.title = base; return raw;
  };
  return { midi, xml, file, guess, finish };
})();
