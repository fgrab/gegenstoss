// Licht, Nebel, Feuer und Konfetti auf einer Leinwand von 1200 x 720, allein aus der Zeit berechnet
import { cl } from './ablauf.js';
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// c dunkelt ab, h hellt auf (liegt mit „screen“ darüber)
export function licht(c, h, { t, dunkel, stufe, anz, spots, farbe, nebel }) {
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 1200, 720); h.globalCompositeOperation = 'source-over'; h.globalAlpha = 1; h.clearRect(0, 0, 1200, 720); h.globalCompositeOperation = 'lighter';
  if (dunkel > 0) {
    c.globalAlpha = dunkel * [.5, .66, .74][stufe]; c.fillStyle = '#0a0612'; c.fillRect(-10, -10, 1220, 740); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1;
    for (const [x, y, k, v] of spots) { const r = 105 * k, g = c.createRadialGradient(0, 0, r * .35, 0, 0, r); g.addColorStop(0, `rgba(0,0,0,${.95 * v})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y - 58 * k); c.scale(.86, 1.15); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); }
    if (anz > 0) { c.globalAlpha = .92; c.fillStyle = '#000'; c.fillRect(600 - (anz > 1 ? 120 : 104), anz > 1 ? 86 : 100, anz > 1 ? 240 : 208, anz > 1 ? 84 : 64); } // die Anzeigetafel leuchtet weiter
    for (const [x, y, k, v] of spots) { const x0 = stufe ? (x < 600 ? 250 : 950) : 120, w = 62 * k, g = h.createLinearGradient(x0, 0, x, y); g.addColorStop(0, '#fff6d8'); g.addColorStop(1, '#fff6d800'); h.globalAlpha = .5 * v * dunkel; h.fillStyle = g; h.beginPath(); h.moveTo(x0 - 7, 0); h.lineTo(x0 + 7, 0); h.lineTo(x + w, y); h.lineTo(x - w, y); h.fill(); }
    if (stufe > 1) { for (let i = 0; i < 4; i++) { const x0 = 180 + i * 280, a = Math.sin(t * .9 + i * 1.7) * 330, g = h.createLinearGradient(x0, 0, x0 + a, 700); g.addColorStop(0, farbe); g.addColorStop(1, 'transparent'); h.globalAlpha = .5 * dunkel; h.fillStyle = g; h.beginPath(); h.moveTo(x0 - 6, 0); h.lineTo(x0 + 6, 0); h.lineTo(x0 + a + 80, 700); h.lineTo(x0 + a - 80, 700); h.fill(); }
      for (let i = 0; i < 90; i++) { const v = .5 + .5 * Math.sin(t * (1 + rnd(i)) + i); h.globalAlpha = dunkel * v * .8; h.fillStyle = '#e9f3ff'; h.beginPath(); h.arc(rnd(i * 3) * 1200, 95 + rnd(i * 7) * 125, 2.2, 0, 7); h.fill(); } }
  }
  // Nebel am Kabinengang
  if (nebel) { c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 26; i++) { const a = (t * .35 + rnd(i)) % 1, x = 415 + (rnd(i * 5) - .5) * 260 * (a + .25), y = 285 + a * 70, r = 24 + a * 62, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#cfd6e4'); g.addColorStop(1, '#cfd6e400'); c.globalAlpha = .2 * (1 - a) * cl(t) * dunkel; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
}
export function feuer(c, t, zeiten, orte) { // Flammensäulen
  c.globalCompositeOperation = 'lighter'; for (const z of zeiten) { const u = t - z; if (u < 0 || u > 1.1) continue; for (const [ox, oy, s] of orte) for (let i = 0; i < 46; i++) { const a = (u - rnd(i) * .5) / .55; if (a < 0 || a > 1) continue; const x = ox + (rnd(i * 3 + z) - .5) * 34 * s * (.4 + a), y = oy - a * 175 * s * (.7 + rnd(i * 9) * .5), r = (20 - a * 14) * s, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a < .35 ? '#ffe9a0' : a < .7 ? '#ff9a2e' : '#d8361c'); g.addColorStop(1, 'transparent'); c.globalAlpha = .6 * (1 - a * .7); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } } c.globalAlpha = 1;
}
export function konfetti(c, t, von, farben, menge) {
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; for (let i = 0; i < menge; i++) { const a = t - von - rnd(i) * 3.2; if (a < 0) continue; const v = 120 + rnd(i * 11) * 90, y = -30 + a * v, e = 330 + rnd(i * 5) * 380, lag = y > e, yy = lag ? e : y, s = .7 + (e - 330) / 600; if (lag && a > e / v + 6) continue;
    c.save(); c.translate(rnd(i * 2) * 1240 - 20 + Math.sin(Math.min(a, e / v) * 2.4 + i) * 26, yy); c.rotate(lag ? rnd(i * 4) * 3 : a * (2 + rnd(i) * 3) + i); c.scale(s, lag ? s * .5 : s * (.35 + .65 * Math.abs(Math.sin(a * 5 + i)))); c.fillStyle = farben[i % farben.length]; c.fillRect(-6, -4, 12, 8); c.restore(); }
}
