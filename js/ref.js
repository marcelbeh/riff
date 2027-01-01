// Music Reference: Oberfläche. Speichert nichts und berührt keine Lernstände.
(() => {
  if (window.WER && WER.halt) return;
  if (window.WER && WER.kids) { location.replace('pianova/'); return; }
  const R = window.REF, app = document.getElementById('ref');
  const frage = new URLSearchParams(location.search), von = frage.get('von') === 'keyboard' ? 'keyboard' : 'gitarre';
  document.getElementById('zurueck').href = von === 'keyboard' ? 'pianova/#werkzeuge' : './#/werkzeuge';
  const TABS = [['akkorde', 'Akkorde'], ['skalen', 'Skalen'], ...(von === 'gitarre' ? [['brett', 'Griffbrett']] : [])];
  const s = { tab: (TABS.find(([k]) => k === frage.get('tab')) || TABS[0])[0], root: von === 'keyboard' ? 'C' : 'A', ansicht: 'noten', skala: von === 'keyboard' ? 'dur' : 'mpent', akkord: 'dur', inst: von, pos: -1, hand: 'l' };
  const chips = (key, liste, titel) => `<div class="chips" role="group" aria-label="${titel}">${liste.map(([k, t]) => `<button type="button" data-k="${key}" data-v="${k}" aria-pressed="${String(s[key]) === String(k)}">${t}</button>`).join('')}</div>`;
  const grundtoene = () => { const moll = s.tab === 'skalen' ? R.SKALEN[s.skala].moll : s.tab === 'akkorde' ? R.AKKORDE[s.akkord].moll : 0, l = R.ROOTS[moll ? 'moll' : 'dur']; s.root = l.find((w) => R.pcVon(w) === R.pcVon(s.root)); return chips('root', l.map((w) => [w, R.name(w)]), 'Grundton'); };
  const text = (x, y, t, c = 'var(--schrift)', g = 12) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${g}" font-weight="700" fill="${c}">${t}</text>`;

  // Griffbrett: hohe E-Saite oben, Bund 0 bis max
  function brett(punkte, max = 15) {
    const B = 52, Z = 34, x = (f) => (f === 0 ? 22 : 40 + (f - .5) * B), y = (st) => 20 + (5 - st) * Z, w = 44 + max * B;
    let o = '';
    for (let f = 0; f <= max; f++) o += `<line x1="${40 + f * B}" x2="${40 + f * B}" y1="${y(5)}" y2="${y(0)}" stroke="var(--ton-3)" stroke-width="${f ? 1.5 : 5}"/>`;
    for (let st = 0; st < 6; st++) o += `<line x1="40" x2="${w - 4}" y1="${y(st)}" y2="${y(st)}" stroke="var(--schrift-4)" stroke-width="${2.6 - st * .35}"/>`;
    [3, 5, 7, 9, 12, 15, 17].filter((f) => f <= max).forEach((f) => { o += text(x(f), y(0) + 32, f, 'var(--schrift-3)'); });
    punkte.forEach((p) => { if (p.f > max) return; o += `<circle cx="${x(p.f)}" cy="${y(p.s)}" r="13" fill="${p.grund ? 'var(--kupfer)' : 'var(--flaeche-3)'}" stroke="${p.grund ? 'var(--kupfer)' : 'var(--schrift-4)'}"/>` + text(x(p.f), y(p.s) + 4, p.t, p.grund ? '#0B0B0F' : 'var(--schrift)'); });
    return `<div class="scroll"><svg viewBox="0 0 ${w} 226" style="min-width:${w}px" role="img" aria-label="Griffbrett mit markierten Tönen">${o}</svg></div>`;
  }
  // Klaviatur ab einem C
  function tasten(an, okt = 2, ab = 60) {
    let w = '', b = '', x = 0;
    for (let m = ab; m < ab + okt * 12; m++) {
      const schwarz = [1, 3, 6, 8, 10].includes(m % 12), p = an.get(m), fill = p ? (p.grund ? 'var(--kupfer)' : 'var(--violett, #8B5CF6)') : schwarz ? '#151519' : '#F5F2ED';
      const r = schwarz ? `<rect x="${x - 9}" width="18" height="70" rx="3" fill="${fill}" stroke="#0B0B0F"/>` : `<rect x="${x}" width="28" height="112" rx="4" fill="${fill}" stroke="#0B0B0F"/>`;
      const cx = schwarz ? x : x + 14, t = p ? text(cx, schwarz ? 62 : 103, p.t, '#0B0B0F', schwarz ? 10 : 12) + (p.f ? text(cx, schwarz ? 46 : 86, p.f, '#0B0B0F', 11) : '') : '';
      if (schwarz) b += r + t; else { w += r + t; x += 28; }
    }
    return `<svg class="kl" viewBox="-1 -1 ${x + 2} 114" role="img" aria-label="Klaviatur mit markierten Tasten">${w}${b}</svg>`;
  }
  // Griffdiagramm, senkrecht, tiefe E-Saite links
  function diagramm(g, t) {
    const geg = g.fr.filter((f) => f > 0), ab = Math.max(0, ...geg) <= 4 ? 1 : Math.min(...geg), X = (st) => 26 + st * 22, Y = (f) => 36 + (f - ab + .5) * 30;
    let o = ab === 1 ? '<rect x="25" y="33" width="112" height="5" fill="var(--schrift)"/>' : text(11, Y(ab) + 4, ab, 'var(--schrift-3)');
    for (let i = 0; i <= 4; i++) o += `<line x1="26" x2="136" y1="${36 + i * 30}" y2="${36 + i * 30}" stroke="var(--ton-3)"/>`;
    for (let st = 0; st < 6; st++) o += `<line x1="${X(st)}" x2="${X(st)}" y1="36" y2="156" stroke="var(--schrift-4)"/>`;
    if (g.barre) o += `<rect x="${X(g.barre.von) - 9}" y="${Y(g.barre.f) - 9}" width="${X(g.barre.bis) - X(g.barre.von) + 18}" height="18" rx="9" fill="var(--kupfer)"/>`;
    g.fr.forEach((f, st) => {
      if (f < 0) { o += text(X(st), 26, '×', 'var(--schrift-3)', 15); return; }
      const ton = t.find((x) => x.pc === (R.SAITEN[st] + f) % 12);
      if (f === 0) o += `<circle cx="${X(st)}" cy="21" r="6" fill="none" stroke="var(--schrift)" stroke-width="1.5"/>`;
      else o += `<circle cx="${X(st)}" cy="${Y(f)}" r="9" fill="var(--kupfer)"/>` + text(X(st), Y(f) + 4, g.finger[st], '#0B0B0F', 11);
      o += text(X(st), 174, ton.n, 'var(--schrift-2)', 11);
    });
    return `<svg viewBox="0 0 150 180" role="img" aria-label="Griffdiagramm">${o}</svg>`;
  }

  const ansicht = {
    brett() {
      const p = R.pcVon(s.root), namen = [...R.toene(s.root, R.SKALEN.dur.t), ...R.toene(s.root, R.SKALEN.moll.t)];
      const flat = s.root.includes('b') || s.root === 'F', NOTE = flat ? 'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ') : 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' '), IV = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
      const pkt = []; R.SAITEN.forEach((leer, st) => { for (let f = 0; f <= 15; f++) { const pc = (leer + f) % 12, grund = pc === p; if (s.ansicht === 'okt' && !grund) continue; pkt.push({ s: st, f, grund, t: s.ansicht === 'iv' ? IV[(pc - p + 12) % 12] : (namen.find((x) => x.pc === pc) || { n: NOTE[pc] }).n }); } });
      return grundtoene() + chips('ansicht', [['noten', 'Alle Noten'], ['iv', 'Intervalle'], ['okt', 'Nur Grundton (Oktaven)']], 'Ansicht') + brett(pkt) + '<p class="hint">Standardstimmung E A D G B E. Kupfer ist der Grundton.</p>';
    },
    skalen() {
      const kopf = chips('skala', Object.entries(R.SKALEN).map(([k, v]) => [k, v.n]), 'Skala') + grundtoene(), t = R.toene(s.root, R.SKALEN[s.skala].t);
      const formel = `<h2>${R.name(s.root)} ${R.SKALEN[s.skala].n}</h2><p class="formel">${t.map((x) => `<span><b>${x.n}</b><small>${x.iv}</small></span>`).join('')}</p>`;
      const inst = chips('inst', [['gitarre', 'Gitarre'], ['keyboard', 'Keyboard']], 'Instrument');
      if (s.inst === 'keyboard') { const p = R.pcVon(s.root), an = new Map([...t, t[0]].map((x, i) => [60 + p + (i === t.length ? 12 : x.h), { t: x.n, grund: x.pc === p }])); return kopf + inst + formel + tasten(an); }
      const pos = R.positionen(s.root, s.skala); if (s.pos >= pos.length) s.pos = -1;
      const zellen = s.pos < 0 ? R.SAITEN.flatMap((leer, st) => [...Array(16).keys()].map((f) => ({ s: st, f }))) : pos[s.pos];
      const pkt = zellen.map((z) => { const x = t.find((y) => y.pc === (R.SAITEN[z.s] + z.f) % 12); return x && { ...z, t: x.n, grund: x.h === 0 }; }).filter(Boolean);
      return kopf + inst + formel + chips('pos', [[-1, 'Ganzes Brett'], ...pos.map((_, i) => [i, 'Position ' + (i + 1)])], 'Position') + brett(pkt, Math.max(15, ...pkt.map((x) => x.f)));
    },
    akkorde() {
      const a = R.AKKORDE[s.akkord], kopf = chips('akkord', Object.entries(R.AKKORDE).map(([k, v]) => [k, v.n]), 'Akkordart') + grundtoene(), t = R.toene(s.root, a.t);
      const titel = `<h2>${R.name(s.root)}${a.z}</h2><p class="formel">${t.map((x) => `<span><b>${x.n}</b><small>${x.iv}</small></span>`).join('')}</p>`;
      const inst = chips('inst', [['gitarre', 'Gitarre'], ['keyboard', 'Keyboard']], 'Instrument');
      if (s.inst === 'gitarre') return kopf + inst + titel + `<div class="raster">${R.griffe(s.root, s.akkord).map((g, i) => `<figure>${diagramm(g, t)}<figcaption>Griff ${i + 1}</figcaption></figure>`).join('')}</div><p class="hint">Zahlen sind Fingervorschläge: 1 Zeigefinger bis 4 kleiner Finger.${t.length > 4 ? ' Bei 9er-Akkorden darf die Quinte fehlen.' : ''}</p>`;
      const ab = s.hand === 'l' ? 48 : 60;
      return kopf + inst + chips('hand', [['l', 'Linke Hand'], ['r', 'Rechte Hand']], 'Hand') + titel + `<div class="raster breit">${R.lagen(s.root, s.akkord, s.hand).map((l, i) => `<figure>${tasten(new Map(l.map((x) => [x.m, { t: x.n, f: x.f, grund: x.h === 0 }])), 3, ab)}<figcaption>${i ? i + '. Umkehrung' : 'Grundstellung'}</figcaption></figure>`).join('')}</div><p class="hint">Obere Zahl ist der Fingervorschlag: 1 Daumen bis 5 kleiner Finger. Die Griffe zum Begleiten am EZ-310 stehen im <a href="pianova/#akkorde">Akkordblatt</a>.</p>`;
    }
  };
  function zeig() {
    const alt = app.querySelector('.scroll'), links = alt ? alt.scrollLeft : 0;
    app.innerHTML = chips('tab', TABS, 'Bereich') + ansicht[s.tab]();
    document.getElementById('titel').textContent = TABS.find(([k]) => k === s.tab)[1];
    const neu = app.querySelector('.scroll'); if (neu) neu.scrollLeft = links;
  }
  app.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; s[k] = k === 'pos' ? +b.dataset.v : b.dataset.v; if (k === 'tab' || k === 'skala' || k === 'root') s.pos = -1; zeig(); };
  zeig();
})();
