// Alle Klänge werden erzeugt, es gibt keine Audiodateien.
// Publikum: laut bei Heimtoren, verhalten bei Gasttoren. Tonfolge: aufwärts für dein Tor, abwärts für ein Gegentor.
let ac, noise, out, on = true;
try { on = localStorage.getItem('hm-ton') !== 'aus'; } catch { /* ohne Speicher bleibt der Ton an */ }
function crowd(freq, vol, dur, rise) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(freq * .7, t); f.frequency.linearRampToValueAtTime(freq, t + rise); f.Q.value = .7;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur);
}
function tone(freq, at, dur, vol, type = 'triangle') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
const safe = f => (...a) => { if (on && ac?.state === 'running') f(...a); };
export const sound = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('hm-ton', on ? 'an' : 'aus'); } catch { /* egal */ } if (on) this.wake(); },
  wake() { // nur nach einem Klick erlaubt
    try {
      if (!ac) {
        ac = new AudioContext(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ac.resume().catch(() => {});
    } catch { ac = null; }
  },
  goal: safe((home, mine, speed) => {
    const k = speed > 2 ? .5 : 1;
    if (home) crowd(1100, .3, 1.7 * k, .12); else crowd(420, .09, .8 * k, .15);
    (mine ? [523, 659, 784] : [294, 220]).forEach((f, i) => tone(f, i * .1 * k, (mine ? .2 : .28) * k + .05, mine ? .16 : .2));
  }),
  save: safe(mine => { tone(mine ? 440 : 196, 0, .09, .12); crowd(800, .07, .4, .05); }),
  whistle: safe(n => { for (let i = 0; i < n; i++) { tone(2350, i * .22, .16, .05, 'square'); tone(2420, i * .22, .16, .05, 'square'); } }),
  siren: safe(() => { tone(233, 0, 1.3, .12, 'sawtooth'); tone(311, 0, 1.3, .09, 'sawtooth'); }),
};
