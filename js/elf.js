// Was der Co-Trainer zur Aufstellung sagt: Vorschläge für Startsieben und Bank, und was sich seit dem letzten Spiel geändert hat. Ohne Oberfläche.
// S.platz: Slot -> { id, ban }, für wen dort gerade ein Vertreter spielt. S.fehlten: id -> 'inj' oder 'ban', wer beim letzten Anwurf fehlte
import { men, squad, SEATS } from './season.js';
import { Match, SLOTS, TIRED } from './engine.js';
const PLATT = 55, WO = { TW: 'im Tor', LA: 'auf Linksaußen', RL: 'im linken Rückraum', RM: 'auf Rückraum Mitte', RR: 'im rechten Rückraum', RA: 'auf Rechtsaußen', KR: 'am Kreis' };
const weg = p => !!(p.inj || p.ban), und = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`), by = (S, id) => men(S).find(p => p.id === id);
const wert = (p, s, f) => p.att * 2 + p.def + p.gk + Match.prototype.fit(p, s) * 6 - Math.max(0, TIRED - f);
// Die Besten aus dem Kader, wer müde ist, zählt weniger. Wechselpaare bleiben stehen
export function elf(S, line, fresh) {
  const Q = squad(S), ok = id => Q.some(p => p.id === id), paar = Object.entries(S.duo || {}).filter(([s, id]) => ok(line[s]) && ok(id)), L = {}, used = new Set(paar.flatMap(([s, id]) => [line[s], id])), v = (p, s) => wert(p, s, fresh(p)) + (line[s] === p.id ? 4 : 0);
  for (const [s] of paar) L[s] = line[s];
  for (const s of SLOTS) if (!L[s]) { const p = Q.filter(x => !used.has(x.id) && (x.pos === 'TW') === (s === 'TW')).sort((a, b) => v(b, s) - v(a, s))[0]; L[s] = p?.id || line[s]; used.add(L[s]); }
  const on = new Set(Object.values(L)), T = []; let rest = 0;
  for (const s of SLOTS) {
    if (L[s] === line[s]) continue; const o = by(S, line[s]), n = by(S, L[s]); if (T.length > 1) { rest++; continue; }
    T.push(!o || on.has(o.id) ? `${n.last} beginnt ${WO[s]}.` : wert(o, s, 100) > wert(n, s, 100) ? `${o.last} braucht eine Pause, dafür beginnt ${n.last}.` : `${n.last} ist ${WO[s]} gerade stärker als ${o.last}.`);
  }
  return { line: L, text: T.length ? `${T.join(' ')}${rest ? ` Dazu ${rest === 1 ? 'kommt noch eine Änderung' : `kommen noch ${rest} Änderungen`}.` : ''}` : 'Ich würde genauso anfangen.', neu: !!T.length };
}
// Wie die Bank zum Vorschlag des Co-Trainers steht, siehe vorsch in karte.js
export function bankStand(S) {
  if (men(S).filter(p => !weg(p)).length <= SEATS) return 'alle'; if (!S.kader) return 'co'; const co = squad({ ...S, kader: null }); return squad(S).every(p => co.includes(p)) ? 'co' : '';
}
export function bank(S) {
  const a = squad(S); S.kader = null; S.rev++; const b = squad(S), rein = b.filter(p => !a.includes(p)).map(p => p.last), raus = a.filter(p => !b.includes(p)).map(p => p.last);
  return rein.length ? `${und(rein)} ${rein.length > 1 ? 'kommen' : 'kommt'} auf die Bank, ${und(raus)} ${raus.length > 1 ? 'müssen' : 'muss'} auf die Tribüne.` : 'Die Bank passt so.';
}
// Übernimmt eine Startsieben und merkt sich, für wen ein Vertreter einspringt
export function setze(S, l) {
  const alt = S.line || {}, V = (S.platz ||= {}); for (const s of SLOTS) { const x = alt[s] && l[s] !== alt[s] && by(S, alt[s]); if (x && weg(x)) V[s] ??= { id: x.id, ban: !x.inj }; }
  for (const s in V) if (Object.values(l).includes(V[s].id)) delete V[s]; S.line = l;
}
// Beim Anwurf: merken, wer fehlt. Wer wieder fit ist und trotzdem draußen bleibt, hat keinen Anspruch mehr
export function anwurf(S) {
  S.fehlten = Object.fromEntries(men(S).filter(weg).map(p => [p.id, p.inj ? 'inj' : 'ban'])); for (const s in S.platz || {}) { const p = by(S, S.platz[s].id); if (!p || !weg(p)) delete S.platz[s]; }
}
const bereit = (S, line) => Object.entries(S.platz || {}).map(([s, v]) => ({ s, p: by(S, v.id), ban: v.ban })).filter(x => x.p && !weg(x.p) && !Object.values(line || {}).includes(x.p.id));
// Ein Genesener bekommt seinen Platz wieder
export function zurueck(S, line, s) { const x = bereit(S, line).find(x => x.s === s); if (!x) return; for (const k in S.duo) if (S.duo[k] === x.p.id) delete S.duo[k]; setze(S, { ...line, [s]: x.p.id }); S.rev++; }
// Ohne Blick auf die Aufstellung entscheidet der Co-Trainer
export const alleZurueck = (S, line) => bereit(S, line).forEach(x => zurueck(S, S.line || line, x.s));
// Was sich seit dem letzten Spiel geändert hat. back: wer in die Startsieben zurückkönnte
export function lage(S, line, fresh) {
  const M = men(S), F = S.fehlten || Object.fromEntries(M.filter(weg).map(p => [p.id, 'inj'])), Q = squad(S), R = bereit(S, line), on = id => Object.values(line).includes(id), T = [];
  const da = M.filter(p => F[p.id] && !weg(p)), fit = (l, t) => { if (l.length) T.push(`${und(l.map(p => p.last))} ${l.length > 1 ? 'sind' : 'ist'} ${t}.`); }, wo = l => (l.length > 1 ? '' : on(l[0].id) ? ' und beginnt' : Q.includes(l[0]) ? ' und sitzt auf der Bank' : ', sitzt aber auf der Tribüne');
  for (const [k, t] of [['inj', 'wieder fit'], ['ban', 'nach der Sperre wieder dabei']]) { const l = da.filter(p => F[p.id] === k); fit(l, l.length ? t + wo(l) : t); }
  for (const p of M.filter(p => weg(p) && !F[p.id]).slice(0, 2)) { const s = SLOTS.find(s => S.platz?.[s]?.id === p.id || S.line?.[s] === p.id), n = s && by(S, line[s]); T.push(`${p.last} ${p.inj ? 'fehlt verletzt' : 'ist gesperrt'}${n && n !== p ? `, für ihn beginnt ${n.last}` : ''}.`); }
  const m = SLOTS.map(s => by(S, line[s])).filter(p => p && p.pos !== 'TW' && fresh(p) < PLATT); if (m.length) T.push(m.length > 3 ? `${m.length} aus der Startsieben sind ziemlich platt.` : `${und(m.map(p => p.last))} ${m.length > 1 ? 'sind' : 'ist'} ziemlich platt.`);
  const b = R[0]; return { text: T.slice(0, b ? 2 : 3).join(' '), back: b ? { s: b.s, name: b.p.last } : null };
}
