// Die Bühne: eine Fläche von mindestens 1120 x 700, die sich jedem Tablet und Computer anpasst. Dazu kleine Helfer für alle Ansichten.
import { crest, kitOf, readable, badge } from './crest.js';
export const app = document.getElementById('app'), id = x => document.getElementById(x);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const eur = v => `${Math.round(v).toLocaleString('de-DE')} €`.replace('-', '−'), num = v => Math.round(v).toLocaleString('de-DE'), one = v => v.toFixed(1).replace('.', ',').replace('-', '−');
export const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const lookOf = t => { const k = kitOf(t); return { color: k.a, ink: readable(k.a, k.b), kit: k.pat, hose: k.h, wap: badge(t) }; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
let sized = () => {};
export const onSize = f => { sized = f || (() => {}); };
export const ratio = () => app.clientHeight / app.clientWidth;
export function size() {
  const v = id('view'), w = v.clientWidth, h = v.clientHeight, q = Math.min(w / 1120, h / 700), k = q > 1 ? 1 + (q - 1) * .7 : q, H = Math.min(h, w * .82);
  app.style.width = `${w / k}px`; app.style.height = `${H / k}px`; app.style.transform = `translateY(${Math.max(0, (h - H) / 2)}px) scale(${k})`; sized();
}
export const colors = o => { for (const [k, v] of Object.entries(o)) app.style.setProperty(`--${k}`, v); };
export const clubColors = t => colors({ club: t.color, ink: readable(t.color, t.ink) });
export const side = (t, r, sub = '') => `<div class="team${r ? ' r' : ''}">${r ? '' : crest(t)}<b>${esc(t.short)}${sub ? `<small>${sub}</small>` : ''}</b>${r ? crest(t) : ''}</div>`;
export const tabs = (name, o, cur) => `<div class="reiter" role="group" aria-label="${esc(name)}">${Object.entries(o).map(([k, n]) => `<button id="s-${k}" data-act="sub" data-v="${k}" aria-pressed="${k === cur}">${esc(n)}</button>`).join('')}</div>`;
export const seg = (act, o, cur, label) => `<div class="chips" role="group" aria-label="${label}">${Object.entries(o).map(([k, n]) => `<button id="${act}-${k}" data-act="${act}" data-v="${k}" aria-pressed="${cur === k}">${esc(n)}</button>`).join('')}</div>`;
export const wert = (n, v, pct, neg) => `<div class="wert${neg ? ' neg' : ''}"><span>${n}</span><b>${v}</b><div><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div></div>`;
export const dl = l => `<dl>${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
export const level = e => (e >= 75 ? 'fit' : e > 55 ? 'tir' : 'low');
export const bar = (v, out) => (out ? '<em class="aus">fehlt</em>' : `<span class="en" role="img" aria-label="${Math.round(v)} Prozent"><i class="${level(v)}" style="width:${v}%"></i></span>`);
export const over = h => { shut(); app.insertAdjacentHTML('beforeend', `<div class="over"><div class="dlg" role="dialog" aria-modal="true">${h}</div></div>`); app.querySelector('.dlg button')?.focus({ preventScroll: true }); };
export const shut = () => app.querySelector('.over')?.remove();
// Tastaturfokus nach dem Neuzeichnen zurückgeben
export const refocus = x => x && id(x)?.focus({ preventScroll: true });
addEventListener('resize', size);
