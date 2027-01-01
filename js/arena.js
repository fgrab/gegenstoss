// Die Halle als Geschäft: Bereiche mit Stufen, Werbeflächen mit Verträgen, Imbiss, Stehplätze, Unterhalt. Ohne Oberfläche.
// Die Stufen stehen wie alle Ausbauten in S.up, die Verträge in S.hall.
import { makeRng } from './rng.js';
import { RULES, seatsNow, closed, SHUT, reg, table, weeks, work, lv, mine, upLevel, crowdFor, next } from './season.js';
import { cheer } from './fans.js';
import * as N from './neubau.js';
import { seats } from './abo.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r10 = v => Math.round(v / 10) * 10;
// Bereiche in der Reihenfolge der Anzeige, mit dem Namen jeder Stufe
export const PARTS = {
  halle: { name: 'Sitztribüne', steps: ['Grundausbau', '1. Ausbau', '2. Ausbau', '3. Ausbau', '4. Ausbau', '5. Ausbau'], care: 140 },
  steh: { name: 'Stehplätze', steps: ['Keine', 'Ein Block', 'Zwei Blöcke', 'Drei Blöcke'], care: 50 },
  banden: { name: 'Banden', steps: ['4 Flächen', '6 Flächen', '8 Flächen', 'LED, 12 Flächen'], care: 40 },
  boden: { name: 'Hallenboden', steps: ['Alter Turnhallenboden', 'Schwingboden', 'Profiboden'], care: 30 },
  anzeige: { name: 'Anzeige', steps: ['Klapptafel', 'LED-Tafel', 'Videowürfel'], care: 90 },
  kabine: { name: 'Kabinen', steps: ['Alt und eng', 'Renoviert', 'Mit Eisbad', 'Profibereich'], care: 60 },
  imbiss: { name: 'Imbiss', steps: ['Keiner', 'Kuchenstand', 'Imbissstand', 'Foyer mit Theken'], care: 0 },
  ambiente: { name: 'Gebäude', steps: ['Schulsporthalle', 'Sporthalle', 'Arena'], care: 150 },
  licht: { name: 'Licht und Ton', steps: ['Neonröhren', 'Scheinwerfer', 'Einlaufshow'], care: 60 },
  vip: { name: 'VIP-Bereich', steps: ['Keiner', 'VIP-Raum', 'Logen', 'Business-Klub'], care: 80 },
  laden: { name: 'Laden', steps: ['Klapptisch', 'Verkaufsstand', 'Fanladen'], care: 40 },
  anfahrt: { name: 'Anfahrt', steps: ['Schulparkplatz', 'Großer Parkplatz', 'Pendelbusse', 'Eigene Haltestelle'], care: 70 },
};
// Zwei Gruppen für die Anzeige
export const GROUPS = { bau: ['Halle', ['halle', 'steh', 'ambiente', 'boden', 'anzeige', 'licht', 'anfahrt']], geld: ['Geschäft', ['banden', 'vip', 'imbiss', 'laden']] };
export const KEYS = Object.keys(PARTS), STAND = 300; // Stehplätze je Block
// Boden: Wirkung je Stufe bei Heimspielen und die Farben zur Auswahl (Spielfeld, Torraum)
export const FLOOR = { drain: .035, hurt: .12 }, PLAY = { blau: ['Blau', '#2b87c2'], nacht: ['Dunkelblau', '#24558f'], gruen: ['Grün', '#3a8f62'], grau: ['Grau', '#7d8a98'], lila: ['Violett', '#6d58a6'], holz: ['Holz', '#c79a62'] }, ZONE = { orange: ['Orange', '#ea7a3c'], gelb: ['Gelb', '#e0b033'], rot: ['Rot', '#c8413a'], hell: ['Hellblau', '#66b4dc'], gruen: ['Grün', '#56a568'], nacht: ['Dunkelblau', '#1f3f73'] };
export function paint(S, k, v) { if (!upLevel(S, 'boden') || !(k === 'play' ? PLAY : ZONE)[v]) return false; S.hall.floor = { play: 'blau', zone: 'orange', ...S.hall.floor, [k]: v }; S.rev++; return true; }
const floor = S => { const f = S.hall?.floor || {}; return { boden: upLevel(S, 'boden'), play: PLAY[f.play || 'blau'][1], zone: ZONE[f.zone || 'orange'][1] }; };
const BASE = { 1: { boden: 1, halle: 0, steh: 0, banden: 2, anzeige: 1, kabine: 1, imbiss: 2, ambiente: 2, licht: 1, vip: 1, laden: 1, anfahrt: 2 }, 2: { boden: 0, halle: 0, steh: 0, banden: 1, anzeige: 1, kabine: 1, imbiss: 1, ambiente: 1, licht: 1, vip: 0, laden: 0, anfahrt: 1 }, 3: { boden: 0, halle: 0, steh: 0, banden: 0, anzeige: 0, kabine: 0, imbiss: 0, ambiente: 0, licht: 0, vip: 0, laden: 0, anfahrt: 0 } };
export const typical = (l, k) => BASE[l || 1][k];
export function init(S) {
  const b = S.own && S.year === 1 ? BASE[3] : BASE[S.level || 1]; for (const k of ['boden', 'steh', 'banden', 'anzeige', 'kabine', 'imbiss', 'licht', 'vip', 'laden']) S.up[k] ??= b[k]; S.up.anfahrt ??= LIMIT.findIndex(x => x >= mine(S).cap); // wer schon eine große Halle hat, ist auch gut erreichbar
  if (!S.hall) { S.hall = { ads: [], offers: [], auto: false, snack: 'normal', n: 1 }; const r = rng(S, 3); for (let i = 0; i < Math.ceil(slots(S, 'bande') / 2); i++) { const o = offer(S, r, 'bande'); if (o) S.hall.ads.push(sign(o, [6, 12, 17][i % 3])); } for (let i = 0; i < 3; i++) add(S, r); }
  tidy(S); return S;
}
// Unterhalt über das hinaus, was in dieser Liga üblich und in den laufenden Kosten enthalten ist
export const care = S => N.care(S) + Math.max(0, KEYS.reduce((n, k) => n + (S.arena && (k === 'halle' || k === 'ambiente') ? 0 : (upLevel(S, k) - BASE[S.level || 1][k]) * PARTS[k].care), 0));

