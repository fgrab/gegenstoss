// Spielsimulation, ohne jede Oberfläche. play() ist ein Generator: Er liefert Ereignisse und
// hält bei Entscheidungen an, bis next(antwort) kommt.
import { makeRng } from './rng.js';

export const SLOTS = ['TW', 'LA', 'RL', 'RM', 'RR', 'RA', 'KR'];
export const FIELD = SLOTS.slice(1);
export const POS_NAME = { TW: 'Tor', LA: 'Linksaußen', RL: 'Rückraum links', RM: 'Rückraum Mitte', RR: 'Rückraum rechts', RA: 'Rechtsaußen', KR: 'Kreis' };

// Alle Stellschrauben an einem Ort.
export const TUNE = {
  goal: { rueck: .50, kreis: .64, aussen: .585, konter: .77, sieben: .76, leer: .88 },
  place: { rueck: .45, kreis: .27, aussen: .28 },
  turnover: .165, yellow: .044, two: .0588, seven: .07, red: .0015, blue: .3, // blue = Anteil der direkten Roten Karten, die mit Bericht und Sperre enden
  rebound: .11, post: .4, // post = Anteil der Fehlwürfe, die an Pfosten oder Latte gehen
  attW: .0045, defW: .004, gkW: .005, home: .012, man: .075,
  def: {
    // deny: wie sehr die Abwehr überdurchschnittliche Angreifer dort ausschaltet (+) oder ihnen Raum gibt (-)
    '6-0': { rueck: .025, kreis: -.055, aussen: 0, to: -.005, drain: 1, deny: { rueck: -1, kreis: 1, aussen: .2 } },
    '5-1': { rueck: -.02, kreis: .02, aussen: .01, to: .015, drain: 1.15, deny: { rueck: .7, kreis: -.5, aussen: .1 } },
    '3-2-1': { rueck: -.055, kreis: .065, aussen: .03, to: .034, drain: 1.45, deny: { rueck: 1, kreis: -1, aussen: -.5 } },
  }, deny: .011,
  tempo: { ruhig: { dur: 42, to: -.01, goal: .01, konter: .6, drain: .85 }, normal: { dur: 36, to: 0, goal: 0, konter: 1, drain: 1 }, hoch: { dur: 29, to: .015, goal: 0, konter: 1.5, drain: 1.3 } },
  drain: 1.08,
  hard: { fair: { two: .5, goal: .018, seven: .8 }, normal: { two: 1, goal: 0, seven: 1 }, hart: { two: 1.9, goal: -.03, seven: 1.3 } },
};
// Laufwege: Kreis und Mitte ackern, Außen haben mehr Pausen
export const LOAD = { LA: .72, RL: 1.02, RM: 1.12, RR: 1.02, RA: .72, KR: 1.2 };
const HOLE = { LA: 0, RL: 4, RM: 8, RR: 4, RA: 0, KR: 8 }; // so schwer wiegt ein leerer Platz
export const LATE = 3300; // ab hier gilt die Regel für die Schlussphase
export const TIRED = 75; // erst darunter sinkt die Leistung
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cdf = x => 1 / (1 + Math.exp(-1.7 * x));
const other = s => (s === 'home' ? 'away' : 'home');

// Wie gut jemand eine Mannschaft führt, 0 bis 1: Alter, Nerven, Jahre im Verein
export const lead = (p, year = 9) => .35 * clamp((p.age - 19) / 11, 0, 1) + .45 * clamp((p.nerve - 45) / 40, 0, 1) + .2 * clamp((year - (p.since ?? year - 3)) / 3, 0, 1);

