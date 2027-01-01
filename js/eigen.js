// Eigengewächse: Wer aus der eigenen Jugend kommt, bleibt es für immer. Ohne Oberfläche.
// S.eig = { r: { Kennung: Laufbahn }, say: [Meldungen] }. Laufbahn: g Spiele, t Tore, y erste Spielzeit, w Spielzeit je Meilenstein (e Einsatz, t Tor, 50, 100), alt: schon vor der Zählung dabei
import { men } from './season.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Talente tragen ihre Herkunft in der Kennung, auch wenn sie den Verein wechseln und später zurückkommen
export const isOwn = (S, p) => /^y\d+-/.test(p.id) || ['a', 'j'].some(k => p.id.startsWith(`${S.me}-${k}`));
const snap = p => ({ id: p.id, name: p.name, last: p.last, nr: p.nr, pos: p.pos, age: p.age });
// Legt fehlende Laufbahnen an. Bei alten Spielständen zählt, was in dieser Saison schon war
export function check(S) {
  const E = (S.eig ||= { r: {}, say: [] });
  for (const p of men(S)) if (!E.r[p.id] && isOwn(S, p)) { const g = p.s?.games || 0, t = p.s?.goals || 0, alt = p.since !== undefined && p.since < S.year; E.r[p.id] = { g, t, y: p.since ?? S.year, w: { ...(g ? { e: S.year } : {}), ...(t ? { t: S.year } : {}) }, ...(alt ? { alt: 1 } : {}) }; }
  return E;
}
export const rec = (S, p) => S.eig?.r[p.id] || { g: p.s?.games || 0, t: p.s?.goals || 0, y: S.year, w: {} };
// Wie sehr ihn die Fans ins Herz geschlossen haben, 0 bis 100
export function heart(S, p) { const r = rec(S, p); return clamp(8 + (S.year - r.y + 1) * 6 + Math.min(60, r.g * .45) + Math.min(14, r.t * .05) + (p.s?.best || 0) * 2 + (S.band?.c === p.id ? 6 : 0), 0, 100); }
export const word = h => (h < 25 ? 'Die Fans lernen ihn gerade kennen.' : h < 50 ? 'Die Fans mögen ihn.' : h < 75 ? 'Die Fans singen seinen Namen.' : 'Für die Fans ist er einer von ihnen.');
export const list = S => men(S).filter(p => isOwn(S, p)).sort((a, b) => heart(S, b) - heart(S, a) || (a.id < b.id ? -1 : 1));
export const season = y => `${2025 + y}/${String(26 + y).padStart(2, '0')}`;
// Stationen: Name, erreicht, Text darunter
export function path(S, p) {
  const r = rec(S, p), from = +(/^y(\d+)-/.exec(p.id)?.[1] || r.y), at = (k, ok) => (r.w[k] ? season(r.w[k]) : ok ? 'geschafft' : ''), n = k => [`${k} Spiele`, r.g >= k, r.g >= k ? at(k, 1) : `noch ${k - r.g}`];
  return [['A-Jugend', true, season(from)], ['Erster Einsatz', !!(r.g || r.alt), at('e', r.g || r.alt) || 'steht noch aus'], ...(p.pos === 'TW' ? [] : [['Erstes Tor', !!(r.t || r.alt), at('t', r.t || r.alt) || 'steht noch aus']]), n(50), n(100), ...(r.g >= 100 ? [n(200)] : [])];
}
// Für das laufende Spiel: wer dabei sein könnte und was noch aussteht
export const forMatch = S => Object.fromEntries(list(S).map(p => { const r = rec(S, p); return [p.id, { g: r.g, first: !r.t && !r.alt && p.pos !== 'TW' }]; }));

// Nach dem eigenen Spiel, sobald die Statistik verbucht ist. Liefert Meldungen: t Überschrift, x Text, mom die Szene in der Halle
export function after(S, m) {
  const key = m.home.team.id === S.me ? 'home' : 'away', X = m[key], O = m[key === 'home' ? 'away' : 'home'], zu = key === 'home', out = [], known = new Set(Object.keys(S.eig?.r || {})), E = check(S), score = [m.home.score, m.away.score, O.team.short];
  for (const q of X.players) {
    const p = men(S).find(x => x.id === q.id), r = p && E.r[p.id]; if (!r || !(q.sec >= 60 || q.shots || q.faced)) continue;
    if (known.has(p.id)) { r.g++; r.t += q.goals; } else { if (r.g === 1) delete r.w.e; if (r.t === q.goals) delete r.w.t; } const n = r.g, name = `${p.name} ${p.last}`, mom = (k, band, tafel) => ({ k, band, tafel, p: snap(p), zu, ...(zu ? { score } : {}) });
    const deb = !r.alt && !r.w.e, tor = !r.alt && !r.w.t && q.goals > 0; if (deb) r.w.e = S.year; if (tor) r.w.t = S.year; if (n === 50 || n === 100) r.w[n] = S.year;
    if (tor && p.pos !== 'TW') out.push({ t: `${p.last} trifft zum ersten Mal`, x: `${name} kommt aus eurer A-Jugend, und jetzt hat er sein erstes Tor für die Männer geworfen. ${zu ? 'Lauter war es an diesem Abend nicht mehr.' : 'Die Fans haben ihm zu Hause ein Banner gemalt.'}`, mom: mom('tor', 'EINER VON UNS', ['ERSTES TOR', p.last]) });
    else if (deb) out.push({ t: `Erster Einsatz für ${p.last}`, x: `Mit ${p.age} Jahren hat ${name} aus eurer A-Jugend zum ersten Mal bei den Männern gespielt.` });
    if (n === 50) out.push({ t: `50 Spiele für ${p.last}`, x: `Aus der A-Jugend in die Mannschaft, und jetzt schon 50 Spiele: ${name} gehört fest dazu.` });
    if (n >= 100 && n % 100 === 0) out.push({ t: `${n} Mal ${p.last}`, x: `${zu ? 'Vor dem Anwurf gab es Blumen' : 'Nach der Rückkehr gab es Blumen'}: ${name} hat sein ${n}. Spiel für euch gemacht, und angefangen hat er in eurer A-Jugend.`, mom: mom('hundert', `${p.last.toUpperCase()} ${n}`, [`${n} SPIELE`, p.last]) });
  }
  return out;
}
// Verkauf: je näher er den Fans war, desto mehr nehmen sie es übel. Liefert den Abzug und merkt sich die Szene für morgen
export function farewell(S, p) {
  if (!isOwn(S, p)) return 0; check(S); const h = heart(S, p), r = rec(S, p); if (r.g < 5) return 0;
  if (h >= 45) { const late = S.wd >= 5; S.eig.say = [...S.eig.say.filter(n => n.day >= S.day), { day: S.day + (S.wd === 5 ? 1 : 0), wd: S.wd === 5 ? 6 : late ? 0 : S.wd + 1, t: `${p.last} geht, und viele verstehen es nicht`, x: `Der Verkauf von ${p.name} ${p.last} trifft die Fans hart. „Einen von uns gibt man nicht ab“, sagt die Sprecherin des Fanklubs.`, mom: { k: 'ab', band: `DANKE, ${p.last.toUpperCase()}`, tafel: ['MACH ES GUT', p.last], p: snap(p), zu: true } }]; }
  return .6 + h * .035;
}
export const news = S => (S.eig?.say || []).filter(n => n.day === S.day);
