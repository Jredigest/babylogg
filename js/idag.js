(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { H, M, DAY, esc } = BL, NB = '\u00a0', rot = document.getElementById('v-idag');
const nb = s => String(s).replace(/ /g, NB), dur = t => nb(BL.dur(t));
const VIS = 'bl-id-vis'; let vis = '24'; try { if (localStorage.getItem(VIS) === 'dag') vis = 'dag'; } catch {}
const er24 = () => vis === '24';
const kort = t => { const d = Date.now() - t; return d < M ? 'nå' : d >= DAY ? nb(Math.floor(d / DAY) === 1 ? '1 dag' : Math.floor(d / DAY) + ' dager') : d >= 6 * H ? Math.floor(d / H) + NB + 't' : dur(d); };
const nokkel = n => n.nodeType === 1 ? n.dataset.n || n.id : '';
function morf(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  barn(a, b);
}
function barn(a, b) {
  const har = new Map(); for (const n of a.children) { const k = nokkel(n); if (k) har.set(k, n); }
  let p = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = nokkel(n); let m = k ? har.get(k) : p && !nokkel(p) && p.nodeName === n.nodeName ? p : null;
    if (m && m.nodeName !== n.nodeName) m = null;
    if (!m) a.insertBefore(n, p); else { if (m === p) p = p.nextSibling; else a.insertBefore(m, p); morf(m, n); }
  }
  while (p) { const q = p.nextSibling; p.remove(); p = q; }
}
function sett(el, html) { if (el._html === html) return; el._html = html; const t = document.createElement('template'); t.innerHTML = html; barn(el, t.content); }
function sol(t) {
  const d = new Date(t), r = Math.PI / 180, n = Math.round((BL.sod(t) - new Date(d.getFullYear(), 0, 0)) / DAY), g = 2 * Math.PI * (n - 81) / 365, de = .4093 * Math.sin(g);
  const c = (Math.sin(-.833 * r) - Math.sin(60 * r) * Math.sin(de)) / (Math.cos(60 * r) * Math.cos(de)), halv = Math.acos(Math.max(-1, Math.min(1, c))) * 12 / Math.PI;
  const midt = 12 - (9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g)) / 60 - d.getTimezoneOffset() / 60 - 10.7 / 15, m = BL.sod(t);
  return { opp: m + (midt - halv) * H, ned: m + (midt + halv) * H };
}
function himmel(t = Date.now()) {
  const { opp, ned } = sol(t), s = 50 * M;
  return { sky: t < opp - s || t >= ned + s ? 'night' : t < opp + s ? 'dawn' : t < ned - s ? 'day' : 'dusk', orb: t >= opp && t < ned ? 'sun' : 'moon' };
}
const STJERNER = [[24, 86, .9, .5], [52, 120, .6, .35], [92, 98, 1.1, .8, 1], [120, 74, .6, .4], [148, 104, .8, .55], [178, 42, .7, .45], [204, 20, 1, .65, 1], [236, 58, .7, .45], [284, 98, 1.2, .85, 1], [262, 78, .6, .35], [316, 126, .8, .5], [342, 86, .9, .6], [368, 108, .6, .4],
  [376, 158, .9, .6], [348, 178, .6, .35], [18, 176, 1.1, .75, 1], [40, 214, .6, .35], [66, 156, .7, .45], [12, 238, .7, .4], [380, 226, .8, .5], [226, 8, .6, .35], [160, 12, .6, .3], [250, 30, .6, .3], [8, 40, .6, .4], [382, 66, .7, .4]];
const stjerner = `<svg class="stars" viewBox="0 0 390 390" preserveAspectRatio="xMidYMin slice"><radialGradient id="st"><stop offset="0" stop-color="#fff" stop-opacity=".5"></stop><stop offset=".3" stop-color="#e6e0ff" stop-opacity=".16"></stop><stop offset="1" stop-color="#e6e0ff" stop-opacity="0"></stop></radialGradient>${STJERNER.map(([x, y, r, o, g]) =>
  (g ? `<circle cx="${x}" cy="${y}" r="${(r * 6).toFixed(1)}" fill="url(#st)" opacity="${o}"></circle>` : '') + `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"></circle>`).join('')}</svg>`;
