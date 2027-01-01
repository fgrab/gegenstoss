// Das kleine Mischpult: Ton an oder aus, drei Regler und das Tippgeräusch. Öffnet sich über jeder Ansicht zwischen den Spielen.
import { sound } from './sound.js';
import { scenes } from './einlauf.js';
import { over, shut, app, id as $ } from './stage.js';
export const speaker = () => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 12H10L18 5V27L10 20H4Z" fill="currentColor"/>${sound.on ? '<path d="M22 11Q26 16 22 21M25 7Q32 16 25 25" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>' : '<path d="M22 12L30 20M30 12L22 20" fill="none" stroke="#ff8a75" stroke-width="3" stroke-linecap="round"/>'}</svg>`;
export function mixer(back) {
  const L = sound.levels, row = (k, n) => `<label><b>${n}</b><input type="range" id="mx-${k}" min="0" max="100" step="5" value="${L[k]}"><output id="mo-${k}">${L[k]}</output></label>`;
  over(`<h1>Ton und Szenen</h1><div class="pultreihe">${row('m', 'Musik')}${row('k', 'Kulisse')}${row('e', 'Effekte')}</div><p>Effekte regeln auch Jubel, Pfiffe und Sirene im Spiel.</p><div class="acts reihe"><button class="knopf" id="mx-an"></button><button class="knopf" id="mx-tip"></button><button class="knopf" id="mx-sz"></button><button class="knopf main" id="mx-ok">Fertig</button></div>`);
  const d = app.querySelector('.over'), text = () => { $('mx-an').textContent = `Ton: ${sound.on ? 'an' : 'aus'}`; $('mx-sz').textContent = `Einlauf und Jubel: ${scenes.on ? 'an' : 'aus'}`; $('mx-tip').textContent = `Knöpfe tippen: ${sound.levels.tip ? 'an' : 'aus'}`; }, close = () => { document.removeEventListener('keydown', esc, true); shut(); back?.(); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  text(); document.addEventListener('keydown', esc, true); $('mx-ok').focus({ preventScroll: true });
  d.oninput = e => { const k = e.target.id.slice(3); sound.level(k, +e.target.value); $(`mo-${k}`).textContent = e.target.value; }; d.onchange = e => { if (e.target.id === 'mx-e') sound.fx('kasse'); };
  d.onclick = e => { e.stopPropagation(); const b = e.target.closest('button')?.id; if (b === 'mx-an') { sound.toggle(); text(); } else if (b === 'mx-tip') { sound.level('tip', !sound.levels.tip); text(); if (sound.levels.tip) sound.fx('tippen'); } else if (b === 'mx-sz') { scenes.toggle(); text(); } else if (b === 'mx-ok' || e.target === d) close(); };
}
