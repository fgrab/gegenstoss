// Einstieg: Daten laden, Startbildschirm, Vereinswahl. Danach übernehmen office.js (Woche) und match.js (Spiel).
import { Match } from './engine.js';
import { strength, newSeason, migrate, leagueName, hallOf, DIFF, STAFFEL, keyOf } from './season.js';
import { crest } from './crest.js';
import { merge } from './clubs.js';
import { found, editor } from './editor.js';
import { slots, rescue } from './slots.js';
import { office } from './office.js';
import { playMatch } from './match.js';
import { hall, people } from './hall.js';
import { save, clubs } from './save.js';
import { initPics, loadPics } from './pics.js';
import { onLost } from './store.js';
import { sound } from './sound.js';
import { mixer, speaker } from './mixer.js';
import { app, id as $, esc, num, size, side, seg, dl, wert, clubColors, lookOf, onSize, refocus } from './stage.js';

const store = { get() { try { return JSON.parse(localStorage.getItem('hm-wahl')) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem('hm-wahl', JSON.stringify(v)); } catch { /* ohne Speicher geht es auch */ } } };
let raw, teams, here = false; // here: Startbildschirm ist zu sehen
const refresh = () => { teams = merge(raw, clubs.current); }, look = t => hallOf({ teams, level: t.level, me: null }, t);