const mengde = x => x.ml ? BL.n1(x.ml) + NB + 'ml' : x.min ? BL.n1(x.min) + NB + 'min' : '';
const tilstand = (n, over) => !n ? 'vent' : !n.lt ? 'empty' : !n.late ? 'wait' : over < 10 * M ? 'due' : Math.floor(over / M) * M > 2 * BL.step() ? 'gap' : 'late';
BL.tilstand = tilstand;
function toppHTML() {
  const naa = Date.now(), { sky, orb } = himmel(naa), n = BL.live ? BL.next(naa) : null, over = n ? naa - n.t : 0;
  const st = tilstand(n, over), gap = st === 'gap';
  const spor = st === 'empty' || gap, ut = k => spor ? ` style="margin-left:calc(min(0px,100vw - 390px)*${k});transition:margin-left 900ms"` : '';
  const deg = st === 'vent' || st === 'empty' ? 24 : 24 + 132 * Math.max(0, Math.min(1, (naa - n.fra) / (n.t - n.fra))) + (st === 'late' || gap ? Math.min(14, over / H * 14) : 0);
  const opp = (a, b) => `<div class="hero-up">${a ? `<p class="hero-label">${a}</p>` : ''}${b}</div>`, ord = s => `<p class="hero-words">${s}</p>`;
  const siden = n && n.lt ? `<p class="hero-count">${naa - n.lt < DAY ? dur(Math.floor((naa - n.lt) / M) * M) + ' siden sist' : 'planlagt ' + BL.hm(n.t)}</p>` : '';
  let tekst = '', ender = '';
  if (st === 'vent') tekst = opp('Neste mat', '<p class="hero-time"><span class="vent"></span></p>') + '<p class="hero-count"><span class="vent"></span></p>';
  if (st === 'empty') tekst = opp('', '<p class="hero-words hero-words--s">Når spiste babyen sist?</p>') + '<p class="hero-count">Loggfør måltidet, så viser månen veien til neste.</p>';
  if (st === 'wait') { const [a, b] = BL.hm(n.t).split(':'); tekst = opp('Neste mat', `<p class="hero-time"><time>${a}<i>:</i>${b}</time></p>`) + `<p class="hero-count">om ${dur(Math.ceil((n.t - naa) / M) * M)}</p>`; }
  if (st === 'due') tekst = opp('Nå', ord('Tid for mat')) + siden;
  if (gap) tekst = opp('Nå', ord('Tid for mat')) + '<div data-state="empty"><p class="hero-count" style="padding-top:4px">Når spiste babyen sist? Loggfør måltidet.</p></div>';
  if (st === 'late') tekst = opp(`${dur(Math.floor(over / M) * M)} over`, ord('Tid for mat')) + siden;
  if (gap) ender = `<div class="hero-ends" style="justify-content:center"><p>Sist ført <b>${nb(ui.kortTid(n.lt))}</b></p></div>`;
  else if (n && n.lt) {
    const s = BL.maltider(1)[0], g = naa - s.t > 12 * H, p = g ? null : BL.avPlan(s), m = g ? '' : p?.igjen ? nb(BL.planOrd(s)) : mengde(s);
    ender = `<div class="hero-ends"><p>Sist <b>${g ? ui.kortTid(s.t) : BL.hm(s.t)}</b>${m ? ', ' + m : ''}</p><p>${st === 'wait' ? 'Neste' : 'Planlagt'} <b>${BL.hm(n.t)}</b></p></div>`;
  }
  rot.dataset.sky = sky;
  return `<section class="hero" id="hero" data-sky="${sky}" data-state="${st}" style="--deg:${deg.toFixed(2)}" aria-label="Neste mat">
    <div class="sky" aria-hidden="true"${gap ? ' data-state="due"' : ''}>${stjerner}<div class="halo"></div><div class="arc"></div>${ui.bilde(orb, 'orb')}
      <div class="drift drift--l"${ut(.6)}>${ui.bilde('cloud_a_' + sky, 'cloud')}</div><div class="drift drift--r"${ut(-.4)}>${ui.bilde('cloud_b_' + sky, 'cloud')}</div></div>
    <div class="hero-text"${gap ? ' data-state="due" style="top:calc(var(--horizon) - 14px)"' : ''}>${tekst}</div>${ender}</section>`;
}
function igjenHTML() { const m = BL.live ? BL.maltider(1)[0] : null; return m && Date.now() - m.t <= 45 * M && BL.avPlan(m)?.igjen ? `<p class="id-igjen">${nb(BL.planOrd(m, true)).replace(', ', ', <b>')}</b></p>` : ''; }
function knappHTML() {
  const b = BL.bryst?.naa();
  if (b) return `<button type="button" class="btn btn--main${b.side ? ' is-live' : ''}" data-logg="mat"><span>${b.side ? 'Amming pågår' : 'Amming, pause'}</span><span class="btn-val num" id="id-bryst">${b.tekst}</span></button>`;
  return `<button type="button" class="btn btn--main" data-logg="mat"><span>Loggfør mat</span><span class="btn-val">Bryst</span></button>${igjenHTML()}`;
}
const lenge = (t, nett) => kort(t) === 'nå' ? nett : 'i ' + kort(t);
const flis = o => `<button type="button" class="tile${o.paa ? ' is-live' : ''}" ${o.gjor} style="--hue:var(${o.farge})" aria-label="${o.si}"><span class="ring">${ui.bilde(o.bilde)}</span><span class="tile-name${o.navn.length === 10 ? ' er-lang' : ''}">${o.navn}</span><span class="tile-sub"${o.bryt ? ' style="white-space:normal;max-width:calc(25vw - 6px)"' : ''}>${BL.live ? o.sub : '<span class="vent"></span>'}</span></button>`;
const glemt = a => Date.now() - a.s > BL.sovn.MAX;
function sovnFlis() {
  const a = BL.sovn.aktiv(), le = a ? null : BL.sovn.sist(), vaken = le != null && Date.now() - le <= BL.sovn.MAX, f = o => flis({ gjor: 'data-sovn', bilde: 'sleep', farge: '--sleep', ...o });
  if (a) return glemt(a) ? f({ navn: 'Søvn', sub: 'sjekk tiden', si: `Søvn. Babyen står som sovende siden ${BL.nar(a.s)}, i over 12 timer. Trykk for å rette tiden` }) : f({ paa: 1, navn: 'Sover', sub: kort(a.s), si: `Sover, ${lenge(a.s, 'sovnet nettopp')}. Trykk når babyen våkner` });
  return vaken ? f({ navn: 'Våken', sub: kort(le), si: `Våken, ${lenge(le, 'våknet nettopp')}. Trykk når babyen sovner` }) : f({ navn: 'Søvn', bryt: 1, sub: le == null ? 'ingen ennå' : le < BL.dag0() ? 'ikke ført i dag' : `sist ${BL.hm(le)}`, si: 'Søvn. Trykk når babyen sovner' });
}
const RUTER = [['bleie', 'Bleie', 'diaper', 'diaper'], ['sovn', 'Søvn', 'sleep', 'sleep'], ['pump', 'Pumping', 'pump', 'pump'], ['mer', 'Mer', 'thermo', 'health', 'alle valgene'], ...['vekt', 'temp', 'hud', 'dr', 'notat', 'prove'].map(k => [k, BL.TYPE[k].navn, BL.TYPE[k].bilde, BL.TYPE[k].farge.slice(2)])];
const LAGER = 'bl-id-ruter', VANLIGE = RUTER.map(r => r[0]), KORTE = { temp: 'temp.', vekt: 'vekt', dr: 'dråper', notat: 'notat', hud: 'hud', prove: 'prøve' }; let ruter = ui.lestRekke(LAGER, VANLIGE, true);
ui.form('ruter', () => ui.rekke({ id: 'ruter', title: 'Knappene på I dag', hint: 'De fire øverste vises på I dag. Dra opp det du vil ha der. Gjelder bare på denne telefonen.', rader: RUTER, rekke: ruter, vanlig: VANLIGE, med: 4, lagre: l => { ruter = l; ui.husRekke(LAGER, l, VANLIGE); trygt('fliser', BL.tvil ? fliserTo : fliserHTML); } }));
function fliserHTML() {
  const vist = ruter.slice(0, 4), d = !BL.live ? { v: 0, a: 0 } : er24() ? BL.dogn() : BL.iDag(), h = BL.hud.aktiv(), aldri = 'ingen ennå', for_ = t => kort(t) === 'nå' ? 'sist nå nettopp' : `sist for ${kort(t)} siden`;
  const siste = k => { const e = BL.L.find(x => x.k === k); return e ? BL.ms(e.t) : null; };
  const en = (k, x = {}) => { const { navn, bilde, farge } = BL.TYPE[k], t = siste(k); return flis({ gjor: `data-logg="${k}"`, bilde, farge, navn, sub: t ? kort(t) : aldri, si: t ? `${navn}, ${for_(t)}. Loggfør` : `Loggfør ${navn.toLowerCase()}`, ...x }); };
  const hud = gjor => flis({ gjor, paa: 1, bilde: 'heart', farge: '--pump', navn: 'Hud mot hud', sub: kort(h.s), si: `Hud mot hud pågår, ${lenge(h.s, 'startet nettopp')}. ${vist.includes('hud') ? 'Trykk for å åpne' : 'Åpne flere valg'}` });
  const F = {
    bleie() { const b = siste('bleie'); return flis({ gjor: 'data-logg="bleie"', bilde: 'diaper', farge: '--diaper', navn: 'Bleie', sub: b ? kort(b) : aldri, si: b ? `Bleie, ${for_(b)}, ${d.v} ${d.v === 1 ? 'våt' : 'våte'} og ${d.a} med bæsj ${er24() ? 'siste 24 timer' : 'i dag'}. Loggfør` : 'Loggfør bleie' }); },
    sovn: sovnFlis, hud: () => h ? hud('data-logg="hud"') : en('hud'),
    mer() { if (h && !vist.includes('hud')) return hud('data-logg="mer"'); const ute = Object.keys(KORTE).filter(k => !vist.includes(k)); return flis({ gjor: 'data-logg="mer"', bilde: BL.TYPE[ute[0]].bilde, farge: '--health', navn: 'Mer', sub: ute.slice(0, 2).reverse().map(k => KORTE[k]).join(', '), si: 'Mer: vekt, temperatur, dråper, hud mot hud, notat og prøve' }); },
    vekt() { const e = BL.live && BL.W[0], g = e && `${nb(BL.no(e.g))}${NB}g`; return en('vekt', { sub: g || aldri, si: g ? `Vekt, sist ${g}, ${nb(BL.nar(BL.ms(e.t)))}. Loggfør` : 'Loggfør vekt' }); },
    temp() { const e = BL.L.find(x => x.k === 'temp'); return en('temp', e ? { si: `Temperatur, ${for_(BL.ms(e.t))}, ${nb(BL.no(e.c, 1))}${NB}°C. Loggfør` } : {}); },
  };
  return vist.map(k => (F[k] || en)(k)).join('');
}
const perBarn = k => { const m = {}, n = () => BL.barn === 2 ? k + 2 : k; return { get v() { if (!(BL.barn in m)) { try { m[BL.barn] = localStorage.getItem(n()) || ''; } catch { m[BL.barn] = ''; } } return m[BL.barn]; }, set v(s) { m[BL.barn] = s; try { if (s) localStorage.setItem(n(), s); else localStorage.removeItem(n()); } catch {} } }; };
const skjult = perBarn('bl-temp-skjult'), merke = o => `${o.e.id}:${o.c}`;
const chip = (tekst, data, sterk) => `<button type="button" class="chip${sterk ? ' id-sterk' : ''}" ${data}><span>${tekst}</span></button>`;
function varselHTML() {
  const o = BL.live ? BL.tempOppf() : null; if (!o || o.gammel && skjult.v === merke(o)) return '';
  const grader = `${nb(BL.no(o.c, 1))}${NB}°C`, naar = nb(BL.nar(o.t)), min = Math.ceil(o.igjen / M), haster = o.alvor || o.fortsatt, ring = chip('Når dere skal ringe', 'data-ring', haster), ny = chip('Før temperatur', 'data-logg="temp"', !haster);
  const hode = o.gammel ? `<p><b>Sist målt ${grader} ${esc(naar)}</b></p><p>Ingen ny temperatur er ført.</p>` : o.fortsatt && !o.alvor ? `<p><b>Fortsatt under 36,5${NB}°C</b><br><span class="soft">${grader} ${esc(naar)}</span></p>` : `<p><b>${grader} ${esc(naar)}</b></p>`;
  const ned = o.alvor || o.gammel ? '' : `<p class="id-ned"><b>${min ? `Mål igjen om ${min}${NB}min` : 'Mål igjen nå'}</b>${min ? '<small>Telefonen varsler ikke når tiden er ute.</small>' : ''}</p>`;
  return `<div class="raad${haster ? '' : ' raad--mild'} id-temp" role="note" data-n="temp">${ui.ikon('warn')}<div class="id-varsel">${hode}${o.gammel && !o.alvor ? '' : `<p>${esc(o.raad)}</p>`}${ned}</div><div class="id-valg">${haster ? ring + ny : ny + ring}${o.gammel ? chip('Skjul', `data-temp-skjul="${esc(merke(o))}"`) : ''}</div></div>`;
}
BL.varsel = varselHTML;
const krysset = perBarn('bl-vaate-skjult');
const erBorte = v => { const [n, t] = krysset.v.split(':').map(Number), siden = Date.now() - t; return siden >= 0 && siden < 12 * H && v.v >= n; };
const kryss = (s, n = BL.barn) => { BL.som(n, () => { krysset.v = s; }); BL.fire('render'); };
function vaateHTML() {
  const v = BL.live ? BL.vaate() : null; if (!v?.lite || erBorte(v)) return '';
  return `<div class="raad raad--mild id-vaate" role="note">${ui.ikon('warn')}<div class="id-varsel"><p><b>${v.v ? `${v.v} ${v.v === 1 ? 'våt bleie' : 'våte bleier'} ført siste 24${NB}timer` : `Ingen våte bleier ført siste 24${NB}timer`}</b></p><p>Ventet minst ${v.min} i babyens alder. Er alle skift ført?</p><button type="button" class="lenke" data-ring>Når dere skal ringe${ui.ikon('next')}</button></div><button type="button" class="id-kryss" data-vaate-skjul="${v.v}" aria-label="Skjul varselet om våte bleier i 12 timer">${ui.ikon('close')}</button></div>`;
}
const boks = (n, h) => h ? `<div data-n="k-${n}">${h}</div>` : '', fraAndre = f => { try { return f() || ''; } catch (e) { console.error(e); return ''; } };
const kontrollen = () => fraAndre(() => BL.kontroll?.kort?.()), oppsettet = () => boks('oppsett', fraAndre(() => BL.oppsett?.kort?.()));
const trangt = () => [varselHTML(), vaateHTML(), kontrollen()].filter(Boolean).length > 1;
const naaHTML = () => boks('vaate', vaateHTML()) + boks('kontroll', kontrollen()) + (trangt() ? '' : oppsettet());
const stort = s => nb(s).split(NB).map(x => /^\d/.test(x) ? x : `<small>${x}</small>`).join('');
const henter = () => BL.live || /^Henter/.test(BL.mangler);
function tallene(naa) {
  const D = er24() ? BL.siste24(naa) : null, r = D ? D.r : BL.iDag(), plan = D ? BL.planDogn(naa) : BL.planDag();
  const bmin = D ? D.bmin : BL.L.reduce((s, e) => s + (e.k === 'mat' && e.mate === 'bryst' && BL.ms(e.t) >= BL.dag0() && BL.ms(e.t) <= naa + M ? e.min || 0 : 0), 0);
  return { D, r, plan, bmin, fylt: Math.max(r.m, plan.filter(x => x.rader.length).length), sovn: D ? D.s : BL.sovn.total(BL.dag0(), naa), tomt: D && !D.rader.some(e => e.k === 'bleie') };
}
function dagHTML() {
  if (!henter()) return `<section class="card milk" style="padding:18px 20px"><p class="soft">${esc(BL.mangler)}</p></section>`;
  if (!BL.live) return '<section class="card milk milk--vent" aria-hidden="true"><span class="vent"></span><span class="vent"></span><span class="vent"></span></section>';
  const naa = Date.now(), { D, r, plan, bmin, fylt, sovn, tomt } = tallene(naa), full = BL.I.mlm || Math.max(30, ...plan.map(x => x.ml));
  const neste = D ? -1 : plan.findIndex(x => !x.rader.length && x.t > Math.min(naa, BL.next(naa).t) - 45 * M), tett = plan.length > (plan.some(x => x.t % H) ? 8 : 9);
  const skifte = D ? plan.findIndex((x, i) => i && BL.sod(x.t) !== BL.sod(plan[i - 1].t)) : -1, dagen = t => BL.sod(t) === BL.dag0() ? 'i dag' : BL.sod(t) === BL.dag0(-1) ? 'i går' : BL.dato(t, { weekday: 'long' });
  const ror = plan.map((x, i) => {
    const k = Math.min(1, full / Math.max(1, x.ml)) / full, b = x.rader.some(e => e.mate === 'bryst'), inni = (x.me ? `<i class="er" style="--v:${(x.me * k).toFixed(3)}"></i>` : '') + (x.mm ? `<i class="mm" style="--v:${(x.mm * k).toFixed(3)}"></i>` : '');
    return `<div class="feed${b ? ' is-bryst' : ''}${x.rader.length ? '' : i === neste ? ' is-next' : ''}${i === skifte ? ' er-ny' : ''}"><div class="feed-col">${inni || (b ? `<b>${x.min ? BL.n1(x.min) + NB + 'min' : 'bryst'}</b>` : '')}</div><span>${BL.hm(x.t).slice(0, x.t % H ? 5 : 2)}</span></div>`;
  }).join(''), dager = skifte > 0 ? `<div class="id-dager" style="--n:${plan.length}" aria-hidden="true"><span style="grid-column:1/${skifte + 1}">${dagen(plan[0].t)}</span><span style="grid-column:${skifte + 1}/-1">${dagen(plan[skifte].t)}</span></div>` : '';
  let sist = ''; const si = plan.filter(x => x.rader.length).map(x => { const t = BL.ms(x.e.t), d = D && dagen(t) !== sist ? (sist = dagen(t)) + ' ' : ''; return `${d}${BL.hm(t)} ${[x.ml ? x.ml + ' ml' : '', x.min ? `${x.min} ${x.min === 1 ? 'minutt' : 'minutter'} ved brystet` : ''].filter(Boolean).join(' og ')}`; }).join(', ');
  const p = r.ml ? Math.round(r.mm / r.ml * 100) : 0, rad = (f, navn, a, b) => `<div><dt><i style="${f}"></i>${navn}</dt><dd>${a}</dd><dd>${b}</dd></div>`,
    foer = !D && plan.some(x => x.rader.some(e => BL.ms(e.t) < BL.dag0())) ? ' siden midnatt' : '', sum = D && !r.m ? 'Ingen måltider er ført' : (r.ml || !r.br ? `<b class="num">${BL.no(r.ml)}</b> ml melk` : `<b class="num">${BL.n1(bmin)}</b> min ved brystet`) + foer;
  const v = D && BL.vaate(), av = D ? `siste 24${NB}timer` : 'i dag', tall = n => tomt ? '<span aria-hidden="true">–</span><span class="vh">ikke ført,</span>' : n;
  hode(`${D || fylt > plan.length ? fylt : `${fylt} av ${plan.length}`} ${D && fylt === 1 ? 'måltid' : 'måltider'}`);
  return `<section class="card milk" aria-label="Mat ${av}"><p class="milk-sum">${sum}</p>
    <div class="feeds${tett ? ' feeds--tett' : ''}" style="--n:${plan.length}" role="img" aria-label="${si || `Ingen måltider ført ${av}`}">${ror}</div>${dager}
    ${r.ml || r.br ? `<dl class="split">${r.ml ? rad('background:var(--milk)', 'Morsmelk', nb(BL.no(r.mm) + ' ml'), p + NB + '%') + rad('background:var(--formula)', 'Erstatning', nb(BL.no(r.me) + ' ml'), 100 - p + NB + '%') : ''}${r.br ? rad('box-shadow:inset 0 0 0 2px var(--milk)', 'Ved brystet', r.br === 1 ? '1 gang' : r.br + ' ganger', bmin ? nb(BL.n1(bmin) + ' min') : '') : ''}</dl>` : ''}</section>
  <section class="card trio" aria-label="Bleier og søvn ${av}"><div>${ui.bilde('wet')}<b class="num">${tall(r.v)}</b><span>${r.v === 1 ? 'våt' : 'våte'}</span>${v ? `<span class="id-vent">ventet minst${NB}${v.min}</span>` : ''}</div><div>${ui.bilde('poo')}<b class="num">${tall(r.a)}</b><span>bæsj</span></div>
    <div>${ui.bilde('sleep')}<b class="num">${sovn >= M ? stort(BL.dur(sovn)) : D ? '<span aria-hidden="true">–</span><span class="vh">ikke ført,</span>' : 0}</b><span>søvn</span></div></section>`;
}
function nesteHendelser() {
  const naa = Date.now(), i0 = BL.dag0(), kontroll = BL.kontroll?.kort ? BL.kontrollNaa(naa)?.id : null, l = BL.hendelser().filter(h => {
    if (h.ok || h.id === kontroll || h.k === 'ut' || h.til < i0 || h.fra > BL.dag0(h.avt && h.avt.k !== 'mp' ? 60 : 7)) return false; const t = h.avt && h.kl ? BL.ms(h.avt.t) : null;
    return h.avt?.k === 'mp' ? t ? t > naa : h.fra > i0 : h.avt ? !(t && t <= naa - 4 * H) : h.k === 'sp' ? h.fra <= naa : !(h.k === 'dr' && h.fra <= naa);
  });
  const alle = l.filter(h => h.avt), egne = alle.filter((h, i) => !i || h.fra <= BL.dag0(7)).slice(0, 2), dr = l.filter(h => !h.avt && h.k === 'dr'); return [...egne, ...dr, ...l.filter(h => !h.avt && h.k !== 'dr')].slice(0, Math.max(3, egne.length + dr.length));
}
function hendelseHTML(h) {
  const [, b, farge] = BL.SLAG[h.k], idag = BL.dagnr(Date.now()), a = BL.dagnr(h.fra) - idag, z = BL.dagnr(h.til) - idag, dr = h.k === 'dr' && !h.avt && BL.DR.find(x => BL.drStart(x) === h.fra), kl = h.kl ? ' kl.' + NB + h.kl : '', st = `data-n="${esc(h.id)}" style="--hue:var(${farge})"`;
  const inni = (tittel, under) => `<span class="ring ring--s">${ui.bilde(b)}</span><span class="row-main"><b>${tittel}</b>${under}</span>`, gaa = ui.ikon('next', 'row-go');
  if (h.k === 'sp' && !h.avt) return `<div class="card draape" ${st}><button type="button" class="row row--card" data-logg="kommer">${inni(esc(h.t), '<span>Kryss av når dere har spurt</span>')}</button><button type="button" class="tikk" data-ferdig="${esc(h.id)}" aria-label="Ferdig med: ${esc(h.t)}">${ui.ikon('check')}</button></div>`;
  if (dr) return `<button type="button" class="card row row--card" data-logg="kommer" ${st}>${inni(`${dr.navn} ${a === 1 ? 'i morgen' : `om ${a} dager`}`, `<span>starter ${BL.dato(h.fra)}</span>`)}${gaa}</button>`;
  const dato = z > a ? `${new Date(h.fra).getDate()}.–${BL.dato(h.til)}` : nb(BL.dato(h.fra, { weekday: 'short' }).replace(/\.$/, '') + ' ' + BL.dato(h.fra, { day: 'numeric', month: 'short' }).replace(/\.$/, '')), om = z > a ? a <= 0 ? 'Nå, til ' + BL.dato(h.til) : `Om ${a}–${z} dager, ${dato}` : a === 0 ? 'I dag' + kl : a === 1 ? 'I morgen' + kl : `Om ${a} dager, ${h.avt || h.k === 'term' ? '' : 'rundt '}${dato}${kl}`;
  const til = h.avt ? `data-rad="avtaler/${esc(h.avt.id)}"` : 'data-logg="kommer"', tekst = inni(esc(h.t), `<span${a === 0 && z === 0 ? ' class="avt-naa"' : ''}>${om}</span>${h.avt?.sted ? `<span>${esc(h.avt.sted)}</span>` : ''}`);
  return BL.kanKrysses(h) ? `<div class="card draape" ${st}><button type="button" class="row row--card" ${til}>${tekst}</button><button type="button" class="tikk" ${BL.kryssAttr(h)}>${ui.ikon('check')}</button></div>` : `<button type="button" class="card row row--card" ${til} ${st}>${tekst}${gaa}</button>`;
}
function notatHTML() {
  const f = BL.notatForslag()[0]; if (!f) return ''; const om = BL.dagnr(f.dag) - BL.dagnr(Date.now()), t = f.txt.replace(/\s+/g, ' ');
  return `<section class="card id-nd" data-n="nd-${esc(f.key)}" style="--hue:var(--milk)" aria-label="Et notat med en dato"><div class="id-nd-t"><span class="ring ring--s">${ui.bilde('calendar')}</span><p class="row-main"><b>«${esc(t.length > 90 ? t.slice(0, 86).trim() + ' …' : t)}»</b><span>${BL.dato(f.dag, { weekday: 'long' })} ${nb(BL.dato(f.dag))}${f.kl ? ' kl.' + NB + f.kl : ''}, ${om < 1 ? 'i dag' : om === 1 ? 'i morgen' : nb(`om ${om} dager`)}</span></p></div>
    <div class="chips"><button type="button" class="chip is-on" data-nd="${esc(f.key)}"><span>Legg i kalenderen</span></button><button type="button" class="chip" data-nd-nei="${esc(f.key)}"><span>Ikke nå</span></button></div></section>`;
}
function kommerHTML() {
  return BL.live ? (trangt() ? oppsettet() : '') + notatHTML() + draapene() + nesteHendelser().map(hendelseHTML).join('') + kopikort() : '';
}
const kopikort = () => boks('kopi', fraAndre(() => BL.kopi?.kort?.()));
function draapene() {
  const naa = Date.now(), naaer = BL.DR.filter(x => { const s = BL.drStart(x); return s != null && s <= naa; });
  return naaer.map(x => {
    const g = BL.gitt(x.k), n = BL.dose(x.k, BL.I.ern), ds = n && `${n} dråper${x.k === 'dvit' && BL.I.ern === 'mme' ? ', ' + window.BLI.DRTABELL.rader[0][2].replace(/^\d+, /, '') : ''}`;
    return `<div class="card draape" style="--hue:var(--health)"><button type="button" class="row row--card" data-logg="dr"><span class="ring ring--s">${ui.bilde(x.bilde)}</span><span class="row-main"><b>${x.navn} i dag</b><span>${g ? `gitt kl. ${BL.hm(BL.ms(g.t))}` : ds ? esc(ds) : 'velg dose først'}</span></span></button>
      <button type="button" class="tikk${g ? ' is-on' : ''}" ${ds || g ? `data-dr="${x.k}"` : 'data-logg="dr"'} aria-pressed="${!!g}" aria-label="${g ? `${x.navn} er gitt i dag` : ds ? `Før ${x.navn} som gitt, ${esc(ds)}` : `Velg dose for ${x.navn}`}">${ui.ikon('check')}</button></div>`; }).join('');
}
/* begge barna: hver(f) regner for ett om gangen, og med ett barn bare for det */
const hver = f => BL.tvil ? [1, 2].map(n => BL.som(n, () => f(n))) : [f(1)];
function alle() { if (!BL.tvil) return BL.alle(); const m = new Map(); hver(() => { for (const e of BL.alle()) m.has(e.key) || m.set(e.key, e); }); return [...m.values()].sort((a, b) => a.t < b.t ? 1 : a.t > b.t ? -1 : 0); }
const radTo = (e, P) => { const b = BL.barnAv(e), h = BL.som(b === 'b' ? 1 : b, () => rad(e, P)); return e.k === 'pump' ? h : h.replace('</span><span class="row-main">', `${BL.tv.merke(b)}</span><span class="row-main">`); };
let eldre = 0, blar = false, slutt = false;
const merBak = () => !slutt && BL.fraDag > 0 && (!BL.I.fodt || BL.fraDag > +BL.D(BL.I.fodt));
const firkanter = e => { const m = BL.mmAv(e), r = (e.ml || 0) - m; return (m ? `<i class="mm"></i>${BL.n1(m)}<span class="vh"> ml morsmelk</span>` : '') + (r ? `<i class="er"></i>${BL.n1(r)}<span class="vh"> ml erstatning</span>` : ''); };
function planer() { const p = new Map(); hver(() => { for (const m of BL.maltider(40 + eldre)) if (BL.avPlan(m)) p.set(m.rader[0].id, m); }); return p; }
function rad(e, planer) {
  const k = BL.kort({ ...e, venter: false }), [type, ...rest] = k.u.split(' · '), u = rest.map(esc).join(', '); let navn = esc(type), verdi = esc(nb(k.b)), sub = u;
  if (e.k === 'mat' && e.mate !== 'bryst') sub = `${firkanter(e)}${e.txt ? ' ' + esc(e.txt) : ''}`;
  const m = e.k === 'mat' ? planer.get(e.id) : null; if (m) { if (m.rader.length > 1) sub += `<span class="id-ialt">i alt ${nb(BL.planOrd(m))}</span>`; else if (m.ml < m.pl) verdi = `${esc(BL.n1(e.ml))} <small>av${NB}${esc(BL.n1(m.pl))}${NB}ml</small>`; }
  if (e.k === 'mat' && e.mate === 'bryst') { navn = 'Bryst'; sub = [e.mv && e.mh ? `venstre ${BL.n1(e.mv)}, høyre ${BL.n1(e.mh)}` : e.mv ? 'venstre' : e.mh ? 'høyre' : '', esc(e.txt || '')].filter(Boolean).join(', '); if (!e.min) verdi = ''; }
  if (e.k === 'bleie') { navn = BL.bleieNavn(e); verdi = ''; }
  if (e.k === 'dr') { navn = esc(k.b); verdi = ''; sub = esc(k.u.replace(/ · /g, ', ')); }
  if (e.k === 'notat') { navn = 'Notat'; verdi = ''; sub = esc(e.txt || ''); }
  if ((e.k === 'sovn' || e.k === 'hud') && !e.slutt) { const a = BL[e.k].aktiv(); verdi = a && a.id === e.id && !glemt(a) ? kort(a.s) : ''; navn = e.k === 'hud' ? 'Hud mot hud' : verdi ? 'Sover' : 'Søvn'; if (!verdi) sub = ['mangler slutt', u].filter(Boolean).join(', '); }
  if (e.venter) sub = 'Ikke lagret ennå';
  return `<li data-n="${esc(e.key)}"><button type="button" class="row" data-rad="${esc(e.key)}" style="--hue:var(${BL.farge(e)})"><time class="row-time">${String(e.t).slice(11, 16)}</time><span class="ring ring--s">${ui.bilde(BL.bilde(e))}</span><span class="row-main"><b>${navn}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="row-end">${verdi ? `<b>${verdi}</b>` : ''}${e.av ? `<span>${esc(e.av)}</span>` : ''}</span></button></li>`;
}
function delt() { const a = alle(), g = er24() ? Date.now() - 24 * H : BL.dag0(), i = e => BL.ms(e.t) >= g; return [a.filter(i), a.filter(e => !i(e))]; }
async function bla() {
  if (blar) return; const forste = el.linje.querySelectorAll('.log>li').length; eldre += 30;
  if (merBak() && delt()[1].length < eldre) { blar = true; tegn(); try { if (!await BL.eldre() && !BL.I.fodt) slutt = true; } catch (e) { console.error(e); } blar = false; }
  tegn(); el.linje.querySelectorAll('.log>li')[forste]?.querySelector('button')?.focus({ preventScroll: true });
}
function linjeHTML() {
  if (!henter()) return ''; const h2 = `<div class="sec"><h2>${er24() ? `Siste 24${NB}timer` : 'Dagen så langt'}</h2></div>`;
  if (!BL.live) return `${h2}<ol class="log log--vent" aria-hidden="true">${'<li><span class="vent"></span><span class="vent"></span><span class="vent"></span></li>'.repeat(3)}</ol>`;
  const [ny, gml] = delt(), P = planer(); let dag = er24() ? '' : BL.loc(Date.now()).slice(0, 10), ut = '';
  for (const e of [...ny, ...gml.slice(0, eldre)]) { const d = String(e.t).slice(0, 10); if (d !== dag && (er24() || BL.ms(e.t) < BL.dag0())) ut += `<li class="log-dag" data-n="${esc(d)}"><h3>${esc(BL.dagnavn(BL.ms(e.t) || BL.D(d)))}</h3></li>`; dag = d; ut += BL.tvil ? radTo(e, P) : rad(e, P); }
  return `${h2}${ny.length ? '' : `<p class="pad soft">${er24() ? `Ingenting er ført siste 24${NB}timer.` : 'Ingenting er ført i dag ennå.'}</p>`}<ol class="log" id="tidslinje">${ut}</ol>${blar || gml.length > eldre || merBak() ? `<div class="pad"><button type="button" class="btn btn--quiet" data-eldre${blar ? ' disabled' : ''}>${blar ? 'Henter …' : eldre ? 'Vis flere dager' : er24() ? 'Vis tidligere' : 'Vis tidligere dager'}</button></div>` : ''}`;
}
rot.innerHTML = `<header class="top"><div class="top-id"><h1></h1><p></p></div><button type="button" class="rbtn" data-ring aria-label="Når dere skal ringe">${ui.ikon('phone')}</button><button type="button" class="rbtn" data-logg="innst" aria-label="Innstillinger">${ui.ikon('set')}</button></header>
  <div id="id-topp"></div><div class="pad" id="id-knapp"></div><div class="pad" id="id-varsel"></div><div class="tiles" id="id-fliser"></div><div class="pad" id="id-naa"></div>
  <div class="sec" id="id-hode"><h2 class="vh"></h2><div class="seg" role="radiogroup" aria-label="Tallene gjelder" style="--n:2"><label><input type="radio" name="id-vis" value="24"><span>Siste 24${NB}t</span></label><label><input type="radio" name="id-vis" value="dag"><span>I dag</span></label><i class="seg-thumb"></i></div><p class="soft"></p></div><div id="id-dag"></div><div class="pad pad--card" id="id-kommer"></div><div id="id-linje"></div>`;
