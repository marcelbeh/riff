// Fortschritt: Übungszeit, Superkräfte, Sterne, Licks, Takte, Meilensteine und eigene Notizen auf einer Seite
import * as stats from './stats.js';
import { schoolCount } from './school.js';
import { starCount } from './hals.js';
import { LICKS } from './licks.js';
import { knownBars, milestones } from './bootcamp.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAME = { song: 'Song im Studio', schule: 'Gitarrenschule', hals: 'Hals-Trainer', ohr: 'Hör-Training', licks: 'Licks', werkzeug: 'Stimmen und Bending', keyboard: 'Keyboard in Pianova' };
const NOTE = 'riff.notiz';
// Die bisherige Coach-Notiz ist der Anfang, danach gehört das Feld dir
const FIRST = { text: 'Zur Aufnahme vom 14. Dezember:\n• Aufnahme übersteuert: Eingang leiser stellen.\n• Gitarre ca. 10 Cent zu tief: vorher stimmen.\n• Full-Bend auf der G-Saite, 11. Bund, kommt nur halb hoch.', at: 0 };
const note = () => { try { return JSON.parse(localStorage.getItem(NOTE)) || FIRST; } catch (e) { return FIRST; } };
const day = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });

export function renderFortschritt(main, passages, saved) {
  const wk = stats.week();
  const min = wk.reduce((n, d) => n + d.minutes, 0);
  const days = wk.filter((d) => d.minutes > 0).length;
  const by = stats.weekBy();
  const top = Math.max(1, ...by.map((x) => x.min));
  const sc = schoolCount();
  const bars = knownBars();
  let sits = {}; try { sits = JSON.parse(localStorage.getItem('riff.licks')) || {}; } catch (e) { /* leer */ }
  const goals = [['Superkräfte', sc.n, sc.all, '#/schule'], ['Sterne im Hals-Trainer', starCount(), 75, '#/schule?hals'], ['Licks, die sitzen', LICKS.filter((x) => sits[x.id]).length, LICKS.length, '#/pentatonik'], ['Takte im Song', bars.known, bars.all, '#/abschnitte']];
  const hist = stats.days(84);
  const maxM = Math.max(10, ...hist.map((d) => d.minutes));
  const shade = (m) => (!m ? 'var(--track)' : `color-mix(in srgb, var(--amber) ${Math.round(30 + 70 * Math.min(1, m / maxM))}%, var(--track))`);
  const n = note();
  const old = !saved ? 'Dein Fortschritt ist noch nicht gesichert.' : Date.now() - saved > 21 * 864e5 ? `Die letzte Sicherung ist vom ${day(saved)}.` : '';
  main.innerHTML = `<div class="wrap fo">
    <div class="page-head"><div><h1>Fortschritt</h1><div class="sub">Alles, was du geübt und geschafft hast</div></div></div>
    <section class="card"><div class="label">Diese Woche</div>
      <div class="fo-week"><div><b>${stats.formatMinutes(min)}</b><span>geübt</span></div><div><b>${days} von 7</b><span>Tagen</span></div></div>
      ${by.length ? `<div class="fo-by">${by.map((x) => `<div><span>${NAME[x.k] || esc(x.k)}</span><i><b style="width:${(x.min / top) * 100}%"></b></i><em>${stats.formatMinutes(x.min)}</em></div>`).join('')}</div>` : '<p class="muted">Ab jetzt zählt jede Minute: in der Schule, im Hals-Trainer, bei den Licks und im Studio.</p>'}</section>
    <div class="fo-goals">${goals.map(([t, a, b, h]) => `<a class="card" href="${h}"><b>${a}<small> von ${b}</small></b><span>${t}</span><i><em style="width:${(a / b) * 100}%"></em></i></a>`).join('')}</div>
    <div class="two-col">
      <div class="fo-col">
        <section class="card"><div class="label">Sicheres Tempo je Passage</div>
          ${passages.length ? passages.map((q) => `<a class="prow" href="${q.href}"><div style="min-width:0"><div class="nm">${esc(q.name)}</div><div class="sg">${esc(q.sub)}</div></div><div class="v">${q.safe ? `${q.safe} von ${q.target}` : 'offen'}</div><div class="bar"><i style="width:${q.pct * 100}%"></i></div></a>`).join('') : '<p class="muted">Noch keine Passagen. Im Practice Studio einen Loop wählen, als Passage speichern und jeden Durchgang bewerten. Nach fünf sauberen Durchgängen in Folge zählt das Tempo als sicher.</p>'}</section>
        <section class="card" id="ms"></section>
      </div>
      <div class="fo-col">
        ${sc.powers.length ? `<section class="card"><div class="label">Deine Superkräfte</div><ul class="fo-pow">${sc.powers.map((x) => { const [a, b] = x.split(': '); return `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`; }).join('')}</ul></section>` : ''}
        <section class="card"><label class="label" for="foNote">Deine Notizen</label><textarea id="foNote" rows="8" maxlength="4000" placeholder="Was ist dir beim Üben oder auf einer Aufnahme aufgefallen?">${esc(n.text)}</textarea><p class="muted" id="foSaved" role="status">${n.at ? `Zuletzt geändert am ${day(n.at)}` : 'Wird beim Tippen gespeichert'}</p></section>
        <section class="card"><div class="fo-hh"><span class="label">Letzte 12 Wochen</span><span class="muted">je heller, desto länger</span></div>
          <div class="heat" role="img" aria-label="Übungsminuten der letzten zwölf Wochen">${hist.map((d) => `<i style="background:${shade(d.minutes)}" title="${d.key}: ${d.minutes} Min"></i>`).join('')}</div></section>
        ${old ? `<a class="sc-re" href="#/einstellungen"><span>${old}</span><span>Sichern</span></a>` : ''}
      </div>
    </div></div>`;
  milestones(main.querySelector('#ms'));
  main.querySelector('#foNote').oninput = (e) => {
    const at = Date.now();
    let ok = true; try { localStorage.setItem(NOTE, JSON.stringify({ text: e.target.value, at })); } catch (x) { ok = false; }
    main.querySelector('#foSaved').textContent = ok ? 'Gespeichert' : 'Konnte nicht gespeichert werden';
  };
}
