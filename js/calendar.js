// Die Woche als Takt der Saison: ein Schritt je Tag, mit Meldungen und Entscheidungen. Ohne Oberfläche.
// S.wd ist der Wochentag (0 Montag bis 6 Sonntag), S.wk die laufende Woche mit Antworten und Ereignissen.
import * as Eg from './eigen.js';
import * as Pn from './plan.js';
import * as Kp from './captain.js';
import * as Z from './season.js';
import * as T from './transfer.js';
import * as M from './staff.js';
import * as Y from './youth.js';
import * as V from './travel.js';
import * as F from './fans.js';
import * as E from './events.js';
import * as Ps from './pause.js';
import * as Ez from './einzel.js';
import * as A from './arena.js';
import * as N from './neubau.js';
import * as K from './abo.js';
import * as R from './trikot.js';
import * as Pr from './press.js';
import { defence } from './advice.js';
import { km } from './geo.js';
import { reg, real, inPo, dayName } from './leagues.js';
import { makeRng } from './rng.js';
export const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const eur = v => `${Math.round(v).toLocaleString('de-DE')} €`, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Datum ----------
export const year = S => 2025 + S.year;
export const season = (S, y = year(S)) => `Saison ${y}/${String(y + 1).slice(2)}`;
const saturday = (y, m, d) => { const x = new Date(Date.UTC(y, m, d)); x.setUTCDate(d + (6 - x.getUTCDay() + 7) % 7); return x; };
// Spieltag d (ab 0): Hinrunde ab Oktober, Winterpause, Rückrunde ab Februar
// Ligen in voller Größe beginnen Ende August, alte Spielstände mit zehn Vereinen im Oktober
export function matchDate(S, d) { const h = reg(S) / 2, x = d < h ? (real(S) ? saturday(year(S), 7, 27) : saturday(year(S), 9, 8)) : saturday(year(S) + 1, 1, 3); x.setUTCDate(x.getUTCDate() + (d < h ? d : d - h) * 7); return x; }
export function dateOf(S, wd) { if (S.brk) return new Date((wd === undefined ? S.brk : S.brk - today_(S) + wd) * 864e5); wd ??= S.wd; const sun = S.wd === 6 || S.over, x = matchDate(S, sun ? S.day - 1 : S.day); x.setUTCDate(x.getUTCDate() + wd - 5); return x; }
export const long = x => `${x.getUTCDate()}. ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`, short = x => `${x.getUTCDate()}.${x.getUTCMonth() + 1}.`;
// In der Winterpause bleibt S.wd auf Sonntag stehen, und S.brk zählt die Tage weiter
const today_ = S => (new Date(S.brk * 864e5).getUTCDay() + 6) % 7;
export const weekday = S => (S.brk ? today_(S) : S.wd);
export const winter = S => S.day === reg(S) / 2;

