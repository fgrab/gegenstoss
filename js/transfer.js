// Transfermarkt ohne Oberfläche: Verträge, Verhandlungen, Angebote anderer Vereine, Wechsel in der Liga.
// Nur der eigene Verein hat gespeicherte Verträge (p.till = letzte Spielzeit, p.pay = Gehalt je Spieltag); bei allen anderen ergibt sich das Ende aus der Spieler-Kennung.
import { isOwn } from './eigen.js';
import * as Z from './season.js';
import { SLOTS } from './engine.js';
import * as F from './fans.js';
import { fill, dual, rise } from './youth.js';
import { reg, pace } from './leagues.js';
import { makeRng } from './rng.js';

export const DEAL = {
  max: 18, min: 14, open: 1.14, floor: .9, top: 1.25, expiring: .6, // Kadergrenzen; Forderung, Schmerzgrenze, Aufschlag für Stammkräfte, Abschlag im letzten Vertragsjahr
  wish: 1.2, wishFloor: 1.02, listed: .55, unlisted: .05, poach: .09,
};
export const ROLES = { stamm: ['Stammspieler', 'Verlangt weniger, erwartet aber 25 Minuten je Spiel'], rot: ['Ergänzung', 'Keine Zusage'], talent: ['Talent', 'Passt für Spieler bis 21, die lernen wollen'] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r10 = v => Math.round(v / 10) * 10, r1000 = v => Math.max(1000, Math.round(v / 1000) * 1000);
const eur = v => `${Math.round(v).toLocaleString('de-DE')} €`, rng = (S, salt) => makeRng((S.seed + S.year * 5003 + S.day * 9377 + salt * 101) >>> 0);
const hash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7), half = S => reg(S) / 2, week = S => S.year * 40 + S.day;
const all = S => [...S.teams, ...(S.others || []).flatMap(o => o.teams)], inLeague = (S, t) => S.teams.includes(t);
export const levelOf = (S, t) => (!t || inLeague(S, t) ? S.level || 1 : S.others.find(o => o.teams.includes(t)).level);
export const summer = y => `Sommer ${2026 + y}`;
export function till(S, p) { if (p.till) return p.till; const k = (hash(p.id) + S.year) % 3; return S.year + k; }
export function find(S, id) { for (const t of all(S)) { const p = t.players.find(x => x.id === id); if (p) return { p, t }; } const p = S.tm.free.find(x => x.id === id); return p ? { p, t: null } : null; }

// ---------- Zeitfenster ----------
export function win(S) { // offen vor den Spieltagen 1 und 2 und nach der Winterpause vor den Spieltagen 10 und 11
  if (S.over) return null; const d = S.day, h = half(S); return d < 2 ? { name: 'Sommer', last: d === 1, end: 2 } : d >= h && d < h + 2 ? { name: 'Winter', last: d === h + 1, end: h + 2 } : null;
}
export const early = S => S.over || S.day >= half(S); // ab der Winterpause darf man mit Spielern verhandeln, deren Vertrag ausläuft

// ---------- Beginn und Verträge ----------
const contract = (S, p, r, y = r.weighted([[0, 2], [1, 4], [2, 4]])) => { p.till = S.year + y; p.pay = r10(Z.base(p)); };
export function init(S) {
  if (!S.tm) { const r = rng(S, 1); S.tm = { n: 0, bids: [], moves: [], coming: [], deals: {}, no: {}, notes: [], free: [] }; for (const p of Z.mine(S).players) if (!p.till) contract(S, p, r); if (win(S)) freeAgents(S, r); delete S.market; delete S.signed; }
  return S;
}
function freeAgents(S, r) {
  const used = new Set(Z.mine(S).players.map(p => p.last)), ref = Z.lv(S).ref; S.tm.free = [];
  for (const pos of [...SLOTS, r.pick(SLOTS), r.pick(SLOTS)]) { const age = r.chance(.3) ? r.int(18, 21) : r.int(23, 35), p = Z.makePlayer(r, `f${week(S)}-${S.seed % 9973}-${S.tm.n++}`, pos, ref - 2.5 + (age <= 21 ? -3 : age >= 31 ? 2 : 0) + clamp(r.norm(), -1.5, 1.5) * 3, age, used); S.tm.free.push(p); }
}