export class Match {
  constructor({ home, away, user = 'home', seed = 1, maxDecisions = 3, crowd = 1, edge = 0, floor = 1, year = 9 }) {
    this.year = year;
    this.edge = edge; // Schwierigkeitsgrad: Bonus für den Gegner des Menschen
    this.floor = floor; // ein guter Boden kostet beide Mannschaften weniger Kraft
    this.crowd = crowd; // volle Halle stärkt den Heimvorteil
    this.r = makeRng(seed); this.user = user; this.t = 0; this.half = 1;
    this.log = []; this.cur = null; // ein Eintrag je Angriff: womit gespielt wurde und was dabei herauskam
    this.decisions = 0; this.maxDecisions = maxDecisions; this.mom = 0; // + = Heimteam hat Oberwasser
    this.home = this.side(home, 'home'); this.away = this.side(away, 'away');
  }
  side(team, key) {
    // In der Saison bringen Spieler Frische und Form mit, Verletzte und Gesperrte fehlen
    const players = team.players.filter(p => !p.inj && !p.ban).map(p => ({ ...p, energy: p.fresh ?? 100, form: clamp((p.mood ?? 0) + this.r.norm() * (p.mood === undefined ? 3.5 : 2.2), -9, 9) + (this.user && key !== this.user ? this.edge : 0), wear: clamp(1 + this.r.norm() * .1, .8, 1.25), ast: 0, goals7: 0, goals: 0, shots: 0, saves: 0, faced: 0, saves7: 0, faced7: 0, two: 0, yellow: 0, red: false, outUntil: 0, sec: 0, lost: 0, won: 0, streak: 0 }));
    const S = { key, team, players, by: Object.fromEntries(players.map(p => [p.id, p])), line: {}, duo: {}, base: null, lock: {}, score: 0, run: 0, timeouts: 3, toHalf: 0, late: 0, wantTO: false, pens: [], buffs: [], yellows: 0,
      tac: { def: '6-0', focus: 'alle', tempo: 'normal', hard: 'normal', seven: false, sevenMode: 'aus', auto: true },
      st: { poss: 0, shots: 0, turnovers: 0, saves: 0, two: 0, konter: 0, seven: 0, sevenGoals: 0, power: 0, second: 0 } };
    const val = (p, s) => p.att * 2 + p.def + p.gk + this.fit(p, s) * 6 - Math.max(0, TIRED - p.energy) * .7;
    S.order = [...(team.band || []).map(id => S.by[id]).filter(Boolean), ...players.filter(p => !team.band?.includes(p.id)).sort((a, b) => lead(b, this.year) - lead(a, this.year))];
    for (const s of SLOTS) S.line[s] = players.filter(p => !Object.values(S.line).includes(p.id) && (p.pos === 'TW') === (s === 'TW')).sort((a, b) => val(b, s) - val(a, s))[0].id;
    return S;
  }

  // ---------- Bewertung ----------
  fit(p, slot) {
    if (p.pos === slot) return 0;
    if (slot === 'TW' || p.pos === 'TW') return -45;
    const back = s => s[0] === 'R' && s !== 'RA', wing = s => s[1] === 'A';
    return back(p.pos) && back(slot) ? -4 : wing(p.pos) && wing(slot) ? -8 : -14;
  }
  tired(p) { return p.energy < TIRED ? (TIRED - p.energy) * .2 : 0; }
  rate(p, k, slot = p.pos) { return p[k] + p.form + this.fit(p, slot) - this.tired(p); }
  closed(S) { return S.pens.map(x => x.slot); }
  field(S) { const c = this.closed(S); return FIELD.filter(s => !c.includes(s)).map(s => [s, S.by[S.line[s]]]); }
  // Die Binde trägt der Kapitän, sonst sein Stellvertreter, sonst der Erfahrenste auf dem Feld
  band(S) { const c = this.closed(S); return S.order.find(p => !p.red && SLOTS.some(s => S.line[s] === p.id && !c.includes(s))); }
  free(S, p) { return !p.red && p.outUntil <= this.t; }
  bench(S) { const on = Object.values(S.line); return S.players.filter(p => !on.includes(p.id)); }
  // Wechselpaare: duo[slot] kommt für die Abwehr, line[slot] spielt den Angriff
  pairs(S) { return FIELD.filter(s => { const p = S.by[S.duo[s]]; return p && this.free(S, p) && !Object.values(S.line).includes(p.id); }); }
  setDuo(key, slot, id) {
    const S = this[key]; if (!id) { delete S.duo[slot]; return true; }
    const p = S.by[id]; if (slot === 'TW' || !p || p.pos === 'TW' || Object.values(S.line).includes(id)) return false;
    for (const s of FIELD) if (S.duo[s] === id) delete S.duo[s];
    if (!S.duo[slot] && Object.keys(S.duo).length >= 2) return false;
    S.duo[slot] = id; return true;
  }
  // Rollen im Wechselpaar tauschen: Der Abwehrspieler greift an und umgekehrt
  swapDuo(key, slot) {
    const S = this[key], a = S.line[slot], b = S.duo[slot]; if (!b || Object.values(S.line).includes(b) || !this.free(S, S.by[a]) || !this.free(S, S.by[b])) return false;
    S.line[slot] = b; S.duo[slot] = a; S.lock[slot] = this.t + 480; if (S.base?.[slot] === a) S.base[slot] = b; return true;
  }
  // Wo bringt ein Abwehrspezialist am meisten?
  duoIdea(S) {
    return FIELD.filter(s => !S.duo[s]).flatMap(s => this.bench(S).filter(p => p.pos !== 'TW' && this.free(S, p) && !Object.values(S.duo).includes(p.id)).map(p => ({ s, p, gain: this.rate(p, 'def') - this.rate(S.by[S.line[s]], 'def', s) }))).sort((a, b) => b.gain - a.gain)[0];
  }
  defenders(S) {
    const on = this.pairs(S); return this.field(S).map(e => (on.includes(e[0]) ? [e[0], S.by[S.duo[e[0]]]] : e));
  }
  avg(list, k) { return list.reduce((n, [s, p]) => n + this.rate(p, k, k === 'def' && p.pos !== s ? p.pos : s), 0) / list.length; }
  keeper(S) { return S.by[S.line.TW]; }
  // Stärke der Spieler, die gerade auf dem Feld stehen, mit Form und Müdigkeit. Der Torwart zählt doppelt wie bei der Stärke eines Vereins
  power(S) { const n = 6, a = this.field(S), d = this.defenders(S); return ((this.avg(a, 'att') + this.avg(d, 'def')) / 2 * n + 2 * this.rate(this.keeper(S), 'gk')) / (n + 2); }
  // Siegchance fürs Heimteam aus Tordifferenz und Restzeit; steuert Spannung und Szenenauswahl
  wp(diff, t = this.t) { return cdf((diff + .001) / (.52 * Math.sqrt(Math.max(.25, (3600 - t) / 36)) + .12)); }
  swing(a) { const d = this.home.score - this.away.score, g = a === 'home' ? 1 : -1; return Math.abs(this.wp(d + g) - this.wp(d)); }
  buff(S, k) { return S.buffs.reduce((n, b) => n + (b[k] || 0), 0); }

