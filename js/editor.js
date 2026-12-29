// Vereinsgründung und Editor. Beide nutzen dieselben Felder für Name, Wappen und Trikot.
import { crest, jersey, kitOf, SHAPES, PATS, SYMS, KITS } from './crest.js';
import { cleanClub, clean, parseList, applyTo } from './clubs.js';
import { strength, makeClub, SQUAD, DIFF, leagueName } from './season.js';
import { save, clubs } from './save.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const top = (h, p, back) => `<div class="top hub"><div class="in"><div class="hd"><div><h1>${h}</h1><p>${p}</p></div><button id="back">${back}</button></div></div></div>`;
const field = (k, l, v, max) => `<label class="fld"><span>${l}</span><input id="f-${k}" data-f="${k}" value="${esc(v)}" maxlength="${max}" autocomplete="off"></label>`;
const color = (k, l, v) => `<label class="fld col"><span>${l}</span><input type="color" id="f-${k}" data-f="${k}" value="${esc(v)}"></label>`;
const choice = (k, l, o, cur) => `<div class="fld"><span>${l}</span><div class="seg" role="group" aria-label="${l}">${Object.entries(o).map(([v, n]) => `<button type="button" id="c-${k}-${v}" data-c="${k}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div></div>`;
const picture = t => `<div class="look">${crest(t)}${jersey(t)}<b>${esc(t.name || 'Dein Verein')}</b><span>${esc(t.hall || '')}</span></div>`;
function lookForm(t, own) {
  const k = kitOf(t), c = { shape: 'schild', pat: 'uni', sym: '', ...t.crest };
  return `<div class="form">${field('name', 'Vereinsname', t.name, 28)}${field('short', 'Kurzname', t.short, 13)}${field('hall', 'Halle', t.hall, 32)}${own ? '' : field('coach', 'Trainer', t.coach, 28)}${own ? '' : field('style', 'Beschreibung', t.style, 90)}</div>
    <h2>Wappen</h2><div class="form cols2">${color('color', 'Hauptfarbe', t.color)}${color('ink', 'Zweitfarbe', t.ink)}</div>${choice('shape', 'Form', SHAPES, c.shape)}${choice('pat', 'Muster', PATS, c.pat)}${choice('sym', 'Zeichen', SYMS, c.sym)}
    <h2>Trikot</h2><div class="form cols2">${color('kita', 'Trikotfarbe', k.a)}${color('kitb', 'Akzent und Nummer', k.b)}</div>${choice('kit', 'Muster', KITS, k.pat)}`;
}
// Bindet die Felder an t und meldet jede Änderung; gezeichnet wird nur das Bild neu, damit der Cursor stehen bleibt
function bind(root, t, changed) {
  t.crest = { shape: 'schild', pat: 'uni', sym: '', ...t.crest }; t.kit = kitOf(t); let same = [t.kit.a === t.color, t.kit.b === t.ink];
  const show = () => { $('pic').innerHTML = picture(t); changed(); };
  root.addEventListener('input', e => {
    const f = e.target.dataset?.f; if (!f) return; const v = e.target.value;
    if (f === 'kita') { t.kit.a = v; same[0] = false; } else if (f === 'kitb') { t.kit.b = v; same[1] = false; } else t[f] = v;
    if (f === 'color' && same[0]) $('f-kita').value = t.kit.a = v; if (f === 'ink' && same[1]) $('f-kitb').value = t.kit.b = v; show();
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const { c, v } = b.dataset; if (c === 'kit') t.kit.pat = v; else if (['shape', 'pat', 'sym'].includes(c)) t.crest[c] = v; else return;
    b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); show();
  });
}

