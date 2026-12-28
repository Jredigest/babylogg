(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { M: MIN, H, esc } = BL, NB = '\u00a0', MATE = BL.OPT.mate;
const LS = n => n === 2 ? 'bl-bryst2' : 'bl-bryst', MAALTID = 45 * MIN, URE = { 1: null, 2: null }, uret = () => URE[BL.barn]; let slag;
for (const n of [1, 2]) try { const u = JSON.parse(localStorage.getItem(LS(n)) || 'null'); if (u && isFinite(u.v) && isFinite(u.h)) URE[n] = u; } catch {}
const sek = k => { const u = uret(); return u ? u[k] + (u.side === k ? Math.max(0, Date.now() - u.tikk) / 1000 : 0) : 0; }, iAlt = () => sek('v') + sek('h');
const klokke = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p = n => String(n).padStart(2, '0'); return (h ? h + ':' : '') + p(m) + ':' + p(s % 60); };
function settUr(u) { const n = BL.barn; URE[n] = u; try { if (u) localStorage.setItem(LS(n), JSON.stringify(u)); else localStorage.removeItem(LS(n)); } catch {} gang(); BL.fire('bryst'); }
function gang() { clearInterval(slag); if (URE[1]?.side || URE[2]?.side) slag = setInterval(tikk, 1000); }
function tikk() { const k = document.getElementById('id-bryst'); if (k) k.textContent = klokke(iAlt()); if (BL.tvil) for (const e of document.querySelectorAll('[data-ur]')) { const t = BL.som(+e.dataset.ur, () => klokke(iAlt())); if (e.textContent !== t) e.textContent = t; } if (apenB() && B.mate === 'bryst') malBrystB(); if (apen() && S.mate === 'bryst' && !S.key) malBryst(); }
const pause = () => uret() && !uret().side ? Date.now() - uret().tikk : 0;
const utgatt = () => !!uret() && iAlt() < 60 && pause() > MAALTID;
function trykk(k) {
  const n = BL.barn, g = uret(), naa = Date.now(), nytt = !g || pause() > MAALTID, v = nytt ? 0 : sek('v'), h = nytt ? 0 : sek('h');
  settUr({ v, h, side: !nytt && g.side === k ? null : k, tikk: naa, t0: nytt ? naa : g.t0 });
  if (nytt && g && g.v + g.h >= 60) ui.toast(`Klokken begynte på nytt. Ammingen ${BL.nar(g.t0)} (${BL.dur((g.v + g.h) * 1000)}) er ikke lagret.`, () => leggTilbake(g, g, n));
}
function leggTilbake(g, sum, n) { BL.som(n, () => { const u = uret(); settUr(u ? { v: sek('v') + sum.v, h: sek('h') + sum.h, side: u.side, tikk: Date.now(), t0: g.t0 } : g); }); if (apenB()) return malB(); if (apen() && S.mate === 'bryst') { autoTid(); malBryst(); } }
function nullstill() { const g = uret(), n = BL.barn; if (!g) return; const sum = { v: sek('v'), h: sek('h') }; settUr(null); autoTid(); malBryst(); ui.toast('Klokken er nullstilt.', () => leggTilbake(g, sum, n)); }
BL.bryst = { naa: () => uret() && !utgatt() && (uret().side || iAlt() >= 1) ? { side: uret().side, sek: iAlt(), tekst: klokke(iAlt()) } : null };
const fra = (e, ml) => ({ mate: e.mate, ml, mm: e.inn === 'mix' ? Math.min(e.mm || 0, ml) : e.inn === 'mme' ? 0 : ml });
function forslag() {
  const alle = BL.maltider(9), melk = x => x.rader.filter(e => e.mate !== 'bryst' && e.ml > 0).reverse(), m = alle.map(melk).filter(r => r.length), plan = BL.I.mlm;
  if (!m.length) return { mate: 'flaske', ml: plan || 30, mm: plan || 30 };
  const na = m[0], midt = melk(alle[0]).length && BL.ms(BL.loc(Date.now())) - alle[0].t <= 45 * MIN, ml = na.reduce((s, e) => s + e.ml, 0);
  if (!midt && na.length > 1) { const hele = plan || ml, mm = na.reduce((s, e) => s + BL.mmAv(e), 0); return { mate: na[0].mate, ml: hele, mm: Math.min(hele, Math.round(mm / ml * hele)) }; }
  if (!midt) return fra(na[0], plan || na[0].ml);
  const forrige = m.slice(1).find(r => r.length > na.length), e = forrige?.[na.length], p = BL.avPlan(alle[0]);
  if (p?.igjen) return e ? fra(e, p.igjen) : { mate: na.at(-1).mate, ml: p.igjen, mm: na.every(x => x.inn === 'mm') ? 0 : Math.min(na.at(-1).mm || 0, p.igjen) };
  if (p && !p.igjen) return fra(na.at(-1), p.pl);
  if (e && (!plan || ml + e.ml <= plan)) return fra(e, e.ml);
  const igjen = plan ? plan - ml : 0; if (igjen >= Math.max(10, plan * .3)) return { mate: na.at(-1).mate, ml: igjen, mm: na.every(x => x.inn === 'mm') ? 0 : Math.min(na.at(-1).mm || 0, igjen) };
  return fra(na.at(-1), plan || na.at(-1).ml);
}
BL.matForslag = forslag;
let S = null, T = null, el = null, stille = false;
const apen = () => S && el?.isConnected && ui.ark === 'mat', $ = s => el.querySelector(s), nb = s => String(s).replace(/ /g, NB);
const steg = (k, hva, d, a, b) => `<div class="step step--${k}" role="group" aria-label="${hva}"><button type="button" class="step-b" data-step="${k}" data-d="${-d}" aria-label="${a}">${ui.ikon('minus')}</button><button type="button" class="step-b" data-step="${k}" data-d="${d}" aria-label="${b}">${ui.ikon('plus')}</button></div>`;
const tall = (id, navn) => `<span class="tallb num"><span aria-hidden="true">0</span><input class="tall" id="${id}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" aria-label="${navn}"></span>`;
ui.form('mat', rad => {
  let hvem = 1; if (BL.tvil) { hvem = rad?.key ? BL.barnAv(BL.finn(rad.key) || rad) : rad?.hvem === 'b' ? 'b' : +rad?.hvem || BL.barn; if (hvem === 'b') return begge(rad); BL.velgBarn(hvem); } B = null;
  if (utgatt()) settUr(null); M = null;
  const ny = !rad?.key, utkast = rad?.utkast, f = forslag();
  if (utkast) S = { ...(rad.hvem ? f : {}), ...utkast };
  else if (ny) S = { ...f, mate: BL.tvil && BL.L.find(e => e.k === 'mat')?.mate || 'bryst', v: 0, h: 0, min: 0, txt: '', sti: 'log/' + BL.nid(), egenTid: !!rad?.forslag };
  else S = { key: rad.key, gml: BL.strip(rad), mate: rad.mate || 'flaske', ml: rad.ml ?? f.ml, mm: rad.ml != null ? Math.min(BL.mmAv(rad), rad.ml) : f.mm, v: rad.mv || 0, h: rad.mh || 0, min: rad.min || 0, txt: rad.txt || '' };
  S.andel ??= S.ml ? S.mm / S.ml : 1;
  if (!MATE.some(m => m[0] === S.mate)) S.mate = 'flaske';
  S.ventet = ny && !utkast && !BL.live;
  const nyTid = () => { malLagre(); merk(); }; T = ui.tid(ny ? { endret: nyTid } : { t: utkast?.t ?? BL.ms(rad.t), endret: nyTid });
  el = ui.sheet({ id: 'mat', title: ny ? 'Mat' : 'Endre mat', klasse: 'sheet--mat', hvem: { paa: hvem, begge: ny, endret: bytt },
    body: `<div class="seg" role="radiogroup" aria-label="Hvordan" style="--n:4;--i:0">${MATE.map(([k, n]) => `<label><input type="radio" name="mate" value="${k}"${k === S.mate ? ' checked' : ''}><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>
      <div id="mat-merk"></div><div class="sheet-body" id="mat-kropp"></div>${T.html}<div class="mat-notat" id="mat-notat"></div>`,
    foot: `<div class="fot"><button type="button" class="btn btn--main" data-lagre><span>Lagre</span><span class="btn-val"></span></button>${ny ? '' : '<button type="button" class="btn btn--quiet btn--slett" data-slett>Slett</button>'}</div>` });
  kropp(); notat(!!S.txt); merk(); T.koble(el); tett();
  if (utkast && (!rad.hvem || S.egenTid)) { if (ny) { if (utkast.t) T.sett(utkast.t); else if (utkast.bak) { const r = $(`.tid [value="${utkast.bak}"]`); if (r) velgTid(r); } } }
  else if (rad?.forslag) { const [, h, m] = /^(\d\d)(\d\d)$/.exec(rad.forslag) || []; if (h < 24 && m < 60) { const d = new Date(); d.setHours(+h, +m, 0, 0); T.sett(+d > Date.now() + MIN ? +d - 24 * H : +d); } }
  else autoTid();
  el.addEventListener('steg', e => { const { k, d } = e.detail, i = document.activeElement; if (i?.classList.contains('tall')) i.blur();
    if (k === 'tot') settTot(d > 0 ? Math.floor(S.ml / 5) * 5 + 5 : Math.ceil(S.ml / 5) * 5 - 5); if (k === 'mm') settDel(S.mm + d); if (k === 'v' || k === 'h') minutt(k, d); });
  el.addEventListener('change', e => { if (e.target.name === 'mate') { S.mate = e.target.value; autoTid(); merk(); kropp(); malLagre(); } else if (e.target.name === 'slag') settSlag(e.target.value); else if (!stille && e.target.closest('.tid')) S.egenTid = true; });
  el.addEventListener('input', skrevet); el.addEventListener('focusout', e => { if (e.target.classList.contains('tall')) { S.foer = null; ui.fyllFelt(e.target); mal(); } });
  el.addEventListener('focusin', e => { if (e.target.classList.contains('tall')) { S.foer = { ml: S.ml, mm: S.mm }; ui.tomFelt(e.target); bredde(e.target); } });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('tall')) { e.preventDefault(); e.target.blur(); } });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { side } = b.dataset;
    if (side) { trykk(side); autoTid(); malBryst(); }
    if ('pl' in b.dataset) planFelt(); if ('utenPl' in b.dataset) { settPlan(null); planFelt(false); }
    if ('notat' in b.dataset) notat(true, true); if ('null' in b.dataset) nullstill(); if ('lagre' in b.dataset) lagre(b); if ('slett' in b.dataset) slett(b); });
});
const velgTid = r => { stille = true; r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); stille = false; };
function autoTid() { if (!S) return; if (S.key || S.egenTid) return; if (S.mate === 'bryst' && uret()) return T.sett(uret().t0); const n = $('.tid [value="0"]'); if (n && !n.checked) velgTid(n); }
function notat(vis, fokus) {
  $('#mat-notat').innerHTML = vis ? '<label class="navn" for="mat-txt">Notat</label><textarea class="felt" id="mat-txt" rows="2" maxlength="300"></textarea>' : `<button type="button" class="lenke" data-notat>${ui.ikon('plus')}Legg til notat</button>`;
  if (vis) { const t = $('#mat-txt'), s = S || B; t.value = s.txt; t.addEventListener('input', () => { s.txt = t.value; }); if (fokus) { t.focus(); t.scrollIntoView({ block: 'center' }); } }
}
function merk() {
  if (!apen() || !T) return; M = finnM(S.key ? S.key.slice(4) : ''); malPlan(); if (S.key) return; const m = $('#mat-merk'), t = merkTekst(S.mate, M);
  if (m.textContent !== t) { m.innerHTML = t ? `<p class="merk">${ui.ikon('info')}<span>${esc(t)}</span></p>` : ''; tett(); }
}
function merkTekst(mate, M) {
  const n = BL.naer('mat', T.verdi()), h = mate !== 'bryst' && M && BL.avPlan(M); return h?.igjen ? `${BL.planOrd(M).replace(/ ml$/, NB + 'ml')} er ført kl. ${BL.hm(M.t)}${M.rader[0].av ? ' av ' + M.rader[0].av : ''}, ${BL.n1(h.igjen)}${NB}ml igjen.` : n ? `Mat er ført kl. ${BL.hm(BL.ms(n.t))}${n.av ? ' av ' + n.av : ''}${n.ml ? `, ${BL.n1(n.ml)}${NB}ml` : ''}.` : '';
}
let M = null;
function finnM(eg) { const t = T.verdi(); return isFinite(t) ? BL.maltider(60).map(x => { const r = x.rader.filter(e => e.id !== eg); return r.length === x.rader.length ? x : { ...x, rader: r, ml: r.reduce((s, e) => s + (e.ml || 0), 0), br: r.filter(e => e.mate === 'bryst').length, pl: Math.max(0, ...r.map(e => +e.pl || 0)), t: r.length ? BL.ms(r[0].t) : x.t, fra: r.length ? BL.ms(r.at(-1).t) : x.fra }; }).find(x => x.rader.length && t >= x.fra - 45 * MIN && t <= x.t + 45 * MIN) || null : null; }
const planen = () => S.pl !== undefined ? S.pl : S.key ? +S.gml.pl || M?.pl || null : M?.ml ? M.pl || null : BL.I.mlm || null;
function malPlan() {
  const k = el && $('.mx-pl'); if (!k) return; const p = planen(), ml = S.ml + (M?.ml || 0), under = p && ml < p && !M?.br, a = under && !M?.ml ? `av ${BL.n1(p)} ml` : 'ml', b = !p ? '+ planlagt' : M?.br || ml > p ? `planlagt ${BL.n1(p)}` : under ? Date.now() - T.verdi() <= 45 * MIN ? `${BL.n1(p - ml)} ml igjen` : 'planlagt' : 'som planlagt';
  const h = `<b>${nb(a)}</b><span class="vh">, </span><small>${nb(b)}</small>`; if (k.mxSist !== h) { k.innerHTML = h; k.mxSist = h; }
  $('.mx-tot').classList.toggle('er-lang', S.ml > 99 && !!p || p > 99); const i = $('#n-pl'); if (i && document.activeElement !== i) i.value = p || ''; if (i) bredde(i);
}
function planFelt(vis = $('.mx-felt').hidden) { const f = $('.mx-felt'), k = $('.mx-pl'), i = $('#n-pl'); if (f.hidden === !vis) return; f.hidden = !vis; $('.mix-split').hidden = vis; k.setAttribute('aria-expanded', vis); malPlan(); if (vis) i.focus({ preventScroll: true }); else k.focus({ preventScroll: true }); }
function settPlan(v) { S.pl = v == null ? null : klem(v, 1, MAKS); malPlan(); }
function tett() {
  const a = el.closest('.sheet'), v = $('.tv-velg'); if (!a) return; a.classList.remove('er-tett'); v?.classList.remove('er-smal'); if (a.scrollHeight <= a.clientHeight) return; a.classList.add('er-tett');
  if (v && [...v.querySelectorAll('b')].some(b => b.scrollWidth > b.clientWidth)) v.classList.add('er-smal'); /* navnene får ikke plass ved siden av merkene */
}
function kropp() {
  const k = $('#mat-kropp'); $('.seg:not(.tv-velg)').style.setProperty('--i', MATE.findIndex(m => m[0] === S.mate));
  if (S.mate === 'bryst') {
    const side = (s, n) => `<div class="side-k">${S.key ? `<div class="side"><b class="num" id="u-${s}"></b><span>${n}</span></div>` : `<button type="button" class="side" data-side="${s}"><b class="num" id="u-${s}"></b><span>${n}</span><i id="i-${s}"></i></button>`}${steg(s, n + ', minutter', 5, '5 minutter mindre', '5 minutter mer')}</div>`;
    k.innerHTML = `<div class="am" aria-hidden="true"><img src="img/bryst_v.webp" alt=""><img src="img/bryst_h.webp" alt=""></div><div class="sides">${side('v', 'Venstre')}${side('h', 'Høyre')}</div><p class="sides-sum"><span id="u-sum"></span>${S.key ? '' : '<button type="button" class="lenke" data-null>Nullstill</button>'}</p>`; malBryst(); tett(); return;
  }
  k.innerHTML = `<div class="mix"><div class="mix-pic">${flaske()}</div><div class="mix-ctl">
      <div class="mx-tot"><p class="mix-tot">${tall('n-tot', 'Mengde i ml')}</p><button type="button" class="mx-pl" data-pl aria-expanded="false" aria-controls="mx-felt"></button></div>${steg('tot', 'Mengde', 5, '5 ml mindre', '5 ml mer')}
      <dl class="mix-split"><div><dt><i style="background:var(--formula)"></i>Erstatning</dt><dd><span>${tall('n-er', 'Erstatning i ml')} ml</span><output id="p-er"></output></dd></div>
      <div><dt><i style="background:var(--milk)"></i>Morsmelk</dt><dd><span>${tall('n-mm', 'Morsmelk i ml')} ml</span><output id="p-mm"></output></dd></div></dl>
      <div class="mx-felt" id="mx-felt" hidden><p>Planlagt nå</p><p class="mx-ml">${tall('n-pl', 'Planlagt mengde til dette måltidet, i ml')} ml</p><div class="chips"><button type="button" class="chip" data-uten-pl><span>Uten plan</span></button><button type="button" class="chip is-on" data-pl><span>Ferdig</span></button></div></div></div></div>
    <div class="seg mix-slag" role="radiogroup" aria-label="Hva babyen fikk" style="--n:3">${[['mm', 'Morsmelk'], ['mix', BL.tvil ? 'Blandet' : 'Begge'], ['er', 'Erstatning']].map(([k, n]) => `<label><input type="radio" name="slag" value="${k}"><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>
    <div class="del"><button type="button" class="step-b" data-step="mm" data-d="-1" aria-label="1 ml mindre morsmelk">${ui.ikon('minus')}</button><div class="del-spor"><i class="del-mm"></i><i class="del-er"></i><i class="del-knott"></i><input type="range" id="mat-del" min="0" step="1" aria-label="Fordeling, mer morsmelk mot høyre"></div><button type="button" class="step-b" data-step="mm" data-d="1" aria-label="1 ml mer morsmelk">${ui.ikon('plus')}</button></div><p class="vh" id="mat-si" aria-live="polite"></p>`;
  koblDel(); mal(); tett();
}
const MAKS = 300, klem = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
const melkeslag = () => !S.ml ? S.slag || 'mm' : S.mm >= S.ml ? 'mm' : S.mm ? 'mix' : 'er';
function ferdig(rent) { S.rort = true; if (rent) S.skrevet = {}; if (S.mm && S.mm < S.ml) S.blanding = S.andel; mal(); }
function settTot(v) { S.ml = klem(v, 1, MAKS); const begge = S.andel > 0 && S.andel < 1 && S.ml > 1; S.mm = klem(S.ml * S.andel, begge ? 1 : 0, begge ? S.ml - 1 : S.ml); ferdig(true); }
function settDel(mm) { if (!S.ml) return; S.mm = klem(mm, 0, S.ml); S.andel = S.mm / S.ml; ferdig(true); }
function settSlag(k) {
  S.slag = k; if (k !== 'mix') S.andel = k === 'mm' ? 1 : 0;
  else if (melkeslag() !== 'mix') { const e = BL.L.find(e => e.k === 'mat' && e.inn === 'mix' && e.mm > 0 && e.mm < e.ml); S.andel = S.blanding || (e ? e.mm / e.ml : .5); }
  settTot(Math.max(S.ml, k === 'mix' ? 2 : 1));
}
function skrivDel(k, v) {
  const f = S.foer || S, x = { mm: f.mm, er: f.ml - f.mm }, y = k === 'mm' ? 'er' : 'mm'; x[k] = klem(v, 0, MAKS);
  if (x[y] && !S.skrevet?.[y] && x[k] <= f.ml) x[y] = f.ml - x[k]; else x[k] = Math.min(x[k], MAKS - x[y]);
  S.mm = x.mm; S.ml = x.mm + x.er; S.andel = S.ml ? S.mm / S.ml : k === 'mm' ? 0 : 1; (S.skrevet ??= {})[k] = true; ferdig();
}
function skrevet(e) {
  const i = e.target; if (i.id === 'mat-del') return settDel(+i.value); if (!i.classList?.contains('tall')) return;
  const v = parseInt(i.value.replace(/\D/g, ''), 10); bredde(i); if (!isFinite(v)) return;
  if (i.id === 'n-pl') { if (v > 0) settPlan(v); return; }
  if (i.id !== 'n-tot') skrivDel(i.id === 'n-mm' ? 'mm' : 'er', v); else if (v > 0) settTot(v);
}
function koblDel() {
  const d = $('.del-spor'); let for_ = null; const til = e => { const r = d.getBoundingClientRect(), v = klem((e.clientX - r.left - 16) / (r.width - 32) * S.ml, 0, S.ml); if (v !== S.mm) settDel(v); };
  d.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; document.activeElement?.classList.contains('tall') && document.activeElement.blur(); for_ = { mm: S.mm, andel: S.andel }; try { d.setPointerCapture(e.pointerId); } catch {} til(e); });
  d.addEventListener('pointermove', e => { if (for_) til(e); }); d.addEventListener('pointerup', () => { for_ = null; });
  d.addEventListener('pointercancel', () => { if (for_) { S.mm = for_.mm; S.andel = for_.andel; for_ = null; mal(); } });
}
const bredde = i => { i.previousSibling.textContent = ui.feltVerdi(i) || '0'; };
let siT;
function mal() {
  const b = $('.bottle'); if (!b) return; const er = S.ml - S.mm, p = S.ml ? Math.round(S.mm / S.ml * 100) : 0, tak = S.ml <= 50 ? 60 : S.ml <= 110 ? 120 : S.ml <= 170 ? 180 : S.ml <= 230 ? 240 : 300;
  for (const [id, v] of [['n-tot', S.ml], ['n-er', er], ['n-mm', S.mm]]) { const i = $('#' + id); if (document.activeElement !== i) i.value = v; bredde(i); }
  $('#p-er').textContent = (S.ml ? 100 - p : 0) + NB + '%'; $('#p-mm').textContent = p + NB + '%';
  b.style.setProperty('--tot', (S.ml / tak).toFixed(4)); b.style.setProperty('--mm', (S.mm / tak).toFixed(4)); b.classList.toggle('no-er', !er); b.classList.toggle('no-mm', !S.mm);
  b.querySelectorAll('[data-f]').forEach(t => { t.textContent = Math.round(tak * t.dataset.f); });
  const k = melkeslag(), d = $('.del'); $(`[name=slag][value=${k}]`).checked = true; $('.mix-slag').style.setProperty('--i', ['mm', 'mix', 'er'].indexOf(k)); d.style.setProperty('--p', S.ml ? (S.mm / S.ml).toFixed(4) : 0);
  const g = $('#mat-del'); g.max = S.ml; g.value = S.mm; g.setAttribute('aria-valuetext', `${S.mm} ml morsmelk og ${er} ml erstatning, ${p} prosent morsmelk`);
  clearTimeout(siT); siT = setTimeout(() => { const s = apen() && $('#mat-si'); if (s) s.textContent = `${S.ml} ml: ${S.mm} morsmelk og ${S.ml - S.mm} erstatning`; }, 900);
  malPlan(); malLagre();
}
const min = k => S?.key ? S[k] : sek(k) / 60, minutter = () => { const r = x => x > 0 ? Math.max(1, Math.round(x)) : 0, v = r(min('v')), h = r(min('h')); return { v, h, sum: v + h || (S?.key ? S.min : 0) }; };
function minutt(k, d) {
  if (S?.key) { if (!S.v && !S.h) S[k] = S.min; S[k] = Math.max(0, Math.round(S[k]) + d); S.min = 0; S.rort = true; }
  else {
    const u = uret(), v = { v: sek('v'), h: sek('h') }, side = u?.side || null; v[k] = Math.max(0, v[k] + d * 60);
    if (side || v.v || v.h) settUr({ ...v, side, tikk: Date.now(), t0: u?.t0 || Date.now() }); else { settUr(null); autoTid(); }
  }
  if (S) malBryst();
}
const hodet = () => !S.key && uret()?.side || (min('h') > min('v') ? 'h' : 'v');
function malBryst() {
  if (!$('#u-v')) return;
  for (const k of ['v', 'h']) {
    const pa = !S.key && uret()?.side === k, u = $('#u-' + k), s = u.closest('.side'); u.textContent = S.key ? BL.n1(S[k]) + NB + 'min' : klokke(sek(k)); u.classList.toggle('er-lang', u.textContent.length > 6); u.classList.toggle('er-lengst', u.textContent.length > 7);
    s.classList.toggle('is-on', pa);
    if (!S.key) { s.setAttribute('aria-pressed', pa); const i = $('#i-' + k), n = pa ? 'pause' : 'play'; if (i.dataset.g !== n) { i.dataset.g = n; i.innerHTML = ui.ikon(n); } }
  }
  $('.am').classList.toggle('er-h', hodet() === 'h');
  const m = minutter(); $('#u-sum').textContent = S.key ? `Til sammen ${BL.n1(m.sum)} min` : iAlt() >= 1 ? `Til sammen ${klokke(iAlt())}` : 'Trykk på siden babyen ligger ved'; const n = $('[data-null]'); if (n) n.hidden = iAlt() < 1 && !uret()?.side;
  malLagre();
}
function malLagre() { if (!T || !el || !S) return; const b = S.mate === 'bryst'; pille(b ? minutter().sum : S.ml, b, BL.tvil ? BL.tv.ikon(S.flytt || BL.barn) : ''); }
function pille(n, b, foran) {
  const v = $('.btn-val'), t = ui.kortTid(T.verdi()), x = `${n && t.length < 6 ? nb(`${BL.n1(n)} ${b ? 'min' : 'ml'}`) + ', ' : ''}${nb(t)}`; if (!v) return;
  if (!foran) v.textContent = x; else if (v._x !== foran + x) { v._x = foran + x; v.classList.add('tv-val'); v.innerHTML = `${foran}<span>${esc(x)}</span>`; }
}
function raden() {
  const g = S.gml || {}, bryst = S.mate === 'bryst', tid = T.verdi(), r = { ...g, k: 'mat', mate: S.mate, t: S.key && (tid === BL.ms(g.t) || !isFinite(tid)) ? g.t : BL.loc(tid) };
  if (!S.key || S.rort || (g.mate === 'bryst') !== bryst || !bryst && g.ml == null) {
    for (const f of ['ml', 'inn', 'mm', 'min', 'mv', 'mh']) delete r[f];
    if (bryst) Object.assign(r, minFelt(minutter())); else { r.ml = S.ml; r.inn = S.mm >= S.ml ? 'mm' : S.mm ? 'mix' : 'mme'; if (r.inn === 'mix') r.mm = S.mm; }
  }
  if (bryst) delete r.pl; else if (S.pl !== undefined) { if (S.pl || !S.key) r.pl = S.pl; else delete r.pl; } else if (!S.key && M?.ml) r.pl = M.pl || null;
  if (S.txt !== (g.txt || '')) { const txt = S.txt.trim(); if (txt) r.txt = txt; else delete r.txt; }
  return r;
}
const minFelt = m => ({ ...(m.sum ? { min: m.sum } : {}), ...(m.v ? { mv: m.v } : {}), ...(m.h ? { mh: m.h } : {}) });
async function velg(tittel, tekst, ja, nei) {
  const p = ui.ask(tittel, tekst, ja), k = document.querySelector('#ask [data-svar="0"]'); let n = false; if (k) { k.textContent = nei; k.addEventListener('click', () => { n = true; }); }
  return await p ? 'ja' : n ? 'nei' : null;
}
async function lagreNy(s, r) {
  const naar = BL.nar(BL.ms(r.t)); let rest = '';
  if (r.mate === 'bryst') {
    if (r.min > 60 && !s.sikker && await velg(`Klokken har gått i ${BL.dur(r.min * MIN)}. Stemmer det?`, 'Ble den stående på, kan dere rette minuttene først.', 'Ja, lagre', 'Rett minuttene') !== 'ja') return null; s.sikker = true;
    const p = await BL.add(r, `Lagret ${BL.n1(r.min)} min ved brystet, ${naar}.`, 'log', s.sti); if (p) settUr(null); return !!p;
  }
  if (uret() && !uret().side && iAlt() >= 60) {
    const t = BL.dur(iAlt() * 1000), fra = BL.nar(uret().t0);
    if (pause() > MAALTID) rest = ` Ammingen ${fra} (${t}) ble ikke lagret.`;
    else {
      s.svar ??= await velg('Skal ammingen lagres også?', `Klokken står på ${t}, fra ${fra}.`, BL.tvil ? 'Lagre alt' : 'Lagre begge', { flaske: 'Bare flasken', kopp: 'Bare koppen', sonde: 'Bare sonden' }[r.mate]); if (!s.svar) return null;
      if (s.svar === 'ja') { const m = minutter(); if (!await BL.add({ k: 'mat', mate: 'bryst', t: BL.loc(uret().t0), ...minFelt(m) }, `Lagret ${BL.n1(m.sum)} min ved brystet, ${fra}.`, 'log', s.sti2 ??= 'log/' + BL.nid())) return false; settUr(null); }
    }
  }
  const pl = r.pl === undefined ? BL.I.mlm : r.pl, x = M?.ml && !M.br && pl ? ` I alt ${BL.planOrd({ pl, ml: M.ml + r.ml })}.` : '';
  const p = await BL.add(r, `Lagret ${BL.n1(r.ml)} ${!M?.ml && !M?.br && r.ml < pl ? `av ${BL.n1(pl)} ` : ''}ml, ${naar}.${x}${rest}`, 'log', s.sti); if (p && uret() && !uret().side) settUr(null); return !!p;
}
function uvanlig(r, s) {
  const siste = BL.L.filter(e => e.k === 'mat' && e.ml > 0 && 'log/' + e.id !== s.key).slice(0, 10), plan = BL.I.mlm || 0, mest = Math.max(plan, ...siste.map(e => e.ml));
  return mest && r.ml > 2.5 * mest && r.ml >= mest + 40 ? siste.length ? `Sist fikk babyen ${BL.n1(siste[0].ml)}${NB}ml.` : `Planen er ${BL.n1(plan)}${NB}ml.` : '';
}
async function lagre(b) {
  if (B) return lagreB(b); const s = S; if (s.opptatt) return; const feil = T.feil(); if (feil) return ui.toast(feil); if (!BL.klar()) return;
  if (s.mate === 'bryst' && !s.key && uret()?.side) trykk(uret().side);
  const r = raden(); if (r.mate === 'bryst' && !r.min && (!s.key || s.rort || s.gml.mate !== 'bryst')) return ui.toast('Start klokken, eller sett minuttene med pluss.'); if (r.mate !== 'bryst' && !r.ml) return ui.toast('Sett mengden først.');
  const mye = r.mate !== 'bryst' && r.ml !== s.gml?.ml && s.sikkerMl !== r.ml ? BL.som(s.flytt || BL.barn, () => uvanlig(r, s)) : '';
  if (mye) { if (await velg(`Stemmer ${BL.n1(r.ml)}${NB}ml?`, `Det er mye mer enn babyen pleier å få. ${mye}`, 'Ja, det stemmer', 'Rett mengden') !== 'ja') return; s.sikkerMl = r.ml; }
  s.opptatt = true; b.disabled = true; let ok = false;
  try { ok = s.key ? await BL.endre(s.key, s.flytt ? BL.medBarn(r, s.flytt) : r, undefined, s.gml) : await lagreNy(s, r); } catch (e) { console.error(e); ui.toast('Ikke lagret. Prøv igjen om litt.'); }
  if (ok) { if (S === s && apen()) ui.lukk(); if (s.flytt) BL.velgBarn(s.flytt); return; }
  s.opptatt = false; b.disabled = false; if (ok === false && !s.key && S === s && apen()) { s.egenTid = true; T.sett(BL.ms(r.t)); }
}
async function slett(b) {
  const s = S; if (s.opptatt) return; s.opptatt = true; b.disabled = true; let ok = false; try { ok = await BL.slett(s.key); } catch (e) { console.error(e); }
  if (ok) { if (S === s && apen()) ui.lukk(); return; } s.opptatt = false; b.disabled = false;
}
/* bytte av barn i arket: en ny føring åpnes på nytt med det andre barnets tall, en lagret føring flyttes */
function tidNaa(s) { const r = $('.tid [type=radio]:checked'); return s.egenTid ? r ? { bak: +r.value } : { t: T.verdi() } : {}; }
function bytt(v) {
  const s = S; if (!s || s.opptatt) return;
  if (s.key) { s.flytt = v === BL.barn ? null : v; $('#mat-merk').innerHTML = s.flytt ? `<p class="merk">${ui.ikon('info')}<span>Flyttes til ${esc(BL.barnNavn(v))} når du lagrer.</span></p>` : ''; return malLagre(); }
  const { opptatt, foer, svar, bak, t, ...u } = s, fra = BL.barn; if (!s.rort) for (const k of ['ml', 'mm', 'andel', 'pl', 'blanding']) delete u[k];
  Object.assign(u, tidNaa(s)); ui.logg('mat', { hvem: v, fra, utkast: u });
}
/* begge på én gang: hver sin flaske, eller hvert sitt bryst med hver sin klokke */
let B = null; const apenB = () => !!B && el?.isConnected && ui.ark === 'mat', hver = f => [1, 2].map(n => BL.som(n, () => f(B[n], n))), motsatt = s => s === 'v' ? 'h' : 'v', SIDE = { v: 'Venstre', h: 'Høyre' };
const sistSide = () => { const e = BL.L.find(e => e.k === 'mat' && e.mate === 'bryst' && (e.mv || e.mh)); return e ? (e.mh || 0) > (e.mv || 0) ? 'h' : 'v' : ''; }, slaget = x => { const mm = mmB(x); return mm >= x.ml ? 'mm' : mm ? 'mix' : 'er'; }, mmB = x => klem(x.ml * x.andel, x.andel > 0 && x.ml > 1 ? 1 : 0, x.andel < 1 && x.ml > 1 ? x.ml - 1 : x.ml);
function begge(rad) {
  const u = rad.utkast || {}; S = M = null; B = { mate: '', txt: u.txt || '', egenTid: !!u.egenTid, rort: !!u.rort };
  for (const n of [1, 2]) B[n] = BL.som(n, () => { if (utgatt()) settUr(null); const f = forslag(), m = u.rort && rad.fra === n ? u : f, e = BL.L.find(e => e.k === 'mat'); return { ml: m.ml, andel: m.ml ? m.mm / m.ml : 1, sti: 'log/' + BL.nid(), side: uret()?.side || '', sist: sistSide(), mate: e?.mate, t: e ? BL.ms(e.t) : 0, blanding: (e => e ? e.mm / e.ml : .5)(BL.L.find(e => e.k === 'mat' && e.inn === 'mix' && e.mm > 0 && e.mm < e.ml)) }; });
  const a = B[1], b = B[2]; a.side ||= b.side ? motsatt(b.side) : a.sist ? motsatt(a.sist) : b.sist || 'v'; b.side ||= motsatt(a.side);
  B.mate = u.mate || (URE[1] || URE[2] ? 'bryst' : (a.t >= b.t ? a : b).mate) || 'bryst'; if (!MATE.some(m => m[0] === B.mate)) B.mate = 'flaske';
  T = ui.tid({ endret: () => { if (apenB()) malB(true); } });
  el = ui.sheet({ id: 'mat', title: 'Mat', klasse: 'sheet--mat tv-mat', hvem: { paa: 'b', begge: true, endret: enkelt },
    body: `<div class="seg tv-maate" role="radiogroup" aria-label="Hvordan" style="--n:4;--i:0">${MATE.map(([k, n]) => `<label><input type="radio" name="mate" value="${k}"${k === B.mate ? ' checked' : ''}><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>
      <div id="mat-merk"></div><div class="sheet-body" id="mat-kropp"></div>${T.html}<div class="mat-notat" id="mat-notat"></div>`,
    foot: '<div class="fot"><button type="button" class="btn btn--main" data-lagre><span>Lagre begge</span><span class="btn-val"></span></button></div>' });
  T.koble(el); if (B.egenTid && u.t) T.sett(u.t); else if (B.egenTid && u.bak) { const r = $(`.tid [value="${u.bak}"]`); if (r) velgTid(r); } kroppB(); notat(!!B.txt);
  el.addEventListener('steg', e => { const { k, d } = e.detail, n = +k[1], x = B[n], i = document.activeElement; if (i?.classList.contains('tall')) i.blur();
    if (k[0] === 't') { x.ml = klem(d > 0 ? Math.floor(x.ml / 5) * 5 + 5 : Math.ceil(x.ml / 5) * 5 - 5, 1, MAKS); B.rort = true; } else if (k[0] === 'm') BL.som(n, () => minutt(x.side, d)); else if (k === 'del') return andelB(delB() + d / 100); malB(); });
  el.addEventListener('change', e => { const { name, value } = e.target; if (name === 'mate') { B.mate = value; kroppB(); } else if (name === 'slag') { B.rort = true; for (const n of [1, 2]) B[n].andel = value === 'mix' ? slaget(B[n]) === 'mix' ? B[n].andel : B[n].blanding : value === 'mm' ? 1 : 0; malB(); } else if (!stille && e.target.closest('.tid')) B.egenTid = true; });
  el.addEventListener('input', e => { const i = e.target; if (i.id === 'mat-del') return andelB(i.value / 100); if (!i.classList?.contains('tall')) return; bredde(i); const v = parseInt(i.value.replace(/\D/g, ''), 10); if (v > 0) { B[+i.id.slice(-1)].ml = klem(v, 1, MAKS); B.rort = true; malB(); } });
  el.addEventListener('focusin', e => { if (e.target.classList.contains('tall')) { ui.tomFelt(e.target); bredde(e.target); } }); el.addEventListener('focusout', e => { if (e.target.classList.contains('tall')) { ui.fyllFelt(e.target); malB(); } });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('tall')) { e.preventDefault(); e.target.blur(); } });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || B.opptatt) return; const d = b.dataset;
    if (d.klokke) { const n = +d.klokke; BL.som(n, () => trykk(B[n].side)); malB(); }
    if ('sider' in d) { hver((x, n) => { x.side = motsatt(x.side); if (uret()?.side) trykk(x.side); }); malB(); }
    if (d.melk) { const x = B[+d.melk]; x.andel = slaget(x) === 'mm' ? 0 : 1; B.rort = true; malB(); }
    if ('null' in d) nullB(); if ('notat' in d) notat(true, true); if ('lagre' in d) lagreB(b); });
}
function enkelt(n) { const x = B; if (n === 'b' || x.opptatt) return; ui.logg('mat', { hvem: n, utkast: { mate: x.mate, v: 0, h: 0, min: 0, txt: x.txt, sti: x[n].sti, egenTid: x.egenTid, ...(x.rort ? { ml: x[n].ml, mm: mmB(x[n]), rort: true } : {}), ...tidNaa(x) } }); }
const delB = () => { const l = [B[1], B[2]].filter(x => slaget(x) === 'mix'); return l.length ? Math.round(l[0].andel * 20) / 20 : .5; };
function andelB(v) { v = Math.max(.05, Math.min(.95, Math.round(v * 20) / 20)); for (const n of [1, 2]) if (slaget(B[n]) === 'mix') { B[n].andel = B[n].blanding = v; } B.rort = true; malB(); }
function nullB() { const l = hver((_, n) => ({ n, g: uret(), sum: { v: sek('v'), h: sek('h') } })).filter(x => x.g); for (const x of l) BL.som(x.n, () => settUr(null)); malB(); ui.toast('Klokkene er nullstilt.', () => l.forEach(x => leggTilbake(x.g, x.sum, x.n))); }
function kroppB() {
  $('.tv-maate').style.setProperty('--i', MATE.findIndex(m => m[0] === B.mate)); const navn = n => esc(BL.barnNavn(n));
  $('#mat-kropp').innerHTML = B.mate === 'bryst' ? `<div class="tv-to-k tv-am sides">${[1, 2].map(n => `<div>${BL.tv.skilt(n)}<img id="am-${n}" alt=""><button type="button" class="side" data-klokke="${n}"><b class="num" id="u-${n}"></b><span id="s-${n}"></span><i id="i-${n}"></i></button>${steg('m' + n, `${navn(n)}, minutter`, 5, `5 minutter mindre, ${navn(n)}`, `5 minutter mer, ${navn(n)}`)}</div>`).join('')}<button type="button" class="rbtn tv-bytt" data-sider aria-label="Bytt side for begge"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M15 4l4 4-4 4M19 16H5M9 12l-4 4 4 4"/></svg></button></div><p class="sides-sum"><span id="u-sum"></span><button type="button" class="lenke" data-null>Nullstill</button></p>`
    : `<div class="tv-to-k tv-fl">${[1, 2].map(n => `<div>${BL.tv.skilt(n)}<button type="button" class="tv-melk" data-melk="${n}">${n === 1 ? flaske() : flaske().replace(/(id="|url\(#)b-/g, '$1b2-')}<span id="melk-${n}"></span></button><p class="mix-tot">${tall('n-b' + n, `Mengde til ${navn(n)} i ml`)} ml</p>${steg('t' + n, `Mengde til ${navn(n)}`, 5, `5 ml mindre til ${navn(n)}`, `5 ml mer til ${navn(n)}`)}</div>`).join('')}</div>
    <div class="seg mix-slag" role="radiogroup" aria-label="Hva barna fikk" style="--n:3">${[['mm', 'Morsmelk'], ['mix', 'Blandet'], ['er', 'Erstatning']].map(([k, n]) => `<label><input type="radio" name="slag" value="${k}"><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>
    <div class="del"><button type="button" class="step-b" data-step="del" data-d="-5" aria-label="Mindre morsmelk">${ui.ikon('minus')}</button><div class="del-spor"><i class="del-mm"></i><i class="del-er"></i><i class="del-knott"></i><input type="range" id="mat-del" min="5" max="95" step="5" aria-label="Andel morsmelk til begge"></div><button type="button" class="step-b" data-step="del" data-d="5" aria-label="Mer morsmelk">${ui.ikon('plus')}</button></div>`;
  const d = $('.del-spor'); if (d) { let paa = false; const til = e => { const r = d.getBoundingClientRect(); andelB((e.clientX - r.left - 16) / (r.width - 32)); }; d.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; paa = true; try { d.setPointerCapture(e.pointerId); } catch {} til(e); }); d.addEventListener('pointermove', e => { if (paa) til(e); }); for (const t of ['pointerup', 'pointercancel']) d.addEventListener(t, () => { paa = false; }); }
  malB(); tett();
}
function malBrystB() {
  hver((x, n) => { const u = uret(), paa = !!u?.side, b = $('#u-' + n), i = $('#i-' + n), g = paa ? 'pause' : 'play', k = b.closest('.side'), v = sek('v'), h = sek('h'); if (paa) x.side = u.side; b.textContent = klokke(iAlt()); b.classList.toggle('er-lang', b.textContent.length > 6); k.classList.toggle('is-on', paa); k.setAttribute('aria-pressed', paa); k.setAttribute('aria-label', `${BL.barnNavn(n)}, ${SIDE[x.side].toLowerCase()} side`);
    $('#s-' + n).textContent = SIDE[x.side]; if (i.dataset.g !== g) { i.dataset.g = g; i.innerHTML = ui.ikon(g); } const m = $('#am-' + n), src = `img/bryst_${x.side}.webp`; if (m.getAttribute('src') !== src) m.src = src; x.delt = v >= 30 && h >= 30 ? `${BL.barnNavn(n)}: ${klokke(v)} på venstre og ${klokke(h)} på høyre` : ''; });
  const gaar = URE[1] || URE[2], s = [B[1], B[2]], sist = s.map((x, i) => x.sist && `${BL.barnNavn(i + 1)} på ${SIDE[x.sist].toLowerCase()}`).filter(Boolean), t = s.map(x => x.delt).filter(Boolean).join('. ') || (gaar ? '' : sist.length ? 'Sist lå ' + (sist.length > 1 && s[0].sist === s[1].sist ? 'begge på ' + SIDE[s[0].sist].toLowerCase() : sist.join(' og ')) : 'Trykk på klokken når de begynner'); if ($('#u-sum').textContent !== t) $('#u-sum').textContent = t; $('[data-null]').hidden = !gaar;
  pille(hver(() => minutter().sum).reduce((a, b) => a + b, 0), true);
}
function malB(fraTid) {
  if (!apenB() || !$('#mat-kropp').firstChild) return; if (!B.egenTid && !fraTid) { const l = B.mate === 'bryst' ? [URE[1], URE[2]].filter(Boolean).map(u => u.t0) : [], n = $('.tid [value="0"]'); if (l.length) T.sett(Math.min(...l)); else if (n && !n.checked) velgTid(n); }
  const m = hver((_, n) => { const t = merkTekst(B.mate, finnM('')); return t ? `<p class="merk">${ui.ikon('info')}<span>${esc(`${BL.barnNavn(n)}: ${t.replace(/^M/, 'm')}`)}</span></p>` : ''; }).join(''), mk = $('#mat-merk'); if (mk._h !== m) mk.innerHTML = mk._h = m;
  if (B.mate === 'bryst') return malBrystB(); const mest = Math.max(B[1].ml, B[2].ml), tak = mest <= 50 ? 60 : mest <= 110 ? 120 : mest <= 170 ? 180 : mest <= 230 ? 240 : 300, k = [B[1], B[2]].map(slaget), felles = k[0] === k[1] ? k[0] : '';
  for (const n of [1, 2]) { const x = B[n], mm = mmB(x), er = x.ml - mm, i = $('#n-b' + n), f = $(`[data-melk="${n}"]`), b = f.querySelector('.bottle'), t = { mm: '<i class="mm"></i>Morsmelk', er: '<i class="er"></i>Erstatning', mix: `<i class="mm"></i>${mm}<i class="er"></i>${er}${NB}ml` }[k[n - 1]], l = $('#melk-' + n); if (document.activeElement !== i) i.value = x.ml; bredde(i);
    b.style.setProperty('--tot', (x.ml / tak).toFixed(4)); b.style.setProperty('--mm', (mm / tak).toFixed(4)); b.classList.toggle('no-er', !er); b.classList.toggle('no-mm', !mm); b.querySelectorAll('[data-f]').forEach(s => { s.textContent = Math.round(tak * s.dataset.f); }); if (l._h !== t) l.innerHTML = l._h = t; f.setAttribute('aria-label', `${BL.barnNavn(n)} får ${er ? mm ? `${mm} ml morsmelk og ${er} ml erstatning` : 'erstatning' : 'morsmelk'}. Trykk for å bytte`); }
  const s = $('.mix-slag'); s.classList.toggle('er-ulik', !felles); for (const i of s.querySelectorAll('input')) i.checked = i.value === felles; if (felles) s.style.setProperty('--i', ['mm', 'mix', 'er'].indexOf(felles)); const d = $('.del'), p = delB(), foer = d.hidden; d.hidden = !k.includes('mix'); if (foer !== d.hidden) tett(); d.style.setProperty('--p', p); $('#mat-del').value = p * 100; $('#mat-del').setAttribute('aria-valuetext', `${Math.round(p * 100)} prosent morsmelk`);
  pille(B[1].ml + B[2].ml, false);
}
function radB(x, n) {
  const u = uret(), bryst = B.mate === 'bryst', r = { k: 'mat', mate: B.mate, t: BL.loc(bryst && !B.egenTid && u ? u.t0 : T.verdi()) }, txt = B.txt.trim();
  if (bryst) { const m = minutter(); if (!m.sum) return null; Object.assign(r, minFelt(m)); } else { const mm = mmB(x), M = finnM(''); r.ml = x.ml; r.inn = mm >= x.ml ? 'mm' : mm ? 'mix' : 'mme'; if (r.inn === 'mix') r.mm = mm; if (M?.ml) r.pl = M.pl || null; BL.medPlan(r); }
  if (txt) r.txt = txt; if (BL.hvem) r.av = BL.hvem; return BL.merket(r);
}
async function lagreB(b) {
  const x = B; if (x.opptatt) return; const feil = T.feil(); if (feil) return ui.toast(feil); if (!BL.klar()) return; const bryst = x.mate === 'bryst', navn = n => BL.barnNavn(n);
  if (bryst) hver(() => { if (uret()?.side) trykk(uret().side); }); const rader = hver((y, n) => { const r = radB(y, n); return r && { n, p: y.sti, r, tekst: `${navn(n)} ${bryst ? BL.n1(r.min) + NB + 'min' : BL.n1(r.ml) + NB + 'ml'}` }; }).filter(Boolean);
  if (!rader.length) return ui.toast('Start klokkene, eller sett minuttene med pluss.');
  for (const { n, r } of rader) {
    if (bryst && r.min > 60 && !x[n].sikker) { if (await velg(`Klokken til ${navn(n)} har gått i ${BL.dur(r.min * MIN)}. Stemmer det?`, 'Ble den stående på, kan dere rette minuttene først.', 'Ja, lagre', 'Rett minuttene') !== 'ja') return; x[n].sikker = true; }
    const mye = !bryst && x[n].sikkerMl !== r.ml ? BL.som(n, () => uvanlig(r, {})) : ''; if (mye) { if (await velg(`Stemmer ${BL.n1(r.ml)}${NB}ml til ${navn(n)}?`, `Det er mye mer enn babyen pleier å få. ${mye}`, 'Ja, det stemmer', 'Rett mengden') !== 'ja') return; x[n].sikkerMl = r.ml; }
  }
  const paaPause = bryst ? [] : hver((y, n) => uret() && !uret().side && iAlt() >= 60 && pause() <= MAALTID && { n, p: y.sti2 ??= 'log/' + BL.nid(), r: BL.merket({ k: 'mat', mate: 'bryst', t: BL.loc(uret().t0), ...minFelt(minutter()), ...(BL.hvem ? { av: BL.hvem } : {}) }), t: BL.dur(iAlt() * 1000) }).filter(Boolean);
  if (paaPause.length) { x.svar ??= await velg('Skal ammingen lagres også?', paaPause.map(y => `Klokken til ${navn(y.n)} står på ${y.t}.`).join(' '), 'Lagre alt', 'Bare maten'); if (!x.svar) return; if (x.svar === 'ja') rader.push(...paaPause); }
  x.opptatt = true; b.disabled = true; const lagt = []; let u = null; try { for (const y of rader) { u = await BL.put(y.p, y.r); if (!u) break; lagt.push(y.p); } } catch (e) { console.error(e); u = null; }
  const fjern = async () => { let ok = true; for (const p of lagt) if (!await BL.put(p, null, { taus: true })) ok = false; return ok; };
  if (!u) { if (lagt.length) await fjern(); x.opptatt = false; b.disabled = false; return ui.toast('Ikke lagret. Prøv igjen om litt.'); }
  hver(() => { if (uret() && (bryst || !uret().side)) settUr(null); }); const naar = BL.nar(BL.ms(rader[0].r.t)); if (B === x && apenB()) ui.lukk();
  BL.say(BL.sagt(u, `Lagret ${bryst ? 'amming' : 'mat'}: ${rader.map(y => y.tekst).filter(Boolean).join(' og ')}, ${naar}.${rader.some(y => !y.tekst) ? ' Ammingen er også lagret.' : ''}`), BL.angre(fjern, 'Ikke angret. Radene står fortsatt i loggen.'));
}
const Y0 = 452, YH = 182.6;
function flaske() {
  const inni = 'M10.2 290C10.2 252 26 234 38 213.5 44 203 46.2 196 46.2 180V165H178.8V180C178.8 196 181 203 187 213.5 199 234 214.8 252 214.8 290V404C214.8 428 202 441 187 449.9 168 457.8 140 460.2 112.5 460.2S57 457.8 38 449.9C23 441 10.2 428 10.2 404Z';
  const kropp = 'M10 0A102.5 14.3 0 0 0 215 0V330H10Z', kant = 'M10 0A102.5 14.3 0 0 0 215 0', flate = 'cx="112.5" cy="0" rx="102.5" ry="14.3"';
  const strek = i => { const y = Y0 - i / 6 * YH, a = i % 2 ? 171 : 158, f = x => (y + 14.3 * Math.sqrt(1 - ((x - 112.5) / 102.5) ** 2)).toFixed(1); return `<path d="M${a} ${f(a)}Q${(a + 191) / 2} ${f((a + 191) / 2)} 191 ${f(191)}"/>`; };
  const g = (id, c) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="10" x2="215" y1="0" y2="0">${c.map((h, i) => `<stop offset="${[0, .16, .36, .6, .86, 1][i]}" stop-color="${h}"/>`).join('')}</linearGradient>`, t = (id, a, b, c) => `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  return `<svg class="bottle" viewBox="0 0 225 480" aria-hidden="true"><defs><clipPath id="b-in"><path d="${inni}"/></clipPath>
    ${g('b-er', ['#e58063', '#fb9a74', '#ffb594', '#ffa17c', '#f0866a', '#cf7893'])}${g('b-mm', ['#e3bf9b', '#f8dcb8', '#fff4e0', '#fde8c8', '#f0d0ad', '#d2b1c8'])}${t('b-ert', '#ffc9b0', '#ffdecd', '#f9b298')}${t('b-mmt', '#fdeed3', '#fffaf0', '#f3dcbf')}
    <linearGradient id="b-dyp" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7a3f86" stop-opacity="0"/><stop offset="1" stop-color="#7a3f86" stop-opacity=".16"/></linearGradient></defs>
  <g clip-path="url(#b-in)"><g class="liq liq-er"><path d="${kropp}" fill="url(#b-er)"/><ellipse ${flate} fill="url(#b-ert)"/><path d="${kant}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/></g>
    <g class="liq liq-mm"><path d="${kropp}" fill="url(#b-mm)"/><path class="seam" d="${kant}" fill="none" stroke="#ffd6b8" stroke-width="2.4"/><g class="top"><ellipse ${flate} fill="url(#b-mmt)"/><path d="${kant}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/></g></g>
    <rect x="0" y="370" width="225" height="92" fill="url(#b-dyp)"/></g>
  <g class="scale">${[1, 2, 3, 4, 5, 6].map(strek).join('')}</g><image href="img/bottle_live.webp" width="225" height="480"/>
  <g class="scale-n"><text x="236" y="${(Y0 - YH + 12).toFixed(1)}" data-f="1"></text><text x="236" y="${(Y0 - YH / 2 + 12).toFixed(1)}" data-f=".5"></text></g></svg>`;
}
function etterpaa() {
  if (!S.ventet || !BL.live) return; S.ventet = false; if (S.rort) return;
  const { ml, mm } = forslag(); Object.assign(S, { ml, mm, andel: ml ? mm / ml : 1 }); if (S.foer) S.foer = { ml, mm }; mal();
}
BL.on('render', () => { if (apenB()) malB(); if (apen()) { etterpaa(); merk(); } }); BL.on('tick', () => { if (BL.tvil) BL.som(3 - BL.barn, () => { if (utgatt()) settUr(null); }); if (apenB()) malB(); if (utgatt()) { settUr(null); if (apen() && S.mate === 'bryst') { autoTid(); malBryst(); } } if (apen()) { merk(); malLagre(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && (URE[1]?.side || URE[2]?.side)) tikk(); });
gang();
setTimeout(() => { for (const s of 'vh') new Image().src = `img/bryst_${s}.webp`; }, 2500);
BL.hot('mat', () => { if (!apen()) return undefined; const r = $('.tid [type=radio]:checked'), { opptatt, ...s } = S; return { ...s, ...(r ? { bak: +r.value } : { t: T.verdi() }) }; }, d => setTimeout(() => ui.logg('mat', { key: d.key, utkast: d }), 0));
})();
