// Taktraster: rechnet zwischen Takten und Sekunden um.
// Jeder Track kennt nur sein Tempo (bpm) und den Startpunkt von Takt 1 (offset, Sekunden).

export const barDuration = (bpm, beatsPerBar) => (beatsPerBar * 60) / bpm;

export function barToTime(bar, track, beatsPerBar) {
  return (track.offset || 0) + (bar - 1) * barDuration(track.bpm, beatsPerBar);
}

export function timeToBar(time, track, beatsPerBar) {
  return 1 + (time - (track.offset || 0)) / barDuration(track.bpm, beatsPerBar);
}

// Dieselbe musikalische Stelle in einem anderen Track (andere BPM-Version).
export function mapTime(time, fromTrack, toTrack, beatsPerBar) {
  return barToTime(timeToBar(time, fromTrack, beatsPerBar), toTrack, beatsPerBar);
}

export function totalBars(duration, track, beatsPerBar) {
  return Math.max(1, Math.floor(timeToBar(duration, track, beatsPerBar) - 1e-6));
}

export function wrapLoop(pos, loopStart, loopEnd) {
  if (loopEnd > loopStart && pos >= loopEnd) return loopStart + ((pos - loopStart) % (loopEnd - loopStart));
  return pos;
}

// Alle Schläge im Zeitfenster [start, end) der Audiodatei.
export function beatsInWindow(start, end, track, beatsPerBar) {
  const beat = 60 / track.bpm;
  const offset = track.offset || 0;
  const out = [];
  let k = Math.ceil((start - offset) / beat - 1e-9);
  if (k < 0) k = 0;
  for (let t = offset + k * beat; t < end; k++, t = offset + k * beat) {
    out.push({ time: t, downbeat: k % beatsPerBar === 0 });
  }
  return out;
}

export function position(time, track, beatsPerBar) {
  const b = timeToBar(time, track, beatsPerBar);
  if (b < 1) return { bar: 0, beat: 0 };
  const bar = Math.floor(b + 1e-9);
  const beat = Math.min(beatsPerBar, Math.floor((b - bar) * beatsPerBar + 1e-9) + 1);
  return { bar, beat };
}

// „Intro_70bpm.mp3“, „Song 65 BPM.wav“, „bpm-80.m4a“ → Zahl
export function bpmFromName(name) {
  const m = name.match(/(\d{2,3})\s*[-_ ]?\s*bpm/i) || name.match(/bpm\s*[-_ ]?\s*(\d{2,3})/i);
  if (!m) return null;
  const v = Number(m[1]);
  return v >= 30 && v <= 300 ? v : null;
}

export function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
