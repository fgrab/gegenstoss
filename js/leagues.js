// Ligasystem nach deutschem Vorbild: 18, 18 und 16 Vereine, Auf- und Abstieg, Aufstiegsrunde der 3. Liga. Ohne Oberfläche.
import * as Z from './season.js';
import { makeRng } from './rng.js';

export const SIZE = { 1: 18, 2: 18, 3: 16 }, UP = { 1: 0, 2: 2, 3: 2 }, DOWN = { 1: 2, 2: 2, 3: 3 };
export const STAY = 40000; // kostet der Verbleib als Nachrücker nach einem Abstiegsplatz in der 3. Liga
let BASE = []; export const setBase = b => { BASE = b; };
const rng = (S, salt) => makeRng((S.seed + S.year * 2741 + S.day * 7001 + salt * 83) >>> 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const real = o => o.teams.length >= 16; // Spielstände von früher haben zehn Vereine je Liga, bis die Saison zu Ende ist
export const reg = o => 2 * (o.teams.length - 1); // reguläre Spieltage
export const pace = S => 18 / reg(S); // die Werte je Woche stammen aus einer Saison mit 18 Spieltagen
export const inPo = (S, d = S.day) => d >= reg(S) && d < S.fixtures.length;
export function dayName(S, d) { const k = d - reg(S); return k < 0 ? `${d + 1}. Spieltag` : `Aufstieg, ${k < 2 ? 'Runde 1' : 'Runde 2'}, ${k % 2 ? 'Rückspiel' : 'Hinspiel'}`; }

// ---------- Vereine von außen ----------
const here = S => new Set([S, ...(S.others || [])].flatMap(o => o.teams.map(t => t.id)).concat((S.po?.teams || []).map(t => t.id)));
function enter(S, t, level, r, want) { // frisch aus den Vereinsdaten, mit Stärke want, ohne doppelte Spieler
  const x = JSON.parse(JSON.stringify(t)), ids = new Set([S, ...(S.others || []), { teams: S.po?.teams || [] }].flatMap(o => o.teams.flatMap(q => q.players.map(p => p.id))).concat((S.tm?.free || []).map(p => p.id))), used = new Set(x.players.map(p => p.last)); x.level = level;
  x.players = x.players.map((p, i) => { const q = ids.has(p.id) ? { ...Z.makePlayer(r, `${t.id}-z${S.year}-${i}`, p.pos, Z.main(p), r.int(20, 29), used), nr: p.nr } : p; Z.potential(q, r); return Z.slim(q); }); if (want) Z.shift(x, want - Z.strength(x)); return x;
}
export function fillUp(S, level, have, r) { // ergänzt eine Liga auf ihre Größe, zuerst mit Vereinen, die dort hingehören
  const inn = new Set([...here(S), ...have.map(t => t.id)]), out = [], L = BASE.filter(t => !inn.has(t.id)).sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level) || Z.strength(b) - Z.strength(a)), first = L.filter(t => t.level === level);
  const pool = [...first, ...shuffle(L.filter(t => t.level !== level), r)]; while (have.length + out.length < SIZE[level] && pool.length) { const t = pool.shift(); out.push(enter(S, t, level, r, t.level === level && S.year === 1 ? 0 : Z.LEVELS[level].ref - r.range(0, 4))); } return out;
}
const shuffle = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ---------- Laufende Spielstände auf die neue Größe bringen ----------
export function expand(S) { // nur ganz am Anfang einer Saison, sonst beim nächsten Saisonwechsel
  if (real(S) || S.over || S.day > 1 || S.results.length !== S.day || !BASE.length) return S; const r = rng(S, 1);
  for (const o of [S, ...(S.others || [])]) {
    const add = fillUp(S, o.level || 1, o.teams, r); if (o === S) for (const t of add) for (const p of t.players) Object.assign(p, Z.seasonal(p)); o.teams.push(...add); const day = o.results[0], n = add.map(t => t.id), pairs = day?.map(x => [x.h, x.a]);
    if (!day) { o.fixtures = Z.schedule(o.teams.map(t => t.id), r); continue; } for (let i = 0; i < n.length; i += 2) pairs.push([n[i], n[i + 1]]); o.fixtures = Z.schedule(o.teams.map(t => t.id), r, pairs);
    for (const [h, a] of pairs.slice(day.length)) day.push(o === S ? Z.simulated(S, h, a, r) : Z.guessed(o.teams.find(t => t.id === h), o.teams.find(t => t.id === a), r));
  }
  Z.goalOf(S); S.rev++; return S;
}