// ---------- Wert und Interesse ----------
export const value = (S, p) => r1000(Z.fee(p) * (till(S, p) === S.year ? DEAL.expiring : 1));
export function interest(S, p, t) { // will der Spieler überhaupt, und zu welchem Aufschlag?
  const q = Z.main(p) - Z.strength(Z.mine(S)), mine = S.level || 1, his = levelOf(S, t);
  if (q > 7 && p.age < 32) return { why: 'Er sucht einen stärkeren Verein.' }; if (t && mine > his && p.age < 30 && q > 2) return { why: `Er will nicht in die ${Z.leagueName(S, mine)} wechseln.` };
  return { f: 1 + Math.max(0, q) * .025 + (t && mine > his ? .12 : 0) - (t && mine < his ? .06 : 0) };
}
const count = S => Z.mine(S).players.length, ALT = 35; // wer so alt ist, hört im Sommer auf
// Freie Plätze im Kader der nächsten Saison: Zusagen von außen und aus der A-Jugend zählen schon mit
export const seats = S => DEAL.max - Z.mine(S).players.filter(p => p.till > S.year && !p.gone && p.age < ALT).length - S.tm.coming.length - (S.youth?.list || []).filter(p => p.zu).length;
const NEXT = 'Für die nächste Saison ist dein Kader schon voll.';
// Was ist mit diesem Spieler gerade möglich? kind: renew, free, buy, pre
export function can(S, id) {
  const x = find(S, id); if (!x) return { why: 'Dieser Spieler ist nicht mehr zu haben.' }; const { p, t } = x, own = t?.id === S.me, shut = S.tm.no[id] > week(S);
  if (S.tm.coming.some(c => c.id === id)) return { why: `Er kommt im ${summer(S.year)} zu euch.` };
  if (own) return p.gone ? { why: `Er wechselt im ${summer(S.year)} zu ${Z.team(S, p.gone).short}.` } : shut ? { why: 'Er will erst einmal nicht weiterreden.' } : till(S, p) >= S.year + 2 ? { why: 'Sein Vertrag läuft noch lange.' } : till(S, p) === S.year && p.age < ALT && seats(S) < 1 ? { why: NEXT } : { kind: 'renew' };
  const w = win(S), i = interest(S, p, t); if (i.why) return i; if (shut) return { why: 'Die Gespräche sind gescheitert.' };
  if (!t || w) { if (!w) return { why: 'Das Transferfenster ist geschlossen.' }; if (count(S) >= DEAL.max) return { why: `Dein Kader ist mit ${DEAL.max} Spielern voll.` }; return seats(S) < 1 ? { why: NEXT } : { kind: t ? 'buy' : 'free' }; }
  if (till(S, p) === S.year && early(S)) return p.age >= ALT ? { why: 'Er hört im Sommer auf.' } : S.tm.coming.length >= 5 ? { why: 'Mehr als fünf Zusagen für den Sommer sind nicht möglich.' } : seats(S) < 1 ? { why: NEXT } : { kind: 'pre' };
  return { why: `Das Transferfenster ist geschlossen.${till(S, p) === S.year ? ' Sein Vertrag läuft aus: Ab der Winterpause kannst du mit ihm verhandeln.' : ''}` };
}

