// Was der Co-Trainer über das Einzeltraining erzählt: alle paar Wochen, erst wenn sich etwas beurteilen lässt. Ohne Oberfläche.
import * as Z from './season.js';
import { makeRng } from './rng.js';
const GAP = 4; // so viele Spieltage beobachtet er, bevor er etwas sagt
const SAGT = {
  stark: ['macht gerade große Schritte', 'überrascht uns jede Woche', 'blüht in den Extraschichten auf'],
  gut: ['kommt Woche für Woche voran', 'wird langsam besser, das sieht man', 'zieht gut mit'],
  klein: ['tut sich noch schwer, es geht in kleinen Schritten', 'arbeitet hart, aber es dauert'],
  kaum: ['gibt sich Mühe, nur tut sich kaum etwas', 'tritt auf der Stelle'],
};
export const said = (S, id) => S.ez?.p[id]?.x || '';
export function tick(S) { // montags
  const E = (S.ez ||= { p: {} }), L = [...(S.extra || []).map(id => Z.mine(S).players.find(p => p.id === id)), ...(S.youth?.boost || []).map(id => S.youth.list.find(p => p.id === id))].filter(Boolean), out = [], r = makeRng((S.seed + S.year * 7001 + S.day * 313) >>> 0);
  delete E.say; for (const id of Object.keys(E.p)) if (!L.some(p => p.id === id)) delete E.p[id];
  for (const p of L) {
    const v = Z.main(p), o = E.p[p.id]; if (!o || o.d > S.day) { E.p[p.id] = { v, d: S.day }; continue; } if (S.day - o.d < GAP || p.inj) continue;
    const g = v - o.v, x = `${p.last} ${r.pick(SAGT[g >= 1 ? 'stark' : g >= .4 ? 'gut' : g >= .1 ? 'klein' : 'kaum'].filter((x, _, l) => l.length < 2 || !out.some(y => y.includes(x))))}.`; E.p[p.id] = { v, d: S.day, x }; out.push(x);
  }
  if (out.length) E.say = { t: 'Der Co-Trainer über das Einzeltraining', x: `„${out.join(' ')}“` };
}
