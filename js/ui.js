import { Match, SLOTS, grade } from './engine.js';
import { strength, newSeason, migrate, leagueName, DIFF } from './season.js';
import { crest, matchColors } from './crest.js';
import { merge } from './clubs.js';
import { found, editor } from './editor.js';
import { office } from './office.js';
import { save, clubs } from './save.js';
import { Director } from './director.js';
import { makeRng } from './rng.js';
import { sceneLines, tickerLine, headline } from './commentary.js';
import { CLOCK_MS, lineMs } from './pace.js';
import { courtSvg, drawCourt, ballTo, resetCourt, flash, setHalf, toRight } from './court.js';
import { effects, verdict, tip, OPT_NAMES } from './effects.js';
import { sound } from './sound.js';

const app = document.getElementById('app'), $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get() { try { return JSON.parse(localStorage.getItem('hm-wahl')) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem('hm-wahl', JSON.stringify(v)); } catch { /* ohne Speicher geht es auch */ } } };
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let raw, teams, G = null;
const refresh = () => { teams = merge(raw, clubs.current); };

// ---------- Startbildschirm ----------
function start() {
  G = null; document.onkeydown = null; app.onclick = app.onpointermove = app.onpointerdown = null;
  const w = { me: 'moosach', op: 'eisenbrueck', venue: 'home', mode: 'found', l: 1, diff: 'normal', ...store.get() };
  if (!teams.some(t => t.id === w.me)) w.me = teams[0].id;
  let sure = false;
  const bureau = (S, tab) => { migrate(S, teams); office({ app, S, crest, esc, prep, start, tab }); };
  const begin = (me, seed, o) => { const S = newSeason(teams, me, seed, { ...o, leagues: clubs.current?.leagues || null }); save.put(S); bureau(S); };
  const draw = () => {
    if (w.op === w.me || !teams.some(t => t.id === w.op)) w.op = teams.find(t => t.id !== w.me).id;
    const names = clubs.current?.leagues, ln = l => esc(leagueName({ leagues: names }, l));
    const list = (k, label) => `<h2>${label}</h2><div class="teams">${teams.filter(t => t.level === w.l && (k === 'me' || t.id !== w.me)).sort((a, b) => strength(b) - strength(a)).map(t => `<button id="${k}-${esc(t.id)}" data-k="${k}" data-id="${esc(t.id)}" aria-pressed="${w[k] === t.id}">${crest(t)}<b>${esc(t.name)}</b><span class="st">Stärke ${strength(t)}</span><span>${esc(t.style)}</span></button>`).join('')}</div>`;
    const me = teams.find(t => t.id === w.me), op = teams.find(t => t.id === w.op), home = w.venue === 'home', old = save.current, club = old?.teams.find(t => t.id === old.me), mode = w.mode, wait = !save.known || !clubs.known;
    const go = wait && mode !== 'single' ? 'Spielstand wird gesucht …' : mode === 'found' ? 'Verein gründen' : mode === 'season' ? (sure ? 'Ja, alte Saison ersetzen' : `${esc(me.short)} übernehmen`) : `In die Kabine: ${esc(me.short)} gegen ${esc(op.short)}`;
    app.innerHTML = `<div class="top" id="home"><div class="in pick"><h1>Gegenstoß</h1><p>Der Handball-Manager. Führe deinen Verein durch drei Ligen, mit etwa fünf Minuten je Spieltag.</p></div></div>
      ${old ? `<div class="court"><div class="in cont">${crest(club)}<div><h2>${esc(club.name)}</h2><p>${old.year}. Saison, ${esc(leagueName(old))}, ${old.over ? 'beendet' : `Spieltag ${old.day + 1} von ${old.fixtures.length}`}</p></div><button id="cont" class="main" ${clubs.known ? '' : 'disabled'}>Saison fortsetzen</button></div></div>` : `<div class="court">${courtSvg()}</div>`}
      <div class="in"><div class="bar"><div class="seg" role="group" aria-label="Spielart">${[['found', 'Verein gründen'], ['season', 'Verein übernehmen'], ['single', 'Einzelspiel']].map(([k, n]) => `<button id="m-${k}" data-m="${k}" aria-pressed="${mode === k}">${n}</button>`).join('')}</div><button id="edit" ${wait ? 'disabled' : ''}>Editor</button>
      <button id="go" class="main" ${wait && mode !== 'single' ? 'disabled' : ''}>${go}</button></div>
      ${sure ? `<p class="coach" style="margin-top:14px">Deine laufende Saison mit ${esc(club.name)} geht dabei verloren.</p>` : ''}
      <div style="padding-top:18px">${mode === 'found' ? `<div class="cols" style="padding-top:0"><section><h2>Von ganz unten nach oben</h2><p>Du wählst Name, Wappen, Trikot und Mannschaft und steigst in der untersten Liga ein. Von dort führen zwei Aufstiege in die ${ln(1)}.</p></section><section><h2>Lieber echte Namen?</h2><p>Im Editor benennst du Ligen, Vereine und Spieler um und gestaltest Wappen und Trikots.</p></section></div>`
        : `<div class="bar" style="border:0;padding-top:0"><div class="seg" role="group" aria-label="Liga">${[1, 2, 3].map(l => `<button id="l-${l}" data-l="${l}" aria-pressed="${w.l === l}">${ln(l)}</button>`).join('')}</div>${mode === 'single' ? `<div class="seg"><button id="v-home" data-v="home" aria-pressed="${home}">Heimspiel</button><button id="v-away" data-v="away" aria-pressed="${!home}">Auswärts</button></div>` : `<div class="seg" role="group" aria-label="Schwierigkeit">${Object.entries(DIFF).map(([k, x]) => `<button id="d-${k}" data-d="${k}" aria-pressed="${w.diff === k}" title="${x.text}">${x.name}</button>`).join('')}</div>`}</div>${list('me', mode === 'season' ? 'Welchen Verein übernimmst du?' : 'Dein Team')}${mode === 'season' ? '' : list('op', 'Dein Gegner')}`}<p class="note" style="padding-bottom:32px">Alle mitgelieferten Vereine und Spieler sind erfunden. ${esc(save.where)}</p></div></div>`;
    if (!old) { resetCourt(); const h = mode === 'single' && !home, m = new Match({ home: h ? op : me, away: h ? me : op, user: h ? 'away' : 'home', seed: 1 }); drawCourt(m, m.user, true); ballTo(m.user, 'RM'); }
    const on = (k, f) => app.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => { f(b); sure = false; again(b.id); });
    on('k', b => { w[b.dataset.k] = b.dataset.id; }); on('v', b => { w.venue = b.dataset.v; }); on('m', b => { w.mode = b.dataset.m; }); on('l', b => { w.l = +b.dataset.l; }); on('d', b => { w.diff = b.dataset.d; });
    if (old) $('cont').onclick = () => bureau(old);
    $('edit').onclick = () => { store.set(w); editor({ app, raw, teams: () => teams, refresh, back: start }); };
    $('go').onclick = () => {
      store.set(w); if (mode === 'single') return prep(home ? me : op, home ? op : me, w.venue);
      if (mode === 'found') return found({ app, back: start, old: club?.name, done: (c, diff, seed) => begin(null, seed, { club: c, diff }) });
      if (old && !sure) { sure = true; return again('go'); }
      begin(w.me, (Date.now() ^ (Math.random() * 1e9)) >>> 0, { diff: w.diff });
    };
  };
  const again = id => { draw(); $(id)?.focus({ preventScroll: true }); };
  draw();
}

