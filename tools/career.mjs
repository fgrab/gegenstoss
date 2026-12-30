// Rechnet Karrieren eines gegründeten Vereins durch: node tools/career.mjs [Karrieren] [Jahre] [leicht|normal|schwer] [jung|mix|alt] [kauf|nicht]
import { readFileSync } from 'node:fs';
import * as Z from '../js/season.js';
import * as T from '../js/transfer.js';
const base = JSON.parse(readFileSync(new URL('../data/teams.json', import.meta.url))), [N = 3, Y = 6, diff = 'normal', squad = 'mix', buy = 'kauf'] = process.argv.slice(2);
for (let i = 0; i < +N; i++) {
  const club = Z.makeClub({ name: 'SV Test', short: 'Test', color: '#123456', ink: '#ffffff', hall: 'Testhalle' }, squad, 100 + i * 37), S = Z.newSeason(base, club.id, 100 + i * 37, { diff, club }), log = [];
  for (let y = 0; y < +Y; y++) {
    const st = Z.strength(Z.mine(S)), cash = S.money;
    if (buy === 'kauf') trade(S, 5);
    const st2 = Z.strength(Z.mine(S)), avg = S.teams.reduce((a, t) => a + Z.strength(t), 0) / 10; S.sponsor = S.offers[0];
    while (!S.over) { T.tick(S); if (buy === 'kauf') { for (const b of [...S.tm.bids]) T.answer(S, b.n, 'mehr'), T.answer(S, b.n, 'ja'); if (T.win(S)?.name === 'Winter') trade(S, 2); } Z.train(S); const m = Z.userMatch(S); m[m.user].tac.auto = true; const g = m.play(); let x = g.next(); while (!x.done) x = g.next(x.value.ai); Z.finishDay(S, m, { title: 't', lead: 'l', quote: 'q' }); for (const k of buy === 'kauf' ? ['geraete', 'halle', 'physio'] : []) if (Z.afford(S, k)?.k === 'ok') Z.invest(S, k); }
    const h = S.history.at(-1); log.push(`L${h.level} P${h.place}${h.moved === 'up' ? '↑' : h.moved === 'down' ? '↓' : ''} St ${st}→${st2}/${avg.toFixed(0)} ${Math.round(cash / 1000)}→${Math.round(S.money / 1000)}T€`);
    T.renewAll(S); Z.nextSeason(S);
    for (const o of [S, ...S.others]) { if (o.teams.length !== 10 || o.teams.some(t => (t.id === S.me ? t.players.length < 14 || t.players.length > 20 : t.players.length !== 16) || t.players.some(p => !(Z.main(p) > 30)))) throw new Error('Kader'); const ids = o.teams.flatMap(t => t.players.map(p => p.id)); if (new Set(ids).size !== ids.length) throw new Error('doppelte Spieler'); }
  }
  console.log(`${diff}/${squad}/${buy}:`, log.join(' | '), '| Ligen', [S, ...S.others].map(o => `${o.level}:${(o.teams.reduce((a, t) => a + Z.strength(t), 0) / 10).toFixed(1)}`).join(' '), 'KB', Math.round(JSON.stringify(S).length / 1024));
}
// Ein kluger Käufer: bester Zugewinn je Euro, handelt bis zur Schmerzgrenze, setzt den Schwächsten auf die Liste
function trade(S, max) {
  const me = Z.mine(S), pool = [...S.teams, ...S.others.flatMap(o => o.teams)].filter(t => t !== me).flatMap(t => t.players).concat(S.tm.free), worst = pos => Math.min(...me.players.filter(p => p.pos === pos).map(Z.main));
  const l = pool.map(p => ({ p, cost: S.tm.free.includes(p) ? 1000 : T.value(S, p), gain: Z.main(p) - worst(p.pos) })).filter(x => x.gain > 3 && x.cost < S.money * .6).sort((a, b) => b.gain / (b.cost + 8000) - a.gain / (a.cost + 8000)); let n = 0;
  for (const { p } of l.slice(0, 60)) { if (n >= max) break; const d = T.open(S, p.id); if (!d) continue; if (d.step === 'club') { if (S.money * .7 < d.min || !T.offerFee(S, p.id, d.min)?.ok) continue; } if (T.offerPay(S, p.id, T.wish(S, d))?.ok) n++; }
  for (const pos of new Set(me.players.map(p => p.pos))) { const x = me.players.filter(p => p.pos === pos).sort((a, b) => Z.main(a) - Z.main(b)); if (x.length > 2 && !x[0].list) T.toggleList(S, x[0].id); }
}
