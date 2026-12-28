(() => {
'use strict';
const BL = window.BL, BLI = window.BLI, ui = BL.ui, { esc } = BL, { ikon, bilde } = ui, NB = '\u00a0', VX = ['syringe', '--diaper'], DR = ['dropper', '--health'];
const ring = ([b, farge]) => `<span class="ring ring--s" style="--hue:var(${farge})">${bilde(b)}</span>`, liten = s => s.charAt(0).toLowerCase() + s.slice(1);
const aar = t => new Date(t).getFullYear(), naer = t => aar(t) === aar(Date.now()) || dager(t) >= 0 && dager(t) < 300, medAar = (t, o) => BL.dato(t, o).replace(/\.$/, '').replace('. ', '.' + NB) + (naer(t) ? '' : ' ' + aar(t)), kort = t => medAar(t, { day: 'numeric', month: 'short' });
const uker = n => `${n} ${n === 1 ? 'uke' : 'uker'}`, alder = e => e.m ? `${e.m} måneder` : uker(e.d / 7), dager = t => BL.dagnr(t) - BL.dagnr(Date.now());
function besok() {
  const G = new Map();
  for (const v of BL.vaksiner()) { const { e } = v, a = alder(e); if (!G.has(a)) G.set(a, { a, nr: e.m ? e.m * 30.4 : e.d, hs: `hs-${e.m ? 'm' + e.m : 'd' + e.d}`, d: v.h.fra, l: [] }); G.get(a).l.push(v); }
  return [...G.values()];
}
const tilskudd = () => BL.DR.map(d => { const m = BL.drMnd(d.k), fra = BL.drStart(d) || 0; return { d, nr: d.dag, m, fra, til: fra && m ? BL.vedMnd(m) : 0 }; });
const avtale = g => { const h = g.l[0].h; return h.avt || h.hs || null; }, klokke = a => { const k = a && String(a.t).slice(11, 16); return k ? ` kl.${NB}${k}` : ''; };
function html() {
  if (!BL.live) return '<p class="pad soft">Loggen er ikke hentet. Datoene vises her når den er på plass.</p>';
  const G = besok(), T = tilskudd(), B = +(BL.grunn()?.B || 0), hode = (over, navn, under) => `<span class="vk-neste">${ring(VX)}<span class="row-main">${over ? `<span>${over}</span>` : ''}<b>${esc(navn)}</b><span>${under}</span></span>${ikon('next')}</span>`;
  if (!B) return `<button type="button" class="card vk" data-logg="vaks">${hode('', 'Ved 6 uker og 3, 5, 12 og 15 måneder', 'Legg inn fødselsdatoen, så står datoene her.')}</button>`;
  const neste = G.find(g => dager(g.d) >= 0 && !g.l[0].h.ok), a = neste && avtale(neste), slutt = Math.max(...G.map(g => g.d), ...T.map(t => t.til)), x = t => +(Math.max(0, Math.min(1, (t - B) / (slutt - B))) * 100).toFixed(2), naa = Date.now(), i = x(naa); let forrige = -99;
  const topp = neste ? hode('Neste vaksine', neste.l[0].e.t, `${a ? '' : 'Rundt '}${medAar(neste.d)}${klokke(a)}, ${BL.hjelp.naarOrd({ s: dager(neste.d), t: dager(neste.d) })}`) : hode('', 'Vaksinene til 15 måneder', 'Se datoene');
  const prikk = g => { const p = x(g.d), tett = p - forrige < 9; if (!tett) forrige = p; const d = new Date(g.d); return `<span class="vk-pkt${g.l[0].h.ok ? ' er-gitt' : ''}${g === neste ? ' er-neste' : ''}" style="left:${p}%"><i></i>${tett ? '' : `<b class="num">${d.getDate()}.</b><span>${BL.dato(d, { month: 'short' }).replace(/\.$/, '')}</span>`}</span>`; };
  const bane = t => { if (!t.fra) return ''; const p = x(t.fra), q = t.til ? x(t.til) : 100, har = Math.max(0, Math.min(100, (i - p) / (q - p) * 100)).toFixed(1); return `<span class="vk-bane" style="padding-left:${p}%"><span><b>${esc(t.d.navn)}</b> ${naar(t)}</span><i class="${t.til ? '' : 'er-aapen'}" style="width:${((q - p) / (100 - p) * 100).toFixed(2)}%;--har:${har}%"></i></span>`; };
  return `<button type="button" class="card vk" data-logg="vaks">${topp}<span class="vh">Vaksiner: ${G.map(g => `${g.a} ${medAar(g.d)}${g.l[0].h.ok ? ', gitt' : ''}`).join('. ')}.</span>
    <span class="vk-tid"><span class="vk-linje" aria-hidden="true" style="--har:${i}%">${naa < slutt ? `<span class="vk-idag${i < 8 ? ' er-forst' : i > 92 ? ' er-sist' : ''}" style="left:${i}%">I dag</span><i class="vk-naa" style="left:${i}%"></i>` : ''}${G.map(prikk).join('')}</span>${T.map(bane).join('')}</span></button>`;
}
const naar = t => { const start = dager(t.fra) > 0; return !t.til ? `fra ${kort(t.fra)}` : start ? `fra ${kort(t.fra)} til ${kort(t.til)}` : `til ${kort(t.til)}`; };
const knapp = (attr, navn, id, om) => `<button type="button" class="hend-tid" ${attr} data-f="${esc(id)}" aria-label="${navn}: ${esc(om)}">${navn}</button>`;
const endre = (a, om) => knapp(`data-rad="avtaler/${esc(a.id)}"`, 'Endre', 'e-' + a.id, om), sett = (id, om) => knapp(`data-tid="${esc(id)}"`, 'Sett tid', 't-' + id, om), gitt = h => knapp(`data-ferdig="${esc(h.id)}"`, 'Gitt', 'g-' + h.id, h.t);
const gjor = (l) => l.filter(Boolean).length ? `<div class="avt-gjor">${l.filter(Boolean).join('')}</div>` : '';
function vaksine({ e, h, senest }, g) {
  const navn = e.mot.replace(/\.$/, ''), linjer = [e.bcg || e.pre ? e.x : '', e.bcg || navn === e.t ? '' : `Beskytter mot ${liten(e.mot)}`, e.gis, h.ok ? '' : senest ? `Rotavirus gis senest ${medAar(senest)}, ved ${uker(e.inn / 7)}.` : e.inn ? `Rotavirus gis senest ved ${uker(e.inn / 7)}.` : '', e.bcg && h.fra && !h.avt ? 'Gjelder den dere, så sett tid. Da kommer den i kalenderen også.' : ''].filter(Boolean);
  const klar = h.fra && dager(h.fra) <= 0, egen = e.bcg && h.avt, naarEgen = egen && !h.ok ? `<p class="avt-sted">${medAar(h.fra)}${klokke(h.avt)}</p>` : '', a = e === g.l[0].e ? avtale(g) : null;
  const knapper = h.ok ? [endre(h.avt, e.t)] : [klar && gitt(h), e === g.l[0].e ? g.d && (a ? endre(a, `besøket ved ${g.a}`) : sett(g.hs, `helsestasjonen ved ${g.a}`)) : e.bcg && h.fra && (egen ? endre(h.avt, e.t) : sett(h.id, e.t))];
  return `<div class="vk-v"><h3>${esc(e.t)}</h3>${h.ok ? `<p class="vk-ok">${ikon('check')}Gitt ${medAar(h.fra)}</p>` : naarEgen}${linjer.map(t => `<p>${esc(t)}</p>`).join('')}${gjor(knapper)}</div>`;
}
function arkHTML() {
  if (!BL.live) return `<p class="merk">${ikon('info')}<span>Loggen er ikke hentet. Datoene vises her når den er på plass.</span></p>`;
  const { datoHTML, naarOrd, kilderHTML } = BL.hjelp, har = !!BL.grunn(); let forrige = aar(Date.now());
  const dato = t => { if (!har) return ''; const s = dager(t); return datoHTML({ d: new Date(t), e: new Date(t), s, t: s }); }, om = t => har && dager(t) >= 0 && dager(t) < 70 ? `, ${naarOrd({ s: dager(t), t: dager(t) })}` : '';
  const punkt = (t, art, slag, inni) => { const y = t && aar(t), nytt = har && y !== forrige; if (nytt) forrige = y; return `${nytt ? `<li class="hj-aar num">${y}</li>` : ''}<li class="hj-pkt${har ? '' : ' vk-uten'}">${dato(t)}${ring(art)}<div><p class="hj-slag">${slag}</p>${inni}</div></li>`; };
  const rader = [...tilskudd().map(t => ({ nr: t.nr, t: t.fra, h: () => punkt(t.fra, DR, uker(t.nr / 7) + om(t.fra), `<h3>${esc(t.d.navn)}</h3><p>Hver dag${t.m ? ` til babyen er ${t.m} måneder${t.til ? `, ${medAar(t.til)}` : ''}` : ''}.${t.m === 6 && BLI.PAPIR?.[t.d.k]?.lenger ? ' ' + esc(BLI.PAPIR[t.d.k].lenger) : ''}</p>`) })),
    ...besok().map(g => ({ nr: g.nr, t: g.d, h: () => punkt(g.d, VX, `${g.a}${om(g.d)}${klokke(avtale(g))}`, g.l.map(v => vaksine(v, g)).join('')) }))].sort((p, q) => p.t - q.t || p.nr - q.nr);
  return `${har ? '' : `<p class="merk">${ikon('info')}<span>Legg inn fødselsdatoen under «${BL.omArket()}», så står datoene her.</span></p><button type="button" class="btn btn--main hj-luft vk-om" data-logg="innst">Åpne «${BL.omArket()}»</button>`}
    <p class="hj-ingress">Datoene regnes fra fødselsdatoen, også når babyen kom for tidlig. Helsestasjonen setter de nøyaktige timene.</p><ol class="hj-plan">${rader.map(r => r.h()).join('')}</ol>${kilderHTML(BLI.VSRC)}`;
}
ui.form('vaks', () => { BL.hjelp.ark({ id: 'vaks', title: 'Vaksiner og tilskudd', body: '<div class="sheet-body" id="vk-ark"></div>', tegn: el => BL.hjelp.sett(el.querySelector('#vk-ark'), arkHTML()) }); });
const sok = () => [...besok().flatMap(g => g.l.map(({ e }) => `${g.a}${g.d ? `, ${medAar(g.d)}` : ''}: ${e.t}. ${e.bcg || e.pre ? e.x + ' ' : ''}Beskytter mot ${liten(e.mot)} ${e.gis}`)), ...tilskudd().map(t => `${t.d.navn}: fra ${uker(t.nr / 7)}${t.m ? ` til ${t.m} måneder` : ''}${t.fra ? `, ${naar(t)}` : ''}.`)];
BL.vaks = { html, sok };
})();
