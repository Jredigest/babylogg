 
(() => {
'use strict';
const BL = window.BL, BLI = window.BLI, ui = BL.ui, { esc, loc, num, DAY } = BL, { ikon, bilde } = ui, NB = '\u00a0';
const rot = document.getElementById('v-hjelp'), $ = s => rot.querySelector(s);

 
const kladd = { sok: '', spor: '', tips: {}, felt: {}, svar: {}, sendt: {}, hvem: '' }, HUSKES = ['spor', 'svar', 'sendt', 'hvem'];
const noe = x => !!(typeof x === 'object' ? Object.keys(x).length : x);
const husk = () => { try { if (HUSKES.some(n => noe(kladd[n]))) localStorage.setItem('bl-hj', JSON.stringify(Object.fromEntries(HUSKES.map(n => [n, kladd[n]])))); else localStorage.removeItem('bl-hj'); } catch {} };
const svarene = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, x]) => /^[\w-]+$/.test(id) && typeof x?.txt === 'string' && x.gml && typeof x.gml === 'object').map(([id, { txt, gml }]) => [id, { txt, gml }]));
const taImot = k => { const s = (x, n) => typeof x === 'string' ? x.slice(0, n) : ''; Object.assign(kladd, { spor: s(k?.spor, 300), hvem: s(k?.hvem, 20), svar: svarene(k?.svar), sendt: svarene(k?.sendt) }); };
try { taImot(JSON.parse(localStorage.getItem('bl-hj') || 'null')); } catch {}

 
const stor = s => s.charAt(0).toUpperCase() + s.slice(1);
const flertall = (n, en, fler) => `${n}${NB}${n === 1 ? en : fler}`;
const tel = s => String(s ?? '').replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
const ring = (b, farge) => `<span class="ring ring--s" style="--hue:var(${farge})">${bilde(b)}</span>`;
const venter = () => /^Henter/.test(BL.mangler), ikkeHentet = () => !BL.live && !venter();
const dato = t => BL.dato(t).replace(' ', NB);
const rull = () => ui.rolig() ? 'auto' : 'smooth';

 
function sett(el, html) {
  if (!el || el._h === html) return;
  const f = el.contains(document.activeElement) && document.activeElement.dataset.f; el._h = html; el.innerHTML = html;
  if (f) el.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}
 
function liste(ul, rader, klasse, lag) {
  const har = new Map([...ul.children].map(li => [li.dataset.id, li])); let p = ul.firstElementChild;
  for (const r of rader) {
    const li = har.get(r.id) || Object.assign(document.createElement('li'), { className: klasse }); li.dataset.id = r.id; har.delete(r.id);
    if (li === p) p = p.nextElementSibling; else ul.insertBefore(li, p); sett(li, lag(r));
  }
  for (const li of har.values()) li.remove(); ul.hidden = !rader.length;
}

 
const RING_NAA = /(^|\s)(ring|kontakt (helsestasjon|avdelingen|lege))(\s|$)/i;
const ENHET = /(^|[^\d,])((?:[\d,.]+–)?[\d,.]+ (?:°C|%|g|kg|ml|mg|cm|minutter|timer|dager|uker|måneder|grader|mikrogram))(?![a-zæøå])/g;
const ord = s => esc(s).replace(/(113|116 117|22 59 13 00)(?!\d)/g, n => `<a class="hj-tlf" href="tel:${tel(n)}">${n}</a>`).replace(ENHET, '$1<span class="hj-ett">$2</span>');
function raad(t) {      
  const m = t.match(/^.+?(?::(?=\s)|[.!?](?=\s+[^a-zæøå\s]))/), hode = m ? m[0] : t, rest = t.slice(hode.length).match(/\s*.+?[.!?](?=\s|$)|\s*.+$/g) || [];
  return `<b>${ord(hode)}</b>${rest.map(s => RING_NAA.test(s) ? `<b>${ord(s)}</b>` : ord(s)).join('')}`;
}

 
let aapent = null;
function ark(o) {
  let el = null; const ny = ui.sheet({ ...o, klasse: 'hj-ark', onClose: () => { if (aapent?.el === el) aapent = null; o.onClose?.(); } });
  el = ny; aapent = { id: o.id, el, tegn: () => o.tegn?.(el) }; aapent.tegn(); return el;
}

 
const sov = t => new Promise(f => setTimeout(f, t));
async function spurt() { const d = document.getElementById('ask'), t = document.getElementById('toast'); for (let i = 0; i < 12 && d?.open; i++) await sov(40); if (d && t?.parentNode === d) document.body.append(t); }
 
const nylig = {};
async function leggTil(col, rad, melding) {
  if (Date.now() - (nylig[rad.txt] || 0) < 3000) return true;
  nylig[rad.txt] = Date.now(); const ok = await BL.add({ ...rad, t: loc(Date.now()) }, melding, col); if (!ok) delete nylig[rad.txt]; return !!ok;
}
async function fjern(col, r) {
  if (col === 'sporsmal' && (r.svar || kladd.svar[r.id])) { if (!await ui.ask('Fjerne spørsmålet?', 'Svaret blir også borte, på begge telefonene.', 'Fjern')) return; await spurt(); }
  if (await BL.slett(`${col}/${r.id}`, 'Fjernet.')) { delete nylig[r.txt]; if (col === 'sporsmal') glemSvar(r.id); }
}

 
const nodHTML = () => `<section class="card hj-nod" aria-labelledby="hj-nod-t"><h2 id="hj-nod-t">Når dere skal ringe</h2>
  <div class="hj-nr"><a href="tel:113"><b class="num">113</b><span>Ved fare for liv og helse</span></a><a href="tel:116117"><b class="num">116 117</b><span>${esc(BLI.RING.nr116tekst.split('.')[0])}</span></a></div>
  <button type="button" class="btn hj-knapp" data-ring>Se tegnene</button></section>`;

const tegnliste = l => `<ul class="hj-tegn">${l.map(s => `<li>${ord(s)}</li>`).join('')}</ul>`;
const nummer = n => `<div class="hj-n-topp"><a class="hj-tel" href="tel:${tel(n)}">${ikon('phone')}<span>Ring <b class="num">${esc(n)}</b></span></a></div>`;
function avdelingHTML() {
  const t = String(BL.I.tlf || ''); if (!t) return '<button type="button" class="btn hj-knapp" data-tlf>Legg inn nummeret til barsel</button>';
  return `<h3>Barsel</h3>${tel(t).length > 2 ? nummer(t) : `<p>${esc(t)}</p>`}`;
}
function tekst116() { const s = esc(BLI.RING.nr116tekst), t = tel(BL.I.tlf); return t.length > 2 ? s.replace('barsel', `<a href="tel:${t}">barsel</a>`) : s; }
ui.form('ring', () => {
  const R = BLI.RING, el = ark({ id: 'ring', title: 'Når dere skal ringe', over: true,
    body: `<div class="sheet-body hj-r"><section class="hj-n hj-n--1" aria-label="113">${nummer('113')}${tegnliste(R.nr113)}</section>
      <section class="hj-n hj-n--2" aria-label="116 117">${nummer('116 117')}<p class="hj-n-t" id="hj-116"></p>${tegnliste(R.nr116)}</section>
      <section class="hj-n hj-n--3" id="hj-avd"></section><p class="hj-tvil">${esc(R.tvil)}</p></div>`,
    tegn: el => { sett(el.querySelector('#hj-116'), tekst116()); sett(el.querySelector('#hj-avd'), avdelingHTML()); } });
  el.addEventListener('click', e => { if (e.target.closest('[data-tlf]')) ui.logg('innst', { felt: 'tlf' }); });
});

 
let endrer = false; const gir = {}, MEST = { mm: 'morsmelk', mme: 'erstatning' };
const valgt = () => MEST[BL.I.ern] ? BL.I.ern : '';
function mestHTML() {
  const e = valgt(), r = BL.dogn(), knapp = (v, c) => `<button type="button" class="chip${e === v ? ' is-on' : ''}" data-ern="${v}" data-f="ern-${v}" aria-pressed="${e === v}"><span><i class="${c}"></i>${stor(MEST[v])}</span></button>`;
  if (e && !endrer) return `<div class="hj-mest hj-mest--valgt"><p><i class="${e === 'mm' ? 'mm' : 'er'}"></i>Dose for mest ${MEST[e]}</p><button type="button" class="lenke hj-mer" data-endre data-f="endre">Endre</button></div>`;
  return `<div class="hj-mest"><h3 id="hj-mest-t">Hva får ${BL.tvil ? 'barna' : 'babyen'} mest av?</h3>${r.ml ? `<p class="soft">Siste døgn: ${BL.pct(r)}${NB}% morsmelk.${r.br ? ' Amming kommer i tillegg.' : ''}</p>` : ''}<div class="chips" role="group" aria-labelledby="hj-mest-t">${knapp('mm', 'mm')}${knapp('mme', 'er')}</div></div>`;
}
function draapeHTML(d) {
  const e = valgt(), g = BL.gitt(d.k), s = BL.drStart(d), foer = s == null || Date.now() < s, antall = e ? BL.dose(d.k, e) : `${BL.dose(d.k, 'mm')} eller ${BL.dose(d.k, 'mme')}`, kl = g && String(g.t).slice(11, 16);
  const start = g ? `Gitt i dag kl. ${kl}.` : s == null ? `Starter ved ${d.ved}.` : foer ? `Starter ${dato(s)}, ved ${d.ved}.` : 'Ikke ført i dag ennå.';
  const mer = [!g && !foer && `I gang fra ${d.ved}.`, d.k === 'dvit' && e === 'mme' && 'Ikke nødvendig når babyen får 7 dl erstatning eller mer i døgnet.', d.k === 'jern' && (BL.kilo() >= 3.5 ? 'Dosen gjelder fra 3,5 kg.' : 'Dosen gjelder til babyen veier 3,5 kg.'), d.til].filter(Boolean).join(' ');
  return `<div class="hj-dr" style="--hue:var(--health)"><div><h3>${d.navn}</h3><p class="hj-dose"><b class="num">${antall}</b> dråper daglig</p><p class="soft">${d.middel}</p></div>
    <button type="button" class="tikk hj-tikk${g ? ' is-on' : foer ? ' hj-tikk--vent' : ''}" data-dr="${d.k}" data-f="dr-${d.k}" aria-pressed="${!!g}" aria-label="${g ? `${d.navn} er gitt i dag kl. ${kl}` : foer ? `${d.navn}: ikke startet ennå` : `Før ${d.navn} som gitt i dag`}">${ikon('check')}</button>
    <p class="hj-dr-n"><b>${start}</b> ${ord(mer)}</p></div>`;
}
const draaperHTML = () => venter() ? '' : `${valgt() ? '' : mestHTML()}${BL.DR.map(draapeHTML).join('')}${valgt() ? mestHTML() : ''}`;
async function velgMest(v) {
  const for_ = valgt() || null; endrer = false; if (v === for_) return tegnDraaper();
  const n = BL.barn; if (await BL.innstill({ ern: v })) BL.say(`Dosene viser nå mest ${MEST[v]}.`, () => BL.innstill({ ern: for_ }, n)); tegnDraaper();
}
async function gi(k) { if (gir[k]) return; gir[k] = 1; try { await BL.giDraper(k); } finally { delete gir[k]; } }

