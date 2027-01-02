// Presse ohne Oberfläche: Anfragen unter der Woche, Pressekonferenz am Freitag, eine Frage nach dem Abpfiff.
// Die Folgen hängen von Spieler und Lage ab und werden erst danach erzählt. Aussagen bleiben im Archiv und kommen zurück.
import * as Z from './season.js';
import * as F from './fans.js';
import * as M from './staff.js';
import * as Y from './youth.js';
import * as V from './travel.js';
import { reg, inPo } from './leagues.js';
import { makeRng } from './rng.js';

export const PRESS = { week: .55, pk: .62, post: .3, gap: 2, keep: 30 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hash = s => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 11), rng = (S, salt) => makeRng((S.seed + S.year * 4517 + S.day * 9311 + salt * 101) >>> 0);
export const init = S => (S.press ||= { log: [], open: [], last: {} });
const bare = s => s.replace(/\.$/, "");
const mate = (S, id) => Z.mine(S).players.find(p => p.id === id), all = (S, v) => { for (const p of Z.mine(S).players) p.mood = clamp((p.mood || 0) + v, -5, 5); };
const like = (S, v) => { const was = S.fans; F.cheer(S, v, 'Dein Interview'); return F.felt(S.fans - was); };
const last = (S, n) => S.results.slice(-n).map(R => { const x = R.find(q => [q.h, q.a].includes(S.me)); return x ? Math.sign((x.h === S.me ? 1 : -1) * (x.hs - x.as)) : 0; }), streak = (S, s, n = 3) => S.results.length >= n && last(S, n).every(x => x === s);
const places = S => { const t = Z.table(S); return id => t.findIndex(x => x.id === id) + 1; };
const starters = S => [...Z.ready(Z.mine(S))].sort((a, b) => b.s.min - a.s.min).slice(0, 8), weeks = n => (n === 1 ? 'vor einer Woche' : `vor ${n} Wochen`);

