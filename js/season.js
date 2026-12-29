// Saisonlogik ohne Oberfläche: Spielplan, Tabelle, Training, Form, Verletzungen, Finanzen, Zeitung.
// Der Spielstand S ist reines JSON und lässt sich so speichern, wie er ist.
import { Match, SLOTS, TIRED, grade, rawGrade } from './engine.js';
import { makeRng } from './rng.js';

export const RULES = {
  startCash: 150000, wageUnit: 1500, running: 11500, price: 16,
  recover: { locker: 40, normal: 31, hart: 22 }, gain: { locker: .65, normal: 1, hart: 1.35 }, risk: { locker: .5, normal: 1, hart: 1.7 },
  upgrades: { geraete: { name: 'Trainingsgeräte', text: 'Spieler entwickeln sich je Stufe 20 % schneller.', cost: [50000, 90000, 150000] }, physio: { name: 'Physiotherapie', text: 'Je Stufe mehr Erholung, weniger und kürzere Verletzungen.', cost: [40000, 80000, 130000] } },
};
export const FOCUS = { angriff: 'Angriff', abwehr: 'Abwehr', tor: 'Torhüter', kondition: 'Kondition', talente: 'Talente', erholung: 'Erholung' };
export const INTENS = { locker: 'Locker', normal: 'Normal', hart: 'Hart' };
export const MODES = { gewinnen: 'Jetzt gewinnen', balance: 'Ausgewogen', talente: 'Talente entwickeln' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rngAt = (S, salt) => makeRng((S.seed + S.year * 7919 + S.day * 104729 + salt * 31) >>> 0);
export const team = (S, id) => S.teams.find(t => t.id === id);
export const mine = S => team(S, S.me);
export const main = p => (p.pos === 'TW' ? p.gk : p.att * .6 + p.def * .4);
export const days = S => S.fixtures.length;
export const ready = t => t.players.filter(p => !p.inj && !p.ban);
export function strength(t) {
  const a = ready(t), f = a.filter(p => p.pos !== 'TW').map(p => (p.att + p.def) / 2).sort((x, y) => y - x).slice(0, 9), g = Math.max(40, ...a.filter(p => p.pos === 'TW').map(p => p.gk));
  return Math.round((f.reduce((x, y) => x + y, 0) + 2 * g) / (f.length + 2));
}

// ---------- Beginn ----------
function schedule(ids, r) {
  const t = [...ids]; for (let i = t.length - 1; i > 0; i--) { const j = r.int(0, i); [t[i], t[j]] = [t[j], t[i]]; }
  const n = t.length, first = [];
  for (let d = 0; d < n - 1; d++) {
    const g = []; for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; g.push((i ? i % 2 : d % 2) ? [a, b] : [b, a]); }
    first.push(g); t.splice(1, 0, t.pop());
  }
  return [...first, ...first.map(g => g.map(([h, a]) => [a, h]))];
}
const freshStats = () => ({ games: 0, goals: 0, shots: 0, saves: 0, faced: 0, min: 0, two: 0, grades: 0, ast: 0, won: 0, g7: 0, k7: 0, best: 0 });
function setup(S) {
  const r = rngAt(S, 1), ids = S.teams.map(t => t.id);
  S.day = 0; S.trained = false; S.fixtures = schedule(ids, r); S.results = []; S.news = []; S.ledger = []; S.sponsor = null; S.over = false; S.statsFrom = 0; S.extra ||= [];
  for (const t of S.teams) for (const p of t.players) Object.assign(p, { fresh: 100, mood: 0, inj: 0, injName: '', ban: 0, start: main(p), s: freshStats() });
  const rank = [...S.teams].sort((a, b) => strength(b) - strength(a)).findIndex(t => t.id === S.me) + 1, st = strength(mine(S));
  S.goal = rank === 1 ? 1 : Math.min(ids.length - 1, rank);
  const k = clamp(.75 + (st - 65) * .035, .7, 1.25), e = v => Math.round(v * k / 500) * 500;
  S.offers = [
    { id: 'fix', name: 'Obstsäfte Kellerhals', text: 'Sicheres Geld, jede Woche.', week: e(19000), win: 0, bonus: 0 },
    { id: 'win', name: 'Zweirad Wipperling', text: 'Weniger fest, dafür Prämie je Sieg.', week: e(12000), win: e(14000), bonus: 0 },
    { id: 'top', name: 'Möbel Tannhuber', text: `Große Prämie bei Platz ${S.goal} oder besser.`, week: e(12500), win: 0, bonus: e(190000) },
  ];
}
export function newSeason(base, me, seed) {
  const S = { v: 1, rev: 1, seed, me, year: 1, teams: JSON.parse(JSON.stringify(base)), money: RULES.startCash, price: RULES.price, fans: 50, up: { geraete: 0, physio: 0 }, plan: { auto: true, mode: 'balance', focus: 'angriff', intens: 'normal' }, history: [] };
  const r = makeRng(seed + 17);
  // Entwicklungsgrenze je Spieler; sie bleibt im Spiel verborgen
  for (const t of S.teams) for (const p of t.players) p.pot = main(p) + (p.age <= 20 ? r.range(7, 20) : p.age <= 24 ? r.range(2, 10) : p.age <= 28 ? r.range(0, 4) : 0);
  setup(S); return S;
}

