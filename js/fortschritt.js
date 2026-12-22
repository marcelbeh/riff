// Fortschritt: Übungszeit, Superkräfte, Sterne, Licks, Takte, Meilensteine und eigene Notizen auf einer Seite
import * as stats from './stats.js';
import { schoolCount } from './school.js';
import { starCount } from './hals.js';
import { LICKS } from './licks.js';
import { knownBars, milestones } from './bootcamp.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAME = { song: 'Song im Studio', schule: 'Kurse', hals: 'Hals-Trainer', ohr: 'Hör-Training', licks: 'Licks', werkzeug: 'Stimmen und Bending', keyboard: 'Keyboard' };
const NOTE = 'riff.notiz';
// Die bisherige Coach-Notiz ist der Anfang, danach gehört das Feld dir
const FIRST = { text: 'Zur Aufnahme vom 14. Dezember:\n• Aufnahme übersteuert: Eingang leiser stellen.\n• Gitarre ca. 10 Cent zu tief: vorher stimmen.\n• Full-Bend auf der G-Saite, 11. Bund, kommt nur halb hoch.', at: 0 };
const note = () => { try { return JSON.parse(localStorage.getItem(NOTE)) || FIRST; } catch (e) { return FIRST; } };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// Ring und Zeichen wie im Keyboard-Teil
const ring = (p, s = 104) => `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 100 100" role="img" aria-label="${p} Prozent"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B5CF6"/><stop offset=".5" stop-color="#C44BB0"/><stop offset="1" stop-color="#E8905A"/></linearGradient></defs><circle cx="50" cy="50" r="42" fill="none" stroke="#2C2534" stroke-width="10"/>${p ? `<circle cx="50" cy="50" r="42" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${p * 2.639} 263.9" transform="rotate(-90 50 50)"/>` : ''}<text x="50" y="57" text-anchor="middle" font-size="20" font-weight="700" fill="#F5F2ED">${p} %</text></svg>`;
const sv = (d, s = 30, fill) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = { uhr: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), feuer: sv('<path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2 3.500C12 8 12.500 5 12 2z"/>', 30, 1), bars: sv('<path d="M5 20v-7M10 20V9M15 20V4M20 20v-9"/>') };
const CHEV = sv('<path d="M9 6l6 6-6 6"/>', 22);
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
  const goals = [['Sterne im Hals-Trainer', starCount(), 75, '#/schule?hals'], ['Licks, die sitzen', LICKS.filter((x) => sits[x.id]).length, LICKS.length, '#/pentatonik']];
  const hist = stats.days(84);
  const year = stats.days(730);
  const total = year.reduce((x, d) => x + d.minutes, 0);
  let streak = 0; for (let i = year.length - (year[year.length - 1].minutes ? 1 : 2); i >= 0 && year[i].minutes; i--) streak++;
  const maxM = Math.max(10, ...hist.map((d) => d.minutes));
  const shade = (m) => (!m ? 'var(--track)' : `color-mix(in srgb, var(--amber) ${Math.round(30 + 70 * Math.min(1, m / maxM))}%, var(--track))`);
  const n = note();
  const old = !saved ? 'Dein Fortschritt ist noch nicht gesichert.' : Date.now() - saved > 21 * 864e5 ? `Die letzte Sicherung ist vom ${day(saved)}.` : '';
  main.innerHTML = `<div class="wrap fo">
    <div class="fo-hd"><h1>Dein Fortschritt</h1><p>Sieh, wie du dich entwickelst.</p></div>
    <div class="fo-g2"><a class="card fo-big" href="#/schule">${ring(pct(sc.n, sc.all), 112)}<span><b>Kurse</b><p>${sc.n} von ${sc.all} Lektionen</p></span>${CHEV}</a><a class="card fo-big" href="#/abschnitte">${ring(pct(bars.known, bars.all), 112)}<span><b>Song</b><p>${bars.known} von ${bars.all} Takten sicher</p></span>${CHEV}</a></div>
    <div class="fo-g3 fo-st"><div class="card"><span class="or">${IC.uhr}</span><div><b>${total}</b><p>${total === 1 ? 'Minute' : 'Minuten'} geübt</p></div></div><div class="card"><span class="or">${IC.feuer}</span><div><b>${streak === 1 ? '1 Tag' : streak + ' Tage'}</b><p>in Folge</p></div></div><div class="card"><span class="or">${IC.bars}</span><div><b>${sc.n}</b><p>${sc.n === 1 ? 'Lektion' : 'Lektionen'} geschafft</p></div></div></div>
    <section class="card erf" id="ms"></section>
    <section class="card"><div class="label">Diese Woche</div>
      <div class="fo-week"><div><b>${stats.formatMinutes(min)}</b><span>geübt</span></div><div><b>${days} von 7</b><span>Tagen</span></div></div>
      ${by.length ? `<div class="fo-by">${by.map((x) => `<div><span>${NAME[x.k] || esc(x.k)}</span><i><b style="width:${(x.min / top) * 100}%"></b></i><em>${stats.formatMinutes(x.min)}</em></div>`).join('')}</div>` : '<p class="muted">Ab jetzt zählt jede Minute: in der Schule, im Hals-Trainer, bei den Licks und im Studio.</p>'}</section>
    <div class="fo-goals">${goals.map(([t, a, b, h]) => `<a class="card" href="${h}"><b>${a}<small> von ${b}</small></b><span>${t}</span><i><em style="width:${(a / b) * 100}%"></em></i></a>`).join('')}</div>
    <div class="two-col">
      <div class="fo-col">
        <section class="card"><div class="label">Sicheres Tempo je Passage</div>
          ${passages.length ? passages.map((q) => `<a class="prow" href="${q.href}"><div style="min-width:0"><div class="nm">${esc(q.name)}</div><div class="sg">${esc(q.sub)}</div></div><div class="v">${q.safe ? `${q.safe} von ${q.target}` : 'offen'}</div><div class="bar"><i style="width:${q.pct * 100}%"></i></div></a>`).join('') : '<p class="muted">Noch keine Passagen. Im Practice Studio einen Loop wählen, als Passage speichern und jeden Durchgang bewerten. Nach fünf sauberen Durchgängen in Folge zählt das Tempo als sicher.</p>'}</section>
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
