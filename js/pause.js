// Vorbereitung im Sommer und Winterpause: ein Halt an jedem Montag, der Schwerpunkt der Woche und was er bewirkt. Ohne Oberfläche.
// S.brk ist der heutige Tag, S.pz der Stand der Pause: k Art, n Woche, focus Schwerpunkt, fit Fitness, load Belastung je Woche
import * as Z from './season.js';
import * as Y from './youth.js';
import * as E from './events.js';
import * as T from './transfer.js';
import * as R from './trikot.js';
import { makeRng } from './rng.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rng = (S, salt) => makeRng((S.seed + S.year * 3001 + S.brk * 104729 + salt * 31) >>> 0), P = (S, id) => Z.mine(S).players.find(p => p.id === id);
const und = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l[0]), wd = n => (new Date(n * 864e5).getUTCDay() + 6) % 7;
export const FOCUS = { kondition: ['Kondition', 'Läufe, Kraftraum und wenig Ball'], taktik: ['Taktik', 'Spielzüge und Abwehrarbeit'], frei: ['Frei', 'Nur leichte Einheiten, wer will, bleibt zu Hause'] };
export const PREP = { weeks: 5, start: 50, gain: { kondition: 6, taktik: 3.5, frei: 1.5 }, load: { kondition: 2, taktik: 1, frei: 0 }, full: 92 };
// Zwischen den Feiertagen haben alle frei
export const feiertag = n => { const d = new Date(n * 864e5), m = d.getUTCMonth(), t = d.getUTCDate(); return (m === 11 && t > 23) || (!m && t === 1); };
export const monday = S => !!S.brk && wd(S.brk) === 0, sommer = S => !!S.brk && S.day === 0;
export const focus = S => (feiertag(E.week(S.brk)) ? 'frei' : S.pz?.focus || 'kondition');
export const pick = (S, v) => { if (FOCUS[v] && S.pz) S.pz.focus = v; };

