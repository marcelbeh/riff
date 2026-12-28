// Pico: zentrale Zustands- und Ereignislogik. Ein Ereignis kommt rein, Pose und Text gehen raus.
// Die Texte stehen in pico-texte.js, die Darstellung im Kids-Bereich und im kleinen Coach unten.
(() => {
  const POSE = { hallo: 'pico-hallo.webp', lob: 'pico-lob.webp', begeistert: 'pico-begeistert.webp', denk: 'pico-denk.webp', jubel: 'pico-jubel.webp',
    weihnachten: 'pico-weihnachten.webp', karneval: 'pico-karneval.webp', martin: 'pico-martin.webp', ostern: 'pico-ostern.webp' }; // verkleidet, nur auf der Startseite zum passenden Special
  const bild = (p) => `<img src="bilder/${POSE[p] || POSE.hallo}" alt="" decoding="async">`;
  const T = () => P.PICO_TEXTE;
  // Abwechslung: nie zweimal hintereinander derselbe Satz
  const zuletzt = {};
  const wahl = (key) => { const l = T()[key] || ['']; if (l.length < 2) return l[0]; let i; do { i = Math.floor(Math.random() * l.length); } while (i === zuletzt[key]); zuletzt[key] = i; return l[i]; };
  const fuell = (t, c) => P.tierSatz((c.ton && c.tier === c.ton ? t.replace(/,? \{ton\} wie \{tier\}/, (x) => (x[0] === ',' ? '' : ' {ton}')) : t).replace(/\{(\w+)\}/g, (_, k) => (k === 'name' ? (c.name ? ' ' + c.name : '') : c[k] != null ? c[k] : '')));
  const ton = (m) => ({ ton: P.name(m), tier: (P.TIER(m) || [''])[0] || P.name(m), wo: T().lage[((m % 12) + 12) % 12] });

  // Verhalten am Ende einer Aufgabe → Pose
  const ART = { besser: 'begeistert', allein: 'jubel', dran: 'lob', leichter: 'denk' };
  // Ereignis → [Textgruppe, Pose]
  const EV = {
    greeting: (c) => (c.ohneKeyboard ? ['ohne_keyboard', 'denk'] : c.art === 'neu' ? ['begruessung_neu', 'hallo'] : c.art === 'pause' ? ['begruessung_pause', 'hallo'] : c.art === 'schatz' ? ['begruessung_schatz', 'jubel'] : c.art === 'special' ? ['begruessung_special', 'begeistert'] : c.art === 'viel' ? ['begruessung_viel', 'begeistert'] : ['begruessung_zurueck', 'hallo']),
    lesson_started: (c) => [c.flow ? 'lektion_takt' : c.neu ? 'lektion_neu' : 'lektion_start', 'hallo'],
    correct_note: () => ['richtig_erster', 'lob'],
    success_streak: () => ['serie', 'begeistert'],
    incorrect_note: () => ['falsch', 'denk'],
    repeated_trouble: () => ['schwierig', 'denk'],
    help_requested: (c) => [c.spiel ? 'hilfe_' + c.spiel : c.m != null ? 'hilfe_ton' : c.flow ? 'hilfe_takt' : 'hilfe_warten', 'denk'],
    lesson_completed: (c) => (c.echt && c.art ? [c.art, ART[c.art]] : !c.echt ? ['ende_tippen', 'hallo'] : c.sterne === 3 ? ['ende_3', 'jubel'] : c.station ? ['station_geschafft', 'jubel'] : c.sterne === 2 ? ['ende_2', 'begeistert'] : c.sterne === 1 ? ['ende_1', 'lob'] : ['ende_0', 'denk']),
    game_completed: (c) => (c.echt && c.art ? [c.art, ART[c.art]] : !c.echt ? ['spiel_tippen', 'hallo'] : c.sterne === 3 ? ['spiel_3', 'jubel'] : c.sterne ? ['spiel_gut', 'lob'] : ['spiel_0', 'denk']),
    world_selected: (c) => (c.nebel ? ['wolke_nebel', 'hallo'] : c.spaeter ? ['welt_spaeter', 'hallo'] : c.geschafft ? ['welt_geschafft', 'begeistert'] : c.aktiv ? ['welt_aktiv', 'hallo'] : c.offen ? ['welt_offen', 'lob'] : ['welt_zu', 'denk']),
    // Wolkenreich: Schritt beginnt, Schritt fertig, knifflige Stelle geübt, Abflug
    step_started: (c) => (c.stern ? (c.wieder ? ['schritt_frei', 'begeistert'] : c.morgen ? ['st_heute_frei', 'begeistert'] : c.spiel ? [c.schritt === 2 ? 'st_ueben_spiel' : 'st_zeigen_spiel', 'hallo'] : [c.schritt === 2 ? 'st_ueben' : 'st_zeigen', 'hallo']) : c.wieder ? ['schritt_frei', 'begeistert'] : c.morgen ? ['schritt_heute_frei', 'begeistert'] : c.spiel ? [c.lesen ? 'spiel_nur_lesen' : 'spiel_nur_hoeren', 'hallo'] : c.noten ? [c.schritt === 3 ? 'schritt_zeigen_noten' : 'schritt_ueben_noten', 'hallo'] : c.schritt === 3 && !c.takt ? ['schritt_ohne_licht', 'lob'] : [(c.schritt === 2 ? 'schritt_ueben' : 'schritt_zeigen') + (c.takt ? '_takt' : ''), c.schritt === 2 ? 'hallo' : 'lob']),
    step_done: (c) => (c.stern && !c.wieder && !c.spaet ? (c.gut ? (c.schritt >= 3 ? [c.lied ? 'st_planet_fertig' : 'schritt_ok3', 'jubel'] : c.schritt === 2 ? ['st_morgen', 'begeistert'] : ['st_ok1', 'lob']) : c.warten ? ['schritt_warten', 'hallo'] : c.spiel ? ['st_noch_spiel', 'denk'] : [c.takt ? 'schritt_noch_takt' : 'st_noch', 'denk']) : c.wieder ? ['schritt_wieder', 'begeistert'] : c.spaet ? ['zu_spaet', 'denk'] : c.gut ? (c.schritt >= 3 ? [c.lied ? 'insel_fertig' : 'schritt_ok3', 'jubel'] : c.schritt === 2 ? ['schritt_morgen', 'begeistert'] : [c.takt ? 'schritt_ok1_takt' : 'schritt_ok1', 'lob']) : c.warten ? ['schritt_warten', 'hallo'] : c.spiel ? [c.schwer ? 'spiel_schwer' : 'spiel_noch', 'denk'] : [(c.schwer ? 'schritt_schwer' : 'schritt_noch') + (c.takt ? '_takt' : ''), 'denk']),
    spot_done: () => ['stelle_fertig', 'lob'],
    rocket: () => ['st_rakete', 'jubel'],
    fly: () => ['flug', 'jubel'],
    balloon: () => ['ballon', 'hallo'],
    cloud_locked: (c) => [c.lied ? 'wolke_song_zu' : 'wolke_zu', 'denk'],
    late_note: () => ['spaeter', 'lob'],
    too_late: () => ['zu_spaet', 'denk'],
    task_locked: () => ['aufgabe_zu', 'denk'],
    world_unlocked: () => ['welt_neu', 'jubel'],
    tip: () => ['tipps', 'hallo']
  };
  const TIPP_POSE = ['hallo', 'hallo', 'begeistert', 'denk', 'hallo', 'begeistert', 'hallo', 'hallo', 'denk', 'denk', 'jubel', 'lob'];

  P.pico = {
    POSE, bild, fuell,
    // Pose und Text zu einem Ereignis, mit Kontext (Name, Lied, Ton, Sterne …)
    sag(ev, c = {}) { const [key, pose] = (EV[ev] || EV.tip)(c), hase = c.m != null && P.istB(c.m) && (key === 'schwierig' || key === 'hilfe_ton'); const ctx = Object.assign({}, c, c.m != null ? ton(c.m) : {}); return { ev, pose, text: fuell(wahl(hase ? 'hinweis_b' : key), ctx) }; },
    tipp(i) { const l = T().tipps, k = ((i % l.length) + l.length) % l.length; return { pose: TIPP_POSE[k] || 'hallo', text: l[k] }; },

    // Kleiner Coach im Lernbildschirm. Sitzt im Kopf neben der Statuszeile, die Sprechblase erscheint kurz
    // über der Werkzeugleiste und verdeckt nie die Tasten oder die fallenden Töne.
    coach(kopf) {
      const el = document.createElement('div'); el.className = 'pw';
      el.innerHTML = `<button class="pw-pico" type="button" aria-label="Pico um Hilfe fragen" aria-expanded="false">${bild('hallo')}<span class="pw-hilfe" aria-hidden="true">Hilfe</span></button><div class="pw-blase" role="status" aria-live="polite"><p></p><button class="pw-zu" type="button" aria-label="Schließen">×</button></div>`;
      const stat = kopf.querySelector('.stat'); kopf.insertBefore(el, stat ? stat.nextSibling : null); kopf.classList.add('mitpico');
      const btn = el.querySelector('.pw-pico'), blase = el.querySelector('.pw-blase'), txt = blase.querySelector('p');
      let zuletztZeit = 0, timer = 0, pose = 'hallo', hilfe = false, tot = false;
      const setze = (p) => { if (p === pose) return; pose = p; btn.innerHTML = bild(p); btn.classList.remove('neu'); void btn.offsetWidth; btn.classList.add('neu'); };
      const zu = () => { clearTimeout(timer); blase.classList.remove('an'); hilfe = false; btn.setAttribute('aria-expanded', 'false'); timer = setTimeout(() => setze('hallo'), 400); };
      const zeig = (r, ms) => { if (tot) return; clearTimeout(timer); setze(r.pose); txt.textContent = r.text; blase.classList.add('an'); const ab = () => { if (P.hilfeLaut && P.hilfeLaut()) timer = setTimeout(ab, 400); else zu(); }; if (ms) timer = setTimeout(ab, ms); }; // Spricht Pico noch, bleibt der Text stehen
      const still = () => { if (P.hilfeAus) P.hilfeAus(); };
      blase.querySelector('.pw-zu').onclick = () => { still(); zu(); };
      return {
        el, btn,
        // laut: Hilfe bei wiederholten Fehlern, warte: erst nach dem, was gerade vorgespielt wird (stimme.js)
        // Ruhig bleiben: höchstens alle 4 Sekunden eine Reaktion, außer bei force; offene Hilfe nicht überschreiben
        react(ev, c = {}, o = {}) {
          const t = Date.now(); if (tot) return;
          if (hilfe) { if (ev === 'correct_note' || ev === 'success_streak') zu(); return; }
          if (!o.force && t - zuletztZeit < 4000) return; zuletztZeit = t;
          const r = P.pico.sag(ev, c); if ((ev === 'repeated_trouble' || o.laut) && P.hilf) P.hilf(r.text, o.warte); zeig(r, o.ms || (ev === 'lesson_started' ? 4200 : 2800));
          if (ev === 'success_streak' || ev === 'correct_note') { btn.classList.remove('hops'); void btn.offsetWidth; btn.classList.add('hops'); }
        },
        show(r, ms) { zuletztZeit = Date.now(); zeig(r, ms); },
        help(c = {}, warte) { if (hilfe) { still(); zu(); return; } hilfe = true; btn.setAttribute('aria-expanded', 'true'); const r = P.pico.sag('help_requested', c); if (P.hilf) P.hilf(r.text, warte); zeig(r, 0); },
        ruhe() { zu(); zuletztZeit = Date.now() + 1e9; },
        wach() { zuletztZeit = 0; },
        stop() { tot = true; clearTimeout(timer); }
      };
    }
  };
})();
