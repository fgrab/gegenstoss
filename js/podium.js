// Die Saisonbilanz als Bühne: ein Spieler nach dem anderen, zum Schluss das Treppchen. S.bil.n zählt die Aufgedeckten.
import * as Z from './season.js';
import { highs } from './review.js';
import { man } from './hall.js';
import { schnitt } from './engine.js';
import { esc, dl, one } from './stage.js';
const INK = '#1b1315', dir = x => (x.b > x.a ? 'auf' : x.b < x.a ? 'ab' : '');
const spot = (x, w, h = 30) => `<path d="M${x - 34} -80L${x - w} 512H${x + w}L${x + 34} -80Z" fill="#fff3c4" opacity=".16"/><ellipse cx="${x}" cy="512" rx="${w}" ry="${h}" fill="#fff3c4" opacity=".24"/>`;
const sockel = (x, y, w, h, f, t = '') => `<path d="M${x - w} ${y}V${y + h}H${x + w}V${y}Z" fill="${f}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="15" fill="${f}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="${w - 9}" ry="10" fill="#fff" opacity=".22"/>${t ? `<text x="${x}" y="${y + h / 2 + 22}" font-size="34" text-anchor="middle" fill="${INK}">${t}</text>` : ''}`;
const held = (p, L, x, y, k, o) => `<g transform="translate(${x} ${y}) scale(${k})">${man(p, L, o)}</g>`;
const dark = '<rect y="-80" width="1200" height="820" fill="#160c14" opacity=".55"/>';
export const done = S => S.bil.n >= S.bil.rows.length;
// Was auf dem Feld steht: der aktuelle Spieler, am Ende die drei Besonderen
export function stage(S, L, i) {
  const B = S.bil, P = id => Z.mine(S).players.find(p => p.id === id) || S.youth?.list.find(p => p.id === id); if (i < B.rows.length) { const x = B.rows[i], p = P(x.id); return `${dark}<g class="szene">${spot(615, 190)}${sockel(615, 500, 104, 44, L.color)}<g class="auftritt">${p ? held(p, L, 615, 498, 2.5, { pose: p.pos === 'TW' ? 'tor' : x.b > x.a && i < B.n ? 'halt' : 'ruhe' }) : ''}</g></g>`; }
  const h = highs(B), T = [[h.up[0]?.id, 620, 440, 104, '#ffd34a', '1'], [B.kid?.id, 440, 480, 64, '#9fd3e8', 'A'], [h.down[0]?.id, 800, 500, 44, '#b9b1a2', '?']].filter(x => P(x[0])); return `${dark}<g class="szene">${T.map(x => spot(x[1], 105)).join('')}${T.map(([q, x, y, hh, f, t]) => `${sockel(x, y, 78, hh, f, t)}${held(P(q), L, x, y - 2, 1.9, { pose: t === '1' ? 'halt' : 'ruhe' })}`).join('')}</g>`;
}
const num = (x, big) => `<span class="sprung ${dir(x)}${big ? ' dick' : ''}"><i>${x.a}</i><em aria-hidden="true"></em><b>${x.b}</b></span>`;
export function panels(S, i) {
  const B = S.bil, P = id => Z.mine(S).players.find(p => p.id === id), fin = i >= B.rows.length;
  const list = `<section class="heute glas bilanz"><h2>Saisonbilanz</h2><ol>${B.rows.map((x, k) => { const p = P(x.id); return p ? `<li><button id="bi-${k}" data-act="bil" data-v="${k}" ${k >= B.n ? 'disabled' : ''} aria-pressed="${k === i}"><i>${p.pos}</i><b>${esc(p.last)}</b>${k < B.n ? num(x) : ''}</button></li>` : ''; }).join('')}</ol></section>`;
  if (fin) { const h = highs(B), row = x => `<li><b>${esc(P(x.id)?.last || '')}</b>${num(x)}</li>`; return `${list}<section class="lage glas fazit"><h1>Das war die Saison</h1>${h.up.length ? `<h3>Aufsteiger</h3><ul>${h.up.map(row).join('')}</ul>` : ''}${B.kid ? `<h3>Bestes Jugendtalent</h3><ul><li><b>${esc(B.kid.last)}, ${B.kid.age}</b>${num({ a: B.kid.s, b: B.kid.b })}</li></ul>` : ''}${h.down.length ? `<h3>Sorgenkinder</h3><ul>${h.down.map(row).join('')}</ul>` : ''}${B.extra?.length ? `<p>Das Jugendzentrum zahlt sich aus: ${esc(B.extra.join(' und '))} ${B.extra.length > 1 ? 'können' : 'kann'} es weiter bringen als gedacht.</p>` : ''}</section>`; }
  const x = B.rows[i], p = P(x.id); if (!p) return list; const s = p.s, tw = p.pos === 'TW';
  return `${list}<section class="lage glas fazit" aria-live="polite"><p class="dat">${p.pos}, ${p.age} Jahre</p><h1>${esc(p.name)} ${esc(p.last)}</h1>${dl([['Spiele', s.games], ['Minuten je Spiel', Math.round(s.min / (S.results.length || 1))], tw ? ['Paraden', s.saves] : ['Tore', s.goals], ...(tw ? [] : [['Vorlagen', s.ast || 0]]), ['Note', schnitt(s) ? one(schnitt(s)) : 'keine'], ...(s.miss ? [['Verletzt gefehlt', s.miss === 1 ? '1 Spiel' : `${s.miss} Spiele`]] : []), ['Zu Saisonbeginn', x.s]])}<div class="urteil">${num(x, 1)}<p>${esc(x.why)}</p></div></section>`;
}