function arket() {
  const T = BLI.DRTABELL, e = valgt(), paa = k => e === k ? ' class="is-valgt"' : '';
  const celle = (s, k) => { const n = (s.match(/^\d+/) || [''])[0]; return `<td${paa(k)}><b class="num">${n}</b>${ord(s.slice(n.length))}</td>`; };
  ark({ id: 'arket', title: 'D-vitamin', body: `<div class="sheet-body"><table class="hj-tab"><caption>${esc(T.overskrift)}</caption><thead><tr><td></td><th scope="col"${paa('mm')}>Mest morsmelk</th><th scope="col"${paa('mme')}>Mest erstatning</th></tr></thead>
    <tbody>${T.rader.map(([n, a, b]) => `<tr><th scope="row">${ord(n)}</th>${celle(a, 'mm')}${celle(b, 'mme')}</tr>`).join('')}</tbody></table><p class="hj-note">${ord(T.note)}</p></div>` });
}

 
const SLAG = BL.SLAG;   
 
function plan() {
  const g = BL.grunn(), alt = BL.hendelser(); if (!g && !alt.length) return null; const idag = BL.dagnr(Date.now()), N = {};
  for (const h of alt) (N[`${h.fra}-${h.til}${h.ok ? '-ok' : ''}`] ??= { d: new Date(h.fra), e: new Date(h.til), s: BL.dagnr(h.fra) - idag, t: BL.dagnr(h.til) - idag, ok: h.ok, rader: [] }).rader.push(h);
  const l = Object.values(N), har = n => n.t < 0 || n.ok; return { T: g?.T, uker: g?.uker, sikker: g?.sikker, har: l.filter(har), kommer: l.filter(n => !har(n)) };
}
const omtrent = n => n < 21 ? flertall(n, 'dag', 'dager') : n < 70 ? flertall(Math.round(n / 7), 'uke', 'uker') : flertall(Math.round(n / 30.44), 'måned', 'måneder');
const naarOrd = ({ s, t }) => t > s ? (s <= 0 ? 'nå' : `om ${s}–${t}${NB}dager`) : s === 0 ? 'i dag' : s === 1 ? 'i morgen' : 'om ' + omtrent(s);
const kortMnd = d => BL.dato(d, { day: 'numeric', month: 'short' }).replace(/^\d+\. |\.$/g, '');
const datoOrd = n => n.t > n.s ? (n.d.getMonth() === n.e.getMonth() ? `${n.d.getDate()}.–${BL.dato(n.e)}` : `${BL.dato(n.d)}–${BL.dato(n.e)}`) : BL.dato(n.d);
function datoHTML(n) {
  const spenn = n.t > n.s, a = kortMnd(n.d), b = kortMnd(n.e);
  return `<time class="hj-dato" datetime="${loc(n.d).slice(0, 10)}"><span class="vh">${datoOrd(n)}, </span><b class="num" aria-hidden="true">${n.d.getDate()}${spenn && a === b ? '–' + n.e.getDate() : '.'}</b><span aria-hidden="true">${a}${spenn && a !== b ? `–${n.e.getDate()}. ${b}` : ''}</span></time>`;
}
const klOrd = h => h.kl ? ` kl.${NB}${h.kl}` : '';
const UTEN = '<span class="hj-dato"></span>', HENVIS = () => `Legg inn fødselsdatoen under «${BL.omArket()}», så regnes datoene ut her.`, SLUTT = 'Første år er over. Helsestasjonen kaller inn videre.', TIMENE = 'Helsestasjonen setter de nøyaktige timene.';

 
function kommerHTML() {
  if (venter()) return ''; if (ikkeHentet()) return '<p class="pad soft">Loggen er ikke hentet. Datoene vises her når den er på plass.</p>'; const p = plan();
  const uten = p?.T ? '' : `<div class="pad"><p class="merk">${ikon('info')}<span>${HENVIS()}</span></p><button type="button" class="btn btn--quiet hj-luft" data-logg="innst">Åpne «${BL.omArket()}»</button></div>`; if (!p?.kommer.length && uten) return uten;
  if (!p.kommer.length) return `<p class="pad soft">${SLUTT}</p>`;
  const rad = (e, n, i) => { const [navn, b, farge] = SLAG[e.k]; return `<li><button type="button" class="row hj-kom" ${e.avt ? `data-rad="avtaler/${esc(e.avt.id)}"` : 'data-logg="kommer"'}>${i ? UTEN : datoHTML(n)}${ring(b, farge)}<span class="row-main"><b>${esc(e.t)}</b><span><span class="vh">${navn}, </span>${naarOrd(n)}${klOrd(e)}${e.avt?.sted ? ', ' + esc(e.avt.sted) : ''}</span></span></button></li>`; };
  return `${uten}<ol class="log">${p.kommer.filter((n, i) => i < 3 || n.rader.some(h => h.avt)).slice(0, 5).map(n => n.rader.map((e, i) => rad(e, n, i)).join('')).join('')}</ol><p class="hj-fotnote">${TIMENE}</p>`;
}
const forklaring = p => (p.uker ? `Vaksinene følger fødselsdatoen. Utvikling følger korrigert alder, regnet fra termin ${p.sikker ? dato(p.T) : `rundt ${dato(p.T)}. Bruk terminen fra ultralyden hvis dere har den`}. Utviklingspunktene er vanlige aldre, ikke frister. ` : 'Vaksiner og utvikling regnes fra fødselsdatoen. ') + TIMENE
  + (BL.I.tidlig == null && !BL.I.termin ? ` Kom babyen for tidlig, legger dere inn termin under <button type="button" class="hj-i-tekst" data-logg="innst">«${BL.omArket()}»</button>.` : '');
 
const egetHTML = h => [h.avt?.sted && esc(h.avt.sted), h.plan && h.avt?.txt && ord(h.avt.txt)].filter(Boolean).map(t => `<p class="avt-sted">${t}</p>`).join('');
 
