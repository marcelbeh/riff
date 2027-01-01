// Sound: Startwerte für die ToneX-Software. Eigene Einstellungen bleiben je Gitarre und Preset gespeichert.
const KEY = 'riff.sound';
// Umschalter zwischen den beiden Werkzeug-Seiten
export const toolTabs = (cur) => `<nav class="seg tool-tabs" aria-label="Werkzeuge">${[['tools', 'Stimmen & Metronom'], ['sound', 'Sound']].map(([k, n]) => `<a href="#/${k}" ${k === cur ? 'aria-current="page"' : ''}>${n.replace('&', '&amp;')}</a>`).join('')}<a href="reference.html?von=gitarre">Reference</a></nav>`;
const AMP = ['Gain', 'Bass', 'Mid', 'Treble', 'Presence'];
const PRESETS = {
  clean: { name: 'Clean', amp: [3.5, 4, 6, 6, 5], vol: '7–8', tone: '7–8',
    use: 'Intro, Strophe und Rhythmus. Bleibt sauber und bricht bei hartem Anschlag leicht auf.',
    fx: [['Noise Gate', 'aus, damit Töne ausklingen'], ['Compressor', 'leicht, nur Spitzen glätten'], ['Reverb', 'Mix 20–25 %'], ['Delay', 'aus oder ganz leise']] },
  lead: { name: 'Lead', amp: [5.5, 4, 6.5, 6, 5], vol: '9–10', tone: '6–7',
    use: 'Lead-Phrasen und Soli. Singt bei Bendings, ohne hart zu zerren.',
    fx: [['Noise Gate', 'aus'], ['Delay', 'ca. 450 ms, 1–2 Wiederholungen, Mix 15 %'], ['Reverb', 'Mix ca. 25 %']] }
};
const GUITARS = {
  sky: { name: 'Silver Sky', pickup: 'Hals-Pickup', note: 'Die Werte stammen von der CE24. Nimm sie für die Silver Sky als Ausgangspunkt und passe sie nach Gehör an.' },
  ce: { name: 'CE24', pickup: 'Hals-Pickup, Tone-Poti gezogen (Split)', note: '' }
};

function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
  return { guitar: GUITARS[s.guitar] ? s.guitar : 'sky', preset: PRESETS[s.preset] ? s.preset : 'clean', own: s.own || {} };
}
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* privat */ } }
const fmt = (n) => String(n).replace('.', ',');

export function renderSound(main) {
  const s = load();
  function draw() {
    const p = PRESETS[s.preset];
    const g = GUITARS[s.guitar];
    const k = `${s.guitar}-${s.preset}`;
    const vals = s.own[k] || p.amp;
    const seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${Object.entries(list).map(([id, o]) => `<button data-${act}="${id}" aria-pressed="${id === cur}">${o.name}</button>`).join('')}</div>`;
    main.innerHTML = `<div class="wrap">
      <div class="page-head"><div><h1>Werkzeuge</h1><div class="sub">Sound für „Slow Dancing“: Startwerte für die ToneX-Software am Mac</div></div>${toolTabs('sound')}</div>
      <div class="sd-pick">${seg('g', GUITARS, s.guitar, 'Gitarre wählen')}${seg('p', PRESETS, s.preset, 'Preset wählen')}</div>
      <div class="sd-top">
        <section class="sd-amp">
          <div class="sd-h"><h2>Amp</h2><button class="btn" id="sdReset" ${s.own[k] ? '' : 'hidden'}>Startwerte zurückholen</button></div>
          <p>${p.use}</p>
          ${AMP.map((n, i) => `<div class="sd-row"><label for="sd${i}">${n}</label><input id="sd${i}" type="range" min="0" max="10" step="0.5" value="${vals[i]}" data-i="${i}"><output for="sd${i}">${fmt(vals[i])}</output></div>`).join('')}
        </section>
        <img class="sd-img" src="./assets/images/sound-amp.webp" srcset="./assets/images/sound-amp-720.webp 720w, ./assets/images/sound-amp.webp 1448w" sizes="(max-width:760px) 90vw, 360px" alt="" width="1448" height="1086" decoding="async">
      </div>
      <div class="sd-top">
        <section class="sd-fx"><h2>Effekte</h2><dl>${p.fx.map(([n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl></section>
        <section class="sd-git"><h2>An der Gitarre</h2><span>${g.pickup}</span>
          <div class="sd-pots"><span>Volume<b>${p.vol}</b></span><span>Tone<b>${p.tone}</b></span></div>
          <p>Klingt es über die Kopfhörer zu spitz, nimm zuerst Presence und Treble zurück.</p>${g.note ? `<p>${g.note}</p>` : ''}</section>
      </div></div>`;
    const pick = (act, field) => main.querySelectorAll(`[data-${act}]`).forEach((b) => {
      b.onclick = () => { s[field] = b.dataset[act]; save(s); draw(); main.querySelector(`[data-${act}="${s[field]}"]`).focus(); };
    });
    pick('g', 'guitar');
    pick('p', 'preset');
    main.querySelectorAll('.sd-row input').forEach((inp) => {
      inp.oninput = () => {
        const v = [...(s.own[k] || p.amp)];
        v[Number(inp.dataset.i)] = Number(inp.value);
        s.own[k] = v;
        save(s);
        inp.nextElementSibling.textContent = fmt(v[Number(inp.dataset.i)]);
        main.querySelector('#sdReset').hidden = false;
      };
    });
    main.querySelector('#sdReset').onclick = () => { delete s.own[k]; save(s); draw(); };
  }
  draw();
}
