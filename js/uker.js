(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { esc, M } = BL, NB = '\u00a0', SISTE = 52;
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const sett = (e, html) => { if (e && e._html !== html) { e._html = html; e.innerHTML = html; } };
const fl = (n, en, fler) => `${n} ${n === 1 ? en : fler}`;
const start = n => +BL.dag(BL.grunn().B, 7 * n), slutt = n => start(n + 1);
const ukeAv = t => Math.floor((BL.dagnr(t) - BL.dagnr(BL.grunn().B)) / 7);
const kort = t => BL.dato(t, { day: 'numeric', month: 'short' }).replace(/\.$/, '');
const spenn = (a, b) => new Date(a).getMonth() === new Date(b).getMonth() ? `${new Date(a).getDate()}.–${BL.dato(b)}` : `${BL.dato(a)}–${BL.dato(b)}`;
const uker = () => { const m = new Map(); for (const h of BL.hendelser()) { const n = ukeAv(h.fra); if (m.has(n)) m.get(n).push(h); else m.set(n, [h]); } return m; };
const skjer = n => uker().get(n) || [];
const egen = h => !!h.avt && h.k !== 'sp', viktig = h => h.k === 'hs' || h.k === 'vx';
const REKKE = ['vx', 'hs', 'sy', 'an', 'be', 'mp', 'term', 'dr', 'sp', 'ut'];
let naa = -1, finn = false, kjent = null, kjentBarn = 0;
function kortet(n, alt) {
  const slag = REKKE.filter(k => alt.some(h => h.k === k)), vist = slag.slice(0, 3), til = alt.filter(h => !vist.includes(h.k)).length;
  const termin = alt.some(h => h.k === 'term'), her = n === naa, bak = n < naa, flate = alt.some(egen) ? ' er-varm er-satt' : alt.some(viktig) ? ' er-varm' : '', ord = n === 0 ? 'Født' : termin ? 'Termin' : n === SISTE ? '1 år' : '';
  const sagt = [`Uke ${n}, fra ${BL.dato(start(n))}`, ord, her ? 'Dere er her' : bak ? 'Har vært' : '', ...alt.filter(h => h.k !== 'term').map(h => h.t)].filter(Boolean).join('. ');
  return `<button type="button" class="uk-kort${n === SISTE ? ' uk-kort--siste' : ''}${her ? ' er-her' : bak ? ' er-bak' : ''}${flate}" data-uke="${n}" aria-label="${esc(sagt)}"${her ? ' aria-current="date"' : ''}>
<span class="uk-nr"><b class="num">${n}</b>${ord ? `<span>${ord}</span>` : ''}</span><span class="uk-bilder${til && vist.length > 2 ? ' er-mange' : ''}">${vist.map(k => ui.bilde(BL.SLAG[k][1])).join('')}${til ? `<i>+${til}</i>` : ''}</span><span class="uk-dato">${kort(n === SISTE ? BL.mnd(BL.grunn()?.B || start(n), 12) : start(n))}${bak ? ui.ikon('check') : ''}</span>${n === SISTE ? `<span class="uk-slutt">Én gang rundt solen</span>${ui.bilde('sun', 'uk-sol')}` : ''}${her ? `${ui.bilde('moon', 'uk-maane')}<span class="uk-her">Dere er her</span>` : ''}</button>`;
}
function linjen() {
  const t = Date.now(), g = BL.grunn(), k = BL.korrOrd(t), a = BL.alderOrd(t), T = g.uker ? `${+g.T < BL.dag0() ? 'Termin var' : +g.T === BL.dag0() ? 'Termin er i dag,' : 'Termin er'} ${BL.dato(+g.T)}.` : '';
  return `<b>${a ? a[0].toUpperCase() + a.slice(1) : 'Uke for uke'}</b><span>${k ? k[0].toUpperCase() + k.slice(1) + '. ' : ''}${T}</span>`;
}
function tegnene(m) {
  const alle = new Set([...m].filter(([n]) => n >= 0 && n <= SISTE).flatMap(([, l]) => l.map(h => h.k)));
  return Object.keys(BL.SLAG).filter(k => k !== 'term' && alle.has(k)).map(k => `<li>${ui.bilde(BL.SLAG[k][1])}${BL.SLAG[k][0]}</li>`).join('') + '<li class="uk-flate"><i class="er-varm er-satt"></i>Avtale dere har ført inn</li><li class="uk-flate"><i class="er-varm"></i>Helsestasjon eller vaksine i planen</li>';
}
const rot = el('<div class="uk"><div class="uk-tom"></div><p class="uk-linje"></p><div class="uk-rute" role="group" aria-label="Ukene i det første året"></div><ul class="uk-tegn" aria-label="Hva bildene betyr"></ul></div>');
const [tomDel, linjeDel, ruteDel, tegnDel] = rot.children;
function tegn() {
  const g = BL.grunn(), har = !!g, henter = !har && !BL.live && /^Henter/.test(BL.mangler);
  linjeDel.hidden = tegnDel.hidden = !har; ruteDel.hidden = !har && !henter; tomDel.hidden = har || henter;
  if (henter) { ruteDel.classList.add('er-vent'); if (!ruteDel.childElementCount) ruteDel.innerHTML = '<i class="uk-kort"></i>'.repeat(16); return; }
  if (!har) return sett(tomDel, BL.live ? `<div class="empty">${ui.bilde('moon')}<p><b>Når ble ${BL.tvil ? 'barna' : 'babyen'} født?</b>Da fylles det første året ut her, uke for uke.</p></div><div class="pad"><button type="button" class="btn btn--main" data-logg="innst">${BL.omArket()}</button></div>`
    : `<div class="empty">${ui.bilde('moon')}<p><b>Loggen er ikke hentet</b>Ukene vises her når den er på plass.</p></div>`);
  if (ruteDel.classList.contains('er-vent') || !ruteDel.childElementCount) { ruteDel.classList.remove('er-vent'); ruteDel.innerHTML = '<i></i>'.repeat(SISTE + 1); }
  const m = uker(); naa = ukeAv(Date.now()); sett(linjeDel, linjen()); sett(tegnDel, tegnene(m));
  for (let n = 0; n <= SISTE; n++) { const e = ruteDel.children[n], h = kortet(n, m.get(n) || []); if (e._html === h) continue; const ny = el(h), fokus = e === document.activeElement; ny._html = h; e.replaceWith(ny); if (fokus) ny.focus({ preventScroll: true }); }
  if (finn) { finn = false; if (scrollY < 10) finnFrem(); }
  if (!BL.live) return; if (kjentBarn !== BL.barn) { kjentBarn = BL.barn; kjent = null; } for (const a of kjent ? BL.A.filter(a => !kjent.has(a.id)) : []) ruteDel.children[ukeAv(BL.D(String(a.t).slice(0, 10)))]?.classList.add('er-ny');
  kjent = new Set(BL.A.map(a => a.id));
}
function finnFrem() {
  if (ruteDel.classList.contains('er-vent')) { finn = true; return; } const e = ruteDel.querySelector('.er-her'); if (!e) return; const r = e.getBoundingClientRect(), ned = BL.ui.bunn() - 24;
  if (r.top < 60 || r.bottom > ned) scrollTo({ top: Math.max(0, scrollY + r.top - (ned - r.height) * .4), behavior: 'instant' });
}
let synlig = false, borte = { fane: false, naar: 0 }, faneNaa = -1e9;
const maal = new ResizeObserver(() => {
  const n = rot.offsetHeight > 0; if (n === synlig) return; synlig = n;
  if (!n) { borte = { fane: ui.fane !== 'kalender', naar: Date.now() }; return; }
  tegn(); if (borte.fane && performance.now() - faneNaa < 1500 && Date.now() - borte.naar < 10 * M) return;
  finnFrem();
});
maal.observe(rot);
function vis(e) { if (rot.parentNode !== e) e.replaceChildren(rot); tegn(); }
let uke = -1, ark = null, jobb = false, svikt = false;
const mangler = n => BL.live && BL.fraDag > start(0) && start(n) <= BL.fraDag;
async function hent() {
  if (jobb) return; jobb = true; svikt = false; let fra;
  try { do { fra = BL.fraDag; await BL.eldre(); } while (uke >= 0 && mangler(uke) && BL.fraDag < fra); } catch (e) { console.error(e); }
  jobb = false; svikt = uke >= 0 && mangler(uke); tegnArk();
}
function tallene(n) {
  const idag = BL.dag0(), dager = []; for (let i = 0; i < 7; i++) { const t = +BL.dag(start(n), i); if (t <= idag) dager.push(BL.dagen(t)); }
  let d = dager.filter(x => x.noe && x.a !== idag); const bareIdag = !d.length && !!(d = dager.filter(x => x.noe)).length;
  const snitt = (har, f) => { const x = d.filter(har); return x.length ? { n: x.length, v: x.reduce((s, y) => s + f(y), 0) / x.length } : null; };
  const ml = snitt(x => x.r.ml > 0, x => x.r.ml), mm = snitt(x => x.r.ml > 0, x => x.r.mm), br = snitt(x => x.r.br > 0, x => x.r.br), v = snitt(x => x.rader.some(e => e.k === 'bleie'), x => x.r.v), s = snitt(x => x.s > 0, x => x.s);
  const w = BL.wts(), her = w.filter(x => !x.birth && x.d >= start(n) && x.d < slutt(n)).at(-1), for_ = her && (w.filter(x => x.d <= start(n) && x !== her).at(-1) || w.find(x => x.d < her.d));
  return { n: Math.max(0, ...[ml, br, v, s].map(y => y?.n || 0)), bareIdag, dager: d.map(x => x.a), ml, mm, br, v, s, vekt: her && for_ ? { g: her.g - for_.g, fra: for_ } : null, veid: her || null };
}
const tall = (b, v, enhet, under, merk = '') => `<div>${ui.bilde(b)}<p><b class="num">${v}${enhet ? `<small>${enhet}</small>` : ''}</b><span>${under}</span>${merk ? `<span>${merk}</span>` : ''}</p></div>`;
const tid = ms => { const m = Math.round(ms / M), t = Math.floor(m / 60); return `${t ? `${t}<small>t</small>` : ''}${m % 60 || !t ? `${m % 60}<small>min</small>` : ''}`; };
function vaert(n) {
  if (n > naa) return ''; const hode = '<h3>Slik har uken vært</h3>', vent = '<span class="vent"></span>';
  if (!BL.live && !/^Henter/.test(BL.mangler)) return '';
  if (svikt && mangler(n)) return `${hode}<p class="soft">Fikk ikke hentet denne uken. Sjekk nettet, og prøv igjen.</p><button type="button" class="btn btn--quiet" data-uk="hent">Prøv igjen</button>`;
  if (!BL.live || mangler(n)) return `${hode}<div class="uk-tall">${tall('bottle', vent, '', 'melk')}${tall('wet', vent, '', 'våte bleier')}${tall('sleep', vent, '', 'søvn')}${tall('scale', vent, '', 'vekt')}</div>`;
  const x = tallene(n); if (!x.n && !x.veid) return `${hode}<p class="uk-ut">Ingenting er ført ${n === naa ? 'ennå' : 'denne uken'}.</p>`;
  const av = y => y.n < x.n ? `ut fra ${fl(y.n, 'dag', 'dager')}` : '', pst = x.ml && BL.pct({ ml: x.ml.v, mm: x.mm.v });
  const melk = x.ml ? tall('bottle', BL.no(x.ml.v), 'ml', `melk, ${pst}${NB}%${NB}morsmelk${x.br ? ', og ved brystet' : ''}`, av(x.ml)) : x.br ? tall('milk', BL.n1(x.br.v), '', 'måltider ved brystet', av(x.br)) : tall('bottle', '–', '', 'melk');
  const vekt = x.vekt ? tall('scale', `${x.vekt.g > 0 ? '+' : x.vekt.g < 0 ? '−' : ''}${BL.no(Math.abs(x.vekt.g))}`, 'g', `siden ${x.vekt.fra.birth ? 'fødselen' : kort(x.vekt.fra.d)}`) : tall('scale', x.veid ? BL.no(x.veid.g) : '–', x.veid ? 'g' : '', x.veid ? 'vekt' : 'ikke veid');
  const ut = !x.n ? '' : x.bareIdag ? 'Tallene er fra i dag, så langt.' : x.n === 1 ? `Tallene er fra én dag${x.dager.length === 1 ? ', ' + BL.dato(x.dager[0]) : ''}.` : `Snitt per dag, ut fra ${x.n} dager.${n === naa ? ' I dag er ikke med.' : ''}`;
  return `${hode}${ut ? `<p class="uk-ut">${ut}</p>` : ''}<div class="uk-tall">${melk}${x.v ? tall('wet', BL.n1(x.v.v), '', 'våte bleier', av(x.v)) : tall('wet', '–', '', 'våte bleier')}${x.s ? tall('sleep', tid(x.s.v), '', 'søvn', av(x.s)) : tall('sleep', '–', '', 'søvn')}${vekt}</div>`;
}
function raad(n) {
  const grupper = new Map(); for (const t of BL.ukeTips(n)) { if (!grupper.has(t.tittel)) grupper.set(t.tittel, []); grupper.get(t.tittel).push(t.tekst); }
  return grupper.size ? `<h3>Råd for denne uken</h3>${[...grupper].map(([navn, l]) => `<div class="uk-raad"><h4>${esc(navn)}</h4>${l.map(t => `<p>${esc(t)}</p>`).join('')}</div>`).join('')}` : '';
}
function hodet(n) {
  const a = start(n), k = BL.korrOrd(a);
  return `<b>${spenn(a, +BL.dag(a, 6))}</b><span>${n ? BL.alderOrd(a).replace(/^./, c => c.toUpperCase()) : 'Uken babyen ble født'}${k ? ', ' + k : ''}</span>`;
}
const DELER = { hode: hodet, skjer: n => { const l = skjer(n); return l.length ? `<h3>Dette skjer</h3><ul class="hend">${l.map(h => BL.hendelseRad(h, { dato: true })).join('')}</ul>` : ''; }, vaert, raad,
  fot: n => `${slutt(n) > BL.dag0() ? `<button type="button" class="btn btn--main" data-uk="ny">${ui.ikon('plus')}Ny avtale denne uken</button>` : ''}<button type="button" class="btn btn--quiet" data-uk="dager">Se dagene</button>` };
function tegnArk() {
  if (uke < 0 || !ark) return; if (!BL.grunn()) return; naa = ukeAv(Date.now());
  if (uke <= naa && mangler(uke) && !svikt) hent();
  ark.querySelector('#sheet-t').textContent = 'Uke ' + uke;
  for (const [k, f] of Object.entries(DELER)) { const e = ark.querySelector(`[data-del=${k}]`), h = f(uke); sett(e, h); e.hidden = !h; }
  ark.querySelector('[data-uk="-1"]').disabled = uke <= 0; ark.querySelector('[data-uk="1"]').disabled = uke >= SISTE;
}
function aapne(n) {
  if (!BL.grunn()) return ui.logg('innst'); n = Math.min(SISTE, Math.max(0, Math.round(n) || 0)); svikt = false;
  if (ark && ui.ark === 'uke') { uke = n; tegnArk(); ark.parentNode.scrollTop = 0; return; }
  const meg = ark = ui.sheet({ id: 'uke', title: 'Uke ' + n, klasse: 'uk-ark', body: '<div class="uk-hode" data-del="hode" aria-live="polite"></div><section data-del="skjer"></section><section data-del="vaert"></section><section data-del="raad"></section>', foot: '<div class="fot uk-fot" data-del="fot"></div>', onClose: () => { if (ark === meg) { ark = null; uke = -1; } } });
  uke = n; meg.querySelector('.sheet-top .rbtn').before(...[[-1, 'back', 'Uken før'], [1, 'next', 'Uken etter']].map(([d, i, navn]) => el(`<button type="button" class="rbtn" data-uk="${d}" aria-label="${navn}">${ui.ikon(i)}</button>`)));
  meg.addEventListener('click', e => {
    const b = e.target.closest('[data-uk]'); if (!b) return; const v = b.dataset.uk, dag = uke === naa ? BL.dag0() : start(uke);
    if (v === 'hent') { svikt = false; tegnArk(); } else if (v === 'ny') ui.logg('avtale', { t: BL.loc(Math.max(start(uke), BL.dag0())).slice(0, 10) }); else if (v === 'dager') { ui.lukk(); BL.kalender?.vis?.(dag); } else aapne(uke + +v);
  });
  tegnArk();
}
rot.addEventListener('click', e => { const b = e.target.closest('[data-uke]'); if (b) aapne(+b.dataset.uke); });
const frisk = () => { if (synlig) tegn(); tegnArk(); };
BL.on('render', frisk); BL.on('tick', frisk); BL.on('status', () => { if (synlig) tegn(); }); BL.on('tab', n => { if (n === 'kalender') faneNaa = performance.now(); });
BL.uker = { vis, ark: aapne };
})();
