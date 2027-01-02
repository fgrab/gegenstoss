// Noten nach dem Spiel: Begründung in Worten, der Beste und wer einen schlechten Tag hatte
import { grade, rawGrade } from './engine.js';
const n1 = (n, a, b) => `${n} ${n === 1 ? a : b}`;
export const reihe = S => S.players.map(p => [p, grade(p)]).filter(x => x[1]).sort((a, b) => a[1] - b[1] || rawGrade(a[0]) - rawGrade(b[0]));
// Mit Kurzeinsatz, ohne Note
export const ohne = S => S.players.filter(p => !grade(p) && (p.sec >= 30 || p.shots || p.faced)).sort((a, b) => b.sec - a.sec);
// Zum besten Spieler gehört ein richtiger Einsatz
export const held = S => { const L = reihe(S); return (L.find(([p]) => (p.pos === 'TW' ? p.faced >= 15 : p.sec >= 1200)) || L[0])?.[0]; };
// Ein Satz für alle ohne Note
export function kurz(p) {
  const m = Math.max(1, Math.round(p.sec / 60)), zeit = m === 1 ? 'eine Minute' : `${m} Minuten`, tat = p.pos === 'TW' ? (!p.faced ? 'bekam keinen Wurf aufs Tor' : p.saves ? `hielt ${p.saves === p.faced ? n1(p.saves, 'Wurf', 'Würfe') : `${p.saves} von ${p.faced} Würfen`}` : `konnte ${p.faced === 1 ? 'den einen Wurf' : `keinen der ${p.faced} Würfe`} halten`) : p.goals ? `traf ${p.goals === 1 ? 'einmal' : 'zweimal'}` : p.ast ? `bereitete ${p.ast === 1 ? 'ein Tor' : `${p.ast} Tore`} vor` : p.two ? 'kassierte eine Zeitstrafe' : p.shots ? 'kam zum Abschluss, traf aber nicht' : 'fiel nicht weiter auf';
  return [p.faced7 && p.faced === p.faced7 ? (p.faced7 === 1 ? `Kam für einen Siebenmeter und ${p.saves7 ? 'hielt ihn' : 'konnte ihn nicht halten'}.` : `Kam für ${p.faced7} Siebenmeter und hielt ${p.saves7 || 'keinen'}${p.saves7 ? ' davon' : ''}.`) : `Stand ${zeit} auf dem Feld und ${tat}.`, 'Für eine Note war das zu wenig.'];
}
export const schwach = S => { const [p, v] = reihe(S).filter(([p]) => p.sec > 900).at(-1) || []; return v >= 4 || p?.red ? p : null; };
// Höchstens drei kurze Gründe, die wichtigsten zuerst
export function grund(p) {
  const l = [], q = p.shots ? p.goals / p.shots : 0, m = Math.round(p.sec / 60), add = (w, t) => l.push([w, t]);
  if (p.pos === 'TW') { const k = p.faced ? p.saves / p.faced : 0, pr = Math.round(k * 100); add(9, k >= .36 ? `Starker Rückhalt: ${p.saves} von ${p.faced} Würfen gehalten, das sind ${pr} Prozent.` : k >= .27 ? `Hielt ${p.saves} von ${p.faced} Würfen, ein ordentlicher Arbeitstag.` : `Bekam kaum eine Hand an den Ball, nur ${p.saves} von ${p.faced} Würfen gehalten.`); if (p.faced7 > 1) add(6, p.saves7 ? `${p.saves7} von ${p.faced7} Siebenmetern pariert.` : `Bei ${p.faced7} Siebenmetern ohne Chance.`); }
  else {
    if (p.red) add(10, 'Die Rote Karte hat der Mannschaft geschadet.'); if (p.shots >= 4 && q >= .7) add(8, `Eiskalt im Abschluss: ${p.goals} Tore aus ${p.shots} Würfen.`); else if (p.goals >= 6) add(8, `${p.goals} Tore, dafür brauchte er ${p.shots} Würfe.`); else if (p.shots >= 4 && q < .45) add(8, `Nur ${p.goals || 'keiner'} seiner ${p.shots} Würfe saß.`);
    if (p.ast >= 5) add(7, `Mit ${p.ast} Vorlagen der Antreiber im Angriff.`); else if (p.ast >= 3) add(4, `Bereitete ${p.ast} Tore vor.`); if (p.won >= 2) add(6, `Eroberte hinten ${p.won} Bälle.`); if (p.lost >= 2) add(6.5, `Verlor ${p.lost} Mal den Ball.`); if (p.two >= 2) add(5, `Saß ${p.two} Mal auf der Strafbank.`);
    if (!l.length) add(1, m < 20 ? `Kam nur ${n1(m, 'Minute', 'Minuten')} zum Zug, da war wenig zu beurteilen.` : p.goals ? `${n1(p.goals, 'Tor', 'Tore')}, sonst unauffällig.` : 'Im Angriff kaum zu sehen, hinten ohne groben Fehler.');
  }
  if (p.pos !== 'TW' && m > 40 && p.shots < 4 && p.goals < 2 && p.ast < 3) add(5.2, `In ${m} Minuten nur ${n1(p.shots, 'Wurf', 'Würfe')}, da muss mehr kommen.`);
  if (p.energy < 38 && m > 35) add(5.5, 'Am Ende war er völlig platt.'); return l.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
}
