// Ligasystem nach deutschem Vorbild: zwei Ligen mit 18 Vereinen, darunter die 3. Liga mit vier Staffeln zu 16. Auf- und Abstieg, Aufstiegsrunde. Ohne Oberfläche.
import * as Z from './season.js';
import * as O from './geo.js';
import { makeRng } from './rng.js';

export const SIZE = { 1: 18, 2: 18, 3: 16 }, UP = { 1: 0, 2: 2, 3: 2 }, DOWN = { 1: 2, 2: 2, 3: 3 };
export const STAFFEL = ['Nord-Ost', 'Nord-West', 'Süd-West', 'Süd'], ST = [0, 1, 2, 3];
export const STAY = 40000; // kostet der Verbleib als Nachrücker nach einem Abstiegsplatz in der 3. Liga
let BASE = []; export const setBase = b => { BASE = b; };
const rng = (S, salt) => makeRng((S.seed + S.year * 2741 + S.day * 7001 + salt * 83) >>> 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const real = o => o.teams.length >= 16; // Spielstände von früher haben zehn Vereine je Liga, bis die Saison zu Ende ist
export const reg = o => 2 * (o.teams.length - 1); // reguläre Spieltage
export const pace = S => 18 / reg(S); // die Werte je Woche stammen aus einer Saison mit 18 Spieltagen
export const inPo = (S, d = S.day) => d >= reg(S) && d < S.fixtures.length;
export function dayName(S, d) { const k = d - reg(S); return k < 0 ? `${d + 1}. Spieltag` : `Aufstieg, ${k < 2 ? 'Runde 1' : 'Runde 2'}, ${k % 2 ? 'Rückspiel' : 'Hinspiel'}`; }

// Alle Ligen und Staffeln der Reihe nach. S selbst ist die eigene, S.others sind die übrigen; key benutzt die Oberfläche
export const keyOf = o => `${o.level || 1}${o.st ?? ''}`;
export const groups = S => [S, ...(S.others || [])].sort((a, b) => keyOf(a) - keyOf(b));
export const group = (S, key) => groups(S).find(o => keyOf(o) === `${key}`) || S;
export const tabName = (S, o) => (o.st === undefined ? Z.leagueName(S, o.level || 1) : STAFFEL[o.st]);
export const tabs = (S, G = groups(S)) => G.map(o => [keyOf(o), tabName(S, o)]);
// Verteilt { t, level, st } auf Ligen und Staffeln; die mit dem eigenen Verein kommt nach vorn
export function split(all, me) {
  const G = [1, 2].map(level => ({ level })).concat(all.some(x => x.st !== undefined) ? ST.map(st => ({ level: 3, st })) : [{ level: 3 }]).map(o => ({ ...o, teams: all.filter(x => x.level === o.level && (o.st === undefined || x.st === o.st)).map(x => x.t) })).filter(o => o.teams.length);
  const own = G.find(o => o.teams.some(t => t.id === me)); return [own, ...G.filter(o => o !== own)];
}
const home = id => BASE.find(t => t.id === id)?.st;
const place = (t, st) => (t.geo ||= BASE.find(x => x.id === t.id)?.geo || O.MITTE[st ?? 1]);
export const STICK = 9000; // so viel Weg (km im Quadrat) muss ein Wechsel sparen, sonst bleibt ein Verein in seiner Staffel
export function deal(X, sts = ST) { // möglichst kurze Wege für alle zusammen, höchstens 16 Vereine je Staffel
  const at = O.assign(X.map(x => { const c = O.cost(place(x.t, x.st)); return sts.map(st => c[st] - (x.st === st ? STICK : 0)); }), sts.length, SIZE[3]), out = [];
  X.forEach((x, i) => { const st = sts[at[i]]; if (x.st !== undefined && x.st !== st) out.push({ id: x.t.id, from: x.st, to: st }); x.st = st; }); return out;
}

// ---------- Vereine von außen ----------
const known = S => [S, ...(S.others || []), { teams: S.po?.teams || [] }]; // po.teams: Gäste aus Spielständen, als es nur eine Staffel gab
const here = S => new Set(known(S).flatMap(o => o.teams.map(t => t.id)));
function enter(S, t, level, r, want) { // frisch aus den Vereinsdaten, mit Stärke want, ohne doppelte Spieler
  const x = JSON.parse(JSON.stringify(t)), ids = new Set(known(S).flatMap(o => o.teams.flatMap(q => q.players.map(p => p.id))).concat((S.tm?.free || []).map(p => p.id))), used = new Set(x.players.map(p => p.last)); x.level = level;
  x.players = x.players.map((p, i) => { const q = ids.has(p.id) ? { ...Z.makePlayer(r, `${t.id}-z${S.year}-${i}`, p.pos, Z.main(p), r.int(20, 29), used), nr: p.nr } : p; Z.potential(q, r); return Z.slim(q); }); if (want) Z.shift(x, want - Z.strength(x)); return x;
}
export function fillUp(S, level, have, r, { n = SIZE[level], st, mix = false } = {}) { // ergänzt auf n Vereine, zuerst mit solchen, die dort hingehören; mix: wer nachrückt, ist offen
  const inn = new Set([...here(S), ...have.map(t => t.id)]), out = [], far = t => Math.abs(t.level - level), L = BASE.filter(t => !inn.has(t.id)).sort((a, b) => far(a) - far(b) || (b.st === st) - (a.st === st) || Z.strength(b) - Z.strength(a));
  const low = mix ? L.filter(t => t.level > 2) : L.filter(t => t.level === level), pool = [...(mix ? shuffle(low, r) : low), ...shuffle(L.filter(t => !low.includes(t)), r)];
  while (have.length + out.length < n && pool.length) { const t = pool.shift(); out.push(enter(S, t, level, r, t.level === level && S.year === 1 ? 0 : Z.LEVELS[level].ref - r.range(0, 4))); } return out;
}
const shuffle = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ---------- Laufende Spielstände auf die neue Größe bringen ----------
const region = o => { const n = ST.map(st => o.teams.filter(t => home(t.id) === st).length); return n.indexOf(Math.max(...n)); }; // aus welcher Gegend die meisten Vereine kommen
export function expand(S) { // auf 18 und 16 Vereine nur ganz am Anfang einer Saison, sonst beim nächsten Saisonwechsel
  if (!S.over && !real(S) && S.day <= 1 && S.results.length === S.day && BASE.length) { const r = rng(S, 1);
    for (const o of [S, ...(S.others || [])]) {
      const add = fillUp(S, o.level || 1, o.teams, r, { st: o.level === 3 ? region(o) : undefined }); if (o === S) for (const t of add) for (const p of t.players) Object.assign(p, Z.seasonal(p)); o.teams.push(...add); const day = o.results[0], n = add.map(t => t.id), pairs = day?.map(x => [x.h, x.a]);
      if (!day) { o.fixtures = Z.schedule(o.teams.map(t => t.id), r); continue; } for (let i = 0; i < n.length; i += 2) pairs.push([n[i], n[i + 1]]); o.fixtures = Z.schedule(o.teams.map(t => t.id), r, pairs);
      for (const [h, a] of pairs.slice(day.length)) day.push(o === S ? Z.simulated(S, h, a, r) : Z.guessed(o.teams.find(t => t.id === h), o.teams.find(t => t.id === a), r));
    }
    Z.goalOf(S); S.rev++;
  }
  more(S); for (const o of known(S)) for (const t of o.teams) place(t, o.st); return S;
}
function more(S) { // die drei fehlenden Staffeln: sie steigen mitten in die Saison ein, ihre bisherigen Spieltage werden nachgeholt
  const g = groups(S).find(o => o.level === 3); if (!g || g.st !== undefined || !real(g) || !real(S) || S.over || S.po || !BASE.length) return S;
  const r = rng(S, 4); g.st = region(g); const sts = ST.filter(st => st !== g.st), X = fillUp(S, 3, [], r, { n: 3 * SIZE[3] }).map(t => ({ t })); deal(X, sts);
  for (const st of sts) { const o = { level: 3, st, teams: X.filter(x => x.st === st).map(x => x.t), results: [] }; o.fixtures = Z.schedule(o.teams.map(t => t.id), r); for (let d = 0; d < S.results.length; d++) Z.playOther(S, o, d, r); S.others.push(o); }
  S.rev++; return S;
}

// ---------- Aufstiegsrunde: Erste und Zweite der vier Staffeln, zwei Runden mit Hin- und Rückspiel ----------
const thirds = S => groups(S).filter(o => o.level === 3);
const club = (S, id) => Z.team(S, id);
export const guests = S => (S.po?.teams || (S.po?.guests || []).map(id => club(S, id))); // Vereine anderer Staffeln, auf die der Nutzer treffen kann
function begin(S) { // jeder Staffelsieger beginnt gegen einen Zweiten aus einer anderen Staffel
  const r = rng(S, 2), T = thirds(S).map(o => Z.table(o).slice(0, 2).map(x => x.id)), k = r.int(1, 3); S.po = { round: 0, log: [], up: [], pairs: T.map((t, i) => [t[0], T[(i + k) % 4][1]]) };
  if (S.level === 3) { S.po.guests = T.flat().filter(id => !S.teams.some(t => t.id === id)); for (const t of guests(S)) for (const p of t.players) Object.assign(p, Z.seasonal(p)); }
}
const legs = S => { S.fixtures.push(S.po.pairs.map(([a, b]) => [b, a]), S.po.pairs.map(([a, b]) => [a, b])); }; // der Bessere hat das Rückspiel zu Hause
function close(S, A, B, r) { // Hin- und Rückspiel zusammenzählen, bei Gleichstand entscheidet ein Siebenmeterwerfen
  const P = S.po, win = P.pairs.map(([a, b]) => { const x = A.find(m => m.a === a), y = B.find(m => m.h === a), sa = x.as + y.hs, sb = x.hs + y.as, w = sa === sb ? r.pick([a, b]) : sa > sb ? a : b; P.log.push({ round: P.round, a, b, sa, sb, seven: sa === sb, w }); return w; });
  if (P.round === 0) { P.round = 1; P.pairs = [[win[0], win[2]], [win[1], win[3]]]; } else { P.up = win; P.done = true; }
}
const sim = (S, r) => { while (!S.po.done) { const m = flip => S.po.pairs.map(([a, b]) => (flip ? Z.guessed(club(S, b), club(S, a), r) : Z.guessed(club(S, a), club(S, b), r))); close(S, m(1), m(0), r); } };
export function advance(S) { // nach jedem Spieltag: true, wenn die Saison zu Ende ist
  if (S.day < reg(S) || S.day < S.fixtures.length) return false; const r = rng(S, 3); if (!S.po) for (const o of S.others || []) for (let d = o.results.length; d < o.fixtures.length; d++) Z.playOther(S, o, d, r);
  if (thirds(S).length < 4 && !S.po) return true; if (S.level !== 3) { begin(S); sim(S, r); return true; }
  if (!S.po) { begin(S); if (S.po.pairs.some(p => p.includes(S.me))) { legs(S); S.po.note = { t: 'Aufstiegsrunde erreicht!', x: `Mit Hin- und Rückspiel geht es gegen ${club(S, opp(S)).name}. Wer zwei Runden übersteht, steigt in die ${Z.leagueName(S, 2)} auf.` }; return false; } sim(S, r); return true; }
  close(S, S.results.at(-2), S.results.at(-1), r); const l = S.po.log.find(x => x.round === S.po.round - (S.po.done ? 0 : 1) && [x.a, x.b].includes(S.me));
  if (!S.po.done && l?.w === S.me) { legs(S); S.po.note = { t: 'Noch eine Runde bis zum Aufstieg', x: `${score(S, l)} Jetzt wartet ${club(S, opp(S)).name}.` }; return false; } sim(S, r); return true;
}
const opp = S => S.po.pairs.find(p => p.includes(S.me)).find(id => id !== S.me);
export const score = (S, l) => { const me = l.a === S.me; return `Zusammen stand es ${me ? l.sa : l.sb}:${me ? l.sb : l.sa}${l.seven ? ', das Siebenmeterwerfen entschied' : ''}.`; };

// ---------- Auf- und Abstieg ----------
export function moves(S) { // to 4 bedeutet: verlässt das Ligasystem
  const G = groups(S), out = [], go = (ids, from, to) => ids.forEach(id => out.push({ id, from, to })), up = S.po?.up;
  for (const o of G) {
    const t = Z.table(o).map(x => x.id), l = o.level || 1; if (G.length < 2) break;
    if (l > 1) go(l === 3 && real(o) ? t.filter(id => up?.includes(id)) : t.slice(0, UP[l]), l, l - 1);
    if (l < 3) go(t.slice(-DOWN[l]), l, l + 1); else if (real(o)) go(t.slice(-DOWN[3]).filter(id => id !== S.me), 3, 4);
  }
  return out;
}
