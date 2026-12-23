// Messwerte mit Verlauf: Bending-Genauigkeit je Tag und Prüfungsversuche je Einheit. Nur Zahlen, keine Aufnahmen.
// riff.mess = { bend: { 'JJJJ-MM-TT': [Summe |Abweichung| in Cent, Anzahl, Treffer ±15 Cent] }, ex: { id: { ok, fail } } }
const KEY = 'riff.mess';
const tag = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const alle = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return { bend: (v && v.bend) || {}, ex: (v && v.ex) || {} }; } catch (e) { return { bend: {}, ex: {} }; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* privat */ } };

export function bending(dev) {
  if (!Number.isFinite(dev)) return; const v = alle(), d = tag(), a = v.bend[d] || [0, 0, 0];
  v.bend[d] = [a[0] + Math.min(300, Math.abs(dev)), a[1] + 1, a[2] + (Math.abs(dev) <= 15 ? 1 : 0)]; save(v);
}
export function pruefung(id, ok) { const v = alle(), e = v.ex[id] || { ok: 0, fail: 0 }; e[ok ? 'ok' : 'fail']++; v.ex[id] = e; save(v); }
export const schwaeche = (id) => { const e = alle().ex[id]; return e ? e.fail : 0; };

// Bending je Woche, die letzten n Wochen bis heute: { von, n, cent, treffer }
export function bendWochen(n = 8) {
  const b = alle().bend, out = [], heute = new Date(); heute.setHours(12, 0, 0, 0);
  for (let w = n - 1; w >= 0; w--) {
    let s = 0, k = 0, t = 0; const von = new Date(heute); von.setDate(von.getDate() - 7 * w - 6);
    for (let i = 0; i < 7; i++) { const d = new Date(von); d.setDate(von.getDate() + i); const a = b[tag(d)]; if (a) { s += a[0]; k += a[1]; t += a[2]; } }
    out.push({ von, n: k, cent: k ? Math.round(s / k) : null, treffer: k ? Math.round((t / k) * 100) : null });
  }
  return out;
}
export function ersterVersuch() { const ex = Object.values(alle().ex); return { n: ex.filter((e) => e.ok && !e.fail).length, alle: ex.filter((e) => e.ok).length }; }
