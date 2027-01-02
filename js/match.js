// Das laufende Spiel in der Halle und der Spielbericht danach. Rechnet nichts selbst, sondern bedient engine.js.
import { WAYS } from './press.js';
import { SLOTS, FIELD, POS_NAME, LATE, grade, schnitt } from './engine.js';
import { Director } from './director.js';
import { makeRng } from './rng.js';
import { sceneLines, tickerLine, headline } from './commentary.js';
import { CLOCK_MS, GOAL_MS, lineMs } from './pace.js';
import { crest, matchColors, readable } from './crest.js';
import { effects, verdict, tip, spoke, unclear, reason, SPEECH, OPT_NAMES } from './effects.js';
import { sound } from './sound.js';
import * as E from './einlauf.js';
import { schmuck } from './choreo.js';
import { story } from './captain.js';
import { artikel, begin, record } from './reporter.js';
import { reihe, ohne, held, schwach, grund, kurz } from './noten.js';
import { beide } from './remis.js';
import { zeile, strafen, grund as fehlt, jugend, rein, vorsch, saison } from './karte.js';
import { kurve, wurfbild, punkt, fazit, eingriffe } from './analyse.js';
import { hall, man, gameCam, resetCourt, mountCourt, drawCourt, give, holder, release, setHalf } from './hall.js';
import { app, id as $, esc, clock, colors, side, tabs, dl, wert, level, num, over, shut, ratio, onSize, refocus } from './stage.js';

export const OPTS = [
  ['def', 'Abwehr', { '6-0': '6-0', '5-1': '5-1', '3-2-1': '3-2-1' }, { '6-0': 'Macht den Kreis dicht, lässt Rückraumwürfe zu.', '5-1': 'Stört den Spielaufbau, kostet etwas Kraft.', '3-2-1': 'Viele Ballgewinne, aber offen am Kreis und sehr kraftraubend.' }],
  ['tempo', 'Tempo', { ruhig: 'Ruhig', normal: 'Normal', hoch: 'Hoch' }, { ruhig: 'Weniger Angriffe, spart Kraft. Hilft Außenseitern.', normal: 'Ausgewogen.', hoch: 'Mehr Angriffe und Gegenstöße, mehr Fehler, kostet Kraft. Hilft Favoriten.' }],
  ['hard', 'Härte', { fair: 'Fair', normal: 'Normal', hart: 'Hart' }, { fair: 'Kaum Zeitstrafen, der Gegner kommt leichter zum Wurf.', normal: 'Ausgewogen.', hart: 'Stört Würfe, bringt aber viele Zeitstrafen und Siebenmeter.' }],
  ['sevenMode', 'Siebter Feldspieler', { aus: 'Aus', unterzahl: 'Unterzahl', immer: 'Immer' }, { aus: 'Der Torwart bleibt im Tor.', unterzahl: 'Gleicht eine eigene Zeitstrafe im Angriff aus.', immer: 'Überzahl im Angriff, aber das eigene Tor steht bei jedem Ballverlust leer.' }],
];
const CALL = { rueck: 'Rückraum', kreis: 'Kreis', aussen: 'Außen' };
export const HELP = { selbst: ['Ich', 'Keine Vorschläge, alles liegt bei dir.'], hinweis: ['Mit Tipps', 'Der Co-Trainer schlägt Wechsel an der Spielerkarte vor.'], auto: ['Co-Trainer', 'Er schont höchstens zwei Stammkräfte gleichzeitig und bringt sie erholt zurück. Deine eigenen Wechsel lässt er acht Minuten stehen.'] };
export const helper = T => (T.auto ? 'auto' : T.quiet ? 'selbst' : 'hinweis');
export function setHelper(T, v) { T.auto = v === 'auto'; T.quiet = v === 'selbst'; }
// Gemerkte Startsieben übernehmen, Ausfälle durch die Besten der Übrigen ersetzen
export function applyLine(m, key, L) {
  const S = m[key], auto = { ...S.line }, used = new Set(); if (!L) return S.line;
  for (const s of SLOTS) { const p = S.by[L[s]]; S.line[s] = p && !used.has(p.id) && (p.pos === 'TW') === (s === 'TW') ? p.id : null; if (S.line[s]) used.add(p.id); }
  for (const s of SLOTS) if (!S.line[s]) { const left = S.players.filter(p => !Object.values(S.line).includes(p.id) && (p.pos === 'TW') === (s === 'TW')).sort((a, b) => m.val(b, s) - m.val(a, s)); S.line[s] = left[0]?.id || auto[s]; }
  return S.line;
}

let G = null;
const U = () => G.m[G.user], fill = (k, h) => { const e = app.querySelector(`[data-h=${k}]`); if (!e || e._h === h) return; const f = document.activeElement, i = e.contains(f) && f.id; e.innerHTML = h; e._h = h; if (i) refocus(i); };
// Mannschaften, Trikots und Vorgaben übernehmen. prep: { line, tac, duo }
function setup(m, user, p = {}) {
  const S = m[user]; [m.home.look, m.away.look] = matchColors(m.home.team, m.away.team); for (const [k, , x] of OPTS) if (p.tac && Object.hasOwn(x, p.tac[k])) S.tac[k] = p.tac[k];
  S.tac.auto = !!p.tac?.auto; S.tac.quiet = !!p.tac?.quiet; S.tac.focus = 'alle'; applyLine(m, user, p.line); for (const [s, id] of Object.entries(p.duo || {})) m.setDuo(user, s, id);
}
// Wer vor dem Anwurf auf der Tribüne sitzt, in der Form der übrigen Spieler
const tribune = o => (o.kabine?.trib() || []).map(p => ({ ...p, energy: p.fresh ?? 100, form: p.mood || 0, outUntil: 0, red: false, two: 0, goals: 0, shots: 0, saves: 0, faced: 0 }));
// Vor dem Anwurf: Was hat sich geändert, und wie stehen die Chancen?
function vorher(g) { const l = g.o.kabine?.lage(); g.tip = l?.back ? { rat: ['back', l.back.s] } : null; g.coach = { text: `${l?.text ? `${l.text} ` : ''}${g.exp.text}${l?.text ? '' : ' Aufstellung und Taktik kannst du noch ändern.'}`, label: l?.back ? `${l.back.name} in die Startsieben` : '' }; }
// o: { m, user, prep: {line,tac,duo}, venue: Hallendaten, remember(line,tac,duo), done(m,n), next, again, back, quick, kabine: { trib(), lage(), bank(), tu(was, wert, vorgaben) } }
export function playMatch(o) {
  sound.mood(null); // im Spiel klingt nur die Halle
  const { m, user } = o, seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, S = m[user]; setup(m, user, o.prep);
  const g = G = { o, m, user, seed, speed: 1, paused: true, started: false, skip: false, t: 0, half: 1, att: 'home', pick: null, duo: false, trib: o.quick ? [] : tribune(o), nix: {}, say: [], feed: [], scenes: [], flow: [[0, 0]], marks: [], score: [0, 0], change: null, told: new Set(), pens: [], quiet: new Set(), tipAt: 0, logN: 0, calls: [], dir: new Director(makeRng(seed + 9)), bag: { r: makeRng(seed + 5), seen: {} } };
  colors({ hc: m.home.look.color, ac: m.away.look.color }); resetCourt(); app.className = 'v-spiel'; app.onclick = click; app.onpointermove = app.onpointerdown = null;
  app.innerHTML = `${hall({ day: 5, ...o.venue, owner: m.home.team, inner: '<g id="fld"></g>', proj: gameCam(.6), deko: schmuck(o.venue || {}, m[user].team, user === 'away') })}<header class="tafel gross"><div class="led" data-h="led"></div></header><button id="ton" class="ton" data-act="ton"></button><div data-h="back"></div>
    <section class="glas feld"><h2>Auf dem Feld</h2><div data-h="line"></div><div data-h="rat"></div></section><div data-h="trib"></div><section class="glas bank"><h2>Bank</h2><div data-h="bench"></div></section><div class="ruf" id="ruf" aria-hidden="true"></div>
    <div class="unten"><div class="wort" data-h="say" aria-live="polite"></div><div class="coach" data-h="coach" aria-live="polite"></div><div class="pult"><div class="tasten" data-h="ctl"></div><div class="verlauf" data-h="flow"></div><div class="takt" data-h="tac"></div></div></div>`;
  onSize(mount); mount(); give(m, 'home', 'RM'); g.exp = expected(m, user); vorher(g); crowdSound(g); if (o.einlauf && !o.quick) setTimeout(() => G === g && (E.premix(E.einlauf(o.einlauf, user, o.venue)), o.venue?.choreo && E.premix('choreo')), 600); if (o.finale) setTimeout(() => G === g && E.premix('aufstieg'), 2500); g.was = JSON.stringify(preset()); paint();
  document.onkeydown = e => { if (G !== g) return; if (e.key === 'Escape' && !g.answer) { shut(); g.pick = null; paint(); } if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); act.play(); } };
  if (o.quick) act.end();
}
function mount() { if (G && $('fld')) { mountCourt($('fld'), ratio(), G.o.venue?.boden); drawCourt(G.m, G.att, G.pick); } }