// ---------- Verein gründen ----------
export function found({ app, back, done, old }) {
  const t = { name: '', short: '', hall: '', color: '#e0561f', ink: '#ffffff', crest: { shape: 'schild', pat: 'uni', sym: 'blitz' } }, w = { squad: 'mix', diff: 'normal' }; let auto = true, sure = false;
  const more = (k, l, o) => `<h2>${l}</h2><div class="teams">${Object.entries(o).map(([v, x]) => `<button type="button" class="plainb" id="w-${v}" data-w="${k}" data-v="${v}" aria-pressed="${w[k] === v}"><b>${x.name}</b><span>${x.text}</span></button>`).join('')}</div>`;
  app.innerHTML = `${top('Verein gründen', 'Du beginnst in der untersten von drei Ligen. Die ersten zwei steigen auf.', 'Abbrechen')}<div class="in pad found"><div id="pic" class="pic">${picture(t)}</div><div id="form">${lookForm(t, true)}${more('squad', 'Mannschaft', SQUAD)}${more('diff', 'Schwierigkeit', DIFF)}<p id="msg" class="coach" role="alert" hidden></p><button id="go" class="main big">Verein gründen</button><p class="note">Alles außer der Schwierigkeit kannst du später im Büro ändern.</p></div></div>`;
  window.scrollTo(0, 0); bind($('form'), t, () => {});
  $('f-name').addEventListener('input', e => { if (!sure) $('msg').hidden = true; if (auto) { const v = e.target.value.trim(), p = v.split(/\s+/); const w = p.length > 1 && p[0].length <= 4 ? p.slice(1).join(' ') : v; t.short = (w.length > 13 ? p.at(-1) : w).slice(0, 13).trim(); $('f-short').value = t.short; } });
  $('f-short').addEventListener('input', () => { auto = false; });
  $('form').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; w[b.dataset.w] = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('back').onclick = back;
  const say = m => { $('msg').hidden = false; $('msg').textContent = m; };
  $('go').onclick = () => {
    if (!t.name.trim()) { say('Dein Verein braucht noch einen Namen.'); $('f-name').focus(); return; }
    if (old && !sure) { sure = true; say(`Deine laufende Saison mit ${old} geht dabei verloren.`); $('go').textContent = 'Ja, neu beginnen'; return; }
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, raw = makeClub({ color: t.color, ink: t.ink }, w.squad, seed), name = t.name.trim();
    done(cleanClub({ ...t, players: null }, { ...raw, name, short: t.short.trim() || name.slice(0, 13), hall: t.hall.trim() || `${t.short.trim() || name}-Halle`.slice(0, 32) }), w.diff, seed);
  };
}

