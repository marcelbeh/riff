#!/usr/bin/env python3
"""Test Music Reference: Tonnamen, Griffe, Positionen und Lagen werden nachgerechnet.

  python3 tools/reference.py [Basis-URL]
"""
import sys

from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/riff/').rstrip('/') + '/'
PRUEF = r"""() => { const R = REF, out = [], T = (w, a) => R.toene(w, a).map((x) => x.n).join(' ');
  const soll = [[T('C', R.SKALEN.dur.t), 'C D E F G A B'], [T('A', R.SKALEN.blues.t), 'A C D E♭ E G'], [T('Eb', R.SKALEN.moll.t), 'E♭ F G♭ A♭ B♭ C♭ D♭'], [T('D', R.AKKORDE.neun.t), 'D F♯ A C E']];
  soll.forEach(([i, s]) => { if (i !== s) out.push(i + ' statt ' + s); });
  const g = (w, a) => R.griffe(w, a).map((x) => x.fr.map((f) => (f < 0 ? 'x' : f)).join(''));
  for (const [w, a, f] of [['C', 'dur', 'x32010'], ['A', 'moll', 'x02210'], ['E', 'dur', '022100'], ['D', 'dur', 'xx0232'], ['F', 'dur', '133211']]) if (!g(w, a).includes(f)) out.push(w + a + ': ' + g(w, a));
  for (const art in R.AKKORDE) for (const w of R.ROOTS[R.AKKORDE[art].moll ? 'moll' : 'dur']) {
    const t = R.toene(w, R.AKKORDE[art].t), pcs = t.map((x) => x.pc), gr = R.griffe(w, art);
    if (!gr.length) out.push(w + art + ': kein Griff');
    gr.forEach((x) => { const an = x.fr.map((f, s) => (f < 0 ? -1 : (R.SAITEN[s] + f) % 12)).filter((p) => p >= 0), pos = x.fr.filter((f) => f > 0);
      if (an[0] !== pcs[0] || an.some((p) => !pcs.includes(p)) || t.some((y) => !(t.length > 4 && y.h === 7) && !an.includes(y.pc))) out.push(w + art + ': Töne ' + x.fr);
      if (pos.length && Math.max(...pos) - Math.min(...pos) > 3) out.push(w + art + ': Spanne'); if (Math.max(...x.finger) > 4) out.push(w + art + ': Finger'); });
    for (const hand of ['l', 'r']) R.lagen(w, art, hand).forEach((l) => { if (l.map((x) => x.m % 12).sort().join() !== [...pcs].sort().join() || l.some((x, i) => i && x.m <= l[i - 1].m) || l[0].m < (hand === 'l' ? 48 : 60) || l[l.length - 1].m >= (hand === 'l' ? 48 : 60) + 36) out.push(w + art + hand + ': Lage ' + l.map((x) => x.m)); }); }
  for (const sk in R.SKALEN) for (const w of R.ROOTS[R.SKALEN[sk].moll ? 'moll' : 'dur']) { const pcs = R.toene(w, R.SKALEN[sk].t).map((x) => x.pc);
    R.positionen(w, sk).forEach((p, i) => { if (p.some((z) => z.f < 0 || !pcs.includes((R.SAITEN[z.s] + z.f) % 12))) out.push(w + sk + i + ': Ton'); }); }
  const box = R.positionen('A', 'mpent').find((p) => Math.min(...p.map((z) => z.f)) === 5);
  if (!box || box.map((z) => z.s + ':' + z.f).join() !== '0:5,0:8,1:5,1:7,2:5,2:7,3:5,3:7,4:5,4:8,5:5,5:8') out.push('erste Box a-Moll');
  return out; }"""

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1180, 'height': 820})
    err = []
    pg.on('pageerror', lambda e: err.append(str(e)))
    pg.goto(BASE + 'wer.html')
    pg.get_by_text('Profil 1', exact=True).click()
    pg.wait_for_timeout(1000)
    pg.goto(BASE + 'reference.html')
    pg.wait_for_selector('#ref svg')
    falsch = pg.evaluate(PRUEF)
    for tab in ('skalen', 'akkorde', 'brett'):
        pg.click(f'[data-k=tab][data-v={tab}]')
        pg.wait_for_selector('#ref svg')
    b.close()
for f in (falsch + err)[:30]:
    print('FEHL ' + f)
print('Alles in Ordnung.' if not falsch + err else f'{len(falsch + err)} Fehler')
sys.exit(1 if falsch + err else 0)