const RUF = {
  kondition: [['Die Läufe waren hart, aber alle haben durchgezogen.', 'Am Freitag lief die ganze Gruppe noch einmal freiwillig.'], ['Ein paar hatten schwere Beine, es ging langsamer als geplant.', 'Zwei Einheiten mussten wir kürzen.']],
  taktik: [['Die neuen Spielzüge sitzen schon ordentlich.', 'In der Abwehr verstehen sich alle immer besser.'], ['Im Kopf sind noch nicht alle dabei.', 'Die Abläufe brauchen noch Zeit.']],
  frei: [['Die Jungs haben den Kopf frei bekommen.', 'Alle sind gut gelaunt zurückgekommen.'], ['Erholt sind alle, gearbeitet haben wir wenig.', 'Ein paar langweilen sich schon.']],
};
// Beginn der Pause. back: wer gerade wieder gesund geworden ist
export function open(S, k, back = []) {
  const r = rng(S, 1); S.pz = { k, n: 0, focus: S.pz?.focus || 'kondition', load: [], back };
  if (k === 'sommer') { S.pz.fit = PREP.start; const l = Z.mine(S).players.filter(p => p.pos !== 'TW' && p.since !== S.year), p = l.length && r.pick(l); if (p) { S.pz.dick = p.id; p.stamina = clamp(p.stamina - 1.5, 30, 95); } }
}
// Die vergangene Woche auswerten
function settle(S) {
  const q = S.pz, r = rng(S, 2); if (!q) return; delete q.say; if (!q.n || q.done === q.n) return; q.done = q.n; if (q.holy) { delete q.holy; return; }
  const k = q.focus, f = r.range(.6, 1.4), l = Z.ready(Z.mine(S)), good = f > .88;
  if (k === 'kondition') { for (const p of l) if (p.stamina < 85) p.stamina = clamp(p.stamina + .1 * f, 30, 95); } else if (k === 'taktik') for (const p of l) Y.grow(p, .16 * f); else for (const p of l) p.mood = clamp((p.mood || 0) + .3 * f, -5, 5);
  if (q.k === 'sommer') q.fit = Math.min(100, q.fit + PREP.gain[k] * (.75 + f * .25)); q.load[q.n - 1] = (q.load[q.n - 1] || 0) + PREP.load[k];
  const ruf = r.pick(RUF[k][good ? 0 : 1].filter(t => t !== q.ruf)); q.ruf = ruf; let x = `„${ruf}“`; const p = q.dick && P(S, q.dick);
  if (p && k === 'kondition' && q.n > 1) { p.stamina = clamp(p.stamina + 1.5, 30, 95); delete q.dick; x += ` ${p.last} hat die Urlaubskilos wieder abgelaufen.`; }
  q.say = { t: `Co-Trainer zur vergangenen Woche: ${FOCUS[k][0]}`, x };
}
// Ein Montag in der Pause: Rückblick, Markt und der Plan für die neue Woche
export function week(S) {
  if (!S.pz) open(S, 'winter'); settle(S); const q = S.pz; q.n++; q.load[q.n - 1] = 0; if (feiertag(S.brk)) { q.holy = 1; S.tm.notes = []; return; }
  T.tick(S); R.tick(S);
}
// Trainingslager und Testspiele zählen für Fitness und Belastung
export function event(S, e) { const q = S.pz; if (!q || !S.brk || !e || e.off) return; if (['lager', 'test'].includes(e.id)) { q.load[q.n - 1] = (q.load[q.n - 1] || 0) + (e.id === 'lager' ? 3 : 1.5); if (q.k === 'sommer') q.fit = Math.min(100, q.fit + (e.id === 'test' ? 4 : e.aim === 'kraft' ? 11 : 6)); } }
// Vor dem ersten Spieltag: Wie fit ist die Mannschaft, und war es am Ende zu viel?
export function close(S) {
  settle(S); const q = S.pz; if (q?.k !== 'sommer') return; const fit = clamp(Math.round((PREP.full - q.fit) / 3.5), 0, 12), weary = Math.max(0, Math.round((q.load.slice(-2).reduce((a, b) => a + b, 0) - 5.5) * 3)), t = weary > 2 ? 'Müde Beine nach der Vorbereitung' : fit < 2 ? 'Die Mannschaft ist topfit' : fit < 6 ? 'Die Vorbereitung ist geschafft' : 'Es fehlt noch an Luft';
  q.end = { fit, weary, t, x: `„${weary > 2 ? `Die letzten beiden Wochen waren sehr voll. Beim Auftakt werden wir das spüren.${fit > 5 ? ' Und die Grundlagen fehlen uns auch noch.' : ''}` : fit < 2 ? 'So fit sind wir lange nicht mehr in eine Saison gegangen.' : fit < 6 ? 'Wir sind ordentlich in Form, für die letzten Minuten fehlt noch ein wenig.' : 'In den ersten Spielen könnte uns hinten raus die Kraft ausgehen.'}“` };
}
// In den ersten drei Spielen wirkt die Vorbereitung nach
export function legs(S) {
  const e = S.pz?.end; if (!e || S.pz.k !== 'sommer' || S.day > 2) return; const n = Math.round(e.fit * (3 - S.day) / 3) + (S.day ? 0 : e.weary); if (!n) return;
  for (const p of Z.men(S)) p.fresh = Math.max(20, p.fresh - n); if (n > 2) S.trainNote = `${S.trainNote || ''} ${!S.day && e.weary > 2 ? 'Die Beine sind von der Vorbereitung noch schwer.' : 'Man merkt, dass noch etwas Kondition fehlt.'}`.trim();
}
// Kleine Nachrichten zum Montag
export function news(S) {
  const q = S.pz, out = [], r = rng(S, 3), p = q.dick && P(S, q.dick); if (q.holy) return [{ t: 'Ein Gruß aus der Kabine', x: r.pick(['Der Zeugwart hat ein Foto geschickt: Auf der Bank sitzt ein Schneemann im Vereinstrikot. Bis nach Neujahr haben alle frei.', 'Die Mannschaft wünscht frohe Feiertage. Trainiert wird erst wieder im neuen Jahr.']) }, ...(q.say ? [q.say] : [])];
  if (q.say) out.push(q.say);
  if (q.n === 1 && p) out.push({ t: `${p.last} hat den Urlaub genossen`, x: 'Die Waage im Kraftraum zeigt ein paar Kilo zu viel. Bei den Läufen hängt er hinterher.' });
  if (q.n === 1 && q.back?.length) out.push({ t: `${und(q.back)} ${q.back.length > 1 ? 'sind' : 'ist'} wieder dabei`, x: 'Die Pause hat gereicht, um die Verletzung auszukurieren.' });
  return out;
}
// Welche Arbeit steht an Wochentag i an?
export const tag = (S, i) => (i > 4 || focus(S) === 'frei' || feiertag(E.week(S.brk) + i) ? 'Frei' : FOCUS[focus(S)][0]);