// ---------- Editor ----------
// own: nur der eigene Verein der laufenden Saison; sonst der ganze Datensatz
const table = (t, full) => `<div class="ptab"><table><thead><tr><th>Pos.</th><th>Nr.</th><th>Vorname</th><th>Nachname</th>${full ? '<th>Alter</th><th>Angriff</th><th>Abwehr</th>' : ''}</tr></thead><tbody>${t.players.map((p, i) => { const inp = (k, w, type = 'text', a = '') => `<input data-p="${i}" data-k="${k}" value="${esc(p[k])}" ${type === 'number' ? 'type="number" inputmode="numeric"' : `maxlength="${k === 'last' ? 20 : 18}"`} style="width:${w}" aria-label="${{ nr: 'Nummer', name: 'Vorname', last: 'Nachname', age: 'Alter', att: 'Angriff', def: 'Abwehr', gk: 'Torwart' }[k]} ${esc(p.last)}" ${a}>`; return `<tr><td><b>${p.pos}</b></td><td>${inp('nr', '4.2em', 'number', 'min="1" max="99"')}</td><td>${inp('name', '8em')}</td><td>${inp('last', '10em')}</td>${full ? `<td>${inp('age', '4.2em', 'number', 'min="16" max="42"')}</td>${p.pos === 'TW' ? `<td colspan="2">${inp('gk', '4.2em', 'number', 'min="36" max="97"')} Torwart</td>` : `<td>${inp('att', '4.2em', 'number', 'min="36" max="97"')}</td><td>${inp('def', '4.2em', 'number', 'min="36" max="97"')}</td>`}` : ''}</tr>`; }).join('')}</tbody></table></div>`;
function clubForm({ app, t, full, title, sub, back, store, reset }) {
  const d = JSON.parse(JSON.stringify(t)); let dirty = false, leave = false;
  const draw = () => {
    app.innerHTML = `${top(title, sub, 'Zurück')}<div class="in pad found"><div id="pic" class="pic">${picture(d)}</div><div id="form">${lookForm(d, !full)}
      <h2>Spieler</h2>${table(d, full)}<details><summary>Kaderliste einfügen</summary><p class="note">Je Zeile ein Spieler, zum Beispiel „RL 23 Max Beispiel 27“. Position, Nummer und Alter kannst du weglassen. Positionen: 2 TW, 2 LA, 3 RL, 2 RM, 2 RR, 2 RA, 3 KR.</p><textarea id="list" rows="8" aria-label="Kaderliste"></textarea><button type="button" id="read">Übernehmen</button></details>
      <p id="msg" class="coach" role="status" hidden></p><div class="seg acts"><button type="button" id="ok" class="main big">Speichern</button>${reset ? '<button type="button" id="reset">Auf Original zurücksetzen</button>' : ''}</div></div></div>`;
    bind($('form'), d, () => { dirty = true; });
    $('form').addEventListener('input', e => { const { p, k } = e.target.dataset; if (k) { d.players[p][k] = e.target.value; dirty = true; } });
    $('read').onclick = () => { const r = parseList($('list').value, cleanClub(d, t, full).players); d.players = r.players.map((p, i) => (full ? p : { ...p, age: t.players[i].age })); dirty = r.count > 0; draw(); say(`${r.count} Spieler übernommen${r.extra ? `, ${r.extra} Zeilen passten auf keine freie Position` : ''}. Noch nicht gespeichert.`); };
    $('ok').onclick = () => { store(cleanClub(d, t, full)); back(); };
    $('back').onclick = () => { if (dirty && !leave) { leave = true; say('Du hast ungespeicherte Änderungen. Noch einmal „Zurück“ verwirft sie.'); return; } back(); };
    if (reset) $('reset').onclick = () => { reset(); back(); };
  };
  const say = m => { $('msg').hidden = false; $('msg').textContent = m; $('msg').scrollIntoView({ block: 'nearest' }); };
  draw(); window.scrollTo(0, 0);
}
export function editOwn({ app, S, me, back }) {
  clubForm({ app, t: me, full: false, title: 'Mein Verein', sub: 'Name, Wappen, Trikot und Spielernamen', back, store(x) { Object.assign(me, x); S.rev++; save.put(S); } });
}
export function editor({ app, raw, teams, refresh, back }) {
  let level = 1; const data = () => clubs.current || { v: 1, leagues: [1, 2, 3].map(l => leagueName({ level: l })), teams: {} };
  const commit = d => { clubs.put(d); refresh(); const S = save.current; if (S) { applyTo(S, d); save.put(S); } };
  const draw = m => {
    const d = data(), T = teams();
    app.innerHTML = `${top('Editor', 'Vereine, Wappen, Spieler und Ligen', 'Zurück')}<div class="in pad"><p>Namen, Farben und Nummern gelten sofort, auch in deiner laufenden Saison. Alter und Stärken gelten erst, wenn du ein neues Spiel beginnst.</p>${m ? `<p class="coach" role="status" style="margin-top:12px">${esc(m)}</p>` : ''}
      <div class="seg" role="group" aria-label="Liga" style="margin:16px 0">${d.leagues.map((n, i) => `<button id="l-${i + 1}" data-l="${i + 1}" aria-pressed="${level === i + 1}">${esc(n)}</button>`).join('')}</div>
      <div class="form"><label class="fld"><span>Name dieser Liga</span><input id="lname" maxlength="24" value="${esc(d.leagues[level - 1])}"></label></div>
      <div class="teams">${T.filter(t => t.level === level).map(t => `<button id="e-${esc(t.id)}" data-e="${esc(t.id)}">${crest(t)}<b>${esc(t.name)}</b><span>${d.teams[t.id] ? 'Bearbeitet' : 'Original'}, Stärke ${strength(t)}</span></button>`).join('')}</div>
      <h2>Datensatz weitergeben</h2><p class="note">Kopiere den Text, um deine Vereine zu sichern oder weiterzugeben. Zum Einlesen fügst du ihn hier ein; deine bisherigen Änderungen werden dabei ersetzt.</p><textarea id="io" rows="5" aria-label="Datensatz"></textarea><div class="seg acts"><button id="out">Meine Daten anzeigen und kopieren</button><button id="inn">Text einlesen</button></div></div>`;
    $('back').onclick = back;
    app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { level = +b.dataset.l; draw(); });
    $('lname').onchange = e => { const x = JSON.parse(JSON.stringify(d)); x.leagues[level - 1] = e.target.value; commit(clean(x, raw)); draw('Liganame gespeichert.'); };
    app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const t = T.find(x => x.id === b.dataset.e), had = !!d.teams[t.id];
      const put = x => { const n = JSON.parse(JSON.stringify(data())); n.teams[t.id] = x; commit(clean(n, raw)); };
      clubForm({ app, t, full: true, title: 'Verein bearbeiten', sub: esc(d.leagues[level - 1]), back: () => draw(), store: put, reset: had ? () => { put(raw.find(x => x.id === t.id)); const n = JSON.parse(JSON.stringify(data())); delete n.teams[t.id]; clubs.put(n); refresh(); } : null }); });
    $('out').onclick = async () => { const io = $('io'); io.value = JSON.stringify({ leagues: d.leagues, teams: d.teams }); io.select(); let ok = false; try { await navigator.clipboard.writeText(io.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch { /* von Hand kopieren */ } } $('out').textContent = ok ? 'Kopiert' : 'Text ist markiert, bitte kopieren'; };
    $('inn').onclick = () => { let x; try { x = JSON.parse($('io').value); } catch { return draw('Der Text ist kein vollständiger Datensatz. Es wurde nichts geändert.'); } if (!x?.teams || typeof x.teams !== 'object') return draw('In dem Text stehen keine Vereine. Es wurde nichts geändert.'); const c = clean(x, raw); commit(c); draw(`Eingelesene Vereine: ${Object.keys(c.teams).length}.`); };
  };
  draw(); window.scrollTo(0, 0);
}
