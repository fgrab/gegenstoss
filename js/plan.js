// Kaderplanung: wer in dieser und den nächsten zwei Saisons da ist. Ohne Oberfläche.
// S.notiz: Kennung → { was: hoch, bleib oder weg, y: ab welcher Spielzeit }. Notizen ändern nichts, der Co-Trainer erinnert nur daran
import * as Z from './season.js';
import * as Y from './youth.js';
import * as T from './transfer.js';
import { SLOTS as ORD } from './engine.js';
const LAST = 36; // mit 36 hört jeder auf
const men = S => Z.mine(S).players, one = (S, id) => men(S).find(p => p.id === id) || Y.get(S, id);
export const label = (S, k) => `${2025 + S.year + k}/${String((26 + S.year + k) % 100).padStart(2, '0')}`, when = (S, y) => `im ${T.summer(y - 1)}`;
// Erledigte und überholte Notizen verschwinden
export function check(S) {
  const N = (S.notiz ||= {}); for (const [id, n] of Object.entries(N)) { const p = one(S, id), kid = p && !men(S).includes(p); if (!p || (n.was === 'hoch') !== kid || p.zu || (n.was === 'bleib' ? p.gone || p.till >= n.y || n.y <= S.year : n.y < S.year || (n.y === S.year && S.day > 1))) delete N[id]; } return N;
}
// Grobe Erwartung, nur für die Reihenfolge. Angezeigt wird immer die Stärke von heute
const est = (S, p, k, kid) => Z.main(p) + (kid ? Math.max(0, Y.guess(S, p).reduce((a, b) => a + b) / 2 - Z.main(p)) * [0, .4, .65][k] : ({ viel: 2.5, etwas: 1, kaum: p.age + k >= 32 ? -1 : 0 })[Z.room(p)] * k);
const due = (S, p, was, by) => S.notiz[p.id]?.was === was && S.notiz[p.id].y <= by;
// Warum ein Spieler der Mannschaft in der Spielzeit by nicht mehr da ist
const fort = (S, p, by) => (p.age + by - S.year >= LAST ? 'hört auf' : p.gone && by > S.year ? 'wechselt' : by > S.year && due(S, p, 'weg', by) ? 'abgeben' : T.till(S, p) < by && !due(S, p, 'bleib', by) ? 'endet' : '');
export function board(S, k) { // je Position: m Männer, j A-Jugend, weg, lage
  const y = S.year + k, out = {}; check(S);
  for (const pos of ORD) {
    const c = out[pos] = { m: [], j: [], weg: [] }, add = (l, p, kid, x = {}) => l.push({ p, kid, age: p.age + k, e: est(S, p, k, kid), ...x });
    for (const p of men(S)) if (p.pos === pos) { if (k > 1 && fort(S, p, y - 1)) continue; const why = k ? fort(S, p, y) : ''; if (why) add(c.weg, p, 0, { why }); else add(c.m, p, 0, k && due(S, p, 'bleib', y) ? { plan: 'bleibt' } : {}); }
    for (const p of S.youth.list) if (p.pos === pos) { if (k && p.zu) { if (p.zu.till >= y) add(c.m, p, 1, { plan: 'kommt' }); } else if (k && due(S, p, 'hoch', y)) add(c.m, p, 1, { plan: 'hoch' }); else if (p.age + k > 19) continue; else if (p.age + k > 18) add(c.weg, p, 1, { why: 'zu alt' }); else add(c.j, p, 1); }
    if (k) for (const d of S.tm.coming) { const p = T.find(S, d.id)?.p; if (p?.pos === pos && d.till >= y) add(c.m, p, 0, { plan: 'kommt', neu: 1 }); }
    for (const l of [c.m, c.j]) l.sort((a, b) => b.e - a.e);
    c.lage = !c.m.length ? 'leer' : c.m.length < 2 ? 'eng' : c.m[0].e < Z.lv(S).ref - 5 ? 'schwach' : 'gut';
  }
  return out;
}
export const count = b => Object.values(b).reduce((n, c) => n + c.m.length, 0);
export const und = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} und ${a.at(-1)}` : a[0]);
export function advice(S, b, k) { // kurze Sätze des Co-Trainers: [Farbe, Text]
  const l = [], of = f => ORD.filter(p => b[p].lage === f), weg = ORD.flatMap(p => b[p].weg), nm = f => weg.filter(f).map(x => x.p.last), alt = nm(x => x.kid), aus = nm(x => x.why === 'endet'), auf = nm(x => x.why === 'hört auf'), n = count(b), wann = k ? when(S, S.year + k) : 'heute', eng = of('schwach');
  if (n > T.DEAL.max) l.push(['rot', `${n} Spieler sind zu viele, erlaubt sind ${T.DEAL.max}.`]); else if (n < T.DEAL.min) l.push(['rot', `Mit ${n} Spielern fehlen noch mindestens ${T.DEAL.min - n}.`]);
  if (of('leer').length) l.push(['rot', `Auf ${und(of('leer'))} steht ${wann} niemand mehr da.`]); if (of('eng').length) l.push(['gelb', `Auf ${und(of('eng'))} gibt es nur noch einen.`]); if (eng.length) l.push(['gelb', `${k ? `Auf ${und(eng)} sind ${wann} genug Leute da` : `Auf ${und(eng)} habt ihr genug Leute`}, aber für diese Liga fehlt Qualität.`]);
  if (alt.length) l.push(['gelb', `Zu alt für die A-Jugend: ${und(alt)}. Wer bleiben soll, muss vorher hoch.`]); if (aus.length) l.push(['gelb', `${aus.length > 1 ? 'Verträge enden' : 'Vertrag endet'}: ${und(aus)}.`]); if (auf.length) l.push(['gelb', `${und(auf)} ${auf.length > 1 ? 'hören' : 'hört'} auf.`]);
  return l.length ? l : [['gut', 'Jede Position ist doppelt besetzt. So können wir arbeiten.']];
}
export const ACTS = { hoch: 'hochziehen', bleib: 'verlängern', weg: 'abgeben' };
export function can(S, p, was, k) { // Darf man das für diese Saison vormerken?
  const kid = !men(S).includes(p); return !!k && !p.zu && (was === 'hoch' ? kid && p.age + k <= 19 && p.age + k >= Y.DUAL.min : !kid && !p.gone && p.age + k < LAST && (k < 2 || !fort(S, p, S.year + k - 1)) && (was === 'weg' || T.till(S, p) < S.year + k));
}
export function note(S, id, was, k) { const N = check(S), p = one(S, id); if (!p) return false; if (N[id]?.was === was) delete N[id]; else if (can(S, p, was, k)) N[id] = { was, y: S.year + k }; else return false; S.rev++; return true; }
// Rechtzeitig vor der Frist: verlängern in der Winterpause und kurz vor Schluss, abgeben im Transferfenster, hochziehen vor dem Saisonende
export function remind(S) {
  const N = check(S), R = Z.reg(S), L = (was, y, f = () => true) => Object.entries(N).filter(([id, n]) => n.was === was && n.y === y && f(one(S, id))).map(([id]) => one(S, id).last), half = R / 2, out = [], go = ['team', 'plan', 'Zur Planung'], add = (l, t) => { if (l.length) out.push({ t: `Deine Notiz: ${und(l)}`, x: `${t} Das hattest du dir in der Planung vorgemerkt.`, go }); };
  if (S.over) return out; const y = S.year + 1;
  if (S.day === half || S.day === R - 4) add(L('bleib', y), `Der Vertrag läuft im Sommer aus. ${S.day === half ? 'Ab jetzt dürfen auch andere Vereine verhandeln.' : 'Viel Zeit bleibt nicht mehr.'}`);
  if (S.day === half) add(L('weg', y), 'Das Transferfenster ist offen, du wolltest hier Platz schaffen.'); if (S.day === 0) add(L('weg', S.year), 'Das Transferfenster ist offen, du wolltest hier Platz schaffen.');
  if (S.day === half) add(L('hoch', y), 'Ab jetzt kannst du Talenten in der Jugend einen Vertrag ab Sommer geben.');
  if (S.day === R - 2) add(L('hoch', y), 'Bis zum Saisonwechsel kannst du Talenten in der Jugend einen Vertrag ab Sommer geben.');
  if (S.day === 0) add(L('hoch', S.year), `Ab ${Y.DUAL.min} Jahren geht es, du kannst Talente jetzt in die Mannschaft holen.`); return out;
}
