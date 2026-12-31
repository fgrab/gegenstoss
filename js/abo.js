// Dauerkarten: Verkauf vor der Saison und zur Rückrunde, Wirkung auf Zuschauer und Tageskasse. Ohne Oberfläche.
// S.abo.n: Inhaber, last: Inhaber der Vorsaison, sale: laufender oder letzter Verkauf
import { reg, mine, crowdFor, seatsNow } from './season.js';
import { cheer } from './fans.js';
const eur = v => `${Math.round(v).toLocaleString('de-DE')} €`;
export const OFF = { 0: ['Kein Rabatt', .5, -.8], 10: ['10 %', .8, 0], 20: ['20 %', 1.1, .5], 30: ['30 %', 1.4, 1.2] }, QUOTA = { 25: 'Ein Viertel', 40: '40 %', 60: '60 %' }, WEEKS = 3;
export function init(S) { S.abo ||= { n: 0, last: 0, sale: null }; return S; }
export const COME = .93, KEEP = .85; // so viele Inhaber kommen; so viele davon hätten sonst eine Tageskarte gekauft
export const seats = S => (S.abo?.n && S.day < reg(S) ? Math.round(S.abo.n * COME) : 0); // gilt nicht in der Aufstiegsrunde
export const crowd = (S, v) => { const a = seats(S); return a ? Math.min(mine(S).cap, a + Math.max(0, v - a * KEEP)) : v; };
// Verkaufsfenster: drei Wochen zu Saisonbeginn, drei Wochen nach der Winterpause
export function open(S) {
  if (S.over) return null; const h = reg(S) / 2, k = S.day < WEEKS ? 'saison' : S.day >= h && S.day < h + WEEKS ? 'rueck' : ''; if (!k) return null; const from = k === 'saison' ? 0 : h; return { k, left: WEEKS - (S.day - from), sold: S.abo.sale?.k === k };
}
export const games = S => { let n = 0; for (let d = S.day; d < reg(S); d++) if (S.fixtures[d].some(f => f[0] === S.me)) n++; return n; };
export function plan(S, off, quota) { // was der Verkauf voraussichtlich bringt
  const w = open(S) || { k: 'saison', left: WEEKS }, g = crowdFor({ ...S, abo: null }, S.price, null), base = g * (.12 + S.fans * .0035), loyal = w.k === 'saison' ? S.abo.last * (.5 + S.fans * .004) : 0;
  const want = Math.max(0, (Math.max(base, loyal) * OFF[off][1] - S.abo.n) * (w.k === 'rueck' ? .6 : 1)), max = Math.max(0, Math.floor(seatsNow(S) * quota / 100) - S.abo.n), share = w.left === WEEKS ? 1 : w.left === 2 ? .8 : .55;
  const per = Math.round(S.price * (100 - off) / 10) / 10, n = Math.round(Math.min(want, max) * share), left = games(S), price = Math.round(per * left); return { n, per, price, sum: n * price, games: left, full: want > max };
}
export function start(S, off, quota) {
  const w = open(S); if (!w || w.sold || !games(S)) return null; const p = plan(S, off, quota); S.abo.sale = { k: w.k, off, per: p.per, goal: p.n, sold: 0, left: w.left, sum: 0 }; const e = OFF[off][2]; if (e) cheer(S, e, e > 0 ? 'Günstige Dauerkarten' : 'Dauerkarten ohne Rabatt'); const n = wave(S); S.rev++;
  return { msg: n ? `${n} ${n === 1 ? 'Dauerkarte ist' : 'Dauerkarten sind'} gleich in der ersten Woche weg.` : 'Noch hat niemand eine Dauerkarte gekauft.' };
}
function wave(S) { // eine Verkaufswoche; der Rest verteilt sich auf die verbleibenden
  const x = S.abo.sale; if (!x || x.left <= 0) return 0; const rest = x.goal - x.sold, n = x.left === 1 ? rest : Math.round(rest * .58), c = n * Math.round(x.per * games(S)); x.left--; x.sold += n; x.sum += c; S.abo.n += n; if (c) { S.money += c; S.ledger.push({ day: S.day, label: 'Dauerkarten', sum: c }); } return n;
}
export function tick(S) { init(S); delete S.abo.news; if (S.over || !open(S) || !S.abo.sale?.left) return; const n = wave(S); if (n) S.abo.news = { t: `${n} weitere ${n === 1 ? 'Dauerkarte' : 'Dauerkarten'} verkauft`, x: `Jetzt haben ${S.abo.n.toLocaleString('de-DE')} Fans eine Dauerkarte. Der Verkauf hat bisher ${eur(S.abo.sale.sum)} gebracht.${S.abo.sale.left ? '' : ' Er ist damit beendet.'}` }; }
export const summer = S => { init(S); S.abo = { n: 0, last: S.abo.n, sale: null }; };
