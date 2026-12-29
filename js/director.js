// Szenenregie: entscheidet, welches Ereignis eine Radio-Szene wird und welches nur im Ticker steht.
export const SCENES = { target: 12, max: 15 };
export class Director {
  constructor(rng) { this.r = rng; this.used = 0; this.lastT = -999; this.log = []; this.first = false; this.runs = {}; }
  tags(e) {
    const g = [], [h, a] = e.score, [bh, ba] = e.before;
    if (e.type === 'goal') {
      if (!this.first) { this.first = true; g.push('first'); }
      const mine = e.side === 'home' ? h - a : a - h, was = e.side === 'home' ? bh - ba : ba - bh;
      if (was === 0 && h + a > 1) g.push('lead'); if (was === -1) g.push('level'); if (mine === 1 && was === 0 && e.t > 3300) g.push('late');
      if (e.run >= 4 && !(this.runs[e.side] > e.t - 500)) g.push('run');
      if (e.p.age <= 19 && e.p.goals === 1) g.push('youth');
      if (e.p.goals === 8) g.push('star');
      if (e.how === 'leer') g.push('empty');
    }
    if (e.type === 'save' && e.k.streak >= 3) g.push('wall');
    if (e.last) g.push('buzzer');
    return g;
  }
  // liefert null (Ticker) oder die Schlagworte der Szene
  judge(e) {
    if (!['goal', 'save', 'miss', 'block', 'red', 'two', 'turnover'].includes(e.type)) return null;
    const g = this.tags(e), has = x => g.includes(x);
    const w = { goal: 1, save: .95, miss: .6, block: .55, turnover: .45, two: .5, red: 1 }[e.type];
    let s = e.swing * 5 * w + this.r() * .22;
    const add = { first: .45, lead: .16, level: .12, late: .5, run: .5, youth: .35, star: .35, empty: .4, wall: .4, buzzer: .25 };
    for (const x of g) s += add[x];
    if (e.how === 'sieben') s += .15; if (e.how === 'konter') s += .06; if (e.type === 'red') s += 1.3; if (e.type === 'two') s += e.nth > 1 ? .2 : 0;
    const diff = Math.abs(e.score[0] - e.score[1]);
    // Budget: in der Schlussphase eines engen Spiels bleiben Szenen übrig
    const due = SCENES.target * (e.t < 3000 ? e.t / 3600 * .87 : .725 + (e.t - 3000) / 600 * .275);
    const gap = e.t > 3300 && diff <= 2 ? 25 : 110;
    const need = .53 + (this.used - due) * .17 + (e.t < 700 ? .14 : e.t > 1800 && e.t < 3000 ? -.09 : 0) + (e.t - this.lastT < gap ? .6 : 0);
    const must = e.forced || (e.last && e.half === 2 && diff <= 1);
    if (!must && (this.used >= SCENES.max - 1 || s < need)) return null;
    if (this.used >= SCENES.max + 1) return null;
    this.used++; this.lastT = e.t; if (has('run')) this.runs[e.side] = e.t;
    this.log.push(e); return g;
  }
}
