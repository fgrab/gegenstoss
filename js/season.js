// Saisonlogik ohne Oberfläche: Spielplan, Tabelle, Training, Form, Verletzungen, Finanzen, Zeitung.
// Der Spielstand S ist reines JSON und lässt sich so speichern, wie er ist.
import * as Eg from './eigen.js';
import { Match, SLOTS, TIRED, grade, rawGrade, schnitt } from './engine.js';
export { TIRED };
import { near } from './geo.js';
import { makeRng } from './rng.js';
import { init, turn, start } from './transfer.js';
import * as M from './staff.js';
import * as Y from './youth.js';
import * as V from './travel.js';
import * as F from './fans.js';
import * as Ev from './events.js';
import * as A from './arena.js';
import * as N from './neubau.js';
import * as K from './abo.js';
import * as R from './trikot.js';
import { matchDate } from './calendar.js';
import * as G from './leagues.js';
import * as B from './review.js';
import * as Kp from './captain.js';
export { dayName, inPo, reg, real, UP, DOWN, STAFFEL, groups, group, keyOf, tabs, tabName } from './leagues.js';
const staffed = S => R.init(K.init(A.init(F.init(Y.init(M.init(init(S)))))));

// ref = übliche Stärke, money = Geldfluss gegenüber der 1. Liga
export const LEVELS = {
  1: { name: '1. Liga', ref: 70.5, running: 15000, price: 16, money: 1, cash: 150000 },
  2: { name: '2. Liga', ref: 64, running: 6200, price: 13, money: .86, cash: 110000 },
  3: { name: '3. Liga', ref: 58, running: 2300, price: 10, money: .64, cash: 80000 },
};
export const DIFF = { leicht: { name: 'Leicht', text: 'Mehr Geld, Gegner etwas schwächer.', money: 1.2, edge: -1.6 }, normal: { name: 'Normal', text: 'Ausgewogen.', money: 1, edge: 0 }, schwer: { name: 'Schwer', text: 'Weniger Geld, Gegner etwas stärker.', money: .88, edge: 1.4 } };
export const lv = S => LEVELS[S.level || 1];
export const leagueName = (S, l, st = l ? undefined : S.st) => `${S.leagues?.[(l || S.level || 1) - 1] || LEVELS[l || S.level || 1].name}${st === undefined ? '' : ` ${G.STAFFEL[st]}`}`; // ohne l die eigene, mit Staffel
const diff = S => DIFF[S.diff] || DIFF.normal;
export const RULES = {
  wageUnit: 1500,
  recover: { locker: 40, normal: 31, hart: 22 }, gain: { locker: .65, normal: 1, hart: 1.35 }, risk: { locker: .5, normal: 1, hart: 1.7 },
  upgrades: { boden: { name: 'Hallenboden', text: 'Ein federnder Boden schont die Knochen: Bei Heimspielen kostet das Laufen weniger Kraft, und es gibt weniger Verletzungen. Die Farben suchst du aus.', cost: [34000, 78000], weeks: 1 }, licht: { name: 'Licht und Ton', text: 'Macht jedes Heimspiel zum Erlebnis: Die Stimmung steigt, und der Heimvorteil wächst.', cost: [40000, 110000], weeks: 1 }, vip: { name: 'VIP-Bereich', text: 'Wenige Gäste, die viel zahlen. Und der Hauptsponsor zahlt in neuen Verträgen je Stufe 4 % mehr.', cost: [60000, 140000, 280000], weeks: 3 }, laden: { name: 'Laden', text: 'In der Halle kaufen die Besucher je Stufe 25 % mehr Fanartikel.', cost: [22000, 70000], weeks: 1 }, anfahrt: { name: 'Anfahrt', text: 'Bei großen Spielen finden nicht alle einen Parkplatz, dann bleiben viele zu Hause. Mit besserer Anbindung kommen sie.', cost: [36000, 80000, 160000], weeks: 2 }, steh: { name: 'Stehplätze', text: '300 Stehplätze mehr. Die Karte kostet dort 40 % weniger, dafür sind die Fans lauter und stärken den Heimvorteil.', cost: [22000, 42000, 75000], fixed: true, weeks: 2 }, banden: { name: 'Banden', text: 'Mehr Werbeflächen am Spielfeldrand, die du vermieten kannst.', cost: [16000, 32000, 90000], weeks: 1 }, anzeige: { name: 'Anzeige', text: 'Hebt bei jedem Heimspiel die Stimmung und bringt eine Werbefläche, die mehr als doppelt so viel kostet wie eine Bande.', cost: [28000, 95000], fixed: true, weeks: 2 }, kabine: { name: 'Kabinen', text: 'Die Spieler erholen sich jede Woche um 2 % mehr, und neue Spieler verlangen 3 % weniger Gehalt.', cost: [36000, 70000, 130000], weeks: 2 }, imbiss: { name: 'Imbiss', text: 'Verkauft bei Heimspielen Essen und Getränke.', cost: [18000, 60000, 150000], weeks: 1 }, geraete: { name: 'Trainingsgeräte', text: 'Spieler entwickeln sich je Stufe 20 % schneller.', cost: [50000, 90000, 150000], weeks: 1 }, physio: { name: 'Physiotherapie', text: 'Je Stufe mehr Erholung, weniger und kürzere Verletzungen.', cost: [40000, 80000, 130000], weeks: 2 }, halle: { name: 'Sitztribüne', text: 'Eine Reihe und 350 Sitzplätze mehr.', cost: [45000, 80000, 130000, 190000, 260000], fixed: true, weeks: 4 }, ambiente: { name: 'Gebäude', text: 'Mehr Komfort und Licht: 6 % mehr Zuschauer.', cost: [40000, 130000], fixed: true, weeks: 3 }, jugend: { name: 'Jugendzentrum', text: 'Je Stufe lernt die A-Jugend 15 % schneller, und im Sommer kommen bessere Talente.', cost: [35000, 70000, 120000], weeks: 2 } },
};
export const FOCUS = { angriff: 'Angriff', abwehr: 'Abwehr', tor: 'Torhüter', kondition: 'Kondition', talente: 'Talente', erholung: 'Erholung' };
export const INTENS = { locker: 'Locker', normal: 'Normal', hart: 'Hart' };
export const MODES = { gewinnen: 'Jetzt gewinnen', balance: 'Ausgewogen', talente: 'Talente entwickeln' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rngAt = (S, salt) => makeRng((S.seed + S.year * 7919 + S.day * 104729 + salt * 31) >>> 0);
export const team = (S, id) => S.teams.find(t => t.id === id) || S.others?.flatMap(o => o.teams).find(t => t.id === id) || S.po?.teams.find(t => t.id === id);
export const upLevel = (S, k) => S.up[k] || 0;
export function upCost(S, k) { const u = RULES.upgrades[k], c = u.cost[upLevel(S, k)]; return c && Math.round(c * (u.fixed ? 1 : [1, .75, .5][(S.level || 1) - 1]) / 1000) * 1000; }
export const mine = S => team(S, S.me);
export const hasCo = S => { const p = M.at(S, 'co'); return p ? `${M.title('co', p)} ${p.last}` : 'Dein Co-Trainer'; };
export const main = p => (p.pos === 'TW' ? p.gk : p.att * .6 + p.def * .4);
export const days = S => S.fixtures.length;
export const men = S => [...mine(S).players, ...Y.dual(S)]; // alle, die für die Mannschaft spielen dürfen
const roster = (S, t) => (t.id === S.me ? men(S) : t.players);
export const ready = t => t.players.filter(p => !p.inj && !p.ban);
export function strength(t) {
  const a = ready(t), f = a.filter(p => p.pos !== 'TW').map(p => (p.att + p.def) / 2).sort((x, y) => y - x).slice(0, 9), g = Math.max(40, ...a.filter(p => p.pos === 'TW').map(p => p.gk));
  return Math.round((f.reduce((x, y) => x + y, 0) + 2 * g) / (f.length + 2));
}

// ---------- Beginn ----------
export function schedule(ids, r, first1) { // first1: ein schon gespielter erster Spieltag, der erhalten bleibt
  const t = [...ids]; if (first1) first1.forEach(([h, a], i) => { t[i] = i % 2 ? h : a; t[ids.length - 1 - i] = i % 2 ? a : h; }); else for (let i = t.length - 1; i > 0; i--) { const j = r.int(0, i); [t[i], t[j]] = [t[j], t[i]]; }
  const n = t.length, first = [];
  for (let d = 0; d < n - 1; d++) {
    const g = []; for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; g.push((i ? i % 2 : d % 2) ? [a, b] : [b, a]); }
    first.push(g); t.splice(1, 0, t.pop());
  }
  return [...first, ...first.map(g => g.map(([h, a]) => [a, h]))];
}
export const freshStats = () => ({ games: 0, goals: 0, shots: 0, saves: 0, faced: 0, min: 0, two: 0, grades: 0, graded: 0, ast: 0, won: 0, g7: 0, k7: 0, best: 0, yel: 0, red: 0, blue: 0 });
export const seasonal = p => ({ fresh: 100, mood: 0, inj: 0, injName: '', ban: 0, start: main(p), von: undefined, s: freshStats() });
// Angriff, Abwehr und Torwart zum Saisonstart, nur für die eigene Mannschaft
export const mark = p => { p.von = [p.att, p.def, p.gk].map(v => Math.round((v || 0) * 10) / 10); return p; };
export function goalOf(S) { const n = S.teams.length, rank = [...S.teams].sort((a, b) => strength(b) - strength(a)).findIndex(t => t.id === S.me) + 1; S.goal = rank === 1 ? 1 : Math.min(n - G.DOWN[S.level || 1], rank); return S.goal; }
function setup(S) {
  const r = rngAt(S, 1), ids = S.teams.map(t => t.id);
  delete S.po; S.cal = []; delete S.gift; delete S.brk; delete S.bil; delete S.spur; delete S.blow; S.day = 0; S.trained = false; S.fixtures = schedule(ids, r); S.results = []; S.news = []; S.ledger = []; S.sponsor = null; S.over = false; S.statsFrom = 0; S.fairFrom = 0; for (const t of S.teams) t.fair = freshFair(); S.extra ||= [];
  for (const o of S.others || []) { o.fixtures = schedule(o.teams.map(t => t.id), r); o.results = []; for (const t of o.teams) { delete t.fair; t.players = t.players.map(slim); } }
  for (const t of S.teams) for (const p of t.players) { Object.assign(p, seasonal(p)); if (t.id === S.me) mark(p); }
  const st = strength(mine(S)); goalOf(S);
  const k = clamp(.94 + (st - lv(S).ref) * .035, .7, 1.25) * lv(S).money * diff(S).money * (1 + .04 * (S.up.vip || 0)), e = v => Math.round(v * k / 500) * 500;
  S.offers = [
    { id: 'fix', name: 'Obstsäfte Kellerhals', text: 'Sicheres Geld, jede Woche.', week: e(19000), win: 0, bonus: 0 },
    { id: 'win', name: 'Zweirad Wipperling', text: 'Weniger fest, dafür Prämie je Sieg.', week: e(12000), win: e(14000), bonus: 0 },
    { id: 'top', name: 'Möbel Tannhuber', text: `Große Prämie bei Platz ${S.goal} oder besser.`, week: e(12500), win: 0, bonus: e(190000) },
  ];
}
export const KEEP = ['id', 'name', 'last', 'nr', 'pos', 'age', 'att', 'def', 'gk', 'nerve', 'stamina', 'seven', 'pot']; // das genügt für Spieler anderer Ligen
export const slim = ({ id, name, last, nr, pos, age, att, def, gk, nerve, stamina, seven, pot }) => ({ id, name, last, nr, pos, age, att, def, gk, nerve, stamina, seven, pot });
export const potential = (p, r) => { p.pot ??= main(p) + (p.age <= 20 ? r.range(7, 20) : p.age <= 24 ? r.range(2, 10) : p.age <= 28 ? r.range(0, 4) : 0); };
// club: selbst gegründeter Verein, er ersetzt den schwächsten der untersten Liga an seinem Standort
export function newSeason(base, me, seed, { diff: d = 'normal', club = null, leagues = null } = {}) {
  G.setBase(base); const all = JSON.parse(JSON.stringify(base)); for (const t of all) t.level ||= 1;
  if (club) { const low = all.filter(t => t.level === 3 && (!club.geo || t.st === near(club.geo))), out = low.sort((a, b) => strength(a) - strength(b))[0]; all[all.indexOf(out)] = { ...club, level: 3, st: out.st }; me = club.id; }
  const [own, ...others] = G.split(all.filter(t => t.level < 4).map(t => ({ t, level: t.level, st: t.st })), me), { level } = own;
  const S = { level, ...(own.st === undefined ? {} : { st: own.st }), diff: d, leagues, own: !!club, others, v: 1, rev: 1, seed, me, year: 1, teams: own.teams, money: Math.round(LEVELS[level].cash * DIFF[d].money / 1000) * 1000, price: LEVELS[level].price, fans: 50, up: { geraete: 0, physio: 0, halle: 0, ambiente: club ? 0 : 3 - level }, works: [], plan: { auto: true, mode: 'balance', focus: 'angriff', intens: 'normal' }, history: [] };
  const r = makeRng(seed + 17);
  // Entwicklungsgrenze je Spieler; sie bleibt im Spiel verborgen
  for (const t of all) for (const p of t.players) potential(p, r);
  setup(S); return staffed(S);
}
// Spielstände aus der Zeit vor den drei Ligen bekommen die unteren Ligen nachgereicht
export function migrate(S, base) { G.setBase(base); return G.expand(upgrade(S, base)); }
function upgrade(S, base) {
  S.works ||= []; if (S.up.ambiente === undefined) S.up.ambiente = S.own ? 0 : 3 - (S.level || 1);
  if (S.others) return staffed(S);
  const r = makeRng(S.seed + 23); S.level = 1; S.diff = 'normal'; S.up.halle = 0;
  S.others = [2, 3].map(l => ({ level: l, teams: JSON.parse(JSON.stringify(base.filter(t => t.level === l).slice(0, 10))) }));
  for (const t of S.teams) { const b = base.find(x => x.id === t.id); if (b) t.crest ||= b.crest; }
  for (const o of S.others) { for (const t of o.teams) t.players = t.players.map(p => { potential(p, r); return slim(p); }); o.fixtures = schedule(o.teams.map(t => t.id), r); o.results = []; for (let d = 0; d < S.results.length; d++) playOther(S, o, d, r); }
  return staffed(S);
}
// Andere Ligen: Ergebnis aus der Stärke, ohne einzelne Angriffe
export function guessed(H, A, r) { const x = (strength(H) - strength(A)) * .92 + 1.4 + r.norm() * 6.6, sum = 56 + r.norm() * 5; return { h: H.id, a: A.id, hs: Math.max(12, Math.round((sum + x) / 2)), as: Math.max(12, Math.round((sum - x) / 2)) }; }
export function simulated(S, h, a, r) { const m = autoMatch(S, h, a); book(S, m, r, []); return { h, a, hs: m.home.score, as: m.away.score, best: best(m) }; }
export function playOther(S, o, d, r) {
  if (!o.fixtures[d]) return;
  const st = Object.fromEntries(o.teams.map(t => [t.id, strength(t)]));
  o.results.push(o.fixtures[d].map(([h, a]) => { const x = (st[h] - st[a]) * .92 + 1.4 + r.norm() * 6.6, sum = 56 + r.norm() * 5; return { h, a, hs: Math.max(12, Math.round((sum + x) / 2)), as: Math.max(12, Math.round((sum - x) / 2)) }; }));
}

