(() => {
'use strict';
const BL = window.BL, ui = BL.ui, M = 6e4, NB = '\u00a0', nb = s => String(s).replace(/ /g, NB), LAGER = 'bl-vegg', ligger = matchMedia('(min-width:640px) and (max-height:520px)');
const trygt = (hva, f) => { try { return f(); } catch (e) { console.error('vegg, ' + hva, e); } }, meny = document.querySelector('.tabs-in'), kal = document.getElementById('v-kalender');
let paa = false; try { paa = localStorage.getItem(LAGER) === '1'; } catch {}
BL.vegg = { get liggende() { return ligger.matches; }, get paa() { return paa; }, sett };
const stripe = document.createElement('button'); Object.assign(stripe, { type: 'button', className: 'card row row--card vg-mat' }); stripe.dataset.logg = 'mat'; kal?.querySelector('.kal-mnd')?.before(stripe);
function ordene() {
  const naa = Date.now(), b = BL.bryst?.naa(), n = BL.live ? BL.next(naa) : null, over = n ? naa - n.t : 0, dur = t => nb(BL.dur(t));
  if (b) return [b.side ? 'Amming pågår' : 'Amming, pause', b.tekst];
  return { vent: () => ['Neste mat', 'Henter loggen'], empty: () => ['Neste mat', 'Når spiste babyen sist?'], wait: () => ['Neste mat ' + BL.hm(n.t), 'om ' + dur(Math.ceil((n.t - naa) / M) * M)],
    due: () => ['Tid for mat', dur(Math.floor((naa - n.lt) / M) * M) + ' siden sist'], late: () => ['Tid for mat', dur(Math.floor(over / M) * M) + ' over', 'er-sen'], gap: () => ['Tid for mat', 'Når spiste babyen sist?'] }[BL.tilstand(n, over)]();
}
function tegnStripe() {
  if (!ligger.matches || ui.fane !== 'kalender') return; const [a, b, k = ''] = ordene();
  BL.tegn(stripe, `<span class="ring ring--s" style="--hue:var(--feed)">${ui.bilde('bottle')}</span><span class="row-main"><b class="num${BL.tvil ? ' tv-vg' : ''}">${BL.tvil ? BL.tv.ikon(BL.barn) : ''}${a}</b><span class="num ${k}">${b}</span></span>${ui.ikon('plus')}`);
}
for (const n of ['render', 'tick', 'tab']) BL.on(n, () => trygt('neste mat', tegnStripe)); ligger.addEventListener('change', () => { trygt('neste mat', tegnStripe); BL.fire('render'); });
const hjemme = () => window.KalenderHjem && typeof window.KalenderHjem.hjem === 'function' ? window.KalenderHjem : null;
function hjem() { const h = hjemme(); if (h) return h.hjem(); if (ui.fane !== 'kalender') ui.tab('kalender'); BL.kalHjem(); }
function rekke() { const k = meny.querySelector('[data-tab=kalender]'), i = meny.querySelector('[data-tab=idag]'); if (paa) i.before(k); else i.after(k); }
function sett(v) { paa = !!v; try { if (paa) localStorage.setItem(LAGER, '1'); else localStorage.removeItem(LAGER); } catch {} rekke(); }
const STILLE = 3 * M; let rort = Date.now(), gjemt = 0;
const ledig = () => !ui.ark && !document.querySelector('dialog[open]') && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
for (const n of ['pointerdown', 'keydown', 'scroll', 'input']) addEventListener(n, () => { rort = Date.now(); }, { passive: true, capture: true });
BL.on('tick', () => { if (paa && ledig() && !document.hidden && Date.now() - rort >= STILLE) { rort = Date.now(); trygt('hjem', hjem); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { gjemt = Date.now(); return; } if (paa && ledig() && gjemt && Date.now() - gjemt >= M) trygt('hjem', hjem); rort = Date.now(); });
function lenke() { if (location.hash !== '#vegg') return false; sett(true); return true; }
addEventListener('hashchange', () => { if (lenke()) hjem(); });
const bro = n => { const h = hjemme(); return h && typeof h[n] === 'function' ? h[n]() : ''; };
function valgt() { const f = String(bro('fane') || ''); if (!f || !document.getElementById('v-' + f)) return; for (let i = 0; i < 5 && ui.ark; i++) ui.lukk(); ui.tab(f); if (f === 'kalender') BL.kalHjem(); rort = Date.now(); }
if (hjemme()) {
  paa = true; const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.500 12 5l8 6.500M6.500 9.800V19h11V9.800"/></svg>Hjem'; b.onclick = () => trygt('hjem', () => hjemme().hjem()); meny.prepend(b); meny.classList.add('har-hjem');
  document.addEventListener('visibilitychange', () => { if (!document.hidden) trygt('fane', valgt); }); addEventListener('focus', () => trygt('fane', valgt));
}
lenke(); if (paa) { rekke(); trygt('start', () => ui.tab('kalender')); trygt('fane', valgt); trygt('klar', () => bro('klar')); }
})();
