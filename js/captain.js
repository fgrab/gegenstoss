// Der Kapitän und sein Stellvertreter. Ohne Oberfläche.
// S.band: c, v (Spieler), cn (Nachname, falls er geht), sug (noch ein Vorschlag des Co-Trainers), must (Nachfolger gesucht: { name, by }), year, n (Wechsel in dieser Saison), say (was danach erzählt wird)
import { mine } from './season.js';
import { lead } from './engine.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mood = (p, v) => { p.mood = clamp((p.mood || 0) + v, -5, 5); };
const get = (S, id) => mine(S).players.find(p => p.id === id), rank = (S, not = []) => mine(S).players.filter(p => !not.includes(p.id)).sort((a, b) => lead(b, S.year) - lead(a, S.year));
export const captain = S => get(S, S.band?.c), vice = S => get(S, S.band?.v);
export const roleOf = (S, id) => (S.band?.c === id ? 'c' : S.band?.v === id ? 'v' : '');
// Hält die Binde besetzt: Vorschlag für neue und alte Spielstände, und wer den Verein verlässt, gibt sie ab. true, wenn sich etwas geändert hat
export function check(S) {
  const B = S.band; if (!B) { const [a, b] = rank(S); S.band = { c: a.id, v: b.id, cn: a.last, sug: true, year: S.year, n: 0, say: [] }; S.rev++; return true; }
  let ch = false; if (B.year !== S.year) { B.year = S.year; B.n = 0; B.say = []; B.told = -9; ch = true; }
  if (!captain(S)) { const by = vice(S) || rank(S)[0]; B.must = { name: B.cn, by: by.last }; B.c = by.id; B.v = null; B.cn = by.last; B.sug = false; ch = true; }
  if (!vice(S) || B.v === B.c) { B.v = rank(S, [B.c])[0].id; ch = true; } if (ch) S.rev++; return ch;
}
// Was danach passiert, steht am nächsten Tag im Posteingang
function tell(S, t, x) { const late = S.wd >= 5; S.band.say = [...S.band.say.filter(n => n.day >= S.day), { day: S.day + (S.wd === 5 ? 1 : 0), wd: S.wd === 5 ? 6 : late ? 0 : S.wd + 1, t, x }]; }
export const news = S => (S.band?.say || []).filter(n => n.day === S.day);
// Bestimmt Kapitän (c) oder Stellvertreter (v). Wer schon vorläufig die Binde trägt, wird bestätigt
export function name(S, id, role = 'c') {
  check(S); const B = S.band, p = get(S, id); if (!p) return null; const old = captain(S), was = vice(S), open = B.sug || B.must;
  if (role === 'v') { if (id === B.v || id === B.c) return null; B.v = id; S.rev++; return { msg: `${p.last} ist jetzt Stellvertreter.` }; }
  if (id === B.c && !open) return null; const fresh = id !== B.c, left = B.must; B.must = null; B.sug = false; B.c = id; B.cn = p.last; if (B.v === id) B.v = old.id; check(S); S.rev++;
  const l = lead(p, S.year), team = mine(S).players.filter(x => x !== p), out = []; let t = `${p.last} ist euer neuer Kapitän`;
  if (fresh && !open) { // jemand musste die Binde abgeben
    const soft = B.v === old.id && was === p; mood(old, soft ? -1.2 : -2.5); out.push(soft ? `${old.last} ist enttäuscht, bleibt euch aber als Stellvertreter erhalten.` : `${old.last} ist tief enttäuscht, dass er die Binde abgeben musste.`);
    if (B.n++) { team.forEach(x => mood(x, -.5)); out.push('Das Hin und Her um die Binde nervt inzwischen die ganze Mannschaft.'); } t = `${old.last} ist nicht mehr Kapitän`;
  }
  if (fresh || left) { mood(p, .8); if (l < .42) { team.filter(x => x.age >= 28 && x !== old).forEach(x => mood(x, -.4)); out.push(`In der Kabine wundern sich die Älteren über ${p.last} als Kapitän.`); } else if (l >= .68) { team.filter(x => x !== old).forEach(x => mood(x, .3)); out.push(`In der Kabine kommt ${p.last} als Kapitän gut an.`); } else out.push(`Die Mannschaft nimmt ${p.last} als Kapitän an.`); }
  if (out.length) tell(S, t, out.join(' ')); return { msg: fresh ? `${p.last} trägt ab jetzt die Binde.` : `${p.last} bleibt Kapitän.` };
}
// Nach dem eigenen Spiel, noch vor dem Weiterzählen des Spieltags: Eine Niederlage steckt die Mannschaft mit einem starken Kapitän besser weg
export function after(S, d) {
  check(S); S.band.sug = false; if (d >= 0) return; const p = captain(S), l = p.inj ? .5 : lead(p, S.year), v = (l - .55) * 1.2; mine(S).players.forEach(x => { if (x !== p) mood(x, v); });
  if (S.day - (S.band.told ?? -9) < 4 || Math.abs(v) < .16) return; S.band.told = S.day; tell(S, v > 0 ? 'Der Kapitän hat das Wort ergriffen' : 'Stille in der Kabine', v > 0 ? `Nach der Niederlage hat ${p.last} die Mannschaft zusammengeholt. Die Köpfe sind wieder oben.` : `Nach der Niederlage hätte jemand etwas sagen müssen. ${p.last} blieb stumm, die Stimmung ist gedrückt.`);
}
// Für das Spiel: Reihenfolge der Binde
export const order = S => (check(S), [S.band.c, S.band.v]);
// Was der Kapitän in einer engen Schlussphase bewirkt hat, für den Spielbericht
export function story(m, key) {
  const A = m[key], O = m[key === 'home' ? 'away' : 'home'], n = A.close, c = A.by[A.team.band?.[0]], b = m.band(A); if (!n || n.n < 4 || !b) return ''; const d = n.goals / n.n - (O.close?.n ? O.close.goals / O.close.n : .5), l = lead(b, m.year), won = A.score > O.score, x = `${n.goals} von ${n.n} Angriffen`;
  if (c && c !== b) return `In der engen Schlussphase stand Kapitän ${c.last} nicht auf dem Feld, ${b.last} trug die Binde. ${d >= 0 ? `Er hat das gut gemacht, ihr habt ${x} genutzt.` : `Ihr habt nur ${x} genutzt.`}`;
  if (l >= .6) return d >= 0 ? `Als es eng wurde, ging Kapitän ${b.last} voran. Ihr habt in der Schlussphase ${x} genutzt.` : `Kapitän ${b.last} hat in der engen Schlussphase alles versucht, ${won ? 'es wurde trotzdem knapp' : 'gereicht hat es nicht'}.`;
  return d >= 0 ? `Kapitän ${b.last} hat die enge Schlussphase gut überstanden.` : `Als es eng wurde, fehlte auf dem Feld eine ruhige Stimme. Kapitän ${b.last} wirkte selbst nervös.`;
}