// ---------- Aufstiegsrunde: Erste und Zweite der vier Staffeln, zwei Runden mit Hin- und Rückspiel ----------
const third = S => (S.level === 3 ? S : S.others?.find(o => o.level === 3));
const club = (S, id) => Z.team(S, id);
function begin(S) {
  const o = third(S), r = rng(S, 2), own = Z.table(o).slice(0, 2).map(x => x.id), inn = here(S), L = shuffle(BASE.filter(t => !inn.has(t.id)), r).sort((a, b) => (b.level === 4) - (a.level === 4)).slice(0, 6); S.po = { teams: [], round: 0, log: [], up: [] };
  for (const t of L) { const x = enter(S, t, 3, r, r.range(59, 64)); for (const p of x.players) Object.assign(p, Z.seasonal(p)); S.po.teams.push(x); } const q = S.po.teams.map(t => t.id); S.po.pairs = [[own[0], q[0]], [own[1], q[1]], [q[2], q[3]], [q[4], q[5]]];
}
const legs = S => { S.fixtures.push(S.po.pairs.map(([a, b]) => [b, a]), S.po.pairs.map(([a, b]) => [a, b])); }; // der Bessere hat das Rückspiel zu Hause
function close(S, A, B, r) { // Hin- und Rückspiel zusammenzählen, bei Gleichstand entscheidet ein Siebenmeterwerfen
  const P = S.po, win = P.pairs.map(([a, b]) => { const x = A.find(m => m.a === a), y = B.find(m => m.h === a), sa = x.as + y.hs, sb = x.hs + y.as, w = sa === sb ? r.pick([a, b]) : sa > sb ? a : b; P.log.push({ round: P.round, a, b, sa, sb, seven: sa === sb, w }); return w; });
  if (P.round === 0) { P.round = 1; P.pairs = [[win[0], win[2]], [win[1], win[3]]]; } else { P.up = win; P.done = true; }
}
const sim = (S, r) => { while (!S.po.done) { const m = flip => S.po.pairs.map(([a, b]) => (flip ? Z.guessed(club(S, b), club(S, a), r) : Z.guessed(club(S, a), club(S, b), r))); close(S, m(1), m(0), r); } };
export function advance(S) { // nach jedem Spieltag: true, wenn die Saison zu Ende ist
  if (S.day < reg(S) || S.day < S.fixtures.length) return false; const r = rng(S, 3), o = third(S); if (!o || !real(o)) return true;
  if (S.level !== 3) { for (let d = o.results.length; d < o.fixtures.length; d++) Z.playOther(S, o, d, r); begin(S); sim(S, r); return true; }
  if (!S.po) { begin(S); if (S.po.pairs.some(p => p.includes(S.me))) { legs(S); S.po.note = { t: 'Aufstiegsrunde erreicht!', x: `Mit Hin- und Rückspiel geht es gegen ${club(S, opp(S)).name}. Wer zwei Runden übersteht, steigt in die ${Z.leagueName(S, 2)} auf.` }; return false; } sim(S, r); return true; }
  close(S, S.results.at(-2), S.results.at(-1), r); const l = S.po.log.find(x => x.round === S.po.round - (S.po.done ? 0 : 1) && [x.a, x.b].includes(S.me));
  if (!S.po.done && l?.w === S.me) { legs(S); S.po.note = { t: 'Noch eine Runde bis zum Aufstieg', x: `${score(S, l)} Jetzt wartet ${club(S, opp(S)).name}.` }; return false; } sim(S, r); return true;
}
const opp = S => S.po.pairs.find(p => p.includes(S.me)).find(id => id !== S.me);
export const score = (S, l) => { const me = l.a === S.me; return `Zusammen stand es ${me ? l.sa : l.sb}:${me ? l.sb : l.sa}${l.seven ? ', das Siebenmeterwerfen entschied' : ''}.`; };

// ---------- Auf- und Abstieg ----------
export function moves(S) { // to 4 bedeutet: verlässt das Ligasystem
  const L = [{ level: S.level || 1, teams: S.teams, results: S.results }, ...(S.others || [])].sort((a, b) => a.level - b.level), out = [], go = (id, from, to) => out.push({ id, from, to });
  L.forEach((o, i) => {
    const t = Z.table(o).map(x => x.id), l = o.level; if (L[i - 1]) for (const id of l === 3 && real(o) ? S.po?.up || [] : t.slice(0, UP[l])) go(id, l, l - 1);
    if (L[i + 1]) for (const id of t.slice(-DOWN[l])) go(id, l, l + 1); else if (l === 3 && real(o)) for (const id of t.slice(-DOWN[3])) if (id !== S.me) go(id, 3, 4);
  });
  return out;
}
