// Kleine Bilder der Fanartikel in den Farben des Vereins
import { jersey, crest } from './crest.js';
import { esc } from './stage.js';
const wrap = s => `<svg class="ware" viewBox="0 0 60 62" aria-hidden="true" stroke="#10202e" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
export function icon(k, t, nr) {
  const a = esc(t.color), b = esc(t.ink), badge = (x, y, w) => crest(t).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.2}" stroke="none" `).replace('class="crest"', '');
  if (k === 'trikot') return jersey(t, nr).replace('class="jersey"', 'class="ware"');
  if (k === 'schal') return wrap(`<path fill="${a}" d="M14 8Q30 20 46 8L52 16Q42 26 40 28V54H28V30Q16 26 8 16Z"/><path fill="${b}" d="M28 36H40V41H28ZM28 46H40V50H28ZM18 11L12 19L17 23L23 14Z"/><path fill="none" d="M30 54V58M34 54V58M38 54V58"/>`);
  if (k === 'kappe') return wrap(`<path fill="${a}" d="M10 38Q10 14 30 14Q48 14 48 38Z"/><path fill="${b}" d="M34 38H50Q58 40 57 45Q46 41 34 43Z"/><circle cx="29" cy="13" r="2.500" fill="${b}"/>${badge(21, 19, 13)}`);
  if (k === 'tasse') return wrap(`<path fill="none" stroke-width="5" d="M42 22Q54 22 53 32Q52 41 41 41"/><path fill="${a}" d="M10 14H43V46Q43 52 37 52H16Q10 52 10 46Z"/><path fill="${b}" d="M10 14H43V19H10Z"/>${badge(18, 24, 17)}`);
  return wrap(`<circle cx="17" cy="14" r="7" fill="#b9824c"/><circle cx="43" cy="14" r="7" fill="#b9824c"/><path fill="${a}" d="M16 38Q30 30 44 38L48 58H12Z"/><circle cx="30" cy="23" r="16" fill="#c9935c"/><ellipse cx="30" cy="29" rx="7" ry="5" fill="#f2dcc0"/><circle cx="24" cy="20" r="1.500" fill="#10202e"/><circle cx="36" cy="20" r="1.500" fill="#10202e"/><path fill="#10202e" d="M28 26H32L30 28.500Z"/><path fill="${b}" stroke="none" d="M14.500 46H45.500L46.500 51H13.500Z"/>`);
}
