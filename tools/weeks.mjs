// Spielt Saisons Tag für Tag mit zufälligen Entscheidungen durch und prüft dabei alle Regeln: node tools/weeks.mjs [Saisons] [Startwert]
import { readFileSync } from 'node:fs';
import * as Z from '../js/season.js';
import * as C from '../js/calendar.js';
import * as T from '../js/transfer.js';
import * as M from '../js/staff.js';
import * as F from '../js/fans.js';
import * as A from '../js/arena.js';
import * as K from '../js/abo.js';
import * as R from '../js/trikot.js';
import * as E from '../js/events.js';
import * as P from '../js/press.js';
import { KITS, TW } from '../js/crest.js';
import * as B from '../js/captain.js';
import { artikel, begin, record } from '../js/reporter.js';
import { grund, reihe } from '../js/noten.js';
import * as Y from '../js/youth.js';
import * as Eg from '../js/eigen.js';
import * as Pn from '../js/plan.js';
import { makeRng } from '../js/rng.js';
import { fazit, punkt } from '../js/analyse.js';
const base = JSON.parse(readFileSync(new URL('../data/teams.json', import.meta.url))), N = +process.argv[2] || 4, from = +process.argv[3] || 1, seen = {}, did = {}; let weeks = 0, stops = 0;
const bad = s => /undefined|NaN|null|\[object/.test(s);
for (let i = 0; i < N; i++) {
  const r = makeRng(from + i * 71), club = Z.makeClub({ name: 'SV Test', short: 'Test', color: '#123456', ink: '#ffffff', hall: 'Testhalle' }, 'mix', from + i);
  let S = Z.newSeason(base, i % 2 ? 'moosach' : club.id, from + i * 13, i % 2 ? {} : { club }); C.ensure(S); let last = 0;
  for (let y = 0; y < 2; y++) {
    while (!S.over) {
      const now = +C.dateOf(S); if (now <= last) throw new Error(`Datum läuft nicht vorwärts: ${C.long(C.dateOf(S))}`); if (C.dateOf(S).getUTCDay() !== (C.weekday(S) + 1) % 7) throw new Error('Wochentag'); last = now;
      S = JSON.parse(JSON.stringify(S)); // jeder Tag muss sich speichern lassen
      for (const e of C.items(S)) { if (bad(e.t + e.x + JSON.stringify(e.o || ''))) throw new Error(e.t + e.x); if (e.ev) seen[e.id] = (seen[e.id] || 0) + (e.day === S.wd); if (e.o && (C.isOpen(e) || r.chance(.4))) { if (e.stop) stops++; if (e.stop || r.chance(.7)) C.choose(S, e.id, r.pick(e.o)[0]); } }
      for (const p of Z.mine(S).players) if (!(C.freshNow(S, p) >= 0)) throw new Error('Frische');
      if (r.chance(.5)) trade(S, r); if (r.chance(.4)) verein(S, r); if (r.chance(.4)) fans(S, r); if (r.chance(.4)) halle(S, r); trikot(S, r); binde(S, r); planung(S, r);
      if (S.wd === 1 && r.chance(.3)) for (const k of Object.keys(Z.RULES.upgrades)) if (Z.afford(S, k)?.k === 'ok') Z.invest(S, k);
      if (S.wd === 5) { const m = Z.userMatch(S); m[m.user].tac.auto = true; const g = m.play(), R = Object.assign(begin(m, m.user), { ...Z.turnout(S), exp: 0, seed: weeks + 1, calls: [] }); let x = g.next(); while (!x.done) { if (x.value.kind !== 'decision') record(R, x.value, m.log.length); x = g.next(x.value.ai); }
        const ar = artikel(R), tx = [ar.titel, ...ar.saetze, ar.zusatz, ...fazit(R), ...['home', 'away'].flatMap(k => reihe(m[k]).flatMap(([p]) => grund(p))), ...['KR', 'RM', 'LA'].flatMap(z => (punkt(R, `zo${z}`) || ['', []]).flat())].join(' '); if (/undefined|NaN|null|Infinity/.test(tx)) throw new Error(tx); seen[ar.V.art] = (seen[ar.V.art] || 0) + 1;
        const st = B.story(m, m.user); if (st) did.Kapitänsbericht = (did.Kapitänsbericht || 0) + 1; if (bad(st) || !['gross', 'klein'].includes(Z.occasion(S))) throw new Error(st); Z.finishDay(S, m, { title: ar.titel, lead: ar.saetze.join(' '), kurz: ar.saetze[0], quote: 'q' }); C.sunday(S); if (P.mic(S, m)) { const q = P.heard(S); seen.mic = (seen.mic || 0) + 1; if (r.chance(.8)) P.speak(S, r.pick([...Object.keys(q.a), ...Object.keys(P.WAYS)])); if (bad(q.q + JSON.stringify(q.a) + JSON.stringify(S.wk.after) + S.news.at(-1).quote)) throw new Error(q.q); } weeks++; } else { const d = S.wd, b = S.brk; C.step(S); if (b && S.brk && E.week(S.brk) - E.week(b) > 7) throw new Error('Montag übersprungen'); if (b && !S.brk && !S.day) did[`Fit ${S.pz.end.fit} müde ${S.pz.end.weary}`] = (did[`Fit ${S.pz.end.fit} müde ${S.pz.end.weary}`] || 0) + 1; if (S.wd === d && S.brk === b) throw new Error('Die Zeit steht'); }
    }
    { const d = E.first(S, 'abschluss'); if (!E.party(S) && d !== null && r.chance(.8)) E.book(S, 'abschluss', d + r.int(0, 3)); S = JSON.parse(JSON.stringify(S)); const e = E.feiern(S); if (e) { if (!e.done || bad(e.t + e.x) || !e.off && !(S.laune > 0) || e.d <= E.lastGame(S)) throw new Error(`Abschlussfeier: ${e.t} ${e.x}`); did[`Feier ${e.off ? 'aus' : e.v}`] = (did[`Feier ${e.off ? 'aus' : e.v}`] || 0) + 1; } }
    if (r.chance(.5)) T.renewAll(S); const zu = S.youth.list.filter(p => p.zu).map(p => p.id), co = S.tm.coming.map(c => c.id); Z.nextSeason(S); for (const id of [...zu, ...co]) { if (!Z.mine(S).players.some(p => p.id === id)) throw new Error('Zusage nicht eingehalten'); } if (Z.mine(S).players.some(p => p.zu) || S.youth.list.some(p => p.zu)) throw new Error('Zusage übrig'); did['aufgerückt'] = (did['aufgerückt'] || 0) + zu.length; check(S); C.begin(S); if (!S.brk || C.weekday(S) || E.dn(C.matchDate(S, 0)) - S.brk !== 40) throw new Error('Vorbereitung');
  }
  console.log(S.me.slice(0, 8), S.history.map(h => `L${h.level} P${h.place}`).join(' '), Math.round(S.money / 1000), 'T€, Halle', JSON.stringify(S.up), JSON.stringify(Z.hallOf(S, Z.mine(S))), C.long(C.dateOf(S)));
}
console.log(weeks, 'Wochen, Ereignisse je Woche', (Object.values(seen).reduce((a, b) => a + b, 0) / weeks).toFixed(2), JSON.stringify(seen), 'Pflichtentscheidungen', stops);
console.log('Transfers', JSON.stringify(did));
// Handelt zufällig, auch unvernünftig, und prüft danach die Kader
function trade(S, r) {
  const all = [...S.teams, ...S.others.flatMap(o => o.teams)].flatMap(t => t.players).concat(S.tm.free), p = r.chance(.4) ? r.pick(Z.mine(S).players) : r.pick(all), c = T.can(S, p.id), say = x => { if (x?.msg && bad(x.msg)) throw new Error(x.msg); return x; }, cash = S.money;
  if (r.chance(.2)) T.toggleList(S, r.pick(Z.mine(S).players).id); for (const b of [...S.tm.bids]) if (r.chance(.5)) { const x = say(T.answer(S, b.n, r.pick(['ja', 'mehr', 'nein']))); if (x?.ok) did.verkauft = (did.verkauft || 0) + 1; }
  if (!c.kind) { if (bad(c.why)) throw new Error(c.why); return check(S); }
  T.open(S, p.id); for (let i = 0; i < 9 && T.deal(S, p.id); i++) { const d = T.deal(S, p.id), x = d.step === 'club' ? (S.money < d.ask ? { end: 1 } : say(T.offerFee(S, p.id, Math.round(d.ask * r.range(.6, 1))))) : ((d.end = r.pick(T.ends(S, d.kind))), (d.role = r.pick(Object.keys(T.ROLES))), say(T.offerPay(S, p.id, Math.round(T.wish(S, d) * r.range(.6, 1.05))))); if (x.end) { const k = d.kind + (x.ok ? '' : '-gescheitert'); did[k] = (did[k] || 0) + 1; break; } }
  if (S.money < 0 && cash >= 0) throw new Error('Kauf ins Minus'); check(S);
}
function check(S) {
  const me = Z.mine(S), teams = [...S.teams, ...S.others.flatMap(o => o.teams)], ids = teams.flatMap(t => t.players.map(p => p.id)); if (new Set(ids).size !== ids.length) throw new Error('doppelter Spieler');
  for (const t of teams) { if (t !== me && t.players.length !== 16) throw new Error('Kadergröße'); if (new Set(t.players.map(p => p.nr)).size !== t.players.length && t === me) throw new Error('Rückennummer doppelt'); if (t !== me && t.players.some(p => p.pay || p.till)) throw new Error('fremder Vertrag'); for (const pos of ['TW', 'LA', 'RL', 'RM', 'RR', 'RA', 'KR']) if (!t.players.some(p => p.pos === pos)) throw new Error('Position leer'); }
  if (me.players.length < 14 || me.players.length > 20 || me.players.filter(p => p.pos === 'TW').length < 2 || me.players.some(p => !p.till || !(p.pay > 0) || p.till < S.year)) throw new Error(`eigener Kader ${me.players.length}`);
}
// Die Planungswand kennt jeden genau einmal, heute steht dort der ganze Kader, und jede Laufbahn passt zu den Zahlen der Saison
function planung(S, r) {
  for (const k of [0, 1, 2]) {
    const b = Pn.board(S, k), ids = Object.values(b).flatMap(c => [...c.m, ...c.j, ...c.weg]).map(x => x.p.id); if (new Set(ids).size !== ids.length || (!k && (Pn.count(b) !== Z.mine(S).players.length || ids.length !== Pn.count(b) + S.youth.list.length))) throw new Error('Planungswand'); if (bad(JSON.stringify(Pn.advice(S, b, k)))) throw new Error('Planung: Text');
    const p = r.pick([...Z.mine(S).players, ...S.youth.list]), was = r.pick(['hoch', 'bleib', 'weg']); if (r.chance(.2) && !S.notiz[p.id] && Pn.note(S, p.id, was, k)) { did[`Notiz ${was}`] = (did[`Notiz ${was}`] || 0) + 1; const c = Pn.board(S, k)[p.pos]; if (c.weg.some(x => x.p === p) !== (was === 'weg')) throw new Error(`Notiz ${was} wirkt nicht`); }
  }
  if (S.wd === 0) did.Erinnerung = (did.Erinnerung || 0) + Pn.remind(S).length;
  for (const p of Eg.list(S)) { const e = Eg.rec(S, p), h = Eg.heart(S, p); if (e.g < p.s.games || e.t < p.s.goals || !(h >= 0 && h <= 100) || bad(JSON.stringify(Eg.path(S, p)) + F.why(S, p))) throw new Error(`Laufbahn ${p.last} ${JSON.stringify(e)} ${p.s.games}`); } for (const x of S.wk.after || []) if (S.wd === 6 && x.mom) did[`Moment ${x.mom.k}`] = (did[`Moment ${x.mom.k}`] || 0) + 1;
}
// Kapitän und Stellvertreter sind immer besetzt, gehören zur Mannschaft und sind zwei verschiedene Spieler
function binde(S, r) {
  B.check(S); const c = B.captain(S), v = B.vice(S); if (!c || !v || c === v) throw new Error('Kapitän'); if (S.band.must) did['Nachfolger gesucht'] = (did['Nachfolger gesucht'] || 0) + 1; if (!r.chance(.08)) return;
  const x = B.name(S, r.pick(Z.mine(S).players).id, r.pick(['c', 'v'])); if (B.captain(S) === B.vice(S) || !B.vice(S) || bad((x?.msg || '') + JSON.stringify(S.band.say))) throw new Error('Kapitänswechsel'); if (x) did.Binde = (did.Binde || 0) + 1;
}
// Bank und Tribüne tauschen; der Kader bleibt dabei vollständig, fit und hat einen Torhüter
function tribuene(S, r, n) {
  const ok = () => { const q = Z.squad(S), fit = Z.men(S).filter(p => !p.inj && !p.ban); if (q.length !== Math.min(16, fit.length) || new Set(q).size !== q.length || q.some(p => !fit.includes(p)) || !q.some(p => p.pos === 'TW')) throw new Error('Spieltagskader'); return [q, fit.filter(p => !q.includes(p))]; };
  if (r.chance(.1)) S.kader = null; const [q, weg] = ok(); if (!weg.length) return; const into = r.pick(weg), raus = r.pick(q.filter(p => into.pos === 'TW' || p.pos !== 'TW')), fest = [...Object.values(S.line || {}), ...Object.values(S.duo || {})]; if (fest.includes(raus.id)) return;
  Z.reseat(S, into.id, raus.id); const [neu] = ok(); if (!neu.includes(into) || neu.includes(raus)) throw new Error('Tausch mit der Tribüne'); n('Tribüne');
}
// Personal und Jugend, ebenfalls ohne Sinn und Verstand
function verein(S, r) {
  const n = k => { did[k] = (did[k] || 0) + 1; }, k = r.pick(Object.keys(M.ROLES)), j = S.staff.jobs[k], y = S.youth.list; if (j.length && M.hire(S, k, r.pick(j).id)) n('eingestellt'); if (r.chance(.15) && M.dismiss(S, k)) n('entlassen'); if (S.youth.cand.length && Y.invite(S, S.youth.cand[0].id)) n('eingeladen');
  if (y.length) { Y.toggle(S, r.pick(y).id); if (r.chance(.5) && Y.toggleDual(S, r.pick(y).id)) n('Doppelspielrecht'); if (r.chance(.12) && Y.promote(S, r.pick(S.youth.list).id)) n('hochgeholt'); if (r.chance(.15) && S.youth.list.length && Y.later(S, r.pick(S.youth.list).id)) n('Vertrag ab Sommer'); if (T.seats(S) < 0) throw new Error(`Sommerkader ${T.seats(S)}`); if (r.chance(.08) && S.youth.list.length && Y.drop(S, r.pick(S.youth.list).id)) n('verabschiedet'); }
  for (const p of [...S.youth.list, ...S.youth.cand]) { const [a, b] = Y.guess(S, p); if (!(b > a && a >= Math.round(Z.main(p)) && p.age >= 15 && p.age <= 18)) throw new Error('Talent'); if (Z.mine(S).players.some(q => q.id === p.id)) throw new Error('doppelt in Jugend und Mannschaft'); }
  const du = S.youth.dual || []; if (du.length > Y.DUAL.max || du.some(id => !(Y.get(S, id)?.age >= Y.DUAL.min)) || new Set(Z.men(S).map(p => p.nr)).size !== Z.men(S).length) throw new Error('Doppelspielrecht'); tribuene(S, r, n);
  if (S.youth.list.length > 14 || S.youth.boost.some(id => !Y.get(S, id))) throw new Error('Jugendkader'); if (!M.at(S, 'co')) throw new Error('kein Co-Trainer'); for (const [k, p] of Object.entries(S.staff.team)) if (!(p.pay > 0) || bad(M.ROLES[k].does(p.stars))) throw new Error('Personal'); check(S);
}
// Fans und Fanshop: wahllos bestellen, Preise drehen, Aktionen starten
function fans(S, r) {
  const k = r.pick(F.KEYS), cash = S.money; if (r.chance(.5)) F.setPrice(S, k, r.pick([-1, 1])); if (r.chance(.4)) F.order(S, k, r.pick(F.lots(S, k))); if (r.chance(.1)) F.refill(S); if (r.chance(.05)) F.setAuto(S, !S.shop.auto); termine(S, r);
  if (S.money < 0 && S.money < cash || S.fans < 5 || S.fans > 95 || !(S.fan.members >= 20) || F.KEYS.some(x => !(S.shop.stock[x] >= 0) || !(F.need(S, x) >= 0) || S.shop.price[x] <= F.cost(S, x)) || S.fan.log.some(x => bad(x.t) || !Number.isFinite(x.v))) throw new Error('Fans');
}
// Termine: wahllos planen, verschieben, absagen und Talente einladen
function termine(S, r) {
  const id = r.pick(Object.keys(E.EVENTS)), n = E.today(S) + r.int(1, 60), why = E.why(S, id, n); if (bad(why)) throw new Error(why); if (!why && E.book(S, id, n, { ort: r.pick(Object.keys(E.PLACE)), aim: r.pick(Object.keys(E.AIM)), art: r.pick(Object.keys(E.RIVAL)) })) did[id] = (did[id] || 0) + 1;
  const e = E.ahead(S)[0]; if (e && r.chance(.1)) E.cancel(S, e); else if (e && r.chance(.1)) E.move(S, e, n + 7); for (const x of S.cal) if (x.tal) { E.invite(S, x, r.int(0, 2)); if (x.got > 2) throw new Error('Sichtung'); }
  for (const x of S.cal) { if (bad(`${x.t || ''}${x.x || ''}`)) throw new Error(x.t + x.x); if (x.done && x.d > E.today(S)) throw new Error('Termin zu früh'); if (!x.done && x.d <= E.today(S) && x.id !== 'lager') throw new Error(`Termin verpasst: ${x.id}`); }
}
// Trikots: Entwürfe, Abstimmung, Sondertrikot
function trikot(S, r) {
  const n = k => { did[k] = (did[k] || 0) + 1; }, ok = (x, k) => { if (x) { if (bad(x.msg)) throw new Error(x.msg); n(k); } }, s = S.shirt; if (r.chance(.1)) R.pick(S, 'a', r.pick(['tausch', 'hell', 'dunkel', 'eigen'])); if (r.chance(.1)) R.pick(S, 'tw', r.pick(TW)[0]); if (!R.open(S) && r.chance(.05)) ok(R.fix(S), 'Auswärtstrikot'); if (R.open(S)) { if (r.chance(.2)) R.design(S, r.pick(['h', 'a']), 'pat', r.pick(Object.keys(KITS))); if (r.chance(.2)) R.design(S, r.pick(['h', 'a']), r.pick(['a', 'b', 'h']), r.pick(R.swatches(Z.mine(S)))); for (const d of Object.values(R.drafts(S))) if (!KITS[d.pat] || bad(R.hint(S, d)) || !/^#[0-9a-f]{6}$/i.test(d.a + '') || !/^#[0-9a-f]{6}$/i.test(d.b + '')) throw new Error('Entwurf'); if (r.chance(.1)) ok(R.vote(S), 'Abstimmung'); if (r.chance(.1)) ok(R.present(S, r.pick(Object.keys(R.drafts(S))), r.pick(Object.keys(R.SUPS))), 'Trikot'); }
  else if (r.chance(.05)) ok(R.special(S, r.pick(R.themes(S, C.dateOf(S))), r.pick(R.SIZES[S.level]), C.dateOf(S)), 'Sondertrikot'); if (!(s.hit >= .5 && s.hit <= 1.5) || s.old.length > 6 || s.sp && s.sp.sold > s.sp.n) throw new Error('Trikot');
}
// Halle: Werbeverträge und Imbiss
function halle(S, r) {
  const H = S.hall, o = H.offers.length && r.pick(H.offers), n = k => { did[k] = (did[k] || 0) + 1; }; if (o) { const x = r.chance(.4) ? A.more(S, o.n) : A.accept(S, o.n); if (x) { if (bad(x.msg)) throw new Error(x.msg); n('werbung'); } } if (r.chance(.04)) A.setAuto(S, !H.auto); if (r.chance(.1)) A.setSnack(S, r.pick(Object.keys(A.SNACK)));
  if (r.chance(.4)) { const x = K.start(S, r.pick(Object.keys(K.OFF)), +r.pick(Object.keys(K.QUOTA))); if (x) { if (bad(x.msg)) throw new Error(x.msg); n('Dauerkarten'); } } if (!(S.abo.n >= 0) || S.abo.n > Z.mine(S).cap * .61 || Z.crowdFor(S) > Z.mine(S).cap || A.take(S, Z.crowdFor(S)) < 0) throw new Error('Dauerkarten');
  for (const k of ['bande', 'tafel']) if (A.free(S, k) < 0) throw new Error('Werbeflächen'); if (H.ads.some(a => !(a.fee > 0) || !(a.left > 0)) || new Set(H.ads.map(a => a.firm)).size !== H.ads.length || !(A.care(S) >= 0) || A.KEYS.some(k => bad(A.gain(S, k) || '')) || !(A.vips(S) >= 0) || !(A.fine(S) >= 0) || !(A.take(S, 500) <= 500 * S.price)) throw new Error('Halle');
}
