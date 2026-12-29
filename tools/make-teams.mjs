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
const c = v => Math.max(38, Math.min(96, Math.round(v)));
let L = 0;
const teams = T.map(([id, name, short, color, ink, hall, coach, base, style, m]) => {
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
});
// Der Meister soll schlagbar bleiben
for (const p of teams[0].players) for (const k of p.pos === 'TW' ? ['gk'] : ['att', 'def']) p[k] -= 2;
// Siebenmeter-Stärke der Torhüter, eigener Zufall, damit der Rest der Kader gleich bleibt
const r7 = makeRng(77); for (const t of teams) for (const p of t.players) if (p.pos === 'TW') p.seven = c(p.gk + r7.norm() * 7);
writeFileSync(new URL('../data/teams.json', import.meta.url), '[\n' + teams.map(t => { const { players, ...h } = t; return ` {${JSON.stringify(h).slice(1, -1)},\n  "players":[\n${players.map(p => '   ' + JSON.stringify(p)).join(',\n')}\n  ]}`; }).join(',\n') + '\n]\n');
if (L > last.length) throw new Error('zu wenige Nachnamen');