const gjorHTML = h => { const b = h.avt ? [`data-rad="avtaler/${esc(h.avt.id)}"`, 'Endre'] : h.k === 'sp' ? [`data-ferdig="${esc(h.id)}"`, 'Ferdig'] : ['hs', 'vx', 'sy'].includes(h.k) && !h.hs ? [`data-tid="${esc(h.id)}"`, 'Sett tid'] : null; return b ? `<div class="avt-gjor">${BL.kanKrysses(h) ? `<button type="button" class="hend-tid" ${BL.kryssAttr(h)} data-f="k-${esc(h.id)}">Ferdig</button>` : ''}<button type="button" class="hend-tid" ${b[0]} data-f="${esc(h.id)}" aria-label="${b[1]}: ${esc(h.t)}">${b[1]}</button></div>` : ''; };
function planHTML() {
  if (!BL.live) return `<p class="merk">${ikon('info')}<span>Loggen er ikke hentet. Datoene vises her når den er på plass.</span></p>`;
  const p = plan(), ny = `<button type="button" class="btn btn--line avt-ny" data-logg="avtale" data-f="ny">${ikon('plus')}Ny avtale</button>`, uten = p?.T ? '' : `<p class="merk">${ikon('info')}<span>${HENVIS()}</span></p><button type="button" class="btn btn--main hj-luft" data-logg="innst">Åpne «${BL.omArket()}»</button>`; if (!p) return ny + uten;
  const lenke = a => a ? ` <a class="hj-lenke" href="${esc(a[0])}"${a[0][0] === '#' ? ' data-til' : ''}>${esc(a[1])}</a>` : ''; let aar = new Date().getFullYear();
  const rad = (e, n, i) => { const [navn, b, farge] = SLAG[e.k]; return `<li class="hj-pkt">${i ? UTEN : datoHTML(n)}${ring(b, farge)}<div><p class="hj-slag">${navn}${i ? '' : `, ${naarOrd(n)}`}${klOrd(e)}</p><h3>${esc(e.t)}</h3>${egetHTML(e)}${e.x ? `<p>${ord(e.x)}${lenke(e.a)}</p>` : ''}</div>${gjorHTML(e)}</li>`; };
  const punkt = n => { const y = n.d.getFullYear(), nytt = y !== aar; aar = y; return `${nytt ? `<li class="hj-aar num">${y}</li>` : ''}${n.rader.map((e, i) => rad(e, n, i)).join('')}`; };
  return `${ny}${uten || `<p class="hj-ingress">${forklaring(p)}</p>`}${p.har.length ? `<details class="hj-har"><summary>Har vært<span>${p.har.reduce((s, n) => s + n.rader.length, 0)}</span>${ikon('down')}</summary><ul>${p.har.map(n => n.rader.map(e => `<li><span>${datoOrd(n)}</span>${esc(e.t)}</li>`).join('')).join('')}</ul></details>` : ''}
    ${p.kommer.length ? `<ol class="hj-plan">${p.kommer.map(punkt).join('')}</ol>` : `<p>${SLUTT}</p>`}${kilderHTML(BLI.SRC)}`;
}
const kilderHTML = l => `<div class="hj-kilder"><p>Kilder</p>${l.map(([n, u]) => u ? `<a href="${esc(u)}">${esc(n)}${ikon('out')}</a>` : `<span>${esc(n)}</span>`).join('')}</div>`;
function kommer() {
  const el = ark({ id: 'kommer', title: 'Det som kommer', body: '<div class="sheet-body" id="hj-plan"></div>', tegn: el => sett(el.querySelector('#hj-plan'), planHTML()) });
  el.addEventListener('click', e => { if (e.target.closest('[data-til]')) { e.preventDefault(); ui.lukk(); setTimeout(tilDraaper, ui.rolig() ? 0 : 260); } });
}
ui.form('kommer', kommer);
function tilDraaper() { if (ui.fane !== 'hjelp') ui.tab('hjelp'); const h = $('#hj-draaper'); h.scrollIntoView({ block: 'start', behavior: rull() }); h.querySelector('h2').focus({ preventScroll: true }); }

 
const SP = 'sporsmal/', besvart = q => !!(q.ok || q.svar), linjer = s => String(s ?? '').replace(/\r\n?/g, '\n').trim();
const glemSvar = id => { delete kladd.svar[id]; delete kladd.sendt[id]; husk(); };
const naarSvart = q => { const t = q.svt ? BL.ms(q.svt) : NaN; return isNaN(t) ? 'Svar' : `Svar ${dato(t)}`; };
function sporRad(q) {
  const id = esc(q.id), k = kladd.svar[q.id], gjor = k ? 'Skriv ferdig svaret' : q.svar ? 'Endre svaret' : 'Skriv svaret';
  return `${q.borte ? `<p class="hj-q-borte">${esc(q.txt)}</p>` : `<label class="hj-hak"><input type="checkbox" data-hak="${id}" data-f="hak-${id}"${q.ok ? ' checked' : ''}><i>${ikon('check')}</i><span>${esc(q.txt)}</span></label>`}<button type="button" class="hj-x" ${q.borte ? 'data-kast' : 'data-fjern'}="${id}" data-f="x-${id}" aria-label="${q.borte ? 'Kast svaret du har begynt på' : 'Fjern spørsmålet'}">${ikon('close')}</button>${
    q.svar && !q.borte ? `<div class="hj-svar"><span>${naarSvart(q)}</span><p>${esc(q.svar)}</p></div>` : ''}${q.venter ? '<div class="hj-svar"><span>Ikke lagret ennå</span></div>' : ''}${
    k ? `<div class="hj-svar hj-svar--kladd"><span>${q.borte ? 'Spørsmålet er slettet. Svaret du skrev, er ikke lagret' : 'Utkast, ikke lagret'}</span><p>${esc(k.txt)}</p></div>` : ''}${
    k || BL.kanLagre !== false ? `<button type="button" class="lenke hj-besvar" data-besvar="${id}" data-f="svar-${id}" aria-label="${gjor}: ${esc(q.txt)}">${gjor}</button>` : ''}`;
}
async function nyttSporsmal(s) {
  const txt = s.trim().slice(0, 300); if (!txt) return false;
  if (BL.Q.some(q => q.txt === txt)) { BL.say('Det spørsmålet står der allerede.'); return true; }
  return leggTil('sporsmal', { txt, ok: false }, 'Spørsmålet er lagt til.');
}
function tegnSporsmal() {
  sjekkSvar(); const kort = $('.hj-sporsmal'), a = document.activeElement, f = kort.contains(a) && a.dataset.f, d = $('#hj-besvart'), aapne = BL.Q.filter(q => !besvart(q)), sist = q => String(q.svt || q.t || '');
   
  if (BL.live && (BL.Q.length || !BL.status)) for (const id in kladd.svar) if (!BL.finn(SP + id)) aapne.push({ ...kladd.svar[id].gml, id, borte: true });
  const ferdige = BL.Q.filter(besvart).sort((a, b) => sist(a) < sist(b) ? 1 : sist(a) > sist(b) ? -1 : 0), samle = ferdige.length > 2, n = String(ferdige.length);
  liste($('#hj-spor'), samle ? aapne : [...aapne, ...ferdige], 'hj-q', sporRad); liste($('#hj-spor-f'), samle ? ferdige : [], 'hj-q', sporRad); d.hidden = !samle; if ($('#hj-besvart-n').textContent !== n) $('#hj-besvart-n').textContent = n;
  if (f && !kort.contains(document.activeElement)) { const i = kort.querySelector(`[data-f="${CSS.escape(f)}"]`); (i?.closest('details:not([open])') ? d.firstElementChild : i)?.focus({ preventScroll: true }); }      
  const forslag = BLI.SUG.filter(s => !BL.Q.some(q => q.txt === s)), el = $('#hj-sug');
  sett(el, forslag.map(s => `<button type="button" class="hj-sug" data-sug="${esc(s)}" data-f="${esc(s)}">${ikon('plus')}<span>${esc(s)}</span></button>`).join('')); $('#hj-sugs').hidden = !forslag.length;
}
 
const lokal = id => { const q = BL.finn(SP + id); return q ? BL.strip(q) : null; };
async function fersk(id) {
  if (navigator.onLine === false || BL.finn(SP + id)?.venter) return lokal(id);
  try {
    const s = await Promise.race([BL.db.doc(SP + id).get(), sov(1200)]); if (!s || s.metadata?.fromCache) return lokal(id);
    const er = s.exists ? s.data() : null; for (let i = 0; i < 8 && !BL.lik(er, lokal(id)); i++) await sov(100); return er;
  } catch { return lokal(id); }
}
 