// ---------- Ereignisse ----------
const rng = (S, salt) => makeRng((S.seed + S.year * 6007 + S.day * 7717 + salt) >>> 0);
const P = (S, id) => Z.mine(S).players.find(p => p.id === id) || Y.get(S, id);
// Wirkungen auf Form und Fans stehen nicht an der Auswahl. echo() liefert am nächsten Tag die Rückmeldung dazu; d: Änderung der Begeisterung
const TYPES = {
  prellung: { day: 1, stop: 1, make(S, r) { const l = Z.ready(Z.mine(S)).filter(p => p.pos !== 'TW'); return l.length > 11 && { pid: r.pick(l).id }; },
    show: (S, e, p) => ({ t: `${p.last} hat einen Schlag abbekommen`, x: 'Der Physio rät zur Pause.', o: [['pause', 'Schonen', 'Er fehlt am Samstag'], ['spielt', 'Weitermachen', 'Bleibt im Kader, aber 12 % weniger frisch']] }),
    done(S, v, p) { if (p.inj) return; if (v === 'pause') { p.inj = 1; p.injName = 'Prellung'; } else p.fresh = Math.max(20, p.fresh - 12); } },
  wunsch: { day: 2, bis: 4, def: 'nein', make(S, r) { const n = S.results.length, l = Z.ready(Z.mine(S)).filter(p => p.pos !== 'TW' && p.s.min / n < 20 && !(S.promise?.id === p.id)); return n > 1 && l.length && { pid: r.pick(l).id }; },
    show: (S, e, p) => ({ t: `${p.last} möchte mehr spielen`, x: `Bisher waren es ${Math.round(p.s.min / S.results.length)} Minuten je Spiel.`, o: [['ja', 'Einsatz versprechen', 'Er erwartet dann am Samstag mindestens 15 Minuten'], ['nein', 'Ehrlich vertrösten', '„Bleib dran, deine Zeit kommt.“']] }),
    done(S, v, p) { p.mood = clamp(p.mood + (v === 'ja' ? 1.5 : -.7), -5, 5); if (v === 'ja') S.promise = { id: p.id, day: S.day }; },
    echo: (S, v, p) => (v === 'ja' ? [`${p.last} zieht im Training mit`, 'Dein Versprechen hat ihn motiviert. Am Samstag wird er auf die Uhr schauen.'] : [`${p.last} wirkt enttäuscht`, 'Er hat genickt, aber man merkt ihm an, dass er sich mehr erhofft hatte.']) },
  schule: { day: 2, bis: 3, def: 'nein', make: S => Z.next(S)?.venue === 'home' && {}, show: S => ({ t: 'Eine Schule fragt nach Freikarten', x: 'Vier Klassen würden gern zum Heimspiel kommen.', o: [['ja', 'Einladen', `Kostet ${eur(60 * S.price)}`], ['nein', 'Absagen', '„Dieses Mal geht es leider nicht.“']] }),
    done(S, v) { if (v !== 'ja') return; const c = 60 * S.price; S.money -= c; S.ledger.push({ day: S.day, label: 'Freikarten', sum: -c }); F.cheer(S, 1.6, 'Freikarten für Schulen'); }, echo: (S, v, p, e, d) => v === 'ja' && ['Vier Klassen freuen sich auf das Heimspiel', F.felt(d)] },
  termin: { day: 3, def: 'nein', make: S => !!S.sponsor && {}, show: S => ({ t: `${S.sponsor.name} bittet zum Fototermin`, x: 'Die ganze Mannschaft soll einen Nachmittag lang Autogramme geben.', o: [['ja', 'Zusagen', `Bringt ${eur(fee(S))}, alle sind 3 % weniger frisch`], ['nein', 'Absagen', 'Die Mannschaft ruht sich aus']] }),
    done(S, v) { if (v !== 'ja') return; const c = fee(S); S.money += c; S.ledger.push({ day: S.day, label: 'Fototermine', sum: c }); for (const p of Z.mine(S).players) p.fresh = Math.max(20, p.fresh - 3); } },
  abwerben: { day: 3, stop: 1, make: (S, r) => M.wanted(S, r), show(S, e) { const p = M.at(S, e.role); return p?.id === e.sid && { t: `Ein anderer Verein wirbt um ${p.name} ${p.last}`, x: `${M.title(e.role, p)} mit ${p.stars} Sternen. Ohne mehr Gehalt ist der Posten ab morgen frei.`, o: [['ja', 'Gehalt erhöhen', `${eur(e.more)} mehr je Spieltag`], ['nein', 'Ziehen lassen', 'Du sparst das Gehalt und musst neu suchen']] }; },
    done: (S, v, p, e) => M.answer(S, e, v) },
  locken: { day: 2, stop: 1, make(S, r) { const l = S.youth.list.filter(p => p.age >= 16 && !p.zu && p.pot > Z.lv(S).ref + 2); if (!l.length || S.youth.lured === S.year) return null; S.youth.lured = S.year; const p = r.pick(l); return { pid: p.id, ask: 2000 + Math.round((p.pot - 55) / 5) * 1000, get: 5000 + Math.round((p.pot - 55) / 2) * 1000 }; },
    show: (S, e) => { const p = Y.get(S, e.pid); return p && !(p.zu && !S.wk.pick.locken) && { t: `Ein großer Verein lockt ${p.last} aus der A-Jugend`, x: `${p.name} ist ${p.age} und spielt auf ${p.pos}. Das Internat dort macht Eindruck.`, o: [['ja', 'Überzeugen', `Kostet ${eur(e.ask)} für Fahrdienst und Nachhilfe`], ['nein', 'Gehen lassen', `Bringt ${eur(e.get)} Ausbildungsentschädigung`]] }; },
    done(S, v, p, e) { const c = v === 'ja' ? -e.ask : e.get; if (v !== 'ja') Y.drop(S, e.pid); S.money += c; S.ledger.push({ day: S.day, label: c < 0 ? 'Jugend' : 'Ausbildungsentschädigung', sum: c }); } },
  schnuppern: { day: 1, bis: 2, def: 'nein', make(S, r) { const l = [...S.youth.list].filter(p => p.age >= 16).sort((a, b) => Z.main(b) - Z.main(a)).slice(0, 3); return l.length && { pid: r.pick(l).id }; },
    show: (S, e) => { const p = Y.get(S, e.pid); return p && { t: `Darf ${p.last} bei euch mittrainieren?`, x: `${p.name} (${p.age}, ${p.pos}) fällt in der A-Jugend auf und würde gern eine Woche bei den Großen mitmachen.`, o: [['ja', 'Mitmachen lassen', 'Deine Spieler erholen sich 2 % weniger'], ['nein', 'Noch nicht', '„Erst einmal in der A-Jugend.“']] }; },
    done(S, v, p) { if (v !== 'ja') return; p.tried = Z.main(p); Y.grow(p, 3.2); for (const q of Z.mine(S).players) q.fresh = Math.max(20, q.fresh - 2); }, echo(S, v, p) { if (v !== 'ja') return null; const g = Z.main(p) - p.tried; delete p.tried; return [`${p.last} hat bei euch mittrainiert`, g > 1 ? 'Er hat sich viel abgeschaut und wirkt deutlich weiter.' : g > .3 ? 'Ein bisschen hat es ihm gebracht.' : 'Ob es ihm etwas gebracht hat, lässt sich noch nicht sagen.']; } },
  // Feste Ereignisse: Sie kommen nicht zufällig, sondern zum Derby
  choreo: { fix: 1, day: 2, bis: 3, def: 'nein', make: S => rival(S, 'home') && { op: Z.next(S).op, c: Math.round(16 * Z.lv(S).money) * 100 }, show: (S, e) => ({ t: 'Die Fans planen etwas für das Derby', x: `Gegen ${Z.team(S, e.op).short} soll es eine Choreografie über die ganze Tribüne geben. Es fehlt noch Geld für den Stoff.`, o: [['ja', 'Dazugeben', `Kostet ${eur(e.c)}`], ['nein', 'Ablehnen', '„Dafür ist gerade kein Geld da.“']] }),
    done(S, v, p, e) { if (v !== 'ja') return; pay(S, e.c); e.m = S.choreo = rng(S, 43).pick(Object.keys(V.MOTIV).filter(k => k !== S.choreo)); }, echo: (S, v, p, e, d) => (v === 'ja' ? ['Die Fans nähen schon', `Was sie vorhaben, verraten sie nicht. Am Samstag vor dem Anwurf weißt du es. ${F.felt(d)}`] : ['Die Choreografie fällt aus', 'Die Fans haben es zur Kenntnis genommen.']) },
  fanbus: { fix: 1, day: 2, bis: 3, def: 'nein', make: S => rival(S, 'away') && { op: Z.next(S).op, c: V.ownTrip(S).bus * 2 }, show: (S, e) => ({ t: 'Die Fans wollen mit zum Derby', x: `Für das Auswärtsspiel gegen ${Z.team(S, e.op).short} würden zwei Busse voll. Zahlt der Verein die Fahrt?`, o: [['ja', 'Busse bezahlen', `Kostet ${eur(e.c)}`], ['nein', 'Selbst zahlen lassen', '„Das müsst ihr dieses Mal selbst stemmen.“']] }),
    done(S, v, p, e) { if (v === 'ja') pay(S, e.c); }, echo: (S, v, p, e, d) => (v === 'ja' ? ['Zwei Busse sind voll', `Eure Fans bekommen in der fremden Halle einen eigenen Block. ${F.felt(d)}`] : ['Nur ein paar Autos fahren mit', 'Ohne Busse kommen kaum eigene Fans mit zum Derby.']) },
  fund: { fix: 1, day: 2, bis: 4, def: 'nein', make(S) { const n = S.hall.neu; if (S.over || !n || n.fund || N.share(S) < .2) return null; n.fund = 1; return { c: Math.round(N.SIZES[n.size].price * .025 / 1000) * 1000 }; }, show: (S, e) => ({ t: 'Auf der Baustelle liegt ein alter Keller', x: 'Beim Graben sind die Bagger auf Gewölbe gestoßen. Das Denkmalamt will erst alles vermessen.', o: [['ja', 'Eigene Fachleute bezahlen', `Kostet ${eur(e.c)}, der Bau geht ohne Pause weiter`], ['nein', 'Auf das Amt warten', 'Kostenlos, aber die Arena wird vier Spieltage später fertig']] }),
    done(S, v, p, e) { if (v === 'ja') { S.money -= e.c; S.ledger.push({ day: S.day, label: 'Neue Arena', sum: -e.c }); } else if (S.hall.neu) { S.hall.neu.left += 4; S.hall.neu.total += 4; } } },
  richt: { fix: 1, day: 3, bis: 4, def: 'nein', make(S) { const n = S.hall.neu; if (S.over || !n || n.richt || N.share(S) < .7) return null; n.richt = 1; return { c: 8000 }; }, show: (S, e) => ({ t: 'Richtfest auf der Baustelle', x: 'Das Dach der neuen Arena sitzt. Sollen die Fans mitfeiern?', o: [['ja', 'Alle einladen', `Kostet ${eur(e.c)}`], ['nein', 'Nur mit den Bauleuten', 'Ein Bier auf dem Gerüst genügt']] }),
    done(S, v, p, e) { if (v === 'ja') { S.money -= e.c; S.ledger.push({ day: S.day, label: 'Fanarbeit', sum: -e.c }); F.cheer(S, 4, 'Richtfest der neuen Arena'); } }, echo: (S, v, p, e, d) => v === 'ja' && ['Das Richtfest war ein Erlebnis', F.felt(d)] },
  protest: { fix: 1, day: 1, bis: 3, def: 'nein', make(S) { if (S.over || S.fans >= 30 || S.fan.angry === S.year * 100 + Math.floor(S.day / 5)) return null; S.fan.angry = S.year * 100 + Math.floor(S.day / 5); return { c: Math.round(18 * Z.lv(S).money) * 100 }; }, show: (S, e) => ({ t: 'Der Fanklub verlangt eine Aussprache', x: 'Die Stimmung ist schlecht. Der Vorsitzende will wissen, wie es weitergeht.', o: [['ja', 'Zum Fanabend einladen', `Kostet ${eur(e.c)}`], ['nein', 'Keine Zeit', '„Wir müssen uns auf das Spiel konzentrieren.“']] }),
    done(S, v, p, e) { if (v === 'ja') { S.money -= e.c; S.ledger.push({ day: S.day, label: 'Fanarbeit', sum: -e.c }); F.cheer(S, 5, 'Fanabend'); } else F.cheer(S, -1.5, 'Aussprache abgelehnt'); }, echo: (S, v, p, e, d) => (v === 'ja' ? ['Der Fanabend dauerte bis Mitternacht', `Es wurde laut, aber am Ende gab es Applaus. ${F.felt(d)}`] : ['Der Fanklub ist verärgert', `Die Absage kam nicht gut an. ${F.felt(d)}`]) },
  anfrage: { fix: 1, press: 1, day: 1, bis: 3, show: (S, e) => press(S, e, 'Das Hallen-Echo hat eine Frage', 'Morgen steht deine Antwort in der Zeitung.') },
  pk: { fix: 1, press: 1, day: 4, show: (S, e) => press(S, e, 'Pressekonferenz vor dem Spiel', 'Die Mikrofone stehen, die Kameras laufen.') },
  presse: { fix: 1, day: 4, def: 'ruhig', show: (S) => ({ t: 'Das Hallen-Echo fragt nach deinem Ziel', x: `Was sagst du vor dem Spiel gegen ${Z.team(S, Z.next(S).op).short}?`, o: [['laut', '„Wir gewinnen das.“', 'So steht es morgen in der Zeitung'], ['ruhig', '„Es wird schwer.“', 'So steht es morgen in der Zeitung']] }),
    done(S, v) { if (v === 'laut') { F.cheer(S, 1, 'Deine Ansage in der Zeitung'); S.boast = S.day; } }, echo: (S, v, p, e, d) => (v === 'laut' ? ['„Wir gewinnen das“ steht heute in der Zeitung', `${F.felt(d)} Jetzt müsst ihr liefern.`] : ['Dein Satz in der Zeitung', 'Kaum jemand spricht darüber.']) },
};
const press = (S, e, t, x) => { const q = Pr.now(S, e); return q ? { t, x, q, o: [...Object.entries(q.a), ...Object.entries(Pr.WAYS)] } : { t, x: '', said: e.a.map(a => a[1]), way: Pr.WAYS[e.done] }; };
const rival = (S, venue) => { const n = !S.over && Z.next(S); return n && n.venue === venue && V.derby(S.teams, S.me, n.op) === 2; };
const pay = (S, c) => { S.money -= c; S.ledger.push({ day: S.day, label: 'Fanarbeit', sum: -c }); F.cheer(S, .8, 'Hilfe für die Fans'); };
const fee = S => Math.round(2200 * Z.lv(S).money / 100) * 100;
const rest = S => { for (const t of S.teams) for (const p of t.players) { p.fresh = 100; p.inj = 0; } };
// Die neue Saison beginnt mit der Vorbereitung, fünf Wochen vor dem ersten Spiel
function summer(S) {
  S.pre = S.year; Kp.check(S); Eg.check(S); S.wd = 6; S.wk = { day: 0, pick: {}, ev: [] }; S.brk = E.vor(S)[0];
  if (S.laune) { for (const p of Z.mine(S).players) if (p.since !== S.year) p.mood = clamp(S.laune + (p.id === S.laune1 ? 1.5 : 0), -5, 5); delete S.laune; delete S.laune1; }
  Ps.open(S, 'sommer'); Ps.week(S); S.rev++;
}
// Neue Woche: höchstens zwei besondere Ereignisse
export function begin(S) {
  if (S.day === 0 && !S.results.length && !S.trained && S.pre !== S.year) return summer(S); if (S.brk) Ps.close(S);
  const r = rng(S, 41), ev = []; if (S.day && winter(S) && !S.over) { if (!S.brk) rest(S); const weary = E.campTired(S); for (const t of S.teams) for (const p of t.players) p.fresh = 100 - (t.id === S.me ? weary : 0); } delete S.brk;
  Kp.check(S); Eg.check(S); S.wd = 0; S.wk = { day: S.day, pick: {}, ev }; if (!S.over) { T.tick(S); A.tick(S); K.tick(S); R.tick(S); S.staff.news = M.tick(S); Y.tick(S); Ez.tick(S); S.wk.gift = E.gift(S); }
  const free = Object.keys(TYPES).filter(k => !TYPES[k].fix); if (S.day) for (const k of [r.pick(free), r.pick(free)]) { if (ev.some(e => e.k === k) || !r.chance(.62)) continue; const x = TYPES[k].make(S, r); if (x) ev.push({ k, ...x }); }
  for (const k of ['choreo', 'fanbus', 'protest', 'fund', 'richt']) { const x = TYPES[k].make(S); if (x) ev.push({ k, ...x }); }
  ev.push(...Pr.plan(S, rng(S, 47))); S.wk.due = Pr.due(S); E.run(S); S.rev++;
}
export function ensure(S) { E.init(S); Kp.check(S); Eg.check(S); if (S.wk && S.wd !== undefined) return S; begin(S); S.wk.ev = []; if (S.trained) S.wd = 5; return S; }