// Jeder Spieler hat ein festes Wesen. Man lernt es nur an seinen Reaktionen kennen
const KIND = ['ehrgeizig', 'sensibel', 'gelassen'], nature = p => KIND[hash(p.id) % 3];
const REACT = {
  lob: { ehrgeizig: [.9, 'hat den Artikel gelesen und lief im Training vorneweg'], sensibel: [-.7, 'wirkt seitdem verkrampft. So viel Erwartung liegt ihm nicht'], gelassen: [.4, 'hat sich gefreut und einfach weitertrainiert'] },
  bremse: { ehrgeizig: [.6, 'will jetzt erst recht zeigen, dass er noch besser kann'], sensibel: [-.7, 'fragt sich, was er falsch gemacht hat'], gelassen: [0, 'zuckt mit den Schultern'] },
  schutz: { ehrgeizig: [-.2, 'hätte lieber ein klares Wort gehört'], sensibel: [1.5, 'hat sich bei dir bedankt. Der Rückhalt tut ihm sichtlich gut'], gelassen: [.6, 'nickt dir im Training zu'] },
  druck: { ehrgeizig: [1.4, 'hat die Kritik angenommen und trainiert wie ausgewechselt'], sensibel: [-1.4, 'geht dir seitdem aus dem Weg. Die Kritik hat ihn getroffen'], gelassen: [.1, 'hat es gelesen und abgehakt'] },
  konkurrenz: { ehrgeizig: [.9, 'nimmt den Kampf um den Platz an'], sensibel: [-1, 'traut sich im Training kaum noch einen Wurf zu'], gelassen: [-.1, 'sagt, der Bessere solle eben spielen'] },
  preis: { ehrgeizig: [.5, 'fühlt sich geschmeichelt, dass über ihn geredet wird'], sensibel: [-1.1, 'fragt sich, ob du ihn loswerden willst'], gelassen: [-.3, 'will davon erst einmal nichts hören'] },
  nie: { ehrgeizig: [-.4, 'träumt von einem größeren Verein und hätte gern die Tür offen gehabt'], sensibel: [1.1, 'ist stolz, dass du ihn unbedingt behalten willst'], gelassen: [.5, 'grinst und sagt, er fühle sich hier wohl'] },
};
function react(S, id, how) { const p = mate(S, id); if (!p) return ''; const [v, t] = REACT[how][nature(p)], young = p.age <= 21 && ['lob', 'druck'].includes(how) ? -.3 : 0; p.mood = clamp((p.mood || 0) + v + young, -5, 5); return `${p.last} ${t}.${young && v > 0 ? ' Für sein Alter ist das allerdings viel Rummel.' : ''}`; }
const spur = (S, v) => { const was = S.spur?.d === S.day ? S.spur.v : 0; S.spur = { d: S.day, v: clamp(was + v, -.6, .6) }; }; // der nächste Gegner ist angestachelt oder sorglos
const claim = (S, say) => { init(S).claim = { d: S.day, say }; }, open = (S, o) => init(S).open.push({ y: S.year, d: S.day, ...o });
const op_ = (S, c) => Z.team(S, c.op)?.short || 'der Gegner';
// Vor dem Spiel: laut, ruhig, Respekt oder eine Spitze gegen den Gegner
function before(S, c, v, r, say) {
  const o = op_(S, c), pl = places(S), up = S.results.length > 2 && pl(c.op) < pl(S.me), wins = last(S, 2).filter(x => x > 0).length;
  if (v === 'laut') { claim(S, say); const wall = r.chance(up ? .35 : .55); if (wall) spur(S, .4); all(S, wins ? .3 : -.2); return ['Deine Ansage macht die Runde', `${like(S, S.fans >= 45 ? 1 : .3)} ${wins ? 'Die Mannschaft hat in der Kabine darauf angestoßen, natürlich mit Apfelschorle.' : 'In der Kabine fragt sich mancher, woher du das nimmst.'}${wall ? ` Bei ${o} hängt der Artikel angeblich an der Kabinentür.` : ''} Jetzt müsst ihr liefern.`]; }
  if (v === 'spitze') { const hit = r.chance(.5); spur(S, hit ? -.35 : .45); return [`Deine Spitze gegen ${o}`, `${like(S, .7)} ${hit ? `${o} soll darüber lange diskutiert haben, statt zu trainieren.` : `Bei ${o} hat man sich den Satz gemerkt. Die kommen wütend.`}`]; }
  if (v === 'respekt') { if (up) spur(S, -.3); return [`Lob für ${o}`, up ? `Dort hat man es gern gelesen und nimmt euch vielleicht nicht ganz ernst. ${like(S, 0)}` : `Ein Kommentar nennt dich einen Tiefstapler. ${like(S, -.6)}`]; }
  const tense = c.derby || c.low; if (tense) all(S, .3); return ['Deine ruhigen Worte vor dem Spiel', `${tense ? 'Der Mannschaft nimmt das etwas Druck. ' : ''}${c.derby ? `Mancher Fan findet, ein Derby verdiene mehr Feuer. ${like(S, -.6)}` : 'Kaum jemand spricht darüber.'}`];
}
// q: Frage, a: Antworten, run: Folgen als [Titel, Text]. ok liefert, worum es geht, oder nichts
const star = S => starters(S).filter(p => p.s.games > 2 && p.mood > 1.1).sort((a, b) => b.mood - a.mood)[0], low = S => starters(S).filter(p => p.s.games > 2 && p.mood < -.9).sort((a, b) => a.mood - b.mood)[0], of = p => p && { pid: p.id, n: p.last };
const ABOUT = {
  form: { q: (S, c) => `${c.n} ist gerade kaum zu stoppen. Wie gut ist er wirklich?`, a: () => ({ lob: 'Er gehört zu den Besten der Liga.', bremse: 'Er soll schön auf dem Boden bleiben.', team: 'Das geht nur, weil die anderen für ihn arbeiten.' }),
    run: (S, c, v) => (v === 'team' ? (all(S, .25), [`Lob für die ganze Mannschaft`, `In der Kabine kam der Satz gut an. ${nature(mate(S, c.pid) || { id: c.pid }) === 'ehrgeizig' ? (react(S, c.pid, 'nie'), `${c.n} hätte sich über ein Wort nur für ihn gefreut.`) : `${c.n} sieht es genauso.`}`]) : [v === 'lob' ? `Dein Lob für ${c.n}` : `Dein Satz über ${c.n}`, react(S, c.pid, v)]) },
  tief: { q: (S, c) => `${c.n} läuft seit Wochen seiner Form hinterher. Bleibt er in der Startsieben?`, a: () => ({ schutz: 'Ich stehe voll hinter ihm.', druck: 'Er weiß, dass da mehr kommen muss.', konkurrenz: 'Hinter ihm warten andere auf ihre Chance.' }),
    run: (S, c, v) => [v === 'schutz' ? `Rückhalt für ${c.n}` : `Klare Worte an ${c.n}`, react(S, c.pid, v)] },
};
const WEEK = {
  ziel: { ok: S => S.day >= 3 && S.day < reg(S) / 2 && !S.press.open.some(o => o.k === 'ziel') && !S.press.log.some(l => l.k === 'ziel' && l.y === S.year) && {}, q: () => 'Die Saison läuft. Was ist für euch drin?', a: S => ({ hoch: 'Wir wollen ganz nach oben.', plan: S.goal === 1 ? 'Der Vorstand will die Meisterschaft, ich auch.' : `Platz ${S.goal} oder besser, so ist es abgemacht.`, offen: 'Wir schauen von Spiel zu Spiel.' }),
    run(S, c, v, r, say) { const p = places(S)(S.me); if (v === 'offen') return ['Von Spiel zu Spiel', 'Das Hallen-Echo hat daraus einen sehr kurzen Artikel gemacht.']; open(S, { k: 'ziel', v, say }); if (v === 'plan') return ['Dein Saisonziel steht in der Zeitung', `Sachlich und klar, schreibt das Hallen-Echo. ${like(S, .3)}`]; return p <= 5 ? (all(S, .4), ['Ganz nach oben!', `Auf Platz ${p} darf man träumen. ${like(S, 1.5)} Die Mannschaft glaubt daran.`]) : ['Ganz nach oben?', `Auf Platz ${p} lächelt mancher darüber. ${like(S, -.7)}`]; } },
  form: { ...ABOUT.form, ok: S => of(star(S)) }, tief: { ...ABOUT.tief, ok: S => of(low(S)) },
  bleibt: { ok: S => S.results.length > 3 && !S.press.open.some(o => o.k === 'nie') && of([...Z.mine(S).players].filter(p => !p.gone && !p.list && p.age < 33).sort((a, b) => Z.main(b) - Z.main(a))[0]), q: (S, c) => `Andere Vereine sollen sich für ${c.n} interessieren. Bleibt er?`, a: () => ({ nie: 'Er ist unverkäuflich.', preis: 'Bei der richtigen Summe muss man reden.', still: 'Über Verträge rede ich nicht öffentlich.' }),
    run(S, c, v, r, say) { if (v === 'still') return ['Keine Auskunft über Verträge', `Die Gerüchte um ${c.n} gehen weiter, aber leiser.`]; if (v === 'nie') open(S, { k: 'nie', pid: c.pid, n: c.n, say }); return [v === 'nie' ? `${c.n} ist unverkäuflich` : `Ein Preisschild für ${c.n}?`, `${react(S, c.pid, v)} ${like(S, v === 'nie' ? .9 : -.7)}`]; } },
  jugend: { ok(S) { const p = [...(S.youth?.list || [])].filter(p => p.age >= 16).sort((a, b) => Z.main(b) - Z.main(a))[0]; return p && !S.press.open.some(o => o.k === 'jugend') && { kid: p.id, n: p.last }; }, q: (S, c) => `In der A-Jugend fällt ${c.n} auf. Sehen wir ihn bald bei den Männern?`, a: () => ({ bald: 'Ja, er bekommt bald seine Chance.', zeit: 'Er braucht noch Zeit.', viele: 'Wir haben dort mehrere gute Jungs.' }),
    run(S, c, v, r, say) { const p = Y.get(S, c.kid), h = nature({ id: c.kid }), L = S.youth.list; if (v === 'viele') { for (const q of L) Y.grow(q, .25); return ['Lob für die A-Jugend', 'Der Jugendtrainer hat den Artikel in der Umkleide aufgehängt. Alle haben sich gefreut.']; }
      if (v === 'bald') { open(S, { k: 'jugend', kid: c.kid, n: c.n, say }); if (p) Y.grow(p, h === 'sensibel' ? 0 : 1.2); return [`Die Chance für ${c.n}`, `${h === 'sensibel' ? `${c.n} schläft seitdem schlecht, erzählt der Jugendtrainer.` : `${c.n} trainiert, als wäre jeden Tag Sichtung.`} ${like(S, .5)} Man wird dich daran erinnern.`]; }
      if (p) Y.grow(p, h === 'ehrgeizig' ? .8 : .3); return [`Zeit für ${c.n}`, h === 'ehrgeizig' ? `${c.n} will dir beweisen, dass er schneller so weit ist.` : `${c.n} kann in Ruhe weiterlernen. Seine Eltern haben sich bedankt.`]; } },
  minus: { ok: S => streak(S, -1) && {}, q: S => `${S.results.length >= 5 && streak(S, -1, 5) ? 'Fünf' : 'Drei'} Niederlagen in Folge. Woran liegt es?`, a: () => ({ ich: 'Das geht auf meine Kappe.', team: 'Einige müssen endlich aufwachen.', pech: 'Uns fehlt im Moment einfach das Glück.' }),
    run(S, c, v) { const l = starters(S); if (v === 'ich') { all(S, .7); return ['Du nimmst die Schuld auf dich', `Die Mannschaft rechnet dir das hoch an. ${like(S, S.fans < 40 ? -.8 : .2)}`]; } if (v === 'pech') return ['„Uns fehlt das Glück“', `Der Kolumnist hat nachgezählt, wie oft du das schon gesagt hast. ${like(S, -.4)}`];
      const n = k => l.filter(p => nature(p) === k), a = n('ehrgeizig'), b = n('sensibel'); for (const p of a) p.mood = clamp(p.mood + 1, -5, 5); for (const p of b) p.mood = clamp(p.mood - .9, -5, 5); return ['Der Weckruf ist angekommen', `${like(S, .5)} ${a.length ? `${a.slice(0, 2).map(p => p.last).join(' und ')} ${a.length > 1 ? 'trainieren' : 'trainiert'} mit Wut im Bauch. ` : ''}${b.length ? `${b.slice(0, 2).map(p => p.last).join(' und ')} ${b.length > 1 ? 'lassen' : 'lässt'} den Kopf hängen.` : ''}`]; } },
  plus: { ok: S => streak(S, 1) && {}, q: () => 'Drei Siege in Folge. Darf man jetzt träumen?', a: () => ({ ja: 'Träumen ist erlaubt.', nein: 'Wir haben noch gar nichts erreicht.', lob: 'Die Mannschaft hat sich das hart erarbeitet.' }),
    run(S, c, v, r) { if (v === 'ja') { const lazy = r.chance(.4); all(S, lazy ? -.4 : .2); return ['Träumen ist erlaubt', `${like(S, 1.3)}${lazy ? ' Im Training fehlte danach allerdings der letzte Biss.' : ' Auch die Mannschaft hat gute Laune.'}`]; } if (v === 'nein') { for (const p of Z.mine(S).players) if (nature(p) === 'ehrgeizig') p.mood = clamp(p.mood + .5, -5, 5); return ['Noch nichts erreicht', `Die Ehrgeizigen nicken, andere hätten gern einen Abend gefeiert. ${like(S, -.3)}`]; } all(S, .35); return ['Lob für harte Arbeit', 'Die Mannschaft hat es gern gelesen.']; } },
  halle: { ok(S) { if (S.results.length < 4) return null; const g = S.news.slice(-4).map(n => n.seen).filter(x => x?.gate), x = g.at(-1); return x && { voll: x.gate / (x.cap - (x.shut || 0)) > .85 }; }, q: (S, c) => (c.voll ? 'Die Halle ist voll wie lange nicht. Was sagst du den Fans?' : 'In der Halle bleiben viele Plätze leer. Was sagst du den Leuten?'), a: (S, c) => ({ danke: 'Danke an alle, die jedes Mal da sind.', mehr: c.voll ? 'Es darf gern noch lauter werden.' : 'Da muss von der Stadt mehr kommen.', wir: 'Wir müssen besser spielen, dann kommen sie.' }),
    run: (S, c, v) => (v === 'danke' ? ['Dank an die Fans', `Der Fanklub hat den Artikel eingerahmt. ${like(S, .8)}`] : v === 'mehr' ? [c.voll ? 'Noch lauter!' : 'Kritik an den leeren Plätzen', c.voll ? `Der Fanklub nimmt dich beim Wort. ${like(S, 1)}` : `Das kam nicht gut an, vor allem bei denen, die immer da sind. ${like(S, S.fans > 60 ? .4 : -1.2)}`] : last(S, 3).filter(x => x > 0).length > 1 ? (all(S, -.2), ['„Wir müssen besser spielen“', 'Nach den letzten Siegen fand die Mannschaft das etwas ungerecht.']) : ['„Wir müssen besser spielen“', `Ehrlich, finden die Leute. ${like(S, .6)}`]) },
};
const FRIDAY = {
  spiel: { q: (S, c) => { const o = op_(S, c); return c.po ? `Aufstiegsrunde gegen ${o}. Wie groß ist die Anspannung?` : c.derby ? `Derby gegen ${o}. Was bedeutet euch dieses Spiel?` : c.top ? `Spitzenspiel gegen ${o}. Wer ist Favorit?` : c.low ? `Abstiegskampf gegen ${o}. Wie nervös ist die Mannschaft?` : c.end ? `Die Saison geht zu Ende, jetzt kommt ${o}. Was erwartest du?` : `${o} steht in der Tabelle direkt neben euch. Was wird das für ein Spiel?`; },
    a: (S, c) => (c.derby ? { laut: 'Die Stadt gehört uns. Wir gewinnen das.', ruhig: 'Das ist ein Spiel wie jedes andere.', spitze: 'Dort kann man gut wohnen, aber Handball spielt man bei uns.' } : c.low ? { laut: 'Wir gewinnen das und dann reden wir weiter.', ruhig: 'Wir brauchen einen kühlen Kopf, sonst nichts.', spitze: 'Der Gegner hat mehr Angst als wir.' } : { laut: 'Wir gewinnen das.', ruhig: 'Es gibt zwei Punkte, wie jede Woche.', respekt: 'Der Gegner ist Favorit.' }), run: before },
  form: { ...ABOUT.form, ok: S => of(star(S)) }, tief: { ...ABOUT.tief, ok: S => of(low(S)) },
  archiv: { ok: (S, n) => { const l = [...S.press.log].reverse().find(l => l.op === n.op && l.y === S.year && l.at === 'pk' && l.k === 'spiel' && l.say); if (!l) return null; const x = S.results[l.d]?.find(q => [q.h, q.a].includes(S.me)); return x && { old: l.say, v0: l.v, won: (x.h === S.me ? 1 : -1) * (x.hs - x.as) > 0, op: n.op }; }, q: (S, c) => `Vor dem Hinspiel hast du gesagt: „${c.old}“ Ihr habt ${c.won ? 'gewonnen' : 'nicht gewonnen'}. Und jetzt?`, a: () => ({ steh: 'Dazu stehe ich.', damals: 'Das war damals. Heute ist ein neues Spiel.', witz: 'Ihr habt ein gutes Archiv. Habt ihr auch Kaffee?' }),
    run(S, c, v) { if (v === 'steh') return ['Du bleibst bei deinem Wort', c.won ? `Nach dem Sieg im Hinspiel glaubt man dir das gern. ${like(S, .8)}` : c.v0 === 'laut' ? `Nach dem Hinspiel klang das etwas trotzig. ${like(S, -.5)}` : 'Eine klare Haltung, schreibt das Hallen-Echo.']; if (v === 'witz') return ['Kaffee für die Presse', `Der ganze Saal hat gelacht, und am nächsten Tag stand eine Kanne in der Geschäftsstelle. ${like(S, .4)}`]; return ['Ein neues Spiel', 'Damit war das Thema erledigt.']; } },
};
const AFTER = {
  rot: { ok: x => x.red && of(x.red), q: (S, c) => `${c.n} hat eure Mannschaft mit der Roten Karte geschwächt. Was sagst du ihm?`, a: () => ({ schutz: 'Das passiert im Eifer. Kein Vorwurf.', druck: 'So etwas darf ihm nicht passieren.', schiri: 'Die Karte war ein Witz.' }), run: (S, c, v, r) => (v === 'schiri' ? fine(S, r, .6) : [`Nach der Roten Karte für ${c.n}`, react(S, c.pid, v)]) },
  gala: { ok: x => x.d >= 8 && {}, q: (S, c) => 'Was für ein Abend! Wohin führt das noch?', a: () => ({ warn: 'Nächste Woche zählt das nichts mehr.', feier: 'Heute dürfen die Jungs feiern.', gross: 'So schlägt uns keiner.' }),
    run(S, c, v, r, say) { if (v === 'feier') { all(S, .5); for (const p of Z.mine(S).players) p.fresh = Math.max(20, p.fresh - 2); return ['Die Mannschaft hat gefeiert', 'Bis spät in die Nacht, wie man hört. Die Stimmung ist bestens, die Augenringe auch.']; } if (v === 'gross') { claim(S, say); return ['„So schlägt uns keiner“', `${like(S, 1)} Der nächste Gegner hat es auch gelesen.`]; } for (const p of Z.mine(S).players) p.mood = clamp(p.mood + ({ ehrgeizig: .4, sensibel: -.2 }[nature(p)] || 0), -5, 5); return ['Keine Zeit zum Feiern', 'Ein paar Spieler fanden das streng, andere genau richtig.']; } },
  held: { ok: x => x.d > 0 && x.hero && of(x.hero), q: (S, c) => `${c.n} war heute überragend. Hast du das erwartet?`, a: () => ({ lob: 'Von ihm erwarte ich das jede Woche.', bremse: 'Ein gutes Spiel, mehr nicht.', team: 'Ich rede lieber über die ganze Mannschaft.' }), run: (S, c, v) => ABOUT.form.run(S, c, v) },
  zitter: { ok: x => x.d > 0 && x.d <= 2 && {}, q: () => 'Am Ende war es ganz eng. Glück oder Können?', a: () => ({ glueck: 'Da war Glück dabei, das gebe ich zu.', moral: 'Das war Moral. Die Mannschaft gibt nie auf.', fehler: 'Wir haben es unnötig spannend gemacht.' }),
    run(S, c, v) { if (v === 'moral') { all(S, .4); return ['Lob für die Moral', 'Der Satz hängt jetzt als Zettel in der Kabine.']; } if (v === 'glueck') return ['Glück gehabt', `Ehrlich, finden die Fans. ${like(S, .5)} In der Kabine hätte man lieber ein Lob gehört.`]; for (const p of Z.mine(S).players) p.mood = clamp(p.mood + ({ ehrgeizig: .5, sensibel: -.4 }[nature(p)] || 0), -5, 5); return ['Kritik trotz Sieg', 'Manche spornt das an, andere hätten sich über den Sieg gern einfach gefreut.']; } },
  remis: { ok: x => x.d === 0 && {}, q: () => 'Ein Punkt gewonnen oder einer verloren?', a: () => ({ gut: 'Ein gewonnener Punkt.', schlecht: 'Ein verlorener Punkt.', witz: 'Rechnet es selbst aus, ich bin Trainer.' }), run(S, c, v) { // zählt, wie der Punkt zustande kam; c.punkt fehlt in älteren Spielständen
      const P = c.punkt || { art: c.fav ? 'schlecht' : 'gut', why: c.fav ? 'fav' : 'aussen' }, vertan = P.why === 'vertan';
      if (v === 'gut') { if (P.art === 'schlecht') return ['Ein gewonnener Punkt?', `${vertan ? 'Nach dieser Führung runzelten viele die Stirn.' : 'Gegen diesen Gegner hatten die Leute mehr erwartet.'} ${like(S, -.6)}`]; all(S, .3); return ['Ein gewonnener Punkt', 'Die Mannschaft sieht es auch so.']; }
      if (v === 'schlecht') { if (P.art === 'schlecht') { all(S, .2); return ['Ein verlorener Punkt', `${vertan ? 'Ehrliche Worte nach der verspielten Führung.' : 'Hohe Ansprüche kommen an.'} ${like(S, .5)}`]; } all(S, -.3); return ['Ein verlorener Punkt', P.why === 'rueck' || P.why === 'spaet' ? 'Nach dieser Aufholjagd hatte die Mannschaft ein Lob erwartet.' : 'Die Mannschaft hatte alles gegeben und war etwas enttäuscht von dir.']; }
      return ['Der Trainer, der nicht rechnen wollte', `Ein Lacher in der Sonntagszeitung. ${like(S, .2)}`]; } },
  knapp: { ok: x => x.d < 0 && x.d >= -3 && {}, q: () => 'So knapp! Woran hat es am Ende gelegen?', a: () => ({ schiri: 'Fragt die beiden mit der Pfeife.', ich: 'Ich hätte früher reagieren müssen.', stolz: 'Ich bin trotzdem stolz auf die Mannschaft.' }), run(S, c, v, r) { if (v === 'schiri') return fine(S, r, c.home ? .9 : .4); if (v === 'ich') { all(S, .4); return ['Du nimmst es auf dich', `Die Mannschaft weiß das zu schätzen. ${like(S, S.fans < 40 ? -.5 : .1)}`]; } all(S, streak(S, -1) ? -.1 : .5); return ['Stolz trotz Niederlage', streak(S, -1) ? `Nach drei Niederlagen wollen die Leute das nicht mehr hören. ${like(S, -.8)}` : 'Das hat der Mannschaft gutgetan.']; } },
  debakel: { ok: x => x.d <= -7 && {}, q: () => 'Das war eine Klatsche. Was sagst du jetzt in der Kabine?', a: () => ({ klar: 'Das war eine Frechheit, und das wissen sie auch.', ich: 'Das nehme ich auf meine Kappe.', weiter: 'Abhaken. Montag geht es weiter.' }),
    run(S, c, v) { if (v === 'ich') { all(S, .6); return ['Du stellst dich vor die Mannschaft', `In der Kabine war es danach still, aber gut still. ${like(S, -.3)}`]; } if (v === 'weiter') return ['Abgehakt', `Mancher Fan hätte sich mehr Ärger gewünscht. ${like(S, -.6)}`]; for (const p of starters(S)) p.mood = clamp(p.mood + { ehrgeizig: .9, sensibel: -1.1, gelassen: 0 }[nature(p)], -5, 5); return ['Klartext nach der Klatsche', `${like(S, .8)} In der Mannschaft gehen die Meinungen darüber auseinander.`]; } },
};
function fine(S, r, v) { const c = Math.round(6 * Z.lv(S).money) * 100, hit = r.chance(.55); if (hit) { S.money -= c; S.ledger.push({ day: S.day - 1, label: 'Verbandsstrafe', sum: -c }); } return ['Kritik an den Schiedsrichtern', `${like(S, v)} ${hit ? `Der Verband fand es weniger lustig und verlangt ${c.toLocaleString('de-DE')} €.` : 'Der Verband hat es diesmal überhört.'}`]; }
const SETS = { anfrage: WEEK, pk: FRIDAY, mic: AFTER };
export const WAYS = { co: 'Co-Trainer schicken', nein: 'Kein Kommentar' };

