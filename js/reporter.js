// Der Zeitungsartikel nach dem Spiel: drei Sätze zu Kulisse, Spielverlauf und Köpfen, alles aus dem Spiel abgeleitet. Ohne Oberfläche.
// R: { m, user, gate, fill, exp, seed, flow, shots, marks, start }. gate und fill fehlen im freien Spiel, exp ist die erwartete Tordifferenz aus eigener Sicht
import { makeRng } from './rng.js';
const W = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const num = v => Math.round(v).toLocaleString('de-DE'), zahl = n => W[n] || String(n), tore = n => (n === 1 ? 'einem Tor' : `${zahl(n)} Toren`), mal = n => (n === 1 ? 'einmal' : n < 13 ? `${W[n]}mal` : `${n} Mal`), up = s => s[0].toUpperCase() + s.slice(1), min = t => Math.max(1, Math.ceil(t / 60));
const halle = n => (/(halle|arena)\b/i.test(n) ? `in der ${n}` : /(zentrum|dome|bau|haus|forum)\b/i.test(n) ? `im ${n}` : `in ${n}`);
// Mitschrift: Jedes Ereignis des Spiels geht hier durch, n ist die Zahl der bis dahin gespielten Angriffe
export const begin = (m, user) => ({ m, user, flow: [], shots: [], marks: [], start: { ...m[user].tac } });
export function record(R, e, n) {
  if (['goal', 'save', 'block', 'miss'].includes(e.type)) R.shots.push(e); if (e.type === 'goal') R.flow.push({ t: e.t, side: e.side, p: e.p, s: [...e.score] });
  if (['two', 'red'].includes(e.type)) R.marks.push({ art: e.type, t: e.t, side: e.side, p: e.p, blue: e.blue, n });
}
// Was war das für ein Spiel? Alles aus Sicht des Siegers
export function verlauf({ m, flow }) {
  const d = m.home.score - m.away.score, win = d >= 0 ? 'home' : 'away', s = win === 'home' ? 1 : -1, f = flow.map(x => ({ ...x, d: (x.s[0] - x.s[1]) * s })), end = Math.abs(d), V = { win, end, f };
  let last = 0, changes = 0, run = 0, best = { n: 0 }, prev = 0; f.forEach((x, i) => { if (x.d <= 0) last = i + 1; const g = Math.sign(x.d); if (g && prev && g !== prev) changes++; if (g) prev = g; run = i && x.side === f[i - 1].side ? run + 1 : 1; if (run > best.n) best = { n: run, side: x.side, t: f[i - run + 1].t, to: x.t }; });
  const low = f.reduce((a, x) => (x.d < a.d ? x : a), { d: 0, t: 0 }), high = f.reduce((a, x) => (x.d > a.d ? x : a), { d: 0, t: 0 }), ht = f.filter(x => x.t <= 1800).at(-1), five = f.find((x, i) => x.d >= 5 && i >= last);
  Object.assign(V, { changes, run: best, low, high, ahead: f[last], ht: ht ? ht.d : 0, hts: ht ? ht.s : [0, 0], five, near: five ? Math.min(...f.filter(x => x.t >= five.t).map(x => x.d)) : 0 });
  V.art = !end ? 'remis' : low.d <= -4 && V.ahead.t > 1800 ? 'dreh' : end <= 2 && high.d >= 6 ? 'zitter' : end <= 2 ? 'krimi' : five && five.t < 1500 && V.near >= 3 ? 'frueh' : V.ht <= 2 && end >= 4 ? 'pause' : 'solide'; return V;
}
export function artikel(R) {
  const { m, user } = R, V = verlauf(R), r = makeRng(R.seed), one = l => r.pick(l.filter(Boolean)), S = m[V.win], L = m[V.win === 'home' ? 'away' : 'home'], w = S.team.short, l = L.team.short, x = (R.exp || 0) * (user === V.win ? 1 : -1);
  const fav = x >= 4, aus = x <= -4, q = R.fill ?? .7, Z = R.gate ? `${num(R.gate)} Zuschauer` : 'Zuschauer', ZN = `${num(R.gate || 0)} Zuschauern`, O = halle(m.home.team.hall), voll = q >= .99, leer = q < .55, held = fav ? one([w, 'der Favorit']) : aus ? one([w, 'der Außenseiter']) : w;
  const ort = !R.gate ? up(halle(m.home.team.hall)) : voll ? one([`In der mit ${ZN} ausverkauften Halle`, `Vor ausverkauftem Haus (${Z})`]) : leer ? one([`Nur ${Z} wollten das sehen:`, `Vor nur ${ZN} ${O}`]) : q > .85 ? `Vor ${ZN} ${O}, kaum ein Platz blieb leer,` : `Vor ${ZN} ${O}`, Zs = !R.gate ? 'Die Zuschauer' : leer ? `Nur ${Z}` : Z;
  const A = { // erster Satz: Kulisse und worum es ging
    frueh: [`${ort} ${ort.endsWith(':') ? `${up(held)} setzte sich` : `setzte sich ${held}`} schon früh ab.`, `${Zs} sahen ${O}, wie sich ${held} schon früh absetzte.`, `Spannend war es für die ${Z} ${O} nicht lange.`, `Wer ${O} zu spät kam, hatte das Wichtigste verpasst. ${Zs} sahen einen klaren Sieg von ${w}.`],
    dreh: [`${Zs} erlebten ${O} eine Aufholjagd von ${w}.`, `${O.startsWith('in') ? up(O) : O} brauchten die ${Z} gute Nerven, denn ${w} lag lange hinten.`],
    zitter: [`${Zs} sahen ${O}, wie ${w} einen sicheren Sieg beinahe noch verspielte.`, `Eigentlich war alles klar, doch ${w} machte es für die ${Z} ${O} noch einmal spannend.`],
    krimi: [`${Zs} bekamen ${O} einen Krimi bis zur letzten Minute.`, `Bis zum Schluss hielt es ${O} kaum jemanden der ${Z} auf dem Sitz.`, `Nichts für schwache Nerven: ${R.gate ? Z : 'Die Zuschauer'} zitterten ${O} bis zum Abpfiff.`],
    pause: [`${Zs} sahen ${O} zwei sehr verschiedene Halbzeiten.`, `Eine Halbzeit lang durften die ${Z} ${O} auf ein enges Spiel hoffen.`],
    solide: [`${Zs} sahen ${O} einen verdienten Sieg von ${w}.`, `${ort.endsWith(':') ? up(held) : `${ort} ließ ${held}`} ${ort.endsWith(':') ? 'ließ' : ''} wenig anbrennen.`.replace('  ', ' ')],
    remis: [`${Zs} sahen ${O} ein Spiel ohne Sieger.`, `Nach 60 Minuten wussten auch die ${Z} ${O} nicht, wer das bessere Team war.`],
  }[V.art];
  const nah = V.near >= V.end ? `und ließ ${l} nicht mehr herankommen` : `und ${l} kam nie näher als auf ${zahl(V.near)} Tore heran`, a = V.ahead, pz = `${Math.max(...V.hts)}:${Math.min(...V.hts)}`, lauf = V.run.n >= 5 ? V.run : null, LT = lauf && `${zahl(lauf.n)} Tore in Folge`, wieder = V.f.at(-1);
  const C = { // zweiter Satz: wie es lief
    frueh: [`Nach ${min(V.five?.t || 0)} Minuten lag ${w} erstmals mit fünf Toren vorn ${nah}.`, lauf?.side === V.win && lauf.t < 1800 && `${up(LT)} ab der ${min(lauf.t)}. Minute brachten die Entscheidung, zur Pause stand es ${pz}.`],
    dreh: [`${l} führte in der ${min(V.low.t)}. Minute mit ${tore(-V.low.d)}, erst in der ${min(a?.t || 0)}. Minute ging ${w} endgültig in Führung.`, `Mit ${tore(-V.low.d)} lag ${w} schon zurück, in der ${min(a?.t || 0)}. Minute war das Spiel gedreht.`],
    zitter: [`In der ${min(V.high.t)}. Minute betrug der Vorsprung noch ${zahl(V.high.d)} Tore, am Ende ${V.end === 1 ? 'nur ein einziges' : 'nur zwei'}.`],
    krimi: a?.t < 1500 ? [`${w} lag fast immer vorn, aber nie mit mehr als ${tore(V.high.d)}, und ${l} blieb bis zum Schluss dran.`] : [V.changes > 2 && `${up(mal(V.changes))} wechselte die Führung, bevor ${a?.p.last} ${w} in der ${min(a?.t || 0)}. Minute endgültig nach vorn brachte.`, `Keiner setzte sich mit mehr als ${tore(Math.max(V.high.d, -V.low.d))} ab, ${a?.p.last} warf ${w} in der ${min(a?.t || 0)}. Minute endgültig in Führung.`],
    pause: [V.ht > 0 ? `Zur Pause führte ${w} nur ${pz}, danach war ${l} chancenlos.` : V.ht < 0 ? `Zur Pause lag ${w} noch ${[...V.hts].sort((p, q) => p - q).join(':')} zurück, danach lief fast alles in eine Richtung.` : `Beim ${pz} zur Pause war noch alles offen, danach zog ${w} davon.`, lauf?.side === V.win && lauf.t > 1800 && `${up(LT)} ab der ${min(lauf.t)}. Minute entschieden das Spiel nach der Pause.`],
    solide: [`Ab der ${min(a?.t || 0)}. Minute lag ${w} durchgehend vorn, ${V.ht < 0 ? `zur Pause hatte noch ${l} mit ${pz} geführt` : `zur Pause stand es ${pz}`}.`, lauf?.side === V.win && `Den Unterschied machten ${LT} ab der ${min(lauf.t)}. Minute.`],
    remis: [`Den letzten Treffer zum Ausgleich warf ${wieder?.p.last} in der ${min(wieder?.t || 0)}. Minute.`, V.changes > 2 && `${up(mal(V.changes))} wechselte die Führung, ${wieder?.p.last} glich in der ${min(wieder?.t || 0)}. Minute aus.`],
  }[V.art];
  const top = X => [...X.players].sort((p, q) => q.goals - p.goals || p.shots - q.shots), [p1, p2] = top(S), [q1] = top(L), tw = X => [...X.players].sort((p, q) => q.saves - p.saves)[0], k = [[tw(S), w], [tw(L), l]].find(([p]) => p.saves >= 13 && p.saves / p.faced >= .34), rot = R.marks.find(x => x.art === 'red');
  const D = [q1.goals > p1.goals ? `Für ${w} traf ${p1.last} ${mal(p1.goals)}, für ${l} ${q1.last} sogar ${mal(q1.goals)}.` : `Bester Werfer war ${p1.last} mit ${tore(p1.goals)}, für ${l} traf ${q1.last} ${mal(q1.goals)}.`, p2.goals >= 5 && `${p1.last} (${p1.goals}) und ${p2.last} (${p2.goals}) warfen die meisten Tore für ${w}, bei ${l} ragte ${q1.last} mit ${q1.goals} Treffern heraus.`, q1.goals >= p1.goals + 2 && V.end > 0 && `Die ${zahl(q1.goals)} Tore von ${q1.last} halfen ${l} am Ende nichts, bei ${w} traf ${p1.last} ${mal(p1.goals)}.`];
  const E = k ? `${k[0].last} im Tor von ${k[1]} hielt ${k[0].saves} Bälle.` : rot ? `${rot.p.last} von ${m[rot.side].team.short} sah in der ${min(rot.t)}. Minute die ${rot.blue ? 'Blaue' : 'Rote'} Karte.` : '';
  // Schlagzeile aus Sicht der eigenen Mannschaft, passend zum Spielverlauf
  const we = user === V.win, me = m[user].team.short, op = m[user === 'home' ? 'away' : 'home'].team.short;
  const TI = { remis: ['Punkteteilung nach Nervenkrimi', `${me} und ${op} teilen sich die Punkte`], dreh: we ? [`${me} dreht das Spiel`, `Totgesagte leben länger: ${me} schlägt ${op}`] : [`${me} gibt den Sieg aus der Hand`, `Führung verspielt: ${op} jubelt`], zitter: we ? [`${me} zittert sich zum Sieg`, `${me} macht es unnötig spannend`] : [`Aufholjagd kommt zu spät`, `${me} kämpft, ${op} gewinnt`], krimi: we ? [`Zittersieg! ${me} rettet sich ins Ziel`, `${me} behält die Nerven`] : [`So knapp! ${me} verpasst die Punkte`, `${me} verliert den Krimi gegen ${op}`], frueh: we ? [`${me} überrollt ${op}`, `${me} lässt ${op} keine Chance`] : [`${op} eine Nummer zu groß`, `Früh entschieden: ${me} ohne Chance`], pause: we ? [`${me} dreht nach der Pause auf`, `Starke zweite Halbzeit: ${me} schlägt ${op}`] : [`${me} bricht nach der Pause ein`, `Eine Halbzeit reicht nicht für ${me}`], solide: we ? [`${me} schlägt ${op}`, `Verdienter Sieg für ${me}`] : [`${op} zu stark für ${me}`, `${me} verliert gegen ${op}`] }[V.art];
  return { V, titel: one(TI), saetze: [one(A), one(C), one(D)], zusatz: E };
}
