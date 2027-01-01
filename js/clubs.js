// Eigene Daten zu Vereinen und Ligen: prüfen, mischen, Kaderlisten lesen. Ohne Oberfläche.
import { SHAPES, PATS, SYMS, KITS, HOSE } from './crest.js';
const text = (v, max, old) => { const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : ''; return s || old; };
const col = (v, old) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : old), num = (v, a, b, old) => (v !== '' && v !== null && Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : old), pick = (v, o, old) => (Object.hasOwn(o, v ?? ' ') ? v : old);
import { valid } from './geo.js';
export const LOOK = ['name', 'short', 'hall', 'coach', 'style', 'color', 'ink', 'crest', 'kit'];
// Übernimmt nur gültige Werte aus x, sonst bleibt der alte Stand t
export function cleanClub(x, t, full = true) {
  x ||= {}; const c = x.crest || {}, k = x.kit || {}, o = t.crest || {}, q = t.kit;
  const color = col(x.color, t.color), ink = col(x.ink, t.ink);
  const geo = valid(x.geo) ? x.geo.map(v => Math.round(v * 100) / 100) : t.geo;
  const erz = Array.isArray(x.erz) ? [...new Set(x.erz)].filter(id => typeof id === 'string' && /^[\w-]{1,40}$/.test(id) && id !== t.id).slice(0, 2) : t.erz;
  return { ...t, ...(geo ? { geo } : {}), ...(erz ? { erz } : {}), name: text(x.name, 28, t.name), short: text(x.short, 13, t.short), hall: text(x.hall, 32, t.hall), coach: text(x.coach, 28, t.coach), style: text(x.style, 90, t.style), color, ink,
    crest: { shape: pick(c.shape, SHAPES, o.shape || 'schild'), pat: pick(c.pat, PATS, o.pat || 'uni'), sym: pick(c.sym, SYMS, o.sym || '') }, kit: { pat: pick(k.pat, KITS, q?.pat || 'uni'), a: col(k.a, q?.a || color), b: col(k.b, q?.b || ink), h: col(k.h, q?.h || HOSE) },
    players: t.players.map(p => cleanPlayer(x.players?.[p.id] || (Array.isArray(x.players) && x.players.find(y => y?.id === p.id)), p, full)) };
}
export function cleanPlayer(y, p, full) {
  if (!y) return p; const r = { ...p, name: text(y.name, 18, p.name), last: text(y.last, 20, p.last), nr: num(y.nr, 1, 99, p.nr) }; if (!full) return r;
  r.age = num(y.age, 16, 42, p.age); for (const k of p.pos === 'TW' ? ['gk'] : ['att', 'def']) r[k] = num(y[k], 36, 97, p[k]);
  if (p.pos === 'TW' && r.gk !== p.gk) r.seven = r.gk; return r;
}
const leagues = l => [0, 1, 2].map(i => text(l?.[i], 24, `${i + 1}. Liga`));
// Prüft einen kompletten Datensatz, etwa nach dem Einlesen
// Unveränderte Vereine lässt sie weg, so kann eine Datei immer alle enthalten
export function clean(data, base) {
  const out = { v: 1, leagues: leagues(data?.leagues), teams: {} }, full = t => JSON.stringify(cleanClub({}, t));
  for (const t of base) if (data?.teams && Object.hasOwn(data.teams, t.id)) { const { level, st, cap, id, ...x } = cleanClub(data.teams[t.id], t); if (JSON.stringify(cleanClub(data.teams[t.id], t)) !== full(t)) out.teams[t.id] = x; }
  return out;
}
export const merge = (base, data) => (data ? base.map(t => (Object.hasOwn(data.teams, t.id) ? cleanClub(data.teams[t.id], t) : t)) : base);
// Namen, Farben und Rückennummern in eine laufende Saison übernehmen; Stärken und Alter bleiben dort unberührt
export function applyTo(S, data, only) {
  const by = Object.fromEntries(Object.values(data.teams).flatMap(x => (x.players || []).map(p => [p.id, p]))); // Spieler können inzwischen woanders spielen
  for (const g of [S, ...(S.others || [])]) g.teams.forEach(t => { const x = data.teams[t.id]; if (x && !(t.id === S.me && S.own) && (!only || only === t.id)) { const k = g === S && t.id === S.me && S.shirt?.set && t.kit; Object.assign(t, cleanClub(x, t, false)); if (k) t.kit = k; } for (const p of t.players) { const y = by[p.id]; if (y) { p.name = cleanPlayer(y, p, false).name; p.last = cleanPlayer(y, p, false).last; } } });
  S.leagues = data.leagues; S.rev++;
}
// Kaderliste: je Zeile ein Spieler, etwa "RL 23 Max Beispiel 27". Position, Nummer und Alter sind freiwillig.
export function parseList(txt, players) {
  const res = players.map(p => ({ ...p })), used = new Set(), left = []; let count = 0;
  const rows = String(txt).split(/\r?\n/).map(l => l.replace(/[;,\t|]+/g, ' ').trim()).filter(Boolean).map(l => {
    let w = l.split(/\s+/), pos = null, nr = null, age = null;
    if (/^(TW|LA|RL|RM|RR|RA|KR|KM)$/i.test(w[0])) pos = w.shift().toUpperCase().replace('KM', 'KR');
    if (/^#?\d{1,2}$/.test(w[0] || '')) nr = +w.shift().replace('#', ''); if (/^\d{2}$/.test(w.at(-1) || '') && w.length > 1) age = +w.pop();
    return { pos, nr, age, last: w.length > 1 ? w.slice(1).join(' ') : w[0], name: w.length > 1 ? w[0] : '' };
  }).filter(x => x.last);
  const put = (x, p) => { used.add(p.id); count++; Object.assign(p, cleanPlayer({ ...p, last: x.last, name: x.name || p.name, nr: x.nr ?? p.nr, age: x.age ?? p.age }, p, true)); };
  for (const x of rows) { const p = x.pos && res.find(p => p.pos === x.pos && !used.has(p.id)); if (p) put(x, p); else left.push(x); }
  let extra = 0; for (const x of left) { const p = !x.pos && res.find(p => !used.has(p.id)); if (p) put(x, p); else extra++; }
  return { players: res, count, extra };
}