// ---------- Verhandeln ----------
const home = (S, p) => (isOwn(S, p) ? .94 : 1); // wer hier groß geworden ist, verlangt etwas weniger
export const deal = (S, id) => S.tm.deals[id];
export function open(S, id) {
  const c = can(S, id); if (!c.kind) return null; if (deal(S, id)?.kind === c.kind) return deal(S, id);
  const { p, t } = find(S, id), r = rng(S, hash(id)), first = t && Z.main(p) >= Math.max(...t.players.filter(x => x.pos === p.pos).map(Z.main)), hard = { leicht: .92, schwer: 1.1 }[S.diff] || 1;
  const ask = r1000(value(S, p) * DEAL.open * (first ? DEAL.top : 1) * hard * r.range(.94, 1.08)), k = DEAL.wish * r.range(.95, 1.06) * (c.kind === 'renew' ? home(S, p) * (1 - clamp(p.mood, -4, 4) * .012) : hard ** .5) * (c.kind === 'pre' ? 1.08 : 1);
  S.rev++; return S.tm.deals[id] = { id, kind: c.kind, step: c.kind === 'buy' ? 'club' : 'pay', ask, min: r1000(ask * DEAL.floor * r.range(.92, 1)), left: 3, fee: 0, k, km: Math.min(k, DEAL.wishFloor * r.range(.96, 1.05)), end: ends(S, c.kind)[1], role: p.age <= 21 ? 'talent' : 'rot', msg: '' };
}
export const ends = (S, kind) => (['renew', 'pre'].includes(kind) ? [1, 2, 3] : [0, 1, 2]).map(n => S.year + n);
// Gehaltswunsch bei Laufzeit und Rolle
export function wish(S, d, k = d.k) {
  const { p, t } = find(S, d.id), n = ends(S, d.kind).indexOf(d.end), len = p.age <= 23 ? [1, 1.04, 1.1][n] : p.age < 30 ? [1.05, 1, .98][n] : [1.1, 1, .93][n], role = d.role === 'stamm' ? .92 : d.role === 'talent' ? (p.age <= 21 ? .96 : 1.12) : 1, f = d.kind === 'renew' ? 1 : interest(S, p, t).f || 1.2;
  return Math.max(100, r10(Z.base(p) * k * len * role * f * (d.kind === 'renew' ? 1 : 1 - .03 * (S.up.kabine || 0))));
}
const fail = (S, d, msg) => { S.tm.no[d.id] = week(S) + (d.kind === 'renew' ? 3 : 9); delete S.tm.deals[d.id]; S.rev++; return { end: true, msg }; };
const tone = gap => (gap > .28 ? 'weit' : gap > .1 ? 'wenig' : 'nah'); // so fern war das letzte Gebot
const step = (d, gap) => { d.left -= gap > .28 ? 2 : 1; return d.left <= 0; };
export function offerFee(S, id, v) { // Gebot an den Verein
  const d = deal(S, id), { p, t } = find(S, id); if (d?.step !== 'club' || S.money < v) return null; S.rev++;
  if (v >= d.min) { d.fee = Math.min(v, d.ask); d.step = 'pay'; d.left = 3; delete d.say; d.msg = `${t.short} stimmt ${eur(d.fee)} zu. Jetzt musst du dich mit ${p.last} einigen.`; return { ok: true, msg: d.msg }; }
  const gap = 1 - v / d.min; d.say = tone(gap); if (step(d, gap)) return fail(S, d, `${t.short} bricht die Gespräche ab. In diesem Transferfenster geht da nichts mehr.`);
  d.ask = Math.max(d.min, r1000(d.ask - (d.ask - d.min) * .5)); d.msg = `${gap > .28 ? 'Das hält man dort für einen Scherz.' : gap > .1 ? 'Das ist ihnen deutlich zu wenig.' : 'Ihr seid nah beieinander.'} ${t.short} verlangt ${eur(d.ask)}.`; return { msg: d.msg };
}
export function offerPay(S, id, pay) { // Gebot an den Spieler
  const d = deal(S, id), { p } = find(S, id); if (d?.step !== 'pay') return null; const low = wish(S, d, d.km); S.rev++;
  if (pay >= low) return sign(S, d, Math.min(pay, wish(S, d))); const gap = 1 - pay / low; d.say = tone(gap);
  if (step(d, gap)) return fail(S, d, d.kind === 'renew' ? `${p.last} ist enttäuscht und will erst in ein paar Wochen wieder reden.` : `${p.last} sagt ab.`);
  d.k = Math.max(d.km, d.k - (d.k - d.km) * .5); d.msg = `${gap > .28 ? `${p.last} schüttelt den Kopf.` : gap > .1 ? `Das ist ${p.last} zu wenig.` : `${p.last} zögert noch.`} Er möchte ${eur(wish(S, d))} je Spieltag.`; return { msg: d.msg };
}
const log = (S, p, from, to, fee) => { S.tm.moves.unshift({ day: S.day, last: p.last, name: p.name, pos: p.pos, age: p.age, from: from?.id || '', to: to?.id || '', fee }); S.tm.moves.length = Math.min(S.tm.moves.length, 60); };
export const number = (t, p, more = []) => { const used = new Set([...t.players, ...more].filter(x => x !== p).map(x => x.nr)); for (let n = p.nr; used.has(p.nr); n = n % 98 + 2) p.nr = n; };
function fillGap(S, t, p, r) { // der abgebende Verein holt Ersatz, damit sein Kader vollständig bleibt
  const n = Z.makePlayer(r, `${t.id}-e${S.year}-${S.tm.n++}`, p.pos, Z.main(p) - r.range(0, 4), r.int(20, 29), new Set(t.players.map(x => x.last))); if (inLeague(S, t)) Object.assign(n, Z.seasonal(n)); t.players[t.players.indexOf(p)] = n; number(t, n);
}
const clearOwn = p => { for (const k of ['till', 'pay', 'role', 'gone', 'list', 'since']) delete p[k]; };
export function join(S, p, deal) { const me = Z.mine(S); me.players.push(p); Z.mark(Object.assign(p, Z.seasonal(p), deal, { since: S.year })); number(me, p, dual(S)); S.rev++; return p; } // rückt aus der Jugend auf
function sign(S, d, pay) {
  const { p, t } = find(S, d.id), me = Z.mine(S); delete S.tm.deals[d.id];
  if (d.kind === 'renew') { Object.assign(p, { till: d.end, pay, role: d.role, list: false }); p.mood = clamp(p.mood + 1, -5, 5); return { ok: true, end: true, msg: `${p.last} verlängert bis ${summer(d.end)}.` }; }
  if (d.kind === 'pre') { S.tm.coming.push({ id: p.id, pay, till: d.end, role: d.role }); return { ok: true, end: true, msg: `${p.last} kommt im ${summer(S.year)} ablösefrei.` }; }
  if (S.money < d.fee) { S.tm.deals[d.id] = d; return { msg: d.msg = 'Die Ablöse kannst du gerade nicht mehr bezahlen.' }; }
  if (t) fillGap(S, t, p, rng(S, 700 + S.tm.n)); else S.tm.free = S.tm.free.filter(x => x !== p);
  me.players.push(p); Z.mark(Object.assign(p, Z.seasonal(p), { till: d.end, pay, role: d.role, since: S.year })); number(me, p, dual(S)); if (d.fee) { S.money -= d.fee; S.ledger.push({ day: S.day, label: 'Neuzugänge', sum: -d.fee }); }
  log(S, p, t, me, d.fee); return { ok: true, end: true, msg: `${p.name} ${p.last} unterschreibt bis ${summer(d.end)}.` };
}

