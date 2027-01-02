// Ablauf von Einlauf und Jubel. Alles hängt nur von der Zeit t ab: gleiche Zeit, gleiches Bild.
export const BEAT = .4286; // ein Schlag der Einlaufmusik
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mixv = (a, b, t) => a + (b - a) * t, ease = t => { t = cl(t); return t * t * (3 - 2 * t); }, ramp = (t, a, b) => cl((t - a) / (b - a));
const TOR = [415, 268, .6]; // hier geht es aus der Kabine
const STEP = ['lauf', 'lauf2', 'lauf3', 'lauf2'];
const run = (t, i) => STEP[Math.floor(t * 8 + i * 1.7) % 4], bob = (t, i) => -Math.abs(Math.sin((t * 4 + i * .85) * Math.PI)) * 5;
// Weg von a nach b mit Zwischenpunkt c; Tiefe bestimmt die Größe
const way = (a, c, b, q) => [0, 1, 2].map(i => (1 - q) ** 2 * a[i] + 2 * q * (1 - q) * c[i] + q * q * b[i]);
const go = (t, t0, d, a, c, b, i) => { const q = cl((t - t0) / d), e = q * (1.25 - .25 * q), [x, y, k] = way(a, c, b, cl(e)), [x2] = way(a, c, b, cl(e + .04)); return { x, y, k, on: t >= t0, done: q >= 1, face: q >= 1 ? 1 : x2 < x ? -1 : 1, pose: run(t, i), up: bob(t, i) }; };
const reihe = (i, gast) => [gast ? 1014 - i * 62 : 186 + i * 62, 486 + (i % 2) * 5, 1.02];
const T0 = 1.2, GAP = BEAT * 2;