// ---------- Neue Spieler ----------
const FIRST = 'Ben Leon Theo Emil Oskar Levin Mika Jarne Fiete Piet Anton Linus Keno Joris Tjark Malik Nico Hauke Simon Jesper Matej Luan David Adrian Kilian Bosse Milan Ivar'.split(' ');
const YOUTH = 'Ahrens Bellmann Clausen Drosten Engelke Friedrichsen Glander Hoyer Immig Jaspers Kamphus Lürssen Mönnich Neuhoff Ohms Pohlmann Rieken Schwarting Thoms Uden Velten Wolters Zander Brockhoff Düsing Eilers Garbers Hespe Kröger Maurer Aldag Bohnsack Cramer Deppe Everding Flassbeck Grabow Heuer Ipsen Jahnke Klages Ludewig Matthies Nöhren Otten Preuss Ristau Seebeck Tewes Ullrich Vogt Wendt Zarnekow Barkhausen Diekhoff Fricke Hartwig Kobus Lampe Meinders Nolting Peinemann Rusch Stelter Teichert Warnke Ackermann Bracht Dohrmann'.split(' ');
export function makePlayer(r, id, pos, lvl, age, used = new Set()) {
  const k = pos === 'TW', c = v => clamp(Math.round(v), 38, 96); let last; do last = r.pick(YOUTH); while (used.has(last) && used.size < YOUTH.length); used.add(last);
  const p = { id, name: r.pick(FIRST), last, nr: k ? r.pick([1, 12, 16, 21]) : r.int(2, 77), pos, age, att: k ? 40 : c(lvl + r.norm() * 3), def: k ? 40 : c(lvl + r.norm() * 3.5), gk: k ? c(lvl) : 20, nerve: c(58 + (age - 18) * 1.6 + r.norm() * 9), stamina: c(76 - (age - 25) * .7 + r.norm() * 6) };
  if (k) p.seven = c(lvl + r.norm() * 7); potential(p, r); return p;
}
export const SQUAD = { jung: { name: 'Junge Wilde', text: 'Schwächer zum Start, aber mit viel Entwicklung.', age: [18, 21], lvl: -2.5 }, mix: { name: 'Gemischt', text: 'Erfahrung und Talente halten sich die Waage.', age: [18, 32], lvl: 0 }, alt: { name: 'Alte Hasen', text: 'Sofort stark, baut aber bald ab.', age: [28, 34], lvl: 2.5 } };
export function makeClub(look, squad, seed) {
  const r = makeRng(seed + 5), q = SQUAD[squad], id = `v${seed}`, used = new Set(), nrs = new Set(), pos = ['TW', 'LA', 'RL', 'RM', 'RR', 'RA', 'KR', 'TW', 'LA', 'RL', 'RM', 'RR', 'RA', 'KR', 'RL', 'KR'];
  const players = pos.map((x, i) => { const p = makePlayer(r, `${id}-${i}`, x, 58 + q.lvl - (i > 6 ? 4 : 0) + r.norm() * 2.5, r.int(...q.age), used); while (nrs.has(p.nr)) p.nr = r.int(2, 77); nrs.add(p.nr); if (i > 13) { p.att = clamp(p.att - 8, 38, 96); p.def += 10; p.pot = Math.max(p.pot, main(p)); } return p; });
  return { cap: 800, coach: 'Du', style: 'Neu gegründet, mit großen Plänen.', ...look, id, players };
}
export const base = p => Math.pow(main(p) / 70, 5) * RULES.wageUnit; // übliches Gehalt nach Stärke
export const wage = p => p.pay ?? base(p);
export function fee(p) { return Math.round(4000 * Math.pow(1.155, main(p) - 50) * (p.age <= 21 ? 1 + clamp((p.pot - main(p)) / 25, 0, .8) : p.age >= 31 ? .5 : p.age >= 28 ? .8 : 1) / 1000) * 1000; }

