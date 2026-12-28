(() => {
'use strict';
const BL = window.BL, BLI = window.BLI, { DAY, H, ms } = BL;
const SLAG = { hs: ['Helsestasjon', 'stetho', '--sleep'], vx: ['Vaksine', 'syringe', '--diaper'], dr: ['Dråper', 'dropper', '--health'], ut: ['Utvikling', 'star', '--pump'], term: ['Korrigert alder', 'calendar', '--milk'], sp: ['Å spørre om', 'note', '--late'],
  sy: ['Sykehus', 'thermo', '--health'], be: ['Besøk', 'mugs', '--milk'], mp: ['Øyeblikk', 'heart', '--pump'], an: ['Avtale', 'calendar', '--milk'] };
const dag = (t, n = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
const mnd = (t, m) => { const d = new Date(t), y = d.getFullYear(), k = d.getMonth() + m; return new Date(y, k, Math.min(d.getDate(), new Date(y, k + 1, 0).getDate())); };
const nr = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
function grunn() { const f = BL.I.fodt ? BL.D(BL.I.fodt) : null; if (!f || isNaN(f)) return null; const B = dag(f), s = BL.svang() || { dager: 280, igjen: 0, sikker: false }; return { B, T: dag(B, s.igjen), uker: s.igjen / 7, ...s }; }
const planId = e => [e.k, e.term ? 'term' : e.cd != null ? 'cd' + e.cd : e.cm != null ? 'cm' + e.cm : e.m != null ? 'm' + e.m : 'd' + (Array.isArray(e.d) ? e.d[0] : e.d), ...(e.pre ? ['pre'] : []), ...(e.bcg ? ['bcg'] : [])].join('-');
const dagAv = a => +dag(+BL.D(String(a.t).slice(0, 10)));
const dagFor = (e, g) => e.term ? g.T : e.cd != null ? dag(g.T, e.cd) : e.cm != null ? mnd(g.T, e.cm) : e.m != null ? mnd(g.B, e.m) : dag(g.B, Array.isArray(e.d) ? e.d[0] : e.d);
let liste = null, forNoen = [], minne = new Map(), dens = 1, de = {};
const ditt = () => { if (dens === BL.barn) return; de[dens] = [liste, forNoen, minne]; [liste, forNoen, minne] = de[dens = BL.barn] || [null, [], new Map()]; };
function hendelser() {
  ditt(); if (liste) return liste; forNoen = []; const g = grunn(), o = [], satt = new Map(), egne = [];
  for (const a of BL.A) { if (!isFinite(dagAv(a))) continue; if (a.plan && !satt.has(a.plan)) satt.set(a.plan, a); else egne.push(a); }
  const timer = new Map(satt);
  const kl = a => String(a.t).slice(11, 16), av = (a, id, k, t, x, e) => { const d = dagAv(a); return { id, k, t, x, a: e?.a, fra: d, til: d, kl: kl(a), avt: a, plan: !!e, ok: !!a.ok }; };
  if (g) for (const e of BLI.PLAN) {
    if (e.term && !g.uker || e.pre && !(g.dager < 224)) continue; const id = planId(e), a = satt.get(id), x = e.term && g.sikker ? 'Korrigert alder regnes herfra.' : e.x; if (a) { satt.delete(id); o.push(av(a, id, e.k, a.navn || e.t, x, e)); continue; }
    const hs = e.k === 'vx' && timer.get(id.replace(/^vx(-[dm]\d+).*$/, 'hs$1')) || null, spenn = Array.isArray(e.d), d = hs ? dagAv(hs) : +dagFor(e, g);
    (e.bcg ? forNoen : o).push({ id, k: e.k, t: e.t, x, a: e.a, fra: d, til: spenn ? +dag(g.B, e.d[1]) : d, kl: '', avt: null, plan: true, ok: false, ...(hs ? { hs } : {}) });
  }
  for (const a of [...satt.values(), ...egne]) o.push(av(a, 'avtaler/' + a.id, SLAG[a.k] ? a.k : 'an', a.navn || (SLAG[a.k] || SLAG.an)[0], a.txt || ''));
  return liste = o.sort((p, q) => p.fra - q.fra || p.til - q.til || (p.kl || '99') .localeCompare(q.kl || '99'));
}
function vaksiner() {
  const g = grunn(), H = new Map([...hendelser(), ...forNoen].map(h => [h.id, h]));
  return BLI.PLAN.filter(e => e.k === 'vx' && !(e.pre && !(g?.dager < 224))).map(e => { const id = planId(e); return { e, h: H.get(id) || { id, k: e.k, t: e.t, x: e.x, fra: 0, til: 0, kl: '', avt: null, plan: true, ok: false }, dag: g ? +dagFor(e, g) : 0, senest: g && e.inn ? +dag(g.B, e.inn) : 0 }; });
}
const vedMnd = m => { const g = grunn(); return g ? +mnd(g.B, m) : 0; };
const paaDag = t => { const d = +dag(t); return hendelser().filter(h => h.fra <= d && d <= h.til); };
function alderVed(t) { const g = grunn(); if (!g) return null; const d = nr(t) - nr(g.B), k = d - g.igjen, s = g.dager + d; return { d, uke: Math.floor(d / 7), dag: ((d % 7) + 7) % 7, sv: g.uker && k < 0 && d >= 0 ? [Math.floor(s / 7), s % 7] : null, korr: g.uker && k >= 0 ? Math.floor(k / 7) : null }; }
const fl = (n, en, fler) => `${n} ${n === 1 ? en : fler}`;
const alderOrd = t => { const a = alderVed(t); return !a || a.d < 0 ? '' : a.d === 0 ? 'fødselsdagen' : a.d < 14 ? fl(a.d, 'dag', 'dager') + ' gammel' : `${a.uke} uker${a.dag ? ' og ' + fl(a.dag, 'dag', 'dager') : ''} gammel`; };
const korrOrd = t => { const a = alderVed(t); return a?.sv ? `tilsvarer uke ${a.sv[0]}+${a.sv[1]}` : a?.korr != null ? `korrigert alder ${fl(a.korr, 'uke', 'uker')}` : ''; };
function summer(a, b, n) {
  const inne = e => { const x = ms(e.t); return x >= a && x < b; }, rader = BL.alle().filter(e => inne(e) || (e.k === 'sovn' && ms(e.t) < a && ms(e.slutt) > a)), v = k => rader.filter(e => e.k === k);
  return { a, b, r: BL.sum(a - 1, b - 1), bmin: rader.reduce((s, e) => s + (e.k === 'mat' && e.mate === 'bryst' ? +e.min || 0 : 0), 0), s: n > a ? BL.sovn.total(a, n) : 0, hud: n > a ? BL.hud.total(a, n) : 0, vekt: rader.filter(e => e.g != null), temp: v('temp'), dr: v('dr'), notat: v('notat'), rader, noe: rader.length > 0 };
}
function dagen(t) { ditt(); const a = +dag(t); let d = minne.get(a); if (d) return d; const b = +dag(a, 1); d = summer(a, b, Math.min(b, Date.now() + 6e4)); minne.set(a, d); return d; }
const siste24 = (naa = Date.now()) => summer(naa - 24 * H + 1, naa + 6e4 + 1, naa);
const FAAR_TIME = ['hs', 'vx', 'sy'];
/* en avtale kan krysses av fra den dagen den står på. En milepæl er ikke noe å bli ferdig med */
const kanKrysses = h => !!h?.avt && !h.ok && h.avt.k !== 'mp' && h.fra <= +dag(Date.now());
const kryssAttr = h => `data-ferdig="avtaler/${BL.esc(h.avt.id)}" aria-label="Ferdig med: ${BL.esc(h.t)}"`;
function hendelseRad(h, { dato = false, paa = 0, tekst: medTekst = true } = {}) {
  const [navn, b, farge] = SLAG[h.k], { esc } = BL, spenn = h.til > h.fra, o = { day: 'numeric', month: 'short' }, dt = t => BL.dato(t, o).replace(/\.$/, ''), naar = [dato ? spenn ? `${new Date(h.fra).getMonth() === new Date(h.til).getMonth() ? new Date(h.fra).getDate() + '.' : dt(h.fra)}–${dt(h.til)}` : (h.avt || h.hs || !FAAR_TIME.includes(h.k) ? '' : 'rundt ') + dt(h.fra) : '', h.kl ? 'kl. ' + h.kl : ''].filter(Boolean).join(' ');
  const under = [navn !== h.t && h.k !== 'sp' ? navn : '', naar, h.avt?.sted || ''].filter(Boolean).map(esc).join(', '), tekst = medTekst ? h.avt?.txt || (h.plan ? h.x : '') : '';
  const inni = `<span class="ring ring--s">${BL.ui.bilde(b)}</span><span class="row-main"><b>${esc(h.t)}</b>${under ? `<span>${under}</span>` : ''}${tekst ? `<span>${esc(tekst)}</span>` : ''}</span>`, st = ` style="--hue:var(${farge})"`;
  if (kanKrysses(h)) return `<li class="hend-k"><button type="button" class="row" data-rad="avtaler/${esc(h.avt.id)}"${st}>${inni}</button><button type="button" class="hend-tid" ${kryssAttr(h)}>Ferdig</button></li>`;
  if (h.avt) return `<li><button type="button" class="row" data-rad="avtaler/${esc(h.avt.id)}"${st}>${inni}${h.ok ? `<span class="hend-ok">${BL.ui.ikon('check')}Ferdig</span>` : BL.ui.ikon('next', 'row-go')}</button></li>`;
  if (h.k === 'sp') return `<li><div class="row"${st}>${inni}<button type="button" class="hend-tid" data-ferdig="${h.id}" aria-label="Ferdig med: ${esc(h.t)}">Ferdig</button></div></li>`;
  if (FAAR_TIME.includes(h.k) && !h.hs) return `<li><button type="button" class="row" data-tid="${h.id}"${paa ? ` data-dag="${BL.loc(paa).slice(0, 10)}"` : ''}${st}>${inni}<span class="hend-tid">Sett tid</span></button></li>`;
  if (h.k === 'dr') return `<li><button type="button" class="row" data-logg="dr"${st}>${inni}${BL.ui.ikon('next', 'row-go')}</button></li>`;
  return `<li><div class="row"${st}>${inni}</div></li>`;
}
const finn = id => hendelser().find(h => h.id === id) || forNoen.find(h => h.id === id);
const settTid = (id, paa) => { const h = finn(id), d = paa ? +dag(+BL.D(paa)) : 0; if (h) BL.ui.logg('avtale', { plan: h.id, k: h.k, navn: h.t, t: BL.loc(d >= h.fra && d <= h.til ? d : Math.max(h.fra, +dag(Date.now()))).slice(0, 10) }); };
let jobb = false;
async function ferdig(id) {
  const a = /^avtaler\//.test(id) && BL.finn(id), h = a ? { avt: a, ok: !!a.ok } : finn(id), gml = h?.avt && BL.strip(h.avt); if (!h || h.ok || jobb || !BL.klar()) return; jobb = true;
  try { if (gml) await BL.endre('avtaler/' + h.avt.id, { ...gml, ok: true }, 'Krysset av.', gml); else await BL.add({ t: BL.loc(h.hs ? h.fra : Date.now()).slice(0, 10), k: h.k, navn: h.t, plan: h.id, ok: true }, 'Krysset av.', 'avtaler'); } finally { jobb = false; }
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-tid],[data-ferdig]'); if (b) b.dataset.tid ? settTid(b.dataset.tid, b.dataset.dag) : ferdig(b.dataset.ferdig); });
const ukeTips = n => (BLI.UKE || []).filter(([a, b]) => a <= n && n <= b).map(([, , k, i]) => { const t = BLI.TIPS.find(t => t[0] === k); return t && t[4]?.[i] ? { k, tittel: t[1], tekst: t[4][i] } : null; }).filter(Boolean);
const KONTROLL = /kontroll|vei(e|ing)|vekt|samtale|helsestasjon|lege|sykehus|avdeling|poliklin|barsel|jordmor|vaksine|temp|undersøk/i;
const erKontroll = h => !!h?.avt && (['hs', 'vx', 'sy'].includes(h.k) || h.k === 'an' && KONTROLL.test(`${h.t} ${h.avt.txt || ''}`));
const naarStarter = h => h.kl ? ms(BL.loc(h.fra).slice(0, 11) + h.kl) : h.fra;
const kontrollNaa = (naa = Date.now()) => hendelser().find(h => { if (h.ok || !erKontroll(h)) return false; const t = naarStarter(h); return h.kl ? t > naa - 4 * H && t <= naa + 24 * H : t <= naa + 6 * H && naa < +dag(t, 1); }) || null;
const MND = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'], E = '(?!\\s*(?:ml|mm|cm|gram|g|mg|kg|min|timer|t|stk|dager|grader|°|%)(?![a-zæøå]))', smaa = m => m[1] < 10 && m[2] < 10;
const DATOER = [[/(20\d\d)-(\d\d)-(\d\d)(?!\d)/g, m => [m[3], m[2], m[1], 0]],
  [/(\d{1,2})\.\s?(\d{1,2})\.(?:(\d\d)|\s?(20\d\d))(?!\d|[:.]\d)/g, m => [m[1], m[2], m[4] || '20' + m[3], 0]],
  [/(\d{1,2})\.?\s?(jan(?:uar)?|feb(?:ruar)?|mars?|apr(?:il)?|mai|juni?|juli?|aug(?:ust)?|sept?(?:ember)?|okt(?:ober)?|nov(?:ember)?|des(?:ember)?)(?![a-zæøå])\.?(?:\s?(20\d\d))?/gi, m => [m[1], 1 + MND.indexOf(m[2].slice(0, 3).toLowerCase()), m[3], 0]],
  [new RegExp(`(\\d{1,2})/(\\d{1,2})(?:[-/.](20\\d\\d|\\d\\d))?(?![\\d/])${E}`, 'gi'), m => [m[1], m[2], m[3] && (m[3].length === 2 ? '20' + m[3] : m[3]), m[3] ? 0 : smaa(m) ? 2 : 1]],
  [new RegExp(`(\\d{1,2})\\.\\s?(\\d{1,2})(\\.?)(?![\\d,:]|\\.\\d)${E}`, 'gi'), m => [m[1], m[2], 0, !smaa(m) ? 1 : 2]]];
const INNI = /[\d.,\/-]$|(?:kl\.?|klokken|klokka)\s*$/i, TIME = /kontroll|avtale|time[nr]?(?![a-zæøå])|møte|besøk|helsestasjon|lege|sykehus|poliklin|jordmor|vaksine|samtale|undersøk/i, MAAL = /\d\s*(?:ml|g|kg|mm|cm|grader|°)|temp|flaske|kopp|tablett/i;
const TID = /^[\s,(–-]*(?:kl\.?|klokken|klokka)?\s*(\d{1,2})[:.](\d\d)(?![\d.]*\d)/i, KL = /(?:kl\.?|klokken|klokka)\s*(\d{1,2})(?:[:.](\d\d))?(?!\d)/i, HER = '\u0001';
function datoITekst(txt, skrevet = Date.now()) {
  const s = String(txt ?? ''), d0 = +dag(skrevet), aar0 = new Date(skrevet).getFullYear(), ord = TIME.test(s) || KONTROLL.test(s) || /(^|\s)(den|kl\.?)\s*\d/i.test(s), trygg = TIME.test(s) && !MAAL.test(s), funn = [];
  for (const [re, les] of DATOER) { re.lastIndex = 0; for (let m; (m = re.exec(s));) {
    const til = m.index + m[0].length; if (INNI.test(s.slice(Math.max(0, m.index - 12), m.index))) { re.lastIndex = m.index + 1; continue; }
    if (funn.some(f => m.index < f.til && til > f.fra)) continue; const [d, mn, a, usikker] = les(m).map(v => +v || 0); if (usikker === 1 && !ord || usikker === 2 && !trygg) continue;
    const lag = y => { const t = new Date(y, mn - 1, d); return mn >= 1 && mn <= 12 && t.getMonth() === mn - 1 && t.getDate() === d ? +t : NaN; }; let t = lag(a || aar0); if (!a && !(t >= d0)) t = lag(aar0 + 1);
    if (isFinite(t) && t <= +dag(skrevet, a ? 731 : 183)) funn.push({ fra: m.index, til, t });
  } }
  funn.sort((a, b) => a.fra - b.fra);
  for (const [i, f] of funn.entries()) {
    const a0 = s.lastIndexOf('\n', f.fra) + 1, z0 = s.indexOf('\n', f.til), a = Math.max(a0, funn[i - 1]?.til || 0), z = Math.min(z0 < 0 ? s.length : z0, funn[i + 1]?.fra ?? s.length), foer = s.slice(a, f.fra), etter = s.slice(f.til, z);
    let kl = '', bort = null; for (const [m, fra] of [[TID.exec(etter), f.til], [KL.exec(etter.slice(0, 40)), f.til], [KL.exec(foer), a]]) if (m && +m[1] < 24 && +(m[2] || 0) < 60) { kl = `${m[1].padStart(2, '0')}:${m[2] || '00'}`; bort = [fra + m.index, fra + m.index + m[0].length]; break; }
    if (f.t < d0 || f.t === d0 && !(kl && ms(BL.loc(f.t).slice(0, 11) + kl) > skrevet)) continue;
    const bit = (x, y) => bort && bort[0] >= x && bort[1] <= y ? s.slice(x, bort[0]) + ' ' + s.slice(bort[1], y) : s.slice(x, y);
    const setn = (bit(a0, f.fra) + HER + bit(f.til, z0 < 0 ? s.length : z0)).split(/[.!?]\s+/), her = setn.find(x => x.includes(HER)) || '', noe = x => /[a-zæøå]{2}/i.test(x.replace(HER, ''));
    let navn = (noe(her) ? her : setn.find(noe) || '').replace(HER, ' ').replace(/\s+/g, ' ').replace(/\(\s*\)/g, '');
    for (let g = null; g !== navn;) { g = navn; navn = navn.replace(/^[\s,.:;–-]+|[\s,.:;–-]+$/g, '').replace(/(^|\s)(?:den|på|til|kl|klokken|klokka|fra|i|er|blir|dato|(?:man|tirs|ons|tors|fre|lør|søn)dag)$/i, '').replace(/^(?:den|kl|dato|(?:man|tirs|ons|tors|fre|lør|søn)dag)(?=\s|$)/i, ''); }
    return { dag: f.t, kl, t: BL.loc(f.t).slice(0, 10) + (kl ? 'T' + kl : ''), navn };
  }
  return null;
}
const slagAv = s => /vaksine/i.test(s) ? 'vx' : /helsestasjon/i.test(s) ? 'hs' : /sykehus|avdeling|poliklin|barsel|legevakt/i.test(s) ? 'sy' : /besøk/i.test(s) ? 'be' : 'an';
function notatAvtale(e) { const d = datoITekst(e?.txt, ms(e?.t) || Date.now()); if (!d) return null; const k = slagAv(e.txt); return { t: d.t, k, navn: d.navn ? (d.navn.charAt(0).toUpperCase() + d.navn.slice(1)).slice(0, 60).trim() : SLAG[k][0], dag: d.dag, kl: d.kl }; }
const ND = 'bl-nd', borte = () => { try { const l = JSON.parse(localStorage.getItem(ND) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
const notatFerdig = key => { try { localStorage.setItem(ND, JSON.stringify([...borte().filter(k => k !== key), key].slice(-60))); } catch {} BL.fire('render'); };
function notatForslag(naa = Date.now()) {
  const nei = new Set(borte()), i0 = +dag(naa), fra = +dag(naa, -60), har = new Set(BL.A.map(dagAv)), o = [];
  for (const e of BL.alle()) { const t = ms(e.t); if (!(t >= fra)) break; if (!String(e.txt || '').trim() || nei.has(e.key)) continue; const a = notatAvtale(e); if (a && a.dag >= i0 && !(a.kl && ms(a.t) < naa) && !har.has(a.dag)) o.push({ key: e.key, txt: String(e.txt).trim(), ...a }); }
  return o.sort((a, b) => a.dag - b.dag);
}
BL.on('render', () => { liste = null; minne = new Map(); de = {}; }); BL.on('tick', () => { minne = new Map(); for (const n in de) de[n][2] = new Map(); });
Object.assign(BL, { siste24, SLAG, dag, mnd, dagnr: nr, grunn, hendelser, vaksiner, vedMnd, paaDag, alderVed, alderOrd, korrOrd, dagen, hendelseRad, kanKrysses, kryssAttr, settTid, ukeTips, erKontroll, naarStarter, kontrollNaa, datoITekst, notatAvtale, notatForslag, notatFerdig });
})();
