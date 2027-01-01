// Choreografie der Fans: Kartenbild über die ganze Tribüne, zwei Bildfelder links und rechts der Anzeigetafel.
// Jeder Fan hält eine Karte. Alles hängt nur von der Zeit ab; gezeichnet wird in den Maßen der Halle (1200 breit).
import { man, block } from './hall.js';
import { crest, readable } from './crest.js';
import { cl, ease, ramp } from './ablauf.js';
import { esc } from './stage.js';
const WALL = 230, INK = '#1b1315', N = 48, FELD = [[12, 352], [848, 1188]], up = s => esc(String(s).toUpperCase());
export const VOR = 6; // Sekunden vor dem Einlauf
const AUF = .7, AB = VOR + .3;
// Text so groß, dass er ins Feld passt; in einer oder zwei Zeilen, je nachdem, was größer wird
const wort = (x0, x1, y, h, l, fill, w = x1 - x0) => { const gr = l => Math.min(h / l.length * .98, ...l.map(t => w * .95 / (t.length * .47))), eine = [l.join(' ')]; if (gr(eine) >= gr(l)) l = eine; const z = gr(l); return l.map((t, i) => `<text x="${(x0 + x1) / 2}" y="${(y + h / 2 + (i - (l.length - 1) / 2) * z * .92 + z * .35).toFixed(1)}" font-size="${z.toFixed(1)}" text-anchor="middle" fill="${fill}" style="font-weight:800">${up(t)}</text>`).join(''); };
const wap = (T, x, y, s) => `<g transform="translate(${x - s / 2} ${y - s / 2})">${crest(T).replace('<svg', `<svg x="0" y="0" width="${s}" height="${s}"`)}</g>`;
const fahne = (x, y, s, a, b, i, W) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="wink" style="animation-delay:${-(i * .37 % 1.6).toFixed(2)}s;animation-duration:${(1.3 + i % 3 * .2).toFixed(1)}s"><path d="M0 20V-92" stroke="#d9c7a0" stroke-width="4"/><path d="M0 -92q20 -12 40 0t40 0v50q-20 12 -40 0t-40 0Z" fill="${a}" stroke="${INK}" stroke-width="2.500"/>${i % 3 === 0 && W ? wap(W, 40, -66, 36) : i % 3 === 1 ? `<path d="M0 -75q20 -12 40 0t40 0v16q-20 12 -40 0t-40 0Z" fill="${b}"/>` : `<path d="M0 -92q10 -6 20 -6.500V-36q-10 0 -20 -6Z M40 -92v50q10 6 20 6.500v-50q-10 0 -20 -6.500Z" fill="${b}"/>`}</g></g>`;

// kind: Motiv, T: eigener Verein, L: Trikot, gegner: Kurzname, kapt und tw: Spieler für die Riesenfiguren, rows: Reihen der Tribüne
export function choreo(kind, { T, L, gegner, kapt, tw, rows }) {
  const A = esc(T.color), B = esc(readable(T.color, T.ink)), H = Math.max(76, rows * 20 + 12), y = WALL - H, mid = y + H / 2, [l, r] = FELD, feld = (f, c) => `<rect x="${f[0] - 12}" y="${y}" width="${f[1] - f[0] + 24}" height="${H}" fill="${c}"/>`, streif = w => Array.from({ length: Math.ceil(1200 / w) }, (_, i) => `<rect x="${i * w}" y="${y}" width="${w}" height="${H}" fill="${i % 2 ? B : A}"/>`).join('');
  const bild = {
    wappen: () => streif(50) + [l, r].map(f => feld(f, B) + wap(T, (f[0] + f[1]) / 2, mid, H - 8) + [-1, 1].map(s => [0, 1, 2].map(i => `<path d="M${(f[0] + f[1]) / 2 + s * (H * .62 + 18 + i * 34)} ${y}v${H}" stroke="${A}" stroke-width="${16 - i * 4}"/>`).join('')).join('')).join(''),
    schrift: () => { const b = Math.max(6, H * .12); return `<rect y="${y}" width="1200" height="${H}" fill="${A}"/><path d="M0 ${y + b / 2}H1200M0 ${y + H - b / 2}H1200" stroke="${B}" stroke-width="${b}"/>` + wort(...l, y + b, H - 2 * b, ['Eine', 'Halle,'], B) + wort(...r, y + b, H - 2 * b, ['ein', 'Verein!'], B); },
    gruss: () => `<rect y="${y}" width="1200" height="${H}" fill="${B}"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${364 + i * 56} ${y + H}l${H * .5} ${-H}h28l${-H * .5} ${H}Z" fill="${A}"/>`).join('')}${feld(l, B)}${feld(r, B)}` + wort(...l, y + 3, H - 6, ['Zwei Punkte', 'bleiben hier'], A) + wort(...r, y + 3, H - 6, ['Gute Heimfahrt,', gegner], A),
    riese: () => streif(25),
    fahnen: () => '',
  }[kind]();
  const karten = kind !== 'fahnen' ? `<defs><clipPath id="k-auf"><path d=""/></clipPath><pattern id="k-netz" width="50" height="40" y="${WALL}" patternUnits="userSpaceOnUse"><path d="M25 0h25v20h-25ZM0 20h25v20h-25Z" fill="#000" fill-opacity=".06"/><path d="M0 0H50M0 20H50M0 0V40M25 0V40" stroke="${INK}" stroke-opacity=".3" stroke-width="1.300"/><path d="M1 1.500H24M26 1.500H49M1 21.500H24M26 21.500H49" stroke="#fff" stroke-opacity=".3" stroke-width="1.500"/><g fill="#eec39f"><path d="M3 20v-4h4v4ZM18 20v-4h4v4ZM28 40v-4h4v4ZM43 40v-4h4v4Z"/></g><g fill="#a86d47"><path d="M28 20v-4h4v4ZM43 20v-4h4v4ZM3 40v-4h4v4ZM18 40v-4h4v4Z"/></g></pattern></defs><g clip-path="url(#k-auf)">${bild}<rect y="${y}" width="1200" height="${H}" fill="url(#k-netz)"/>${[0, 1, 2].map(n => `<path class="flirr f${n}" d="${Array.from({ length: N * Math.ceil(H / 20) }, (_, i) => i).filter(i => (i * 37 + (i >> 3)) % 17 === n * 5).map(i => `M${i % N * 25} ${WALL - 20 * (1 + Math.floor(i / N))}h25v20h-25Z`).join('')}" fill="#fff"/>`).join('')}</g><path class="kante" d="" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` : '';
  // Riesenfiguren: auf Stoff gemalt und an Seilen hochgezogen
  const figur = (p, x, n) => { const s = Math.max(1.35, H / 92), h = 124 * s * .62 + 12, b = 92 * s; return `<g class="riese" data-h="${h + 30}"><path d="M${x - b / 2 + 8} ${WALL - h}V-20M${x + b / 2 - 8} ${WALL - h}V-20" stroke="#cfc4a8" stroke-width="2.500"/><path d="M${x - b / 2} ${WALL - h}q${b / 4} 8 ${b / 2} 0t${b / 2} 0V${WALL + 40}H${x - b / 2}Z" fill="${n ? A : B}" stroke="${INK}" stroke-width="3"/><g transform="translate(${x} ${WALL + 124 * s * .36}) scale(${s})">${man(p, L, { pose: n ? 'tor' : 'hoch', face: n ? -1 : 1, flach: true, ball: false })}</g></g>`; };
  const riesen = kind === 'riese' ? `<defs><clipPath id="k-wand"><rect y="-60" width="1200" height="${WALL + 60}"/></clipPath></defs><g clip-path="url(#k-wand)">${figur(kapt, 190, 0)}${figur(tw, 1010, 1)}</g>` : '';
  const meer = kind === 'fahnen' ? `<g class="meer">${Array.from({ length: rows > 4 ? 30 : 18 }, (_, i, n = rows > 4 ? 30 : 18) => [i * 1230 / n - 20 + (i * 53) % 26, WALL - 14 - (i * 7 % rows) * 20 * .8, .62 + (i * 7 % 5) * .09 + (rows > 4 ? .12 : 0), i]).sort((a, b) => a[1] - b[1]).map(([x, yy, s, i]) => fahne(x, yy, s, i % 2 ? B : A, i % 2 ? A : B, i, T)).join('')}</g>` : '';
  return { svg: `<g class="choreo">${karten}${riesen}${meer}</g>`, paint(root, t) {
    const q = x => cl((t - AUF - x * 1.25) / .32) * (1 - cl((t - AB - (x * 7 % 1) * .45) / .3)), g = root.querySelector('.choreo'); if (!g) return; g.style.display = t > AB + 1.6 ? 'none' : ''; root.classList.toggle('bild', t < AB + .4);
    const k = g.querySelector('#k-auf path'); if (k) { let d = '', e = ''; for (let i = 0; i < N; i++) { const v = ease(q(i / N)); if (v <= 0) continue; const top = WALL - H * v; d += `M${i * 25} ${top.toFixed(1)}h25V${WALL}h-25Z`; if (v < 1) e += `M${i * 25 + 2} ${top.toFixed(1)}h21`; } k.setAttribute('d', d || 'M0 0'); g.querySelector('.kante').setAttribute('d', e || 'M0 0'); }
    g.querySelectorAll('.riese').forEach((n, i) => { const v = ease(ramp(t, 1.1 + i * .9, 2.3 + i * .9)) * (1 - ease(ramp(t, AB, AB + .9))); n.setAttribute('transform', `translate(0 ${((1 - v) * n.dataset.h).toFixed(1)})`); });
    const m = g.querySelector('.meer'); if (m) { const v = ease(ramp(t, .5, 1.6)) * (1 - ease(ramp(t, AB, AB + 1))); m.setAttribute('transform', `translate(0 ${((1 - v) * 120).toFixed(1)})`); m.style.opacity = v ? 1 : 0; }
  } };
}
// Kamera während der Choreografie: erst die linke, dann die rechte Hälfte, danach zurück auf die ganze Halle
// breit: sichtbare Breite der Halle; auf schmaleren Bildschirmen schwenkt sie weiter nach außen
export const blick = (t, breit = 1200) => { const k = ease(ramp(t, .1, 1)) * (1 - ease(ramp(t, VOR - 1, VOR))), x = ease(ramp(t, 2.6, 4)); return [600 + (x * 2 - 1) * (600 - breit / 3) * k, 360 - 150 * k, 1 + .5 * k]; };
// Was nach dem Anwurf bleibt: einzelne Fahnen in den Reihen. wall: Oberkante der Bande, xs: Plätze
export const reste = (T, wall, rows, xs, s = .5) => { const A = esc(T.color), B = esc(readable(T.color, T.ink)); return `<clipPath id="k-rest"><rect y="-60" width="1200" height="${wall + 60}"/></clipPath><g clip-path="url(#k-rest)">${xs.map((x, i) => fahne(x, wall - 8 - (i * 5 % rows) * 17, s + i % 3 * .06, i % 2 ? B : A, i % 2 ? A : B, i, T)).join('')}</g>`; };
// Spruchband an der Brüstung vor dem Gästeblock
export const band = (T, von, bis, wall, text) => { const h = 34, w = bis - von; return `<path d="M${von} ${wall - 6}q${w / 4} 7 ${w / 2} 0t${w / 2} 0v${h}q${-w / 4} 7 ${-w / 2} 0t${-w / 2} 0Z" fill="${esc(T.color)}" stroke="${INK}" stroke-width="3"/>${wort(von + 10, bis - 10, wall - 4, h - 2, [text], esc(readable(T.color, T.ink)))}`; };
// Schmuck auf der Tribüne während des Spiels, zwischen den beiden Kaderlisten: Fahnen nach der Choreografie oder der mitgereiste Block
export const schmuck = ({ choreo: c, support, rows }, T, fern, wall = 168) => (fern ? (support ? `<g style="--fan:${esc(T.color)};--fink:${esc(readable(T.color, T.ink))}">${[0, 1, 2, 3].map(i => block(846 + i * 67, wall, true, i)).join('')}</g>` : '') : c ? reste(T, wall, rows, [60, 170, 262, 338, 470, 560, 735, 870, 940, 1060]) : '');