// ---------- Anfragen ----------
export const is = ev => ev.k === 'anfrage' || ev.k === 'pk';
const ask = (S, at, c) => { const T = SETS[at][c.k]; return { q: T.q(S, c), a: T.a(S, c) }; };
// Die Frage, die gerade offen ist, und was bisher gesagt wurde
export const now = (S, ev) => (ev.done ? null : { ...ask(S, ev.k, ev.qs[ev.a.length]), n: ev.a.length + 1, of: ev.qs.length });
export function plan(S, r) { // montags: was die Presse in dieser Woche vorhat
  const P = init(S), out = []; if (S.over || !S.day) return out; const fresh = k => S.year * 100 + S.day - (P.last[k] ?? -99) >= 6, pick = (T, L) => { const l = L.map(k => [k, fresh(k) && T[k].ok(S, n)]).filter(x => x[1]); return l.length ? (([k, c]) => ({ k, ...c }))(r.pick(l)) : null; }, n = Z.next(S); if (!n) return out;
  if (r.chance(PRESS.week)) { const c = pick(WEEK, Object.keys(WEEK)); if (c) { P.last[c.k] = S.year * 100 + S.day; out.push({ k: 'anfrage', qs: [c], a: [] }); } }
  const pl = places(S), a = pl(S.me), b = pl(n.op), N = S.teams.length, c = { op: n.op, derby: V.derby(S.teams, S.me, n.op) === 2, po: inPo(S), top: S.day > 4 && a <= 4 && b <= 4, low: S.day > 9 && a > N - 5 && b > N - 5, end: S.day >= reg(S) - 3 }, near = S.day > 5 && Math.abs(a - b) === 1;
  if ((c.derby || c.po || c.top || c.low || c.end || near) && S.year * 100 + S.day - (P.last.pk ?? -99) >= PRESS.gap && r.chance(c.derby || c.po ? .9 : PRESS.pk)) { P.last.pk = S.year * 100 + S.day; const old = FRIDAY.archiv.ok(S, n), two = old ? { k: 'archiv', ...old } : !out.length && r.chance(.6) ? pick(FRIDAY, ['form', 'tief']) : null; if (two && !old) P.last[two.k] = S.year * 100 + S.day; out.push({ k: 'pk', qs: [{ k: 'spiel', ...c }, ...(two ? [two] : [])], a: [] }); }
  return out;
}
const note = (S, at, c, v, say) => { const P = init(S); P.log.push({ y: S.year, d: S.day, at, k: c.k, v, ...(say ? { say } : {}), ...(c.op ? { op: c.op } : {}) }); P.log = P.log.slice(-PRESS.keep); };
export function answer(S, ev, v) { if (ev.done) return; if (WAYS[v]) { ev.done = v; return; } const c = ev.qs[ev.a.length], t = ask(S, ev.k, c).a[v]; if (!t) return; ev.a.push([v, t]); if (ev.a.length === ev.qs.length) ev.done = 'ja'; }
function other(S, v, r, at) { // der Co-Trainer spricht, oder niemand
  const shy = init(S).log.slice(-4).filter(l => l.v === 'nein').length; note(S, at, { k: 'weg' }, v); if (v === 'nein') return shy ? ['Schon wieder kein Kommentar', `Das Hallen-Echo druckt ein leeres Kästchen mit deinem Namen darunter. ${like(S, -.7)}`] : ['Kein Kommentar', 'Das Hallen-Echo hat dafür Verständnis, dieses Mal.'];
  const co = M.at(S, 'co'), good = r.chance(.3 + .14 * (co?.stars || 1)); return good ? [`${co ? `${co.name} ${co.last}` : 'Dein Co-Trainer'} hat sich gut geschlagen`, `Er war freundlich und hat fast nichts verraten. ${like(S, .2)}`] : [`${co ? co.last : 'Dein Co-Trainer'} und die Presse`, `Er hat sich um Kopf und Kragen geredet und dreimal „äh, ja“ gesagt. ${like(S, -.4)}`];
}
// Am Abend: Folgen der heutigen Aussagen. Wer nicht antwortet, hat den Co-Trainer geschickt, davon redet niemand
export function settle(S, ev, over) {
  if (ev.told || (!ev.done && !over)) return []; const r = rng(S, ev.k === 'pk' ? 2 : 1), out = [], silent = !ev.done && !ev.a.length; ev.a.forEach(([v, say], i) => { const c = ev.qs[i], T = SETS[ev.k][c.k]; out.push(T.run(S, c, v, r, say)); note(S, ev.k, c, v, say); }); if (ev.done && WAYS[ev.done]) out.push(other(S, ev.done, r, ev.k)); ev.done ||= 'co'; ev.told = 1; return silent ? [] : out;
}

