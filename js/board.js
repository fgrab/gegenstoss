// Die Taktiktafel: links die eigene Abwehr, rechts der eigene Angriff. Feld 400 x 200, zeigt nur und rechnet nichts.
import { man } from './hall.js';
import { readable } from './crest.js';
import { esc, calm } from './stage.js';
const SL = ['LA', 'RL', 'RM', 'KR', 'RR', 'RA'];
const ATT = { LA: [372, 14], RL: [288, 42], RM: [274, 100], RR: [288, 158], RA: [372, 184], KR: [314, 120] };
const DEF = { '6-0': [[34, 34], [55, 58], [67, 86], [67, 116], [55, 143], [34, 164]], '5-1': [[34, 34], [58, 62], [67, 100], [106, 100], [58, 138], [34, 164]], '3-2-1': [[38, 40], [88, 58], [67, 100], [116, 100], [88, 142], [38, 158]] };
const ZON = { '6-0': ['offen', 'dicht', 'normal'], '5-1': ['normal', 'normal', 'normal'], '3-2-1': ['dicht', 'offen', 'offen'] }, ZF = { offen: ['#ff3b1f', .62], dicht: ['#0b2f4c', .6], normal: ['#fff', 0] };
const half = m => `<g ${m ? 'transform="translate(400 0) scale(-1 1)"' : ''}><path d="M0 25A60 60 0 0 1 60 85V115A60 60 0 0 1 0 175Z" fill="#ea7a3c" stroke="#fff" stroke-width="2"/><path d="M16 0A90 90 0 0 1 90 85V115A90 90 0 0 1 16 200" fill="none" stroke="#fff" stroke-width="1.600" stroke-dasharray="7 5"/><path d="M70 96V104" stroke="#fff" stroke-width="2"/><rect x="-8" y="80" width="8" height="40" fill="none" stroke="#fff" stroke-width="2"/><rect x="-1.500" y="80" width="3" height="40" fill="#d8261c"/></g>`;
const REF = { color: '#1b1315', ink: '#1b1315' }, RP = { id: 'ref', nr: '', pos: 'RM', age: 41, last: '' };
export const danger = o => SL.filter(s => s !== 'KR').sort((x, y) => o.by[o.line[y]].att - o.by[o.line[x]].att).slice(0, 2).map(s => o.by[o.line[s]]);
// me, op: Vereine; H: eigene Seite aus der Engine; o: Seite des Gegners oder null; ex: siebter Feldspieler
export function board({ me, op, H, o, tac, sel, ex }) {
  const A = s => H.by[H.line[s]], O = s => o.by[o.line[s]], z = ZON[tac.def], [r, k, a] = z, D = DEF[tac.def], n = { ruhig: 1, normal: 2, hoch: 3 }[tac.tempo], len = { ruhig: 24, normal: 38, hoch: 50 }[tac.tempo], ys = [[100], [66, 134], [46, 100, 154]][n - 1], top = o ? danger(o) : [], sv = tac.sevenMode;
  const mag = (key, p, [x, y], t, q = {}) => `<g class="mg${sel && sel === q.s ? ' sel' : ''}" data-id="${key}" ${q.s ? `id="mg-${key}" data-act="mag" data-v="${q.s}" role="button" tabindex="0" aria-label="${esc(p.last)}, ${q.s}"` : 'style="cursor:default"'} transform="translate(${x} ${y})" opacity="${q.op ?? 1}"><ellipse cx="1" cy="2" rx="9.500" ry="9.500" fill="#0006"/><circle class="r" r="9" fill="${esc(q.c || t.color)}" stroke="${q.rot ? '#ff3b1f' : '#fff'}" stroke-width="${q.rot ? 3 : 1.6}" ${q.dash ? 'stroke-dasharray="3 2"' : ''}/><text class="n" y="3.200" style="fill:${esc(q.i || t.ink)}">${p.nr}</text>${q.name === 0 ? '' : `<text class="t" y="17.500">${esc(p.last)}</text>`}${q.duo ? '<g transform="translate(9 -8)"><circle r="5" fill="#ffd93b" stroke="#1b1315"/><path d="M-3 -1H2.500L1 -2.500M3 1H-2.500L-1 2.500" fill="none" stroke="#1b1315" stroke-width="1.100"/></g>' : ''}</g>`;
  const lab = (x, y, t, v) => (v === 'normal' ? '' : `<text class="zl" x="${x}" y="${y}">${t}<tspan x="${x}" dy="9.500" ${v === 'offen' ? 'class="off"' : ''}>${v}</tspan></text>`), black = { c: '#1b1315', i: '#fff' };
  const card = { fair: '', normal: '<rect x="-37" y="-126" width="15" height="21" fill="#ffd93b" stroke="#1b1315" stroke-width="2.200"/>', hart: '<g transform="translate(-52 -134)"><rect width="42" height="28" rx="5" fill="#d8261c" stroke="#fff" stroke-width="2"/><text x="21" y="21" style="font-size:20px">2 Min</text></g>' }[tac.hard];
  return `<svg viewBox="-14 -7 428 216" role="group" aria-label="Taktiktafel"><rect width="400" height="200" fill="#2b87c2" stroke="#fff" stroke-width="2"/>${half(0)}${half(1)}<path d="M200 0V200" stroke="#fff" stroke-width="2"/>
    <ellipse class="zn" cx="158" cy="100" rx="34" ry="78" fill="${ZF[r][0]}" opacity="${ZF[r][1] * .8}"/><path class="zn" d="M52 48Q82 74 82 100T52 152Q64 126 64 100T52 48Z" fill="${ZF[k][0]}" opacity="${ZF[k][1]}" stroke="${ZF[k][0]}" stroke-width="8" stroke-linejoin="round"/>${[14, 186].map(y => `<ellipse class="zn" cx="24" cy="${y}" rx="24" ry="13" fill="${ZF[a][0]}" opacity="${ZF[a][1]}"/>`).join('')}
    ${lab(168, o ? 66 : 96, 'Rückraum', r)}${lab(37, 97, 'Kreis', k)}${a === 'normal' ? '' : lab(o ? 52 : 24, 11, 'Außen', a) + lab(o ? 52 : 24, 183, 'Außen', a)}
    ${ys.map(y => `<path class="pf ${tac.tempo}" d="M${258 - len} ${y}H258"/><path d="M252 ${y - 6}L260 ${y}L252 ${y + 6}" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
    <g transform="translate(200 196) scale(.42)">${man(RP, REF, { pose: tac.hard === 'fair' ? 'ruhe' : 'wurf', ball: false })}${card}</g>
    ${o ? SL.map(s => { const [, y] = ATT[s], hot = top.includes(O(s)); return mag(`o${s}`, O(s), s === 'KR' ? [87, 100] : [['LA', 'RA'].includes(s) ? 16 : s === 'RM' ? 152 : 138, 200 - y], op, { ...black, rot: hot, name: hot ? 1 : 0 }); }).join('') + [[366, 38], [345, 60], [333, 84], [333, 112], [345, 142], [366, 162]].map((q, i) => mag(`v${i}`, O(SL[i]), q, op, { ...black, name: 0 })).join('') : ''}
    ${mag('tw', A('TW'), [8, 100], me, { c: me.tw || '#f2c61f', i: readable(me.tw || '#f2c61f', '#1b1315'), name: 0, op: sv === 'immer' ? .35 : 1, dash: sv === 'immer' })}${sv === 'immer' ? '<text class="zl" x="24" y="124"><tspan class="off">Tor leer</tspan><tspan x="24" dy="9">bei Ballverlust</tspan></text>' : ''}
    ${SL.map((s, i) => mag(`d${s}`, H.by[H.duo[s]] || A(s), D[i], me, { s, duo: H.duo[s] })).join('')}${SL.map(s => mag(`a${s}`, A(s), ATT[s], me, { s, duo: H.duo[s] })).join('')}
    ${sv === 'aus' || !ex ? '' : mag('sieben', ex, [312, 78], me, { op: sv === 'immer' ? 1 : .65, dash: sv !== 'immer', name: sv === 'immer' ? 1 : 0 }) + (sv === 'unterzahl' ? '<text class="zl" x="312" y="96">nur Unterzahl</text>' : '')}</svg>`;
}
// Magnete gleiten nach dem Neuzeichnen von der alten an die neue Stelle
export const spots = el => Object.fromEntries([...el.querySelectorAll('.mg')].map(g => [g.dataset.id, g.getAttribute('transform')]));
export function glide(el, old) {
  if (calm.matches) return; const nums = t => t.match(/[\d.-]+/g).map(Number), at = (g, x, y) => g.setAttribute('transform', `translate(${x} ${y})`);
  for (const g of el.querySelectorAll('.mg')) {
    const t = g.getAttribute('transform'), o = old[g.dataset.id]; if (!o || o === t) continue; const [x, y] = nums(o), [X, Y] = nums(t), t0 = performance.now(); at(g, x, y);
    const step = now => { if (!g.isConnected) return; const q = Math.max(0, Math.min(1, (now - t0) / 420)), e = q * q * (3 - 2 * q); at(g, x + (X - x) * e, y + (Y - y) * e); if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
}