// ---------- Tabelle ----------
export function table(S, upTo = S.results.length) {
  const T = Object.fromEntries(S.teams.map(t => [t.id, { id: t.id, g: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, last: [] }]));
  for (const day of S.results.slice(0, upTo)) for (const { h, a, hs, as } of day) for (const [me, x, y] of [[h, hs, as], [a, as, hs]]) {
    const t = T[me]; t.g++; t.gf += x; t.ga += y; const k = x > y ? 'w' : x < y ? 'l' : 'd'; t[k]++; t.pts += k === 'w' ? 2 : k === 'd' ? 1 : 0; t.last.push(k);
  }
  return Object.values(T).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || (a.id < b.id ? -1 : 1));
}
export const place = (S, id = S.me, upTo) => table(S, upTo).findIndex(t => t.id === id) + 1;
export function next(S) { const f = S.fixtures[S.day]?.find(x => x.includes(S.me)); return f && { home: f[0], away: f[1], venue: f[0] === S.me ? 'home' : 'away', op: f[0] === S.me ? f[1] : f[0] }; }
export const scorers = S => S.teams.flatMap(t => t.players.map(p => ({ p, t }))).filter(x => x.p.s.goals).sort((a, b) => b.p.s.goals - a.p.s.goals);

// ---------- Trainingswoche ----------
export function autoPlan(S, t = mine(S), mode = S.plan.mode) {
  const top = ready(t).sort((a, b) => main(b) - main(a)).slice(0, 10), rest = top.reduce((n, p) => n + Math.min(100, p.fresh + RULES.recover.normal), 0) / top.length;
  const limit = { gewinnen: 93, balance: 88, talente: 82 }[mode], tired = rest < limit;
  if (mode === 'talente') return { focus: 'talente', intens: tired ? 'normal' : 'hart' };
  if (tired) return { focus: 'erholung', intens: 'locker' };
  return { focus: ['angriff', 'abwehr', 'angriff', 'tor'][S.day % 4], intens: mode === 'gewinnen' ? 'locker' : 'normal' };
}
export const currentPlan = S => (S.plan.auto ? autoPlan(S) : { focus: S.plan.focus, intens: S.plan.intens });
export function recovered(S, p, plan, own = true) {
  const back = RULES.recover[plan.intens] + (plan.focus === 'erholung' ? 14 : 0) + (plan.focus === 'kondition' ? -3 : 0) + (own ? S.up.physio * 3 : 0) - (own && S.extra?.includes(p.id) ? 4 : 0) - Math.max(0, p.age - 28) * .7 + (p.stamina - 70) * .2;
  return clamp(p.fresh + back + Math.max(0, 62 - p.fresh) * .45, 20, 100); // wer ganz leer ist, erholt sich am stärksten
}
function develop(S, t, plan, r) {
  const own = t.id === S.me, kit = own ? 1 + S.up.geraete * .2 : 1, out = [];
  for (const p of t.players) {
    const was = main(p), played = clamp((p.lastMin || 0) / 45, 0, 1), room = clamp((p.pot - was) / 7, 0, 1);
    const speed = p.age <= 20 ? .24 : p.age <= 24 ? .13 : p.age <= 28 ? .06 : 0;
    const fit = plan.focus === 'talente' ? (p.age <= 21 ? 1.9 : .4) : plan.focus === 'erholung' ? .4 : plan.focus === 'kondition' ? .6 : 1;
    const g = p.inj ? 0 : speed * room * (.45 + .75 * played) * RULES.gain[plan.intens] * kit * fit * (own && S.extra?.includes(p.id) ? 1.6 : 1) * r.range(.5, 1.5);
    const old = p.age >= 32 ? -(p.age - 31) * .018 : 0;
    if (p.pos === 'TW') { p.gk = clamp(p.gk + g * (plan.focus === 'tor' ? 1.9 : 1) + old, 38, 97); if (p.seven) p.seven = clamp(p.seven + g + old, 38, 97); }
    else { p.att = clamp(p.att + g * (plan.focus === 'angriff' ? 1.6 : plan.focus === 'abwehr' ? .6 : 1) + old, 38, 97); p.def = clamp(p.def + g * (plan.focus === 'abwehr' ? 1.9 : plan.focus === 'angriff' ? .6 : 1) + old, 38, 97); }
    if (!p.inj && plan.focus === 'kondition') p.stamina = clamp(p.stamina + .35 * RULES.gain[plan.intens] * (p.stamina < 85 ? 1 : .3), 30, 95);
    p.fresh = recovered(S, p, plan, own);
    out.push([p, main(p) - was]);
  }
  return out;
}
const HURT = [['Muskelverhärtung', 1], ['Prellung', 1], ['Zerrung', 2], ['Bänderdehnung', 2], ['Kapselverletzung', 3], ['Muskelfaserriss', 4], ['Bänderriss', 7]];
function injure(S, t, p, r) {
  if (p.inj || (p.pos === 'TW' && t.players.filter(x => x.pos === 'TW' && !x.inj && !x.ban).length < 2) || ready(t).length < 11) return null;
  const [name, w] = r.weighted(HURT.map((h, i) => [h, 8 - i])); p.injName = name; p.inj = Math.max(1, w - (t.id === S.me ? Math.floor(S.up.physio / 2) : 0)); return p;
}
export function train(S) { // vor jedem Spieltag genau einmal
  if (S.trained) return S.trainNote; const r = rngAt(S, 2), lines = [];
  for (const t of S.teams) {
    const own = t.id === S.me, plan = own ? currentPlan(S) : autoPlan(S, t, 'balance'), d = develop(S, t, plan, r);
    const hurt = r.chance((own ? RULES.risk[plan.intens] * (1 - S.up.physio * .15) : 1) * (plan.focus === 'erholung' ? .2 : 1) * .06) ? injure(S, t, r.pick(ready(t)), r) : null;
    if (own) {
      lines.push(`Training: ${FOCUS[plan.focus]}, ${INTENS[plan.intens].toLowerCase()}.`);
      const b = d.sort((x, y) => y[1] - x[1])[0]; if (b[1] > .12) lines.push(`${b[0].last} hat in dieser Woche den größten Schritt gemacht.`);
      if (hurt) lines.push(`${hurt.last} hat sich im Training verletzt: ${hurt.injName}, ${weeks(hurt.inj)} Pause.`);
    }
  }
  S.trained = true; S.trainNote = lines.join(' '); S.rev++; return S.trainNote;
}
export const weeks = n => (n === 1 ? 'eine Woche' : `${n} Wochen`);

