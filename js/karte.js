// Die Kästchen der Spieler in Spiel und Aufstellung: oben Position, Name und Stärke, darunter alles an festen Plätzen
import { schnitt } from './engine.js';
import { one } from './stage.js';
const svg = (b, x) => `<svg class="zei" viewBox="0 0 ${b} 16" aria-hidden="true">${x}</svg>`;
export const BALL = svg(16, '<circle cx="8" cy="8" r="6.500" fill="#ffd93b" stroke="#1b1315" stroke-width="1"/><path d="M2 6Q8 9 14 6M8 1.500V14.500" fill="none" stroke="#1b1315" stroke-width="1.100"/>');
export const HAND = svg(16, '<path d="M3 15V7L4.500 2L6 6.500V1H8V6V1H10V6.500L11.500 2.500L13 3.500V10L11 15Z" fill="#ffd93b" stroke="#1b1315" stroke-width=".6"/>');
const TAUSCH = svg(16, '<path d="M1 5H12M9 1.500L12.500 5L9 8.500M15 11H4M7 7.500L3.500 11L7 14.500" fill="none" stroke="currentColor" stroke-width="1.800"/>');
// Zweite Zeile: Tore oder Paraden, dann Strafen oder Note, rechts Wechselpartner und Ähnliches
export const zeile = (p, zahl, mitte = '', rechts = '') => `<span class="z2"><span class="q1${zahl ? '' : ' leer'}">${zahl ? `${p.pos === 'TW' ? HAND : BALL}${zahl}` : '–'}</span><span class="q2">${mitte}</span><span class="q3">${rechts}</span></span>`;
// Vor dem Spiel stehen dort die Werte der Saison
export const saison = p => { const s = p.s || {}, n = schnitt(s); return [p.pos === 'TW' ? (s.faced ? `${Math.round(s.saves / s.faced * 100)} %` : '') : s.games ? String(s.goals) : '', n ? `Ø ${one(n)}` : '']; };
export const strafen = p => (p.blue ? '<em class="blau">Blau</em>' : p.red ? '<em>Rot</em>' : '<em>2′</em>'.repeat(p.two || 0));
export const grund = t => `<span class="z2"><span class="weg2">${t}</span></span>`;
export const jugend = '<i class="kap jgd" title="A-Jugend">J</i>';
// Wechselvorschlag unter dem Kästchen: links annehmen, rechts wegklicken. Namen sind schon maskiert
export const rein = (slot, id, neu, alt) => `<div class="rein"><button id="sug-${slot}" data-act="sug" data-v="${slot}:${id}" aria-label="${neu} für ${alt} bringen">${TAUSCH}<b>${neu}</b></button><button class="nein" id="nix-${slot}" data-act="nein" data-v="${slot}" aria-label="Vorschlag für ${alt} wegklicken">×</button></div>`;
// Vorschläge des Co-Trainers unter der Startsieben. bank: '' = anders als sein Vorschlag, 'co' = wie vorgeschlagen, 'alle' = niemand muss zuschauen
export const vorsch = bank => `<div class="vorsch"><button id="r-elf" data-act="rat" data-v="elf">Startsieben vorschlagen</button><button id="r-bank" data-act="rat" data-v="bank" ${bank ? 'disabled' : ''}>${{ co: 'Bank ist vom Co-Trainer', alle: 'Alle Fitten sind dabei' }[bank] || 'Bank vorschlagen'}</button></div>`;
