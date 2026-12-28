(() => {
'use strict';
const BL = window.BL, ui = BL?.ui, rot = document.getElementById('v-rapport'); if (!ui || !rot) return;
const { M, H, esc, no, n1, ms } = BL, { ikon, bilde } = ui, NB = '\u00a0';
const plus = (t, n) => +BL.dag(t, n), idag = () => BL.dag0(), ukedag = t => (new Date(t).getDay() + 6) % 7, snart = () => Date.now() + M;
const mnd0 = (t, n = 0) => { const d = new Date(t); return +new Date(d.getFullYear(), d.getMonth() + n, 1); };
function periode(del, t) { const d = BL.sod(t); if (del === 'dag') return [d, plus(d, 1)]; if (del === 'sju') return [plus(d, -7), plus(d, 1)]; if (del === 'mnd') return [mnd0(d), mnd0(d, 1)]; const a = plus(d, -ukedag(d)); return [a, plus(a, 7)]; }
function ukenr(a) { const to = plus(a, 3), j4 = +new Date(new Date(to).getFullYear(), 0, 4); return 1 + Math.round((BL.dagnr(to) - BL.dagnr(j4) + ukedag(j4) - 3) / 7); }
function forste() { const g = BL.grunn(), nu = idag(); if (g) return Math.min(nu, +g.B); const l = [BL.L, BL.W].map(x => x.findLast(e => isFinite(ms(e.t)))).filter(Boolean).map(e => ms(e.t)); return Math.min(nu, ...l.map(BL.sod)); }
const ute = t => BL.fraDag > forste() && t <= BL.fraDag && t <= idag(), mangler = t => BL.live && ute(t);
let minne = new Map(), kilde = null, etter = new Map(), sovnen = null, maalene = null;
function rader(a) { if (kilde !== BL.L) { kilde = BL.L; minne = new Map(); etter = new Map(); sovnen = maalene = null; for (const e of BL.alle()) { const k = String(e.t).slice(0, 10); if (etter.has(k)) etter.get(k).push(e); else etter.set(k, [e]); } } return etter.get(BL.loc(a).slice(0, 10)) || []; }
function maltidene(l) {
  const o = []; let x = null;
  for (const e of l) { if (e.k !== 'mat') continue; const t = ms(e.t); if (!x || x.t - t > 45 * M) o.push(x = { t, ml: 0, mm: 0, min: 0, br: 0 }); x.t = t; const ml = +e.ml || 0; x.ml += ml; x.mm += Math.min(ml, +BL.mmAv(e) || 0); if (e.mate === 'bryst') { x.br++; x.min += +e.min || 0; } }
  return o.reverse();
}
const planlagte = (a, b) => { rader(idag()); return (maalene ||= BL.maltider(1 / 0).filter(x => BL.avPlan(x) && x.rader.every(e => typeof e.ml === 'number' && e.ml > 0))).filter(x => x.fra >= a && x.t < b); };
function sovn() {
  rader(idag()); if (sovnen) return sovnen; const naa = Date.now(), k = BL.sovn.okter(), mat = BL.L.filter(e => e.k === 'mat').map(e => ms(e.t)), l = [], glemt = [], hud = [];
  for (let i = k.length - 1; i >= 0; i--) {
    const x = k[i], f = BL.sovn.slutt(k, i, naa); if (x.s > naa) continue;
    if (f == null || x.on && mat.some(t => t > x.s + 30 * M && t < f)) { glemt.push(x); continue; }
    if (!(f > x.s)) continue; if (x.e.sted === 'hud') hud.push([x.s, f]); const y = l.at(-1); if (y && x.s < y[1]) y[1] = Math.max(y[1], f); else l.push([x.s, f]);
  }
  return sovnen = { l, glemt, hud };
}
const slaa = l => { const o = []; for (const [s, f] of [...l].sort((x, y) => x[0] - y[0])) { const y = o.at(-1); if (y && s <= y[1]) y[1] = Math.max(y[1], f); else o.push([s, f]); } return o; };
const biter = (l, a, b) => l.map(([s, f]) => [Math.max(s, a), Math.min(f, b)]).filter(([s, f]) => f > s), lengde = l => { const n = l.reduce((x, [s, f]) => x + f - s, 0); return n < M / 2 ? 0 : n; };
function dagen(a) {
  const R = rader(a); let d = minne.get(a); if (d) return d;
  const b = plus(a, 1), nu = idag(), z = Math.min(b, Date.now()), g = BL.grunn(), r = BL.sum(a - 1, Math.min(b - 1, snart())), w = BL.wts().findLast(x => x.d >= a && x.d < b && x.d <= snart()), l = R.filter(e => ms(e.t) <= snart()), antall = k => l.reduce((n, e) => n + (e.k === k ? BL.antall(e) : 0), 0), maal = maltidene(l);
  for (const p of planlagte(a, b)) { const x = maal.find(x => x.t === p.fra); if (x) x.pl = p.pl; }
  d = { k: BL.loc(a).slice(0, 10), a, b, idag: a === nu, hel: a < nu && !(g && a === +g.B), m: r.m, ml: r.ml, mm: r.mm, me: r.me, br: r.br, v: r.v, a_: r.a, p: r.p, pn: antall('pump'), bl: antall('bleie'),
    s: lengde(biter(sovn().l, a, z)), hud: z > a ? BL.hud.total(a, z) : 0, g: w ? w.g : null, farger: farge(l), maal, rader: l }; minne.set(a, d); return d;
}
const dagene = (a, b) => { const o = []; for (let t = Math.max(a, forste()), z = Math.min(b, plus(idag(), 1)); t < z; t = plus(t, 1)) o.push(dagen(t)); return o; };
function farge(l) { const o = []; for (const e of [...l].reverse()) if (e.k === 'bleie' && e.a && e.farge) { const f = o.find(x => x[0] === e.farge), n = BL.antall(e); if (f) f[1] += n; else o.push([e.farge, n]); } return o; }
const SLAG = { ml: [e => e.k === 'mat' && e.ml > 0, d => d.ml > 0], m: [e => e.k === 'mat', d => d.m > 0], bl: [e => e.k === 'bleie', d => d.bl > 0], s: [e => e.k === 'sovn', d => d.s > 0], p: [e => e.k === 'pump', d => d.p > 0], hud: [e => e.k === 'hud', d => d.hud > 0] };
function startet(k) { const e = BL.L.findLast(e => SLAG[k][0](e) && isFinite(ms(e.t))); if (!e) return 0; const d = BL.sod(ms(e.t)), alt = BL.grunn() && BL.fraDag <= forste(); return alt || d >= plus(BL.fraDag, 14) ? d : 0; }
const summen = (D, f) => D.reduce((s, d) => s + d[f], 0), fort = (D, k) => D.filter(SLAG[k][1]);
const teller = (D, k) => { const s = startet(k); return fort(D, k).filter(d => d.hel && d.a !== s); };
const snitt = (D, k, f = k) => { const l = teller(D, k); return l.length >= 2 ? summen(l, f) / l.length : null; };
const mellom = (D, k, f = k) => { const l = teller(D, k).map(d => d[f]); return l.length >= 2 ? [Math.min(...l), Math.max(...l)] : null; };
function vekten(del, a, b) {
  const w = BL.wts().filter(x => x.d < b && x.d <= snart()), x = w.at(-1); if (!x) return null;
  const ref = del === 'dag' ? w.at(-2) : w.findLast(y => y.d < a) || w.find(y => y.d >= a), ny = y => ({ g: y.g, t: y.d, fodt: !!y.birth }), r = ref && ref !== x ? ny(ref) : null, f = +BL.I.fvekt || 0;
  return { ...ny(x), i: x.d >= a, ref: r, d: r ? x.g - r.g : null, df: f && !x.birth ? x.g - f : null, alle: w.map(ny) };
}
function maten(del, D, a, naa) {
  const ml = summen(D, 'ml'), mm = summen(D, 'mm'), s = snitt(D, 'ml'), B = s != null ? teller(D, 'ml') : D, alle = B.flatMap(d => d.maal), l = alle.filter(x => x.ml > 0); let foer = null;
  if (del === 'dag') { const g = plus(a, -1); if (g >= forste()) { if (naa) { const y = new Date(); y.setDate(y.getDate() - 1); foer = BL.sum(g - 1, +y).ml || null; } else foer = dagen(g).ml || null; } }
  else if (del !== 'sju' && s != null && a > forste()) { const [p] = periode(del, plus(a, -1)); if (!ute(Math.max(p, forste()))) foer = snitt(dagene(p, a), 'ml'); }
  const plan = D.length ? BL.planSum(planlagte(D[0].a, D.at(-1).b)) : null;
  return { ml, mm, me: ml - mm, pct: BL.pct({ ml: summen(B, 'ml'), mm: summen(B, 'mm') }), m: summen(D, 'm'), per: l.length ? Math.round(summen(B, 'ml') / l.length) : null, uten: alle.length - l.length, br: summen(D, 'br'), brMin: D.reduce((s, d) => s + d.maal.reduce((q, x) => q + x.min, 0), 0), dager: fort(D, 'm').length, n: teller(D, 'ml').length, snitt: s, spenn: mellom(D, 'ml'), mn: teller(D, 'm').length, mSnitt: snitt(D, 'm'), foer, ...(plan ? { plan } : {}) };
}
function hudSov(a, z) { const naa = Date.now(), k = BL.hud.okter(), h = k.map((x, i) => [x.s, BL.hud.slutt(k, i, naa)]).filter(x => x[1] > x[0]), s = biter(sovn().hud, a, z); return s.length ? lengde(slaa([...s, ...biter(h, a, z)])) - lengde(slaa(biter(h, a, z))) : 0; }
function siste24() {
  const naa = Date.now(); if (new Date(naa).getHours() >= 12) return null; const x = BL.siste24(naa), r = x.r, a = naa - 24 * H, bl = x.rader.reduce((n, e) => n + (e.k === 'bleie' ? BL.antall(e) : 0), 0), s = sovn().glemt.some(y => y.s > a) ? null : lengde(biter(sovn().l, a, naa));
  return r.m || bl || s ? { a, b: naa, m: r.m, ml: r.ml, br: r.br, bl, v: r.v, a_: r.a, s } : null;
}
const svar = q => String(q.svar ?? '').trim();
function proven(a, b) {
  const x = e => ({ d: e.d, tall: e.tall, kort: e.kort, maate: BL.MAATE[e.maate] || '', skjema: e.skjema });
  return BL.proveserier(snart()).flatMap(({ slag, navn, enhet, rader: l }) => { const inne = l.filter(e => e.d >= a && e.d < b); if (!inne.length) return []; const s = inne.pop(), f = l[l.indexOf(s) - 1]; return [{ slag, navn, enhet, ...x(s), foer: f ? x(f) : null, andre: inne.reverse().map(x) }]; });
}
const CA = 'ca.: lest av skjemaet fra sykehuset', harCa = P => P.some(p => p.skjema || (p.andre.length ? p.andre.some(e => e.skjema) : p.foer?.skjema));
const unike = l => l.sort((x, y) => x - y).filter((t, i) => !i || t - l[i - 1] > 10 * M);
function data(del, t = Date.now()) {
  rader(idag()); const [a, b] = periode(del, t), nu = idag(), naa = a <= nu && nu < b, z = Math.min(b, Date.now()), D = dagene(a, b), R = D.flatMap(d => d.rader), eldst = [...R].sort((x, y) => x.t < y.t ? -1 : x.t > y.t ? 1 : 0), so = biter(sovn().l, a, z), akt = naa ? BL.sovn.aktiv() : null, T = eldst.filter(e => e.k === 'temp' && isFinite(+e.c) && e.c !== null && e.c !== '');
  const inne = x => x >= a && x < b && x <= snart(), vaknet = e => { const f = ms(e.slutt); return isFinite(f) ? f : ms(e.t); }, V = BL.L.filter(e => e.k === 'sovn' && (e.vekket || e.trott) && inne(vaknet(e))), glemt = sovn().glemt.filter(x => inne(x.s));
  const dr = BL.DR.map(x => { const s = BL.drStart(x), g = D.filter(d => d.rader.some(e => e.k === 'dr' && e.hva === x.k)); return { k: x.k, navn: x.navn, gitt: g.length, av: D.filter(d => g.includes(d) || s != null && d.a >= s && !d.idag).length }; }).filter(x => x.av);
  const kommer = naa ? BL.hendelser().filter(h => !h.ok && h.k !== 'ut' && h.fra >= b) : [], alle = [], s24 = naa && del === 'dag' ? siste24() : null; for (let t = a, y = Math.min(b, plus(nu, 1)); t < y; t = plus(t, 1)) alle.push(...rader(t).filter(e => ms(e.t) <= snart()));
  return { del, a, b, naa, nr: del === 'uke' ? ukenr(a) : null, dager: D, klar: !D.length || !ute(D[0].a), noe: alle.length > 0 || D.some(d => d.s || d.hud),
    mat: maten(del, D, a, naa),
    bleier: { bl: summen(D, 'bl'), v: summen(D, 'v'), a: summen(D, 'a_'), dager: fort(D, 'bl').length, n: teller(D, 'bl').length, vSnitt: snitt(D, 'bl', 'v'), aSnitt: snitt(D, 'bl', 'a_'), vSpenn: mellom(D, 'bl', 'v'), aSpenn: mellom(D, 'bl', 'a_'), farger: farge([...eldst].reverse()) },
    sovn: { s: summen(D, 's'), dager: fort(D, 's').length, n: teller(D, 's').length, snitt: snitt(D, 's'), ganger: so.length, lengst: so.length ? Math.max(...so.map(([s, f]) => f - s)) : 0, uslutt: glemt.length, glemt: glemt.map(x => x.s), paagaar: akt && !sovn().glemt.some(x => x.id === akt.id) ? akt.s : null, vekket: unike(V.filter(e => e.vekket).map(vaknet)).length, trott: unike(V.filter(e => e.trott).map(vaknet)) },
    pump: { ml: summen(D, 'p'), ganger: summen(D, 'pn'), dager: fort(D, 'p').length, n: teller(D, 'p').length, snitt: snitt(D, 'p'), gSnitt: snitt(D, 'p', 'pn') },
    hud: { s: summen(D, 'hud'), dager: fort(D, 'hud').length, n: teller(D, 'hud').length, snitt: snitt(D, 'hud'), sov: hudSov(a, z) },
    temp: { n: T.length, sist: T.length ? +T.at(-1).c : null, sistT: T.length ? ms(T.at(-1).t) : null, min: T.length ? Math.min(...T.map(e => +e.c)) : null, maks: T.length ? Math.max(...T.map(e => +e.c)) : null },
    prover: proven(a, b), vekt: vekten(del, a, b), dr, notater: alle.filter(e => String(e.txt || '').trim()).sort((x, y) => ms(y.t) - ms(x.t)).map(e => ({ key: e.key, t: ms(e.t), txt: String(e.txt).trim(), e })),
    hendelser: BL.hendelser().filter(h => h.k !== 'ut' && h.fra < b && h.til >= a), neste: kommer.find(h => h.avt) || kommer[0] || null, spm: BL.Q.filter(q => { const i = [q.t, svar(q) && q.svt].some(x => ms(x) >= a && ms(x) < b); return naa ? !q.ok || i : i; }), ...(s24 ? { siste24: s24 } : {}) };
}
const LANG = { weekday: 'long', day: 'numeric', month: 'long' }, stor = s => s.charAt(0).toUpperCase() + s.slice(1), nb = s => String(s).replace(/ /g, NB), rund = n => Math.round(n * 10) / 10;
const fl = (n, en, fler) => n1(rund(n)) + NB + (rund(n) === 1 ? en : fler), dur = t => nb(BL.dur(t)), ml = n => no(Math.round(n)) + NB + 'ml', gram = n => no(n) + NB + 'g', ganger = n => fl(n, 'gang', 'ganger');
const dm = t => nb(BL.dato(t, { day: 'numeric', month: 'short' }).replace(/\.$/, '')), dagOrd = t => { const d = BL.sod(t); return d === idag() ? 'i dag' : d === plus(idag(), -1) ? 'i går' : dm(t); };
const samme = (a, z) => new Date(a).getMonth() === new Date(z).getMonth(), nr = t => new Date(t).getDate();
const spenn = (a, z) => samme(a, z) ? `${nr(a)}.–${BL.dato(z)}` : `${BL.dato(a)}–${BL.dato(z)}`, kortSpenn = (a, z) => a === z ? dm(a) : nb(samme(a, z) ? `${nr(a)}.–${dm(z)}` : `${dm(a)}–${dm(z)}`);
const DENNE = { dag: 'denne dagen', uke: 'denne uken', mnd: 'denne måneden', sju: 'de siste sju dagene' };
const tittel = r => r.del === 'dag' ? stor(BL.dato(r.a, LANG)) : r.del === 'mnd' ? stor(BL.dato(r.a, { month: 'long', year: 'numeric' })) : spenn(r.a, plus(r.b, -1));
function alderen(r) {
  const D = r.dager; if (!D.length || !BL.grunn()) return ''; const z = D.at(-1).a; if (r.del === 'dag') return BL.alderOrd(z);
  const f = t => { const x = BL.alderVed(t); return x.d < 14 ? [x.d, 'dager'] : [x.uke, 'uker']; }, [x, u] = f(D[0].a), [y, v] = f(z); return u === v && x === y ? `${x} ${x === 1 ? u.replace(/er$/, u === 'uker' ? 'e' : '') : u} gammel` : `${x}${u === v ? '' : ' ' + u} til ${y} ${y === 1 ? 'dag' : v} gammel`;
}
const kom = r => r.del !== 'dag' && r.dager[0]?.a === +BL.grunn()?.B, under = r => kom(r) ? [r.del === 'uke' ? 'uken babyen ble født' : 'måneden babyen ble født'] : [r.naa ? { ...DENNE, dag: 'i dag' }[r.del] : r.del === 'dag' && r.a === plus(idag(), -1) ? 'i går' : '', alderen(r)];
const korrigert = t => { const x = BL.alderVed(t), sikker = BL.grunn()?.sikker, o = sikker ? '' : 'omtrent '; return x?.sv ? `${o}svangerskapsuke ${sikker ? x.sv.join('+') : x.sv[0]}` : x?.korr != null ? `korrigert alder ${o}${fl(x.korr, 'uke', 'uker')}` : ''; };
const mell = (s, f = n1) => s && s[0] !== s[1] ? `${f(s[0])}–${f(s[1])}` : '';
const grunnlag = n => `snitt av ${n} døgn`, paaDager = n => n === 1 ? 'ført på én dag' : `ført på ${n} dager`;
function vektOrd(v, rel) {
  const da = v.ref && (BL.sod(v.ref.t) === BL.sod(v.t) ? 'kl. ' + BL.hm(v.ref.t) : rel ? dagOrd(v.ref.t) : dm(v.ref.t));
  const f = +BL.I.fvekt || 0, mot = v.df == null ? '' : v.df === 0 ? 'det samme som ved fødselen' : `${gram(Math.abs(v.df))} (${no(Math.abs(v.df) / f * 100, 1)}${NB}%) ${v.df < 0 ? 'under' : 'over'} fødselsvekten`;
  return [!v.ref || v.ref.fodt && mot ? '' : v.d === 0 ? `det samme som ${da}` : `${gram(Math.abs(v.d))} ${v.d < 0 ? 'ned' : 'opp'} siden ${da}`, mot].filter(Boolean);
}
const ulik = (r, n) => r.mat.snitt == null || r.mat.n !== n ? grunnlag(n) : '';
const hoved = (r, x, sum) => x.snitt != null ? [x.snitt, 'per døgn', x === r.mat ? [grunnlag(x.n), mell(x.spenn, no) && `${mell(x.spenn, no)}${NB}ml`].filter(Boolean).join(', ') : ulik(r, x.n)] : [sum, r.del === 'dag' ? r.naa ? 'så langt' : '' : 'i alt', r.del === 'dag' ? '' : paaDager(x.dager)];
const matOrd = m => [m.m ? m.mSnitt != null && (m.snitt != null || !m.ml) ? fl(m.mSnitt, 'måltid', 'måltider') + ' per døgn' : fl(m.m, 'måltid', 'måltider') : '', m.per && m.m > 1 ? ml(m.per) + (m.uten ? ' per målt måltid' : ' per måltid') : ''].filter(Boolean);
const planOrd = (p, fag) => { const x = n => n1(rund(n)) + NB + 'ml', i = ` i ${fl(p.n, 'måltid', 'måltider')}`, av = `${n1(rund(p.ml))} av ${x(p.pl)}`, over = p.ml > p.pl; return fag ? over ? `${x(p.pl)}${i}, gitt ${x(p.ml)}` : `${av} gitt${i}` : over ? `${x(p.ml)}, planlagt ${x(p.pl)},${i}` : `${av} planlagt${i}`; };
const s24Ord = (x, fag) => [x.m ? fl(x.m, 'måltid', 'måltider') : '', x.ml ? ml(x.ml) : '', x.br ? ganger(x.br) + ' ved brystet' : '', x.bl ? `${fl(x.v, 'våt', 'våte')} og ${x.a_ || 'ingen'} med ${fag ? 'avføring' : 'bæsj'}` : '', x.s ? 'søvn ' + dur(x.s) : ''].filter(Boolean).join(', ');
const brystOrd = m => [`${ganger(m.br)}${m.brMin ? ', ' + dur(m.brMin * M) : ''}`, 'mengden er ikke målt'];
const foerOrd = r => r.mat.foer == null ? '' : r.del === 'dag' ? `${r.naa ? 'til samme tid i går' : 'dagen før'}: ${ml(r.mat.foer)}` : `${r.del === 'uke' ? 'uken før' : 'måneden før'}: ${ml(r.mat.foer)} per døgn`;
const FARGE = { svart: 'svart', gronn: 'grønnbrun', gul: 'gul', annen: 'annen' }, fargeOrd = (l, alle) => l.length === 1 && l[0][1] === alle ? FARGE[l[0][0]] || '' : l.map(([f, n]) => `${FARGE[f] || f} (${n})`).join(', ');
const glemtOrd = (r, dato) => r.sovn.uslutt === 1 ? `søvnen fra ${r.del === 'dag' ? '' : (dato ? dm : dagOrd)(r.sovn.glemt[0]) + ' '}kl. ${BL.hm(r.sovn.glemt[0])} mangler slutt og er ikke regnet med` : r.sovn.uslutt ? `${r.sovn.uslutt} søvner mangler slutt og er ikke regnet med` : '';
const sovnOrd = s => s.ganger ? [s.snitt == null ? ganger(s.ganger) + (s.ganger > 1 ? ', lengste ' + dur(s.lengst) : '') : 'lengste ' + dur(s.lengst)] : [];
const TROTT = 'vanskelig å vekke eller for trøtt til å spise', pumpOrd = p => p.gSnitt != null && p.snitt != null ? ganger(p.gSnitt) + ' per døgn' : ganger(p.ganger);
const hudOrd = h => h.sov ? `${dur(h.sov)} ${h.s ? 'til ' : ''}mens babyen sov` : '';
const drOrd = (r, d) => r.del === 'dag' ? d.gitt ? 'gitt' : 'ikke ført' : d.gitt ? `ført ${d.gitt} av ${d.av} ${d.av === 1 ? 'dag' : 'dager'}` : 'ikke ført';
const kl = (t, dag) => (dag ? '' : dagOrd(t) + ' ') + 'kl. ' + BL.hm(t);
const grader = c => no(c, 1) + NB + '°C', tempOrd = (t, dag) => t.n === 1 ? ['målt ' + kl(t.sistT, dag)] : ['sist ' + kl(t.sistT, dag), `${t.n} målinger, ${t.min === t.maks ? 'alle like' : `${no(t.min, 1)}\u2060–\u2060${grader(t.maks)}`}`];
function hvaOrd(e, fag) { const k = BL.kort({ ...e, txt: '', venter: false }), u = k.u.split(' · '); return e.k === 'prove' ? `${u[0]}, ${k.b}` : e.k === 'notat' ? 'notat' : e.g != null ? 'vekt, ' + k.b : e.k === 'mat' ? k.b === 'Bryst' ? 'bryst' : `${k.b}, ${u[0].toLowerCase()}` : e.k === 'bleie' ? BL.bleieNavn(e).toLowerCase().replace('bæsj', fag ? 'avføring' : 'bæsj') : e.k === 'dr' ? k.b : `${u[0].toLowerCase()}, ${e.k === 'temp' ? k.b : k.b.toLowerCase()}`; }
const hendOrd = h => `${h.til > h.fra ? kortSpenn(h.fra, h.til) : dm(h.fra)}${h.kl ? ' kl. ' + h.kl : ''}: ${h.t}${h.avt?.sted ? ', ' + h.avt.sted : ''}${h.ok ? ' (ferdig)' : !h.avt && !h.hs && ['hs', 'vx', 'sy'].includes(h.k) ? ' (tid ikke avtalt)' : ''}`;
function dagTall(d, fag) {
  const T = d.rader.find(e => e.k === 'temp' && isFinite(+e.c) && e.c != null && e.c !== ''), f = fag && d.farger.length ? ` (${fargeOrd(d.farger, d.a_).replace(/[()]/g, '').replace('annen', 'annen farge')})` : '';
  return [d.ml ? ml(d.ml) : '', d.m ? fl(d.m, 'måltid', 'måltider') : '', d.br ? ganger(d.br) + ' ved brystet' : '', d.bl ? `${fl(d.v, 'våt', 'våte')}, ${d.a_ || 'ingen'} ${fag ? 'med avføring' : 'bæsj'}${f}` : '', d.s ? 'søvn ' + dur(d.s) : '', d.p ? `pumpet ${ml(d.p)}` : '', d.hud ? 'hud mot hud ' + dur(d.hud) : '', T ? `temperatur ${grader(+T.c)}` : '', ...BL.DR.filter(x => d.rader.some(e => e.k === 'dr' && e.hva === x.k)).map(x => x.navn + ' gitt'), d.g != null ? gram(d.g) : ''].filter(Boolean).join(', ') || (d.rader.some(e => String(e.txt || '').trim()) ? 'bare notat' : d.rader.some(e => e.k === 'sovn') ? 'bare søvn uten slutt' : d.rader.length ? 'ingen tall' : '');
}
const daglig = r => r.del !== 'mnd' || r.dager.length <= 14 && r.dager[0]?.a === forste();
function ukene(r) {
  const o = []; for (const d of r.dager) { const u = plus(d.a, -ukedag(d.a)); if (o.at(-1)?.u !== u) o.push({ u, D: [] }); o.at(-1).D.push(d); }
  return o.map(({ u, D }) => { const f = (k, ...felt) => { const l = teller(D, k); return l.length ? felt.map(x => summen(l, x) / l.length) : null; }, w = D.findLast(d => d.g != null);
    return { u, a: D[0].a, z: D.at(-1).a, naa: D.at(-1).idag, nr: ukenr(u), ml: f('ml', 'ml')?.[0] ?? null, br: summen(D, 'br'), bl: f('bl', 'v', 'a_'), s: f('s', 's')?.[0] ?? null, g: w ? w.g : null }; });
}
function ukeTall(u, fag) {
  const l = [u.ml != null ? ml(u.ml) : '', u.br ? ganger(u.br) + ' ved brystet i alt' : '', u.bl ? `${fl(u.bl[0], 'våt', 'våte')}, ${n1(rund(u.bl[1]))} ${fag ? 'med avføring' : 'bæsj'}` : '', u.s != null ? 'søvn ' + dur(u.s) : ''].filter(Boolean);
  if (u.ml == null && !u.bl && u.s == null) l.push(u.naa && u.a === u.z ? 'bare i dag så langt' : 'for lite ført til snitt'); if (u.g != null) l.push(`${fag ? 'veid ' : ''}${gram(u.g)}`); return l.join(', ');
}
function maltidOrd(e) {
  if (e.mate === 'bryst') return BL.line({ ...e, txt: '', venter: false }); const x = +e.ml || 0, mm = Math.max(0, Math.min(x, +BL.mmAv(e) || 0)), me = x - mm, MM = 'morsmelk', ME = 'morsmelkerstatning';
  return `${BL.nm('mate', e.mate) || 'Mat'}, ${x ? n1(x) + NB + 'ml' : 'mengden mangler'}${!x || !e.inn ? '' : mm && me ? ` (${n1(mm)}${NB}ml ${MM}, ${n1(me)}${NB}ml ${ME})` : ' ' + (mm ? MM : ME)}`;
}
const planEtter = x => { if (!x) return ''; const delt = x.rader.length > 1; return x.ml <= x.pl ? `, ${delt ? 'i alt ' : ''}${nb(BL.planOrd(x))} planlagt` : delt ? `, i alt ${nb(BL.planOrd(x))}` : `, planlagt ${n1(x.pl)}${NB}ml`; };
const OM = 'Snittet tar med døgn der noe er ført, også når ikke alt er ført. I' + NB + 'dag, fødselsdagen og den første dagen dere førte noe, er ikke med.', OMDOGN = `Døgnet er kl.${NB}00–24, så et måltid rundt midnatt kan havne på dagen før.`;
const OMPLAN = 'Planlagt mengde er den som sto i appen da måltidet ble ført. Bare måltider der alt er målt, er regnet med.';
const harSnitt = r => [r.mat, r.sovn, r.pump, r.hud].some(x => x.snitt != null) || r.bleier.vSnitt != null;
function tekst(del, t = Date.now()) {
  const r = data(del, t), I = BL.I, o = [], m = r.mat, b = r.bleier, s = r.sovn, D = r.dager, aar = new Date(plus(r.b, -1)).getFullYear(), linje = (navn, ...l) => { const x = l.flat().filter(Boolean); if (x.length) o.push(`${navn}: ${x.join(', ')}`); }, h = (x, sum, f) => { const [v, etter, g] = hoved(r, x, sum); return [[f(v), etter].filter(Boolean).join(' '), g]; };
  o.push(`${I.navn || 'Babyen vår'}: rapport for ${del === 'uke' ? `uke ${r.nr}, ` : del === 'sju' ? 'de siste sju dagene og i dag, ' : ''}${tittel(r).replace(/^./, c => c.toLowerCase())}${del === 'mnd' ? '' : ' ' + aar}`);
  if (r.naa) o.push(`Så langt, ${BL.dato(Date.now())} kl. ${BL.hm(Date.now())}`);
  const naar = [alderen(r), D.length ? korrigert(D.at(-1).a) : ''].filter(Boolean).join(', '), gr = BL.grunn(), om = [gr ? `født ${BL.dato(+gr.B, { day: 'numeric', month: 'long', year: 'numeric' })}${gr.sikker ? ` i svangerskapsuke ${BL.ukeDag(gr.dager)}` : ''}` : '', +I.tidlig && !gr?.sikker ? `${fl(+I.tidlig, 'uke', 'uker')} før termin` : '', I.fvekt ? gram(I.fvekt) : ''].filter(Boolean).join(', '); if (naar) o.push(stor(naar)); if (om) o.push(stor(om));
  o.push(''); if (r.siste24) o.push('Siste 24 timer: ' + s24Ord(r.siste24, true), '');
  const v = r.vekt; if (v) { linje('Vekt', v.i ? [gram(v.g), v.fodt ? 'ved fødselen' : 'veid ' + dm(v.t), ...vektOrd(v)] : [`ikke veid ${DENNE[del]}`, `sist ${gram(v.g)} ${v.fodt ? 'ved fødselen' : dm(v.t)}`]); if (v.alle.length > 1) linje('Veiinger', v.alle.length > 10 ? [v.alle[0], ...v.alle.slice(-9)].map(veid) : v.alle.map(veid)); }
  const tot = m.snitt == null, malt = m.br ? ' av det som er målt' : ''; if (m.m) linje('Mat', m.ml ? h(m, m.ml, ml) : [], matOrd(m), m.ml ? `${m.pct}${NB}% morsmelk${tot ? ` (${ml(m.mm)})` : ''} og ${100 - m.pct}${NB}% morsmelkerstatning${tot ? ` (${ml(m.me)})` : ''}${malt}` : '', foerOrd(r)); if (m.plan) linje('Planlagt mengde', planOrd(m.plan, true)); if (m.br) linje('Ved brystet', brystOrd(m));
  if (s.vekket) linje('Vekket til mat', 'ført ' + ganger(s.vekket)); if (s.trott.length) linje(stor(TROTT), `ført ${ganger(s.trott.length)}`, s.trott.slice(-6).map(x => `${dm(x)} kl. ${BL.hm(x)}`));
  if (b.bl) { const g = b.vSnitt != null, p = x => mell(x) && ` (${mell(x)})`; linje('Bleier', g ? `${fl(b.vSnitt, 'våt', 'våte')}${p(b.vSpenn)} og ${n1(rund(b.aSnitt))} med avføring${p(b.aSpenn)} per døgn` : `${fl(b.v, 'våt', 'våte')} og ${b.a || 'ingen'} med avføring`, g ? ulik(r, b.n) : del === 'dag' ? '' : paaDager(b.dager), b.farger.length ? 'farge: ' + fargeOrd(b.farger, b.a) : ''); }
  if (s.s || s.uslutt) linje('Søvn', s.s ? h(s, s.s, dur) : [], s.paagaar ? 'sover nå, siden kl. ' + BL.hm(s.paagaar) : '', sovnOrd(s), glemtOrd(r, true));
  if (r.pump.ganger) linje('Pumping', h(r.pump, r.pump.ml, ml), pumpOrd(r.pump));
  if (r.temp.n) linje('Temperatur', grader(r.temp.sist), [(r.temp.n === 1 ? 'målt ' : 'sist ') + `${dm(r.temp.sistT)} kl. ${BL.hm(r.temp.sistT)}`, r.temp.n === 1 ? '' : `${r.temp.n} målinger${r.temp.min === r.temp.maks ? '' : ` fra ${no(r.temp.min, 1)} til ${grader(r.temp.maks)}`}`]);
  for (const p of r.prover) { linje(p.navn, p.tall, [p.maate, `${dm(p.d)} kl. ${BL.hm(p.d)}`].filter(Boolean).join(' '), !p.andre.length && p.foer ? `forrige ${p.foer.tall}${p.foer.maate ? ' ' + p.foer.maate : ''} ${dm(p.foer.d)} kl. ${BL.hm(p.foer.d)}` : ''); o.push(...p.andre.map(e => `– ${dm(e.d)} kl. ${BL.hm(e.d)}: ${[e.tall, e.maate].filter(Boolean).join(', ')}`)); }
  if (harCa(r.prover)) o.push(CA);
  if (r.hud.s || r.hud.sov) linje('Hud mot hud', r.hud.s ? h(r.hud, r.hud.s, dur) : [], hudOrd(r.hud));
  for (const d of r.dr) linje(d.navn, drOrd(r, d));
  if (!r.noe) o.push(`Ingenting er ført ${DENNE[del]}.`);
  if (del === 'dag') { const l = D.flatMap(d => d.rader).filter(e => e.k === 'mat').reverse(), P = new Map(planlagte(r.a, r.b).map(x => [x.rader[0].id, x])); if (l.length) o.push('', 'Måltidene', ...l.map(e => `kl. ${BL.hm(ms(e.t))}: ${maltidOrd(e)}${planEtter(P.get(e.id))}`)); }
  else if (r.noe && daglig(r)) { if (D.length > 1) o.push('', 'Dag for dag', ...D.map(d => `${stor(BL.dato(d.a, { weekday: 'long' }))} ${dm(d.a)}${d.idag ? ' så langt' : ''}: ${dagTall(d, true) || 'ingenting ført'}`)); }
  else if (r.noe) { const u = ukene(r); if (u.length > 1) o.push('', 'Uke for uke, snitt per døgn', ...u.map(x => `Uke ${x.nr}, ${kortSpenn(x.a, x.z)}${x.naa ? ' så langt' : ''}: ${ukeTall(x, true)}`)); }
  const S1 = r.spm.filter(q => !q.ok), S2 = r.spm.filter(q => q.ok), sp = q => ['– ' + String(q.txt).trim(), svar(q) && '  Svar: ' + svar(q).replace(/\s+/g, ' ')].filter(Boolean); if (S1.length) o.push('', 'Spørsmål til neste kontroll', ...S1.flatMap(sp)); if (S2.length) o.push('', 'Spørsmål som er krysset av', ...S2.flatMap(sp));
  const H = r.neste ? [...r.hendelser, r.neste] : r.hendelser; if (H.length) o.push('', 'Oppfølging', ...H.map(hendOrd));
  if (r.notater.length) { o.push('', 'Notater'); for (const n of [...r.notater].reverse()) o.push(`${del === 'dag' ? '' : dm(n.t) + ' '}kl. ${BL.hm(n.t)}: ${n.txt.replace(/\s+/g, ' ')}${n.e.k === 'notat' ? '' : ` (${hvaOrd(n.e, true)})`}`); }
  if (harSnitt(r) || r.noe && m.m) o.push('', 'Om tallene: ' + [harSnitt(r) ? OM : '', m.m ? OMDOGN : '', m.plan ? OMPLAN : ''].filter(Boolean).join(' '));
  return o.join('\n');
}
const veid = x => `${dm(x.t)} ${gram(x.g)}${x.fodt ? ' (fødsel)' : ''}`;
const VALG = [['dag', 'Dag'], ['uke', 'Uke'], ['mnd', 'Måned'], ['kurver', 'Kurver']], UKE = ['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'], VENT = '<span class="vent"></span>';
const trygt = (navn, f) => { try { return f(); } catch (e) { console.error('Rapport, ' + navn, e); } };
const LS = { les(k) { try { return localStorage.getItem('bl-' + k); } catch { return null; } }, sett(k, v) { try { localStorage.setItem('bl-' + k, v); } catch {} } };
const q = s => rot.querySelector(s), velger = navn => `<div class="seg rp-del" role="radiogroup" aria-label="Visning" style="--n:4">${VALG.map(([v, n]) => `<label><input type="radio" name="${navn}" value="${v}"><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>`;
const S = { del: 'uke', dag: 0, rort: 0, alle: false };
{ const v = LS.les('rp-del'); if (v === 'kurver') ui.sist.rapport = 'utvikling'; else if (v && VALG.some(x => x[0] === v)) S.del = v; }
rot.innerHTML = `<header class="view-top"><h1>Rapport</h1><button type="button" class="chip kal-ny rp-kopi" data-rp="tekst" aria-label="Kopier rapporten som tekst"><span>${ikon('copy')}Kopier</span></button></header>
  <div class="pad rp-velger"></div><div class="rp-topp"></div><div class="rp-inn"></div>`;
const kurver = document.querySelector('#v-utvikling .rp-velger'); q('.rp-velger').innerHTML = velger('rp-del'); if (kurver) kurver.innerHTML = velger('rp-del2');
function merk() { for (const [boks, v] of [[q('.rp-velger'), S.del], [kurver, 'kurver']]) { if (!boks) continue; const i = VALG.findIndex(x => x[0] === v); boks.querySelector(`[value=${v}]`).checked = true; boks.querySelector('.seg').style.setProperty('--i', i); } }
const rute = (k, navn, b, farge, inni, bred = false) => `<section class="rp-rute${bred ? ' er-bred' : ''}${bred === 'rad' ? ' er-rad' : ''}" data-rute="${k}" data-k="r-${k}" aria-label="${navn}"><h3><span class="ring ring--s" style="--hue:var(${farge})">${bilde(b)}</span>${navn}</h3>${inni}</section>`;
const perDogn = g => g ? 'per døgn, ' + g : 'snitt per døgn';
const sub = (...l) => l.flat().filter(Boolean).map(x => `<p class="rp-sub">${esc(stor(x))}</p>`).join(''), intet = `<p class="rp-tall er-intet">Ikke ført</p>`;
const tall = (v, u, etter = '') => `<p class="rp-tall"><b class="num">${v}</b>${u ? ' ' + u : ''}${etter ? ` <span>${etter}</span>` : ''}</p>`;
const tid = t => { const n = Math.round(t / M), h = Math.floor(n / 60), m = n % 60; return (h ? `<b class="num">${h}</b> t` : '') + (m || !h ? `${h ? ' ' : ''}<b class="num">${m}</b> min` : ''); };
const tidstall = (t, etter = '') => `<p class="rp-tall">${tid(t)}${etter ? ` <span>${etter}</span>` : ''}</p>`;
function vektkurve(r) {
  const w = BL.wts().filter(x => x.d < r.b && x.d <= Date.now() + M).slice(-10); if (w.length < 2) return ''; const W = 128, h = 74, f = +BL.I.fvekt || 0, a = w[0].d, z = w.at(-1).d, F = BL.normal.vekt(a, z, 12), g = w.map(x => x.g).concat(f || [], F.flatMap(q => [q[1], q[2]])), lo = Math.min(...g), hi = Math.max(...g), X = d => 7 + (d - a) / Math.max(1, z - a) * (W - 14), Y = v => 8 + (hi - v) / Math.max(1, hi - lo) * (h - 16);
  const p = w.map(x => [X(x.d), Y(x.g)]).filter((x, i, l) => !i || x[0] > l[i - 1][0] + .5), f1 = v => v.toFixed(1); if (p.length < 2) return '';
  return `<svg class="rp-kurve" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" aria-hidden="true">${F.length ? `<path class="uv-felt" d="${BL.normal.bane(F, X, Y)}"/>` : ''}${f ? `<path class="uv-fvekt" d="M4 ${f1(Y(f))}H${W - 4}"/>` : ''}<path class="uv-kurve" d="${BL.dogn1 ? BL.dogn1.kurve(p).d : 'M' + p.map(x => x.map(f1).join(' ')).join('L')}"/>${p.map((x, i) => `<circle class="uv-pkt${i === p.length - 1 ? ' er-sist' : ''}" cx="${f1(x[0])}" cy="${f1(x[1])}" r="${i === p.length - 1 ? 5.5 : 3.6}"/>`).join('')}</svg>`;
}
function vektrute(r) {
  const v = r.vekt, rad = x => rute('vekt', 'Vekt', 'scale', '--health', x, 'rad');
  if (!v) return rad('<p class="rp-tall er-intet">Ikke veid ennå</p>'); if (!v.i) return rad(tall(no(v.g), 'g') + sub(v.fodt ? 'ved fødselen' : 'sist veid ' + (r.naa ? dagOrd(v.t) : dm(v.t))));
  return rute('vekt', 'Vekt', 'scale', '--health', `<div class="rp-to"><div>${tall(no(v.g), 'g')}${sub(v.fodt ? 'ved fødselen' : r.del === 'dag' ? 'veid kl. ' + BL.hm(v.t) : 'veid ' + (r.naa ? dagOrd(v.t) : dm(v.t)))}</div>${vektkurve(r)}</div>${sub(vektOrd(v, r.naa))}`, true);
}
const ror = (x, maks, navn, over = '', k = '') => `<div class="feed${k}"><small>${over}</small><div class="feed-col${x?.pl ? ' rp-pl' : ''}"${x?.pl ? ` style="--p:${(x.pl / maks).toFixed(3)}"` : ''}>${x && x.ml ? (x.ml - x.mm > 0 ? `<i class="er" style="--v:${((x.ml - x.mm) / maks).toFixed(3)}"></i>` : '') + (x.mm > 0 ? `<i class="mm" style="--v:${(x.mm / maks).toFixed(3)}"></i>` : '') : x && x.br && /bryst/.test(k) ? `<b>${x.min ? n1(x.min) + NB + 'min' : 'bryst'}</b>` : ''}</div><span>${navn}</span></div>`;
function matror(r) {
  if (r.del === 'dag') { const l = r.dager[0]?.maal || []; if (!l.length) return ''; const n = Math.max(6, l.length), maks = Math.max(1, ...l.map(x => Math.max(x.ml, x.pl || 0))), plass = ((BL.vegg?.liggende ? rot.clientWidth / 2 : rot.clientWidth) - 64) / n, kort = plass < 48, tett = plass < 26, rom = plass - (l.some(x => x.pl > 99) ? 8 : 0), pl = l.some(x => x.pl) && rom >= (l.some(x => x.ml > x.pl) ? 46 : 38);
    return `<div class="feeds rp-feeds${tett ? ' er-tett' : ''}${pl ? ' har-pl' : ''}" style="--n:${n}" role="img" aria-label="${esc(l.map(x => `kl. ${BL.hm(x.t)}: ${[x.ml ? x.pl ? BL.planOrd(x) : n1(x.ml) + ' ml' : '', x.br ? 'bryst' : ''].filter(Boolean).join(' og ') || 'mat'}`).join(', '))}">${l.map((x, i) => ror(x, maks, tett && i % 2 ? '' : kort ? BL.hm(x.t).slice(0, 2) : BL.hm(x.t), tett || !x.ml ? '' : n1(x.ml) + (pl && x.pl ? `<em>${x.ml > x.pl ? 'plan' : 'av'} ${n1(x.pl)}</em>` : ''), x.br ? ' is-bryst' : '')).join('')}</div>`; }
  if (!r.dager.some(d => d.ml)) return ''; const alle = []; const uke = r.del === 'uke'; for (let t = uke ? r.a : Math.max(r.a, forste()); t < r.b; t = plus(t, 1)) alle.push(t); const D = new Map(r.dager.map(d => [d.a, d])), maks = Math.max(1, ...r.dager.map(d => d.ml)), faa = !uke && alle.length < 17;
  return `<div class="feeds rp-feeds${uke ? '' : faa ? ' er-tett er-faa' : ' er-mnd'}" style="--n:${alle.length}" aria-hidden="true">${alle.map((t, i) => { const d = D.get(t); return ror(d, maks, uke ? UKE[i] : i % (faa ? 3 : 7) ? '' : nr(t), uke && d?.ml ? no(d.ml) : '', d ? d.idag ? ' er-idag' : '' : t > idag() ? ' er-frem' : ' er-for'); }).join('')}</div>`;
}
function matrute(r) {
  const m = r.mat, [v, etter, g] = hoved(r, m, m.ml), P = r.del === 'dag' ? [...new Set((r.dager[0]?.maal || []).map(x => x.pl).filter(Boolean))] : []; if (!m.m) return rute('mat', 'Mat', 'bottle', '--feed', intet, true); const br = !m.ml && m.br;
  return rute('mat', 'Mat', 'bottle', '--feed', `${br ? tall(m.br, m.br === 1 ? 'gang ved brystet' : 'ganger ved brystet') : m.ml ? tall(no(Math.round(v)), 'ml', etter) : '<p class="rp-tall er-intet">Uten mengde</p>'}${br ? sub([m.brMin ? dur(m.brMin * M) + ' i alt' : '', r.del === 'dag' ? '' : paaDager(m.dager)].filter(Boolean).join(', '), 'mengden er ikke målt') : sub(g, matOrd(m).join(', '), m.plan ? planOrd(m.plan) : '')}${matror(r)}${m.ml ? `<p class="rp-andel"><span><i style="background:var(--milk)"></i>${m.pct}${NB}% morsmelk</span><span><i style="background:var(--formula)"></i>${100 - m.pct}${NB}% erstatning</span>${P.length ? `<span><i class="rp-strek"></i>planlagt${P.length > 1 ? '' : ` ${n1(P[0])}${NB}ml`}</span>` : ''}</p>` : ''}${m.ml && m.br ? sub(`i tillegg ved brystet: ${brystOrd(m).join('. ').replace('. m', '. M')}`) : ''}${sub(foerOrd(r))}`, true);
}
function bleierute(r) {
  const b = r.bleier; if (!b.bl) return rute('bleier', 'Bleier', 'diaper', '--diaper', intet); const s = b.vSnitt != null, f = v => n1(rund(v)), l = (p, v, u) => `<p class="rp-tall rp-linje">${bilde(p)}<b class="num">${f(v)}</b> ${u}</p>`, v = s ? b.vSnitt : b.v, a = s ? b.aSnitt : b.a, d = r.dager[0], w = r.del === 'dag' && d.hel && BL.alderVed(r.a) ? BL.want(BL.alderVed(r.a).d + .5) : null, lite = w && b.v < w && r.a === plus(idag(), -1);
  return rute('bleier', 'Bleier', 'diaper', '--diaper', `${l('wet', v, rund(v) === 1 ? 'våt' : 'våte')}${l('poo', a, 'bæsj')}${sub(s ? perDogn(ulik(r, b.n)) : r.del === 'dag' ? '' : paaDager(b.dager), b.farger.length ? 'bæsj: ' + fargeOrd(b.farger, b.a) : '', lite ? `ventet minst ${fl(w, 'våt', 'våte')}` : '')}${lite ? '<p class="rp-sub">Er alle skift ført? <button type="button" class="uv-lenke" data-ring>Når dere skal ringe</button></p>' : ''}`);
}
function sovnrute(r) {
  const s = r.sovn, [v, , g] = hoved(r, s, s.s), mer = [s.vekket ? `vekket til mat ${ganger(s.vekket)}` : '', s.trott.length ? `vanskelig å vekke ${s.trott.length > 1 ? ganger(s.trott.length) + ', sist ' : ''}${kl(s.trott.at(-1), r.del === 'dag')}` : ''], glemt = s.uslutt ? `<p class="merk" data-k="glemt">${ikon('info')}<span>${esc(stor(glemtOrd(r).replace('ikke regnet med', 'ikke med')))}.</span><button type="button" class="lenke" data-rad="log/${esc(sovn().glemt.findLast(x => x.s === s.glemt.at(-1))?.id || '')}">Sett slutt</button></p>` : '', lengst = s.ganger > 1 ? 'lengste ' + dur(s.lengst) : '';
  return rute('sovn', 'Søvn', 'sleep', '--sleep', s.s ? tidstall(v) + sub(s.snitt != null ? perDogn(g) : r.del === 'dag' ? '' : g, s.paagaar ? `sover siden ${BL.hm(s.paagaar)}` : '', lengst, mer) : intet + sub(mer)) + glemt;
}
function andre(r, x) {
  if (!x.andre.length) return '';
  const ul = l => `<ul class="rp-prover" role="list">${l.map(e => `<li><span>${esc(kl(e.d, r.del === 'dag'))}</span><span>${esc(e.maate)}</span><b class="num">${esc(e.kort)}</b></li>`).join('')}</ul>`, mer = x.andre.slice(4), k = 'mer-' + x.slag;
  return ul(x.andre.slice(0, 4)) + (mer.length ? `<details class="rp-alle" data-k="${esc(k)}"${rot.querySelector(`details[data-k="${CSS.escape(k)}"]`)?.open ? ' open' : ''}><summary><span>Alle ${x.andre.length + 1} målinger</span>${ikon('down')}</summary>${ul(mer)}</details>` : '');
}
function ruter(r) {
  const l = [], p = r.pump, t = r.temp, h = r.hud;
  if (p.ganger) { const [v, etter, g] = hoved(r, p, p.ml); l.push(['pump', 'Pumping', 'pump', '--pump', tall(no(Math.round(v)), 'ml') + sub(p.snitt != null ? perDogn(g) : r.del === 'dag' ? '' : g, pumpOrd(p).replace(' per døgn', ''))]); }
  if (t.n) l.push(['temp', 'Temperatur', 'thermo', '--health', tall(no(t.sist, 1), '°C') + sub(tempOrd(t, r.del === 'dag'))]);
  if (h.s || h.sov) { const [v, , g] = hoved(r, h, h.s); l.push(['hud', 'Hud mot hud', 'heart', '--pump', h.s ? tidstall(v) + sub(h.snitt != null ? perDogn(g) : r.del === 'dag' ? '' : g, hudOrd(h)) : tidstall(h.sov) + sub('mens babyen sov')]); }
  if (r.dr.length) l.push(['dr', 'Dråper', 'dropper', '--health', `<div class="rp-drene">${r.dr.map(d => `<p class="rp-tall rp-dr"><span>${esc(d.navn)}${r.del !== 'dag' && d.gitt ? ' ført' : ''}</span>${r.del === 'dag' || !d.gitt ? `<b class="er-ord${d.gitt ? '' : ' er-ikke'}">${d.gitt ? 'Gitt' : 'Ikke ført'}</b>` : `<b class="num">${d.gitt}</b> av ${d.av} ${d.av === 1 ? 'dag' : 'dager'}`}</p>`).join('')}</div>`]);
  const nar = x => kl(x.d, r.del === 'dag'), prover = r.prover.length ? rute('prove', 'Prøver', 'prove', '--health', `<div class="rp-drene">${r.prover.map(x => `<div${x.andre.length ? ' class="rp-flere"' : ''} data-k="${esc(x.slag)}"><p class="rp-tall rp-dr"><span>${esc(x.navn)}</span><b class="num">${esc(x.tall)}</b></p>${sub([nar(x), x.maate].filter(Boolean).join(', '), !x.andre.length && x.foer ? `forrige ${x.foer.tall}, ${[dagOrd(x.foer.d) + ' kl. ' + BL.hm(x.foer.d), x.foer.maate].filter(Boolean).join(', ')}` : '')}${andre(r, x)}</div>`).join('')}</div>${harCa(r.prover) ? `<p class="rp-sub rp-ca">${CA}</p>` : ''}`, true) : '';
  const v = vektrute(r), veid = r.vekt?.i; return `<div class="rp-ruter" data-k="ruter">${veid ? v : ''}${matrute(r)}${bleierute(r)}${sovnrute(r)}${l.map((x, i) => rute(...x, l.length % 2 && i === l.length - 1 && (x[0] === 'dr' && r.dr.length > 1 || 'rad'))).join('')}${prover}${veid ? '' : v}</div>`;
}
function dognet(r) {
  const U = BL.dogn1, d = r.dager[0], W = Math.floor(rot.clientWidth - 2 * (parseFloat(getComputedStyle(rot).getPropertyValue('--gap')) || 20)); if (!U || !d || !r.noe || W < 200) return '';
  const x = h => +(18 + h / 24 * (W - 36)).toFixed(2), n = d.idag ? U.time(Date.now(), d) : null, xn = n == null ? 0 : Math.max(24, Math.min(W - 22, x(n)));
  return `<section class="card uv-rytme rp-dogn" data-k="dogn" aria-hidden="true"><div class="uv-himmel">${U.himmel(W, 74 + U.RAD, x, 'rp')}</div><div class="uv-lys">${`<img class="uv-maane" src="img/moon.webp" alt="" style="left:${x(2.6)}px"><img class="uv-sol" src="img/sun.webp" alt="" style="left:${x(13)}px">`}</div>
    <svg class="uv-timer" width="${W}" height="24" viewBox="0 0 ${W} 24">${[0, 6, 12, 18, 24].map(h => n != null && Math.abs(x(h) - xn) < 24 ? '' : U.tekst(Math.max(24, Math.min(W - 24, x(h))), 17, String(h).padStart(2, '0'))).join('')}${n == null ? '' : U.tekst(xn, 17, 'nå', 'er-idag')}</svg><svg class="rp-stripe" width="${W}" height="${U.RAD}" viewBox="0 0 ${W} ${U.RAD}">${U.stripe({ ...d, fodsel: BL.grunn() && d.a === +BL.grunn().B }, W, x, 'rp-m', new Set(sovn().glemt.map(x => x.id)))}</svg>
    <p class="uv-nokkel"><span><i class="uv-m uv-m--sovn"></i>søvn</span><span><i class="uv-m uv-m--mat"></i>mat</span><span><svg width="9" height="12" viewBox="0 0 9 12">${U.draape(4.5, 6, 7.4, 10)}</svg>våt</span><span><i class="uv-m uv-m--baesj"></i>bæsj</span></p></section>`;
}
const timer = s => s == null || !s ? '' : s < H ? Math.max(1, Math.round(s / M)) + NB + 'min' : Math.round(s / H) + NB + 't';
function tabell(r) {
  const uke = daglig(r), bryst = n => n ? '<i class="rp-br"></i>' : '', L = uke ? r.dager.map(d => ({ t: d.a, b: BL.dato(d.a, { weekday: 'short' }).replace(/\.$/, '') + ' ' + nr(d.a) + '.', u: d.idag ? 'i dag' : '', naa: d.idag, c: [d.ml ? bryst(d.br) + no(d.ml) : d.br ? 'bryst' : '', d.bl ? d.v : '', d.bl ? d.a_ : '', timer(d.s), d.g ? no(d.g) : ''], si: `${BL.dato(d.a, LANG)}: ${dagTall(d) || 'ingenting ført'}. Vis dagen` }))
    : ukene(r).map(u => ({ t: u.naa ? idag() : u.z, b: u.a === u.z ? nr(u.a) + '.' : `${nr(u.a)}.–${nr(u.z)}.`, u: u.naa ? 'så langt' : '', naa: u.naa, c: [u.ml != null ? bryst(u.br) + no(Math.round(u.ml)) : '', u.bl ? n1(rund(u.bl[0])) : '', u.bl ? n1(rund(u.bl[1])) : '', timer(u.s), u.g ? no(u.g) : ''], si: `${kortSpenn(u.a, u.z)}: ${ukeTall(u) || 'ingenting ført'}. Vis uken` }));
  if (L.length < 2) return ''; const hode = [['bottle', 'ml'], ['wet', 'våte'], ['poo', 'bæsj'], ['sleep', 'søvn'], ['scale', 'gram']];
  return `<div class="sec" data-k="tab-h"><h2>${uke ? 'Dag for dag' : 'Uke for uke'}</h2>${uke ? '' : '<p class="soft">snitt per døgn</p>'}</div><section class="card rp-tabell${uke ? '' : ' er-mnd'}" data-k="tab"><div class="rp-hode" aria-hidden="true"><span></span>${hode.map(([b, n]) => `<span>${bilde(b)}${n}</span>`).join('')}<span></span></div><ol>${L.map(x => `<li><button type="button" class="rp-rad${x.naa ? ' er-naa' : ''}" data-rp="vis" data-til="${uke ? 'dag' : 'uke'}" data-v="${x.t}" data-k="${BL.loc(x.t).slice(0, 10)}" aria-label="${esc(stor(x.si))}"><span class="rp-dag"><b>${esc(x.b)}</b>${x.u ? `<small>${x.u}</small>` : ''}</span>${x.c.map(c => c === '' ? '<span class="er-tom">–</span>' : `<span>${c}</span>`).join('')}${ikon('next')}</button></li>`).join('')}</ol>${r.dager.some(d => d.br && d.ml) ? '<p class="rp-forklar"><i class="rp-br"></i>fikk også bryst</p>' : ''}</section>`;
}
const HVOR_MANGE = 6;
function notatene(r) {
  const l = r.notater; if (!l.length) return ''; const vist = S.alle ? l : l.slice(0, HVOR_MANGE + (l.length === HVOR_MANGE + 1));
  return `<div class="sec" data-k="not-h"><h2>Notater</h2></div><ol class="log log--plain rp-notater" data-k="not">${vist.map(n => `<li><button type="button" class="row row--plain" data-rad="${esc(n.key)}" style="--hue:var(${BL.farge(n.e)})"><span class="ring ring--s">${bilde(BL.bilde(n.e))}</span><span class="row-main"><b>${esc(n.txt)}</b><span>${esc(stor([hvaOrd(n.e), (r.del === 'dag' ? '' : dagOrd(n.t) + ' ') + 'kl. ' + BL.hm(n.t)].join(', ')))}</span></span>${ikon('next', 'row-go')}</button></li>`).join('')}</ol>${vist.length < l.length ? `<div class="pad" data-k="not-mer"><button type="button" class="btn btn--quiet" data-rp="alle">Vis alle ${l.length} notatene</button></div>` : ''}`;
}
function oppfolging(r) {
  const h = r.hendelser.map(x => BL.hendelseRad(x, { dato: r.del !== 'dag' || x.til > x.fra, paa: r.del === 'dag' ? r.a : 0, tekst: false })).join(''), n = r.neste ? BL.hendelseRad(r.neste, { dato: true, tekst: false }) : '', hvor = { dag: 'i dag', uke: 'denne uken', mnd: 'denne måneden' }[r.del]; if (!h && !n && !r.spm.length) return '';
  return `<div class="sec" data-k="opp-h"><h2>Oppfølging</h2></div>${h ? `<div class="pad" data-k="opp"><ul class="hend rp-hend">${h}</ul></div>` : r.naa ? `<p class="pad soft rp-ro" data-k="opp-0">Ingen avtaler ${hvor}.</p>` : ''}${n ? `<p class="pad rp-etter" data-k="opp-e">Så kommer</p><div class="pad" data-k="opp-n"><ul class="hend">${n}</ul></div>` : ''}${r.spm.length ? `<section class="card rp-spor" data-k="spm"><h3>${r.spm.some(svar) ? 'Spørsmål og svar' : 'Spørsmål til neste kontroll'}</h3><ul class="rp-spm">${r.spm.map(x => `<li${x.ok ? ' class="er-ok"' : ''}>${ikon(x.ok ? 'check' : 'help')}<span>${esc(x.txt)}${x.ok ? '<span class="vh">, krysset av</span>' : ''}</span>${svar(x) ? `<p class="rp-svar">Svar: ${esc(svar(x))}</p>` : ''}</li>`).join('')}</ul><button type="button" class="lenke" data-rp="spor">Åpne spørsmålene${ikon('next')}</button>${BL.kontroll ? `<button type="button" class="lenke" data-logg="kontroll" data-k="kontroll-k">Åpne kontroll${ikon('next')}</button>` : ''}</section>` : ''}`;
}
const ordene = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
function varsler(r) {
  if (!r.naa) return ''; const v = r.vekt, siste = BL.wts().at(-1), temp = trygt('varselet', () => BL.varsel?.()) || '', sovn = trygt('varselet om søvn', () => BL.varselSovn?.(Date.now())) || '', t = temp + (ordene(temp).includes(ordene(sovn)) ? '' : sovn), rad = v && !v.fodt && siste && siste.d === v.t ? BL.vektRad(v.g) : '', a = rad && !ordene(t).includes(ordene(esc(rad))) ? rad : '';
  return t || a ? `<div class="pad rp-varsel" data-k="varsel">${t}${a ? `<div class="raad" role="note">${ikon('warn')}<div class="id-varsel"><p>${esc(a)}</p><button type="button" class="chip" data-ring><span>Når dere skal ringe</span></button></div></div>` : ''}</div>` : '';
}
const kontroll = r => { const k = r.naa && trygt('kontrollen', () => BL.kontroll?.kort?.()); return k ? `<div class="pad pad--card" data-k="kontroll">${k}</div>` : ''; };
const siste = r => r.siste24 ? `<p class="pad rp-s24" data-k="s24"><b>Siste 24 timer:</b> ${esc(s24Ord(r.siste24))}</p>` : '';
const boks = (b, t, x, k = '') => `<div class="kal-tomt" data-k="tomt">${bilde(b)}<p><b>${t}</b><span>${x}</span></p></div>${k}`, skygge = `<div class="pad" data-k="vent"><div class="kal-vent">${VENT}${VENT}${VENT}</div></div>`;
const TIL = { dag: 'Til i dag', uke: 'Til denne uken', mnd: 'Til denne måneden' };
let r = null, eldst = 0, jobb = false, svikt = false;
async function hent() {
  if (jobb) return; jobb = true; svikt = false; let fra;
  try { do { fra = BL.fraDag; await BL.eldre(); } while (mangler(eldst) && BL.fraDag < fra); } catch (e) { console.error(e); }
  jobb = false; svikt = mangler(eldst); alt();
}
const forrige = () => Math.max(forste(), periode(S.del, plus(r.a, -1))[0]);
function innhold() {
  if (!BL.live && !BL.L.length) return /^Henter/.test(BL.mangler) ? skygge : boks('calendar', 'Loggen er ikke hentet', 'Rapporten vises her når den er på plass.');
  if (!r.klar) return svikt ? boks('calendar', 'Fikk ikke hentet disse dagene', 'Sjekk nettet, og prøv igjen.', '<div class="pad" data-k="igjen"><button type="button" class="btn btn--line" data-rp="hent">Prøv igjen</button></div>') : skygge;
  const noe = r.noe || r.vekt?.i;
  return `${varsler(r)}${kontroll(r)}${noe ? (r.del === 'dag' ? dognet(r) + siste(r) : '') + ruter(r) + (r.del === 'dag' ? '' : tabell(r)) : siste(r) + boks('star', r.naa && r.del === 'dag' ? 'Ingenting ført ennå i dag' : `Ingenting ført ${DENNE[r.del]}`, 'Det dere fører, blir med her.')}
    ${noe && harSnitt(r) ? `<p class="pad rp-om" data-k="om">Snittet er av døgn der noe er ført.${r.naa ? ` I${NB}dag er ikke med.` : ''}</p>` : ''}${notatene(r)}${oppfolging(r)}
    ${r.del === 'dag' && noe ? `<div class="pad rp-slutt" data-k="kal"><button type="button" class="btn btn--quiet" data-rp="kal">${ikon('calendar')}<span>Alt som er ført ${r.naa ? 'i dag' : 'denne dagen'}</span></button></div>` : ''}`;
}
const aapen = () => ui.fane === 'rapport';
function alt() {
  if (!aapen()) return; merk(); const nu = idag(); r = trygt('tallene', () => data(S.del, S.dag || nu)); if (!r) return;
  eldst = r.klar && r.del !== 'dag' && r.mat.snitt != null ? forrige() : r.dager[0]?.a || nu; if (mangler(eldst) && !svikt) hent();
  trygt('toppen', () => BL.tegn(q('.rp-topp'), `<button type="button" class="rbtn" data-rp="bla" data-v="-1" data-k="bak" aria-label="${{ dag: 'Dagen', uke: 'Uken', mnd: 'Måneden' }[r.del]} før"${r.a <= forste() ? ' disabled' : ''}>${ikon('back')}</button><div data-k="t"><h2 aria-live="polite">${esc(tittel(r))}</h2><p>${under(r).filter(Boolean).map((x, i, l) => `<span>${esc((i ? x : stor(x)) + (i < l.length - 1 ? ',' : ''))}</span>`).join(' ')}</p>${r.naa ? '' : `<button type="button" class="kal-idag" data-rp="naa" data-k="naa">${TIL[r.del]}</button>`}</div><button type="button" class="rbtn" data-rp="bla" data-v="1" data-k="frem" aria-label="${{ dag: 'Dagen', uke: 'Uken', mnd: 'Måneden' }[r.del]} etter"${r.naa ? ' disabled' : ''}>${ikon('next')}</button>`));
  trygt('innholdet', () => BL.tegn(q('.rp-inn'), innhold())); q('.rp-kopi').hidden = !BL.live && !BL.L.length || !r.klar;
}
function gaa(t) { const [a, b] = periode(S.del, t), nu = idag(); S.dag = a <= nu && nu < b ? 0 : Math.max(forste(), Math.min(plus(b, -1), nu)); S.rort = Date.now(); S.alle = false; svikt = false; }
function bla(n) { if (!r) return; const til = n < 0 ? plus(r.a, -1) : r.b; if (n < 0 && til < forste() || til > idag()) return; gaa(til); alt(); }
function bytt(v) {
  LS.sett('rp-del', v); if (v === 'kurver') { ui.tab('utvikling'); merk(); return; }
  const fra = !aapen(); if (v !== S.del) { const t = S.dag || idag(); S.del = v; gaa(t); } if (fra) ui.tab('rapport'); else alt();
}
async function kopier(a) {
  let ok = false; try { await navigator.clipboard.writeText(a.value); ok = true; } catch {}
  if (!ok) { a.focus({ preventScroll: true }); a.select(); try { ok = document.execCommand('copy'); } catch {} }
  BL.say(ok ? 'Kopiert. Lim inn i en melding.' : 'Kopiering er sperret her. Hold på teksten, og velg Kopier.');
}
function vistekst(del = S.del) {
  const valg = r?.naa || del === 'sju' ? `<div class="chips rp-hvilken" role="radiogroup" aria-label="Hvilke dager">${[[S.del, { dag: 'I dag', uke: 'Denne uken', mnd: 'Denne måneden' }[S.del]], ['sju', 'Siste 7 dager']].map(([v, n]) => `<label class="chip"><input type="radio" name="rp-hv" value="${v}"${v === del ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>` : '';
  const el = ui.sheet({ id: 'rapport', title: 'Rapporten som tekst', body: `<div class="sheet-body">${valg}<textarea class="felt uv-tekst rp-tekst" aria-label="Rapporten som tekst" spellcheck="false"></textarea><p class="rp-hint">Ta bort det dere ikke vil dele, før dere kopierer.</p></div>`, foot: `<div class="fot"><button type="button" class="btn btn--main" data-rp="kopier">${ikon('copy')}<span>Kopier</span></button></div>` });
  const a = el.querySelector('textarea'); a.value = tekst(del, del === 'sju' ? Date.now() : S.dag || Date.now()); a.style.height = Math.round(Math.max(200, Math.min(a.scrollHeight + 4, innerHeight * .54))) + 'px'; el.querySelector('[data-rp=kopier]').onclick = () => kopier(a); const utk = {}; let v0 = del; el.querySelector('.rp-hvilken')?.addEventListener('change', e => { utk[v0] = a.value; v0 = e.target.value; a.value = utk[v0] ?? tekst(v0); a.scrollTop = 0; });
}
const GJOR = { bla: b => bla(+b.dataset.v), naa: () => { gaa(idag()); alt(); }, hent: () => { svikt = false; alt(); }, alle: () => { S.alle = true; S.rort = Date.now(); alt(); rot.querySelectorAll('.rp-notater .row')[HVOR_MANGE]?.focus({ preventScroll: true }); }, tekst: () => vistekst(), kal: () => BL.kalender.vis(S.dag || idag()),
  vis: b => { const t = +b.dataset.v; S.del = b.dataset.til; LS.sett('rp-del', S.del); gaa(t); alt(); scrollTo(0, 0); },
  spor: () => { ui.tab('hjelp'); document.getElementById('hj-spor-ny')?.closest('section')?.scrollIntoView({ block: 'center' }); } };
rot.addEventListener('click', e => { const b = e.target.closest('[data-rp]'); if (b && !b.disabled) trygt('trykk', () => GJOR[b.dataset.rp]?.(b)); });
for (const el of [rot, document.getElementById('v-utvikling')]) el?.addEventListener('change', e => { if (/^rp-del2?$/.test(e.target.name)) trygt('valg', () => { const tast = e.target.matches(':focus-visible'), her = aapen(); bytt(e.target.value); if (tast && her !== aapen()) (her ? kurver : q('.rp-velger'))?.querySelector(':checked')?.focus({ preventScroll: true }); }); });
{ let x0 = null, y0 = 0; const f = q('.rp-inn');
  for (const el of [f, q('.rp-topp')]) { el.addEventListener('touchstart', e => { const p = e.touches[0]; x0 = e.touches.length === 1 ? p.clientX : null; y0 = p.clientY; }, { passive: true });
    el.addEventListener('touchend', e => { if (x0 === null) return; const p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0; x0 = null; if (Math.abs(dx) > 72 && Math.abs(dx) > 2.4 * Math.abs(dy)) trygt('sveip', () => { if (e.cancelable) e.preventDefault(); bla(dx < 0 ? 1 : -1); }); });
    el.addEventListener('touchcancel', () => { x0 = null; }, { passive: true }); } }
const frisk = () => { svikt = false; if (Date.now() - S.rort > 10 * M) { if (S.dag && aapen()) scrollTo(0, 0); S.dag = 0; S.alle = false; } };
let om = null; const friske = () => { const g = plus(idag(), -1); if (om !== BL.I) { om = BL.I; minne = new Map(); } else for (const k of [...minne.keys()]) if (k >= g || minne.get(k).idag) minne.delete(k); sovnen = maalene = null; };
BL.on('render', () => { friske(); alt(); });
BL.on('tick', () => { friske(); if (r?.naa !== false) alt(); });
BL.on('tab', n => { if (n === 'rapport') { frisk(); alt(); } else if (n === 'utvikling') merk(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { frisk(); alt(); } });
{ let b0 = 0; new ResizeObserver(() => { const w = rot.clientWidth; if (w && w !== b0) { b0 = w; alt(); } }).observe(rot); }
BL.hot('rapport', () => ({ del: S.del, dag: S.dag, rort: S.rort }), d => { if (['dag', 'uke', 'mnd'].includes(d?.del)) S.del = d.del; S.dag = +d?.dag || 0; S.rort = +d?.rort || 0; alt(); });
BL.rapport = { data, tekst, periode, vistekst, kopier, vis(del, t) { S.del = del; S.rort = Date.now(); gaa(t ?? idag()); LS.sett('rp-del', del); if (aapen()) alt(); else ui.tab('rapport'); scrollTo(0, 0); } };
merk(); alt();
})();