// ---------- Verkaufen ----------
export function sellable(S, p) {
  const l = Z.mine(S).players, same = l.filter(x => x.pos === p.pos).length; return l.length <= DEAL.min ? `Weniger als ${DEAL.min} Spieler sind zu wenig.` : same <= (p.pos === 'TW' ? 2 : 1) ? `Auf ${p.pos} brauchst du erst Ersatz.` : '';
}
export function toggleList(S, id) { const p = Z.mine(S).players.find(x => x.id === id); p.list = !p.list; S.rev++; }
function buyer(S, p, r) { // ein Verein, dem er weiterhilft und der zu ihm passt
  const m = Z.main(p), L = all(S).filter(t => { if (t.id === S.me) return false; const w = Math.min(...t.players.filter(x => x.pos === p.pos).map(Z.main)); return m > w + 1 && m < Z.strength(t) + 7; }); return L.length ? r.pick(L) : null;
}
function toClub(S, t, p) { // ersetzt dort den Schwächsten auf der Position
  const w = t.players.filter(x => x.pos === p.pos).sort((a, b) => Z.main(a) - Z.main(b))[0]; clearOwn(p); if (!inLeague(S, t)) for (const k of Object.keys(p)) if (!Z.KEEP.includes(k)) delete p[k]; t.players[t.players.indexOf(w)] = p; number(t, p);
}
export function answer(S, n, v) { // ja, mehr oder nein
  const b = S.tm.bids.find(x => x.n === n), p = b && Z.mine(S).players.find(x => x.id === b.pid); if (!p) return null; const t = Z.team(S, b.to), drop = () => { S.tm.bids = S.tm.bids.filter(x => x !== b); }; S.rev++;
  if (v === 'nein') { drop(); return { msg: `Du lehnst das Angebot von ${t.short} ab.` }; }
  if (v === 'mehr') { b.tries++; if (rng(S, b.n * 7 + b.tries).chance(b.tries > 1 ? .3 : .6)) { b.fee = r1000(b.fee * 1.12); return { msg: `${t.short} erhöht auf ${eur(b.fee)}.` }; } if (rng(S, b.n * 13 + b.tries).chance(.45)) { drop(); return { msg: `${t.short} zieht das Angebot zurück.` }; } b.last = true; return { msg: `${t.short} bleibt bei ${eur(b.fee)}. Das ist ihr letztes Wort.` }; }
  const no = win(S) ? sellable(S, p) : 'Das Transferfenster ist geschlossen.'; if (no) return { msg: no }; const sad = F.sold(S, p); Z.mine(S).players = Z.mine(S).players.filter(x => x !== p); S.tm.bids = S.tm.bids.filter(x => x.pid !== p.id); delete S.tm.deals[p.id]; S.extra = (S.extra || []).filter(x => x !== p.id);
  toClub(S, t, p); S.money += b.fee; S.ledger.push({ day: S.day, label: 'Abgänge', sum: b.fee }); log(S, p, Z.mine(S), t, b.fee); return { ok: true, msg: `${p.last} wechselt für ${eur(b.fee)} zu ${t.short}.${sad}` };
}

