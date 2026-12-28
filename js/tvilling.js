(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { M, esc } = BL, NB = '\u00a0', nb = s => String(s).replace(/ /g, NB), dur = t => nb(BL.dur(t));
const ikon = (n, c = '') => { const b = BL.barnBok(n); return `<i class="tv-i tv-${n}${b.length > 1 ? ' er-to' : ''}${c ? ' ' + c : ''}" aria-hidden="true">${esc(b)}</i>`; };
const par = () => `<span class="tv-par" aria-hidden="true">${ikon(1)}${ikon(2)}</span>`;
const navn = n => n === 'b' ? 'Begge' : BL.barnNavn(n), beggeNavn = () => `${BL.barnNavn(1)} og ${BL.barnNavn(2)}`;
const merke = n => n === 'b' ? par() : ikon(n);
function velger({ paa, begge = false }) {
  const l = begge ? [1, 2, 'b'] : [1, 2];
  return `<div class="seg tv-velg${l.length > 2 && Math.max(navn(1).length, navn(2).length) > 7 ? ' er-lang' : ''}" role="radiogroup" aria-label="Hvem gjelder det?" style="--n:${l.length};--i:${Math.max(0, l.findIndex(n => String(n) === String(paa)))}">${l.map(n => `<label class="tv-${n}"><input type="radio" name="tv-hvem" value="${n}"${String(n) === String(paa) ? ' checked' : ''}><span>${merke(n)}<b>${esc(navn(n))}</b></span></label>`).join('')}<i class="seg-thumb"></i></div>`;
}
const skilt = n => `<span class="tv-navn${navn(n).length > 8 ? ' er-lang' : ''}">${merke(n)}<span>${esc(navn(n))}</span></span>`;
const verdi = v => v === 'b' ? 'b' : +v === 2 ? 2 : 1;
function koble(el, { endret }) {
  const seg = el.querySelector('.tv-velg'), l = [...seg.querySelectorAll('input')];
  seg.addEventListener('change', e => { e.stopPropagation(); seg.style.setProperty('--i', l.findIndex(i => i.checked)); endret?.(verdi(e.target.value)); });
}
/* linjen nederst: begge barna hele tiden, og ett trykk for å bytte */
const linja = document.createElement('div'); Object.assign(linja, { className: 'tv-linje', hidden: true }); linja.setAttribute('role', 'group'); linja.setAttribute('aria-label', 'Hvilket barn siden viser');
document.querySelector('.tabs').before(linja);
function matOrd(naa = Date.now()) {
  if (!BL.live) return ['', '']; const b = BL.bryst?.naa(), n = BL.next(naa), st = BL.tilstand(n, naa - n.t);
  if (b) return [`${b.side ? 'Ammes' : 'Pause'} <span data-ur="${BL.barn}">${b.tekst}</span>`, '']; if (st === 'empty') return ['Ingen mat ført', ''];
  return st === 'wait' ? [`<span class="tv-foran">Mat </span>om ${dur(Math.ceil((n.t - naa) / M) * M)}`, ''] : ['Tid for mat', 'er-sen'];
}
let sist = '';
function tegnLinje() {
  const paa = BL.tvil && ui.fane !== 'idag', rot = document.documentElement; rot.toggleAttribute('data-tv', !!BL.tvil); linja.hidden = !paa; if (!paa) return;
  const html = BL.barna().map(b => { const [t, k] = BL.som(b.n, () => matOrd()); return `<button type="button" class="tv-barn${b.n === BL.barn ? ' is-on' : ''}" data-barn="${b.n}" aria-pressed="${b.n === BL.barn}">${ikon(b.n)}<span><b>${esc(b.navn)}</b><small class="num ${k}">${t}</small></span></button>`; }).join('');
  if (html !== sist) { const f = linja.contains(document.activeElement) && document.activeElement.dataset.barn; sist = linja.innerHTML = html; if (f) linja.querySelector(`[data-barn="${f}"]`)?.focus({ preventScroll: true }); }
}
/* søvn for begge: ett ark med det hvert barn gjør nå */
const glemt = a => Date.now() - a.s > BL.sovn.MAX;
function sovnNaa(n) { return BL.som(n, () => { const a = BL.sovn.aktiv(), le = a ? null : BL.sovn.sist(); return { a, glemt: !!a && glemt(a), ord: a ? glemt(a) ? `Sovnet ${BL.nar(a.s)}` : `Sover, ${dur(Date.now() - a.s)}` : le != null && Date.now() - le <= BL.sovn.MAX ? `Våken, ${dur(Date.now() - le)}` : 'Ingen søvn ført nå' }; }); }
let opptatt = false, el = null;
async function sov(l) {
  if (opptatt || !BL.klar()) return; opptatt = true; tegnSovn();
  try { for (const n of l) { const x = sovnNaa(n); if (x.glemt) { BL.velgBarn(n); BL.fire('rett', 'sovn', x.a); break; } await BL.som(n, () => x.a ? BL.sovn.stopp() : BL.sovn.start()); } } catch (e) { console.error(e); } opptatt = false; tegnSovn();
}
function tegnSovn() {
  if (!el?.isConnected || ui.ark !== 'sovnto') return; const x = [0, sovnNaa(1), sovnNaa(2)], likt = !x[1].glemt && !x[2].glemt && !x[1].a === !x[2].a;
  const html = [1, 2].map(n => `<section class="card tv-sovn tv-${n}${x[n].a ? ' er-sover' : ''}">${ikon(n)}<p><b>${esc(navn(n))}</b><span class="num">${x[n].ord}</span></p><button type="button" class="chip" data-sov="${n}"${opptatt ? ' disabled' : ''}><span>${x[n].glemt ? 'Rett tiden' : x[n].a ? 'Våknet nå' : 'Sovnet nå'}</span></button></section>`).join('') + (likt ? `<button type="button" class="btn btn--main" data-sov="b"${opptatt ? ' disabled' : ''}>${x[1].a ? 'Begge våknet nå' : 'Begge sovnet nå'}</button>` : '');
  const h = el.querySelector('#tv-sovn'); if (h._h !== html) h.innerHTML = h._h = html;
}
ui.form('sovnto', () => {
  el = ui.sheet({ id: 'sovnto', title: 'Søvn', body: `<div class="sheet-body" id="tv-sovn"></div><button type="button" class="lenke tv-egen" data-logg="sovn">Skriv inn en annen tid</button>` });
  el.addEventListener('click', e => { const b = e.target.closest('[data-sov]'); if (b) sov(b.dataset.sov === 'b' ? [1, 2] : [+b.dataset.sov]); }); tegnSovn();
});
for (const n of ['render', 'tick', 'tab', 'bryst']) BL.on(n, () => { tegnLinje(); tegnSovn(); });
BL.tv = { ikon, par, merke, navn, skilt, beggeNavn, velger, koble, matOrd, linje: () => linja.hidden ? null : linja };
tegnLinje();
})();
