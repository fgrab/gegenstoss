// Klang für Einlauf und Jubel: wird vorab im Browser gemischt, keine Audiodateien
import { SR, room, choir, claps, drum, horn, whistles } from './crowd.js';
import { BEAT } from './ablauf.js';
const N = [12, 34, 64], V = [.55, .8, 1];
const tone = (c, to, f, t, len, v, type = 'sawtooth', cut = 1800) => { const o = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(cut * .35, t + len); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setValueAtTime(v, t + len * .55); g.gain.linearRampToValueAtTime(0, t + len); o.connect(b).connect(g).connect(to); o.start(t); o.stop(t + len + .01); };
const hz = n => 440 * 2 ** ((n - 69) / 12);
// Einlaufmusik: treibende Trommel, Bass und ein Bläserruf, der mit jedem Spieler höher steigt
function marsch(c, m, t0, t1, full) {
  const roots = [45, 45, 41, 43], lead = [[69, 72], [72, 76], [69, 77], [74, 79], [76, 81], [77, 84], [79, 84], [81, 88]];
  for (let i = 0, t = t0; t < t1 - .05; i++, t = t0 + i * BEAT) {
    drum(c, m, [[t, 1]], .75); if (i % 2) drum(c, m, [[t + BEAT * .5, .6], [t + BEAT * .75, .45]], .5); if (i % 2) claps(c, m, { n: 7, at: t, dur: .12, vol: .5 });
    const r = roots[(i >> 2) % 4]; for (const h of [0, .5]) tone(c, m, hz(r), t + h * BEAT, BEAT * .42, .2, 'sawtooth', 700);
    if (full && i % 2 === 0) { const [a, b] = lead[(i >> 1) % 8]; for (const n of [a, b, a - 12]) for (const d of [-.05, .05]) tone(c, m, hz(n + d), t, BEAT * .8, .055, 'sawtooth', 3200); tone(c, m, hz(b), t + BEAT, BEAT * .7, .07, 'square', 2200); }
  }
}
const hey = (c, m, t, k, v = 1, side = null) => choir(c, m, { n: Math.round(N[k] * .7), vow: 'e', up: 1.12, down: .95, at: t, hold: .34, late: .05, vol: V[k] * v, pitch: 1.1, side });
const jubel = (c, m, t, k, hold, v = 1) => { choir(c, m, { n: N[k], vow: 'a', from: 'e', up: 1.4, down: .95, at: t, hold, late: .5, vol: V[k] * v, pitch: 1.18 }); claps(c, m, { n: [8, 18, 30][k], at: t + .2, dur: hold + 1.4, vol: V[k] * .9 }); if (k) whistles(c, m, k * 4, t + .3, hold, .035); };
// Unsere Leute rechts in der Tribüne: eine Handvoll oder zwei Busse voll
const block = (c, m, t, hold, bus) => { choir(c, m, { n: bus ? 18 : 7, vow: 'a', from: 'e', up: 1.35, down: .95, at: t, hold, late: .3, vol: bus ? .75 : .32, side: .75, pitch: 1.2 }); claps(c, m, { n: bus ? 10 : 4, at: t + .2, dur: hold + 1, vol: bus ? .6 : .3, side: .75 }); if (bus) for (let i = 0; i < 4; i++) hey(c, m, t + .8 + i * BEAT * 2, 0, .9, .75); };
const MIX = {
  choreo: (c, m, k, T) => { choir(c, m, { n: N[k], vow: 'o', up: 1.05, down: 1.02, at: .1, hold: 1.7, late: .5, vol: V[k] * .6 }); for (let i = 0; i < 6; i++) drum(c, m, [[.3 + i * .22, .35 + i * .1]], .6); jubel(c, m, 1.7, k, 1.5, .9); const b = .5; for (let i = 0; i < 5; i++) { const t = 3.1 + i * b * 1.2; drum(c, m, [[t, 1], [t + .15, .5], [t + .3, .7]], .6); hey(c, m, t, k, .9); } if (k) { horn(c, m, 2, .9, .5); whistles(c, m, k * 5, 2, 2.5, .03); } },
  einlauf_gross: (c, m, k, T) => { marsch(c, m, T.start - 2 * BEAT, T.licht, true); T.rufe.forEach((t, i) => { hey(c, m, t + BEAT, k, .9); if (i === 6) jubel(c, m, t + .7, k, 1.8); }); if (k === 2) horn(c, m, T.licht - .2, .9, .6); },
  einlauf_klein: (c, m, k, T) => { marsch(c, m, .1, T.licht, false); claps(c, m, { n: [10, 20, 30][k], at: .2, dur: T.ende, vol: V[k] }); choir(c, m, { n: N[k], vow: 'a', from: 'e', up: 1.25, down: .95, at: .5, hold: 1.6, late: .6, vol: V[k] * .7, pitch: 1.15 }); },
  einlauf_klein_aus: (c, m, k, T, bus) => { MIX.einlauf_klein(c, m, k, T); block(c, m, .7, 1.4, bus); },
  einlauf_klein_bus: (c, m, k, T) => MIX.einlauf_klein_aus(c, m, k, T, 1),
  einlauf_gross_aus: (c, m, k, T, bus) => { choir(c, m, { n: N[k], vow: 'u', up: 1.04, down: .9, at: .2, hold: 1.7, late: .5, vol: V[k] * .85, pitch: .95 }); whistles(c, m, 8 + k * 9, .2, 1.9, .05); block(c, m, .5, 1.2, bus); MIX.einlauf_gross(c, m, k, T); },
  einlauf_gross_bus: (c, m, k, T) => MIX.einlauf_gross_aus(c, m, k, T, 1),
  sieg: (c, m, k, T) => { jubel(c, m, .35, k, 1.6, .9); claps(c, m, { n: [10, 22, 34][k], at: 1.5, dur: T.ende - 1.2, vol: V[k] }); T.hops.forEach(t => jubel(c, m, t - .1, k, .5, .6)); },
  derby: (c, m, k, T) => { jubel(c, m, .25, k, 2.2, 1.1); for (const t of T.hops) { drum(c, m, [[t, 1], [t + T.takt / 2, .5]], .6); hey(c, m, t, k, .8); } if (k) horn(c, m, .6, 1.2, .7); },
  aufstieg: (c, m, k, T) => { jubel(c, m, .25, k, 3, 1.2); marsch(c, m, T.hops[0], T.ende - .8, true); for (const t of T.hops.filter((_, i) => i % 2 === 0)) hey(c, m, t, k, .8); jubel(c, m, T.ende - 3, k, 2, .8); horn(c, m, .6, 1.3, .7); },
  aus: (c, m, k, T) => { choir(c, m, { n: Math.round(N[k] * .6), vow: 'u', up: 1.03, down: .74, at: .3, hold: 1.1, late: .35, vol: V[k] * .5 }); choir(c, m, { n: 12, vow: 'a', from: 'e', up: 1.4, down: .95, at: .3, hold: 1.5, vol: .6, side: .7, pitch: 1.2 }); claps(c, m, { n: 8, at: .6, dur: T.ende - .5, vol: .5, side: .7 }); for (const t of T.hops) { hey(c, m, t, 0, .9, .7); drum(c, m, [[t, 1]], .35); } },
  remis: (c, m, k, T) => { choir(c, m, { n: Math.round(N[k] * .6), vow: 'o', up: 1.08, down: .8, at: .2, hold: .9, late: .4, vol: V[k] * .5 }); claps(c, m, { n: [8, 18, 28][k], at: .8, dur: T.ende - .6, vol: V[k] * .8 }); },
  remis_gut: (c, m, k, T) => { jubel(c, m, .3, k, 1.4, .8); claps(c, m, { n: [10, 22, 34][k], at: 1.5, dur: T.ende - 1.2, vol: V[k] }); T.hops.forEach(t => hey(c, m, t, k, .7)); },
  remis_gut_aus: (c, m, k, T) => MIX.aus(c, m, k, T),
  remis_schlecht: (c, m, k, T) => { choir(c, m, { n: N[k], vow: 'o', up: 1.08, down: .68, at: .25, hold: 1.2, late: .4, vol: V[k] * .7 }); claps(c, m, { n: [8, 16, 24][k], at: 1.5, dur: T.ende - 1.4, vol: V[k] * .7 }); },
  remis_schlecht_aus: (c, m, k, T) => { jubel(c, m, .3, k, 1.3, .7); claps(c, m, { n: [8, 18, 28][k], at: 1.2, dur: T.ende - 1, vol: V[k] * .8 }); },
  nieder: (c, m, k, T) => { choir(c, m, { n: N[k], vow: 'o', up: 1.08, down: .64, at: .3, hold: 1.4, late: .4, vol: V[k] * .8 }); claps(c, m, { n: 6, at: 1.8, dur: 2, vol: .3, slow: true }); choir(c, m, { n: 6, vow: 'a', up: 1.3, down: 1, at: .5, hold: 1, vol: .28, side: .8, pitch: 1.2 }); },
};
// name: Ablauf, k: 0 halb leer, 1 gut besucht, 2 ausverkauft, T: Zeiten der Szene in Sekunden
export async function mix(name, k, T) {
  const len = T.ende + 2, c = new OfflineAudioContext(2, SR * len, SR); MIX[name](c, room(c), k, T); const b = await c.startRendering(); let mx = 0; for (let i = 0; i < 2; i++) for (const v of b.getChannelData(i)) mx = Math.max(mx, Math.abs(v));
  const g = [.55, .72, .88][k] * (['nieder', 'remis', 'remis_schlecht'].includes(name) ? .6 : 1) / (mx || 1), f = SR * 1.5; for (let i = 0; i < 2; i++) { const d = b.getChannelData(i); for (let j = 0; j < d.length; j++) d[j] *= g * Math.min(1, (d.length - j) / f); } return b;
}