function start() {
  here = true; sound.mood('titel'); document.onkeydown = null; onSize(null); app.onpointermove = app.onpointerdown = null; app.scrollTop = 0;
  const w = { me: 'moosach', op: 'eisenbrueck', venue: 'home', diff: 'normal', ...store.get(), l: '1' }, T = id => teams.find(t => t.id === id); if (!T(w.me)) w.me = teams[0].id;
  let mode = 'home';
  const bureau = S => { here = false; migrate(S, teams); office({ S, start }); };
  const begin = (me, seed, o) => { const S = newSeason(teams, me, seed, { ...o, leagues: clubs.current?.leagues || null }); save.use(save.free()); save.put(S); bureau(S); };
  const places = note => { here = false; slots({ base: teams, note, back: start, open: n => bureau(save.open(n)) }); return false; };
  const single = (h, a, v) => { here = false; const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0; clubColors(T(v === 'home' ? h : a)); playMatch({ m: new Match({ home: T(h), away: T(a), user: v, seed }), user: v, venue: look(T(h)), einlauf: v === 'home' ? 'klein' : null, again: () => single(h, a, v), back: () => single(a, h, v === 'home' ? 'away' : 'home'), next: start }); };
  const row = (k, t) => `<button class="tr" id="${k}-${esc(t.id)}" data-act="${k}" data-v="${esc(t.id)}" aria-pressed="${w[k] === t.id}">${crest(t)}<b>${esc(t.name)}</b><strong>${strength(t)}</strong></button>`;
  function draw(focus) {
    const old = save.current, club = old?.teams.find(t => t.id === old.me), wait = !save.known || !clubs.known, names = clubs.current?.leagues, ln = l => leagueName({ leagues: names }, l), main = mode === 'home' && club ? club : T(w.me); clubColors(main);
    const eleven = {}; for (const p of [...main.players].sort((a, b) => (b.att + b.gk) - (a.att + a.gk))) eleven[p.pos] ||= p;
    const bg = hall({ inner: mode === 'home' ? `<g transform="translate(-265 20)">${people(5, eleven, lookOf(main))}</g>` : '', day: 5, ...(mode === 'home' && club ? hallOf(old, club) : look(main)), owner: main });
    if (mode === 'home') {
      app.className = 'v-start'; app.innerHTML = `${bg}<div class="titel" id="home"><h1>Gegenstoß</h1><p>Der Handball-Manager</p></div><button class="glas laut" id="klang" data-act="ton" aria-label="Ton und Musik">${speaker()}</button><section class="glas menu">${old ? `<button id="cont" class="cont" data-act="cont" ${clubs.known ? '' : 'disabled'}>${crest(club)}<span><b>Weiterspielen</b><span>${esc(club.name)}, ${esc(leagueName(old))}, ${old.over ? 'Saison beendet' : `${old.day + 1}. Spieltag`}</span></span></button>` : ''}
        ${[['found', 'Verein gründen', 'Eigener Name, Wappen und Trikot, Start in der untersten Liga'], ['season', 'Verein übernehmen', `Einer von ${raw.filter(t => t.level < 4).length} Vereinen aus drei Ligen`], ['single', 'Einzelspiel', 'Nur ein Spiel, ohne Saison'], ['edit', 'Editor', 'Vereine, Spieler und Ligen umbenennen'], ['places', 'Spielstände', wait ? 'Laden, kopieren und sichern' : `${save.list().filter(x => x.S).length} von ${save.size} Plätzen belegt, laden und sichern`]].map(([k, n, x]) => `<button class="wahl" id="m-${k}" data-act="mode" data-v="${k}" ${wait && k !== 'single' ? 'disabled' : ''}><b>${n}</b><span>${x}</span></button>`).join('')}<p>${wait ? 'Dein Spielstand wird gesucht …' : `${esc(save.where)} Alle mitgelieferten Vereine und Spieler sind erfunden.`}</p></section>`; return refocus(focus);
    }
    if (w.op === w.me || !T(w.op)) w.op = teams.find(t => t.id !== w.me).id; const one = mode === 'single', t = T(w.me), list = (k, n) => `<div class="wahlliste"><h2>${n}</h2>${teams.filter(x => keyOf(x) === w.l && (k === 'me' || x.id !== w.me)).sort((a, b) => strength(b) - strength(a)).map(x => row(k, x)).join('')}</div>`, top = [...t.players].sort((a, b) => b.att - a.att).slice(0, 3);
    app.className = 'v-brett'; app.innerHTML = `${bg}<header class="tafel"><div class="tag"><b>${one ? 'Einzelspiel' : 'Verein übernehmen'}</b><span>${one ? 'Ein Spiel ohne Saison' : 'Deine neue Aufgabe'}</span></div><div class="led">${one ? `${side(T(w.venue === 'home' ? w.me : w.op))}<time class="in">gegen</time>${side(T(w.venue === 'home' ? w.op : w.me), 1)}` : side(t)}</div><div></div></header>
      <main class="brett"><div class="reiter" role="group" aria-label="Liga">${[['1', ln(1)], ['2', ln(2)], ...STAFFEL.map((n, i) => [`3${i}`, ln(1).length + ln(2).length > 16 ? n : `${ln(3).length < 9 ? ln(3) : '3. Liga'} ${n}`])].map(([k, n]) => `<button id="l-${k}" data-act="l" data-v="${k}" aria-pressed="${w.l === k}">${esc(n)}</button>`).join('')}</div><div class="inhalt"><div class="zwei gleich">${list('me', one ? 'Dein Team' : 'Welchen Verein übernimmst du?')}${one ? list('op', 'Dein Gegner') : `<aside class="akte"><div class="kopf">${crest(t)}<div><h1>${esc(t.name)}</h1><p>${esc(t.hall)}, ${num(t.cap)} Plätze</p></div></div><p>${esc(t.style)}</p>${dl([['Liga', esc(leagueName({ leagues: names }, t.level, t.st))], ['Stärke', strength(t)], ['Trainer', esc(t.coach)]])}<h3>Stärkste Angreifer</h3>${top.map(p => wert(`${esc(p.last)}, ${p.pos}`, Math.round(p.att), p.att)).join('')}<h3>Schwierigkeit</h3>${seg('diff', Object.fromEntries(Object.entries(DIFF).map(([k, x]) => [k, x.name])), w.diff, 'Schwierigkeit')}<p>${DIFF[w.diff].text}</p></aside>`}</div></div></main>
      <nav class="leiste"><button id="zurueck" data-act="mode" data-v="home">Zurück</button><i></i>${one ? `<button class="vor" id="venue" data-act="venue">${w.venue === 'home' ? 'Heimspiel' : 'Auswärtsspiel'} (tauschen)</button>` : ''}<button class="weiter" id="go" data-act="go"><b>${one ? 'In die Halle' : 'Übernehmen'}</b><span>${one ? esc(T(w.venue === 'home' ? w.me : w.op).hall) : esc(t.short)}</span></button></nav>`; refocus(focus);
  }
  const ACT = {
    ton() { mixer(() => here && draw('klang')); return false; }, cont: () => bureau(save.open()), me(v) { w.me = v; }, op(v) { w.op = v; }, l(v) { w.l = v; }, diff(v) { w.diff = v; }, venue() { w.venue = w.venue === 'home' ? 'away' : 'home'; },
    mode(v) { if (v === 'places') return places(); if (['found', 'season'].includes(v) && !save.free()) return places('Alle Plätze sind belegt. Lösche zuerst einen Spielstand. Du kannst ihn vorher als Datei sichern.'); mode = v; if (v === 'edit') { here = false; app.onclick = null; clubColors(T(w.me)); editor({ app, raw, teams: () => teams, refresh, back: start }); return false; } if (v === 'found') { here = false; app.onclick = null; colorsForForm(); found({ app, back: start, done: (c, diff, seed) => begin(null, seed, { club: c, diff }) }); return false; } if (v !== 'home' && keyOf(T(w.me)) !== w.l) w.l = keyOf(T(w.me)); },
    go() { store.set(w); sound.wake(); if (mode === 'single') { w.venue === 'home' ? single(w.me, w.op, 'home') : single(w.op, w.me, 'away'); return false; } begin(w.me, (Date.now() ^ (Math.random() * 1e9)) >>> 0, { diff: w.diff }); return false; },
  };
  app.onclick = e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const k = b.dataset.act; if (ACT[k](b.dataset.v) === undefined && here) draw(b.id); };
  draw();
}
// Konnte ein Stand nirgends abgelegt werden, steht das deutlich am oberen Rand
onLost(l => { document.getElementById('verlust')?.remove(); if (!l.length) return; const pic = l.every(k => k === 'hm-wappen'), d = document.createElement('div'); d.id = 'verlust'; d.setAttribute('role', 'alert');
  d.innerHTML = `<p><b>${pic ? 'Die Wappen werden nicht gespeichert.' : 'Dein Spielstand wird gerade nicht gespeichert.'}</b> Der Speicher des Browsers ist voll oder gesperrt.${pic ? '' : ' Sichere ihn jetzt als Datei, bevor du die Seite schließt.'}</p>${pic ? '' : '<button>Datei sichern</button>'}`; const b = d.querySelector('button'); if (b) b.onclick = async () => { b.textContent = await rescue(); }; document.body.append(d); });
// Als eigene Webseite lässt sich das Spiel auf den Startbildschirm eines Tablets legen
if (!globalThis.claude?.use) for (const [t, a] of [['link', { rel: 'manifest', href: 'app/manifest.json' }], ['link', { rel: 'icon', href: 'app/icon-192.png' }], ['link', { rel: 'apple-touch-icon', href: 'app/icon-180.png' }], ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }], ['meta', { name: 'apple-mobile-web-app-title', content: 'Gegenstoß' }]]) document.head.append(Object.assign(document.createElement(t), a));
const colorsForForm = () => clubColors({ color: '#d9391f', ink: '#ffffff' });

try {
  size(); const r = await fetch('data/teams.json'); if (!r.ok) throw new Error(r.status);
  raw = await r.json(); teams = raw; await loadPics(); const ready = () => { refresh(); if (here && $('home')) start(); }; save.init(ready); clubs.init(ready); initPics(() => { if (here && $('home')) start(); }); refresh(); start(); size();
} catch (e) { app.innerHTML = '<p class="wait">Die Teamdaten konnten nicht geladen werden. Lade die Seite bitte neu.</p>'; console.error(e); }