// ---------- Nach dem Abpfiff ----------
export function mic(S, m) { // nach dem Verbuchen; S.day steht schon auf dem nächsten Spieltag
  init(S); delete S.wk.mic; if (S.over) return null; const r = rng(S, 3), X = m[m.user], O = m[m.user === 'home' ? 'away' : 'home'], d = X.score - O.score, pl = places(S), derby = m.derby === 2; if (!r.chance(Math.abs(d) >= 8 || derby ? .6 : PRESS.post)) return null;
  const find = q => q && mate(S, q.id), hero = [...X.players].filter(p => p.goals >= 9 || p.saves >= 17).sort((a, b) => b.goals + b.saves / 2 - a.goals - a.saves / 2)[0], x = { d, red: find(X.players.find(p => p.red)), hero: find(hero) }, l = Object.keys(AFTER).map(k => [k, AFTER[k].ok(x)]).filter(y => y[1]); if (!l.length) return null;
  const [k, c] = r.pick(l); return (S.wk.mic = { c: { k, ...c, home: m.user === 'home', fav: pl(S.me) < pl(O.team.id), ...(k === 'remis' && m.punkt ? { punkt: m.punkt } : {}) } });
}
export const heard = S => (S.wk?.mic ? { ...ask(S, 'mic', S.wk.mic.c), v: S.wk.mic.v, say: S.wk.mic.say } : null);
export function speak(S, v) { // Antwort am Mikrofon: kommt in die Sonntagszeitung, die Folgen stehen im Eingang
  const q = S.wk?.mic; if (!q || q.v) return null; const r = rng(S, 4), N = S.news.at(-1), say = ask(S, 'mic', q.c).a[v]; if (!say && !WAYS[v]) return null; q.v = v; let x;
  if (say) { x = AFTER[q.c.k].run(S, q.c, v, r, say); note(S, 'mic', q.c, v, say); N.quote = say; N.by = 'ich'; } else { x = other(S, v, r, 'mic'); N.by = v; if (v === 'co') N.quote = r.pick(['Der Trainer hat mir gesagt, ich soll nichts sagen.', 'Äh, ja. Handball ist ein Mannschaftssport.', 'Wir schauen jetzt erst einmal das Video.']); }
  q.say = say || ''; (S.wk.after ||= []).push({ t: x[0], x: x[1] }); S.rev++; return q;
}

