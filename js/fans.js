// Fans und Fanshop: Begeisterung, Fanklub, Aktionen, Fanartikel mit Lager und Preisen. Ohne Oberfläche.
// S.fans ist die Begeisterung (5 bis 95), S.fan der Fanklub, S.shop der Fanshop.
import { makeRng } from './rng.js';
import { lv, mine, next, main, crowdFor, team } from './season.js';
import { derby as rivalry } from './travel.js';
import { familyDay } from './events.js';
import * as Eg from './eigen.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), BASE = { 1: 900, 2: 450, 3: 180 };
export const moodName = v => (v < 30 ? 'verärgert' : v < 45 ? 'skeptisch' : v < 60 ? 'treu' : v < 78 ? 'begeistert' : 'euphorisch');
// cost: Einkauf, price: üblicher Preis, rate: Käufe je Besucher
export const ITEMS = {
  trikot: { name: 'Trikots', cost: 30, price: 65, rate: .014, step: 5, lo: 35, hi: 120 },
  schal: { name: 'Schals', cost: 7, price: 18, rate: .028, step: 1, lo: 8, hi: 35 },
  kappe: { name: 'Kappen', cost: 8, price: 20, rate: .014, step: 1, lo: 9, hi: 40 },
  tasse: { name: 'Tassen', cost: 5, price: 12, rate: .016, step: 1, lo: 6, hi: 25 },
  tier: { name: 'Maskottchen', cost: 7, price: 16, rate: .014, step: 1, lo: 8, hi: 32 },
};
export const KEYS = Object.keys(ITEMS), SERVICE = 1.15; // so viel teurer ist die Ware, wenn eine Firma das Lager füllt
const all = f => Object.fromEntries(KEYS.map(k => [k, f(ITEMS[k], k)]));
export function init(S) { S.fan ||= { members: BASE[S.level || 1], log: [], acts: {} }; S.shop ||= { stock: all(() => 0), price: all(i => i.price), sold: all(() => 0), auto: false, last: null }; return S; }
export function cheer(S, v, t) { // jede Änderung der Begeisterung läuft hier durch und steht danach im Verlauf
  const was = S.fans; S.fans = clamp(S.fans + v, 5, 95); init(S); const d = S.fans - was; if (Math.abs(d) >= .05) S.fan.log = [{ v: Math.round(d * 10) / 10, t, day: S.day }, ...S.fan.log].slice(0, 9);
}
// Rückmeldung in Worten statt in Zahlen
export function felt(d) { const a = Math.abs(d); return a < .15 ? 'Die Stimmung der Fans hat sich kaum verändert.' : `Die Fans sind ${a < 1.8 ? 'etwas' : a < 3.5 ? 'spürbar' : 'deutlich'} ${d > 0 ? 'zufriedener' : 'unzufriedener'}.`; }
// Der Fanklub wächst über den üblichen Stamm der Liga hinaus und bringt dann mehr Zuschauer
export const extra = S => Math.max(0, (S.fan?.members || 0) - BASE[S.level || 1]) * .35;
const target = S => BASE[S.level || 1] * (.4 + S.fans * .012);
export const trend = S => Math.round((target(S) - S.fan.members) * .05);

// ---------- Publikumsliebling ----------
const pop = (S, p) => (Eg.isOwn(S, p) ? Eg.heart(S, p) * .5 : 0) + (p.s?.goals || 0) * .5 + (p.s?.saves || 0) * .12 + (p.s?.best || 0) * 3 + main(p) * 1.2 + (p.age <= 21 ? 5 : 0);
export const stars = S => [...mine(S).players].sort((a, b) => pop(S, b) - pop(S, a) || (a.id < b.id ? -1 : 1)).slice(0, 3);
export const loved = (S, p) => S.results.length >= 3 && stars(S)[0] === p;
export function sold(S, p) { const fav = loved(S, p), own = Eg.farewell(S, p); if (!fav && !own) return ''; cheer(S, -(fav ? 4 : 0) - own, `${p.last} verkauft`); return fav ? ` Die Fans sind sauer, ${p.last} war ihr Liebling${own ? ' und kommt aus der eigenen Jugend' : ''}.` : ` ${own > 2 ? 'Viele Fans sind enttäuscht' : 'Einige Fans schütteln den Kopf'}, ${p.last} kommt aus der eigenen Jugend.`; }
// Warum er zu den Lieblingen gehört
export function why(S, p) { const n = S.year - Eg.rec(S, p).y + 1; return Eg.isOwn(S, p) ? `Eigengewächs, ${n < 2 ? 'erste' : `${n}.`} Saison` : p.s.best > 2 ? `${p.s.best} Mal in der Sieben des Spieltags` : p.pos === 'TW' ? (p.s.saves ? `${p.s.saves} Paraden in dieser Saison` : 'Rückhalt im Tor') : p.s.goals > 1 ? `${p.s.goals} Tore in dieser Saison` : 'Einer der Stärksten'; }