// ---------- Zuschauer und Geld ----------
export function crowdFor(S, price = S.price, opId = next(S)?.op) {
  const t = mine(S), n = S.teams.length, tab = table(S), rank = tab.findIndex(x => x.id === S.me), op = opId ? strength(team(S, opId)) : 70;
  const form = tab[rank].last.slice(-4).reduce((x, k) => x + (k === 'w' ? 1 : k === 'l' ? -1 : 0), 0) / 4;
  const want = t.cap * (.42 + S.fans * .005 + (S.results.length ? (1 - rank / (n - 1) * 2) * .1 : 0) + form * .06 + (op - 70) * .012) * Math.pow(RULES.price / price, 1.15);
  return Math.round(clamp(want, t.cap * .1, t.cap));
}
export const wages = t => Math.round(t.players.reduce((n, p) => n + Math.pow(main(p) / 70, 5) * RULES.wageUnit, 0) / 100) * 100;
export function invest(S, k) { const c = RULES.upgrades[k].cost[S.up[k]]; if (!c || S.money < c) return false; S.money -= c; S.up[k]++; S.ledger.push({ day: S.day, label: `${RULES.upgrades[k].name}, Stufe ${S.up[k]}`, sum: -c }); S.rev++; return true; }

// ---------- Spieltag ----------
export function autoMatch(S, h, a) { const m = new Match({ home: team(S, h), away: team(S, a), user: null, seed: rngAt(S, h.length * 7 + S.teams.findIndex(t => t.id === h) * 13).int(1, 1e9) }), g = m.play(); let x = g.next(); while (!x.done) x = g.next(); return m; }
export function userMatch(S) { const n = next(S); return new Match({ home: team(S, n.home), away: team(S, n.away), user: n.venue, seed: rngAt(S, 99).int(1, 1e9), crowd: n.venue === 'home' ? .45 + .7 * crowdFor(S) / mine(S).cap : 1 }); }
function book(S, m, r, hurt) {
  for (const X of [m.home, m.away]) {
    const t = team(S, X.team.id);
    for (const p of t.players) { if (p.inj) p.inj--; if (p.ban) p.ban--; p.lastMin = 0; } // Spiel ausgesetzt
    for (const q of X.players) {
      const p = t.players.find(x => x.id === q.id), g = grade(q), min = q.sec / 60; p.fresh = Math.round(q.energy); p.lastMin = min; p.lastGrade = g;
      if (min >= 1 || q.shots || q.faced) { const s = p.s; s.games++; s.goals += q.goals; s.shots += q.shots; s.saves += q.saves; s.faced += q.faced; s.min += min; s.two += q.two; for (const [k, v] of [['ast', q.ast], ['won', q.won], ['g7', q.goals7], ['k7', q.saves7]]) s[k] = (s[k] || 0) + v; s.grades += g || 3.5; }
      p.mood = clamp(p.mood * .75 + (g ? (3.4 - g) * .8 : 0) + r.norm() * .5, -5, 5);
      if (q.red && q.two < 3) { p.ban = 1; hurt.push({ t, p, ban: true }); }
      const phys = t.id === S.me ? 1 - S.up.physio * .15 : 1;
      if (r.chance(.014 * min / 60 * (p.fresh < 50 ? 1.8 : 1) * phys) && injure(S, t, p, r)) hurt.push({ t, p });
    }
  }
}
// Verbucht den Spieltag. um = gespieltes Match des Nutzers, story = Schlagzeile dazu
export function finishDay(S, um, story) {
  const r = rngAt(S, 3), n = next(S), before = table(S), hurt = [], res = [], rated = [], gate = n.venue === 'home' ? crowdFor(S) : 0;
  for (const [h, a] of S.fixtures[S.day]) { const m = [h, a].includes(S.me) ? um : autoMatch(S, h, a); res.push({ h, a, hs: m.home.score, as: m.away.score, best: best(m) }); rated.push(...rate(m)); book(S, m, r, hurt); }
  S.statsFrom ??= S.day; const seven = SLOTS.map(pos => rated.filter(x => x.pos === pos).sort((a, b) => a.v - b.v)[0]).filter(Boolean), star = [...seven].sort((a, b) => a.v - b.v)[0];
  for (const x of seven) { const p = team(S, x.team).players.find(p => p.id === x.id); p.s.best = (p.s.best || 0) + 1; }
  S.results.push(res);
  const my = res.find(x => [x.h, x.a].includes(S.me)), d = (my.h === S.me ? 1 : -1) * (my.hs - my.as), items = [];
  if (gate) { items.push(['Eintritt', gate * S.price]); S.fans = clamp(S.fans + (16 - S.price) * .12, 5, 95); }
  if (S.sponsor) { items.push(['Sponsor', S.sponsor.week]); if (d > 0 && S.sponsor.win) items.push(['Siegprämie', S.sponsor.win]); }
  items.push(['Gehälter', -wages(mine(S))], ['Laufende Kosten', -RULES.running]);
  for (const [label, sum] of items) { S.money += sum; S.ledger.push({ day: S.day, label, sum }); }
  S.fans = clamp(S.fans + (d > 0 ? 1.4 : d < 0 ? -1 : .2), 5, 95);
  S.news.push({ ...paper(S, before, res, hurt, story, gate, r), seven: seven.map(({ v, ...x }) => x), star: star.id }); S.day++; S.trained = false; S.trainNote = '';
  if (S.day >= days(S)) finishSeason(S);
  S.rev++; return S.news.at(-1);
}
const best = m => { const [p, X] = [m.home, m.away].flatMap(X => X.players.map(p => [p, X])).sort((a, b) => b[0].goals - a[0].goals)[0]; return { last: p.last, goals: p.goals, team: X.team.short }; };

