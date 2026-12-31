// Fans und Fanshop: Begeisterung, Fanklub, Aktionen, Fanartikel mit Lager und Preisen. Ohne Oberfläche.
// S.fans ist die Begeisterung (5 bis 95), S.fan der Fanklub, S.shop der Fanshop.
import { makeRng } from './rng.js';
import { lv, mine, next, main, crowdFor, team } from './season.js';
import { isDerby } from './travel.js';
import { matchDate, short } from './calendar.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stamp = S => `${S.year}/${S.day}`, BASE = { 1: 900, 2: 450, 3: 180 };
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
const pop = p => (p.s?.goals || 0) * .5 + (p.s?.saves || 0) * .12 + (p.s?.best || 0) * 3 + main(p) * 1.2 + (p.age <= 21 ? 5 : 0);
export const stars = S => [...mine(S).players].sort((a, b) => pop(b) - pop(a) || (a.id < b.id ? -1 : 1)).slice(0, 3);
export const loved = (S, p) => S.results.length >= 3 && stars(S)[0] === p;
export function sold(S, p) { if (!loved(S, p)) return ''; cheer(S, -4, `${p.last} verkauft`); return ` Die Fans sind sauer, ${p.last} war ihr Liebling.`; }

// ---------- Fanshop ----------
const pull = (S, k, price) => { const i = ITEMS[k], e = i.price / (i.price - i.cost) * (1.25 - S.fans / 200); return (i.price / price) ** e; }; // begeisterte Fans zahlen auch mehr
// Trikots: was Ausstatter und Entwurf ausmachen, steht in S.shirt
export const cost = (S, k) => (k === 'trikot' && S.shirt?.cost) || ITEMS[k].cost, low = (S, k) => { const i = ITEMS[k]; return Math.max(i.lo, Math.ceil((cost(S, k) + 1) / i.step) * i.step); };
const fresh = S => { const s = S.shirt, d = s ? s.from : 0; return (d !== null && S.day >= d && S.day < d + 4 ? 2.2 : .85) * (s ? s.hit * (s.pull || 1) : 1); };
const month = d => d.getUTCMonth();
// Erwartete Käufe an einem Spieltag mit v Besuchern; der Rest kommt aus dem Fanklub
export function demand(S, k, v, o = {}, price = S.shop.price[k]) {
  const boost = (k === 'trikot' ? fresh(S) : 1) * (o.xmas ? 1.7 : 1) * (o.derby && k === 'schal' ? 1.8 : 1) * (o.family ? (k === 'tier' ? 2.2 : 1.3) : 1) * (o.won ? 1.15 : 1);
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

// ---------- Aktionen ----------
// Aktionen wirken am stärksten, wenn die Stimmung noch Luft nach oben hat
export const effect = (S, v) => v * clamp((90 - S.fans) / 40, .15, 1); const please = (S, v, t) => cheer(S, effect(S, v), t);
const r100 = v => Math.round(v / 100) * 100;
export const ACTS = {
  autogramm: { name: 'Autogrammstunde', x: 'Die Mannschaft schreibt einen Nachmittag lang. Alle sind 3 % weniger frisch.', up: 1.5, cost: 0, cool: 3, go(S) { for (const p of mine(S).players) p.fresh = Math.max(20, p.fresh - 3); please(S, 1.5, 'Autogrammstunde'); } },
  schule: { name: 'Handballtag an Schulen', x: 'Trainer und Spieler besuchen Schulen und bringen Bälle mit.', up: .8, cost: 1500, cool: 5, go(S) { S.fan.members = Math.round(S.fan.members * 1.05); please(S, .8, 'Handballtag an Schulen'); } },
  familie: { name: 'Familientag', x: 'Für das nächste Heimspiel: ein Viertel mehr Zuschauer und mehr Umsatz im Fanshop, aber 30 % weniger Einnahmen je Karte.', up: 1, cost: 0, cool: 4, home: true, go(S) { S.fan.family = stamp(S); please(S, 1, 'Familientag'); } },
  fest: { name: 'Großes Fanfest', x: 'Musik, Torwandwerfen und alle Spieler zum Anfassen.', up: 4, cost: 5000, cool: 12, go(S) { S.fan.members = Math.round(S.fan.members * 1.06); please(S, 4, 'Fanfest'); } },
};
export const actCost = (S, k) => r100(ACTS[k].cost * lv(S).money);
// Erster Spieltag, vor dem eine Aktion wieder geht: Pause, eine Aktion je Woche, Heimspiel. null: erst in der neuen Saison
function when(S, k) {
  const a = ACTS[k], l = S.fan.acts[k]; for (let d = Math.max(S.day + (S.fan.week === stamp(S) ? 1 : 0), l?.[0] === S.year ? l[1] + a.cool : 0); d < S.fixtures.length; d++) if (S.fixtures[d].some(x => (a.home ? x[0] === S.me : x.includes(S.me)))) return d; return null;
}
const from = (S, d) => { const x = matchDate(S, d - 1); x.setUTCDate(x.getUTCDate() + 1); return short(x); }; // Eine neue Woche beginnt am Tag nach dem Spiel
// Ein Satz über den Aktionen: Geht gerade etwas, und wenn nicht, was als Nächstes?
export function plan(S) {
  if (S.over || !next(S)) return 'Die Saison ist vorbei. Aktionen gibt es wieder in der neuen Saison.'; const used = S.fan.week === stamp(S); if (!used && Object.keys(ACTS).some(k => !why(S, k))) return 'Eine Aktion ist in dieser Woche möglich.';
  const w = Object.keys(ACTS).map(k => [k, when(S, k)]).filter(x => x[1] !== null && x[1] > S.day).sort((a, b) => a[1] - b[1])[0], then = w ? ` ${used ? 'Die nächste geht' : `Als Nächstes geht: ${ACTS[w[0]].name}`} ab Sonntag, ${from(S, w[1])}` : ''; return `${used ? 'Für diese Woche hast du schon eine Aktion gemacht.' : 'Gerade ist keine Aktion möglich.'}${then}`;
}
export function why(S, k) { // Grund, warum eine Aktion gerade nicht geht, sonst leer
  const a = ACTS[k], l = S.fan.acts[k]; if (S.over || !next(S)) return 'Erst wieder in der neuen Saison';
  const d = when(S, k); if (d !== S.day) { const t = d === null ? 'erst in der neuen Saison' : `ab ${from(S, d)}`; return l?.[0] === S.year && l[1] === S.day ? `Gerade gemacht, wieder ${t}` : l?.[0] === S.year && l[1] + a.cool > S.day ? `Braucht noch Pause, wieder ${t}` : S.fan.week === stamp(S) ? `Nur eine Aktion je Woche, wieder ${t}` : `Nur vor einem Heimspiel, ${t}`; }
  return S.money < actCost(S, k) ? 'Dafür reicht das Geld nicht' : '';
}
export function act(S, k) { if (why(S, k)) return false; const c = actCost(S, k), was = S.fans, club = S.fan.members; if (c) { S.money -= c; S.ledger.push({ day: S.day, label: 'Fanarbeit', sum: -c }); } S.fan.acts[k] = [S.year, S.day]; S.fan.week = stamp(S); ACTS[k].go(S); S.rev++; const up = S.fan.members - club; return `${felt(S.fans - was)}${up > 0 ? ` Der Fanklub hat ${up.toLocaleString('de-DE')} neue Mitglieder.` : ''}`; }
export const family = S => S.fan?.family === stamp(S);
export const ticket = S => (family(S) ? .7 : 1); // Anteil des Kartenpreises, der am Familientag bleibt

// ---------- Spieltag und Sommer ----------
export function matchday(S, n, d, gate, date) { // d: Tordifferenz aus eigener Sicht
  const derby = isDerby(S.teams, S.me, n.op), L = lv(S).price;
  if (gate) { const v = (L - S.price) * 1.92 / L; if (v) cheer(S, v, v > 0 ? 'Günstige Eintrittskarten' : 'Teure Eintrittskarten'); }
  cheer(S, (d > 0 ? 1.4 : d < 0 ? -1 : .2) + (derby ? (d > 0 ? 1.8 : d < 0 ? -1.4 : 0) : 0), `${d > 0 ? (derby ? 'Derbysieg' : 'Sieg') : d < 0 ? (derby ? 'Derbyniederlage' : 'Niederlage') : 'Unentschieden'} gegen ${team(S, n.op).short}`);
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
