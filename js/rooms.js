// Der aufgeschnittene Anbau mit vier Räumen und je vier Ausbaustufen. Jeder Raum 420 x 214, Boden bei y = 196. Zeigt nur und rechnet nichts.
import { man } from './hall.js';
import { esc } from './stage.js';
const I = '#1b1315', r = (x, y, w, h, f, o = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o}" fill="${f}" stroke="${I}" stroke-width="2.200"/>`, p = (d, f = 'none', w = 2.2, s = I) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" stroke="${I}" stroke-width="2.200"/>`, F = 196;
const disc = (x, y, q = 11) => c(x, y, q, '#33363d') + c(x, y, 3, '#b9bfc4');
export const ROOM = {
  geraete: { n: 'Trainingsgeräte', wall: ['#a89f93', '#c3c7c4', '#cfd6d8', '#dbe4e6'], next: ['Hantelbank', 'Laufbänder', 'Kraftstation und Spiegelwand'], eff: ['Noch kein Vorteil.', 'Spieler entwickeln sich 20 % schneller.', 'Spieler entwickeln sich 40 % schneller.', 'Spieler entwickeln sich 60 % schneller.'],
    draw: [
      [() => p(`M18 ${F}L30 ${F - 9}H112L100 ${F}Z`, '#6f8a5a') + p(`M128 ${F - 7}H152`, 'none', 5) + disc(128, F - 9, 8) + disc(152, F - 9, 8) + p(`M166 ${F - 7}H186`, 'none', 5) + disc(166, F - 8, 7) + disc(186, F - 8, 7)],
      [() => p(`M36 ${F}V${F - 26}M110 ${F}V${F - 26}`, 'none', 6) + r(24, F - 36, 98, 11, '#b3301c', 4) + p(`M44 ${F}V${F - 72}M36 ${F - 66}H92`, 'none', 5) + disc(30, F - 66, 16) + disc(96, F - 66, 16)],
      [() => [186, 252].map(x => p(`M${x} ${F}H${x + 58}L${x + 58} ${F - 9}H${x}Z`, '#33363d') + p(`M${x + 50} ${F - 9}L${x + 54} ${F - 62}H${x + 38}`, 'none', 5) + r(x + 34, F - 76, 24, 15, '#2f8df6', 3)).join('')],
      [() => r(322, F - 122, 84, 122, '#8d969c', 3) + r(332, F - 112, 64, 112, '#4a525a') + p(`M348 ${F - 112}V${F - 58}M380 ${F - 112}V${F - 58}`, 'none', 2.5, '#fff') + p(`M340 ${F - 58}H388`, 'none', 5, '#fff') + r(350, F - 40, 28, 40, '#ffd93b') + r(18, 44, 150, 62, '#cfeaf5', 2) + p('M34 98L74 52M60 98L92 60', 'none', 3, '#fff')],
    ] },
  physio: { n: 'Physiotherapie', wall: ['#9fa79a', '#cfe0d8', '#d9e9e2', '#e3f1ec'], next: ['Behandlungsraum', 'Eistonne', 'Reha mit Becken'], eff: ['Noch kein Vorteil.', 'Etwas mehr Erholung, etwas weniger und kürzere Verletzungen.', 'Mehr Erholung, weniger und kürzere Verletzungen.', 'Viel Erholung, seltene und kurze Verletzungen.'],
    draw: [
      [() => p(`M34 ${F}L74 ${F - 28}M74 ${F}L34 ${F - 28}M96 ${F}L136 ${F - 28}M136 ${F}L96 ${F - 28}`, 'none', 3.5) + r(22, F - 36, 126, 9, '#8a7a5c', 3), 1],
      [() => r(30, F - 28, 12, 28, '#fff') + r(128, F - 28, 12, 28, '#fff') + r(20, F - 40, 130, 13, '#2f9e8f', 5) + r(24, 48, 44, 40, '#fff', 3) + p('M46 56V80M34 68H58', 'none', 7, '#d8261c')],
      [() => p(`M210 ${F - 58}H270L264 ${F}H216Z`, '#a8743f') + p(`M212 ${F - 40}H268M214 ${F - 16}H266`, 'none', 4, '#5a6068') + p(`M214 ${F - 58}Q226 ${F - 68} 240 ${F - 60}T266 ${F - 58}Z`, '#d8f3ff')],
      [() => r(290, F - 44, 118, 44, '#eef4f6', 4) + p(`M297 ${F - 36}Q312 ${F - 42} 326 ${F - 36}T356 ${F - 36}T386 ${F - 36}T401 ${F - 36}V${F - 5}H297Z`, '#58bfe6') + p(`M394 ${F - 44}V${F - 74}H380V${F - 44}M380 ${F - 62}H394`, 'none', 4, '#b9bfc4')],
    ] },
  jugend: { n: 'Jugendzentrum', wall: ['#a3937f', '#d9cba9', '#e2d6b6', '#ebe0c2'], next: ['Umkleide und Taktiktafel', 'Eigenes kleines Feld', 'Aufenthaltsraum'], eff: ['Noch kein Vorteil.', 'Die A-Jugend lernt 15 % schneller, im Sommer kommen bessere Talente.', 'Die A-Jugend lernt 30 % schneller, im Sommer kommen noch bessere Talente.', 'Die A-Jugend lernt 45 % schneller, im Sommer kommen die besten Talente.'],
    draw: [
      [() => p(`M58 78L40 120Q40 146 62 146Q86 146 84 120Z`, '#ffffff55') + c(54, 130, 9, '#ffd93b') + c(70, 128, 9, '#ff7a1a') + c(62, 113, 9, '#ffd93b') + r(100, F - 30, 40, 30, '#b98a55') + r(108, F - 54, 32, 24, '#c99c66'), 1],
      [() => r(122, 56, 88, 56, '#2f7560', 2) + p('M132 84H200M150 62A24 24 0 0 0 150 106', 'none', 2, '#fff') + c(172, 74, 4, '#ffd93b') + c(188, 96, 4, '#ffd93b') + r(124, F - 26, 84, 8, '#a8743f') + p(`M134 ${F}V${F - 18}M198 ${F}V${F - 18}`, 'none', 4)],
      [() => p(`M232 ${F}L246 ${F - 9}H412V${F}Z`, '#2b87c2') + p(`M352 ${F}Q356 ${F - 8} 372 ${F - 9}H412V${F}Z`, '#ea7a3c') + p(`M396 ${F - 4}V${F - 72}H408`, 'none', 7) + p(`M396 ${F - 4}V${F - 72}H408`, 'none', 4, '#fff') + p(`M396 ${F - 4}V${F - 72}`, 'none', 4, '#d8261c').replace('/>', ' stroke-dasharray="8 9"/>')],
      [() => p(`M18 ${F}V${F - 44}Q18 ${F - 54} 28 ${F - 54}H92Q102 ${F - 54} 102 ${F - 44}V${F}Z`, '#d8503c') + r(26, F - 26, 68, 14, '#e8705c', 4) + r(28, 50, 66, 40, '#14202b', 3) + p('M36 80Q50 58 62 72T86 62', 'none', 2.500, '#4fd67e')],
    ] },
  kabine: { n: 'Kabinen', wall: ['#9d8f86', '#c9c3ba', '#d5d1ca', '#33292a'], next: ['Neue Spinde', 'Besprechungsecke', 'Profikabine'], eff: ['Noch kein Vorteil.', '2 % mehr Erholung je Woche, neue Spieler verlangen 3 % weniger Gehalt.', '4 % mehr Erholung je Woche, neue Spieler verlangen 6 % weniger Gehalt.', '6 % mehr Erholung je Woche, neue Spieler verlangen 9 % weniger Gehalt.'],
    draw: [
      [() => p('M20 70H210', 'none', 6, '#6b4423') + [36, 82, 128, 174].map(x => p(`M${x} 72V80M${x - 13} 84L${x} 78L${x + 13} 84L${x + 9} 118H${x - 9}Z`, 'var(--club)')).join('') + r(18, F - 26, 196, 9, '#8a5a2c') + p(`M34 ${F}V${F - 17}M198 ${F}V${F - 17}`, 'none', 5), 1],
      [() => [18, 66, 114, 162].map(x => r(x, 58, 46, F - 58, 'var(--club)') + r(x + 6, 66, 34, 80, '#0004') + p(`M${x + 12} 74H${x + 34}`, 'none', 3, '#fff')).join('') + r(18, F - 28, 190, 10, '#e8d7b8')],
      [() => r(262, 56, 112, 62, '#14202b', 3) + p('M274 88H362M296 62A28 28 0 0 0 296 112', 'none', 2, '#58bfe6') + c(322, 76, 5, '#ffd93b') + c(344, 98, 5, '#ff5a45') + r(270, F - 36, 104, 8, '#a8743f') + p(`M284 ${F}V${F - 28}M360 ${F}V${F - 28}`, 'none', 4)],
      [() => p('M14 40H406', 'none', 7, '#fff6c4') + p(`M222 ${F}L236 ${F - 8}H400L386 ${F}Z`, 'var(--club)') + r(384, F - 76, 26, 76, '#dfe5e8', 3) + r(389, F - 70, 16, 30, '#58bfe6')],
    ] },
};
function room(k, lv, { bau, ahead, people }) {
  const R = ROOM[k], low = lv === 0, set = R.draw.map(([f, tmp], i) => (i <= lv && !(tmp && lv > 0) ? f() : '')).join(''), nx = lv < 3 && !bau && ahead ? `<g class="ahead">${R.draw[lv + 1][0]()}</g>` : '';
  return `<rect width="420" height="214" fill="${R.wall[lv]}"/>${low ? '<path d="M236 52L248 70L240 84L254 102M330 120L342 108L352 116" fill="none" stroke="#0005" stroke-width="2.500"/>' : `<rect y="150" width="420" height="46" fill="#0001"/>`}<path d="M300 0V14" stroke="${I}" stroke-width="3"/>${low ? c(300, 20, 7, '#ffe98f') : r(255, 12, 90, 8, '#fffbe0', 3)}<rect y="${F}" width="420" height="18" fill="${['#6d5142', '#8a6a4f', '#a5805c', '#b98f66'][lv]}"/><path d="M0 ${F}H420" stroke="${I}" stroke-width="2.500"/>${set}${people}${nx}
    ${bau ? `<g><path d="M236 24H404V${F}H236Z" fill="#dfe9ee" opacity=".82" stroke="${I}" stroke-width="2.200"/><path d="M270 24V${F}M320 24V${F}M366 24V${F}" stroke="#a9bac2" stroke-width="3"/>${p(`M250 ${F}L274 60M286 ${F}L274 60M255 ${F - 26}H281M261 ${F - 56}H279M266 ${F - 86}H277`, 'none', 5, '#d9a520')}${bau}</g>` : ''}`;
}

const POS = { geraete: [16, 40], physio: [446, 40], jugend: [16, 266], kabine: [446, 266] }, CL = { color: '#e8e4da', ink: '#1b1315' }, WHITE = { color: '#fff', ink: '#d8261c' };
// fit, hurt, kids: Spieler; look: Trikot; staff: { physio, jugend } mit Mitarbeiter oder null
function crew(k, lv, { fit, hurt, kids, look, staff }) {
  const f = (p, x, y, o = {}, kit = look, z = .8) => (p ? `<g transform="translate(${x} ${y}) scale(${z})"><g class="${o.pose === 'lauf' ? 'hop' : ''}">${man(p, kit, o)}</g></g>` : ''), kid = (i, x, y, o) => f(kids[i] && { ...kids[i], nr: kids[i].nr || '' }, x, y, o, look, .68);
  const who = (x, face, kit) => (staff[k] ? f({ id: staff[k].id, nr: '', pos: 'RM', age: staff[k].age || 40, last: '' }, x, 194, { face }, kit) : `<g class="nie"><path d="M${x - 17} 190V152Q${x - 22} 122 ${x} 122T${x + 17} 152V190Z"/><circle cx="${x}" cy="108" r="13"/></g>`);
  if (k === 'geraete') return f(fit[0], 148, 194, { pose: lv ? 'halt' : 'ruhe' }) + (lv > 1 ? f(fit[1], 212, 186, { pose: 'lauf' }) : '') + (lv > 2 ? f(fit[2], 292, 194, { pose: 'halt' }) : '');
  if (k === 'physio') return (hurt[0] ? `<g transform="translate(138 ${lv ? 142 : 146}) rotate(-90) scale(.8)">${man(hurt[0], look)}</g>` : '') + (hurt[1] ? (lv > 1 ? f(hurt[1], 240, 176, {}, look, .72) + '<path d="M210 138H270L264 196H216Z" fill="#a8743f" stroke="#1b1315" stroke-width="2.200"/><path d="M212 156H268M214 180H266" stroke="#5a6068" stroke-width="4"/>' : f(hurt[1], 232, 194)) : '') + who(176, -1, WHITE);
  if (k === 'jugend') return (lv > 1 ? kid(0, 336, 193, { pose: 'wurf' }) + kid(1, 280, 194, { pose: 'lauf' }) : kid(0, 270, 194) + kid(1, 316, 194)) + kid(2, lv > 2 ? 116 : 60, 194) + who(226, 1, CL);
  return f(fit[3], 66, 194) + f(fit[4], 158, 194) + (lv > 1 ? f({ id: 'coach', nr: '', pos: 'RM', age: 52, last: '' }, 246, 194, {}, CL) + f(fit[5], 390, 194, { face: -1 }) : '');
}
const worker = `<g transform="translate(338 194) scale(.8)"><g class="hop">${man({ id: 'bau', nr: '', pos: 'RM', age: 35, last: '' }, { color: '#ff7a1a', ink: '#fff' }, { pose: 'wurf', ball: false })}<path d="M-17 -108Q0 -132 17 -108Z" fill="#ffd93b" stroke="#1b1315" stroke-width="2.200"/></g></g>`;
export function house({ sel, level, busy, ...ctx }) {
  return `<div class="haus"><svg viewBox="0 0 882 512" role="group" aria-label="Der Anbau mit vier Räumen"><path d="M0 34L30 6H852L882 34Z" fill="#7a2f28" stroke="#1b1315" stroke-width="3"/><rect y="490" width="882" height="22" fill="#4a5a3a"/><rect x="4" y="30" width="874" height="462" fill="#54443f" stroke="#1b1315" stroke-width="3"/>${Object.entries(POS).map(([k, [x, y]]) => { const l = level(k), w = busy(k), on = k === sel; return `<g class="zi${on ? ' on' : ''}" id="z-${k}" data-act="room" data-v="${k}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(ROOM[k].n)}, Stufe ${l} von 3${w ? ', im Bau' : ''}" transform="translate(${x} ${y})">${room(k, l, { bau: w ? worker : '', ahead: on, people: crew(k, l, ctx) })}<rect class="rahm" width="420" height="214"/><g transform="translate(8 8)"><rect class="sch" width="196" height="28" rx="6"/><text class="scht" x="10" y="21">${ROOM[k].n}</text>${[0, 1, 2].map(i => `<rect x="${144 + i * 16}" y="8" width="12" height="12" rx="2" class="pip${i < l ? ' voll' : i === l && w ? ' bau' : ''}"/>`).join('')}</g></g>`; }).join('')}</svg></div>`;
}