  // ---------- Eingriffe von außen ----------
  setLine(key, slot, id) {
    const S = this[key], p = S.by[id];
    if (!this.free(S, p) || (slot === 'TW') !== (p.pos === 'TW')) return false;
    const from = SLOTS.find(s => S.line[s] === id);
    if (from) S.line[from] = S.line[slot];
    for (const s of FIELD) if (S.duo[s] === id) delete S.duo[s];
    S.line[slot] = id; S.lock[slot] = this.t + 480; if (from) S.lock[from] = this.t + 480;
    return true;
  }
  // Drei Auszeiten je Spiel, höchstens zwei je Halbzeit und eine in den letzten fünf Minuten
  toLeft(S) { return Math.max(0, Math.min(S.timeouts, 2 - S.toHalf, this.t >= LATE ? 1 - S.late : 2)); }
  canTimeout(key) { const S = this[key]; return this.toLeft(S) > 0 && !S.wantTO; }
  // Unterzahl: welcher Platz bleibt leer? Kommt der Bestrafte dadurch nicht mehr aufs Feld, spielt der Beste der Bank für ihn
  setHole(key, slot, pen = this[key].pens.at(-1)) {
    const S = this[key]; if (!pen || !FIELD.includes(slot) || this.closed(S).includes(slot)) return false;
    const from = pen.slot, cur = S.by[S.line[from]];
    if (!this.free(S, cur)) { const b = this.best(S, from); if (!b) return false; S.line[from] = b.id; if (!cur.red && cur.two < 2) pen.back = { slot: from, id: cur.id, by: b.id }; }
    if (pen.back?.slot === slot && S.line[slot] === pen.back.by) { S.line[slot] = pen.back.id; delete pen.back; }
    pen.slot = slot; return true;
  }
  holeIdea(S, pen = S.pens.at(-1)) { // der Platz, der am wenigsten fehlt
    const x = pen.slot, shut = this.closed(S), cur = S.by[S.line[x]], own = this.free(S, cur) ? cur : this.best(S, x), cost = (s, p) => this.val(p, s) + HOLE[s]; if (!own) return x;
    const y = FIELD.filter(s => !shut.includes(s)).map(s => [s, cost(s, S.by[S.line[s]])]).sort((a, b) => a[1] - b[1])[0]; return y && y[1] < cost(x, own) - 2 ? y[0] : x;
  }

