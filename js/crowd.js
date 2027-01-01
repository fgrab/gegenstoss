// Hallenklänge aus dem Rechner: viele Einzelstimmen mit Vokalen, Klatschen, Trommel, Horn und Hallenecho.
// call() und loop() mischen einmal vor, abgespielt werden nur fertige Klänge. Keine Audiodateien.
export const SR = 32000;
const rnd = (a, b) => a + Math.random() * (b - a);
const VOWEL = { a: [[780, 1, 6], [1250, .65, 8], [2700, .28, 9]], e: [[520, 1, 6], [1900, .5, 9], [2600, .3, 10]], o: [[430, 1, 5], [780, .55, 7], [2500, .06, 9]], u: [[330, 1, 5], [700, .3, 7], [2300, .03, 9]] };
const hiss = (c, s) => { const b = c.createBuffer(1, c.sampleRate * s, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
const amp = (c, to, v = 1) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
const pan = (c, to, p) => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
const filt = (c, to, type, f, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };

// Halle: trocken und mit Nachhall
export function room(c, wet = .4, len = 1.5) {
  const ir = c.createBuffer(2, c.sampleRate * len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (Math.random() * 2 - 1 - y) * (.75 - .55 * t); d[i] = y * Math.pow(1 - t, 3.2); } }
  const v = c.createConvolver(); v.buffer = ir; v.connect(amp(c, c.destination, wet)); const m = amp(c, c.destination, .8); m.connect(v); return m;
}
// Chor: Jede Stimme setzt etwas anders ein, hat ihre eigene Tonhöhe und Länge
export function choir(c, to, { n = 40, vow = 'a', from = null, up = 1.25, down = .8, at = 0, hold = 1.2, late = .3, vol = 1, side = null, pitch = 1 }) {
  const groups = Math.min(8, n);
  for (let g = 0; g < groups; g++) {
    const out = pan(c, to, side ?? rnd(-.85, .85)), src = amp(c, c.destination, 1); src.disconnect(); const shift = rnd(.88, 1.16);
    VOWEL[vow].forEach(([f, v, q], i) => { const b = filt(c, amp(c, out, v * vol * 2.4 / Math.sqrt(n)), 'bandpass', f * shift, q * .7); if (from) { b.frequency.setValueAtTime(VOWEL[from][i][0] * shift, at + .1); b.frequency.linearRampToValueAtTime(f * shift, at + .45); } src.connect(b); });
    for (let i = g; i < n; i += groups) {
      const f0 = (Math.random() < .68 ? rnd(125, 215) : rnd(235, 370)) * pitch, t0 = at + Math.pow(Math.random(), 1.6) * late, len = hold * rnd(.55, 1.25), o = c.createOscillator(), a = amp(c, src, 0), w = new Float32Array(24); let j = 0;
      for (let k = 0; k < 24; k++) { const x = k / 23; j = j * .7 + rnd(-.03, .03); w[k] = f0 * (x < .22 ? 1 + (up - 1) * x / .22 : up + (down - up) * Math.pow((x - .22) / .78, 1.3)) * (1 + j); }
      o.type = 'sawtooth'; o.frequency.setValueCurveAtTime(w, t0, len); const p = rnd(.5, 1);
      a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(p, t0 + rnd(.04, .12)); a.gain.setValueAtTime(p, t0 + len * .45); a.gain.linearRampToValueAtTime(0, t0 + len); o.connect(a); o.start(t0); o.stop(t0 + len);
    }
    // Atem und Heiserkeit
    const s = c.createBufferSource(), e = amp(c, src, 0), len = hold + late; s.buffer = hiss(c, 1); s.loop = true; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(.5 * Math.sqrt(n / groups), at + .15); e.gain.setValueAtTime(.5 * Math.sqrt(n / groups), at + len * .4); e.gain.linearRampToValueAtTime(0, at + len); s.connect(e); s.start(at); s.stop(at + len);
  }
}
export function claps(c, to, { n = 14, at = 0, dur = 2, vol = 1, slow = false, side = null }) {
  const b = hiss(c, .5); for (let p = 0; p < n; p++) {
    const out = pan(c, to, side ?? rnd(-.9, .9)), f = filt(c, amp(c, out, vol * rnd(.5, 1) * 1.6 / Math.sqrt(n)), 'bandpass', rnd(900, 2300), 1.3), step = slow ? rnd(.36, .44) : rnd(.17, .27); let t = at + rnd(0, .35); const end = at + dur * rnd(.65, 1);
    while (t < end) { const s = c.createBufferSource(), e = amp(c, f, 0), fade = 1 - .75 * Math.pow((t - at) / dur, 2); s.buffer = b; e.gain.setValueAtTime(fade * 1.6, t); e.gain.exponentialRampToValueAtTime(.001, t + rnd(.035, .07)); s.connect(e); s.start(t, rnd(0, .4), .08); t += step * rnd(.9, 1.1); }
  }
}
export function drum(c, to, times, vol = 1) { const b = hiss(c, .3); for (const [t, v] of times) { const o = c.createOscillator(), e = amp(c, to, 0); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(62, t + .12); e.gain.setValueAtTime(vol * v, t); e.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(e); o.start(t); o.stop(t + .36); const s = c.createBufferSource(), h = amp(c, filt(c, to, 'lowpass', 1400), 0); s.buffer = b; h.gain.setValueAtTime(vol * v * .5, t); h.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(h); s.start(t); s.stop(t + .06); } }
export function horn(c, to, t, len, vol = 1) { const f = filt(c, amp(c, to, vol * .22), 'lowpass', 1500, .8); for (const h of [196, 247, 294]) for (const d of [-5, 6]) { const o = c.createOscillator(), e = amp(c, f, 0); o.type = 'sawtooth'; o.frequency.value = h; o.detune.value = d; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.5, t + .05); e.gain.setValueAtTime(.5, t + len - .12); e.gain.linearRampToValueAtTime(0, t + len); o.connect(e); o.start(t); o.stop(t + len); } }
export function whistles(c, to, n, at, span, vol) { for (let i = 0; i < n; i++) { const o = c.createOscillator(), t = at + rnd(0, span), l = rnd(.25, .5), e = amp(c, pan(c, to, rnd(-.8, .8)), 0), f = rnd(1900, 2700); o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f * 1.15, t + l * .4); o.frequency.linearRampToValueAtTime(f * .85, t + l); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + .05); e.gain.linearRampToValueAtTime(0, t + l); o.connect(e); o.start(t); o.stop(t + l); } }
function net(c, to, t = 0, vol = 1) { const s = c.createBufferSource(), f = filt(c, to, 'bandpass', 3200, .8), e = amp(c, f, 0); s.buffer = hiss(c, .4); f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(1500, t + .22); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * .6, t + .02); e.gain.exponentialRampToValueAtTime(.001, t + .26); s.connect(e); s.start(t); s.stop(t + .3); }
function post(c, to, t = 0, vol = 1) { for (const [f, v, l] of [[310, .8, .5], [845, .5, .38], [1630, .28, .22], [2710, .14, .12]]) { const o = c.createOscillator(), e = amp(c, to, 0); o.frequency.value = f; e.gain.setValueAtTime(vol * v * .6, t); e.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(e); o.start(t); o.stop(t + l); } }
function thud(c, to, t = 0, vol = 1) { const o = c.createOscillator(), e = amp(c, to, 0); o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(85, t + .07); e.gain.setValueAtTime(vol * .9, t); e.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(e); o.start(t); o.stop(t + .16); const s = c.createBufferSource(), h = amp(c, filt(c, to, 'lowpass', 2600), 0); s.buffer = hiss(c, .1); h.gain.setValueAtTime(vol * .5, t); h.gain.exponentialRampToValueAtTime(.001, t + .03); s.connect(h); s.start(t); s.stop(t + .04); }
function squeak(c, to, t = 0, vol = 1) { const o = c.createOscillator(), e = amp(c, filt(c, to, 'bandpass', 2600, 3), 0), f = rnd(1500, 2100), l = rnd(.07, .14); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rnd(1.15, 1.4), t + l); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * .5, t + .012); e.gain.linearRampToValueAtTime(0, t + l); o.connect(e); o.start(t); o.stop(t + l); }
const BEAT = [[0, 1], [.28, .8], [.56, 1], [.7, .7], [.84, .9]], beat = (t, r = 1) => Array.from({ length: r }, (_, i) => BEAT.map(([x, v]) => [t + i * 1.2 + x, v])).flat();

