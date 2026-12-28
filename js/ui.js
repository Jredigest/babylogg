(() => {
'use strict';
const BL = window.BL, $ = i => document.getElementById(i), M = BL.M, NB = '\u00a0';
const ikon = (n, c = '') => `<svg class="ico ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const bilde = (n, c = '') => `<img class="${c}" src="img/${n}.webp" alt="" decoding="async">`;
const rolig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let toastT;
function toast(msg, undo) {
  const el = $('toast'), s = document.createElement('span'); s.textContent = msg; el.replaceChildren(s);
  const av = () => el.classList.remove('is-on'); clearTimeout(toastT); toastT = setTimeout(av, undo ? 8000 : Math.max(3500, msg.length * 75));
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Angre'; b.onclick = () => { if (b.disabled) return; b.disabled = true; av(); undo(); }; el.append(b); }
  const topp = $('ask').open && !$('ask').classList.contains('is-closing') ? $('ask') : $('sheet').open && !$('sheet').classList.contains('is-closing') ? $('sheet') : document.body;
  if (el.parentNode !== topp) topp.append(el); void el.offsetWidth; el.classList.add('is-on');
}
const ark = $('sheet'); let naa = null, overNeste = false; const bunke = [];
function vis(d) { clearTimeout(d.lukkT); d.classList.remove('is-closing'); d.style.transform = ''; if (!d.open) d.showModal(); document.documentElement.classList.add('has-sheet'); }
function skjul(d, ferdig) {
  if (!d.open) return ferdig?.(); d.classList.add('is-closing');
  const t = $('toast'); if (t.parentNode === d) { const paa = t.classList.contains('is-on'); t.classList.remove('is-on'); (d === spm && ark.open && !ark.classList.contains('is-closing') ? ark : document.body).append(t); if (paa) { void t.offsetWidth; t.classList.add('is-on'); } }
  if (!($('ask').open && !$('ask').classList.contains('is-closing') && d !== $('ask'))) document.documentElement.classList.toggle('has-sheet', d === $('ask') && ark.open);
  const slutt = () => { d.close(); d.classList.remove('is-closing'); d.style.transform = ''; ferdig?.(); };
  clearTimeout(d.lukkT); if (rolig()) slutt(); else d.lukkT = setTimeout(slutt, 240);
}
function sheet({ id = '', title, body = '', foot = '', klasse = '', onOpen, onClose, over = false, hvem }) {
  clearTimeout(ark.lukkT); over ||= overNeste; overNeste = false; const oppe = naa && ark.open && !ark.classList.contains('is-closing');
  if (over && oppe && naa.id !== id) bunke.push({ naa, el: ark.firstElementChild, klasse: ark.className, topp: ark.scrollTop });
  else { if (!(oppe && naa.id === id)) for (const u of bunke.splice(0)) u.naa.onClose?.(); if (naa) { const f = naa.onClose; naa = null; f?.(); } }
  const t = $('toast'); if (t.parentNode === ark) document.body.append(t);
  ark.className = 'sheet ' + klasse; ark.dataset.id = id; const el = document.createElement('div'); el.className = 'sheet-in';
  el.innerHTML = `<div class="sheet-grab"></div><div class="sheet-top"><h2 id="sheet-t" tabindex="-1" autofocus></h2><button type="button" class="rbtn" data-lukk aria-label="Lukk">${ikon('close')}</button></div>${hvem && BL.tvil ? BL.tv.velger(hvem) : ''}${body}${foot}`;
  if (hvem && BL.tvil) BL.tv.koble(el, hvem);
  el.querySelector('#sheet-t').textContent = title; ark.replaceChildren(el); naa = { id, onClose }; vis(ark); ark.scrollTop = 0; onOpen?.(el); return el;
}
let lukket = -1e9, tilArk = false; document.addEventListener('click', e => { if (!e.detail || performance.now() - lukket >= 300 || e.target.closest?.(tilArk ? '.toast' : '.toast,dialog[open]:not(.is-closing)')) return; e.stopPropagation(); e.preventDefault(); }, true);
function lukk() {
  lukket = performance.now(); tilArk = !!bunke.length && !ark.classList.contains('is-closing');
  if (tilArk) {
    const u = bunke.pop(), f = naa?.onClose, t = $('toast'), paa = t.parentNode === ark && t.classList.contains('is-on'); f?.(); if (t.parentNode === ark) document.body.append(t);
    naa = u.naa; ark.style.transform = ark.style.transition = ''; ark.className = u.klasse; ark.dataset.id = naa.id; ark.replaceChildren(u.el); ark.scrollTop = u.topp; u.el.querySelector('#sheet-t')?.focus({ preventScroll: true });
    if (paa) { t.classList.remove('is-on'); ark.append(t); void t.offsetWidth; t.classList.add('is-on'); } return;
  }
  const f = naa?.onClose; naa = null; skjul(ark, () => { if (!naa) ark.replaceChildren(); }); f?.(); }
ark.addEventListener('cancel', e => { if (e.target !== ark) return; e.preventDefault(); lukk(); });
let svar = null, spurt = 0; const spm = $('ask');
function ask(title, text, ja = 'Ja') {
  svar?.(false); if ($('toast').parentNode === spm) document.body.append($('toast')); spm.innerHTML = `<div class="sheet-grab"></div><div class="ask-in"><h2 id="ask-t" tabindex="-1" autofocus></h2><p id="ask-p"></p><button type="button" class="btn btn--main" data-svar="1"></button><button type="button" class="btn btn--quiet" data-svar="0">Avbryt</button></div>`;
  $('ask-t').textContent = title; $('ask-p').textContent = text; spm.querySelector('[data-svar="1"]').textContent = ja; vis(spm); spurt = performance.now();
  return new Promise(r => { svar = v => { svar = null; skjul(spm); r(v); }; });
}
spm.addEventListener('click', e => { if (e.detail && performance.now() - spurt < 350) return; const b = e.target.closest('[data-svar]'); if (b) svar?.(b.dataset.svar === '1'); else if (e.target === spm) svar?.(false); });
spm.addEventListener('cancel', e => { e.preventDefault(); svar?.(false); });
{ let y0 = null, dy = 0, d = null;
  const ned = e => { const x = e.currentTarget; if (e.target.closest('.sheet-grab,.sheet-top') && !e.target.closest('button')) { d = x; y0 = e.clientY; dy = 0; x.setPointerCapture(e.pointerId); x.style.transition = 'none'; } };
  const flytt = e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${dy}px)`; };
  const opp = () => { if (y0 === null) return; y0 = null; d.style.transition = ''; if (dy > 90) d === spm ? svar?.(false) : lukk(); else d.style.transform = ''; };
  for (const x of [ark, spm]) { x.addEventListener('pointerdown', ned); x.addEventListener('pointermove', flytt); x.addEventListener('pointerup', opp); x.addEventListener('pointercancel', opp); } }