// ---------- Spiel ----------
const OPTS = [
  ['def', 'Abwehr', { '6-0': '6-0', '5-1': '5-1', '3-2-1': '3-2-1' }, { '6-0': 'Macht den Kreis dicht, lässt Rückraumwürfe zu.', '5-1': 'Stört den Spielaufbau, kostet etwas Kraft.', '3-2-1': 'Viele Ballgewinne, aber offen am Kreis und sehr kraftraubend.' }],
  ['focus', 'Angriff über', { alle: 'Alle', rueck: 'Rückraum', kreis: 'Kreis', aussen: 'Außen' }, { alle: 'Schwer auszurechnen.', rueck: 'Gut gegen offene Zonen in der 6-0.', kreis: 'Gut gegen 5-1 und 3-2-1, holt Siebenmeter.', aussen: 'Gut gegen 3-2-1.' }],
  ['tempo', 'Tempo', { ruhig: 'Ruhig', normal: 'Normal', hoch: 'Hoch' }, { ruhig: 'Weniger Angriffe, spart Kraft. Hilft Außenseitern.', normal: 'Ausgewogen.', hoch: 'Mehr Angriffe und Gegenstöße, mehr Fehler, kostet Kraft.' }],
  ['hard', 'Härte', { fair: 'Fair', normal: 'Normal', hart: 'Hart' }, { fair: 'Kaum Zeitstrafen, der Gegner kommt leichter zum Wurf.', normal: 'Ausgewogen.', hart: 'Stört Würfe, bringt aber viele Zeitstrafen und Siebenmeter.' }],
  ['sevenMode', 'Siebter Feldspieler', { aus: 'Aus', unterzahl: 'Nur in Unterzahl', immer: 'Immer' }, { aus: 'Der Torwart bleibt im Tor.', unterzahl: 'Gleicht eine eigene Zeitstrafe im Angriff aus.', immer: 'Überzahl im Angriff, aber das eigene Tor steht bei jedem Ballverlust leer.' }],
];
const HELP = { selbst: ['Ich', 'Keine Vorschläge, alles liegt bei dir.'], hinweis: ['Mit Vorschlägen', 'Der Co-Trainer schlägt Wechsel an der Spielerkarte vor.'], auto: ['Co-Trainer', 'Er schont höchstens zwei Stammkräfte gleichzeitig und bringt sie erholt zurück. Deine eigenen Wechsel lässt er acht Minuten stehen.'] };
const helper = T => (T.auto ? 'auto' : T.quiet ? 'selbst' : 'hinweis');

// Aufstellung und Taktik werden je Verein gemerkt
const memo = { get() { try { return JSON.parse(localStorage.getItem('hm-kabine')) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem('hm-kabine', JSON.stringify(v)); } catch { /* egal */ } } };
const head = (m, mid) => { const side = k => `<div class="club ${k === m.user ? 'me' : ''}">${crest(m[k].team)}<div><b>${esc(m[k].team.short)}</b>`; return `<div class="top live"><div class="in board">${side('home')}<small id="lh"></small><small class="pen" id="ph"></small></div></div><div class="mid">${mid}</div>${side('away')}<small id="la"></small><small class="pen" id="pa"></small></div></div></div></div>`; };
function onTactic(e) {
  const b = e.target.closest('button'); if (!b) return; const T = G.m[G.user].tac, k = b.dataset.o;
  if (b.dataset.w) { T.auto = b.dataset.w === 'auto'; T.quiet = b.dataset.w === 'selbst'; }
  else if (b.dataset.duo) G.m.setDuo(G.user, b.dataset.duo, b.dataset.pid);
  else if (k) { if (T[k] === b.dataset.val) return; if (G.live) changed(k, T[k], b.dataset.val); T[k] = b.dataset.val; }
  else return;
  redraw(); tactics(); squad(); $(b.id)?.focus({ preventScroll: true });
}
function onCard(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.o) onTactic(e); else if (b.dataset.sub) { G.m.setLine(G.user, b.dataset.slot, b.dataset.sub); tactics(); squad(); redraw(); } else picker(b.dataset.id);
}

