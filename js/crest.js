// Wappen und Trikots als SVG. Alles kommt aus Farben und wenigen Bausteinen.
export const SHAPES = { schild: 'Schild', kreis: 'Kreis', raute: 'Raute', banner: 'Banner' };
export const PATS = { uni: 'Einfarbig', halb: 'Halbiert', streifen: 'Streifen', quer: 'Querbalken', diagonal: 'Schräg' };
export const SYMS = { '': 'Buchstabe', ball: 'Ball', stern: 'Stern', blitz: 'Blitz', krone: 'Krone', welle: 'Welle', baum: 'Baum' };
export const KITS = { uni: 'Einfarbig', streifen: 'Längsstreifen', quer: 'Brustring', halb: 'Halbiert', aermel: 'Farbige Ärmel', schraeg: 'Schärpe', spitze: 'Winkel', ringel: 'Ringel', karo: 'Karos' };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const readable = (bg, want) => (want && contrast(bg, want) >= 2.6 ? want : contrast(bg, '#ffffff') > contrast(bg, '#10202e') ? '#ffffff' : '#10202e');
export const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => (v - rgb(b)[i]) * [1, 1.35, .9][i]));
export const HOSE = '#1b1315'; // Schwarz, wenn nichts anderes gewählt ist
export const kitOf = t => ({ pat: 'uni', a: t.color, b: t.ink, h: HOSE, ...t.kit });
export const NAH = 110, GELB = '#f2c61f'; // ab diesem Abstand sind zwei Trikots gut auseinanderzuhalten
export const TW = [[GELB, 'Gelb'], ['#ff7a2f', 'Orange'], ['#9be24a', 'Neongrün'], ['#1f9e6b', 'Grün'], ['#35c3e8', 'Hellblau'], ['#2455b8', 'Blau'], ['#7b4bc4', 'Violett'], ['#f06aa8', 'Pink'], ['#d63a3a', 'Rot'], ['#b9c0c8', 'Silber'], ['#22252b', 'Schwarz'], ['#ffffff', 'Weiß']];
// Auswärtstrikot: das eigene, sonst eins, das sich vom Heimtrikot abhebt
export const awayOf = t => { if (t.kit2) return { h: HOSE, ...t.kit2 }; const k = kitOf(t), a = [k.b, '#ffffff', '#1b1d22'].find(c => dist(c, k.a) >= NAH) || '#ffffff'; return { pat: k.pat, a, b: k.a, h: dist(a, HOSE) < NAH ? a : HOSE }; };
// Was ein Gast in dieser Halle trägt: Auswärtstrikot, sonst Heimtrikot, sonst eine Ersatzfarbe
export function wears(home, t) {
  const g = kitOf(home).a, ok = k => dist(k.a, g) >= NAH, a = awayOf(t), h = kitOf(t); if (ok(a)) return [a, 'aus']; if (ok(h)) return [h, 'heim'];
  return [{ pat: 'uni', a: ['#ffffff', '#1b1d22', '#ffd84d'].find(c => dist(c, g) >= NAH) || a.a, b: h.a, h: HOSE }, 'not'];
}
export const free = (c, l) => l.every(x => dist(c, x) >= 90), keeper = (c, l) => (free(c, l) ? c : TW.map(x => x[0]).find(x => free(x, l)) || c);
export const lookFor = (t, k, l = [k.a]) => ({ color: k.a, ink: readable(k.a, k.b), kit: k.pat, hose: k.h, wap: badge(t), tw: keeper(t.tw || GELB, l) });
// Trikots für ein Spiel. Der Torwart hebt sich von beiden Mannschaften ab, und die Hose sieht nie aus wie das Trikot der Heimmannschaft
export function matchColors(home, away) {
  const h = kitOf(home), [k] = wears(home, away), l = [h.a, k.a]; return [lookFor(home, h, l), lookFor(away, { ...k, h: dist(k.h, h.a) >= NAH ? k.h : dist(h.a, HOSE) < NAH ? '#ffffff' : HOSE }, l)];
}
const PATH = { schild: 'M2 2H32V22Q32 33 17 39Q2 33 2 22Z', kreis: 'M17 5A15.500 15.500 0 1 1 16.990 5Z', raute: 'M17 1L33 20L17 39L1 20Z', banner: 'M3 2H31V38L17 31L3 38Z' };
const CY = { schild: 18, kreis: 20.5, raute: 20, banner: 16 };
const SYM = {
  ball: '<circle r="7.500"/><path d="M-7 -2Q0 2 7 -2M-2 -7Q2 0 -2 7M3 -6.500Q6 0 3 6.500" fill="none" class="cut"/>',
  stern: '<path d="M0 -8.500L2.500 -2.700L8.500 -2.300L3.900 1.700L5.300 7.800L0 4.500L-5.300 7.800L-3.900 1.700L-8.500 -2.300L-2.500 -2.700Z"/>',
  blitz: '<path d="M2 -9L-6 1.500H-.5L-2.500 9L6 -2.500H.5Z"/>', krone: '<path d="M-8 5.500V-4L-4 0L0 -6.500L4 0L8 -4V5.500Z"/>',
  welle: '<path d="M-9 -2Q-4.500 -7 0 -2T9 -2V1Q4.500 -4 0 1T-9 1ZM-9 4Q-4.500 -1 0 4T9 4V7Q4.500 2 0 7T-9 7Z"/>', baum: '<path d="M0 -9L6 -1H3.500L7.500 5H1.500V9H-1.500V5H-7.500L-3.500 -1H-6Z"/>',
};
let n = 0;
export const PICS = {}; // hochgeladene Wappen je Verein, verwaltet von pics.js
export const picOf = t => (t.pic === undefined ? PICS[t.id] : t.pic) || null;
export function crest(t) {
  const pic = picOf(t); if (pic) return `<svg class="crest" viewBox="0 0 34 40" aria-hidden="true"><image href="${esc(pic)}" width="34" height="40" preserveAspectRatio="xMidYMid meet"/></svg>`;
  const { shape = 'schild', pat = 'uni', sym = '' } = t.crest || {}, d = PATH[shape] || PATH.schild, y = CY[shape] || 18, id = `w${++n}`, a = esc(t.color), b = esc(t.ink), plain = pat === 'uni';
  const deco = { halb: '<path d="M17 0H34V40H17Z"/>', streifen: '<path d="M6 0H11V40H6ZM23 0H28V40H23Z"/>', quer: `<path d="M0 ${y - 9}H34V${y + 9}H0Z"/>`, diagonal: '<path d="M-2 30L30 -4H40V6L6 42H-2Z"/>' }[pat] || '';
  // Auf gemusterten Wappen bekommt das Zeichen eine ruhige Scheibe als Untergrund
  const disc = plain ? '' : `<circle cx="17" cy="${y}" r="10" fill="${a}" stroke="${b}" stroke-width="1.200"/>`, ink = plain ? b : esc(readable(t.color, t.ink));
  const mark = SYM[sym] ? `<g transform="translate(17 ${y})${plain ? ' scale(1.150)' : ' scale(.8)'}" fill="${ink}" stroke="none"><g style="--cut:${a}">${SYM[sym]}</g></g>` : `<text x="17" y="${y + (plain ? 6.5 : 5)}" text-anchor="middle" fill="${ink}" style="font:700 ${plain ? 19 : 14}px 'Barlow Condensed',sans-serif">${esc((t.short || '?')[0].toUpperCase())}</text>`;
  return `<svg class="crest" viewBox="0 0 34 40" aria-hidden="true"><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${a}"/><g fill="${b}">${deco}</g>${disc}${mark}</g><path class="rim" d="${d}" fill="none" stroke="light-dark(#10202e,#eef4f8)" stroke-width="2"/></svg>`;
}
// Kleines Wappen für die Brust: einmal je Aussehen in der Seite abgelegt, die Figuren verweisen nur darauf
const made = new Map(), inner = t => crest(t).replace(/^<svg[^>]*>|<\/svg>$/g, '');
export function badge(t) {
  if (typeof document === 'undefined') return ''; const pic = picOf(t), key = pic || JSON.stringify([t.color, t.ink, t.crest, (t.short || '?')[0]]); let id = made.get(key); if (id) return id;
  let box = document.getElementById('wappen'); if (!box) { box = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); box.id = 'wappen'; box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;width:0;height:0'; document.body.append(box); }
  id = `wp${made.size}`; made.set(key, id); const d = PATH[t.crest?.shape] || PATH.schild;
  box.insertAdjacentHTML('beforeend', `<symbol id="${id}" viewBox="-3 -3 40 46">${pic ? '' : `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`}${inner(t)}</symbol>`); return id;
}
// voll: mit Hose und Wappen, für den Trikot-Bildschirm und den Editor
export function jersey(t, nr = 7, ad = '', voll = false) {
  const k = kitOf(t), id = `t${++n}`, a = esc(k.a), b = esc(k.b), body = 'M20 6Q30 14 40 6L56 14L50 28L44 25V58H16V25L10 28L4 14Z';
  const deco = { streifen: '<path d="M20 0H24V60H20ZM28 0H32V60H28ZM36 0H40V60H36Z"/>', quer: '<path d="M0 24H60V42H0Z"/>', halb: '<path d="M30 0H60V60H30Z"/>', aermel: '<path d="M0 0H16V60H0ZM44 0H60V60H44Z"/>', schraeg: '<path d="M10 48L46 4H60V10L18 60H10Z"/>', spitze: '<path d="M0 14L30 36L60 14V26L30 48L0 26Z"/>', ringel: '<path d="M0 14H60V20H0ZM0 27H60V33H0ZM0 40H60V46H0ZM0 53H60V59H0Z"/>', karo: '<path d="M16 0H30V19H16ZM30 19H44V38H30ZM16 38H30V60H16ZM44 0H60V19H44ZM0 19H16V38H0Z"/>' }[k.pat] || '';
  const words = ad.split(' '), cut = Math.ceil(words.length / 2), ads = ad.length > 12 && words.length > 1 ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : [ad], size = Math.min(9, 62 / Math.max(...ads.map(x => x.length))); // lange Firmennamen in zwei Zeilen
  const ink = k.pat === 'quer' ? readable(k.b, k.a) : readable(k.a, k.b), halo = k.pat === 'quer' ? b : a;
  const rim = 'stroke="light-dark(#10202e,#eef4f8)" stroke-width="1.800" stroke-linejoin="round"';
  return `<svg class="jersey${voll ? ' voll' : ''}" viewBox="0 0 60 ${voll ? 86 : 62}" aria-hidden="true">${voll ? `<path d="M16 55H44L48 83H32.500L30 70L27.500 83H12Z" fill="${esc(k.h)}" ${rim}/>` : ''}<clipPath id="${id}"><path d="${body}"/></clipPath><g clip-path="url(#${id})"><path d="${body}" fill="${a}"/><g fill="${b}">${deco}</g></g><path d="${body}" fill="none" ${rim}/>${voll ? `<g transform="translate(34 13) scale(.25)">${inner(t)}</g>` : ''}<text x="30" y="${ads.length > 1 ? 35 : 40}" text-anchor="middle" fill="${esc(ink)}" stroke="${halo}" stroke-width="${k.pat === 'uni' || k.pat === 'aermel' ? 0 : 4}" paint-order="stroke" style="font:700 19px 'Barlow Condensed',sans-serif">${esc(nr)}</text>${ad ? ads.map((x, i) => `<text x="30" y="${(ads.length > 1 ? 43.5 : 51) + i * size * .95}" text-anchor="middle" fill="${esc(readable(k.a, k.b))}" stroke="${a}" stroke-width="2" paint-order="stroke" style="font:700 ${size.toFixed(1)}px 'Saira Condensed',sans-serif">${esc(x)}</text>`).join('') : ''}</svg>`;
}
