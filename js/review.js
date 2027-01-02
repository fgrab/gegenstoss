// Saisonbilanz ohne Oberfläche: Nach dem letzten Spieltag macht jeder Spieler der Liga einen Schritt nach vorn oder zurück.
import * as Z from './season.js';
import { schnitt } from './engine.js';


export const WEEKLY = .67; // so viel der Entwicklung kommt schon unter der Woche, der Rest mit der Bilanz
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), KEYS = p => (p.pos === 'TW' ? ['gk', 'seven'] : ['att', 'def']), add = (p, d) => { for (const k of KEYS(p)) if (p[k]) p[k] = clamp(p[k] + d, 38, 97); };
const mean = l => l.reduce((a, x) => a + x, 0) / (l.length || 1);
// Warum? Der stärkste Grund zählt
function why(r, x) {
  const { p, d, z, share, hurt, grow, luck, run } = x, step = Math.round(x.b) - Math.round(x.a), up = step > 0 || (d > .5 && !step), down = step < 0 || (d < -.5 && !step), L = [];
  if (up) { if (p.age <= 24 && grow > .5) L.push([grow, share > .5 ? r.pick(['Viel gespielt und viel gelernt. So stellt man sich das vor.', 'Er stand jede Woche auf dem Feld, und das sieht man.']) : r.pick(['Im Training hat er einen großen Schritt gemacht. Jetzt fehlt ihm nur noch mehr Einsatzzeit.', 'Er hat still und fleißig gearbeitet.'])]); if (z > .4) L.push([z * .7, r.pick(['Starke Noten über die ganze Saison.', 'Auf ihn war Woche für Woche Verlass.'])]); if (luck > .5 && share > .2) L.push([luck, r.pick(['Irgendwann ist der Knoten geplatzt. Warum, weiß er selbst nicht.', 'Seit dem Frühjahr gelingt ihm einfach alles.'])]); if (!L.length) L.push([0, run > .1 ? 'Der Erfolg der Mannschaft hat auch ihn mitgezogen.' : share > .2 ? 'Er hat in vielen kleinen Dingen zugelegt.' : 'Im Training hat er überzeugt, auch wenn es kaum jemand gesehen hat.']); }
  else if (down) { if (hurt > .2) L.push([hurt * 1.5, 'Die lange Verletzungspause hat ihn zurückgeworfen.']); if (p.age >= 31) L.push([Math.max(.2, -grow), r.pick([`Mit ${p.age} wird der Weg zurück in die Abwehr jedes Jahr etwas länger.`, `Die Knie sind auch schon ${p.age}.`])]); if (z < -.4) L.push([-z * .7, r.pick(['Zu viele schwache Spiele, das nagt an ihm.', 'Er lief der Saison von Anfang an hinterher.'])]); if (share < .2) L.push([.3, 'Wer kaum spielt, verliert den Rhythmus.']); if (luck < -.5 && share > .2) L.push([-luck, 'Es lief einfach nicht für ihn. Solche Jahre gibt es.']); if (!L.length) L.push([0, run < -.1 ? 'Die schwierige Saison der Mannschaft ging auch an ihm nicht vorbei.' : 'Ein Jahr zum Vergessen. Das nächste wird besser.']); }
  else return r.pick(hurt > .2 ? ['Trotz der langen Verletzungspause hat er sein Niveau gehalten.'] : p.age >= 31 ? ['Die Erfahrung gleicht aus, was die Beine nicht mehr hergeben.'] : share < .2 && p.age <= 24 ? ['Ohne Einsatzzeit ging es für ihn nicht voran.'] : ['Solide Saison, keine großen Sprünge.', 'Man weiß, was man an ihm hat.']);
  return L.sort((a, b) => b[0] - a[0])[0][1];
}
export function close(S, r) {
  const n = Math.max(1, S.results.length), N = S.teams.length, tab = Z.table(S), str = [...S.teams].sort((a, b) => Z.strength(b) - Z.strength(a)).map(t => t.id), X = S.teams.flatMap(t => t.players.map(p => ({ t, p }))), on = X.filter(x => x.p.s.games >= n * .3 && schnitt(x.p.s)), G = on.map(x => schnitt(x.p.s)), m = mean(G), sd = Math.sqrt(mean(G.map(g => (g - m) ** 2))) || 1;
  for (const x of X) {
    const { p, t } = x; x.a = Z.main(p); x.share = Math.min(1, p.s.min / n / 45); x.z = schnitt(p.s) ? clamp((m - schnitt(p.s)) / sd, -2, 2) * Math.min(1, x.share / .5) : 0; x.grow = clamp(x.a - p.start, -3, 9) * (1 - WEEKLY) / WEEKLY; x.hurt = p.s.miss >= 5 ? Math.min(2.4, .7 + (p.s.miss - 5) * .15) : 0;
    x.luck = clamp(r.norm(), -2.2, 2.2) * .65; x.run = clamp((str.indexOf(t.id) - tab.findIndex(y => y.id === t.id)) / N * 2, -1, 1) * .55; x.sw = x.z * .95 + x.run + x.luck - x.hurt - (p.age >= 32 ? .25 : 0) - (p.age <= 24 && x.share < .2 ? .4 : 0);
  }
  const off = mean(X.map(x => x.sw)); // im Schnitt bleibt die Liga, wie sie ist
  for (const x of X) { const { p } = x; let s = x.sw - off; if (s > 0 && x.a >= p.pot) s *= .6; x.d = clamp(x.grow + s, -4, 6); if (x.d > 0) x.d = Math.min(x.d, Math.max(.3, p.pot + 1.5 - x.a)); add(p, x.d); x.b = Z.main(p); x.up = 0; if (x.z >= 1.1 && x.share >= .6 && p.age <= 28 && r.chance(.35)) { x.up = r.range(1, 3); p.pot = clamp(p.pot + x.up, 38, 97); } }
  const own = X.filter(x => x.t.id === S.me).map(x => ({ id: x.p.id, s: Math.round(x.p.start), a: Math.round(x.a), b: Math.round(x.b), d: +(x.b - x.a).toFixed(2), why: why(r, x) + (x.up ? ' Die Trainer trauen ihm jetzt sogar noch mehr zu als bisher.' : '') }));
  const kid = [...(S.youth?.list || [])].sort((a, b) => (Z.main(b) - b.start) - (Z.main(a) - a.start))[0], extra = []; if (Z.upLevel(S, 'jugend') >= 3) for (const p of S.youth?.list || []) if (p.known >= 55 && r.chance(.35)) { p.pot = clamp(p.pot + r.range(1, 2.5), 38, 97); extra.push(p.last); }
  S.bil = { y: S.year, n: 1, rows: own, kid: kid ? { id: kid.id, last: kid.last, name: kid.name, pos: kid.pos, age: kid.age, s: Math.round(kid.start), b: Math.round(Z.main(kid)) } : null, extra };
  // Die größten Veränderungen der anderen Vereine stehen in der Zeitung
  const far = X.filter(x => x.t.id !== S.me).sort((a, b) => b.d - a.d), line = l => l.map(x => `${x.p.last} (${x.t.short}) von ${Math.round(x.a)} auf ${Math.round(x.b)}`).join(', '), page = S.news.at(-1); if (page) page.items = [{ t: 'Die Aufsteiger der Saison', x: `${line(far.slice(0, 3))}.` }, { t: 'Für sie war es kein gutes Jahr', x: `${line(far.slice(-3).reverse())}.` }, ...page.items].slice(0, 7);
  return S.bil;
}
// Nach einer schweren Verletzung kann die Grenze eines Spielers sofort sinken
export function blow(S, t, p, r) {
  if (!r.chance(.4)) return; const d = r.range(1, 3); p.pot = clamp(p.pot - d, 38, 97); const over = Z.main(p) - p.pot; if (over > 0) add(p, -Math.min(over, d)); if (t.id === S.me) S.blow = { t: `Sorgen um ${p.last}`, x: `Der ${p.injName} war schwer. Die Ärzte glauben, dass er nicht mehr ganz so stark wird, wie alle gehofft hatten.` };
}
export const highs = B => { const l = [...B.rows].sort((a, b) => b.d - a.d); return { up: l.filter(x => x.d > .2).slice(0, 3), down: l.filter(x => x.d < -.2).slice(-3).reverse() }; };