// ---------- Kabine vor dem Spiel ----------
// c = Anbindung an die Saison: { match, note, done(m), back() }
function prep(home, away, user, c = null) {
  const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, m = c?.match || new Match({ home, away, user, seed }), S = m[user], O = m[user === 'home' ? 'away' : 'home'].team, old = memo.get();
  [m.home.look, m.away.look] = matchColors(home, away);
  G = { m, user, c, live: false, speed: 1, paused: false, hold: false, skip: false, t: 0, scenes: [], flow: [[0, 0]], marks: [], change: null, told: new Set(), tipAt: 0, dir: new Director(makeRng(seed + 9)), bag: { r: makeRng(seed + 5), seen: {} } };
  S.tac.auto = false; // der Mensch wechselt selbst, der Co-Trainer schlägt nur vor
  for (const [k, , o] of OPTS) if (old.tac && Object.hasOwn(o, old.tac[k])) S.tac[k] = old.tac[k];
  S.tac.auto = !!old.tac?.auto; S.tac.quiet = !!old.tac?.quiet;
  // gemerkte Startsieben übernehmen, Ausfälle durch die Besten der Übrigen ersetzen
  const L = old.line?.[S.team.id];
  if (L) {
    const auto = { ...S.line }, used = new Set(); for (const s of SLOTS) { const p = S.by[L[s]]; S.line[s] = p && !used.has(p.id) && (p.pos === 'TW') === (s === 'TW') ? p.id : null; used.add(S.line[s]); }
    for (const s of SLOTS) if (!S.line[s]) { const left = S.players.filter(p => !Object.values(S.line).includes(p.id) && (p.pos === 'TW') === (s === 'TW')).sort((a, b) => m.val(b, s) - m.val(a, s)); S.line[s] = left[0]?.id || auto[s]; }
  }
  for (const [s, id] of Object.entries(old.duo?.[S.team.id] || {})) m.setDuo(user, s, id);
  const top = O.players.filter(p => p.pos !== 'TW' && !p.inj && !p.ban).sort((a, b) => b.att - a.att).slice(0, 3), gk = O.players.filter(p => p.pos === 'TW' && !p.inj && !p.ban).sort((a, b) => b.gk - a.gk)[0];
  app.innerHTML = `${head(m, '<strong class="vs">gegen</strong><span>Kabine</span>')}
    <div id="game" data-tab="team"><div class="stage prep"><section class="cards" id="line" aria-label="Startsieben"></section>
      <div class="center"><div class="pitch" id="pitch"><div class="sheet"><h2>Deine Ansage vor dem Anwurf</h2><p>${esc(O.name)}: ${esc(O.style)} Gefährlich sind ${top.map(p => `${esc(p.last)} (${p.pos}, ${Math.round(p.att)})`).join(', ')}. Im Tor steht ${esc(gk.last)} (${Math.round(gk.gk)}).</p>${c?.note ? `<p>${esc(c.note)}</p>` : ''}<button id="kick" class="main">Anwurf</button>${c ? '<div class="seg" style="margin:-8px 0 16px"><button id="quick">Nur das Ergebnis</button><button id="office">Zurück ins Büro</button></div>' : ''}<div id="tac"></div></div><div id="pick"></div></div></div>
      <section class="cards" id="bench" aria-label="Bank"></section></div></div>`;
  window.scrollTo(0, 0); tactics(); squad();
  $('tac').onclick = onTactic; $('line').onclick = $('bench').onclick = onCard;
  $('kick').onclick = () => { const o = memo.get(); memo.set({ tac: { ...S.tac }, line: { ...o.line, [S.team.id]: { ...S.line } }, duo: { ...o.duo, [S.team.id]: { ...S.duo } } }); live(); };
  if (c) { $('quick').onclick = () => { $('kick').click(); $('skip').click(); }; $('office').onclick = () => { G = null; c.back(); }; }
}

