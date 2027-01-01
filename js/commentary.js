// Radiotexte. who: R = Reporter, E = Experte. hit = Zeile, ab der das Ergebnis feststeht.
// Platzhalter: {p} Werfer, {k} Torwart, {v} Vorlage, {A} Angreifer, {D} Verteidiger, {s} Stand, {n} Zahl, {m} Minute
const OPEN = {
  any: ['{A} im Angriff, {v} ordnet das Spiel.', 'Ball bei {A}. {v} hebt die Hand und sagt etwas an.', '{A} lässt den Ball laufen, von rechts nach links und wieder zurück.', 'Die Abwehr von {D} schiebt gut mit. {v} sucht die Lücke.', '{A} macht jetzt Druck. {v} prellt an.', '{v} nimmt das Tempo raus, schaut, wartet.', 'Laut ist es geworden in der Halle. {A} baut auf.', '{A} spielt lange, der Schiedsrichter hat den Arm schon oben!'],
  tight: ['Es bleibt eng hier. {A} hat den Ball.', 'Jetzt zählt jeder Angriff. {A} kommt.', 'Die Zuschauer stehen. {A} im Aufbau, {v} am Ball.', '{D} steht tief und wartet. {A} nimmt sich Zeit.', 'Das ist nichts für schwache Nerven. {v} trägt den Ball nach vorn.'],
  up: ['Überzahl für {A}, das muss man ausspielen.', '{A} mit einem Mann mehr. Die Räume sind da.', '{D} in Unterzahl, die Abwehr rückt eng zusammen.'],
  down: ['{A} in Unterzahl, das wird jetzt schwer.', 'Ein Mann weniger bei {A}. Trotzdem geht es nach vorn.'],
  seven: ['{A} spielt mit dem siebten Feldspieler! Das eigene Tor ist leer.', 'Volles Risiko bei {A}: Der Torwart sitzt auf der Bank, sieben Mann greifen an.'],
};
const BUILD = {
  rueck: ['Ball auf {p}. Der steigt hoch aus neun Metern …', '{p} bekommt ihn im vollen Lauf, zieht ab …', 'Kreuzung im Rückraum, {p} ist frei, springt …', '{p} schaut nach dem Kreis, täuscht an, wirft selbst …', 'Keiner geht raus auf {p}. Das ist ein Fehler! Der Schlagwurf …', '{p} nimmt drei Schritte, schraubt sich über den Block …'],
  kreis: ['Der Ball an den Kreis! {p} hat zwei Mann am Trikot, dreht sich …', '{p} setzt die Sperre, löst sich, bekommt den Bodenpass …', 'Was für ein Anspiel durch die Beine! {p} am Kreis …', '{p} drückt sich mit dem Rücken zum Tor in Position. Da ist der Ball …', 'Ein Gewühl am Sechsmeterraum, {p} fischt sich den Ball …'],
  aussen: ['Schnell nach außen! {p} springt weit in den Kreis …', '{p} kommt aus der Ecke, der Winkel ist spitz …', 'Überzahl auf dem Flügel, {p} hebt ab …', 'Der lange Pass auf {p}. Der fliegt, wartet, wartet noch …', '{p} läuft ein und zieht nach innen …'],
  konter: ['Und jetzt geht es schnell! {p} ist auf und davon …', 'Tempogegenstoß! {p} hat nur noch {k} vor sich …', 'Der lange Ball auf {p}, da ist kein Verteidiger mehr …', '{A} schaltet blitzschnell um, {p} läuft allein auf das Tor zu …'],
  leer: ['Das Tor ist leer! {p} sieht es sofort und wirft über das ganze Feld …', 'Da steht keiner im Kasten! {p} nimmt Maß aus vierzig Metern …', 'Oh, jetzt wird es bitter für {D}: {p} hat den Ball und das leere Tor vor sich …'],
  sieben: ['Siebenmeter für {A}. {p} gegen {k}. Der Pfiff …', '{p} steht an der Linie, tippt den Ball einmal auf. {k} macht sich groß …', 'Es wird still. {p} schaut {k} in die Augen, täuscht an …', '{p} holt aus, bricht ab, holt noch einmal aus …'],
};
const GOAL = {
  rueck: ['TOR! Der Ball schlägt oben rechts ein! {s}.', 'TOR für {A}! {k} hat den gar nicht gesehen. {s}.', 'Drin! Was für ein Geschoss von {p}! {s}.', 'TOR! An den Innenpfosten und rein. {s}!', 'Der sitzt! {p} haut ihn unter die Latte. {s}.'],
  kreis: ['TOR! Mit zwei Mann auf dem Rücken macht er den! {s}.', 'Drin! {p} ist da nicht zu halten. {s}.', 'TOR für {A}! Im Fallen noch vorbei an {k}. {s}.', 'Den legt er {k} durch die Beine! TOR, {s}!'],
  aussen: ['TOR! Ein Dreher um {k} herum, frech gemacht. {s}.', 'Und drin! Aus dem Nichts in den langen Winkel. {s}.', 'TOR für {A}! {p} mit dem Heber über {k}! {s}.', 'Kurze Ecke, TOR! {k} schaut nur hinterher. {s}.'],
  konter: ['TOR! Eiskalt vollendet. {s}.', '{p} lässt {k} aussteigen, TOR! {s}.', 'Und der ist drin! So schnell kann es gehen. {s}.'],
  leer: ['… und der trudelt rein! TOR! {s}.', '… der Ball rollt, rollt und ist DRIN! {s}!', 'TOR! Ein Wurf über das ganze Spielfeld! {s}.'],
  sieben: ['TOR! Ganz sicher verwandelt. {s}.', 'Unten links, {k} war noch dran, aber TOR! {s}.', 'TOR! {p} schickt {k} in die falsche Ecke. {s}.', '{p} mit dem Leger, unverschämt! TOR, {s}!'],
};
const SAVE = ['GEHALTEN! {k} mit dem Fuß!', 'Nein! {k} reißt den Arm hoch und hat ihn!', '{k}! Was für eine Parade!', 'Gehalten! {k} macht den Hampelmann und bekommt den Ball an die Brust.', '{k} ahnt die Ecke. Kein Tor!', 'Mit den Fingerspitzen! {k} lenkt ihn über die Latte.'];
const SAVE7 = ['GEHALTEN! {k} pariert den Siebenmeter!', '{k} bleibt einfach stehen und hat ihn! Unglaublich!', 'Nein! {k} mit dem Knie! {p} schlägt die Hände vors Gesicht.'];
const POST = ['An den Pfosten! Der Ball springt ins Feld zurück.', 'Latte! Das ganze Tor wackelt.', 'Pfosten! {p} hat schon die Arme oben.'];
const MISS = ['Vorbei. Das war hastig.', 'Drüber! {p} schaut ungläubig auf seine Hand.', 'Daneben! Da war mehr drin.'];
const MISSE = ['Vorbei! Er trifft das leere Tor nicht!', 'Daneben! Und das Tor war leer!'], POSTE = ['An den Pfosten des leeren Tores! Das gibt es doch nicht.'];
const BLOCK = ['Geblockt! {D} macht oben alles zu.', 'Der bleibt im Block hängen!', 'Da ist die Hand dazwischen! {D} verteidigt das bärenstark.'];
const TO = ['Fehlpass! {p} spielt den Ball ins Leere.', 'Stürmerfoul! {p} rennt seinen Gegenspieler um.', 'Schritte! Der Schiedsrichter pfeift {p} zurück.', 'Zu lange gewartet, passives Spiel! Der Ball ist weg.'];
const STEAL = ['{t} geht dazwischen und klaut {p} den Ball!', 'Abgefangen! {t} hat den Pass gelesen.', '{t} spitzelt {p} den Ball aus der Hand!'];
const CLOSE = {
  first: ['Das erste Tor des Abends. Jetzt sind alle wach.', 'Da ist der Anfang gemacht.'],
  run: ['Das ist das {n}. Tor in Folge! {D} findet gerade überhaupt nicht statt.', '{n} Treffer am Stück! Wenn da jetzt niemand die grüne Karte legt, weiß ich auch nicht.', 'Ein {n}:0-Lauf. Die Bank von {D} sieht aus wie im Wartezimmer beim Zahnarzt.'],
  youth: ['Und der Junge ist erst {age}! Sein erstes Tor heute, die Mutter filmt wahrscheinlich mit.', '{age} Jahre alt und keine Spur von Respekt. Schön zu sehen.'],
  star: ['Sein achtes Tor! Den bekommt {D} nicht in den Griff.', 'Acht Treffer. Vielleicht sollte sich bei {D} mal jemand vorstellen.'],
  wall: ['Das ist schon die {n}. Parade hintereinander! {k} wächst hier über sich hinaus.', '{n} Stück am Stück gehalten. {k} hat heute offenbar acht Arme.'],
  lead: ['Die Führung für {A}!', 'Damit liegt {A} vorn. Das Spiel kippt in jede Richtung.'],
  level: ['Ausgleich! Alles wieder offen.', 'Und schon steht es wieder unentschieden. Herrlich.'],
  late: ['Die Führung in der {m}. Minute! Die Halle steht kopf!', 'So spät, so wichtig! {A} ist vorn!'],
  empty: ['Das ist der Preis für den siebten Feldspieler.', 'Leeres Tor, voller Schaden.'],
  goal: ['Da kann man {k} keinen Vorwurf machen.', 'Sauber herausgespielt, das muss man anerkennen.', 'Die Abwehr von {D} diskutiert jetzt. Hilft aber nichts mehr.', 'Handball kann so einfach sein.', 'Der Trainer von {D} hat gerade sein Klemmbrett fallen lassen.', 'Von so einem Tor erzählt man noch am Montag im Büro.'],
  no: ['Das tut weh. Solche Dinger musst du machen.', '{A} hadert, {D} atmet durch.', 'Der Hallensprecher hatte schon Luft geholt.', 'Das könnte noch wichtig werden.', 'Auf der Bank von {A} fliegt ein Handtuch.'],
  winner: ['Schluss! Das war der letzte Wurf! {A} gewinnt mit {s}!', 'Und die Sirene! {A} hat es tatsächlich noch geschafft! {s}!'],
  equal: ['Ausgleich mit der Sirene! {s}, niemand sitzt mehr!'],
  over: ['Und da ist die Sirene! Das war die letzte Chance.', 'Aus! Die Uhr ist abgelaufen.'],
  buzzer: ['Und mit der Sirene geht es in die Kabine.', 'Praktisch mit dem Pausenpfiff.'],
};
const TWO = ['Der Schiedsrichter unterbricht. {p} hat da hingelangt …', 'Das war zu viel von {p}, der Arm war am Hals …', '{p} reißt seinen Gegenspieler um, der Pfiff kommt sofort …'];
const TWO2 = ['Zwei Minuten! {A} jetzt in Unterzahl.', 'Zwei Finger gehen hoch: Zeitstrafe für {p}.', 'Zwei Minuten für {p}. Er versteht die Welt nicht mehr.'];
const TWOX = ['Seine {n}. Zeitstrafe schon. Jetzt muss er aufpassen.', 'Zwei davon hat er. Bei der dritten darf er duschen gehen.'];
const RED = ['ROT! {p} muss runter! Das Spiel ist für ihn vorbei.', 'Und er zieht die Rote Karte! {p} ist raus!'];
const REDX = ['Die dritte Zeitstrafe, da gibt es keine Diskussion.', 'Dritte Strafe, Feierabend. {A} muss umbauen.'], REDB = ['Und dann auch noch Blau! Das gibt einen Bericht und eine Sperre.', 'Die Blaue Karte hinterher. Den sehen wir nächste Woche nicht.'], REDD = ['Glatt Rot. Hart, aber das geht so in Ordnung.', 'So darf man nicht in den Wurfarm greifen.'];

