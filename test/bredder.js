/* Tvillingloggen får plass på små skjermer.   GML=<mappe med forrige utgave> node bredder.js 320 [a|b]   (320, 375, 390 eller 393. a er de tre første loggene, b er resten)
   Det trangt() alt fant i forrige utgave med ett barn, på samme skjema, regnes ikke som nytt. Skjermbilder: <tmp>/babylogg-test/ */
const path = require('path'), { aapne, tvilling, alene, UT } = require('./rigg');
const BREDDE = +process.argv[2]; if (![320, 375, 390, 393].includes(BREDDE)) { console.error('Bruk: node bredder.js 320|375|390|393'); process.exit(2); }
const HOYDE = { 320: 568, 375: 667, 390: 844, 393: 852 }[BREDDE];
/* begge skal spise: ingen mat de siste fire timene, og samme plan */
const sultne = () => { const l = tvilling({ barn: { start2: '00:15', mlm2: 60 } }); for (const [k, r] of Object.entries(l)) if (r.k === 'mat' && r.t > '2027-02-10T14:40') delete l[k]; return l; };
const LOGGER = { 'Ella og Jonas': () => tvilling(), 'Alexander og Maximilian': () => tvilling({ navn: ['Alexander', 'Maximilian'] }), 'Emma og Emil': () => tvilling({ navn: ['Emma', 'Emil'] }), 'uten navn': () => tvilling({ navn: ['', ''] }), 'begge skal spise': sultne };
const FANER = [['idag', f => BL.ui.tab('idag')], ['kalender måned', () => { BL.ui.tab('kalender'); document.querySelector('[name=kal-del][value=mnd]').click(); }], ['kalender uke for uke', () => { BL.ui.tab('kalender'); document.querySelector('[name=kal-del][value=uker]').click(); }],
  ['rapport dag', () => BL.rapport.vis('dag')], ['rapport uke', () => BL.rapport.vis('uke')], ['rapport måned', () => BL.rapport.vis('mnd')], ['kurver', () => BL.ui.tab('utvikling')], ['søvn', () => BL.ui.tab('sovn')], ['informasjon', () => BL.ui.tab('hjelp')]];
const ARK = ['mat', 'bleie', 'vekt', 'temp', 'sovn', 'sovnto', 'notat', 'dr', 'prove', 'hud', 'pump', 'avtale', 'mer', 'kontroll', 'kopi', 'innst', 'vaks'];
let feil = 0; const si = (ok, n, x = []) => { feil += !ok; console.log((ok ? 'ok    ' : 'FEIL  ') + n); for (const l of x.slice(0, 12)) console.log('        ' + l); };
const nokkel = f => f.split(' «')[0].replace(/\d+/g, '#').replace(/\.(is-[a-z]+|er-[a-z]+)/g, '');
/* tekst som klippes uten «…», og ark eller linje som kan dras sideveis */
const klipt = () => {
  const ut = [], navn = e => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).replace(/ /g, '.')} «${e.textContent.trim().slice(0, 30)}»`, syn = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden'; };
  for (const e of document.querySelectorAll('[class*="tv-"], [class*="tv-"] *, .top-id *, .tabs-in *')) { const s = getComputedStyle(e); if (!syn(e) || e.closest('.vh,.sky') || e.scrollWidth <= e.clientWidth + 1 || !e.clientWidth || !e.textContent.trim() || s.overflowX === 'visible' || s.textOverflow === 'ellipsis') continue; ut.push('klippet uten «…»: ' + navn(e)); }
  for (const e of document.querySelectorAll('#sheet[open], .tv-linje, .lg-skjema')) if (syn(e) && e.scrollWidth > e.clientWidth + 1) ut.push(`ruller sideveis (${e.scrollWidth} på ${e.clientWidth}): ` + navn(e).split(' «')[0]);
  /* pillen i et valg skal stå bak det som er valgt */
  for (const e of document.querySelectorAll('#sheet[open] .seg')) { const i = [...e.querySelectorAll('input[type=radio]')].findIndex(x => x.checked), v = getComputedStyle(e).getPropertyValue('--i').trim(); if (syn(e) && i >= 0 && v !== '' && +v !== i && e.querySelector('.seg-thumb')?.offsetParent) ut.push(`pillen står på valg ${+v + 1}, valgt er ${i + 1}: ` + navn(e).split(' «')[0]); }
  scrollTo(50, scrollY); if (scrollX) ut.push('siden ruller sideveis'); scrollTo(0, scrollY);
  return ut;
};
async function gjennom(logg, f, rot, merke) {
  const r = await aapne({ rot, logg, bredde: BREDDE, hoyde: HOYDE }), vent = n => r.p.waitForTimeout(n);
  const se = async navn => { await f(navn, [...await r.trangt(), ...await r.ev(klipt)]); if (merke && ['idag', 'ark mat', 'ark bleie', 'kalender måned', 'ark innst'].includes(navn)) await r.p.screenshot({ path: path.join(UT, `${BREDDE}-${merke}-${navn.replace(/ /g, '-')}.png`) }); };
  for (const [navn, g] of FANER) { await r.ev(g); await vent(200); await se(navn); }
  await r.ev(() => BL.ui.tab('idag'));
  for (const k of ARK) { const paa = await r.ev(k => { if (k === 'sovnto' && !BL.tvil) return false; BL.ui.logg(k); return !!BL.ui.ark; }, k); if (!paa) continue; await vent(300); await se('ark ' + k); await r.ev(() => { for (let i = 0; i < 4 && BL.ui.ark; i++) BL.ui.lukk(); }); await vent(60); }
  await f('konsollen', r.feil); await r.slutt();
}
(async () => {
  const fra = {}, gml = process.env.GML;
  if (gml) await gjennom(alene(1, 'Alexander'), (navn, l) => { fra[navn] = new Set(l.map(nokkel)); }, gml); else console.log('      GML er ikke satt: alt som trangt() finner, telles');
  for (const [merke, logg] of Object.entries(LOGGER).slice(process.argv[3] === 'b' ? 3 : 0, process.argv[3] === 'a' ? 3 : undefined)) {
    const funn = new Map(); await gjennom(logg(), (navn, l) => { for (const x of l) if (!fra[navn]?.has(nokkel(x))) funn.set(x, [...funn.get(x) || [], navn]); }, undefined, merke.replace(/ /g, '-'));
    si(!funn.size, `${BREDDE} px, ${merke}`, [...funn].map(([x, h]) => `${x}  (${h.slice(0, 3).join(', ')}${h.length > 3 ? ` og ${h.length - 3} til` : ''})`));
  }
  console.log(feil ? feil + ' FEIL' : 'alt i orden'); process.exit(feil ? 1 : 0);
})().catch(e => { console.error('STOPPET', e.message.slice(0, 600)); process.exit(1); });