// Wie laut es wird, in Worten. m.crowd ist der Heimvorteil, ein volles Haus liegt bei etwa 1,15
export const noise = (c, home, own) => { const w = c < .72 ? 'verhalten' : c < .92 ? 'ordentlich' : c < 1.12 ? 'laut' : c < 1.35 ? 'sehr laut' : 'ohrenbetäubend'; return home ? w : `${w} für den Gegner${own ? ', eure Fans halten dagegen' : ''}`; };
function kulisse() { const v = G.o.venue || {}; return `Kulisse: ${noise(v.fill === undefined ? G.m.crowd : G.user === 'home' ? G.m.crowd : .45 + .7 * v.fill, G.user === 'home', v.support)}${v.gate ? `, ${v.gate.toLocaleString('de-DE')} Zuschauer` : ''}`; }
// Was zu erwarten ist: Faktoren aus 3000 durchgerechneten Spielen ohne Eingriffe
function expected(m, user) {
  const us = m[user], op = m[user === 'home' ? 'away' : 'home'], a = m.power(us), b = m.power(op), d = (a - b) * .76 + (user === 'home' ? 1 : -1) * m.crowd, n = Math.round(Math.abs(d));
  return { n: d < 0 ? -n : n, text: n < 2 ? `Beide Mannschaften sind etwa gleich gut, es wird eng.` : `${(d > 0 ? us : op).team.short} ist ${n > 7 ? 'klarer ' : ''}Favorit. Ich rechne mit ${d > 0 ? 'einem Sieg' : 'einer Niederlage'} mit etwa ${n} Toren.` };
}

