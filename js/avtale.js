(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { H, esc, loc } = BL, { ikon, bilde } = ui, NB = '\u00a0';
const ark = document.getElementById('sheet'), toast = document.getElementById('toast');
let S = null, kladd = null;
const VALG = [['hs', 'første kontroll'], ['sy', 'poliklinikken'], ['vx', 'rotavirus'], ['be', 'mormor og morfar'], ['mp', 'første bad'], ['an', 'fotograf']];
const slag = k => BL.SLAG[k] || BL.SLAG.an, valgNavn = k => k === 'an' ? 'Annet' : slag(k)[0];
const idag = () => loc(Date.now()).slice(0, 10), ms = F => +BL.D(F.d + (F.kl ? 'T' + F.kl : 'T00:00'));
const kort = (d, o) => BL.dato(+BL.D(d), o).replace(/\./g, '');
const dagOrd = d => `${kort(d, { weekday: 'short' })} ${BL.dato(+BL.D(d), { day: 'numeric', month: 'short' }).replace(/\.$/, '')}${Math.abs(BL.dagnr(BL.D(d)) - BL.dagnr(Date.now())) > 300 ? ' ' + d.slice(0, 4) : ''}`;
const harVaert = F => F.kl ? ms(F) < Date.now() - H : F.d < idag();
function startKl(F) { const n = new Date(), nu = F.d === idag(), t = n.getHours() + 1; return F.k === 'mp' ? nu ? BL.hm(Math.floor(n / 3e5) * 3e5) : '12:00' : nu && t > 10 ? (t > 23 ? '23' : t) + ':00' : '10:00'; }
const satt = (plan, ikke) => BL.A.find(a => a.plan === plan && 'avtaler/' + a.id !== ikke);
/* f for barnet arket gjelder. Gjelder det begge, spørres begge. */
const forHvem = (v, f) => v === 'b' ? BL.som(1, f) || BL.som(2, f) : BL.som(v, f);
function felter(r, ny) {
  const t = String(r.t ?? ''), g = ny && BL.grunn(), fodt = g ? loc(g.B).slice(0, 10) : ''; let d = /^\d{4}-\d\d-\d\d/.test(t) && !isNaN(BL.D(t.slice(0, 10))) ? t.slice(0, 10) : idag(); if (d < fodt) d = fodt;
  return { d, kl: /^\d\d:\d\d$/.test(t.slice(11, 16)) ? t.slice(11, 16) : '', k: String(r.k ?? ''), til: '', navn: String(r.navn ?? ''), sted: String(r.sted ?? ''), txt: String(r.txt ?? '') };
}
function forslag(s) {
  const F = s.F; if (s.plan || !['hs', 'vx'].includes(F.k)) return null; const n = BL.dagnr(BL.D(F.d)), unna = h => Math.max(0, BL.dagnr(h.fra) - n, n - BL.dagnr(h.til)), l = BL.som(s.hvem === 'b' ? BL.barn : s.hvem, () => BL.hendelser()).filter(h => h.plan && h.k === F.k);
  return l.find(h => h.id === F.til) || l.filter(h => !h.avt && !(s.hvem === 'b' && forHvem('b', () => satt(h.id))) && unna(h) <= 10).sort((a, b) => unna(a) - unna(b))[0] || null;
}
const spennOrd = h => { const m = t => BL.dato(t, { month: 'short' }).replace('.', ''), a = new Date(h.fra), b = new Date(h.til); return h.til > h.fra ? `${a.getDate()}.${a.getMonth() === b.getMonth() ? '' : ' ' + m(a)}–${b.getDate()}. ${m(b)}` : `${a.getDate()}. ${m(a)}`; };
ui.form('avtale', rad => {
  if (rad?.utkast) return aapne(rad.utkast);
  let { key = '', forslag: tid, ...r } = rad || {};
  if (!key && r.plan) { const a = satt(r.plan); if (a) { r = a; key = 'avtaler/' + a.id; } }
  const hvem = !BL.tvil ? undefined : key || r.barn != null ? BL.barnAv(r) : r.hvem ? r.hvem === 'b' ? 'b' : +r.hvem : r.plan ? BL.barn : 'b';
  const sig = key ? '' : JSON.stringify([...[r.t, r.k, r.navn, r.plan].map(x => x || 0), ...(BL.tvil && hvem !== 'b' ? [hvem] : [])]), g = !key && kladd?.sig === sig && Date.now() - kladd.naar < 2 * H ? kladd.x : null; if (g) husk(null);
  if (g) return aapne({ ...g, hentet: true });
  const F = felter(r, !key), m = /^(\d\d)(\d\d)$/.exec(tid || ''); if (m && m[1] < 24 && m[2] < 60) F.kl = m[1] + ':' + m[2];
  aapne({ key, sig, plan: r.plan || '', gml: key ? BL.strip(r) : null, F, hvem });
});
const KLOKKE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/></svg>';
function apneKontroll(s) {
  const id = s.key.slice(8), h = id && BL.kontroll && BL.hendelser().find(h => h.avt?.id === id); if (!h || !BL.erKontroll(h)) return '';
  return `<button type="button" class="row row--press avt-kontroll" data-kontroll="${esc(id)}"><span class="ring ring--s" style="--hue:var(--health)">${bilde('stetho')}</span><span class="row-main"><b>Åpne kontroll</b><span>Vekt, siste 24 timer og spørsmål</span></span><span class="row-end">${ikon('next')}</span></button>`;
}
function aapne(x) {
  const s = { key: '', sig: '', plan: '', gml: null, sti: '', ...x, F: { ...x.F }, slutt: [] };
  if (BL.tvil) s.hvem ??= s.gml ? BL.barnAv(s.gml) : 'b';
  const F = s.F, [, b, farge] = slag(F.k), fast = !!s.plan || !!F.k && !VALG.some(v => v[0] === F.k);
  const mer = (n, navn, felt) => `<div class="avt-felt" data-felt="${n}"${F[n] ? '' : ' hidden'}><label class="navn" for="avt-${n}">${navn}</label>${felt}</div>`;
  const velg = fast ? '' : `<div class="avt-slag" role="radiogroup" aria-label="Hva er det?">${VALG.map(([k]) => `<label class="avt-valg" style="--hue:var(${slag(k)[2]})"><input type="radio" name="avt-k" value="${k}"><span class="ring">${bilde(slag(k)[1])}</span><span>${valgNavn(k)}</span></label>`).join('')}</div>`;
  const navn = '<input class="felt" id="avt-navn" maxlength="80" autocomplete="off" enterkeyhint="done" aria-label="Navn, valgfritt">', under = ui.ark;
  const el = ui.sheet({ id: 'avtale', title: s.key ? 'Endre avtale' : s.plan ? 'Sett tid' : 'Ny avtale', klasse: 'sheet--lg', over: !!under && under !== 'mer' && under !== 'avtale', onClose: () => borte(s), hvem: { paa: s.hvem, begge: true, endret: v => { if (s.opptatt) return; s.hvem = v; s.hentet = false; mal(s); } }, body: `<div class="avt">${apneKontroll(s)}${velg}
    ${fast ? `<div class="avt-hode"><span class="ring" style="--hue:var(${farge})">${bilde(b)}</span>${navn}</div>` : navn}
    <div class="avt-naar"><div class="avt-fl avt-dag"><span>${ikon('calendar')}Dag</span><b></b><small></small><input type="date" id="avt-d" aria-label="Dag"></div>
      <div class="avt-fl avt-kl"><span>${KLOKKE}Tid</span><b class="num"></b><small></small><input type="time" id="avt-t" aria-label="Klokkeslett, valgfritt"><button type="button" class="avt-x" data-uten aria-label="Ta bort klokkeslettet, så gjelder det hele dagen">${ikon('close')}</button></div></div>
    <div class="avt-er"></div><div class="avt-si" role="status"></div>
    ${mer('sted', 'Sted', '<input class="felt" id="avt-sted" maxlength="120" autocomplete="off" enterkeyhint="done">')}${mer('txt', 'Notat', '<textarea class="felt" id="avt-txt" rows="2" maxlength="1000"></textarea>')}
    <div class="avt-mer"><button type="button" class="lenke" data-mer="sted">${ikon('plus')}Sted</button><button type="button" class="lenke" data-mer="txt">${ikon('plus')}Notat</button></div></div>
    <div class="fot"><button type="button" class="btn btn--main" data-lagre><span>Lagre</span><span class="btn-val"></span></button>${s.key ? '<div class="avt-par"><button type="button" class="btn btn--quiet" data-kryss></button><button type="button" class="btn btn--quiet btn--slett" data-slett>Slett</button></div>' : ''}</div>` });
  S = s; s.el = el; s.$ = q => el.querySelector(q); const tekst = { 'avt-navn': 'navn', 'avt-sted': 'sted', 'avt-txt': 'txt' };
  for (const i in tekst) s.$('#' + i).value = F[tekst[i]];
  const les = e => {
    const i = e.target, f = tekst[i.id]; if (s.opptatt) return;
    if (f) { if (F[f] !== i.value) s.skrevet = true; F[f] = i.value; } else if (i.name === 'avt-k') { if (F.k !== i.value) F.til = ''; F.k = i.value; } else if (i.id === 'avt-t') F.kl = i.value.slice(0, 5);
    else if (i.id === 'avt-d') { const g = BL.grunn(), fodt = g ? loc(g.B).slice(0, 10) : ''; if (/^\d{4}-\d\d-\d\d$/.test(i.value)) F.d = i.value < fodt ? fodt : i.value; }
    s.hentet = false; mal(s);
  };
  el.addEventListener('input', les); el.addEventListener('change', les);
  const kl = s.$('#avt-t'), hjul = () => { if (s.hjul && kl.value && F.kl !== kl.value && !s.opptatt) { F.kl = kl.value; mal(s); } };
  kl.addEventListener('pointerdown', () => { s.hjul = !kl.value && !s.opptatt; if (s.hjul) kl.value = startKl(F); }); kl.addEventListener('pointercancel', () => { s.hjul = false; kl.value = F.kl; });
  kl.addEventListener('focus', hjul); kl.addEventListener('click', hjul);
  el.addEventListener('focusout', e => { if (e.target.matches('[type=date],[type=time]')) mal(s); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } });
  el.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d || s.opptatt) return;
    if (d.kontroll) return ui.logg('kontroll', { avtale: d.kontroll });
    if (d.mer) { glid(() => { s.$(`[data-felt=${d.mer}]`).hidden = false; mal(s); }); s.$('#avt-' + d.mer).focus({ preventScroll: true }); synlig(s); }
    else if (d.til) { F.til = F.til ? '' : d.til; mal(s); } else if ('uten' in d) { F.kl = ''; kl.value = ''; mal(s); } else if ('tom' in d) { const r = JSON.parse(s.sig || '[]'); s.ferdig = true; ui.logg('avtale', { t: r[0] || '', k: r[1] || '', navn: r[2] || '', plan: r[3] || '', ...(r[4] ? { hvem: r[4] } : {}) }); }
    else if ('lagre' in d) lagre(s); else if ('kryss' in d) lagre(s, !raden(s).ok); else if ('slett' in d) slett(s);
  });
  tastatur(s); mal(s); if (!ark.contains(document.activeElement) || document.activeElement === ark) s.$('#sheet-t').focus({ preventScroll: true });
}
const sett = (e, html) => { if (e.avtSist !== html) { e.innerHTML = html; e.avtSist = html; } };
const merk = (t, knapp = '') => `<p class="merk">${ikon('info')}<span>${t}</span>${knapp}</p>`;
function maken(s) { const F = s.F, a = !s.key && F.k && F.k !== 'mp' && forHvem(s.hvem, () => BL.A.find(a => a.k === F.k && !a.ok && String(a.t).slice(0, 10) === F.d && 'avtaler/' + a.id !== s.sti)); return a ? merk(esc(`${a.navn || slag(a.k)[0]} står alt denne dagen${String(a.t).slice(11, 16) ? ' kl. ' + String(a.t).slice(11, 16) : ''}.`)) : ''; }
function mal(s) {
  const { F, $ } = s, d = $('#avt-d'), t = $('#avt-t'), n = $('#avt-navn'), g = BL.grunn();
  for (const i of s.el.querySelectorAll('[name=avt-k]')) i.checked = i.value === F.k; $('.avt-slag')?.classList.toggle('er-valgt', VALG.some(v => v[0] === F.k));
  const eks = VALG.find(v => v[0] === F.k); const p = forslag(s), er = $('.avt-er'), vis = () => sett(er, p ? '<span>Er det denne fra planen?</span><button type="button" class="chip" data-til="' + esc(p.id) + '"><span class="to"><b>' + esc(p.t) + '</b> <small>' + spennOrd(p) + '</small></span></button>' : '');
  if (s.tegnet && !p !== !er.firstElementChild) glid(vis); else vis(); s.tegnet = true; const c = er.querySelector('button'); c?.classList.toggle('is-on', !!F.til); c?.setAttribute('aria-pressed', !!F.til);
  n.placeholder = F.til && p ? p.t : eks && !s.plan ? 'For eksempel ' + eks[1] : F.k ? slag(F.k)[0] : 'Hva skjer?';
  $('.avt-dag b').textContent = dagOrd(F.d); $('.avt-dag small').textContent = F.d === idag() ? ['i dag', BL.alderOrd(BL.D(F.d))].filter(Boolean).join(', ') : BL.alderOrd(BL.D(F.d)); d.min = g ? loc(g.B).slice(0, 10) : ''; if (d.value !== F.d) d.value = F.d;
  $('.avt-kl').classList.toggle('er-tom', !F.kl); $('.avt-kl b').textContent = F.kl || 'Hele dagen'; $('.avt-kl small').textContent = F.kl ? '' : 'velg klokkeslett'; $('.avt-x').hidden = !F.kl; if (t.value !== F.kl) t.value = F.kl;
  const nytt = !s.key || String(s.gml.t) !== raden(s).t, ok = !!raden(s).ok, kr = $('[data-kryss]'); if (kr) { kr.hidden = F.k === 'mp' && !ok; sett(kr, ok ? 'Ikke ferdig' : ikon('check') + 'Ferdig'); }
  sett($('.avt-si'), s.alt ? merk(esc(s.alt)) : s.hentet ? merk('Dette skrev dere sist. Det er ikke lagret.', '<button type="button" class="lenke" data-tom>Tøm</button>') : maken(s) || (nytt && F.k && F.k !== 'mp' && harVaert(F) ? merk('Denne tiden har vært. Dere kan lagre den likevel.') : ok ? merk('Avtalen er krysset av som ferdig.') : ''));
  for (const b of s.el.querySelectorAll('[data-mer]')) b.hidden = !$(`[data-felt=${b.dataset.mer}]`).hidden;
  $('.btn-val').textContent = (dagOrd(F.d) + (F.kl ? ', ' + F.kl : '')).replace(/ /g, NB);
}
function glid(gjor) { const a = ark.offsetHeight; gjor(); const b = ark.offsetHeight; if (Math.abs(b - a) > 3 && !ui.rolig()) ark.animate([{ height: a + 'px' }, { height: b + 'px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
function tastatur(s) {
  const v = window.visualViewport; if (!v) return;
  const f = () => { if (v.scale > 1.01) return; const k = Math.round(document.documentElement.clientHeight - v.height - v.offsetTop), paa = k > 100; s.el.classList.toggle('har-tastatur', paa); s.el.style.setProperty('--lg-kb', (paa ? k : 0) + 'px'); if (paa) synlig(s); };
  v.addEventListener('resize', f); v.addEventListener('scroll', f); s.slutt.push(() => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); });
}
function synlig(s) {
  const i = document.activeElement; if (!s.el.contains(i) || !i.matches('.felt')) return;
  const r = (i.closest('.avt-felt') || i).getBoundingClientRect(), topp = Math.max(ark.getBoundingClientRect().top, window.visualViewport?.offsetTop || 0) + 12, bunn = ui.fotTopp(s.el) - 4;
  if (r.bottom > bunn) ark.scrollTop += Math.min(r.bottom - bunn, r.top - topp); else if (r.top < topp) ark.scrollTop -= topp - r.top;
}
function raden(s) {
  const F = s.F, r = { ...s.gml, t: F.d + (F.kl ? 'T' + F.kl : ''), k: F.k || 'an', navn: F.navn.trim() || F.til && forslag(s)?.t || '', sted: F.sted.trim(), txt: F.txt.trim() }; if (s.plan || F.til) r.plan = s.plan || F.til;
  if (r.ok && r.t !== s.gml.t && F.d > idag()) delete r.ok; /* flyttet frem i tid: da er den ikke ferdig lenger */
  for (const f of ['navn', 'sted', 'txt']) if (!r[f]) delete r[f]; return BL.tvil ? BL.medBarn(r, s.hvem) : r;
}
const husk = v => { kladd = v; try { v ? localStorage.setItem('bl-avt', JSON.stringify(v)) : localStorage.removeItem('bl-avt'); } catch {} };
try { kladd = JSON.parse(localStorage.getItem('bl-avt')); } catch {}
/* kryss: true er «Ferdig», false tar avkryssingen bort, uten verdi er vanlig lagring */
async function lagre(s, kryss) {
  if (s.opptatt) return; if (!s.F.k && !s.F.navn.trim()) return ui.toast('Velg hva det er, eller skriv et navn.'); if (!BL.klar()) return;
  const p = s.plan || s.F.til, a = !s.key && p && forHvem(s.hvem, () => satt(p, s.sti));
  if (a) { s.ferdig = true; const g = felter(a); return aapne({ key: 'avtaler/' + a.id, plan: p, gml: BL.strip(a), hvem: BL.tvil ? s.hvem === 'b' || BL.barnAv(a) === 'b' ? 'b' : s.hvem : undefined, F: { ...s.F, til: '', sted: s.F.sted || g.sted, txt: s.F.txt || g.txt }, alt: `${a.av || 'Den andre telefonen'} har alt satt en tid: ${dagOrd(g.d)}${g.kl ? ' kl. ' + g.kl : ''}. Lagrer dere, blir den byttet med denne.` }); }
  if (s.el.contains(document.activeElement)) document.activeElement.blur();
  const r = raden(s), navn = r.navn || slag(r.k)[0]; if (kryss) r.ok = true; else if (kryss === false) delete r.ok; vent(s, true); let ok = false;
  try { ok = s.key ? await BL.endre(s.key, r, kryss == null ? undefined : kryss ? 'Krysset av.' : 'Avkryssingen er tatt bort.', s.gml) : !!await BL.som(s.hvem === 'b' ? BL.barn : s.hvem, () => BL.add(r, `Lagret ${navn}, ${dagOrd(s.F.d)}${s.F.kl ? ' kl. ' + s.F.kl : ''}.`, 'avtaler', s.sti ||= 'avtaler/' + BL.nid())); } catch (e) { console.error(e); ui.toast('Ikke lagret. Prøv igjen om litt.'); }
  vent(s, false); if (ok) return ferdig(s); s.feilet = true; if (s.borte) gjem(s); else s.$('[data-lagre] span').textContent = 'Prøv igjen';
}
async function slett(s) { vent(s, true); let ok = false; try { ok = await BL.slett(s.key, 'Avtalen er slettet.'); } catch (e) { console.error(e); } vent(s, false); if (ok) ferdig(s); }
function vent(s, paa) {
  s.opptatt = paa; s.el.setAttribute('aria-busy', paa); const b = s.$('[data-lagre]'), o = b.querySelector('span'); for (const x of s.el.querySelectorAll('[data-slett],[data-kryss]')) x.disabled = paa; b.disabled = paa; clearTimeout(s.ur);
  if (paa) s.ur = setTimeout(() => { o.textContent = 'Lagrer …'; }, 450); else o.textContent = 'Lagre';
}
function ferdig(s) {
  s.ferdig = true; husk(null); if (s.borte) return; s.$('[data-lagre]').disabled = true; ui.lukk();
  if (!ui.ark) return; BL.fire('render');
  if (toast.classList.contains('is-on') && toast.parentNode !== ark) { toast.classList.remove('is-on'); ark.append(toast); void toast.offsetWidth; toast.classList.add('is-on'); }
}
const innhold = s => ({ key: s.key, sig: s.sig, plan: s.plan, gml: s.gml, sti: s.sti, hvem: s.hvem, F: { ...s.F }, skrevet: s.skrevet, alt: s.alt });
function borte(s) { if (s.borte) return; s.borte = true; if (S === s) S = null; s.slutt.forEach(f => f()); gjem(s); }
function gjem(s) { const F = s.F; if (!s.key && !s.ferdig && !s.opptatt && (s.feilet || s.skrevet && (F.navn + F.sted + F.txt).trim())) husk({ sig: s.sig, x: innhold(s), naar: Date.now() }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && S) gjem(S); });
const delt = t => [String(t || '').slice(0, 10), String(t || '').slice(11, 16)];
function folg(s) {
  const n = s.key && s.gml && BL.finn(s.key); if (!n || s.opptatt || n.venter || n.t === s.gml.t) return;
  const [gd, gk] = delt(s.gml.t), [nd, nk] = delt(n.t), F = s.F; if (F.d === gd) F.d = nd; if (F.kl === gk) F.kl = nk;
  s.gml = { ...s.gml, t: n.t }; s.alt = `Den andre telefonen flyttet avtalen til ${dagOrd(nd)}${nk ? ' kl. ' + nk : ''}.`; mal(s); s.$('.avt-si').scrollIntoView({ block: 'center' });
}
BL.on('render', () => { if (S) folg(S); });
BL.on('tick', () => { if (S && !S.opptatt) mal(S); });
BL.hot('avtale', () => S && !S.ferdig ? innhold(S) : undefined, d => setTimeout(() => ui.logg('avtale', { utkast: d }), 0));
})();