// ---------- Das Archiv ----------
// Sonntags: Was ist aus der Ansage geworden? Das Hallen-Echo zitiert sie
export function sunday(S, d, lost, won) {
  const P = init(S), c = P.claim; if (!c || c.d !== d) return []; delete P.claim; const N = S.news.at(-1), cite = x => { N.items = [...N.items.slice(0, 5), { t: 'Nachgeblättert', x }]; };
  if (won) { cite(`„${bare(c.say)}“, hatte der Trainer vor dem Spiel gesagt. Er hat Wort gehalten.`); return [{ t: 'Gesagt, getan', x: `Nach deiner Ansage auch noch gewonnen: ${like(S, .7)}` }]; }
  cite(`„${bare(c.say)}“, hatte der Trainer vor dem Spiel gesagt. Es kam anders.`); return [{ t: 'Deine Ansage fällt dir auf die Füße', x: `Das Hallen-Echo hat sie noch einmal abgedruckt. ${like(S, lost ? -2 : -.9)}` }];
}
// Montags: Versprechen, die fällig oder gebrochen sind
export function due(S) {
  const P = init(S), out = [], keep = [], me = Z.mine(S); for (const o of P.open) { if (o.y !== S.year || S.over) continue; const ago = weeks(Math.max(1, S.day - o.d));
    if (o.k === 'nie') { const p = mate(S, o.pid); if (p && !p.gone && !p.list) { keep.push(o); continue; } out.push({ t: `War ${o.n} nicht unverkäuflich?`, x: `„${bare(o.say)}“, hast du ${ago} gesagt. ${p?.list ? 'Jetzt steht er auf der Transferliste.' : p ? 'Im Sommer geht er trotzdem.' : 'Jetzt ist er weg.'} ${like(S, p?.gone ? -1.2 : -2.5)}` }); }
    else if (o.k === 'jugend') { if (me.players.some(p => p.id === o.kid) || Y.get(S, o.kid)?.s?.games) out.push({ t: `Wort gehalten: ${o.n} ${Y.get(S, o.kid) ? 'hat bei den Männern gespielt' : 'ist oben'}`, x: `„${bare(o.say)}“, hast du ${ago} gesagt. Die Zeitung erinnert daran. ${like(S, 1)}` }); else if (!Y.get(S, o.kid)) continue; else if (S.day - o.d >= 9) out.push({ t: `Wo bleibt ${o.n}?`, x: `„${bare(o.say)}“, hast du ${ago} gesagt. Er spielt immer noch in der A-Jugend, schreibt das Hallen-Echo. ${like(S, -.8)}` }); else keep.push(o); }
    else if (S.day < Math.round(reg(S) * .7)) keep.push(o); else { const p = places(S)(S.me), ok = p <= (o.v === 'hoch' ? 3 : S.goal); out.push(ok ? { t: 'Das Hallen-Echo zieht den Hut', x: `„${bare(o.say)}“, hast du ${ago} gesagt. Jetzt steht ihr auf Platz ${p}. ${like(S, o.v === 'hoch' ? 2 : .8)}` } : { t: 'Erinnerst du dich an dein Ziel?', x: `„${bare(o.say)}“, hast du ${ago} gesagt. Jetzt steht ihr auf Platz ${p}. ${like(S, o.v === 'hoch' ? -1.8 : -.6)}` }); } }
  P.open = keep; return out;
}