// ---------- Tabelle ----------
export function table(S, upTo = S.results.length) { upTo = Math.min(upTo, G.reg(S)); // Aufstiegsspiele zählen nicht mit
  const T = Object.fromEntries(S.teams.map(t => [t.id, { id: t.id, g: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, last: [] }]));
  for (const day of S.results.slice(0, upTo)) for (const { h, a, hs, as } of day) for (const [me, x, y] of [[h, hs, as], [a, as, hs]]) {
    const t = T[me]; t.g++; t.gf += x; t.ga += y; const k = x > y ? 'w' : x < y ? 'l' : 'd'; t[k]++; t.pts += k === 'w' ? 2 : k === 'd' ? 1 : 0; t.last.push(k);
  }
  return Object.values(T).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || (a.id < b.id ? -1 : 1));
}
export const place = (S, id = S.me, upTo) => table(S, upTo).findIndex(t => t.id === id) + 1;
export function next(S) { const f = S.fixtures[S.day]?.find(x => x.includes(S.me)); return f && { home: f[0], away: f[1], venue: f[0] === S.me ? 'home' : 'away', op: f[0] === S.me ? f[1] : f[0] }; }
export const scorers = S => S.teams.flatMap(t => roster(S, t).map(p => ({ p, t }))).filter(x => x.p.s.goals).sort((a, b) => b.p.s.goals - a.p.s.goals);

