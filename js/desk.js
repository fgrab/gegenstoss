// Menschen und Verträge als Szenen: Verträge auf dem Schreibtisch, Trainerteam in der Halle, Verhandlungstisch, Talent neben Stammspieler. Zeigt nur und rechnet nichts.
import { man } from './hall.js';
import { crest } from './crest.js';
import { esc, eur } from './stage.js';
export const I = '#1b1315', NEUTRAL = { color: '#e8e4da', ink: '#1b1315' };
const DARK = { color: '#33363d', ink: '#fff' }, ST = `stroke="${I}" stroke-width="2.200"`;
export const fig = (p, x, y, z = 1, o = {}, kit = NEUTRAL, back = '', front = '') => `<g transform="translate(${x} ${y}) scale(${z})">${back}${man(p, kit, o)}${front}</g>`;
export const per = (id, age = 45) => ({ id: String(id), nr: '', pos: 'RM', age, last: '' }), zopf = `<path d="M-15 -112Q-24 -86 -17 -70H17Q24 -86 15 -112Z" fill="#3a2418" ${ST}/>`;
export const svg = (inner, vb, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`, hash = s => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
export const big = (inner, cls = '') => `<div class="haus szene ${cls}"><svg viewBox="0 0 848 512">${inner}</svg></div>`;
const FIRM = ['#c4531f', '#5b4a8a', '#1f5f9c', '#1d7a45', '#8a3b5c'];

// ---------- Sponsor ----------
// offers: [{ id, name, week, win, bonus }], cur = angetippt, signed = unterschrieben, sign = Name auf der Unterschrift
export function contracts({ offers, cur, signed, goal, sign }) {
  const row = (n, v) => `<span class="z"><em>${n}</em><strong>${eur(v)}</strong></span>`, farb = o => FIRM[hash(o.name) % FIRM.length];
  const paper = o => `<b style="color:${farb(o)}">${esc(o.name)}</b><i>Werbevertrag für das Trikot</i>${row('Je Spieltag', o.week)}${o.win ? row('Je Sieg', o.win) : ''}${o.bonus ? row(`Bei Platz ${goal} oder besser`, o.bonus) : ''}<span class="u">${signed ? `<q>${esc(sign)}</q>` : ''}<small>Unterschrift</small></span>`;
  return `<div class="x-buero${signed ? ' einer' : ''}"><div class="x-gaeste">${offers.map((o, i) => svg(fig(per(`gast${o.name}`, 40 + i * 9), 60, 128, 1, { face: i === 2 ? -1 : 1 }, { color: farb(o), ink: '#fff' }), '0 0 120 132')).join('')}</div><div class="x-tisch">${offers.map(o => (signed ? `<div class="x-vertrag an">${paper(o)}</div>` : `<button class="x-vertrag${o.id === cur ? ' an' : ''}" id="sp-${esc(o.id)}" data-act="spsel" data-v="${esc(o.id)}" aria-pressed="${o.id === cur}">${paper(o)}</button>`)).join('')}</div></div>`;
}

// ---------- Trainerteam ----------
const DING = {
  co: `<g transform="translate(20 -52)"><rect x="-9" y="-12" width="22" height="28" rx="2" fill="#a8743f" ${ST}/><path d="M-5 -6H9V12H-5Z" fill="#fff"/></g>`, tor: `<g fill="#f2c61f" ${ST}><circle cx="-19" cy="-42" r="9"/><circle cx="19" cy="-42" r="9"/></g>`,
  athletik: `<g transform="translate(20 -42)"><circle r="9" fill="#fff" ${ST}/><path d="M0 0V-6M0 -9V-13" ${ST}/></g>`, jugend: `<circle cx="22" cy="-40" r="9" fill="#ffd93b" ${ST}/>`,
  scout: `<g transform="translate(20 -44)" fill="#33363d" ${ST}><rect x="-10" y="-7" width="9" height="15" rx="3"/><rect x="1" y="-7" width="9" height="15" rx="3"/></g>`,
};
const sil = '<g class="leer"><path d="M-21 -4V-52Q-28 -88 0 -88T21 -52V-4Z"/><circle cy="-106" r="16"/></g>', st = n => '★'.repeat(n) + '☆'.repeat(5 - n), full = p => `${p.name} ${p.last}`;
// posts: [{ k, name, p }], cur = gewählter Posten, jobs = Bewerber dafür, job = angetippte Kennung
export function team({ posts, cur, jobs, job, color }) {
  const label = (t, x, on) => `<rect class="sch${on ? ' an' : ''}" x="${x - 74}" y="38" width="148" height="30" rx="6"/><text class="scht m${on ? ' an' : ''}" x="${x}" y="60">${t}</text>`;
  return big(`<rect x="-900" width="2700" y="-400" height="700" fill="#cfd6d8"/><rect x="-900" width="2700" height="24" fill="${esc(color)}"/><rect x="-900" width="2700" y="246" height="700" fill="#a5805c"/><path d="M-900 246H1800" stroke="${I}" stroke-width="3"/><path d="M-900 300H1800" stroke="#0002" stroke-width="2"/><path d="M28 900L128 330H720L820 900Z" fill="#17456a" stroke="${I}" stroke-width="3"/>${jobs.length ? '<text class="x-s" x="424" y="324">Bewerbungen, neue gibt es alle sechs Spieltage</text>' : ''}
    ${posts.map(({ k, name, p }, i) => { const x = 85 + i * 169.5, on = k === cur; return `<g class="x-post" id="r-${k}" data-act="post" data-v="${k}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${name}, ${p ? `${esc(full(p))}, ${p.stars} von 5 Sternen` : 'unbesetzt'}"><rect class="feld" x="${x - 80}" y="30" width="160" height="272" rx="8"/>${label(name, x, on)}${p ? fig(per(p.id, p.age), x, 256, 1.12, {}, NEUTRAL, p.f ? zopf : '', DING[k]) : `<g transform="translate(${x} 256) scale(1.12)">${sil}</g>`}<text class="x-n" x="${x}" y="279">${p ? esc(full(p)) : 'Unbesetzt'}</text><text class="x-s" x="${x}" y="298">${p ? st(p.stars) : 'Bewerber ansehen'}</text></g>`; }).join('')}
    ${jobs.map((p, i) => { const x = 424 + (i - (jobs.length - 1) / 2) * 190, on = p.id === job; return `<g class="x-post" id="bw-${p.id}" data-act="bew" data-v="${p.id}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(full(p))}, ${p.stars} von 5 Sternen"><rect x="${x - 84}" y="338" width="168" height="172" fill="transparent"/>${on ? `<ellipse cx="${x}" cy="466" rx="72" ry="15" fill="#ffd93b" opacity=".8"/>` : ''}${fig(per(p.id, p.age), x, 466, .98, {}, { color: ['#8a6d9c', '#4f7f8c', '#a3603a'][i % 3], ink: '#fff' }, p.f ? zopf : '')}<text class="x-n w" x="${x}" y="489">${esc(full(p))}</text><text class="x-s w" x="${x}" y="506">${st(p.stars)}</text></g>`; }).join('') || '<text class="x-n w" x="424" y="430">Gerade bewirbt sich niemand.</text>'}`);
}

// ---------- Verhandlungstisch ----------
const wrap = (t, n) => t.split(' ').reduce((a, w) => { if ((a.at(-1) + w).length > n) a.push(''); a[a.length - 1] += `${w} `; return a; }, ['']).map(x => x.trim());
const cup = (i, full) => `<g transform="translate(${352 + i * 42} 428)" opacity="${full ? 1 : .35}"><path d="M20 6Q32 6 30 16Q28 23 18 22" fill="none" stroke="${I}" stroke-width="4"/><path d="M-4 0H22V20Q22 27 15 27H3Q-4 27 -4 20Z" fill="#fff" ${ST}/>${full ? '<ellipse cx="9" cy="2" rx="11" ry="3" fill="#5a3a22"/><path class="dampf" d="M4 -8q4 -5 0 -10M13 -8q4 -5 0 -10" stroke="#fff" stroke-width="2.500" fill="none"/>' : ''}</g>`;
// who: 'club' | 'player' | 'leer'; kit = Trikot des Gegenübers, say = Sprechblase, left = Tassen, signed = Vertrag unterschrieben
export function table({ me, color, who, p, kit, say = '', left = 0, signed }) {
  const L = wrap(say, 29), h = L.length * 27 + 27, seat = x => `<path d="M${x - 42} 400V300Q${x - 42} 284 ${x - 26} 284H${x + 26}Q${x + 42} 284 ${x + 42} 300V400" fill="#7a4d27" stroke="${I}" stroke-width="4"/>`;
  return big(`<rect x="-900" width="2700" y="-400" height="800" fill="#e2d6b6"/><rect x="-900" width="2700" height="26" fill="${esc(color)}"/><rect x="40" y="56" width="196" height="136" fill="#a9d4ea" stroke="${I}" stroke-width="5"/><path d="M40 160Q90 120 138 156T236 146V192H40Z" fill="#5f8f55"/><path d="M138 56V192" stroke="${I}" stroke-width="5"/><g transform="translate(700 52) scale(1.5)">${crest(me).replace('<svg ', '<svg x="0" y="0" width="60" height="72" ')}</g><rect x="-900" width="2700" y="350" height="700" fill="#a5805c"/><path d="M-900 350H1800" stroke="${I}" stroke-width="3"/>
    ${who === 'leer' ? seat(470) + seat(612) : who === 'club' ? fig(per(`chef${kit.id || ''}`, 56), 470, 474, 1.75, { face: -1 }, kit) : fig(p, 470, 474, 1.75, { face: -1 }, kit) + fig(per(`berater${hash(p.id) % 9}`, 48), 612, 470, 1.6, { face: -1 }, DARK)}
    <path d="M190 396H760L820 512V900H130V512Z" fill="#8a5a2c" stroke="${I}" stroke-width="4"/><path d="M190 396H760L768 412H182Z" fill="#a8743f"/>${fig(per('chef', 47), 104, 590, 2.1, { pose: 'halt', ball: false }, { color: I, ink: '#fff' })}${signed ? '' : [0, 1, 2].map(i => cup(i, i < left)).join('')}<g transform="translate(600 424) rotate(-4)"><rect width="104" height="64" fill="#fff" ${ST}/><path d="M12 14H88M12 26H78M12 38H60" stroke="#8d969c" stroke-width="3"/>${signed ? '<path d="M50 54Q58 40 66 52T90 48" fill="none" stroke="#17456a" stroke-width="3"/>' : ''}</g>
    ${say ? `<g class="blase"><path d="M280 62H596Q614 62 614 80V${62 + h - 18}Q614 ${62 + h} 596 ${62 + h}H502L487 ${86 + h}L470 ${62 + h}H280Q262 ${62 + h} 262 ${44 + h}V80Q262 62 280 62Z" fill="#fff" stroke="${I}" stroke-width="3"/>${L.map((l, i) => `<text class="x-sag" x="438" y="${91 + i * 27}">${esc(l)}</text>`).join('')}</g>` : ''}`);
}

// ---------- Talent neben dem Stammspieler ----------
// cand = noch nicht im Verein, deshalb ohne Vereinstrikot
// alt = rechts steht derselbe Spieler zum Saisonstart, blasser
export function duel({ p, s, look, cand, alt }) {
  return svg(`<rect width="440" height="140" fill="#2b87c2"/><path d="M0 108H440V140H0Z" fill="#1e6fa6"/><path d="M220 0V140" stroke="#fff" stroke-width="3"/><path d="M70 134V124H170V134Z" fill="#ffd93b" ${ST}/><path d="M270 134V114H370V134Z" fill="#fff" ${ST}/>${fig(cand ? { ...p, nr: '' } : p, 120, 124, .8, { pose: p.pos === 'TW' ? 'tor' : 'halt', ball: p.pos !== 'TW' }, cand ? NEUTRAL : look)}${s ? `<g${alt ? ' opacity=".55"' : ''}>${fig(s, 320, 114, .84, { face: -1, pose: s.pos === 'TW' ? 'tor' : 'ruhe' }, look)}</g>` : `<g transform="translate(320 114) scale(.84)">${sil}</g>`}`, '0 0 440 140', 'x-bild');
}
// Balken nach beiden Seiten, in der Mitte der Name. span = [von, bis] als heller Ausblick beim Talent
export const versus = (n, a, b, span) => { const w = v => Math.max(0, Math.min(100, (v - 30) / .7)).toFixed(0); return `<div class="x-vs"><b>${span ? `${span[0]}–${span[1]}` : Math.round(a)}</b><span class="l">${span ? `<em style="width:${w(span[1])}%"></em><em style="width:${w(span[0])}%"></em>` : ''}<i style="width:${w(a)}%"></i></span><small>${n}</small><span class="r"><i style="width:${w(b ?? 0)}%"></i></span><b>${b === undefined ? '–' : Math.round(b)}</b></div>`; };
// Wert in Worten mit drei Stufen, ohne Zahl
export const stufen = (n, wort, k) => `<div class="x-vs x-st"><b></b><span class="l">${[3, 2, 1].map(i => `<u class="${i <= k ? 'an' : ''}"></u>`).join('')}</span><small>${n}</small><strong>${wort}</strong></div>`;