// ---------- Fanshop ----------
const pull = (S, k, price) => { const i = ITEMS[k], e = i.price / (i.price - i.cost) * (1.25 - S.fans / 200); return (i.price / price) ** e; }; // begeisterte Fans zahlen auch mehr
// Trikots: was Ausstatter und Entwurf ausmachen, steht in S.shirt
export const cost = (S, k) => (k === 'trikot' && S.shirt?.cost) || ITEMS[k].cost, low = (S, k) => { const i = ITEMS[k]; return Math.max(i.lo, Math.ceil((cost(S, k) + 1) / i.step) * i.step); };
const fresh = S => { const s = S.shirt, d = s ? s.from : 0; return (d !== null && S.day >= d && S.day < d + 4 ? 2.2 : .85) * (s ? s.hit * (s.pull || 1) : 1); };
const month = d => d.getUTCMonth();
// Erwartete Käufe an einem Spieltag mit v Besuchern; der Rest kommt aus dem Fanklub
export function demand(S, k, v, o = {}, price = S.shop.price[k]) {
  const boost = (k === 'trikot' ? fresh(S) : 1) * (o.xmas ? 1.7 : 1) * (k === 'schal' ? [1, 1.3, 1.8][o.derby || 0] : 1) * (o.family ? (k === 'tier' ? 2.2 : 1.3) : 1) * (o.won ? 1.15 : 1);
  return (v * (1 + .25 * (S.up.laden || 0)) + S.fan.members * .35) * ITEMS[k].rate * (.5 + S.fans / 100) * pull(S, k, price) * boost;
}
const visitors = S => { const n = next(S); return n?.venue === 'home' ? crowdFor(S) : crowdFor(S, S.price, null); };
export const need = (S, k, price) => demand(S, k, visitors(S), {}, price);
export const profit = (S, k, price = S.shop.price[k]) => need(S, k, price) * (price - cost(S, k));
export const lots = (S, k) => { const n = need(S, k), r = v => Math.max(5, Math.ceil(v / 5) * 5); return [r(n), r(n * 4)]; };
function buy(S, list, f = 1) { const c = Math.round(list.reduce((a, [k, n]) => a + n * cost(S, k) * f, 0)); if (!c || S.money < c) return 0; for (const [k, n] of list) S.shop.stock[k] += n; S.money -= c; S.ledger.push({ day: S.day, label: 'Ware für den Fanshop', sum: -c }); S.rev++; return c; }
export const order = (S, k, n) => buy(S, [[k, n]]);
export const missing = (S, games = 3) => KEYS.map(k => [k, Math.max(0, Math.ceil((need(S, k) * games - S.shop.stock[k]) / 5) * 5)]).filter(x => x[1]);
export const priceOf = (S, l, f = 1) => Math.round(l.reduce((a, [k, n]) => a + n * cost(S, k) * f, 0));
export const refill = S => buy(S, missing(S));
export function setPrice(S, k, d) { const i = ITEMS[k]; S.shop.price[k] = clamp(S.shop.price[k] + d * i.step, low(S, k), i.hi); S.rev++; }
export function setAuto(S, on) { S.shop.auto = on; S.rev++; if (on) stockUp(S); }
function stockUp(S) { const l = missing(S, 1.6); if (l.length) buy(S, l, SERVICE); }
export const empty = S => !S.shop.auto && KEYS.every(k => !S.shop.stock[k]);
// Verkauf an einem Spieltag. date: Datum des Spiels für das Weihnachtsgeschäft
export function sell(S, gate, o) {
  const r = makeRng((S.seed + S.year * 911 + S.day * 6101) >>> 0), last = { day: S.day, n: 0, sum: 0, lost: {}, top: null }, sh = S.shop;
  for (const k of KEYS) { const w = Math.round(demand(S, k, gate, o) * r.range(.8, 1.2)), n = Math.min(w, sh.stock[k]); sh.stock[k] -= n; sh.sold[k] += n; last.n += n; last.sum += n * sh.price[k]; if (w > n) last.lost[k] = w - n; }
  sh.last = last; return last.sum;
}
// Für die Prognose: läuft der Laden, und was bleibt an einem künftigen Spieltag übrig?
// stock wird dabei verbraucht. more: Fehlende Ware wird nachbestellt, sonst zählt nur, was im Lager liegt
export const running = S => S.shop.auto || KEYS.some(k => S.shop.stock[k]);
export function outlook(S, d, v, o, stock, more, f = 1) {
  const on = { ...S, day: d }, sh = S.shop; let sum = 0;
  for (const k of KEYS) { const w = demand(on, k, v, o) * f * (1 + .15 * (o.p || 0)), have = Math.min(w, stock[k]), buy = more ? w - have : 0; stock[k] -= have; sum += (have + buy) * sh.price[k] - buy * cost(S, k) * (sh.auto ? SERVICE : 1); }
  return sum;
}
export const isXmas = d => month(d) === 11 || (month(d) === 10 && d.getUTCDate() > 20);