// Noten für die Sieben des Spieltags; ein Sieg zählt etwas mit
const rate = m => [m.home, m.away].flatMap(X => X.players.filter(p => (p.pos === 'TW' ? p.faced >= 18 : p.sec >= 1200)).map(p => ({ pos: p.pos, id: p.id, last: p.last, team: X.team.id, note: grade(p), x: p.pos === 'TW' ? `${p.saves} von ${p.faced} gehalten` : [`${p.goals} ${p.goals === 1 ? 'Tor' : 'Tore'}`, p.ast ? `${p.ast} ${p.ast === 1 ? 'Vorlage' : 'Vorlagen'}` : ''].filter(Boolean).join(', '), v: rawGrade(p) - (X.score > (X === m.home ? m.away : m.home).score ? .3 : 0) })));

// ---------- Ranglisten ----------
const one = x => x.toFixed(1).replace('.', ',');
export const RANKS = {
  tore: ['Tore', p => p.s.goals], ast: ['Vorlagen', p => p.s.ast || 0], punkte: ['Tore und Vorlagen', p => p.s.goals + (p.s.ast || 0)], g7: ['Siebenmetertore', p => p.s.g7 || 0], won: ['Ballgewinne', p => p.s.won || 0],
  par: ['Paraden', p => p.s.saves], quote: ['Paradenquote', (p, S) => (p.s.faced >= S.results.length * 12 ? p.s.saves / p.s.faced * 100 : 0), v => `${one(v)} %`], k7: ['Gehaltene Siebenmeter', p => p.s.k7 || 0],
  note: ['Beste Note', (p, S) => (p.s.games >= S.results.length * .6 && p.s.games ? 7 - p.s.grades / p.s.games : 0), v => one(7 - v)], best: ['Sieben des Spieltags', p => p.s.best || 0], two: ['Zeitstrafen', p => p.s.two],
};
export const SINCE = ['ast', 'punkte', 'g7', 'won', 'k7', 'best']; // erst später eingeführt, alte Spielstände zählen ab dann
export function ranking(S, k) { const [, f, show = v => v] = RANKS[k]; return S.teams.flatMap(t => t.players.map(p => ({ p, t, v: f(p, S) }))).filter(x => x.v > 0).sort((a, b) => b.v - a.v).map(x => ({ ...x, text: show(x.v) })); }