const vil = {};
async function kryss(id, ok) {
  if (id in vil) { vil[id] = ok; return; } let er = !!BL.finn(SP + id)?.ok; vil[id] = ok; if (ok) $('#hj-besvart').open = true;
  try {
    while (vil[id] !== er) {
      const q = await fersk(id), ny = vil[id]; if (!q) { BL.say('Spørsmålet er slettet på den andre telefonen.'); break; }
      if (!!q.ok !== ny && !await BL.endre(SP + id, { ...q, ok: ny }, ny ? 'Krysset av.' : 'Ikke krysset av lenger.', lokal(id) || q)) break; er = ny;
    }
  }
  finally { delete vil[id]; const i = $(`[data-hak="${CSS.escape(id)}"]`); if (i && i.checked !== er) i.checked = er; }
}
 
async function lagreSvar(id, txt, gml) {
  const naa = await fersk(id), g = naa || gml, deres = linjer(naa?.svar), begge = deres && deres !== linjer(gml.svar) && !txt.includes(deres);
  if (!await BL.endre(SP + id, { ...g, svar: begge ? `${deres}\n${txt}` : txt, svt: loc(Date.now()) }, begge ? 'Lagret. Svaret fra den andre telefonen er også med.' : 'Svaret er lagret.', lokal(id) || g)) return false;
  if (BL.finn(SP + id)?.venter) kladd.sendt[id] = { txt, gml: g }; else delete kladd.sendt[id]; return true;
}
 
function sjekkSvar() {
  let rort = false; const bort = (o, id) => { delete o[id]; rort = true; };
  for (const [id, x] of Object.entries(kladd.sendt)) {
    const q = BL.finn(SP + id), med = linjer(q?.svar).includes(x.txt); if (!BL.live) continue;
    if (q?.venter) { if (med) delete x.sett; else bort(kladd.sendt, id); continue; }                                   
    if (med) { bort(kladd.sendt, id); continue; } x.sett ??= Date.now(); if (Date.now() - x.sett < 8000) continue;      
    bort(kladd.sendt, id); if (!kladd.svar[id]) { kladd.svar[id] = { txt: x.txt, gml: x.gml }; BL.say('Svaret ble ikke lagret. Teksten ligger under spørsmålet i Informasjon.'); }
  }
  for (const [id, k] of Object.entries(kladd.svar)) if (aapent?.id !== 'svar-' + id && linjer(BL.finn(SP + id)?.svar) === linjer(k.txt)) bort(kladd.svar, id);
  if (rort) husk();
}
function svarArk(id) {
  const q = BL.finn(SP + id), k = kladd.svar[id]; let gml = k?.gml || (q && BL.strip(q)), rort = !!k, vist = ''; if (!gml) return;
  const el = ark({ id: 'svar-' + id, title: gml.svar ? 'Endre svaret' : 'Skriv svaret', body: `<form class="sheet-body" id="hj-svar-s" novalidate><p class="hj-sp">${esc(gml.txt)}</p><label class="navn" for="hj-svar-t">Svaret dere fikk</label><textarea class="felt" id="hj-svar-t" rows="4" maxlength="2000"></textarea><div id="hj-imens"></div><button type="button" class="lenke hj-forkast" id="hj-forkast" hidden>Forkast utkastet</button></form>`,
    foot: `<div class="fot"><button class="btn btn--main" form="hj-svar-s">Lagre</button>${gml.svar ? '<button type="button" class="btn btn--quiet btn--slett" id="hj-svar-x">Slett svaret</button>' : ''}</div>`,
    tegn: el => {
      const naa = BL.finn(SP + id), f = el.querySelector('#hj-svar-t'), deres = vist = linjer(naa?.svar);
      if (!rort && naa) { gml = BL.strip(naa); if (linjer(f.value) !== deres) f.value = deres; }                         
      sett(el.querySelector('#hj-imens'), rort && deres && deres !== linjer(gml.svar) && !f.value.includes(deres) ? `<p class="merk">${ikon('info')}<span>Den andre telefonen skrev imens: ${esc(deres)}<br>Begge svarene blir med når du lagrer.</span></p>` : '');
    }, onClose: tegnSporsmal });
  const f = el.querySelector('#hj-svar-t'), knapp = el.querySelector('.fot .btn--main'), ulikt = () => { const t = linjer(f.value); return t && t !== linjer(gml.svar); }, klar = () => { knapp.disabled = !ulikt(); el.querySelector('#hj-forkast').hidden = !kladd.svar[id]; };
  if (k) f.value = k.txt; klar();
  f.addEventListener('input', () => { rort = true; if (ulikt()) kladd.svar[id] = { txt: f.value, gml }; else delete kladd.svar[id]; husk(); klar(); });
  const ferdig = async () => { await spurt(); if (ui.ark === 'svar-' + id) ui.lukk(); $('#hj-besvart').open = true; tegnSporsmal(); };
  el.addEventListener('submit', async e => {
    e.preventDefault(); const txt = linjer(f.value); if (knapp.disabled || !txt) return; knapp.disabled = true; if (!await lagreSvar(id, txt, gml)) return klar();
    if (linjer(f.value) === txt) { delete kladd.svar[id]; husk(); return ferdig(); }
    gml = BL.strip(BL.finn(SP + id) || gml); kladd.svar[id] = { txt: f.value, gml }; husk(); klar();                     
  });
  el.addEventListener('click', async e => {
    if (e.target.closest('#hj-forkast')) {
      const txt = f.value; delete kladd.svar[id]; husk(); rort = false; f.value = linjer(gml.svar); aapent?.tegn(); klar();
      return BL.say('Utkastet er forkastet.', () => { kladd.svar[id] = { txt, gml }; husk(); if (f.isConnected) { rort = true; f.value = txt; klar(); } tegnSporsmal(); });
    }
    if (!e.target.closest('#hj-svar-x')) return; const saa = vist, g = await fersk(id); if (!g) { glemSvar(id); return ferdig(); }
    if (linjer(g.svar) !== saa) return BL.say('Svaret er nettopp endret på den andre telefonen. Se på det først.');
    const { svar, svt, ...uten } = g; if (await BL.endre(SP + id, uten, 'Svaret er slettet.', lokal(id) || g)) { glemSvar(id); ferdig(); }
  });
}

 
const KAT = { mating: 'bottle', vekst: 'scale', draper: 'dropper', melk: 'cup', bleie: 'diaper', bad: 'bath', sovn: 'crib', varme: 'hat', grat: 'bunny', kontakt: 'heart', helse: 'stetho', fast: 'bowl', vaksine: 'syringe', sikker: 'bell', dere: 'mugs' };
const finnKat = k => BLI.TIPS.find(t => t[0] === k), egne = k => BL.T.filter(t => t.cat === k);
const fliser = () => BLI.TIPS.map(([k, navn]) => `<button type="button" class="hj-flis" data-kat="${k}">${bilde(KAT[k])}<b>${esc(navn)}</b></button>`).join('');
const egenRad = t => `<p><b>Vårt tips</b>${esc(t.txt)}</p><button type="button" class="hj-x" data-fjern="${esc(t.id)}" data-f="x-${esc(t.id)}" aria-label="Fjern tipset">${ikon('close')}</button>`;

