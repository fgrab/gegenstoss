// Vereinsgründung und Editor. Beide nutzen dieselben Felder für Name, Wappen und Trikot.
import { crest, jersey, kitOf, picOf, SHAPES, PATS, SYMS, KITS } from './crest.js';
import { shrink, setPic, exportPics, importPics, saveFile, INFO, ACCEPT } from './pics.js';
import { cleanClub, clean, parseList, applyTo } from './clubs.js';
import { strength, makeClub, SQUAD, DIFF, leagueName, STAFFEL, keyOf } from './season.js';
import * as O from './geo.js';
import { save, clubs } from './save.js';
import { dist } from './travel.js';
import { app as stage, id as $, esc } from './stage.js';

const toTop = () => { stage.className = 'v-form'; stage.scrollTop = 0; };
const top = (h, p, back) => `<div class="top hub"><div class="in"><div class="hd"><div><h1>${h}</h1><p>${p}</p></div><button id="back">${back}</button></div></div></div>`;
const field = (k, l, v, max) => `<label class="fld"><span>${l}</span><input id="f-${k}" data-f="${k}" value="${esc(v)}" maxlength="${max}" autocomplete="off"></label>`;
const color = (k, l, v) => `<label class="fld col"><span>${l}</span><input type="color" id="f-${k}" data-f="${k}" value="${esc(v)}"></label>`;
const choice = (k, l, o, cur) => `<div class="fld"><span>${l}</span><div class="seg" role="group" aria-label="${l}">${Object.entries(o).map(([v, n]) => `<button type="button" id="c-${k}-${v}" data-c="${k}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div></div>`;
// Standort: Stadt auswählen oder auf die Karte tippen
const where = g => `Region ${O.town(g)}, das passt zur Staffel ${STAFFEL[O.near(g)]}.`, pin = g => { const [x, y] = O.xy(g); return `<circle class="wir" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>`; };
const placeForm = (t, hint) => `<h2>Standort</h2><p class="note">${hint}</p><div class="standort"><svg id="land" class="karte" viewBox="0 0 ${O.W} ${O.H}" aria-hidden="true">${O.land}<g id="pin">${pin(t.geo)}</g></svg><div><label class="fld"><span>In der Nähe von</span><select id="f-city">${Object.keys(O.CITY).map(c => `<option ${c === O.town(t.geo) ? 'selected' : ''}>${c}</option>`).join('')}</select></label><p id="wo" role="status">${where(t.geo)}</p></div></div>`;
function bindPlace(t, changed) {
  const set = g => { t.geo = g; $('pin').innerHTML = pin(g); $('wo').textContent = where(g); $('f-city').value = O.town(g); changed(); };
  $('f-city').onchange = e => set([...O.CITY[e.target.value]]);
  $('land').onclick = e => { const b = $('land').getBoundingClientRect(), g = O.back((e.clientX - b.left) / b.width * O.W, (e.clientY - b.top) / b.height * O.H); if (O.inside(g)) set(g); };
}
// Erzrivalen: Die Auswahl ist nach Entfernung sortiert. Ein Eintrag zählt für beide Vereine.
const foeForm = (t, all) => {
  const L = all.filter(x => x.id !== t.id).map(x => [x, dist(t, x)]).sort((a, b) => a[1] - b[1]), by = L.filter(([x]) => x.erz?.includes(t.id)).map(([x]) => esc(x.short));
  const sel = i => `<label class="fld"><span>${i + 1}. Erzrivale</span><select id="f-erz${i}" data-erz><option value="">Keiner</option>${L.map(([x, d]) => `<option value="${esc(x.id)}" ${t.erz?.[i] === x.id ? 'selected' : ''}>${esc(x.short)}, ${Math.round(d)} km</option>`).join('')}</select></label>`;
  return `<h2>Erzrivalen</h2><p class="note">Spiele gegen Erzrivalen sind große Derbys, egal wie weit der Weg ist. Ein Eintrag gilt für beide Vereine. Ohne Eintrag ist es der nächste Nachbar in der Liga, wenn ihr auch für ihn der nächste seid.</p><div class="form">${sel(0)}${sel(1)}</div>${by.length ? `<p class="note">${by.join(', ')} ${by.length > 1 ? 'haben' : 'hat'} diesen Verein schon als Erzrivalen eingetragen.</p>` : ''}`;
};
const picture = t => `<div class="look">${crest(t)}${jersey(t, 7, '', true)}<b>${esc(t.name || 'Dein Verein')}</b><span>${esc(t.hall || '')}</span></div>`;
function lookForm(t, own) {
  const k = kitOf(t), c = { shape: 'schild', pat: 'uni', sym: '', ...t.crest };
  return `<div class="form">${field('name', 'Vereinsname', t.name, 28)}${field('short', 'Kurzname', t.short, 13)}${field('hall', 'Halle', t.hall, 32)}${own ? '' : field('coach', 'Trainer', t.coach, 28)}${own ? '' : field('style', 'Beschreibung', t.style, 90)}</div>
    <h2>Wappen</h2><div class="fld upl"><input type="file" id="f-pic" accept="${ACCEPT}" hidden><button type="button" id="pic-up">Eigenes Bild hochladen</button><button type="button" id="pic-x" ${picOf(t) ? '' : 'hidden'}>Bild entfernen</button><p class="note">${INFO}</p><p id="picmsg" class="note warn" role="alert"></p></div><div id="bau" ${picOf(t) ? 'hidden' : ''}><p class="note">Oder aus Bausteinen:</p>${choice('shape', 'Form', SHAPES, c.shape)}${choice('pat', 'Muster', PATS, c.pat)}${choice('sym', 'Zeichen', SYMS, c.sym)}</div><h2>Vereinsfarben</h2><div class="form cols2">${color('color', 'Hauptfarbe', t.color)}${color('ink', 'Zweitfarbe', t.ink)}</div>
    <h2>Trikot</h2><div class="form cols2">${color('kita', 'Trikotfarbe', k.a)}${color('kitb', 'Akzent und Nummer', k.b)}${color('kith', 'Hose', k.h)}</div>${choice('kit', 'Muster', KITS, k.pat)}`;
}
// Bindet die Felder an t und meldet jede Änderung; gezeichnet wird nur das Bild neu, damit der Cursor stehen bleibt
function bind(root, t, changed) {
  t.crest = { shape: 'schild', pat: 'uni', sym: '', ...t.crest }; t.kit = kitOf(t); let same = [t.kit.a === t.color, t.kit.b === t.ink];
  const show = () => { $('pic').innerHTML = picture(t); changed(); }, swap = p => { t.pic = p; $('pic-x').hidden = $('bau').hidden = !!p; $('pic-x').hidden = !p; show(); };
  $('pic-up').onclick = () => $('f-pic').click(); $('pic-x').onclick = () => swap(null);
  $('f-pic').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('picmsg').classList.add('warn'); $('picmsg').textContent = 'Das Bild wird verkleinert …'; try { const x = await shrink(f); if (!$('picmsg')) return; $('picmsg').textContent = x.note; $('picmsg').classList.remove('warn'); swap(x.url); } catch (err) { if ($('picmsg')) $('picmsg').textContent = err.message; } };
  root.addEventListener('input', e => {
    const f = e.target.dataset?.f; if (!f) return; const v = e.target.value;
    if (f === 'kita') { t.kit.a = v; same[0] = false; } else if (f === 'kitb') { t.kit.b = v; same[1] = false; } else if (f === 'kith') t.kit.h = v; else t[f] = v;
    if (f === 'color' && same[0]) $('f-kita').value = t.kit.a = v; if (f === 'ink' && same[1]) $('f-kitb').value = t.kit.b = v; show();
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const { c, v } = b.dataset; if (c === 'kit') t.kit.pat = v; else if (['shape', 'pat', 'sym'].includes(c)) t.crest[c] = v; else return;
    b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); show();
  });
}

