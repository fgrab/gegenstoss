// Gewonnener oder verlorener Punkt? Erst zählt der Spielverlauf, und nur wenn der nichts Klares hergibt, wer vorher Favorit war. Ohne Oberfläche.
// Jubel, Zeitung und Presse nehmen alle diese eine Einschätzung
const LAST = 3540, LATE = 3300, FAV = 3; // letzte Minute, späte Phase, ab hier klarer Favorit
const gross = t => (t < 1200 ? 7 : t < 2100 ? 6 : t < 2700 ? 5 : t < 3120 ? 4 : 3); // ein früher Rückstand ist schnell vergessen, ein später tut weh
// flow: [{ t, d }] nach jedem Tor aus eigener Sicht, exp: erwartete Tordifferenz aus eigener Sicht
export function lage(flow, exp = 0) {
  let low = { d: 0, t: 0 }, high = { d: 0, t: 0 }, big = 0, front = 0, t = 0, d = 0, up = null, down = null; // up, down: höchste Führung und größter Rückstand seit dem letzten Umschwung
  for (const x of flow) { if (Math.abs(d) >= gross(x.t)) big = Math.sign(d); if (d > 0) front += x.t - t; if (x.d <= low.d) low = x; if (x.d >= high.d) high = x; if (x.d > 0) { down = null; if (x.d >= (up?.d || 0)) up = x; } if (x.d < 0) { up = null; if (x.d <= (down?.d || 0)) down = x; } ({ t, d } = x); }
  const end = flow.at(-1) || { t: 0 }, mine = flow.length > 1 && flow.at(-2).d < 0, lead = front / 3600, o = { low: down || low, high: up || high, t: end.t, mine, eng: low.d > -4 && high.d < 4 && end.t >= LATE };
  const say = (art, why) => ({ art, why, ...o });
  if (mine && end.t >= LAST) return say('gut', big < 0 ? 'rueck' : 'spaet'); // zuletzt selbst gejubelt
  if (!mine && end.t >= LAST && (big || lead >= .5)) return say('schlecht', 'vertan');
  if (big) return big < 0 ? say('gut', 'rueck') : say('schlecht', 'vertan');
  if (!mine && lead >= .55 && end.t >= LATE) return say('schlecht', 'vertan');
  return exp <= -FAV ? say('gut', 'aussen') : exp >= FAV ? say('schlecht', 'fav') : say('normal', 'normal');
}
// R: Mitschrift aus reporter.js. Dieselbe Regel für beide Seiten
export function beide(R, exp) {
  const s = R.user === 'home' ? 1 : -1, f = R.flow.map(x => ({ t: x.t, d: (x.s[0] - x.s[1]) * s, p: x.p }));
  return { wir: lage(f, exp), die: lage(f.map(x => ({ ...x, d: -x.d })), -exp) };
}
