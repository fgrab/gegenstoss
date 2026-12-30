// Die Halle: ein Ort, der sich mit dem Wochentag ändert. Alles in einem Bild von 1200 x 720.
import { kitOf } from './crest.js';
import { FIELD } from './engine.js';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SKIN = ['#f3c9a5', '#e6b28a', '#c98f65', '#9c6743', '#70452c'], HAIR = ['#2b1d14', '#6b4423', '#c08a3e', '#1a1a1c', '#8a4a26'], h = p => [...p.id].reduce((n, c) => (n * 7 + c.charCodeAt(0)) % 9973, 5) % 5, INK = '#1b1315';
export const cam = (top, H, W, k) => { const w0 = 1 / (1 + k); return (x, y) => { const w = 1 / (1 + k * (1 - y / 200)); return [600 + (x / 400 - .5) * W * w, top + (w - w0) / (1 - w0) * H, w]; }; };
export const WIDE = cam(292, 400, 1290, .5);
// Figur mit Kontur, Füße bei 0. pose: ruhe, lauf, wurf, abwehr, tor
export function man(p, L, { cur, pose = 'ruhe', face = 1, energy, name } = {}) {
  const s = SKIN[h(p)], hr = HAIR[(h(p) + p.age) % 5], tw = p.pos === 'TW', c = tw ? '#f2c61f' : L.color, ink = tw ? INK : L.ink, st = `stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"`;
  const limb = (d, col, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, shoe = (x, y, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-6 -5H3Q10 -4 10 1H-6Z" fill="#fff" ${st}/>`;
  const leg = { ruhe: ['M-7 -40L-8 -5', 'M7 -40L8 -5', -8, 0, 8, 0], lauf: ['M-6 -40L-15 -22L-22 -8', 'M6 -40L12 -22L10 -5', -23, -3, 10, 0], wurf: ['M-6 -40L-13 -24L-24 -16', 'M6 -40L13 -26L9 -12', -26, -10, 9, -7], abwehr: ['M-8 -40L-15 -22L-13 -5', 'M8 -40L15 -22L13 -5', -14, 0, 13, 0], tor: ['M-9 -40L-21 -23L-17 -5', 'M9 -40L21 -23L17 -5', -18, 0, 17, 0] }[pose];
  const arm = { ruhe: ['M-17 -76L-22 -58L-19 -44', 'M17 -76L22 -58L19 -44'], lauf: ['M-16 -76L-26 -62L-15 -54', 'M16 -76L27 -66L33 -78'], wurf: ['M-16 -76L-28 -84L-30 -102', 'M16 -76L28 -68L36 -76'], abwehr: ['M-16 -78L-27 -90L-25 -108', 'M16 -78L27 -90L25 -108'], tor: ['M-16 -77L-33 -80L-38 -98', 'M16 -77L33 -80L38 -98'] }[pose], sl = tw ? c : L.kit === 'aermel' ? ink : s, lg = tw ? '#33363d' : s, k = kitOf({ color: c, ink, kit: tw || !L.kit ? null : { pat: L.kit, b: ink } });
  const deco = tw ? '' : { streifen: '<path d="M-11 -84H-6V-46H-11ZM6 -84H11V-46H6Z"/>', quer: '<path d="M-20 -72H20V-58H-20Z"/>', halb: '<path d="M0 -84H20V-46H0Z"/>', aermel: '' }[k.pat] || '';
  return `<ellipse cx="3" cy="2" rx="25" ry="7" fill="#0005"/>${cur ? '<ellipse cx="0" cy="2" rx="29" ry="9.500" fill="none" stroke="#fff" stroke-width="4"/>' : ''}<g transform="scale(${face} 1)">${limb(leg[0], lg, 8)}${limb(leg[1], lg, 8)}${shoe(leg[2], leg[3], pose === 'wurf' || pose === 'lauf' ? 25 : 0)}${shoe(leg[4], leg[5])}${limb(arm[0], sl, 7)}${limb(arm[1], sl, 7)}<path d="M-15 -52H15L18 -32H3L0 -38L-3 -32H-18Z" fill="${INK}" ${st}/><path d="M-10 -86H10Q19 -84 22 -72L15 -66V-46H-15V-66L-22 -72Q-19 -84 -10 -86Z" fill="${c}" ${st}/><g fill="${k.b}">${deco}</g><path d="M7 -85H10Q19 -83 21 -72L14.500 -66V-47H4Q11 -66 7 -85Z" fill="#0003"/><circle cy="-101" r="14" fill="${s}" ${st}/><path d="M4 -114A14 14 0 0 1 6 -88.500Q11 -101 4 -114Z" fill="#0002"/>${[`<path d="M-14 -101Q-17 -118 0 -118Q17 -118 14 -101Q9 -108 0 -108Q-9 -108 -14 -101Z" fill="${hr}" ${st}/>`, `<path d="M-13 -104Q-13 -117 0 -117Q13 -117 13 -104Q0 -111 -13 -104Z" fill="${hr}" ${st}/>`, `<path d="M-14 -96Q-20 -120 1 -119Q18 -117 14 -100Q12 -109 2 -109Q-8 -108 -10 -97Z" fill="${hr}" ${st}/>`, `<path d="M-14 -100Q-14 -120 4 -119Q18 -116 14 -101Q10 -112 -2 -110Q-10 -108 -14 -100Z" fill="${hr}" ${st}/>`][(h(p) + p.last.length) % 4]}<path d="M3 -101V-98M9 -101V-98" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/></g>
    <text class="nr" y="-55" text-anchor="middle" fill="${ink}" ${deco ? `stroke="${c}" stroke-width="5" paint-order="stroke"` : ''}>${p.nr}</text>${pose === 'wurf' ? `<g transform="scale(${face} 1)"><circle cx="-31" cy="-108" r="7.500" fill="#ffd93b" ${st}/></g>` : ''}${energy !== undefined ? `<rect x="-18" y="9" width="36" height="6" rx="3" fill="${INK}"/><rect x="-17" y="10" width="${(34 * energy / 100).toFixed(1)}" height="4" rx="2" fill="${energy >= 75 ? '#4fd67e' : energy > 55 ? '#ffc62e' : '#ff5a45'}"/>` : ''}${name ? `<text class="nm" y="${energy !== undefined ? 29 : 24}" text-anchor="middle">${esc(p.last)}</text>` : ''}`;
}
// ---------- Spielfeld: 400 x 200 Einheiten, in Perspektive ----------
const ATT = { LA: [372, 14], RL: [288, 42], RM: [274, 100], RR: [288, 158], RA: [372, 186], KR: [314, 118] };
const DEF = { '6-0': [[366, 38], [345, 60], [333, 86], [333, 116], [345, 142], [366, 164]], '5-1': [[366, 38], [342, 64], [333, 100], [296, 98], [342, 138], [366, 164]], '3-2-1': [[362, 44], [312, 62], [333, 100], [286, 100], [312, 138], [362, 156]] };
const arc = (cx, cy, r, a, b) => Array.from({ length: 13 }, (_, i) => { const w = (a + (b - a) * i / 12) * Math.PI / 180; return [cx + r * Math.cos(w), cy + r * Math.sin(w)]; });
// proj bildet Feldkoordinaten (400 x 200) auf den Schirm ab: flach oder in Perspektive
function field(proj) {
  const P = (pts, close) => 'M' + pts.map(([x, y]) => proj(x, y).slice(0, 2).map(v => v.toFixed(1)).join(' ')).join('L') + (close ? 'Z' : ''), both = f => f(p => p) + f(p => p.map(([x, y]) => [400 - x, 200 - y]));
  return `<path class="floor" d="${P([[-16, -12], [416, -12], [416, 212], [-16, 212]], 1)}"/><path class="play" d="${P([[0, 0], [400, 0], [400, 200], [0, 200]], 1)}"/>${both(m => `<path class="zone" d="${P(m([...arc(400, 85, 60, 270, 180), ...arc(400, 115, 60, 180, 90)]), 1)}"/><path class="dash" d="${P(m([[385, 0], ...arc(400, 85, 90, 251, 180), ...arc(400, 115, 90, 180, 109), [385, 200]]))}"/><path class="mark" d="${P(m([[330, 95], [330, 105]]))}"/>`)}<path class="mark" d="${P([[200, 0], [200, 200]])}"/>`;
}
// Tor mit Netz in Perspektive
function goal(proj, side) {
  const x0 = side ? 400 : 0, x1 = side ? 414 : -14, H = 54, a = proj(x0, 80), b = proj(x0, 120), c = proj(x1, 83), d = proj(x1, 117), up = (q, z = 1) => [q[0], q[1] - H * q[2] * z], P = (...l) => 'M' + l.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L'), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let net = ''; for (let i = 0; i <= 6; i++) { const t = i / 6; net += P(mix(c, d, t), mix(up(c, .8), up(d, .8), t), mix(up(a), up(b), t)); net += P(mix(c, up(c, .8), t), mix(d, up(d, .8), t)) + P(mix(b, up(b), t), mix(d, up(d, .8), t)) + P(mix(a, up(a), t), mix(c, up(c, .8), t)); }
  const bar = P(a, up(a), up(b), b); return `<path d="${net}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><path d="${bar}" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="${bar}" fill="none" stroke="#fff" stroke-width="5.500" stroke-linejoin="round"/><path d="${bar}" fill="none" stroke="#d8261c" stroke-width="5.500" stroke-dasharray="9 9" stroke-linejoin="round"/>`;
}
const seats = (fill, wall, rows) => { const R = []; for (let r = 0; r < rows; r++) { const y = wall - (rows - r) * 20, one = []; for (let i = 0; i < 24; i++) { const x = i * 25 + (r % 2) * 12, q = (i * 13 + r * 29) % 7, c = ['#59606e', '#7b5a52', '#4a5a4e', '#8a7a5c', '#5a4a66'][(i * 7 + r * 5) % 5];
  one.push(`<path d="M${x + 1} ${y + 22}V${y + 9}Q${x + 2} ${y + 5} ${x + 6} ${y + 5}H${x + 17}Q${x + 21} ${y + 5} ${x + 22} ${y + 9}V${y + 22}Z" fill="var(--seat)"/>`); if (fill && q !== 3) one.push(`<path d="M${x} ${y + 21}Q${x + 1} ${y + 6} ${x + 11.5} ${y + 6}T${x + 23} ${y + 21}Z" fill="${q < 3 ? 'var(--fan)' : c}"/><circle cx="${x + 11.5}" cy="${y}" r="6" fill="${SKIN[(i + r * 2) % 5]}"/>`); }
  R.push(`<g class="row r${r % 3}"><g id="s${r}">${one.join('')}</g><use href="#s${r}" x="600"/></g><path d="M0 ${y + 21}H1200V${y + 27}H0Z" fill="#00000038"/>`); } return R.join(''); };
// Wand je Ausstattung: 0 Schulsporthalle, 1 Sporthalle, 2 Arena
const wall_ = (a, match, top, wall, low, day) => {
  const win = (y, h) => [0, 1, 2, 3, 4, 5].map(i => `<rect x="${i * 200 + 14}" y="${y}" width="172" height="${h}" fill="${match ? '#151a2b' : 'url(#sky)'}" stroke="${a ? '#5d6670' : '#4a3022'}" stroke-width="6"/><path d="M${i * 200 + 100} ${y}v${h}" stroke="${a ? '#5d6670' : '#4a3022'}" stroke-width="5"/>`).join('');
  if (a === 2) return `<rect width="1200" height="${wall + 40}" fill="${match ? '#11131d' : '#2c3140'}"/><path d="M0 ${top - 26}H1200M0 ${top - 44}H1200${Array.from({ length: 31 }, (_, i) => `M${i * 40} ${top - 44}l20 18l20 -18`).join('')}" stroke="#7d8798" stroke-width="3" fill="none"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${60 + i * 120 - 13} ${top - 24}h26l-5 14h-16Z" fill="#e8edf5"/>`).join('')}`;
  return `<rect width="1200" height="${wall + 40}" fill="${a ? (match ? '#4b525b' : '#cfd4d6') : match ? '#4a3021' : '#b98352'}"/><path d="${Array.from({ length: a ? 20 : 60 }, (_, i) => `M${i * (a ? 60 : 20) + 10} 0V${wall}`).join('')}" stroke="#0002" stroke-width="2"/>${low ? '' : win(top - 74, 52)}${a ? `<rect y="${top - 16}" width="1200" height="12" fill="var(--fan)"/>` : `<path d="${[90, 990].map(x => `M${x} ${top - 14}V${wall}M${x + 60} ${top - 14}V${wall}M${x + 120} ${top - 14}V${wall}${[0, 1, 2, 3, 4, 5].map(i => `M${x} ${top - 6 + i * 13}H${x + 120}`).join('')}`).join('')}" stroke="#6b4427" stroke-width="5"/>`}`;
};
// day: Wochentag, voll: Zuschauer da, rows/a: Ausbau der Halle, owner: Heimverein, ad: Werbepartner, works: Baustelle
export function hall({ day = 0, voll = day === 5, rows = 2, a = 0, owner, ad, works, inner = '', proj = WIDE }) {
  const eve = voll ? 0 : [.05, .1, .05, .16, .12, .05, .3][day], low = proj !== WIDE, top = low ? 68 : 130, wall = top + 100, names = [owner.name, voll ? owner.hall : ad || owner.short], led = a === 2, seat = `color-mix(in srgb, ${esc(owner.color)} 62%, #4a3a36)`;
  return `<svg class="hall${voll ? ' voll' : ''}" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="--fan:${esc(owner.color)};--fink:${esc(owner.ink)};--seat:${voll ? '#3b3334' : seat}"><defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe6" stop-opacity=".3"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></linearGradient><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${day === 3 || day === 4 ? '#f2b98a' : '#a9d4ea'}"/><stop offset="1" stop-color="#eaf4f6"/></linearGradient></defs>
    ${wall_(a, voll, top, wall, low, day)}<rect y="${wall - rows * 20 - 10}" width="1200" height="${rows * 20 + 20}" fill="${voll ? '#221a1a' : a ? '#565d66' : '#6d5142'}"/>${seats(voll, wall, rows)}${works ? `<g class="bau"><path d="${[0, 1, 2, 3, 4, 5].map(i => `M${400 + i * 80} ${wall}V${wall - rows * 20 - 54}`).join('')}M400 ${wall - rows * 20 - 50}H800M400 ${wall - rows * 20 - 18}H800M400 ${wall - rows * 20 - 50}L480 ${wall - rows * 20 - 18}M720 ${wall - rows * 20 - 18}L800 ${wall - rows * 20 - 50}" fill="none" stroke="#d9a520" stroke-width="5"/><path d="M400 ${wall - rows * 20 - 16}H800" stroke="#8a5a2c" stroke-width="7"/></g>` : ''}
    <rect y="${wall}" width="1200" height="${low ? 26 : 34}" fill="${led ? '#0b0d14' : 'var(--fan)'}"/><rect y="${wall + (low ? 22 : 29)}" width="1200" height="5" fill="${led ? 'var(--fan)' : '#0005'}"/><g class="ads${led ? ' ledad' : ''}" font-size="${low ? 17 : 22}">${(a ? [150, 450, 750, 1050] : [450, 750]).map((x, i) => `<text x="${x}" y="${wall + (low ? 18 : 24)}">${esc(names[i % 2])}</text>`).join('')}</g>
    <rect y="${wall + (low ? 26 : 34)}" width="1200" height="640" fill="#1b5f8d"/><path d="${Array.from({ length: 14 }, (_, i) => `M0 ${wall + 40 + i * i * 2.6 + i * 10}H1200`).join('')}" stroke="#fff" stroke-opacity=".05" stroke-width="2"/>${low ? '' : field(proj) + goals(proj)}${voll && a ? '<g class="beams"><path d="M150 0H220L430 720H-160Z" fill="url(#beam)"/><path d="M980 0H1050L1360 720H770Z" fill="url(#beam)"/></g>' : voll ? '' : '<path d="M120 40L320 40L700 720H380Z M720 40L920 40L1300 720H980Z" fill="#fff" opacity=".08"/>'}${inner}
    <rect class="shade" width="1200" height="720" fill="#160c14" opacity="${eve}"/></svg>`;
}
export const goals = proj => `<g class="netz" id="n0">${goal(proj, 0)}</g><g class="netz" id="n1">${goal(proj, 1)}</g>`;
// Feld so breit, dass beide Tore zwischen den Kästen Platz haben, egal wie der Bildschirm geschnitten ist
export const gameCam = ratio => { const vis = Math.min(1200, 720 / ratio); return cam(204, 366, Math.min(770, 2 * (vis * .31 - 20) / .92), .34); };
// Was an welchem Tag in der Halle passiert. line: Startsieben nach Position, L: Trikotfarben
export function people(day, line, L) {
  const put = (p, x, y, k, o) => (p ? `<g class="hero" data-p="${esc(p.id)}" transform="translate(${x} ${y}) scale(${k})">${man(p, L, o)}</g>` : ''), row = [['LA', 345, 470, 1.08], ['RA', 855, 470, 1.08], ['RL', 430, 480, 1.14], ['RR', 770, 480, 1.14], ['RM', 515, 490, 1.2], ['KR', 685, 490, 1.2], ['TW', 600, 500, 1.28]].map(x => [...x, 'ruhe']);
  const sc = [[['LA', 430, 420, .85, 'lauf'], ['RL', 535, 440, .92, 'lauf'], ['RM', 645, 462, 1, 'lauf'], ['KR', 760, 486, 1.08, 'lauf']], [['TW', 850, 430, .95, 'tor'], ['LA', 660, 380, .8, 'lauf'], ['RM', 540, 470, 1.05, 'wurf'], ['RL', 440, 415, .9, 'lauf'], ['KR', 740, 480, 1.05, 'abwehr'], ['RR', 430, 540, 1.2, 'ruhe']], [['TW', 480, 410, .85, 'ruhe'], ['KR', 760, 420, .9, 'ruhe']], [['RL', 435, 430, .95, 'abwehr'], ['KR', 530, 422, .92, 'abwehr'], ['RM', 625, 422, .92, 'abwehr'], ['RR', 720, 430, .95, 'abwehr'], ['RA', 500, 512, 1.15, 'wurf'], ['LA', 700, 512, 1.15, 'lauf']], [['TW', 435, 420, .92, 'ruhe'], ['LA', 500, 412, .9, 'ruhe'], ['RL', 565, 420, .92, 'ruhe'], ['RM', 630, 412, .9, 'ruhe'], ['RR', 695, 420, .92, 'ruhe'], ['RA', 760, 412, .9, 'ruhe'], ['KR', 825, 420, .92, 'ruhe']], row, []][day];
  const board = day === 4 ? `<g transform="translate(630 300)"><rect x="-96" y="-76" width="192" height="92" fill="#2f7560" stroke="#d9d4c7" stroke-width="7"/><path d="M-80 -30H80M-20 -62A40 40 0 0 0 -20 2" fill="none" stroke="#fff" stroke-width="2.500"/><g fill="#ffd93b">${[[-60, -48], [-52, -14], [10, -50], [30, -10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g><path d="M-50 -46Q-20 -60 4 -51" fill="none" stroke="#ffd93b" stroke-width="3"/></g>` : '';
  return board + sc.sort((a, b) => a[2] - b[2]).map(([s, x, y, k, pose]) => put(line[s], x, y, k, { pose, face: x > 600 && day !== 1 ? -1 : 1 })).join('');
}
// Aufstellung von hinten gesehen, zum Antippen
export function lineup(line, L, fresh, sel) {
  const P = { TW: [420, 575, .9], LA: [385, 352, .72], RL: [480, 470, .84], RM: [600, 535, .92], RR: [720, 470, .84], RA: [815, 352, .72], KR: [600, 376, .76] };
  return Object.keys(P).sort((a, b) => P[a][1] - P[b][1]).map(s => { const p = line[s], [x, y, k] = P[s]; return p ? `<g class="hero" data-sw="${esc(p.id)}" transform="translate(${x} ${y}) scale(${k})">${man(p, L, { cur: sel === p.id, energy: fresh(p), name: 1 })}</g>` : ''; }).join('');
}

// ---------- Laufendes Spiel ----------
let made = {}, view = null, swapped = false, shooter = null;
export const toRight = side => (side === 'home') !== swapped;
const flip = ([x, y], s) => (toRight(s) ? [x, y] : [400 - x, 200 - y]), NS = 'http://www.w3.org/2000/svg';
export function resetCourt() { made = {}; swapped = false; shooter = null; }
export function setHalf(h) { swapped = h === 2; }
export function mountCourt(el, ratio) { made = {}; const proj = gameCam(ratio); view = { el, proj }; el.innerHTML = `${field(proj)}${goals(proj)}<g class="toks"></g><g class="ball"><ellipse class="bs" cx="2" cy="2" rx="7" ry="3"/><circle cy="-6" r="6.500"/><path d="M-6 -7Q0 -3 6 -7M-1 -12Q2 -6 -1 0"/></g>`; }
export function drawCourt(m, att, pick) {
  if (!view?.el.isConnected) return; const A = m[att], d = att === 'home' ? 'away' : 'home', O = m[d], af = Object.fromEntries(m.field(A)), df = m.defenders(O), all = [];
  for (const s of FIELD) all.push([att + s, af[s], A, flip(ATT[s], att), shooter === s ? 'wurf' : 'lauf']); FIELD.forEach((s, i) => all.push([d + s, df[i]?.[1], O, flip(DEF[O.tac.def][i], att), 'abwehr']));
  all.push([att + 'TW', m.keeper(A), A, flip(A.tac.seven ? [300, 74] : [14, 100], att), 'ruhe'], [d + 'TW', m.keeper(O), O, flip([386, 100], att), 'tor']);
  const G = view.el.querySelector('.toks');
  for (const [k, p, T, [x, y], pose] of all) {
    let e = made[k]; if (!e) { e = made[k] = document.createElementNS(NS, 'g'); G.append(e); }
    e.style.opacity = p ? 1 : 0; if (!p) continue; const [a, b, s] = view.proj(x, y), mine = T.key === m.user, face = toRight(att) === (T === A) ? 1 : -1, key = `${p.id}${Math.round(p.energy / 5)}${pick === p.id}${pose}${face}`; e.style.transform = `translate(${a}px,${b}px) scale(${s})`; e._y = b;
    if (e._k !== key) { e._k = key; e.innerHTML = `<g transform="scale(.7)">${man(p, T.look, { cur: pick === p.id, pose, face, energy: mine ? p.energy : undefined })}</g>`; e.setAttribute('class', mine ? 'tok mine' : 'tok'); if (mine) e.dataset.fp = p.id; else delete e.dataset.fp; }
  }
  [...G.children].sort((a, b) => a._y - b._y).forEach((e, i) => { if (G.children[i] !== e) G.insertBefore(e, G.children[i]); });
}
export function ballTo(m, side, slot, res, pick) {
  shooter = !res && ATT[slot] && slot !== 'RM' ? slot : null; drawCourt(m, side, pick); const b = view?.el.isConnected && view.el.querySelector('.ball'); if (!b) return;
  b.style.opacity = shooter ? 0 : 1; const p = res === 'goal' ? [407, 91] : res === 'save' ? [384, 97] : res === 'miss' ? [408, 66] : res === 'block' ? [325, 92] : slot === 'sieben' ? [330, 100] : ATT[slot] ? [ATT[slot][0] + 9, ATT[slot][1] + 3] : [283, 103];
  const [x, y, s] = view.proj(...flip(p, side)); b.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  if (res === 'goal') { const n = view.el.querySelector(toRight(side) ? '#n1' : '#n0'); n.classList.remove('an'); void n.getBoundingClientRect(); n.classList.add('an'); }
}