  // ---------- Ablauf ----------
  ev(type, side, x = {}) {
    return { kind: 'event', type, side, t: this.t, half: this.half, score: [this.home.score, this.away.score], before: x.before || [this.home.score, this.away.score], swing: this.swing(side), ...x };
  }
  *ask(key, d, free) {
    if (key !== this.user || (!free && this.decisions >= this.maxDecisions)) return d.ai;
    if (!free) this.decisions++;
    const a = yield { kind: 'decision', t: this.t, side: key, ...d };
    return d.options.some(o => o.id === a) ? a : d.ai;
  }
  *play() {
    for (const S of [this.home, this.away]) {
      S.base ||= { ...S.line };
      if (S.key !== this.user || S.robot) for (let i = 0; i < 2; i++) { const o = this.duoIdea(S); if (o && o.gain >= 9) S.duo[o.s] = o.p.id; }
    }
    const first = this.r.chance(.5) ? 'home' : 'away';
    yield this.ev('start', first);
    for (this.half = 1; this.half <= 2; this.half++) {
      let a = this.half === 1 ? first : other(first), konter = 0;
      const end = this.half * 1800;
      while (this.t < end) { konter = yield* this.attack(a, other(a), end, konter); a = other(a); }
      if (this.half === 1) {
        this.t = 1800;
        yield this.ev('half', 'home');
        // Erholt wird vor der Ansprache: Wer danach wechselt, sieht schon die Frische für die zweite Halbzeit
        for (const S of [this.home, this.away]) { S.toHalf = 0; S.run = 0; S.players.forEach(p => { p.energy = Math.min(100, p.energy + 14); }); }
        yield* this.talk();
        this.mom *= .4;
      }
    }
    this.half = 2; this.t = 3600;
    yield this.ev('end', 'home');
  }
  *talk() {
    if (!this.user) return; // Computer gegen Computer
    const S = this[this.user], d = S.score - this[other(this.user)].score;
    const a = yield* this.ask(this.user, { id: 'half', ai: 'plan', title: `Halbzeit in der Kabine: ${d > 0 ? `${d} ${d === 1 ? 'Tor' : 'Tore'} vorn` : d < 0 ? `${-d} ${d === -1 ? 'Tor' : 'Tore'} zurück` : 'alles offen'}. Was sagst du?`,
      options: [{ id: 'lob', label: 'Loben', hint: '„Das ist stark, Männer. Genau so weiter!“' }, { id: 'plan', label: 'Sachlich erklären', hint: '„Drei Fehler, drei Lösungen. Hört zu.“' }, { id: 'laut', label: 'Laut werden', hint: '„Wollt ihr heute noch mitspielen?“' }] }, true);
    const g = a === 'lob' ? (d > 0 ? .03 : -.005) : a === 'laut' ? (d < -1 ? (this.r.chance(.7) ? .045 : -.02) : -.02) : .004;
    S.buffs.push({ goal: g, to: a === 'plan' ? -.025 : 0, until: 1800 + 900 });
    if (this.user) yield this.ev('talk', this.user, { talk: a, worked: g > 0, d });
  }
  spend(dur, att = this.cur?.side) {
    this.t += dur;
    for (const S of [this.home, this.away]) {
      const on = new Map((S.key === att ? this.field(S) : this.defenders(S)).map(([s, p]) => [p, LOAD[s]])), k = this.keeper(S), m = TUNE.def[S.tac.def].drain * .5 + TUNE.tempo[S.tac.tempo].drain * .5;
      for (const p of S.players) {
        if (on.has(p)) { p.sec += dur; p.energy = Math.max(15, p.energy - dur / 60 * TUNE.drain * this.floor * m * on.get(p) * p.wear * (2 - p.stamina * 1.4 / 100)); }
        else if (p === k) { p.sec += dur; p.energy = Math.max(40, p.energy - dur / 60 * .25); }
        else p.energy = Math.min(100, p.energy + dur / 60 * 1.1);
      }
      for (const { until, back } of S.pens) if (back && until <= this.t && S.line[back.slot] === back.by && !Object.values(S.line).includes(back.id)) S.line[back.slot] = back.id; // die Strafe ist abgesessen
      S.pens = S.pens.filter(x => x.until > this.t);
      S.buffs = S.buffs.filter(b => b.until > this.t);
    }
    this.mom *= Math.pow(.985, dur / 10);
  }
  coach(S) {
    // Gesperrte Spieler ersetzen; der Platz bleibt bis zum Ablauf der Strafe trotzdem leer.
    for (const s of SLOTS) {
      const cur = S.by[S.line[s]];
      if (cur.red) { const b = this.best(S, s); if (b) S.line[s] = b.id; }
      else if (S.tac.auto && s !== 'TW' && S.base && !(S.lock[s] > this.t) && !this.closed(S).includes(s)) {
        const id = this.rotate(S, s, cur); if (id) S.line[s] = id;
      }
    }
    if (S.key === this.user && !S.robot) { S.tac.seven = S.tac.sevenMode === 'immer' || (S.tac.sevenMode === 'unterzahl' && S.pens.length > 0); return; }
    const O = this[other(S.key)], d = S.score - O.score, left = 3600 - this.t;
    if (O.run >= 4 && this.canTimeout(S.key) && this.r.chance(.5)) S.wantTO = true;
    if (left < 40 && Math.abs(d) <= 1 && this.canTimeout(S.key)) S.wantTO = true;
    S.tac.seven = (left < 420 && d <= -3) || (S.pens.length > 0 && S.pens[0].until > this.t + 20 && d < 2);
    if (left < 900) S.tac.tempo = d <= -3 ? 'hoch' : d >= 4 ? 'ruhig' : S.tac.base || 'normal';
    if (d <= -4 && this.t > 1500) S.tac.def = '5-1'; if (d <= -4 && left < 480) S.tac.def = '3-2-1';
    const k = this.keeper(S); if (k.faced >= 14 && k.saves / k.faced < .2 && !S.changedGk) { const b = this.best(S, 'TW'); if (b) { S.line.TW = b.id; S.changedGk = true; } }
  }
  // Rotation: Stammspieler früh, aber höchstens zwei gleichzeitig schonen; ausgeruht kommen sie zurück
  rotate(S, s, cur) {
    const base = S.by[S.base[s]], b = this.best(S, s); if (!b) return null;
    if (cur !== base && base && this.free(S, base) && !Object.values(S.line).includes(base.id) && (base.energy >= 86 || this.val(base, s) > this.val(cur, s) + 5) && this.val(base, s) >= this.val(cur, s) - 1) return base.id;
    const gap = this.val(b, s) - this.val(cur, s); if (gap > 2.5) return b.id;
    const resting = FIELD.filter(x => S.line[x] !== S.base[x]).length, crunch = this.t > 3000 && Math.abs(this.home.score - this.away.score) <= 4;
    return cur === base && !crunch && resting < 2 && cur.energy < 70 && b.energy > 85 && gap > -5 ? b.id : null;
  }
  val(p, s) { return s === 'TW' ? this.rate(p, 'gk') : (this.rate(p, 'att', s) * .68 + this.rate(p, 'def', s) * .32) - (p.two >= 2 ? 3 : 0); }
  best(S, s) {
    const l = this.bench(S).filter(p => this.free(S, p) && (s === 'TW') === (p.pos === 'TW')).sort((a, b) => this.val(b, s) - this.val(a, s)), duo = Object.values(S.duo);
    return l.find(p => !duo.includes(p.id)) || l[0];
  }