// ---------- Jeden Montag ----------
export function tick(S) {
  init(S); const M = S.tm, w = win(S), r = rng(S, 2 + (S.brk ? S.pz?.n || 0 : 0) * 50), // in den Pausen läuft der Markt jeden Montag weiter
     me = Z.mine(S); M.notes = []; M.bids = w ? M.bids.filter(b => me.players.some(p => p.id === b.pid)) : [];
  if (S.day === half(S) && M.frei !== S.year) { M.frei = S.year; M.deals = {}; freeAgents(S, r); } if (!w && !early(S)) M.free = [];
  if (w) {
    for (const p of me.players) {
      if (M.bids.length >= 4 || M.bids.some(b => b.pid === p.id) || p.gone) continue; const hot = Z.main(p) > Z.strength(me) + 3 || (p.age <= 21 && Z.room(p) === 'viel');
      if (!r.chance(p.list ? DEAL.listed : hot && p.since !== S.year ? DEAL.unlisted : 0)) continue; const t = buyer(S, p, r); if (t) M.bids.push({ n: ++M.n, pid: p.id, to: t.id, fee: r1000(value(S, p) * (p.list ? r.range(.72, 1.02) : r.range(1.05, 1.45))), tries: 0 });
    }
    const news = []; for (const T of [S.teams, S.teams, ...(S.others || []).map(o => o.teams)]) { const [a, b] = swap(S, T.filter(t => t.id !== S.me), r) || []; if (a) news.push(a, b); }
    const n = news.filter(x => inLeague(S, Z.team(S, x.to))); if (n.length) M.notes.push({ t: 'Wechsel in deiner Liga', x: n.slice(0, 3).map(x => `${x.last} (${x.pos}) geht für ${eur(x.fee)} zu ${Z.team(S, x.to).short}.`).join(' ') });
  }
  if (S.day > half(S) + 1 && !S.over) { const p = me.players.find(p => p.till === S.year && !p.gone && p.age < 34 && Z.main(p) > Z.strength(me) - 2 && r.chance(DEAL.poach * pace(S))), t = p && buyer(S, p, r); if (t) { p.gone = t.id; p.list = false; delete M.deals[p.id]; M.notes.push({ t: `${p.last} verlässt euch im Sommer`, x: `Sein Vertrag läuft aus, und ${t.short} war schneller. Er spielt die Saison bei euch zu Ende.`, warn: 1 }); } }
}
function swap(S, T, r) { // zwei Vereine tauschen Spieler derselben Position, die Kader bleiben so vollständig
  for (let i = 0; i < 12; i++) {
    const a = r.pick(T), b = r.pick(T), p = r.pick(a.players); if (a === b || p.inj || S.tm.coming.some(c => c.id === p.id)) continue; const q = b.players.filter(x => x.pos === p.pos && !x.inj && Math.abs(Z.main(x) - Z.main(p)) < 5 && !S.tm.coming.some(c => c.id === x.id))[0]; if (!q || S.tm.deals[p.id] || S.tm.deals[q.id]) continue;
    a.players[a.players.indexOf(p)] = q; b.players[b.players.indexOf(q)] = p; number(a, q); number(b, p); log(S, p, a, b, value(S, p)); log(S, q, b, a, value(S, q)); return [S.tm.moves[1], S.tm.moves[0]];
  }
  return null;
}
// Zusagen an Stammspieler werden alle drei Spieltage geprüft
export function promises(S) {
  if (S.day % 3 || S.day < 3) return []; const n = S.results.length, l = Z.mine(S).players.filter(p => p.role === 'stamm' && !p.inj && p.s.games && p.s.min / n < 25 && p.lastMin < 25); for (const p of l) p.mood = clamp(p.mood - 2, -5, 5);
  return l.length ? [{ t: `${l.map(p => p.last).join(', ')} ${l.length > 1 ? 'erinnern' : 'erinnert'} an deine Zusage`, x: `Stammspieler erwarten 25 Minuten je Spiel. Die Form leidet.` }] : [];
}

