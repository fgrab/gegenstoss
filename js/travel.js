// Auswärtsfahrten und Derbys. Entfernungen sind Luftlinie wie auf der Karte, die Fahrzeit rechnet die Straße mit ein.
import { km } from './geo.js';
import { lv } from './season.js';
const r100 = v => Math.round(v / 100) * 100, MAX = 100; // weiter als 100 km ist kein Derby
export const dist = (a, b) => (a?.geo && b?.geo ? km(a.geo, b.geo) : 0);
// Derby: Beide Vereine zählen einander zu ihren zwei nächsten Nachbarn in der Liga
const near = (teams, t) => teams.filter(x => x !== t).map(x => [x, dist(x, t)]).sort((a, b) => a[1] - b[1]).slice(0, 2).filter(([, d]) => d <= MAX).map(([x]) => x);
export const rivals = (teams, t) => near(teams, t).filter(x => near(teams, x).includes(t));
export const isDerby = (teams, a, b) => { const A = teams.find(t => t.id === a), B = teams.find(t => t.id === b); return !!A && !!B && rivals(teams, A).includes(B); };
// Was eine Fahrt kostet und wie müde sie macht. Im Hotel bleibt weniger als ein Drittel der Müdigkeit übrig.
export function trip(S, t, op) {
  const d = dist(t, op), road = d * 1.3, tired = Math.min(20, Math.max(0, d - 80) * .05), m = lv(S).money, bus = r100((300 + 2 * road * 2.5) * m);
  return { km: Math.round(d), hours: road / 75, bus, hotel: bus + r100(1700 * m), tired: { bus: Math.round(tired), hotel: Math.round(tired * .25) }, far: tired >= 4 };
}
export const duration = h => { const n = Math.max(1, Math.round(h * 2)) / 2; return n < 1 ? 'eine halbe Stunde' : n === 1 ? 'eine Stunde' : n === 1.5 ? 'anderthalb Stunden' : `${Number.isInteger(n) ? n : `${Math.floor(n)}½`} Stunden`; };
export const tire = (players, n) => (n ? players.map(p => ({ ...p, fresh: Math.max(20, (p.fresh ?? 100) - n) })) : players);
// Computervereine schlafen ab 250 km im Hotel
export const guestTired = (S, home, away) => { const x = trip(S, away, home); return x.tired[x.km > 250 ? 'hotel' : 'bus']; };
// Die Fahrt des eigenen Vereins am kommenden Spieltag, null bei Heimspielen
export function ownTrip(S) {
  const f = S.fixtures[S.day]?.find(x => x[1] === S.me); if (!f) return null; const T = id => S.teams.find(t => t.id === id) || S.others?.flatMap(o => o.teams).find(t => t.id === id), x = trip(S, T(S.me), T(f[0])), how = x.far && S.wk?.pick?.reise === 'hotel' ? 'hotel' : 'bus';
  return { ...x, how, cost: x[how], loss: x.tired[how] };
}
export function arrive(S) { // am Morgen des Spieltags steckt die Fahrt in den Beinen
  const x = ownTrip(S); if (S.trip === `${S.year}/${S.day}`) return; S.trip = `${S.year}/${S.day}`; if (x?.loss) for (const p of S.teams.find(t => t.id === S.me).players) p.fresh = Math.max(20, p.fresh - x.loss);
}
export const arrived = S => S.trip === `${S.year}/${S.day}`;
// Laute Halle durch die Choreografie oder mitgereiste Fans
export const support = S => (S.wk?.day === S.day && S.wk.ev?.some(e => ['choreo', 'fanbus'].includes(e.k) && e.done === 'ja') ? 1 : 0);
