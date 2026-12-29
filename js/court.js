// Spielfeld von oben: 40 x 20 Meter, 10 Einheiten je Meter.
// Heim greift in der ersten Halbzeit nach rechts an, in der zweiten nach links.
const ATT = { LA: [372, 14], RL: [288, 42], RM: [274, 100], RR: [288, 158], RA: [372, 186], KR: [314, 118] };
const DEF = {
  '6-0': [[366, 38], [345, 60], [333, 86], [333, 116], [345, 142], [366, 164]],
  '5-1': [[366, 38], [342, 64], [333, 100], [296, 98], [342, 138], [366, 164]],
  '3-2-1': [[362, 44], [312, 62], [333, 100], [286, 100], [312, 138], [362, 156]],
};
const half = '<path class="z" d="M400 25A60 60 0 0 0 340 85V115A60 60 0 0 0 400 175Z" fill="var(--zone)" stroke="#fff" stroke-width="1.6"/><path d="M385 0A90 90 0 0 0 310 85V115A90 90 0 0 0 385 200" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="6 5"/><path d="M330 95V105" stroke="#fff" stroke-width="2"/><rect x="400" y="85" width="9" height="30" fill="#fff" fill-opacity=".35" stroke="#e23b2e" stroke-width="2"/>';
export function courtSvg() {
  return `<svg id="court" viewBox="-14 -8 428 216" role="img" aria-label="Spielfeld von oben mit beiden Mannschaften"><rect width="400" height="200" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M200 0V200" stroke="#fff" stroke-width="1.4"/>${half}<g transform="rotate(180 200 100)">${half}</g><g id="plates"></g><g id="dots"></g><g id="flash" aria-hidden="true"></g><circle id="ball" class="ball" r="4" fill="#ffe14d" stroke="#1c0d03" stroke-width="1.2" style="transform:translate(200px,100px)"/></svg>`;
}
let swapped = false;
export const toRight = side => (side === 'home') !== swapped;
const flip = ([x, y], s) => (toRight(s) ? [x, y] : [400 - x, 200 - y]);
let made = {};
export function resetCourt() { made = {}; swapped = false; }
export function setHalf(half) { swapped = half === 2; }
// Schild am eigenen Tor jeder Mannschaft
function plates(m) {
  document.getElementById('plates').innerHTML = ['home', 'away'].map(k => `<g transform="translate(${toRight(k) ? 60 : 340} 191)"><circle cx="${toRight(k) ? 0 : -1}" cy="-3.5" r="4.5" stroke="#fff"/><text x="${toRight(k) ? 9 : -10}" text-anchor="${toRight(k) ? 'start' : 'end'}" fill="#fff" style="font:600 11px Barlow,sans-serif"></text></g>`).join('');
  ['home', 'away'].forEach((k, i) => { const g = document.getElementById('plates').children[i]; g.children[0].setAttribute('fill', (m[k].look || m[k].team).color); g.children[1].textContent = m[k].team.short; });
}
function dot(key, p, team, [x, y], names, wing) {
  let g = made[key];
  if (!g) {
    g = made[key] = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', `dot ${key.startsWith('home') ? 'home' : 'away'}`);
    g.innerHTML = `<ellipse cx="1.5" cy="3" rx="9" ry="8.5" fill="#000" opacity=".25"/><circle r="8.6" fill="${team.color}" stroke="${team.ink}" stroke-width="1.3"/><circle class="ring" r="11.4" fill="none" stroke-width="3" pathLength="100" transform="rotate(-90)"/><text y="3.4" fill="${team.ink}"></text><text class="name" y="22"></text><text class="tally" x="13" y="-7"></text><circle r="17" fill="transparent"/>`;
    document.getElementById('dots').append(g);
  }
  g.style.opacity = p ? 1 : 0;
  if (p) {
    g.dataset.pid = p.id; const ring = g.querySelector('.ring'); ring.setAttribute('stroke-dasharray', `${p.energy} 100`); ring.style.stroke = p.energy > 78 ? '#5fe08d' : p.energy > 60 ? '#ffe14d' : '#ff6b4a';
    g.querySelector('.tally').textContent = p.pos === 'TW' ? p.saves || '' : p.goals || '';
    g.style.transform = `translate(${x}px,${y}px)`; g.querySelectorAll('text')[0].textContent = p.nr; g.querySelectorAll('text')[1].textContent = names ? p.last : '';
    // Namen der Außen stehen neben dem Punkt, damit sie die Abwehr nicht verdeckt
    if (names && wing) { const n = g.querySelectorAll('text')[1], l = x > 200; n.setAttribute('x', l ? -12 : 12); n.setAttribute('y', 3); n.style.textAnchor = l ? 'end' : 'start'; } }
}
export function drawCourt(m, side, names) {
  document.getElementById('dots').dataset.user = m.user; plates(m);
  const d = side === 'home' ? 'away' : 'home', A = m[side], D = m[d], af = Object.fromEntries(m.field(A)), df = m.defenders(D);
  for (const s of Object.keys(ATT)) dot(side + s, af[s], A.look || A.team, flip(ATT[s], side), names && side === m.user, s[1] === 'A');
  Object.keys(ATT).forEach((s, i) => { const e = df[i]; dot(d + s, e && e[1], D.look || D.team, flip(DEF[D.tac.def][i], side), false); });
  dot(side + 'TW', m.keeper(A), A.look || A.team, flip(A.tac.seven ? [300, 74] : [12, 100], side), names && side === m.user);
  dot(d + 'TW', m.keeper(D), D.look || D.team, flip([389, 100], side), names && d === m.user);
}
export function ballTo(side, slot, result) {
  const b = document.getElementById('ball'); if (!b) return;
  const p = result === 'goal' ? [404, 100] : result === 'save' ? [384, 97] : result === 'miss' ? [408, 70] : result === 'block' ? [325, 92] : slot === 'sieben' ? [330, 100] : ATT[slot] ? [ATT[slot][0] + 9, ATT[slot][1] + 3] : [283, 103];
  const [x, y] = flip(p, side); b.style.transform = `translate(${x}px,${y}px)`;
}

// Einblendung in der freien Spielfeldhälfte. big = Tor
export function flash(side, team, title, sub, big, ms) {
  const g = document.getElementById('flash'); if (!g) return;
  const free = toRight(side) ? 100 : 300, w = big ? 176 : 150, h = big ? 76 : 46, y = 100 - h / 2;
  g.innerHTML = `<g class="pop"><rect x="${free - w / 2}" y="${y}" width="${w}" height="${h}" rx="5" stroke-width="2"/><text class="ft" x="${free}" text-anchor="middle"></text><text class="fs" x="${free}" text-anchor="middle"></text></g>`;
  const [t, s] = g.querySelectorAll('text'), b = g.querySelector('rect');
  b.setAttribute('fill', big ? team.color : '#fff'); b.setAttribute('stroke', big ? team.ink : '#10202e');
  for (const x of [t, s]) x.setAttribute('fill', big ? team.ink : '#10202e');
  t.style.fontSize = big ? '34px' : '19px'; t.setAttribute('y', big ? 100 : 98); t.textContent = title; s.setAttribute('y', big ? 121 : 114); s.textContent = sub;
  clearTimeout(flash.id); flash.id = setTimeout(() => { g.innerHTML = ''; }, ms);
}
