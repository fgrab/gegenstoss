// Musik aus dem Rechner: kleine Instrumente und vier eigene Stücke. Quelle der Dateien in musik/, das Spiel selbst lädt dieses Modul nicht.
// piece(name) mischt im Browser, danach: ffmpeg -af "equalizer=f=70:t=q:w=0.8:g=-3,treble=g=6:f=2600,volume=-1dB,alimiter=limit=0.89:level=0" -b:a 112k
export const SR = 32000;
const hz = n => 440 * 2 ** ((n - 69) / 12);
let nb; const noise = c => { if (!nb) { nb = new Float32Array(SR * 2); for (let i = 0; i < nb.length; i++) nb[i] = Math.random() * 2 - 1; } const b = c.createBuffer(1, nb.length, SR); b.copyToChannel(nb, 0); return b; };
const gain = (c, to, v) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
const filt = (c, to, type, f, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
const pan = (c, to, p) => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };

function band(c) {
  const lim = gain(c, c.destination, 1);
  const ir = c.createBuffer(2, SR * 1.8, SR); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (Math.random() * 2 - 1 - y) * (.6 - .4 * t); d[i] = y * (1 - t) ** 3; } }
  const hall = c.createConvolver(); hall.buffer = ir; hall.connect(lim); const bus = (wet, p = 0) => { const g = gain(c, pan(c, lim, p), 1); g.connect(gain(c, hall, wet)); return g; };
  const B = { piano: bus(.22, -.15), bass: bus(.03), pad: bus(.5), brass: bus(.25, .05), lead: bus(.35, .12), pluck: bus(.2, .3), kit: bus(.09), vibe: bus(.4, .25) }, N = noise(c);
  const osc = (type, f, t, len, to, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(t + len); return o; };
  const env = (to, t, a, v, hold, r) => { const g = gain(c, to, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(v * .7, t + a, hold * .6 + .01); g.gain.setTargetAtTime(0, t + Math.max(a, hold), r / 3); return g; };
  const hit = (t, len, v, type, f, q, to = B.kit) => { const s = c.createBufferSource(), e = gain(c, filt(c, to, type, f, q), 0); s.buffer = N; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(e); s.start(t, Math.random()); s.stop(t + len); };
  return {
    // Elektrisches Klavier: weicher Ton mit kurzem Glockenanteil
    piano(t, n, len, v = 1) { const e = gain(c, B.piano, 0), T = Math.max(.5, len + .5); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * .13, t + .006); e.gain.setTargetAtTime(v * .05, t + .01, .5); e.gain.setTargetAtTime(0, t + len, .11); const o = osc('sine', hz(n), t, T, e), m = gain(c, o.frequency, 0); m.gain.setValueAtTime(hz(n) * 1.5 * v, t); m.gain.exponentialRampToValueAtTime(hz(n) * .08, t + .5); osc('sine', hz(n) * 2.003, t, T, m); osc('sine', hz(n + 24), t, .12, gain(c, e, .12)); },
    vibe(t, n, len, v = 1) { const e = gain(c, B.vibe, 0); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * .13, t + .004); e.gain.setTargetAtTime(0, t + .01, .35 + len * .25); osc('sine', hz(n), t, len + 1.4, e); osc('sine', hz(n) * 3.98, t, .25, gain(c, e, .3)); },
    bass(t, n, len, v = 1) { const f = filt(c, env(B.bass, t, .01, v * .2, len * .9, .1), 'lowpass', 520, .8); f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(380, t + .16); osc('triangle', hz(n), t, len + .3, f); osc('sawtooth', hz(n), t, len + .3, gain(c, f, .3)); },
    pad(t, ns, len, v = 1, bright = 900) { const f = filt(c, env(B.pad, t, .5, v * .035, len, 1), 'lowpass', bright, .5); for (const n of ns) for (const d of [-8, 7]) osc('sawtooth', hz(n), t, len + 1.5, f, d); },
    brass(t, n, len, v = 1) { const f = filt(c, env(B.brass, t, .03, v * .14, len * .92, .14), 'lowpass', 900, 1.1); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1500 + 1900 * v, t + .07); f.frequency.setTargetAtTime(1500, t + .1, .25); for (const [d, k] of [[-7, 1], [6, 1], [0, .5]]) osc('sawtooth', hz(n - (k < 1 ? 12 : 0)), t, len + .4, gain(c, f, k), d); },
    lead(t, n, len, v = 1, type = 'triangle') { const e = env(B.lead, t, .03, v * .16, len * .95, .16), o = osc(type, hz(n), t, len + .4, type === 'square' ? filt(c, gain(c, e, .5), 'lowpass', 1900) : e), l = gain(c, o.detune, 0); l.gain.setValueAtTime(0, t + .12); l.gain.linearRampToValueAtTime(14, t + .35); osc('sine', 5.3, t, len + .4, l); },
    pluck(t, n, len, v = 1) { const f = filt(c, B.pluck, 'lowpass', 2400, 1.5), e = gain(c, f, 0); f.frequency.setValueAtTime(2800, t); f.frequency.exponentialRampToValueAtTime(500, t + .2); e.gain.setValueAtTime(v * .1, t); e.gain.exponentialRampToValueAtTime(.001, t + .28); osc('sawtooth', hz(n), t, .3, e); osc('square', hz(n), t, .3, gain(c, e, .4), 5); },
    kick(t, v = 1) { const e = gain(c, B.kit, 0), o = osc('sine', 50, t, .32, e); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + .09); e.gain.setValueAtTime(v * .32, t); e.gain.exponentialRampToValueAtTime(.001, t + .3); },
    snare(t, v = 1) { hit(t, .17, v * .32, 'bandpass', 2100, .6); const e = gain(c, B.kit, 0); e.gain.setValueAtTime(v * .14, t); e.gain.exponentialRampToValueAtTime(.001, t + .1); osc('triangle', 190, t, .12, e); },
    rim(t, v = 1) { hit(t, .04, v * .3, 'bandpass', 1700, 4); }, hat(t, v = 1, len = .045) { hit(t, len, v * .2, 'highpass', 7200, .7); }, crash(t, v = 1) { hit(t, 1.6, v * .13, 'highpass', 4200, .5); }, shake(t, v = 1) { hit(t, .07, v * .14, 'bandpass', 5600, 1); },
  };
}