function kategori(k) {
  const [, navn, tall, tekst, tips, kilder] = finnKat(k), str = tall.length > 8 ? 'l' : tall.length > 5 ? 'm' : 's';
  const el = ark({ id: 'tips-' + k, title: navn, body: `<div class="sheet-body"><div class="hj-tall hj-tall--${str}"><p><b class="num">${ord(tall)}</b> <span>${ord(tekst)}</span></p>${bilde(KAT[k])}</div>
    <ul class="hj-egne"></ul><ul class="hj-raad">${tips.map(t => `<li>${raad(t)}</li>`).join('')}</ul>${k === 'vaksine' && BL.vaks ? `<button type="button" class="btn hj-knapp hj-luft" data-logg="vaks">Se datoene</button>` : ''}${kilderHTML(kilder)}
    <form class="hj-eget" novalidate><label class="navn" for="hj-eget">Legg til eget tips</label><textarea class="felt" id="hj-eget" rows="1" maxlength="400" placeholder="Noe som virker hos dere?"></textarea><button class="btn btn--main" hidden>Legg til</button></form></div>`,
    tegn: el => liste(el.querySelector('.hj-egne'), egne(k), 'hj-egen', egenRad) });
  const f = el.querySelector('#hj-eget'), knapp = el.querySelector('.hj-eget button');
  const voks = () => { f.style.height = 'auto'; f.style.height = f.scrollHeight + 'px'; knapp.hidden = !f.value.trim(); if (f.value) kladd.tips[k] = f.value; else delete kladd.tips[k]; }, tom = () => { f.value = ''; voks(); };
  f.value = kladd.tips[k] || ''; voks(); f.addEventListener('input', voks);
  el.addEventListener('submit', async e => {
    e.preventDefault(); const txt = f.value.trim().slice(0, 400); if (!txt || knapp.disabled) return; if (egne(k).some(t => t.txt === txt)) return tom();
    knapp.disabled = true; const ok = await leggTil('tips', { cat: k, txt }, 'Tipset er lagt til.'); knapp.disabled = false; if (ok) { tom(); el.querySelector('.hj-egne').scrollIntoView({ block: 'center', behavior: rull() }); }
  });
  el.addEventListener('click', e => { const b = e.target.closest('[data-fjern]'), t = b && BL.T.find(t => t.id === b.dataset.fjern); if (t) fjern('tips', t); });
}

 
const KORT = Object.fromEntries(BLI.SIGN.flatMap(([g, gn, l]) => l.map(k => [k.id, { ...k, g, gn }]))), kortTekst = K => K.deler.flatMap(d => d[1]);
const signHTML = () => `<section id="hj-sign" aria-labelledby="hj-sign-t"><div class="sec"><h2 id="hj-sign-t">Babyens signaler</h2></div>${BLI.SIGN.map(([g, gn, l]) => `<div class="card hj-sg hj-sg--${g}" role="group" aria-labelledby="hj-sg-${g}"><h3 id="hj-sg-${g}">${gn}</h3><div class="hj-sg-rad">${l.map(k => `<button type="button" class="tile" data-sign="${k.id}" aria-label="${esc(k.navn)}"><span class="ring">${bilde('b_' + k.id)}</span><span class="tile-name">${esc(k.kort)}</span></button>`).join('')}</div></div>`).join('')}</section>`;
const boks = (navn, l, c = '', etter = '') => `<div class="hj-boks ${c}"><h3>${navn}</h3>${l.map(t => `<p>${ord(t)}</p>`).join('')}${etter}</div>`;
const del1 = ([t, x]) => t === 'p' ? `<p>${ord(x)}</p>` : t === 'tips' ? boks('Tips', x) : `<${t} role="list">${x.map(s => `<li><span>${ord(s)}</span></li>`).join('')}</${t}>`;
function signal(k) {
  const K = KORT[k], [en, ...resten] = K.deler, n = resten.findIndex(d => d[0] === 'tips'), i = n < 0 ? resten.length : n, l = resten.map(del1);
   
  if (K.husk) l.splice(i, 0, boks('Husk', K.husk, 'hj-boks--husk', K.ring ? `<button type="button" class="lenke" data-ring>Når dere skal ringe${ikon('next')}</button>` : ''));
  const el = ark({ id: 'sign-' + k, title: K.navn, body: `<div class="sheet-body hj-sb hj-sg--${K.g}"><div class="hj-sb-topp">${bilde('b_' + k)}${del1(en)}</div>${l.join('')}
    <p class="hj-sb-kilde">Fra brosjyren dere fikk.${K.husk ? ' «Husk» er fra rådene i appen.' : ''}</p></div>`,
    foot: `<div class="hj-kbytt" role="group" aria-label="Babyens signaler">${Object.values(KORT).map(x => `<button type="button" class="hj-sg--${x.g}${x.id === k ? ' is-on' : ''}" data-sign="${x.id}" aria-label="${esc(x.navn)}"${x.id === k ? ' aria-current="true"' : ''}>${bilde('b_' + x.id)}<span>${esc(x.kort)}</span></button>`).join('')}</div>` });
  el.addEventListener('click', e => { const b = e.target.closest('[data-sign]'); if (b && b.dataset.sign !== k) signal(b.dataset.sign); });
}

 
const SYN = { bæsj: ['avføring'], bæsje: ['avføring'], tiss: ['våt'], tisse: ['våt'], oppkast: ['kaster'], spyr: ['kaster'], skriker: ['gråt'], skriking: ['gråt'], pupp: ['bryst'], tåteflaske: ['flaske'], mme: ['erstatning'], melkepulver: ['pulver'], doktor: ['lege'], snørr: ['tett nese'], utslett: ['prikker'], hlr: ['hjerte-lunge-redning'], sliten: ['trøtt'] };
const stamme = (o, minst) => { const s = o.replace(/(ene|ane|er|en|et|ar|e|a)$/, ''); return s.length < minst ? o : s; };
const leter = (q, minst) => q.toLowerCase().normalize('NFC').split(/[\s,.?!]+/).filter(Boolean).map(o => [stamme(o, minst), ...(SYN[o] || [])]);
function finnAlt(ordene) {
  const liten = s => s.toLowerCase(), har = (s, o) => o.some(x => s.includes(x)), alle = s => ordene.every(o => har(liten(s), o)), noe = s => ordene.some(o => har(liten(s), o)), ut = [];
  const gruppe = (navn, bilde, gjor, rader, hode = '') => { const m = rader.filter(([t]) => alle(navn + ' ' + t) && noe(t)); if (m.length || hode) ut.push({ navn, bilde, gjor, hode, rader: m }); };
  const hel = (navn, bilde, gjor, l, n = navn) => { const m = l.some(t => alle(n + ' ' + t) && noe(t)); gruppe(navn, bilde, gjor, l.map(t => [t]), !m && l.length && alle(n) ? raad(l[0]) : ''); };      
  const R = BLI.RING, T = BLI.DRTABELL; gruppe('Når dere skal ringe', 'phone', 'data-ring', [...R.nr113.map(t => [t, '113']), [R.nr116tekst, '116 117'], ...R.nr116.map(t => [t, '116 117']), [R.tvil]]);
  for (const p of BL.papir?.sok() || []) hel(p.navn, p.bilde, `data-papir="${p.id}"`, p.linjer);
  for (const K of Object.values(KORT)) hel(K.navn, 'b_' + K.id, `data-sign="${K.id}"`, kortTekst(K), `${K.navn} ${K.kort}`);
  for (const [k, navn, tall, tekst, tips] of BLI.TIPS) gruppe(navn, KAT[k], `data-kat="${k}"`, [...egne(k).map(t => [t.txt, 'Vårt tips']), ...tips.map(t => [t])], alle(`${navn} ${tall} ${tekst}`) ? `<b>${esc(tall)}</b> ${ord(tekst)}` : '');
  if (BL.vaks) gruppe('Vaksiner og tilskudd', 'syringe', 'data-logg="vaks"', BL.vaks.sok().map(t => [t]));
  gruppe('Det som kommer', 'calendar', 'data-logg="kommer"', BLI.PLAN.filter(e => !BL.vaks || e.k !== 'vx').map(e => [`${e.t}. ${e.x}`]));
  gruppe('Arket om dråper', 'dropper', 'data-arket', [...T.rader.map(([n, a, b]) => [`${n}: ${a}. Mest erstatning: ${b}`]), [T.note]]);
  return ut;
}
 