// ---------- Trainingswoche ----------
export function autoPlan(S, t = mine(S), mode = S.plan.mode) {
  const top = ready(t).sort((a, b) => main(b) - main(a)).slice(0, 10), rest = top.reduce((n, p) => n + Math.min(100, p.fresh + RULES.recover.normal), 0) / top.length;
  const limit = { gewinnen: 93, balance: 88, talente: 82 }[mode], tired = rest < limit;
  if (mode === 'talente') return { focus: 'talente', intens: tired ? 'normal' : 'hart' };
  if (tired) return { focus: 'erholung', intens: 'locker' };
  return { focus: ['angriff', 'abwehr', 'angriff', 'tor'][S.day % 4], intens: mode === 'gewinnen' ? 'locker' : 'normal' };
}
// Entscheidungen der laufenden Woche gehen vor, sonst gilt der Co-Trainer oder die eigene Vorgabe
export const currentPlan = S => { const w = S.wk?.pick || {}, p = S.plan.auto ? autoPlan(S) : { focus: S.plan.focus, intens: S.plan.intens }; return { focus: w.focus || p.focus, intens: w.intens || p.intens, mon: w.mon || 'aus' }; };
export function recovered(S, p, plan, own = true) {
  const back = RULES.recover[plan.intens] + (plan.focus === 'erholung' ? 14 : 0) + (plan.focus === 'kondition' ? -3 : 0) + ({ frei: 5, lauf: -3 }[plan.mon] || 0) + (own ? S.up.physio * 3 + (S.up.kabine || 0) * 2 + M.rest(S) : 0) - (own && S.extra?.includes(p.id) ? 4 : 0) - (own && Y.isDual(S, p.id) ? Y.DUAL.load : 0) - Math.max(0, p.age - 28) * .7 + (p.stamina - 70) * .2;
  return clamp(p.fresh + back + Math.max(0, 62 - p.fresh) * .45, 20, 100); // wer ganz leer ist, erholt sich am stärksten
}
function develop(S, t, plan, r) {
  const own = t.id === S.me, slow = G.pace(S), kit = own ? 1 + S.up.geraete * .2 : 1, out = [];
  for (const p of t.players) {
    const was = main(p), played = clamp((p.lastMin || 0) / 45, 0, 1), room = clamp((p.pot - was) / 7, 0, 1);
    const speed = p.age <= 20 ? .24 : p.age <= 24 ? .13 : p.age <= 28 ? .06 : 0;
    const fit = plan.focus === 'talente' ? (p.age <= 21 ? 1.9 : .4) : plan.focus === 'erholung' ? .4 : plan.focus === 'kondition' ? .6 : 1;
    const g = p.inj ? 0 : speed * room * (.45 + .75 * played) * B.WEEKLY * (plan.mon === 'frei' ? .85 : 1) * RULES.gain[plan.intens] * (own && S.wk?.lost ? .6 : 1) * kit * (own ? M.teach(S, p, plan.focus) : 1) * fit * (own && S.extra?.includes(p.id) ? 1.6 : 1) * r.range(.5, 1.5) * slow;
    const old = p.age >= 32 ? -(p.age - 31) * .018 * B.WEEKLY * slow : 0;
    if (p.pos === 'TW') { p.gk = clamp(p.gk + g * (plan.focus === 'tor' ? 1.9 : 1) + old, 38, 97); if (p.seven) p.seven = clamp(p.seven + g + old, 38, 97); }
    else { p.att = clamp(p.att + g * (plan.focus === 'angriff' ? 1.6 : plan.focus === 'abwehr' ? .6 : 1) + old, 38, 97); p.def = clamp(p.def + g * (plan.focus === 'abwehr' ? 1.9 : plan.focus === 'angriff' ? .6 : 1) + old, 38, 97); }
    if (!p.inj && plan.focus === 'kondition') p.stamina = clamp(p.stamina + .35 * RULES.gain[plan.intens] * (p.stamina < 85 ? 1 : .3), 30, 95);
    if (!p.inj && plan.mon === 'lauf') p.stamina = clamp(p.stamina + (p.stamina < 85 ? .15 : .05), 30, 95);
    p.fresh = recovered(S, p, plan, own);
    out.push([p, main(p) - was]);
  }
  return out;
}
const HURT = [['Muskelverhärtung', 1], ['Prellung', 1], ['Zerrung', 2], ['Bänderdehnung', 2], ['Kapselverletzung', 3], ['Muskelfaserriss', 4], ['Bänderriss', 7]];
export function injure(S, t, p, r) {
  if (p.inj || (p.pos === 'TW' && t.players.filter(x => x.pos === 'TW' && !x.inj && !x.ban).length < 2) || ready(t).length < 11) return null;
  const [name, w] = r.weighted(HURT.map((h, i) => [h, 8 - i])); p.injName = name; p.inj = Math.max(1, w - (t.id === S.me ? Math.floor(S.up.physio / 2) : 0)); if (w >= 7) B.blow(S, t, p, r); return p;
}
export function train(S) { // vor jedem Spieltag genau einmal
  if (S.trained) return S.trainNote; const r = rngAt(S, 2), lines = [];
  for (const t of [...S.teams, ...G.guests(S)]) {
    const own = t.id === S.me, plan = own ? currentPlan(S) : autoPlan(S, t, 'balance'), d = develop(S, t, plan, r);
    const hurt = r.chance((own ? RULES.risk[plan.intens] * (1 - S.up.physio * .15) * M.risk(S) : 1) * (plan.focus === 'erholung' ? .2 : 1) * .06) ? injure(S, t, r.pick(ready(t)), r) : null;
    if (own) {
      lines.push(`Training: ${FOCUS[plan.focus]}, ${INTENS[plan.intens].toLowerCase()}.${S.wk?.lost ? ' Eine Einheit ist ausgefallen.' : ''}`);
      const b = d.sort((x, y) => y[1] - x[1])[0]; if (b[1] > .12) lines.push(`${b[0].last} hat in dieser Woche den größten Schritt gemacht.`);
      if (hurt) lines.push(`${hurt.last} hat sich im Training verletzt: ${hurt.injName}, ${weeks(hurt.inj)} Pause.`);
    }
  }
  if (S.youth) Y.train(S); S.trained = true; S.trainNote = lines.join(' '); S.rev++; return S.trainNote;
}
export const weeks = n => (n === 1 ? 'eine Woche' : `${n} Wochen`);

// ---------- Zuschauer und Geld ----------
// Während an Tribünen und Gebäude gebaut wird, sind Plätze gesperrt. ahead: so viele Spieltage voraus
export const SHUT = { halle: .22, steh: .12, ambiente: .15 }, MAXSHUT = .4;
export const shutBy = (S, k) => (SHUT[k] ? Math.round(mine(S).cap * SHUT[k] / 10) * 10 : 0);
export const closed = (S, ahead = 0) => Math.min(Math.round(mine(S).cap * MAXSHUT / 10) * 10, (S.works || []).reduce((n, w) => n + (w.left > ahead ? w.shut || 0 : 0), 0));
export const seatsNow = (S, ahead = 0) => mine(S).cap - closed(S, ahead);
export function crowdFor(S, price = S.price, opId = next(S)?.op, ahead = 0) {
  const t = mine(S), n = S.teams.length, tab = table(S), rank = tab.findIndex(x => x.id === S.me), L = lv(S), op = opId ? strength(team(S, opId)) : L.ref - .5;
  const form = tab[rank].last.slice(-4).reduce((x, k) => x + (k === 'w' ? 1 : k === 'l' ? -1 : 0), 0) / 4;
  const guest = opId && team(S, opId), pull = !guest ? 1 : (k => (k ? [1, 1.15, 1.3][k] : 0))(V.derby(S.teams, S.me, opId)) || 1 + .08 * Math.max(0, 1 - V.dist(t, guest) / 150); // Derbys ziehen, nahe Gäste bringen Fans mit
  const now = opId && F.family(S, S.day + ahead) ? 1.25 : 1; // Familientag
  const want = F.extra(S) + now * pull * t.cap * (.42 + S.fans * .005 + (S.results.length ? (1 - rank / (n - 1) * 2) * .1 : 0) + form * .06 + (op - L.ref + .5) * .012) * (1 + .06 * (upLevel(S, 'ambiente') - (3 - (S.level || 1)))) * Math.pow(L.price / price, 1.15);
  return Math.min(seatsNow(S, ahead), Math.round(K.crowd(S, A.reach(S, clamp(N.draw(S, want), t.cap * .1, t.cap)))));
}
export const wages = t => Math.round(t.players.reduce((n, p) => n + wage(p), 0) / 100) * 100;
export const work = (S, k) => S.works?.find(w => w.k === k);
export function invest(S, k) { // bezahlt sofort, fertig nach der Bauzeit
  const c = upCost(S, k), u = RULES.upgrades[k]; if (!c || S.money < c || work(S, k) || N.stopped(S, k)) return false;
  S.money -= c; (S.works ||= []).push({ k, left: u.weeks, ...(SHUT[k] ? { shut: shutBy(S, k) } : {}) }); S.ledger.push({ day: S.day, label: `${u.name}, Stufe ${upLevel(S, k) + 1}`, sum: -c }); S.rev++; return true;
}
function build(S) {
  const done = []; for (const w of S.works || []) if (--w.left <= 0) { S.up[w.k] = upLevel(S, w.k) + 1; if (w.k === 'halle') mine(S).cap += 350; if (w.k === 'steh') mine(S).cap += A.STAND; done.push({ t: `Fertig: ${RULES.upgrades[w.k].name}, Stufe ${S.up[w.k]}`, x: RULES.upgrades[w.k].text }); }
  S.works = (S.works || []).filter(w => w.left > 0); return done;
}
// Großer Einlauf beim ersten Heimspiel, gegen Erzrivalen, in der Aufstiegsrunde und beim letzten Heimspiel der Saison, sonst der kurze
// Großer Einlauf: zu Hause auch beim ersten und letzten Heimspiel, auswärts nur beim Erzrivalen und in der Aufstiegsrunde
export function occasion(S) { const home = S.fixtures.map((f, d) => (f.some(x => x[0] === S.me) ? d : -1)).filter(d => d >= 0), n = next(S); return G.inPo(S) || V.derby(S.teams, n.home, n.away) === 2 || (n.venue === 'home' && (S.day === home[0] || S.day === home.filter(d => d < G.reg(S)).at(-1))) ? 'gross' : 'klein'; }
// So sieht eine Halle aus: Reihen nach Plätzen, Ausstattung nach Liga oder Ausbau
export const hallOf = (S, t) => ({ ...(t.id === S.me ? A.look(S) : A.other(t.level || S.level || 1)), rows: clamp(Math.round(2 + (t.cap - (t.id === S.me ? A.standing(S) : 0) - 800) / 350), 2, 7), a: t.id === S.me ? upLevel(S, 'ambiente') : clamp(3 - (t.level || S.level || 1), 0, 2), closed: t.id === S.me ? closed(S) / t.cap : 0 });
// Zuschauer und Auslastung für Kulisse und Klang. Auswärts wird aus Tabelle und Stärke geschätzt
export function turnout(S) {
  const n = next(S), t = team(S, n.home), derby = V.derby(S.teams, n.home, n.away), tab = table(S), rank = tab.findIndex(x => x.id === t.id), gate = n.venue === 'home' ? crowdFor(S) : Math.round(t.cap * (derby === 2 ? .97 : clamp(.62 + .12 * derby + (S.results.length ? (.5 - rank / (tab.length - 1)) * .3 : 0) + (strength(t) - lv(S).ref) * .015 + rngAt(S, 77).range(-.08, .08), .35, 1)));
  return { gate, fill: gate / t.cap, support: V.support(S), choreo: V.choreo(S) };
}

