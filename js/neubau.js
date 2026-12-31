// Neubau einer Arena: Planung, Finanzierung, Baufortschritt, Umzug und Hallenname. Ohne Oberfläche.
// S.hall.neu ist die Baustelle, S.arena die fertige Arena, S.hall.loan der Kredit, S.hall.title der verkaufte Name.
import { makeRng } from './rng.js';
import { mine, upLevel, crowdFor, work, next } from './season.js';
import { cheer } from './fans.js';
const r1000 = v => Math.round(v / 1000) * 1000, r10 = v => Math.round(v / 10) * 10, eur = v => `${Math.round(v).toLocaleString('de-DE')} €`;
export const SIZES = { klein: { name: 'Kompakt', cap: 4000, price: 850000, weeks: 26, care: 1100, f: 1 }, mittel: { name: 'Groß', cap: 6000, price: 1400000, weeks: 32, care: 1900, f: 1.2 }, gross: { name: 'Riesig', cap: 8500, price: 2300000, weeks: 38, care: 3000, f: 1.4 } };
export const KINDS = { kessel: { name: 'Hexenkessel', x: 'Steile Ränge und drei Stehblöcke. Hier hat jeder Gegner Respekt, der Heimvorteil ist besonders groß.' }, komfort: { name: 'Komfort', x: 'Breite Sitze und viele Logen. Es kommen 5 % mehr Zuschauer, und die VIP-Gäste bringen 60 % mehr.' }, mehrzweck: { name: 'Mehrzweckhalle', x: 'Konzerte und Messen bringen an jedem Spieltag Miete, und die Stadt gibt mehr dazu.' } };
export const LOANS = { ohne: ['Ohne', 0], halb: ['Ein Drittel', 1 / 3], voll: ['Zwei Drittel', 2 / 3] }, INTEREST = .12, TERM = 102; // rund drei Spielzeiten
const RENT = { klein: 900, mittel: 1400, gross: 2000 }, STOP = ['halle', 'steh', 'ambiente', 'anzeige', 'licht'];
export const stopped = (S, k) => !!S.hall?.neu && STOP.includes(k); // was der Neubau ohnehin ersetzt
export function needs(S) {
  const busy = STOP.some(k => work(S, k)); return [{ t: 'Ihr spielt mindestens in der 2. Liga', ok: (S.level || 1) < 3 }, { t: 'Die alte Halle hat 2.500 Plätze oder drei Ausbauten der Sitztribüne', ok: mine(S).cap >= 2500 || upLevel(S, 'halle') >= 3 }, { t: 'Die Bauarbeiten in der alten Halle sind beendet', ok: !busy }];
}
export function plan(S, size, kind, loan) {
  const z = SIZES[size], give = r1000(z.price * (kind === 'mehrzweck' ? .38 : .3)), own = z.price - give, borrow = r1000(own * LOANS[loan][1]), rate = r10(borrow * (1 + INTEREST) / TERM); return { ...z, give, own, borrow, rate, pay: own - borrow };
}
// So sähe es am nächsten Heimspieltag in der neuen Arena aus
export const preview = (S, size, kind) => crowdFor({ ...S, teams: S.teams.map(t => (t.id === S.me ? { ...t, cap: SIZES[size].cap } : t)), up: ups(S, kind), arena: { size, kind } }, S.price, next(S)?.venue === 'home' ? undefined : null);
const ups = (S, kind) => { const u = S.up, m = (k, v) => Math.max(u[k] || 0, v); return { ...u, halle: 5, ambiente: 2, boden: m('boden', 1), anzeige: 2, licht: m('licht', 1), kabine: m('kabine', 2), anfahrt: m('anfahrt', 2), vip: m('vip', 1), steh: kind === 'kessel' ? 3 : m('steh', 1) }; };
export function start(S, size, kind, loan) {
  const p = plan(S, size, kind, loan); if (S.arena || S.hall.neu || S.over || needs(S).some(x => !x.ok) || S.money < p.pay) return null;
  S.money -= p.pay; S.ledger.push({ day: S.day, label: 'Neue Arena', sum: -p.pay }); if (p.borrow) S.hall.loan = { rate: p.rate, left: TERM }; S.hall.neu = { size, kind, left: p.weeks, total: p.weeks }; cheer(S, 3, 'Eine neue Arena wird gebaut'); S.rev++; return { msg: `Der Vertrag ist unterschrieben. In etwa ${p.weeks} Spieltagen steht die neue Arena.` };
}
export const share = S => { const n = S.hall.neu; return n ? 1 - n.left / n.total : S.arena ? 1 : 0; };
const PHASE = [[.12, 'Die Baugrube ist fertig', 'Jetzt wird das Fundament gegossen. Am Bauzaun stehen schon die ersten Neugierigen.'], [.4, 'Die Wände der Arena stehen', 'Von der Hauptstraße aus kann man sie schon sehen.'], [.7, 'Das Dach ist drauf', 'Ab jetzt wird innen gebaut: Tribünen, Kabinen und Technik.'], [.9, 'Der neue Hallenboden liegt', 'Der Platzwart hat ihn als Erster betreten, in Socken.']];
export function progress(S) { // nach jedem Spieltag; gibt Zeitungsmeldungen zurück
  const n = S.hall.neu; if (!n) return []; const a = share(S); n.left--; const b = share(S); if (n.left <= 0) return [move(S)];
  const p = PHASE.find(x => a < x[0] && b >= x[0]); if (!p) return []; const x = { t: p[1], x: p[2] }; S.hall.say = x; return [x];
}
function move(S) { // Umzug
  const { size, kind } = S.hall.neu, t = mine(S); S.up = ups(S, kind); t.cap = SIZES[size].cap; S.arena = { size, kind, year: S.year, first: true }; delete S.hall.neu; S.works = (S.works || []).filter(w => !STOP.includes(w.k)); cheer(S, 6, 'Umzug in die neue Arena'); names(S);
  const x = { t: 'Die neue Arena ist fertig!', x: `${t.cap.toLocaleString('de-DE')} Plätze, Videowürfel und neue Kabinen. Beim ersten Heimspiel dort wird es besonders voll. Drei Firmen wollen der Arena ihren Namen geben.` }; S.hall.say = x; return x;
}
export function site(S) { const x = S.hall.say; delete S.hall.say; return x ? { ...x, go: ['halle', 'neubau', 'Zur Arena'] } : null; }

