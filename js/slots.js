// Spielstände: vier Speicherplätze, Kopien und Sicherung als Datei
import { leagueName, migrate, mine, table, userMatch } from './season.js';
import { ensure, season } from './calendar.js';
import { save, valid, pack } from './save.js';
import { exportPics, setPic, saveFile, goodPic } from './pics.js';
import { crest } from './crest.js';
import { app, id as $, esc, eur, clubColors } from './stage.js';
const FORMAT = 'gegenstoss-spielstand', MAX = 2e7, when = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), count = n => (n === 1 ? 'ein Spielstand' : `${n} Spielstände`);

// ---------- Datei ----------
export const toFile = list => JSON.stringify({ format: FORMAT, v: 1, created: Date.now(), saves: list.map(S => JSON.parse(pack(S))), wappen: exportPics(list.map(S => S.me)) });
const day = () => new Date().toISOString().slice(0, 10);
export const rescue = () => saveFile(`gegenstoss-notfall-${day()}.json`, toFile([save.current])); // wenn das Speichern scheitert
const nameOf = S => `gegenstoss-${mine(S).short.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-')}-${day()}.json`;
const store = async (list, name) => { const m = await saveFile(name, toFile(list)); return m === 'Datei gesichert' ? `Gesichert: ${name}` : /kurz warten/.test(m) ? m : m === 'Datei herunterladen' ? 'Die Datei wurde nicht gesichert.' : 'Auf diesem Gerät lässt sich hier keine Datei speichern.'; };
export const backup = S => store([S], nameOf(S)); // aus der laufenden Karriere
// Fremde Dateien: keine Zeichen durchlassen, aus denen in der Seite Code werden könnte
const tidy = v => (typeof v === 'string' ? v.replace(/[<>"]/g, '') : Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [tidy(k), tidy(x)])) : v);
export function fromFile(txt, base) { // gibt { saves, wappen, created } oder { error }
  let x; try { x = JSON.parse(txt); } catch { return { error: 'Das ist keine vollständige Sicherung.' }; }
  if (x?.format === 'gegenstoss-vereine') return { error: 'Das ist eine Vereinsdatei. Du kannst sie im Editor hochladen.' };
  if (x?.format !== FORMAT || !Array.isArray(x.saves) || !x.saves.length) return { error: 'Das ist keine Sicherung aus Gegenstoß.' }; if (x.v !== 1) return { error: 'Die Sicherung stammt aus einer neueren Fassung des Spiels.' };
  try { // jeder Stand muss sich wirklich öffnen lassen
    const saves = x.saves.slice(0, save.size).map(y => { const S = tidy(y); if (!valid(S) || S.gone) throw 0; migrate(S, base); ensure(S); if (!mine(S) || !(S.money <= 0 || S.money > 0)) throw 0; table(S); if (!S.over) userMatch(S); return S; });
    return { saves, created: +x.created || Date.now(), wappen: Object.fromEntries(Object.entries(x.wappen || {}).filter(([k, v]) => saves.some(S => S.me === k) && goodPic(v))) };
  } catch { return { error: 'Die Sicherung ist beschädigt und lässt sich nicht öffnen.' }; }
}

// ---------- Ansicht ----------
export function slots({ base, back, open, note = '' }) {
  let sure = 0, msg = note, found = null; clubColors({ color: '#d9391f', ink: '#ffffff' }); app.className = 'v-form'; app.scrollTop = 0;
  const card = ({ n, S }) => { if (!S) return `<li class="platz frei"><h2>Platz ${n}</h2><p>Frei</p></li>`; const t = mine(S);
    return `<li class="platz"><div class="kopf">${crest(t)}<div><h2>${esc(t.name)}</h2><p>${esc(leagueName(S))}, ${season(S)}, ${S.over ? 'Saison beendet' : `${S.day + 1}. Spieltag`}</p><p>Konto ${eur(S.money)}</p></div></div><p class="note">Platz ${n}. Zuletzt gespielt am ${when(S.played ?? S.savedAt)} Uhr.${S.mark ? ` ${esc(S.mark)}.` : ''}</p>
      ${sure === n ? `<p class="coach" role="alert">Diese Saison ist danach überall weg, auch auf deinen anderen Geräten.</p><div class="seg acts"><button id="p-del-${n}" data-act="del" data-v="${n}" class="warnk">Endgültig löschen</button><button id="p-no-${n}" data-act="no">Behalten</button></div>` : `<div class="seg acts"><button id="p-open-${n}" data-act="open" data-v="${n}" class="main">Weiterspielen</button><button id="p-file-${n}" data-act="file" data-v="${n}">Datei sichern</button><button id="p-copy-${n}" data-act="copy" data-v="${n}" ${save.free() ? '' : 'disabled'}>Kopieren</button><button id="p-ask-${n}" data-act="ask" data-v="${n}">Löschen</button></div>`}</li>`; };
  const draw = focus => {
    const L = save.list(), used = L.filter(x => x.S), free = save.size - used.length;
    app.innerHTML = `<div class="top hub"><div class="in"><div class="hd"><div><h1>Spielstände</h1><p>${used.length} von ${save.size} Plätzen belegt</p></div><div class="oben"><button id="up" data-act="up">Sicherung einlesen</button><button id="back" data-act="back">Zurück</button></div></div></div></div><div class="in pad">${msg ? `<p class="coach" role="status" id="msg">${esc(msg)}</p>` : ''}
      ${found ? `<div class="coach" id="found"><p>Gesichert am ${when(found.created)} Uhr: ${found.saves.map(S => `<b>${esc(mine(S).name)}</b>, ${season(S)}, ${S.over ? 'Saison beendet' : `${S.day + 1}. Spieltag`}`).join('; ')}.</p>${found.saves.length > free ? `<p>Dafür ${found.saves.length === 1 ? 'brauchst du einen freien Platz' : `brauchst du ${found.saves.length} freie Plätze`}. Lösche zuerst einen Spielstand oder sichere ihn vorher als Datei.</p>` : '<p>Deine anderen Spielstände bleiben, wie sie sind.</p>'}<div class="seg acts"><button id="yes" data-act="yes" class="main" ${found.saves.length > free ? 'disabled' : ''}>Einlesen</button><button id="cancel" data-act="cancel">Abbrechen</button></div></div>` : ''}
      <ul class="plaetze">${L.map(card).join('')}</ul><h2>Sicherung</h2><p class="note">Eine Datei schützt dich, falls deine Daten hier einmal verloren gehen. Mit einer Kopie kannst du etwas ausprobieren und danach zum alten Stand zurück. ${esc(save.where)}</p>
      <div class="seg acts">${used.length > 1 ? '<button id="all" data-act="all">Alle in eine Datei sichern</button>' : ''}<input type="file" id="inf" accept=".json,application/json" hidden></div></div>`;
    $('inf').onchange = async e => { const f = e.target.files[0]; if (!f) return; const r = f.size > MAX ? { error: 'Die Datei ist zu groß für eine Sicherung.' } : fromFile(await f.text(), base); found = r.error ? null : r; say(r.error ? `${r.error} Es wurde nichts geändert.` : ''); };
    if (focus) $(focus)?.focus({ preventScroll: true });
  };
  const say = (m, f) => { if (!$('inf')) return; msg = m; draw(f); if (m || found) app.scrollTop = 0; }, S = n => save.list()[n - 1].S;
  const write = async (list, name, f) => { say(await store(list, name), f); };
  const ACT = {
    back() { back(); }, open(v) { open(+v); }, ask(v) { sure = +v; msg = ''; draw(`p-no-${v}`); }, no() { sure = 0; draw(); },
    del(v) { const t = mine(S(+v)).name; save.remove(+v); sure = 0; say(`${t} wurde gelöscht. Platz ${v} ist wieder frei.`); },
    copy(v) { const a = S(+v), n = save.free(); if (!n) return; const c = JSON.parse(pack(a)); c.played = (a.played ?? a.savedAt) - 1; c.mark = `Kopie vom ${when(Date.now())} Uhr`; save.write(n, c); say(`Die Kopie liegt auf Platz ${n}.`, `p-copy-${v}`); },
    file(v) { write([S(+v)], nameOf(S(+v)), `p-file-${v}`); },
    all() { write(save.list().filter(x => x.S).map(x => x.S), `gegenstoss-alle-${day()}.json`, 'all'); }, up() { $('inf').value = ''; $('inf').click(); }, cancel() { found = null; say(''); },
    yes() { const { saves, wappen, created } = found; if (saves.length > save.list().filter(x => !x.S).length) return; saves.forEach((s, i) => { s.played = Date.now() - i; s.mark = `Aus einer Sicherung vom ${when(created)} Uhr`; save.write(save.free(), s); }); for (const [k, v] of Object.entries(wappen)) setPic(k, v); found = null; say(`Eingelesen: ${count(saves.length)}.`); },
  };
  app.onclick = e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset.v); }; draw();
}
