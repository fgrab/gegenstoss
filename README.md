# Gegenstoß

Der Handball-Manager: Verein gründen, Spiele coachen, durch drei Ligen aufsteigen.

Als Webseite anbieten: In GitHub unter „Settings“, „Pages“ den Zweig `main` und den Ordner `/ (root)` wählen. Das Spiel braucht keinen Server, Spielstände bleiben im Browser der Spieler.

Lokal starten: `npm start`, dann http://localhost:8080 öffnen. Keine Abhängigkeiten, kein Build. Die Schriften Saira und Saira Condensed liegen bei (SIL Open Font License, siehe `fonts/OFL.txt`).

| Datei | Aufgabe |
|---|---|
| `data/teams.json` | Vereine und Spieler, frei änderbar (`npm run teams` erzeugt sie neu und überschreibt Änderungen) |
| `js/engine.js` | Simulation ohne Oberfläche; Stellschrauben in `TUNE` |
| `js/advice.js` | Co-Trainer: Tipp zur Abwehr vor dem Spiel |
| `js/director.js` | wählt aus, was eine Radio-Szene wird; Zielwert in `SCENES` |
| `js/commentary.js` | Radio-, Ticker- und Zeitungstexte |
| `js/season.js` | Saison: Spielplan, Tabelle, Training, Form, Verletzungen, Geld, Zeitung; Stellschrauben in `RULES` |
| `js/calendar.js` | Die Woche: Datum, Tageseingang, Entscheidungen, Ereignisse in `TYPES` |
| `js/press.js` | Presse: Anfragen, Pressekonferenz, Frage nach dem Spiel, Archiv der Aussagen; Häufigkeit in `PRESS` |
| `js/review.js`, `js/podium.js` | Saisonbilanz: Auf- und Abwertung nach dem letzten Spieltag, Bühne dazu |
| `js/events.js` | Termine im Kalender: Regeln in `EVENTS`, Verlauf und Wirkung in `RUN`, Abschlussfeier, Halte in den Pausen |
| `js/remis.js` | Unentschieden: gewonnener oder verlorener Punkt, für Jubel, Zeitung und Presse |
| `js/einzel.js` | Was der Co-Trainer über das Einzeltraining erzählt |
| `js/pause.js` | Vorbereitung und Winterpause: Montage, Wochenschwerpunkt, Fitness |
| `js/planner.js` | Monatsblatt, Planung eines Tages, Rückmeldung nach einem Termin |
| `js/scenes.js` | gezeichnete Szenen und Zeichen zu den Terminen |
| `js/office.js` | alles zwischen zwei Spielen, Menü in `AREAS` |
| `js/match.js` | laufendes Spiel und Spielbericht |
| `js/hall.js` | gezeichnete Halle, Spielfeld und Figuren |
| `js/board.js`, `js/stations.js`, `js/rooms.js`, `js/desk.js`, `js/trade.js` | Szenen zum Antippen: Taktiktafel, Trainingshalle, Trainingsräume, Verträge, Trainerteam, Verhandlungstisch, Talentvergleich, Werbeflächen, Fanshop, Kassenbuch; Stil in `css/szenen.css` |
| `js/stage.js` | Bühne, die sich dem Bildschirm anpasst, und kleine Helfer |
| `js/crest.js` | Wappen, Trikots, Trikotfarben im Spiel (Auswärtstrikot, Ausweichen, Torwart) |
| `js/clubs.js` | eigene Vereinsdaten prüfen und mischen, Kaderlisten lesen |
| `js/transfer.js` | Verträge, Verhandlungen, Angebote, Wechsel anderer Vereine; Stellschrauben in `DEAL` |
| `js/youth.js` | A-Jugend: Talente, Sichtung, Entwicklung, Doppelspielrecht, Aufrücken sofort oder mit Vertrag ab Sommer; Stellschrauben in `YOUTH` und `DUAL` |
| `js/arena.js` | Ausbau der Halle, Werbeflächen, VIP-Bereich, Anfahrt, Auflagen und Unterhalt |
| `js/reporter.js`, `js/noten.js`, `js/analyse.js` | Spielbericht: Mitschrift und Zeitungsartikel, Noten mit Begründung, Spielverlauf und Wurfbild |
| `js/eigen.js`, `js/spross.js` | Eigengewächse: Laufbahn, Herz der Fans, Meilensteine; das Zeichen und die Szene mit dem Spruchband |
| `js/plan.js`, `js/wand.js` | Kaderplanung über drei Saisons mit Notizen und Erinnerungen; die Ansichten Planung und Eigengewächse |
| `js/choreo.js` | Choreografie der Fans vor dem großen Derby, Fahnen im Spiel, mitgereister Block |
| `js/captain.js` | Kapitän und Stellvertreter: Wechsel, Stimmung, Nachfolger |
| `js/einlauf.js`, `js/ablauf.js`, `js/licht.js`, `js/fanfare.js` | Einlauf (zu Hause und auswärts) und Jubel: Bühne, Ablauf der Szenen, Licht und Konfetti, Klang |
| `js/trikot.js`, `js/umkleide.js` | Heim-, Auswärts- und Torwarttrikot je Saison, Abstimmung, Ausstatter, Sondertrikot; der Trikotbildschirm |
| `js/karte.js`, `js/elf.js` | Kästchen der Spieler in Spiel und Aufstellung; Vorschläge des Co-Trainers für Startsieben und Bank, Stammplatz nach Verletzung, Hinweise vor dem Anwurf |
| `js/abo.js` | Dauerkarten und Rückrundenkarten |
| `js/neubau.js` | Neubau einer Arena, Kredit und Hallenname |
| `js/site.js` | Bild der Arena von außen |
| `js/fans.js` | Fans, Fanklub und Fanshop |
| `js/wares.js` | Bilder der Fanartikel |
| `js/travel.js` | Auswärtsfahrten (Kosten, Müdigkeit, Hotel), Derbys gegen Erzrivalen und Nachbarschaftsduelle |
| `js/geo.js` | Standorte, Entfernungen, Einteilung der Staffeln nach kürzesten Wegen, Landkarte (Umriss: Natural Earth) |
| `js/leagues.js` | Ligasystem: zwei Ligen mit 18 Vereinen, vier Staffeln der 3. Liga mit je 16, Auf- und Abstieg, Aufstiegsrunde, Umstellung alter Spielstände |
| `js/staff.js` | Mitarbeiter: Posten, Bewerber, Wirkung; Stellschrauben in `STAFF` |
| `js/pics.js` | hochgeladene Wappen verkleinern und sichern, Dateien herunterladen |
| `js/editor.js` | Vereinsgründung und Editor |
| `tools/career.mjs` | rechnet Karrieren eines gegründeten Vereins durch: `node tools/career.mjs 3 6 normal mix` |
| `js/slots.js` | Spielstände: Speicherplätze, Kopien, Sicherung als Datei |
| `js/store.js` | Ablage im Browser (IndexedDB und localStorage), Warnung bei vollem Speicher |
| `js/save.js` | Spielstand im Browser und in der Datenbank der Seite |
| `tools/seasons.mjs` | rechnet ganze Spielzeiten durch: `node tools/seasons.mjs 8` |
| `js/pace.js` | Zeitbudget eines Spiels |
| `js/effects.js` | Wirkung der Taktik und Urteil des Co-Trainers |
| `js/sound.js`, `js/noises.js` | Tonpult: Musik, Kulisse, Effekte und erzeugte Geräusche |
| `js/crowd.js` | Publikum im Spiel: Rufe, Klangteppich und Lagen, alles im Browser gerechnet |
| `js/mixer.js` | Fenster „Ton und Szenen“ mit den Reglern |
| `musik/` | eigene Musikstücke, Noten und Instrumente dazu in `tools/musik.js` |
| `js/ui.js` | Einstieg und Startbildschirm |
| `tools/weeks.mjs` | spielt Saisons Tag für Tag mit zufälligen Entscheidungen durch: `node tools/weeks.mjs 4` |
| `tools/simulate.mjs` | Kontrolle der Balance: `npm run sim -- 1000 spiele` oder `npm run sim -- 400 taktik` |

## Gestaltung

- **Halle:** Alles spielt in der eigenen Halle. Reihen folgen den Plätzen, die Ausstattung (Schulsporthalle, Sporthalle, Arena) dem Ausbau. Unter der Woche ist sie leer, am Spieltag voll.
- **Feste Plätze:** oben die Anzeigetafel, darunter links die Reiter, unten die Bereiche und rechts der Knopf, der die Zeit weiterlaufen lässt.
- **Folgen erst danach:** An einer Auswahl stehen Kosten, Einnahmen und Frische. Wie sie auf Stimmung und Form wirkt, erfährt man erst hinterher, in Worten.
- **Zwei Flächen:** Dunkles Glas liegt über der Halle, helle Tafeln tragen Tabellen und Texte.
- **Farben:** Vereinsfarbe für Hauptknöpfe, Rot der Anzeigetafel für heute und offen, Gelb für das eigene Team, Dunkelblau für Auswahl und Balken.
- **Meldungen** landen im Tageseingang, nicht in Fenstern. Nur Entscheidungen mitten im Spiel unterbrechen.
- **Zielgeräte:** Tablets und Computer, Querformat bevorzugt.