// ---------- Wirkung ----------
const MARKET = { 1: 1, 2: .62, 3: .36 };
export const market = S => MARKET[S.level || 1] * (1600 + S.fans * 42 + (S.fan?.members || 0)); // mehr Handballfans gibt es im Umkreis kaum
export function draw(S, want) { // Nachfrage in der Arena: Fülle, Komfort und Grenze des Einzugsgebiets
  if (!S.arena) return want; const m = market(S), v = want * (S.arena.first ? 1.25 : 1) * (S.arena.kind === 'komfort' ? 1.05 : 1); return v <= m ? v : m + (v - m) * .12;
}
export const loud = S => (S.arena?.kind === 'kessel' ? .15 : 0), vipF = S => (S.arena?.kind === 'komfort' ? 1.6 : 1);
export const care = S => (S.arena ? SIZES[S.arena.size].care : 0);
export const rent = S => (S.arena?.kind === 'mehrzweck' ? RENT[S.arena.size] : 0);
export function money(S, i = 0) { const l = S.hall.loan, o = []; if (rent(S)) o.push(['Konzerte und Messen', rent(S)]); if (S.hall.title) o.push(['Hallenname', S.hall.title.fee]); if (l && l.left > i) o.push(['Kredit für die Arena', -l.rate]); return o; }
export function paid(S, gate) { const l = S.hall.loan; if (l && --l.left <= 0) delete S.hall.loan; if (gate && S.arena) delete S.arena.first; }

// ---------- Hallenname ----------
const TITLES = [['Brauerei Goldkrug', 'Goldkrug-Arena'], ['Stadtwerke', 'Stadtwerke-Arena'], ['Versicherung Sorglos', 'Sorglos-Arena'], ['Kaffeerösterei Mokk', 'Mokk-Dome'], ['Möbel Tannhuber', 'Tannhuber-Arena'], ['Radio Welle 9', 'Welle-9-Arena'], ['Autohaus Rasch', 'Rasch-Arena'], ['Baumarkt Nagelfest', 'Nagelfest-Arena'], ['Spedition Rollmann', 'Rollmann-Arena'], ['Küchen Herdmann', 'Herdmann-Arena']], FEE = { 1: 1500, 2: 900, 3: 450 };
function names(S) {
  const r = makeRng((S.seed + S.year * 3571 + S.day * 191) >>> 0), l = [...TITLES], f = FEE[S.level || 1] * SIZES[S.arena.size].f * (.7 + S.fans / 165);
  S.hall.names = [[1, 1.15], [3, 1], [5, .88]].map(([len, k]) => { const [firm, name] = l.splice(r.int(0, l.length - 1), 1)[0]; return { firm, name, len, fee: r10(f * k * r.range(.88, 1.12)) }; });
}
export function sell(S, i) { const o = S.hall.names?.[i]; if (!o || S.hall.title || !S.arena) return null; const t = mine(S); S.hall.title = { ...o, till: S.year + o.len - 1, old: t.hall }; t.hall = o.name; S.hall.names = []; cheer(S, -3, 'Der Hallenname ist verkauft'); S.rev++; return { msg: `Die Halle heißt jetzt ${o.name}. ${o.firm} zahlt ${eur(o.fee)} je Spieltag.` }; }
export function summer(S) { // S.year ist schon die neue Spielzeit
  const H = S.hall, out = [], t = mine(S); if (H.neu) { H.neu.left = Math.max(1, H.neu.left - 6); out.push('Den Sommer über ging es auf der Baustelle der Arena schnell voran.'); }
  if (H.title && H.title.till < S.year) { if (t.hall === H.title.name) t.hall = H.title.old; out.push(`Der Vertrag über den Hallennamen mit ${H.title.firm} ist ausgelaufen.`); delete H.title; } if (S.arena && !H.title) names(S); return out;
}
