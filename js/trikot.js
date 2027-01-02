// Neue Trikots je Saison: Entwürfe, Abstimmung der Fans, Ausstatter und ein Sondertrikot. Ohne Oberfläche.
// S.shirt: zwei (Spielzeit, für die Auswärts- und Torwarttrikot festliegen), wahl (noch nicht festgelegt), set (schon einmal gewählt), from (Spieltag der Vorstellung, null = altes Trikot weitergetragen), done, hit (Beliebtheit), sup, pull, cost, own (eigener Entwurf), vote, old, sp (Sondertrikot)
import { makeRng } from './rng.js';
import { mine, lv, next, crowdFor } from './season.js';
import { cheer, isXmas, clear } from './fans.js';
import { kitOf, awayOf, dist, TW, GELB, KITS, HOSE } from './crest.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), eur = v => `${Math.round(v).toLocaleString('de-DE')} €`, r100 = v => Math.round(v / 100) * 100;
export const WEEKS = 3, STALE = .7; // so gut verkauft sich ein Trikot aus dem Vorjahr
export const seasonOf = y => `${2025 + y}/${String((26 + y) % 100).padStart(2, '0')}`;
export function init(S) { S.shirt ||= { set: false, from: 0, done: false, hit: 1, sup: 'kern', old: [], vote: null, sp: null }; return S; }
export const open = S => !S.over && !S.shirt.done && S.day < WEEKS;

