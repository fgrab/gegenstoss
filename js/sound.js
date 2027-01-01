// Der Ton: vier Busse an einem Pult. Musik kommt aus musik/, alles andere wird im Browser erzeugt.
// mood() sagt, was gerade laufen soll; ohne erlaubten Ton wird es gemerkt und nach dem ersten Tippen gestartet.
import { shot, ground, SCENES } from './noises.js';
import { call, loop, CALLS, LAYERS, MOODS } from './crowd.js';
import { mix as fanfare } from './fanfare.js';
let ac, on = true, want = { m: null, k: [], h: null }, song = null, turn = 0, next = Math.floor(Math.random() * 3), loading = null, scenes = {};
const bus = {}, baked = {}, WEEK = ['montag', 'auswaerts', 'abend'], LV = { m: 45, k: 50, e: 60, tip: false };
try { on = localStorage.getItem('hm-ton') !== 'aus'; const o = JSON.parse(localStorage.getItem('hm-klang')) || {}; for (const k of ['m', 'k', 'e']) if (Number.isFinite(o[k])) LV[k] = Math.max(0, Math.min(100, o[k])); LV.tip = o.tip === true; } catch { /* ohne Speicher gelten die Vorgaben */ }
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* egal */ } }, live = () => on && ac?.state === 'running';
const vol = k => (LV[k === 'h' ? 'e' : k] / 100) ** 2 * { m: want.k.length ? .7 : 1.5, k: 2.6, e: 2, h: 2.8 }[k]; // h: Halle im Spiel; Musik tritt hinter eine Kulisse zurück
const mix = () => { if (ac) for (const k of 'mkeh') bus[k].gain.setTargetAtTime(vol(k), ac.currentTime, k === 'm' ? .5 : .05); };
const get = (k, f) => (baked[k] ||= f().catch(e => { delete baked[k]; throw e; }));
function play(b, to, { v = 1, p = 0, rate = 1, loop = false, fade = 0, at = 0 } = {}) { const s = ac.createBufferSource(), g = ac.createGain(), n = ac.createStereoPanner(), t = ac.currentTime; s.buffer = b; s.loop = loop; s.playbackRate.value = rate; n.pan.value = p; g.gain.setValueAtTime(fade ? 0 : v, t); if (fade) g.gain.linearRampToValueAtTime(v, t + fade); s.connect(g).connect(n).connect(bus[to]); s.start(0, at); return { s, g }; }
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
  if (bed && bed.h !== want.h) lift(want.fade || 1); if (want.h && !bed) carpet(want.h);
}
const rest = () => { quiet(); Object.keys(scenes).forEach(hush); lift(.6); };

