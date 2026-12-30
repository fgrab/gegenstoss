// Mitarbeiter ohne Oberfläche: fünf Posten, Bewerber, Gehälter und Wirkung in Sternen.
import * as Z from './season.js';
import { makeRng } from './rng.js';

// Stufe 1 bis 5 Sterne. pay = Gehalt je Spieltag in der 1. Liga, darunter etwas weniger
export const STAFF = { pay: [0, 260, 520, 950, 1650, 2600], stars: { 1: [2, 5], 2: [1, 4], 3: [1, 3] }, leave: 3, co: .06, special: .15, tor: .14, rest: 1.3, risk: .07, youth: .13, scout: .055 };
export const ROLES = {
  co: { name: 'Co-Trainer', f: 'Co-Trainerin', text: 'Alle Spieler entwickeln sich schneller.', does: n => `Entwicklung aller Spieler +${Math.round(n * STAFF.co * 100)} %` },
  tor: { name: 'Torwarttrainer', f: 'Torwarttrainerin', text: 'Deine Torhüter lernen schneller.', does: n => `Entwicklung der Torhüter +${Math.round(n * STAFF.tor * 100)} %` },
  athletik: { name: 'Athletiktrainer', f: 'Athletiktrainerin', text: 'Mehr Erholung und weniger Verletzungen.', does: n => `Erholung +${(n * STAFF.rest).toFixed(1).replace('.', ',')} je Woche, Verletzungen −${Math.round(n * STAFF.risk * 100)} %` },
  jugend: { name: 'Jugendtrainer', f: 'Jugendtrainerin', text: 'Die A-Jugend lernt schneller und du schätzt sie genauer ein.', does: n => `Entwicklung der A-Jugend +${Math.round(n * STAFF.youth * 100)} %, genauere Einschätzung` },
  scout: { name: 'Scout', f: 'Scoutin', text: 'Findet öfter bessere Talente und schätzt sie genauer ein.', does: n => `${['', 'Etwas', 'Deutlich', 'Viel', 'Sehr viel', 'Überragend viele'][n]}${n === 5 ? '' : ' mehr'} und bessere Talente, genauere Einschätzung` },
};
export const FIELDS = { angriff: 'Angriff', abwehr: 'Abwehr', talente: 'Talente' }; // Fachgebiet des Co-Trainers
const NAMES = { f: 'Anke Birgit Heike Katja Martina Nadine Petra Sabine Silke Tanja Ulrike Yvonne'.split(' '), m: 'Bernd Dirk Frank Holger Ingo Jörg Karsten Olaf Rainer Stefan Thomas Uwe'.split(' ') };
const LAST = 'Albers Baumeister Dreyer Ehlers Feldkamp Gerdes Hagedorn Iversen Kessler Lindner Möhring Niemann Oltmanns Petersen Quast Reinders Sievers Tiemann Voss Wessels Behnke Harms Kruse Lohmann'.split(' ');
const rng = (S, salt) => makeRng((S.seed + S.year * 4001 + S.day * 6151 + salt * 97) >>> 0), r10 = v => Math.round(v / 10) * 10;
const factor = S => [1, .85, .7][(S.level || 1) - 1];

export const at = (S, k) => S.staff?.team[k] || null;
export const stars = (S, k) => at(S, k)?.stars || 0;
export const cost = S => Object.values(S.staff?.team || {}).reduce((n, p) => n + p.pay, 0);
export const title = (k, p) => ROLES[k][p?.f ? 'f' : 'name'];
export const severance = p => p.pay * STAFF.leave;

function person(S, k, r, n) {
  const f = r.chance(.45), p = { id: `m${S.staff.n++}`, name: r.pick(NAMES[f ? 'f' : 'm']), last: r.pick(LAST), f, age: r.int(29, 61), stars: n, pay: r10(STAFF.pay[n] * factor(S) * r.range(.82, 1.22)) };
  if (k === 'co') p.field = r.pick(Object.keys(FIELDS)); return p;
}
export function jobs(S, r = rng(S, 5)) { // neue Bewerber für jeden Posten, nie dreimal dieselbe Klasse
  const [lo, hi] = STAFF.stars[S.level || 1]; S.staff.jobs = {};
  for (const k of Object.keys(ROLES)) { const mid = r.int(lo, hi), set = [lo, mid, r.chance(.45) ? hi : Math.max(lo, hi - 1)]; S.staff.jobs[k] = set.map(n => person(S, k, r, n)).sort((a, b) => b.stars - a.stars || a.pay - b.pay); }
}
export function init(S) {
  if (S.staff) return S; S.staff = { n: 1, team: {}, jobs: {}, asked: 0 }; const r = rng(S, 6), p = person(S, 'co', r, 1); p.pay = 100; S.staff.team.co = p; jobs(S, r); return S;
}
// Neue Bewerber zu Saisonbeginn und dann alle sechs Spieltage
export const tick = S => { init(S); if (S.day && S.day % 6 === 0) { jobs(S); return true; } return false; };
export function hire(S, k, id) {
  const p = S.staff.jobs[k]?.find(x => x.id === id), old = at(S, k), c = old ? severance(old) : 0; if (!p || S.money < c) return null;
  pay(S, c); S.staff.team[k] = p; S.staff.jobs[k] = S.staff.jobs[k].filter(x => x !== p); S.rev++; return p;
}
export function dismiss(S, k) { const p = at(S, k); if (!p || k === 'co' || S.money < severance(p)) return null; pay(S, severance(p)); delete S.staff.team[k]; S.rev++; return p; }
function pay(S, c) { if (c) { S.money -= c; S.ledger.push({ day: S.day, label: 'Abfindungen', sum: -c }); } }
// Ein anderer Verein wirbt um jemanden mit mindestens zwei Sternen, höchstens einmal je Saison
export function wanted(S, r) { if (S.staff.asked === S.year) return null; const l = Object.keys(S.staff.team).filter(k => k !== 'co' && stars(S, k) >= 2); if (!l.length) return null; const k = r.pick(l); S.staff.asked = S.year; return { role: k, sid: at(S, k).id, more: r10(at(S, k).pay * r.range(.15, .3)) }; }
export function answer(S, e, v) { const p = at(S, e.role); if (p?.id !== e.sid) return; if (v === 'ja') p.pay += e.more; else delete S.staff.team[e.role]; }

// ---------- Wirkung im Training ----------
export function teach(S, p, focus) { // Faktor auf die Entwicklung eines eigenen Spielers
  const co = at(S, 'co'), fits = co?.field === 'talente' ? p.age <= 21 : co?.field === focus; return 1 + stars(S, 'co') * STAFF.co + (fits && co.stars > 1 ? STAFF.special : 0) + (p.pos === 'TW' ? stars(S, 'tor') * STAFF.tor : 0);
}
export const rest = S => stars(S, 'athletik') * STAFF.rest;
export const risk = S => 1 - stars(S, 'athletik') * STAFF.risk;