ark.addEventListener('click', e => { if (e.target === ark) lukk(); });
const tomFelt = i => { if (!i.value || i.dataset.gml != null) return; i.dataset.gml = i.value; i.dataset.ph = i.placeholder; i.placeholder = i.value; i.value = ''; };
const fyllFelt = i => { if (i.dataset.gml == null) return; if (!i.value) i.value = i.dataset.gml; i.placeholder = i.dataset.ph; delete i.dataset.gml; delete i.dataset.ph; };
const feltVerdi = i => i.value || i.dataset.gml || '';
const kortTid = t => BL.sod(t) === BL.dag0() ? BL.hm(t) : BL.sod(t) === BL.dag0(-1) ? 'i går ' + BL.hm(t) : BL.dato(t, { day: 'numeric', month: 'short' }) + ' ' + BL.hm(t);
function tid({ t = null, navn = 'Når', endret } = {}) {
  const id = 'tid' + BL.nid(); let bak = 0, valgt = t, el = null;
  const html = t == null
    ? `<div class="chips tid" id="${id}" role="radiogroup" aria-label="${navn}">${[[0, 'Nå'], [15, '−15 min'], [30, '−30 min']].map(([v, n]) => `<label class="chip"><input type="radio" name="${id}" value="${v}"${v ? '' : ' checked'}><span>${n}</span></label>`).join('')}<label class="chip chip--pick"><span>Velg</span><input type="datetime-local" aria-label="Velg dato og klokkeslett"></label></div>`
    : `<div class="chips tid tid--endre" id="${id}" role="group" aria-label="${navn}"><button type="button" class="chip" data-flytt="-5" aria-label="5 minutter tidligere"><span>−5 min</span></button><label class="chip chip--pick is-on"><span></span><input type="datetime-local" aria-label="Dato og klokkeslett"></label><button type="button" class="chip" data-flytt="5" aria-label="5 minutter senere"><span>+5 min</span></button></div>`;
  const verdi = () => valgt ?? Date.now() - bak * M;
  const tegn = () => { const p = el.querySelector('.chip--pick'), i = p.querySelector('input'); p.classList.toggle('is-on', valgt != null); merkelapp(p.querySelector('span')); i.max = BL.loc(Date.now() + M); i.value = BL.loc(verdi()); endret?.(verdi()); };
  const merkelapp = s => { const x = valgt != null ? kortTid(valgt) : 'Velg', i = x.lastIndexOf(' '); if (valgt == null || t != null || i < 0) { s.className = ''; s.textContent = x; return; }
    const a = document.createElement('small'), b = document.createElement('b'); a.textContent = x.slice(0, i); b.textContent = x.slice(i + 1); s.className = 'to'; s.replaceChildren(a, ' ', b); };
  const koble = rot => { el = rot.querySelector('#' + id); const i = el.querySelector('[type=datetime-local]');
    el.addEventListener('change', e => { if (e.target === i) { const v = BL.ms(i.value); if (isFinite(v)) { valgt = v; el.querySelectorAll('[type=radio]').forEach(r => { r.checked = false; }); } } else if (e.target.type === 'radio') { bak = +e.target.value; valgt = null; } tegn(); });
    el.addEventListener('click', e => { const b = e.target.closest('[data-flytt]'); if (b) { valgt = verdi() + b.dataset.flytt * M; tegn(); } }); tegn(); };
  return { html, koble, verdi, sett: v => { valgt = v; if (el) { el.querySelectorAll('[type=radio]').forEach(r => { r.checked = false; }); tegn(); } }, feil: () => verdi() > Date.now() + M ? 'Tidspunktet er frem i tid. Sjekk dato og klokkeslett.' : '' };
}
let hold, holdt = false; const steg = b => b.dispatchEvent(new CustomEvent('steg', { bubbles: true, detail: { k: b.dataset.step, d: +b.dataset.d } }));
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-step]'); holdt = false; if (!b) return; let n = 0; const go = () => { if (!b.isConnected) return; holdt = true; steg(b); hold = setTimeout(go, ++n > 8 ? 45 : 110); }; clearTimeout(hold); hold = setTimeout(go, 420); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { clearTimeout(hold); if (holdt) setTimeout(() => { holdt = false; }, 60); });
function lestRekke(lager, vanlig, sist) {
  let l = []; try { l = String(localStorage.getItem(lager) || '').split(' '); } catch {} l = [...new Set(l)].filter(k => vanlig.includes(k));
  vanlig.forEach((k, i) => { if (!l.includes(k)) l.splice(sist ? l.length : i ? l.indexOf(vanlig[i - 1]) + 1 : 0, 0, k); }); return l;
}
const husRekke = (lager, l, vanlig) => { try { if (l.join() === vanlig.join()) localStorage.removeItem(lager); else localStorage.setItem(lager, l.join(' ')); } catch {} };
const trygg = f => (...a) => { try { return f(...a); } catch (e) { console.error(e); } };
function rekke({ id, title, hint, rader: R, rekke: L, vanlig, lagre, med = 0 }) {
  const el = sheet({ id, title, klasse: 'sheet--rekke', body: `<p class="rk-hint">${hint}</p>
    <ol class="rk-liste${med ? ' har-med' : ''}" role="list" style="--n:${L.length};--med:${med}">${L.map(k => { const [, navn, b, h, mer] = R.find(d => d[0] === k); return `<li class="rk" data-k="${k}" style="--hue:var(--${h})"><span class="ring">${bilde(b)}</span><b>${navn}</b>${mer ? `<small>${mer}</small>` : ''}<button type="button" class="rbtn" aria-label="Flytt ${navn} opp">${ikon('down')}</button><i class="rk-grep" aria-hidden="true"></i></li>`; }).join('')}</ol><p class="vh" role="status"></p>`,
    foot: '<div class="rk-fot"><button type="button" class="btn btn--quiet">Tilbakestill</button><button type="button" class="btn btn--main" data-lukk>Ferdig</button></div>' });
  const ol = el.querySelector('ol'), rader = () => [...ol.children], om = el.querySelector('.btn--quiet'), erVanlig = () => L.join() === vanlig.join();
  const vis = () => { rader().forEach((x, i) => x.querySelector('button').setAttribute('aria-disabled', !i)); om.setAttribute('aria-disabled', erVanlig()); if (med) rader().forEach((x, i) => x.classList.toggle('er-av', i >= med)); };
  const si = t => { el.querySelector('[role=status]').textContent = t; };
  const flyttet = x => { const l = rader().map(y => y.dataset.k); if (l.join() !== L.join()) lagre(L = l); vis(); if (x) si(`${x.querySelector('b').textContent}, plass ${l.indexOf(x.dataset.k) + 1} av ${l.length}${med ? l.indexOf(x.dataset.k) < med ? ', vises' : ', vises ikke' : ''}`); };
  const gli = (x, y) => y && !rolig() ? x.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)' }) : null;
  const hakk = (x, s) => { const n = s < 0 ? x.previousElementSibling : x.nextElementSibling; if (!n) return; const h = Math.abs(n.offsetTop - x.offsetTop); if (s < 0) x.after(n); else x.before(n); gli(x, -s * h); gli(n, s * h); flyttet(x); x.scrollIntoView({ block: 'nearest' }); };
  let sist = null;
  ol.addEventListener('click', trygg(e => { const b = e.target.closest('button'); if (!b) return; const n = performance.now(); let x = b.closest('.rk'); if (e.detail && sist && n - sist.t < 900 && Math.abs(e.clientY - sist.y) < 14) x = sist.x; hakk(x, -1); sist = e.detail ? { x, t: n, y: e.clientY } : null; }));
  ol.addEventListener('keydown', trygg(e => { const s = { ArrowUp: -1, ArrowDown: 1 }[e.key], x = e.target.closest('.rk'); if (s && x) { e.preventDefault(); hakk(x, s); } }));
  om.onclick = trygg(() => { if (erVanlig()) return; const foer = new Map(rader().map(x => [x, x.offsetTop])); for (const k of vanlig) ol.append(ol.querySelector(`[data-k=${k}]`)); for (const [x, y] of foer) gli(x, y - x.offsetTop); flyttet(); si('Vanlig rekkefølge'); });
  let d = null;
  const flytt = y => {
    const v = Math.max(-d.i * d.h, Math.min((d.r.length - 1 - d.i) * d.h, y - d.y + ark.scrollTop - d.s)); d.v = v; d.j = d.i + Math.round(v / d.h); d.x.style.transform = `translateY(${v}px)`;
    d.r.forEach((x, i) => { const n = x === d.x ? d.j : i < d.i && i >= d.j ? i + 1 : i > d.i && i <= d.j ? i - 1 : i; if (x !== d.x) x.style.transform = n === i ? '' : `translateY(${(n - i) * d.h}px)`; if (med) x.classList.toggle('er-av', n >= med); });
  };
  const slipp = plass => { if (!d) return; const { x, r, i, h, v = 0 } = d, j = plass ? d.j : i; d = null; ol.classList.remove('er-dra'); for (const y of r) y.style.transform = ''; if (j !== i) r[j][j < i ? 'before' : 'after'](x); const a = gli(x, v - (j - i) * h); if (a) a.onfinish = () => x.classList.remove('er-loftet'); else x.classList.remove('er-loftet'); if (j !== i) flyttet(x); else vis(); };
  ol.addEventListener('pointerdown', trygg(e => {
    const x = e.target.closest('.rk'); if (!x || d || !e.isPrimary || e.button || e.target.closest('button') || ol.matches('.kan-rulle') && !e.target.closest('.rk-grep')) return;
    const r = rader(), i = r.indexOf(x); d = { x, r, i, j: i, h: r[1].offsetTop - r[0].offsetTop, y: e.clientY, s: ark.scrollTop, id: e.pointerId }; for (const y of r) y.classList.remove('er-loftet'); x.classList.add('er-loftet'); ol.classList.add('er-dra'); try { x.setPointerCapture(e.pointerId); } catch {}
  }));
  ol.addEventListener('pointermove', trygg(e => { if (!d || e.pointerId !== d.id) return; const b = ark.getBoundingClientRect(); if (e.clientY > b.bottom - 40) ark.scrollTop += 10; else if (e.clientY < b.top + 40) ark.scrollTop -= 10; flytt(e.clientY); }));
  ol.addEventListener('touchmove', e => { if (d) e.preventDefault(); }, { passive: false });
  ol.addEventListener('pointerup', trygg(e => { if (e.pointerId === d?.id) slipp(true); })); for (const n of ['pointercancel', 'lostpointercapture']) ol.addEventListener(n, trygg(e => { if (e.pointerId === d?.id) slipp(false); }));
  ol.classList.toggle('kan-rulle', ark.scrollHeight > ark.clientHeight + 1); vis();
}
const FANER = ['idag', 'kalender', 'rapport', 'utvikling', 'sovn', 'hjelp'], HOS = { utvikling: 'rapport' }, sist = {}, topp = {}; let fane = 'idag';
function tab(n) {
  if (!FANER.includes(n)) return; if (n === fane) { if (scrollY > 0) scrollTo({ top: 0, behavior: rolig() ? 'auto' : 'smooth' }); return; }
  topp[fane] = scrollY; fane = n; const knapp = HOS[n] || n; sist[knapp] = n; for (const f of FANER) $('v-' + f).hidden = f !== n;
  document.querySelectorAll('.tab').forEach(b => { if (b.dataset.tab === knapp) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.documentElement.dataset.fane = n; scrollTo(0, topp[n] || 0); BL.fire('tab', n);
}
const former = {}, form = (k, f) => { former[k] = f; };
document.addEventListener('click', e => { const b = BL.tvil && e.target.closest?.('[data-barn]'); if (b) BL.velgBarn(b.dataset.barn); }, true);
function logg(k, rad) { if (BL.tvil && rad?.key) { const n = BL.barnAv(BL.finn(rad.key) || rad); if (n !== 'b') BL.velgBarn(n); } const f = former[k]; if (!f) { toast('Dette skjemaet er ikke klart ennå.'); return; } try { f(rad); } catch (e) { console.error(e); toast('Noe gikk galt. Prøv igjen.'); } }
function loggOver(k, rad) { overNeste = true; try { logg(k, rad); } finally { overNeste = false; } }
const ring = () => logg('ring');
const DYPT = { mat: 'mat', bleie: 'bleie', pump: 'pump', vekt: 'vekt', temp: 'temp', prove: 'prove', ring: 'ring', mer: 'mer', avtale: 'avtale', kontroll: 'kontroll', kopi: 'kopi' };
function lenke() { const [h, k = ''] = location.hash.slice(1).split('-'); if (FANER.includes(h)) tab(h); else if (Object.hasOwn(DYPT, h)) logg(DYPT[h], h === 'bleie' && /^(v|a|va)$/.test(k) ? { valg: k } : /^\d{4}$/.test(k) ? { forslag: k } : undefined); if (h) try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
addEventListener('hashchange', lenke);
const fotTopp = el => { const f = el.querySelector('.fot:not([hidden])')?.getBoundingClientRect(), a = el.closest('.sheet')?.getBoundingClientRect(); return f && (!a || f.width > a.width * .6) ? f.top : Math.min(innerHeight, a ? a.bottom : innerHeight); };
const bunn = () => { const t = (BL.tv?.linje() || document.querySelector('.tabs')).getBoundingClientRect().top; return t > 1 ? t : innerHeight; };
document.addEventListener('click', e => {
  const s = e.target.closest('[data-step]'); if (s) { if (holdt) holdt = false; else steg(s); return; }
  const b = e.target.closest('[data-tab],[data-logg],[data-ring],[data-lukk],[data-rad]'); if (!b) return;
  const aapne = b.closest('[data-over]') ? loggOver : logg;
  if (b.dataset.tab) tab(b.classList.contains('tab') && sist[b.dataset.tab] || b.dataset.tab); else if (b.dataset.logg) aapne(b.dataset.logg, b.dataset.hvem && BL.tvil ? { hvem: b.dataset.hvem } : undefined);
  else if (b.dataset.ring !== undefined) ring(); else if (b.dataset.lukk !== undefined) lukk();
  else if (b.dataset.rad) { const r = BL.finn(b.dataset.rad); if (r) aapne(b.dataset.rad.startsWith('avtaler/') ? 'avtale' : r.g != null ? 'vekt' : r.k, { ...r, key: b.dataset.rad }); }
});
BL.on('rett', (k, x) => { const r = BL.finn('log/' + x.id); if (r) logg(k, { ...r, key: 'log/' + x.id, rett: true }); });
let stT; const maalLinje = () => { const el = $('status'); document.documentElement.style.setProperty('--linje-h', el.hidden ? '0px' : el.offsetHeight + 8 + 'px'); };
const linje = s => { clearTimeout(stT); const v = () => { const el = $('status'); el.textContent = s.replace(/kl\. /g, 'kl.' + NB); el.hidden = !s; maalLinje(); }; if (s === 'Henter loggen …') stT = setTimeout(v, 1500); else v(); };
BL.on('status', linje); linje(BL.status); addEventListener('resize', maalLinje);
BL.ui = { bunn, fotTopp, sist, rekke, lestRekke, husRekke, tomFelt, fyllFelt, feltVerdi, toast, ask, sheet, lukk, tid, tab, logg, loggOver, form, ring, ikon, bilde, kortTid, rolig, get fane() { return fane; }, get ark() { return naa?.id || null; }, el: () => ark.querySelector('.sheet-in') };
document.documentElement.dataset.fane = fane;
addEventListener('load', () => setTimeout(lenke, 60));
})();
