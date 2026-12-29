// Erzeugt data/teams.json. Danach lässt sich die Datei frei von Hand ändern.
import { writeFileSync } from 'node:fs';
import { makeRng } from '../js/rng.js';
const r = makeRng(2027);
const first = 'Jonas Lukas Mats Henrik Tim Jannik Finn Moritz Felix Nils Ole Bjarne Till Marvin Kai Sören Lasse Malte Hannes Philipp Marko Luka Emil Viktor Aron Pavel Mikkel Rasmus Tomasz Miguel Janko Erik'.split(' ');
const last = 'Brandhorst Kellinger Vossberg Haberkorn Lindqvist Steinkamp Obermoser Petrovac Dahlgaard Wiechmann Rosenau Tiedemann Kovarik Sandhagen Ehlbeck Harmsen Grothues Marquering Zellhuber Bergstad Novosel Hinrichsen Ackersen Lohbrink Feldhaus Mertesheim Kaltenbach Rautenberg Schierholz Damgaard Juraschek Uhlenbrock Pollmeier Sigurdvik Wendlandt Czerny Bassermann Oltmanns Thorwald Kirchhoff Ravnsborg Dreessen Eickmann Holtkamp Jessen Krajnik Lammers Moorhof Nissen Osterwald Pfannstiel Quast Reinders Stolberg Trautwein Ulmer Vahlkamp Westrup Ziemann Althoff Bonhage Clasen Dierks Espeloh Freytag Gerling Hovestadt Immelmann Janssen Kummerow Leitgeb Maiwald Norden Oppermann Priebe Riekena Sievert Tönnies Uphoff Vietor Wulfert Zumbrock Asmussen Bruhns Claassen Detering Evers Fokken Gravenhorst Hülsmann Ihde Jürgens Knudsen Langhorst Middendorf Niemeyer Overbeck'.split(' ');
for (let i = last.length - 1; i > 0; i--) { const j = r.int(0, i); [last[i], last[j]] = [last[j], last[i]]; }
// Nachträglich angehängt, damit die ersten sechs Kader unverändert bleiben
last.push(...'Abendroth Birkholz Carstens Dollinger Ellerbrock Fahrenkamp Gutzeit Heidbrink Ingwersen Jochheim Kesselring Lindhorst Mohrmann Nordmeyer Ohlendorf Plagemann Quandt Rehbein Schlömer Tegtmeier Unruh Vollmert Wichert Zeisig Ahlborn Brinkmeier Cordsen Dahlkamp Eversmann Finkbein Gosewisch Harries Illing Jepsen Knollmann Lüdecke Mansholt Nettelbeck Ostendorp Petersilge Rademaker Stührmann Theilen Ubbens Vennemann Wesseling Zurheide Akkermann Bredow Cassens Dirksen Engbers Folkerts Gellert Hartkamp Isenberg Jungclaus Kronshage Loheide Mewes Nagelfeld Ortwein Pankow Rosenkranz Seidensticker Tamming Uhlhorn Voigtland Wittenborn Ziegenhagen'.split(' '));
const CAP = { falkenried: 4200, nordhafen: 3400, eisenbrueck: 3100, moosach: 2600, rabenfels: 2400, seelbach: 2100, auental: 2900, kronwerder: 3000, lindhorst: 1900, sturmsiel: 1800 };
const T = [
  ['falkenried', 'TSV Falkenried', 'Falkenried', '#d3222a', '#ffffff', 'Falkenhorst-Arena', 'Dieter Lohmann', 77, 'Rekordmeister mit teurem Rückraum und kurzer Bank.', { b: 4, k: -2, a: 0, g: 1, bench: -11 }],
  ['nordhafen', 'HSG Nordhafen', 'Nordhafen', '#f4c81e', '#14202b', 'Sporthalle am Kai', 'Uwe Petersen', 74, 'Schnelle Außen, viele Tempogegenstöße.', { b: -2, k: -1, a: 6, g: 0, bench: -7 }],
  ['eisenbrueck', 'SG Eisenbrück', 'Eisenbrück', '#1b1d22', '#ffffff', 'Stahlhalle', 'Bernd Krahl', 73, 'Raue Abwehr und ein wuchtiger Kreisläufer.', { b: -2, k: 7, a: -4, g: 1, bench: -7 }],
  ['moosach', 'TuS Obermoos', 'Obermoos', '#1f8a4c', '#ffffff', 'Moosgrund-Halle', 'Sepp Rainer', 71, 'Eingespielter, ausgeglichener Kader.', { b: 0, k: 0, a: 0, g: 0, bench: -4 }],
  ['rabenfels', 'HC Rabenfels', 'Rabenfels', '#6a3aa8', '#ffffff', 'Burghalle', 'Marko Ilic', 69, 'Junge Mannschaft vor einem überragenden Torwart.', { b: 0, k: -1, a: 1, g: 9, bench: -6, young: 1 }],
  ['seelbach', 'VfL Seelbach', 'Seelbach', '#ffffff', '#10202e', 'Dreifachhalle Süd', 'Jens Wittkamp', 66, 'Aufsteiger, der über Kampf und Kondition kommt.', { b: 0, k: 1, a: 1, g: 2, bench: -3 }],
  ['auental', 'SG Auental', 'Auental', '#e8772e', '#14202b', 'Auenlandhalle', 'Ralf Dornbusch', 72, 'Spielstarke Mitte, aber anfällig, wenn es körperlich wird.', { b: 3, k: -3, a: 1, g: 0, bench: -5 }],
  ['kronwerder', 'HSV Kronwerder', 'Kronwerder', '#2aa7b8', '#10202e', 'Kronwerder Arena', 'Thomas Reuter', 74, 'Traditionsverein mit erfahrener Mannschaft und teurem Umfeld.', { b: 1, k: 2, a: -2, g: 2, bench: -8 }],
  ['lindhorst', 'TV Lindenhorst', 'Lindenhorst', '#8c1d4b', '#ffffff', 'Lindenhalle', 'Peter Oswald', 67, 'Kleiner Etat, große Talente.', { b: 1, k: 0, a: 1, g: 0, bench: -4, young: 1 }],
  ['sturmsiel', 'MTV Sturmsiel', 'Sturmsiel', '#9aa5ad', '#10202e', 'Deichhalle', 'Hauke Brodersen', 65, 'Kleine Halle, kleiner Etat, starker Torwart.', { b: -1, k: 2, a: 0, g: 3, bench: -3 }],
];
// 2. und 3. Liga: [id, Name, Kurzname, Farbe, Zweitfarbe, Halle, Trainer, Grundstärke, Beschreibung, Profil, Plätze, Wappenform, Muster, Zeichen]
const LOWER = [
  [2, 'hohenried', 'TSG Hohenried', 'Hohenried', '#0b4f8a', '#ffffff', 'Sparkassenhalle Hohenried', 'Karsten Weber', 69, 'Will nach dem Abstieg sofort zurück.', { b: 2, k: 0, a: 0, g: 1, bench: -6 }, 2000, 'kreis', 'uni', 'stern'],
  [2, 'wallstedt', 'HC Wallstedt', 'Wallstedt', '#c4161c', '#ffd84d', 'Wallhalle', 'Goran Matic', 68, 'Lebt von einem wurfstarken Rückraum.', { b: 5, k: -2, a: -2, g: 0, bench: -8 }, 1900, 'schild', 'quer', ''],
  [2, 'gruenhagen', 'SV Grünhagen', 'Grünhagen', '#2f7d32', '#ffe27a', 'Halle am Forst', 'Achim Rolfes', 66, 'Defensivstark und schwer auszurechnen.', { b: -1, k: 4, a: 0, g: 1, bench: -5 }, 1500, 'schild', 'uni', 'baum'],
  [2, 'elmental', 'HSG Elmental', 'Elmental', '#7a1f3d', '#f2d7c0', 'Elmtalhalle', 'Stefan Kroos', 65, 'Spielgemeinschaft aus drei Dörfern mit lauten Fans.', { b: 0, k: 1, a: 2, g: 0, bench: -4 }, 1700, 'raute', 'halb', ''],
  [2, 'brackwerth', 'TV Brackwerth', 'Brackwerth', '#12343b', '#7fe0d0', 'Hafenhalle', 'Ole Brandt', 65, 'Viel Tempo, viele Fehler.', { b: -1, k: -2, a: 5, g: 0, bench: -5 }, 1400, 'kreis', 'quer', 'welle'],
  [2, 'schwarzach', 'SC Schwarzenau', 'Schwarzenau', '#222222', '#ff9f1c', 'Glück-Auf-Halle', 'Heinz Kubicki', 64, 'Alte Bergbaustadt, harte Gangart.', { b: 0, k: 3, a: -2, g: 1, bench: -5 }, 1600, 'schild', 'diagonal', 'blitz'],
  [2, 'rosenfeld', 'MTV Rosenfelde', 'Rosenfelde', '#d94f8a', '#ffffff', 'Rosenhalle', 'Anja Terhorst', 63, 'Junge Mannschaft mit mutiger Trainerin.', { b: 1, k: 0, a: 1, g: 0, bench: -4, young: 1 }, 1300, 'kreis', 'uni', ''],
  [2, 'kaltenburg', 'TuS Kaltenburg', 'Kaltenburg', '#5b6b7a', '#ffffff', 'Burgberghalle', 'Volker Henke', 62, 'Erfahrene Truppe, der am Ende die Luft ausgeht.', { b: 0, k: 1, a: 0, g: 3, bench: -7 }, 1200, 'banner', 'uni', 'krone'],
  [2, 'osterwick', 'HSV Osterwick', 'Osterwick', '#1f6fd1', '#ffe14d', 'Deichgrafen-Halle', 'Jan Folkerts', 61, 'Aufsteiger mit starkem Zusammenhalt.', { b: 0, k: 0, a: 1, g: 1, bench: -3 }, 1100, 'schild', 'streifen', ''],
  [2, 'lautertal', 'SG Lautergrund', 'Lautergrund', '#3f8f8b', '#fff3d6', 'Lauterhalle', 'Mirko Sauer', 60, 'Kleinster Etat der Liga.', { b: 0, k: 1, a: 0, g: 2, bench: -3 }, 1000, 'raute', 'uni', ''],
  [3, 'birkenau', 'TV Birkenaue', 'Birkenaue', '#4b7f1e', '#ffffff', 'Birkenhalle', 'Rolf Dietz', 63, 'Aufstiegsfavorit mit Ambitionen.', { b: 2, k: 0, a: 0, g: 0, bench: -6 }, 1100, 'schild', 'halb', 'baum'],
  [3, 'steinbruch', 'SV Steinbrück', 'Steinbrück', '#8a5a2b', '#ffffff', 'Sporthalle am Steinbruch', 'Ingo Malz', 61, 'Körperlich stark, spielerisch begrenzt.', { b: -1, k: 5, a: -2, g: 0, bench: -5 }, 900, 'schild', 'quer', ''],
  [3, 'heidmoor', 'HSG Heidmoor', 'Heidmoor', '#6b4c9a', '#f7e27a', 'Heidehalle', 'Birgit Ahlers', 60, 'Gut ausgebildete Talente aus der Region.', { b: 1, k: 0, a: 1, g: -1, bench: -4, young: 1 }, 800, 'kreis', 'halb', ''],
  [3, 'neustadt', 'TSV Neuenrade-Süd', 'Neuenrade', '#e23b2e', '#ffffff', 'Schulzentrum Süd', 'Dirk Pohl', 59, 'Stadtteilverein mit eigenem Fanblock.', { b: 0, k: 0, a: 0, g: 1, bench: -4 }, 850, 'banner', 'streifen', ''],
  [3, 'lohfelden', 'SG Lohfelde', 'Lohfelde', '#0f7a8a', '#ffffff', 'Lohwaldhalle', 'Peter Kunz', 58, 'Seit zwanzig Jahren im Mittelfeld.', { b: 0, k: 0, a: 1, g: 0, bench: -4 }, 750, 'schild', 'uni', 'ball'],
  [3, 'moorbek', 'MTV Moorbeck', 'Moorbeck', '#2b2b6b', '#ff8f8f', 'Moorbeckhalle', 'Sven Tiedje', 58, 'Unangenehm in der eigenen, engen Halle.', { b: -1, k: 1, a: 0, g: 3, bench: -4 }, 600, 'raute', 'quer', ''],
  [3, 'talheim', 'TuS Thalheide', 'Thalheide', '#ffcf33', '#1c2b4a', 'Talhalle', 'Markus Egger', 57, 'Trifft viel und kassiert viel.', { b: 2, k: -2, a: 2, g: -2, bench: -4 }, 700, 'kreis', 'streifen', ''],
  [3, 'fuchsberg', 'HC Fuchsberg', 'Fuchsberg', '#c65a11', '#ffffff', 'Fuchsbau', 'Lutz Hagemann', 56, 'Gerissen in der Schlussphase.', { b: 0, k: 1, a: 0, g: 0, bench: -3 }, 650, 'schild', 'diagonal', ''],
  [3, 'wiesental', 'SpVgg Wiesenthal', 'Wiesenthal', '#a7d129', '#1f3b14', 'Mehrzweckhalle Wiesenthal', 'Udo Pfeifer', 55, 'Dorfverein, bei dem die Halle nach Bratwurst riecht.', { b: 0, k: 0, a: 0, g: 1, bench: -3 }, 550, 'banner', 'halb', 'stern'],
  [3, 'niederau', 'SC Niederaue', 'Niederaue', '#7d8b99', '#ffffff', 'Turnhalle Niederaue', 'Horst Bäcker', 54, 'Froh, dabei zu sein.', { b: 0, k: 0, a: 0, g: 0, bench: -3 }, 500, 'kreis', 'uni', ''],
];
const pre = 'Alten Birken Buchen Dorn Eichen Elster Erlen Falken Grünen Hasel Heiden Hohen Kirch Klee Kron Lauter Linden Mühlen Nieder Ober Rauten Reh Ried Rosen Schön Steiner Stein Tannen Ulmen Wald Weiden Wiesen Winter Wolfs'.split(' '), suf = 'berg hof kamp brink feld horst bach mann auer siek'.split(' ');
const c = v => Math.max(38, Math.min(96, Math.round(v)));
let L = 0;
const build = ([id, name, short, color, ink, hall, coach, base, style, m], r, last) => {
  const slots = [['TW', 0], ['LA', 0], ['RL', 0], ['RM', 0], ['RR', 0], ['RA', 0], ['KR', 0], ['TW', 1], ['LA', 1], ['RL', 1], ['RM', 1], ['RR', 1], ['RA', 1], ['KR', 1], ['RL', 2], ['KR', 2]];
  const nrs = new Set();
  const players = slots.map(([pos, tier], i) => {
    const mod = pos === 'TW' ? m.g : pos === 'KR' ? m.k : pos.endsWith('A') ? m.a : m.b;
    const q = base + mod + (tier ? m.bench - (tier - 1) * 2 : 0) + r.norm() * 2.5;
    const spec = tier === 2; // dritter Rückraum- und Kreismann: Abwehrspezialisten
    const age = (m.young && r.chance(.6)) || (tier && r.chance(.3)) ? r.int(18, 20) : r.int(21, 34);
    let nr; do nr = pos === 'TW' ? r.pick([1, 12, 16, 21]) : r.int(2, 77); while (nrs.has(nr)); nrs.add(nr);
    const keeper = pos === 'TW';
    return { id: `${id}-${i}`, name: r.pick(first), last: last[L++], nr, pos, age,
      att: keeper ? 40 : c(q + r.norm() * 2.5 - (spec ? 10 : 0)), def: keeper ? 40 : c(q + r.norm() * 4 + (spec ? 13 : 0)),
      gk: keeper ? c(q) : 20, nerve: c(58 + (age - 18) * 1.6 + r.norm() * 9), stamina: c(74 - (age - 25) * .7 + r.norm() * 6 + (id === 'seelbach' ? 6 : 0)) };
  });
  return { id, name, short, color, ink, hall, cap: CAP[id], coach, style, players };
};
const teams = T.map(t => build(t, r, last));
// Der Meister soll schlagbar bleiben
for (const p of teams[0].players) for (const k of p.pos === 'TW' ? ['gk'] : ['att', 'def']) p[k] -= 2;
// Siebenmeter-Stärke der Torhüter, eigener Zufall, damit der Rest der Kader gleich bleibt
const r7 = makeRng(77); for (const t of teams) for (const p of t.players) if (p.pos === 'TW') p.seven = c(p.gk + r7.norm() * 7);
if (L > last.length) throw new Error('zu wenige Nachnamen');
// eigener Zufall für die unteren Ligen, damit die erste Liga unverändert bleibt
const LOOK = { falkenried: ['schild', 'uni', 'krone'], nordhafen: ['kreis', 'quer', 'welle'], eisenbrueck: ['schild', 'diagonal', ''], moosach: ['schild', 'uni', 'baum'], rabenfels: ['raute', 'uni', ''], seelbach: ['schild', 'streifen', ''], auental: ['banner', 'halb', ''], kronwerder: ['kreis', 'uni', 'krone'], lindhorst: ['schild', 'halb', ''], sturmsiel: ['kreis', 'uni', 'blitz'] };
teams.forEach(t => { const [shape, pat, sym] = LOOK[t.id]; Object.assign(t, { level: 1, crest: { shape, pat, sym } }); });
const rl = makeRng(4711), pool = pre.flatMap(a => suf.map(b => a + b)); for (let i = pool.length - 1; i > 0; i--) { const j = rl.int(0, i); [pool[i], pool[j]] = [pool[j], pool[i]]; }
L = 0; for (const [level, ...t] of LOWER) { const [cap, shape, pat, sym] = t.splice(10); CAP[t[0]] = cap; const x = build(t, rl, pool); for (const p of x.players) if (p.pos === 'TW') p.seven = c(p.gk + rl.norm() * 7); teams.push({ ...x, level, crest: { shape, pat, sym } }); }
if (L > pool.length) throw new Error('zu wenige Nachnamen unten');
writeFileSync(new URL('../data/teams.json', import.meta.url), '[\n' + teams.map(t => { const { players, ...h } = t; return ` {${JSON.stringify(h).slice(1, -1)},\n  "players":[\n${players.map(p => '   ' + JSON.stringify(p)).join(',\n')}\n  ]}`; }).join(',\n') + '\n]\n');