// ---------- Kader einschätzen ----------
export const room = p => { const x = p.pot - main(p); return x >= 8 ? 'viel' : x >= 3 ? 'etwas' : 'kaum'; };
export function posRank(S, p) { const l = S.teams.flatMap(t => t.players.filter(x => x.pos === p.pos)).sort((a, b) => main(b) - main(a)); return { n: l.findIndex(x => x.id === p.id) + 1, of: l.length }; }
export function hints(S) {
  const t = mine(S), out = [], top = (x, pos) => Math.max(0, ...ready(x).filter(p => p.pos === pos).map(main)), n = S.teams.length;
  const g = SLOTS.map(pos => ({ pos, own: top(t, pos), rank: S.teams.filter(x => top(x, pos) > top(t, pos)).length + 1, avg: S.teams.reduce((a, x) => a + top(x, pos), 0) / n })).sort((a, b) => (a.own - a.avg) - (b.own - b.avg)), w = g[0], b = g.at(-1);
  out.push({ t: `Größte Baustelle: ${w.pos}`, x: `Dein Bester dort ist Nummer ${w.rank} von ${n} Vereinen. Am stärksten bist du auf ${b.pos} (Nummer ${b.rank}).` });
  const plan = currentPlan(S), tired = ready(t).filter(p => (S.trained ? p.fresh : recovered(S, p, plan)) < TIRED);
  if (tired.length) out.push({ t: 'Braucht eine Pause', x: `${tired.map(p => p.last).join(', ')}: beim Anwurf unter ${TIRED} % Frische und damit schwächer.` });
  const young = ready(t).filter(p => p.age <= 21 && room(p) === 'viel' && S.results.length >= 2 && p.s.min / S.results.length < 15);
  if (young.length) out.push({ t: 'Talent ohne Spielpraxis', x: `${young.map(p => `${p.last} (${p.age}, ${p.pos})`).join(', ')}: viel Luft nach oben, spielt aber kaum. Mit 45 Minuten je Spiel lernt er mehr als doppelt so schnell.` });
  for (const pos of SLOTS) { const [a, c] = ready(t).filter(p => p.pos === pos).sort((x, y) => main(y) - main(x)); if (a && c && c.mood - a.mood > 3 && main(a) - main(c) < 6) { out.push({ t: `${c.last} drängt in die Startsieben`, x: `Er ist auf ${pos} in besserer Form als ${a.last}.` }); break; } }
  return out;
}
export function toggleExtra(S, id) { S.extra ||= []; if (S.extra.includes(id)) S.extra = S.extra.filter(x => x !== id); else if (S.extra.length < 2) S.extra.push(id); else return false; S.rev++; return true; }

