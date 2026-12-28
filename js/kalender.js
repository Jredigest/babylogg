(() => {
'use strict';
const BL = window.BL, ui = BL?.ui, rot = document.getElementById('v-kalender'); if (!ui || !rot) return;
const { M, H, esc, no } = BL, { ikon, bilde } = ui, NB = '\u00a0';
const LANG = { weekday: 'long', day: 'numeric', month: 'long' }, stor = s => s.charAt(0).toUpperCase() + s.slice(1), klem = (x, a, b) => Math.min(b, Math.max(a, x));
const nb = s => String(s).replace(/ /g, NB), fl = (n, en, fler) => no(n) + NB + (n === 1 ? en : fler), VENT = '<span class="vent"></span>';
const trygt = (navn, f) => { try { return f(); } catch (e) { console.error('Kalender, ' + navn, e); } };
const LS = { les(k) { try { return localStorage.getItem('bl-' + k); } catch { return null; } }, sett(k, v) { try { localStorage.setItem('bl-' + k, v); } catch {} } };
const q = s => rot.querySelector(s), plus = (t, n) => +BL.dag(t, n), idag = () => BL.dag0();
const mnd0 = (t, n = 0) => { const d = new Date(t); return +new Date(d.getFullYear(), d.getMonth() + n, 1); }, ukedag = t => (new Date(t).getDay() + 6) % 7;
const hvem = n => n.nodeType !== 1 ? null : n.getAttribute('data-k') || (n.nodeName === 'LI' && n.firstElementChild ? n.firstElementChild : n).getAttribute('data-rad');
function morf(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  barn(a, b);
}
function barn(a, b) {
  const ny = new Set([...b.children].map(hvem)); for (const x of [...a.children]) { const k = hvem(x); if (k && !ny.has(k)) x.remove(); }
  let x = a.firstChild;
  for (const y of [...b.childNodes]) {
    let m = x; while (m && !(m.nodeName === y.nodeName && hvem(m) === hvem(y))) m = m.nextSibling;
    if (!m) { a.insertBefore(y, x); continue; }
    if (m === x) x = x.nextSibling; else a.insertBefore(m, x);
    morf(m, y);
  }
  while (x) { const n = x.nextSibling; x.remove(); x = n; }
}
function tegn(el, html) { if (el._h === html) return; el._h = html; const t = document.createElement('template'); t.innerHTML = html; barn(el, t.content); }
BL.tegn = tegn;
const S = { del: 'mnd', dag: 0, vist: 0, rort: 0, tall: 'melk' };
function grenser() {
  const g = BL.grunn(), nu = idag(), l = BL.L.at(-1), min = Math.min(nu, g ? +g.B : l ? BL.sod(BL.ms(l.t)) || nu : BL.live ? nu : mnd0(nu)), siste = BL.A.length ? BL.ms(BL.A.at(-1).t) || +BL.D(BL.A.at(-1).t) || 0 : 0;
  return { g, min, maks: plus(mnd0(Math.max(+BL.mnd(g ? g.B : nu, 16), +BL.mnd(nu, 3), siste), 1), -1) };
}
let eldst = 0, jobb = false, svikt = false; const mangler = t => BL.live && BL.fraDag > grenser().min && t <= BL.fraDag && t <= idag();
async function hent() {
  if (jobb) return; jobb = true; svikt = false; let fra;
  try { do { fra = BL.fraDag; await BL.eldre(); } while (mangler(eldst) && BL.fraDag < fra); } catch (e) { console.error(e); }
  jobb = false; svikt = mangler(eldst); alt();
}
const strek = (...d) => `<i class="kal-s">${d.filter(x => x[1] > 0).map(([f, n]) => `<u style="flex:${n};background:var(--${f})"></u>`).join('')}</i>`;
const TALL = {
  melk: ['Melk', 'ml', (a, b) => { const r = BL.sum(a - 1, b - 1); return r.ml ? [no(r.ml), `${no(r.ml)} ml melk, ${BL.pct(r)} % morsmelk`, strek(['milk', r.mm], ['formula', r.me])] : r.br ? ['bryst', fl(r.br, 'gang', 'ganger') + ' ved brystet', strek(['milk', 1])] : null; }],
  bleier: ['Bleier', '', (a, b) => { const n = BL.L.reduce((s, e) => { const t = e.k === 'bleie' ? BL.ms(e.t) : 0; return s + (t >= a && t < b ? BL.antall(e) : 0); }, 0), r = n && BL.sum(a - 1, b - 1); return n ? [no(n), `${fl(n, 'bleie', 'bleier')}, ${r.v} ${r.v === 1 ? 'våt' : 'våte'} og ${r.a} med bæsj`, strek(['wet', r.v], ['poo', r.a])] : null; }],
  sovn: ['Søvn', 't', (a, b) => { const s = BL.sovn.total(a, Math.min(b, Date.now())); return s ? [s < H ? Math.max(1, Math.round(s / M)) + NB + 'min' : Math.round(s / H) + NB + 't', BL.dur(s) + ' søvn', strek(['sleep', 1])] : null; }],
  vekt: ['Vekt', 'g', (a, b) => { const w = BL.wts().filter(w => w.d >= a && w.d < b).at(-1); return w ? [no(w.g), `veid ${no(w.g)} gram`, strek(['health', 1])] : null; }],
};
{ const v = LS.les('kal-tall'); if (TALL[v]) S.tall = v; }
let minne = new Map(); const tall = t => { const k = S.tall + t; if (!minne.has(k)) minne.set(k, TALL[S.tall][2](t, plus(t, 1))); return minne.get(k); };
function maaned() {
  const { g, min, maks } = grenser(), nu = idag(), naa = S.dag || nu, m0 = S.vist || mnd0(naa), slutt = mnd0(m0, 1), fra = m0 < min ? Math.max(m0, plus(min, -ukedag(min))) : m0;
  eldst = Math.max(min, Math.min(fra, naa)); if (mangler(eldst) && !svikt) hent();
  const merker = new Map(), egne = new Set(), sett = (t, b, navn, ok) => merker.set(t, [...(merker.get(t) || []), [b, navn, ok ? 'er-ok' : '']]); if (g) sett(+g.B, 'hat', 'dagen babyen ble født');
  for (const h of BL.hendelser()) if (h.fra >= fra && h.fra < slutt) { if (h.avt && !h.ok) egne.add(h.fra); sett(h.fra, BL.SLAG[h.k][1], h.t + (h.kl ? ' kl. ' + h.kl : '') + (h.ok ? ', ferdig' : ''), h.ok); }
  const celle = (t, i) => {
    const ut = t < min, frem = t > nu, venter = !ut && !frem && (mangler(t) || !BL.live && !BL.L.length), v = ut || frem || venter ? null : tall(t), m = ut ? [] : merker.get(t) || [];
    const sagt = [BL.dato(t, LANG), t === nu ? 'i dag' : '', venter ? 'ikke hentet' : v ? (t === nu && S.tall !== 'vekt' ? 'så langt ' : '') + v[1] : '', ...m.map(x => x[1])].filter(Boolean).join(', ');
    return `<button type="button" class="kal-d${t === naa ? ' er-paa' : ''}${t === nu ? ' er-idag' : ''}${frem ? ' er-frem' : ''}${egne.has(t) && !ut ? ' har-avt' : ''}" data-kal="dag" data-v="${t}" data-k="${BL.loc(t).slice(0, 10)}" aria-pressed="${t === naa}"${ut ? ' disabled' : ''}${i ? '' : ` style="grid-column-start:${ukedag(t) + 1}"`} aria-label="${esc(sagt)}"><b>${new Date(t).getDate()}</b>${v ? `<small>${v[0]}</small>${m.length ? '' : v[2]}` : ''}${m.length ? `<span class="kal-m">${m.slice(0, 2).map(x => bilde(x[0], x[2])).join('')}${m.length > 2 ? `<i>+${m.length - 2}</i>` : ''}</span>` : ''}</button>`;
  };
  const dager = []; for (let t = fra; t < slutt; t = plus(t, 1)) dager.push(t);
  q('.kal-tall').hidden = m0 > nu;
  tegn(q('.kal-rute'), `<div class="kal-topp"><button type="button" class="rbtn" data-kal="bla" data-v="-1" data-k="forrige" aria-label="Forrige måned"${m0 <= mnd0(min) ? ' disabled' : ''}>${ikon('back')}</button>
    <h2 aria-live="polite">${stor(BL.dato(m0, { month: 'long', year: 'numeric' }))}</h2>${nu >= m0 && nu < slutt ? '' : '<button type="button" class="kal-idag" data-kal="idag" data-k="idag">I dag</button>'}
    <button type="button" class="rbtn" data-kal="bla" data-v="1" data-k="neste" aria-label="Neste måned"${slutt > maks ? ' disabled' : ''}>${ikon('next')}</button></div>
    <div class="kal-ukedager" aria-hidden="true">${['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'].map(d => `<span>${d}</span>`).join('')}</div>
    <div class="kal-dager${ukedag(fra) + dager.length > 35 ? ' er-seks' : ''}" role="group" aria-label="Velg dag">${dager.map(celle).join('')}</div>`);
}
const dagNavn = t => { const nu = idag(), d = BL.dato(t, LANG); return t === nu ? 'I dag, ' + d : t === plus(nu, -1) ? 'I går, ' + d : t === plus(nu, 1) ? 'I morgen, ' + d : stor(d); };
const varighet = t => { const n = Math.round(t / M), h = Math.floor(n / 60), m = n % 60; return (h ? `${h}<small>t</small>` : '') + (m || !h ? `${m}<small>min</small>` : ''); };
function summer(d) {
  const r = d.r, bl = d.rader.some(e => e.k === 'bleie'), c = (b, t, u) => `<div>${bilde(b)}<b class="num">${t || '–'}</b><span>${u}</span></div>`, w = d.vekt[0], c1 = d.temp[0];
  const l = (b, t, u) => `<p>${bilde(b)}<b class="num">${t}</b><span>${u}</span></p>`, maalt = [w && l('scale', `${no(w.g)}<small>g</small>`, 'vekt'), c1 && l('thermo', `${BL.n1(c1.c)}<small>°C</small>`, 'temp.')].filter(Boolean);
  return `<div class="pad"><div class="card trio uv-sum">${c('bottle', r.ml && `${no(r.ml)}<small>ml</small>`, r.m ? fl(r.m, 'måltid', 'måltider') : 'melk')}${c('wet', bl && String(r.v), r.v === 1 ? 'våt' : 'våte')}${c('poo', bl && String(r.a), 'bæsj')}${c('milk', r.ml && `${BL.pct(r)}<small>%</small>`, 'morsmelk')}${c('pump', r.p && `${no(r.p)}<small>ml</small>`, 'pumpet')}${c('sleep', d.s && varighet(d.s), 'søvn')}${maalt.length ? `<div class="kal-maalt">${maalt.join('')}</div>` : ''}</div></div>`;
}
const tomt = (t, b, x, k = '') => `<div class="kal-tomt" data-k="tomt">${bilde(b)}<p><b>${t}</b><span>${x}</span></p></div>${k}`;
function fort(t) {
  if (t > idag()) return '';
  if (mangler(t)) return svikt ? tomt('Fikk ikke hentet denne dagen', 'calendar', 'Sjekk nettet, og prøv igjen.', '<div class="pad"><button type="button" class="btn btn--line" data-kal="hent">Prøv igjen</button></div>') : `<div class="pad"><div class="kal-vent" data-k="vent">${VENT}${VENT}${VENT}</div></div>`;
  const d = BL.dagen(t); if (!d.noe && !BL.live) return /^Henter/.test(BL.mangler) ? `<div class="pad"><div class="kal-vent" data-k="vent">${VENT}${VENT}${VENT}</div></div>` : tomt('Loggen er ikke hentet', 'calendar', 'Dagene vises her når den er på plass.');
  if (!d.noe) return t === idag() ? tomt('Ingenting ført ennå i dag', 'star', 'Det dere fører, dukker opp her.') : tomt('Ingenting ført denne dagen', 'star', 'Det er helt greit. Fører dere noe senere, havner det her.');
  return summer(d) + `<ol class="log">${BL.loggrad ? d.rader.map(e => BL.loggrad(e, d)).join('') : ''}</ol>`;
}
const ny = klasse => `<div class="pad kal-legg" data-k="${klasse}"><button type="button" class="${klasse}" data-kal="ny">${ikon('plus')}<span>Ny avtale denne dagen</span></button></div>`;
function kommer(nu) {
  const l = BL.hendelser().filter(h => !h.ok && h.k !== 'ut' && h.fra > nu), v = l.slice(0, 3), egen = l.find(h => h.avt); if (!l.length) return ''; if (egen && !v.includes(egen)) v[2] = egen;
  return `<div class="sec kal-neste" data-k="neste"><h2>Det som kommer</h2><button type="button" class="lenke" data-logg="kommer">Vis alle</button></div><div class="pad" data-k="nesteliste"><ul class="hend">${v.map(h => BL.hendelseRad(h, { dato: true, tekst: false })).join('')}</ul></div>`;
}
const svarene = t => BL.Q.filter(q => { const x = q.svar && BL.ms(q.svt); return x >= t && x < plus(t, 1) && String(q.svar).trim(); }).sort((a, b) => BL.ms(a.svt) - BL.ms(b.svt))
  .map(q => `<li data-k="svar-${esc(q.id)}"><div class="row kal-svar" style="--hue:var(${BL.SLAG.sp[2]})"><span class="ring ring--s">${bilde(BL.SLAG.sp[1])}</span><span class="row-main"><b>${esc(String(q.txt || '').trim())}</b><span>Svar: ${esc(String(q.svar).trim())}</span></span></div></li>`);
function dagen() {
  const { g } = grenser(), nu = idag(), t = S.dag || nu, el = q('.kal-dag');
  if (S.vist && S.vist !== mnd0(t)) { const h = BL.hendelser().filter(h => h.fra >= S.vist && h.fra < mnd0(S.vist, 1));
    return tegn(el, `<div class="pad kal-hode" data-k="hode"><h2 aria-live="polite">I ${BL.dato(S.vist, { month: 'long' })}</h2><p class="soft">${S.vist > nu ? 'Trykk på en dag for å legge til noe.' : h.length ? 'Trykk på en dag for å se bare den.' : 'Trykk på en dag for å se hva dere førte.'}</p></div>${h.length ? `<div class="pad"><ul class="hend">${h.map(h => BL.hendelseRad(h, { dato: true })).join('')}</ul></div>` : ''}`); }
  const alder = stor([BL.alderOrd(t), BL.korrOrd(t)].filter(Boolean).join(', ')), rang = h => h.avt && !h.ok ? 0 : h.fra === t ? 1 : 2, h = BL.paaDag(t).sort((a, b) => rang(a) - rang(b)).map(h => BL.hendelseRad(h, { paa: t })), fodt = g && t === +g.B && g.B <= nu, om = fodt && [BL.I.fvekt ? nb(no(BL.I.fvekt) + ' g') : '', g.sikker ? `uke ${BL.ukeDag(g.dager)}` : g.uker ? fl(g.uker, 'uke', 'uker') + ' før termin' : ''].filter(Boolean).join(', ');
  h.push(...svarene(t));
  if (fodt) h.unshift(`<li data-k="fodt"><div class="row" style="--hue:var(--feed)"><span class="ring ring--s">${bilde('hat')}</span><span class="row-main"><b>${esc(BL.I.navn || 'Babyen')} ble født</b>${om ? `<span>${om}</span>` : ''}</span></div></li>`);
  tegn(el, `<div class="pad kal-hode" data-k="hode"><h2 aria-live="polite">${dagNavn(t)}</h2>${alder ? `<p class="soft">${alder}</p>` : ''}</div>
    ${t > nu ? ny('btn btn--line') : ''}${h.length ? `<div class="pad" data-k="hend"><ul class="hend">${h.join('')}</ul></div>` : ''}${t > nu ? '' : ny('lenke')}${t === nu ? kommer(nu) : ''}${fort(t)}`);
}
rot.innerHTML = `<header class="view-top"><h1>Kalender</h1><button type="button" class="chip kal-ny" data-kal="topp" aria-label="Ny avtale"><span>${ikon('plus')}Avtale</span></button></header>
  <div class="pad"><div class="seg kal-del" role="radiogroup" aria-label="Visning" style="--n:2">${[['mnd', 'Måned'], ['uker', 'Uke for uke']].map(([v, n]) => `<label><input type="radio" name="kal-del" value="${v}"><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div></div>
  <div class="kal-mnd"><section class="card kal" aria-label="Måned"><div class="kal-rute"></div><div class="seg kal-tall" role="radiogroup" aria-label="Tallet under hver dag" style="--n:4">${Object.entries(TALL).map(([v, [n, e]]) => `<label><input type="radio" name="kal-tall" value="${v}"><span>${n}${e ? ` <small>${e}</small>` : ''}</span></label>`).join('')}<i class="seg-thumb"></i></div></section>
  <section class="kal-dag" aria-label="Dagen"></section></div><div class="kal-uker" hidden></div>`;
const valg = (navn, v) => { const l = [...rot.querySelectorAll(`[name=${navn}]`)], i = l.findIndex(x => x.value === v); if (i < 0) return; l[i].checked = true; l[i].closest('.seg').style.setProperty('--i', i); };
const aapen = () => ui.fane === 'kalender'; let ukerTegnet = false;
function alt() {
  if (!aapen()) return; valg('kal-del', S.del); valg('kal-tall', S.tall); const u = S.del === 'uker'; q('.kal-mnd').hidden = u; q('.kal-uker').hidden = !u;
  if (!u) { ukerTegnet = false; trygt('måned', maaned); trygt('dag', dagen); } else if (!ukerTegnet) { ukerTegnet = true; trygt('uker', () => BL.uker.vis(q('.kal-uker'))); }
}
function rolig(y) {
  const el = q('.kal-dag'), dok = document.documentElement; el.style.minHeight = ''; if (BL.vegg?.liggende) return scrollTo(0, 0);
  const over = ui.bunn() - 14, h = (q('.kal-legg .btn') || q('.kal-hode')).getBoundingClientRect(), topp = scrollY, til = Math.max(0, y + Math.max(0, h.bottom + topp - y - over)), kort = til + innerHeight - dok.scrollHeight;
  if (kort > 0) el.style.minHeight = el.offsetHeight + kort + 'px'; if (scrollY !== y) scrollTo(0, y); if (til > y) scrollTo({ top: til, behavior: ui.rolig() ? 'auto' : 'smooth' });
}
function velg(t, y = scrollY) { S.dag = t === idag() ? 0 : t; S.vist = 0; S.rort = Date.now(); svikt = false; alt(); trygt('rulling', () => rolig(y)); }
function bla(n) { const { min, maks } = grenser(), y = scrollY, m = klem(mnd0(S.vist || mnd0(S.dag || idag()), n), mnd0(min), mnd0(maks)); S.vist = m === mnd0(S.dag || idag()) ? 0 : m; S.rort = Date.now(); svikt = false; alt(); trygt('rulling', () => rolig(y)); }
const GJOR = { dag: b => velg(+b.dataset.v), bla: b => bla(+b.dataset.v), idag: () => velg(0), hent: () => { svikt = false; alt(); }, ny: () => ui.logg('avtale', { t: BL.loc(S.dag || idag()).slice(0, 10) }),
  topp: () => S.del === 'mnd' && !S.vist && S.dag > idag() ? GJOR.ny() : ui.logg('avtale') };
rot.addEventListener('click', e => { const b = e.target.closest('[data-kal]'); if (b && !b.disabled) trygt('trykk', () => GJOR[b.dataset.kal]?.(b)); });
rot.addEventListener('change', e => { const { name: n, value: v } = e.target; if (n === 'kal-del') S.del = v; else if (n === 'kal-tall') { S.tall = v; LS.sett('kal-tall', v); } else return; S.rort = Date.now(); alt(); });
{ let x0 = null, y0 = 0; const r = q('.kal-rute');
  r.addEventListener('touchstart', e => { const f = e.touches[0]; x0 = e.touches.length === 1 ? f.clientX : null; y0 = f.clientY; }, { passive: true });
  r.addEventListener('touchend', e => { if (x0 === null) return; const f = e.changedTouches[0], dx = f.clientX - x0, dy = f.clientY - y0; x0 = null; if (Math.abs(dx) > 56 && Math.abs(dx) > 2 * Math.abs(dy)) trygt('sveip', () => { if (e.cancelable) e.preventDefault(); bla(dx < 0 ? 1 : -1); }); });
  r.addEventListener('touchcancel', () => { x0 = null; }, { passive: true }); }
const frisk = () => { if (Date.now() - S.rort <= 10 * M) return; if (S.dag || S.vist) { q('.kal-dag').style.minHeight = ''; if (aapen()) scrollTo(0, 0); } S.dag = S.vist = 0; };
let kjent = null, fulgt = null;
function angret() { const u = fulgt, d = u && kjent.get(u.id); if (!u || !d || d === u.d) return null; fulgt = null; return aapen() && S.del === 'mnd' && Date.now() - u.naar < 30000 && BL.loc(S.dag || idag()).slice(0, 10) === u.d ? BL.sod(+BL.D(d)) : null; }
function lagtTil() { const f = kjent; kjent = new Map(BL.A.map(a => [a.id, String(a.t).slice(0, 10)])); if (!f || ui.ark !== 'avtale' || !aapen() || S.del !== 'mnd') return f ? angret() : null; for (const [id, d] of kjent) if (f.get(id) !== d) { fulgt = { id, d, naar: Date.now() }; const { min, maks } = grenser(), t = BL.sod(+BL.D(d)); return t >= min && t <= maks ? t : null; } return null; }
BL.kalHjem = () => { S.del = 'mnd'; S.dag = S.vist = 0; q('.kal-dag').style.minHeight = ''; alt(); if (aapen()) scrollTo(0, 0); };
BL.on('barn', () => { kjent = fulgt = null; });
BL.on('render', () => { minne = new Map(); const t = trygt('ny avtale', lagtTil); if (t) velg(t); else alt(); });
BL.on('tick', () => { for (const k in TALL) minne.delete(k + idag()); alt(); });
BL.on('tab', n => { if (n !== 'kalender') { ukerTegnet = false; return; } frisk(); alt(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { frisk(); alt(); } });
BL.hot('kalender', () => ({ del: S.del, dag: S.dag, vist: S.vist, rort: S.rort }), d => { S.del = d?.del === 'uker' ? 'uker' : 'mnd'; S.dag = +d?.dag || 0; S.vist = +d?.vist || 0; S.rort = +d?.rort || 0; alt(); });
BL.kalender = { vis(t) {
  const x = t == null ? NaN : typeof t === 'string' ? +BL.D(t) : +t, { min, maks } = grenser(), d = isFinite(x) ? klem(BL.sod(x), min, maks) : idag();
  Object.assign(S, { del: 'mnd', dag: d === idag() ? 0 : d, vist: 0, rort: Date.now() }); svikt = false; if (aapen()) alt(); else ui.tab('kalender'); scrollTo(0, 0); trygt('rulling', () => rolig(0));
} };
alt();
})();