const el = Object.fromEntries(['topp', 'knapp', 'fliser', 'varsel', 'naa', 'dag', 'kommer', 'linje'].map(n => [n, document.getElementById('id-' + n)])), trygt = (n, f) => { try { sett(el[n], f()); } catch (e) { console.error(e); } };
const H0 = document.getElementById('id-hode'), hode = t => { const p = H0.lastElementChild; if (p.textContent !== t) p.textContent = t; };
function valget() { H0.querySelector('.seg').style.setProperty('--i', er24() ? 0 : 1); for (const i of H0.querySelectorAll('input')) i.checked = i.value === vis; H0.firstElementChild.textContent = er24() ? `Siste 24${NB}timer` : 'I dag'; }
H0.addEventListener('change', e => { if (e.target.name !== 'id-vis') return; vis = e.target.value === 'dag' ? 'dag' : '24'; eldre = 0; try { localStorage.setItem(VIS, vis); } catch {} valget(); tegn(); });
valget();
/* tvillinger: begge på samme himmel, hver sin måne. Den som er lengst på buen, skal spise først */
const navnet = n => BL.tv.skilt(n);
const SKILLE = 24.5, skill = (a, b) => { const d = b - a, h = SKILLE / 2; if (Math.abs(d) >= SKILLE) return [a, b]; const m = Math.max(20 + h, Math.min(168 - h, (a + b) / 2)); return d > 0 ? [m - h, m + h] : [m + h, m - h]; };
const korter = s => nb(s).replace(/(t\u00a0\d+)\u00a0min$/, '$1'), sen = x => /late|gap/.test(x.st);
function naaTo(naa) {
  const l = hver(() => { const n = BL.live ? BL.next(naa) : null, over = n ? naa - n.t : 0; return { n, over, st: tilstand(n, over), b: BL.bryst?.naa() }; }), skala = Math.max(...l.map(x => x.n?.lt ? x.n.t - x.n.fra : 0)) || 3 * H;
  const g = skill(...l.map(x => !x.n?.lt ? 24 : 156 - 132 * Math.max(0, Math.min(1, (x.n.t - naa) / skala)) + (sen(x) ? Math.min(14, x.over / H * 14) : 0))); return l.map((x, i) => ({ ...x, deg: g[i].toFixed(2) }));
}
function ordTo({ n, st, over, b }, naa, nr) {
  if (b) return [b.side ? 'Ammes' : 'Pause', `<span data-ur="${nr}">${b.tekst}</span>`]; if (st === 'vent') return ['<span class="vent"></span>', '<span class="vent"></span>']; if (st === 'empty') return ['Ingen mat', 'ført ennå'];
  return st === 'wait' ? ['om ' + korter(BL.dur(Math.ceil((n.t - naa) / M) * M)), 'Planlagt ' + BL.hm(n.t)] : ['Tid for mat', st === 'due' ? 'Planlagt ' + BL.hm(n.t) : dur(Math.floor(over / M) * M) + ' over'];
}
function toppTo() {
  const naa = Date.now(), { sky } = himmel(naa), l = naaTo(naa), alle = s => l.every(x => x.st === s), st = alle('vent') ? 'vent' : alle('empty') ? 'empty' : l.some(sen) ? 'late' : l.some(x => x.st === 'due') ? 'due' : 'wait'; rot.dataset.sky = sky;
  const paa = (f, foran = '') => l.map((x, i) => f(`tv-${i + 1}`, `style="--deg:${x.deg}"`, i + 1)).join(foran), kol = hver(n => { const x = l[n - 1], [a, b] = ordTo(x, naa, n); return `<button type="button" class="tv-kol tv-${n}" data-barn="${n}" data-logg="mat" data-hvem="${n}">${navnet(n)}<b class="tv-ord${sen(x) && !x.b ? ' er-sen' : ''}">${a}</b><span class="tv-sub num">${b}</span></button>`; });
  const sist = hver(n => { if (!l[n - 1].n?.lt) return '<p></p>'; const s = BL.maltider(1)[0], g = naa - s.t > 12 * H, p = g ? null : BL.avPlan(s), m = g ? '' : p?.igjen ? '<br>' + nb(BL.planOrd(s)) : mengde(s) && ', ' + mengde(s); return `<p>${BL.tv.ikon(n)}<span><span class="tv-sist">Sist </span><b>${nb(g ? ui.kortTid(s.t) : BL.hm(s.t))}</b>${m}</span></p>`; });
  return `<section class="hero" id="hero" data-sky="${sky}" data-state="${st}" style="--deg:${Math.max(...l.map(x => x.deg))}" aria-label="Neste mat">
    <div class="sky" aria-hidden="true">${stjerner}${paa((c, s) => `<i class="tv-lys ${c}" ${s}></i>`)}<div class="arc"></div>${paa((c, s) => `<i class="tv-mane ${c}" ${s}></i>`)}
      <div class="drift drift--l">${ui.bilde('cloud_a_' + sky, 'cloud')}</div><div class="drift drift--r">${ui.bilde('cloud_b_' + sky, 'cloud')}</div>${paa((c, s, n) => `<span class="tv-paa ${c}" ${s}>${BL.tv.ikon(n)}</span>`)}</div>
    ${st === 'empty' ? '<div class="hero-text"><div class="hero-up"><p class="hero-words hero-words--s">Når spiste barna sist?</p></div><p class="hero-count">Loggfør måltidet, så viser månene veien til neste.</p></div>' : `<div class="tv-to">${kol.join('')}</div><div class="hero-ends">${sist.join('')}</div>`}</section>`;
}
function knappTo() {
  const b = hver(() => BL.bryst?.naa()), gar = b.filter(Boolean), begge = gar.length === 2, n = b[0] ? 1 : 2, live = gar.some(x => x.side);
  if (gar.length) return `<button type="button" class="btn btn--main${live ? ' is-live' : ''}" data-logg="mat" data-hvem="${begge ? 'b' : n}"${begge ? '' : ` data-barn="${n}"`}><span>${begge ? 'Ammes' : live ? 'Amming pågår' : 'Amming, pause'}</span><span class="btn-val num tv-val">${b.map((x, i) => x ? `${BL.tv.ikon(i + 1)}<span data-ur="${i + 1}">${x.tekst}</span>` : '').join('')}</span></button>`;
  return `<button type="button" class="btn btn--main" data-logg="mat" data-hvem="b"><span>Loggfør mat</span><span class="btn-val tv-val">${BL.tv.par()}<span>Begge</span></span></button>${hver(n => igjenHTML().replace('<p class="id-igjen">', `<p class="id-igjen">${BL.tv.ikon(n)} `)).join('')}`;
}
const linjer = l => l.map((s, i) => `<span class="tv-l"><b class="tv-t tv-${i + 1}">${esc(BL.barnBok(i + 1))}</b> ${s}</span>`).join('');
function fliserTo() {
  if (!BL.live) return fliserHTML(); const vist = ruter.slice(0, 4), siste = k => { const e = BL.L.find(x => x.k === k); return e ? BL.ms(e.t) : null; }, naa = Date.now(), sagt = l => l.map((s, i) => `${esc(BL.barnNavn(i + 1))}: ${s}`).join('. ');
  const to = (k, f, x = {}) => { const { navn, bilde, farge } = BL.TYPE[k], l = hver(f); return flis({ gjor: `data-logg="${k}"`, bilde, farge, navn, sub: linjer(l), si: `${navn}. ${sagt(l.map(s => s.replace(/<[^>]+>/g, '')))}. Loggfør`, ...x }); }, tid = k => () => { const t = siste(k); return t ? korter(kort(t)) : 'ikke ført'; };
  const hud = () => { const l = hver(() => { const h = BL.hud.aktiv(); return h ? korter(kort(h.s)) : ''; }); return l.some(Boolean) && { sub: linjer(l.map(s => s || '–')), si: `Hud mot hud pågår. ${sagt(l.map(s => s || 'nei'))}. Trykk for å åpne` }; };
  const F = {
    bleie: () => to('bleie', tid('bleie'), { navn: 'Bleie', gjor: 'data-logg="bleie" data-hvem="b"' }),
    sovn() { const l = hver(() => { const a = BL.sovn.aktiv(), le = a ? null : BL.sovn.sist(), t = s => `<span class="tv-naar"> ${korter(kort(s))}</span>`; return a ? glemt(a) ? 'sjekk tiden' : 'sover' + t(a.s) : le != null && naa - le <= BL.sovn.MAX ? 'våken' + t(le) : 'ikke ført'; }); return flis({ gjor: 'data-logg="sovnto"', bilde: 'sleep', farge: '--sleep', paa: l.some(s => s.startsWith('sover')), navn: 'Søvn', sub: linjer(l), si: `Søvn. ${sagt(l.map(s => s.replace(/<[^>]+>/g, '')))}. Åpne` }); },
    pump() { const { navn, bilde, farge } = BL.TYPE.pump, t = siste('pump'); return flis({ gjor: 'data-logg="pump"', bilde, farge, navn, sub: t ? kort(t) : 'ingen ennå', si: `Loggfør ${navn.toLowerCase()}` }); },
    hud() { const h = hud(); return h ? flis({ gjor: 'data-logg="hud"', paa: 1, bilde: 'heart', farge: '--pump', navn: 'Hud mot hud', ...h }) : to('hud', tid('hud')); },
    mer() { const h = !vist.includes('hud') && hud(); if (h) return flis({ gjor: 'data-logg="mer"', paa: 1, bilde: 'heart', farge: '--pump', navn: 'Hud mot hud', ...h }); const ute = Object.keys(KORTE).filter(k => !vist.includes(k)); return flis({ gjor: 'data-logg="mer"', bilde: BL.TYPE[ute[0]].bilde, farge: '--health', navn: 'Mer', sub: ute.slice(0, 2).reverse().map(k => KORTE[k]).join(', '), si: 'Mer: vekt, temperatur, dråper, hud mot hud, notat og prøve' }); },
    vekt: () => to('vekt', () => BL.W[0] ? `${nb(BL.no(BL.W[0].g))}${NB}g` : 'ikke ført'),
  };
  return vist.map(k => F[k] ? F[k]() : to(k, tid(k))).join('');
}
const boksTo = (navn, n, h) => `<div class="tv-boks" data-n="${navn}-${n}"${n === 'b' ? '' : ` data-barn="${n}"`}><p>${navnet(n)}</p>${h.replace(/ (id|aria-labelledby)="([^"]+)"/g, ` $1="$2-${n}"`)}</div>`;
const samle = (navn, f) => { const [a, b] = hver(f); return a && a === b ? boksTo(navn, 'b', a) : (a ? boksTo(navn, 1, a) : '') + (b ? boksTo(navn, 2, b) : ''); };
const radkort = (n, h) => `<div class="tv-rad"${n === 'b' ? '' : ` data-barn="${n}"`}>${h}<span class="tv-merk">${BL.tv.merke(n)}</span></div>`, kortene = h => h.split(/(?=<div class="card draape")/).filter(Boolean);
function kommerTo() {
  if (!BL.live) return ''; const m = new Map(); hver(n => { for (const h of nesteHendelser()) { const k = h.avt ? h.avt.id : h.k === 'sp' ? n + h.id : [h.k, h.t, h.fra, h.til].join(), x = m.get(k); if (x) x.n = 'b'; else m.set(k, { n: h.avt ? BL.barnAv(h.avt) : n, fra: h.fra, h: hendelseHTML(h) }); } });
  return samle('nd', notatHTML) + hver(n => kortene(draapene()).map(h => radkort(n, h)).join('')).join('') + [...m.values()].sort((a, b) => a.fra - b.fra).slice(0, 5).map(x => radkort(x.n, x.h)).join('') + kopikort();
}
function dagTo() {
  if (!BL.live) return dagHTML(); hode(''); const naa = Date.now(), linje = (b, s) => `<li>${ui.bilde(b)}<span>${s}</span></li>`;
  return `<section class="card tv-to2" aria-label="${er24() ? `Siste 24${NB}timer` : 'I dag'}">${hver(n => { const { r, bmin, fylt, sovn, tomt } = tallene(naa), p = r.ml ? Math.round(r.mm / r.ml * 100) : 0;
    return `<div class="tv-${n}">${navnet(n)}<p class="tv-tall">${!r.m ? '<b class="num">–</b><span class="vh">Ingen måltider ført</span>' : r.ml || !r.br ? `<b class="num">${BL.no(r.ml)}</b> ml` : `<b class="num">${BL.n1(bmin)}</b> min`}</p>
      <ul class="tv-lin num">${linje('bottle', `${fylt} ${fylt === 1 ? 'måltid' : 'måltider'}${r.br ? `<small>${r.br === fylt ? 'alle' : r.br} ved brystet</small>` : ''}${r.ml && r.mm && r.me ? `<small>${p}${NB}% morsmelk</small>` : ''}`)}${linje('wet', tomt ? 'ikke ført' : `${r.v} ${r.v === 1 ? 'våt' : 'våte'}`)}${linje('poo', tomt ? 'ikke ført' : r.a + ' med bæsj')}${linje('sleep', sovn >= M ? `${nb(BL.dur(sovn))}<span class="vh"> søvn</span>` : 'ikke ført')}</ul></div>`; }).join('')}</section>`;
}
function tegnTo() {
  const t = rot.querySelector('.top-id'), navn = BL.raa.navn || BL.raa.navn2 ? BL.tv.beggeNavn() : 'Tvillingene våre', alder = hver(() => BL.alderTekst()).find(Boolean)?.replace(/gammel$/, 'gamle') || '', tom = BL.live && !alle().length;
  if (t.firstChild.textContent !== navn) t.firstChild.textContent = navn; if (t.lastChild.textContent !== alder) t.lastChild.textContent = alder; t.classList.toggle('er-lang', navn.length > 15); H0.hidden = tom;
  trygt('topp', toppTo); trygt('knapp', knappTo); trygt('fliser', fliserTo); trygt('varsel', () => samle('temp', varselHTML)); trygt('naa', () => samle('vaate', vaateHTML) + samle('kontroll', kontrollen) + oppsettet()); trygt('dag', () => tom ? '' : dagTo()); trygt('kommer', kommerTo);
  trygt('linje', () => tom ? `<div class="empty">${ui.bilde('star')}<p><b>Ingenting loggført ennå</b>Alt dere loggfører, havner her, nyeste først.</p></div>` : linjeHTML()); el.kommer.classList.toggle('pad--soon', tom);
}
function tegn() {
  if (ui.fane !== 'idag' && el.topp._html) return; rot.classList.toggle('er-to', !!BL.tvil); if (BL.tvil) return tegnTo();
  const t = rot.querySelector('.top-id'), navn = BL.I.navn || 'Babyen vår', alder = BL.alderTekst(); if (t.firstChild.textContent !== navn) t.firstChild.textContent = navn; if (t.lastChild.textContent !== alder) t.lastChild.textContent = alder;
  const tom = BL.live && !BL.L.length && !BL.W.length;
  trygt('topp', toppHTML); trygt('knapp', knappHTML); trygt('fliser', fliserHTML); trygt('varsel', varselHTML); trygt('naa', naaHTML); H0.hidden = tom; if (!BL.live) hode(''); trygt('dag', () => tom ? '' : dagHTML()); trygt('kommer', kommerHTML);
  trygt('linje', () => tom ? `<div class="empty">${ui.bilde('star')}<p><b>Ingenting loggført ennå</b>Alt dere loggfører, havner her, nyeste først.</p></div>` : linjeHTML());
  el.kommer.classList.toggle('pad--soon', tom);
}
const sf = { opptatt: false, eget: -1e9, byttet: -1e9, angret: -1e9, skal: null, sover: undefined }, nylig = (t, ms) => { const d = Date.now() - t; return d >= 0 && d < ms; };
function folgSovn() {
  if (!BL.live) return; const sover = !!BL.sovn.aktiv(), foer = sf.sover; sf.sover = sover; if (foer === undefined || foer === sover) return;
  const eget = nylig(sf.angret, 5000) || (sf.opptatt || nylig(sf.eget, 5000)) && sf.skal === sover; if (!eget && ui.fane === 'idag' && !ui.ark && !document.hidden) sf.byttet = Date.now();
}
async function sovnTrykk() {
  if (sf.opptatt || nylig(sf.eget, 1500)) return; sf.eget = Date.now();
  if (nylig(sf.byttet, 3000)) { sf.byttet = -1e9; sf.skal = null; ui.toast('Den andre telefonen endret dette nå nettopp. Trykk igjen hvis det trengs.'); return; }
  const a = BL.sovn.aktiv(); if (a && glemt(a)) return BL.fire('rett', 'sovn', a);
  sf.opptatt = true; sf.skal = !a; try { await (a ? BL.sovn.stopp() : BL.sovn.start()); } catch (e) { console.error(e); } sf.opptatt = false; sf.eget = Date.now();
}
document.addEventListener('click', e => { if (e.target.closest?.('#toast button')) sf.angret = Date.now(); }, true);
rot.addEventListener('click', e => {
  const d = e.target.closest('[data-dr]');
  if (e.target.closest('[data-sovn]')) sovnTrykk(); else if (d) BL.giDraper(d.dataset.dr); else if (e.target.closest('[data-eldre]')) bla();
  const n = e.target.closest('[data-nd],[data-nd-nei]')?.dataset; if (!n) return;
  if (n.ndNei) return BL.notatFerdig(n.ndNei); const f = BL.notatForslag().find(x => x.key === n.nd); if (f) ui.logg('avtale', { t: f.t, k: f.k, navn: f.navn });
});
let kryssT = -1e9; document.addEventListener('click', e => { if (e.detail && performance.now() - kryssT < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-vaate-skjul]'); if (!b) return; const foer = krysset.v, n = BL.barn; kryssT = performance.now(); kryss(`${b.dataset.vaateSkjul}:${Date.now()}`); BL.say('Skjult i 12 timer, eller til det blir færre.', () => kryss(foer, n)); });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-temp-skjul]'); if (!b) return; skjult.v = b.dataset.tempSkjul; BL.fire('render'); });
document.addEventListener('touchstart', () => {}, { passive: true });
BL.on('render', () => { folgSovn(); tegn(); }); BL.on('tick', tegn); BL.on('tab', n => { if (n === 'idag') tegn(); }); BL.on('bryst', () => { if (BL.tvil) { trygt('topp', toppTo); trygt('knapp', knappTo); } else trygt('knapp', knappHTML); });
tegn();
})();
