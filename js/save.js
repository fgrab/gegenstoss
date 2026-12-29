// Spielstand: sofort im Browser, dazu in der privaten Datenbank der Seite (gleicher Stand auf allen Geräten).
// In die Datenbank wird erst geschrieben, wenn sie einmal sicher gelesen wurde.
const KEY = 'hm-saison'; let doc = null, busy = false, dirty = false;
const pack = S => JSON.stringify(S, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v)); // drei Nachkommastellen reichen
const read = t => { try { const o = JSON.parse(t); return o?.v === 1 && Array.isArray(o.teams) && o.fixtures ? o : null; } catch { return null; } };
export const save = {
  current: null, known: false, where: 'Der Spielstand wird in diesem Browser gespeichert.',
  init(changed) {
    try { this.current = read(localStorage.getItem(KEY)); } catch { /* kein Speicher */ }
    const done = () => { if (this.known) return; this.known = true; changed(); };
    if (!globalThis.claude?.use) return done();
    setTimeout(done, 9000);
    (async () => {
      try {
        const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return done();
        const id = await user.id(); if (!id) return done();
        const d = db.doc(`data/users/${id}/save`), snap = await d.get(); if (snap.metadata?.fromCache) return done();
        const late = this.known, far = snap.exists ? read(snap.data().s) : null; doc = d; this.where = 'Der Spielstand wird privat für dich gespeichert, auch für deine anderen Geräte.';
        if (far && (!this.current || far.savedAt > this.current.savedAt)) { if (late && this.touched) { doc = null; this.where = 'Auf einem anderen Gerät liegt ein neuerer Spielstand. Lade die Seite neu, um ihn zu öffnen.'; } else this.current = far; }
        else if (this.current) this.push();
        if (late) changed(); else done();
      } catch (e) { console.warn('Datenbank nicht erreichbar', e); done(); }
    })();
  },
  put(S) {
    S.savedAt = Date.now(); this.current = S; this.touched = true;
    try { localStorage.setItem(KEY, pack(S)); } catch { /* Datenbank bleibt */ }
    this.push();
  },
  async push() { // immer nur ein Schreibvorgang, danach der neueste Stand
    if (!doc) return; if (busy) { dirty = true; return; } busy = true;
    try { await doc.set({ s: pack(this.current), at: this.current.savedAt }); } catch (e) { console.warn('Speichern in der Datenbank fehlgeschlagen', e); }
    busy = false; if (dirty) { dirty = false; this.push(); }
  },
};
