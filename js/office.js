// Büro: alles zwischen zwei Spieltagen. Rechnet nichts selbst, sondern zeigt und bedient season.js.
import * as Z from './season.js';
import { save } from './save.js';
import { jersey } from './crest.js';
import { editOwn } from './editor.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const eur = v => `${Math.round(v).toLocaleString('de-DE')} €`, num = v => Math.round(v).toLocaleString('de-DE');
const round = v => eur(Math.round(v / 1000) * 1000);
const TABS = { buero: 'Büro', zeitung: 'Zeitung', tabelle: 'Tabelle', kader: 'Kader', training: 'Training', finanzen: 'Finanzen' };
const K = { w: 'S', d: 'U', l: 'N' }, KN = { w: 'Sieg', d: 'Unentschieden', l: 'Niederlage' };

export function office({ app, S, crest, esc, prep, start, tab = 'buero' }) {
  let view = tab, day = Math.max(0, S.results.length - 1), page = S.news.length - 1, rank = 'tore', liga = S.level || 1, news = '';
  const T = id => Z.team(S, id), me = Z.mine(S), put = () => save.put(S);
  const lamp = l => `<span class="lamps">${l.slice(-5).map(k => `<i class="${k}" title="${KN[k]}">${K[k]}</i>`).join('')}</span>`;
  const seg = (id, o, cur, label) => `<div class="seg" role="group" aria-label="${label}">${Object.entries(o).map(([k, n]) => `<button id="${id}-${k}" data-act="${id}" data-v="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
  const level = f => (f > 78 ? 'fit' : f > 60 ? 'tir' : 'low');
  const bar = f => `<i class="fb ${level(f)}" role="img" aria-label="Frische ${Math.round(f)} Prozent"><i style="width:${f}%"></i></i>`;
  const state = p => (p.inj ? `${p.injName}, noch ${Z.weeks(p.inj)}` : p.ban ? 'Gesperrt' : '');
  const chips = (id, o, cur) => `<div class="seg chips" role="group" aria-label="Rangliste">${Object.entries(o).map(([k, [n]]) => `<button id="${id}-${k}" data-act="${id}" data-v="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
  // Sieben des Spieltags in der Aufstellung von hinten nach vorn
  const seven = n => `<section class="seven"><h2>Sieben des Spieltags</h2><div class="form7">${n.seven.map(x => `<div class="s-${x.pos}${x.team === S.me ? ' own' : ''}">${crest(T(x.team))}<b>${esc(x.last)}</b><span>${esc(T(x.team).short)}, ${x.pos}</span><span>${esc(x.x)}</span></div>`).join('')}</div></section>`;
  const star = n => { const x = n.seven.find(y => y.id === n.star); return x ? `<div class="star">${crest(T(x.team))}<div><span>Spieler des Spieltags</span><b>${esc(x.last)}, ${esc(T(x.team).short)}</b><span>${esc(x.x)}, Note ${String(x.note).replace('.', ',')}</span></div></div>` : ''; };
  const nextHome = () => { for (let d = S.day; d < Z.days(S); d++) { const f = S.fixtures[d].find(x => x[0] === S.me); if (f) return { op: f[1], day: d }; } return null; };

  const tableRows = (rows, all, level = S.level || 1) => `<table class="lg"><thead><tr><th>Platz</th><th>Verein</th><th>Sp.</th>${all ? '<th class="wide">S/U/N</th><th class="wide">Tore</th>' : ''}<th>Diff.</th><th>Punkte</th>${all ? '<th class="wide">Form</th>' : ''}</tr></thead><tbody>${rows.map(({ t, i, mv }) => `<tr class="${t.id === S.me ? 'us' : ''}${level > 1 && i === Z.MOVE - 1 ? ' cut' : ''}${level < 3 && i === 9 - Z.MOVE ? ' cut' : ''}"><td>${i + 1}${mv ? ` <span class="${mv > 0 ? 'plus' : 'minus'}" aria-label="${mv > 0 ? 'verbessert' : 'verschlechtert'}">${mv > 0 ? '▲' : '▼'}</span>` : ''}</td><td><span class="cl">${crest(T(t.id))}${esc(T(t.id).short)}</span></td><td>${t.g}</td>${all ? `<td class="wide">${t.w}/${t.d}/${t.l}</td><td class="wide">${t.gf}:${t.ga}</td>` : ''}<td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td><b>${t.pts}:${t.g * 2 - t.pts}</b></td>${all ? `<td class="wide">${lamp(t.last)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
  const article = n => `<article class="paper"><div class="mast"><span>Hallen-Echo</span><span>${n.day + 1}. Spieltag</span></div><h1>${esc(n.title)}</h1><p>${esc(n.lead)}</p><p>„${esc(n.quote)}“ (der Trainer von ${esc(me.short)} nach dem Spiel)</p><div class="news">${n.items.map(x => `<div><h3>${esc(x.t)}</h3><p>${esc(x.x)}</p></div>`).join('')}</div></article>`;

  const cutNote = l => [l > 1 ? `Die ersten ${Z.MOVE} steigen auf` : '', l < 3 ? `die letzten ${Z.MOVE} steigen ab` : ''].filter(Boolean).join(', ').replace(/^d/, 'D') + '.';
  const V = {
    buero() {
      const tb = Z.table(S), idx = tb.findIndex(t => t.id === S.me), from = Math.max(0, Math.min(tb.length - 5, idx - 2)), rows = tb.map((t, i) => ({ t, i })).slice(from, from + 5), n = Z.next(S);
      if (S.over) return end(tb, idx);
      const op = T(n.op), oi = tb.findIndex(t => t.id === n.op), out = me.players.filter(p => p.inj || p.ban), plan = Z.currentPlan(S), tired = Z.ready(me).filter(p => Z.recovered(S, p, plan) < 75), todo = [];
      if (!S.sponsor) todo.push(['finanzen', 'Du brauchst einen Hauptsponsor', 'Drei Angebote liegen auf dem Tisch.']);
      if (Z.windowOpen(S)) todo.push(['kader', 'Das Transferfenster ist offen', `${S.market.length} Spieler sind zu haben, bis zum ersten Spieltag.`]);
      if (S.money < 0) todo.push(['finanzen', 'Das Konto ist im Minus', 'Prüfe den Ticketpreis und warte mit neuen Ausgaben.']);
      if (out.length) todo.push(['kader', `${out.length === 1 ? 'Ein Spieler fehlt' : `${out.length} Spieler fehlen`}`, out.map(p => `${p.last} (${state(p)})`).join(', ')]);
      if (tired.length) todo.push(['training', `${tired.length === 1 ? 'Ein Spieler wäre' : `${tired.length} Spieler wären`} beim Anwurf noch müde`, tired.slice(0, 4).map(p => p.last).join(', ')]);
      todo.push(['training', `Training: ${Z.FOCUS[plan.focus]}, ${Z.INTENS[plan.intens].toLowerCase()}`, S.trained ? 'Diese Woche schon absolviert.' : S.plan.auto ? 'Der Co-Trainer plant.' : 'Du planst selbst.']);
      const nh = nextHome(); if (nh) todo.push(['finanzen', `Ticketpreis ${S.price} €`, `Zum Heimspiel gegen ${T(nh.op).short} werden etwa ${num(Z.crowdFor(S, S.price, nh.op))} von ${num(me.cap)} Zuschauern erwartet.`]);
      const side = (t, i, sub) => `<div>${crest(t)}<h2>${esc(t.short)}</h2><p>${S.results.length ? `Platz ${i + 1}, ` : ''}Stärke ${Z.strength(t)}</p>${tb[i].last.length ? lamp(tb[i].last) : ''}${sub}</div>`, a = side(me, idx, ''), b = side(op, oi, '');
      return `<div class="next"><div class="in"><p>${S.day + 1}. Spieltag, ${n.venue === 'home' ? `Heimspiel in der ${esc(me.hall)}` : `auswärts in der ${esc(op.hall)}`}</p><div class="duel">${n.venue === 'home' ? a : b}<strong>gegen</strong>${n.venue === 'home' ? b : a}</div><button id="play" class="main" data-act="play">${S.sponsor ? 'Zum Spieltag' : 'Erst Sponsor wählen'}</button></div></div>
        <div class="in cols"><section><h2>Das steht an</h2><div class="todo">${todo.map(([t, h, x], i) => `<button id="todo-${i}" data-act="tab" data-v="${t}"><b>${esc(h)}</b><span>${esc(x)}</span></button>`).join('')}</div></section>
        <section><h2>Tabelle</h2>${tableRows(rows)}<p class="note" style="margin:8px 0 20px">Ziel des Vorstands: ${S.goal === 1 ? 'Meister werden' : `Platz ${S.goal} oder besser`}. ${cutNote(S.level || 1)}</p>${S.news.length ? `<button class="teaser" id="teaser" data-act="tab" data-v="zeitung"><span>Hallen-Echo</span><b>${esc(S.news.at(-1).title)}</b></button>` : S.note ? `<p class="coach">${esc(S.note)}</p>` : ''}</section></div>`;
    },
    zeitung() {
      if (!S.news.length) return '<div class="in pad"><h2>Zeitung</h2><p>Die erste Ausgabe erscheint nach dem ersten Spieltag.</p></div>';
      page = Math.max(0, Math.min(S.news.length - 1, page)); const n = S.news[page];
      return `<div class="in">${article(n)}${n.seven ? `<div class="cols">${seven(n)}<section>${star(n)}<h2>Ergebnisse</h2>${results(n.day)}</section></div>` : ''}<div class="cols" style="padding-top:0"><section><h2>Tabelle nach dem ${n.day + 1}. Spieltag</h2>${tableRows(Z.table(S, n.day + 1).map((t, i) => ({ t, i, mv: n.day ? Z.place(S, t.id, n.day) - 1 - i : 0 })))}</section><section>${n.seven ? '' : `<h2>Ergebnisse</h2>${results(n.day)}`}<h2>Ältere Ausgaben</h2><div class="seg"><button id="pg-a" data-act="page" data-v="-1" ${page ? '' : 'disabled'}>Vorige</button><button id="pg-b" data-act="page" data-v="1" ${page < S.news.length - 1 ? '' : 'disabled'}>Nächste</button></div></section></div></div>`;
    },
    tabelle() {
      const top = Z.ranking(S, rank).slice(0, 10), own = Z.ranking(S, rank).map((x, i) => ({ ...x, i })).filter(x => x.t.id === S.me && x.i >= 10)[0], row = ({ p, t, text }, i) => `<tr class="${t.id === S.me ? 'us' : ''}"><td>${i + 1}. ${esc(p.last)}, ${esc(t.short)}</td><td><b>${text}</b></td></tr>`;
      return `<div class="in pad"><div class="seg" role="group" aria-label="Liga" style="margin-bottom:16px">${[S, ...(S.others || [])].map(o => o.level || 1).sort().map(l => `<button id="liga-${l}" data-act="liga" data-v="${l}" aria-pressed="${liga === l}">${esc(Z.leagueName(S, l))}</button>`).join('')}</div>${tableRows(Z.table(liga === (S.level || 1) ? S : S.others.find(o => o.level === liga)).map((t, i) => ({ t, i })), true, liga)}<p class="note" style="margin-top:8px">${cutNote(liga)}</p><div class="cols"><section><h2>${day + 1}. Spieltag</h2><div class="seg" style="margin-bottom:10px"><button id="d-a" data-act="day" data-v="-1" ${day ? '' : 'disabled'}>Voriger</button><button id="d-b" data-act="day" data-v="1" ${day < Z.days(S) - 1 ? '' : 'disabled'}>Nächster</button></div>${results(day)}</section>
        <section><h2>Ranglisten</h2>${chips('rank', Z.RANKS, rank)}${top.length ? `<table><tbody>${top.map(row).join('')}${own ? row(own, own.i) : ''}</tbody></table>` : '<p>Noch keine Einträge.</p>'}${S.statsFrom && Z.SINCE.includes(rank) ? `<p class="note">Wird erst seit dem ${S.statsFrom + 1}. Spieltag gezählt.</p>` : ''}</section></div></div>`;
    },
    kader() {
      const order = ['TW', 'LA', 'RL', 'RM', 'RR', 'RA', 'KR'], P = [...me.players].sort((a, b) => order.indexOf(a.pos) - order.indexOf(b.pos) || Z.main(b) - Z.main(a)), ex = S.extra || [], n = S.results.length || 1;
      const mood = m => (m > 1.2 ? ['auf', 'gut'] : m < -1.2 ? ['ab', 'schwach'] : ['', 'normal']);
      const role = p => { const i = me.players.filter(x => x.pos === p.pos && Z.main(x) > Z.main(p)).length, r = Z.room(p); return `${i ? 'Ersatz' : 'Erste Wahl'}${r === 'kaum' ? (p.age >= 32 ? ', baut langsam ab' : '') : `, ${r} Luft nach oben`}`; };
      return `<div class="in pad">${news ? `<p class="coach" role="status">${esc(news)}</p>` : ''}${Z.windowOpen(S) ? shop() : ''}<h2>Was deinem Co-Trainer auffällt</h2><div class="news plain">${Z.hints(S).map(h => `<div><h3>${esc(h.t)}</h3><p>${esc(h.x)}</p></div>`).join('')}</div>
        <h2>Kader</h2><p class="note">Einzeltraining: Bis zu zwei Spieler lernen 60 % schneller, erholen sich aber schlechter (${ex.length} von 2 vergeben). Stärke ist beim Feldspieler Angriff/Abwehr, darunter der Rang unter allen Spielern der Liga auf dieser Position.</p><div class="roster">${P.map(p => { const [mc, mt] = mood(p.mood), d = Z.main(p) - p.start, s = p.s, k = Z.posRank(S, p), on = ex.includes(p.id), f = S.trained ? p.fresh : Z.recovered(S, p, Z.currentPlan(S)); return `<div class="${p.inj || p.ban ? 'off' : ''}"><div class="ps">${jersey(me, p.nr)}<b>${p.pos}</b></div><div class="who"><b>${esc(p.name)} ${esc(p.last)}</b><span class="${p.age <= 20 ? 'young' : ''}">${p.age} Jahre</span><span class="role">${role(p)}</span>${state(p) ? `<em>${esc(state(p))}</em>` : ''}</div><div><small>Stärke</small>${p.pos === 'TW' ? Math.round(p.gk) : `${Math.round(p.att)}/${Math.round(p.def)}`} <span class="note">Nr. ${k.n}</span></div><div><small>Entwicklung</small><span class="${d > .25 ? 'plus' : d < -.25 ? 'minus' : ''}">${d > 0 ? '+' : ''}${d.toFixed(1).replace('.', ',')}</span></div><div><small>Form</small><span class="fm ${mc}">${mt}</span></div><div><small>Frisch am Spieltag</small>${bar(f)}</div><div><small>Bilanz</small>${p.pos === 'TW' ? `${s.saves} Par.` : `${s.goals} Tore`} <span class="note">${Math.round(s.min / n)} Min./Sp.${s.games ? `, Note ${(s.grades / s.games).toFixed(1).replace('.', ',')}` : ''}</span></div><div><button id="ex-${esc(p.id)}" data-act="extra" data-v="${esc(p.id)}" aria-pressed="${on}" ${!on && ex.length >= 2 ? 'disabled' : ''}>Einzeltraining</button></div></div>`; }).join('')}</div></div>`;
    },
    training() {
      const af = Object.fromEntries(Object.keys(Z.RULES.upgrades).map(k => [k, Z.afford(S, k)])), plan = Z.currentPlan(S), top = Z.ready(me).sort((a, b) => a.fresh - b.fresh).slice(0, 8), lock = S.trained;
      const what = { angriff: 'Feldspieler verbessern vor allem den Angriff.', abwehr: 'Feldspieler verbessern vor allem die Abwehr.', tor: 'Torhüter lernen fast doppelt so schnell.', kondition: 'Spieler ermüden im Spiel langsamer. Kostet etwas Frische.', talente: 'Spieler bis 21 lernen fast doppelt so schnell, alle anderen kaum.', erholung: 'Deutlich mehr Frische und kaum Verletzungen, wenig Fortschritt.' };
      const how = { locker: 'Viel Erholung, wenig Fortschritt.', normal: 'Ausgewogen.', hart: 'Mehr Fortschritt, weniger Erholung, höheres Verletzungsrisiko.' };
      return `<div class="in pad cols"><section><h2>Trainingswoche</h2>${lock ? '<p class="coach">Diese Woche ist schon trainiert. Änderungen gelten ab der nächsten.</p>' : ''}<div class="opt"><span>Planung</span>${seg('auto', { ja: 'Co-Trainer plant', nein: 'Selbst planen' }, S.plan.auto ? 'ja' : 'nein', 'Planung')}</div>
        ${S.plan.auto ? `<div class="opt"><span>Vorgabe</span>${seg('mode', Z.MODES, S.plan.mode, 'Vorgabe')}<span class="note">${{ gewinnen: 'Hält die Mannschaft möglichst frisch.', balance: 'Wechselt die Schwerpunkte und gönnt müden Teams Erholung.', talente: 'Fördert Spieler bis 21 und nimmt dafür müde Beine in Kauf.' }[S.plan.mode]}</span></div><p class="coach">Diese Woche: <b>${Z.FOCUS[plan.focus]}, ${Z.INTENS[plan.intens].toLowerCase()}</b>. ${what[plan.focus]}</p>`
          : `<div class="opt"><span>Schwerpunkt</span>${seg('focus', Z.FOCUS, S.plan.focus, 'Schwerpunkt')}<span class="note">${what[S.plan.focus]}</span></div><div class="opt"><span>Belastung</span>${seg('intens', Z.INTENS, S.plan.intens, 'Belastung')}<span class="note">${how[S.plan.intens]}</span></div>`}
        <h2 style="margin-top:24px">Ausstattung</h2>${Object.entries(Z.RULES.upgrades).map(([k, u]) => { const l = Z.upLevel(S, k), c = Z.upCost(S, k); return `<div class="up"><div><b>${u.name}, Stufe ${l} von ${u.cost.length}</b><span>${u.text}</span>${c ? `<span class="af ${af[k].k}">${af[k].t}</span>` : ''}</div>${c ? `<button id="up-${k}" data-act="up" data-v="${k}" ${S.money < c ? 'disabled' : ''}>Ausbauen für ${eur(c)}</button>` : '<span>Voll ausgebaut</span>'}</div>`; }).join('')}<p class="note">Kontostand: ${eur(S.money)}</p></section>
        <section><h2>Frische zum nächsten Spiel</h2><p class="note">Deine acht müdesten Spieler${lock ? '' : ', nach dieser Trainingswoche'}. Unter 75 % sinkt die Leistung.</p>${top.map(p => { const f = lock ? p.fresh : Z.recovered(S, p, plan); return `<div class="fr"><span>${esc(p.last)}</span>${bar(f)}<span>${Math.round(f)} %</span></div>`; }).join('')}</section></div>`;
    },
    finanzen() {
      const nh = S.over ? null : nextHome(), sums = {}, last = {}, fc = S.over ? null : Z.forecast(S); for (const x of S.ledger) { sums[x.label] = (sums[x.label] || 0) + x.sum; if (x.day === S.day - 1) last[x.label] = (last[x.label] || 0) + x.sum; }
      const max = Math.max(1, ...Object.values(sums).map(Math.abs)), c = nh && Z.crowdFor(S, S.price, nh.op);
      return `<div class="in pad"><div class="cash"><h2>Kontostand</h2><strong class="${S.money < 0 ? 'minus' : ''}">${eur(S.money)}</strong></div>${fc && S.sponsor ? plan(fc) : ''}<div class="cols"><section>
        <h2>${S.sponsor ? 'Hauptsponsor' : 'Wähle deinen Hauptsponsor'}</h2>${S.sponsor ? `<p><b>${esc(S.sponsor.name)}</b>: ${eur(S.sponsor.week)} je Spieltag${S.sponsor.win ? `, ${eur(S.sponsor.win)} je Sieg` : ''}${S.sponsor.bonus ? `, ${eur(S.sponsor.bonus)} bei Platz ${S.goal} oder besser` : ''}.</p>` : `<div class="todo">${S.offers.map(o => `<button id="sp-${o.id}" data-act="sponsor" data-v="${o.id}"><b>${esc(o.name)}</b><span>${esc(o.text)} ${eur(o.week)} je Spieltag${o.win ? ` und ${eur(o.win)} je Sieg` : ''}${o.bonus ? ` und ${eur(o.bonus)} am Saisonende` : ''}. Erwarteter Kontostand am Saisonende: ${round(Z.forecast(S, o).end)}.</span></button>`).join('')}</div>`}
        <h2 style="margin-top:24px">Ticketpreis</h2>${nh ? `<div class="price"><button id="pr-a" data-act="price" data-v="-1" aria-label="Einen Euro weniger" ${S.price <= 4 ? 'disabled' : ''}>−</button><strong>${S.price} €</strong><button id="pr-b" data-act="price" data-v="1" aria-label="Einen Euro mehr" ${S.price >= 35 ? 'disabled' : ''}>+</button></div><p>Gegen ${esc(T(nh.op).short)} (${nh.day + 1}. Spieltag): etwa ${num(c)} von ${num(me.cap)} Zuschauern, rund ${eur(c * S.price)}.</p><p class="note">Günstige Karten machen auf Dauer neue Fans, teure vergraulen sie.</p>` : '<p>Diese Saison steht kein Heimspiel mehr an.</p>'}</section>
        <section><h2>Einnahmen und Ausgaben</h2>${S.ledger.length ? Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([l, v]) => `<div class="money"><span>${esc(l)}</span><b class="${v < 0 ? 'minus' : 'plus'}">${eur(v)}</b><i class="${v < 0 ? 'neg' : ''}"><i style="width:${Math.abs(v) / max * 100}%"></i></i></div>`).join('') + (Object.keys(last).length ? `<p class="note">Letzter Spieltag: ${eur(Object.values(last).reduce((a, b) => a + b, 0))}.</p>` : '') : `<p>Je Spieltag zahlst du ${eur(Z.wages(me))} Gehälter und ${eur(Z.lv(S).running)} laufende Kosten. Eintritt gibt es nur bei Heimspielen.</p>`}</section></div></div>`;
    },
  };
  function plan(f) {
    const old = Z.past(S), n = Z.days(S), all = [...old, ...f.exp, ...f.low, 0], hi = Math.max(...all), lo = Math.min(...all), W = 640, H = 190, x = d => 8 + d / n * (W - 16), y = v => 12 + (hi - v) / (hi - lo || 1) * (H - 24);
    const line = (l, o) => l.map((v, i) => `${i ? 'L' : 'M'}${x(i + o).toFixed(1)} ${y(v).toFixed(1)}`).join(''), band = `${line(f.exp, S.day)}${[...f.low].map((v, i) => [v, i]).reverse().map(([v, i]) => `L${x(i + S.day).toFixed(1)} ${y(v).toFixed(1)}`).join('')}Z`;
    chart = { old, f, n };
    const jobs = Object.entries(Z.RULES.upgrades).map(([k, u]) => ({ u, c: Z.upCost(S, k), a: Z.afford(S, k, f), l: Z.upLevel(S, k) + 1 })).filter(j => j.c);
    return `<section class="plan"><h2>Planung bis Saisonende</h2><div class="tiles"><div><span>Erwartet</span><b>${round(f.end)}</b><span>bei Platz ${f.place}, mit Prämien</span></div><div><span>Vorsichtig gerechnet</span><b>${round(f.endLow)}</b><span>bei Platz ${f.bad}, weniger Siege und Zuschauer</span></div><div><span>Kosten je Spieltag</span><b>${round(f.cost)}</b><span>Gehälter und Betrieb</span></div></div>
      <div class="chart" id="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Kontostand bisher und Prognose vor den Prämien am Saisonende"><path class="c0" d="M0 ${y(0)}H${W}"/><path class="cb" d="${band}"/><path class="cl" d="${line(old, 0)}"/><path class="cl cf" d="${line(f.exp, S.day)}"/><path class="cn" d="M${x(S.day)} 0V${H}"/><path class="cx" id="cx" d=""/></svg><p id="ctip" aria-live="polite">${tipText(S.day)}</p></div>
      <p class="note">Durchgezogen: bisher. Gestrichelt: erwartet. Fläche: bis zum vorsichtigen Verlauf. Waagerechte Linie: 0 €. Die Prämien am Saisonende kommen noch obendrauf.</p>
      ${jobs.length ? `<h3>Was du dir leisten kannst</h3>${jobs.map(j => `<div class="up"><div><b>${j.u.name}, Stufe ${j.l} für ${eur(j.c)}</b><span class="af ${j.a.k}">${j.a.t}</span></div><button data-act="tab" data-v="training">Zum Ausbau</button></div>`).join('')}` : ''}</section>`;
  }
  let chart = null;
  const tipText = d => { const { old, f } = chart, when = d ? `Nach dem ${d}. Spieltag` : 'Zu Beginn'; return d <= S.day ? `${when}: ${eur(old[d])}` : `${when}: erwartet ${round(f.exp[d - S.day])}, vorsichtig ${round(f.low[d - S.day])}`; };
  const hover = e => { const c = e.target.closest?.('#chart'); if (!c || !chart) return; const b = c.querySelector('svg').getBoundingClientRect(), d = Math.max(0, Math.min(chart.n, Math.round(((e.clientX - b.left) / b.width * 640 - 8) / 624 * chart.n))), px = 8 + d / chart.n * 624; $('cx').setAttribute('d', `M${px} 0V190`); $('ctip').textContent = tipText(d); };
  function results(d) {
    const done = S.results[d], rows = done || S.fixtures[d].map(([h, a]) => ({ h, a }));
    return `<table class="res"><tbody>${rows.map(x => `<tr class="${[x.h, x.a].includes(S.me) ? 'us' : ''}"><td>${esc(T(x.h).short)}</td><td>${esc(T(x.a).short)}</td><td><b>${done ? `${x.hs}:${x.as}` : 'offen'}</b></td></tr>`).join('')}</tbody></table>`;
  }
  function end(tb, idx) {
    const h = S.history.at(-1), ok = h.place <= h.goal, up = [...me.players].sort((a, b) => (Z.main(b) - b.start) - (Z.main(a) - a.start))[0];
    return `<div class="in"><article class="paper"><div class="mast"><span>Hallen-Echo</span><span>Saisonbilanz</span></div><h1>${h.moved === 'up' ? `Aufstieg! ${esc(me.short)} ist in der ${esc(Z.leagueName(S, S.level - 1))}` : h.place === 1 ? `${esc(me.short)} ist Meister!` : h.moved === 'down' ? `${esc(me.short)} steigt ab` : `${esc(h.champion)} ist Meister`}</h1><p>${esc(me.short)} beendet die ${S.year}. Saison in der ${esc(Z.leagueName(S))} auf Platz ${h.place}. ${ok ? 'Damit ist das Ziel des Vorstands erreicht.' : `Der Vorstand hatte Platz ${h.goal} erwartet und will im Sommer reden.`}</p><p>Torschützenkönig: ${esc(h.scorer)}.${Z.main(up) - up.start > .2 ? ` Den größten Sprung bei ${esc(me.short)} machte ${esc(up.last)} (+${(Z.main(up) - up.start).toFixed(1).replace('.', ',')}).` : ''}</p></article><button id="nexts" class="main" data-act="nexts">In die ${S.year + 1}. Saison</button><div class="pad">${S.history.length > 1 ? `<h2>Vereinschronik</h2><ul class="chron">${S.history.map(x => `<li>${x.year}. Saison: ${esc(Z.leagueName(S, x.level || 1))}, Platz ${x.place}${x.moved === 'up' ? ', aufgestiegen' : x.moved === 'down' ? ', abgestiegen' : ''}</li>`).join('')}</ul>` : ''}<h2>Abschlusstabelle</h2>${tableRows(tb.map((t, i) => ({ t, i })), true)}</div></div>`;
  }
  // Neuzugänge: Jeder ersetzt den schwächsten Spieler seiner Position
  function shop() {
    const val = p => (p.pos === 'TW' ? Math.round(p.gk) : `${Math.round(p.att)}/${Math.round(p.def)}`);
    return `<h2>Transferfenster</h2><p class="note">Offen bis zum ersten Spieltag, höchstens vier Neuzugänge (${S.signed || 0} bisher). Kontostand: ${eur(S.money)}. Mit jedem Neuzugang verlässt der genannte Spieler den Verein.</p><div class="roster shop">${S.market.map(({ p, fee }) => { const o = Z.replaced(S, p.pos), w = Z.wage(p) - Z.wage(o), r = Z.room(p); return `<div><div class="ps"><b>${p.pos}</b></div><div class="who"><b>${esc(p.name)} ${esc(p.last)}</b><span class="${p.age <= 20 ? 'young' : ''}">${p.age} Jahre</span><span class="role">${r === 'kaum' ? 'Ausgereift' : `${r === 'viel' ? 'Viel' : 'Etwas'} Luft nach oben`}</span></div><div><small>Stärke</small>${val(p)}</div><div><small>Ersetzt</small>${esc(o.last)} (${val(o)}, ${o.age} J.)</div><div><small>Gehalt je Spieltag</small>${w >= 0 ? '+' : ''}${eur(w)}</div><div><button id="buy-${esc(p.id)}" data-act="buy" data-v="${esc(p.id)}" ${S.money < fee ? 'disabled' : ''}>Holen für ${eur(fee)}</button></div></div>`; }).join('')}</div>`;
  }
  function go() {
    if (!S.sponsor) { view = 'finanzen'; return draw(true); }
    const note = Z.train(S), n = Z.next(S); put(); sound.wake();
    const out = me.players.filter(p => p.inj || p.ban).map(p => `${p.last} (${state(p)})`).join(', ');
    prep(T(n.home), T(n.away), n.venue, { match: Z.userMatch(S), note: `${note}${out ? ` Es fehlen: ${out}.` : ''}`,
      done(m, story) { Z.finishDay(S, m, story); put(); }, back(t = 'buero') { office({ app, S, crest, esc, prep, start, tab: t }); } });
  }
  function draw(top) {
    const act = document.activeElement?.id, tb = Z.table(S);
    app.innerHTML = `<div class="top hub"><div class="in"><div class="hd">${crest(me)}<div><h1>${esc(me.name)}</h1><p>${S.year}. Saison, ${esc(Z.leagueName(S))}${S.results.length ? `, Platz ${tb.findIndex(t => t.id === S.me) + 1}` : ''}, ${eur(S.money)}</p></div><div class="hb"><button id="own" data-act="own">Verein bearbeiten</button><button id="menu" data-act="menu">Startbildschirm</button></div></div><nav class="nav" aria-label="Bereiche">${Object.entries(TABS).map(([k, l]) => `<button id="nav-${k}" data-act="tab" data-v="${k}" ${view === k ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</nav></div></div>${V[view]()}`;
    if (top) window.scrollTo(0, 0); else if (act) $(act)?.focus({ preventScroll: true });
    const nav = app.querySelector('.nav'), cur = nav.querySelector('[aria-current]'); nav.scrollLeft = cur.offsetLeft - nav.clientWidth / 2 + cur.clientWidth / 2;
  }
  const ACT = {
    tab(v) { view = v; news = ''; draw(true); }, play: go, liga(v) { liga = +v; draw(); }, own() { app.onclick = app.onpointermove = app.onpointerdown = null; editOwn({ app, S, me, back: () => office({ app, S, crest, esc, prep, start, tab: view }) }); },
    buy(v) { const x = Z.sign(S, v); if (x) { put(); news = `${x.p.name} ${x.p.last} ist da, ${x.out.last} verlässt den Verein.`; } draw(true); }, rank(v) { rank = v; draw(); }, extra(v) { if (Z.toggleExtra(S, v)) put(); draw(); }, menu() { app.onclick = app.onpointermove = app.onpointerdown = null; start(); },
    page(v) { page += +v; draw(true); }, day(v) { day += +v; draw(); },
    auto(v) { S.plan.auto = v === 'ja'; put(); draw(); }, mode(v) { S.plan.mode = v; put(); draw(); }, focus(v) { S.plan.focus = v; put(); draw(); }, intens(v) { S.plan.intens = v; put(); draw(); },
    up(v) { if (Z.invest(S, v)) put(); draw(); }, price(v) { S.price = Math.max(4, Math.min(35, S.price + +v)); put(); draw(); },
    sponsor(v) { S.sponsor = S.offers.find(o => o.id === v); put(); view = 'buero'; draw(true); }, nexts() { Z.nextSeason(S); put(); office({ app, S, crest, esc, prep, start }); },
  };
  app.onpointermove = app.onpointerdown = hover;
  app.onclick = e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset.v); };
  draw(true);
}
