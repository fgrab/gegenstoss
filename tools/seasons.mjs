// Rechnet ganze Spielzeiten durch, der Verein des Nutzers wird vom Computer geführt: node tools/seasons.mjs [Anzahl]
import { readFileSync } from 'node:fs';
import * as Z from '../js/season.js';
const base = JSON.parse(readFileSync(new URL('../data/teams.json', import.meta.url))), N = +process.argv[2] || 10;
const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), f = (x, n = 1) => x.toFixed(n).replace('.', ',');
const pl = {}, all = { fc: [],  money: {}, inj: [], fresh: [], dev: [], devOld: [], gate: [], top: [], upset: 0, champs: {} };
for (let i = 0; i < N; i++) for (const id of (process.argv[3] || 'falkenried,moosach,sturmsiel').split(',')) {
  const S = Z.newSeason(base, id, i * 977 + 5); S.sponsor = S.offers[i % 3];
  while (!S.over) {
    if (S.day === 6) all.f6 = Z.forecast(S).end; for (const h of Z.hints(S)) if (/undefined|NaN/.test(h.t + h.x)) throw new Error(h.x);
    JSON.parse(JSON.stringify(S)); Z.train(S); const m = Z.userMatch(S); m.home.robot = m.away.robot = true; m[Z.next(S).venue].tac.auto = true;
    if (Z.next(S).venue === 'home') all.gate.push(Z.crowdFor(S) / Z.mine(S).cap);
    all.fresh.push(avg([...m.home.players, ...m.away.players].filter(p => Object.values(m.home.line).concat(Object.values(m.away.line)).includes(p.id)).map(p => p.energy)));
    const g = m.play(); let x = g.next(); while (!x.done) x = g.next(x.value.ai); const n = Z.finishDay(S, m, { title: 't', lead: 'l', quote: 'q' });
    for (const y of n.items) if (/undefined|NaN|null/.test(y.t + y.x)) throw new Error(y.t + y.x);
    all.inj.push(avg(S.teams.map(t => t.players.filter(p => p.inj).length)));
  }
  (all.money[id] ||= []).push(S.money); all.fc.push(S.money - all.f6); const T = Z.table(S); T.forEach((t, k) => (pl[t.id] ||= []).push(k + 1)); all.top.push(Z.scorers(S)[0].p.s.goals);
  for (const t of S.teams) for (const p of t.players) (p.age <= 20 ? all.dev : p.age >= 32 ? all.devOld : []).push(Z.main(p) - p.start);
  if (Z.groups(S).some(o => Z.table(o).some(t => t.g !== (o.level === 3 ? 30 : 34)) || Z.table(o).reduce((a, t) => a + t.pts, 0) !== (o.level === 3 ? 480 : 612)) || S.po.up.length !== 2) throw new Error('Tabelle');
  Z.nextSeason(S); if ([S, ...S.others].some(o => o.teams.length !== (o.level === 3 ? 16 : 18) || o.teams.some(t => (t.id === S.me ? t.players.length < 14 || t.players.length > 20 : t.players.length !== 16)))) throw new Error('Kader'); if (Z.groups(S).map(Z.keyOf).join() !== '1,2,30,31,32,33' || new Set([S, ...S.others].flatMap(o => o.teams.map(t => t.id))).size !== 100) throw new Error('Staffeln');
}
console.log('Mittlerer Platz', Object.entries(pl).sort((a, b) => avg(a[1]) - avg(b[1])).map(([k, v]) => `${k} ${f(avg(v))} (${Math.min(...v)}-${Math.max(...v)})`).join(', '));
console.log('Kontostand am Ende', Object.entries(all.money).map(([k, v]) => `${k} ${f(Math.min(...v) / 1000, 0)}/${f(avg(v) / 1000, 0)}/${f(Math.max(...v) / 1000, 0)} T€`).join(', '), '| Start', Z.LEVELS[1].cash / 1000);
console.log('Verletzte je Team', f(avg(all.inj), 2), '| Frische der Startsieben', f(avg(all.fresh)), '| Auslastung', f(avg(all.gate) * 100), '%', '| Torschützenkönig', f(avg(all.top), 0));
console.log('Prognose nach 6 Spieltagen daneben um', f(avg(all.fc) / 1000, 0), 'T€, im Betrag', f(avg(all.fc.map(Math.abs)) / 1000, 0), 'T€');
console.log('Entwicklung je Saison: bis 20 Jahre', f(avg(all.dev), 2), 'max', f(Math.max(...all.dev)), '| ab 32', f(avg(all.devOld), 2));
{ const S = Z.newSeason(base, 'moosach', 1); console.log('Obermoos: Gehälter', Z.wages(Z.mine(S)), 'Ziel Platz', S.goal, 'Preis→Umsatz', [10, 13, 16, 19, 22, 26].map(p => `${p}€: ${Z.crowdFor(S, p)}=${Math.round(p * Z.crowdFor(S, p) / 1000)}T`).join('  '), 'Spielstand', Math.round(JSON.stringify(S).length / 1024), 'KB'); }