export const FOCUS_X = { angriff: 'Feldspieler verbessern vor allem den Angriff', abwehr: 'Feldspieler verbessern vor allem die Abwehr', tor: 'Torhüter lernen fast doppelt so schnell', kondition: 'Langsamer müde im Spiel, kostet etwas Frische', talente: 'Bis 21 Jahre fast doppelt so schnell, alle anderen kaum', erholung: 'Viel frischer und kaum Verletzungen, wenig Fortschritt' };
export const INT_X = { locker: 'Viel Erholung, wenig Fortschritt', normal: 'Ausgewogen', hart: 'Mehr Fortschritt, müder, höheres Verletzungsrisiko' };
// Termine der laufenden Woche: erlebte mit Rückmeldung, geplante mit dem Weg zum Kalender
function termine(S) {
  const out = []; for (let i = 0; i < 7; i++) { const e = E.at(S, E.dn(dateOf(S, i))), T = e && E.EVENTS[e.id]; if (!e || out.some(x => x.cal === e)) continue;
    if (e.done ? e.t : 1) out.push({ id: 'cal', cal: e, day: e.done && T.tage ? i + T.tage - 1 : i, bis: E.inviting(S, e) ? 6 : i, info: E.inviting(S, e) ? 1 : 0, t: e.done ? e.t : `Geplant: ${T.n}`, x: e.done ? e.x : T.x, ...(e.done ? {} : { go: ['start', 'kalender', 'Zum Kalender'] }) }); }
  return out;
}
const firmen = S => S.offers.map(o => [o.id, o.name, `${eur(o.week)} je Spieltag${o.win ? `, ${eur(o.win)} je Sieg` : ''}${o.bonus ? `, ${eur(o.bonus)} bei Platz ${S.goal} oder besser` : ''}`]);
// Angebote, Transferfenster und Wechsel der Liga
function markt(S, add, day, bis) {
  const M = S.tm, w = T.win(S), me = Z.mine(S);
    for (const b of M.bids) { const p = me.players.find(x => x.id === b.pid); if (p) add(`bid${b.n}`, day, `${Z.team(S, b.to).short} will ${p.last}`, `Das Angebot: ${eur(b.fee)}. Sein Marktwert liegt bei ${eur(T.value(S, p))}.${F.loved(S, p) ? ' Er ist der Liebling der Fans.' : Eg.isOwn(S, p) ? ' Er kommt aus eurer eigenen Jugend.' : ''}`, { bis, info: S.brk ? 0 : 1, go: ['markt', 'angebote', 'Zum Angebot'] }); }
    if (w) add('markt', day, w.last ? 'Das Transferfenster schließt am Samstag' : 'Das Transferfenster ist offen', w.last ? 'Danach geht erst wieder etwas in der nächsten Wechselfrist.' : `Bis zum ${w.end}. Spieltag kannst du Spieler holen und verkaufen.`, { bis, info: S.brk ? 0 : 1, go: ['markt', 'suche', 'Zum Transfermarkt'] });
    M.notes.forEach((x, i) => add(`tm${i}`, day, x.t, x.x, { go: x.warn ? ['team', 'vertrag', 'Zu den Verträgen'] : ['markt', 'wechsel', 'Alle Wechsel'] }));
}
function staffel(S, add, day) { // neue Staffeleinteilung
  const me = Z.mine(S); const own = S.moves.find(x => x.id === S.me), l = S.moves.filter(x => x !== own), far = S.teams.filter(t => t !== me).map(t => [t, km(t.geo, me.geo)]).sort((a, b) => b[1] - a[1])[0];
    add('staffel', day, own ? `Ihr spielt jetzt in der Staffel ${Z.STAFFEL[own.to]}` : 'Die neuen Staffeln stehen fest', `${own ? `Die Staffel ${Z.STAFFEL[own.from]} liegt hinter euch. Nach allen Auf- und Abstiegen sind die Wege so für alle zusammen am kürzesten. ` : ''}${l.length ? `${own ? 'Außerdem wechseln' : l.length > 1 ? 'Es wechseln' : 'Es wechselt'} ${l.slice(0, 6).map(x => `${Z.team(S, x.id).short} (von ${Z.STAFFEL[x.from]} nach ${Z.STAFFEL[x.to]})`).join(', ')}. ` : own ? '' : 'Kein Verein muss die Staffel wechseln. '}Eure weiteste Fahrt geht zu ${far[0].short}, ${Math.round(far[1])} km Luftlinie.`, { go: ['liga', 'karte', 'Zur Karte'] }); 
}
function pause(S) { // Eingang in Vorbereitung und Winterpause
  const d = S.brk, q = S.pz, so = S.day === 0, e = termine(S).find(x => x.cal.done && x.cal.t && d >= x.cal.d && d < x.cal.d + (E.EVENTS[x.cal.id].tage || 1)), g = E.phase(S), n = Math.ceil((g[1] + 1 - d) / 7), out = [], add = (id, day, t, x, o = {}) => out.push({ id, day, bis: day, t, x, pick: null, ...o }), plan = { go: ['start', 'kalender', 'Im Kalender planen'] };
  if (e) out.push({ ...e, day: 6, bis: 6, pick: null }); const mo = Ps.monday(S) && q?.n, woche = E.at(S, d) || E.ahead(S).find(x => E.week(x.d) === E.week(d)), ziel = so ? 'zur ersten Trainingswoche der Saison' : 'zur Trainingswoche vor der Rückrunde';
  if (mo && so && q.n === 1) { add('mon', 6, `${Z.team(S, S.me).short} startet in die Vorbereitung`, `Ziel des Vorstands: ${S.goal === 1 ? 'Meister werden' : `Platz ${S.goal} oder besser`}. Das erste Spiel ist am ${long(matchDate(S, 0))}.`, { top: 1 }); if (S.moves) staffel(S, add, 6); if (S.note) add('note', 6, 'Abschied und Nachwuchs', S.note); }
  if (mo) for (const [i, x] of Ps.news(S).entries()) add(`pn${i}`, 6, x.t, x.x);
  if (mo && !q.holy) { const f = Ps.focus(S); add('pz', 6, 'Woran arbeitet ihr in dieser Woche?', 'Wie es lief, erzählt der Co-Trainer am nächsten Montag.', { o: Object.entries(Ps.FOCUS).map(([k, [t, x]]) => [k, t, x]), pick: f }); }
  add('pause', 6, `${n > 1 ? `Noch ${n} Wochen` : 'Noch eine Woche'} bis ${ziel}`, woche ? (woche.done ? 'Der Termin für diese Woche ist schon vorbei.' : `In dieser Woche steht ${E.EVENTS[woche.id].n} im Kalender, am ${short(new Date(woche.d * 864e5))}`) : `In dieser Woche ist noch Platz für einen Termin. ${so && n < 3 && E.first(S, 'eroeff') !== null ? 'Jetzt wäre ein guter Zeitpunkt für die Saisoneröffnung mit den Fans.' : E.first(S, 'lager') !== null ? 'Wie wäre es mit einem Trainingslager oder einem Testspiel?' : 'Ein Testspiel oder ein Abend mit der Mannschaft ginge noch.'}`, plan);
  if (so && !S.sponsor) add('sponsor', 6, 'Drei Firmen wollen auf dein Trikot', 'Bis zur ersten Trainingswoche musst du dich entscheiden.', { o: firmen(S), go: ['verein', 'sponsor', 'Am Schreibtisch ansehen'] });
  if (mo && !q.holy) markt(S, add, 6, 6);
  if (mo && so && q.n === 1) for (const [i, x] of Pn.remind(S).entries()) add(`notiz${i}`, 6, x.t, x.x, { go: x.go });
  if (mo && so && q.n > 1) { const go = { go: ['verein', 'trikot', 'Zu den Entwürfen'] }; if (R.open(S)) { if (S.shirt.news) add('trikotw', 6, S.shirt.news.t, S.shirt.news.x, go); else if (!S.shirt.vote) add('trikot', 6, 'Die Entwürfe für das neue Trikot sind da', 'Stellst du es früh vor, tragen es die Fans schon beim ersten Spiel.', go); } const w = q.n > 2 && K.open(S); if (w && !w.sold) add('abo', 6, 'Der Verkauf der Dauerkarten kann beginnen', 'Je früher du anfängst, desto mehr verkaufst du. Das Geld kommt sofort in die Kasse.', { go: ['halle', 'abo', 'Zu den Dauerkarten'] }); }
  return out;
}
// Alle Einträge der Woche. s: Kurzform für die Wochenleiste, plan: gehört zum Training
export function entries(S) {
  if (S.over) return []; if (S.brk) return pause(S); const w = S.wk.pick, plan = Z.currentPlan(S), out = [], add = (id, day, t, x, o = {}) => out.push({ id, day, bis: day, t, x, ...o });
  const sun = S.wd === 6, me = Z.mine(S), n = !sun && Z.next(S), op = n && Z.team(S, n.op), opt = (O, X) => Object.entries(O).map(([k, l]) => [k, l, X[k]]);
  if (sun) { const N = S.news.at(-1), m = S.results.at(-1).find(x => [x.h, x.a].includes(S.me)), sum = S.ledger.filter(x => x.day === N.day).reduce((a, x) => a + x.sum, 0); add('er', 6, N.title, `${Z.team(S, m.h).short} gegen ${Z.team(S, m.a).short} ${m.hs}:${m.as}. ${N.kurz || N.lead}`, { s: 'Ergebnisse', go: ['start', 'zeitung', 'Zur Zeitung'] }); for (const [i, x] of (S.wk.after || []).entries()) add(`n${i}`, 6, x.t, x.x, { ...(x.go ? { go: x.go } : {}), ...(x.mom ? { mom: x.mom } : {}) }); add('kasse', 6, `Kasse: ${sum >= 0 ? '+' : ''}${eur(sum)} an diesem Spieltag`, `Der Kontostand liegt bei ${eur(S.money)}.`, { go: ['verein', 'geld', 'Zu den Finanzen'] }); }
  else add('er', 6, 'Die Liga spielt', 'Am Sonntag erscheint die Zeitung mit allen Ergebnissen.', { s: 'Ergebnisse' });
  out.push(...termine(S)); if (S.wk.gift && !sun) add('gift', 0, S.wk.gift.t, S.wk.gift.x);
  if (sun && winter(S) && E.gap(S)) add('pause', 6, 'Die Winterpause beginnt', `Die Rückrunde startet am ${long(matchDate(S, S.day))}. Bis dahin ist Zeit für ein Trainingslager oder ein Testspiel. Angehalten wird an jedem Montag.`, { top: 1, go: ['start', 'kalender', 'Im Kalender planen'] });
  if (S.ez?.say && !sun) add('einzel', 0, S.ez.say.t, S.ez.say.x, { go: ['team', 'entw', 'Zur Entwicklung'] });
  if (S.day === 0 && !S.sponsor && !sun) add('sponsor', 0, 'Wähle deinen Hauptsponsor', 'Drei Firmen wollen auf dein Trikot.', { stop: 1, o: firmen(S), go: ['verein', 'sponsor', 'Am Schreibtisch ansehen'] });
  if (!sun) {
    const ex = T.expiring(S), names = l => `${l.slice(0, 5).map(p => p.last).join(', ')}${l.length > 5 ? ` und ${l.length - 5} weitere` : ''}`;
    markt(S, add, 0, 4);
    if (ex.length && [reg(S) / 2, reg(S) - 5, reg(S) - 1].includes(S.day)) add('vertrag', 0, ex.length > 1 ? `${ex.length} Verträge laufen im Sommer aus` : 'Ein Vertrag läuft im Sommer aus', `${names(ex)}. Andere Vereine dürfen schon mit ihnen reden.`, { go: ['team', 'vertrag', 'Zu den Verträgen'] });
  }
  if (!sun) {
    const c = S.youth.cand.find(p => p.id === S.youth.fresh), old = Y.leaving(S); if (c) add('talent', 0, `Talent entdeckt: ${c.name} ${c.last}`, `${c.age} Jahre, ${c.pos}. Er überlegt noch drei Wochen, ob er in deine A-Jugend kommt.`, { go: ['team', 'jugend', 'Zur Jugend'] });
    for (const [id, l] of S.youth.over || []) { const p = Y.get(S, id), q = l.map(x => me.players.find(y => y.id === x)).filter(Boolean); if (p && q.length) add(`over${id}`, 0, `${p.last} hat ${q.map(x => x.last).join(' und ')} überholt`, `Der Jugendtrainer hält ${p.name} ${p.last} (${p.age}) auf ${p.pos} inzwischen für stärker. ${Y.would(S, p)}`, { go: ['team', 'jugend', 'Zur Jugend'] }); }
    if (S.staff.news) add('jobs', 0, 'Neue Bewerbungen liegen vor', 'Für jeden Posten im Verein gibt es neue Kandidaten.', { go: ['verein', 'stab', 'Zu den Mitarbeitern'] });
    if (old.length && S.day === reg(S) - 3) add('alt', 0, old.length > 1 ? `${old.length} Talente sind bald zu alt für die A-Jugend` : `${old[0].last} ist bald zu alt für die A-Jugend`, `${old.map(p => `${p.last} (${p.pos})`).join(', ')}. Gib ihnen bis zum Saisonwechsel einen Vertrag ab Sommer oder hol sie gleich in die Mannschaft, sonst verlassen sie den Verein.`, { go: ['team', 'jugend', 'Zur Jugend'] });
  }
  if (!sun && S.day === 0 && S.pz?.end) add('fit', 0, S.pz.end.t, `Der Co-Trainer: ${S.pz.end.x}`);
  if (S.day === 0 && S.moves && !sun && !S.pre) staffel(S, add, 0);
  if (S.day % 6 === 0 && !sun && F.empty(S)) add('shop', 0, 'Der Fanshop ist leer', `${S.day ? '' : 'Vor den ersten Heimspielen kaufen die Fans die meisten Trikots. '}Bestelle Ware oder lass das Lager automatisch füllen.`, { go: ['verein', 'shop', 'Zum Fanshop'] });
  const nf = A.fresh(S), tafel = nf.filter(o => o.k === 'tafel').length, where = !tafel ? 'auf deinen Banden' : tafel === nf.length ? 'auf der Anzeigetafel' : 'auf Banden und Anzeigetafel'; if (nf.length && !sun) add('werbung', 0, nf.length > 1 ? `${nf.length} Firmen wollen ${where} werben` : `Eine Firma will ${where} werben`, `${nf.map(o => `${o.firm}: ${o.k === 'tafel' ? 'Anzeigetafel' : 'Bande'}, ${eur(o.fee)} je Spieltag für ${o.len} Spieltage`).join('. ')}. Die Angebote gelten höchstens drei Wochen.`, { bis: 4, info: 1, go: ['halle', 'werbung', 'Zu den Angeboten'] });
  if ((S.day === 0 || winter(S)) && !sun) { const o = A.open(S), f = A.fee(S.level); if (o.length) add('auflagen', 0, S.day ? 'Ab jetzt kosten offene Auflagen Strafe' : 'Die Liga stellt Auflagen für die Halle', `Es fehlt noch: ${o.map(x => x.t).join(', ')}. ${S.day ? 'Die Liga verlangt' : 'Wer das bis zur Winterpause nicht wenigstens im Bau hat, zahlt danach'} je Punkt ${eur(f)} bei jedem Heimspiel.`, { go: ['halle', 'bau', 'Zum Ausbau'] }); }
  { const w = !sun && K.open(S), go = { go: ['halle', 'abo', 'Zu den Dauerkarten'] }; if (w && !w.sold) add('abo', 0, w.k === 'saison' ? 'Der Verkauf der Dauerkarten kann beginnen' : 'Zeit für Rückrundenkarten', `${w.left > 1 ? `Dafür bleiben noch ${w.left} Wochen. Je früher du anfängst, desto mehr verkaufst du.` : 'Das ist die letzte Woche dafür.'} Das Geld kommt sofort in die Kasse.`, { bis: 4, info: 1, ...go }); else if (S.abo.news && !sun) add('abon', 0, S.abo.news.t, S.abo.news.x, go); }
  if (!sun && R.open(S)) { const go = { go: ['verein', 'trikot', 'Zu den Entwürfen'] }, n = R.WEEKS - S.day; if (S.shirt.news) add('trikotw', 0, S.shirt.news.t, S.shirt.news.x, { bis: 4, info: 1, ...go }); else if (!S.shirt.vote) add('trikot', 0, 'Die Entwürfe für das neue Trikot sind da', `${n > 1 ? `Du hast noch ${n} Wochen Zeit.` : 'Das ist die letzte Woche dafür.'} In den ersten Spielen nach der Vorstellung kaufen die Fans die meisten Trikots.`, { bis: 4, info: 1, ...go }); }
  if (S.day === 0 && S.note && !sun && !S.pre) add('note', 0, 'Abschied und Nachwuchs', S.note);
  if (!sun) (S.wk.due || []).forEach((x, i) => add(`due${i}`, 0, x.t, x.x));
  if (winter(S) && !sun) add('winter', 0, 'Die Winterpause ist vorbei', 'Alle Spieler sind ausgeruht und gesund zurück.');
  const tired = Z.ready(me).filter(p => p.fresh < Z.TIRED).map(p => p.last);
  add('mon', 0, S.day ? (winter(S) ? 'Zurück im Training' : 'Der Tag nach dem Spiel') : 'Die neue Saison beginnt', !S.day ? `Ziel des Vorstands: ${S.goal === 1 ? 'Meister werden' : `Platz ${S.goal} oder besser`}.` : tired.length ? `Müde sind noch ${tired.length > 6 ? `${tired.slice(0, 6).join(', ')} und ${tired.length - 6} weitere` : tired.join(', ')}.` : 'Alle sind frisch.', { s: 'Auswertung', plan: 1, cur: plan.mon, o: [['aus', 'Auslaufen', 'Normale Erholung'], ['frei', 'Trainingsfrei', 'Mehr Erholung, etwas weniger Entwicklung'], ['lauf', 'Laufeinheit', 'Weniger Erholung, mehr Ausdauer']] });
  add('focus', 1, 'Schwerpunkt der Trainingswoche', S.plan.auto ? 'Der Co-Trainer hat vorgeplant. Du kannst es für diese Woche ändern.' : 'Deine Vorgabe steht. Du kannst sie für diese Woche ändern.', { s: 'Training', plan: 1, cur: plan.focus, o: opt(Z.FOCUS, FOCUS_X) });
  if (!sun) Z.hints(S).slice(0, 2).forEach((h, i) => add(`rat${i}`, 2, `Co-Trainer: ${h.t}`, h.x, i ? {} : { s: 'Büro' })); else add('rat0', 2, 'Büro', '', { s: 'Büro' });
  if (S.works?.length && !sun) add('bau', 2, 'Neues von der Baustelle', S.works.map(x => `${Z.RULES.upgrades[x.k].name}: noch ${Z.weeks(x.left)}.`).join(' '), { go: S.works.every(x => ['geraete', 'physio', 'jugend', 'kabine'].includes(x.k)) ? ['halle', 'raum', 'Zu den Räumen'] : ['halle', 'bau', 'Zur Halle'] });
  add('intens', 3, 'Wie hart wird die letzte Einheit?', 'Danach geht es nur noch um die Frische.', { s: 'Training', plan: 1, cur: plan.intens, o: opt(Z.INTENS, INT_X) });
  if (op) {
    const top = op.players.filter(p => p.pos !== 'TW' && !p.inj && !p.ban).sort((a, b) => b.att - a.att).slice(0, 3), miss = op.players.filter(p => p.inj || p.ban).map(p => p.last);
    if (S.trained) add('be', 4, 'Bericht aus dem Training', S.trainNote || 'Die Trainingswoche ist abgeschlossen.');
    const tipp = S.wd === 4 && defence(S), sub = (d, x) => (S.lastDef === d ? `Wie zuletzt. ${x}` : x);
    add('def', 4, `Besprechung: ${op.short}`, `Gefährlich sind ${top.map(p => `${p.last} (${p.pos})`).join(', ')}.${miss.length ? ` Es ${miss.length > 1 ? 'fehlen' : 'fehlt'} ${miss.join(', ')}.` : ''} Womit deckt ihr?`, { rat: tipp && `${Z.hasCo(S)}: „${tipp.text}${tipp.sure ? '' : ' Ganz sicher bin ich mir aber nicht.'}“`, s: 'Gegner', cur: S.tac?.def || '6-0', plan: 1, o: [['6-0', '6-0', sub('6-0', 'Macht den Kreis dicht, lässt Rückraumwürfe zu')], ['5-1', '5-1', sub('5-1', 'Stört den Spielaufbau, kostet etwas Kraft')], ['3-2-1', '3-2-1', sub('3-2-1', 'Viele Ballgewinne, offen am Kreis, kostet viel Kraft')]] });
    const tb = Z.table(S), pl = id => tb.findIndex(t => t.id === id) + 1, home = n.venue === 'home', derby = V.derby(S.teams, S.me, op.id), way = V.ownTrip(S);
    if (way?.far) add('reise', 2, `Weite Fahrt: ${way.km} km zu ${op.short}`, `Der Bus braucht etwa ${V.duration(way.hours)}. Wann fahrt ihr los?`, { bis: 4, info: 1, top: 1, plan: 1, cur: 'bus', o: [['bus', 'Am Spieltag', `Kostet ${eur(way.bus)}, alle sind ${way.tired.bus} % weniger frisch`], ...(S.money >= way.hotel || way.how === 'hotel' ? [['hotel', 'Freitag, mit Hotel', `Kostet ${eur(way.hotel)}, ${way.tired.hotel ? `nur ${way.tired.hotel} % weniger frisch` : 'alle bleiben frisch'}`]] : [])] });
    add('sp', 5, `${derby === 2 ? (home ? 'Derby in eigener Halle' : 'Auswärtsderby') : derby ? 'Nachbarschaftsduell' : home ? 'Heimspiel' : 'Auswärts'} gegen ${op.short}`, `${derby === 2 ? 'Es geht gegen den Erzrivalen: Ein Sieg begeistert die Fans, eine Niederlage schmerzt doppelt. ' : derby ? 'Man kennt sich: Gegen die Nachbarn wollen die Fans besonders gern gewinnen. ' : ''}${inPo(S) ? `${dayName(S, S.day)}${(S.day - reg(S)) % 2 ? `. Das Hinspiel endete ${(m => `${m.hs}:${m.as} für ${m.hs === m.as ? 'niemanden' : Z.team(S, m.hs > m.as ? m.h : m.a).short}`)(S.results.at(-1).find(x => [x.h, x.a].includes(S.me)))}` : ''}` : S.results.length ? `Platz ${pl(S.me)} gegen Platz ${pl(op.id)}` : 'Der erste Spieltag'}. Halle: ${(home ? me : op).hall}.${home ? ` Erwartet werden ${Z.crowdFor(S).toLocaleString('de-DE')} Zuschauer.` : ` Die Fahrt (${way.km} km) kostet ${eur(way.cost)}${way.loss ? ` und ${way.loss} % Frische` : ''}.`}`, { s: derby === 2 ? 'Derby' : derby ? 'Nachbarn' : 'Spieltag' });
  } else { add('def', 4, 'Gegner', '', { s: 'Gegner' }); add('sp', 5, 'Spieltag', '', { s: 'Spieltag' }); }
  { const B = S.band, go = { go: ['team', 'werte', 'Zum Kader'] }, c = Kp.captain(S), v = Kp.vice(S); for (const [i, x] of Kp.news(S).entries()) add(`binde${i}`, x.wd, x.t, x.x); for (const [i, x] of Eg.news(S).entries()) add(`eig${i}`, x.wd, x.t, x.x, { mom: x.mom }); if (!sun) for (const [i, x] of Pn.remind(S).entries()) add(`notiz${i}`, 0, x.t, x.x, { go: x.go }); // Kapitän
    if (!sun && B?.must) add('kapitaen', 0, 'Ihr braucht einen neuen Kapitän', `${B.must.name} hat den Verein verlassen. Bis du entscheidest, trägt ${B.must.by} die Binde.`, { bis: 4, info: 1, ...go }); else if (!sun && B?.sug && c && v) add('kapitaen', 0, 'Wer trägt die Kapitänsbinde?', `Dein Co-Trainer schlägt ${c.name} ${c.last} vor, als Stellvertreter ${v.name} ${v.last}. Bis zum nächsten Spiel kannst du es ändern.`, { bis: 4, info: 1, ...go }); }
  if (!sun) for (const [i, x] of (S.wk.echo || []).entries()) add(`echo${i}`, x.day, x.t, x.x);
  for (const e of S.wk.ev) { const T = TYPES[e.k], p = e.pid && P(S, e.pid); if (e.pid && !p) continue; const x = T.show(S, e, p); if (!x) continue; out.push({ id: e.k, day: T.day, bis: T.bis ?? T.day, stop: T.stop, def: T.def, press: T.press, ev: e, ...x }); }
  return out.map(e => ({ ...e, pick: e.ev?.done || w[e.id] || (e.id === 'sponsor' ? S.sponsor?.id : null) || (e.plan ? e.cur : null) }));
}
export const isOpen = e => !!e.o && !e.pick;
// Was an Tag d im Eingang liegt; Offenes mit Frist und das Transferfenster wandern mit
export const items = (S, d = S.wd) => entries(S).filter(e => e.day === d || (d === S.wd && e.day < d && d <= e.bis && (isOpen(e) || e.info))).sort((a, b) => (b.cal?.done ? 1 : 0) - (a.cal?.done ? 1 : 0) || (S.brk ? 0 : (isOpen(b) ? 1 : 0) - (isOpen(a) ? 1 : 0)) || (b.top ? 1 : 0) - (a.top ? 1 : 0) || (b.s ? 1 : 0) - (a.s ? 1 : 0));
export function choose(S, id, v) {
  const e = entries(S).find(x => x.id === id); if (!e?.o?.some(o => o[0] === v) || e.ev?.done) return false;
  if (e.press) { Pr.answer(S, e.ev, v); S.rev++; return true; }
  if (id === 'pz') Ps.pick(S, v); else if (id === 'sponsor') S.sponsor = S.offers.find(o => o.id === v); else if (id === 'def') (S.tac ||= {}).def = v; else S.wk.pick[id] = v; S.rev++; return true;
}
// Muss heute noch entschieden werden, bevor der Tag enden kann?
export const blocked = S => items(S).find(e => e.stop && isOpen(e));
export function step(S) { // ein Tag vergeht
  if (S.wd === 6) { const n = E.nextStop(S), neu = !S.brk; if (!n) { begin(S); return; } const back = Z.mine(S).players.filter(p => p.inj).map(p => p.last); if (neu) rest(S); S.brk = n; if (neu) Ps.open(S, 'winter', back); if (Ps.monday(S)) Ps.week(S); Ps.event(S, E.run(S)); S.rev++; return; } if (S.wd === 5 || blocked(S)) return;
  const tell = (t, x) => (S.wk.echo ||= []).push({ day: S.wd + 1, t, x }); for (const ev of S.wk.ev) if (Pr.is(ev)) for (const x of Pr.settle(S, ev, S.wd >= (TYPES[ev.k].bis ?? TYPES[ev.k].day))) tell(...x);
  for (const e of entries(S)) if (e.ev && !e.press && !e.ev.done && e.day <= S.wd && (e.pick || e.bis <= S.wd)) { const v = e.pick || e.def; e.ev.done = v; const p = e.ev.pid && P(S, e.ev.pid), was = S.fans, T_ = TYPES[e.ev.k]; if (e.ev.pid && !p) continue; T_.done(S, v, p, e.ev); const x = T_.echo?.(S, v, p, e.ev, S.fans - was); if (x) (S.wk.echo ||= []).push({ day: S.wd + 1, t: x[0], x: x[1] }); }
  if (S.blow) { tell(S.blow.t, S.blow.x); delete S.blow; }
  S.wd++; if (S.wd === 4) { Z.train(S); Ps.legs(S); } if (S.wd === 5) V.arrive(S); E.run(S); S.rev++;
}
// Nach dem verbuchten Spiel: Sonntag, mit den Folgen der Versprechen
export function sunday(S) {
  const after = [], m = S.results.at(-1).find(x => [x.h, x.a].includes(S.me)), lost = (m.h === S.me ? 1 : -1) * (m.hs - m.as) < 0, d = S.day - 1; if (S.blow) { after.push(S.blow); delete S.blow; } after.push(...Pr.sunday(S, d, lost, !lost && m.hs !== m.as));
  if (S.promise?.day === d) { const p = P(S, S.promise.id); if (p) { const ok = p.lastMin >= 15; p.mood = clamp(p.mood + (ok ? 1 : -3), -5, 5); after.push(ok ? { t: `${p.last} dankt für das Vertrauen`, x: `Er hat ${Math.round(p.lastMin)} Minuten gespielt, wie versprochen.` } : { t: `${p.last} ist enttäuscht`, x: 'Du hattest ihm Einsatzzeit versprochen. Seine Form leidet.' }); } }
  if (S.boast === d && lost) { F.cheer(S, -2.2, 'Leeres Versprechen in der Zeitung'); after.push({ t: 'Deine Ansage fällt dir auf die Füße', x: 'Nach „Wir gewinnen das“ und einer Niederlage sind einige Fans verärgert.' }); }
  const big = V.derby(S.teams, m.h, m.a); if (big === 1 && m.hs !== m.as) after.unshift(lost ? { t: 'Ausgerechnet gegen die Nachbarn', x: 'Die Fans ärgern sich über diese Niederlage etwas mehr als sonst.' } : { t: 'Die Nachbarn sind geschlagen', x: 'Darüber freuen sich eure Fans ein bisschen mehr als über andere Siege.' });
  if (big === 2 && m.hs !== m.as) after.unshift(lost ? { t: 'Die Derbyniederlage sitzt tief', x: 'In der Stadt gibt es heute nur ein Thema. Die Fans sind verärgert.' } : { t: 'Derbysieger!', x: 'Eure Fans feiern bis in die Nacht. Die Begeisterung im Umfeld wächst deutlich.' });
  const ch = V.MOTIV[V.motiv(S)]; if (ch) after.push({ t: 'Alle reden über die Choreo', x: ch });
  if (S.po?.note) { after.unshift(S.po.note); delete S.po.note; } after.push(...T.promises(S)); if (S.youth.last) after.push(S.youth.last); for (const x of [N.site(S), R.report(S), F.report(S), A.report(S)]) if (x) after.push(x); delete S.promise; delete S.boast; S.wd = 6; { const x = E.report(S, !lost && m.hs !== m.as); if (x) after.unshift(x); } E.run(S); after.unshift(...(S.mile || [])); delete S.mile; S.wk.after = after; S.rev++;
}
// Frische zum heutigen Tag: Sie wächst von Tag zu Tag bis zum Ende des Trainings
export const freshNow = (S, p) => (S.brk || S.trained || S.wd >= 4 || p.inj ? p.fresh : p.fresh + (Z.recovered(S, p, Z.currentPlan(S)) - p.fresh) * S.wd / 4);
