// Speichert sofort im Browser und dazu in der privaten Datenbank der Seite (gleicher Stand auf allen Geräten).
// In die Datenbank wird erst geschrieben, wenn sie einmal sicher gelesen wurde. Dort liegt alles gepackt, weil Dokumente begrenzt sind.
const pack = S => JSON.stringify(S, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v)); // drei Nachkommastellen reichen
async function zip(s) {
  if (!globalThis.CompressionStream) return { s };
  const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192));
  return { z: btoa(t) };
}
async function unzip(d) { if (!d.z) return d.s; return new Response(new Blob([Uint8Array.from(atob(d.z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
const AWAY = 'Auf einem anderen Gerät liegt ein neuerer Stand. Lade die Seite neu, um ihn zu öffnen.';
function shelf(key, path, valid) {
  let doc = null, busy = false, dirty = false; const read = t => { try { const o = JSON.parse(t); return valid(o) ? o : null; } catch { return null; } };
  return {
    current: null, known: false, touched: false, where: 'Der Spielstand wird in diesem Browser gespeichert.',
    init(changed) {
      try { this.current = read(localStorage.getItem(key)); } catch { /* kein Speicher */ }
      const done = () => { if (this.known) return; this.known = true; changed(); };
      if (!globalThis.claude?.use) return done();
      setTimeout(done, 9000);
      (async () => {
        try {
          const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return done();
          const id = await user.id(); if (!id) return done();
          const d = db.doc(`data/users/${id}/${path}`), snap = await d.get(); if (snap.metadata?.fromCache) return done();
          const late = this.known, far = snap.exists ? read(await unzip(snap.data())) : null; if (snap.exists && !far) return done(); // Unlesbares nie überschreiben
          doc = d; this.where = 'Der Spielstand wird privat für dich gespeichert, auch für deine anderen Geräte.';
          if (far && (!this.current || far.savedAt > this.current.savedAt)) { if (late && this.touched) { doc = null; this.where = AWAY; } else this.current = far; }
          else if (this.current && this.current.savedAt !== far?.savedAt) this.push();
          if (late) changed(); else done();
        } catch (e) { console.warn('Datenbank nicht erreichbar', e); done(); }
      })();
    },
    put(S) {
      S.savedAt = Date.now(); this.current = S; this.touched = true;
      try { localStorage.setItem(key, pack(S)); } catch { /* Datenbank bleibt */ }
      this.push();
    },
    async push() { // immer nur ein Schreibvorgang, danach der neueste Stand
      if (!doc) return; if (busy) { dirty = true; return; } busy = true;
      try { const at = this.current.savedAt; await doc.set({ ...(await zip(pack(this.current))), at }); } catch (e) { console.warn('Speichern in der Datenbank fehlgeschlagen', e); }
      busy = false; if (dirty) { dirty = false; this.push(); }
    },
  };
}
export const save = shelf('hm-saison', 'save', o => o?.v === 1 && Array.isArray(o.teams) && o.fixtures);
export const clubs = shelf('hm-vereine', 'clubs', o => o?.v === 1 && o.teams && typeof o.teams === 'object');
