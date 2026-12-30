// Ablage im Browser. IndexedDB hat viel Platz, localStorage schreibt sofort und dient als zweite Kopie für Spielstände.
let db; const open = () => (db ||= new Promise(res => {
  const end = v => res(v); setTimeout(end, 3000, null); // manche privaten Fenster antworten nie
  try { const q = indexedDB.open('gegenstoss', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); db = null; }; end(q.result); }; q.onerror = () => end(null); } catch { end(null); }
}));
const run = async (mode, f) => { const d = await open(); if (!d) throw new Error('keine IndexedDB'); return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const read = async key => { try { return await run('readonly', s => s.get(key)); } catch { return undefined; } };
export const write = async (key, v) => { try { await run('readwrite', s => s.put(v, key)); return true; } catch { return false; } };
export const quick = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, v) { try { localStorage.setItem(key, v); return true; } catch { this.drop(key); return false; } }, drop(key) { try { localStorage.removeItem(key); } catch { /* nichts da */ } } }; // Veraltetes nicht stehen lassen
export const persist = () => { try { navigator.storage?.persist?.().catch(() => {}); } catch { /* freiwillig */ } }; // bittet den Browser, die Daten nicht wegzuräumen
// Meldet, ob gerade etwas gar nicht gesichert werden konnte
const lost = new Set(); let tell = () => {}; export const onLost = f => { tell = f; }; export function mark(key, ok) { const n = lost.size; ok ? lost.delete(key) : lost.add(key); if (n !== lost.size) tell([...lost]); }