function marker(el, ordene) {
  const re = new RegExp('((?:' + ordene.flat().sort((a, b) => b.length - a.length).map(o => o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')[a-zæøå]*)', 'gi'), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n = []; while (w.nextNode()) n.push(w.currentNode);
  for (const t of n) { const d = t.data.split(re); if (d.length > 1) t.replaceWith(...d.map((s, i) => i % 2 ? Object.assign(document.createElement('mark'), { textContent: s }) : s)); }
}
const treffHTML = g => g.map(x => `<section class="card hj-gr"><button type="button" class="hj-gr-t" ${x.gjor}>${bilde(x.bilde)}<b>${esc(x.navn)}</b>${ikon('next')}</button><ul>${x.hode ? `<li>${x.hode}</li>` : ''}${x.rader.map(([t, m]) => `<li>${m ? `<small>${m}</small>` : ''}${m === 'Vårt tips' ? esc(t) : raad(t)}</li>`).join('')}</ul></section>`).join('');
const TOMT = `<div class="empty">${bilde('note')}<p><b>Ingen tips passer søket.</b>Skal dere spørre om det på neste kontroll?</p></div><div class="pad"><button type="button" class="btn btn--quiet" data-spor>Legg til som spørsmål</button></div>`;
function tegnSok() {
  const q = kladd.sok.trim(), paa = q.length > 1, el = $('#hj-treff'); $('#hj-tips').classList.toggle('is-sok', paa); $('#hj-tom').hidden = !kladd.sok; $('#hj-bla').hidden = paa; el.hidden = !paa;
  let o = leter(q, 4), g = paa ? finnAlt(o) : []; if (paa && !g.length) { o = leter(q, 3); g = finnAlt(o); }
  const n = g.reduce((s, x) => s + x.rader.length + (x.hode ? 1 : 0), 0), html = !paa ? '' : g.length ? treffHTML(g) : TOMT, m = $('#hj-antall'), si = !paa ? '' : n ? `${n} treff` : 'Ingen treff';
  if (m.textContent !== si) m.textContent = si; if (el._h !== html || el._q !== q) { el._h = null; sett(el, html); el._q = q; if (n) for (const x of el.querySelectorAll('.hj-gr')) marker(x, o); }
}

 
const TALLFELT = 'type="text" inputmode="numeric" autocomplete="off"';
const FELT = [[['navn', 'Navn', 'type="text" autocomplete="off" maxlength="40" placeholder="Babyen vår"'], ['fodt', 'Født', 'type="datetime-local"'], ['fvekt', 'Fødselsvekt', TALLFELT, 'g'], ['termin', 'Termin', 'type="date"'], ['kjonn', 'Jente eller gutt', [['', 'Ikke valgt'], ['j', 'Jente'], ['g', 'Gutt']]]],
  [['hver', 'Timer mellom måltidene', 'type="text" inputmode="decimal" autocomplete="off"', 'timer'], ['start', 'Fast måltid klokken', 'type="time"'], ['mlm', 'Avtalt mengde per måltid', TALLFELT + ' placeholder="Valgfritt"', 'ml']],
  [['tlf', 'Telefon til barsel', 'type="tel" autocomplete="off"']]];
const EGEN = ['navn', 'fodt', 'fvekt', 'kjonn', 'hver', 'start', 'mlm'], TO = /2$/, arver = k => (k === 'hver2' || k === 'start2') && BL.raa[k] == null;
const verdi = k => { if (k === 'antall') return BL.raa.antall === 2 ? '2' : '1'; const v = BL.raa[arver(k) ? k.slice(0, -1) : k]; if (v == null) return ''; if (k.startsWith('fodt')) { const d = BL.D(v); return isNaN(d) ? '' : loc(d); } return typeof v === 'number' ? String(v).replace('.', ',') : String(v); };
const uten = k => arver(k) ? kladd.felt[k.slice(0, -1)] ?? verdi(k) : verdi(k);
const toValgt = () => (kladd.felt.antall ?? verdi('antall')) === '2', endret = () => Object.keys(kladd.felt).filter(k => toValgt() || !TO.test(k));
const antallHTML = `<div class="seg hj-antallvalg" role="radiogroup" aria-label="Ett barn eller tvillinger" style="--n:2;--i:0">${[['1', 'Ett barn'], ['2', 'Tvillinger']].map(([v, n]) => `<label><input type="radio" name="hj-ant" value="${v}"><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>`;
function grupperHTML() {
  const gruppe = l => `<div class="hj-gruppe">${l.map(feltHTML).join('')}</div>`; if (!toValgt()) return FELT.map(gruppe).join('');
  const alle = FELT.flat(), felt = k => alle.find(f => f[0] === k), hode = (n, h) => `<div class="hj-gruppe" role="group" aria-labelledby="hj-g${n}"><h3 class="hj-g-t" id="hj-g${n}">${h}</h3>`;
  const barn = n => { const s = n === 2 ? '2' : ''; return hode(n, `${BL.tv.ikon(n)}<span>${esc(String(BL.raa['navn' + s] ?? '').trim() || `Baby ${n}`)}</span>`) + EGEN.map(k => { const [, navn, attr, enhet] = felt(k); return feltHTML([k + s, navn, k === 'navn' ? attr.replace('Babyen vår', `Baby ${n}`) : attr, enhet]); }).join('') + '</div>'; };
  return barn(1) + barn(2) + hode(3, 'Felles for begge') + [felt('termin'), felt('tlf')].map(feltHTML).join('') + '</div>';
}
 
const GALT = { fvekt: 'Sjekk fødselsvekten. Skriv den i gram, for eksempel 3500.', hver: 'Timer mellom måltidene må være mellom 1 og 6.', mlm: 'Sjekk mengden per måltid. Den er i ml.', fodt: 'Fødselsdatoen er frem i tid.', termin: 'Sjekk terminen. Den passer ikke med fødselsdatoen.' };
function les(k, s) {
  s = s.trim(); if (k === 'antall') return [s === '2' ? 2 : null]; k = k.replace(TO, '');
  if (!s) return [null]; if (k === 'fodt') return +BL.D(s) > Date.now() ? [null, GALT.fodt] : [s]; if (k === 'termin') { const f = [kladd.felt.fodt || BL.raa.fodt, toValgt() && (kladd.felt.fodt2 || BL.raa.fodt2)].filter(Boolean); return f.every(x => BL.tilTermin(x, s) != null) ? [s] : [null, GALT.termin]; } if (!GALT[k]) return [s];
  let n = num(s); if (k === 'fvekt' && n != null) n = Math.round(n < 20 ? n * 1000 : n);
  return n != null && { fvekt: n >= 500 && n <= 7000, hver: n >= 1 && n <= 6, mlm: n > 0 && n <= 200 }[k] ? [n] : [null, GALT[k]];
}
 
async function lagreFelt(si) {
  const ny = {}; if (!BL.live) { si(venter() ? 'Vent til loggen er hentet.' : BL.mangler); return ''; }
  if (BL.raa.antall === 2 && !toValgt()) {
    if (!await ui.ask('Vise bare ett barn?', `Alt som er ført for ${String(BL.raa.navn2 ?? '').trim() || 'Baby 2'}, blir skjult, men ingenting slettes. Velger dere «Tvillinger» igjen, er alt tilbake.`, 'Vis ett barn')) { delete kladd.felt.antall; return ''; }
    await spurt();
  }
  const rort = endret(); if (!rort.length) return '';
  for (const k of rort) { const [v, feil] = les(k, kladd.felt[k]); if (feil) { si(feil); return k; } ny[k] = v; }
  const for_ = Object.fromEntries(rort.map(k => [k, BL.raa[k] ?? null])), sendt = { ...kladd.felt }; if (!await BL.innstill(ny, 1)) return '';
  for (const k in sendt) if (kladd.felt[k] === sendt[k]) delete kladd.felt[k]; BL.say('Lagret.', () => BL.innstill(for_, 1)); return '';
}
const navnene = () => { const n = {}; for (const r of [...BL.alt.L, ...BL.alt.W]) if (r.av) n[r.av] = (n[r.av] || 0) + 1; if (BL.hvem) n[BL.hvem] ??= 0; return Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 4); };
const navnHTML = () => navnene().map(n => `<button type="button" class="chip${n === BL.hvem ? ' is-on' : ''}" data-navn="${esc(n)}" data-f="navn-${esc(n)}" aria-pressed="${n === BL.hvem}"><span>${esc(n)}</span></button>`).join('');
const feltHTML = ([k, navn, attr, enhet]) => `<label class="hj-felt"><span>${navn}</span>${Array.isArray(attr) ? `<select id="hj-s-${k}" data-k="${k}">${attr.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>` : `<input id="hj-s-${k}" data-k="${k}" ${attr}>`}${enhet ? `<i>${enhet}</i>` : ''}</label>`;

 
let del; async function lyttDeling() { return; }
function delingHTML() { return '<p>Babylogg lagrer oppføringene på denne telefonen. Dataene sendes ikke til en server.</p><p>Hver telefon har sin egen logg. Skal loggen over på en annen telefon, lagrer dere en kopi under Informasjon og henter den inn der.</p>'; }
const leseHTML = () => ''; 

let fraKort = '';
document.addEventListener('click', e => { const b = !e.defaultPrevented && e.target.closest?.('[data-antall]'); if (b) fraKort = b.dataset.antall; }, true);
function innst(valg = {}) {
  if (fraKort) { if (fraKort === verdi('antall')) delete kladd.felt.antall; else kladd.felt.antall = fraKort; fraKort = ''; }
   
  const oeverst = !BL.hvem && BL.kanLagre !== false, hvemHTML = `<section class="hj-del${oeverst ? ' hj-del--topp' : ''}" id="hj-hvem-d"><h3 id="hj-hvem-t">Denne telefonen brukes av</h3><p>Navnet står ved det du fører, så dere ser hvem som loggførte hva.</p><div class="chips" id="hj-navn" role="group" aria-labelledby="hj-hvem-t"></div><input class="felt" id="hj-hvem" maxlength="20" autocomplete="given-name" enterkeyhint="done" aria-label="Navnet ditt" placeholder="Skriv et navn"></section>`;
  const el = ark({ id: 'innst', title: BL.omArket(), body: `<div class="sheet-body"><div id="hj-lese"></div>${oeverst ? hvemHTML : ''}<form class="hj-skjema" id="hj-skjema" novalidate>${antallHTML}<div id="hj-grupper"></div>
      <p class="raad raad--mild" id="hj-feil" role="alert" hidden></p></form>${oeverst ? '' : hvemHTML}
    <section class="hj-del" id="hj-deling"><h3>Lagring og personvern</h3><div id="hj-deling-t"></div></section></div>`,
    foot: '<div class="fot" id="hj-fot" hidden><button class="btn btn--main" form="hj-skjema">Lagre</button></div>',      
    tegn: el => {
      const to = toValgt(), seg = el.querySelector('.hj-antallvalg'); seg.style.setProperty('--i', +to); seg.querySelectorAll('input')[+to].checked = true; sett(el.querySelector('#hj-grupper'), grupperHTML()); el.querySelector('#sheet-t').textContent = to ? 'Om barna' : 'Om babyen';
      for (const i of el.querySelectorAll('[data-k]')) { const v = kladd.felt[i.dataset.k] ?? uten(i.dataset.k); if (i !== document.activeElement && i.value !== v) i.value = v; }
      sett(el.querySelector('#hj-lese'), leseHTML()); sett(el.querySelector('#hj-deling-t'), delingHTML());
      if (!el.dataset.lagrer) { const e = !endret().length; el.querySelector('#hj-fot').hidden = e; el.querySelector('#hj-fot .btn').disabled = e; } const n = el.querySelector('#hj-navn'); sett(n, navnHTML()); n.hidden = !n.children.length;
    },
    onClose: async () => {
      const n = hvem.value.trim(); if (n) BL.setHvem(n); if (!endret().length || el.dataset.lagrer) return;
      if (!await ui.ask('Lagre endringene?', 'Du har endret noe uten å lagre det.', 'Lagre')) { kladd.felt = {}; return; }
      let feil = ''; const felt = await lagreFelt(m => { feil = m; }); if (feil) innst({ felt, feil });
    } });
  const skjema = el.querySelector('.hj-skjema'), fot = el.querySelector('#hj-fot'), knapp = fot.querySelector('.btn'), hvem = el.querySelector('#hj-hvem'), feil = el.querySelector('#hj-feil'), felt = k => skjema.querySelector(`[data-k="${k}"]`);
  const si = (m, k) => { feil.hidden = !m; feil.innerHTML = m ? `${ikon('warn')}<span>${esc(m)}</span>` : ''; skjema.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid'); if (m && k) felt(k).setAttribute('aria-invalid', 'true'); };
  const oppdater = () => { if (aapent?.el === el) aapent.tegn(); };
  skjema.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.value === uten(k)) delete kladd.felt[k]; else kladd.felt[k] = e.target.value; fot.hidden = knapp.disabled = !endret().length; si(''); });
  skjema.addEventListener('change', e => { if (e.target.name !== 'hj-ant') return; if (e.target.value === verdi('antall')) delete kladd.felt.antall; else kladd.felt.antall = e.target.value; si(''); oppdater(); });
  skjema.addEventListener('focusout', () => setTimeout(oppdater, 0));
  skjema.addEventListener('submit', async e => {
    e.preventDefault(); if (knapp.disabled) return; let m = ''; knapp.disabled = true; el.dataset.lagrer = 1; const k = await lagreFelt(x => { m = x; }); delete el.dataset.lagrer;
    si(m, k); if (k) felt(k).focus(); else document.activeElement?.blur?.(); oppdater();
  });
  hvem.addEventListener('change', () => { const n = hvem.value.trim(); hvem.value = ''; if (n) { BL.setHvem(n); BL.say(`Denne telefonen brukes av ${BL.hvem}.`); } });
  hvem.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); hvem.blur(); } });
  el.addEventListener('click', e => { const b = e.target.closest('[data-navn]'); if (b) BL.setHvem(b.dataset.navn === BL.hvem ? '' : b.dataset.navn); });
  if (valg.feil) si(valg.feil, valg.felt); if (valg.felt && felt(valg.felt)) { felt(valg.felt).focus({ preventScroll: true }); felt(valg.felt).scrollIntoView({ block: 'center' }); }
}
ui.form('innst', innst);

 
const utsatt = {}; let senere = false, borte = -1e9;
const ikkeNaa = k => { try { utsatt[k] ??= +localStorage.getItem('bl-nei-' + k) || 0; } catch { utsatt[k] ??= 0; } return Math.abs(Date.now() - utsatt[k]) < 7 * DAY; };
const kortHTML = (k, tittel, tekst, resten) => `<section class="card hj-kort hj-kort--${k}" id="hj-kort-${k}" aria-labelledby="hj-kort-${k}-t"><h2 id="hj-kort-${k}-t">${tittel}</h2><p>${tekst}</p><button type="button" class="lenke" data-oppsett="nei" data-hva="${k}">Ikke nå</button>${resten}</section>`;
function oppsettKort() {
  if (!BL.live || BL.kanLagre === false) return '';      
  if (!BL.raa.fodt && !(BL.tvil && BL.raa.fodt2) && !ikkeNaa('start')) return kortHTML('start', 'Velkommen', `Når ${BL.tvil ? 'barna' : 'babyen'} er født, legger dere inn navn, fødsel og vekt her. Da regner appen ut alder, vaksiner og timer. Venter dere fortsatt, er det bare å se seg rundt.`, BL.tvil ? '<button type="button" class="btn hj-knapp" data-logg="innst">Fyll inn om barna</button>'
    : '<div class="hj-k-to"><button type="button" class="btn hj-knapp" data-logg="innst" data-antall="1">Ett barn</button><button type="button" class="btn hj-knapp" data-logg="innst" data-antall="2">Tvillinger</button></div>');
  if (!BL.hvem && !ikkeNaa('navn')) return kortHTML('navn', 'Hvem bruker denne telefonen?', 'Navnet står ved det du fører.',
    `<div class="hj-k-rad">${navnene().sort((a, b) => a.localeCompare(b, 'nb')).map(n => `<button type="button" class="chip" data-oppsett="navn" data-hva="${esc(n)}"><span>${esc(n)}</span></button>`).join('')}<form data-oppsett="skjema" novalidate><input class="felt" id="hj-k-navn" type="text" maxlength="20" autocomplete="given-name" enterkeyhint="done" aria-label="Navnet ditt" placeholder="Navnet ditt"><button class="btn hj-knapp">Lagre</button></form></div>`);
  return '';
}
BL.oppsett = { kort: oppsettKort };
function settNavn(n) {
  const foer = BL.hvem; kladd.hvem = ''; husk(); document.activeElement?.blur?.(); borte = performance.now(); BL.setHvem(n);
  if (BL.hvem) BL.say(`Denne telefonen brukes av ${BL.hvem}.`, () => BL.setHvem(foer));
}
function utsett(k) { if (k === 'navn') senere = true; utsatt[k] = Date.now(); try { localStorage.setItem('bl-nei-' + k, utsatt[k]); } catch {} borte = performance.now(); BL.fire('render'); }      
 
let iNavn = false; const navnFelt = () => document.getElementById('hj-k-navn');
function fyllNavn() {
  const f = navnFelt(); if (!f) { iNavn = false; return; } if (!f.value && kladd.hvem) f.value = kladd.hvem;
  if (iNavn && document.activeElement === document.body) { f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); }
}
document.addEventListener('focusin', e => { iNavn = e.target.id === 'hj-k-navn'; });
document.addEventListener('focusout', e => { if (e.target.id !== 'hj-k-navn') return; const naa = iNavn = {}; setTimeout(() => { if (iNavn === naa) iNavn = false; }); });
 
document.addEventListener('click', e => { if (e.detail && performance.now() - borte < 350 && !e.target.closest?.('.toast,dialog')) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('click', e => { const d = e.target.closest?.('button[data-oppsett]')?.dataset; if (d?.oppsett === 'navn') settNavn(d.hva); else if (d?.oppsett === 'nei') utsett(d.hva); });
document.addEventListener('submit', e => { if (e.target.dataset?.oppsett !== 'skjema') return; e.preventDefault(); const f = navnFelt(), n = f.value.trim(); if (n) settNavn(n); else f.focus(); });
document.addEventListener('input', e => { if (e.target.id === 'hj-k-navn') { kladd.hvem = e.target.value; husk(); } });

 
const skall = () => `<header class="view-top"><h1>Informasjon</h1><button type="button" class="rbtn" data-logg="innst" aria-label="Innstillinger">${ikon('set')}</button></header>
  ${nodHTML()}
  ${signHTML()}
  
  ${BL.vaks ? '<section id="hj-vaks" aria-labelledby="hj-vaks-t"><div class="sec"><h2 id="hj-vaks-t">Vaksiner og tilskudd</h2></div><div id="hj-vaks-inn"></div></section>' : ''}
  <div id="hj-draaper"><div class="sec"><h2 tabindex="-1">D-vitamin</h2><button type="button" class="lenke hj-mer" data-arket>Se mer</button></div><section class="card" id="hj-dr" aria-label="D-vitamin"></section></div>
  <div class="sec"><h2>Det som kommer</h2><span class="avt-to"><button type="button" class="lenke" data-logg="avtale" aria-label="Ny avtale">${ikon('plus')}Avtale</button><button type="button" class="lenke hj-mer" data-logg="kommer">Vis alle</button></span></div><div id="hj-kommer"></div>
  <div class="sec"><h2>Spørsmål til neste kontroll</h2><button type="button" class="lenke hj-mer hj-kontroll" data-logg="kontroll">Åpne kontroll</button></div>
  <section class="card hj-sporsmal" aria-label="Spørsmål til neste kontroll"><ul id="hj-spor" hidden></ul><form id="hj-spor-ny" novalidate><input id="hj-spor-t" maxlength="300" autocomplete="off" enterkeyhint="done" aria-label="Nytt spørsmål" placeholder="Skriv et spørsmål"><button class="hj-pluss" aria-label="Legg til">${ikon('plus')}</button></form><details class="hj-besvart" id="hj-besvart" hidden><summary data-f="besvart">Besvart<span class="num" id="hj-besvart-n"></span>${ikon('down')}</summary><ul id="hj-spor-f"></ul></details></section>
  <div id="hj-sugs" hidden><h3 class="hj-sug-t">Forslag</h3><div class="hj-sugs" id="hj-sug"></div></div>
  <section id="hj-tips" aria-labelledby="hj-tips-t"><div class="sec"><h2 id="hj-tips-t">Tips og triks</h2></div>
    <div class="pad"><div class="hj-sok">${ikon('search')}<input id="hj-sok" class="felt" type="search" autocomplete="off" autocapitalize="off" enterkeyhint="search" aria-label="Søk i alle råd" placeholder="Søk, for eksempel navle"><button type="button" id="hj-tom" class="hj-x" aria-label="Tøm søket" hidden>${ikon('close')}</button></div></div>
    <p class="vh" id="hj-antall" role="status"></p><div id="hj-treff" hidden></div><div id="hj-bla"><div class="hj-fliser" id="hj-fliser">${fliser()}</div><p class="hj-fotnote">${esc(BLI.TIPSINTRO)}</p></div></section>
  <div class="pad hj-kopi" id="hj-kopi"></div><p class="hj-fotnote" id="hj-privat">Filen inneholder opplysninger om barnet. Ikke del den med andre.</p>
  <p class="hj-fot"><b>Babyloggen ${esc(BL.VERSJON)}</b><br>Tegningene er laget for Babyloggen. Skrift: Google Sans Flex (OFL).</p>`;
 
function kopiHTML() {
  const t = BL.kopi?.sist?.() ?? (BL.I.kopi ? BL.ms(BL.I.kopi) : 0);
  return `<button type="button" class="card row row--card" data-logg="kopi">${ring('note', '--sleep')}<span class="row-main"><b>Sikkerhetskopi</b><span>${t > 0 ? `Sist lagret ${dato(t)}` : BL.live ? 'Ingen kopi er lagret ennå' : '<span class="vent"></span>'}</span></span>${ikon('next', 'row-go')}</button>`;
}

const trygt = f => { try { f(); } catch (e) { console.error(e); } };
const tegnDraaper = () => sett($('#hj-dr'), draaperHTML());
function tegn() { trygt(() => sett($('#hj-papir-inn'), BL.papir?.html())); trygt(() => sett($('#hj-vaks-inn'), venter() ? '' : BL.vaks?.html())); trygt(tegnDraaper); trygt(() => sett($('#hj-kommer'), kommerHTML())); trygt(tegnSporsmal); trygt(() => sett($('#hj-kopi'), kopiHTML())); trygt(() => { $('#hj-privat').textContent = `Filen inneholder opplysninger om ${BL.tvil ? 'barna' : 'barnet'}. Ikke del den med andre.`; }); trygt(fyllNavn); setTimeout(fyllNavn); trygt(tegnSok); trygt(() => aapent?.tegn()); }

function koble() {
  const sok = $('#hj-sok'), spor = $('#hj-spor-t'), nyttSok = v => { sok.value = kladd.sok = v; tegnSok(); };
  sok.addEventListener('input', () => { const var_ = kladd.sok.trim().length > 1; kladd.sok = sok.value; tegnSok(); if (!var_ && kladd.sok.trim().length > 1) $('#hj-tips').scrollIntoView({ block: 'start', behavior: rull() }); });
  sok.addEventListener('keydown', e => { if (e.key === 'Enter') sok.blur(); if (e.key === 'Escape') nyttSok(''); });
  spor.value = kladd.spor; spor.addEventListener('input', () => { kladd.spor = spor.value; husk(); });
  $('#hj-spor-ny').addEventListener('submit', async e => { e.preventDefault(); const s = spor.value; if (!s.trim()) return spor.focus(); if (await nyttSporsmal(s) && spor.value === s) { spor.value = kladd.spor = ''; husk(); } });
  rot.addEventListener('change', e => { if (e.target.dataset.hak) kryss(e.target.dataset.hak, e.target.checked); });
  rot.addEventListener('click', e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    if (d.dr) gi(d.dr); else if (d.ern) velgMest(d.ern); else if ('endre' in d) { endrer = true; tegnDraaper(); $('[data-ern].is-on').focus({ preventScroll: true }); }
    else if ('arket' in d) arket(); else if (d.kat) kategori(d.kat); else if (d.sign) signal(d.sign); else if (d.papir) BL.papir.aapne(d.papir); else if (d.sug) nyttSporsmal(d.sug);
    else if (d.besvar) svarArk(d.besvar); else if (d.kast) ui.ask('Kaste svaret?', 'Spørsmålet er slettet, og svaret du skrev, er ikke lagret.', 'Kast').then(ja => { if (ja) { glemSvar(d.kast); tegnSporsmal(); } });
    else if (d.fjern) { const q = BL.Q.find(x => x.id === d.fjern); if (q) fjern('sporsmal', q); }
    else if ('spor' in d) nyttSporsmal(stor(kladd.sok.trim())).then(ok => { if (ok) nyttSok(''); });
    else if (b.id === 'hj-tom') { nyttSok(''); sok.focus({ preventScroll: true }); }
  });
}
 
const APNE = { ring: () => ui.ring(), innst, kommer, arket, vaks: () => ui.logg('vaks') };
function hent() { const id = aapent?.id || '', tekst = Object.values(kladd).some(noe); return id || tekst ? { ...kladd, ark: id, fane: ui.fane === 'hjelp' } : undefined; }
function gjenopprett(s) {
  taImot(s); Object.assign(kladd, { sok: s.sok || '', tips: { ...s.tips }, felt: { ...s.felt } }); husk(); $('#hj-sok').value = kladd.sok; $('#hj-spor-t').value = kladd.spor; tegn(); if (s.fane) ui.tab('hjelp');
  const k = String(s.ark || ''); if (Object.hasOwn(APNE, k)) APNE[k](); else if (k.startsWith('tips-') && finnKat(k.slice(5))) kategori(k.slice(5)); else if (k.startsWith('svar-')) svarArk(k.slice(5)); else if (Object.hasOwn(KORT, k.replace('sign-', ''))) signal(k.replace('sign-', '')); else if (k.startsWith('papir-')) BL.papir?.aapne(k.slice(6));
}
BL.hjelp = { ord, boks, ark, sett, arket, datoHTML, naarOrd, kilderHTML };      
function start() {
  rot.innerHTML = skall(); koble(); BL.on('render', tegn); BL.on('tick', () => { trygt(fyllNavn); if (noe(kladd.sendt)) trygt(tegnSporsmal); }); tegn(); BL.hot('hjelp', hent, gjenopprett); lyttDeling();
  addEventListener('claude:export', e => { e.detail?.setRows?.('#hj-sign', Object.values(KORT).flatMap(K => [...kortTekst(K), ...(K.husk || []).map(t => 'Husk: ' + t)].map(t => ({ Gruppe: K.gn, Signal: K.navn, Tekst: t })))); e.detail?.setRows?.('#hj-papir', (BL.papir?.sok() || []).flatMap(p => p.linjer.map(t => ({ Gruppe: p.gruppe, Papir: p.navn, Tekst: t })))); e.detail?.setRows?.('#hj-fliser', BLI.TIPS.flatMap(([k, navn, tall, tekst, tips]) => [`${tall} ${tekst}`, ...tips, ...egne(k).map(t => 'Vårt tips: ' + t.txt)].map(t => ({ Tema: navn, Tips: t })))); });
}
trygt(start);
})();
