// Erzeugt data/teams.json. Danach lässt sich die Datei frei von Hand ändern.
import { writeFileSync } from 'node:fs';
import { makeRng } from '../js/rng.js';
import { inside, near, km } from '../js/geo.js';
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
// Auffüllung auf 18, 18 und 16 Vereine; 4 = Vereine außerhalb (andere Staffeln der 3. Liga und Regionalliga)
const MORE = [
  [1, 'hainfurt', 'TV Hainfurt', 'Hainfurt', '#a51c30', '#ffffff', 'Mainfeldhalle', 'Rüdiger Stamm', 72, 'Schneller Handball vor stets voller Halle.', { b: 1, k: -1, a: 3, g: 0, bench: -7 }, 3000, 'schild', 'quer', ''],
  [1, 'lichtenau', 'SC Lichtenau 07', 'Lichtenau', '#0a3d91', '#ffffff', 'Lichtenau-Dome', 'Henrik Dahl', 75, 'Internationale Mannschaft mit großen Zielen.', { b: 3, k: 1, a: 0, g: 1, bench: -9 }, 4000, 'kreis', 'streifen', 'stern'],
  [1, 'bergenthal', 'HSG Bergenthal', 'Bergenthal', '#e5a100', '#1b1d22', 'Bergische Arena', 'Frank Overbeck', 70, 'Zwei Städte, eine laute Mannschaft.', { b: 0, k: 2, a: 0, g: 1, bench: -6 }, 2700, 'raute', 'halb', ''],
  [1, 'dornburg', 'SV Dornburg', 'Dornburg', '#2e6b57', '#ffffff', 'Schlosshalle Dornburg', 'Matthias Krell', 69, 'Stabile Abwehr, zäher Angriff.', { b: -2, k: 4, a: -1, g: 2, bench: -5 }, 2300, 'schild', 'diagonal', 'krone'],
  [1, 'salzach', 'TSV Salzhausen', 'Salzhausen', '#4aa3df', '#10202e', 'Salinenhalle', 'Jörn Tegeler', 68, 'Holt jedes Jahr mehr heraus als erwartet.', { b: 1, k: 0, a: 1, g: 1, bench: -5 }, 2200, 'kreis', 'uni', 'welle'],
  [1, 'wuelferode', 'HC Wülferode', 'Wülferode', '#5a2d82', '#ffd84d', 'Wülfer Arena', 'Kai Bornemann', 71, 'Setzt auf eine eingespielte Achse.', { b: 2, k: 2, a: -2, g: 0, bench: -7 }, 2800, 'banner', 'streifen', ''],
  [1, 'marienfeld', 'TuS Marienfelde', 'Marienfelde', '#d8d8d8', '#8c1d1d', 'Marienhalle', 'Lars Ottensen', 66, 'Wenig Geld, gute Jugend.', { b: 0, k: 0, a: 2, g: 1, bench: -4, young: 1 }, 1900, 'schild', 'halb', ''],
  [1, 'grenzach', 'SG Grenzhausen', 'Grenzhausen', '#333f48', '#f4c81e', 'Grenzlandhalle', 'Edgar Moll', 65, 'Kämpft jedes Jahr gegen den Abstieg.', { b: 0, k: 1, a: 0, g: 2, bench: -3 }, 1800, 'raute', 'quer', ''],
  [2, 'tannwald', 'TSV Tannwald', 'Tannwald', '#1c5b3a', '#ffffff', 'Tannwaldhalle', 'Philipp Rauh', 67, 'Der Rückraum trifft aus elf Metern.', { b: 4, k: -1, a: -1, g: 0, bench: -6 }, 1800, 'schild', 'streifen', 'baum'],
  [2, 'harburgen', 'HSV Harburgen', 'Harburgen', '#b71234', '#ffffff', 'Harburger Tor', 'Mats Lund', 66, 'Früherer Erstligist mit treuem Anhang.', { b: 1, k: 1, a: 0, g: 1, bench: -6 }, 2100, 'banner', 'quer', 'krone'],
  [2, 'eschental', 'TV Eschental', 'Eschental', '#6ca02c', '#ffffff', 'Eschenhalle', 'Gregor Pauli', 65, 'Läuft jeden Gegner müde.', { b: -1, k: 0, a: 4, g: 0, bench: -4 }, 1400, 'kreis', 'halb', ''],
  [2, 'kupferberg', 'SG Kupferberg', 'Kupferberg', '#b5651d', '#ffffff', 'Kupferhalle', 'Tilo Schramm', 64, 'Harte Arbeit am Kreis.', { b: -1, k: 4, a: -1, g: 0, bench: -5 }, 1500, 'schild', 'uni', 'blitz'],
  [2, 'seefeld', 'HC Seefelden', 'Seefelden', '#1398c2', '#ffffff', 'Seehalle', 'Carola Wendt', 63, 'Technisch fein, körperlich schmal.', { b: 2, k: -2, a: 2, g: 0, bench: -4 }, 1200, 'kreis', 'diagonal', 'welle'],
  [2, 'altmuehl', 'TuS Altmühlen', 'Altmühlen', '#7b2d26', '#f2e3c6', 'Mühlenhalle', 'Franz Hierl', 62, 'Heimstark bis in die letzte Reihe.', { b: 0, k: 1, a: 0, g: 2, bench: -4 }, 1300, 'raute', 'streifen', ''],
  [2, 'norderhof', 'SV Norderhof', 'Norderhof', '#24407a', '#ff9f1c', 'Norderhalle', 'Broder Claasen', 62, 'Baut auf einen jungen Rückraum.', { b: 2, k: 0, a: -1, g: 0, bench: -4, young: 1 }, 1100, 'schild', 'halb', 'ball'],
  [2, 'weidenau', 'TSG Weidenbach', 'Weidenbach', '#9c27b0', '#ffffff', 'Bachwiesenhalle', 'Uli Stöcker', 61, 'Neuling mit viel Selbstvertrauen.', { b: 0, k: 0, a: 1, g: 1, bench: -3 }, 1000, 'banner', 'uni', ''],
  [3, 'ahrensburg', 'TV Ahrensfeld', 'Ahrensfeld', '#00695c', '#ffd84d', 'Ahrensfelder Sporthalle', 'Timo Brix', 62, 'Will in zwei Jahren aufsteigen.', { b: 2, k: 0, a: 1, g: 0, bench: -6 }, 1000, 'kreis', 'quer', ''],
  [3, 'dreieich', 'HSG Dreiborn', 'Dreiborn', '#c2185b', '#ffffff', 'Dreiborner Halle', 'Sven Lauer', 60, 'Drei Vereine, ein Trikot.', { b: 0, k: 1, a: 1, g: 0, bench: -4 }, 800, 'raute', 'uni', ''],
  [3, 'ostheim', 'SV Ostheim', 'Ostheim', '#1565c0', '#ffffff', 'Ostheimer Festhalle', 'Rainer Boll', 59, 'Zuhause kaum zu schlagen.', { b: 0, k: 2, a: -1, g: 1, bench: -4 }, 900, 'schild', 'quer', 'stern'],
  [3, 'pfalzau', 'TSV Pfahlbach', 'Pfahlbach', '#8d1f1f', '#ffe27a', 'Weinberghalle', 'Kurt Seibel', 58, 'Spielt Handball wie auf einem Dorffest.', { b: 1, k: -1, a: 1, g: 0, bench: -4 }, 700, 'banner', 'halb', ''],
  [3, 'ruhrtal', 'SC Ruhfelde', 'Ruhfelde', '#263238', '#ff7043', 'Zechenhalle', 'Murat Aydin', 57, 'Junge Wilde aus dem Kohlenrevier.', { b: 1, k: 0, a: 0, g: 0, bench: -3, young: 1 }, 750, 'kreis', 'diagonal', 'blitz'],
  [3, 'kirchwald', 'TuS Kirchwalde', 'Kirchwalde', '#5d8f3a', '#ffffff', 'Kirchwalder Halle', 'Jochen Timm', 55, 'Aufsteiger mit großem Zusammenhalt.', { b: 0, k: 1, a: 0, g: 1, bench: -3 }, 550, 'schild', 'streifen', 'baum'],
  [4, 'adlershof', 'HC Adlerhorst', 'Adlerhorst', '#7f0000', '#ffffff', 'Adlerhalle', 'Boris Senk', 63, 'Seriensieger der Nordstaffel.', { b: 2, k: 0, a: 1, g: 0, bench: -6 }, 1200, 'schild', 'halb', 'krone'],
  [4, 'brombach', 'TSV Brombeck', 'Brombeck', '#4a148c', '#ffffff', 'Brombecker Halle', 'Ralf Unger', 62, 'Gut besetzt auf allen Positionen.', { b: 0, k: 1, a: 0, g: 1, bench: -5 }, 1000, 'kreis', 'uni', ''],
  [4, 'cronau', 'SG Cronfeld', 'Cronfeld', '#ef6c00', '#ffffff', 'Cronfelder Sporthalle', 'Thilo Marx', 62, 'Wuchtig und eingespielt.', { b: 1, k: 2, a: -1, g: 0, bench: -5 }, 900, 'raute', 'diagonal', ''],
  [4, 'deichsende', 'MTV Deichsende', 'Deichsende', '#006994', '#ffffff', 'Deichsporthalle', 'Enno Harms', 61, 'Trotzt jedem Wind.', { b: 0, k: 0, a: 2, g: 1, bench: -5 }, 850, 'banner', 'quer', 'welle'],
  [4, 'eulenbach', 'TV Eulenbach', 'Eulenbach', '#6d4c41', '#ffe0b2', 'Eulennest', 'Gerd Käfer', 60, 'Verliert selten zweimal in Folge.', { b: 0, k: 1, a: 0, g: 1, bench: -4 }, 700, 'schild', 'uni', ''],
  [4, 'forstheim', 'SV Forstheim', 'Forstheim', '#1b5e20', '#ffeb3b', 'Waldstadion-Halle', 'Nils Rode', 60, 'Setzt auf Tempo über die Außen.', { b: -1, k: 0, a: 4, g: 0, bench: -4 }, 750, 'kreis', 'streifen', 'baum'],
  [4, 'gerlingen', 'TSG Gerlachsheim', 'Gerlachsheim', '#37474f', '#80deea', 'Gerlachhalle', 'Matthias Vogt', 59, 'Abgeklärt in engen Spielen.', { b: 0, k: 0, a: 0, g: 2, bench: -4 }, 700, 'raute', 'halb', ''],
  [4, 'holmstedt', 'HSG Holmstede', 'Holmstede', '#ad1457', '#fce4ec', 'Holmhalle', 'Ina Brodersen', 58, 'Junge Mannschaft im Umbruch.', { b: 1, k: 0, a: 1, g: 0, bench: -3, young: 1 }, 650, 'banner', 'streifen', ''],
  [4, 'isental', 'TuS Isenthal', 'Isenthal', '#455a64', '#ffca28', 'Isenhalle', 'Horst Wiegand', 58, 'Eisern in der Abwehr.', { b: -1, k: 3, a: -1, g: 1, bench: -4 }, 600, 'schild', 'diagonal', ''],
  [4, 'jagsthal', 'SC Jagsdorf', 'Jagsdorf', '#0277bd', '#ffffff', 'Jagsdorfer Halle', 'Alwin Reiß', 57, 'Klein, aber unbequem.', { b: 0, k: 1, a: 0, g: 1, bench: -3 }, 550, 'kreis', 'halb', 'stern'],
  [4, 'kleefeld', 'TV Kleefelden', 'Kleefelden', '#558b2f', '#ffffff', 'Kleefeldhalle', 'Sönke Lorenz', 56, 'Kommt über die Gemeinschaft.', { b: 0, k: 0, a: 1, g: 0, bench: -3 }, 500, 'schild', 'quer', ''],
  [4, 'langenau', 'SpVgg Langenried', 'Langenried', '#c62828', '#eceff1', 'Langenrieder Turnhalle', 'Paul Zöllner', 56, 'Spielt am liebsten unter Druck.', { b: 1, k: 0, a: 0, g: 0, bench: -3 }, 500, 'raute', 'uni', ''],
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
const pre2 = 'Acker Berg Blumen Bruch Busch Dahl Deich Eber Eschen Feld Finken Gersten Gras Hafer Hagel Harz Hecken Hirsch Holl Kiesel Kohl Korn Lerchen Loh Moor Nessel Pappel Quell Raben Roggen Sand Schilf Schwarz Silber Sommer Stern Tal Wacholder Weizen Wolken'.split(' '), suf2 = 'becker born eck fels gruber huber kemper kötter land meier müller rath reuter stedt'.split(' '), rm = makeRng(8123), pool2 = pre2.flatMap(a => suf2.map(b => a + b)); for (let i = pool2.length - 1; i > 0; i--) { const j = rm.int(0, i); [pool2[i], pool2[j]] = [pool2[j], pool2[i]]; }
L = 0; for (const [level, ...t] of MORE) { const [cap, shape, pat, sym] = t.splice(10); CAP[t[0]] = cap; const x = build(t, rm, pool2); for (const p of x.players) if (p.pos === 'TW') p.seven = c(p.gk + rm.norm() * 7); teams.push({ ...x, level, crest: { shape, pat, sym } }); }
if (L > pool2.length) throw new Error('zu wenige Nachnamen in der Auffüllung');
// Die vier Staffeln der 3. Liga: 0 Nord-Ost, 1 Nord-West, 2 Süd-West, 3 Süd. Zwölf Vereine von außerhalb rücken dafür auf
const REGION = [['birkenau', 'heidmoor', 'pfalzau', 'adlershof', 'deichsende', 'holmstedt'], ['ahrensburg', 'neustadt', 'talheim', 'brombach', 'kleefeld', 'isental'], ['steinbruch', 'dreieich', 'fuchsberg', 'moorbek', 'wiesental', 'gerlingen', 'eulenbach', 'cronau'], ['ostheim', 'lohfelden', 'ruhrtal', 'kirchwald', 'niederau', 'jagsthal', 'forstheim', 'langenau']];
REGION.forEach((l, st) => l.forEach(id => Object.assign(teams.find(t => t.id === id), { level: 3, st })));
// [Staffel oder - für Nachrücker, id, Name, Farbe, Zweitfarbe, Halle, Trainer, Grundstärke, Plätze, Beschreibung]
const THIRD = `
0|ostermark|SV Ostermark|#123c69|#ffd23f|Osterhalle|Henning Raabe|62|1100|Will nach oben und sagt es auch.
0|bernsee|HC Bernsee|#0f8b8d|#ffffff|Seesporthalle|Kerstin Lohr|60|900|Eingespielte Reihe, dünne Bank.
0|dunkelhof|TSV Dunkelhofen|#2d3142|#ef8354|Hofhalle|Gunnar Pries|60|850|Lebt von einer harten Deckung.
0|havelbruch|SG Havelbrück|#3a7d44|#f8f5d7|Brückenhalle|Thomas Zierau|59|800|Drei Generationen auf der Tribüne.
0|kranichfeld|TuS Kranichmoor|#8ea604|#1b1b1e|Kranichhalle|Silke Marbach|59|700|Schnell auf den Außen.
0|rauenstein|HSG Rauensee|#a4161a|#ffffff|Rauenseer Sporthalle|Bodo Fiedler|58|650|Holt aus wenig sehr viel.
0|sandhorst|MTV Sandhorn|#e09f3e|#14213d|Dünenhalle|Hartmut Kliem|57|600|Zuhause mutig, auswärts vorsichtig.
0|trebenau|TV Trebenau|#5f0f40|#ffffff|Trebehalle|Jan Oelsner|57|600|Baut auf die eigene Jugend.
0|warnhagen|SV Warnhagen|#0077b6|#ffffff|Warnowblick-Halle|Uwe Stahnke|56|550|Kennt den Abstiegskampf genau.
0|zinnwalde|HV Zinnwalde|#6c757d|#ffffff|Zinnhalle|Ronny Glaser|56|650|Bergleute auf den Rängen, Lärm bis zuletzt.
1|barkhorst|TuS Barkhorst|#d00000|#ffffff|Barkhalle|Frank Meinert|62|1200|Reifer Kader mit klaren Zielen.
1|dorenbeck|VfL Dorenbeck|#03071e|#ffba08|Dorenhalle|Sven Pauli|60|1000|Trifft aus jeder Lage.
1|elsmoor|HSG Elsmoor|#2a9d8f|#ffffff|Moorlandhalle|Birte Janssen|60|800|Zwei Dörfer, ein Rückraum.
1|friesrode|SV Friesrode|#1d3557|#a8dadc|Friesenhalle|Focko Eden|59|850|Nie aus der Ruhe zu bringen.
1|grotenhagen|TSV Grotenhagen|#606c38|#fefae0|Grote Halle|Detlef Struck|58|750|Große Kerle, kleine Halle.
1|hellerup|TV Hellerbeck|#ff6700|#ffffff|Hellerhalle|Mirco Sander|58|700|Verliert selten zu Hause.
1|lippstedt|SG Lippstede|#7209b7|#ffffff|Lippehalle|Arne Kampe|58|900|Früher eine große Adresse.
1|muehlhorst|TuS Mühlhorst|#432818|#ffe6a7|Mühlhorster Halle|Dieter Wulf|57|600|Arbeitet mehr, als er glänzt.
1|ravensiek|HC Ravensiek|#212529|#e63946|Rabennest|Kim Behrend|56|650|Jung, laut und unbekümmert.
1|steverhof|DJK Steverhof|#ffd60a|#003566|Steverhalle|Bernhard Ostwald|55|500|Aufsteiger ohne Angst.
2|ahrbach|TV Ahrbach|#9b2226|#ffffff|Rotweinhalle|Klaus Nelles|61|950|Gefeiert wird erst nach dem Spiel.
2|dillbrunn|HSG Dillbrunn|#005f73|#e9d8a6|Dillhalle|Marcel Haas|60|900|Kluge Mitte, sichere Hände.
2|eifelau|SV Eifelau|#386641|#f2e8cf|Vulkanhalle|Guido Thelen|59|700|Der weiteste Weg der Staffel führt hierher.
2|kinzighof|TSG Kinzighof|#4361ee|#ffffff|Kinzigbogen-Halle|Jens Rühl|58|800|Spielt schnell und denkt später.
2|lahnfels|TuS Lahnfels|#bc3908|#ffffff|Felsenhalle|Armin Weil|58|750|In der Abwehr kaum zu bewegen.
2|nettetal|HC Nettebach|#e5383b|#0b090a|Nettehalle|Dirk Claßen|57|650|Hat einen Torwart für große Tage.
2|saarbrunn|SG Saarbrunn|#14213d|#fca311|Saarbrunner Halle|Pascal Meyer|56|850|Grenznah, mit Gästen aus drei Ländern.
2|wupperau|TSV Wupperau|#70a37f|#ffffff|Schwebehalle|Holger Fricke|55|600|Hängt sich in jedes Spiel.
3|albfeld|TV Albfeld|#c1121f|#fdf0d5|Albfeldhalle|Martin Hägele|62|1100|Seit Jahren oben dabei.
3|donauried|HSG Donauried|#0353a4|#ffffff|Donauhalle|Florian Kastl|60|900|Breiter Kader, viel Wechsel.
3|filstal|SV Filstetten|#f77f00|#003049|Filsarena|Steffen Maier|60|850|Rückraum mit Wucht.
3|hegauer|HC Hegauer Land|#588157|#ffffff|Hegauhalle|Roland Bohl|59|750|Bergauf spielen sie am liebsten.
3|isarwinkel|TSV Isarried|#48cae4|#03045e|Isarhalle|Veronika Huber|58|700|Technisch sauber, manchmal zu brav.
3|neckarau|SG Neckarhalden|#780000|#ffffff|Haldenhalle|Oliver Kübler|58|800|Alte Rivalen, volle Halle.
3|remstal|TSB Remsbach|#80b918|#1b4332|Remsbachhalle|Achim Schwab|57|650|Fünf Brüderpaare in zehn Jahren.
3|schwarzwald|TuS Schwarzgrund|#1b4332|#ffffff|Tannengrundhalle|Eugen Faist|55|550|Froh über jeden Punkt.
-|altenrode|TSV Altenrodt|#495057|#ffd166|Rodthalle|Mario Beck|58|600|Meister der Regionalliga Mitte.
-|bruckfeld|SC Bruckfeld|#ef476f|#ffffff|Brucker Halle|Tim Reuter|57|550|Steigt auf und staunt.
-|doernbach|TV Dörnbach|#073b4c|#06d6a0|Dörnhalle|Lars Heinen|57|500|Viele Freunde, ein Team.
-|ellernau|SG Ellernau|#9a031e|#fb8b24|Ellernhalle|Nico Strobel|56|500|Kommt mit zwei Bussen Fans.
-|flachsberg|HV Flachsberg|#5e548e|#ffffff|Flachshalle|Gerrit Ohm|58|650|Gewinnt gern knapp.
-|geestrand|MTV Geestrand|#219ebc|#ffffff|Geesthalle|Heiko Thode|56|550|Wetterfest und zäh.
-|heidgraben|SV Heidgraben|#6a994e|#ffffff|Grabenhalle|Rita Engels|55|500|Neu auf dieser Bühne.
-|innau|TSV Innau|#d62828|#ffffff|Innhalle|Sepp Gruber|57|600|Halb Dorf, halb Mannschaft.
-|jossgrund|HSG Jossatal|#344e41|#dad7cd|Jossahalle|Rainer Kress|55|500|Spielt, was die Kraft hergibt.
-|kaiserau|FC Kaiserwald|#ffb703|#023047|Kaiserhalle|Miro Banic|58|700|Fußballverein mit Handballherz.
-|leinefelde|TuS Leinetal|#a663cc|#ffffff|Leinehalle|Jörg Wenzel|57|600|Schwer zu lesen, auch für den Trainer.
-|mosbruch|TV Moselbruch|#b08968|#ffffff|Moselhalle|Theo Kaspers|56|550|Gute Laune, gute Würfe.
-|nordheide|SG Nordheide|#e76f51|#264653|Heidjerhalle|Inga Bartels|56|600|Läuft und läuft.
-|oderbruch|HC Oderbrück|#1b263b|#e0e1dd|Oderhalle|Karsten Wilke|57|550|Späte Tore sind ihr Markenzeichen.
-|paderau|DJK Paderau|#ff006e|#ffffff|Paderhalle|Ulf Rensing|55|500|Der Außenseiter fühlt sich wohl.
-|rhoenau|TSV Rhönau|#00509d|#fdc500|Rhönhalle|Peter Hartung|56|500|Hoch oben und selten müde.`.trim().split('\n').map(l => l.split('|'));
const pre3 = 'Adler Ahorn Amsel Apfel Auer Bären Biber Bieder Blau Brand Breiten Bronn Dachs Dammer Degen Distel Ecker Edel Enzen Espen Falter Farn Fichten Flachs Forst Frei Gäns Gerber Glas Gold Hahnen Hammer Heller Hopfen Hummel Igel Jäger Kalten Kastanien Kessel Kirsch Knoll König Kranich Kupfer Laub Leder Löwen Marder Mittel Morgen Neu Nuss Otter Perlen Pfeifer Quitten Reiher Ritter Rot Sachsen Salz Schäfer Schlehen Seiler Spatzen Storch Tauben Vogel Weiher Zeisig'.split(' '), suf3 = 'dorf hagen holz lehner ing moser rode stein thaler wald weber zahn'.split(' '), r3 = makeRng(9341), pool3 = pre3.flatMap(a => suf3.map(b => a + b)); for (let i = pool3.length - 1; i > 0; i--) { const j = r3.int(0, i); [pool3[i], pool3[j]] = [pool3[j], pool3[i]]; }
const SHAPE = ['schild', 'kreis', 'raute', 'banner'], PAT = ['uni', 'halb', 'streifen', 'quer', 'diagonal'], SYM = ['', '', '', '', 'stern', 'krone', 'baum', 'welle', 'blitz', 'ball'];
L = 0; for (const [st, id, name, color, ink, hall, coach, base, cap, style] of THIRD) {
  CAP[id] = +cap; const prof = { b: r3.int(-1, 2), k: r3.int(-1, 2), a: r3.int(-1, 2), g: r3.int(-1, 2), bench: -r3.int(3, 5), ...(r3.chance(.2) ? { young: 1 } : {}) }, x = build([id, name, name.replace(/^\S+ /, '').slice(0, 13), color, ink, hall, coach, +base, style, prof], r3, pool3); for (const p of x.players) if (p.pos === 'TW') p.seven = c(p.gk + r3.norm() * 7);
  teams.push({ ...x, level: st === '-' ? 4 : 3, ...(st === '-' ? {} : { st: +st }), crest: { shape: r3.pick(SHAPE), pat: r3.pick(PAT), sym: r3.pick(SYM) } });
}
if (L > pool3.length) throw new Error('zu wenige Nachnamen in den Staffeln');
// Standorte: Drittligisten in der Gegend ihrer Staffel, alle anderen gleichmäßig über das Land
const rg = makeRng(555), all4 = {}; for (const t of teams) { const n = all4[t.level] = (all4[t.level] ?? -1) + 1, st = t.st ?? n % 4; let g, tries = 0; do g = [Math.round(rg.range(47.3, 55) * 100) / 100, Math.round(rg.range(5.9, 15) * 100) / 100]; while (!inside(g) || near(g) !== st || tries++ < 4000 && teams.some(x => x.geo && km(x.geo, g) < 26)); t.geo = g; }
writeFileSync(new URL('../data/teams.json', import.meta.url), '[\n' + teams.map(t => { const { players, ...h } = t; return ` {${JSON.stringify(h).slice(1, -1)},\n  "players":[\n${players.map(p => '   ' + JSON.stringify(p)).join(',\n')}\n  ]}`; }).join(',\n') + '\n]\n');
