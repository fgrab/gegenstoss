// Rechnet viele Spiele ohne Oberfläche durch: node tools/simulate.mjs [Anzahl] [spiele|taktik]
// Beide Teile sind unabhängig und können gleichzeitig laufen.
import { readFileSync } from 'node:fs';
import { Match } from '../js/engine.js';
import { Director } from '../js/director.js';
import { makeRng } from '../js/rng.js';
import { sceneLines, tickerLine } from '../js/commentary.js';
import { lineMs, CLOCK_MS, GOAL_MS } from '../js/pace.js';
const teams = JSON.parse(readFileSync(new URL('../data/teams.json', import.meta.url)));
// gleiche Mannschaft gegen sich selbst: ist der Mensch gegenüber dem Computer benachteiligt?
const N = +process.argv[2] || 1000, PART = process.argv[3] || 'spiele';
export function run(home, away, seed, tac = {}, answer = d => d.ai) {
  const m = new Match({ home, away, seed }), dir = new Director(makeRng(seed + 9)), bag = { r: makeRng(seed + 5), seen: {} };
  const { duo = 0, ...set } = tac; Object.assign(m.home.tac, set); for (let i = 0; i < duo; i++) { const o = m.duoIdea(m.home); m.setDuo('home', o.s, o.p.id); } const g = m.play(); let x = g.next(), ms = CLOCK_MS, dec = 0;
  while (!x.done) {
    const e = x.value;
    if (e.kind === 'decision') { dec++; x = g.next(answer(e)); continue; }
    const tags = dir.judge(e), lines = tags ? sceneLines(e, tags, m, bag) : [];
    for (const l of lines) { ms += lineMs(l.text); if (/undefined|NaN|null/.test(l.text)) throw new Error(l.text); }
    if (!tags && /undefined|NaN|null/.test(tickerLine(e, m) || '')) throw new Error(tickerLine(e, m));
    if (!tags) ms += e.type === 'goal' ? GOAL_MS + 260 : e.type === 'save' ? 680 : 120; // so lange hält die Anzeige ohne Szene an
    x = g.next();
  }
  return { m, scenes: dir.used, ms, dec, log: dir.log };
}
const avg = a => a.reduce((x, y) => x + y, 0) / a.length, f = (x, n = 1) => x.toFixed(n).replace('.', ',');
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
if (PART === 'spiele') {
const R = []; for (let i = 0; i < N; i++) { const h = teams[i % 6], a = teams[(i + 1 + Math.floor(i / 6) % 5) % 6]; R.push(run(h, a, i * 7 + 1)); }
const S = k => avg(R.flatMap(x => [x.m.home.st[k], x.m.away.st[k]]));
console.log(`${N} Spiele`);
console.log('Tore je Team', f(avg(R.flatMap(x => [x.m.home.score, x.m.away.score]))), '| Angriffe', f(S('poss')), '| Ballverluste', f(S('turnovers')), '| Paraden', f(S('saves')), '| Zeitstrafen', f(S('two')), '| Siebenmeter', f(S('seven')), '| Konter', f(S('konter')));
console.log('Heimsieg', f(avg(R.map(x => +(x.m.home.score > x.m.away.score))) * 100), '% | Remis', f(avg(R.map(x => +(x.m.home.score === x.m.away.score))) * 100), '% | Differenz im Schnitt', f(avg(R.map(x => Math.abs(x.m.home.score - x.m.away.score)))));
const sc = R.map(x => x.scenes), mi = R.map(x => x.ms / 60000);
console.log('Szenen 5 % / Median / 95 %', q(sc, .05), q(sc, .5), q(sc, .95), '| Dauer in Minuten', f(q(mi, .05)), f(q(mi, .5)), f(q(mi, .95)), '| Entscheidungen', f(avg(R.map(x => x.dec))));
console.log('Szenen je Zehnminutenblock', [0, 1, 2, 3, 4, 5].map(b => f(avg(R.map(x => x.log.filter(e => Math.min(5, Math.floor(e.t / 600)) === b).length)))).join(' '));
} else {
const win = (h, a, tac) => { let p = 0, d = 0; for (let i = 0; i < N; i++) { const m = run(h, a, i * 13 + 3, tac).m, x = m.home.score - m.away.score; d += x; p += x > 0 ? 1 : x ? 0 : .5; } return `${f(p / N * 100)} % (${f(d / N)})`; };
{ let h = 0, a = 0; for (let i = 0; i < N; i++) for (const user of ['home', 'away']) { const t = teams[i % 6], m = new Match({ home: t, away: t, user, seed: i * 5 + 2 }), g = m.play(); let x = g.next(); while (!x.done) x = g.next(x.value.ai); const d = m.home.score - m.away.score, w = d > 0 ? 1 : d ? 0 : .5; if (user === 'home') h += w; else a += 1 - w; } console.log('Mensch ohne Eingriffe gegen gleich starken Computer: daheim', f(h / N * 100), '% | auswärts', f(a / N * 100), '%'); }
console.log('\nStärkegefälle: Erster gegen Letzten', win(teams[0], teams[5]), '| umgekehrt', win(teams[5], teams[0]));
console.log('Eine Taktik geändert, Obermoos daheim gegen Eisenbrück:');
for (const [n, t] of Object.entries({ Standard: {}, '5-1': { def: '5-1' }, '3-2-1': { def: '3-2-1' }, 'Tempo hoch': { tempo: 'hoch' }, 'Tempo ruhig': { tempo: 'ruhig' }, hart: { hard: 'hart' }, fair: { hard: 'fair' }, Rückraum: { focus: 'rueck' }, Kreis: { focus: 'kreis' }, Außen: { focus: 'aussen' }, '7 gegen 6': { sevenMode: 'immer' }, '7. in Unterzahl': { sevenMode: 'unterzahl' }, '1 Wechselpaar': { duo: 1 }, '2 Wechselpaare': { duo: 2 }, 'ohne Wechsel': { auto: false } })) console.log(' ', n.padEnd(14), win(teams[3], teams[2], t));
}
