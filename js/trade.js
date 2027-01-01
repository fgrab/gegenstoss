// Geld und Halle als Szenen: Werbeflächen in der Halle, Regale im Fanshop, das Kassenbuch. Zeigt nur und rechnet nichts.
import { PAINT } from './hall.js';
import { I, NEUTRAL, big, fig, per, svg, zopf, hash } from './desk.js';
import { icon } from './wares.js';
import { esc, eur, num } from './stage.js';

// ---------- Werbeflächen ----------
const wrap = (t, n) => { const w = t.split(' '); if (t.length <= n || w.length < 2) return [t]; const k = w.reduce((b, _, i) => { const d = Math.abs(w.slice(0, i).join(' ').length - t.length / 2); return i && d < b[0] ? [d, i] : b; }, [99, 1])[1]; return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; };
export const farbe = f => PAINT[hash(f) % 6];
// tafel, bande: Verträge oder null je Platz; offer = gewähltes Angebot; men = Spieler auf dem Feld
export function ads({ tafel, bande, offer, look, men }) {
  const one = (a, k, i, x, y, w, h, z) => {
    const go = !a && offer?.k === k, [bg, fg] = a ? farbe(a.firm) : ['#7d8288', '#fff'], name = a ? a.firm : go ? 'Hier aufhängen' : 'Fläche frei', L = wrap(name, w / 11), s = Math.min(z, w * 1.9 / Math.max(...L.map(t => t.length)), h * .62 / L.length), top = y + (h - L.length * s - 19) / 2 + s * .86;
    return `<g class="x-fl${go ? ' frei' : ''}" ${go ? `id="fl${k}-${i}" data-act="adja" data-v="${offer.n}:${i}" role="button" tabindex="0" aria-label="${esc(offer.firm)} hier aufhängen"` : ''}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}" stroke="${I}" stroke-width="3"/>${L.map((t, n) => `<text x="${x + w / 2}" y="${(top + n * s).toFixed(1)}" font-size="${s.toFixed(1)}" fill="${fg}">${esc(t)}</text>`).join('')}<text class="k" x="${x + w / 2}" y="${(top + L.length * s + 1).toFixed(1)}" font-size="16" fill="${fg}">${a ? `${eur(a.fee)}, ${a.left === 1 ? 'letzter Spieltag' : `noch ${a.left} Spieltage`}` : k === 'tafel' ? 'Anzeige' : 'Bande'}</text></g>`;
  };
  const n = bande.length, per_ = n > 8 ? 4 : n / 2, rows = n > 8 ? [178, 244, 442] : [244, 442], t = tafel.length, tw = [0, 340, 300, 270][t] || 0, seats = Array.from({ length: n > 8 ? 2 : 4 }, (_, r) => Array.from({ length: 31 }, (_, c) => `<rect x="${-6 + c * 28}" y="${126 + r * 26}" width="22" height="19" rx="4" fill="${esc(look.color)}" opacity="${.55 + r * .12}"/>`).join('')).join('');
  return big(`<rect x="-900" y="-400" width="2700" height="700" fill="#4a3a36"/><rect x="-900" y="-400" width="2700" height="520" fill="#c9cdd2"/><path d="M-900 34H1800M-900 84H1800" stroke="#8d949b" stroke-width="5"/>${seats}
    ${t ? tafel.map((a, i) => one(a, 'tafel', i, 424 + (i - t / 2) * tw, 8, tw, 96, 30)).join('') : `<rect x="294" y="22" width="260" height="68" fill="${I}"/><text x="424" y="52" font-size="20" fill="#ffb52e">Anzeigetafel</text><text class="k" x="424" y="76" font-size="16" fill="#fff">ohne Werbefläche</text>`}
    <rect x="-900" y="306" width="2700" height="700" fill="#2b87c2"/><path d="M-900 328H1800" stroke="#fff" stroke-width="3"/><path d="M424 328V1000M316 442A120 86 0 0 1 532 442" stroke="#fff" stroke-width="3" fill="none"/>
    ${men.map((p, i) => fig(p, 230 + i * 190, 428 - (i % 2) * 8, .84, { pose: ['lauf', 'halt', 'abwehr'][i], face: i === 2 ? -1 : 1, ball: i === 1 }, look)).join('')}
    ${bande.map((a, i) => { const r = Math.floor(i / per_), w = 844 / per_; return one(a, 'bande', i, 2 + (i % per_) * w, rows[r], w, r === rows.length - 1 ? 68 : 62, 24); }).join('')}`, 'x-halle');
}