// ---------- Verein gründen ----------
export function found({ app, back, done }) {
  const t = { name: '', short: '', hall: '', color: '#e0561f', ink: '#ffffff', crest: { shape: 'schild', pat: 'uni', sym: 'blitz' }, geo: [...O.CITY.Kassel] }, w = { squad: 'mix', diff: 'normal' }; let auto = true;
  const more = (k, l, o) => `<h2>${l}</h2><div class="teams">${Object.entries(o).map(([v, x]) => `<button type="button" class="plainb" id="w-${v}" data-w="${k}" data-v="${v}" aria-pressed="${w[k] === v}"><b>${x.name}</b><span>${x.text}</span></button>`).join('')}</div>`;
  app.innerHTML = `${top('Verein gründen', 'Du beginnst in der 3. Liga. Die ersten zwei jeder Staffel spielen um den Aufstieg.', 'Abbrechen')}<div class="in pad found"><div id="pic" class="pic">${picture(t)}</div><div id="form">${lookForm(t, true)}${placeForm(t, 'Dein Ort entscheidet, in welcher Staffel der 3. Liga du beginnst.')}${more('squad', 'Mannschaft', SQUAD)}${more('diff', 'Schwierigkeit', DIFF)}<p id="msg" class="coach" role="alert" hidden></p><button id="go" class="main big">Verein gründen</button><p class="note">Aussehen und Namen kannst du später unter „Verein“ ändern.</p></div></div>`;
  toTop(); bind($('form'), t, () => {}); bindPlace(t, () => {});
  $('f-name').addEventListener('input', e => { $('msg').hidden = true; if (auto) { const v = e.target.value.trim(), p = v.split(/\s+/); const w = p.length > 1 && p[0].length <= 4 ? p.slice(1).join(' ') : v; t.short = (w.length > 13 ? p.at(-1) : w).slice(0, 13).trim(); $('f-short').value = t.short; } });
  $('f-short').addEventListener('input', () => { auto = false; });
  $('form').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b) return; w[b.dataset.w] = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('back').onclick = back;
  const say = m => { $('msg').hidden = false; $('msg').textContent = m; };
  $('go').onclick = () => {
    if (!t.name.trim()) { say('Dein Verein braucht noch einen Namen.'); $('f-name').focus(); return; }
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, raw = makeClub({ color: t.color, ink: t.ink }, w.squad, seed), name = t.name.trim();
    if (t.pic) setPic(raw.id, t.pic);
    done(cleanClub({ ...t, players: null }, { ...raw, name, short: t.short.trim() || name.slice(0, 13), hall: t.hall.trim() || `${t.short.trim() || name}-Halle`.slice(0, 32) }), w.diff, seed);
  };
}