// ---------- Spieltag ----------
const guest = (S, h, a) => ({ ...team(S, a), players: V.tire(team(S, a).players, V.guestTired(S, team(S, h), team(S, a))) });
export function autoMatch(S, h, a) { const m = new Match({ home: team(S, h), away: guest(S, h, a), user: null, seed: rngAt(S, h.length * 7 + S.teams.findIndex(t => t.id === h) * 13).int(1, 1e9) }), g = m.play(); let x = g.next(); while (!x.done) x = g.next(); return m; }
// Höchstens 16 Spieler stehen im Spieltagskader: Aufgestellte, dann die eigene Auswahl (S.kader). Was offen ist, füllt der Co-Trainer: zwei Torhüter, je Position die zwei Besten, dann die Stärksten
export const SEATS = 16;
export function squad(S) {
  const l = ready({ players: men(S) }); if (l.length <= SEATS) return l; const own = new Set(S.kader || []), set = new Set([...Object.values(S.line || {}), ...Object.values(S.duo || {})]), rank = p => l.filter(x => x.pos === p.pos && main(x) > main(p)).length;
  const v = p => (set.has(p.id) ? 4000 : 0) + (own.has(p.id) ? 2000 : 0) + (rank(p) < 2 ? 500 : p.pos === 'TW' ? -500 : 0) + main(p); const s = [...l].sort((a, b) => v(b) - v(a)), in_ = s.slice(0, SEATS), tw = p => p.pos === 'TW'; if (!in_.some(tw) && s.some(tw)) in_[SEATS - 1] = s.find(tw); return in_;
}
// Tauscht Bank und Tribüne. Wer gerade verletzt oder gesperrt ist, behält seinen Platz in der Auswahl
export function reseat(S, into, out) {
  const cur = squad(S).map(p => p.id), gone = men(S).filter(p => (p.inj || p.ban) && S.kader?.includes(p.id)).map(p => p.id); S.kader = [...cur.filter(id => id !== out), ...gone, into]; for (const k in S.duo) if (S.duo[k] === out) delete S.duo[k]; S.rev++;
}
// Wer zum nächsten Spiel nicht im Kader steht, mit der Müdigkeit der Anreise
export const stands = S => { const q = squad(S), l = men(S).filter(p => !q.includes(p)); return V.arrived(S) ? l : V.tire(l, V.ownTrip(S)?.loss); };
export function userMatch(S) { const n = next(S), side = id => (id === S.me ? { ...mine(S), kit: R.worn(S), band: Kp.order(S), players: V.arrived(S) ? squad(S) : V.tire(squad(S), V.ownTrip(S)?.loss) } : id === n.away ? guest(S, n.home, id) : team(S, id)), derby = V.derby(S.teams, n.home, n.away), m = new Match({ home: side(n.home), away: side(n.away), user: n.venue, year: S.year, seed: rngAt(S, 99).int(1, 1e9), edge: diff(S).edge + (S.spur?.d === S.day ? S.spur.v : 0), floor: n.venue === 'home' ? 1 - A.FLOOR.drain * upLevel(S, 'boden') : 1, crowd: n.venue === 'home' ? .45 + .7 * crowdFor(S) / mine(S).cap + A.loud(S, crowdFor(S)) + .3 * V.support(S) : [1, 1.07, 1.15][derby] - .4 * V.support(S) }); m.derby = derby; return m; }
function book(S, m, r, hurt) {
  const soft = m.home.team.id === S.me ? 1 - A.FLOOR.hurt * upLevel(S, 'boden') : 1; if (!G.inPo(S)) for (const [X, O] of [[m.home, m.away], [m.away, m.home]]) { const f = (team(S, X.team.id).fair ||= freshFair()), n = k => X.players.filter(p => p[k]).length; f.g++; f.y += n('yellow'); f.two += X.st.two; f.r += n('red'); f.b += n('blue'); f.s7 += O.st.seven; }
  for (const X of [m.home, m.away]) {
    const t = team(S, X.team.id);
    for (const p of t.id === S.me ? [...t.players, ...(S.youth?.list || []).filter(p => p.s)] : t.players) { if (p.inj) { p.inj--; p.s.miss = (p.s.miss || 0) + 1; } if (p.ban) p.ban--; p.lastMin = 0; } // Spiel ausgesetzt
    for (const q of X.players) {
      const p = roster(S, t).find(x => x.id === q.id), g = grade(q), min = q.sec / 60; p.fresh = Math.round(q.energy); p.lastMin = min; p.lastGrade = g;
      if (min >= 1 || q.shots || q.faced) { const s = p.s; s.graded ??= s.games; s.games++; s.goals += q.goals; s.shots += q.shots; s.saves += q.saves; s.faced += q.faced; s.min += min; s.two += q.two; for (const [k, v] of [['ast', q.ast], ['won', q.won], ['g7', q.goals7], ['k7', q.saves7], ['yel', q.yellow], ['red', +q.red], ['blue', +!!q.blue]]) s[k] = (s[k] || 0) + v; if (g) { s.graded++; s.grades += g; } }
      p.mood = clamp(p.mood * .75 + (g ? (3.4 - g) * .8 : 0) + r.norm() * .5, -5, 5);
      if (q.blue) { p.ban = 1; hurt.push({ t, p, ban: true }); }
      const phys = soft * (t.id === S.me ? (1 - S.up.physio * .15) * M.risk(S) : 1);
      if (r.chance(.014 * min / 60 * (p.fresh < 50 ? 1.8 : 1) * phys) && injure(S, t, p, r)) hurt.push({ t, p });
    }
  }
}
// Verbucht den Spieltag. um = gespieltes Match des Nutzers, story = Schlagzeile dazu
export function finishDay(S, um, story) {
  const r = rngAt(S, 3), n = next(S), before = table(S), hurt = [], res = [], rated = [], gate = n.venue === 'home' ? crowdFor(S) : 0;
  for (const [h, a] of S.fixtures[S.day]) { const m = [h, a].includes(S.me) ? um : autoMatch(S, h, a); res.push({ h, a, hs: m.home.score, as: m.away.score, best: best(m) }); rated.push(...rate(m)); book(S, m, r, hurt); }
  S.statsFrom ??= S.day; S.fairFrom ??= S.day; const seven = SLOTS.map(pos => rated.filter(x => x.pos === pos).sort((a, b) => a.v - b.v)[0]).filter(Boolean), star = [...seven].sort((a, b) => a.v - b.v)[0];
  for (const x of seven) { const p = roster(S, team(S, x.team)).find(p => p.id === x.id); p.s.best = (p.s.best || 0) + 1; }
  S.results.push(res);
  const my = res.find(x => [x.h, x.a].includes(S.me)), d = (my.h === S.me ? 1 : -1) * (my.hs - my.as), items = [];
  if (gate) { items.push(['Eintritt', Math.round(A.take(S, gate) * F.ticket(S))]); }
  Kp.after(S, d); const shop = F.matchday(S, n, d, gate, matchDate(S, S.day)); if (shop) items.push(['Fanshop', shop]); { const x = R.matchday(S, gate); if (x) items.push(['Sondertrikot', x]); }
  items.push(...A.matchday(S, gate));
  if (n.venue === 'away') items.push(['Auswärtsfahrten', -V.ownTrip(S).cost]);
  if (S.sponsor) { items.push(['Sponsor', S.sponsor.week]); if (d > 0 && S.sponsor.win) items.push(['Siegprämie', S.sponsor.win]); }
  items.push(['Gehälter', -wages(mine(S))], ['Laufende Kosten', -lv(S).running]); if (M.cost(S)) items.push(['Mitarbeiter', -M.cost(S)]); if (S.youth) Y.play(S, n.op);
  for (const [label, sum] of items) { S.money += sum; S.ledger.push({ day: S.day, label, sum }); }
  for (const o of S.others || []) playOther(S, o, S.day, r);
  const seen = { gate, cap: mine(S).cap, shut: closed(S) }, built = [...N.progress(S), ...build(S)], pap = paper(S, before, res, hurt, story, seen, r), mile = Eg.after(S, um); // Plätze vor der Fertigstellung merken pap.items = [...built, ...mile.map(({ t, x }) => ({ t, x })), ...pap.items].slice(0, 6);
  S.mile = mile; S.news.push({ ...pap, seen, seven: seven.map(({ v, ...x }) => x), star: star.id }); S.day++; S.trained = false; S.trainNote = '';
  if (G.advance(S)) { finishSeason(S); B.close(S, rngAt(S, 8)); } else F.after(S);
  S.rev++; return S.news.at(-1);
}
const best = m => { const [p, X] = [m.home, m.away].flatMap(X => X.players.map(p => [p, X])).sort((a, b) => b[0].goals - a[0].goals)[0]; return { last: p.last, goals: p.goals, team: X.team.short }; };

