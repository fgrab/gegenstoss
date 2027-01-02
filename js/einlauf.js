// Einlauf vor dem Anwurf und Jubel nach dem Abpfiff als Szene über der Halle. Rechnet nichts und verändert keinen Spielstand.
import { hall, man } from './hall.js';
import { POS_NAME } from './engine.js';
import { SHOW, cl } from './ablauf.js';
import { licht, feuer, konfetti } from './licht.js';
import { choreo, blick, reste, band, VOR } from './choreo.js';
import { sound } from './sound.js';
import { app, esc, calm } from './stage.js';
const NS = 'http://www.w3.org/2000/svg', FEUER = [[228, 322], [602, 322]]; // Flammengeräte, weit neben den Kindern
let on = !calm.matches; try { const v = localStorage.getItem('hm-szenen'); if (v) on = v === 'an'; } catch { /* ohne Speicher gilt die Vorgabe */ }
export const scenes = { get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('hm-szenen', on ? 'an' : 'aus'); } catch { /* egal */ } } };
// Zusatz beim Aufruf für Spieler aus der eigenen Jugend
const eig = r => (!r ? '' : r.g >= 49 && (r.g + 1) % 50 === 0 ? `, heute zum ${r.g + 1}. Mal dabei` : ', Eigengewächs');
// Zu Hause, auswärts oder auswärts mit mitgereisten Fans
export const einlauf = (art, user, v) => `einlauf_${art}${user === 'home' ? '' : v?.support ? '_bus' : '_aus'}`;
const KLANG = { ende: VOR + 1.2 };
export const premix = k => { if (on && k === 'choreo') sound.premix(k, KLANG); else if (on && SHOW[k]) sound.premix(k, SHOW[k].T); };
// Dunkle Vereinsfarben leuchten nicht, deshalb strahlen die Scheinwerfer in einem helleren Ton
const strahl = c => { const n = c.slice(1).match(/../g).map(x => parseInt(x, 16)), m = Math.max(...n); return m < 30 ? '#e8ecf5' : `rgb(${n.map(v => Math.round(v * 235 / m))})`; };
// Startsieben, der Kapitän als Letzter, dahinter die Bank ohne den zweiten Torhüter
const reihe = T => { const k = T.look.kapt, l = Object.values(T.line).map(id => T.by[id]).filter(Boolean), cap = l.find(p => p.id === k); return [...l.filter(p => p !== cap), ...(cap ? [cap] : []), ...T.players.filter(p => !l.includes(p) && p.pos !== 'TW' && !p.red)]; };