// ---------- Fanshop ----------
// items: [{ k, name, price, stock, sold, need, text, low }], guests = Andrang 0 bis 7
export function shelves({ items, cur, me, nr, guests, look }) {
  const kl = ['#17456a', look.color, look.color, '#8a6d9c', look.color, '#3c7a5a', look.color];
  return `<div class="x-laden"><div class="x-regal">${items.map(q => { const v = Math.min(9, Math.ceil(q.stock / Math.max(.1, q.need) * 3)); return `<button class="x-fach${q.k === cur ? ' an' : ''}" id="w-${q.k}" data-act="ware" data-v="${q.k}" aria-pressed="${q.k === cur}" aria-label="${q.name}, ${q.stock} im Lager, ${q.text}"><b>${q.name}</b><span class="x-br">${[2, 1, 0].map(r => `<i>${[0, 1, 2].map(c => (r * 3 + c < v ? icon(q.k, me, nr) : '')).join('')}</i>`).join('')}${q.stock ? '' : `<em>${q.sold ? 'Ausverkauft' : 'Noch leer'}</em>`}</span><span class="x-pr">${eur(q.price)}</span><small class="${q.low ? 'warn' : ''}">${q.text}</small></button>`; }).join('')}</div>
    <div class="x-theke">${svg(`${Array.from({ length: guests }, (_, i) => fig(per(`kunde${i * 7}`, 22 + i * 13 % 45), 330 + i * 70, 126, .9, { face: -1 }, { color: kl[i], ink: '#fff' }, i % 3 === 1 ? zopf : '')).join('')}${fig(per('verkauf', 35), 150, 118, .92, {}, NEUTRAL, zopf)}<path d="M40 74H262V134H40Z" fill="#8a5a2c" stroke="${I}" stroke-width="3"/><rect x="30" y="64" width="242" height="14" rx="4" fill="#c99c66" stroke="${I}" stroke-width="3"/><rect x="56" y="38" width="44" height="28" rx="4" fill="#33363d" stroke="${I}" stroke-width="2.500"/><rect x="62" y="43" width="32" height="10" fill="#4fd67e"/>`, '0 0 800 134')}</div></div>`;
}

// ---------- Kassenbuch ----------
export function side(name, rows, cls) {
  return `<div class="x-seite" data-keep="kb-${cls}"><h2>${name}</h2>${rows.map(([a, v]) => `<div class="x-ze"><span>${esc(a)}</span><b>${num(Math.abs(v))}</b></div>`).join('') || '<div class="x-ze"><span>Keine</span></div>'}<div class="x-ze su ${cls}"><span>Zusammen</span><b>${num(rows.reduce((n, x) => n + Math.abs(x[1]), 0))}</b></div></div>`;
}
// pts: [{ x in Spieltagen, v, d, name }], fc: { exp, low } ab dem letzten Punkt; n = Spieltage
export const AXIS = { l: 74, r: 1086, w: 1100 };
export const xOf = (d, n) => AXIS.l + d / (n + .5) * (AXIS.r - AXIS.l);
export function curve({ pts, start, fc, day, n, cur }) {
  const last = pts.at(-1), F = fc ? fc.exp.map((v, i) => [i ? day + i : last.x, v]) : [], G = fc ? fc.low.map((v, i) => [i ? day + i : last.x, v]) : [], all = [start, 0, ...pts.map(p => p.v), ...F.map(p => p[1]), ...G.map(p => p[1])], st = [10e3, 25e3, 50e3, 1e5, 25e4, 5e5, 1e6, 25e5, 5e6, 1e7].find(s => (Math.max(...all) - Math.min(...all)) / s <= 4) || 25e6, hi = Math.ceil(Math.max(...all) / st) * st || st, lo = Math.floor(Math.min(...all) / st) * st;
  const X = d => xOf(d, n).toFixed(1), y = v => (12 + (hi - v) / (hi - lo) * 128).toFixed(1), path = l => l.map(([d, v], i) => `${i ? 'L' : 'M'}${X(d)} ${y(v)}`).join(''), w = (AXIS.r - AXIS.l) / (n + .5), steps = []; for (let v = lo; v <= hi; v += st) steps.push(v);
  return `<svg viewBox="0 0 1100 168" role="group" aria-label="Kontostand nach jedem Spieltag, dahinter die Prognose">${steps.map(v => `<path class="gr${v ? '' : ' null'}" d="M${AXIS.l} ${y(v)}H${AXIS.r}"/><text x="${AXIS.l - 8}" y="${+y(v) + 5}" text-anchor="end">${v ? `${num(v / 1000)} Tsd.` : '0'}</text>`).join('')}
    ${fc ? `<path class="bnd" d="${path(F)}${[...G].reverse().map(([d, v]) => `L${X(d)} ${y(v)}`).join('')}Z"/><path class="ln pr" d="${path(F)}"/>` : ''}<path class="ln" d="${path([[0, start], ...pts.map(p => [p.x, p.v])])}"/><path class="cx" id="cx" d=""/>
    ${pts.map(p => { const on = p.d === cur; return `<g class="x-pt${on ? ' an' : ''}" id="kb-${p.d}" data-act="buch" data-v="${p.d}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(p.name)}, ${eur(p.v)}"><rect x="${(xOf(p.x, n) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="168" fill="transparent"/><circle cx="${X(p.x)}" cy="${y(p.v)}" r="${on ? 9 : 4.5}"/></g>`; }).join('')}${Array.from({ length: n }, (_, i) => i + 1).filter(d => d === 1 || d % 5 === 0 || d === n && n % 5 > 1).map(d => `<text x="${X(d)}" y="163" text-anchor="middle">${d}.</text>`).join('')}</svg>`;
}