export function pick(bag, key, arr) { // wiederholt sich erst, wenn alle Varianten dran waren
  let s = bag.seen[key]; if (!s || !s.length) s = bag.seen[key] = arr.map((_, i) => i);
  return arr[s.splice(Math.floor(bag.r() * s.length), 1)[0]];
}
export function sceneLines(e, tags, m, bag) {
  const A = m[e.side], D = m[e.side === 'home' ? 'away' : 'home'], h = e.score, has = t => tags.includes(t);
  const aider = e.assist || m.field(A).map(x => x[1]).find(p => p !== e.p) || A.players[1];
  const v = { p: e.p?.last, k: e.k?.last, v: aider.last, t: e.thief?.last, A: A.team.short, D: D.team.short, s: `${h[0]}:${h[1]}`, n: has('wall') ? e.k.streak : e.type === 'two' ? e.nth : e.run, m: Math.min(60, Math.floor(e.t / 60) + 1), age: e.p?.age };
  const say = (who, key, arr, hit) => ({ who, hit: !!hit, text: pick(bag, key, arr).replace(/\{(\w+)\}/g, (_, k) => v[k]) });
  if (e.type === 'two') return [say('R', 'TWO', TWO), say('R', 'TWO2', TWO2, 1), ...(e.nth > 1 ? [say('E', 'TWOX', TWOX)] : [])];
  if (e.type === 'red') return [say('R', 'TWO', TWO), say('R', 'RED', RED, 1), e.blue ? say('E', 'REDB', REDB) : e.direct ? say('E', 'REDD', REDD) : say('E', 'REDX', REDX)];
  const out = [], tight = Math.abs(h[0] - h[1]) <= 2 && e.t > 3000;
  if (!['konter', 'leer', 'sieben'].includes(e.how)) {
    const k = e.seven ? 'seven' : e.man > 0 ? 'up' : e.man < 0 ? 'down' : tight ? 'tight' : 'any'; out.push(say('R', 'O' + k, OPEN[k]));
  }
  if (e.type === 'turnover') { out.push(e.thief ? say('R', 'STEAL', STEAL, 1) : say('R', 'TO', TO, 1)); }
  else {
    out.push(say('R', 'B' + e.how, BUILD[e.how]));
    out.push(e.type === 'goal' ? say('R', 'G' + e.how, GOAL[e.how], 1) : e.type === 'save' ? (e.how === 'sieben' ? say('R', 'S7', SAVE7, 1) : say('R', 'S', SAVE, 1)) : e.type === 'miss' ? (e.how === 'leer' ? (e.post ? say('R', 'PE', POSTE, 1) : say('R', 'ME', MISSE, 1)) : e.post ? say('R', 'P', POST, 1) : say('R', 'M', MISS, 1)) : say('R', 'BL', BLOCK, 1));
  }
  const mine = e.side === 'home' ? h[0] - h[1] : h[1] - h[0];
  if (e.last && e.half === 2 && e.t >= 3594) { const k = e.type === 'goal' && mine === 1 ? 'winner' : e.type === 'goal' && mine === 0 ? 'equal' : 'over'; out.push(say('R', 'C' + k, CLOSE[k])); return out; }
  if (e.last && e.half === 1) { out.push(say('R', 'Cbuzzer', CLOSE.buzzer)); return out; }
  const k = ['late', 'run', 'wall', 'youth', 'star', 'first', 'empty', 'level', 'lead'].find(has) || (e.type === 'goal' ? 'goal' : 'no');
  out.push(say('E', 'C' + k, CLOSE[k]));
  return out;
}
const HOW = { rueck: 'aus dem Rückraum', kreis: 'vom Kreis', aussen: 'von außen', konter: 'im Gegenstoß', sieben: 'per Siebenmeter', leer: 'ins leere Tor' };
export function tickerLine(e, m) {
  const A = m[e.side].team.short, p = e.p?.last;
  switch (e.type) {
    case 'start': return `${m.derby === 2 ? 'Derbyzeit! ' : m.derby ? 'Das Nachbarschaftsduell! ' : ''}Anwurf! ${A} beginnt.`;
    case 'goal': return `Tor ${A}: ${p} ${HOW[e.how]}`;
    case 'save': return e.how === 'sieben' ? `${e.k.last} hält den Siebenmeter von ${p}` : `Parade ${e.k.last} gegen ${p}`;
    case 'miss': return e.how === 'sieben' ? `${p} ${e.post ? 'setzt den Siebenmeter an den Pfosten' : 'verwirft den Siebenmeter'}` : `${p} ${e.post ? 'trifft nur den Pfosten' : 'wirft vorbei'}`;
    case 'block': return `Wurf von ${p} geblockt`;
    case 'turnover': return e.thief ? `Ballgewinn ${e.thief.last}` : `Technischer Fehler ${p}`;
    case 'yellow': return `Gelbe Karte ${p} (${A})`;
    case 'two': return `Zwei Minuten für ${p} (${A})`;
    case 'red': return `Rote ${e.blue ? 'und Blaue ' : ''}Karte für ${p} (${A})`;
    case 'timeout': return `Auszeit ${A}`;
    case 'half': return 'Halbzeit';
    case 'talk': return { lob: 'Du lobst die Mannschaft.', plan: 'Du gehst ruhig die Fehler durch.', laut: 'Man hört dich bis auf den Parkplatz.' }[e.talk];
    case 'end': return 'Schlusssirene';
  }
}
export function headline(m) {
  const U = m[m.user], O = m[m.user === 'home' ? 'away' : 'home'], d = U.score - O.score, u = U.team.short, o = O.team.short;
  const star = [...U.players].sort((a, b) => b.goals - a.goals)[0], k = [...U.players].sort((a, b) => b.saves - a.saves)[0];
  const title = m.derby === 2 && d > 0 ? (d >= 5 ? `Derbysieg! ${u} deklassiert ${o}` : `Derbysieg! ${u} schlägt ${o}`) : m.derby === 2 && d < 0 ? `Derby verloren: ${o} jubelt` : d >= 8 ? `${u} überrollt ${o}` : d >= 3 ? `${u} lässt ${o} keine Chance` : d > 0 ? `Zittersieg! ${u} rettet sich ins Ziel` : d === 0 ? `Punkteteilung nach Nervenkrimi` : d > -3 ? `So knapp! ${u} verpasst die Punkte` : d > -8 ? `${o} eine Nummer zu groß` : `Debakel für ${u}`;
  const lead = k.saves >= 14 ? `Torwart ${k.name} ${k.last} hielt ${k.saves} Bälle` : `${star.name} ${star.last} traf ${star.goals} Mal`;
  const quote = d >= 3 ? 'Die Jungs haben den Plan durchgezogen. Mehr sage ich nicht, sonst werden sie übermütig.' : d > 0 ? 'Ich bin heute um fünf Jahre gealtert.' : d === 0 ? 'Fragen Sie mich morgen, ob das ein Gewinn war.' : d > -3 ? 'Zwei, drei Szenen, und wir reden hier ganz anders.' : 'Das Video schauen wir uns an. Komplett. Zweimal.';
  return { title, lead: `${lead}, am Ende stand es ${m.home.score}:${m.away.score} (${m.home.team.hall}).`, quote };
}