// Noten für die Sieben des Spieltags; ein Sieg zählt etwas mit
const rate = m => [m.home, m.away].flatMap(X => X.players.filter(p => (p.pos === 'TW' ? p.faced >= 18 : p.sec >= 1200)).map(p => ({ pos: p.pos, id: p.id, last: p.last, team: X.team.id, note: grade(p), x: p.pos === 'TW' ? `${p.saves} von ${p.faced} gehalten` : [`${p.goals} ${p.goals === 1 ? 'Tor' : 'Tore'}`, p.ast ? `${p.ast} ${p.ast === 1 ? 'Vorlage' : 'Vorlagen'}` : ''].filter(Boolean).join(', '), v: rawGrade(p) - (X.score > (X === m.home ? m.away : m.home).score ? .3 : 0) })));

// ---------- Fairness ----------
// Strafpunkte: Gelb 1, Zeitstrafe 2, Rot 5, Blau 10. Verglichen wird je Spiel
export const freshFair = () => ({ g: 0, y: 0, two: 0, r: 0, b: 0, s7: 0 });
export const FAIR = { y: 1, two: 2, r: 5, b: 10 };
export function fairness(S) {
  const L = S.teams.map(t => { const f = t.fair || freshFair(), v = Object.entries(FAIR).reduce((n, [k, w]) => n + f[k] * w, 0); return { t, ...f, pts: v, per: f.g ? v / f.g : 0 }; }).sort((a, b) => (b.g > 0) - (a.g > 0) || a.per - b.per || a.s7 - b.s7), g = L.reduce((n, x) => n + x.g, 0);
  return { list: L, avg: g ? Object.fromEntries(['y', 'two', 'r', 'b', 's7', 'pts'].map(k => [k, L.reduce((n, x) => n + x[k], 0) / g])) : null, from: S.fairFrom ?? S.day };
}
// ---------- Ranglisten ----------
const one = x => x.toFixed(1).replace('.', ',');
export const RANKS = {
  tore: ['Tore', p => p.s.goals], ast: ['Vorlagen', p => p.s.ast || 0], punkte: ['Tore und Vorlagen', p => p.s.goals + (p.s.ast || 0)], g7: ['Siebenmetertore', p => p.s.g7 || 0], won: ['Ballgewinne', p => p.s.won || 0],
  par: ['Paraden', p => p.s.saves], quote: ['Paradenquote', (p, S) => (p.s.faced >= S.results.length * 12 ? p.s.saves / p.s.faced * 100 : 0), v => `${one(v)} %`], k7: ['Gehaltene Siebenmeter', p => p.s.k7 || 0],
  note: ['Beste Note', (p, S) => (p.s.games >= S.results.length * .6 && schnitt(p.s) ? 7 - schnitt(p.s) : 0), v => one(7 - v)], best: ['Sieben des Spieltags', p => p.s.best || 0], two: ['Zeitstrafen', p => p.s.two],
};
export const SINCE = ['ast', 'punkte', 'g7', 'won', 'k7', 'best']; // erst später eingeführt, alte Spielstände zählen ab dann
export function ranking(S, k) { const [, f, show = v => v] = RANKS[k]; return S.teams.flatMap(t => roster(S, t).map(p => ({ p, t, v: f(p, S) }))).filter(x => x.v > 0).sort((a, b) => b.v - a.v).map(x => ({ ...x, text: show(x.v) })); }

// ---------- Kader einschätzen ----------
export const room = p => { const x = p.pot - main(p); return x >= 8 ? 'viel' : x >= 3 ? 'etwas' : 'kaum'; };
export function posRank(S, p) { const l = S.teams.flatMap(t => t.players.filter(x => x.pos === p.pos)).sort((a, b) => main(b) - main(a)); return { n: l.findIndex(x => x.id === p.id) + 1, of: l.length }; }
export function hints(S) {
  const t = mine(S), out = [], top = (x, pos) => Math.max(0, ...ready(x).filter(p => p.pos === pos).map(main)), n = S.teams.length;
  const g = SLOTS.map(pos => ({ pos, own: top(t, pos), rank: S.teams.filter(x => top(x, pos) > top(t, pos)).length + 1, avg: S.teams.reduce((a, x) => a + top(x, pos), 0) / n })).sort((a, b) => (a.own - a.avg) - (b.own - b.avg)), w = g[0], b = g.at(-1);
  out.push({ t: `Größte Baustelle: ${w.pos}`, x: `Dein Bester dort ist Nummer ${w.rank} von ${n} Vereinen. Am stärksten bist du auf ${b.pos} (Nummer ${b.rank}).` });
  const plan = currentPlan(S), tired = ready(t).filter(p => (S.trained ? p.fresh : recovered(S, p, plan)) < TIRED);
  if (tired.length) out.push({ t: 'Braucht eine Pause', x: `${tired.map(p => p.last).join(', ')}: beim Anwurf unter ${TIRED} % Frische und damit schwächer.` });
  const young = ready(t).filter(p => p.age <= 21 && room(p) === 'viel' && S.results.length >= 2 && p.s.min / S.results.length < 15);
  if (young.length) out.push({ t: 'Talent ohne Spielpraxis', x: `${young.map(p => `${p.last} (${p.age}, ${p.pos})`).join(', ')}: viel Luft nach oben, spielt aber kaum. Mit 45 Minuten je Spiel lernt er mehr als doppelt so schnell.` });
  for (const pos of SLOTS) { const [a, c] = ready(t).filter(p => p.pos === pos).sort((x, y) => main(y) - main(x)); if (a && c && c.mood - a.mood > 3 && main(a) - main(c) < 6) { out.push({ t: `${c.last} drängt in die Startsieben`, x: `Er ist auf ${pos} in besserer Form als ${a.last}.` }); break; } }
  return out;
}
export function toggleExtra(S, id) { S.extra ||= []; if (S.extra.includes(id)) S.extra = S.extra.filter(x => x !== id); else if (S.extra.length < 2) S.extra.push(id); else return false; S.rev++; return true; }

