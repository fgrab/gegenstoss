// Hochgeladene Wappen: verkleinern, sichern, mitgeben. Jedes Bild liegt einzeln im privaten Bereich der Datenbank und als Kopie im Browser.
import { PICS } from './crest.js';
import { read, write, quick, mark } from './store.js';
export const goodPic = v => typeof v === 'string' && v.length < 2e5 && OK.test(v);
export const ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml';
const SIDE = 256, MIN = 48, MAX = 4096, BYTES = 8e6, KEY = 'hm-wappen', OK = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
export const INFO = `PNG, JPG, WebP oder SVG bis 8 MB. Ideal sind 512 × 512 Pixel mit durchsichtigem Hintergrund, möglich sind ${MIN} bis ${MAX} Pixel je Seite. Leere Ränder werden abgeschnitten, gespeichert wird in ${SIDE} Pixeln.`;
const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Das Bild lässt sich nicht lesen. Nimm bitte PNG, JPG, WebP oder SVG.')); i.src = src; });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
export async function shrink(file) {
  if (file.size > BYTES) throw new Error('Die Datei ist größer als 8 MB.'); const svg = /svg/.test(file.type) || /\.svg$/i.test(file.name || ''), src = URL.createObjectURL(svg ? new Blob([file], { type: 'image/svg+xml' }) : file);
  try {
    const i = await load(src); let w = i.naturalWidth || 512, h = i.naturalHeight || 512; if (svg) { const k = 512 / Math.max(w, h); w *= k; h *= k; }
    if (!svg && Math.min(w, h) < MIN) throw new Error(`Das Bild ist nur ${w} × ${h} Pixel groß. Es braucht mindestens ${MIN} Pixel je Seite.`); if (Math.max(w, h) > MAX) throw new Error(`Das Bild ist ${w} × ${h} Pixel groß. Erlaubt sind höchstens ${MAX} Pixel je Seite.`);
    const k = Math.min(1, 1024 / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), [c, x] = canvas(W, H); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data; let l = W, r = -1, t = H, b = -1; for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) if (d[(y * W + q) * 4 + 3] > 8) { if (q < l) l = q; if (q > r) r = q; if (y < t) t = y; if (y > b) b = y; }
    if (r < 0) throw new Error('Das Bild ist vollständig durchsichtig.'); const cw = r - l + 1, ch = b - t + 1; let url;
    for (const side of [SIDE, 192, 128]) { const s = Math.min(1, side / Math.max(cw, ch)), [o, y] = canvas(Math.max(1, Math.round(cw * s)), Math.max(1, Math.round(ch * s))); y.imageSmoothingQuality = 'high'; y.drawImage(c, l, t, cw, ch, 0, 0, o.width, o.height); url = o.toDataURL('image/webp', .9); if (url.length < 9e4) break; }
    return { url, note: `${svg ? 'SVG' : `${w} × ${h} Pixel`} übernommen, gespeichert mit ${Math.ceil(url.length * .75 / 1024)} KB.` };
  } finally { URL.revokeObjectURL(src); }
}
// ---------- Ablage ----------
let col = null, dirty = new Set(), busy = null, again = false;
const store = async () => { const x = { pics: { ...PICS }, dirty: [...dirty] }, big = await write(KEY, x), ok = big || quick.set(KEY, JSON.stringify(x)); if (big) quick.drop(KEY); mark(KEY, ok || !!col); }; // früher lagen die Bilder im kleinen Speicher
const keep = () => { if (busy) { again = true; return busy; } return busy = (async () => { do { again = false; await store(); } while (again); busy = null; })(); }; // viele Änderungen auf einmal ergeben nur wenige Schreibvorgänge
export async function loadPics() { let x = await read(KEY); if (!x) try { x = JSON.parse(quick.get(KEY)); } catch { /* noch keine Bilder */ } for (const [k, v] of Object.entries(x?.pics || {})) if (OK.test(v)) PICS[k] = v; dirty = new Set(x?.dirty || []); }
async function push(id) { if (!col) return; const now = PICS[id]; try { await (now ? col.doc(id).set({ img: now }) : col.doc(id).delete()); if (PICS[id] === now) { dirty.delete(id); keep(); } } catch (e) { console.warn('Wappen nicht in der Datenbank gesichert', e); } }
export function setPic(id, url) { if ((PICS[id] || null) === (url || null)) return; if (url && OK.test(url)) PICS[id] = url; else delete PICS[id]; dirty.add(id); keep(); return push(id); }
export async function initPics(changed) {
  if (!globalThis.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), me = db && user && await user.id(); if (!me) return; const c = db.collection(`data/users/${me}/lists/wappen`), snap = await c.get(); if (snap.metadata?.fromCache) return; col = c;
    const far = Object.fromEntries(snap.docs.map(d => [d.id, d.data().img]).filter(x => OK.test(x[1]))); let n = 0; // gespeicherter Stand gilt, außer hier wurde offline geändert
    for (const id of new Set([...Object.keys(far), ...Object.keys(PICS)])) if (!dirty.has(id) && PICS[id] !== far[id]) { if (far[id]) PICS[id] = far[id]; else delete PICS[id]; n++; }
    keep(); for (const id of [...dirty]) await push(id); if (n) changed();
  } catch (e) { console.warn('Wappen nicht geladen', e); }
}
// ---------- Datei ----------
export const exportPics = ids => Object.fromEntries(ids.filter(id => PICS[id]).map(id => [id, PICS[id]]));
export async function importPics(map, ids) { // ersetzt die Wappen der mitgelieferten Vereine, gibt die Zahl der unlesbaren zurück
  let bad = 0; for (const id of ids) { let url = null; if (Object.hasOwn(map, id)) { url = map[id]; try { if (!OK.test(url)) throw 0; const raw = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)), f = new Blob([raw], { type: url.slice(5, url.indexOf(';')) }); if (url.length > 9e4) url = (await shrink(f)).url; else await load(url); } catch { url = null; bad++; } } if (url || !Object.hasOwn(map, id)) await setPic(id, url); } await busy; return bad;
}
export async function saveFile(filename, data) {
  if (globalThis.claude?.use) {
    const d = await claude.use('downloads'); if (!d) return 'Hier nicht möglich, bitte als Text kopieren';
    try { await d.save({ filename, data }); return 'Datei gesichert'; } catch (e) { return { declined: 'Datei herunterladen', rate_limited: 'Bitte kurz warten und erneut tippen' }[e.code] || 'Hier nicht möglich, bitte als Text kopieren'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'Datei gesichert';
}