// ---------- Editor ----------
// own: nur der eigene Verein der laufenden Saison; sonst der ganze Datensatz
const table = (t, full) => `<div class="ptab"><table><thead><tr><th>Pos.</th><th>Nr.</th><th>Vorname</th><th>Nachname</th>${full ? '<th>Alter</th><th>Angriff</th><th>Abwehr</th>' : ''}</tr></thead><tbody>${t.players.map((p, i) => { const inp = (k, w, type = 'text', a = '') => `<input data-p="${i}" data-k="${k}" value="${esc(p[k])}" ${type === 'number' ? 'type="number" inputmode="numeric"' : `maxlength="${k === 'last' ? 20 : 18}"`} style="width:${w}" aria-label="${{ nr: 'Nummer', name: 'Vorname', last: 'Nachname', age: 'Alter', att: 'Angriff', def: 'Abwehr', gk: 'Torwart' }[k]} ${esc(p.last)}" ${a}>`; return `<tr><td><b>${p.pos}</b></td><td>${inp('nr', '4.2em', 'number', 'min="1" max="99"')}</td><td>${inp('name', '8em')}</td><td>${inp('last', '10em')}</td>${full ? `<td>${inp('age', '4.2em', 'number', 'min="16" max="42"')}</td>${p.pos === 'TW' ? `<td colspan="2">${inp('gk', '4.2em', 'number', 'min="36" max="97"')} Torwart</td>` : `<td>${inp('att', '4.2em', 'number', 'min="36" max="97"')}</td><td>${inp('def', '4.2em', 'number', 'min="36" max="97"')}</td>`}` : ''}</tr>`; }).join('')}</tbody></table></div>`;
function clubForm({ app, t, all, full, title, sub, back, store, reset }) {
  const d = JSON.parse(JSON.stringify(t)); let dirty = false, leave = false;
  const draw = () => {
    app.innerHTML = `${top(title, sub, 'Zurück')}<div class="in pad found"><div id="pic" class="pic">${picture(d)}</div><div id="form">${lookForm(d, !full)}${placeForm(d, 'Danach werden die vier Staffeln der 3. Liga jeden Sommer eingeteilt. Eine Änderung wirkt beim nächsten Saisonwechsel.')}
      ${foeForm(d, all)}
      <h2>Spieler</h2>${table(d, full)}<details><summary>Kaderliste einfügen</summary><p class="note">Je Zeile ein Spieler, zum Beispiel „RL 23 Max Beispiel 27“. Position, Nummer und Alter kannst du weglassen. Positionen: 2 TW, 2 LA, 3 RL, 2 RM, 2 RR, 2 RA, 3 KR.</p><textarea id="list" rows="8" aria-label="Kaderliste"></textarea><button type="button" id="read">Übernehmen</button></details>
      <p id="msg" class="coach" role="status" hidden></p><div class="seg acts"><button type="button" id="ok" class="main big">Speichern</button>${reset ? '<button type="button" id="reset">Auf Original zurücksetzen</button>' : ''}</div></div></div>`;
    bind($('form'), d, () => { dirty = true; }); bindPlace(d, () => { dirty = true; });
    app.querySelectorAll('[data-erz]').forEach(x => x.onchange = () => { d.erz = [...new Set([0, 1].map(i => $(`f-erz${i}`).value).filter(Boolean))]; dirty = true; });
    $('form').addEventListener('input', e => { const { p, k } = e.target.dataset; if (k) { d.players[p][k] = e.target.value; dirty = true; } });
    $('read').onclick = () => { const r = parseList($('list').value, cleanClub(d, t, full).players); d.players = r.players.map((p, i) => (full ? p : { ...p, age: t.players[i].age })); dirty = r.count > 0; draw(); say(`${r.count} Spieler übernommen${r.extra ? `, ${r.extra} Zeilen passten auf keine freie Position` : ''}. Noch nicht gespeichert.`); };
    $('ok').onclick = () => { if (d.pic !== undefined) setPic(t.id, d.pic); delete d.pic; store(cleanClub(d, t, full)); back(); };
    $('back').onclick = () => { if (dirty && !leave) { leave = true; say('Du hast ungespeicherte Änderungen. Noch einmal „Zurück“ verwirft sie.'); return; } back(); };
    if (reset) $('reset').onclick = () => { reset(); back(); };
  };
  const say = m => { $('msg').hidden = false; $('msg').textContent = m; $('msg').scrollIntoView({ block: 'nearest' }); };
  draw(); toTop();
}
export function editOwn({ app, S, me, back }) {
  clubForm({ app, t: me, all: [S, ...(S.others || [])].flatMap(g => g.teams), full: false, title: 'Mein Verein', sub: 'Name, Wappen, Trikot, Standort, Erzrivalen und Spielernamen', back, store(x) { Object.assign(me, x); S.rev++; save.put(S); } });
}
export function editor({ app, raw, teams, refresh, back }) {
  let key = '1'; const LK = ['1', '2', '30', '31', '32', '33', '4'], lvl = () => +key[0], data = () => clubs.current || { v: 1, leagues: [1, 2, 3].map(l => leagueName({ level: l })), teams: {} };
  const commit = d => { clubs.put(d); refresh(); for (const { n, S } of save.list()) if (S) { applyTo(S, d); save.write(n, S); } };
  const draw = m => {
    const d = data(), T = teams();
    app.innerHTML = `${top('Editor', 'Vereine, Wappen, Spieler und Ligen', 'Zurück')}<div class="in pad"><p>Namen, Farben und Nummern gelten sofort, auch in allen deinen Spielständen. Alter und Stärken gelten erst, wenn du ein neues Spiel beginnst.</p>${m ? `<p class="coach" role="status" style="margin-top:12px">${esc(m)}</p>` : ''}
      <div class="seg" role="group" aria-label="Liga" style="margin:16px 0">${LK.map(k => `<button id="l-${k}" data-l="${k}" aria-pressed="${key === k}">${k === '4' ? 'Nachrücker' : esc(k[1] ? `${d.leagues[2].length < 9 ? d.leagues[2] : '3. Liga'} ${STAFFEL[k[1]]}` : d.leagues[k - 1])}</button>`).join('')}</div>
      ${lvl() < 4 ? `<div class="form"><label class="fld"><span>Name dieser Liga${lvl() === 3 ? ', für alle vier Staffeln' : ''}</span><input id="lname" maxlength="24" value="${esc(d.leagues[lvl() - 1])}"></label></div>` : '<p class="note">Diese Vereine spielen unterhalb der 3. Liga. Sie rücken nach, wenn dort jemand absteigt.</p>'}
      <div class="teams">${T.filter(t => keyOf(t) === key).map(t => `<button id="e-${esc(t.id)}" data-e="${esc(t.id)}">${crest(t)}<b>${esc(t.name)}</b><span>${d.teams[t.id] || picOf(t) ? 'Bearbeitet' : 'Original'}, Stärke ${strength(t)}</span></button>`).join('')}</div>
      <h2>Sichern und weitergeben</h2><p class="note">Die Datei enthält alle ${raw.length} Vereine mit Spielern, Farben, Liganamen und hochgeladenen Wappen. Du kannst sie auch am Computer mit einem Texteditor bearbeiten und wieder hochladen. Dein Spielstand steckt nicht darin.</p>
      <div class="seg acts"><button id="out" class="main">Datei herunterladen</button><button id="up">Datei hochladen</button><input type="file" id="inf" accept=".json,application/json" hidden></div><div id="ask" class="coach" hidden></div>
      <details><summary>Als Text kopieren oder einfügen</summary><p class="note">Falls dein Gerät keine Dateien speichern kann.</p><textarea id="io" rows="5" aria-label="Datensatz"></textarea><div class="seg acts"><button id="copy">Daten anzeigen und kopieren</button><button id="inn">Text einlesen</button></div></details></div>`;
    $('back').onclick = back;
    app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { key = b.dataset.l; draw(); });
    if ($('lname')) $('lname').onchange = e => { const x = JSON.parse(JSON.stringify(d)); x.leagues[lvl() - 1] = e.target.value; commit(clean(x, raw)); draw('Liganame gespeichert.'); };
    app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const t = T.find(x => x.id === b.dataset.e), had = !!d.teams[t.id] || !!picOf(t);
      const put = x => { const n = JSON.parse(JSON.stringify(data())); n.teams[t.id] = x; commit(clean(n, raw)); };
      clubForm({ app, t, all: T, full: true, title: 'Verein bearbeiten', sub: esc(lvl() < 4 ? leagueName(d, lvl(), t.st) : 'Nachrücker'), back: () => draw(), store: put, reset: had ? () => { put(raw.find(x => x.id === t.id)); const n = JSON.parse(JSON.stringify(data())); delete n.teams[t.id]; clubs.put(n); refresh(); setPic(t.id, null); } : null }); });
    const pack = () => JSON.stringify({ format: 'gegenstoss-vereine', v: 1, leagues: d.leagues, teams: Object.fromEntries(T.map(({ id, level, st, cap, players, pic, ...t }) => [id, { ...t, players: players.map(({ id, pos, nr, name, last, age, att, def, gk }) => (pos === 'TW' ? { id, pos, nr, name, last, age, gk } : { id, pos, nr, name, last, age, att, def })) }])), wappen: exportPics(T.map(t => t.id)) }, null, 1);
    const read = txt => { // erst prüfen und zeigen, was drinsteckt, dann nach Rückfrage ersetzen
      const box = $('ask'), tell = m => { box.hidden = false; box.textContent = m; box.scrollIntoView({ block: 'nearest' }); }; let x; try { x = JSON.parse(txt); } catch { return tell('Das ist keine vollständige Gegenstoß-Datei. Es wurde nichts geändert.'); }
      if (!x?.teams || typeof x.teams !== 'object') return tell('In der Datei stehen keine Vereine. Es wurde nichts geändert.');
      const c = clean(x, raw), n = Object.keys(c.teams).length, w = Object.keys(x.wappen || {}).filter(id => raw.some(t => t.id === id)).length; box.hidden = false;
      box.innerHTML = `<p>Gefunden: <b>${n}</b> ${n === 1 ? 'geänderter Verein' : 'geänderte Vereine'} und <b>${w}</b> ${w === 1 ? 'eigenes Wappen' : 'eigene Wappen'}. Deine bisherigen Änderungen im Editor werden ersetzt.</p><div class="seg acts"><button id="yes" class="main">Übernehmen</button><button id="no">Abbrechen</button></div>`; box.scrollIntoView({ block: 'nearest' });
      $('no').onclick = () => { box.hidden = true; }; $('yes').onclick = async () => { $('yes').disabled = true; const bad = await importPics(x.wappen || {}, raw.map(t => t.id)); commit(c); draw(`Übernommen: ${n} ${n === 1 ? 'Verein' : 'Vereine'} und ${w - bad} Wappen.${bad ? ` ${bad} Bilder waren nicht lesbar.` : ''}`); stage.scrollTop = 0; };
    };
    $('out').onclick = async () => { const m = await saveFile('gegenstoss-vereine.json', pack()); if ($('out') && m) $('out').textContent = m; };
    $('up').onclick = () => $('inf').click(); $('inf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) read(f.size > 2e7 ? '' : await f.text()); };
    $('copy').onclick = async () => { const io = $('io'); io.value = pack(); io.select(); let ok = false; try { await navigator.clipboard.writeText(io.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch { /* von Hand kopieren */ } } $('copy').textContent = ok ? 'Kopiert' : 'Text ist markiert, bitte kopieren'; };
    $('inn').onclick = () => read($('io').value);
  };
  draw(); toTop();
}