// k: 0 halb leer, 1 gut besucht, 2 ausverkauft
const N = [9, 34, 64], V = [.5, .8, 1];
export const CALLS = {
  heimtor: [3.6, (c, m, k) => { net(c, m, 0, .7); choir(c, m, { n: N[k], vow: 'a', from: 'e', up: 1.45, down: .95, at: .05, hold: 1.5 + k * .35, late: .3, vol: V[k] * 1.1, pitch: 1.2 }); claps(c, m, { n: [5, 12, 22][k], at: .5, dur: 2.3, vol: V[k] * .9 }); if (k) whistles(c, m, k * 2, .4, 1.2, .035); if (k === 2) { drum(c, m, beat(.9, 2), .55); horn(c, m, .15, 1.1, .8); } }],
  // Der Gästeblock sitzt rechts und ist klein, aber hörbar
  gasttor: [2.6, (c, m, k) => { net(c, m, 0, .7); choir(c, m, { n: 7, vow: 'a', from: 'e', up: 1.4, down: .95, at: .05, hold: 1, vol: .42, side: .75, pitch: 1.2 }); claps(c, m, { n: 4, at: .4, dur: 1.4, vol: .3, side: .75 }); choir(c, m, { n: Math.round(N[k] * .6), vow: 'u', up: 1.03, down: .74, at: .25, hold: 1.1, late: .35, vol: V[k] * .6 }); }],
  heimfehl: [2.4, (c, m, k) => { choir(c, m, { n: N[k], vow: 'o', up: 1.12, down: .62, at: .08, hold: 1.25, late: .2, vol: V[k] * 1.05, pitch: 1.05 }); }],
  gastfehl: [2.5, (c, m, k) => { choir(c, m, { n: Math.round(N[k] * .5), vow: 'e', up: 1.25, down: 1, at: .08, hold: .5, late: .15, vol: V[k] * .7, pitch: 1.1 }); claps(c, m, { n: [5, 14, 24][k], at: .35, dur: 1.9, vol: V[k] * .9 }); if (k) whistles(c, m, k * 2, .3, .8, .03); }],
  parade: [3, (c, m, k) => { thud(c, m, 0, .8); choir(c, m, { n: N[k], vow: 'e', up: 1.38, down: .9, at: .08, hold: 1.05, late: .22, vol: V[k], pitch: 1.18 }); claps(c, m, { n: [5, 14, 24][k], at: .4, dur: 2.2, vol: V[k] }); if (k === 2) drum(c, m, beat(.8, 1), .5); }],
  gastparade: [2.3, (c, m, k) => { thud(c, m, 0, .8); choir(c, m, { n: N[k], vow: 'o', up: 1.16, down: .68, at: .08, hold: .95, late: .18, vol: V[k] * .9, pitch: 1.08 }); choir(c, m, { n: 6, vow: 'a', up: 1.3, down: 1, at: .1, hold: .7, vol: .3, side: .75, pitch: 1.2 }); }],
  pfosten: [2.2, (c, m, k) => { post(c, m, 0, 1); choir(c, m, { n: N[k], vow: 'u', from: 'o', up: 1.3, down: .8, at: .1, hold: 1, late: .15, vol: V[k] * .95, pitch: 1.1 }); }],
};
// Auf gleiche Spitze gebracht, damit nichts übersteuert
const PEAK = { heimtor: .95, gasttor: .6, heimfehl: .75, gastfehl: .7, parade: .85, gastparade: .7, pfosten: .8 };
export async function call(name, k) {
  const [len, f] = CALLS[name], c = new OfflineAudioContext(2, SR * len, SR); f(c, room(c), k); const b = await c.startRendering(); let mx = 0; for (let i = 0; i < 2; i++) for (const v of b.getChannelData(i)) mx = Math.max(mx, Math.abs(v));
  const g = PEAK[name] * (.45 + .275 * k) / (mx || 1), fade = SR * .25; for (let i = 0; i < 2; i++) { const d = b.getChannelData(i); for (let j = 0; j < d.length; j++) d[j] *= g * Math.min(1, (d.length - j) / fade); } return b;
}
// ---------- Klangteppich: Schichten im gemeinsamen Takt, je 4 Schläge zu .6 s, zwei Takte lang ----------
const B = .6, LOOP = B * 8, RHYTHM = [0, 1, 2, 2.5, 3, 4, 5, 6, 6.5, 7];
function clappers(c, to, n, side) { // Faltklatschen: Pappe auf Pappe, hell und trocken
  const b = hiss(c, .5); for (let p = 0; p < n; p++) { const out = pan(c, to, side ?? rnd(-.9, .9)), v = amp(c, out, rnd(.5, 1) * 1.7 / Math.sqrt(n)), hi = filt(c, v, 'bandpass', rnd(1900, 3600), 1.6), lo = filt(c, amp(c, v, .7), 'bandpass', rnd(650, 1000), 2.2), lag = rnd(-.02, .05);
    for (const r of RHYTHM) { if (Math.random() < .1) continue; const t = Math.max(0, r * B + lag + rnd(-.012, .012)), s = c.createBufferSource(), e = amp(c, hi, 0); e.connect(lo); s.buffer = b; e.gain.setValueAtTime(2.2, t); e.gain.exponentialRampToValueAtTime(.001, t + rnd(.03, .055)); s.connect(e); s.start(t, rnd(0, .4), .07); } }
}
export const LAYERS = {
  murmel: (c, m) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) choir(c, m, { n: 9, vow: 'aoeu'[j], up: rnd(.93, 1.12), down: rnd(.85, 1), at: i * LOOP / 4 + j * .3, hold: 1.5, late: .9, vol: .3, pitch: .95 }); },
  klatsch: (c, m) => clappers(c, m, 26), block: (c, m) => { clappers(c, m, 6, .8); drum(c, pan(c, m, .8), [0, 2, 4, 6].map(x => [x * B, .6]), .7); choir(c, m, { n: 7, vow: 'e', up: 1.1, down: 1, at: 3 * B, hold: .5, late: .05, vol: .4, side: .8, pitch: 1.15 }); choir(c, m, { n: 7, vow: 'e', up: 1.1, down: 1, at: 7 * B, hold: .5, late: .05, vol: .4, side: .8, pitch: 1.15 }); },
  trommel: (c, m) => drum(c, m, RHYTHM.map(r => [r * B, r % 2 ? .75 : 1]), .8),
  stampf: (c, m) => { for (let i = 0; i < 16; i++) for (let p = 0; p < 9; p++) { const t = Math.max(0, i * B / 2 + rnd(-.03, .05)), o = c.createOscillator(), e = amp(c, pan(c, m, rnd(-.8, .8)), 0); o.frequency.setValueAtTime(rnd(85, 120), t); o.frequency.exponentialRampToValueAtTime(48, t + .1); e.gain.setValueAtTime(i % 2 ? .16 : .26, t); e.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(e); o.start(t); o.stop(t + .2); } choir(c, m, { n: 26, vow: 'u', up: 1.05, down: 1, at: 0, hold: 2.4, late: .8, vol: .5 }); choir(c, m, { n: 26, vow: 'u', up: 1.05, down: 1, at: LOOP / 2, hold: 2.4, late: .8, vol: .5 }); whistles(c, m, 5, .3, LOOP - 1, .03); },
};
const LEVEL = { murmel: .3, klatsch: .9, block: .7, trommel: .4, stampf: .42 };
// Nahtlose Schleife: Was über das Ende hinausklingt, wird vorn dazugemischt
export async function loop(name) {
  const tail = 1.6, c = new OfflineAudioContext(2, SR * (LOOP + tail), SR); LAYERS[name](c, room(c, .35)); const b = await c.startRendering(), n = Math.round(SR * LOOP), out = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: SR }); let mx = 0;
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k), o = out.getChannelData(k); for (let i = 0; i < n; i++) { o[i] = d[i] + (i + n < d.length ? d[i + n] : 0); mx = Math.max(mx, Math.abs(o[i])); } }
  for (let k = 0; k < 2; k++) { const o = out.getChannelData(k); for (let i = 0; i < n; i++) o[i] *= LEVEL[name] / mx; } return out;
}
// ---------- Lage: Was die Halle gerade macht, immer aus Sicht des Heimpublikums ----------
export const MOODS = {
  ruhig: { murmel: .8, klatsch: .1 }, lauf: { murmel: .6, klatsch: .8, trommel: .6 }, gast: { murmel: .45, block: 1 }, unter: { murmel: .7, stampf: .85 }, schluss: { murmel: 1, klatsch: .95, trommel: .85, stampf: .55, block: .5 },
  hinten: { murmel: .4, block: .7 }, vorn: { murmel: .8, klatsch: .5, trommel: .35 }, sieben: { murmel: .16 }, sieben2: { murmel: .3, stampf: .8 }, pause: { murmel: .6 },
};
