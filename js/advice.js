// Der Co-Trainer schaut sich vor dem Spiel den Gegner an und rät zu einer Abwehr. Ohne Oberfläche.
import { TUNE } from './engine.js';
import { makeRng } from './rng.js';
import * as Z from './season.js';
import * as M from './staff.js';
const best = (t, ...pos) => t.players.filter(p => pos.includes(p.pos) && !p.inj && !p.ban).sort((a, b) => b.att - a.att), AREA = { rueck: ['RL', 'RM', 'RR'], kreis: ['KR'], aussen: ['LA', 'RA'] };
const ab = (t, k) => { const l = AREA[k].map(p => best(t, p)[0]?.att ?? 45); return l.reduce((n, v) => n + v, 0) / l.length; };
// Gegentore je Angriff, die eine Abwehr gegen diese Angreifer erwarten lässt; der Kraftverlust ist mit eingerechnet
export function threat(op, def) {
  const f = TUNE.def[def], a = Object.fromEntries(Object.keys(AREA).map(k => [k, ab(op, k)])), mean = (a.rueck * 3 + a.kreis + a.aussen * 2) / 6, w = Object.fromEntries(Object.entries(TUNE.place).map(([k, v]) => [k, v * (1 + f[k] * 3)])), n = Object.values(w).reduce((a, b) => a + b, 0);
  const q = Object.keys(w).reduce((s, k) => s + w[k] / n * (TUNE.goal[k] + (a[k] - 70) * TUNE.attW + f[k] - f.deny[k] * TUNE.deny * (a[k] - mean)), 0); return (1 - TUNE.turnover - f.to) * q + (f.drain - 1) * .012;
}
const TIP = { '6-0': '6-0', '5-1': '5-1', '3-2-1': '3-2-1' };
export function defence(S) {
  const n = !S.over && Z.next(S); if (!n) return null; const op = Z.team(S, n.op), stars = M.stars(S, 'co') || 1, r = makeRng((S.seed + S.year * 5003 + S.day * 911 + 7) >>> 0), blur = [0, .02, .014, .009, .005, .002][stars];
  const v = Object.keys(TIP).map(d => [d, threat(op, d) + r.norm() * blur]).sort((a, b) => a[1] - b[1]), d = v[0][0], lg = k => S.teams.reduce((s, t) => s + ab(t, k), 0) / S.teams.length, a = Object.fromEntries(Object.keys(AREA).map(k => [k, ab(op, k) - lg(k)])), top = Object.keys(a).sort((x, y) => a[y] - a[x])[0], KR = best(op, 'KR')[0], R = best(op, ...AREA.rueck)[0];
  const why = d === '6-0' ? (top === 'kreis' && KR ? `Am Kreis ist ${KR.last} ihre stärkste Waffe, 6-0 lässt ihm keinen Platz.` : a.rueck < 0 ? 'Aus dem Rückraum treffen sie nicht besonders gut. Mit 6-0 dürfen sie es gern versuchen.' : '6-0 hält den Kreis dicht und spart uns Kraft.')
    : d === '5-1' ? (top === 'rueck' && R ? `Sie leben vom Rückraum, vor allem von ${R.last}. 5-1 stört sie am meisten.` : '5-1 stört ihren Spielaufbau, ohne dass wir hinten ganz aufmachen.')
      : (top === 'rueck' && R ? `Sie leben vom Rückraum, vor allem von ${R.last}. Mit 3-2-1 kommen sie gar nicht erst zum Werfen.` : 'Ich würde sie mit 3-2-1 früh stören und auf Ballgewinne gehen. Das kostet aber viel Kraft.');
  return { d, text: why, sure: v[1][1] - v[0][1] > .006 };
}