  *timeout(S) {
    S.wantTO = false; S.timeouts--; S.toHalf++; if (this.t >= LATE) S.late++;
    const a = yield* this.ask(S.key, { id: 'timeout', ai: this.r.pick(['ruhe', 'zug']), title: 'Auszeit! Du hast eine Minute.', options: [
      { id: 'ruhe', label: 'Ruhe reinbringen', hint: '„Den Ball laufen lassen, keine Hektik.“' }, { id: 'zug', label: 'Spielzug ansagen', hint: '„Jetzt genau dieser eine Zug.“' }, { id: 'feuer', label: 'Anfeuern', hint: '„Kämpfen! Jeder Ball gehört uns!“' }] }, true);
    S.buffs.push(a === 'ruhe' ? { to: -.05, until: this.t + 300 } : a === 'zug' ? { goal: .14, until: this.t + 30 } : { goal: .035, two: .6, until: this.t + 300 });
    const O = this[other(S.key)];
    const run = O.run; O.run = 0; this.mom *= .2;
    for (const X of [S, O]) X.players.forEach(p => { p.energy = Math.min(100, p.energy + 3); });
    yield this.ev('timeout', S.key, { call: a, run });
  }

  *attack(a, d, end, konterP) {
    this.coach(this[a]); this.coach(this[d]);
    const A = this[a].tac, D = this[d].tac;
    const c = this.cur = { side: a, t: this.t, focus: A.focus, tempo: A.tempo, seven: A.seven, short: this[a].pens.length > 0, def: D.def, hard: D.hard, goal: 0, exp: 0, lost: 0, empty: 0, two: 0, done: false };
    this.log.push(c);
    // Ansage im Angriff: überrascht drei Angriffe lang, danach stellt sich die Abwehr darauf ein
    const S = this[a]; S.said = A.focus === 'alle' ? Math.max(0, (S.said || 0) - .5) : (S.said || 0) + 1;
    const k = yield* this.possession(a, d, end, konterP);
    if (A.call && !--A.call) A.focus = 'alle'; // Ansage gilt nur für die nächsten Angriffe
    c.done = true; return k;
  }
  // zu erwartende Tore des Angriffs; ein Abpraller zählt als zweite Chance desselben Angriffs
  chance(A, q) { if (this.cur?.side === A.key) this.cur.exp = 1 - (1 - this.cur.exp) * (1 - q); }
  *possession(a, d, end, konterP) {
    const A = this[a], D = this[d], r = this.r;
    this.coach(A); this.coach(D);
    const rem = end - this.t;
    if (rem < 6) { this.t = end; return 0; }
    // Vorschlag des Co-Trainers bei einem Lauf des Gegners
    if (a === this.user && D.run >= 4 && this.canTimeout(a) && !(A.asked > this.t - 420)) {
      A.asked = this.t;
      const x = yield* this.ask(a, { id: 'run', ai: 'ja', title: `${D.team.short} trifft und trifft: ${D.run} Tore in Folge. Dein Co-Trainer hält die grüne Karte bereit.`, options: [
        { id: 'ja', label: 'Auszeit nehmen', hint: `Du kannst noch ${this.toLeft(A)} nehmen.` }, { id: 'nein', label: 'Durchspielen lassen', hint: 'Die Auszeit bleibt dir für später.' }] });
      if (x === 'ja') A.wantTO = true;
    }
    if (A.wantTO) { if (this.toLeft(A)) yield* this.timeout(A); else A.wantTO = false; }
    A.st.poss++;
    const tempo = TUNE.tempo[A.tac.tempo], form = TUNE.def[D.tac.def], hard = TUNE.hard[D.tac.hard];
    const isKonter = r.chance(konterP * tempo.konter * (1 - .1 * this.pairs(A).length) * (1 + .08 * this.pairs(D).length));
    let dur = isKonter ? r.range(6, 13) : clamp(tempo.dur + r.norm() * 10, 14, 75);
    // Kurz vor der Sirene wird der Ball ausgespielt
    const last = rem <= dur + 12; if (last) dur = Math.max(4, rem - r.range(0, 3));
    let how = null, forced = false;
    const diff = A.score - D.score, close = this.t > 3000 && Math.abs(diff) <= 3, calm = close ? lead(this.band(A) || { age: 25, nerve: 65 }, this.year) - .6 : 0; // in engen Schlussphasen hilft ein guter Kapitän
    if (close) { A.close ||= { n: 0, goals: 0 }; A.close.n++; this.cur.close = 1; }
    if (this.half === 2 && rem < 60 && diff <= 1 && diff >= -1 && a === this.user) {
      const f = this.field(A), top = (...s) => f.filter(e => s.includes(e[0])).sort((x, y) => this.rate(y[1], 'att', y[0]) - this.rate(x[1], 'att', x[0]))[0]?.[1].last;
      const o = [['rueck', 'Wurf aus dem Rückraum', top('RL', 'RM', 'RR')], ['kreis', 'Anspiel an den Kreis', top('KR')], ['aussen', 'Über Außen', top('LA', 'RA')]].filter(x => x[2]).map(x => ({ id: x[0], label: x[1], hint: `${x[2]} soll es machen. Gegner deckt ${D.tac.def}.` }));
      how = yield* this.ask(a, { id: 'last', ai: 'rueck', title: `Noch ${Math.round(rem)} Sekunden, ${diff ? (diff > 0 ? 'ein Tor vorn' : 'ein Tor zurück') : 'unentschieden'}, dein Ball. Wer nimmt den Wurf?`, options: o }, true);
      forced = true;
    }
    this.spend(dur);
    const man = () => clamp(this.field(A).length + (A.tac.seven ? 1 : 0) - this.field(D).length, -2, 2);
    const mom = a === 'home' ? this.mom : -this.mom;
    const press = this.swing(a);

    // ----- Fouls -----
    if (!isKonter && this.t < 1200 && D.yellows < 3 && r.chance(TUNE.yellow)) {
      const p = r.pick(this.defenders(D))[1]; if (!p.yellow) { p.yellow++; D.yellows++; yield this.ev('yellow', d, { p }); }
    } else {
      const f = this.defenders(D);
      if (D.pens.length < 2 && r.chance(TUNE.two * hard.two * (1 + this.buff(D, 'two')) * (isKonter ? .5 : 1))) yield* this.punish(D, r.weighted(f.map(e => [e, 1 + Math.max(0, 80 - this.rate(e[1], 'def')) * .05])), r.chance(TUNE.red / TUNE.two));
    }
    // ----- Siebenmeter -----
    if (how === null && r.chance(TUNE.seven * hard.seven * (A.tac.focus === 'kreis' ? 1.35 : 1))) return yield* this.seven(A, D, last);

    // ----- Ballverlust -----
    const dl = this.defenders(D), al = this.field(A), dAvg = this.avg(dl, 'def'), aAvg = this.avg(al, 'att');
    const toP = isKonter ? .07 : TUNE.turnover + form.to + tempo.to + (dAvg - aAvg) * .0025 - man() * .025 + (A.tac.seven ? .02 : 0) + this.buff(A, 'to') - mom * .015 - calm * .04;
    if (r.chance(clamp(toP * (forced || last ? .5 : 1), .02, .4))) {
      A.st.turnovers++; this.cur.lost = 1; const p = r.pick(al)[1], thief = r.pick(dl)[1]; p.lost++; const steal = r.chance(.6); if (steal) thief.won++;
      yield this.ev('turnover', a, { p, thief: steal ? thief : null, last });
      if (A.tac.seven && end - this.t > 5 && r.chance(.32)) { yield* this.empty(D, A, thief); return 0; }
      return steal ? .5 : .15;
    }

    // ----- Abschluss -----
    const w = { ...TUNE.place }; if (A.tac.focus !== 'alle') w[A.tac.focus] *= 1.9;
    const avail = { rueck: ['RL', 'RM', 'RR'], kreis: ['KR'], aussen: ['LA', 'RA'] };
    const has = k => al.some(e => avail[k].includes(e[0]));
    for (const k in w) { w[k] *= has(k) ? 1 + form[k] * 3 : 0; }
    if (how === null || !has(how)) how = isKonter ? 'konter' : r.weighted(Object.entries(w));
    const cand = how === 'konter' ? al.map(e => [e, e[0][1] === 'A' ? 3 : 1]) : al.filter(e => avail[how].includes(e[0])).map(e => [e, Math.pow(1.05, this.rate(e[1], 'att', e[0]))]);
    const [slot, p] = r.weighted(cand), k = this.keeper(D);
    const mates = al.filter(e => e[1] !== p), assist = mates.length && r.chance(how === 'rueck' ? .45 : .8) ? r.weighted(mates.map(e => [e, e[0] === 'RM' ? 3 : 1]))[1] : null;
    let q = TUNE.goal[how] + (this.rate(p, 'att', slot) - 70) * TUNE.attW - (this.rate(k, 'gk') - 70) * TUNE.gkW + mom * .035 + (a === 'home' ? TUNE.home : -TUNE.home) * this.crowd + this.buff(A, 'goal') + tempo.goal + calm * .06;
    if (how !== 'konter') q += form[how] - form.deny[how] * TUNE.deny * clamp(this.rate(p, 'att', slot) - aAvg, -8, 8) - (dAvg - 70) * TUNE.defW + man() * TUNE.man + hard.goal + (A.tac.focus === how ? (A.said <= 3 ? .035 : Math.max(-.09, (3 - A.said) * .025)) : 0);
    if (press > .12) q += (p.nerve - k.nerve) * .0025;
    if (last && rem < 15) q -= .12;
    const blockP = how === 'rueck' ? .2 : 0;
    A.st.shots++; p.shots++;
    const info = { p, k, how, slot, assist, last, forced, man: man(), seven: A.tac.seven };
    this.chance(A, clamp(q, .08, .95));
    if (r.chance(clamp(q, .08, .95))) { k.faced++; k.streak = 0; yield* this.goal(A, D, info); return 0; }
    const res = r.weighted([['save', .62], ['miss', .3], ['block', blockP]]);
    if (res === 'save') { k.faced++; k.saves++; k.streak++; D.st.saves++; this.shift(d, .16); }
    if (res === 'miss') info.post = r.chance(TUNE.post); yield this.ev(res, a, info);
    if (end - this.t > 8 && r.chance(TUNE.rebound) && !last) { A.st.poss--; A.st.second++; return yield* this.possession(a, d, end, 0); }
    if (A.tac.seven && res !== 'miss' && end - this.t > 5 && r.chance(.3)) { yield* this.empty(D, A, k); return 0; }
    return res === 'save' ? .2 : .12;
  }
  shift(key, v) { this.mom = clamp(this.mom + (key === 'home' ? v : -v), -1, 1); }
  *goal(A, D, info) {
    const before = [this.home.score, this.away.score], sw = this.swing(A.key);
    A.score++; if (this.cur.side === A.key) { this.cur.goal = 1; if (this.cur.close) A.close.goals++; this.cur.how = info.how; } else this.cur.empty = 1;
    A.run++; D.run = 0; info.p.goals++; if (info.assist) info.assist.ast++; if (info.how === 'sieben') info.p.goals7++; if (info.how === 'konter') A.st.konter++; if (info.man > 0 && !info.seven && info.how !== 'konter') A.st.power++;
    this.shift(A.key, .14);
    yield this.ev('goal', A.key, { before, run: A.run, ...info, swing: sw });
  }
  *empty(S, O, by) {
    this.spend(4);
    const p = by.pos === 'TW' ? by : this.r.pick(this.field(S))[1]; p.shots++; S.st.shots++;
    if (this.r.chance(TUNE.goal.leer)) yield* this.goal(S, O, { p, k: this.keeper(O), how: 'leer', man: 0 });
    else yield this.ev('miss', S.key, { p, k: this.keeper(O), how: 'leer', post: this.r.chance(TUNE.post) });
  }
  *punish(S, [slot, p0], direct) {
    // Trifft es den eingewechselten Abwehrspezialisten, fehlt trotzdem der Platz, den er eingenommen hat.
    const p = p0, robot = S.key !== this.user || S.robot || S.tac.auto; p.two++; S.st.two++; this.cur.two++; p.outUntil = this.t + 120;
    S.pens.push({ slot, pid: p.id, until: this.t + 120 });
    if (direct || p.two >= 3) {
      p.red = true; for (const s of FIELD) if (S.duo[s] === p.id) delete S.duo[s]; this.shift(S.key, -.25); this.coach(S);
      if (direct && this.r.chance(TUNE.blue)) p.blue = true; if (robot) this.setHole(S.key, this.holeIdea(S));
      yield this.ev('red', S.key, { p, direct, blue: !!p.blue }); return;
    }
    this.shift(S.key, -.08);
    yield this.ev('two', S.key, { p, nth: p.two });
    if (p.two === 2 && S.line[slot] === p.id) {
      const b = this.best(S, slot);
      if (b) { const x = yield* this.ask(S.key, { id: 'foul', ai: 'raus', title: `${p.last} sitzt seine zweite Zeitstrafe ab. Bei der dritten sieht er Rot.`, options: [
        { id: 'raus', label: `${b.last} bringen`, hint: `Angriff ${Math.round(this.rate(b, 'att', slot))}, Abwehr ${Math.round(this.rate(b, 'def', slot))}. Sicher ist sicher.` }, { id: 'bleibt', label: `${p.last} vertrauen`, hint: `Angriff ${Math.round(this.rate(p, 'att', slot))}, Abwehr ${Math.round(this.rate(p, 'def', slot))}. Mit Risiko.` }] });
        if (x === 'raus') S.line[slot] = b.id; S.lock[slot] = this.t + 900; }
    }
    const pen = S.pens.find(x => x.pid === p.id); if (robot && pen) this.setHole(S.key, this.holeIdea(S, pen), pen);
  }
  keep7(k) { return (k.seven ?? k.gk) + k.form - this.tired(k); } // Torwart beim Siebenmeter
  sevenSkill(p) { return this.rate(p, 'att') * .55 + p.nerve * .45; }
  *seven(A, D, last) {
    const c = this.field(A).map(e => e[1]).concat(this.bench(A).filter(p => p.pos !== 'TW' && this.free(A, p))).sort((x, y) => this.sevenSkill(y) - this.sevenSkill(x));
    const big = this.t > 600 && (this.swing(A.key) > .055 || last || this.r.chance(.15));
    let p = c[0], k = this.keeper(D), forced = false;
    if (big && A.key === this.user) {
      const n = this.decisions;
      const id = yield* this.ask(A.key, { id: 'seven', ai: p.id, title: `Siebenmeter für dich beim Stand von ${this.home.score}:${this.away.score}. Wer geht an die Linie?`, options: c.slice(0, 3).map(x => ({ id: x.id, label: x.last, hint: `Wurf ${Math.round(this.rate(x, 'att'))}, Nerven ${x.nerve}, heute ${x.goals} von ${x.shots}` })) });
      p = A.by[id]; forced = this.decisions > n;
    } else if (big && D.key === this.user && this.best(D, 'TW')) {
      const b = this.best(D, 'TW'), n = this.decisions, o = x => `Siebenmeter-Stärke ${Math.round(this.keep7(x))}. Heute ${x.faced7 ? `${x.saves7} von ${x.faced7} Siebenmetern gehalten` : 'noch kein Siebenmeter'}, insgesamt ${x.saves} von ${x.faced} Würfen`;
      const id = yield* this.ask(D.key, { id: 'gk7', ai: 'nein', title: `Siebenmeter gegen dich, ${p.last} legt sich den Ball zurecht. Torwart wechseln?`, options: [{ id: 'nein', label: `${k.last} bleibt`, hint: o(k) }, { id: 'ja', label: `${b.last} kommt`, hint: `${o(b)}. Der kalte Wechsel kann den Schützen verunsichern.` }] });
      forced = this.decisions > n; if (id === 'ja') { k = b; k.joker = this.r.chance(.5) ? .1 : 0; }
    }
    A.st.seven++; A.st.shots++; p.shots++;
    const q = clamp(TUNE.goal.sieben + (this.sevenSkill(p) - 74) * .006 - (this.keep7(k) - 70) * .005 - (k.joker || 0), .35, .94); k.joker = 0; this.chance(A, q);
    const info = { p, k, how: 'sieben', last, forced, man: 0 };
    if (this.r.chance(q)) { A.st.sevenGoals++; k.faced++; k.faced7++; k.streak = 0; yield* this.goal(A, D, info); return 0; }
    if (this.r.chance(.75)) { k.faced++; k.faced7++; k.saves7++; k.saves++; k.streak++; D.st.saves++; this.shift(D.key, .22); yield this.ev('save', A.key, info); } else yield this.ev('miss', A.key, { ...info, post: this.r.chance(TUNE.post) });
    return .08;
  }
}

// Schulnote 1 bis 6
export const rawGrade = p => {
  const g = p.pos === 'TW' ? 5.4 - (p.faced ? p.saves / p.faced : .2) * 8.5 : 3.7 - p.goals * .3 - p.ast * .1 + (p.shots - p.goals) * .2 - p.won * .25 + p.lost * .22 + (p.red ? 1 : p.two * .15);
  return g;
};
// Wer kaum gespielt hat, bekommt keine Note: Torhüter ab 8 Würfen, Feldspieler ab 10 Minuten, drei Toren oder Roter Karte
const rated = p => (p.pos === 'TW' ? p.faced >= 8 || p.red : p.sec >= 600 || p.goals >= 3 || p.red);
// Notenschnitt der Saison, 0 ohne Note. Ältere Spielstände zählen ihre Einsätze
export const schnitt = s => { const n = s.graded ?? s.games; return n ? s.grades / n : 0; };
export function grade(p) { return !rated(p) ? null : Math.max(1, Math.min(6, Math.round(rawGrade(p) * 2) / 2)); }