// ---------- Auslaufende Verträge ----------
export const expiring = S => Z.mine(S).players.filter(p => p.till === S.year && !p.gone).sort((a, b) => Z.main(b) - Z.main(a));
const quick = (S, p) => r10(Z.base(p) * DEAL.wish * home(S, p));
// Wen der Co-Trainer verlängern kann: die Stärksten zuerst, solange in der nächsten Saison Platz ist
export const renewable = S => { let n = seats(S); return expiring(S).filter(p => p.age >= ALT || n-- > 0); };
export const renewCost = S => renewable(S).reduce((n, p) => n + quick(S, p) - p.pay, 0);
export function renewAll(S) { const l = renewable(S); for (const p of l) { p.pay = quick(S, p); p.till = S.year + (p.age >= 32 ? 1 : 2); p.role = 'rot'; delete S.tm.deals[p.id]; } S.rev++; return l.length; } // der Co-Trainer zahlt, was gefordert wird
// Saisonwechsel, noch vor dem Älterwerden: wer geht, wer kommt
export function turn(S, r) {
  const me = Z.mine(S), out = [], left = me.players.filter(p => p.till <= S.year && p.age < ALT), voll = () => me.players.filter(p => p.age < ALT).length >= DEAL.max;
  for (const p of left) { me.players = me.players.filter(x => x !== p); const t = p.gone && Z.team(S, p.gone); out.push(`${p.name} ${p.last} verlässt den Verein${t ? ` zu ${t.short}` : ', sein Vertrag war ausgelaufen'}.`); if (t) toClub(S, t, p); }
  for (const c of S.tm.coming) { const { p, t } = find(S, c.id) || {}; if (!p || !t || voll()) continue; fillGap(S, t, p, r); me.players.push(p); Object.assign(p, { till: c.till, pay: c.pay, role: c.role, since: S.year + 1 }); number(me, p); out.push(`${p.name} ${p.last} kommt ablösefrei von ${t.short}.`); }
  for (const p of (S.youth?.list || []).filter(p => p.zu)) { if (voll()) continue; out.push(`${p.name} ${p.last} rückt aus der A-Jugend auf.`); rise(S, p.id, S.year + 1); }
  while (me.players.length > DEAL.max) { const p = me.players.find(x => x.age >= ALT); if (!p) break; me.players = me.players.filter(x => x !== p); out.push(`${p.name} ${p.last} beendet seine Karriere.`); }
  S.extra = (S.extra || []).filter(id => me.players.some(p => p.id === id)); return out;
}
export function start(S, r) { // nach dem Saisonwechsel: Verträge für Aufgerückte, Kader auffüllen, neuer Markt
  const me = Z.mine(S), used = new Set(me.players.map(p => p.last)), out = [], need = pos => me.players.filter(p => p.pos === pos).length < (pos === 'TW' || me.players.length < 16 ? 2 : 1), lvl = () => Z.lv(S).ref - r.range(6, 11);
  while (SLOTS.some(need) || me.players.length < DEAL.min) { const pos = SLOTS.find(need) || r.pick(['RL', 'RM', 'KR']), p = fill(S, pos, 44) || Z.makePlayer(r, `${me.id}-a${S.year}-${S.tm.n++}`, pos, lvl(), 18, used); me.players.push(p); number(me, p); out.push(`${p.last} (${pos})`); }
  for (const p of me.players) { if (!p.till) contract(S, p, r, r.int(1, 2)); delete p.list; } Object.assign(S.tm, { bids: [], moves: [], coming: [], deals: {}, notes: [] }); freeAgents(S, r); return out.length ? [`Aus der Jugend rücken auf: ${out.join(', ')}.`] : [];
}
