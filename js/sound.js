// Der Ton: vier Busse an einem Pult. Musik kommt aus musik/, alles andere wird im Browser erzeugt.
// mood() sagt, was gerade laufen soll; ohne erlaubten Ton wird es gemerkt und nach dem ersten Tippen gestartet.
import { shot, ground, SCENES } from './noises.js';
let ac, noise, on = true, want = { m: null, k: [] }, song = null, turn = 0, next = Math.floor(Math.random() * 3), loading = null, scenes = {};
const bus = {}, baked = {}, WEEK = ['montag', 'auswaerts', 'abend'], LV = { m: 45, k: 50, e: 60, tip: false };
try { on = localStorage.getItem('hm-ton') !== 'aus'; const o = JSON.parse(localStorage.getItem('hm-klang')) || {}; for (const k of ['m', 'k', 'e']) if (Number.isFinite(o[k])) LV[k] = Math.max(0, Math.min(100, o[k])); LV.tip = o.tip === true; } catch { /* ohne Speicher gelten die Vorgaben */ }
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* egal */ } }, live = () => on && ac?.state === 'running';
const vol = k => (LV[k === 'h' ? 'e' : k] / 100) ** 2 * { m: want.k.length ? .7 : 1.5, k: 2.6, e: 2, h: 2.8 }[k]; // h: Halle im Spiel; Musik tritt hinter eine Kulisse zurück
const mix = () => { if (ac) for (const k of 'mkeh') bus[k].gain.setTargetAtTime(vol(k), ac.currentTime, k === 'm' ? .5 : .05); };
const get = (k, f) => (baked[k] ||= f().catch(e => { delete baked[k]; throw e; }));
function play(b, to, { v = 1, p = 0, rate = 1, loop = false, fade = 0 } = {}) { const s = ac.createBufferSource(), g = ac.createGain(), n = ac.createStereoPanner(), t = ac.currentTime; s.buffer = b; s.loop = loop; s.playbackRate.value = rate; n.pan.value = p; g.gain.setValueAtTime(fade ? 0 : v, t); if (fade) g.gain.linearRampToValueAtTime(v, t + fade); s.connect(g).connect(n).connect(bus[to]); s.start(); return { s, g }; }
function out(x, t) { x.s.onended = null; x.g.gain.cancelScheduledValues(ac.currentTime); x.g.gain.setTargetAtTime(0, ac.currentTime, t / 4); x.s.stop(ac.currentTime + t * 1.5); }

// ---------- Musik: Titelstück oder die Wochenstücke im Wechsel, dazwischen Stille ----------
function quiet() { turn++; loading = null; if (song?.x) out(song.x, 1.4); song = null; }
async function tune(k, wait) {
  const my = ++turn; loading = k; await new Promise(r => setTimeout(r, wait)); if (my !== turn) return;
  try {
    const name = k === 'titel' ? 'titel' : WEEK[next++ % 3], r = await fetch(`musik/${name}.mp3`); if (!r.ok) throw new Error(r.status); const b = await ac.decodeAudioData(await r.arrayBuffer()); if (my !== turn) return;
    song = { k, x: play(b, 'm') }; song.x.s.onended = () => { if (my !== turn) return; song = null; tune(k, k === 'titel' ? 8000 : 25000); };
  } catch { /* ohne Musik geht es weiter */ }
}
// ---------- Kulisse: ein Grundton, darüber zufällig verstreute Geräusche ----------
function hush(n) { const x = scenes[n]; delete scenes[n]; x.t.forEach(clearTimeout); if (x.b) out(x.b, 1.2); }
async function scene(n) {
  const me = scenes[n] = { t: [], b: null }, [g, l] = SCENES[n], gone = () => scenes[n] !== me;
  try {
    const b = await get(`g-${g}`, () => ground(g)); if (gone()) return; me.b = play(b, 'k', { loop: true, fade: 1 });
    let i = 0; for (const [name, [gap, v]] of Object.entries(l)) {
      const alt = await Promise.all([0, 1, 2].map(q => get(name + q, () => shot(name)))), at = i++; let j = 0; if (gone()) return;
      const go = w => { me.t[at] = setTimeout(() => { if (gone()) return; if (live()) play(alt[j++ % 3], 'k', { v: v * (.6 + Math.random() * .4), p: Math.random() * 1.5 - .75, rate: .93 + Math.random() * .14 }); go(gap * (.4 + Math.random() * 1.2)); }, w * 1000); }; go(gap * Math.random() * .7);
    }
  } catch { /* ohne Kulisse geht es weiter */ }
}
function apply() {
  if (!live()) return; mix();
  if ((song?.k || loading) !== want.m) { quiet(); if (want.m) tune(want.m, want.m === 'titel' ? 100 : 1500); }
  for (const n of Object.keys(scenes)) if (!want.k.includes(n)) hush(n); for (const n of want.k) if (!scenes[n]) scene(n);
}
const rest = () => { quiet(); Object.keys(scenes).forEach(hush); };

// ---------- Halle im Spiel ----------
// Publikum: laut bei Heimtoren, verhalten bei Gasttoren. Tonfolge: aufwärts für dein Tor, abwärts für ein Gegentor.
function crowd(freq, vol, dur, rise) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(freq * .7, t); f.frequency.linearRampToValueAtTime(freq, t + rise); f.Q.value = .7;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(bus.h); s.start(t, Math.random()); s.stop(t + dur);
}
function tone(freq, at, dur, vol, type = 'triangle') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(bus.h); o.start(t); o.stop(t + dur);
}
const safe = f => (...a) => { if (live()) f(...a); };
export const sound = {
  get on() { return on; }, get levels() { return { ...LV }; },
  level(k, v) { LV[k] = v; keep('hm-klang', JSON.stringify(LV)); mix(); },
  toggle() { on = !on; keep('hm-ton', on ? 'an' : 'aus'); if (on) this.wake(); else if (ac) { rest(); setTimeout(() => { if (!on) ac.suspend().catch(() => {}); }, 400); } },
  mood(m, k = []) { want = { m, k }; apply(); },
  fx: safe((k, v = 1) => { get(`e-${k}`, () => shot(k)).then(b => play(b, 'e', { v })).catch(() => {}); }),
  wake() { // nur nach einem Klick erlaubt
    if (!on || document.hidden) return;
    try {
      if (!ac) {
        ac = new AudioContext(); const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination); for (const k of 'mkeh') { bus[k] = ac.createGain(); bus[k].gain.value = vol(k); bus[k].connect(lim); }
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'running') return apply(); ac.resume().then(apply).catch(() => {});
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
for (const e of ['pointerup', 'keydown']) document.addEventListener(e, () => { if (on && ac?.state !== 'running') sound.wake(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) sound.wake(); }); // im Hintergrund ist Ruhe
