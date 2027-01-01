// A-Jugend ohne Oberfläche: Talente von 15 bis 18, wöchentliche Entwicklung, Spiele, Sichtung, Aufrücken.
import * as Z from './season.js';
import * as T from './transfer.js';
import { stars, STAFF } from './staff.js';
import { SLOTS } from './engine.js';
import { pace } from './leagues.js';
import { makeRng } from './rng.js';

// size = Kader nach der Sichtung im Sommer, gain = Schritt je Woche, below = so weit unter dem Liganiveau fängt ein 15-Jähriger an
export const YOUTH = { max: 14, size: 11, focus: 2, gain: .29, boost: 1.45, center: .15, below: [0, 0, 0, 17, 14.5, 12, 9.5], pot: -1.5, chance: .07, wait: 3 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rng = (S, salt) => makeRng((S.seed + S.year * 3571 + S.day * 8731 + salt * 89) >>> 0), hash = s => [...s].reduce((n, c) => (n * 33 + c.charCodeAt(0)) % 99991, 5);
const center = S => Z.upLevel(S, 'jugend');
export const get = (S, id) => S.youth.list.find(p => p.id === id);

function talent(S, r, pos, age, plus = 0) {
  const Y = S.youth, used = new Set([...Y.list, ...Y.cand, ...Z.mine(S).players].map(p => p.last)), ref = Z.lv(S).ref, p = Z.makePlayer(r, `y${S.year}-${S.seed % 9973}-${Y.n++}`, pos, ref - YOUTH.below[age - 12] + clamp(r.norm(), -1.6, 1.6) * 2.4 + plus * .3, age, used);
  p.pot = clamp(ref + YOUTH.pot + center(S) * 1.1 + plus + clamp(r.norm(), -1.8, 2.4) * 5, Z.main(p) + 4, 95); return Object.assign(p, { known: 0, start: Z.main(p), g: 0, goals: 0 });
}
// Sichtungstag: n Talente auf verschiedenen Positionen
export function trial(S, r, n, plus) { const l = []; while (l.length < n) { const pos = r.pick(SLOTS); if (!l.some(p => p.pos === pos)) l.push(talent(S, r, pos, r.int(15, 17), plus)); } return l; }
export function init(S) {
  if (S.youth) return S; const r = rng(S, 1); S.youth = { n: 1, list: [], cand: [], boost: [], rec: [0, 0, 0], last: null };
  for (const pos of ['TW', ...SLOTS, r.pick(SLOTS), r.pick(SLOTS), r.pick(SLOTS)]) S.youth.list.push(talent(S, r, pos, r.int(15, 18))); for (const p of S.youth.list) p.known = r.int(2, 14); return S;
}

// ---------- Einschätzung ----------
// Niemand kennt die Grenze eines Talents genau. Die Spanne wird mit Scout, Jugendtrainer und der Zeit im Verein enger
export function guess(S, p) {
  const w = clamp(7.5 - stars(S, 'scout') * .75 - stars(S, 'jugend') * .55 - p.known / 9, 1.5, 7.5), mid = p.pot + ((hash(p.id) % 201) / 100 - 1) * w * .85, now = Math.round(Z.main(p)), a = Math.max(now, Math.round(mid - w)); return [a, Math.max(a + 1, Math.round(mid + w))];
}
export const share = (S, p) => { const l = Z.mine(S).players.filter(x => x.pos === p.pos).sort((a, b) => Z.main(b) - Z.main(a)); return l.findIndex(x => Z.main(x) < Z.main(p)) < 0 ? l.length + 1 : l.findIndex(x => Z.main(x) < Z.main(p)) + 1; };

// ---------- Jede Woche ----------
export function grow(p, f) {
  const g = YOUTH.gain * clamp((p.pot - Z.main(p)) / 12, 0, 1.15) * f; for (const k of p.pos === 'TW' ? ['gk', 'seven'] : ['att', 'def']) p[k] = clamp(p[k] + g, 38, 97); return g;
}
export function train(S) { const r = rng(S, 2), f = pace(S) * (1 + stars(S, 'jugend') * STAFF.youth) * (1 + center(S) * YOUTH.center); for (const p of S.youth.list) { grow(p, f * (S.youth.boost.includes(p.id) ? YOUTH.boost : 1) * r.range(.5, 1.5)); p.known++; } }
export function play(S, op) { // die A-Jugend spielt gegen den Nachwuchs des Gegners
  const Y = S.youth, r = rng(S, 3), f = Y.list.filter(p => p.pos !== 'TW').sort((a, b) => Z.main(b) - Z.main(a)).slice(0, 9); if (Y.list.length < 8 || f.length < 6) { Y.last = { t: 'Die A-Jugend musste absagen', x: 'Es gibt zu wenige Spieler für eine Mannschaft.' }; return; }
  const gk = Math.max(42, ...Y.list.filter(p => p.pos === 'TW').map(Z.main)), st = (f.reduce((n, p) => n + Z.main(p), 0) + 2 * gk) / (f.length + 2), d = (st - (Z.lv(S).ref - 11)) * .8 + r.norm() * 4.5, sum = 57 + r.norm() * 5, us = Math.max(14, Math.round((sum + d) / 2)), them = Math.max(14, Math.round((sum - d) / 2)), goals = f.map(() => 0);
  for (let i = 0; i < us; i++) goals[f.indexOf(r.weighted(f.map(p => [p, Math.pow(Math.max(5, p.att - 34), 1.4)])))]++; for (const p of Y.list) p.g++; f.forEach((p, i) => { p.goals += goals[i]; });
  const k = goals.indexOf(Math.max(...goals)), res = us > them ? 0 : us === them ? 1 : 2; Y.rec[res]++; Y.last = { t: `A-Jugend: ${us}:${them} gegen ${Z.team(S, op).short}`, x: `${['Gewonnen!', 'Unentschieden.', 'Verloren.'][res]} ${f[k].name} ${f[k].last} (${f[k].age}) war mit ${goals[k]} Toren der beste Werfer.` };
}
// Montags: Sichtung, liefert Meldungen für den Eingang
export function tick(S) {
  init(S); const Y = S.youth, r = rng(S, 4), n = stars(S, 'scout'); Y.cand = Y.cand.filter(p => --p.wait > 0); Y.fresh = null;
  if (S.day && Y.cand.length < 3 && r.chance((YOUTH.chance + n * STAFF.scout) * pace(S) * 1.3)) { const p = talent(S, r, r.pick(SLOTS), r.int(15, 17), 1 + n * 1.3); p.wait = YOUTH.wait; p.fee = Math.round((1500 + Math.max(0, p.pot - 55) * 180 * r.range(.6, 1.4)) / 500) * 500; Y.cand.push(p); Y.fresh = p.id; }
}
export function invite(S, id) { const Y = S.youth, p = Y.cand.find(x => x.id === id); if (!p || S.money < p.fee || Y.list.length >= YOUTH.max) return null; S.money -= p.fee; S.ledger.push({ day: S.day, label: 'Jugend', sum: -p.fee }); Y.cand = Y.cand.filter(x => x !== p); delete p.wait; delete p.fee; Y.list.push(p); S.rev++; return p; }
export function toggle(S, id) { const Y = S.youth; if (Y.boost.includes(id)) Y.boost = Y.boost.filter(x => x !== id); else if (Y.boost.length < YOUTH.focus) Y.boost.push(id); else return false; S.rev++; return true; }
export function drop(S, id) { const Y = S.youth, p = get(S, id); if (!p) return null; Y.list = Y.list.filter(x => x !== p); Y.boost = Y.boost.filter(x => x !== id); S.rev++; return p; }

// ---------- Aufrücken ----------
export const full = S => Z.mine(S).players.length >= T.DEAL.max;
export const pay = p => Math.max(100, Math.round(Z.base(p) * .9 / 10) * 10);
const strip = p => { for (const k of ['known', 'g', 'goals']) delete p[k]; return p; };
export function promote(S, id) { if (full(S)) return null; const p = drop(S, id); if (!p) return null; const c = pay(p); return T.join(S, strip(p), { till: S.year + (S.over ? 3 : 2), pay: c, role: 'talent' }); }
// Beim Saisonwechsel füllt der Beste aus der Jugend eine Lücke, sofern er alt und gut genug ist
export function fill(S, pos, least) { const p = S.youth?.list.filter(x => x.pos === pos && x.age >= 17 && Z.main(x) >= least).sort((a, b) => Z.main(b) - Z.main(a))[0]; if (!p) return null; drop(S, p.id); p.age++; return strip(p); }
export const leaving = S => S.youth.list.filter(p => p.age >= 18); // im Sommer zu alt für die A-Jugend
export function turn(S) { // nach dem Älterwerden der Mannschaft: Abschiede und neue Jahrgänge
  init(S); const Y = S.youth, r = rng(S, 7), out = [], old = leaving(S); for (const p of old) drop(S, p.id); if (old.length) out.push(`Zu alt für die A-Jugend und verabschiedet: ${old.map(p => p.last).join(', ')}.`);
  for (const p of Y.list) { p.age++; p.start = Z.main(p); p.g = p.goals = 0; } Y.rec = [0, 0, 0]; Y.last = null; Y.cand = []; const now = [], lack = pos => !Y.list.some(p => p.pos === pos);
  while (Y.list.length < YOUTH.size || SLOTS.some(lack)) { const p = talent(S, r, SLOTS.find(lack) || r.pick(SLOTS), r.chance(.7) ? 15 : 16, stars(S, 'scout') * .6); Y.list.push(p); now.push(p); if (Y.list.length >= YOUTH.max) break; }
  if (now.length) out.push(`Neu in der A-Jugend: ${now.map(p => `${p.last} (${p.pos}, ${p.age})`).join(', ')}.`); return out;
}