// ---------- Plätze und Eintritt ----------
export const standing = S => upLevel(S, 'steh') * STAND;
export const STANDPRICE = .6;
export function take(S, all, p = S.price, ahead = 0) { const n = Math.max(0, all - seats(S)), c = seatsNow(S, ahead), st = standing(S), s = Math.min(st, Math.round(n * st / c), n); return Math.round(p * (n - s * (1 - STANDPRICE))); }
// Lautstärke zusätzlich zum Heimvorteil: volle Stehblöcke und eine gute Anzeige
export const loud = (S, n) => (upLevel(S, 'steh') * .1 + upLevel(S, 'anzeige') * .03 + upLevel(S, 'licht') * .08 + N.loud(S)) * n / mine(S).cap;

// ---------- Anfahrt ----------
export const LIMIT = [1200, 2200, 3600, Infinity]; // so viele kommen bequem, darüber bleiben 60 % zu Hause
export const reach = (S, n) => { const l = LIMIT[upLevel(S, 'anfahrt')]; return n <= l ? n : l + (n - l) * .4; };

// ---------- VIP-Bereich ----------
const SEATS = [0, 30, 70, 130], FEE_VIP = { 1: 70, 2: 50, 3: 35 };
export const vipPrice = S => FEE_VIP[S.level || 1];
export function vips(S, l = upLevel(S, 'vip')) { const n = S.teams.length, rank = S.results.length ? table(S).findIndex(t => t.id === S.me) / (n - 1) : .5; return Math.round(SEATS[l] * N.vipF(S) * clamp(.45 + S.fans / 200 + (.5 - rank) * .4, .3, 1)); }