// ---------- Finanzplanung ----------
const winP = (S, h, a) => 1 / (1 + Math.exp(-((strength(team(S, h)) - strength(team(S, a))) * .2 + .12)));
// Rechnet den Rest der Saison hoch: erwartet und vorsichtig (halb so viele Siege, weniger Zuschauer, zwei Plätze schlechter)
export function forecast(S, sp = S.sponsor) {
  const pts = Object.fromEntries(table(S).map(t => [t.id, t.pts])), cost = wages(mine(S)) + lv(S).running + M.cost(S); let e = S.money, l = S.money, shop = 0; const run = F.running(S), more = { ...S.shop.stock }, rest = { ...S.shop.stock }, exp = [e], low = [l];
  for (let d = S.day; d < days(S); d++) { const c = Ev.due(S, d); e -= c; l -= c; for (const [h, a] of S.fixtures[d]) {
    const p = winP(S, h, a); if (d < G.reg(S)) pts[h] += 2 * p, pts[a] += 2 * (1 - p); if (h !== S.me && a !== S.me) continue;
    const w = h === S.me ? p : 1 - p, seen = h === S.me ? crowdFor(S, S.price, a, d - S.day) : 0, gate = h === S.me ? (v => A.take(S, v, S.price, d - S.day) * F.ticket(S, d) + A.snacks(S, v) + A.vips(S) * A.vipPrice(S) - A.fine(S, d) + R.expect(S, d, v))(seen) : 0, ad = A.expect(S, d - S.day), way = h === S.me ? 0 : V.trip(S, mine(S), team(S, h)).bus;
    const o = { p: w, xmas: F.isXmas(matchDate(S, d)), derby: V.derby(S.teams, h, a), family: F.family(S, d) }, sm = run ? F.outlook(S, d, seen, o, more, true) : 0, sl = run ? F.outlook(S, d, seen * .85, { ...o, p: w * .5 }, rest, S.shop.auto, .9) : 0; shop += sm; e += sm; l += sl;
    e += gate + ad - way + (sp?.week || 0) + (sp?.win || 0) * w - cost; l += gate * .85 + ad - way + (sp?.week || 0) + (sp?.win || 0) * w * .5 - cost; exp.push(e); low.push(l);
  } }
  const rank = Object.keys(pts).sort((a, b) => pts[b] - pts[a]).indexOf(S.me) + 1, n = S.teams.length, prize = k => prizeFor(S, k), bad = Math.min(n, rank + 2);
  const bonus = k => (sp?.bonus && k <= S.goal ? sp.bonus : 0);
  return { exp, low, place: rank, bad, end: e + prize(rank) + bonus(rank), endLow: l + prize(bad) + bonus(bad), cost, shop };
}
const prizeFor = (S, k) => Math.round((S.teams.length + 1 - k) / S.teams.length * 120 * lv(S).money) * 1000 + (S.level === 2 && k <= G.UP[2] ? 90000 : 0); // in der 2. Liga mit Aufstiegsprämie
export function past(S) { let v = S.money - S.ledger.reduce((n, x) => n + x.sum, 0); const out = [v]; for (let d = 0; d < S.day; d++) { v += S.ledger.filter(x => x.day === d).reduce((n, x) => n + x.sum, 0); out.push(v); } out[S.day] = S.money; return out; }
export function afford(S, k, f = forecast(S)) {
  const c = upCost(S, k); if (!c) return null; const eur = v => `${(Math.round(v / 1000) * 1000).toLocaleString('de-DE')} €`;
  if (S.money < c) { const i = f.exp.findIndex(v => v >= c); return i > 0 ? { k: 'wait', t: `Voraussichtlich nach dem ${S.day + i}. Spieltag bezahlbar.` } : f.end >= c ? { k: 'wait', t: 'Erst mit den Prämien am Saisonende bezahlbar.' } : { k: 'no', t: 'Diese Saison voraussichtlich nicht bezahlbar.' }; }
  const bad = f.low.findIndex(v => v - c < 0); if (bad >= 0) return { k: 'risk', t: `Riskant: Läuft es schlecht, bist du nach dem ${S.day + bad}. Spieltag im Minus.` };
  return { k: 'ok', t: `Gut bezahlbar: Am Saisonende blieben etwa ${eur(f.end - c)}.` };
}

