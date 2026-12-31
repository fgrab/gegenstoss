// Kulissen und Knopftöne: viele kleine Geräusche, einmal vorgemischt. Eine Kulisse ist ein leiser Grundton, über den zufällig einzelne Geräusche streuen.
const SR = 32000, rnd = (a, b) => a + Math.random() * (b - a), gain = (c, to, v = 0) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (c, to, type, f, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
const white = (c, s) => { const b = c.createBuffer(1, SR * s, SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
const dec = (c, to, t, v, len) => { const g = gain(c, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.exponentialRampToValueAtTime(.0008, t + len); return g; };
const osc = (c, to, type, f, t, len, f2) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(to); o.start(t); o.stop(t + len); return o; };
const puff = (c, to, t, v, len, type, f, q) => { const s = c.createBufferSource(); s.buffer = white(c, Math.max(.05, len)); s.connect(dec(c, filt(c, to, type, f, q), t, v, len)); s.start(t); };
const bump = (c, m, t, v = 1) => { osc(c, dec(c, m, t, .55 * v, .16), 'sine', 170, t, .16, 85); osc(c, dec(c, m, t, .13 * v, .09), 'triangle', 410, t, .09, 300); puff(c, m, t, .25 * v, .025, 'lowpass', 1800); };
const metal = (c, m, t, v, fs, len) => fs.forEach((f, i) => osc(c, dec(c, m, t, v / (i + 1.4), len * (1 - i * .12)), 'sine', f, t, len));
const bell = (c, m, t, f, v = .2, len = .6) => { osc(c, dec(c, m, t, v, len), 'sine', f, t, len); osc(c, dec(c, m, t, v * .35, len * .5), 'sine', f * 2.76, t, len * .5); };
const S = { // Name: [Länge, Hall, Funktion]
  prellen: [3, .5, (c, m) => { let t = .02; const d = rnd(.36, .46); for (let i = 0; i < 5; i++) { bump(c, m, t, rnd(.7, 1)); t += d * rnd(.95, 1.05); } }],
  ausrollen: [3, .5, (c, m) => { let t = .02, d = .5, v = 1; while (d > .05) { bump(c, m, t, v); t += d; d *= .74; v *= .8; } }],
  quietsch: [1, .5, (c, m) => { const n = Math.random() < .5 ? 2 : 1; for (let i = 0; i < n; i++) { const t = .02 + i * .16, f = rnd(1700, 2500), l = rnd(.07, .13), g = dec(c, filt(c, m, 'bandpass', f, 3), t, .16, l); osc(c, g, 'sawtooth', f * .8, t, l, f * 1.25); puff(c, m, t, .05, l, 'bandpass', f * 1.5, 2); } }],
  wurf: [1.6, .6, (c, m) => { puff(c, m, .02, .1, .16, 'bandpass', 900, 1); osc(c, dec(c, m, .3, .7, .2), 'sine', 130, .3, .2, 60); puff(c, m, .3, .5, .09, 'lowpass', 900); }],
  netz: [1.4, .5, (c, m) => { puff(c, m, .02, .1, .16, 'bandpass', 900, 1); puff(c, m, .28, .3, .3, 'bandpass', 3400, .8); }],
  pfeife: [1.6, .6, (c, m) => { for (const [t, l] of [[.02, .14], [.24, .4]]) { const g = gain(c, m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .02); g.gain.setValueAtTime(.09, t + l - .04); g.gain.linearRampToValueAtTime(0, t + l); const o = osc(c, g, 'square', 2300, t, l), v = gain(c, o.frequency, 130); osc(c, v, 'sine', 38, t, l); } }],
  hantel: [1.6, .3, (c, m) => { for (const t of [.02, rnd(.09, .14)]) { metal(c, m, t, .16, [640, 1130, 1790, 2570].map(f => f * rnd(.96, 1.04)), .5); osc(c, dec(c, m, t, .35, .12), 'sine', 120, t, .12, 70); } }],
  stange: [1.4, .3, (c, m) => metal(c, m, .02, .13, [980, 1620, 2710, 3900].map(f => f * rnd(.95, 1.05)), .8)],
  laufband: [4, .2, (c, m) => { for (let i = 0; i < 10; i++) { const t = .05 + i * .36; puff(c, m, t, .22, .09, 'lowpass', 500); osc(c, dec(c, m, t, .2, .09), 'sine', 95, t, .09, 60); } }],
  hammer: [2, .35, (c, m) => { const n = 3 + Math.floor(rnd(0, 3)); for (let i = 0; i < n; i++) { const t = .02 + i * rnd(.29, .33); puff(c, m, t, .4, .03, 'bandpass', 2300, 1); metal(c, m, t, .12, [1250, 2280, 3300], .13); osc(c, dec(c, m, t, .3, .07), 'triangle', 330, t, .07, 210); } }],
  saege: [2.2, .3, (c, m) => { for (let i = 0; i < 4; i++) { const t = .05 + i * .42, s = c.createBufferSource(), g = gain(c, filt(c, m, 'bandpass', i % 2 ? 2600 : 2000, 1.6)); s.buffer = white(c, .4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .12); g.gain.linearRampToValueAtTime(0, t + .34); s.connect(g); s.start(t); } }],
  kasse: [1.5, .15, (c, m) => { puff(c, m, .01, .25, .03, 'bandpass', 2600, 1.5); puff(c, m, .09, .22, .03, 'bandpass', 1900, 1.5); bell(c, m, .17, 2093, .16, .8); bell(c, m, .18, 2637, .1, .7); puff(c, m, .22, .16, .12, 'lowpass', 700); }],
  buegel: [.9, .2, (c, m) => { for (let i = 0; i < 3; i++) metal(c, m, .02 + i * .07, .05, [2900 * rnd(.9, 1.1), 4300 * rnd(.9, 1.1)], .12); puff(c, m, .02, .06, .25, 'bandpass', 3800, .7); }],
  tuer: [1.8, .3, (c, m) => { bell(c, m, .02, 1568, .1, .9); bell(c, m, .22, 1245, .1, 1.1); }],
  // Knöpfe und Ereignisse
  tippen: [.12, 0, (c, m) => { puff(c, m, .003, .16, .014, 'bandpass', 1900, 1.2); osc(c, dec(c, m, .003, .07, .03), 'sine', 520, .003, .03, 330); }],
  reiter: [.2, 0, (c, m) => { puff(c, m, .003, .12, .05, 'bandpass', 2600, .8); osc(c, dec(c, m, .02, .09, .05), 'sine', 380, .02, .05, 520); }],
  magnet: [.25, .05, (c, m) => { puff(c, m, .003, .3, .012, 'bandpass', 2900, 1.4); metal(c, m, .004, .12, [1480, 2650], .06); osc(c, dec(c, m, .004, .25, .05), 'sine', 260, .004, .05, 160); }],
  zettel: [.5, .05, (c, m) => { for (let i = 0; i < 5; i++) puff(c, m, .01 + i * rnd(.03, .05), rnd(.05, .13), .05, 'highpass', 2600, .7); puff(c, m, .3, .25, .012, 'bandpass', 2300, 1.4); }],
  stift: [1.3, .05, (c, m) => { let t = .02; for (const l of [.1, .07, .16, .09, .08, .2, .28]) { const s = c.createBufferSource(), f = filt(c, m, 'bandpass', rnd(3000, 4600), 1.4), g = gain(c, f); s.buffer = white(c, l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rnd(.13, .22), t + l * .4); g.gain.linearRampToValueAtTime(0, t + l); f.frequency.linearRampToValueAtTime(rnd(2600, 5200), t + l); s.connect(g); s.start(t); t += l + rnd(.01, .04); } }],
  stempel: [.6, .12, (c, m) => { puff(c, m, .01, .05, .05, 'bandpass', 1500, 1); osc(c, dec(c, m, .1, .75, .14), 'sine', 150, .1, .14, 62); puff(c, m, .1, .45, .05, 'lowpass', 1300); }],
  einnahme: [1, .15, (c, m) => { for (let i = 0; i < 5; i++) bell(c, m, .01 + i * .06, [2349, 2794, 2637, 3136, 3520][i], .08, .3); }],
  geht: [.4, .05, (c, m) => { for (const t of [.005, .11]) osc(c, dec(c, m, t, .16, .09), 'triangle', 175, t, .09, 150); }],
  tag: [2.4, .45, (c, m) => { osc(c, dec(c, m, .01, .4, .12), 'sine', 110, .01, .12, 60); puff(c, m, .01, .25, .03, 'bandpass', 1700, 1.2); const g = gain(c, filt(c, m, 'lowpass', 900)); g.gain.setValueAtTime(0, .05); g.gain.linearRampToValueAtTime(.035, .5); g.gain.linearRampToValueAtTime(0, 1.5); osc(c, g, 'sawtooth', 100, .05, 1.5); bell(c, m, .32, 784, .1, 1); bell(c, m, .5, 1175, .09, 1.3); }],
  nachricht: [1, .2, (c, m) => { bell(c, m, .01, 988, .12, .4); bell(c, m, .13, 1319, .11, .7); }],
};
const BASE = {
  halle: (c, m, L) => { hum(c, m, L, 220, .05); hum(c, m, L, 900, .012); osc(c, gain(c, m, .008), 'sine', 100, 0, L); },
  raum: (c, m, L) => { hum(c, m, L, 180, .05); osc(c, gain(c, m, .012), 'sine', 50, 0, L); osc(c, gain(c, m, .005), 'triangle', 150, 0, L); },
  laden: (c, m, L) => { hum(c, m, L, 400, .03); for (let i = 0; i < 14; i++) voice(c, m, L); },
};
function hum(c, m, L, f, v) { const s = c.createBufferSource(); s.buffer = white(c, 4); s.loop = true; s.connect(gain(c, filt(c, m, 'lowpass', f), v * 4)); s.start(); }
function voice(c, m, L) { // unverständliches Gemurmel: Silben mit wechselnden Vokalen
  const p = c.createStereoPanner(); p.pan.value = rnd(-.8, .8); p.connect(m); const f1 = filt(c, gain(c, p, .11), 'bandpass', 500, 4), f2 = filt(c, gain(c, p, .06), 'bandpass', 1300, 6), o = c.createOscillator(), g = gain(c, f1), base = Math.random() < .5 ? rnd(95, 140) : rnd(170, 230); g.connect(f2); o.type = 'sawtooth'; o.connect(g); let t = rnd(0, 2);
  while (t < L) { const n = Math.floor(rnd(4, 12)); for (let i = 0; i < n && t < L; i++) { const l = rnd(.1, .24), v = rnd(.3, .8); o.frequency.setTargetAtTime(base * rnd(.88, 1.2) * (1 - i / n * .12), t, .04); f1.frequency.setTargetAtTime(rnd(320, 750), t, .03); f2.frequency.setTargetAtTime(rnd(900, 2100), t, .03); g.gain.setTargetAtTime(v, t, .02); g.gain.setTargetAtTime(v * .1, t + l * .7, .025); t += l; } g.gain.setTargetAtTime(0, t, .03); t += rnd(.4, 3); }
  o.start(); o.stop(L);
}
const ir = (c, len) => { const b = c.createBuffer(2, SR * len, SR); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (Math.random() * 2 - 1 - y) * (.7 - .5 * t); d[i] = y * (1 - t) ** 3; } } return b; };
async function render(len, wet, f) { const c = new OfflineAudioContext(2, Math.ceil(len * SR), SR), m = gain(c, c.destination, .9); if (wet) { const v = c.createConvolver(); v.buffer = ir(c, 1.4); v.connect(gain(c, c.destination, wet)); m.connect(v); } f(c, m, len); return c.startRendering(); }
export const shot = k => render(S[k][0], S[k][1], S[k][2]);
export async function ground(k) { // nahtlose Schleife: das Ende wird in den Anfang geblendet
  const L = 12, X = 1, b = await render(L + X, .2, BASE[k]), out = new AudioBuffer({ numberOfChannels: 2, length: L * SR, sampleRate: SR }); for (let k_ = 0; k_ < 2; k_++) { const a = b.getChannelData(k_), d = out.getChannelData(k_); for (let i = 0; i < d.length; i++) { const q = Math.min(1, i / (X * SR)); d[i] = q < 1 ? a[i] * Math.sqrt(q) + a[L * SR + i] * Math.sqrt(1 - q) : a[i]; } } return out;
}
// Kulisse: Grundton, dazu Geräusch: [mittlerer Abstand in Sekunden, Lautstärke]
export const SCENES = {
  training: ['halle', { prellen: [2.6, .8], ausrollen: [11, .6], quietsch: [2.8, 1.5], wurf: [5, .75], netz: [7, 1.2], pfeife: [24, .45] }],
  kraft: ['raum', { hantel: [4.5, .6], stange: [8, .5], laufband: [5, .8] }],
  bau: ['raum', { hammer: [3.6, .7], saege: [8, 1.3], stange: [13, .35] }],
  laden: ['laden', { kasse: [8, .8], buegel: [4, 1.6], tuer: [15, .5] }],
};
export const SHOTS = Object.keys(S);