// ---------- Stücke: Noten als [Schritt, Länge, Ton], 16 Schritte je Takt ----------
const AM = [57, 60, 64], F = [57, 60, 65], CC = [55, 60, 64], G = [55, 59, 62], E = [56, 59, 64], EM = [55, 59, 64];
const HOOK = [[[0, 3, 69], [3, 3, 72], [6, 2, 76], [8, 6, 76], [14, 2, 74]], [[0, 3, 72], [3, 3, 74], [6, 2, 72], [8, 8, 69]], [[0, 3, 67], [3, 3, 72], [6, 2, 76], [8, 6, 79], [14, 2, 76]], [[0, 6, 74], [6, 2, 71], [8, 8, 74]], [[0, 3, 69], [3, 3, 72], [6, 2, 76], [8, 6, 76], [14, 2, 74]], [[0, 3, 72], [3, 3, 74], [6, 2, 76], [8, 8, 77]], [[0, 3, 79], [3, 3, 77], [6, 2, 74], [8, 4, 71], [12, 4, 74]]];
const PIECES = {
  titel: { bpm: 126, bars: 29, play(b, at) {
    const A = [[AM, 45], [F, 41], [CC, 48], [G, 43], [AM, 45], [F, 41], [G, 43]], B = [[F, 41], [G, 43], [EM, 40], [AM, 45], [F, 41], [G, 43], [CC, 48], [E, 40]], bridge = [[[0, 4, 81], [4, 4, 79], [8, 4, 77], [12, 4, 76]], [[0, 8, 74], [8, 4, 79], [12, 4, 77]], [[0, 4, 76], [4, 4, 74], [8, 8, 71]], [[0, 12, 72], [12, 4, 74]], [[0, 4, 77], [4, 4, 76], [8, 4, 72], [12, 4, 69]], [[0, 6, 74], [6, 2, 76], [8, 8, 79]], [[0, 14, 76]], [[0, 6, 76], [6, 2, 74], [8, 4, 71], [12, 4, 68]]];
    const drive = (i, r, o = {}) => { for (let s = 0; s < 16; s += 2) b.bass(at(i, s), r + (s === 6 || s === 14 ? 12 : 0), at.len(1.5), s % 8 ? .7 : 1); for (let s = 0; s < 16; s += 4) b.kick(at(i, s), s % 8 ? .8 : 1); if (!o.thin) for (const s of [4, 12]) b.snare(at(i, s)); for (let s = 0; s < 16; s += 2) b.hat(at(i, s), s % 4 ? 1 : .6, s % 4 === 2 ? .09 : .04); };
    const stab = (i, ch, l) => { for (const [s, n] of l) for (const x of ch) b.brass(at(i, s), x, at.len(n), .42); };
    [[AM, 45], [F, 41], [G, 43], [G, 43]].forEach(([ch, r], i) => { drive(i, r, { thin: i < 2 }); b.pad(at(i, 0), ch, at.len(16), 1, 500 + i * 500); if (i > 1) stab(i, ch, [[0, 2], [3, 2], [6, 2]]); }); for (let s = 0; s < 8; s++) b.snare(at(3, 8 + s), .35 + s * .08);
    const partA = (o, last) => { b.crash(at(o, 0)); A.forEach(([ch, r], i) => { drive(o + i, r); b.pad(at(o + i, 0), ch, at.len(16), .9, 1200); stab(o + i, ch, [[0, 2], [6, 2], [11, 2]]); for (const [s, n, x] of HOOK[i]) { b.brass(at(o + i, s), x, at.len(n), 1); if (last) b.lead(at(o + i, s), x + 12, at.len(n), .5, 'square'); } }); const [ch, r, m] = last ? [AM, 45, [[0, 14, 81]]] : [E, 40, [[0, 8, 76], [8, 8, 80]]]; drive(o + 7, r); b.pad(at(o + 7, 0), ch, at.len(16), .9, 1200); for (const [s, n, x] of m) b.brass(at(o + 7, s), x, at.len(n), 1); for (let s = 0; s < 4; s++) b.snare(at(o + 7, 12 + s), .5 + s * .12); };
    partA(4); b.crash(at(12, 0), .7); B.forEach(([ch, r], i) => { const o = 12 + i; drive(o, r, { thin: i < 4 }); b.pad(at(o, 0), ch, at.len(16), 1.2, 1000); [0, 1, 2, 1, 0, 2, 1, 2].forEach((k, s) => b.pluck(at(o, s * 2), ch[k] + 12, 0, .8)); for (const [s, n, x] of bridge[i]) b.lead(at(o, s), x, at.len(n), 1.1, 'square'); }); for (let s = 0; s < 8; s++) b.snare(at(19, 8 + s), .3 + s * .09);
    partA(20, 1); b.crash(at(28, 0)); b.kick(at(28, 0)); b.bass(at(28, 0), 33, at.len(8)); for (const x of [57, 64, 69, 72, 76]) b.brass(at(28, 0), x, at.len(7), .6);
  } },
  montag: { bpm: 86, bars: 20, swing: .3, play(b, at) {
    const A = [[[54, 57, 61, 64], 38], [[57, 61, 62, 66], 35], [[59, 62, 66, 69], 43], [[55, 59, 62, 66], 45]], B = [[[59, 62, 66, 69], 43], [[57, 61, 64, 66], 42], [[55, 59, 62, 66], 40], [[55, 61, 64, 66], 45]];
    const M = [[[4, 2, 78], [6, 2, 81], [8, 6, 76]], [[2, 2, 74], [4, 6, 73], [12, 3, 71]], [[4, 2, 74], [6, 2, 78], [8, 6, 71]], [[0, 5, 69], [8, 2, 71], [10, 5, 74]]], M2 = [[[0, 6, 78], [8, 6, 74]], [[0, 6, 76], [8, 6, 73]], [[0, 6, 74], [8, 3, 71], [11, 4, 74]], [[0, 10, 73]]], M3 = [[[4, 2, 81], [6, 2, 78], [8, 6, 76]], [[2, 2, 78], [4, 6, 74]], [[4, 2, 71], [6, 2, 74], [8, 6, 78]], [[0, 5, 76], [8, 6, 74]]];
    const parts = [[A, null, 0], [A, M, 1], [B, M2, 1], [A, M3, 1], [A, null, .5]];
    parts.forEach(([ch, mel, dr], p) => ch.forEach(([v, r], i) => { const o = p * 4 + i;
      for (const [s, n, k] of [[0, 6, .9], [7, 2, .55], [10, 5, .7]]) v.forEach((x, j) => b.piano(at(o, s) + j * .008, x, at.len(n), k)); if (p) { b.bass(at(o, 0), r, at.len(5), .8); b.bass(at(o, 7), r + 12, at.len(1.5), .45); b.bass(at(o, 10), r + 7 > 50 ? r - 5 : r + 7, at.len(4), .6); }
      if (dr) { b.kick(at(o, 0), .5); b.kick(at(o, 10), .35); b.rim(at(o, 4), .6); b.rim(at(o, 12), .7); for (let s = 0; s < 16; s++) if (s % 2 === 0 || s % 4 === 3) b.shake(at(o, s), s % 4 === 2 ? 1 : .55); } if (p === 2) b.pad(at(o, 0), v, at.len(16), .7, 700); if (mel) for (const [s, n, x] of mel[i]) b.vibe(at(o, s), x, at.len(n), .9); }));
  } },
  auswaerts: { bpm: 104, bars: 24, play(b, at) {
    const g = [55, 59, 62], c = [55, 60, 64], e = [55, 59, 64], d = [54, 57, 62], a = [57, 60, 64], A = [[g, 43], [c, 48], [e, 40], [d, 38]], A2 = [[g, 43], [c, 48], [d, 38], [g, 43]], B = [[a, 45], [d, 38], [g, 43], [e, 40], [a, 45], [d, 38], [g, 43], [g, 43]];
    const M = [[[0, 4, 74], [4, 2, 71], [6, 2, 74], [8, 6, 79]], [[0, 4, 76], [4, 2, 74], [6, 2, 72], [8, 6, 76]], [[0, 4, 71], [4, 2, 74], [6, 2, 76], [8, 6, 79]], [[0, 4, 78], [4, 4, 76], [8, 7, 74]]], M2 = [[[0, 2, 74], [2, 2, 76], [4, 4, 79], [8, 6, 83]], [[0, 4, 81], [4, 4, 79], [8, 6, 76]], [[0, 4, 78], [4, 4, 81], [8, 6, 78]], [[0, 12, 79]]];
    const bar = (o, [ch, r], mel, full) => { [0, 2, 1, 2, 0, 2, 1, 2].forEach((k, s) => b.pluck(at(o, s * 2), ch[k] + (s === 4 ? 12 : 0), 0, s % 4 ? .75 : 1)); for (const s of [6, 14]) for (const x of ch) b.piano(at(o, s), x + 12, at.len(1.5), .28);
      if (full) { for (const [s, n, x] of [[0, 3, 0], [4, 2, 7], [8, 3, 12], [12, 2, 7]]) b.bass(at(o, s), r + x, at.len(n), .75); b.kick(at(o, 0), .6); b.kick(at(o, 8), .5); b.rim(at(o, 4), .7); b.rim(at(o, 12), .8); } for (let s = 0; s < 16; s++) b.shake(at(o, s), s % 4 === 2 ? 1.1 : .45); if (mel) for (const [s, n, x] of mel) b.lead(at(o, s), x, at.len(n), .85); };
    A.forEach((x, i) => bar(i, x, null, i > 1)); [...A, ...A2].forEach((x, i) => bar(4 + i, x, [...M, ...M2][i], 1)); B.forEach((x, i) => { bar(12 + i, x, null, i > 3); b.pad(at(12 + i, 0), x[0], at.len(16), .9, 900); if (i % 2 === 0) b.vibe(at(12 + i, 0), x[0][2] + 12, at.len(6), .7), b.vibe(at(12 + i, 8), x[0][1] + 12, at.len(6), .6); }); A2.forEach((x, i) => bar(20 + i, x, M2[i], i < 3));
  } },
  abend: { bpm: 66, bars: 12, play(b, at) {
    const C = [[[57, 60, 64], 41], [[55, 60, 64], 45], [[57, 60, 64, 65], 38], [[57, 59, 62], 43], [[57, 60, 64], 41], [[55, 59, 64], 40], [[57, 60, 65], 38], [[55, 59, 64], 48]], M = [[[4, 4, 72], [8, 7, 76]], [[4, 4, 74], [8, 7, 72]], [[4, 4, 69], [8, 3, 72], [11, 4, 76]], [[0, 12, 74]], [[4, 4, 77], [8, 7, 76]], [[4, 4, 74], [8, 7, 71]], [[4, 4, 72], [8, 3, 69], [11, 4, 65]], [[0, 14, 67]]];
    for (let o = 0; o < 12; o++) { const [ch, r] = C[(o < 2 ? o : o - 2) % 8], last = o === 11, v = last ? [55, 60, 64] : ch, R = last ? 36 : r; b.pad(at(o, 0), v, at.len(16), 1.2, 650); b.bass(at(o, 0), R, at.len(12), .5); [0, 1, 2, 1].forEach((k, s) => { if (!last || !s) b.piano(at(o, s * 4), v[k] + 12 * (last ? 0 : 1), at.len(5), .4); }); if (o > 1 && o < 10) for (const [s, n, x] of M[o - 2]) b.piano(at(o, s), x, at.len(n), .95); }
  } },
};
// In Abschnitten von zwei Takten gemischt und addiert, das geht um ein Vielfaches schneller
export async function piece(k) {
  const P = PIECES[k], st = 60 / P.bpm / 4, seg = 32 * st, tail = 4, len = P.bars * 16 * st + 2, L = [0, 1].map(() => new Float32Array(Math.ceil((len + tail) * SR))), n = Math.ceil(P.bars / 2);
  for (let i = 0; i < n; i++) {
    const c = new OfflineAudioContext(2, Math.ceil((seg + tail) * SR), SR), full = band(c), from = i * seg, cut = Object.fromEntries(Object.entries(full).map(([name, f]) => [name, (t, ...a) => { if (t >= from - .03 && t < from + seg - .03) f(t - from + .05, ...a); }])), at = (bar, s) => (bar * 16 + s + (P.swing && s % 2 ? P.swing : 0)) * st; at.len = x => x * st;
    P.play(cut, at); const b = await c.startRendering(), o = Math.round(from * SR); for (const q of [0, 1]) { const d = b.getChannelData(q), z = L[q]; for (let j = 0; j < d.length && o + j < z.length; j++) z[o + j] += d[j]; }
  }
  let e = 0; for (const d of L) for (const x of d) e += x * x; const g = .15 / Math.sqrt(e / L[0].length / 2); for (const d of L) for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * g * 1.1) / 1.1; return L.map(d => d.subarray(0, Math.ceil(len * SR)));
}