// ---------- Auflagen der Liga ----------
// Ab der Rückrunde kostet jede offene Auflage bei jedem Heimspiel eine Strafe
const NEED = { 1: { cap: 1800, ambiente: 1, anzeige: 1, licht: 1, kabine: 1, vip: 1 }, 2: { cap: 1000, anzeige: 1, licht: 1 }, 3: {} }, FINE = { 1: 1800, 2: 900, 3: 0 };
export const fee = l => FINE[l || 1];
export function rules(S, l = S.level || 1) {
  const extra = (work(S, 'halle') ? 350 : 0) + (work(S, 'steh') ? STAND : 0); return Object.entries(NEED[l]).map(([k, v]) => { const cap = k === 'cap', now = cap ? mine(S).cap : upLevel(S, k), soon = S.hall.neu && k !== 'vip' && k !== 'kabine' ? 1e5 : cap ? extra : work(S, k) ? 1 : 0;
    return { k: cap ? 'halle' : k, t: cap ? `Mindestens ${v.toLocaleString('de-DE')} Plätze` : `${PARTS[k].name}: ${PARTS[k].steps[v]}`, ok: now >= v, soon: now < v && now + soon >= v }; });
}
export const open = (S, l) => rules(S, l).filter(x => !x.ok && !x.soon);
export const due = (S, d = S.day) => d >= reg(S) / 2;
export const fine = (S, d) => (due(S, d) ? open(S).length * FINE[S.level || 1] : 0);

// ---------- Imbiss ----------
export const SNACK = { fair: { name: 'Günstig', f: .7, up: .25 }, normal: { name: 'Normal', f: 1, up: 0 }, teuer: { name: 'Teuer', f: 1.3, up: -.4 } }, PER = [0, .8, 1.5, 2.4];
export const snacks = (S, n, k = S.hall.snack) => Math.round(n * PER[upLevel(S, 'imbiss')] * SNACK[k].f);
export function setSnack(S, k) { S.hall.snack = k; S.rev++; }

