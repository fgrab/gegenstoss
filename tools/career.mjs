// Rechnet Karrieren eines gegründeten Vereins durch: node tools/career.mjs [Karrieren] [Jahre] [leicht|normal|schwer] [jung|mix|alt] [kauf|jugend|nicht]
import { readFileSync } from 'node:fs';
import * as Z from '../js/season.js';
import * as T from '../js/transfer.js';
import * as M from '../js/staff.js';
import * as Y from '../js/youth.js';
const stat = { up: 0, big: 0, all: [] };
const base = JSON.parse(readFileSync(new URL('../data/teams.json', import.meta.url))), [N = 3, Y_ = 6, diff = 'normal', squad = 'mix', buy = 'kauf'] = process.argv.slice(2);
for (let i = 0; i < +N; i++) {
  const club = Z.makeClub({ name: 'SV Test', short: 'Test', color: '#123456', ink: '#ffffff', hall: 'Testhalle' }, squad, 100 + i * 37), S = Z.newSeason(base, club.id, 100 + i * 37, { diff, club }), log = [];
  for (let y = 0; y < +Y_; y++) {
    const st = Z.strength(Z.mine(S)), cash = S.money;
    if (buy === 'kauf') trade(S, 5);
    const st2 = Z.strength(Z.mine(S)), avg = S.teams.reduce((a, t) => a + Z.strength(t), 0) / S.teams.length; S.sponsor = S.offers[0];
    if (buy !== 'nicht') staff(S);
    while (!S.over) { T.tick(S); M.tick(S); Y.tick(S); if (buy !== 'nicht') young(S); if (buy === 'kauf') { for (const b of [...S.tm.bids]) T.answer(S, b.n, 'mehr'), T.answer(S, b.n, 'ja'); if (T.win(S)?.name === 'Winter') trade(S, 2); } Z.train(S); const m = Z.userMatch(S); m[m.user].tac.auto = true; const g = m.play(); let x = g.next(); while (!x.done) x = g.next(x.value.ai); Z.finishDay(S, m, { title: 't', lead: 'l', quote: 'q' }); for (const k of buy !== 'nicht' ? ['geraete', 'jugend', 'halle', 'physio'] : []) if (Z.afford(S, k)?.k === 'ok') Z.invest(S, k); }
    const h = S.history.at(-1); log.push(`L${h.level} P${h.place}${h.moved === 'up' ? '↑' : h.moved === 'down' ? '↓' : h.moved === 'stay' ? '~' : ''} St ${st}→${st2}/${avg.toFixed(0)} ${Math.round(cash / 1000)}→${Math.round(S.money / 1000)}T€`);
    if (buy !== 'nicht') young(S, 1); T.renewAll(S); Z.nextSeason(S);
    for (const o of [S, ...S.others]) { if (o.teams.length !== (o.level === 3 ? 16 : 18) || o.teams.some(t => (t.id === S.me ? t.players.length < 14 || t.players.length > 20 : t.players.length !== 16) || t.players.some(p => !(Z.main(p) > 30)))) throw new Error('Kader'); if (Z.groups(S).map(Z.keyOf).join() !== '1,2,30,31,32,33' || new Set([S, ...S.others].flatMap(o => o.teams.map(t => t.id))).size !== 100) throw new Error('Staffeln'); if (Z.groups(S).some(o => o.teams.some(t => !t.geo))) throw new Error('Standort'); const ids = o.teams.flatMap(t => t.players.map(p => p.id)); if (new Set(ids).size !== ids.length) throw new Error('doppelte Spieler'); }
  }
  console.log(`${diff}/${squad}/${buy}:`, log.join(' | '), '| Ligen', [S, ...S.others].map(o => `${o.level}:${(o.teams.reduce((a, t) => a + Z.strength(t), 0) / o.teams.length).toFixed(1)}`).join(' '), 'KB', Math.round(JSON.stringify(S).length / 1024));
}
// Ein kluger Käufer: bester Zugewinn je Euro, handelt bis zur Schmerzgrenze, setzt den Schwächsten auf die Liste
function trade(S, max) {
  const me = Z.mine(S), pool = [...S.teams, ...S.others.flatMap(o => o.teams)].filter(t => t !== me).flatMap(t => t.players).concat(S.tm.free), worst = pos => Math.min(...me.players.filter(p => p.pos === pos).map(Z.main));
  const l = pool.map(p => ({ p, cost: S.tm.free.includes(p) ? 1000 : T.value(S, p), gain: Z.main(p) - worst(p.pos) })).filter(x => x.gain > 3 && x.cost < S.money * .6).sort((a, b) => b.gain / (b.cost + 8000) - a.gain / (a.cost + 8000)); let n = 0;
  for (const { p } of l.slice(0, 60)) { if (n >= max) break; const d = T.open(S, p.id); if (!d) continue; if (d.step === 'club') { if (S.money * .7 < d.min || !T.offerFee(S, p.id, d.min)?.ok) continue; } if (T.offerPay(S, p.id, T.wish(S, d))?.ok) n++; }
  for (const pos of new Set(me.players.map(p => p.pos))) { const x = me.players.filter(p => p.pos === pos).sort((a, b) => Z.main(a) - Z.main(b)); if (x.length > 2 && !x[0].list) T.toggleList(S, x[0].id); }
}
// Stellt ein, solange die Prognose es hergibt, und holt gute Talente hoch
function staff(S) { for (const k of ['jugend', 'co', 'scout', 'athletik', 'tor']) { const c = S.staff.jobs[k].filter(p => p.stars > M.stars(S, k)).sort((a, b) => b.stars / b.pay - a.stars / a.pay)[0]; if (c && Z.forecast(S).end - (c.pay - (M.at(S, k)?.pay || 0)) * S.fixtures.length > S.money * .8) M.hire(S, k, c.id); } }
function young(S, end) {
  for (const c of [...S.youth.cand]) if (c.fee < S.money * .2) Y.invite(S, c.id); S.youth.boost = [...S.youth.list].sort((a, b) => Y.guess(S, b)[1] - Y.guess(S, a)[1]).slice(0, 2).map(p => p.id);
  for (const p of end ? Y.leaving(S) : S.youth.list.filter(p => Y.share(S, p) <= 2)) { stat.all.push(Z.main(p) - Z.lv(S).ref); if (Y.share(S, p) <= 3 && !Y.full(S) && p.age >= Y.DUAL.min) { stat.up++; if (Z.main(p) > Z.lv(S).ref - 4) stat.big++; Y.promote(S, p.id); } }
}
const q = stat.all.sort((a, b) => a - b), at = f => q.length ? q[Math.floor(q.length * f)].toFixed(1) : '-'; if (buy !== 'nicht') console.log(`Talente je Saison hochgeholt ${(stat.up / N / Y_).toFixed(1)}, davon fast Liganiveau ${(stat.big / N / Y_).toFixed(1)}; Stärke mit 18 gegen Liga: ${at(.1)}/${at(.5)}/${at(.9)}`);