// ---------- Termine ----------
// Aktionen stehen als Termine in events.js. Sie wirken am stärksten, wenn die Stimmung noch Luft nach oben hat
export const effect = (S, v) => v * clamp((90 - S.fans) / 40, .15, 1);
export const family = (S, d = S.day) => familyDay(S, d);
export const ticket = (S, d = S.day) => (family(S, d) ? .7 : 1); // Anteil des Kartenpreises, der am Familientag bleibt

// ---------- Spieltag und Sommer ----------
export function matchday(S, n, d, gate, date) { // d: Tordifferenz aus eigener Sicht
  const derby = rivalry(S.teams, S.me, n.op), L = lv(S).price;
  if (gate) { const v = (L - S.price) * 1.92 / L; if (v) cheer(S, v, v > 0 ? 'Günstige Eintrittskarten' : 'Teure Eintrittskarten'); }
  cheer(S, (d > 0 ? 1.4 : d < 0 ? -1 : .2) + (d > 0 ? 1.8 : d < 0 ? -1.4 : 0) * [0, .4, 1][derby], `${d > 0 ? (derby === 2 ? 'Derbysieg' : 'Sieg') : d < 0 ? (derby === 2 ? 'Derbyniederlage' : 'Niederlage') : 'Unentschieden'} gegen ${team(S, n.op).short}`);
  if (S.fans > 70) cheer(S, -(S.fans - 70) * .06, 'Die Begeisterung wird zur Gewohnheit');
  S.fan.members = Math.max(20, S.fan.members + trend(S)); const sum = sell(S, gate, { derby, won: d > 0, family: family(S), xmas: isXmas(date) }); return sum;
}
export const after = S => { if (S.shop.auto) stockUp(S); };
export function report(S) { // Meldung am Sonntag
  const l = S.shop.last; if (!l || l.day !== S.day - 1) return null; const e = Object.entries(l.lost).filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1]), go = ['verein', 'shop', 'Zum Fanshop'];
  if (!l.n) return null; return { t: `Fanshop: ${l.n} Artikel verkauft`, x: `Einnahmen ${l.sum.toLocaleString('de-DE')} €. Am liebsten tragen die Fans das Trikot von ${stars(S)[0].last}.${e.length ? ` Zu wenig Ware: ${e.map(([k, n]) => `${ITEMS[k].name} (${n} fehlten)`).join(', ')}.` : ''}`, go };
}
// Neues Trikot: alte Ware zum halben Einkaufspreis weg; danach (go) Preis anpassen und bei Automatik gleich nachfüllen
export function clear(S, go) { if (go) { S.shop.price.trikot = Math.max(S.shop.price.trikot, low(S, 'trikot')); if (S.shop.auto) stockUp(S); return 0; } const c = Math.round(S.shop.stock.trikot * cost(S, 'trikot') * .5); S.shop.stock.trikot = 0; if (c) { S.money += c; S.ledger.push({ day: S.day, label: 'Fanshop', sum: c }); } return c; }
export function summer(S) { // neue Saison
  init(S); S.shop.sold = all(() => 0); S.shop.last = null; S.fan.log = []; return [];
}
