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
  if (m.t > 300 && O.tac.def !== '6-0' && T.focus !== 'kreis') add(`f${O.tac.def}`, `${O.team.short} deckt ${O.tac.def}. Dahinter ist am Kreis Platz.`, 'Ansage: Kreis', { k: 'focus', v: 'kreis' });
  if (m.t > 240 && left > 600) { const o = m.duoIdea(S); if (o && o.gain >= 7 && m.pairs(S).length < 2) add(`duo${o.s}`, `${o.p.last} verteidigt deutlich besser als ${S.by[S.line[o.s]].last}. Als Wechselpaar schonen sich beide.`, 'Paar bilden', { duo: [o.s, o.p.id] }); }
  if (m.t > 2100 && d >= 7) { const y = m.bench(S).filter(p => p.age <= 20 && p.pos !== 'TW' && p.sec < 600 && m.free(S, p) && !m.closed(S).includes(p.pos)).sort((a, b) => b.att - a.att)[0]; if (y) add(`y${y.id}`, `Bei ${d} Toren Vorsprung könnte ${y.last} (${y.age}) Spielpraxis sammeln.`, `${y.last} bringen`, { sub: [y.pos, y.id] }); }
  return out.find(x => !done.has(x.id));
}

// ---------- Ansprachen: was der Co-Trainer danach meldet ----------
// c: { what: 'half' | 'timeout', v: gewählte Ansprache, worked, d: Stand aus eigener Sicht, n: Angriffe bis dahin, unsure }
const OPEN = 'Das lässt sich noch nicht sagen.';
export const SPEECH = { lob: 'Loben', plan: 'Sachlich erklären', laut: 'Laut werden', ruhe: 'Ruhe reinbringen', zug: 'Spielzug ansagen', feuer: 'Anfeuern' };
function halftime(c) {
  if (c.worked) return { lob: 'Das Lob hat gutgetan, die Mannschaft tritt selbstbewusst auf.', plan: 'Die Mannschaft hat verstanden, was du sehen willst.', laut: 'Das hat gesessen, jetzt sind alle wach.' }[c.v];
  return c.v === 'lob' ? 'Das Lob kam nicht an, dafür lief es bisher nicht gut genug.' : c.d < -1 ? 'Das hat eher eingeschüchtert als geweckt.' : 'So laut hätte es nicht sein müssen, sie wirken jetzt verkrampft.';
}
// Liefert null, solange zu wenig zu sehen war. end: Das Spiel ist aus, jetzt zählt, was da ist
export function spoke(log, user, c, end = false) {
  const L = log.slice(c.n), own = L.filter(x => x.side === user && x.done), need = c.what === 'half' ? 6 : c.v === 'zug' ? 1 : 4;
  if (own.length < need && !end) return null; if (c.what === 'half') return halftime(c); if (!own.length) return 'Danach blieb kaum noch Zeit.'; const l = own.slice(0, need), g = sum(l, 'goal'), lost = sum(l, 'lost');
  if (c.v === 'zug') return l[0].goal ? 'Der angesagte Zug hat gesessen.' : l[0].exp > .55 ? 'Der Zug war gut gespielt, nur der Ball wollte nicht rein.' : 'Der Zug ging nicht auf, sie haben ihn früh erkannt.';
  if (c.v === 'ruhe') return !lost ? 'Seit der Auszeit spielen wir ruhiger.' : lost > 1 ? 'Die Ruhe ist noch nicht da, wir verlieren weiter Bälle.' : OPEN;
  const wild = sum(log.slice(c.n, log.indexOf(l.at(-1)) + 1).filter(x => x.side !== user), 'two') > 0; return g >= 3 ? `Da ist jetzt Feuer drin${wild ? ', in der Abwehr sogar etwas zu viel' : ''}.` : wild ? 'Feuer ist da, aber wir gehen zu wild zur Sache.' : g < 2 ? 'Das Anfeuern hat nicht gezündet.' : OPEN;
}
export const unclear = `${OPEN} Ich schaue mir erst ein paar Angriffe an.`;

// ---------- Woran lag es? ----------
// Was jeder Bereich ungefähr an Toren gebracht hat, aus Sicht des Nutzers; der größte Posten in Richtung des Ergebnisses wird genannt
export function reason(m, user) {
  const S = m[user], O = m[user === 'home' ? 'away' : 'home'], d = S.score - O.score, a = S.st, b = O.st, wide = X => X.st.shots - X.score - (X === S ? b : a).saves, keeper = X => [...X.players].filter(p => p.pos === 'TW').sort((x, y) => y.faced - x.faced)[0];
  const face = x => x.players.reduce((n, p) => n + p.faced, 0) || 1, q = (a.saves / face(S) - b.saves / face(O)) * face(S), K = keeper(S), k = keeper(O), L = [
    [q, `${K.last} im Tor war heute der Unterschied, er hielt ${K.saves} Bälle.`, `Ihr Torwart ${k.last} hielt ${k.saves} Bälle, da war kaum ein Durchkommen.`],
    [(b.turnovers - a.turnovers) * .6, `Wir haben nur ${a.turnovers} Bälle verloren, sie ${b.turnovers}.`, `${a.turnovers} Ballverluste sind zu viele, sie hatten nur ${b.turnovers}.`],
    [(wide(O) - wide(S)) * .8, 'Wir haben genauer geworfen, bei ihnen ging viel vorbei oder in den Block.', 'Zu viele Würfe gingen vorbei oder in den Block.'],
    [(a.second - b.second) * .55, `Wir waren wacher bei den Abprallern: ${a.second} zweite Chancen.`, `Sie holten sich ${b.second} Mal den Abpraller, da waren wir zu langsam.`],
    [a.sevenGoals - b.sevenGoals, `Unsere Siebenmeter saßen: ${a.sevenGoals} von ${a.seven}.`, `Sie bekamen ${b.seven} Siebenmeter und trafen ${b.sevenGoals}. So viele dürfen wir nicht verursachen.`],
    [(b.two - a.two) * .45, `Sie saßen öfter draußen als wir, ${b.two} Zeitstrafen gegen ${a.two}.`, `${a.two} Zeitstrafen haben uns Kraft und Tore gekostet.`],
  ].sort((x, y) => y[0] - x[0]);
  if (d === 0) return L[0][0] > .8 && L.at(-1)[0] < -.8 ? `${L[0][1]} Aber: ${L.at(-1)[2]}` : 'Beide waren in allem etwa gleich gut. Das Unentschieden geht in Ordnung.';
  const x = d > 0 ? L[0] : L.at(-1); if (Math.abs(x[0]) < .8) return d > 0 ? 'Einen einzelnen Grund sehe ich nicht, wir waren überall ein bisschen besser.' : 'Einen einzelnen Grund sehe ich nicht, es fehlte überall ein bisschen.'; return d > 0 ? x[1] : x[2];
}