// ---------- Anzeige ----------
const values = (p, s = p.pos) => (p.pos === 'TW' ? `${Math.round(G.m.rate(p, 'gk'))}` : `${Math.round(G.m.rate(p, 'att', s))}/${Math.round(G.m.rate(p, 'def', s))}`);
// Was der Wechsel bringt: rein minus raus auf dieser Position
const diff = (inn, raus, s) => { const one = k => { const v = Math.round(G.m.rate(inn, k, s)) - Math.round(G.m.rate(raus, k, s)); return `<u class="${v > 0 ? 'auf' : v < 0 ? 'ab' : ''}">${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}</u>`; }; return s === 'TW' ? one('gk') : G.duo ? one('def') : `${one('att')}/${one('def')}`; };
const did = p => (p.pos === 'TW' ? (p.faced ? `${p.saves}/${p.faced}` : '') : p.shots ? `${p.goals}/${p.shots}` : '');
// Vorschläge des Co-Trainers: gelernte Position zuerst, jeder Bankspieler höchstens einmal
function suggestions(m, S) {
  const res = {}, used = new Set(); if (!G.started || S.tac.auto || S.tac.quiet || G.pick) return res; const duo = Object.values(S.duo), on = SLOTS.filter(s => !m.closed(S).includes(s)).map(s => [s, S.by[S.line[s]]]);
  const ruhe = (s, p) => { const x = G.nix[p.id]; return x && x.half === G.half && (s === 'TW' ? p.faced < x.faced + 8 : p.energy > x.energy - 12); }; // weggeklickt: erst wieder, wenn er deutlich müder ist
  for (const own of [true, false]) for (const [s, p] of on) {
    if (ruhe(s, p) || res[s] || (s === 'TW' ? !own || p.faced < 12 || p.saves / p.faced >= .2 : p.energy >= 72)) continue;
    const b = m.bench(S).filter(x => m.free(S, x) && !used.has(x.id) && !duo.includes(x.id) && (s === 'TW' ? x.pos === 'TW' && !(x.faced >= 12 && x.saves / x.faced < .2) : x.pos !== 'TW' && (x.pos === s) === own && m.val(x, s) > m.val(p, s) + (own ? 1 : 2.5))).sort((x, y) => m.val(y, s) - m.val(x, s))[0];
    if (b) { res[s] = b; used.add(b.id); }
  }
  return Object.fromEntries(Object.entries(res).sort(([a], [b]) => S.by[S.line[a]].energy - S.by[S.line[b]].energy).slice(0, 4)); // mehr Platz ist nicht
}
const slotOf = i => SLOTS.find(s => U().line[s] === i), aussen = i => !G.started && G.trib.find(p => p.id === i), wer = i => U().by[i] || aussen(i);
function target(p) { // passt p zum ausgewählten Spieler?
  if (!G.pick || G.pick === p.id) return ''; const S = U(), ta = aussen(G.pick), tb = aussen(p.id);
  if (ta || tb) { // Tausch mit der Tribüne, ein Torhüter muss im Kader bleiben
    if (ta && tb || (ta || tb).weg || G.duo) return ' dim'; const inn = ta || tb, raus = ta ? p : S.by[G.pick], s = slotOf(raus.id);
    return (s ? (inn.pos === 'TW') !== (s === 'TW') : raus.pos === 'TW' && inn.pos !== 'TW' && S.players.filter(x => x.pos === 'TW').length < 2) ? ' dim' : inn.pos === (s || raus.pos) ? ' best' : ' can';
  }
  const a = slotOf(G.pick), b = slotOf(p.id); if (!!a === !!b) return ' dim'; const s = a || b, inn = a ? p : S.by[G.pick];
  return (inn.pos === 'TW') !== (s === 'TW') || !G.m.free(S, inn) || (G.duo && s === 'TW') ? ' dim' : inn.pos === s ? ' best' : ' can';
}
function card(p, slot, sug) {
  const m = G.m, S = U(), on = G.pick && G.pick !== p.id && !target(p).includes('dim'), ref = G.pick && slotOf(G.pick), d = slot && S.by[S.duo[slot]], f = !slot && Object.keys(S.duo).find(s => S.duo[s] === p.id), out = p.red || p.outUntil > m.t;
  const s = slot || (on && ref) || p.pos, sel = wer(G.pick), rechts = d ? `+ ${esc(d.last)}` : f ? `für ${f}` : '', mitte = `${strafen(p)}${!p.red && out ? `<b>bis ${clock(p.outUntil)}</b>` : slot && !out && m.closed(S).includes(slot) ? '<b class="pau">pausiert</b>' : ''}`;
  const pair = slot && d ? slot : f, at = pair && G.started && m.pairs(S).includes(pair) && (G.att === G.user) === !!slot, main = on && (slot || slotOf(G.pick) || sel.pos === p.pos) ? diff(slot || !slotOf(G.pick) && aussen(G.pick) ? sel : p, slot || !slotOf(G.pick) && aussen(G.pick) ? p : sel, s) : values(p, s);
  return `<div class="pz"><button class="pl${at ? ' da' : ''}${G.pick === p.id ? ' cur' : ''}${target(p)}${out ? ' raus' : ''}${p.weg ? ' weg' : ''}" id="m-${esc(p.id)}" data-act="tap" data-v="${esc(p.id)}" aria-label="${esc(p.last)}, ${slot || p.pos}, Stärke ${values(p, s)}, Kraft ${Math.round(p.energy)} Prozent${p.weg ? `, ${esc(p.weg)}` : ''}" ${p.weg ? 'disabled' : ''}><i>${slot || p.pos}</i>${m.band(S) === p ? '<i class="kap" title="trägt die Kapitänsbinde">K</i>' : ''}${G.o.jugend?.includes(p.id) ? jugend : ''}<b>${esc(p.last)}</b><span class="v">${main}</span>${p.weg ? fehlt(esc(p.weg)) : zeile(p, ...(G.started ? [did(p), mitte] : saison(p)), rechts)}<span class="en"><i class="${level(p.energy)}" style="width:${p.energy}%"></i></span></button>${sug ? rein(slot, esc(sug.id), esc(sug.last), esc(p.last)) : ''}</div>`;
}
const seen = () => G.m.log.slice(0, G.logN || 0);
export const fxRows = (log, user, k) => effects(log, user, k).map(r => `<div class="wert${r.own ? '' : ' neg'}"><span>${r.name}</span><b>${r.text}</b><div><i style="width:${r.pct}%"></i></div></div>${r.extra ? `<p class="note">${r.extra}</p>` : ''}`).join('');
function flow() {
  const max = Math.max(4, ...G.flow.map(f => Math.abs(f[1]))), y = d => 30 - d / max * 26, x = t => t / 6; let d = 'M0 30'; for (const [t, v] of G.flow) d += `H${x(t)}V${y(v)}`; d += `H${x(G.t)}V30Z`;
  return `<svg class="flow" viewBox="0 0 600 60" preserveAspectRatio="none" role="img" aria-label="Verlauf der Tordifferenz"><svg y="0" width="600" height="30" viewBox="0 0 600 30" preserveAspectRatio="none"><path class="fh" d="${d}"/></svg><svg y="30" width="600" height="30" viewBox="0 30 600 30" preserveAspectRatio="none"><path class="fa" d="${d}"/></svg><path class="fx" d="M0 30H600M300 0V60" vector-effect="non-scaling-stroke"/>${G.marks.map(t => `<path class="fm" d="M${x(t)} 0V60" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`;
}
const group = (k, n, o, cur) => `<div><span>${n}</span><div role="group" aria-label="${n}">${Object.entries(o).map(([v, l]) => `<button id="k-${k}-${v}" data-act="tac" data-v="${k}:${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div></div>`;
// Strafen laufen nach der sichtbaren Uhr, die Simulation ist ihr einen Angriff voraus
const left = p => clock(Math.max(0, Math.ceil(p.until - G.t))), live = k => G.pens.filter(p => p.until > G.t && (!k || p.side === k));
const pens = () => { if (!live().length) return `<small class="pen mitte">${kulisse()}</small>`; const n = k => 6 - live(k).length, us = n(G.user), h = n('home'), a = n('away'), d = us - (h + a - us), can = !U().tac.auto && !G.over && U().pens.some(p => G.quiet.has(p));
  return `${['home', 'away'].map(k => (live(k).length ? `<small class="pen${k === 'away' ? ' r' : ''}">${live(k).map(p => `2 Min. ${esc(p.name)} <b data-pen="${p.until}">${left(p)}</b>`).join(' · ')}</small>` : '')).join('')}<${can ? 'button id="l-auf" data-act="holes"' : 'small'} class="pen mitte ${d > 0 ? 'plus' : d < 0 ? 'minus' : ''}">${d > 0 ? 'Überzahl ' : d < 0 ? 'Unterzahl ' : ''}${h} gegen ${a}${can ? ' ▾</button>' : '</small>'}`; };
const strong = k => `Stärke ${Math.round(G.m.power(G.m[k]))}`;
// Eigene Strafe: Der Trainer bestimmt, welcher Platz leer bleibt
const hole = () => { const S = U(); return S.tac.auto || G.over ? null : S.pens.find(p => !G.quiet.has(p)); };
// Solange die Frage offen ist, steht die Uhr
const halted = g => g.hold && G === g && !g.skip && !!hole(), freed = () => { if (!hole()) G.hold = false; paint(); };
function holeBox(pen) {
  const m = G.m, S = U(), shut = m.closed(S), idea = S.tac.quiet ? null : m.holeIdea(S, pen), better = idea && idea !== pen.slot;
  return `<p><b>Unterzahl bis ${clock(pen.until)}:</b> Welcher Platz bleibt leer?${better ? ` Co-Trainer: ${POS_NAME[idea]}.` : ''}</p><div class="loch" role="group" aria-label="Leerer Platz">${FIELD.map(s => `<button id="l-${s}" data-act="hole" data-v="${s}" class="${better && s === idea ? 'ja' : ''}" aria-pressed="${s === pen.slot}" aria-label="${POS_NAME[s]}" ${shut.includes(s) && s !== pen.slot ? 'disabled' : ''}>${s}</button>`).join('')}</div><button id="l-x" data-act="holex" aria-label="So lassen">×</button>`;
}
const parts = {
  back: () => (!G.started && G.o.back ? '<button id="c-back" class="ton zurueck" data-act="back">‹ Zurück zur Aufstellung</button>' : ''),
  led: () => `${side(G.m.home.team, 0, strong('home'))}<strong>${String(G.score[0]).padStart(2, '0')}</strong><time id="uhr"><b>${clock(G.t)}</b><small>${G.over ? 'Ende' : `${G.half}. Halbzeit`}</small></time><strong>${String(G.score[1]).padStart(2, '0')}</strong>${side(G.m.away.team, 1, strong('away'))}${pens()}`,
  line: () => { const S = U(), sg = suggestions(G.m, S); return SLOTS.map(s => card(S.by[S.line[s]], s, sg[s])).join(''); },
  rat: () => (!G.started && G.o.kabine ? vorsch(G.o.kabine.bank()) : ''),
  trib: () => (!G.started && G.trib.length ? `<section class="glas oben"><h2>${G.trib.some(p => !p.weg) ? 'Tribüne' : 'Es fehlen'}</h2>${[...G.trib].sort((a, b) => !!a.weg - !!b.weg || SLOTS.indexOf(a.pos) - SLOTS.indexOf(b.pos)).map(p => card(p)).join('')}</section>` : ''),
  bench: () => G.m.bench(U()).sort((a, b) => SLOTS.indexOf(a.pos) - SLOTS.indexOf(b.pos)).map(p => card(p)).join(''),
  say() { const S = U(), p = wer(G.pick), s = p && slotOf(p.id), w = p && !G.duo && (S.duo[s] ? s : Object.keys(S.duo).find(k => S.duo[k] === p.id));
    if (w) { const a = S.by[S.line[w]], b = S.by[S.duo[w]], ok = G.m.free(S, a) && G.m.free(S, b); return `<p class="gross">${esc(a.last)}: Angriff, ${esc(b.last)}: Abwehr</p><button id="duo-r" data-act="duoSwap" data-v="${w}" ${ok ? '' : 'disabled'}>Rollen tauschen</button><button id="duo-x" data-act="duoOff" data-v="${w}">Paar auflösen</button><button id="pick-x" data-act="tap" data-v="${esc(p.id)}">Fertig</button>`; }
    if (p) return `<p class="gross">${esc(p.last)} (Kraft ${Math.round(p.energy)} %): ${G.duo ? 'Wer übernimmt nur seine Abwehr?' : s ? 'Wer kommt für ihn?' : aussen(p.id) ? 'Wer macht ihm Platz?' : 'Für wen kommt er?'}</p>${s && s !== 'TW' ? (Object.keys(S.duo).length < 2 ? `<button id="duo" data-act="duo" aria-pressed="${G.duo}">Nur in der Abwehr tauschen</button>` : '') : ''}<button id="pick-x" data-act="tap" data-v="${esc(p.id)}">Abbrechen</button>`; return G.say.slice(-2).map((x, i, a) => `<p class="${i === a.length - 1 ? 'gross' : ''}">${esc(x)}</p>`).join(''); },
  coach: () => (!G.pick && hole() ? holeBox(hole()) : G.coach && !G.pick ? `<p><b>Co-Trainer:</b> ${esc(G.coach.text)}</p>${G.coach.label ? `<button id="tipgo" class="ja" data-act="tip">${esc(G.coach.label)}</button>` : ''}<button id="tipx" data-act="tipx" aria-label="Hinweis schließen">×</button>` : ''),
  ctl: () => `<button id="c-play" class="main" data-act="play">${!G.started || G.kick ? 'Anwurf' : G.paused || halted(G) ? 'Weiter' : 'Pause'}</button><button id="c-speed" data-act="speed" aria-label="Tempo der Anzeige: ${G.speed}-fach">Tempo ${G.speed}×</button><button id="c-to" data-act="to" ${G.started && G.m.canTimeout(G.user) ? '' : 'disabled'}>${U().wantTO ? 'Kommt …' : `Auszeit (${G.m.toLeft(U())})`}</button><button id="c-log" data-act="log">Spielbogen</button><button id="c-end" data-act="end">Zum Ende</button>`,
  flow, tac: () => { const T = U().tac; return OPTS.map(([k, n, o]) => group(k, n, o, T[k])).join('') + group('focus', `Ansage für 3 Angriffe${T.call ? ` (noch ${T.call})` : ''}`, CALL, T.focus) + group('help', 'Wer wechselt?', Object.fromEntries(Object.entries(HELP).map(([k, [l]]) => [k, l])), helper(T)); },
};
const paint = (...k) => { if (!G || !$('fld')) return; for (const x of k.length ? k : Object.keys(parts)) fill(x, parts[x]()); if (!k.length) { drawCourt(G.m, G.att, G.pick); $('ton').textContent = `Ton ${sound.on ? 'an' : 'aus'}`; } };
function ruf(text, kind, look) { const r = $('ruf'); if (!r) return; r.textContent = text; r.className = 'ruf'; void r.offsetWidth; r.className = `ruf an ${kind}`; r.style.background = look?.color || '#fff'; r.style.color = look?.ink || '#1b1315'; r.style.animationDuration = `${1.9 / Math.sqrt(G.speed)}s`; }
const say = (text, label) => { G.coach = { text, label }; };

// Was vor dem Anwurf eingestellt ist
const preset = () => [{ ...U().line }, { ...U().tac, focus: 'alle', call: 0 }, { ...U().duo }];

// ---------- Bedienung ----------
function click(e) { const b = e.target.closest('[data-act],[data-fp]'); if (!b || b.disabled) { if (e.target.classList?.contains('over') && G && !G.answer) shut(); return; } if (b.dataset.fp) act.tap(b.dataset.fp); else act[b.dataset.act]?.(b.dataset.v); }
const act = {
  play(fast) { const g = G; if (!g.started) { g.started = true; g.R = begin(g.m, g.user); g.paused = false; g.coach = null; g.pick = null; g.o.remember?.(...preset()); sound.wake(); if (g.o.einlauf && E.scenes.on && !fast) E.play(E.einlauf(g.o.einlauf, g.user, g.o.venue), { m: g.m, user: g.user, venue: g.o.venue, eigen: g.o.eigen }).then(() => { if (G === g) loop(g); }); else loop(g); } else if (halted(g)) { U().pens.forEach(p => g.quiet.add(p)); g.hold = g.paused = false; } else { g.paused = !g.paused; if (g.kick) { g.kick = false; g.pick = null; g.duo = false; g.say = []; ruf('2. Halbzeit'); } } paint(); },
  speed() { G.speed = { 1: 2, 2: 4, 4: 1 }[G.speed]; paint('ctl'); }, ton() { sound.toggle(); paint(); }, to() { if (G.m.canTimeout(G.user)) U().wantTO = true; paint('ctl'); },
  back() { const g = G; if (g.started || !g.o.back) return; const now = preset(), changed = JSON.stringify(now) !== g.was; sound.hall(null); G = null; document.onkeydown = null; onSize(null); g.o.back(...(changed ? now : [])); },
  end() { const g = G; sound.hall(null); if (!g.started) act.play(true); g.skip = true; g.paused = g.kick = false; g.pick = null; U().tac.auto = true; g.answer?.(undefined); },
  log() { over(`<h1>Spielbogen</h1><p>Vor dem Spiel: ${esc(G.exp.text)}</p><ul class="bogen">${G.feed.map(f => `<li class="${f.k}"><span>${clock(f.t)}</span><span>${esc(f.x)}</span><b>${f.s}</b></li>`).join('') || '<li>Noch ist nichts passiert.</li>'}</ul><h2>Was deine Taktik bringt</h2><div class="fx2">${G.logN ? [...OPTS.map(x => [x[0], x[1]]), ['focus', 'Angriff']].map(([k, l]) => [l, fxRows(seen(), G.user, k)]).filter(x => x[1]).map(([l, x]) => `<div><h3>${l}</h3>${x}</div>`).join('') : '<p>Dafür braucht es ein paar Angriffe.</p>'}</div><div class="acts"><button class="knopf main" id="zu" data-act="shut">Schließen</button></div>`); }, shut,
  tap(i) { // erst wer raus soll, dann wer kommt; oder umgekehrt
    const g = G, m = g.m, S = U(); if (g.over || !wer(i) || wer(i).weg) return; if (!g.pick || g.pick === i) { g.pick = g.pick ? null : i; g.duo = false; return paint(); }
    if (aussen(i) || aussen(g.pick)) { const v = aussen(i) ? [i, g.pick] : [g.pick, i]; if (target(wer(i)).includes('dim')) { g.pick = aussen(i) && aussen(g.pick) ? i : g.pick; return paint(); } g.pick = null; return act.rat('sitz', v); }
    const a = slotOf(g.pick), b = slotOf(i), s = a || b, inn = a ? i : g.pick; if (!!a === !!b) { g.pick = i; g.duo = false; return paint(); }
    if (!target(S.by[i]).includes('dim')) { if (g.duo && m.setDuo(g.user, s, inn)) { g.pick = S.line[s]; g.duo = false; return paint(); } if (!g.duo) m.setLine(g.user, s, inn); } g.pick = null; g.duo = false; paint();
  },
  hole(v) { const p = hole(); if (!p) return; if (v !== p.slot) G.m.setHole(G.user, v, p); G.quiet.add(p); freed(); }, holex() { G.quiet.add(hole()); freed(); }, holes() { G.quiet.clear(); G.pick = null; G.hold = true; paint(); },
  duo() { G.duo = !G.duo; paint(); }, duoOff(v) { G.m.setDuo(G.user, v); G.pick = null; paint(); }, duoSwap(v) { G.m.swapDuo(G.user, v); paint(); },
  // Der Kader ändert sich nur vor dem Anwurf: Spiel neu zusammenstellen, Tagesform bleibt
  rat(was, v) {
    const g = G, K = g.o.kabine; if (g.started || !K) return; const x = K.tu(was, v, preset()), alt = g.m; if (x.m) { for (const k of ['home', 'away']) for (const p of x.m[k].players) { const q = alt[k].by[p.id] || (k === g.user && g.trib.find(t => t.id === p.id)); if (q) { p.form = q.form; p.wear = q.wear || p.wear; } } const tief = alt[g.user].players.map(p => [p.id, p.form]); setup(x.m, g.user, x.prep); g.m = x.m; g.trib = tribune(g.o).map(p => ({ ...p, form: tief.find(t => t[0] === p.id)?.[1] ?? p.form })); g.exp = expected(g.m, g.user); g.was = JSON.stringify(preset()); resetCourt(); mount(); give(g.m, 'home', 'RM'); }
    g.pick = null; g.duo = false; vorher(g); if (x.text) { g.coach = { text: `${x.text}${was === 'undo' ? '' : ` ${g.exp.text}`}`, label: x.undo ? 'Rückgängig' : '' }; g.tip = x.undo ? { rat: ['undo'] } : null; } paint();
  },
  nein(s) { const p = U().by[U().line[s]]; G.nix[p.id] = { half: G.half, energy: p.energy, faced: p.faced }; paint('line'); },
  sug(v) { const i = v.indexOf(':'); G.m.setLine(G.user, v.slice(0, i), v.slice(i + 1)); paint(); },
  tac(v) { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1), T = U().tac; if (k === 'help') setHelper(T, x); else if (k === 'focus') { const off = T.focus === x; T.focus = off ? 'alle' : x; T.call = off ? 0 : 3; } else if (T[k] !== x) { if (G.started) changed(k, T[k], x); T[k] = x; } paint(); },
  tip() { const t = G.tip; G.tip = null; G.coach = null; if (!t) return paint(); if (t.rat) return act.rat(...t.rat); if (t.duo) G.m.setDuo(G.user, ...t.duo); else if (t.sub) G.m.setLine(G.user, ...t.sub); else act.tac(`${t.k}:${t.v}`); paint(); }, tipx() { G.coach = G.tip = null; paint(); },
  ans(v) { const f = G.answer; if (f) f(v); },
};
// Umstellung für den Bericht merken. Wer im selben Angriff zweimal tippt, hat nur einmal umgestellt
function note(g, k, from, to) { const n = g.logN || 0, L = g.R.marks, i = L.findIndex(q => q.art === 'um' && q.k === k && q.n === n), was = i < 0 ? from : L[i].from; if (i >= 0) L.splice(i, 1); if (was !== to) L.push({ art: 'um', t: g.t, k, from: was, to, n }); }
function changed(k, from, to) { G.change = { k, from, to, n: G.logN || 0 }; G.marks.push(G.t); note(G, k, from, to); G.tip = null; say(`${OPT_NAMES[k][to]}: Ich beobachte das und melde mich nach sechs Angriffen.`); }

// ---------- Ablauf ----------
const wait = (g, ms, tick) => new Promise(res => { let done = 0, last = performance.now(); const f = () => { if (G !== g) return; const now = performance.now(), halt = g.paused || halted(g) || !!g.pick || !!app.querySelector('.over'); sound.still(halt); if (!halt) done += Math.min(250, now - last) * g.speed; last = now; if (g.skip) done = ms; tick?.(Math.min(1, done / ms)); done >= ms ? res() : setTimeout(f, 40); }; f(); });
function ask(g, d) {
  if (g.skip) return Promise.resolve(d.ai); const talk = ['half', 'timeout'].includes(d.id);
  return new Promise(res => { g.answer = v => { g.answer = null; if (talk && v) g.said = d.id; if (G === g) shut(); res(v); }; over(`<h1>${esc(d.title)}</h1>${d.options.map((o, i) => `<button class="wahl hell" id="a${i}" data-act="ans" data-v="${esc(o.id)}"><b>${esc(o.label)}</b><span>${esc(o.hint || '')}</span></button>`).join('')}`); });
}
function react(g, e) {
  const m = g.m, T = m[e.side], O = m[e.side === 'home' ? 'away' : 'home'], mine = e.side === g.user;
  if (e.type === 'goal') { g.flow.push([e.t, e.score[0] - e.score[1]]); const own = mine && g.o.eigen?.[e.p?.id]; if (own?.first) { own.first = false; ruf(`ERSTES TOR: ${e.p.last}`, 'goal', T.look); g.feed.unshift({ t: e.t, x: `${e.side === 'home' ? 'Hallensprecher: ' : ''}Das erste Tor für ${e.p.name} ${e.p.last}, aus der eigenen Jugend!`, k: 'tipp', s: '' }); } else ruf(`TOR ${T.team.short}`, 'goal', T.look); sound.crowd(e.side === 'home' ? 'heimtor' : 'gasttor', g.speed); if (e.side === 'home') { const h = app.querySelector('.hall'); h.classList.remove('jubel'); void h.getBoundingClientRect(); h.classList.add('jubel'); } }
  else if (e.type === 'save') { ruf(`Gehalten: ${e.k.last}`, '', O.look); sound.crowd(e.side === 'home' ? 'gastparade' : 'parade', g.speed); } else if (e.type === 'miss' || e.type === 'block') sound.crowd(e.post ? 'pfosten' : e.side === 'home' ? 'heimfehl' : 'gastfehl', g.speed); if (e.type === 'two' || e.type === 'red') { g.pens.push({ side: e.side, name: e.p.last, until: e.t + 120 }); if (mine && hole()) g.hold = true; ruf(`${e.blue ? 'Rote und Blaue Karte' : e.type === 'red' ? 'Rote Karte' : '2 Minuten'}: ${e.p.last}`); sound.whistle(2); }
  else if (e.type === 'timeout') { if (mine) g.marks.push(e.t); ruf(`Auszeit ${T.team.short}`); sound.whistle(1); } else if (e.type === 'start') sound.whistle(1); else if (e.type === 'half' || e.type === 'end') { ruf(e.type === 'half' ? 'Halbzeit' : 'Abpfiff'); sound.siren(); }
  hear(g, e, mine); sound.scene(scene(g, e));
  // Angriffe zählen erst, wenn ihr Ergebnis auf dem Schirm war
  const n = m.log.length; g.logN = ['goal', 'save', 'miss', 'block', 'turnover'].includes(e.type) ? n : Math.max(0, n - 1);
  const v = g.change && verdict(seen(), g.user, g.change, g.change.again ? 15 : 6);
  if (v) { const text = `${g.change.again ? 'Zwischenbilanz' : 'Erster Eindruck'}. ${v}`; g.tip = null; g.tipAt = e.t + 120; say(text); g.feed.unshift({ t: e.t, x: `Co-Trainer: ${text}`, k: 'tipp', s: '' }); if (g.change.again) g.change = null; else g.change.again = true; }
  else if (answer(g, e)) g.tipAt = e.t + 90;
  else if (!m[g.user].tac.quiet && !m[g.user].tac.auto && remind(g, e.t)) g.tipAt = e.t + 150;
  else if (e.t >= g.tipAt && !g.change && !m[g.user].tac.quiet && e.type !== 'end') { const t = tip(m, g.user, seen(), g.told); if (t) { g.told.add(t.id); g.tip = t; g.tipAt = e.t + 300; say(t.text, t.label); } else if (g.coach && e.t > g.tipAt) { g.tip = g.coach = null; } }
}
// Ansprachen merken: Was sie gebracht haben, meldet der Co-Trainer erst, wenn er es sehen konnte
function hear(g, e, mine) {
  if (!['talk', 'timeout'].includes(e.type) || !mine || !g.said) return; g.said = null; const half = e.type === 'talk', c = { what: half ? 'half' : 'timeout', v: half ? e.talk : e.call, worked: e.worked, d: e.d, t: e.t, n: half ? g.m.log.length : g.m.log.length - 1 };
  if (half && Math.random() > .45 - .08 * (g.o.co ?? 2)) c.text = spoke([], g.user, c, true); if (half) { g.tip = null; g.tipAt = e.t + 120; say(c.text || unclear); } g.calls.push(c);
}
function answer(g, e) { const c = g.calls.find(x => !x.text), t = c && spoke(seen(), g.user, c); if (!t) return false; c.text = t; g.tip = null; const x = `${c.what === 'half' ? 'Nachtrag zur Halbzeit. ' : ''}${t}`; say(x); g.feed.unshift({ t: e.t, x: `Co-Trainer: ${x}`, k: 'tipp', s: '' }); return true; }
// Lage für den Klangteppich, immer aus Sicht der Halle
function scene(g, e) {
  const m = g.m, H = m.home, A = m.away, d = g.score[0] - g.score[1], out = k => live(k).length; if (['half', 'end', 'timeout'].includes(e.type)) return 'pause';
  return g.t > 3300 && Math.abs(d) <= 2 ? 'schluss' : out('home') > out('away') ? 'unter' : H.run >= 3 ? 'lauf' : A.run >= 3 ? 'gast' : g.t > 2400 && d <= -6 ? 'hinten' : g.t > 2400 && d >= 6 ? 'vorn' : 'ruhig';
}
const crowdSound = g => { const v = g.o.venue || {}; sound.hall({ fill: v.fill ?? .8, gate: v.gate ?? 1500, show: (v.licht || 0) + (v.anz || 0), guests: g.user === 'away' && v.support ? 1.5 : 1 }); };
// Rechtzeitig vor der Grenze erinnern, falls sonst eine Auszeit verfällt
function remind(g, t) {
  const S = g.m[g.user], first = t >= 1380 && t < 1740 && S.timeouts === 3 && !S.toHalf, late = t >= LATE - 360 && t < LATE - 30 && Math.min(S.timeouts, 2 - S.toHalf) === 2, k = first ? 'to1' : 'to2'; if (S.wantTO || !(first || late) || g.told.has(k)) return false;
  g.told.add(k); g.tip = null; say(first ? 'Du hast noch alle drei Auszeiten. In der zweiten Halbzeit sind nur zwei erlaubt, eine würde verfallen.' : 'Du hast noch zwei Auszeiten. Ab Minute 55 ist nur noch eine erlaubt, die andere würde verfallen.'); return true;
}
// Pässe nach echter Zeit, damit es auch bei hohem Tempo ruhig bleibt
const NEXT = ['LA', 'RL', 'RM', 'RR', 'RA'];
function pass(g) {
  const now = performance.now(); if (g.skip || g.paused || halted(g) || g.pick || app.querySelector('.over') || now - g.passAt < 430) return; g.passAt = now;
  const on = g.m.field(g.m[g.att]).map(e => e[0]), L = NEXT.filter(s => on.includes(s)), i = L.indexOf(holder()), o = i < 0 ? [L[L.length >> 1]] : [L[i - 1], L[i + 1], Math.random() < .3 && on.includes('KR') && i > 0 && i < L.length - 1 && 'KR'].filter(Boolean); if (o.length) give(g.m, g.att, o[Math.floor(Math.random() * o.length)], g.pick);
}
async function loop(g) {
  const m = g.m, it = m.play(); let x = it.next();
  const run = async (t, play) => { const from = g.t; if (t > from) await wait(g, (t - from) / 3600 * CLOCK_MS, f => { g.t = from + (t - from) * f; if (play) pass(g); const u = $('uhr'); if (u && !g.skip) { u.firstChild.textContent = clock(g.t); for (const b of app.querySelectorAll('[data-pen]')) { const n = +b.dataset.pen; if (n <= g.t) { paint('led'); break; } b.textContent = clock(Math.ceil(n - g.t)); } } }); g.t = Math.max(from, t); };
  while (!x.done) {
    if (G !== g) return; const e = x.value;
    if (e.kind === 'decision') { if (!g.skip) { await run(e.t); await wait(g, 200); } x = it.next(await ask(g, e)); paint(); continue; }
    record(g.R, e, m.log.length); const tags = g.dir.judge(e), lines = tags && sceneLines(e, tags, m, g.bag), text = tickerLine(e, m), res = ['goal', 'save', 'miss', 'block'].includes(e.type) ? e.type : null, sv = e.how === 'sieben' ? { p: e.p, k: e.k } : null, slot = e.slot || e.p?.pos, shot = up => { if (sv && !up) sound.scene(e.side === 'home' ? 'sieben' : 'sieben2', true); give(m, e.side, slot, g.pick, up, sv); };
    const show = () => { g.score = e.score; g.t = Math.max(g.t, e.t); if (res || e.type === 'turnover') release(m, e.side, res || 'lost', g.pick); react(g, e); if (text) g.feed.unshift({ t: e.t, x: text, k: e.type === 'goal' ? 'goal' : '', s: e.type === 'goal' ? `${e.score[0]}:${e.score[1]}` : '' }); paint(); };
    if (lines) g.scenes.push({ e, text });
    if (g.skip) { hear(g, e, e.side === g.user); g.score = e.score; g.t = e.t; if (e.type === 'goal') g.flow.push([e.t, e.score[0] - e.score[1]]); x = it.next(); continue; }
    const att = ['yellow', 'two', 'red'].includes(e.type) ? (e.side === 'home' ? 'away' : 'home') : e.side || g.att; if (e.half === 2 && g.half === 1) { g.half = 2; setHalf(2); ruf('Seitenwechsel'); }
    g.att = att; g.passAt = performance.now(); give(m, att, 'RM', g.pick); if (Object.keys(m[g.user].duo).length) paint('line', 'bench'); await run(e.t, e.how !== 'konter' && !['start', 'half', 'end', 'timeout', 'talk'].includes(e.type)); if (G !== g) return;
    if (lines) {
      g.say = []; let hit = false;
      for (const [i, l] of lines.entries()) {
        const ms = Math.max(lineMs(l.text), l.hit && e.type === 'goal' ? 750 * g.speed : 0), act_ = !l.hit && !hit && e.p && res, last = act_ && lines[i + 1]?.hit; let up = false;
        g.say.push(l.text); if (l.hit) { hit = true; show(); } else { if (act_ && (sv || e.how === 'konter' || e.how === 'leer')) shot(false); paint('say'); }
        // erst kreist der Ball, kurz vor der Auflösung holt der Schütze aus
        await wait(g, ms, f => { if (!act_ || up || g.skip) return; if (last && ms * (1 - f) / g.speed < 750) { up = true; shot(true); if (sv) sound.whistle(1); } else if (!sv && e.how !== 'konter' && e.how !== 'leer') pass(g); }); if (G !== g) return;
      }
      if (!hit) show(); g.say = [];
    } else { if (sv) { shot(false); await wait(g, Math.max(700, 600 * g.speed)); if (G !== g) return; sound.whistle(1); shot(true); await wait(g, Math.max(300, 250 * g.speed)); } else if (res && res !== 'block') { shot(true); await wait(g, 260); } g.say = res === 'goal' || ['two', 'red', 'timeout', 'half'].includes(e.type) ? [text] : []; show(); await wait(g, e.type === 'goal' ? Math.max(GOAL_MS, 700 * g.speed) : e.type === 'save' ? 420 : 120); }
    if (e.type === 'end') { g.over = true; if (!g.skip) E.premix(ending(g)); paint(); await wait(g, 1500); }
    // Nach der Ansprache wartet das Spiel: Zeit zum Wechseln, bevor der nächste Angriff berechnet wird
    if (e.type === 'talk' && !g.skip && !m[g.user].tac.auto) { g.half = 2; setHalf(2); g.kick = g.paused = true; g.say = ['Gleich geht es weiter. Wer spielt in der zweiten Halbzeit?']; paint(); await wait(g, 1); }
    if (G !== g) return; x = it.next();
  }
  if (G === g) report(g);
}

// Unentschieden: Ist der Punkt gewonnen oder verloren? Einmal berechnet, für Szene, Zeitung und Presse
const punktwert = g => (g.punkt ||= beide(g.R, g.exp.n));
// Welche Szene zum Ergebnis passt. Ein Sieg durch ein Tor in der letzten Minute zählt wie ein Derbysieg
function ending(g) {
  const us = g.user === 'home' ? 1 : -1, d = (g.m.home.score - g.m.away.score) * us, turn = g.flow.findLastIndex(f => f[1] * us <= 0) + 1; if (d < 0) return 'nieder'; if (!d) { const a = punktwert(g).wir.art; return a === 'normal' ? 'remis' : `remis_${a}${us < 0 ? '_aus' : ''}`; } if (us < 0) return 'aus';
  return g.m.derby === 2 || g.flow[turn]?.[0] >= 3540 ? 'derby' : 'sieg';
}
// ---------- Spielbericht ----------
async function report(g) {
  const m = g.m, H = m.home, A = m.away, S = m[g.user], O = m[g.user === 'home' ? 'away' : 'home'], o = g.o, v = o.venue || {}, R = Object.assign(g.R, { gate: v.gate, fill: v.fill, exp: g.exp.n, seed: g.seed, calls: g.calls, ...(H.score === A.score ? { remis: punktwert(g).wir } : {}) }), a = artikel(R), n = { ...headline(m), lead: [...a.saetze, a.zusatz].filter(Boolean).join(' '), kurz: a.saetze[0] }; if (m.derby !== 2 || R.remis) n.title = a.titel; if (R.remis) { m.punkt = { art: R.remis.art, why: R.remis.why }; n.quote = { gut: 'Dieser Punkt fühlt sich an wie zwei.', schlecht: 'Fragen Sie mich heute lieber nicht nach dem Punkt.' }[R.remis.art] || n.quote; }
  // Notenschnitt vor diesem Spiel, erst ab drei Noten aussagekräftig
  const avg = Object.fromEntries([...H.players, ...A.players].filter(p => (p.s?.graded ?? p.s?.games) > 2).map(p => [p.id, schnitt(p.s)])), u = { team: 'wir', p: null, sel: null }; o.done?.(m, n); // erst verbuchen und sichern, dann zeigen
  G = null; document.onkeydown = null; onSize(null); app.onclick = null; let view = 'bericht';
  // Ein Aufstieg oder eine Meisterschaft wird immer gefeiert, alles andere nur, wer das Spiel verfolgt hat
  const fest = o.fest?.(); if (E.scenes.on && (fest || (!g.skip && !o.quick))) { if (g.skip) crowdSound(g); await E.play(fest ? 'aufstieg' : ending(g), { m, user: g.user, venue: o.venue, fest, geg: H.score === A.score ? punktwert(g).die.art : undefined }); } sound.hall(null, 2.5);
  const pct = v => Math.round(v * 100), total = X => X.players.reduce((s, p) => s + p.faced, 0) || 1;
  for (const c of g.calls) c.text ||= spoke(m.log, g.user, c, true); const kapt = story(m, g.user), why = reason(m, g.user), goals = X => [`${X.score}/${X.st.shots}`, X.score / (X.st.shots || 1)], s7 = X => [X.st.seven ? `${X.st.sevenGoals}/${X.st.seven}` : '–', X.st.seven ? X.st.sevenGoals / X.st.seven : 0], off = (X, Y) => X.st.shots - X.score - Y.st.saves;
  // Name, Heim, Gast, besser ist: 1 mehr, -1 weniger, 0 egal. [Text, Wert], wenn beides verschieden ist
  const stats = [['Angriffe', H.st.poss, A.st.poss, 0], ['Tore/Würfe', goals(H), goals(A), 1], ['Wurfquote in Prozent', pct(H.score / (H.st.shots || 1)), pct(A.score / (A.st.shots || 1)), 1], ['Vorbei oder geblockt', off(H, A), off(A, H), -1], ['Zweite Chancen', H.st.second, A.st.second, 1], ['Siebenmeter', s7(H), s7(A), 1], ['Paraden', H.st.saves, A.st.saves, 1], ['Paradenquote in Prozent', pct(H.st.saves / total(H)), pct(A.st.saves / total(A)), 1], ['Ballverluste', H.st.turnovers, A.st.turnovers, -1], ['Gegenstoßtore', H.st.konter, A.st.konter, 1], ['Tore in Überzahl', H.st.power, A.st.power, 1], ['Zeitstrafen', H.st.two, A.st.two, -1]];
  // Nach dem Abpfiff wartet manchmal ein Mikrofon
  const mikro = () => { const q = o.mic?.(); return !q ? '' : `<div class="mikro"><svg viewBox="0 0 40 64" aria-hidden="true"><path d="M15 30H25L22 62H18Z" fill="#33363d" stroke="#1b1315" stroke-width="2"/><path d="M8 24H32V34H8Z" fill="#d8261c" stroke="#1b1315" stroke-width="2"/><circle cx="20" cy="14" r="12" fill="#8d969c" stroke="#1b1315" stroke-width="2"/></svg><div><p><b>Das Hallen-Echo fragt:</b> „${esc(q.q)}“</p>${q.v ? `<p>${q.say ? `Deine Antwort: „${esc(q.say)}“ So steht es am Sonntag in der Zeitung.` : q.v === 'co' ? 'Dein Co-Trainer übernimmt das Gespräch.' : 'Du gehst wortlos in die Kabine.'}</p>` : `<div class="antw">${Object.entries(q.a).map(([k, t]) => `<button class="wahl" id="mi-${k}" data-act="mic" data-v="${k}"><b>„${esc(t)}“</b></button>`).join('')}${Object.entries(WAYS).map(([k, t]) => `<button class="wahl leise" id="mi-${k}" data-act="mic" data-v="${k}"><b>${t}</b></button>`).join('')}</div>`}</div></div>`; };
  const V = {
    bericht: () => `<div class="split zeitg"><div class="blatt">${mikro()}<article class="bar"><p class="mast"><b>Hallen-Echo</b><span>Der Spielbericht</span></p><h1>${esc(n.title)}</h1><p class="unter">${esc(H.team.short)} gegen ${esc(A.team.short)} ${H.score}:${A.score} (${a.V.hts.join(':')})</p><p class="btx">${esc(n.lead)}</p><p class="zitat">„${esc(n.quote)}“<span>Der Trainer von ${esc(S.team.short)}</span></p></article><div class="woran"><b>Co-Trainer:</b> ${esc(why)}${kapt ? ` ${esc(kapt)}` : ''}<small>Vor dem Spiel: ${esc(g.exp.text)}</small></div></div>
      <aside class="akte">${v.gate ? `<div class="zus"><b>${num(v.gate)}</b><span>Zuschauer${v.fill ? `, ${Math.round(v.fill * 100)} % der Plätze` : ''}</span><i><em style="width:${(v.fill ?? 0) * 100}%"></em></i></div>` : ''}${g.calls.length ? `<h2>Deine Ansprachen</h2><ul class="anspr">${g.calls.map(c => `<li><b>${c.what === 'half' ? 'Halbzeit' : `${Math.ceil(c.t / 60)}. Minute`}: ${SPEECH[c.v]}</b>${esc(c.text)}</li>`).join('')}</ul>` : ''}<h2>Szenen des Spiels</h2><ul class="sz">${g.scenes.map(({ e, text }) => `<li class="${e.type === 'goal' ? 'goal' : ''}"><span>${clock(e.t)}</span><span>${esc(text)}</span><b>${e.score.join(':')}</b></li>`).join('')}</ul></aside></div>`,
    zahlen: () => `<div class="blatt"><p class="woran"><b>Co-Trainer:</b> ${esc(why)}</p><div class="duelle">${stats.map(([l, a, b, w]) => { const [ta, x] = [a].flat().length > 1 ? a : [a, a], [tb, y] = [b].flat().length > 1 ? b : [b, b], top = (x - y) * w; return `<div><b class="${top > 0 ? 'top' : ''}">${ta}</b><div><span>${l}</span><i style="--l:${x + y ? x / (x + y) * 100 : 50}%"></i></div><b class="${top < 0 ? 'top' : ''}">${tb}</b></div>`; }).join('')}</div></div>`,
    noten: () => {
      const X = u.team === 'wir' ? S : O, L = [...reihe(X), ...ohne(X).map(y => [y, null])], top = held(X), low = schwach(X), p = L.find(x => x[0].id === u.p)?.[0] || top, q = grade(p), av = avg[p.id], de = x => String(x).replace('.', ','), pf = (x, y) => (y === undefined ? '' : y - x >= .6 ? '<span class="pf auf" title="besser als sonst">▲</span>' : y - x <= -.6 ? '<span class="pf ab" title="schlechter als sonst">▼</span>' : '<span class="pf" title="wie sonst">●</span>');
      return `<div class="split"><div class="liste"><div class="chips wt" role="group" aria-label="Mannschaft">${[['wir', S], ['die', O]].map(([k, x]) => `<button id="t-${k}" data-act="team" data-v="${k}" aria-pressed="${u.team === k}">${esc(x.team.short)}</button>`).join('')}</div><div class="scr" data-keep="noten"><table><thead><tr>${['Note', 'Name', 'Pos.', 'Tore/Würfe', 'Gehalten', 'Vorlagen', 'Minuten', 'Kraft am Ende'].map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${L.map(([y, w]) => `<tr id="p-${esc(y.id)}" tabindex="0" data-act="spieler" data-v="${esc(y.id)}" class="${y === p ? 'cur' : ''}${w ? '' : ' ohne'}"><td>${w ? `<b class="nt n${Math.round(w)}">${de(w)}</b>${pf(w, avg[y.id])}` : '<b class="nt n0" title="ohne Note">–</b>'}</td><td><b>${esc(y.last)}</b>${y === top ? '<i class="orden" title="Bester Spieler">★</i>' : ''}${y.red ? '<i class="rk" title="Rote Karte"></i>' : ''}</td><td>${y.pos}</td><td>${y.shots ? `${y.goals}/${y.shots}` : ''}</td><td>${y.faced ? `${y.saves}/${y.faced}` : ''}</td><td>${y.ast || ''}</td><td>${Math.round(y.sec / 60)}</td><td><span class="en"><i class="${level(y.energy)}" style="width:${y.energy}%"></i></span></td></tr>`).join('')}</tbody></table></div></div>
        <aside class="akte nak"><div class="buehne"><svg viewBox="-140 -150 280 172" aria-hidden="true"><path d="M-140 -30H140V26H-140Z" fill="#2b87c2"/><path d="M-140 -30H140" stroke="#fff" stroke-width="3"/>${man(p, X.look, { pose: p === top ? 'jubel' : p === low || p.pos === 'TW' ? 'ruhe' : 'lauf' })}</svg><strong class="n${Math.round(q || 0)}">${q ? de(q) : '–'}</strong></div><div><h1>${esc(p.name)} ${esc(p.last)}</h1><p>${POS_NAME[p.pos]}, ${p.age} Jahre</p></div>${p === top ? `<p class="bti gold">Bester Spieler bei ${esc(X.team.short)}</p>` : p === low ? '<p class="bti grau">Kein guter Tag</p>' : ''}<ul class="bgr">${(q ? grund(p) : kurz(p)).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${av === undefined || !q ? '' : `<p class="schnitt">${Math.abs(av - q) < .6 ? 'So wie meistens' : q < av ? 'Besser als sonst' : 'Schlechter als sonst'}, sein Schnitt in dieser Saison war bisher ${de(av.toFixed(1))}.</p>`}</aside></div>`;
    },
    taktik: () => {
      const pt = u.sel && punkt(R, u.sel);
      return `<div class="bt"><section><h2>Spielverlauf<small>Nach oben führt ${esc(S.team.short)}, nach unten ${esc(O.team.short)}</small></h2><div id="kv"></div></section><section class="bu"><div class="bf">${wurfbild(R, u.sel)}</div><div class="bz">${pt ? `<h2>${esc(pt[0])}</h2>${pt[1].map(t => `<p>${esc(t)}</p>`).join('')}<button class="knopf" id="zu" data-act="zu">Zurück zum Fazit</button>` : `<h2>Fazit des Co-Trainers</h2>${fazit(R).map(t => `<p>${esc(t)}</p>`).join('')}<p class="tippe">${eingriffe(R).length ? 'Tippe auf eine Zahl oben, um zu sehen, was dein Eingriff gebracht hat.' : 'Du hast in diesem Spiel nichts umgestellt.'} Im Feld zeigt jeder Kreis, wer von dort geworfen hat.</p><p class="leg"><i class="g"></i>mehr Treffer als üblich<i class="b"></i>weniger</p>`}</div></section></div>`;
    },
  };
  const draw = () => {
    const was = app.querySelector('[data-keep]')?.scrollTop;
    app.className = 'v-brett'; app.innerHTML = `${hall({ day: 5, ...o.venue, owner: H.team, score: [H.score, A.score, A.team.short] })}<header class="tafel gross ende"><div class="led">${side(H.team)}<strong>${H.score}</strong><time>Ende</time><strong>${A.score}</strong>${side(A.team, 1)}</div></header>
      <main class="brett">${tabs('Spielbericht', { bericht: 'Bericht', zahlen: 'Statistik', noten: 'Noten', taktik: 'Taktik' }, view)}<div class="inhalt">${V[view]()}</div></main><nav class="leiste">${o.again ? '<button id="nochmal" data-act="again">Noch einmal</button><button id="rueck" data-act="back">Rückspiel</button>' : ''}<i></i><button class="weiter" id="weiter" data-act="next"><b>Weiter</b><span>${o.again ? 'Zum Startbildschirm' : 'Sonntag: Ergebnisse'}</span></button></nav>`;
    const kv = $('kv'); if (kv) kv.innerHTML = kurve(R, kv.clientWidth, u.sel); const k = app.querySelector('[data-keep]'); if (k && was) k.scrollTop = was;
  };
  const tap = b => { const { act: k, v: x } = b.dataset; if (k === 'team') { u.team = x; u.p = null; } else if (k === 'spieler') u.p = x; else if (k === 'wahl') u.sel = u.sel === x ? null : x; else if (k === 'zu') u.sel = null; else return false; draw(); refocus(b.id); return true; };
  document.onkeydown = e => { const b = [' ', 'Enter'].includes(e.key) && e.target.closest?.('tr[data-act],g[data-act]'); if (b) { e.preventDefault(); tap(b); } }; onSize(() => { if (view === 'taktik') draw(); });
  app.onclick = e => { const b = e.target.closest('[data-act]'); if (!b || tap(b)) return; const k = b.dataset.act; if (['again', 'back', 'next'].includes(k)) { document.onkeydown = null; onSize(null); } if (k === 'sub') { view = b.dataset.v; draw(); refocus(b.id); } else if (k === 'mic') { o.speak(b.dataset.v); draw(); refocus('weiter'); } else if (k === 'again') o.again(); else if (k === 'back') o.back(); else if (k === 'next') o.next(); };
  draw(); refocus('weiter');
}