// ---------- Werbeflächen ----------
// k: bande oder tafel (Anzeige), fee: je Spieltag, left: Spieltage bis zum Ende
const FIRMS = ['Bäckerei Krumbiegel', 'Autohaus Rasch', 'Dachdecker Firstmann', 'Fahrschule Bremsig', 'Elektro Funke', 'Metzgerei Wurzbach', 'Gärtnerei Moosgrün', 'Optik Scharfblick', 'Stadtwerke', 'Malerbetrieb Klecksel', 'Reisebüro Fernweh', 'Getränke Prosch', 'Physio am Markt', 'Tischlerei Hobelmann', 'Eiscafé Venetia', 'Spedition Rollmann', 'Sanitär Tropf', 'Zahnarzt Dr. Beiß', 'Blumen Rosalie', 'Fitness Eisenhart', 'Pizzeria Da Gino', 'Hörgeräte Lausch', 'Brauerei Goldkrug', 'Friseur Schnittig', 'Baumarkt Nagelfest', 'Versicherung Sorglos', 'Kaffeerösterei Mokk', 'Uhren Taktgeber', 'Küchen Herdmann', 'Radio Welle 9'];
const FEE = { 1: 320, 2: 230, 3: 150 }, LEN = [[8, 1.12], [17, 1], [34, .9]], TAFEL = 2.4;
const rng = (S, salt) => makeRng((S.seed + S.year * 4447 + S.day * 6863 + salt * 977) >>> 0);
export const slots = (S, k) => (k === 'tafel' ? upLevel(S, 'anzeige') : [4, 6, 8, 12][upLevel(S, 'banden')]);
export const adsOf = (S, k) => S.hall.ads.filter(a => a.k === k), free = (S, k) => slots(S, k) - adsOf(S, k).length;
// Jeder Vertrag behält seinen Platz. Ältere Spielstände kennen noch keinen, sie bekommen den ersten freien
export function places(S, k) { const out = Array(slots(S, k)).fill(null), rest = []; for (const a of adsOf(S, k)) if (a.slot < out.length && !out[a.slot]) out[a.slot] = a; else rest.push(a); for (const a of rest) { const i = out.indexOf(null); if (i >= 0) { a.slot = i; out[i] = a; } } return out; }
export const income = S => S.hall.ads.reduce((n, a) => n + a.fee, 0);
const sign = (o, left = o.len) => ({ k: o.k, firm: o.firm, fee: o.fee, left });
export const usual = (S, k = 'bande') => r10(FEE[S.level || 1] * (k === 'tafel' ? TAFEL : 1) * (.7 + S.fans / 165)); // begeisterte Fans, höhere Preise
function offer(S, r, k) {
  const used = new Set([...S.hall.ads, ...S.hall.offers].map(x => x.firm)), l = FIRMS.filter(f => !used.has(f)); if (!l.length) return null;
  const [len, f] = r.pick(LEN); return { n: S.hall.n++, k, firm: r.pick(l), len, fee: Math.max(20, r10(usual(S, k) * f * r.range(.75, 1.25))), wait: 3 };
}
function add(S, r) { const open = ['bande', 'tafel'].filter(k => free(S, k) > 0), k = open.includes('tafel') && r.chance(.3) ? 'tafel' : open.includes('bande') ? 'bande' : open[0]; if (!k || S.hall.offers.length >= 5) return false; const o = offer(S, r, k); if (o) S.hall.offers.push(o); return !!o; }
export function accept(S, n, slot) { const o = S.hall.offers.find(x => x.n === n); if (!o || free(S, o.k) < 1) return null; S.hall.offers = S.hall.offers.filter(x => x !== o); if (places(S, o.k)[slot] !== null) slot = places(S, o.k).indexOf(null); S.hall.ads.push({ ...sign(o), slot }); const n0 = S.hall.offers.length; tidy(S); S.rev++; return { msg: `${o.firm} wirbt jetzt für ${o.fee} € je Spieltag.${n0 > S.hall.offers.length ? ` ${o.k === 'tafel' ? 'Die Anzeigetafel ist damit voll' : 'Damit sind alle Banden vergeben'}, die übrigen Angebote dafür verfallen.` : ''}` }; }
// Angebote ohne freie Fläche verschwinden sofort
function tidy(S) { S.hall.offers = S.hall.offers.filter(o => free(S, o.k) > 0); }
// Neue Angebote dieser Woche, die sich noch annehmen lassen
export const fresh = S => (S.hall.auto ? [] : S.hall.offers.filter(o => o.wait === 3 && free(S, o.k) > 0));
export function more(S, n) { // einmal nachverhandeln
  const o = S.hall.offers.find(x => x.n === n); if (!o || o.last) return null; const r = rng(S, 100 + n), high = o.fee > usual(S, o.k) * 1.1; S.rev++;
  if (r.chance(high ? .3 : .6)) { o.fee = r10(o.fee * 1.15); o.last = true; return { msg: `${o.firm} erhöht auf ${o.fee} €.` }; }
  if (r.chance(.4)) { S.hall.offers = S.hall.offers.filter(x => x !== o); return { msg: `${o.firm} zieht das Angebot zurück.` }; } o.last = true; return { msg: `${o.firm} bleibt bei ${o.fee} €.` };
}
export function reject(S, n) { S.hall.offers = S.hall.offers.filter(x => x.n !== n); S.rev++; }
export const CUT = .2; // Anteil der Agentur
function agency(S, r) { for (const k of ['tafel', 'bande']) while (free(S, k) > 0) { const o = offer(S, r, k); if (!o) return; S.hall.ads.push({ ...sign(o), fee: r10(usual(S, k) * (1 - CUT)) }); } }
export function setAuto(S, on) { S.hall.auto = on; if (on) { S.hall.offers = []; agency(S, rng(S, 7)); } S.rev++; }
export function tick(S) { // jeden Montag
  init(S); const H = S.hall, r = rng(S, 5); H.fresh = 0; if (H.auto) { agency(S, r); return; }
  H.offers = H.offers.filter(o => --o.wait > 0 && free(S, o.k) > 0); for (let i = 0; i < (S.day ? 2 : 3); i++) if (r.chance(.45 + S.fans / 250) && add(S, r)) H.fresh++;
}

