// Macht sichtbar, was eine Einstellung gebracht hat. Grundlage ist das Angriffsprotokoll der Simulation.
export const OPT_NAMES = {
  def: { '6-0': '6-0', '5-1': '5-1', '3-2-1': '3-2-1' },
  focus: { alle: 'Alle', rueck: 'Rückraum', kreis: 'Kreis', aussen: 'Außen' },
  tempo: { ruhig: 'Ruhig', normal: 'Normal', hoch: 'Hoch' },
  hard: { fair: 'Fair', normal: 'Normal', hart: 'Hart' },
  sevenMode: { aus: 'Ohne siebten Feldspieler', unterzahl: 'Siebter Feldspieler in Unterzahl', immer: 'Siebter Feldspieler' },
};
const own = k => k !== 'def' && k !== 'hard'; // Angriffs- oder Abwehreinstellung?
const sum = (l, f) => l.reduce((n, x) => n + x[f], 0);
const de = (x, n = 1) => x.toFixed(n).replace('.', ',');
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const relevant = (log, user, k) => log.filter(x => (x.side === user) === own(k));

export function effects(log, user, k) {
  const L = relevant(log, user, k), seven = k === 'sevenMode';
  const groups = seven ? [['Torwart im Tor', x => !x.seven], ['Mit siebtem', x => x.seven]] : Object.entries(OPT_NAMES[k]).map(([v, n]) => [n, x => x[k] === v]);
  return groups.map(([name, f]) => [name, L.filter(f)]).filter(g => g[1].length).map(([name, l]) => {
    const goals = sum(l, 'goal'), n = l.length, empty = sum(l, 'empty');
    let extra = '';
    if (seven && l[0].seven) extra = `${count(empty, 'Gegentor', 'Gegentore')} ins leere Tor. Unterm Strich ${de((goals - empty) / n * 10)} Tore je 10 Angriffe${L.length > n ? `, ohne siebten ${de(sum(L.filter(x => !x.seven), 'goal') / (L.length - n) * 10)}` : ''}.`;
    else if (k === 'hard' && sum(l, 'two')) extra = `${count(sum(l, 'two'), 'Zeitstrafe', 'Zeitstrafen')} kassiert.`;
    return { name, own: own(k), pct: Math.round(goals / n * 100), text: `${count(goals, own(k) ? 'Tor' : 'Gegentor', own(k) ? 'Tore' : 'Gegentore')} / ${n}`, extra };
  });
}

// Urteil des Co-Trainers: vergleicht sechs Angriffe nach der Umstellung mit den letzten davor.
// Trennt Ergebnis und Güte der Chancen, damit Pech nicht wie eine schlechte Taktik aussieht.
export function verdict(log, user, c, need = 6) {
  const seven = c.k === 'sevenMode', hit = x => (seven ? x.seven === (c.to !== 'aus') : x[c.k] === c.to);
  const after = relevant(log.slice(c.n), user, c.k).filter(hit); if (after.length < need) return null;
  const before = relevant(log.slice(0, c.n), user, c.k).filter(x => !hit(x)).slice(-12);
  const o = own(c.k), n = after.length, g = sum(after, 'goal'), e = sum(after, 'empty'), name = OPT_NAMES[c.k][c.to];
  const fact = `${name}: ${count(g, o ? 'Tor' : 'Gegentor', o ? 'Tore' : 'Gegentore')} aus ${n} Angriffen${seven && c.to !== 'aus' ? `, dazu ${count(e, 'Gegentor', 'Gegentore')} ins leere Tor` : ''}.`;
  if (before.length < 4) return `${fact} Für einen Vergleich fehlen mir noch Angriffe mit der alten Einstellung.`;
  const net = l => (sum(l, 'goal') - sum(l, 'empty')) / l.length, ch = l => (sum(l, 'exp') - sum(l, 'empty')) / l.length, s = o ? 1 : -1;
  const real = (net(after) - net(before)) * s, chance = (ch(after) - ch(before)) * s;
  const old = `Vorher waren es ${de(net(before) * n)} auf ${n}.`;
  const end = chance > .06 ? (real >= 0 ? 'Die Umstellung greift.' : o ? 'Die Chancen sind aber besser geworden, das war eher Pech.' : 'Der Gegner bekommt aber schlechtere Chancen, das war eher Pech.')
    : chance < -.06 ? (real > 0 ? 'Sieht gut aus, war aber eher Glück: Die Chancen sprechen dagegen.' : 'Das bringt uns bisher nichts, ich würde es zurücknehmen.')
      : 'An der Qualität der Chancen hat sich kaum etwas geändert.';
  return `${fact} ${old} ${end}`;
}

// Hinweise des Co-Trainers zur Taktik. Jeder nennt einen Grund und genau eine Umstellung.
export function tip(m, user, log, done) {
  const S = m[user], O = m[user === 'home' ? 'away' : 'home'], T = S.tac, d = S.score - O.score, left = 3600 - m.t, out = [];
  const g = log.filter(x => x.side !== user && x.goal && x.how).slice(-8), share = h => g.filter(x => x.how === h).length, add = (id, text, label, x) => out.push({ id, text, label, ...x });
  if (left < 900 && d >= 4 && T.tempo !== 'ruhig') add('ruhig', `${d} Tore vorn und noch ${Math.ceil(left / 60)} Minuten: Lass uns Zeit von der Uhr nehmen.`, 'Tempo ruhig', { k: 'tempo', v: 'ruhig' });
  if (left < 900 && d <= -3 && T.tempo !== 'hoch') add('hoch', `${-d} Tore zurück und noch ${Math.ceil(left / 60)} Minuten: Wir brauchen mehr Angriffe.`, 'Tempo hoch', { k: 'tempo', v: 'hoch' });
  if (g.length >= 7 && share('rueck') >= 5 && T.def === '6-0') add('r51', `${share('rueck')} der letzten ${g.length} Gegentore kamen aus dem Rückraum. Eine 5-1 stört die Werfer.`, 'Auf 5-1', { k: 'def', v: '5-1' });
  if (g.length >= 7 && share('kreis') >= 4 && T.def !== '6-0') add('k60', `${share('kreis')} der letzten ${g.length} Gegentore fielen am Kreis. Eine 6-0 macht dort dicht.`, 'Auf 6-0', { k: 'def', v: '6-0' });
  if (m.t > 300 && O.tac.def !== '6-0' && T.focus !== 'kreis') add(`f${O.tac.def}`, `${O.team.short} deckt ${O.tac.def}. Dahinter ist am Kreis Platz.`, 'Über den Kreis', { k: 'focus', v: 'kreis' });
  if (m.t > 240 && left > 600) { const o = m.duoIdea(S); if (o && o.gain >= 7 && m.pairs(S).length < 2) add(`duo${o.s}`, `${o.p.last} verteidigt deutlich besser als ${S.by[S.line[o.s]].last}. Als Wechselpaar schonen sich beide.`, 'Paar bilden', { duo: [o.s, o.p.id] }); }
  if (m.t > 2100 && d >= 7) { const y = m.bench(S).filter(p => p.age <= 20 && p.pos !== 'TW' && p.sec < 600 && m.free(S, p) && !m.closed(S).includes(p.pos)).sort((a, b) => b.att - a.att)[0]; if (y) add(`y${y.id}`, `Bei ${d} Toren Vorsprung könnte ${y.last} (${y.age}) Spielpraxis sammeln.`, `${y.last} bringen`, { sub: [y.pos, y.id] }); }
  return out.find(x => !done.has(x.id));
}
