// Termine im Kalender: planen, verschieben, absagen und am Tag selbst erleben. Ohne Oberfläche.
// S.cal ist die Liste der Termine dieser Saison, Tage zählen seit 1970. S.brk ist der heutige Tag, solange die Winterpause läuft.
import * as Z from './season.js';
import * as F from './fans.js';
import * as Y from './youth.js';
import * as M from './staff.js';
import { matchDate, dateOf, short, winter } from './calendar.js';
import { PREP } from './pause.js';
import { guessed } from './season.js';
import { reg } from './leagues.js';
import { makeRng } from './rng.js';
import { schnitt } from './engine.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r100 = v => Math.round(v / 100) * 100;
export const dn = x => Math.round(+x / 864e5), date = n => new Date(n * 864e5), wd = n => (date(n).getUTCDay() + 6) % 7;
export const week = n => n - wd(n);
// k: Grundkosten, cool: Wochen Abstand, x: was man vorher weiß. Wirkungen stehen nicht dabei, sie zeigen sich erst danach.
// sa: nur samstags, heim: nur am Heimspiel, frei: nur in Vorbereitung oder Winterpause, mo: nur ab Montag
export const EVENTS = {
  grill: { n: 'Grillabend', art: 'Team', f: '#e0a53a', k: 700, cool: 6, x: 'Mannschaft und Mitarbeiter sitzen hinter der Halle zusammen.' },
  test: { n: 'Testspiel', art: 'Team', f: '#e0a53a', k: 800, cool: 2, frei: 1, sa: 1, x: 'Neue, junge und wenig eingesetzte Spieler dürfen ran. Den Gegner suchst du aus. Verletzen kann sich dabei trotzdem jemand.' },
  lager: { n: 'Trainingslager', s: 'Lager', art: 'Team', f: '#e0a53a', k: 0, cool: 14, frei: 1, mo: 1, tage: 5, x: 'Fünf Tage von Montag bis Freitag, nur in der Vorbereitung und in der Winterpause. Die Spieler kommen müde zurück.' },
  autogramm: { n: 'Autogrammstunde', s: 'Autogramme', art: 'Fans', f: '#d8503c', k: 0, cool: 3, x: 'Ein Nachmittag im Foyer. Alle Spieler sind danach 3 % weniger frisch.' },
  schule: { n: 'Handballtag an Schulen', s: 'Schultag', art: 'Fans', f: '#d8503c', k: 1500, cool: 5, x: 'Trainer und Spieler besuchen eine Schule und bringen Bälle mit.' },
  familie: { n: 'Familientag', art: 'Fans', f: '#d8503c', k: 0, cool: 4, sa: 1, heim: 1, x: 'Am Heimspiel laufen Kinder mit ein. Mehr Zuschauer und Umsatz im Fanshop, aber 30 % weniger Einnahmen je Karte.' },
  fest: { n: 'Großes Fanfest', s: 'Fanfest', art: 'Fans', f: '#d8503c', k: 5000, cool: 12, x: 'Musik, Torwandwerfen und alle Spieler zum Anfassen.' },
  sichtung: { n: 'Sichtungstag', art: 'Verein', f: '#3c7a5a', k: 1000, cool: 14, x: 'Talente aus der Umgebung stellen sich vor. Zwei darfst du in die A-Jugend einladen.' },
  sponsor: { n: 'Sponsorenabend', s: 'Sponsoren', art: 'Verein', f: '#3c7a5a', k: 1700, cool: 14, x: 'Essen mit deinem Hauptsponsor und anderen Firmen. Zwei Spieler müssen mit und sind am Tag danach müde.' },
  eroeff: { n: 'Saisoneröffnung', s: 'Eröffnung', art: 'Fans', f: '#d8503c', k: 2500, cool: 30, x: 'Die Mannschaft stellt sich vor der Halle den Fans vor. Nur in den zwei Wochen vor dem ersten Spiel.' },
  xmas: { n: 'Weihnachtsmarkt', s: 'Markt', art: 'Team', f: '#e0a53a', k: 500, cool: 30, x: 'Ein Abend zwischen den Buden, mit der ganzen Mannschaft. Vom 25. November bis zum 22. Dezember.' },
  abschluss: { n: 'Abschlussfeier', s: 'Abschluss', art: 'Team', f: '#e0a53a', k: 2000, cool: 30, x: 'Mannschaft, Helfer und Fans blicken auf die Saison zurück. In der Woche nach dem letzten Spiel.' },
};
export const PLACE = { haus: ['Zu Hause', 3500, 'Eigene Halle, keine Fahrt'], kueste: ['Küste', 21000, 'Laufen am Strand'], berge: ['Berge', 28000, 'Höhenluft und Waldwege'] }, AIM = { kraft: 'Kondition', taktik: 'Taktik', team: 'Zusammenhalt' };
// Gegner im Testspiel: Abstand zur eigenen Stärke und Kosten
export const RIVAL = { leicht: ['Leichter Gegner', 800, 'Gut zum Einspielen', -7], gleich: ['Auf Augenhöhe', 1000, 'Ein echter Härtetest', 0], gross: ['Großer Name', 2000, 'In eurer Halle, mit Eintritt', 8] };
export function rival(S, art) { // wen der Co-Trainer dafür vorschlägt
  const me = Z.mine(S), goal = Z.strength(me) + RIVAL[art][3], was = new Set((S.cal || []).map(e => e.op)), l = [...S.teams, ...(S.others || []).flatMap(o => o.teams)].filter(t => t.id !== S.me && !was.has(t.id)).map(t => [t, Math.abs(Z.strength(t) - goal)]).sort((a, b) => a[1] - b[1]).slice(0, 8); return makeRng((S.seed + S.year * 11 + was.size * 7 + RIVAL[art][1]) >>> 0).pick(l)[0];
}
export const name = id => EVENTS[id].s || EVENTS[id].n;
export const cost = (S, id, wahl) => r100((id === 'lager' ? PLACE[wahl || 'haus'][1] : id === 'test' ? RIVAL[wahl || 'leicht'][1] : EVENTS[id].k) * Z.lv(S).money), costOf = (S, e) => cost(S, e.id, e.ort || e.art);
export const today = S => S.brk || dn(dateOf(S));
const last = e => e.d + (EVENTS[e.id].tage || 1) - 1;
export const at = (S, n) => S.cal?.find(e => n >= e.d && n <= last(e));
// Die spielfreien Wochen zwischen Hin- und Rückrunde: erster Montag und letzter Sonntag
export function gap(S) { const h = reg(S) / 2, a = dn(matchDate(S, h - 1)) + 2, b = dn(matchDate(S, h)) - 6; return b > a ? [a, b] : null; }
// Die Vorbereitung vor dem ersten Spiel, ebenfalls vom ersten Montag bis zum letzten Sonntag
export function vor(S) { if (S.pre !== S.year) return null; const d = dn(matchDate(S, 0)); return [d - 5 - 7 * PREP.weeks, d - 6]; }
export const inVor = (S, n) => { const g = vor(S); return !!g && n >= g[0] && n <= g[1]; }, inGap = (S, n) => { const g = gap(S); return (!!g && n >= g[0] && n <= g[1]) || inVor(S, n); };
// Welche Pause gerade läuft oder ansteht
export const phase = S => (S.over ? null : S.day === 0 ? (S.results.length ? null : vor(S)) : winter(S) ? gap(S) : null);
export const lastGame = S => dn(matchDate(S, Z.days(S) - 1));
export function gameOn(S, n) { const d = S.fixtures.findIndex((_, i) => dn(matchDate(S, i)) === n), f = d >= 0 && S.fixtures[d].find(x => x.includes(S.me)); return f ? { d, home: f[0] === S.me, op: f[0] === S.me ? f[1] : f[0] } : null; }
const holiday = n => { const m = date(n).getUTCMonth(), d = date(n).getUTCDate(); return (m === 11 && ((d > 23 && d < 27) || d === 31)) || (!m && d === 1); };
// Warum ein Termin an diesem Tag nicht geht, sonst leer. skip: der Termin, der gerade verschoben wird
export function why(S, id, n, skip) {
  const e = EVENTS[id], w = wd(n), g = gameOn(S, n), rest = S.cal.filter(q => q !== skip), end = n + (e.tage || 1) - 1;
  if (id === 'abschluss') { const l = lastGame(S), b = rest.find(q => q.id === id); return b ? 'Schon geplant' : n <= l || n > l + 8 ? 'Nur in der Woche nach dem letzten Spiel' : n <= today(S) ? 'Zu kurzfristig, ab morgen geht es' : S.money < cost(S, id) ? 'Dafür reicht das Geld nicht' : ''; }
  if (S.over || n > dn(matchDate(S, Z.days(S) - 1))) return 'Die Saison ist dann vorbei'; if (n <= today(S)) return 'Zu kurzfristig, ab morgen geht es';
  const other = rest.find(q => week(q.d) === week(n)); if (other) return `In dieser Woche ist schon ${EVENTS[other.id].n}`;
  if (e.mo && !(w === 0 && inGap(S, n) && inGap(S, end))) return 'Nur ab einem Montag in Vorbereitung oder Winterpause'; if (e.frei && !inGap(S, n)) return 'Nur in Vorbereitung oder Winterpause'; if (e.heim && !g?.home) return 'Nur am Tag eines Heimspiels';
  if (e.sa && !e.heim && w !== 5) return 'Nur an einem Samstag'; if (!e.heim && g) return 'Da ist Spieltag';
  for (let k = n; k <= end; k++) if (holiday(k)) return 'An den Feiertagen haben alle frei';
  if (id === 'eroeff') { const f = dn(matchDate(S, 0)); if (n < f - 12 || n >= f) return 'Nur in den zwei Wochen vor dem ersten Spiel'; }
  if (id === 'xmas') { const m = date(n).getUTCMonth(), d = date(n).getUTCDate(); if (!(m === 10 && d > 24) && !(m === 11 && d < 23)) return 'Nur vom 25. November bis zum 22. Dezember'; }
  if (id === 'schule') { const m = date(n).getUTCMonth(), d = date(n).getUTCDate(); if (w > 4 || (m === 11 && d > 22) || (!m && d < 7)) return 'Nur an Schultagen'; }
  if (id === 'sponsor' && !S.sponsor) return 'Erst einen Hauptsponsor wählen';
  const near = rest.find(q => q.id === id && Math.abs(week(q.d) - week(n)) < e.cool * 7); if (near) return `Braucht ${e.cool} Wochen Abstand, ${near.done ? 'letzter war' : 'geplant ist schon'} am ${short(date(near.d))}`;
  return S.money < cost(S, id) ? 'Dafür reicht das Geld nicht' : '';
}
// Der nächste Tag, an dem ein Termin ginge. Nur die Kasse zählt dabei nicht
export function first(S, id) { const end = lastGame(S) + (id === 'abschluss' ? 8 : 0), rich = { ...S, money: 1e9 }; for (let n = today(S) + 1; n <= end; n++) if (!why(rich, id, n)) return n; return null; }
// Was man schon beim Planen merkt
export const price = (S, id, n) => (EVENTS[id].sa || EVENTS[id].mo || inGap(S, n) ? '' : [1, 3].includes(wd(n)) ? 'Das Training an diesem Tag fällt aus.' : wd(n) === 4 && gameOn(S, n + 1) ? 'Der Co-Trainer murrt: „Am Tag vor dem Spiel?“' : '');
export function book(S, id, n, o = {}) { const ort = PLACE[o.ort] ? o.ort : 'haus', art = RIVAL[o.art] ? o.art : 'leicht'; if (why(S, id, n) || S.money < cost(S, id, id === 'test' ? art : ort)) return false; S.cal.push({ id, d: n, ...(id === 'test' ? { art, op: rival(S, art).id } : id === 'lager' ? { ort, aim: AIM[o.aim] ? o.aim : 'kraft' } : {}) }); S.cal.sort((a, b) => a.d - b.d); S.rev++; return true; }
export function move(S, e, n) { if (e.done || why(S, e.id, n, e)) return false; e.d = n; S.cal.sort((a, b) => a.d - b.d); S.rev++; return true; }
export function cancel(S, e) { if (e.done || e.d <= today(S)) return false; S.cal = S.cal.filter(x => x !== e); S.rev++; return true; }
export const ahead = S => (S.cal || []).filter(e => !e.done);
// Was bis zu Spieltag d noch an Terminen zu bezahlen ist, für die Prognose
export const due = (S, d) => ahead(S).filter(e => (last(e) <= dn(matchDate(S, d)) || d === Z.days(S) - 1) && (d === S.day || last(e) > dn(matchDate(S, d - 1)))).reduce((n, e) => n + costOf(S, e), 0);
export const familyDay = (S, d = S.day) => !!S.cal?.some(e => e.id === 'familie' && e.d === dn(matchDate(S, d)));