// ---------- Zeitung ----------
function paper(S, before, res, hurt, story, { gate, cap, shut }, r) {
  const now = table(S), nm = id => team(S, id).short, rk = id => before.findIndex(t => t.id === id), out = [], po = G.inPo(S);
  if (po) for (const x of res.filter(x => ![x.h, x.a].includes(S.me))) out.push({ t: `Aufstiegsrunde: ${nm(x.h)} gegen ${nm(x.a)} ${x.hs}:${x.as}`, x: `${x.best.last} traf ${x.best.goals} Mal.` });
  const dz = res.filter(x => ![x.h, x.a].includes(S.me) && V.derby(S.teams, x.h, x.a) === 2).sort((a, b) => Math.abs(a.hs - a.as) - Math.abs(b.hs - b.as))[0]; if (dz) out.push({ t: dz.hs === dz.as ? `Kein Sieger im Derby` : `${nm(dz.hs > dz.as ? dz.h : dz.a)} gewinnt das Derby`, x: `${nm(dz.h)} gegen ${nm(dz.a)} endete ${dz.hs}:${dz.as}.` });
  const lead = now[0], was = before[0];
  if (S.results.length > 1 && !po) out.push(lead.id !== was.id ? { t: `${nm(lead.id)} übernimmt die Spitze`, x: `Mit ${lead.pts} Punkten zieht ${nm(lead.id)} an ${nm(was.id)} vorbei.` } : { t: r.pick([`${nm(lead.id)} bleibt vorn`, `Niemand holt ${nm(lead.id)} ein`]), x: `${lead.pts} Punkte aus ${lead.g} Spielen, Verfolger ${nm(now[1].id)} hat ${now[1].pts}.` });
  if (S.others?.length && S.day % 6 === 5 && !po) { const o = S.others[S.day % S.others.length], [a, b] = table(o); out.push({ t: `${leagueName(S, o.level, o.st)}: ${nm(a.id)} führt`, x: `${a.pts} Punkte aus ${a.g} Spielen, dahinter lauert ${nm(b.id)} mit ${b.pts}.` }); }
  const others = res.filter(x => ![x.h, x.a].includes(S.me));
  const up = !po && S.results.length > 3 && others.map(x => ({ x, w: x.hs > x.as ? x.h : x.a, l: x.hs > x.as ? x.a : x.h })).filter(o => o.x.hs !== o.x.as && rk(o.w) - rk(o.l) >= 4).sort((a, b) => (rk(b.w) - rk(b.l)) - (rk(a.w) - rk(a.l)))[0];
  if (up) out.push({ t: `Überraschung: ${nm(up.w)} schlägt ${nm(up.l)}`, x: `${up.x.hs}:${up.x.as} hieß es am Ende. ${up.x.best.last} kam auf ${up.x.best.goals} Tore.` });
  else if (!po) { const big = others.sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as))[0]; if (Math.abs(big.hs - big.as) >= 9) { const w = big.hs > big.as ? big.h : big.a; out.push({ t: `Kantersieg für ${nm(w)}`, x: `${nm(big.h)} gegen ${nm(big.a)} endete ${big.hs}:${big.as}.` }); } else { const s = others.sort((a, b) => b.best.goals - a.best.goals)[0]; out.push({ t: `${s.best.last} trifft ${s.best.goals} Mal`, x: `Der Mann von ${s.best.team} war beim ${s.hs}:${s.as} zwischen ${nm(s.h)} und ${nm(s.a)} kaum zu halten.` }); } }
  const ch = V.MOTIV[V.choreo(S)]; if (ch) out.unshift({ t: 'Die Fans zeigen ihre Choreo', x: ch });
  const mineHurt = hurt.filter(x => x.t.id === S.me); for (const { p, ban } of mineHurt) out.push(ban ? { t: `Sperre für ${p.last}`, x: 'Nach der Blauen Karte fehlt er im nächsten Spiel.' } : { t: `${p.last} fällt aus`, x: `Diagnose ${p.injName}, ${weeks(p.inj)} Pause.` });
  if (!mineHurt.length) { const o = hurt.find(x => !x.ban); if (o) out.push({ t: `${o.t.short} bangt um ${o.p.last}`, x: `${o.p.injName}, voraussichtlich ${weeks(o.p.inj)} Pause.` }); }
  const mv = place(S, S.me, S.results.length - 1) - place(S); if (S.results.length > 1 && mv && !po) out.push({ t: `${mine(S).short} ${mv > 0 ? 'klettert' : 'rutscht ab'} auf Platz ${place(S)}`, x: mv > 0 ? r.pick(['Der Vorstand soll beim Mittagessen gelächelt haben.', 'Am Kiosk vor der Halle wird schon gerechnet.']) : r.pick(['Im Umfeld wird es unruhiger.', 'Der Hausmeister sagt, er habe es kommen sehen.']) });
  if (gate && (!story.kurz || gate >= cap - shut)) out.push({ t: gate >= cap - shut ? 'Ausverkauft!' : `${gate.toLocaleString('de-DE')} Zuschauer`, x: gate >= cap - shut ? `Alle ${gate.toLocaleString('de-DE')} ${shut ? 'freigegebenen ' : ''}Plätze waren besetzt.${shut ? ` ${shut.toLocaleString('de-DE')} waren wegen der Bauarbeiten gesperrt.` : ''}` : `Platz wäre für ${(cap - shut).toLocaleString('de-DE')} gewesen.` });
  return { day: S.day, ...story, items: out.slice(0, 6) };
}

// ---------- Saisonende ----------
export function shift(t, d) { for (const p of t.players) for (const k of ['pot', ...(p.pos === 'TW' ? ['gk', 'seven'] : ['att', 'def'])]) p[k] = clamp((p[k] ?? 50) + d, 38, 97); }
function finishSeason(S) {
  const tab = table(S), pl = place(S), prize = prizeFor(S, pl), up = S.po && S.level === 3 ? S.po.up.includes(S.me) : S.level > 1 && pl <= G.UP[S.level], low = !!S.others?.length && pl > tab.length - G.DOWN[S.level || 1], down = low && S.level < 3, stay = low && S.level === 3 && G.real(S), items = [['Platzierungsprämie', prize]];
  if (S.sponsor?.bonus && pl <= S.goal) items.push([`Prämie ${S.sponsor.name}`, S.sponsor.bonus]);
  if (up && S.level === 3) items.push(['Aufstiegsprämie', 50000]); if (stay) { items.push(['Nachrücker-Auflage', -G.STAY]); F.cheer(S, -6, 'Sportlich abgestiegen'); }
  for (const [label, sum] of items) { S.money += sum; S.ledger.push({ day: S.day, label, sum }); }
  const g = scorers(S)[0]; S.over = true;
  S.moved = up ? 'up' : down ? 'down' : stay ? 'stay' : ''; S.history.push({ year: S.year, level: S.level || 1, st: S.st, moved: S.moved, place: pl, goal: S.goal, champion: team(S, tab[0].id).name, scorer: `${g.p.last} (${g.t.short}), ${g.p.s.goals} Tore` });
}
export function nextSeason(S) {
  const r = rngAt(S, 5), gone = turn(S, r), mv = G.moves(S), rise = (S.po?.teams || []).filter(t => S.po.up.includes(t.id)), all = G.groups(S).flatMap(o => o.teams.map(t => ({ t, level: mv.find(m => m.id === t.id)?.to || o.level || 1, st: o.st, far: o !== S }))).filter(x => x.level < 4).concat(rise.map(t => ({ t, level: 2, far: true })));
  for (const l of [1, 2, 3]) for (const t of G.fillUp(S, l, all.filter(x => x.level === l).map(x => x.t), r, l === 3 ? { n: 64, mix: true } : {})) all.push({ t, level: l, far: true });
  for (const x of all) if (x.level < 3) delete x.st; const moved = G.deal(all.filter(x => x.level === 3));
  for (const { t, level, st, far } of all) {
    const used = new Set(t.players.map(p => p.last)), ref = LEVELS[level].ref;
    t.level = level; delete t.st; if (st !== undefined) t.st = st; t.players = t.players.map((p, i) => {
      p.age++; delete p.lastMin;
      if (far && p.age <= 28) { const g = clamp(p.pot - main(p), 0, 7) / 7 * (p.age <= 21 ? 3.2 : 1.6) * r.range(.5, 1.4); for (const k of p.pos === 'TW' ? ['gk', 'seven'] : ['att', 'def']) p[k] += g; }
      if (p.age < 36) return p;
      const own = t.id === S.me, lvl = own ? clamp(main(p) - r.range(6, 13), 46, 68) : ref - r.range(1, 7), y = (own && Y.fill(S, p.pos, 46)) || makePlayer(r, `${t.id}-j${S.year}-${i}`, p.pos, lvl, 18, used); y.nr = p.nr;
      if (own) gone.push(`${p.name} ${p.last} beendet seine Karriere, aus der Jugend rückt ${y.name} ${y.last} (${y.pos}) nach.`); return y;
    });
    // Computervereine passen ihren Kader der Liga an, sonst fielen sie auseinander
    if (t.id !== S.me) shift(t, (clamp(strength(t), ref - 4, ref + 4.5) - strength(t)) * .6);
  }
  // und jede Liga bleibt im Schnitt auf ihrem Niveau
  for (const l of [1, 2, 3]) { const T = all.filter(x => x.level === l && x.t.id !== S.me).map(x => x.t); if (!T.length) continue; const d = LEVELS[l].ref - T.reduce((n, t) => n + strength(t), 0) / T.length; for (const t of T) shift(t, d * .8); }
  const was = S.level || 1, [own, ...others] = G.split(all, S.me); S.level = own.level; delete S.st; if (own.st !== undefined) S.st = own.st; S.teams = own.teams; if (S.others) S.others = others;
  if (was !== S.level) S.price = lv(S).price; S.moved = ''; S.year++; K.summer(S); R.summer(S); gone.push(...start(S, r), ...Y.turn(S), ...F.summer(S), ...N.summer(S)); M.jobs(S); setup(S); S.note = gone.join(' '); if (S.level === 3) S.moves = moved; else delete S.moves; S.rev++; return S;
}