// ---------- Finanzplanung ----------
const winP = (S, h, a) => 1 / (1 + Math.exp(-((strength(team(S, h)) - strength(team(S, a))) * .2 + .12)));
// Rechnet den Rest der Saison hoch: erwartet und vorsichtig (halb so viele Siege, weniger Zuschauer, zwei Plätze schlechter)
export function forecast(S, sp = S.sponsor) {
  const pts = Object.fromEntries(table(S).map(t => [t.id, t.pts])), cost = wages(mine(S)) + RULES.running; let e = S.money, l = S.money; const exp = [e], low = [l];
  for (let d = S.day; d < days(S); d++) for (const [h, a] of S.fixtures[d]) {
    const p = winP(S, h, a); pts[h] += 2 * p; pts[a] += 2 * (1 - p); if (h !== S.me && a !== S.me) continue;
    const w = h === S.me ? p : 1 - p, gate = h === S.me ? crowdFor(S, S.price, a) * S.price : 0;
    e += gate + (sp?.week || 0) + (sp?.win || 0) * w - cost; l += gate * .85 + (sp?.week || 0) + (sp?.win || 0) * w * .5 - cost; exp.push(e); low.push(l);
  }
  const rank = Object.keys(pts).sort((a, b) => pts[b] - pts[a]).indexOf(S.me) + 1, n = S.teams.length, prize = k => (n + 1 - k) * 12000, bad = Math.min(n, rank + 2);
  const bonus = k => (sp?.bonus && k <= S.goal ? sp.bonus : 0);
  return { exp, low, place: rank, bad, end: e + prize(rank) + bonus(rank), endLow: l + prize(bad) + bonus(bad), cost };
}
export function past(S) { let v = S.money - S.ledger.reduce((n, x) => n + x.sum, 0); const out = [v]; for (let d = 0; d < S.day; d++) { v += S.ledger.filter(x => x.day === d).reduce((n, x) => n + x.sum, 0); out.push(v); } out[S.day] = S.money; return out; }
export function afford(S, k, f = forecast(S)) {
  const c = RULES.upgrades[k].cost[S.up[k]]; if (!c) return null; const eur = v => `${(Math.round(v / 1000) * 1000).toLocaleString('de-DE')} €`;
  if (S.money < c) { const i = f.exp.findIndex(v => v >= c); return i > 0 ? { k: 'wait', t: `Voraussichtlich nach dem ${S.day + i}. Spieltag bezahlbar.` } : f.end >= c ? { k: 'wait', t: 'Erst mit den Prämien am Saisonende bezahlbar.' } : { k: 'no', t: 'Diese Saison voraussichtlich nicht bezahlbar.' }; }
  const bad = f.low.findIndex(v => v - c < 0); if (bad >= 0) return { k: 'risk', t: `Riskant: Läuft es schlecht, bist du nach dem ${S.day + bad}. Spieltag im Minus.` };
  return { k: 'ok', t: `Gut bezahlbar: Am Saisonende blieben etwa ${eur(f.end - c)}.` };
}

