// Speichert sofort im Browser und dazu in der privaten Datenbank der Seite (gleicher Stand auf allen Geräten).
// In die Datenbank wird erst geschrieben, wenn sie einmal sicher gelesen wurde. Dort liegt alles gepackt, weil Dokumente begrenzt sind.
import { read as get, write as set, quick, persist, mark } from './store.js';
export const pack = S => JSON.stringify(S, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v)); // drei Nachkommastellen reichen
async function zip(s) {
  if (!globalThis.CompressionStream) return { s };
  const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192));
  return { z: btoa(t) };
}
async function unzip(d) { if (!d.z) return d.s; return new Response(new Blob([Uint8Array.from(atob(d.z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
const AWAY = 'Auf einem anderen Gerät liegt ein neuerer Stand. Lade die Seite neu, um ihn zu öffnen.';
// Gelöschtes hinterlässt eine Marke mit Zeitpunkt, sonst brächte ein anderes Gerät den alten Stand zurück
const HERE = 'Der Spielstand wird nur in diesem Browser gespeichert. Sichere ihn ab und zu als Datei, denn beim Löschen der Browserdaten geht er verloren.';
function shelf(key, path, valid) {
  let doc = null, busy = false, dirty = false, local = 0; const read = t => { try { const o = typeof t === 'string' ? JSON.parse(t) : t; return valid(o) ? o : null; } catch { return null; } };
  return {
    data: null, get current() { return this.data?.gone ? null : this.data; }, set current(o) { this.data = o; }, known: false, touched: false, where: HERE,
    async init(changed) {
      this.data = read(quick.get(key)); const big = read(await get(key)); if (big && !this.touched && (!this.data || big.savedAt > this.data.savedAt)) this.data = big;
      const done = () => { if (this.known) return; this.known = true; changed(); };
      if (!globalThis.claude?.use) return done();
      setTimeout(done, 9000);
      try {
        const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return done();
        const id = await user.id(); if (!id) return done();
        const d = db.doc(`data/users/${id}/${path}`), snap = await d.get(); if (snap.metadata?.fromCache) return done();
        const late = this.known, far = snap.exists ? read(await unzip(snap.data())) : null; if (snap.exists && !far) return done(); // Unlesbares nie überschreiben
        doc = d; this.where = 'Der Spielstand wird privat für dich gespeichert, auch für deine anderen Geräte.';
        if (far && (!this.data || far.savedAt > this.data.savedAt)) { if (late && this.touched) { doc = null; this.where = AWAY; } else this.current = far; }
        else if (this.data && this.data.savedAt !== far?.savedAt) this.push();
        if (late) changed(); else done();
      } catch (e) { console.warn('Datenbank nicht erreichbar', e); done(); }
    },
    put(S) {
      S.savedAt = Date.now(); this.current = S; this.touched = true; persist();
      const t = pack(S), n = ++local, fast = quick.set(key, t); set(key, t).then(ok => { if (n === local) mark(key, ok || fast || !!doc); });
      this.push();
    },
    async push() { // immer nur ein Schreibvorgang, danach der neueste Stand
      if (!doc) return; if (busy) { dirty = true; return; } busy = true;
      try { const at = this.data.savedAt; await doc.set({ ...(await zip(pack(this.data))), at }); }
      catch (e) { console.warn('Speichern in der Datenbank fehlgeschlagen', e); if (e?.code === 'permission-denied' || e?.code === 'permission_denied') { doc = null; this.where = HERE; } } // Gäste dürfen dort nicht schreiben
      busy = false; if (dirty) { dirty = false; this.push(); }
    },
  };
}
export const valid = o => o?.v === 1 && (o.gone === true || (Array.isArray(o.teams) && !!o.fixtures));
// Vier Speicherplätze. Platz 1 liegt dort, wo früher der einzige Stand lag. Ohne Auswahl gilt der zuletzt gespielte.
const shelves = [1, 2, 3, 4].map(n => shelf(n > 1 ? `hm-saison-${n}` : 'hm-saison', n > 1 ? `save${n}` : 'save', valid)), last = S => S.played ?? S.savedAt ?? 0; let at = 0;
const top = () => at || shelves.reduce((b, x, i) => (x.current && (!b || last(x.current) > last(shelves[b - 1].current)) ? i + 1 : b), 0) || 1;
export const save = {
  size: shelves.length, get known() { return shelves.every(x => x.known); }, get current() { return shelves[top() - 1].current; }, get where() { return shelves[top() - 1].where; },
  init(changed) { for (const x of shelves) x.init(() => { if (this.known) changed(); }); },
  list: () => shelves.map((x, i) => ({ n: i + 1, S: x.current })), free: () => shelves.findIndex(x => !x.current) + 1,
  use(n) { at = n; shelves[n - 1].touched = true; }, // ab jetzt wird auf diesem Platz gespielt
  open(n = top()) { this.use(n); return this.current; },
  put(S) { S.played = Date.now(); this.use(top()); shelves[at - 1].put(S); },
  write(n, S) { S.played ??= S.savedAt; shelves[n - 1].put(S); }, // ohne den Platz zu wechseln
  remove(n) { shelves[n - 1].put({ v: 1, gone: true }); if (at === n) at = 0; },
};
export const clubs = shelf('hm-vereine', 'clubs', o => o?.v === 1 && o.teams && typeof o.teams === 'object');
