(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { M: MIN, H, esc, TYPE } = BL, NB = '\u00a0', ikon = ui.ikon;
const ark = document.getElementById('sheet'), toast = document.getElementById('toast');
let S = null;
const kladd = {};
const nb = s => String(s).replace(/ /g, NB);
const ring = (n, hue) => `<span class="ring" style="--hue:var(${hue})">${ui.bilde(n)}</span>`;
const dag = t => BL.sod(t) === BL.dag0(-1) ? 'i går' : BL.dato(t, { day: 'numeric', month: 'short' }).replace(/\.$/, '');
const NOTAT = `<div class="lg-notat"><button type="button" class="lenke" data-notat>${ikon('plus')}Legg til notat</button></div>`;
const fot = ny => `<div class="fot"><button type="button" class="btn btn--main" data-lagre><span>${ny ? 'Lagre' : 'Lagre endringen'}</span>${ny ? '<span class="btn-val"></span>' : ''}</button>${ny ? '' : '<button type="button" class="btn btn--quiet btn--slett" data-slett>Slett</button>'}</div>`;
const sett = (el, html) => { if (el && el.lgSist !== html) { el.innerHTML = html; el.lgSist = html; } };
const klar = BL.klar;
function glid(gjor) {
  const h0 = ark.open && !ark.classList.contains('is-closing') ? ark.offsetHeight : 0; gjor(); const h1 = ark.offsetHeight;
  if (h0 && Math.abs(h1 - h0) > 3 && !ui.rolig()) ark.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
const tilTittel = () => { if (!ark.contains(document.activeElement) || document.activeElement === ark) ark.querySelector('#sheet-t')?.focus({ preventScroll: true }); };
function lukk() {
  ui.lukk(); if (ui.ark || toast.parentNode === document.body || !toast.classList.contains('is-on')) return;
  toast.classList.remove('is-on'); document.body.append(toast); void toast.offsetWidth; toast.classList.add('is-on');
}
function lag(type, rad) {
  const key = rad?.key || '', t = key ? BL.ms(rad.t) : NaN, s = { type, rad, key, txt: key ? String(rad.txt ?? '') : '', mal() {}, felt: () => ({}), sett() {}, trykk() {}, slutt: [] };
  if (key) s.fra = BL.barnAv(BL.finn(key) || rad);
  if (key) { const { rett, forslag, utkast, ...gml } = BL.strip(rad); s.gml = gml; }
  s.T = ui.tid({ ...(key ? { t: isFinite(t) ? t : Date.now() } : {}), endret: () => { if (s.el) s.mal(); } }); return s;
}
function vis(s, tittel, kropp, bunn = '') {
  const tv = BL.tvil && s.type !== 'mer' && s.type !== 'pump', h = s.rad?.hvem, vil = !tv ? '' : s.key ? s.fra : h === 'b' && s.begge ? 'b' : h ? (+h === 2 ? 2 : 1) : BL.barn;
  const u = s.rad?.utkast || (s.key || s.rad?.forslag || s.rad?.valg ? null : fersk(s.type, vil));
  if (tv) { s.hvem = u?.hvem || vil; if (!s.key && s.hvem !== 'b') BL.velgBarn(s.hvem); }
  s.som = f => s.hvem === 1 || s.hvem === 2 ? BL.som(s.hvem, f) : f();
  let el; glid(() => { el = ui.sheet({ id: s.type, title: tittel, klasse: 'sheet--lg', body: `<div class="lg-skjema">${kropp}${bunn}</div>`, onClose: () => borte(s), hvem: tv ? { paa: s.hvem, begge: !!s.begge, endret: v => byttet(s, v) } : undefined }); });
  S = s; s.$ = q => el.querySelector(q);
  if (tv) { const mal = s.mal; s.mal = () => s.som(mal); if (s.key) s.$('.tv-velg').insertAdjacentHTML('afterend', '<p class="lg-flytt" role="status"></p>'); }
  el.addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!b || s.opptatt) return; if ('notat' in d) { s.vedNotat?.(); glid(() => { notat(s); s.mal(); }); const t = s.$('#lg-txt'); t.focus({ preventScroll: true }); synlig(s); } else if ('lagre' in d) s.lagre(e); else if ('slett' in d) slett(s); else s.trykk(d, e); });
  el.addEventListener('input', e => { if (e.target.id === 'lg-txt') { s.txt = e.target.value; s.mal(); } else if (e.target.classList.contains('tall')) s.skriv?.(); });
  el.addEventListener('steg', e => { if (!s.opptatt) s.steg?.(e.detail); });
  s.el = el; koble(s); tastatur(s); tilTittel(); flytt(s);
  if (u) fyll(s, u); else if (s.rad?.forslag) forslag(s);
}
function flytt(s) { const p = s.$('.lg-flytt'); if (p) sett(p, s.hvem === s.fra ? '' : esc(s.hvem === 'b' ? 'Gjelder begge når du lagrer.' : `Flyttes til ${BL.barnNavn(s.hvem)} når du lagrer.`)); }
function byttet(s, v) { const fra = s.hvem; s.hvem = v; s.sikker = undefined; s.feil = ''; glid(() => { s.vedHvem?.(fra); if (!s.key && v !== 'b') BL.velgBarn(v); flytt(s); s.mal(); }); }
const laas = (s, paa) => { for (const i of s.el.querySelectorAll('.tv-velg input')) i.disabled = paa; };
function bytt(s, kropp, bunn = '') { glid(() => { s.$('.lg-skjema').innerHTML = kropp + bunn; }); koble(s); }
function koble(s) { if (s.T && s.$('.tid')) s.T.koble(s.el); if (s.txt) notat(s); const t = s.$('#lg-txt'); if (t) t.value = s.txt; s.mal(); }
function notat(s) { const n = s.$('.lg-notat'); if (!n || s.$('#lg-txt')) return; n.innerHTML = '<label class="navn" for="lg-txt">Notat</label><textarea class="felt" id="lg-txt" rows="2" maxlength="500"></textarea>'; s.$('#lg-txt').value = s.txt; }
function forslag(s) { const [, h, m] = /^(\d\d)(\d\d)$/.exec(s.rad.forslag) || []; if (!(h < 24 && m < 60)) return; const d = new Date(); d.setHours(+h, +m, 0, 0); s.T.sett(+d > Date.now() + MIN ? +d - 24 * H : +d); }
function pille(s, v = '', uten = false) {
  const p = s.$('[data-lagre] .btn-val'); if (!p) return; const t = uten ? '' : ui.kortTid(s.T.verdi()), x = nb(v && t.length < 6 ? `${v}, ${t}` : t);
  if (s.hvem !== 1 && s.hvem !== 2) { p.textContent = x; p.lgSist = null; return; }
  sett(p, `${BL.tv.ikon(s.hvem)}<b>${esc(BL.barnNavn(s.hvem))}</b>${x ? `<span>${esc(x)}</span>` : ''}`); passe(s);
}
/* navnet viker for ikonet når knappen ellers ville brutt linjen */
function passe(s) { const p = s.$('[data-lagre] .btn-val'), n = p?.querySelector('b'); if (!n) return; const b = p.parentNode; n.hidden = false; if (b.scrollWidth > b.clientWidth + 1 || b.firstElementChild.offsetHeight > 34) n.hidden = true; }
const tom = (s, t) => { s.tom = t; const b = s.$('[data-lagre]'); if (b) b.disabled = s.opptatt || t; };
const ord = (s, txt) => { const b = s.$('[data-lagre] span'); if (b) { b.textContent = txt; passe(s); } };
function tastatur(s) {
  const v = window.visualViewport; if (!v) return;
  const f = () => { if (v.scale > 1.01) return; const k = Math.round(document.documentElement.clientHeight - v.height - v.offsetTop), paa = k > 100; s.el.classList.toggle('har-tastatur', paa); s.el.style.setProperty('--lg-kb', (paa ? k : 0) + 'px'); if (paa) synlig(s); };
  v.addEventListener('resize', f); v.addEventListener('scroll', f); s.slutt.push(() => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); });
}
function synlig(s) {
  const i = document.activeElement; if (!s.el.contains(i) || !/^(INPUT|TEXTAREA)$/.test(i.tagName)) return;
  const r = (i.closest('.lg-felt,.mix-tot') || i).getBoundingClientRect(), topp = Math.max(ark.getBoundingClientRect().top, window.visualViewport?.offsetTop || 0) + 12, bunn = ui.fotTopp(s.el) - 4;
  if (r.bottom > bunn) ark.scrollTop += Math.min(r.bottom - bunn, r.top - topp); else if (r.top < topp) ark.scrollTop -= topp - r.top;
}
function bygg(s, mine, hvem = s.hvem) {
  const r = { ...s.gml, ...mine, txt: s.txt.trim() }; if (!('t' in mine)) r.t = BL.loc(s.T.verdi());
  for (const k in r) if (r[k] === undefined || r[k] === '') delete r[k]; if (!s.key && BL.hvem) r.av = BL.hvem; return hvem ? BL.medBarn(r, hvem) : r;
}
async function lagre(s, r, tekst, { col = 'log', bli = false } = {}) {
  if (s.opptatt) return false; const f = s.T.feil(); if (f) { ui.toast(f); return false; } if (!klar()) return false;
  if (s.el.contains(document.activeElement)) document.activeElement.blur();
  const sti = s.key || (s.sti ??= `${col}/${BL.nid()}`), til = s.key && s.hvem !== s.fra ? s.hvem : 0; vent(s, true); s.siste = r;
  const u = s.key ? await BL.endre(s.key, r, undefined, s.gml) : await BL.put(sti, r);
  if (!u) { s.feilet = true; vent(s, false); if (!s.key && !s.borte) s.T.sett(BL.ms(r.t));
    if (s.borte) gjem(s); else { s.vedFeil?.(); ord(s, 'Prøv igjen'); } return false; }
  s.lagret = true; clearTimeout(s.ur); if (til && til !== 'b') BL.velgBarn(til); const si = () => { if (!s.key) BL.say(BL.navngi(BL.sagt(u, `Lagret ${tekst}, ${BL.nar(BL.ms(r.t))}.`), r), BL.angre(() => BL.put(sti, null, { taus: true }))); };
  if (s.borte) si(); else if (bli) vent(s, false); else { lukk(); si(); } return true;
}
/* to rader i ett: går den ene galt, tas den andre bort igjen */
async function lagreBegge(s, rader, hva) {
  if (s.opptatt) return false; const f = s.T.feil(); if (f) { ui.toast(f); return false; } if (!klar()) return false;
  if (s.el.contains(document.activeElement)) document.activeElement.blur();
  const stier = s.stier ??= rader.map(() => `log/${BL.nid()}`), bort = i => BL.put(stier[i], null, { taus: true }), t = BL.ms(rader[0].t); vent(s, true);
  const a = await BL.put(stier[0], rader[0]), b = a && await BL.put(stier[1], rader[1], { taus: true });
  if (!b) {
    const igjen = a && !await bort(0); s.feilet = true; s.lagret = igjen; vent(s, false); if (!s.borte) { s.T.sett(t); ord(s, 'Prøv igjen'); } else gjem(s);
    if (a) BL.say(igjen ? `Bare ${hva}n til ${BL.barnNavn(1)} ble lagret. ${BL.barnNavn(2)} mangler.` : `Ikke lagret for noen av dem. Prøv igjen.`); return false;
  }
  s.lagret = true; clearTimeout(s.ur); if (!s.borte) lukk();
  BL.say(BL.sagt(a === 'ko' || b === 'ko' ? 'ko' : a, `Lagret ${hva} til begge, ${BL.nar(t)}.`), BL.angre(async () => { const x = await bort(0), y = await bort(1); return x && y; })); return true;
}
async function slett(s) {
  if (!BL.finn(s.key) && BL.live) { lukk(); return ui.toast('Den er alt slettet.'); } if (!klar()) return;
  vent(s, true); if (!await BL.slett(s.key)) return vent(s, false); s.lagret = true; if (!s.borte) lukk();
}
function vent(s, paa) {
  s.opptatt = paa; s.el.setAttribute('aria-busy', paa); for (const b of s.el.querySelectorAll('.lg-skjema .fot .btn,[data-ferdig],[data-hva],[data-farge],[data-uten]')) b.disabled = paa || ('lagre' in b.dataset && !!s.tom);
  for (const b of s.el.querySelectorAll('[data-b]')) b.disabled = paa; laas(s, paa || !!s.el.querySelector('.lg-svar'));
  clearTimeout(s.ur); if (paa) s.ur = setTimeout(() => { ord(s, 'Lagrer …'); s.vedTreg?.(); }, 450);
}
function borte(s) { if (s.borte) return; s.borte = true; if (S === s) S = null; s.slutt.forEach(f => f()); gjem(s); }
function gjem(s) { if (s.key || s.lagret || s.opptatt || !s.felt || !(s.feilet || (s.type === 'notat' && s.txt.trim()))) return; kladd[s.type + (s.hvem || '')] = { v: { ...les(s), bak: undefined, t: s.T.verdi() }, naar: Date.now() }; }
function fersk(type, n) { const id = kladd[type + n] ? type + n : type + (n ? 'b' : ''), k = kladd[id]; delete kladd[id]; return k && Date.now() - k.naar < 2 * H ? k.v : null; }
const les = s => { const r = s.$('.tid [type=radio]:checked'); return { ...s.felt(), ...(s.hvem ? { hvem: s.hvem } : {}), txt: s.txt, aapen: !!s.$('.lg-notat #lg-txt'), ...(r ? { bak: +r.value } : { t: s.T?.verdi() }) }; };
function fyll(s, v) {
  s.txt = v.txt || ''; s.sett(v); if (v.aapen) notat(s); const t = s.$('#lg-txt'); if (t) t.value = s.txt;
  if (v.t && s.$('.tid')) s.T.sett(v.t); else if (v.bak) { const r = s.$(`.tid [value="${v.bak}"]`); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } } s.mal();
}
function merk(s, k, min, hva) { if (s.key) return; const n = BL.naer(k, s.T.verdi(), min); sett(s.$('.lg-merk'), n ? `<p class="merk">${ikon('info')}<span>${esc(`${hva(n)} er ført ${BL.nar(BL.ms(n.t))}${n.av ? ' av ' + n.av : ''}.`)}</span></p>` : ''); }
const VALG = ['mat', 'bleie', 'sovn', 'pump', 'vekt', 'temp', 'hud', 'dr', 'notat'];
ui.form('mer', rad => {
  const s = { type: 'mer', rad, slutt: [], sett() {}, felt: null, txt: '', trykk(d) { if (d.valg) { glid(() => ui.logg(d.valg)); tilTittel(); } } };
  s.mal = () => { for (const [k, sier] of [['sovn', 'sover nå'], ['hud', 'pågår nå']]) {
    const a = BL[k].aktiv(), b = s.$(`[data-valg=${k}]`), t = a ? BL.dur(Date.now() - a.s) : ''; b.classList.toggle('is-live', !!a); b.querySelector('.tile-sub').textContent = nb(t);
    if (a) b.setAttribute('aria-label', `${TYPE[k].navn}, ${sier}, ${t}`); else b.removeAttribute('aria-label'); } };
  vis(s, 'Loggfør', `<div class="tiles lg-ni" style="--n:3">${VALG.map(k => `<button type="button" class="tile" data-valg="${k}" style="--hue:var(${TYPE[k].farge})"><span class="ring">${ui.bilde(TYPE[k].bilde)}</span><span class="tile-name">${TYPE[k].navn}</span><span class="tile-sub"></span></button>`).join('')}</div>
    <button type="button" class="card row row--card avt-inn" data-valg="prove" style="--hue:var(${TYPE.prove.farge})"><span class="ring ring--s">${ui.bilde(TYPE.prove.bilde)}</span><span class="row-main"><b>Prøve</b><span>Bilirubin, blodsukker, CRP</span></span>${ikon('next', 'row-go')}</button>
    <button type="button" class="card row row--card avt-inn" data-valg="avtale" style="--hue:var(--milk)"><span class="ring ring--s">${ui.bilde('calendar')}</span><span class="row-main"><b>Avtale</b><span>Helsestasjon, besøk, øyeblikk</span></span>${ikon('next', 'row-go')}</button>
    <button type="button" class="lenke lg-bytt" data-valg="ruter">Bytt de fire knappene på I dag</button>`);
});
const HVA = [['v', 'wet', '--wet'], ['a', 'poo', '--poo'], ['va', 'both', '--wet']];
const paret = () => `<div class="lg-par" hidden>${[1, 2].map(i => { const navn = esc(BL.barnNavn(i)); return `<section class="lg-barn tv-${i}"><h3>${BL.tv.ikon(i)}<span>${navn}</span></h3><div class="lg-merk-b"></div><div class="lg-fire" role="group" aria-label="${navn}: hva var i bleien?">${[...HVA, ['t', 'diaper', '--diaper']].map(([k, n, h]) => `<button type="button" class="lg-hva lg-hva--${k}" data-b="${i}" data-bv="${k}">${ring(n, h)}<b class="lg-ord">${k === 't' ? 'Tørr' : k === 'va' ? 'Våt og bæsj' : BL.nm('bl', k)}</b></button>`).join('')}</div><div class="lg-farger-b" role="group" aria-label="${navn}: hvilken farge?" hidden>${BL.OPT.farge.map(([k, n]) => `<button type="button" class="lg-farge" data-b="${i}" data-bf="${k}" data-farge="${k}"><i></i><span>${n}</span></button>`).join('')}</div></section>`; }).join('')}</div>`;
const bleie = (hva, n = 1) => ({ k: 'bleie', v: hva === 'v' || hva === 'va', a: hva === 'a' || hva === 'va', n });
ui.form('bleie', rad => {
  const s = lag('bleie', rad), valg = !s.key && HVA.some(x => x[0] === rad?.valg) ? rad.valg : ''; let hva = valg, farge = '', n = 1, fullt = !!s.key || valg === 'v', byttet = valg ? performance.now() : -1e9;
  if (s.key) { hva = rad.v ? (rad.a ? 'va' : 'v') : rad.a ? 'a' : 't'; farge = rad.farge || ''; n = BL.antall(rad); }
  const skitten = () => hva === 'a' || hva === 'va', alle = q => s.el.querySelectorAll(q), valgt = () => hva + farge, foer = valgt();
  const to = BL.tvil && !s.key, x = { 1: { hva: '', farge: '' }, 2: { hva: '', farge: '' } }, rotet = h => h === 'a' || h === 'va'; s.begge = to;
  s.felt = () => ({ hva, farge, fullt, n, ...(to ? { x: { 1: { ...x[1] }, 2: { ...x[2] } } } : {}) }); s.sett = v => { hva = v.hva || ''; farge = v.farge || ''; fullt = fullt || !!v.fullt; n = BL.antall({ k: 'bleie', n: v.n }); if (to && v.x) for (const i of [1, 2]) Object.assign(x[i], v.x[i]); };
  s.vedHvem = fra => {
    if (!to) return;
    if (s.hvem === 'b') { if (hva && fra !== 'b') x[fra] = { hva, farge }; } else if (fra === 'b') { if (x[s.hvem].hva) ({ hva, farge } = x[s.hvem]); if (hva) fullt = true; }
    ord(s, s.hvem === 'b' ? 'Lagre begge' : 'Lagre');
  };
  const malBegge = () => {
    for (const i of [1, 2]) {
      const del = s.$(`.lg-barn.tv-${i}`), v = x[i]; del.classList.toggle('er-valgt', !!v.hva); del.querySelector('.lg-farger-b').hidden = !rotet(v.hva);
      for (const b of del.querySelectorAll('[data-bv],[data-bf]')) { const paa = b.dataset.bv ? b.dataset.bv === v.hva : b.dataset.bf === v.farge; b.classList.toggle('is-on', paa); b.setAttribute('aria-pressed', paa); }
      BL.som(i, () => { const e = BL.naer('bleie', s.T.verdi(), 15); sett(del.querySelector('.lg-merk-b'), e ? `<p class="merk">${ikon('info')}<span>${esc(`${BL.bleieNavn(e)} er ført ${BL.nar(BL.ms(e.t))}${e.av ? ' av ' + e.av : ''}.`)}</span></p>` : ''); });
    }
    s.$('.fot').hidden = false; tom(s, !(x[1].hva && x[2].hva)); pille(s);
  };
  s.steg = ({ d }) => { n = Math.max(1, Math.min(9, n + d)); s.mal(); sett(s.$('.lg-si'), n > 1 ? `${n} bleier` : 'Én bleie'); };
  s.vedNotat = s.vedFeil = () => { glid(() => { fullt = true; s.mal(); }); };
  s.vedTreg = () => { if (!fullt) { const b = s.$(`[data-hva="${hva}"] .lg-ord`); if (b) b.textContent = 'Lagrer …'; } };
  s.mal = () => {
    if (to) { const b = s.hvem === 'b'; s.$('.lg-par').hidden = !b; s.$('.lg-scene').hidden = s.$('.lg-midt').hidden = b; if (b) { sett(s.$('.lg-merk'), ''); s.$('.lg-bleie').classList.remove('er-fler'); return malBegge(); } }
    s.$('.lg-scene').classList.toggle('er-farge', skitten()); s.$('.lg-farger').inert = !skitten(); s.$('.lg-tre').classList.toggle('er-valgt', !!hva && hva !== 't');
    for (const b of alle('[data-hva]')) { const paa = b.dataset.hva === hva, o = b.querySelector('.lg-ord'); b.classList.toggle('is-on', paa); if (fullt || skitten()) b.setAttribute('aria-pressed', paa); else b.removeAttribute('aria-pressed'); if (!s.opptatt) o.textContent = n > 1 ? BL.bleieNavn(bleie(b.dataset.hva, n)) : BL.tvil && b.dataset.hva === 'va' ? 'Våt og bæsj' : BL.nm('bl', b.dataset.hva); }
    for (const b of alle('[data-farge]')) { const paa = b.dataset.farge === farge; b.classList.toggle('is-on', paa); b.setAttribute('aria-pressed', paa); }
    const uten = skitten() && !fullt; s.$('[data-uten]').hidden = !uten; s.$('[data-hva=t]').hidden = uten; s.$('.fot').hidden = !fullt; tom(s, !hva);
    s.$('.lg-bleie').classList.toggle('er-fler', n > 1); s.$('.lg-antall b').textContent = n; for (const b of alle('[data-step=n]')) b.setAttribute('aria-disabled', n === (b.dataset.d < 0 ? 1 : 9));
    merk(s, 'bleie', 15, BL.bleieNavn); pille(s, n > 1 ? `${n} bleier` : '');
  };
  s.lagre = () => {
    if (s.hvem === 'b') return x[1].hva && x[2].hva && lagreBegge(s, [1, 2].map(i => bygg(s, { ...bleie(x[i].hva), farge: rotet(x[i].hva) ? x[i].farge : '', n: '' }, i)), 'bleie');
    if (!hva) return;
    const r = bygg(s, { ...(s.key && valgt() === foer ? {} : { ...bleie(hva), farge: skitten() ? farge : '' }), n: n > 1 ? n : '' });
    return lagre(s, r, BL.bleieNavn(r).replace(/^./, c => c.toLowerCase()) + (r.farge ? ', ' + BL.nm('farge', r.farge).toLowerCase() : ''));
  };
  s.trykk = (d, e) => {
    if (d.b) { const v = x[d.b]; if (d.bv) { v.hva = d.bv; if (!rotet(v.hva)) v.farge = ''; } else v.farge = v.farge === d.bf ? '' : d.bf; return glid(() => s.mal()); }
    if (d.hva) { if (skitten() !== (d.hva === 'a' || d.hva === 'va')) byttet = e.timeStamp; hva = d.hva; s.mal(); if (!fullt && !skitten()) s.lagre(); else if (!fullt) sett(s.$('.lg-si'), 'Velg farge, eller lagre uten farge.'); }
    if ((d.farge || 'uten' in d) && e.timeStamp - byttet > 350) { farge = 'uten' in d ? '' : fullt && farge === d.farge ? '' : d.farge; s.mal(); if (!fullt) s.lagre(); }
  };
  vis(s, s.key ? 'Endre bleie' : 'Bleie', `<div class="lg-bleie"><div class="lg-merk"></div>${s.T.html}<div class="lg-scene">
      <div class="lg-tre" role="group" aria-label="Hva var i bleien?">${HVA.map(([k, n, h]) => `<button type="button" class="lg-hva lg-hva--${k}" data-hva="${k}">${ring(n, h)}<b class="lg-ord">${BL.nm('bl', k)}</b></button>`).join('')}</div>
      <div class="lg-farger" role="group" aria-label="Hvilken farge?">${BL.OPT.farge.map(([k, n]) => `<button type="button" class="lg-farge" data-farge="${k}"><i></i><span>${n}</span></button>`).join('')}</div></div>
    <div class="lg-midt"><div class="step lg-antall" role="group" aria-label="Antall bleier"><button type="button" class="step-b" data-step="n" data-d="-1" aria-label="Én bleie mindre">${ikon('minus')}</button><p><span>Antall</span><b class="num">1</b></p><button type="button" class="step-b" data-step="n" data-d="1" aria-label="Én bleie til">${ikon('plus')}</button></div>
      <button type="button" class="chip" data-hva="t"><span class="lg-ord">Tørr</span></button><button type="button" class="chip" data-uten><span>Lagre uten farge</span></button></div>${to ? paret() : ''}${NOTAT}<p class="vh lg-si" aria-live="polite"></p></div>`, fot(!s.key));
  if (s.hvem === 'b') ord(s, 'Lagre begge');
  if (skitten() && !fullt) sett(s.$('.lg-si'), 'Velg farge, eller lagre uten farge.');
});
const steg = `<div class="step" role="group" aria-label="Mengde"><button type="button" class="step-b" data-step="tall" data-d="-5" aria-label="5 ml mindre">${ikon('minus')}</button><button type="button" class="step-b" data-step="tall" data-d="5" aria-label="5 ml mer">${ikon('plus')}</button></div>`;
const gram = (v, ferdig) => { const n = BL.num(v); return n == null ? null : Math.round(n < 20 && (ferdig || /[.,]/.test(v)) ? n * 1000 : n); };
const grader = v => { v = v.replace(/\./g, ',').replace(/[^\d,]/g, ''); const i = v.indexOf(','); return i < 0 ? (v.length > 2 ? v.slice(0, 2) + ',' + v.slice(2, 4) : v) : v.slice(0, i) + ',' + v.slice(i + 1).replace(/,/g, '').slice(0, 2); };
const pumpet = (s, n) => { const d0 = BL.sod(s.T.verdi()), id = s.key.slice(4); let sum = s.key ? n || 0 : 0; for (const e of BL.L) if (e.k === 'pump' && e.id !== id && BL.sod(BL.ms(e.t)) === d0) sum += e.ml || 0; return [sum, d0 === BL.dag0() ? 'i dag' : dag(d0)]; };
function endring(s, g) {
  const id = s.key.slice(5), r = BL.wts().filter(w => (w.birth || w.id !== id) && w.d <= s.T.verdi()).at(-1); if (!r) return 'Gram, eller kilo med komma';
  const naar = r.birth ? 'fødselen' : BL.sod(r.d) === BL.sod(s.T.verdi()) ? 'kl. ' + BL.hm(r.d) : dag(r.d), d = g - r.g;
  return g == null ? (r.birth ? `${nb(BL.no(r.g))}${NB}g ved fødselen` : `Sist ${nb(BL.no(r.g))}${NB}g, ${naar}`) : d ? `<b>${d > 0 ? '+' : '−'}${nb(BL.no(Math.abs(d)))}${NB}g</b> siden ${naar}` : `Samme som ${r.birth ? 'ved ' : ''}${naar}`;
}
function feilVekt(s, g) {
  const id = s.key.slice(5), r = BL.wts().filter(w => (w.birth || w.id !== id) && w.d <= s.T.verdi()).at(-1); if (!r) return '';
  return Math.abs(g - r.g) > 250 + 60 * Math.max(0, (s.T.verdi() - r.d) / BL.DAY) ? `${r.birth ? 'Ved fødselen' : 'Sist'} veide babyen ${BL.no(r.g)} g.` : '';
}
const MAAL = {
  pump: { navn: 'Mengde i ml', tom: '0', maks: 3, enhet: () => 'ml', felt: 'ml', rens: v => v.replace(/\D/g, ''), les: v => v === '' ? null : +v, pen: String, gyldig: n => n != null, feil: 'Skriv hvor mange ml',
    start: () => BL.L.find(e => e.k === 'pump' && e.ml != null)?.ml ?? '', under: (n, s) => { const [sum, naar] = pumpet(s, n); return sum ? `Pumpet ${naar} ${nb(BL.n1(sum))}${NB}ml` : `Ingen pumping ført ${naar}`; }, tekst: n => `${BL.n1(n)} ml pumpet`, vis: n => `${BL.n1(n)} ml` },
  vekt: { navn: 'Vekt i gram', tom: '0000', maks: 7, enhet: v => /[.,]/.test(v) && BL.num(v) < 20 ? 'kg' : 'g', felt: 'g', col: 'vekt', rens: v => v.replace(/[^\d.,]/g, ''), les: gram, pen: String, gyldig: n => n >= 500 && n <= 20000, feil: `Mellom 500 og 20${NB}000${NB}g`,
    under: (n, s) => endring(s, n), tekst: n => `${BL.no(n)} g`, vis: n => `${BL.no(n)} g`, raad: BL.vektRad, alvor: () => true },
  temp: { navn: 'Temperatur i grader', tom: '00,0', maks: 5, modus: 'decimal', enhet: () => '°C', felt: 'c', rens: grader, les: v => BL.num(v), pen: n => String(n).replace('.', ',') + (Number.isInteger(n) ? ',0' : ''), gyldig: n => n >= 30 && n <= 43, feil: `Mellom 30 og 43${NB}°C`,
    under: () => 'Mål i rumpa', tekst: n => `${BL.no(n, 1)} °C`, vis: n => `${BL.no(n, 1)} °C`, raad: BL.tempRad, alvor: (n, r) => n >= 37.95 || n < 36 || r.includes('116 117') },
};
const ENDRE = { pump: 'Endre pumping', vekt: 'Endre vekt', temp: 'Endre temperatur' };
function maaling(type, rad) {
  const m = MAAL[type], s = lag(type, rad), felt = () => s.$('#lg-tall'), verdi = f => { const n = m.les(ui.feltVerdi(felt()), f); return n != null && m.gyldig(n) ? n : null; }; let rort = !!s.key;
  s.felt = () => ({ tall: rort ? felt().value : null }); s.sett = v => { if (v.tall != null) { rort = true; felt().value = v.tall; } };
  s.mal = () => {
    const i = felt(); if (!rort && m.start && document.activeElement !== i) i.value = m.start();
    i.previousElementSibling.textContent = ui.feltVerdi(i) || m.tom; s.$('.lg-enhet').textContent = m.enhet(ui.feltVerdi(i)); i.setAttribute('aria-invalid', !!s.feil);
    const n = verdi(); sett(s.$('#lg-under'), s.feil ? ikon('warn') + esc(s.feil) : m.under(n, s)); if (type === 'pump') merk(s, 'pump', 45, e => `${BL.n1(e.ml)}${NB}ml`); pille(s, n == null ? '' : m.vis(n)); tom(s, ui.feltVerdi(i) === '');
  };
  s.skriv = () => { rort = true; s.feil = ''; const i = felt(), v = m.rens(i.value); if (v !== i.value) { const p = Math.max(0, v.length - (i.value.length - i.selectionEnd)); i.value = v; i.setSelectionRange(p, p); } s.mal(); };
  s.steg = ({ d }) => { if (document.activeElement === felt()) felt().blur(); const n = m.les(felt().value) || 0; rort = true; s.feil = ''; felt().value = Math.min(999, Math.max(0, d > 0 ? Math.floor(n / 5) * 5 + 5 : Math.ceil(n / 5) * 5 - 5)); s.mal(); };
  s.lagre = async () => {
    const n = verdi(true); if (n == null) { s.feil = m.feil; s.mal(); felt().focus({ preventScroll: true }); synlig(s); return; }
    if (type === 'vekt' && !(s.key && rad.g === n) && s.sikker !== n) { const t = s.som(() => feilVekt(s, n)); if (t) { if (!await ui.ask(`Stemmer ${BL.no(n)} g?`, t, 'Ja, det stemmer')) return; s.sikker = n; } }
    felt().value = m.pen(n); rort = true; s.mal(); const raad = s.som(() => m.raad?.(n)) || '', prov = () => lagre(s, bygg(s, type === 'vekt' ? { g: n } : { k: type, [m.felt]: n }), m.tekst(n), { col: m.col, bli: !!raad });
    if (raad) svar(s, { vis: m.vis(n), raad, alvor: m.alvor(n, raad), prov, inne: () => { const r = BL.finn(s.key || s.sti); return !!r && !r.venter && r[m.felt] === n; } }); else prov();
  };
  const tall = `<span class="tallb num"><span aria-hidden="true"></span><input class="tall" id="lg-tall" type="text" inputmode="${m.modus || 'numeric'}" placeholder="${m.tom}" maxlength="${m.maks}" autocomplete="off" enterkeyhint="done" aria-label="${m.navn}" aria-describedby="lg-under"></span>`, enhet = '<span class="lg-enhet"></span>', under = '<p class="lg-under" id="lg-under" aria-live="polite"></p>', r = ring(TYPE[type].bilde, TYPE[type].farge);
  vis(s, s.key ? ENDRE[type] : TYPE[type].navn, `<div class="lg-merk"></div><div class="sheet-body">${type === 'pump' ? `<div class="lg-to">${r}<div><p class="mix-tot">${tall} ${enhet}</p>${steg}${under}</div></div>` : `<label class="lg-to" for="lg-tall">${r}<span><span class="lg-felt">${tall}${enhet}</span>${under.replace(/p(?=[ >])/g, 'span')}</span></label>`}</div>${s.T.html}${NOTAT}`, fot(!s.key));
  if (s.key && felt().value === '') { felt().value = rad[m.felt] == null ? '' : m.pen(rad[m.felt]); s.mal(); }
  s.el.addEventListener('focusin', e => { if (e.target.id === 'lg-tall') ui.tomFelt(e.target); });
  s.el.addEventListener('focusout', e => { if (e.target.id !== 'lg-tall') return; ui.fyllFelt(e.target); const n = verdi(true); if (n != null && rort) { felt().value = m.pen(n); s.mal(); } });
  s.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'lg-tall') { e.preventDefault(); s.lagre(); } });
}
for (const k in MAAL) ui.form(k, rad => maaling(k, rad));
function svar(s, { vis: tall, raad, alvor, prov, inne }) {
  const v = document.createElement('div'), [t, enhet] = tall.split(' '), $ = q => v.querySelector(q), mal = s.mal; v.className = 'lg-svar';
  v.innerHTML = `<div class="sheet-body"><div class="lg-to">${ring(TYPE[s.type].bilde, alvor ? '--warn' : '--late')}<div><p class="mix-tot lg-verdi"><b class="num">${esc(nb(t))}</b> ${esc(enhet)}</p><p class="lg-under" role="status"></p><button type="button" class="lenke" data-tilbake>Endre</button></div></div>
      <div class="raad lg-raad${alvor ? '' : ' raad--mild'}" role="alert" tabindex="-1">${ikon('warn')}<p>${esc(raad)}</p></div></div>
    <div class="fot"><button type="button" class="btn ${alvor ? 'btn--main' : 'btn--line'}" data-ring>${ikon('phone')}<span>Når dere skal ringe</span></button><button type="button" class="btn btn--quiet" data-ferdig></button></div>`;
  const status = (n, txt) => { sett($('.lg-under'), (n ? ikon(n) : '') + esc(txt)); v.dataset.status = n; $('[data-ferdig]').textContent = n === 'warn' ? 'Prøv å lagre igjen' : 'Ferdig'; };
  const send = async () => { status('', 'Lagrer …'); const ok = await prov(); if (!s.borte) ferdig(ok); };
  const ferdig = ok => ok && !inne() ? status('timer', 'Ikke lagret ennå. Telefonen prøver igjen.') : status(ok ? 'check' : 'warn', ok ? `Lagret ${BL.nar(BL.ms(s.siste.t))}` : 'Ikke lagret ennå');
  s.mal = () => { if (v.dataset.status === 'timer' && inne()) ferdig(true); };
  const linje = s.$('.lg-flytt'); glid(() => { s.$('.lg-skjema').hidden = true; if (linje) linje.hidden = true; s.el.append(v); laas(s, true); }); ark.scrollTop = 0; $('.lg-raad').focus({ preventScroll: true });
  v.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if ('ferdig' in d && !s.opptatt) { if (v.dataset.status === 'warn') send(); else lukk(); }
    if ('tilbake' in d && !s.opptatt) { if (s.lagret) { const k = s.key || s.sti; ui.logg(s.type, { ...(BL.finn(k) || s.siste), key: k }); } else glid(() => { v.remove(); s.$('.lg-skjema').hidden = false; if (linje) linje.hidden = false; laas(s, false); s.mal = mal; mal(); }); }
  });
  send();
}
const klokke = ms => { const x = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(x / 3600), p = n => String(n).padStart(2, '0'); return (h ? h + ':' : '') + p(Math.floor(x / 60) % 60) + ':' + p(x % 60); };
const varighet = ms => { const m = Math.max(0, Math.round(ms / MIN)), h = Math.floor(m / 60); return (h ? `${h}<small>t</small>` : '') + (m % 60 || !h ? `${m % 60}<small>min</small>` : ''); };
ui.form('hud', rad => {
  const s = lag('hud', rad), hud = BL.hud, gml = s.key ? BL.ms(rad.slutt) : NaN; let syn = '', fra = s.T, til = null, slag;
  const idag = () => hud.total(BL.dag0(), Date.now()), hvemPille = () => BL.tvil ? '<span class="btn-val"></span>' : '';
  const ramme = (bunn, tider) => `<div class="sheet-body"><div class="lg-to">${ring('heart', '--pump')}<div><p class="navn lg-merke"></p><p class="lg-stor num"></p><p class="lg-under"></p></div></div></div>${tider}${syn === 'ferdig' ? '' : `<p class="lg-hold">${esc(window.BLI?.TRYGG?.hold || '')}</p>`}<div class="fot">${bunn}</div>`;
  const hoved = (a, ekstra = '') => `<button type="button" class="btn btn--main" data-lagre><span>${a}</span>${ekstra}</button>`, stille = (a, d, c = '') => `<button type="button" class="btn btn--quiet ${c}" ${d}>${a}</button>`;
  function ga(n) {
    syn = n; clearInterval(slag); let html;
    if (n === 'ferdig') {
      const na = Date.now(); if (!s.key) { til = ui.tid({ t: na, navn: 'Til', endret: () => s.mal() }); fra = ui.tid({ t: na - H, navn: 'Fra', endret: () => s.mal() }); }
      else { fra = ui.tid({ t: fra.verdi(), navn: 'Fra', endret: () => s.mal() }); if (isFinite(gml)) til = ui.tid({ t: gml, navn: 'Til', endret: () => s.mal() }); }
      s.T = fra; html = ramme(hoved(s.key ? 'Lagre endringen' : 'Lagre', s.key ? '' : hvemPille()) + (s.key ? stille('Slett', 'data-slett', 'btn--slett') : stille('Tilbake', 'data-tilbake')), `<div class="lg-fratil"><div><p class="navn">Fra</p>${fra.html}</div><div><p class="navn">Til</p><div class="lg-til"></div></div></div>`);
    } else {
      s.T = ui.tid({ navn: n === 'gaar' ? 'Når sluttet dere?' : 'Når startet dere?', endret: () => { if (s.el) s.mal(); } });
      html = ramme((n === 'gaar' ? hoved('Avslutt', '<span class="btn-val"></span>') : hoved('Start nå', hvemPille())) + stille('Før inn en ferdig økt', 'data-ferdig'), s.T.html); if (n === 'gaar') slag = setInterval(() => s.mal(), 1000);
    }
    return html;
  }
  const tegnTil = () => { const b = s.$('.lg-til'); if (!b) return; b.innerHTML = til ? til.html : `<div class="chips"><button type="button" class="chip is-on" aria-pressed="true"><span>Pågår</span></button><button type="button" class="chip" data-slutt><span>Sett slutt</span></button></div>`; if (til) til.koble(s.el); };
  const bruk = n => { bytt(s, ga(n)); if (n === 'ferdig') { tegnTil(); s.mal(); } };
  s.slutt.push(() => clearInterval(slag)); s.felt = () => ({ syn, fra: fra.verdi(), til: til ? til.verdi() : null });
  s.sett = v => { if (v.syn !== 'ferdig') return; if (syn !== 'ferdig') bruk('ferdig'); if (v.til) { til ||= ui.tid({ t: v.til, navn: 'Til', endret: () => s.mal() }); tegnTil(); til.sett(v.til); } fra.sett(v.fra); };
  s.mal = () => {
    const stor = s.$('.lg-stor'); if (!stor) return; const a = hud.aktiv(), na = Date.now(), t = s.T.verdi(), m = s.$('.lg-merke'), u = s.$('.lg-under'); s.$('.lg-to').classList.toggle('is-live', syn === 'gaar');
    if (syn === 'start') { if (a && !s.opptatt) return bruk('gaar'); const bak = na - t > MIN; m.textContent = bak ? 'Startet' : 'Starter nå'; stor.textContent = BL.hm(t); sett(u, idag() > MIN ? `I dag ${nb(BL.dur(idag()))}` : 'Ingen økt ført i dag'); ord(s, bak ? `Start fra ${BL.hm(t)}` : 'Start nå'); pille(s, '', true); }
    else if (syn === 'gaar') { if (!a) return s.opptatt ? undefined : bruk('start'); m.textContent = 'Pågår'; stor.textContent = klokke(t - a.s); sett(u, `Siden ${BL.nar(a.s).replace('kl. ', '')}`); pille(s); }
    else { const til_ = til ? til.verdi() : na, d = til_ - fra.verdi(); m.textContent = til ? 'Varte' : 'Har vart'; sett(stor, d > 0 ? varighet(d) : '–'); sett(u, s.rad?.rett && !til ? 'Når sluttet den?' : BL.dagnavn(fra.verdi())); if (!s.key) pille(s, '', true); }
  };
  s.trykk = d => { if ('ferdig' in d) bruk('ferdig'); if ('tilbake' in d) { bruk(hud.aktiv() ? 'gaar' : 'start'); } if ('slutt' in d) { const a = fra.verdi(); til = ui.tid({ t: s.rad?.rett ? a + H : Date.now(), navn: 'Til', endret: () => s.mal() }); tegnTil(); s.mal(); } };
  s.lagre = async () => {
    if (syn === 'ferdig') {
      const a = fra.verdi(), b = til?.verdi(), f = fra.feil() || til?.feil() || (til && BL.loc(b) <= BL.loc(a) ? 'Slutten må være etter starten.' : til && b - a > hud.MAX ? 'Over 12 timer er for lenge. Sjekk tidene.' : !til && Date.now() - a > hud.MAX ? 'Sett når den sluttet.' : ''); if (f) return ui.toast(f);
      return lagre(s, bygg(s, { k: 'hud', t: BL.loc(a), slutt: til ? BL.loc(b) : '' }), `${BL.dur(b - a)} hud mot hud`);
    }
    if (!klar()) return; vent(s, true); const r = syn === 'gaar' ? (await hud.stopp(s.T.verdi())).p : await hud.start(s.T.verdi()); if (r) { s.lagret = true; if (!s.borte) lukk(); } else if (!s.borte) { vent(s, false); s.mal(); }
  };
  const forste = s.key ? 'ferdig' : hud.aktiv() ? 'gaar' : 'start'; vis(s, s.key ? 'Endre hud mot hud' : 'Hud mot hud', ga(forste)); if (forste === 'ferdig') { tegnTil(); s.mal(); }
});
ui.form('notat', rad => {
  const s = lag('notat', rad);
  s.begge = true; let ur = 0, sist = null; const dato = () => { const f = BL.live ? BL.notatAvtale({ txt: s.txt, t: BL.loc(s.T.verdi()) }) : null, a = f && f.dag >= BL.dag0() && !(f.kl && BL.ms(f.t) < Date.now()) ? f : null, d = a && BL.loc(a.dag).slice(0, 10), h = !a ? '' : BL.A.some(x => String(x.t).slice(0, 10) === d) ? `<p class="merk">${ikon('check')}<span>${BL.dato(a.dag, { weekday: 'long' }).replace(/^./, c => c.toUpperCase())} ${nb(BL.dato(a.dag))} står i kalenderen.</span></p>` : `<p>Dette ser ut som en avtale ${BL.dato(a.dag, { weekday: 'long' })} ${nb(BL.dato(a.dag))}${a.kl ? ' kl.' + NB + a.kl : ''}.</p><button type="button" class="chip is-on" data-kal><span>Legg i kalenderen</span></button>`; s.avt = a; if (h !== sist) { sist = h; const vis = () => sett(s.$('.lg-dato'), h); if (ui.ark === 'notat') glid(vis); else vis(); } };
  s.slutt.push(() => clearTimeout(ur));
  s.mal = () => { const igjen = 2000 - s.txt.length; sett(s.$('.lg-under'), igjen < 200 ? `${igjen} tegn igjen` : ''); pille(s); tom(s, !s.txt.trim()); clearTimeout(ur); if (sist == null) dato(); else ur = setTimeout(() => s.som(dato), 450); };
  s.trykk = d => { if ('kal' in d && s.avt) ui.loggOver('avtale', { t: s.avt.t, k: s.avt.k, navn: s.avt.navn, ...(s.hvem ? { hvem: s.hvem } : {}) }); };
  s.lagre = () => s.txt.trim() && lagre(s, bygg(s, { k: 'notat' }), s.hvem === 'b' ? 'notat til begge' : 'notat');
  vis(s, s.key ? 'Endre notat' : 'Notat', `<div class="lg-skriv"><textarea class="felt" id="lg-txt" rows="5" maxlength="2000" placeholder="Hva vil dere huske?" aria-label="Notat"></textarea><p class="lg-under" role="status"></p><div class="lg-dato" role="status"></div></div>${s.T.html}`, fot(!s.key));
});
const vei = () => ['mm', 'mme'].includes(BL.I.ern) ? BL.I.ern : '';
function draape(d) {
  const e = vei(), g = BL.gitt(d.k), st = BL.drStart(d), n = st == null ? null : Math.round((st - BL.dag0()) / BL.DAY), tab = window.BLI.DRTABELL.rader;
  const for_ = d.k === 'jern' ? (BL.kilo() >= 3.5 ? ', fra 3,5 kg' : ', til babyen veier 3,5 kg') : e === 'mme' ? ', ' + tab[0][2].replace(/^\d+, /, '') : '';
  return { g, dose: `${e ? BL.dose(d.k, e) : `${BL.dose(d.k, 'mm')} eller ${BL.dose(d.k, 'mme')}`} dråper`, middel: d.middel.replace(/ dråper$/, '') + for_, venter: !g && (n == null || n > 0),
    naar: g ? `Gitt i dag kl. ${String(g.t).slice(11, 16)}` : n == null ? `Starter ved ${d.ved}` : n > 0 ? `Starter ${BL.dato(st)}, ${n === 1 ? 'i morgen' : `om ${n} dager`}` : d.til.replace(/\.$/, '') };
}
ui.form('dr', rad => {
  if (rad?.key) {
    const s = lag('dr', rad), d = BL.DR.find(x => x.k === rad.hva) || BL.DR[0]; s.lagre = () => lagre(s, bygg(s, {}), d.navn);
    return vis(s, `Endre ${rad.hva === 'jern' ? 'jern' : 'D-vitamin'}`, `<div class="sheet-body"><div class="lg-to">${ring('dropper', TYPE.dr.farge)}<div><p class="lg-ordet">${d.navn}</p><p class="lg-under">Ført som gitt</p></div></div></div>${s.T.html}`, fot(false));
  }
  const s = { type: 'dr', rad, slutt: [], txt: '', felt: null, sett() {}, T: null };
  let bytter = false; s.vedHvem = () => { bytter = false; };
  s.mal = () => {
    const e = vei(); s.$('.lg-ern').hidden = !!e && !bytter; s.$('.lg-regnet').hidden = !e || bytter; s.$('.lg-regnet span').textContent = `Regnet for mest ${BL.nm('inn', e).toLowerCase()}`; s.$('.lg-ern .seg-thumb').hidden = !e; s.$('.lg-ern .seg').style.setProperty('--i', e === 'mme' ? 1 : 0); for (const i of s.el.querySelectorAll('.lg-ern input')) i.checked = i.value === e;
    const x = BL.dogn(); sett(s.$('.lg-hint'), x.ml ? `Siste døgn fikk babyen ${BL.pct(x)}${NB}% morsmelk.` : 'Det avgjør hvor mange dråper babyen skal ha.');
    for (const d of BL.DR) { const r = draape(d), k = s.$(`[data-dr=${d.k}]`), h = k.querySelector('.tikk'); sett(k.querySelector('.lg-dose'), esc(r.dose)); sett(k.querySelector('.lg-middel'), esc(r.middel)); sett(k.querySelector('.lg-naar'), esc(r.naar)); h.hidden = r.venter; k.querySelector('[data-likevel]').hidden = !r.venter; h.classList.toggle('is-on', !!r.g); h.setAttribute('aria-pressed', !!r.g); h.setAttribute('aria-label', r.g ? `${d.navn}, ${r.naar.toLowerCase()}` : `Kryss av: ${d.navn} gitt i dag`); }
  };
  let sist = -1e9;
  s.trykk = async (d, e) => { if ('bytt' in d) return glid(() => { bytter = true; s.mal(); }); if (!d.gi || s.opptatt) return; if ('likevel' in d) { const for_ = e.timeStamp - sist; sist = e.timeStamp; if (for_ < 500) return; }
    s.opptatt = true; await BL.giDraper(d.gi); s.opptatt = false; if (!s.borte) s.mal(); };
  vis(s, 'Dråper', `<div class="lg-ern"><p class="navn" id="lg-ern">Hva får babyen mest av?</p><div class="seg" role="radiogroup" aria-labelledby="lg-ern" style="--n:2"><label><input type="radio" name="lg-ern" value="mm"><span>Morsmelk</span></label><label><input type="radio" name="lg-ern" value="mme"><span>Erstatning</span></label><i class="seg-thumb"></i></div><p class="lg-hint"></p></div><p class="lg-regnet"><span></span><button type="button" class="lenke" data-bytt>Bytt</button></p>
    ${BL.DR.map(d => `<section class="card lg-dr" data-dr="${d.k}" style="--hue:var(${TYPE.dr.farge})">${ring(d.bilde, TYPE.dr.farge)}<div><h3>${d.navn}</h3><p class="lg-dose num"></p></div><button type="button" class="tikk" data-gi="${d.k}">${ikon('check')}</button><button type="button" class="lenke" data-gi="${d.k}" data-likevel aria-label="Før likevel: ${d.navn}">Før likevel</button><div class="lg-om"><p class="lg-middel"></p><p class="lg-naar"></p></div></section>`).join('')}<p class="lg-fin">${esc(window.BLI.DRTABELL.note)}</p>`);
  s.el.addEventListener('change', async e => { if (e.target.name !== 'lg-ern') return; const i = e.target; s.$('.lg-ern .seg-thumb').hidden = false; s.$('.lg-ern .seg').style.setProperty('--i', i.value === 'mme' ? 1 : 0); await BL.innstill({ ern: i.value }, s.hvem); if (!s.borte) s.mal(); });
});
const SLAGENE = [...Object.entries(BL.PROVER).map(([k, p]) => [k, p.navn]), ['annet', 'Annet']], ANNEN = { navn: 'Annet', enhet: '', des: 3, maks: 100000 };
const chips = (data, navn, l) => `<div class="chips" role="group" aria-label="${navn}">${l.map(([k, n]) => `<button type="button" class="chip" data-${data}="${k}"><span>${n}</span></button>`).join('')}</div>`;
ui.form('prove', rad => {
  const s = lag('prove', rad), felt = () => s.$('#lg-tall'), tekst = id => s.$(id).value.trim(); let hva = s.key ? rad.hva : 'bili', maate = rad?.maate === 'hud' ? 'hud' : 'blod';
  const P = () => BL.PROVER[hva] || ANNEN, penn = v => String(v).replace('.', ',');
  const feil = n => n == null ? 'Skriv tallet' : n > P().maks ? `Høyst ${BL.no(P().maks)}${P().enhet ? NB + P().enhet : ''}` : !P().des && !Number.isInteger(n) ? 'Hele tall, uten komma' : P().des === 1 && +n.toFixed(1) !== n ? 'Høyst én desimal' : !n && !['crp', 'annet'].includes(hva) ? 'Tallet må være over 0' : '';
  const rens = v => { const [a, ...b] = v.replace(/\./g, ',').replace(/[^\d,]/g, '').split(','); return b.length ? a + ',' + b.join('').slice(0, P().des || 1) : a; };
  s.felt = () => ({ hva, maate, tall: felt().value, navn: s.$('#lg-hva').value, enhet: s.$('#lg-enh').value });
  s.sett = v => { hva = v.hva || 'bili'; maate = v.maate || 'blod'; felt().value = v.tall || ''; s.$('#lg-hva').value = v.navn || ''; s.$('#lg-enh').value = v.enhet || ''; };
  s.mal = () => {
    const i = felt(), p = P(), enhet = hva === 'annet' ? tekst('#lg-enh') : p.enhet, n = BL.num(i.value);
    for (const [d, x] of [['slag', hva], ['maate', maate]]) for (const b of s.el.querySelectorAll(`[data-${d}]`)) { const paa = b.dataset[d] === x; b.classList.toggle('is-on', paa); b.setAttribute('aria-pressed', paa); }
    s.$('.lg-annet').hidden = hva !== 'annet'; s.$('.lg-maate').hidden = hva !== 'bili'; i.placeholder = p.des === 1 ? '0,0' : '0'; i.previousElementSibling.textContent = i.value || i.placeholder; i.inputMode = p.des ? 'decimal' : 'numeric';
    i.setAttribute('aria-label', `${hva === 'annet' ? tekst('#lg-hva') || 'Svaret' : p.navn}${enhet ? ' i ' + enhet : ''}`); i.setAttribute('aria-invalid', !!s.feil); s.$('.lg-enhet').textContent = enhet;
    sett(s.$('#lg-under'), s.feil ? ikon('warn') + esc(s.feil) : ''); s.$('.lg-gulsott').hidden = hva !== 'bili' || !BL.papir?.skjema().linje;
    pille(s, n == null || feil(n) ? '' : i.value.replace(/^,/, '0,').replace(/,$/, '')); tom(s, i.value === '');
  };
  s.skriv = () => { s.feil = ''; const i = felt(), v = rens(i.value); if (v !== i.value) i.value = v; s.mal(); };
  s.trykk = d => { if (!d.slag && !d.maate) return; s.feil = ''; glid(() => { hva = d.slag || hva; maate = d.maate || maate; s.mal(); }); };
  s.lagre = () => {
    const n = BL.num(felt().value), uten = hva === 'annet' && !tekst('#lg-hva');
    s.feil = uten ? 'Skriv hva slags prøve' : feil(n); if (s.feil) { s.mal(); const i = uten ? s.$('#lg-hva') : felt(); i.focus({ preventScroll: true }); synlig(s); return; }
    const r = bygg(s, { k: 'prove', hva, v: n, maate: hva === 'bili' ? maate : '', navn: hva === 'annet' ? tekst('#lg-hva') : '', enhet: hva === 'annet' ? tekst('#lg-enh') : '' }), o = BL.proveOrd(r);
    return lagre(s, r, `${hva === 'bili' || hva === 'sukker' || hva === 'hb' ? o.navn.toLowerCase() : o.navn} ${o.tall}`);
  };
  const inn = (id, navn, maks) => `<label><span class="navn">${navn}</span><input class="felt" id="${id}" type="text" maxlength="${maks}" autocomplete="off" enterkeyhint="done"></label>`;
  vis(s, s.key ? 'Endre prøve' : 'Prøve', `<div class="lg-prove">${chips('slag', 'Hva slags prøve?', SLAGENE)}<div class="lg-annet">${inn('lg-hva', 'Hva', 40)}${inn('lg-enh', 'Enhet', 16)}</div>
    <label class="lg-to" for="lg-tall">${ring(TYPE.prove.bilde, TYPE.prove.farge)}<span><span class="lg-felt"><span class="tallb num"><span aria-hidden="true"></span><input class="tall" id="lg-tall" type="text" maxlength="7" autocomplete="off" enterkeyhint="done" aria-describedby="lg-under"></span><span class="lg-enhet"></span></span><span class="lg-under" id="lg-under" aria-live="polite"></span></span></label>
    <div class="lg-maate">${chips('maate', 'Hvordan ble den tatt?', [['blod', 'Blodprøve'], ['hud', 'Målt på huden']])}</div><p class="lg-under lg-gulsott">Vises også under Gulsott i Informasjon</p></div>${s.T.html}${NOTAT}`, fot(!s.key));
  if (s.key && felt().value === '') { felt().value = penn(rad.v ?? ''); s.$('#lg-hva').value = rad.navn || ''; s.$('#lg-enh').value = rad.enhet || ''; s.mal(); }
  s.el.addEventListener('input', e => { if (e.target.id === 'lg-hva' || e.target.id === 'lg-enh') { s.feil = ''; s.mal(); } });
  s.el.addEventListener('focusin', e => { if (e.target.id === 'lg-tall') ui.tomFelt(e.target); });
  s.el.addEventListener('focusout', e => { if (e.target.id === 'lg-tall') { ui.fyllFelt(e.target); s.mal(); } });
  s.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('#lg-tall,#lg-hva,#lg-enh')) { e.preventDefault(); s.lagre(); } });
});
BL.on('render', () => S?.mal()); BL.on('tick', () => S?.mal());
BL.hot('logg', () => S ? { type: S.type, rad: S.rad?.key ? S.rad : null, v: S.felt ? les(S) : null } : undefined, d => setTimeout(() => ui.logg(d.type, d.rad || d.v ? { ...d.rad, ...(d.v ? { utkast: d.v } : {}) } : undefined), 0));
})();