// ---------- Zeitung ----------
function paper(S, before, res, hurt, story, gate, r) {
  const now = table(S), nm = id => team(S, id).short, rk = id => before.findIndex(t => t.id === id), out = [];
  const lead = now[0], was = before[0];
  if (S.results.length > 1) out.push(lead.id !== was.id ? { t: `${nm(lead.id)} übernimmt die Spitze`, x: `Mit ${lead.pts} Punkten zieht ${nm(lead.id)} an ${nm(was.id)} vorbei.` } : { t: r.pick([`${nm(lead.id)} bleibt vorn`, `Niemand holt ${nm(lead.id)} ein`]), x: `${lead.pts} Punkte aus ${lead.g} Spielen, Verfolger ${nm(now[1].id)} hat ${now[1].pts}.` });
  const others = res.filter(x => ![x.h, x.a].includes(S.me));
  const up = S.results.length > 3 && others.map(x => ({ x, w: x.hs > x.as ? x.h : x.a, l: x.hs > x.as ? x.a : x.h })).filter(o => o.x.hs !== o.x.as && rk(o.w) - rk(o.l) >= 4).sort((a, b) => (rk(b.w) - rk(b.l)) - (rk(a.w) - rk(a.l)))[0];
  if (up) out.push({ t: `Überraschung: ${nm(up.w)} schlägt ${nm(up.l)}`, x: `${up.x.hs}:${up.x.as} hieß es am Ende. ${up.x.best.last} kam auf ${up.x.best.goals} Tore.` });
  else { const big = others.sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as))[0]; if (Math.abs(big.hs - big.as) >= 9) { const w = big.hs > big.as ? big.h : big.a; out.push({ t: `Kantersieg für ${nm(w)}`, x: `${nm(big.h)} gegen ${nm(big.a)} endete ${big.hs}:${big.as}.` }); } else { const s = others.sort((a, b) => b.best.goals - a.best.goals)[0]; out.push({ t: `${s.best.last} trifft ${s.best.goals} Mal`, x: `Der Mann von ${s.best.team} war beim ${s.hs}:${s.as} zwischen ${nm(s.h)} und ${nm(s.a)} kaum zu halten.` }); } }
  const mineHurt = hurt.filter(x => x.t.id === S.me); for (const { p, ban } of mineHurt) out.push(ban ? { t: `Sperre für ${p.last}`, x: 'Nach der direkten Roten Karte fehlt er im nächsten Spiel.' } : { t: `${p.last} fällt aus`, x: `Diagnose ${p.injName}, ${weeks(p.inj)} Pause.` });
  if (!mineHurt.length) { const o = hurt.find(x => !x.ban); if (o) out.push({ t: `${o.t.short} bangt um ${o.p.last}`, x: `${o.p.injName}, voraussichtlich ${weeks(o.p.inj)} Pause.` }); }
  const mv = place(S, S.me, S.results.length - 1) - place(S); if (S.results.length > 1 && mv) out.push({ t: `${mine(S).short} ${mv > 0 ? 'klettert' : 'rutscht ab'} auf Platz ${place(S)}`, x: mv > 0 ? r.pick(['Der Vorstand soll beim Mittagessen gelächelt haben.', 'Am Kiosk vor der Halle wird schon gerechnet.']) : r.pick(['Im Umfeld wird es unruhiger.', 'Der Hausmeister sagt, er habe es kommen sehen.']) });
  if (gate) out.push({ t: gate >= mine(S).cap ? 'Ausverkauft!' : `${gate.toLocaleString('de-DE')} Zuschauer`, x: gate >= mine(S).cap ? `Alle ${gate.toLocaleString('de-DE')} Plätze waren besetzt.` : `Platz wäre für ${mine(S).cap.toLocaleString('de-DE')} gewesen.` });
  return { day: S.day, ...story, items: out.slice(0, 6) };
}