// Alte Spielstände: Aktionen dieser Saison werden zu vergangenen Terminen
export function init(S) {
  if (S.cal) return S; S.cal = []; if (S.over) return S;
  for (const [id, [y, d]] of Object.entries(S.fan?.acts || {})) if (y === S.year && EVENTS[id] && d < Z.days(S)) { const sat = dn(matchDate(S, d)); S.cal.push({ id, d: id === 'familie' ? sat : Math.min(today(S), sat - 5), v: 0, old: 1, done: id !== 'familie' || sat <= today(S) ? 1 : 0 }); }
  S.cal.sort((a, b) => a.d - b.d); return S;
}

// ---------- Der Tag selbst ----------
const please = (S, v, t) => F.cheer(S, F.effect(S, v), t), tire = (l, n) => { for (const p of l) p.fresh = Math.max(20, p.fresh - n); }, mood = (l, n) => { for (const p of l) p.mood = clamp((p.mood || 0) + n, -5, 5); };
const club = (S, f, own) => { const was = S.fan.members; S.fan.members = Math.round(was * f); const n = S.fan.members - was; return n > 0 ? ` ${n} ${own || (n > 1 ? 'neue Mitglieder sind' : 'neues Mitglied ist')} im Fanklub.` : ''; };
const coach = S => (M.stars(S, 'jugend') ? 'Dein Jugendtrainer' : 'Dein Betreuerteam');
function hurt(S, r) { // in der Pause: Was bis zur Rückrunde auskuriert ist, zählt nicht mehr
  const p = Z.injure(S, Z.mine(S), r.pick(Z.ready(Z.mine(S)).filter(x => x.pos !== 'TW')), r); if (!p) return ''; const left = Math.max(0, Math.round((phase(S)[1] - today(S)) / 7)), what = p.injName, wo = S.day ? 'Rückrunde' : 'Saison'; p.inj = Math.max(0, p.inj - left);
  return ` ${p.last} hat sich verletzt: ${what}. ${p.inj ? `Zum Start der ${wo} fehlt er noch ${Z.weeks(p.inj)}.` : `Bis zum Start der ${wo} ist er wieder fit.`}`;
}
// Jeder Termin liefert [Überschrift, Rückmeldung] und merkt sich in e.v, wie er verlaufen ist
const RUN = {
  grill(S, e, r) { const l = Z.mine(S).players; e.v = r.chance(.35) ? 1 : 0; mood(l, e.v ? .9 : .7); if (e.v) tire(l, 3);
    return e.v ? ['Es ist spät geworden', 'Um Mitternacht saßen die Letzten noch unter den Lichtern. Die Mannschaft wirkt enger zusammen, einige gähnen aber noch.'] : ['Ein schöner Abend hinter der Halle', 'Der Zeugwart stand am Grill, und am langen Tisch saßen alle durcheinander. In der Kabine wirkt die Stimmung gelöster.']; },
  test(S, e, r) {
    const me = Z.mine(S), t = (e.op && Z.team(S, e.op)) || r.pick(S.teams.filter(x => x.id !== S.me)), g = guessed(me, t, r), neu = p => (p.since === S.year ? 0 : 1), kids = S.youth.list.filter(p => p.age >= 16 && !p.inj).sort((a, b) => Z.main(b) - Z.main(a)).slice(0, 2), bench = [...Z.ready(me).sort((a, b) => neu(a) - neu(b) || (a.s?.min || 0) - (b.s?.min || 0) || Z.main(a) - Z.main(b)).slice(0, 8), ...kids], d = g.hs - g.as, art = e.art || 'gleich'; e.op = t.id;
    if (g.hs === g.as) d || (e.res = 0); e.res = [g.hs, g.as]; e.v = d < 0 ? 1 : 0;
    const was = new Map(bench.map(p => [p, Z.main(p)])); for (const p of bench) Y.grow(p, (e.v ? .8 : 1.3) * { leicht: .8, gleich: 1, gross: 1.2 }[art] * r.range(.6, 1.4)); mood(bench, d > 0 ? .8 : d > -8 ? .5 : .1); let geld = ''; if (art === 'gross') { const n = Math.round(me.cap * clamp(.3 + S.fans / 300 + r.range(-.1, .1), .2, .8)), c = r100(n * S.price * .2), was = S.fans; S.money += c; S.ledger.push({ day: S.day, label: 'Eintritt', sum: c }); please(S, d > 0 ? 1.5 : .5, 'Testspiel gegen einen großen Namen'); geld = ` ${n.toLocaleString('de-DE')} Zuschauer wollten das sehen und brachten ${c.toLocaleString('de-DE')} € Eintritt. ${F.felt(S.fans - was)}`; } const up = [...bench].filter(p => Z.main(p) - was.get(p) > .05).sort((a, b) => Z.main(b) - was.get(b) - Z.main(a) + was.get(a)).slice(0, 2);
    return [`${g.hs}:${g.as} im Testspiel gegen ${t.short}`, `${d >= 10 ? 'Das war eine klare Sache.' : d > 0 ? 'Am Ende ein verdienter Sieg.' : !d ? 'Keiner wollte verlieren.' : d > -8 ? 'Lange war es eng.' : 'Da wart ihr chancenlos.'} ${bench.some(p => !neu(p) && Z.mine(S).players.includes(p)) ? `Die Neuen bekamen viel Spielzeit, dazu ${kids.length ? 'zwei aus der Jugend' : 'die zweite Reihe'}.` : `Die zweite Reihe durfte ran${kids.length > 1 ? `, dazu ${kids.map(p => p.last).join(' und ')} aus der Jugend` : ''}.`} ${up.length ? `Der Co-Trainer hat sich ${up.map(p => p.last).join(' und ')} aufgeschrieben.` : 'Ob es etwas gebracht hat, lässt sich noch nicht sagen.'}${geld}${r.chance(.12) ? hurt(S, r) : ''}`]; },
  lager(S, e, r) {
    const l = Z.ready(Z.mine(S)), f = { haus: .6, kueste: .9, berge: 1.1 }[e.ort] * ((e.v = r.chance(.3) ? 1 : 0) ? .6 : 1);
    if (e.aim === 'kraft') for (const p of l) p.stamina = clamp(p.stamina + 2.4 * f * (p.stamina < 85 ? 1 : .3), 30, 95); else if (e.aim === 'taktik') for (const p of l) Y.grow(p, 2.2 * f * r.range(.7, 1.3)); else mood(l, 2 * f);
    const x = { kraft: ['Die Läufe werden von Tag zu Tag leichter.', 'Ihr habt viel an der Kondition gearbeitet.'], taktik: ['Abends standet ihr lange an der Taktiktafel, und vieles sitzt jetzt besser.', 'An der Taktiktafel kam trotzdem einiges zusammen.'], team: ['Abends saßen alle zusammen, auch die Neuen.', 'Abends wurde trotzdem viel gelacht.'] }[e.aim][e.v];
    return [e.v ? { haus: 'Eine Woche mit Hindernissen', kueste: 'Sturm an der Küste', berge: 'Dicke Wolken in den Bergen' }[e.ort] : e.ort === 'haus' ? 'Eine harte Woche in der eigenen Halle' : 'Gute Bedingungen, harte Einheiten', `${e.v ? `${e.ort === 'haus' ? 'Die Heizung fiel einen Tag lang aus.' : 'Zwei Einheiten fielen aus.'} ${x} Der Co-Trainer hätte gern mehr geschafft.` : `Nach drei Einheiten am Tag fielen alle früh ins Bett. ${x} Der Co-Trainer ist zufrieden.`}${r.chance(.08) ? hurt(S, r) : ''}`]; },
  autogramm(S, e, r) { const was = S.fans; e.v = r.chance(.3) ? 1 : 0; tire(Z.mine(S).players, 3); please(S, e.v ? .7 : 1.7, 'Autogrammstunde'); return e.v ? ['Es blieb ruhig im Foyer', `Nur ein paar Familien kamen vorbei. Wer da war, hat sich gefreut. ${F.felt(S.fans - was)}`] : ['Die Schlange reichte bis zur Tür', `Nach zwei Stunden waren alle Karten weg. ${F.felt(S.fans - was)}`]; },
  schule(S, e, r) { const was = S.fans; e.v = r.chance(.3) ? 1 : 0; const n = club(S, e.v ? 1.02 : 1.055, 'Kinder sind seitdem'); please(S, e.v ? .5 : .9, 'Handballtag an Schulen'); return e.v ? ['Kleine Runde in der Turnhalle', `Zwei Klassen waren auf Ausflug, die anderen hatten Spaß.${n}`] : ['Eine ganze Turnhalle voller Kinder', `Die Siebenmeter gegen euren Torwart waren der Renner.${n} ${F.felt(S.fans - was)}`]; },
  familie(S, e) { e.v = 0; please(S, 1, 'Familientag'); return ['Heute laufen Kinder mit ein', 'Vor der Halle stehen schon die ersten Familien. Die Kinder üben im Gang das Abklatschen.']; },
  fest(S, e, r) { const was = S.fans, m = date(e.d).getUTCMonth(); e.v = r.chance(m > 9 || m < 2 ? .5 : .25) ? 1 : 0; const n = club(S, e.v ? 1.03 : 1.065); please(S, e.v ? 2 : 4.6, 'Fanfest'); return e.v ? ['Das Fanfest fiel fast ins Wasser', `Unter den Schirmen blieb der harte Kern und sang trotzdem. ${F.felt(S.fans - was)}${n}`] : ['Volles Fest vor der Halle', `An der Torwand standen die Kinder bis zum Schluss an. ${F.felt(S.fans - was)}${n}`]; },
  sichtung(S, e, r) {
    e.v = r.chance(.35) ? 1 : 0; const c = M.stars(S, 'jugend'), ref = Z.lv(S).ref, k = 5 - c * .7; e.got = 0;
    e.tal = Y.trial(S, r, 3, (e.v ? -1.5 : 2) + c * .5).map(p => { const q = p.pot - ref + r.norm() * k; return { p, say: q > 7 ? 'Den würde ich sofort nehmen.' : q > 2 ? 'Da steckt etwas drin.' : q > -3 ? 'Ordentlich. Mehr kann ich noch nicht sagen.' : 'Eher nicht, aber ich kann mich irren.' }; });
    return [e.v ? 'Ein dünner Jahrgang' : 'Volle Halle beim Sichtungstag', e.v ? `${coach(S)} war nicht begeistert. Drei Namen stehen trotzdem auf dem Zettel. Bis Sonntag kannst du bis zu zwei einladen.` : `${coach(S)} hat sich drei Namen notiert. Bis Sonntag kannst du bis zu zwei einladen.`]; },
  sponsor(S, e, r) {
    const l = Z.ready(Z.mine(S)).filter(p => p.pos !== 'TW').sort((a, b) => Z.main(b) - Z.main(a)).slice(0, 6), a = r.pick(l), b = r.pick(l.filter(p => p !== a)), two = [a, b].filter(Boolean); tire(two, 6); e.v = r.chance(.4) ? 1 : 0;
    if (r.chance(e.v ? .25 : .9)) S.gift = { day: S.day + r.int(1, 3), sum: r100(r.range(2600, 5200) * Z.lv(S).money) };
    const names = two.map(p => p.last).join(' und '); return e.v ? ['Ein eher steifer Abend', `Einige Gäste gingen früh, obwohl sich ${names} Mühe gaben. Ob etwas dabei herauskommt, lässt sich noch nicht sagen.`] : [`${S.sponsor.name} blieb bis zum Schluss`, `${names} haben gut erzählt. Der Geschäftsführer will sich in den nächsten Wochen melden.`]; },
  eroeff(S, e, r) {
    const was = S.fans, me = Z.mine(S), neu = S.year > 1 ? me.players.filter(p => p.since === S.year).slice(0, 3).map(p => p.last) : []; e.v = r.chance(.3) ? 1 : 0; const n = club(S, e.v ? 1.015 : 1.035); please(S, e.v ? 1 : 2.8, 'Saisoneröffnung');
    const q = S.abo?.sale, x = q?.left > 0 ? Math.round(q.goal * (e.v ? .02 : .06)) : 0; if (x) q.goal += x; const who = neu.length ? ` ${e.v ? 'Freundlichen' : 'Den lautesten'} Beifall bekam${neu.length > 1 ? 'en' : ''} ${neu.join(', ').replace(/, ([^,]*)$/, ' und $1')}.` : '';
    return e.v ? ['Die Eröffnung im Nieselregen', `Der Platz vor der Halle war nur halb voll. Wer da war, blieb bis zum letzten Autogramm.${who} ${F.felt(S.fans - was)}${n}`] : ['Der Platz vor der Halle war voll', `Jeder Spieler kam einzeln auf die Bühne.${who} ${F.felt(S.fans - was)}${n}${x > 2 ? ' Am Stand für die Dauerkarten bildete sich eine Schlange.' : ''}`]; },
  xmas(S, e, r) {
    const l = Z.mine(S).players, p = [...l].filter(p => !p.inj).sort((a, b) => (a.since === S.year ? -900 : 0) + (a.s?.min || 0) - (b.since === S.year ? -900 : 0) - (b.s?.min || 0))[0]; e.v = r.chance(.3) ? 1 : 0; mood(l, .6); if (p) mood([p], 2); if (e.v) tire(l, 5);
    const x = p ? ` ${p.last}, ${p.since === S.year ? 'noch neu in der Mannschaft' : 'der zuletzt wenig gespielt hat'}, ${r.pick(['gewann das Wettessen mit den gebrannten Mandeln und war der Mittelpunkt des Abends.', 'hat alle an der Losbude stehen lassen und einen riesigen Bären gewonnen.', 'kannte jede Strophe und sang am lautesten.'])}` : '';
    return e.v ? ['Ein Glühwein zu viel', `Es wurde später als geplant.${x}${S.brk ? ' Gut, dass gerade kein Spiel ansteht.' : ' Am Morgen danach sahen einige blass aus.'}`] : ['Lichter, Mandeln und rote Nasen', `Die ganze Mannschaft zog von Bude zu Bude.${x}`]; },
  abschluss(S, e, r) {
    const h = S.history.at(-1), me = Z.mine(S), was = S.fans, l = Z.men(S).filter(p => p.s?.games >= S.results.length * .3 && schnitt(p.s)), star = l.length && l.map(p => [p, 7 - schnitt(p.s) + Math.min(1, p.s.goals / 150) + (F.loved(S, p) ? .4 : 0) + r.range(0, .3)]).sort((a, b) => b[1] - a[1])[0][0], weg = me.players.filter(p => p.gone || p.age >= 35).slice(0, 4).map(p => p.last);
    e.v = h.moved === 'up' || h.place === 1 ? 0 : h.moved === 'down' || h.moved === 'stay' ? 2 : 1; S.laune = [2.2, h.place <= h.goal ? 1.4 : 1, .8][e.v]; if (star) { h.star = star.last; S.laune1 = star.id; } please(S, [3, 1.5, 2][e.v], 'Saisonabschlussfeier');
    const x = `${star ? ` Die Fans haben ${star.last} zum Spieler der Saison gewählt.` : ''}${weg.length ? ` Mit langem Applaus verabschiedet: ${weg.join(', ')}.` : ''} ${F.felt(S.fans - was)}`;
    return [[h.moved === 'up' ? 'Der Aufstieg wird gefeiert' : 'Die Meisterfeier dauert bis zum Morgen', `In der Halle war kein Platz mehr frei, und irgendwann tanzte sogar der Hausmeister.${x}`], ['Ein langer Abend zum Abschied', `Ihr habt die Saison noch einmal durchgesprochen, die schönsten Tore inklusive.${x}`], ['Gedrückte Stimmung, aber alle sind da', `Am Anfang war es still. Dann stand ein Fan auf und sang, und nach und nach sangen alle mit.${x}`]][e.v]; },
};
const LABEL = { Fans: 'Fanarbeit', Team: 'Mannschaft', Verein: 'Veranstaltungen' };
// Ist heute ein Termin fällig? Dann bezahlen und ausführen. Ein Trainingslager zählt an seinem letzten Tag
export function run(S) {
  const z = S.cal?.find(x => x.id === 'abschluss' && !x.done); if (z && z.d <= lastGame(S)) { z.d = lastGame(S) + 7; S.cal.sort((a, b) => a.d - b.d); } // die Aufstiegsrunde verlängert die Saison
  const n = today(S), e = S.cal?.find(x => !x.done && last(x) <= n); if (!e) return null; const c = costOf(S, e); e.done = 1; S.rev++;
  if (S.money < c || (e.id === 'sponsor' && !S.sponsor)) { e.off = 1; e.t = `${EVENTS[e.id].n} fällt aus`; e.x = 'Das Geld in der Kasse hat nicht gereicht.'; return e; }
  if (e.old) { e.t = 'Heute laufen Kinder mit ein'; e.x = 'Vor der Halle stehen schon die ersten Familien.'; return e; } // wurde schon früher verbucht
  if (c) { S.money -= c; S.ledger.push({ day: S.day, label: e.id === 'sichtung' ? 'Jugend' : LABEL[EVENTS[e.id].art], sum: -c }); e.paid = c; }
  const r = makeRng((S.seed + S.year * 4099 + e.d * 131 + Object.keys(EVENTS).indexOf(e.id) * 17) >>> 0); [e.t, e.x] = RUN[e.id](S, e, r);
  if (!S.brk && S.wd < 6) { if ([1, 3].includes(S.wd)) { S.wk.lost = 1; e.x += ' Das Training fiel dafür aus.'; } if (S.wd === 4) { tire(Z.mine(S).players, 3); e.x += ' So kurz vor dem Spiel hat es aber Kraft gekostet.'; } }
  return e;
}
// Sonntag nach dem Familientag: erst jetzt weiß man, wie er war
export function report(S, won) {
  const e = S.cal?.find(x => x.id === 'familie' && !x.off && x.done && x.d === dn(matchDate(S, S.day - 1))); if (!e) return null;
  e.t = won ? 'An der Hand der Spieler aufs Feld' : 'Trotz allem strahlende Kinder'; e.x = won ? 'Auf den Rängen saßen viele Familien zum ersten Mal. Nach dem Sieg wollte niemand nach Hause.' : 'Auf den Rängen saßen viele Familien zum ersten Mal. Gewonnen habt ihr nicht, die Kinder holten sich trotzdem ihre Autogramme.'; return { t: `Familientag: ${e.t}`, x: e.x };
}
// Montags: Der Abend mit den Firmen kann sich später auszahlen
export function gift(S) { const g = S.gift; if (!g || S.day < g.day || !S.sponsor) return null; delete S.gift; S.money += g.sum; S.ledger.push({ day: S.day, label: 'Sponsor', sum: g.sum }); return { t: 'Der Sponsorenabend zahlt sich aus', x: `${S.sponsor.name} hat sich gemeldet und gibt einmalig ${g.sum.toLocaleString('de-DE')} € dazu. „Der Abend hat uns gefallen.“` }; }
// Sichtungstag: bis zum Sonntag dürfen zwei Talente kommen
export const inviting = (S, e) => !!e.tal && today(S) <= week(e.d) + 6 && !S.over;
export function noInvite(S, e, i) { return !inviting(S, e) || !e.tal[i]?.p ? 'Zu spät' : e.got >= 2 ? 'Schon zwei eingeladen' : S.youth.list.length >= Y.YOUTH.max ? 'Die A-Jugend ist voll' : ''; }
export function invite(S, e, i) { if (noInvite(S, e, i)) return null; const q = e.tal[i], p = q.p; S.youth.list.push(p); e.got++; Object.assign(q, { n: `${p.name} ${p.last}`, pos: p.pos, age: p.age, in: 1 }); delete q.p; S.rev++; return p; }

// Nach dem letzten Spiel: Die Abschlussfeier ist der letzte Halt vor der neuen Saison
export const party = S => (S.over ? S.cal?.find(e => e.id === 'abschluss' && !e.done) : null);
export function feiern(S) { const e = party(S); if (!e) return null; S.brk = e.d; return run(S); }

// ---------- Vorbereitung und Winterpause ----------
// Nächster Halt: jeder Montag der Pause und jeder Termin. null: Es geht mit der Trainingswoche weiter
export function nextStop(S) { const g = phase(S); if (!g) return null; const n = S.brk || g[0] - 1, l = ahead(S).map(last).filter(x => x > n && x <= g[1]); if (week(n) + 7 <= g[1]) l.push(week(n) + 7); return l.length ? Math.min(...l) : null; }
// Wer kurz vor der Rückrunde im Trainingslager war, ist noch nicht ganz ausgeruht
export function campTired(S) { const g = gap(S), e = g && S.cal?.find(x => x.id === 'lager' && x.done && !x.off && x.d >= g[0]); return e ? Math.max(0, 14 - (g[1] - last(e))) : 0; }