// ---------- Spieltag ----------
export function matchday(S, gate) { // Einnahmen und Kosten; danach laufen Verträge ab
  const out = [], H = S.hall, ad = income(S), sn = gate ? snacks(S, gate) : 0, c = care(S); if (ad) out.push(['Werbeflächen', ad]); if (sn) out.push(['Imbiss', sn]); if (gate && vips(S)) out.push(['VIP-Gäste', vips(S) * vipPrice(S)]); out.push(...N.money(S)); N.paid(S, gate); if (gate && fine(S)) out.push(['Auflagen der Liga', -fine(S)]); if (c) out.push(['Unterhalt der Halle', -c]);
  if (gate) { const a = upLevel(S, 'anzeige') * .15, b = upLevel(S, 'imbiss') ? SNACK[H.snack].up : 0; if (a) cheer(S, a, PARTS.anzeige.steps[upLevel(S, 'anzeige')]); if (upLevel(S, 'licht')) cheer(S, upLevel(S, 'licht') * .12, PARTS.licht.steps[upLevel(S, 'licht')]); if (b) cheer(S, b, b > 0 ? 'Günstiger Imbiss' : 'Teurer Imbiss'); }
  for (const a of H.ads) a.left--; H.gone = H.ads.filter(a => a.left <= 0).map(a => a.firm); H.ads = H.ads.filter(a => a.left > 0); return out;
}
export function report(S) { const g = S.hall.gone || []; if (!g.length || S.hall.auto) return null; return { t: g.length > 1 ? `${g.length} Werbeverträge sind ausgelaufen` : `${g[0]} wirbt nicht mehr`, x: `${g.length > 1 ? `${g.join(', ')}. Die Flächen sind` : 'Der Vertrag ist ausgelaufen, die Fläche ist'} wieder frei.`, go: ['halle', 'werbung', 'Zu den Werbeflächen'] }; }
export const expect = (S, i) => S.hall.ads.reduce((n, a) => n + (a.left > i ? a.fee : 0), 0) - care(S) + N.money(S, i).reduce((n, x) => n + x[1], 0); // i Spieltage voraus, nur feste Verträge

// ---------- Aussehen und Wirkung ----------
export const gate = S => (next(S)?.venue === 'home' ? crowdFor(S) : crowdFor(S, S.price, null));
export const look = S => ({ ...floor(S), steh: upLevel(S, 'steh'), anz: upLevel(S, 'anzeige'), kab: upLevel(S, 'kabine'), imb: upLevel(S, 'imbiss'), licht: upLevel(S, 'licht'), vip: upLevel(S, 'vip'), laden: upLevel(S, 'laden'), led: upLevel(S, 'banden') === 3, boards: S.hall ? Array.from({ length: slots(S, 'bande') }, (_, i) => places(S, 'bande')[i]?.firm || '') : null, screen: S.hall ? places(S, 'tafel').filter(Boolean).map(a => a.firm) : [] });
export const other = l => ({ boden: l === 1 ? 1 : 0, steh: l === 3 ? 0 : 1, anz: l === 3 ? 0 : 1, kab: 3 - l, imb: 3 - l, licht: l === 3 ? 0 : 1, vip: l === 1 ? 1 : 0, laden: l === 1 ? 1 : 0, led: l === 1 });
export function gain(S, k) { // was die nächste Stufe bringt, in einem Satz mit Zahlen
  const n = gate(S), e = v => `${r10(v).toLocaleString('de-DE')} €`, l = upLevel(S, k), fill = n / mine(S).cap;
  return { halle: `Bei der jetzigen Auslastung etwa ${e(350 * fill * S.price)} mehr je Heimspiel.`, steh: `Bei der jetzigen Auslastung etwa ${e(STAND * fill * S.price * STANDPRICE)} mehr je Heimspiel.`,
    banden: `Neue Flächen bringen vermietet je etwa ${e(usual(S))} je Spieltag.`, anzeige: `Die zusätzliche Werbefläche bringt etwa ${e(usual(S, 'tafel'))} je Spieltag.`, imbiss: `Etwa ${e(n * (PER[l + 1] - PER[l]))} mehr je Heimspiel.`, ambiente: `Etwa ${e(n * .06 * S.price)} mehr je Heimspiel, solange Plätze frei sind.`, kabine: '', boden: '', licht: '',
    vip: l < 3 ? `Etwa ${e((vips(S, l + 1) - vips(S, l)) * vipPrice(S))} mehr je Heimspiel bei ${vipPrice(S)} € je Gast.` : '', laden: '', anfahrt: l < 3 ? (d => (d > 9 ? `Zum nächsten Heimspiel kämen etwa ${d.toLocaleString('de-DE')} Zuschauer mehr.` : `Im Moment kommen alle gut an. Eng wird es ab ${LIMIT[l].toLocaleString('de-DE')} Zuschauern.`))(gate({ ...S, up: { ...S.up, anfahrt: l + 1 } }) - n) : '' }[k];
}