// ---------- Saisonende ----------
function finishSeason(S) {
  const tab = table(S), pl = place(S), prize = (S.teams.length + 1 - pl) * 12000, items = [['Platzierungsprämie', prize]];
  if (S.sponsor?.bonus && pl <= S.goal) items.push([`Prämie ${S.sponsor.name}`, S.sponsor.bonus]);
  for (const [label, sum] of items) { S.money += sum; S.ledger.push({ day: S.day, label, sum }); }
  const g = scorers(S)[0]; S.over = true;
  S.history.push({ year: S.year, place: pl, goal: S.goal, champion: team(S, tab[0].id).name, scorer: `${g.p.last} (${g.t.short}), ${g.p.s.goals} Tore` });
}
const FIRST = 'Ben Leon Theo Emil Oskar Levin Mika Jarne Fiete Piet Anton Linus Keno Joris Tjark Malik'.split(' ');
const YOUTH = 'Ahrens Bellmann Clausen Drosten Engelke Friedrichsen Glander Hoyer Immig Jaspers Kamphus Lürssen Mönnich Neuhoff Ohms Pohlmann Rieken Schwarting Thoms Uden Velten Wolters Zander Brockhoff Düsing Eilers Garbers Hespe Kröger Maurer'.split(' ');
export function nextSeason(S) {
  const r = rngAt(S, 5), gone = [];
  for (const t of S.teams) t.players = t.players.map((p, i) => {
    p.age++; delete p.lastMin; if (p.age < 36) return p;
    const lvl = clamp(main(p) - r.range(10, 18), 48, 68), k = p.pos === 'TW', y = { id: `${t.id}-j${S.year}-${i}`, name: r.pick(FIRST), last: r.pick(YOUTH), nr: p.nr, pos: p.pos, age: 18, att: k ? 40 : lvl + r.range(-3, 3), def: k ? 40 : lvl + r.range(-3, 3), gk: k ? lvl : 20, nerve: r.int(45, 70), stamina: r.int(68, 88), pot: lvl + r.range(10, 24) };
    if (k) y.seven = lvl + r.range(-6, 6); if (t.id === S.me) gone.push(`${p.name} ${p.last} beendet seine Karriere, aus der Jugend rückt ${y.name} ${y.last} (${y.pos}) nach.`); return y;
  });
  S.year++; setup(S); S.note = gone.join(' '); S.rev++; return S;
}
