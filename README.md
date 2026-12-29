# Handball Manager (Prototyp 2: Saison)

Lokal starten: `npm start`, dann http://localhost:8080 öffnen. Keine Abhängigkeiten, kein Build.

| Datei | Aufgabe |
|---|---|
| `data/teams.json` | Vereine und Spieler, frei änderbar (`npm run teams` erzeugt sie neu und überschreibt Änderungen) |
| `js/engine.js` | Simulation ohne Oberfläche; Stellschrauben in `TUNE` |
| `js/director.js` | wählt aus, was eine Radio-Szene wird; Zielwert in `SCENES` |
| `js/commentary.js` | Radio-, Ticker- und Zeitungstexte |
| `js/season.js` | Saison: Spielplan, Tabelle, Training, Form, Verletzungen, Geld, Zeitung; Stellschrauben in `RULES` |
| `js/office.js` | Büro zwischen den Spieltagen |
| `js/save.js` | Spielstand im Browser und in der Datenbank der Seite |
| `tools/seasons.mjs` | rechnet ganze Spielzeiten durch: `node tools/seasons.mjs 8` |
| `js/pace.js` | Zeitbudget eines Spiels |
| `js/effects.js` | Wirkung der Taktik und Urteil des Co-Trainers |
| `js/sound.js` | erzeugte Klänge |
| `js/ui.js`, `js/court.js` | Oberfläche und Spielfeld |
| `tools/simulate.mjs` | Kontrolle der Balance: `npm run sim -- 1000 spiele` oder `npm run sim -- 400 taktik` |