// ---------- Halle im Spiel ----------
// want.h beschreibt die Halle; der Klangteppich läuft durch, geändert wird nur die Lautstärke seiner Schichten
let acted = null, bed = null, state = 'ruhig', since = 0, still = false;
const full = h => (h.fill >= .97 ? 2 : h.fill >= .55 ? 1 : 0), size = h => Math.max(.5, Math.min(1.15, .62 + Math.log2(Math.max(200, h.gate) / 400) * .16 + h.show * .02)); // Fülle bestimmt die Stimmen, Zuschauerzahl und Technik die Lautstärke
const key = (n, h) => `h-${n}${full(h)}`, ready = (n, h) => get(key(n, h), () => call(n, full(h)));
async function carpet(h) {
  const me = bed = { h, x: {} }; try {
    for (const n of Object.keys(LAYERS)) { const b = await get(`t-${n}`, () => loop(n)); if (bed !== me) return; me.x[n] = b; if (n === 'murmel') { me.on = { murmel: play(b, 'h', { v: 0, loop: true }) }; me.t0 = ac.currentTime; blend(1); } } // das Gemurmel beginnt gleich, die übrigen Schichten steigen im Takt ein
    for (const n of Object.keys(LAYERS)) if (n !== 'murmel') me.on[n] = play(me.x[n], 'h', { v: 0, loop: true, at: (ac.currentTime - me.t0) % me.x[n].duration }); blend(1);
    for (const n of Object.keys(CALLS)) { await ready(n, h); if (bed !== me) return; } // Rufe auf Vorrat, einer nach dem anderen
  } catch { /* ohne Klangteppich geht es weiter */ }
}
function blend(t = 1.4) { if (!bed?.on || !ac) return; const M = MOODS[state], v = [.5, .8, 1][full(bed.h)] * size(bed.h) * (still ? .4 : 1) * .55; for (const [n, x] of Object.entries(bed.on)) x.g.gain.setTargetAtTime((M[n] || 0) * (n === 'block' ? bed.h.guests : 1) * v, ac.currentTime, t); }
function lift(t = 1) { const x = bed; bed = null; if (x?.on) for (const s of Object.values(x.on)) out(s, t); }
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
  mood(m, k = []) { want = { ...want, m, k, ...(m ? { h: null } : {}) }; apply(); },
  // Halle betreten: { fill, gate, show, guests } oder null zum Verlassen
  hall(h, fade = 1) { state = 'ruhig'; since = 0; still = false; want = { ...want, h, fade }; apply(); },
  // Neue Lage; nicht bei jedem Angriff, nur Siebenmeter und Pausen gelten sofort
  scene(n, now = false) { const t = performance.now(), quick = now || n === 'pause' || state.startsWith('sieben') || state === 'pause'; if (n === state || (!quick && t - since < 7000)) return; state = n; since = quick ? 0 : t; blend(quick ? .35 : 1.4); },
  still(v) { if (v === still) return; still = v; blend(.4); },
  crowd: safe((n, speed = 1) => { const h = want.h; if (!h) return; const b = baked[key(n, h)]; (b || ready(n, h)).then(b => { if (want.h !== h) return; const x = play(b, 'h', { v: size(h) * (n.startsWith('gast') && n !== 'gastfehl' ? Math.sqrt(h.guests) : 1) }), len = b.duration * { 1: 1, 2: .75, 4: .45 }[speed]; if (speed > 1) { x.g.gain.setTargetAtTime(0, ac.currentTime + len * .7, len * .1); x.s.stop(ac.currentTime + len * 1.3); } }).catch(() => {}); }),
  fx: safe((k, v = 1) => { get(`e-${k}`, () => shot(k)).then(b => play(b, 'e', { v })).catch(() => {}); }),
  wake() { // nur nach einem Klick erlaubt
    if (!on || document.hidden) return;
    try {
      if (!ac) {
        ac = new AudioContext(); const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination); for (const k of 'mkeh') { bus[k] = ac.createGain(); bus[k].gain.value = vol(k); bus[k].connect(lim); }
      }
      if (ac.state === 'running') return apply(); ac.resume().then(apply).catch(() => {});
    } catch { ac = null; }
  },
  // Einlauf und Jubel: vorab mischen, dann zur Szene abspielen. Wird der Klang zu spät fertig, steigt er an der richtigen Stelle ein
  premix(name, T) { const h = want.h; if (live() && h) get(`s-${name}${full(h)}`, () => fanfare(name, full(h), T)).catch(() => {}); },
  act(name, T) { this.acted(.1); const h = want.h, me = acted = { t: performance.now() }; if (!live() || !h) return; get(`s-${name}${full(h)}`, () => fanfare(name, full(h), T)).then(b => { const at = (performance.now() - me.t) / 1000; if (acted === me && live() && at < T.ende - .5) me.x = play(b, 'h', { v: size(h), at, fade: at > .1 ? .15 : 0 }); }).catch(() => {}); },
  acted(t = 1.2) { const x = acted?.x; acted = null; if (x) try { out(x, t); } catch { /* schon zu Ende */ } },
  whistle: safe(n => { for (let i = 0; i < n; i++) { tone(2350, i * .22, .16, .05, 'square'); tone(2420, i * .22, .16, .05, 'square'); } }),
  siren: safe(() => { tone(233, 0, 1.3, .12, 'sawtooth'); tone(311, 0, 1.3, .09, 'sawtooth'); }),
};
for (const e of ['pointerup', 'keydown']) document.addEventListener(e, () => { if (on && ac?.state !== 'running') sound.wake(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) sound.wake(); }); // im Hintergrund ist Ruhe