// kind: Ablauf aus ablauf.js; m: Spiel, user: eigene Seite, venue: Hallendaten, fest: Spruch auf dem Banner, geg: wie der Gegner ein Unentschieden sieht. Fertig, sobald die Szene endet oder angetippt wird
export function play(kind, { m, user, venue: v = {}, fest = '', eigen = {}, geg = 'normal' }) {
  const S = SHOW[kind], W = m[user], D = m[user === 'home' ? 'away' : 'home'], fern = user === 'away', o = m.home.team, LW = W.look, LD = D.look, H = reihe(W), G = reihe(D), ein = kind.startsWith('einlauf'), gross = kind.startsWith('einlauf_gross'), [P, LP] = ein && fern ? [G, LD] : [H, LW], /* wer vorgestellt wird */ L = Math.min(2, v.licht || 0), a = Math.min(2, v.a || 0), anz = v.anz ?? -1, flammen = L > 1, farbe = strahl(LP.color);
  const we = W.team, bus = fern && v.support, motiv = gross && !fern && v.choreo; // Choreografie vor dem Derby, mitgereister Block auswärts
  const e = document.createElement('div'); e.className = 'einl'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', ein ? 'Die Mannschaften laufen ein. Tippen überspringt.' : 'Szene nach dem Abpfiff. Tippen überspringt.');
  e.innerHTML = `<div class="schau"><div class="cam${gross ? ' duster' : ''}"><div class="hl"></div><svg viewBox="0 0 1200 720"><g class="kids"></g><g class="fg"></g><g class="bn"></g></svg><canvas width="1200" height="720"></canvas><canvas class="hell" width="1200" height="720"></canvas><svg viewBox="0 0 1200 720"><g class="tf"></g></svg></div></div><div class="schild" hidden></div><p class="tippen">Tippen zum Überspringen</p>`;
  const q = s => e.querySelector(s), cam = q('.cam'), hl = q('.hl'), fg = q('.fg'), [cx, hx] = [...e.querySelectorAll('canvas')].map(c => c.getContext('2d')), figs = new Map(); let order = '', pub = '', wer = -2, breit = 1200;
  hl.innerHTML = hall({ day: 5, ...v, owner: o, show: true, gast: fern ? [bus ? 780 : 840, 1110, LW.color, LW.ink] : null, deko: bus ? reste(we, 230, v.rows || 2, [800, 890, 985, 1070], .7) : v.choreo && !ein && !fern ? reste(we, 230, v.rows || 2, [40, 150, 262, 480, 620, 760, 880, 985, 1100], .7) : '', score: ein ? [0, 0, m.away.team.short] : [m.home.score, m.away.score, m.away.team.short] });
  if (P === G) { q('.schild').style.setProperty('--club', LP.color); q('.schild').style.setProperty('--ink', LP.ink); }
  if (S.ruhig) hl.dataset.gast = 'ruhig';
  if (bus) hl.firstElementChild.insertAdjacentHTML('beforeend', band(we, 780, 1136, 230, 'Auswärts zu Hause'));
  if (fern && gross) hl.firstElementChild.insertAdjacentHTML('beforeend', `<g class="buh">${[[180, 216], [226, 168], [304, 214], [330, 160]].map(([x, y], i) => `<text x="${x}" y="${y}" font-size="${30 + i % 3 * 5}" text-anchor="middle" transform="rotate(${i % 2 ? 7 : -8} ${x} ${y})" style="animation-delay:${.25 + i * .22}s">${i % 2 ? 'Pfff!' : 'Buuuh!'}</text>`).join('')}</g>`);
  // Gang statt Kabinentür, mit Lücke in der Bande
  hl.firstElementChild.insertAdjacentHTML('beforeend', `<g transform="translate(415 266)"><path d="M-52 0V-104H52V0Z" fill="${['#8a5a36', 'var(--fan)', '#1d2430'][a]}" stroke="#1b1315" stroke-width="3"/><path d="M-38 0V-84H38V0Z" fill="#0d0a10" stroke="#1b1315" stroke-width="3"/><text y="-89" font-size="13" text-anchor="middle" fill="${a === 1 ? 'var(--fink)' : '#fff'}">${a ? esc(o.short.toUpperCase()) : 'KABINE'}</text>${a > 1 ? '<path d="M-46 -2V-84M46 -2V-84" fill="none" stroke="var(--fan)" stroke-width="4"/>' : ''}</g>${flammen && gross ? FEUER.map(([x, y]) => `<path d="M${x - 17} ${y + 6}L${x - 12} ${y - 12}H${x + 12}L${x + 17} ${y + 6}Z" fill="#2b2f38" stroke="#1b1315" stroke-width="3"/><path d="M${x - 9} ${y - 12}H${x + 9}" stroke="#ffb52e" stroke-width="4"/>`).join('') : ''}`);
  // Die Choreografie liegt über dem Publikum, aber hinter Tür, Anzeigetafel und Ständen
  const vor = motiv ? VOR : 0, bild = motiv && choreo(motiv, { T: o, L: LW, gegner: m.away.team.short, kapt: H.find(p => p.id === LW.kapt && p.pos !== 'TW') || H.find(p => p.pos !== 'TW'), tw: H.find(p => p.pos === 'TW') || H[0], rows: v.rows || 2 }); if (bild) hl.querySelector('[clip-path="url(#trib)"]').insertAdjacentHTML('afterend', bild.svg);
  if (ein) q('.kids').innerHTML = [0, 1, 2].flatMap(i => [-1, 1].map(s => ['kl1', 'kl2'].map((p, n) => `<g class="kd k${n}" transform="translate(${415 + s * (78 + i * 22)} ${292 + i * 36}) scale(${.42 + i * .07})">${man({ id: `kind${i}${s}`, last: 'x'.repeat(i + 3), age: 10 + i, nr: i * 2 + (s > 0 ? 1 : 2), pos: 'LA' }, { ...LP, kapt: null }, { pose: p, face: -s, flach: true })}</g>`).join(''))).join('');
  if (fest) q('.bn').innerHTML = `<g transform="translate(600 668)">${[-250, 250].map((x, i) => `<g transform="translate(${x} 6) scale(1.1)">${man({ id: `b${i}`, last: 'abcd', pos: 'LA', nr: '', age: 30 }, LW, { pose: 'hoch', face: i ? -1 : 1 })}</g>`).join('')}<path d="M-222 -122Q0 -104 222 -122V-50Q0 -32 -222 -50Z" fill="${esc(LW.color)}" stroke="#1b1315" stroke-width="3"/><text y="-64" font-size="${fest.length > 11 ? 42 : 46}" text-anchor="middle" fill="${esc(LW.ink)}">${esc(fest)}</text></g>`;
  // Jede Figur hält ihre Posen fertig gezeichnet bereit, umgeschaltet wird nur die Sichtbarkeit
  const fig = f => {
    const key = (f.gast ? 'g' : 'h') + f.p.id; let n = figs.get(key); if (!n) { n = document.createElementNS(NS, 'g'); n.innerHTML = '<ellipse cx="3" cy="2" rx="25" ry="7" fill="#0006"/><g></g>'; n.art = {}; figs.set(key, n); fg.append(n); }
    const k = `${f.pose}${f.face}${f.back ? 'b' : ''}${f.tief ? 't' : ''}`, b = n.lastChild; if (n.cur !== k) { if (n.art[n.cur]) n.art[n.cur].style.display = 'none'; n.cur = k; let g = n.art[k]; if (!g) { g = n.art[k] = document.createElementNS(NS, 'g'); g.innerHTML = man(f.p, f.gast ? LD : LW, { pose: f.pose, face: f.face, back: f.back, tief: f.tief, ball: false, flach: true }); b.append(g); } g.style.display = ''; }
    n.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${f.k.toFixed(3)})`); b.setAttribute('transform', `translate(0 ${(f.up || 0).toFixed(1)})`); n.y = f.y; n.seen = true;
  };
  const ruf = i => { // wer gerade einläuft, unten links und auf der Anzeigetafel
    if (wer === i) return; wer = i; const p = P[i], s = q('.schild'), t = q('.tf'); s.hidden = !p; t.innerHTML = ''; if (!p) return; s.innerHTML = `<b>${p.nr}</b><div><strong>${esc(p.name)} ${esc(p.last)}</strong><span>${POS_NAME[p.pos]}${p.id === LP.kapt ? ', Kapitän' : ''}${eig(eigen[p.id])}</span></div>`; s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    t.innerHTML = anz > 1 ? `<path d="M494 94H706L698 166H502Z" fill="${esc(LP.color)}"/><svg x="504" y="96" width="78" height="70" viewBox="-30 -124 60 58">${man(p, LP, { pose: 'ruhe' })}</svg><text x="640" y="134" font-size="44" text-anchor="middle" fill="${esc(LP.ink)}">${p.nr}</text><text x="640" y="157" font-size="${p.last.length > 10 ? 15 : 19}" text-anchor="middle" fill="${esc(LP.ink)}">${esc(p.last)}</text>` : anz === 1 ? `<path d="M498 102H702V162H498Z" fill="#0b0d14"/><text x="600" y="142" font-size="${p.last.length > 10 ? 22 : 28}" text-anchor="middle" fill="#ffb52e">${p.nr} ${esc(p.last)}</text>` : '';
  };
  const paint = z0 => {
    const t = Math.max(0, z0 - vor), fruh = z0 < vor; bild?.paint?.(hl, z0);
    const l = S.figs(t, H, G, fern, geg); for (const n of figs.values()) n.seen = false; l.forEach(fig); for (const n of figs.values()) n.style.display = n.seen ? '' : 'none';
    const z = [...figs.entries()].sort((x, y) => x[1].y - y[1].y), now = z.map(x => x[0]).join(); if (now !== order) { order = now; fg.append(...z.map(x => x[1])); }
    const p = fruh ? (z0 < .5 ? 'sitz' : 'hoch') : S.pub(t, fern, geg); if (p !== pub) hl.dataset.pub = pub = p;
    const [x0, y0, k] = fruh ? blick(z0, breit) : S.cam(t, fern, geg), hb = (fruh ? breit : 1200) / 2 / k, x = cl(x0, hb, 1200 - hb), y = cl(y0, 360 / k, 720 - 360 / k); cam.style.transform = `translate(${(600 - x * k) / 12}%, ${(360 - y * k) / 7.2}%) scale(${k})`;
    const d = S.dunkel(t), w = S.wer?.(t) ?? -1, spots = [];
    if (d > 0 && ein) { const own = l.filter(f => !f.gast !== fern); own.slice(-2).forEach((f, i, q) => spots.push([f.x, f.y, f.k, i === q.length - 1 ? 1 : cl(1 - (t - (S.T.rufe[w] ?? 0)) / .5)])); if (!own.length) spots.push([415, 268, .8, 1]); } else if (d > 0) for (const s of [[460, 500, 2.1], [740, 500, 2.1], [430, 700, 1.7], [770, 700, 1.7], [600, 690, 1.8]]) spots.push([...s, .8]);
    licht(cx, hx, { t, dunkel: d, stufe: L, anz, spots, farbe, nebel: gross && L > 0 });
    if (flammen && gross) feuer(hx, t, S.T.rufe, FEUER.map(([x, y]) => [x, y - 14, .62])); if (flammen && S.feuer) feuer(hx, t, S.feuer, [[150, 420, 1.1], [1050, 420, 1.1]]);
    if (S.konfetti) konfetti(cx, t, S.konfetti[0], S.konfetti[1] === 'gold' ? ['#ffd34a', '#fff3b0', '#e0a520', LW.color] : [LW.color, LW.ink, '#ffffff'], [70, 170, 300][a]);
    cx.globalAlpha = 1; if (fest) q('.bn').style.transform = `translateY(${(1 - cl((t - 2.2) / .7)) * 260}px)`; ruf(w);
  };
  const size = () => { const w = e.clientWidth, h = e.clientHeight, z = Math.max(w / 1200, h / 720); breit = Math.min(1200, w / z); q('.schau').style.cssText = `width:${1200 * z}px;height:${720 * z}px;left:${(w - 1200 * z) / 2}px;top:${(h - 720 * z) * .55}px`; };
  return new Promise(res => {
    app.append(e); app.classList.add('szene-an'); size(); const ro = new ResizeObserver(size); ro.observe(e); paint(0); let laut = !vor; if (vor) sound.act('choreo', KLANG); else sound.act(kind, S.T); const t0 = performance.now(); let over = false;
    const end = () => { if (over) return; over = true; document.removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', hide); ro.disconnect(); sound.acted(1); app.classList.remove('szene-an'); e.classList.add('zu'); setTimeout(() => e.remove(), 260); res(); };
    const key = x => { x.stopPropagation(); if (x.key === 'Tab') return; x.preventDefault(); if (!x.repeat) end(); }, hide = () => { if (document.hidden) end(); };
    e.onclick = x => { x.stopPropagation(); end(); }; document.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', hide);
    // Ruckelt es, bleibt das Publikum ruhiger und das Licht wird gröber gerechnet
    let last = 0, slow = 0, n = 0; const spar = () => { e.classList.add('spar'); for (const c of [cx, hx]) { c.canvas.width = 600; c.canvas.height = 360; c.scale(.5, .5); } };
    const frame = () => { if (over) return; if (!e.isConnected) return end(); const now = performance.now(), t = (now - t0) / 1000; if (last && n < 1e3) { n++; if (now - last > 45) slow++; if (n === 12) { if (slow > 7) { n = 1e3; spar(); } else n = slow = 0; } } last = now; if (t >= S.T.ende + vor) return end(); if (!laut && t >= vor) { laut = true; sound.act(kind, S.T); } paint(t); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
  });
}