// ---------- Entwürfe ----------
const hex = v => '#' + v.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join(''), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, f) => { const y = rgb(b); return hex(rgb(a).map((v, i) => v + (y[i] - v) * f)); };
const BOLD = ['#ff5a2e', '#19b8a6', '#f2d338', '#6a3fb5', '#e5669f', '#1b1d22'], apart = (a, l, d) => l.every(x => dist(a, x) >= d);
const year = S => makeRng((S.seed + S.year * 7717) >>> 0), pair = (a, b) => (dist(a, b) >= 90 ? b : dist(a, '#ffffff') >= dist(a, '#1b1d22') ? '#ffffff' : '#1b1d22');
export const swatches = t => [...new Set([t.color, t.ink, mix(t.color, '#101418', .4), '#ffffff', '#1b1d22', ...BOLD, '#2b6fd1', '#8fd14f', '#b9c0c8', mix(t.color, '#ffffff', .45)].map(x => x.toLowerCase()))].slice(0, 12);
export function drafts(S) {
  const t = mine(S), r = year(S), A = t.color, B = t.ink, now = S.shirt.last || kitOf(t), from = l => { const o = l.filter(p => p !== now.pat); return r.pick(o); };
  const deep = mix(A, '#101418', .4), odd = BOLD.filter(x => apart(x, [A, B, now.a], 110)), wild = odd.length ? r.pick(odd) : '#1b1d22';
  return { klassisch: { name: 'Klassisch', pat: from(['streifen', 'quer', 'aermel', 'halb', 'uni']), a: A, b: pair(A, B) }, modern: { name: 'Modern', pat: from(['spitze', 'ringel', 'schraeg', 'karo']), a: deep, b: pair(deep, dist(deep, A) >= 90 ? A : B), h: deep }, mutig: { name: 'Mutig', pat: from(Object.keys(KITS)), a: wild, b: pair(wild, A) }, eigen: { name: 'Eigener Entwurf', ...(S.shirt.own || { pat: from(['uni', 'schraeg']), a: A, b: pair(A, B) }) } };
}
// Die Hose zählt weder bei der Abstimmung noch beim Geschmack der Fans
const kit = d => ({ pat: d.pat, a: d.a, b: d.b, h: d.h || HOSE }), sig = d => `${d.pat}${d.a}${d.b}`.toLowerCase();
// Auswärts: getauschte Farben, hell, dunkel oder selbst entworfen
export function away(S) {
  const t = mine(S), A = t.color, B = t.ink, r = makeRng((S.seed + S.year * 9173) >>> 0), p = l => r.pick(l), hell = dist(B, '#ffffff') < 60 ? mix(A, '#ffffff', .72) : '#ffffff', D = drafts(S)[choice(S).k];
  return { tausch: { name: 'Getauscht', pat: D.pat, a: B, b: pair(B, A), h: B }, hell: { name: 'Hell', pat: p(['spitze', 'quer', 'aermel', 'schraeg']), a: hell, b: pair(hell, A), h: hell }, dunkel: { name: 'Dunkel', pat: p(['aermel', 'ringel', 'spitze', 'quer']), a: '#1b1d22', b: pair('#1b1d22', dist(A, '#1b1d22') >= 90 ? A : B), h: '#1b1d22' }, eigen: { name: 'Eigener', ...(S.shirt.own2 || { pat: 'streifen', a: '#ffffff', b: pair('#ffffff', A), h: HOSE }) } };
}
// Was gerade ausgesucht ist, bevor es festliegt: Heim, Auswärts, Torwart, Ausstatter
export const choice = S => (S.shirt.wahl ||= { k: 'klassisch', a: 'hell', tw: mine(S).tw || GELB, sup: 'kern' });
const OK = { k: ['klassisch', 'modern', 'mutig', 'eigen'], a: ['tausch', 'hell', 'dunkel', 'eigen'], tw: TW.map(x => x[0]), sup: ['zwirn', 'kern', 'blitz'] };
export const pick = (S, f, v) => { if (!OK[f].includes(v) || !(f === 'a' || f === 'tw' ? canFix(S) : open(S))) return; choice(S)[f] = v; S.rev++; };
// Auswärts- und Torwarttrikot liegen für eine Saison fest, auch wenn das Heimtrikot bleibt
export const canFix = S => !S.over && S.shirt.zwei !== S.year;
export function fix(S) { if (!canFix(S)) return null; const c = choice(S), t = mine(S); t.kit2 = kit(away(S)[c.a]); t.tw = c.tw; S.shirt.zwei = S.year; S.rev++; return { msg: 'Auswärts- und Torwarttrikot sind festgelegt.' }; }
// Der Verein, wie er nach der Wahl aussähe
export const preview = S => { const t = mine(S); return { ...t, kit: open(S) ? kit(drafts(S)[choice(S).k]) : t.kit, kit2: canFix(S) ? kit(away(S)[choice(S).a]) : awayOf(t), tw: canFix(S) ? choice(S).tw : t.tw || GELB }; };
// w: h (Heim) oder a (Auswärts), k: pat, a, b oder h
export function design(S, w, k, v) {
  if (!(w === 'a' ? canFix(S) : open(S) && !(S.shirt.vote && !S.shirt.vote.res)) || !['pat', 'a', 'b', 'h'].includes(k) || (k === 'pat' ? !Object.hasOwn(KITS, v) : !/^#[0-9a-f]{6}$/i.test(v))) return;
  const f = w === 'a' ? 'own2' : 'own'; S.shirt[f] = { ...kit((w === 'a' ? away(S) : drafts(S)).eigen), [k]: v }; S.rev++;
}

// ---------- Geschmack der Fans: Farben und Neuheit sieht man, das Muster zeigt erst die Abstimmung ----------
const colour = (S, d) => { const t = mine(S), n = Math.min(dist(d.a, t.color), dist(d.a, t.ink)); return n < 40 ? .3 : n < 130 ? .12 : makeRng((S.seed + S.year * 331 + rgb(d.a).reduce((a, v) => a * 5 + v, 0)) >>> 0).range(-.75, .45); };
const novel = (S, d) => { const o = S.shirt.last || kitOf(mine(S)); return sig(d) === sig(o) ? -.5 : d.pat === o.pat && dist(d.a, o.a) < 40 ? -.2 : 0; };
const taste = (S, d) => { const r = year(S), l = Object.fromEntries(Object.keys(KITS).map(k => [k, r.range(-.5, .5)])); return l[d.pat]; };
const plain = d => (dist(d.a, d.b) < 60 ? -.3 : 0); // Nummer kaum zu lesen
const score = (S, d) => clamp(colour(S, d) + novel(S, d) + taste(S, d) + plain(d), -1, 1);
export function hint(S, d) { // was man ohne Abstimmung weiß
  const t = mine(S), n = Math.min(dist(d.a, t.color), dist(d.a, t.ink)), o = [n < 40 ? 'Die Vereinsfarbe gefällt den Fans.' : n < 130 ? 'Die Farbe ist nah an euren Vereinsfarben, das geht für die meisten in Ordnung.' : 'Das sind nicht eure Vereinsfarben. Das kann begeistern oder richtig danebengehen.'];
  if (novel(S, d) <= -.5) o.push('Das ist das Trikot vom letzten Jahr.'); else if (novel(S, d)) o.push('Es sieht dem alten Trikot sehr ähnlich.'); if (plain(d)) o.push('Nummer und Muster sind kaum zu erkennen.'); return o.join(' ');
}
export const canVote = S => open(S) && !S.shirt.vote && S.day < WEEKS - 1;
export function vote(S) { if (!canVote(S)) return null; S.shirt.own = kit(drafts(S).eigen); S.shirt.vote = { day: S.day, ...(S.brk ? { w: S.brk } : {}), res: null }; S.rev++; return { msg: 'Die Abstimmung läuft. Am Montag steht das Ergebnis fest.' }; }
export function tick(S) { // montags: Ergebnis der Abstimmung
  init(S); delete S.shirt.news; const v = S.shirt.vote; if (!v || v.res || !open(S) || (S.day <= v.day && (v.w || 0) === (S.brk || 0))) return; const D = drafts(S), w = Object.entries(D).map(([k, d]) => [k, Math.exp(score(S, d) * 1.8), sig(d)]), sum = w.reduce((a, x) => a + x[1], 0);
  v.res = Object.fromEntries(w.map(([k, x, s]) => [k, { pct: Math.round(x / sum * 100), s }])); const top = Object.entries(v.res).sort((a, b) => b[1].pct - a[1].pct)[0]; v.top = top[1].s;
  S.shirt.news = { t: 'Die Fans haben über das neue Trikot abgestimmt', x: `Vorn liegt „${D[top[0]].name}“ mit ${top[1].pct}\u00a0% der Stimmen. Jetzt musst du es noch vorstellen.` };
}
export const pct = (S, k, d) => { const x = S.shirt.vote?.res?.[k]; return x && x.s === sig(d) ? x.pct : null; };

// ---------- Ausstatter und Vorstellung ----------
export const SUPS = { zwirn: { name: 'Zwirnfritz', cost: 24, pull: .9, fee: 0, x: 'Billig im Einkauf, aber der Stoff kratzt ein wenig.' }, kern: { name: 'Kernwurf', cost: 30, pull: 1, fee: 1500, x: 'Solide Ware. Der Ausstatter zahlt euch einmalig etwas dazu.' }, blitz: { name: 'Blitzgarn', cost: 38, pull: 1.35, fee: 0, x: 'Die Marke wollen alle haben. Der Einkauf ist teuer.' } };
export const fee = (S, k) => r100(SUPS[k].fee * lv(S).money);
export const verdict = h => (h >= 1.25 ? 'Die Fans sind begeistert' : h >= 1.05 ? 'Kommt gut an' : h >= .9 ? 'Die Meinungen sind geteilt' : 'Die Fans finden es hässlich');
const file = S => { const t = mine(S), s = S.shirt; s.old = [{ y: S.year - 1, ...(s.last || kit(kitOf(t))) }, ...s.old].slice(0, 6); };
export function present(S, k, sup) {
  const d = drafts(S)[k], s = S.shirt; if (!open(S) || !d || !SUPS[sup] || s.vote && !s.vote.res) return null;
  const t = mine(S), v = s.vote?.res ? (s.vote.top === sig(d) ? .15 : -.25) : 0, f = clamp(score(S, d) + v, -1, 1), n = clear(S); // alte Ware in den Ausverkauf
  fix(S); if (S.year === 1 && !s.set) file(S); t.kit = kit(d); Object.assign(s, { set: true, done: true, from: S.day, hit: Math.round((1 + f * .5) * 100) / 100, sup, cost: SUPS[sup].cost, pull: SUPS[sup].pull, last: kit(d) }); const c = fee(S, sup); if (c) { S.money += c; S.ledger.push({ day: S.day, label: 'Ausstatter', sum: c }); }
  cheer(S, f * 4, 'Das neue Heimtrikot'); clear(S, true); S.rev++; return { msg: `${verdict(s.hit)}.${v < 0 ? ' Viele ärgern sich, dass ihr Favorit nicht gewonnen hat.' : ''}${c ? ` ${SUPS[sup].name} zahlt ${eur(c)}.` : ''}${n ? ` Alte Trikots gingen für ${eur(n)} in den Ausverkauf.` : ''} Bestelle jetzt Ware im Fanshop.` };
}
export function keep(S) { if (!open(S)) return null; S.shirt.done = true; if (S.year > 1) { S.shirt.from = null; S.shirt.hit = STALE; } S.rev++; return { msg: 'Ihr spielt weiter im bisherigen Trikot.' }; }
export function summer(S) { // S.year ist schon die neue Spielzeit
  init(S); const s = S.shirt; s.last = kit(kitOf(mine(S))); file(S); Object.assign(s, { done: false, from: null, hit: STALE, vote: null, sp: null }); delete s.own; delete s.own2; delete s.wahl; delete s.news; delete s.say;
}

// ---------- Sondertrikot: einmal je Saison, für ein Heimspiel ----------
export const THEMES = {
  retro: { name: 'Retro', pull: 1.1, x: 'Wie früher. Die älteren Fans bekommen feuchte Augen.', kit: S => { const t = mine(S), o = S.shirt.old.at(-1); return o && sig(o) !== sig(kitOf(t)) ? kit(o) : { pat: 'quer', a: t.ink, b: t.color }; } },
  nacht: { name: 'Nachtschwarz', pull: 1, x: 'Ganz in Schwarz, mit eurer Farbe als Akzent.', kit: S => ({ pat: 'schraeg', a: '#17191f', b: pair('#17191f', mine(S).color), h: '#17191f' }) },
  gut: { name: 'Guter Zweck', pull: .9, x: 'Der halbe Verkaufspreis geht an das Kinderkrankenhaus. Die Begeisterung steigt.', kit: () => ({ pat: 'spitze', a: '#e5669f', b: '#ffffff', h: '#ffffff' }) },
  advent: { name: 'Weihnachten', pull: 1.5, x: 'Grün und Gold, nur in der Adventszeit. Das beliebteste Geschenk.', kit: () => ({ pat: 'ringel', a: '#0f5a36', b: '#f1d27a', h: '#8a1f2b' }) },
};
export const PRICE = 79, COST = 36, SIZES = { 1: [50, 100, 250], 2: [50, 100, 150], 3: [25, 50, 100] };
export const themes = (S, date) => Object.keys(THEMES).filter(k => k !== 'advent' || isXmas(date));
const buyers = (S, k, v) => (v * .02 + S.fan.members * .04) * (.5 + S.fans / 100) * THEMES[k].pull;
export const guess = (S, k) => Math.round(buyers(S, k, crowdFor(S)));
export function whyNot(S) { const s = S.shirt; return s.sp ? 'In dieser Saison gab es schon ein Sondertrikot.' : S.over ? 'Erst wieder in der neuen Saison.' : S.day < WEEKS ? 'Ab dem 4. Spieltag kannst du ein Sondertrikot herausbringen.' : next(S)?.venue !== 'home' ? 'Das geht nur in der Woche vor einem Heimspiel.' : S.wd >= 5 ? 'Für dieses Spiel ist es zu spät.' : ''; }
export function special(S, k, n, date) {
  if (whyNot(S) || !themes(S, date).includes(k) || !SIZES[S.level || 1].includes(n) || S.money < n * COST) return null; S.money -= n * COST; S.ledger.push({ day: S.day, label: 'Sondertrikot', sum: -n * COST });
  S.shirt.sp = { k, n, day: S.day, year: S.year, sold: null, ...THEMES[k].kit(S) }; S.rev++; return { msg: `${n} Sondertrikots sind bestellt. Am Samstag lauft ihr darin auf.` };
}
export const worn = S => { const x = S.shirt?.sp; return x && x.day === S.day && x.sold === null ? kit(x) : mine(S).kit; };
export function matchday(S, gate) { // Verkauf in der Halle; gibt die Einnahmen zurück
  delete S.shirt.say; const x = S.shirt.sp; if (!x || x.day !== S.day || x.sold !== null) return 0; const r = makeRng((S.seed + S.year * 57 + S.day * 401) >>> 0), want = Math.round(buyers(S, x.k, gate) * r.range(.75, 1.25)); x.sold = Math.min(x.n, want);
  const full = x.sold * PRICE, sum = x.k === 'gut' ? Math.round(full / 2) : full, all = want >= x.n; cheer(S, (x.k === 'gut' ? 3 : 1) + (all ? .5 : 0), 'Das Sondertrikot');
  S.shirt.say = { day: S.day, t: all ? 'Das Sondertrikot ist ausverkauft' : `${x.sold} von ${x.n} Sondertrikots verkauft`, x: `Einnahmen ${eur(sum)}, die Herstellung hat ${eur(x.n * COST)} gekostet.${x.k === 'gut' ? ` Genauso viel geht an das Kinderkrankenhaus.` : ''}${all && want > x.n * 1.1 ? ` ${want - x.n} Fans gingen leer aus.` : ''}${all ? '' : ' Die übrigen bekommt die Jugend.'}` }; return sum;
}
export function expect(S, d, v) { const x = S.shirt.sp; return x && x.day === d && x.sold === null ? Math.min(x.n, buyers(S, x.k, v)) * PRICE * (x.k === 'gut' ? .5 : 1) : 0; } // für die Prognose
export const report = S => { const x = S.shirt?.say; return x && x.day === S.day - 1 ? { t: x.t, x: x.x, go: ['verein', 'trikot', 'Zu den Trikots'] } : null; };
