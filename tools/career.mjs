// Rechnet Karrieren eines gegründeten Vereins durch: node tools/career.mjs [Karrieren] [Jahre] [leicht|normal|schwer] [jung|mix|alt] [kauf|nicht]
import { readFileSync } from 'node:fs';
import * as Z from '../js/season.js';
const base = JSON.parse(readFileSync(new URL('../data/teams.json', import.meta.url))), [N = 3, Y = 6, diff = 'normal', squad = 'mix', buy = 'kauf'] = process.argv.slice(2);
for (let i = 0; i < +N; i++) {
  const club = Z.makeClub({ name: 'SV Test', short: 'Test', color: '#123456', ink: '#ffffff', hall: 'Testhalle' }, squad, 100 + i * 37), S = Z.newSeason(base, club.id, 100 + i * 37, { diff, club }), log = [];
  for (let y = 0; y < +Y; y++) {
    const st = Z.strength(Z.mine(S)), cash = S.money;
    if (buy === 'kauf') for (let k = 0; k < 4; k++) { const o = S.market.map(m => ({ m, gain: Z.main(m.p) - Z.main(Z.replaced(S, m.p.pos)) })).filter(x => x.m.fee <= S.money * .7 && x.gain > 3).sort((a, b) => b.gain / b.m.fee - a.gain / a.m.fee)[0]; if (!o || !Z.sign(S, o.m.p.id)) break; }
    const st2 = Z.strength(Z.mine(S)), avg = S.teams.reduce((a, t) => a + Z.strength(t), 0) / 10; S.sponsor = S.offers[0];
    while (!S.over) { Z.train(S); const m = Z.userMatch(S); m[m.user].tac.auto = true; const g = m.play(); let x = g.next(); while (!x.done) x = g.next(x.value.ai); Z.finishDay(S, m, { title: 't', lead: 'l', quote: 'q' }); for (const k of buy === 'kauf' ? ['geraete', 'halle', 'physio'] : []) if (Z.afford(S, k)?.k === 'ok') Z.invest(S, k); }
    const h = S.history.at(-1); log.push(`L${h.level} P${h.place}${h.moved === 'up' ? '↑' : h.moved === 'down' ? '↓' : ''} St ${st}→${st2}/${avg.toFixed(0)} ${Math.round(cash / 1000)}→${Math.round(S.money / 1000)}T€`);
    Z.nextSeason(S);
    for (const o of [S, ...S.others]) { if (o.teams.length !== 10 || o.teams.some(t => t.players.length !== 16 || t.players.some(p => !(Z.main(p) > 30)))) throw new Error('Kader'); const ids = o.teams.flatMap(t => t.players.map(p => p.id)); if (new Set(ids).size !== ids.length) throw new Error('doppelte Spieler'); }
  }
  console.log(`${diff}/${squad}/${buy}:`, log.join(' | '), '| Ligen', [S, ...S.others].map(o => `${o.level}:${(o.teams.reduce((a, t) => a + Z.strength(t), 0) / 10).toFixed(1)}`).join(' '), 'KB', Math.round(JSON.stringify(S).length / 1024));
}