// Ein Ablauf liefert: T (Zeiten für den Klang), pub(t) Publikum, dunkel(t), cam(t), figs(t, wir, die) und Beiwerk. fern: Wir spielen auswärts, unsere Fans stehen rechts in der Tribüne
export const SHOW = {
  einlauf_gross: { T: { start: T0, rufe: [0, 1, 2, 3, 4, 5, 6].map(i => T0 + i * GAP), licht: T0 + 6 * GAP + 1.5, ende: 9.2 }, still: 4.05,
    pub: t => (t < .5 ? 'sitz' : 'klatsch'), dunkel(t) { return ease(ramp(t, 0, .9)) * (1 - ease(ramp(t, this.T.licht, this.T.licht + .9))); },
    cam: t => { const q = ease(ramp(t, .2, 1.4)) * (1 - ease(ramp(t, 5, 7.6))); return [mixv(600, 430, q), mixv(360, 318, q), 1 + .26 * q]; },
    wer(t) { const i = Math.floor((t - T0) / GAP); return t < T0 || t > this.T.licht ? -1 : Math.min(6, i); },
    figs(t, h, g) { const out = []; h.slice(0, 7).forEach((p, i) => { const s = T0 + i * GAP, m = go(t, s, 1.45, TOR, [470, 430, .95], reihe(6 - i), i), a = t - s - 1.45; if (!m.on) return; out.push({ p, ...m, ...(m.done ? { pose: a < .8 ? (a % .4 < .2 ? 'kl1' : 'kl2') : t > this.T.licht + .3 ? (t % .4 < .2 ? 'kl1' : 'kl2') : 'ruhe', up: 0 } : {}) }); }); g.slice(0, 7).forEach((p, i) => out.push({ p, gast: 1, ...xyz(reihe(i, 1)), face: -1, pose: 'ruhe' })); return out; } },
  einlauf_klein: { T: { start: .3, rufe: [], licht: 3.7, ende: 4.8 }, still: 2.1, pub: t => (t < .3 ? 'sitz' : 'klatsch'), dunkel: () => 0, cam: t => { const q = 1 - ease(ramp(t, .6, 2.8)); return [mixv(600, 450, q), 360, 1 + .18 * q]; }, wer: () => -1,
    figs(t, h, g) { const out = []; for (const [l, gast] of [[h, 0], [g, 1]]) l.slice(0, 7).forEach((p, i) => { const m = go(t, .25 + i * .27 + gast * .1, 1.7, [TOR[0] + gast * 16, TOR[1], TOR[2]], gast ? [700, 330, .75] : [420, 420, .9], reihe(6 - i, gast), i + gast * 3); if (m.on) out.push({ p, gast, ...m, ...(m.done ? { pose: !gast && t > 3.7 ? (t % .4 < .2 ? 'kl1' : 'kl2') : 'ruhe', up: 0, face: gast ? -1 : 1 } : {}) }); }); return out; } },
  sieg: { T: { hops: [2, 3, 4], ende: 5 }, still: 2.2, pub: t => (t < .4 ? 'steh' : [2, 3, 4].some(x => t >= x && t < x + .55) ? 'hoch' : 'klatsch'), dunkel: () => 0, cam: t => { const q = ease(ramp(t, .6, 2)); return [600, mixv(360, 320, q), 1 + .18 * q]; },
    figs(t, h, g) { return [...kette(t, h, [600, 372, .86], this.T.hops), ...trauer(t, g, 1)]; } },
  derby: { T: { takt: .5, hops: Array.from({ length: 10 }, (_, i) => 1.4 + i * .5), ende: 6.6 }, still: 3.16, pub: t => (t < .3 ? 'steh' : 'huepf'), dunkel: () => 0, konfetti: [1.2, 'klub'], cam: t => { const q = ease(ramp(t, .5, 2)); return [600, mixv(360, 340, q), 1 + .15 * q]; },
    figs(t, h, g) { return [...kreis(t, h, 1.4, .5), ...trauer(t, g, 1)]; } },
  aufstieg: { T: { takt: BEAT, hops: Array.from({ length: 16 }, (_, i) => 1.5 + i * BEAT), ende: 9 }, still: 4.5, pub: (t, fern) => (fern ? 'sitz' : t < .3 ? 'steh' : 'huepf'), dunkel: t => .62 * ease(ramp(t, .8, 1.8)) * (1 - ease(ramp(t, 7.6, 8.6))), konfetti: [1.5, 'gold'], feuer: [1.5, 1.5 + BEAT * 4, 1.5 + BEAT * 8, 1.5 + BEAT * 12], banner: true, cam: t => { const q = ease(ramp(t, .5, 2)) * (1 - ease(ramp(t, 6, 8))); return [600, mixv(360, 375, q), 1 + .05 * q]; },
    figs(t, h, g) { return kreis(t, h, 1.5, BEAT, -34); } },
  aus: { T: { hops: [1.8, 2.5, 3.2, 3.9], ende: 5 }, still: 2, pub: () => 'sitz', dunkel: () => 0, cam: t => { const q = ease(ramp(t, .4, 1.8)); return [mixv(600, 870, q), mixv(360, 285, q), 1 + .42 * q]; },
    figs(t, h, g) { return [...kette(t, h, [900, 352, .7], this.T.hops), ...trauer(t, g, 0)]; } },
  // Unentschieden: normal, gewonnener Punkt oder verlorener Punkt. geg sagt, wie es der Gegner sieht: gut, normal oder schlecht
  remis: { T: { hops: [], ende: 4.6 }, still: 2.4, pub: (t, fern, geg) => (fern ? (geg === 'gut' ? 'klatsch' : 'hoeflich') : t < .6 ? 'sitz' : 'klatsch'), dunkel: () => 0, cam: (t, fern, geg) => { const q = ease(ramp(t, .5, 2)); return fern && geg !== 'normal' ? [mixv(600, 870, q), mixv(360, 285, q), 1 + .42 * q] : [600, mixv(360, geg === 'normal' ? 400 : 330, q), 1 + .12 * q]; },
    figs(t, h, g, fern, geg) { return geg === 'normal' ? abklatschen(t, h, g) : [...kette(t, h, fern ? HIN : VORN, []).map(f => (f.pose === 'hand' ? { ...f, pose: t % .4 < .2 ? 'kl1' : 'kl2' } : f)), ...gegner(t, g, geg, fern)]; } },
  remis_gut: { T: { hops: [2, 2.9, 3.8], ende: 5 }, still: 2.3, pub(t, fern, geg) { return fern ? (geg === 'gut' ? 'klatsch' : 'sitz') : t < .4 ? 'steh' : this.T.hops.some(x => t >= x && t < x + .55) ? 'hoch' : 'klatsch'; }, dunkel: () => 0, cam: (t, fern) => { const q = ease(ramp(t, .5, 2)); return fern ? [mixv(600, 870, q), mixv(360, 285, q), 1 + .42 * q] : [600, mixv(360, 320, q), 1 + .18 * q]; },
    figs(t, h, g, fern, geg) { return [...kette(t, h, fern ? HIN : VORN, this.T.hops), ...gegner(t, g, geg, fern)]; } },
  remis_schlecht: { T: { hops: [], ende: 4.6 }, still: 2.2, ruhig: true, pub: (t, fern, geg) => (fern ? (geg === 'gut' ? (t % 1.4 < .55 ? 'hoch' : 'klatsch') : 'hoeflich') : t < 1.5 ? 'sitz' : 'hoeflich'), dunkel: () => 0, cam: t => { const q = ease(ramp(t, .5, 3)); return [mixv(600, 560, q), 360, 1 + .1 * q]; },
    figs(t, h, g, fern, geg) { return [...geknickt(t, h), ...gegner(t, g, geg, 0)]; } },
  nieder: { T: { hops: [], ende: 4.2 }, still: 1.9, pub: (t, fern) => (fern ? 'klatsch' : t > 1.8 && t < 3.4 ? 'hoeflich' : 'sitz'), dunkel: () => 0, cam: t => { const q = ease(ramp(t, .5, 3)); return [mixv(600, 540, q), 360, 1 + .1 * q]; },
    figs(t, h, g) { return [...geknickt(t, h), ...ring(t, g, 920, 400)]; } },
};
// Einlauf auswärts: Der Gastgeber (gast) steht links, wir rechts vor unseren Fans und winken ihnen, wenn sie mitgereist sind
const wir = (t, h, t0, gap, bus, winkt) => h.slice(0, 7).flatMap((p, i) => { const m = go(t, t0 + i * gap, 1.5, TOR, [700, 330, .75], reihe(i, 1), i + 3); return !m.on ? [] : [{ p, ...m, ...(m.done ? { up: 0, ...(bus && winkt(t) ? { pose: (t * 2.5 + i * .3) % 1 < .6 ? 'hoch' : 'ruhe', face: 1, back: 1 } : { pose: 'ruhe', face: -1 }) } : {}) }]; });
const SCHNELL = BEAT * 1.5, AB = 2.7;
for (const bus of [0, 1]) {
  const n = bus ? '_bus' : '_aus';
  SHOW[`einlauf_klein${n}`] = { ...SHOW.einlauf_klein, figs: (t, h, g) => [...wir(t, h, .35, .25, bus, t => t > 3.3), ...SHOW.einlauf_klein.figs(t, g, []).map(f => ({ ...f, gast: 1 }))] };
  // Wir zuerst und mit Pfiffen, dann geht das Licht aus und der Gastgeber wird vorgestellt
  SHOW[`einlauf_gross${n}`] = { T: { start: AB, rufe: [0, 1, 2, 3, 4, 5, 6].map(i => AB + i * SCHNELL), licht: AB + 6 * SCHNELL + 1.3, ende: 9.2 }, still: 4.6,
    pub: t => (t < AB - .3 ? 'sitz' : 'klatsch'), dunkel(t) { return ease(ramp(t, 2.1, 2.8)) * (1 - ease(ramp(t, this.T.licht, this.T.licht + .8))); },
    cam: t => { const q = ease(ramp(t, 2.1, 3.1)) * (1 - ease(ramp(t, 6, 7.8))); return [mixv(600, 430, q), mixv(360, 318, q), 1 + .26 * q]; },
    wer(t) { return t < AB || t > this.T.licht ? -1 : Math.min(6, Math.floor((t - AB) / SCHNELL)); },
    figs(t, h, g) { const hell = t > this.T.licht + .3; return [...wir(t, h, .1, .11, bus, t => t < 2.9 || hell), ...g.slice(0, 7).flatMap((p, i) => { const s = AB + i * SCHNELL, m = go(t, s, 1.3, TOR, [470, 430, .95], reihe(6 - i), i), a = t - s - 1.3; return !m.on ? [] : [{ p, gast: 1, ...m, ...(m.done ? { pose: a < .6 || hell ? (t % .4 < .2 ? 'kl1' : 'kl2') : 'ruhe', up: 0 } : {}) }]; })]; } };
}
for (const k of ['remis_gut', 'remis_schlecht']) SHOW[`${k}_aus`] = { ...SHOW[k] }; // auswärts klingt die Halle anders
const xyz = a => ({ x: a[0], y: a[1], k: a[2] });
const SPIEL = [[250, 430, .9], [420, 360, .78], [520, 480, 1], [640, 420, .9], [700, 540, 1.1], [470, 590, 1.16], [800, 470, .98], [330, 560, 1.12], [380, 640, 1.25], [860, 610, 1.2]]; // wo sie beim Abpfiff stehen
const VORN = [600, 372, .86], HIN = [900, 352, .7]; // vor der eigenen Tribüne, vor den mitgereisten Fans
// Mit hängenden Köpfen Richtung Kabine
const geknickt = (t, h) => h.slice(0, 7).map((p, i) => { const a = SPIEL[i], s = 1.3 + i * .22, q = cl((t - s) / 6), [x, y, k] = way(a, [480, 400, .8], TOR, q); return { p, x, y, k, face: x > 415 ? -1 : 1, tief: 1, pose: t < s ? 'ruhe' : ['lauf2', 'ruhe'][Math.floor(t * 3 + i) % 2], back: t > s && i % 2 }; });
// Kleiner Kreis, in dem der Gegner hüpft
const ring = (t, g, cx, cy) => g.slice(0, 6).map((p, i) => { const w = i / 6 * 6.283 + t * .4, j = Math.abs(Math.sin(Math.max(0, t - .9) * Math.PI / .5)) * 10 * ramp(t, .8, 1); return { p, gast: 1, x: cx + Math.cos(w) * 78, y: cy + Math.sin(w) * 22, k: .78, face: 1, back: Math.sin(w) > .1, pose: j > 4 ? 'armluft' : 'arm', up: -j }; });
// links: Wir feiern gerade rechts bei unseren Fans
const gegner = (t, g, geg, links) => (geg === 'gut' ? ring(t, g, links ? 300 : 960, 455) : trauer(t, g, !links).map(f => (geg === 'normal' ? { ...f, tief: 0 } : f)));
// Beide Mannschaften gehen in zwei Reihen aneinander vorbei und klatschen sich ab
function abklatschen(t, h, g) { const out = [], w = Math.max(0, t - 1.3) * 118; for (const [l, gast] of [[g, 1], [h, 0]]) l.slice(0, 7).forEach((p, i) => { const r = gast ? -1 : 1, b = [600 - r * (60 + i * 62), gast ? 452 : 478, gast ? .95 : 1], a = SPIEL[i], a0 = gast ? [1200 - a[0], a[1], a[2]] : a, q = cl(t / 1.3), [x, y, k] = way(a0, [(a0[0] + b[0]) / 2, (a0[1] + b[1]) / 2, 1], b, ease(q)), nah = q >= 1 && Math.abs(x + r * w - 600) < 260; out.push({ p, gast, x: x + r * w, y, k, face: q < 1 ? (b[0] < a0[0] ? -1 : 1) : r, pose: nah && (t * 3.8 + i) % 1 < .5 ? 'halt' : run(t * .6, i), up: bob(t * .6, i) * .6 }); }); return out; }
// Hand in Hand vor der Tribüne, mit dem Rücken zu uns
function kette(t, l, [cx, cy, k], hops) { return l.slice(0, 10).map((p, i) => { const q = cl((t - .25 - i * .03) / 1.1), b = [cx + (i - 4.5) * 62 * k, cy, k]; if (q < 1) { const [x, y, kk] = way(SPIEL[i], [(SPIEL[i][0] + b[0]) / 2, (SPIEL[i][1] + cy) / 2, (SPIEL[i][2] + k) / 2], b, ease(q)); return { p, x, y, k: kk, face: b[0] < SPIEL[i][0] ? -1 : 1, pose: t < .25 ? 'jubel' : run(t, i), up: bob(t, i) }; } const s = hops.find(x => t >= x && t < x + .55), a = s === undefined ? 0 : Math.sin((t - s) / .55 * Math.PI); return { p, x: b[0], y: b[1], k, face: 1, back: 1, pose: s === undefined ? 'hand' : a > .45 ? 'hochluft' : 'hoch', up: -a * 20 }; }); }
// Arm in Arm im Kreis, alle springen im Takt
function kreis(t, l, t0, takt, dy = 0) { const j = t < t0 ? 0 : Math.abs(Math.sin((t - t0) / takt * Math.PI)) * 24; return l.slice(0, 10).map((p, i) => { const w = i / 10 * 6.283 + Math.max(0, t - t0) * .45, s = Math.sin(w), b = [600 + Math.cos(w) * 158, 492 + dy + s * 62, .96 + s * .13], q = cl((t - .2) / (t0 - .25)); if (q < 1) { const [x, y, k] = way(SPIEL[i], [(SPIEL[i][0] + b[0]) / 2, (SPIEL[i][1] + b[1]) / 2, 1], b, ease(q)); return { p, x, y, k, face: b[0] < SPIEL[i][0] ? -1 : 1, pose: t < .2 ? 'jubel' : run(t, i), up: bob(t, i) }; } return { p, x: b[0], y: b[1], k: b[2], face: 1, back: s > .15, pose: j > 9 ? 'armluft' : 'arm', up: -j }; }); }
// Der Gegner nimmt es schwer
const trauer = (t, l, rechts) => l.slice(1, 5).map((p, i) => ({ p, gast: 1, x: (rechts ? 905 : 250) + i * 62 + (i % 2) * 8, y: 420 + (i * 37) % 60 + (rechts ? 0 : 60), k: .86 + (i * 37 % 60) * .002, face: i % 2 ? 1 : -1, tief: 1, back: i === 2, pose: 'ruhe' })).map(f => ({ ...f, x: f.x + cl((t - 2.4) / 6) * (rechts ? 60 : -60) }));