function live() {
  const g = G, { m, user } = g, home = m.home.team, away = m.away.team; g.live = true; g.hold = false;
  app.innerHTML = `${head(m, '<strong id="score"><span id="sh">0</span>:<span id="sa">0</span></strong><span id="clock">00:00</span>')}
    <div id="game"><div class="stage">
      <section class="cards" id="line" aria-label="Auf dem Feld"></section>
      <div class="center"><div class="pitch" id="pitch"><div class="court">${courtSvg()}</div>
        <div class="flow"><span>${esc(home.short)} führt</span><svg id="flow" viewBox="0 0 600 60" preserveAspectRatio="none" role="img" aria-label="Verlauf der Tordifferenz"></svg><span>${esc(away.short)} führt</span></div>
        <div id="over" aria-live="polite"></div><div id="ask" aria-live="assertive"></div><div id="pick"></div></div>
        <div class="bar"><div class="deck" role="group" aria-label="Spielablauf">${[['pause', 'Pause', 'M6 4H10V20H6ZM14 4H18V20H14Z'], ['s2', '2×', 'M3 5V19L12 12ZM12 5V19L21 12Z'], ['s4', '4×', 'M1 6V18L8 12ZM8.500 6V18L15.500 12ZM16 6V18L23 12Z'], ['skip', 'Ende', 'M3 5V19L11 12ZM11 5V19L19 12ZM19 5H22V19H19Z']].map(([id, l, d]) => `<button id="${id}" aria-label="${{ s2: 'Doppelte Geschwindigkeit', s4: 'Vierfache Geschwindigkeit', pause: 'Pause', skip: 'Zum Ergebnis springen' }[id]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span>${l}</span></button>`).join('')}</div><button id="snd" aria-pressed="${sound.on}">Ton: ${sound.on ? 'an' : 'aus'}</button><button id="to" class="main"></button></div><div id="coach" class="coach" aria-live="polite"><p>Co-Trainer: Ich melde mich, wenn mir etwas auffällt.</p></div>
        <div class="tabs seg" id="tabs" role="group" aria-label="Bereich">${[['team', 'Mannschaft'], ['tac', 'Taktik'], ['tick', 'Ticker']].map(([k, l]) => `<button id="tab-${k}" data-tab="${k}">${l}</button>`).join('')}</div></div>
      <section class="cards" id="bench" aria-label="Bank"></section></div>
    <div class="in under"><section class="sec p-tac"><h2>Taktik und Wirkung</h2><div id="tac"></div></section>
      <section class="sec p-tick"><h2>Ticker</h2><ul class="tick feed" id="tick" tabindex="0" aria-label="Ticker"></ul></section></div></div>`;
  resetCourt(); window.scrollTo(0, 0);
  // Eine Taste für Pause und Play: Das Symbol zeigt, was ein Druck bewirkt. 2× und 4× rasten ein, nochmal drücken löst sie.
  const deck = () => {
    for (const n of [2, 4]) $(`s${n}`).setAttribute('aria-pressed', g.speed === n);
    $('pause').setAttribute('aria-label', g.paused ? 'Weiter' : 'Pause'); $('pause').classList.toggle('go', g.paused);
    $('pause').querySelector('path').setAttribute('d', g.paused ? 'M7 4V20L20 12Z' : 'M6 4H10V20H6ZM14 4H18V20H14Z'); $('pause').querySelector('span').textContent = g.paused ? 'Play' : 'Pause';
  };
  for (const n of [2, 4]) $(`s${n}`).onclick = () => { g.speed = g.speed === n ? 1 : n; deck(); };
  $('pause').onclick = () => { g.paused = !g.paused; deck(); }; deck();
  document.onkeydown = e => { if (e.key === ' ' && G === g && !e.target.closest('button,ul') && $('pause')) { e.preventDefault(); $('pause').click(); } };
  $('skip').onclick = () => { g.skip = true; g.paused = g.hold = false; m[user].tac.auto = true; g.answer?.(undefined); };
  $('snd').onclick = () => { sound.toggle(); $('snd').textContent = `Ton: ${sound.on ? 'an' : 'aus'}`; $('snd').setAttribute('aria-pressed', sound.on); };
  sound.wake(); $('tac').onclick = onTactic; $('line').onclick = $('bench').onclick = onCard;
  $('coach').onclick = e => { if (e.target.closest('button') && g.tip) { const t = g.tip; g.tip = null; const S = m[user]; if (t.duo) m.setDuo(user, ...t.duo); else if (t.sub) m.setLine(user, ...t.sub); else if (S.tac[t.k] !== t.v) { changed(t.k, S.tac[t.k], t.v); S.tac[t.k] = t.v; } if (!t.k) say('Alles klar, wird gemacht.'); tactics(); squad(); redraw(); } };
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) tab(b.dataset.tab); }; tab('team');
  $('dots').onpointerdown = e => { const d = e.target.closest('.dot'); if (d?.dataset.pid && m[user].by[d.dataset.pid]) picker(d.dataset.pid); };
  $('to').onclick = () => { if (m.canTimeout(user)) { m[user].wantTO = true; toBtn(); } };
  tactics(); squad(); toBtn(); redraw(); flow();
  loop(g);
}
function say(text, label) { $('coach').innerHTML = `<p>Co-Trainer: ${esc(text)}</p>${label ? `<button id="tipgo" class="main">${esc(label)}</button>` : ''}`; }
function toBtn() { const S = G.m[G.user]; $('to').textContent = S.wantTO ? 'Auszeit kommt' : `Auszeit (${S.timeouts})`; $('to').disabled = !G.m.canTimeout(G.user); }
function tactics() {
  const T = G.m[G.user].tac;
  $('tac').innerHTML = OPTS.map(([k, label, o, n]) => `<div class="opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${Object.entries(o).map(([v, l]) => `<button id="o-${k}-${v}" data-o="${k}" data-val="${v}" aria-pressed="${T[k] === v}">${l}</button>`).join('')}</div><span class="note">${n[T[k]]}</span><div class="fx" id="fx-${k}"></div></div>`).join('');
  $('tac').insertAdjacentHTML('afterbegin', `<div class="opt"><span>Wer wechselt?</span><div class="seg" role="group" aria-label="Wer wechselt?">${Object.entries(HELP).map(([k, [l]]) => `<button id="w-${k}" data-w="${k}" aria-pressed="${helper(T) === k}">${l}</button>`).join('')}</div><span class="note">${HELP[helper(T)][1]}</span></div><div class="opt"><span>Wechselpaare</span><div class="duos">${duos()}</div></div>`);
  fx();
}
// Bis zu zwei Paare: Einer spielt den Angriff, der andere die Abwehr
function duos() {
  const m = G.m, S = m[G.user], on = Object.entries(S.duo), idea = on.length < 2 && m.duoIdea(S);
  return on.map(([s, id]) => `<div class="duo"><span><b>${s}</b> Angriff ${esc(S.by[S.line[s]].last)}, Abwehr ${esc(S.by[id].last)}</span><button id="dx-${s}" data-duo="${s}">Auflösen</button></div>`).join('')
    + (idea && idea.gain >= 3 ? `<button id="dn" data-duo="${idea.s}" data-pid="${esc(idea.p.id)}">${esc(idea.p.last)} verteidigt für ${esc(S.by[S.line[idea.s]].last)} (Abwehr +${Math.round(idea.gain)})</button>` : '')
    + '<span class="note">Beide spielen nur eine Hälfte des Feldes und bleiben länger frisch. Bremst Gegenstöße etwas. Andere Paare bildest du über die Spielerkarte.</span>';
}
// Bilanz je Einstellung, nur aus abgeschlossenen und schon gezeigten Angriffen
const seen = () => G.m.log.slice(0, G.logN || 0);
const fxRows = (log, user, k) => effects(log, user, k).map(r => `<div class="fr"><span>${r.name}</span><i class="${r.own ? '' : 'bad'}"><i style="width:${r.pct}%"></i></i><span>${r.text}</span></div>${r.extra ? `<p class="note">${r.extra}</p>` : ''}`).join('');
function fx() { for (const [k] of OPTS) if ($(`fx-${k}`)) $(`fx-${k}`).innerHTML = fxRows(seen(), G.user, k); }
function changed(k, from, to) { G.change = { k, from, to, n: G.logN || 0 }; G.marks.push(G.t); flow(); G.tip = null; say(`${OPT_NAMES[k][to]}: Ich beobachte das und melde mich nach sechs Angriffen.`); }
function flow() {
  const max = Math.max(4, ...G.flow.map(f => Math.abs(f[1]))), y = d => 30 - d / max * 27, x = t => t / 6;
  let up = 'M0 30', d0 = 0; for (const [t, d] of G.flow) { up += `H${x(t)}V${y(d)}`; d0 = d; } up += `H${x(G.t)}V30Z`;
  const col = k => esc(G.m[k].look.color), part = (k, y0) => `<svg x="0" y="${y0}" width="600" height="30" viewBox="0 ${y0} 600 30" preserveAspectRatio="none"><path d="${up}" fill="${col(k)}" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
  $('flow').innerHTML = `${part('home', 0)}${part('away', 30)}<path d="M0 30H600M300 0V60" stroke="#fff" stroke-opacity=".6" vector-effect="non-scaling-stroke"/>${G.marks.map(t => `<path d="M${x(t)} 0V60" stroke="#ffe14d" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`).join('')}`;
}
const lk = k => G.m[k].look; // Trikotfarben dieses Spiels
function react(e, scene) {
  const T = G.m[e.side].team, O = G.m[e.side === 'home' ? 'away' : 'home'].team, mine = e.side === G.user, ms = (scene ? 2600 : 1000) / Math.sqrt(G.speed);
  if (e.type === 'goal') {
    G.flow.push([e.t, e.score[0] - e.score[1]]);
    const s = $(e.side === 'home' ? 'sh' : 'sa'); s.classList.remove('hop'); void s.offsetWidth; s.classList.add('hop');
    if (!scene) flash(e.side, lk(e.side), `TOR ${e.score[0]}:${e.score[1]}`, e.how === 'leer' ? 'ins leere Tor' : e.run >= 3 ? `${T.short}, ${e.run} in Folge` : T.short, true, ms);
    sound.goal(e.side === 'home', mine, G.speed);
  } else if (e.type === 'save') { if (!scene) flash(e.side, O, 'Gehalten', e.k.last, false, ms); sound.save(!mine); }
  else if (e.type === 'two' || e.type === 'red') { flash(e.side === 'home' ? 'away' : 'home', T, e.type === 'red' ? 'Rote Karte' : 'Zwei Minuten', `${e.p.last}, ${T.short}`, false, ms); sound.whistle(2); }
  else if (e.type === 'timeout') { if (mine) G.marks.push(e.t); sound.whistle(1); } else if (e.type === 'start') sound.whistle(1);
  else if (e.type === 'half' || e.type === 'end') sound.siren();
  // Angriffe zählen erst, wenn ihr Ergebnis auf dem Schirm war
  const n = G.m.log.length; G.logN = ['goal', 'save', 'miss', 'block', 'turnover'].includes(e.type) ? n : Math.max(0, n - 1);
  fx(); flow();
  const v = G.change && verdict(seen(), G.user, G.change, G.change.again ? 15 : 6);
  if (v) { // erst ein Eindruck nach sechs Angriffen, dann ein belastbareres Urteil nach fünfzehn
    const text = `${G.change.again ? 'Zwischenbilanz' : 'Erster Eindruck'}. ${v}`;
    G.tip = null; G.tipAt = e.t + 120; say(text); note(e.t, `Co-Trainer: ${text}`);
    if (G.change.again) G.change = null; else G.change.again = true;
  } else if (e.t >= G.tipAt && !G.skip && !G.change && !G.m[G.user].tac.quiet && e.type !== 'end') {
    const t = tip(G.m, G.user, seen(), G.told); if (t) { G.told.add(t.id); G.tip = t; G.tipAt = e.t + 300; say(t.text, t.label); } else if (G.tip && e.t > G.tipAt) { G.tip = null; say('Im Moment passt es so.'); }
  }
}
function note(t, text) { const li = document.createElement('li'); li.className = 'tip'; for (const s of [clock(t), '', text]) { const n = document.createElement('span'); n.textContent = s; li.append(n); } $('tick').prepend(li); }
function tab(k) { $('game').dataset.tab = k; app.querySelectorAll('[data-tab]').forEach(b => b.id.startsWith('tab-') && b.setAttribute('aria-pressed', b.dataset.tab === k)); }
const redraw = () => { if (G.live) drawCourt(G.m, G.att || 'home'); };
const level = p => (p.energy >= 75 ? 'fit' : p.energy > 55 ? 'tir' : 'low');
const values = (p, s = p.pos) => (p.pos === 'TW' ? `${Math.round(G.m.rate(p, 'gk'))}` : `${Math.round(G.m.rate(p, 'att', s))}/${Math.round(G.m.rate(p, 'def', s))}`);
const did = p => (p.pos === 'TW' ? (p.faced ? `${p.saves}/${p.faced} P` : '') : p.shots ? `${p.goals}/${p.shots}` : '');
// Vorschläge des Co-Trainers: gelernte Position zuerst, jeder Bankspieler höchstens einmal
function suggestions(m, S) {
  const res = {}, used = new Set(); if (!G.live || S.tac.auto || S.tac.quiet) return res; const duo = Object.values(S.duo);
  const on = SLOTS.filter(s => !m.closed(S).includes(s)).map(s => [s, S.by[S.line[s]]]);
  for (const own of [true, false]) for (const [s, p] of on) {
    if (res[s] || (s === 'TW' ? !own || p.faced < 12 || p.saves / p.faced >= .2 : p.energy >= 72)) continue;
    const b = m.bench(S).filter(x => m.free(S, x) && !used.has(x.id) && !duo.includes(x.id) && (s === 'TW' ? x.pos === 'TW' && !(x.faced >= 12 && x.saves / x.faced < .2) : x.pos !== 'TW' && (x.pos === s) === own && m.val(x, s) > m.val(p, s) + (own ? 1 : 2.5))).sort((x, y) => m.val(y, s) - m.val(x, s))[0];
    if (b) { res[s] = b; used.add(b.id); }
  }
  return res;
}
function squad() {
  const m = G.m, S = m[G.user], ids = Object.values(S.line), user = G.user;
  const sugs = suggestions(m, S), card = (p, slot) => {
    const out = p.red ? 'Rot' : p.outUntil > m.t ? `bis ${clock(p.outUntil)}` : '';
    const b = sugs[slot], sug = !!b, d = slot && S.by[S.duo[slot]], f = !slot && Object.keys(S.duo).find(s => S.duo[s] === p.id), pair = d ? `Abwehr: ${esc(d.last)}` : f ? `Abwehr für ${f}` : '';
    return `<div class="card ${level(p)}${out ? ' out' : ''}" style="--e:${Math.round(p.energy)}%"><button id="p-${esc(p.id)}" data-id="${esc(p.id)}" aria-label="${esc(p.last)}, Kraft ${Math.round(p.energy)} Prozent, wechseln"><b>${slot || p.pos}</b><span class="nm">${esc(p.last)}</span><span class="g">${out || did(p)}</span><span class="v">${values(p, slot)} <span class="age${p.age <= 20 ? ' young' : ''}">${p.age} J.</span></span><span class="tw">${'●'.repeat(p.two)}</span>${pair ? `<span class="pr">${pair}</span>` : ''}</button>${sug ? `<button class="sug" id="sug-${slot}" data-slot="${slot}" data-sub="${esc(b.id)}">${esc(b.last)} bringen</button>` : ''}</div>`;
  };
  const tempo = OPTS.find(o => o[0] === 'tempo')[2], keys = Object.keys(tempo);
  $('line').innerHTML = `<h3>${crest(S.team)}${G.live ? 'Auf dem Feld' : 'Startsieben'}</h3>${SLOTS.map(s => card(S.by[S.line[s]], s)).join('')}${G.live ? `<div class="pace" role="group" aria-label="Tempo"><span>Tempo<b>${tempo[S.tac.tempo]}</b></span>${keys.map((k, i) => `<button id="q-${k}" data-o="tempo" data-val="${k}" title="${tempo[k]}" aria-label="Tempo ${tempo[k]}" aria-pressed="${S.tac.tempo === k}">${'<i></i>'.repeat(i + 1)}</button>`).join('')}</div>` : ''}`;
  $('bench').innerHTML = `<h3>Bank</h3>${S.players.filter(p => !ids.includes(p.id)).sort((a, b) => SLOTS.indexOf(a.pos) - SLOTS.indexOf(b.pos)).map(p => card(p)).join('')}`;
  for (const [id, k] of [['lh', 'home'], ['la', 'away']]) {
    if (!G.live) { $(id).textContent = `Stärke ${strength(m[k].team)}`; continue; }
    const T = m[k], top = T.players.filter(p => p.goals).sort((a, b) => b.goals - a.goals).slice(0, 2).map(p => `${p.last} ${p.goals}`).join(', '), gk = m.keeper(T);
    $(id).textContent = `${top || 'Noch kein Tor'}\n${gk.last} ${gk.saves} ${gk.saves === 1 ? 'Parade' : 'Paraden'}`;
  }
}
// Wechseldialog: Spieler antippen, die passendsten Partner stehen zur Wahl. Die Uhr steht so lange.
function picker(id) {
  const m = G.m, S = m[G.user], p = S.by[id], slot = SLOTS.find(s => S.line[s] === id), close = () => { G.hold = false; $('pick').innerHTML = ''; $(`p-${id}`)?.focus({ preventScroll: true }); };
  let list;
  if (slot) list = m.bench(S).filter(x => m.free(S, x) && (x.pos === 'TW') === (slot === 'TW')).sort((a, b) => (b.pos === slot) - (a.pos === slot) || m.val(b, slot) - m.val(a, slot)).map(x => [x, slot, x.id]);
  else list = m.free(S, p) ? SLOTS.filter(s => (s === 'TW') === (p.pos === 'TW')).sort((a, b) => m.fit(p, b) - m.fit(p, a)).map(s => [S.by[S.line[s]], s, id]) : [];
  const def = slot && slot !== 'TW' && (S.duo[slot] || Object.keys(S.duo).length < 2) ? m.bench(S).filter(x => x.pos !== 'TW' && m.free(S, x) && !Object.values(S.duo).includes(x.id)).map(x => ({ p: x, gain: m.rate(x, 'def') - m.rate(p, 'def', slot) })).sort((a, b) => b.gain - a.gain).slice(0, 2) : [];
  G.hold = true;
  const title = slot ? `${esc(p.last)} (${slot}, Kraft ${Math.round(p.energy)} %) raus. Wer kommt?` : list.length ? `${esc(p.last)} (${values(p)}, Kraft ${Math.round(p.energy)} %) kommt. Für wen?` : `${esc(p.last)} ist gesperrt.`;
  $('pick').innerHTML = `<div class="ask"><h2>${title}</h2><div class="picks">${list.map(([x, s], i) => `<button id="k${i}" class="${level(x)}" style="--e:${Math.round(x.energy)}%">${esc(x.last)}, ${slot ? x.pos : s}${(slot ? x.pos : p.pos) === s ? ' <em>gelernt</em>' : ''}<span>${values(x, s)}, Kraft ${Math.round(x.energy)} %, ${x.age} J.</span></button>`).join('')}${def.length ? `<h3>Nur für die Abwehr bringen</h3>${def.map(({ p: x, gain }, i) => `<button id="kd${i}" class="${level(x)}" style="--e:${Math.round(x.energy)}%">${esc(x.last)}, ${x.pos}<span>Abwehr ${Math.round(m.rate(x, 'def'))} (${gain >= 0 ? '+' : ''}${Math.round(gain)}), ${esc(p.last)} greift weiter an</span></button>`).join('')}` : ''}<button id="kx">Abbrechen</button></div></div>`;
  def.forEach(({ p: x }, i) => { $(`kd${i}`).onclick = () => { m.setDuo(G.user, slot, x.id); close(); tactics(); squad(); redraw(); }; });
  list.forEach(([, s, sub], i) => { $(`k${i}`).onclick = () => { m.setLine(G.user, s, sub); close(); tactics(); squad(); redraw(); }; });
  $('kx').onclick = close; $(list.length ? 'k0' : 'kx').focus({ preventScroll: true });
}

const wait = (g, ms, tick) => new Promise(res => {
  let done = 0, last = performance.now();
  const step = () => {
    if (G !== g) return; // Spiel verlassen
    const now = performance.now(); if (!g.paused && !g.hold) done += Math.min(250, now - last) * g.speed; last = now;
    if (g.skip) done = ms; tick?.(Math.min(1, done / ms)); done >= ms ? res() : setTimeout(step, 40);
  }; step();
});
function ask(g, d) {
  if (g.skip) return Promise.resolve(d.ai);
  return new Promise(res => {
    $('ask').innerHTML = `<div class="ask"><h2>${esc(d.title)}</h2>${d.options.map((o, i) => `<button id="a${i}">${esc(o.label)}<span>${esc(o.hint)}</span></button>`).join('')}</div>`;
    squad();
    const end = v => { g.answer = null; if (G === g) $('ask').innerHTML = ''; res(v); };
    g.answer = end; d.options.forEach((o, i) => $(`a${i}`).onclick = () => end(o.id));
    if ($('pitch').getBoundingClientRect().top < 0) $('pitch').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}
function show(g, e, scene) {
  if (g.skip && e.type !== 'end') return;
  $('sh').textContent = e.score[0]; $('sa').textContent = e.score[1]; $('clock').textContent = clock(e.t); toBtn();
  for (const [id, k] of [['ph', 'home'], ['pa', 'away']]) $(id).textContent = g.m[k].pens.map(p => `2 Min. ${g.m[k].by[p.pid].last}`).join(', ');
  g.t = Math.max(g.t, e.t); react(e, scene);
}
async function loop(g) {
  const it = g.m.play(); let x = it.next();
  while (!x.done) {
    if (G !== g) return;
    const e = x.value;
    const run = async t => { const from = g.t; if (t > from) await wait(g, (t - from) / 3600 * CLOCK_MS, f => { g.t = from + (t - from) * f; if (!g.skip) $('clock').textContent = clock(g.t); }); g.t = Math.max(from, t); };
    if (e.kind === 'decision') { if (!g.skip) await run(e.t); x = it.next(await ask(g, e)); squad(); continue; }
    const tags = g.dir.judge(e), lines = tags && sceneLines(e, tags, g.m, g.bag);
    if (!g.skip) {
      const att = ['yellow', 'two', 'red'].includes(e.type) ? (e.side === 'home' ? 'away' : 'home') : e.side;
      g.att = att; if (e.half === 2 && !g.turned) { g.turned = true; setHalf(2); flash(att, g.m[att].team, 'Seitenwechsel', '2. Halbzeit', false, 2200 / g.speed); }
      drawCourt(g.m, att); ballTo(att, e.how === 'sieben' ? 'sieben' : 'RM');
      await run(e.t);
    }
    const res = ['goal', 'save', 'miss', 'block'].includes(e.type) ? e.type : null;
    if (lines && !g.skip) {
      const box = $('over'), T = g.m[e.side].team; box.className = `on ${toRight(g.att) ? 'left' : 'right'}`;
      box.innerHTML = `<div class="say"><h3>${clock(e.t)}, Spielstand ${e.before[0]}:${e.before[1]}</h3></div>`;
      for (const l of lines) {
        const p = document.createElement('p'); p.className = l.who + (l.hit ? ' hit' : ''); p.textContent = l.text; box.firstChild.append(p);
        if (l.hit) {
          if (e.type === 'goal') { const h = box.querySelector('h3'); h.textContent = `TOR ${T.short} ${e.score[0]}:${e.score[1]}`; h.className = 'tor'; h.style.background = lk(e.side).color; h.style.color = lk(e.side).ink; } if (res) ballTo(e.side, null, res); show(g, e, true); } else if (l.who === 'R' && e.p && res) ballTo(e.side, e.how === 'sieben' ? 'sieben' : e.slot);
        await wait(g, lineMs(l.text));
        if (G !== g) return;
      }
      box.className = ''; box.innerHTML = '';
    } else if (!g.skip) { if (res) ballTo(e.side, null, res); show(g, e); }
    if (G !== g) return;
    const text = tickerLine(e, g.m);
    if (lines) g.scenes.push({ e, text });
    if (!g.skip) {
      const li = document.createElement('li'); li.className = lines ? 'scene' : e.type === 'goal' ? 'goal' : '';
      for (const s of [clock(e.t), e.type === 'goal' ? `${e.score[0]}:${e.score[1]}` : '', text]) { const n = document.createElement('span'); n.textContent = s; li.append(n); }
      $('tick').prepend(li);
      if (lines) { const n = document.createElement('span'); n.className = 'full'; n.textContent = lines.map(l => l.text).join(' '); li.append(n); }
      const f = document.activeElement?.id; squad(); if (f && /^(p|sug|q)-/.test(f)) $(f)?.focus({ preventScroll: true });
      if (e.type === 'end') await wait(g, 1500);
    }
    x = it.next();
  }
  if (G === g) report(g);
}

// ---------- Nachbericht ----------
function report(g) {
  const m = g.m, H = m.home, A = m.away, n = headline(m); g.c?.done(m, n); // erst verbuchen und sichern, dann zeigen
  const S = m[g.user], pct = v => Math.round(v * 100);
  const total = X => X.players.reduce((s, p) => s + p.faced, 0) || 1;
  const stats = [['Wurfquote in Prozent', pct(H.score / (H.st.shots || 1)), pct(A.score / (A.st.shots || 1))], ['Paraden', H.st.saves, A.st.saves], ['Paradenquote in Prozent', pct(H.st.saves / total(H)), pct(A.st.saves / total(A))], ['Ballverluste', H.st.turnovers, A.st.turnovers], ['Gegenstoßtore', H.st.konter, A.st.konter], ['Tore in Überzahl', H.st.power, A.st.power], ['Zeitstrafen', H.st.two, A.st.two]];
  const rows = S.players.map(p => [p, grade(p)]).filter(x => x[1]).sort((a, b) => a[1] - b[1]);
  const young = S.players.filter(p => p.age <= 20 && p.sec >= 60).sort((a, b) => b.sec - a.sec);
  app.innerHTML = `${head(m, `<strong>${H.score}:${A.score}</strong><span>Endstand</span>`).replace(' live', '')}
    <div class="in"><article class="paper"><div class="mast"><span>Hallen-Echo</span><span>Montagsausgabe</span></div><h1>${esc(n.title)}</h1><p>${esc(n.lead)}</p><p>„${esc(n.quote)}“ (der Trainer von ${esc(S.team.short)} nach dem Spiel)</p></article>
    <div class="bar" style="border:0">${g.c ? '<button id="on" class="main">Weiter zur Zeitung</button>' : '<button id="again">Noch einmal</button><button id="back">Rückspiel</button><button id="other" class="main">Zum Startbildschirm</button>'}</div>
    <div class="cols"><section><div class="sec"><h3>Statistik</h3>${stats.map(([l, a, b]) => `<div class="stat"><b>${a}</b><div>${l}<i><i style="width:${a + b ? a / (a + b) * 100 : 50}%"></i></i></div><b>${b}</b></div>`).join('')}</div>
    <div class="sec"><h3>Was deine Taktik gebracht hat</h3>${OPTS.map(([k, l]) => `<div class="fx"><b>${l}</b>${fxRows(m.log, g.user, k)}</div>`).join('')}</div><div class="sec"><h3>Szenen des Spiels</h3><ul class="tick">${g.scenes.map(({ e, text }) => `<li><span>${clock(e.t)}</span><span>${e.score[0]}:${e.score[1]}</span><span>${esc(text)}</span></li>`).join('')}</ul></div></section>
    <section class="sec"><h3>Noten ${esc(S.team.short)}</h3><table><thead><tr><th>Spieler</th><th>Tore/Würfe</th><th>Minuten</th><th>Note</th></tr></thead><tbody>${rows.map(([p, v]) => `<tr><td>${esc(p.last)}, ${p.pos}, ${p.age}</td><td>${p.pos === 'TW' ? `${p.saves}/${p.faced} geh.` : `${p.goals}/${p.shots}`}</td><td>${Math.round(p.sec / 60)}</td><td><b>${String(v).replace('.', ',')}</b></td></tr>`).join('')}</tbody></table><p class="note" style="margin-top:10px">${young.length ? `Spielpraxis für Talente bis 20 Jahre: ${young.map(p => `${esc(p.last)} (${p.age}) ${Math.round(p.sec / 60)} Minuten`).join(', ')}.` : 'Kein Talent bis 20 Jahre hat heute gespielt.'}</p></section></div></div>`;
  window.scrollTo(0, 0);
  if (g.c) { $('on').onclick = () => { G = null; g.c.back('zeitung'); }; return; }
  $('again').onclick = () => prep(H.team, A.team, g.user);
  $('back').onclick = () => prep(A.team, H.team, g.user === 'home' ? 'away' : 'home');
  $('other').onclick = start;
}

try {
  const r = await fetch('data/teams.json'); if (!r.ok) throw new Error(r.status);
  raw = await r.json(); teams = raw; const ready = () => { refresh(); if ($('home')) start(); }; save.init(ready); clubs.init(ready); refresh(); start();
} catch (e) { app.innerHTML = `<p class="wait">Die Teamdaten konnten nicht geladen werden. Lade die Seite bitte neu.</p>`; console.error(e); }
