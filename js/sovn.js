(() => {
'use strict';
const BL = window.BL, UI = BL?.ui; if (!UI) return;
const S = BL.sovn, { H, M, DAY, hm, esc } = BL, { ikon, bilde } = UI, T = window.BLI?.TRYGG || {}, NB = '\u00a0';
const $ = i => document.getElementById(i);
const LS = {
  les(k, d) { try { return localStorage.getItem('bl-' + k) ?? d; } catch { return d; } },
  sett(k, v) { try { localStorage.setItem('bl-' + k, String(v)); } catch {} },
};
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const trygt = (navn, f) => { try { return f(); } catch (e) { console.error('Søvn, ' + navn, e); } };
const flyttDag = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return +d; };
const gatt = (t, now = Date.now()) => Math.max(0, Math.floor(now / M) * M - t);
const stor = t => { const m = Math.floor(Math.max(0, t) / M), h = Math.floor(m / 60), r = m % 60; return (h ? `${h}<small>${NB}t</small>` : '') + (r || !h ? `${h ? ' ' : ''}${r}<small>${NB}min</small>` : ''); };
const glyf = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const KAL = glyf('<rect x="3.8" y="5.2" width="16.4" height="15" rx="3.8"/><path d="M3.8 10.2h16.4M8.3 3.2v4M15.7 3.2v4"/>');
const STOPP = glyf('<rect x="7.5" y="7.5" width="9" height="9" rx="2.2" fill="currentColor"/>');
const hvem = n => n.nodeType !== 1 ? null : n.getAttribute('data-k') || (n.hasAttribute('data-sv') ? n.getAttribute('data-sv') + '/' + (n.getAttribute('data-v') || '') : null);
const lik = (a, b) => a.nodeName === b.nodeName && hvem(a) === hvem(b);
function morf(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  barn(a, b);
}
function barn(a, b) {
  const ny = new Set([...b.children].map(hvem)); for (const x of [...a.children]) { const k = hvem(x); if (k && !ny.has(k)) x.remove(); }
  let x = a.firstChild;
  for (const y of [...b.childNodes]) {
    let m = x; while (m && !lik(m, y)) m = m.nextSibling;
    if (!m) { a.insertBefore(y, x); continue; }
    if (m === x) x = x.nextSibling; else a.insertBefore(m, x);
    morf(m, y);
  }
  while (x) { const n = x.nextSibling; x.remove(); x = n; }
}
function tegn(el, html) {
  if (!el || el._h === html) return; el._h = html;
  const f = document.activeElement, inni = f && f !== el && el.contains(f), t = document.createElement('template'); t.innerHTML = html; barn(el, t.content);
  if (inni && !f.isConnected) (el.querySelector('[data-hoved]') || el.querySelector('button'))?.focus({ preventScroll: true });
}
const stedNavn = k => (BL.nm('sted', k) || '').toLowerCase();
const trygg = k => k === 'bilstol' ? T.bilstol : k === 'arm' || k === 'hud' ? T.hold : '';
const brikke = (sv, v, navn, paa, x = '') => `<button type="button" class="chip${paa ? ' is-on' : ''}" data-sv="${sv}" data-v="${v}"${paa == null ? '' : ` aria-pressed="${!!paa}"`}${x}><span>${navn}</span></button>`;
const steder = valgt => `<div class="sv-sted" role="group" aria-label="Hvor babyen sover">${BL.OPT.sted.map(([k, n]) => brikke('sted', k, n, k === valgt)).join('')}</div>`;
const flagg = (v, t) => `<div class="sv-flagg" role="group" aria-label="Hvordan babyen våknet, valgfritt">${brikke('flagg', 'vekket', 'Vekket til mat', !!v)}${brikke('flagg', 'trott', 'Vanskelig å vekke / for trøtt til å spise', !!t)}</div>`;
const linje = txt => txt ? `<p class="merk" data-k="trygg">${ikon('info')}<span>${txt}</span></p>` : '';
const VENT = '<span class="vent"></span>', RING = '<button type="button" class="chip sv-ring" data-ring><span>Når dere skal ringe</span></button>';
const himmel = () => { const h = new Date().getHours(); return h < 6 || h >= 21 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk'; };
const matUnderSovn = (a, now) => { const t = BL.L.filter(e => e.k === 'mat').map(e => BL.ms(e.t)).filter(t => t >= a.s + 30 * M && t <= now + M); return t.length ? Math.min(...t) : null; };
let vaknet = null;
function nyVaken(now) {
  if (S.aktiv(now)) return null; const x = S.okter().filter(x => !x.on && !x.bad && x.f <= now + M).sort((p, q) => q.f - p.f)[0];
  return x && (now - x.f < 10 * M || vaknet && vaknet.id === x.id && now < vaknet.til) ? x : null;
}
let opptatt = false; const trykk = {};
async function gjor(f, sperre) {
  const now = Date.now(), n = BL.barn; if (opptatt || sperre && now - (trykk[n] || 0) < 1500) return; if (sperre) trykk[n] = now;
  opptatt = true; topp(); try { const r = await f(); if (sperre && !r) trykk[n] = 0; return r; } catch (e) { console.error(e); BL.say('Noe gikk galt. Prøv igjen.'); } finally { opptatt = false; topp(); nskTegn(); }
}
const vakne = async (t, info) => { const r = await S.stopp(t, info); if (r?.id) vaknet = { id: r.id, til: Date.now() + 10 * M }; return r; };
const STJERNER = [[14, 18, .7, .4], [118, 20, .8, .5], [152, 78, .6, .35], [186, 50, 1.1, .8, 1], [216, 98, .7, .45], [240, 24, .8, .5], [254, 146, .7, .4], [376, 104, 1, .7, 1], [250, 72, .6, .4], [380, 196, .7, .4], [354, 14, .7, .45], [212, 170, .7, .4], [184, 208, .6, .35], [9, 176, .7, .4]];
const SCENE = `<div class="sv-luft" aria-hidden="true"><i class="sv-himmel"></i><i class="sv-himmel sv-himmel--natt"></i><div class="sv-scene">
  <svg class="sv-stj" viewBox="0 0 390 320" preserveAspectRatio="xMidYMin slice"><radialGradient id="sv-sg"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#e6e0ff" stop-opacity=".16"/><stop offset="1" stop-color="#e6e0ff" stop-opacity="0"/></radialGradient>${STJERNER.map(([x, y, r, o, g]) => (g ? `<circle cx="${x}" cy="${y}" r="${r * 6}" fill="url(#sv-sg)" opacity="${o}"/>` : '') + `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('')}</svg>
  <i class="sv-glo"></i><img class="sv-orb" alt="" decoding="async" src="img/moon.webp">${bilde('sleep', 'sv-ny')}
  <div class="drift sv-c1"><i class="sv-sky"></i></div>${bilde('crib', 'sv-seng')}
  <div class="drift sv-c2"><i class="sv-sky"></i></div><div class="drift sv-c3"><i class="sv-sky"></i></div></div></div>`;
function tilstand(now = Date.now()) {
  const a = S.aktiv(now), n = BL.next(now), le = S.sist(now);
  return { now, a, n, le, sen: n.late, s: a ? now - a.s > S.MAX ? 'glemt' : n.late ? 'sen' : 'sover' : le == null ? BL.live ? 'tom' : 'vent' : now - le > S.MAX ? 'lenge' : 'vaken' };
}
function tekst({ s, a, n, le, sen, now }) {
  const mat = n.lt ? sen ? '<p class="sv-mat is-sen">Tid for mat</p>' : `<p class="sv-mat">Neste mat <b>${hm(n.t)}</b></p>` : '';
  if (s === 'sen') return `<p class="sv-ord" role="status"><b>Tid for mat.</b></p><p class="sv-sub">Sover siden ${hm(a.s)}, i ${BL.dur(gatt(a.s, now))}</p>`;
  if (s === 'sover') return `<p class="sv-lab">Sover</p><p class="sv-tid num">${stor(gatt(a.s, now))}</p><p class="sv-sub">siden ${hm(a.s)}</p>${mat}`;
  if (s === 'glemt') return `${sen ? '<p class="sv-mat is-sen" role="status">Tid for mat.</p>' : ''}<p class="sv-ord sv-ord--s">Glemte dere å trykke «Våknet»?</p><p class="sv-sub">Sover siden ${esc(BL.nar(a.s))}. Det er over 12 timer, og telles ikke.</p>`;
  if (s === 'vaken') return `<p class="sv-lab">Våken i</p><p class="sv-tid num">${stor(gatt(le, now))}</p><p class="sv-sub">siden ${hm(le)}</p>${mat}`;
  if (s === 'vent') return henter() ? `<p class="sv-lab">Henter loggen</p><p class="sv-tid">${VENT}</p>` : '<p class="sv-ord sv-ord--s">Loggen er ikke hentet</p><p class="sv-sub">Søvnen vises her når den er på plass.</p>';
  return `<p class="sv-ord sv-ord--s">${s === 'lenge' ? 'Ingen søvn ført siste 12 timer' : 'Ingen søvn ført ennå'}</p><p class="sv-sub">Trykk når babyen sovner.</p>${mat}`;
}
const tilbake = (sv, ord, siden = -Infinity, now = 0) => `<div class="chips" data-k="bak" role="group" aria-label="${ord} tidligere">${[10, 20, 30].map(m => brikke(sv, m, `−${m} min`, null, ` aria-label="${ord} for ${m} minutter siden"${now - m * M - siden < M ? ' disabled' : ''}`)).join('')}${brikke('velg', '', 'Velg', null, ` aria-label="Velg når babyen ${ord.toLowerCase()}"`)}</div>`;
function knapper({ s, a, now }) {
  const stort = (sv, n, v = '') => `<button type="button" class="btn btn--main" data-hoved data-sv="${sv}"><span>${n}</span>${v ? `<span class="btn-val">${v}</span>` : ''}</button>`;
  if (s === 'glemt') return stort('rett', 'Før inn når babyen våknet');
  if (a) {
    const f = matUnderSovn(a, now), st = a.e.sted;
    return stort('vaknet', 'Våknet', hm(now)) + tilbake('vaknet', 'Våknet', a.s, now) + (f ? `<button type="button" class="btn btn--line sv-forslag" data-sv="vaknetda" data-v="${f}">Våknet kl. ${hm(f)}, da babyen fikk mat</button>` : '') +
      `<p class="sv-sp" data-k="hvor">Hvor sover babyen?</p>${steder(st)}${linje(trygg(st))}`;
  }
  const v = nyVaken(now);
  return stort('sovnet', 'Sovnet', hm(now)) + (v ? `<p class="sv-sp" data-k="hvordan">Hvordan våknet babyen ${hm(v.f)}? Valgfritt.</p>${flagg(v.e.vekket, v.e.trott)}`
    : tilbake('sovnet', 'Sovnet'));
}
function varsel(now) {
  const tr = S.okter().filter(x => x.e.trott).map(x => !x.on && !x.bad ? x.f : x.s).filter(t => t <= now + M && now - t <= DAY).sort((p, q) => q - p); if (!tr.length) return '';
  return `<div class="raad raad--mild" role="note">${ikon('warn')}<div class="sv-varsel"><p><b>Vanskelig å vekke eller for trøtt til å spise ${tr.length > 1 ? `${tr.length} ganger siste døgn, sist ` : ''}${esc(BL.nar(tr[0]))}.</b></p><p>${T.trott}</p>${RING}</div></div>`;
}
BL.varselSovn = varsel;
function topp() {
  const el = $('sv-topp'); if (!el) return; const x = tilstand(), sky = x.a ? 'night' : himmel(), d = el.dataset;
  if (d.s !== x.s) d.s = x.s; if (d.sky !== sky) { d.sky = sky; if (!x.a) el.querySelector('.sv-orb').src = `img/${sky === 'day' || sky === 'dawn' ? 'sun' : 'moon'}.webp`; }
  $('sv-gjor').toggleAttribute('data-jobb', opptatt); tegn($('sv-tekst'), tekst(x)); tegn($('sv-gjor'), knapper(x)); tegn($('sv-varsel'), varsel(x.now));
}
const TOPP = {
  sovnet: b => gjor(async () => { const p = await S.start(Date.now() - (+b.dataset.v || 0) * M); if (p) vaknet = null; return p; }, true),
  vaknet: b => gjor(async () => (await vakne(+b.dataset.v ? Date.now() - b.dataset.v * M : undefined))?.id, true),
  velg: () => { const a = S.aktiv(); UI.logg('sovn', a ? { ...BL.strip(a.e), id: a.id, key: 'log/' + a.id, vakn: true } : { ny: true, sover: true }); },
  vaknetda: b => gjor(async () => (await vakne(+b.dataset.v))?.id, true),
  rett: () => { const a = S.aktiv(); if (a) UI.logg('sovn', { ...BL.strip(a.e), id: a.id, key: 'log/' + a.id, rett: true }); },
  sted: b => gjor(async () => { const a = S.aktiv(); if (a) await S.felt(a.id, { sted: a.e.sted === b.dataset.v ? null : b.dataset.v }); }),
  flagg: b => gjor(async () => { const v = nyVaken(Date.now()), k = b.dataset.v; if (v) await S.felt(v.id, { [k]: v.e[k] ? null : true }); }),
};
let alle = false, dag = 0, vist = 0, mnd = false, rort = 0;
const stForb = x => x[0].toUpperCase() + x.slice(1), LANG = { weekday: 'long', day: 'numeric', month: 'long' };
const mandag = t => flyttDag(BL.sod(t), -((new Date(t).getDay() + 6) % 7));
const tidligst = () => { const f = BL.I.fodt ? BL.ms(BL.I.fodt + 'T00:00') : NaN, l = S.okter().at(-1); return BL.sod(Math.min(isFinite(f) ? f : BL.dag0(-60), l ? l.s : Infinity, Date.now())); };
const dagNavn = t => t === BL.dag0() ? 'I dag, ' + BL.dato(t) : t === BL.dag0(-1) ? 'I går, ' + BL.dato(t) : stForb(BL.dato(t, LANG));
const timer = t => !t ? '' : t < 30 * M ? '&lt;1' + NB + 't' : Math.round(t / H) + NB + 't';
let eldst = 0, jobb = false, svikt = false; const mangler = t => BL.live && BL.fraDag > tidligst() && t <= BL.fraDag;
async function hent() {
  if (jobb) return; jobb = true; svikt = false; let fra;
  try { do { fra = BL.fraDag; await BL.eldre(); } while (mangler(eldst) && BL.fraDag < fra); } catch (e) { console.error(e); }
  jobb = false; svikt = mangler(eldst); tegnAlt();
}
const tegnDag = () => { rort = Date.now(); svikt = false; trygt('kalender', kalender); trygt('døgn', dogn); trygt('liste', liste); };
function visDag(t) { dag = vist = t === BL.dag0() ? 0 : t; alle = false; tegnDag(); }
const frisk = () => { if (Date.now() - rort > 10 * M) dag = vist = 0; };
function kalender() {
  const el = $('sv-kal'); if (!el) return; const idag = BL.dag0(), naa = dag || idag, min = tidligst(), b = klem(BL.sod(vist || naa), min, idag), en = new Date(b), m = en.getMonth(); en.setDate(1);
  const fra = mandag(mnd ? +en : b), sl = new Date(en); sl.setMonth(m + 1); sl.setDate(0); const n = mnd ? Math.round((flyttDag(mandag(+sl), 7) - fra) / DAY) : 7, hva = mnd ? 'måned' : 'uke', navn = stForb(BL.dato(b, { month: 'long', year: 'numeric' }));
  eldst = Math.min(naa, Math.max(fra, min)); if (mangler(eldst) && !svikt) hent();
  const celle = t => { const ut = t > idag || t < min, venter = !ut && mangler(t), sum = ut || venter ? 0 : S.total(t, flyttDag(t, 1)), nu = t === idag;
    return `<button type="button" class="sk-dag${t === naa ? ' is-on' : ''}${nu ? ' er-idag' : ''}${mnd && new Date(t).getMonth() !== m ? ' er-ute' : ''}" data-sv="dag" data-v="${t}" aria-pressed="${t === naa}"${ut ? ' disabled' : ''} aria-label="${BL.dato(t, LANG)}${nu ? ', i dag' : ''}${ut ? '' : ', ' + (venter ? 'ikke hentet' : sum ? BL.dur(sum) + ' søvn' + (nu ? ' så langt' : '') : 'ingen søvn ført')}"><b>${new Date(t).getDate()}</b><small>${nu ? 'i' + NB + 'dag' : venter ? '…' : timer(sum)}</small></button>`; };
  tegn(el, `<div class="sk-topp"><button type="button" class="rbtn" data-sv="bla" data-v="-1" aria-label="Forrige ${hva}"${(mnd ? +en : fra) <= min ? ' disabled' : ''}>${ikon('back')}</button>
      <button type="button" class="sk-tittel" data-sv="mnd" aria-expanded="${mnd}" aria-label="${navn}. ${mnd ? 'Vis bare uken' : 'Vis hele måneden'}"><span>${navn}</span>${ikon('down')}</button>
      <button type="button" class="rbtn" data-sv="bla" data-v="1" aria-label="Neste ${hva}"${flyttDag(fra, n) > idag ? ' disabled' : ''}>${ikon('next')}</button></div>
    <div class="sk-uke" aria-hidden="true">${['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'].map(d => `<span>${d}</span>`).join('')}</div>
    <div class="sk-dager" role="group" aria-label="Velg dag">${Array.from({ length: n }, (_, i) => celle(flyttDag(fra, i))).join('')}</div>`);
}
function dogn() {
  const el = $('sv-dogn'); if (!el) return; const now = Date.now(), fra = dag || now - DAY, til = dag ? flyttDag(dag, 1) : now, len = til - fra, b = S.biter(fra, til), tot = S.total(fra, til), lengst = Math.max(0, ...b.map(x => x.b - x.a)), pst = t => ((t - fra) / len * 100).toFixed(2) + '%';
  const mat = BL.L.filter(e => e.k === 'mat').map(e => BL.ms(e.t)).filter(t => t >= fra && t <= (dag ? til - 1 : now + M)), maaltid = BL.maltider(999, dag ? til - M - 1 : til).filter(x => x.t >= fra).length, merker = [], natt = [], tittel = dag ? stForb(BL.dato(dag, LANG)) : 'Siste 24 timer', over = `<p class="sv-dato" data-k="dato" aria-live="polite">${tittel}</p>`;
  for (let k = -1; k < 2; k++) { const d = flyttDag(BL.sod(til - 1), k); for (const h of [0, 6, 12, 18]) { const x = new Date(d); x.setHours(h); if (+x > fra + .6 * H && +x < til - 2.7 * H) merker.push([+x, BL.hm(x).slice(0, 2)]); }
    const p = new Date(d), q = new Date(d); p.setHours(21); q.setHours(31); const u = Math.max(+p, fra), v = Math.min(+q, til); if (v > u) natt.push([u, v]); }
  const ord = `Søvn, ${tittel.toLowerCase()}: ${b.slice().reverse().map(x => `${hm(x.a)} til ${x.on && !dag ? 'nå' : hm(x.b)}`).join(', ')}. ${maaltid === 1 ? '1 måltid' : maaltid + ' måltider'}.`;
  if (!b.length && !BL.live && !henter()) return tegn(el, `<div class="sv-ingen" data-k="uten">${bilde('sleep')}<p><b>Loggen er ikke hentet</b><span>Døgnet vises her når den er på plass.</span></p></div>`);
  if (svikt && dag && mangler(dag)) return tegn(el, over + `<div class="sv-ingen" data-k="svikt">${bilde('sleep')}<p><b>Fikk ikke hentet denne dagen</b><span>Sjekk nettet, og prøv igjen.</span></p></div><button type="button" class="btn btn--line" data-sv="hent">Prøv igjen</button>`);
  if (!b.length && !BL.live || dag && mangler(dag)) return tegn(el, `<p class="sv-sum" data-k="vent"><b>${VENT}</b></p><div class="sv-stripe"><div class="sv-spor"></div></div><p class="sv-tegn">${VENT}</p>`);
  if (!b.length) return tegn(el, over + (dag ? `<div class="sv-ingen" data-k="ingen">${bilde('sleep')}<p><b>Ingen søvn ført denne dagen</b><span>Husker dere omtrent når babyen sov, kan dere føre det inn.</span></p></div>`
    : `<div class="sv-ingen" data-k="ingen">${bilde('sleep')}<p><b>Ingen søvn ført siste 24 timer</b><span>${S.aktiv(now) ? 'Rett søvnen over, så teller den med.' : 'Trykk «Sovnet» når babyen sovner, så fylles døgnet ut her.'}</span></p></div>`));
  tegn(el, `${over}<p class="sv-sum"><b class="num">${stor(tot)}</b> søvn</p>
    <div class="sv-stripe" role="img" aria-label="${ord}"><div class="sv-mater">${mat.map(t => `<i style="left:${pst(t)}"></i>`).join('')}</div>
      <div class="sv-spor">${natt.map(([u, v]) => `<i class="sv-morkt" style="left:${pst(u)};right:calc(100% - ${pst(v)})"></i>`).join('')}${merker.map(([t]) => `<i class="sv-strek" style="left:${pst(t)}"></i>`).join('')}${b.map(x => `<i class="sv-bit${x.on && !dag ? ' is-on' : ''}" style="left:${pst(x.a)};right:calc(100% - ${pst(x.b)})"></i>`).join('')}</div>
      <div class="sv-akse">${dag ? '<span class="sv-start">00</span>' : ''}${merker.map(([t, n]) => `<span style="left:${pst(t)}">${n}</span>`).join('')}<span class="sv-naa">${dag ? '24' : 'nå'}</span></div></div>
    <p class="sv-tegn"><span><i class="sv-t-sovn"></i>Søvn</span><span><i class="sv-t-mat"></i>Mat</span></p>
    <dl class="sv-duo"><div><dt>${b.length === 1 ? 'økt' : 'økter'}</dt><dd class="num">${b.length}</dd></div><div><dt>lengste økt</dt><dd class="num">${stor(lengst)}</dd></div></dl>`);
}
function rad(x, a, now) {
  const e = x.e, u = []; let b;
  if (x.on && a && x.id === a.id && now - x.s <= S.MAX) { b = 'Sover nå'; u.push(BL.dur(gatt(x.s, now)) + ' så langt'); }
  else if (x.on) { b = 'Mangler våknet-tid'; u.push('trykk for å rette'); }
  else if (x.bad) { b = 'Sjekk tidene'; u.push('våknet før babyen sovnet'); }
  else { b = BL.dur(x.f - x.s); u.push('til ' + hm(x.f) + (BL.sod(x.f) !== BL.sod(x.s) ? ', over midnatt' : '')); }
  if (dag && x.s < dag) u.push('sovnet dagen før'); if (stedNavn(e.sted)) u.push(stedNavn(e.sted)); if (e.vekket) u.push('vekket til mat'); if (e.trott) u.push('vanskelig å vekke'); if (e.txt) u.push(esc(e.txt));
  return `<li data-k="${esc(x.id)}"><button type="button" class="row" data-rad="log/${esc(x.id)}" style="--hue:var(--sleep)"><time class="row-time">${hm(x.s)}</time><span class="ring ring--s">${bilde('sleep')}</span><span class="row-main"><b>${b}</b><span>${u.join(', ')}</span></span><span class="row-end"><span>${esc(e.av || '')}</span></span></button></li>`;
}
const FA = 3;
function liste() {
  const now = Date.now(), a = S.aktiv(now), l = S.okter(), til = dag ? flyttDag(dag, 1) : 0;
  const alt = dag ? l.filter((x, i) => x.s < til && (x.s >= dag || (S.slutt(l, i, now) ?? x.s) > dag)) : l.filter(x => x.s >= BL.dag0(-1) && x.s <= now + M), vis = alle || dag ? alt : alt.slice(0, FA);
  tegn($('sv-liste'), !alt.length ? '' : dag ? vis.map(x => rad(x, a, now)).join('') : [0, -1].map(d => { const r = vis.filter(x => BL.sod(x.s) === BL.dag0(d)); return r.length ? `<li class="log-dag" data-k="dag${d}"><h3>${d ? 'I går' : 'I dag'}</h3></li>${r.map(x => rad(x, a, now)).join('')}` : ''; }).join(''));
  tegn($('sv-listeknapper'), dag && mangler(dag) ? '' : `${!dag && alt.length > FA ? `<button type="button" class="btn btn--quiet" data-sv="alle" aria-expanded="${alle}">${alle ? 'Vis færre' : `Vis alle ${alt.length}`}</button>` : ''}<button type="button" class="btn ${dag ? 'btn--line' : 'btn--quiet'}" data-sv="ny">${ikon('plus')}Før inn søvn${dag ? ' ' + BL.dato(dag) : ''}</button>`);
}
Object.assign(TOPP, { alle: () => { alle = !alle; liste(); }, ny: () => UI.logg('sovn', { ny: true, dag }), dag: b => visDag(+b.dataset.v), hent: tegnDag, mnd: () => { mnd = !mnd; vist = dag; tegnDag(); },
  bla: b => { const n = +b.dataset.v, x = new Date(vist || dag || BL.dag0()); if (mnd) { x.setDate(1); x.setMonth(x.getMonth() + n); } else x.setDate(x.getDate() + 7 * n); vist = klem(+x, tidligst(), BL.dag0()); tegnDag(); } });
const FREM = 'Vent til loggen er hentet.', henter = () => /^Henter/.test(BL.mangler);
function sjekk({ s, f, on, id }) {
  const now = Date.now(), fodt = BL.I.fodt ? BL.ms(BL.I.fodt + 'T00:00') : NaN; let e = '', fix = '', warn = '', paa = null;
  const uS = !isFinite(s), uF = !on && (f == null || !isFinite(f)), igaar = isFinite(s) && flyttDag(s, -1) <= now && (on || uF || flyttDag(f, -1) <= now + M);
  if (uS || uF) { if (!uS && s > now + M) { e = 'Sovnet-tiden er frem i tid.'; if (igaar) fix = 'forrige'; } else return { e: uS && uF ? 'Velg når babyen sovnet og våknet' : uS ? 'Velg når babyen sovnet' : 'Velg når babyen våknet', mangler: true, fix, warn }; }
  else if (s > now + M) { e = 'Sovnet-tiden er frem i tid.'; if (igaar) fix = 'forrige'; }
  else if (s < fodt) e = 'Det er før babyen ble født. Sjekk datoen.';
  else if (on) { if (now - s > S.MAX) e = 'Det blir over 12 timer. Velg når babyen våknet.'; }
  else if (hm(f) === hm(s) && f - s < 25 * H && f - s > -M) e = 'Våknet må være minst ett minutt etter sovnet.';
  else if (f <= s) e = 'Våknet er før sovnet. Sjekk tidene.';
  else if (f - s > S.MAX) e = `Fra ${hm(s)} til ${hm(f)}${BL.sod(f) !== BL.sod(s) ? ' neste dag' : ''} er over 12 timer. Sjekk tidene.`;
  else if (f > now + M) { e = 'Våknet-tiden er frem i tid.'; if (igaar) fix = 'forrige'; }
  if (!e) { const l = S.okter(), til = on ? now : f, i = l.findIndex((x, i) => { if (x.id === id) return false; const xf = S.slutt(l, i, now); return xf != null && x.s < til && xf > s; });
    if (i >= 0 && !id && !on && l[i].on && f > l[i].s) { paa = l[i]; warn = `Babyen står som sovende siden ${hm(paa.s)}. Er det denne søvnen?`; }
    else if (i >= 0) warn = `Overlapper med søvnen ${l[i].on ? 'fra ' + hm(l[i].s) : hm(l[i].s) + '–' + hm(S.slutt(l, i, now))}. Sjekk tidene.`; }
  return { e, fix, warn, paa };
}
const beskjed = (c, feil = '') => (feil || c.e && !c.mangler ? `<div class="raad raad--mild" data-k="feil" role="alert">${ikon('warn')}<div><p>${esc(feil || c.e)}</p>${!feil && c.fix ? `<button type="button" class="chip" data-sv="fix" data-v="${c.fix}"><span>Det var dagen før</span></button>` : ''}</div></div>` : '') + (!c.e && c.warn ? `<div class="merk" data-k="overlapp">${ikon('info')}<div><span>${esc(c.warn)}</span>${c.paa ? '<button type="button" class="chip" data-sv="avslutt"><span>Ja, sett når babyen våknet</span></button>' : ''}</div></div>` : '');
const trottTekst = `<div class="sv-trott" data-k="trott"><p>${T.trott}</p>${RING}</div>`;
BL.ui.form('sovn', r => {
  const a = S.aktiv();
  if (r?.key || r?.ny) return endre(r);
  if (a && Date.now() - a.s > S.MAX) return endre({ ...a.e, key: 'log/' + a.id, rett: true, naa: true });
  bytt(a);
});
/* «nå»-arket: det andre barnet kan sove eller være våkent, så arket åpnes på nytt for det */
const byttBarn = n => { BL.velgBarn(n); UI.logg('sovn'); UI.el()?.querySelector('.tv-velg input:checked')?.focus({ preventScroll: true }); };
function bytt(a) {
  const F = { sted: a?.e.sted || '', vekket: !!a?.e.vekket, trott: !!a?.e.trott }, t = UI.tid({ navn: a ? 'Når babyen våknet' : 'Når babyen sovnet', endret: () => live() }), mat = a && matUnderSovn(a, Date.now()); let el = null, lagrer = false;
  el = UI.sheet({ id: 'sovn', title: a ? 'Våknet' : 'Sovnet', hvem: { paa: BL.barn, endret: byttBarn }, body: `<div class="sheet-body sv-ark"><p class="soft sv-ark-inn" id="sv-inn"></p>${t.html}${mat ? `<button type="button" class="btn btn--line sv-forslag" data-sv="da">Kl. ${hm(mat)}, da babyen fikk mat</button>` : ''}
    ${a ? '<p class="navn">Hvordan våknet babyen? Valgfritt.</p><div id="sv-fl"></div>' : ''}<p class="navn">${a ? 'Hvor sov babyen?' : 'Hvor sover babyen?'}</p><div id="sv-st"></div><div id="sv-bes"></div></div>`,
    foot: `<div class="fot"><button type="button" class="btn btn--main" id="sv-ok"><span>${a ? 'Våknet' : 'Sovnet'}</span><span class="btn-val"></span></button><button type="button" class="btn btn--quiet" data-sv="tidligere">Før inn en tidligere søvn</button></div>` });
  function live() {
    if (!el) return; const v = t.verdi(), le = S.sist(), c = a ? sjekk({ s: a.s, f: BL.ms(BL.loc(v)), id: a.id }) : { e: t.feil() || (le != null && v < le - M ? `Den forrige sluttet kl. ${hm(le)}. Velg en senere tid, eller endre den forrige.` : '') };
    $('sv-inn').textContent = a ? `Sover siden ${hm(a.s)}.${c.e ? '' : ` Da blir det ${BL.dur(Math.max(0, BL.ms(BL.loc(v)) - a.s))}.`}` : le == null || Date.now() - le > S.MAX ? 'Når sovnet babyen?' : `Våken siden ${hm(le)}.`;
    el.querySelector('#sv-ok .btn-val').textContent = hm(v); tegn($('sv-fl'), flagg(F.vekket, F.trott) + (F.trott ? trottTekst : '')); tegn($('sv-st'), steder(F.sted) + linje(trygg(F.sted))); tegn($('sv-bes'), Date.now() - v < M && c.e.startsWith('Våknet må') ? '' : beskjed(c));
  }
  t.koble(el); live(); const av = BL.on('tick', () => { if (el.isConnected) live(); else av(); });
  el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-sv],#sv-ok'); if (!b) return; const sv = b.dataset.sv, v = b.dataset.v;
    if (sv === 'sted') { F.sted = F.sted === v ? '' : v; live(); } else if (sv === 'flagg') { F[v] = !F[v]; live(); } else if (sv === 'da') t.sett(mat);
    else if (sv === 'tidligere') endre({ ny: true });
    else if (b.id === 'sv-ok') { if (lagrer) return; lagrer = true;
      try { const ok = a ? (await vakne(t.verdi(), { sted: F.sted, vekket: F.vekket, trott: F.trott }))?.id : await S.start(t.verdi(), F.sted ? { sted: F.sted } : {}); if (ok) { if (!a) vaknet = null; if (UI.ark === 'sovn') UI.lukk(); } } finally { lagrer = false; } }
  });
}
function endre(r, feil = '') {
  if (BL.tvil && r.key) BL.velgBarn(BL.barnAv(BL.finn(r.key) || r));
  const ny = !r.key, fra = BL.barn, orig = ny ? r.gjen ? r : null : BL.finn(r.key) || r, now = Date.now(), har = !!orig && orig.slutt != null && orig.slutt !== '';
  const s0 = orig ? BL.ms(orig.t) : NaN, f0 = har ? BL.ms(orig.slutt) : r.rett ? matUnderSovn({ s: s0 }, Math.min(now, s0 + S.MAX)) : r.vakn > 1 ? r.vakn : null, kl = t => t != null && isFinite(t) ? hm(t) : '';
  const F = { dag: BL.sod(isFinite(s0) ? s0 : r.dag || now), s: kl(s0), f: kl(f0), on: orig ? !har && !r.rett && !r.vakn : !!r.sover, sted: orig?.sted || '', vekket: !!orig?.vekket, trott: !!orig?.trott };
  let el = null, lagrer = false, til = fra;
  const flyttes = () => !ny && til !== fra, velg = n => { til = n; if (ny || r.naa) BL.velgBarn(n); if (r.naa) return byttBarn(n); live(); frem(); };
  if (r.rett && !feil) feil = F.f ? `Velg når babyen våknet. Babyen fikk mat kl. ${F.f}, så det er forslaget.` : 'Velg når babyen våknet.';
  const felt = (n, navn, hjelp) => `<label class="sk-tid" id="sk-${n}"><span>${navn}</span><b class="num"></b><small></small><input type="time" aria-label="${hjelp}"></label>`;
  el = UI.sheet({ id: 'sovn', title: r.sover ? 'Når sovnet babyen?' : r.rett || r.vakn ? 'Når våknet babyen?' : ny ? 'Før inn søvn' : 'Endre søvn', klasse: 'sv-lang', hvem: { paa: fra, endret: velg }, body: `<div class="sheet-body sv-ark">${BL.tvil && !ny ? `<p class="merk sv-flytt" role="status" hidden>${ikon('info')}<span></span></p>` : ''}<div class="sv-res" id="sv-res"></div>
    <div class="sk-velg"><div class="sk-rad"><button type="button" class="rbtn" data-sv="dagen" data-v="-1" aria-label="Dagen før">${ikon('back')}</button><label class="sk-dato">${KAL}<b></b><input type="date" id="sk-d" aria-label="Dagen babyen sovnet"></label><button type="button" class="rbtn" data-sv="dagen" data-v="1" aria-label="Dagen etter">${ikon('next')}</button></div>
      <div class="sk-tider">${felt('s', 'Sovnet', 'Når babyen sovnet')}${felt('f', 'Våknet', 'Når babyen våknet')}</div><button type="button" class="chip sk-paa" data-sv="on"><span>Babyen sover fortsatt</span></button></div><div id="sv-bes"></div>
    <div><p class="navn">Hvor sov den?</p><div id="sv-st"></div></div><div><p class="navn">Hvordan våknet den? Valgfritt.</p><div id="sv-fl"></div></div>
    <div><label class="navn" for="sv-txt">Notat</label><input class="felt" id="sv-txt" autocomplete="off" maxlength="2000"></div></div>`,
    foot: `<div class="fot"><button type="button" class="btn btn--main" id="sv-ok"><span>Lagre</span><span class="btn-val"></span></button>${ny || r.vakn ? '' : '<button type="button" class="btn btn--quiet btn--slett" data-sv="slett">Slett</button>'}</div>` });
  const paa = (d, k) => { const x = new Date(d), [h, m] = k.split(':'); x.setHours(+h, +m, 0, 0); return +x; };
  const tider = () => { const s = F.s ? paa(F.dag, F.s) : NaN; let f = null; if (!F.on && F.f) { f = paa(F.dag, F.f); if (F.s && F.f <= F.s) f = paa(flyttDag(F.dag, 1), F.f); } return { s, f, on: F.on, id: ny ? null : orig.id || r.key.split('/')[1] }; };
  const tid = (n, v, under, dempet) => { const b = $('sk-' + n), i = b.querySelector('input'); b.classList.toggle('er-tom', !v); b.classList.toggle('er-av', !!dempet); b.querySelector('b').textContent = dempet || v || 'Velg tid'; b.querySelector('small').textContent = under; if (i.value !== v) i.value = v; };
  function live(behold) {
    if (!el) return; if (!behold) feil = ''; const x = tider(), c = BL.som(til, () => sjekk(x)), nu = Date.now(), d = (x.on ? nu : x.f) - x.s, ok = !c.e, idag = BL.dag0(), i = $('sk-d'), min = tidligst(), kan = !r.vakn && !r.rett && (F.on || F.dag >= BL.dag0(-1));
    const fl = el.querySelector('.sv-flytt'); if (fl) { fl.hidden = !flyttes(); if (flyttes()) fl.lastElementChild.textContent = `Flyttes til ${BL.barnNavn(til)} når du lagrer.`; }
    tegn($('sv-res'), `<p class="sv-tid num">${ok ? stor(d) : '–'}</p><p class="soft">${ok ? x.on ? `sover fortsatt, siden ${hm(x.s)}` : `${hm(x.s)} til ${hm(x.f)}${BL.sod(x.f) !== BL.sod(x.s) ? ', over midnatt' : ''}` : c.mangler ? c.e : 'Sjekk tidene'}</p>`);
    el.querySelector('.sk-dato b').textContent = dagNavn(F.dag); i.min = BL.loc(min).slice(0, 10); i.max = BL.loc(idag).slice(0, 10); const dv = BL.loc(F.dag).slice(0, 10); if (i.value !== dv) i.value = dv;
    el.querySelector('[data-sv=dagen][data-v="-1"]').disabled = F.dag <= min; el.querySelector('[data-sv=dagen][data-v="1"]').disabled = F.dag >= idag;
    tid('s', F.s, ''); tid('f', F.f, !F.on && isFinite(x.s) && x.f != null && BL.sod(x.f) !== F.dag ? 'neste dag' : '', F.on ? 'Sover' : '');
    tegn($('sv-bes'), beskjed(c, feil)); const on = el.querySelector('[data-sv=on]'); on.hidden = !kan; on.classList.toggle('is-on', F.on); on.setAttribute('aria-pressed', F.on);
    tegn($('sv-st'), steder(F.sted) + linje(trygg(F.sted))); tegn($('sv-fl'), flagg(F.vekket, F.trott) + (F.trott ? trottTekst : '')); const k = el.querySelector('#sv-ok'); k.disabled = !!c.mangler; k.querySelector('.btn-val').textContent = ok ? BL.dur(d) : '–';
  }
  for (const n of ['input', 'change']) el.addEventListener(n, e => {
    const i = e.target, f = i.closest('.sk-tid')?.id.slice(3); if (f) { if (i.value === F[f] && !(f === 'f' && F.on)) return; F[f] = i.value; if (f === 'f') F.on = false; live(); }
    else if (i.id === 'sk-d') { const t = i.value ? BL.ms(i.value + 'T00:00') : NaN; if (isFinite(t) && t !== F.dag) { F.dag = klem(BL.sod(t), tidligst(), BL.dag0()); if (F.on && F.dag < BL.dag0(-1)) F.on = false; } live(); }
  });
  $('sv-txt').value = orig?.txt || ''; live(true);
  const av = BL.on('tick', () => { if (el.isConnected) { if (F.on) live(true); } else av(); });
  el.addEventListener('pointerdown', e => { const i = e.target.closest('#sk-f')?.querySelector('input'); if (i && !i.value && F.s) i.value = F.s; });
  const frem = () => { const b = $('sv-bes'); if (b?.firstElementChild) b.scrollIntoView({ block: 'nearest', behavior: UI.rolig() ? 'auto' : 'smooth' }); };
  el.addEventListener('focusout', e => { if (e.target.closest('.sk-tid,.sk-dato')) { live(true); frem(); } });
  el.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-sv],#sv-ok'); if (!b || lagrer) return; const sv = b.dataset.sv, v = b.dataset.v;
    if (sv === 'sted') { F.sted = F.sted === v ? '' : v; live(true); } else if (sv === 'flagg') { F[v] = !F[v]; live(true); }
    else if (sv === 'on') { F.on = !F.on; live(); }
    else if (sv === 'fix') { F.dag = flyttDag(F.dag, -1); live(); frem(); }
    else if (sv === 'avslutt') { const x = tider(), a = sjekk(x).paa; if (a) endre({ ...BL.strip(a.e), id: a.id, key: 'log/' + a.id, vakn: x.f }); }
    else if (sv === 'dagen') { F.dag = klem(flyttDag(F.dag, +v), tidligst(), BL.dag0()); if (F.on && F.dag < BL.dag0(-1)) F.on = false; live(); frem(); }
    else if (sv === 'slett') { lagrer = true; try { if (await BL.slett(r.key, 'Søvnen er slettet.')) UI.lukk(); } finally { lagrer = false; } }
    else if (b.id === 'sv-ok') { lagrer = true; try { await lagre(); } finally { lagrer = false; } }
  });
  const si = m => { feil = m; live(true); frem(); };
  let nySti;
  async function lagre() {
    const x = tider(), n = til, flytt = flyttes(), c = BL.som(n, () => sjekk(x)), txt = $('sv-txt').value.trim(); if (c.e) return si(c.e); if (!BL.live || !BL.db) return si(!BL.mangler || henter() ? FREM : BL.mangler);
    const cur = ny ? null : BL.finn(r.key), sig = e => JSON.stringify(Object.entries(BL.strip(e)).sort());
    if (!ny && !cur) return endre({ ...BL.strip(orig), ny: true, gjen: true }, 'Søvnen ble slettet på den andre telefonen. Trykk «Lagre» for å føre den på nytt.');
    if (cur && orig.t && sig(cur) !== sig(BL.strip(orig))) return endre({ ...cur, key: r.key }, 'Søvnen ble endret på den andre telefonen. Sjekk tidene og lagre på nytt.');
    let o = { ...(cur ? BL.strip(cur) : {}), k: 'sovn', t: BL.loc(x.s) }; if (x.on) delete o.slutt; else o.slutt = BL.loc(x.f);
    for (const k of ['sted', 'vekket', 'trott']) if (F[k]) o[k] = F[k]; else delete o[k]; if (txt) o.txt = txt; else delete o.txt;
    if (flytt) o = BL.medBarn(o, n);
    let annen = null;
    if (x.on) { const q = BL.som(n, () => S.okter()).find(q => q.on && q.id !== x.id && q.s <= Date.now() + M);
      if (q) { if (q.s >= x.s) return si(`En annen søvn står som pågående, fra ${BL.nar(q.s)}. Avslutt eller endre den først.`); if (x.s - q.s > S.MAX) return si(`Søvnen fra ${BL.nar(q.s)} står fortsatt som pågående og er over 12 timer. Rett den først.`);
        if (!await UI.ask('En annen søvn pågår', `Søvnen fra ${BL.nar(q.s)} står som pågående. Skal den avsluttes kl. ${hm(x.s)}?`, 'Avslutt den')) return; annen = { p: 'log/' + q.id, o: BL.strip(q.e) }; } }
    if (annen && !await BL.put(annen.p, { ...annen.o, slutt: BL.loc(x.s) })) return;
    const p = r.key || await BL.som(n, () => BL.add(o, x.on ? `Sovnet ${BL.nar(x.s)}.` : `Søvn ${BL.sod(x.s) === BL.dag0() ? '' : BL.sod(x.s) === BL.dag0(-1) ? 'i går ' : BL.dato(x.s, { day: 'numeric', month: 'short' }) + ' '}${hm(x.s)}–${hm(x.f)} er ført.`, 'log', nySti ??= 'log/' + BL.nid())), ok = r.key ? annen ? await BL.put(p, o) : await BL.endre(p, o, r.vakn && !x.on ? `Våknet kl. ${hm(x.f)} etter ${BL.dur(x.f - x.s)}.` : undefined) : !!p;
    if (!ok) { if (annen) await BL.put(annen.p, annen.o); return si('Ikke lagret. Prøv igjen om litt.'); }
    if (annen) BL.say(BL.navngi(BL.sagt(ok, flytt ? `Flyttet til ${BL.barnNavn(n)}. Den andre søvnen er avsluttet.` : r.key ? 'Endringen er lagret.' : `Sovnet kl. ${hm(x.s)}. Den forrige er avsluttet.`), flytt ? { barn: 'b' } : BL.medBarn({}, n)), async () => { await (r.key ? BL.put(p, BL.strip(cur)) : BL.put(p)); await BL.put(annen.p, annen.o); });
    if (flytt) BL.velgBarn(n);
    if (ny || BL.sod(x.s) !== BL.sod(s0)) visDag(BL.sod(x.s));
    UI.lukk();
  }
}
const LYD = (() => {
  const SR = 22050, N = SR * 24, XF = SR, TON = 60e3;
  const LYDER = [['hvit', 'Hvit støy', 'Jevn, lys sus.'], ['rosa', 'Rosa støy', 'Mykere og dypere enn hvit støy.'], ['brun', 'Brun støy', 'Dyp og mørk sus, som en foss langt unna.'], ['hjerte', 'Hjerteslag', 'Rolige slag, omtrent ett i sekundet.'], ['regn', 'Regn', 'Jevnt regn.']];
  const NAVN = Object.fromEntries(LYDER.map(x => [x[0], x[1]])), OM = Object.fromEntries(LYDER.map(x => [x[0], x[2]]));
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const lp1 = fc => { const a = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; return x => y += a * (x - y); };
  const bp = (f0, q) => { const w = 2 * Math.PI * f0 / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
  const hp1 = fc => { const l = lp1(fc); return x => x - l(x); };
  const pinkf = () => { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; return w => { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; const p = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362; b6 = w * .115926; return p; }; };
  const run = (n, f, warm = 8192) => { const o = new Float32Array(n); for (let i = -warm; i < n; i++) { const v = f(i); if (i >= 0) o[i] = v; } return o; };
  const GEN = {
    hvit: r => n => run(n, () => r() * 2 - 1),
    rosa: r => n => { const p = pinkf(); return run(n, () => p(r() * 2 - 1)); },
    brun: r => n => { let b = 0; const h = hp1(18); return run(n, () => h(b = (b + .02 * (r() * 2 - 1)) / 1.02)); },
    hjerte: r => n => { const p = pinkf(), h = hp1(60), l = lp1(300), m = lp1(300), b = bp(450, .9), P = N / 25, q = Math.PI / 2 / XF, kl = (t, a) => t < 0 ? 0 : (t / a) ** 2 * Math.exp(2 - 2 * t / a);
      const dunk = (t, f, a) => { const o = 2 * Math.PI * f * (t + .02 * (1 - Math.exp(-t / .035))); return kl(t, a) * Math.sin(o) + .9 * kl(t, .8 * a) * Math.sin(3 * o + 1) + kl(t, .65 * a) * Math.sin(5 * o + 2) + .5 * kl(t, .55 * a) * Math.sin(7 * o + 3); };
      const slag = Float32Array.from({ length: P }, (_, i) => dunk(i / SR - .2, 56, .055) + .75 * dunk(i / SR - .5, 68, .042)), sus = Float32Array.from({ length: P }, (_, i) => 2 * (kl(i / SR - .19, .07) + .7 * kl(i / SR - .49, .055)));
      return run(n, i => { const x = r() * 2 - 1, v = .2 * m(l(h(p(x)))) + b(x) * (i < 0 ? 0 : sus[i % P]); return v + (i < 0 ? 0 : slag[i % P] * (i < XF ? Math.sin(q * i) : i < N ? 1 : Math.cos(q * (i - N)))); }); },
    regn: r => n => { const p = pinkf(), h = hp1(300), l = lp1(5500), bed = run(n, () => l(h(p(r() * 2 - 1)))); let s = 0; for (let i = 0; i < n; i++) s += bed[i] * bed[i]; const k = 1 / Math.sqrt(s / n || 1);
      for (let i = 0; i < n; i++) { const t = i / SR; bed[i] *= k * (1 + .1 * Math.sin(2 * Math.PI * t / 6.7) + .06 * Math.sin(2 * Math.PI * t / 2.9 + 1)); }
      const nd = Math.round(140 * n / SR); for (let d = 0; d < nd; d++) { const s0 = Math.floor(r() * n), A = .35 + 2.4 * r() ** 5, tau = (.0008 + .003 * r()) * SR, len = Math.min(n - s0, Math.ceil(tau * 6)), ff = lp1(1500 + 5000 * r()); for (let j = 0; j < len; j++) bed[s0 + j] += A * ff(r() * 2 - 1) * Math.exp(-j / tau) * 3; }
      const nb = Math.round(7 * n / SR); for (let d = 0; d < nb; d++) { const s0 = Math.floor(r() * n), A = .25 + .5 * r(), f0 = 1400 + 2600 * r(), tau = (.004 + .006 * r()) * SR, len = Math.min(n - s0, Math.ceil(tau * 6)); let ph = 0; for (let j = 0; j < len; j++) { ph += 2 * Math.PI * f0 * (1 + .4 * j / len) / SR; bed[s0 + j] += A * Math.sin(ph) * Math.exp(-j / tau); } }
      const o = lp1(7000); for (let i = 0; i < n; i++) bed[i] = o(bed[i]); return bed; },
  };
  const SEED = { hvit: 11, rosa: 23, brun: 37, hjerte: 41, regn: 53 };
  const NIVA = { hvit: .104, rosa: .164, brun: .2, hjerte: .105, regn: .107 }, ferdig = {};
  function lokke(n) {
    if (ferdig[n]) return ferdig[n]; const x = GEN[n](rng(SEED[n]))(N + XF), y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = x[i];
    for (let i = 0; i < XF; i++) { const a = Math.PI / 2 * i / XF; y[i] = x[i] * Math.sin(a) + x[N + i] * Math.cos(a); }
    let s = 0; for (let i = 0; i < N; i++) s += y[i] * y[i]; const g = NIVA[n] / Math.sqrt(s / N || 1), K = .75, W = .22;
    for (let i = 0; i < N; i++) { let v = y[i] * g; const m = Math.abs(v); if (m > K) v = Math.sign(v) * (K + W * Math.tanh((m - K) / W)); y[i] = v; }
    return ferdig[n] = y;
  }
  function wav(f, gain = 1, fra = 0, len = f.length, ned = false) {
    const b = new ArrayBuffer(44 + len * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len * 2, true);
    for (let i = 0; i < len; i++) { const r = ned ? (1 - i / len) ** 2 : 1; v.setInt16(44 + i * 2, Math.round(klem(f[(fra + i) % f.length] * gain * r, -.99, .99) * 32767), true); }
    return new Blob([b], { type: 'audio/wav' });
  }
  let valgt = LS.les('lyd', 'rosa'), tid = +LS.les('lydtid', 30), vol = klem(Math.min(+LS.les('vol', 30) || 30, 30), 5, 100) / 100;
  if (!NAVN[valgt]) valgt = 'rosa'; if (![15, 30, 60].includes(tid)) tid = 30;
  let spiller = false, slutt = 0, iv = 0, info = '', bytter = false, hale = false, url = '', fast = false, gen = 0;
  const au = document.createElement('audio'); au.id = 'sv-au'; au.loop = true; au.preload = 'auto';
  try { au.volume = .5; fast = Math.abs(au.volume - .5) > .01; au.volume = 1; } catch { fast = true; }
  const igjen = () => Math.max(0, slutt - Date.now()), styrke = () => { const l = igjen(); return l < TON ? (l / TON) ** 2 : 1; };
  function kilde(blob, at = 0) { bytter = true; const u = URL.createObjectURL(blob); au.src = u; if (url) URL.revokeObjectURL(url); url = u; if (at) au.addEventListener('loadedmetadata', () => { try { au.currentTime = at; } catch {} }, { once: true }); }
  const ferdigByttet = () => { bytter = false; };
  function laas(on) {
    const m = navigator.mediaSession; if (!m) return; try { if (on && window.MediaMetadata) m.metadata = new MediaMetadata({ title: NAVN[valgt], artist: 'Babyloggen', album: 'Stopper kl. ' + hm(slutt) }); m.playbackState = on ? 'playing' : 'paused'; } catch {}
    for (const [a, f] of [['play', () => { if (!spiller) start(); }], ['pause', () => stopp()], ['stop', () => stopp()], ['seekbackward', null], ['seekforward', null], ['previoustrack', null], ['nexttrack', null]]) try { m.setActionHandler(a, f); } catch {}
  }
  function start(n) {
    if (n && NAVN[n]) { valgt = n; LS.sett('lyd', n); }
    try {
      if (!spiller) vol = Math.min(vol, .3);
      info = ''; hale = false; au.loop = true; kilde(wav(lokke(valgt), fast ? vol : 1)); slutt = Date.now() + tid * M; spiller = true; if (!fast) au.volume = vol * styrke();
      const g = ++gen, p = au.play(); clearInterval(iv); iv = setInterval(steg, 1000); laas(true); tegnLyd();
      return Promise.resolve(p).then(() => { if (g === gen) bytter = false; return true; }, e => {
        if (g !== gen) return spiller; bytter = false; if (!spiller) return false;
        if (e?.name === 'AbortError') { if (au.paused) stopp('selv'); return false; }
        spiller = false; clearInterval(iv); info = 'Fikk ikke startet lyden. Trykk en gang til.'; laas(false); tegnLyd(); return false;
      });
    } catch (e) { console.error(e); spiller = false; clearInterval(iv); info = 'Fikk ikke laget lyden på denne telefonen.'; tegnLyd(); return Promise.resolve(false); }
  }
  function stopp(hvorfor) {
    const var_ = spiller; spiller = false; hale = false; clearInterval(iv); try { au.pause(); } catch {} au.loop = true;
    if (hvorfor === 'timer') info = `Lyden stoppet etter ${tid === 60 ? '1 time' : tid + ' min'}.`; else if (hvorfor === 'selv') { if (var_) info = 'Lyden stoppet av seg selv, kanskje fordi skjermen ble låst. Trykk for å spille igjen.'; } else info = '';
    laas(false); tegnLyd();
  }
  function steg() {
    if (!spiller) return; const l = igjen(); if (l <= 0) return stopp('timer');
    if (l < TON) { if (!fast) au.volume = vol * styrke(); else if (!hale) { hale = true; const s = Math.ceil(l / 1000) * SR, pos = Math.floor((au.currentTime || 0) * SR) % N; au.loop = false; kilde(wav(lokke(valgt), vol * styrke(), pos, s, true)); au.play().then(ferdigByttet, ferdigByttet); } }
    tegnTid();
  }
  au.addEventListener('pause', () => { if (!bytter && spiller) stopp('selv'); });
  au.addEventListener('ended', () => { if (spiller) stopp(hale ? 'timer' : 'selv'); });
  au.addEventListener('playing', ferdigByttet);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && spiller) { if (igjen() <= 0) stopp('timer'); else if (au.paused && !bytter) stopp('selv'); } });
  const drope = (x, y, s) => `<img src="img/wet.webp" alt="" style="left:${x}%;top:${y}%;width:${s}px">`, sky = (n, x, y, w) => `<img src="img/${n}.webp" alt="" style="left:${x}%;top:${y}%;width:${w}%">`;
  const BILDE = { hvit: '<i class="sv-mane"></i>', rosa: '<i class="sv-mane"></i>', brun: '<i class="sv-mane"></i>', hjerte: sky('heart', 22, 14, 38) + sky('heart', 58, 44, 22), regn: drope(29, 58, 13) + drope(46, 68, 13) + drope(63, 58, 13) + sky('cloud_b_night', 19, -6, 62) };
  const kort = ([k, n]) => `<label class="sv-lydk" data-lyd="${k}"><input type="radio" name="sv-lyd" value="${k}"${k === valgt ? ' checked' : ''}><span class="sv-lydk-bilde" aria-hidden="true">${BILDE[k]}</span><b>${n}</b></label>`;
  const HTML = () => `<div class="sec" id="sv-lyd-h"><h2>Søvnlyder</h2></div><div class="sv-lyder" role="radiogroup" aria-label="Lyd">${LYDER.map(kort).join('')}</div>
    <section class="card sv-spiller" aria-label="Avspilling"><div class="sv-sp-topp"><button type="button" class="sv-spill" id="sv-spill"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38"/><circle class="sv-igjen" cx="40" cy="40" r="38" pathLength="100"/></svg><span></span></button><div><b id="sv-sp-navn"></b><p id="sv-sp-om"></p><p id="sv-sp-st" role="status"></p></div></div>
      <p class="navn" id="sv-tim-l">Stopper etter</p><div class="seg" id="sv-tim" role="radiogroup" aria-labelledby="sv-tim-l" style="--n:3">${[[15, '15 min'], [30, '30 min'], [60, '1 time']].map(([v, n]) => `<label><input type="radio" name="sv-tim" value="${v}"${v === tid ? ' checked' : ''}><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>
      <div class="sv-voltopp"><label class="navn" for="sv-vol">Volum</label><output id="sv-volt" for="sv-vol"></output></div><input type="range" class="sv-vol" id="sv-vol" min="5" max="100" step="5">
      <p class="sv-linje sv-lydtrygg">${ikon('warn')}<span>${T.lyd}</span></p>
      <p class="sv-linje sv-laas">${ikon('info')}<span>Lyden kan stoppe når skjermen låses, særlig på iPhone. Med nattskjermen åpen prøver siden å holde skjermen på, så lyden fortsetter.</span></p>
      <details class="sv-mer"><summary><span>Mer om lyden</span>${ikon('down')}</summary><p>Starter på 30 % eller lavere hver gang.${fast ? ' Her styres lyden også av volumknappene på telefonen. Endringen høres når du slipper.' : ''}</p><p>Lyden toner ut det siste minuttet. Lyden stopper alltid av seg selv. Det er et føre-var-valg.</p><p>${T.lyd2} Kilde: <a href="${T.lydKilde?.[1]}" target="_blank" rel="noopener">${T.lydKilde?.[0]}</a>.</p></details></section>`;
  const igjenTekst = () => igjen() < TON ? 'Toner ut nå' : `${Math.ceil(igjen() / M)} min igjen`;
  function koble() {
    $('v-sovn').append(au);
    document.querySelector('.sv-lyder').addEventListener('change', e => { const n = e.target.value; if (!NAVN[n]) return; if (spiller) { if (n !== valgt) start(n); } else { valgt = n; info = ''; LS.sett('lyd', n); tegnLyd(); } });
    $('sv-spill').addEventListener('click', () => { spiller ? stopp() : start(); });
    $('sv-tim').addEventListener('change', e => { tid = +e.target.value; LS.sett('lydtid', tid); if (spiller) { slutt = Date.now() + tid * M; if (hale) start(); else { if (!fast) au.volume = vol; laas(true); } } tegnLyd(); });
    const v = $('sv-vol');
    v.addEventListener('input', () => { let n = klem(+v.value, 5, 100); if (!spiller && n > 30) { n = 30; v.value = 30; info = 'Lyden starter på 30 % eller lavere. Skru opp mens den spiller.'; tegnLyd(); } vol = n / 100; LS.sett('vol', n); if (spiller && !fast) au.volume = vol * styrke(); tegnVol(); });
    v.addEventListener('change', () => { if (spiller && fast && !hale) { const at = au.currentTime || 0; kilde(wav(lokke(valgt), vol), at); au.play().then(ferdigByttet, ferdigByttet); } });
  }
  function tegnVol() { const v = $('sv-vol'); if (!v) return; const n = Math.round(vol * 100), t = n + NB + '%'; if (+v.value !== n) v.value = n; v.setAttribute('aria-valuetext', n + ' prosent'); v.style.setProperty('--p', (n - 5) / 95); $('sv-volt').textContent = t; }
  function tegnTid() {
    const del = spiller ? klem(igjen() / (tid * M), 0, 1) : 0; if ($('sv-sp-om')) { $('sv-sp-om').textContent = spiller ? igjen() < TON ? 'Toner ut nå.' : `Stopper ${hm(slutt)}, om ${BL.dur(igjen())}` : info ? '' : OM[valgt]; $('sv-spill').style.setProperty('--v', (del * 100).toFixed(2)); }
    if (mini) { mini.hidden = !spiller; tegn(mini.firstElementChild, spiller ? `<button type="button" class="sv-mini-go" data-sv="tillyd">${bilde('sound')}<span><b>${NAVN[valgt]}</b><span>${igjenTekst()}</span></span></button><button type="button" class="rbtn" data-sv="stopplyd" aria-label="Stopp lyden">${STOPP}</button>` : ''); mini.style.setProperty('--v', del); }
    nskLyd();
  }
  function tegnLyd() {
    document.documentElement.toggleAttribute('data-lyd', spiller); const st = $('sv-sp-st');
    if (st) {
      document.querySelectorAll('[name=sv-lyd]').forEach(r => { r.checked = r.value === valgt; r.parentNode.classList.toggle('is-spiller', spiller && r.checked); }); const t = $('sv-tim'); t.querySelectorAll('input').forEach((r, i) => { r.checked = +r.value === tid; if (r.checked) t.style.setProperty('--i', i); });
      $('sv-sp-navn').textContent = NAVN[valgt]; const b = $('sv-spill'); b.classList.toggle('is-on', spiller); b.setAttribute('aria-label', spiller ? 'Stopp lyden' : 'Spill ' + NAVN[valgt].toLowerCase()); tegn(b.lastElementChild, spiller ? STOPP : ikon('play')); if (st.textContent !== info) st.textContent = info; tegnVol();
    }
    tegnTid();
  }
  let mini = null;
  function lagMini() { mini = document.createElement('div'); mini.className = 'sv-mini'; mini.hidden = true; mini.setAttribute('role', 'region'); mini.setAttribute('aria-label', 'Søvnlyd'); mini.innerHTML = '<div class="sv-mini-in"></div>'; document.querySelector('.tabs').before(mini);
    mini.addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (!b) return; if (b.dataset.sv === 'stopplyd') stopp(); else tilLyd(); }); }
  return { HTML, koble, lagMini, tegnLyd, tegnTid, start, stopp: () => stopp(), spiller: () => spiller, naa: () => ({ navn: NAVN[valgt], slutt, tid, toner: igjen() < TON, vol }) };
})();
function tilLyd() { if (UI.fane !== 'sovn') UI.tab('sovn'); requestAnimationFrame(() => $('sv-lyd-h')?.scrollIntoView({ block: 'start', behavior: UI.rolig() ? 'auto' : 'smooth' })); }
TOPP.tillyd = tilLyd;
BL.lyd = { spiller: LYD.spiller, start: n => LYD.start(n), stopp: LYD.stopp };
const DEMP = [['auto', 'Auto 21–07'], ['pa', 'På'], ['av', 'Av']];
let demp = LS.les('natt', 'av'); if (!DEMP.some(x => x[0] === demp)) demp = 'av';
const dempetNaa = () => demp === 'pa' || demp === 'auto' && (h => h >= 21 || h < 7)(new Date().getHours());
let lag = null;
function dempe(loft) {
  const paa = dempetNaa(), ark = [...document.querySelectorAll('dialog[open]')].pop(), vis = paa && (ark ? ark.dataset.id !== 'ring' : !nskApen), pop = !!lag?.showPopover;
  if (lag) {
    if (pop) { const oppe = lag.matches(':popover-open'); if (oppe && (!vis || loft)) lag.hidePopover(); if (vis && (!oppe || loft)) lag.showPopover(); }
    else { lag.hidden = !vis; const hjem = ark || document.body; if (lag.parentNode !== hjem) hjem.append(lag); }
  }
  document.documentElement.toggleAttribute('data-dempet', paa);
  const t = $('sv-demp'); if (t) { t.querySelectorAll('input').forEach((r, i) => { r.checked = r.value === demp; if (r.checked) t.style.setProperty('--i', i); }); $('sv-dempt').textContent = `Varmere og mørkere farger. Nå ${paa ? 'på' : 'av'}. Valget gjelder bare denne telefonen.`; }
}
const NATT = () => `<div class="sec"><h2>Natt</h2></div><section class="card sv-natt" aria-label="Natt"><p class="sv-natt-t"><b id="sv-dempl">Dempet skjerm</b><span id="sv-dempt"></span></p>
  <div class="seg" id="sv-demp" role="radiogroup" aria-labelledby="sv-dempl" style="--n:3">${DEMP.map(([v, n]) => `<label><input type="radio" name="sv-demp" value="${v}"><span>${n}</span></label>`).join('')}<i class="seg-thumb"></i></div>
  <button type="button" class="sv-nskrad" data-sv="natt">${bilde('moon')}<span><b>Nattskjerm</b><span>Neste mat i stort, knapper som lagrer med ett trykk, og de siste tre timene.</span></span>${ikon('next')}</button></section>`;
function kobleDemp() {
  lag = document.createElement('div'); lag.className = 'sv-demp'; lag.setAttribute('aria-hidden', 'true'); if (lag.showPopover) lag.popover = 'manual'; document.body.append(lag);
  const o = new MutationObserver(() => dempe(true)); document.querySelectorAll('dialog').forEach(d => o.observe(d, { attributes: true, attributeFilter: ['open', 'data-id'], childList: !lag.showPopover }));
  $('sv-demp').addEventListener('change', e => { demp = e.target.value; LS.sett('natt', demp); dempe(); });
}
let nsk = null, nskApen = false, aapner = null, stille = [], vaken = null, vakenTekst = '', nskT = 0; const nskTrykk = {};
const INN = { mm: 'morsmelk', mme: 'erstatning', mix: 'blanding' };
const sisteMat = () => BL.L.find(e => e.k === 'mat' && BL.ms(e.t) <= Date.now() + M);
const nesteMat = () => { const l = sisteMat(); if (!l) return null; if (l.mate === 'bryst') return { k: 'mat', mate: 'bryst' };
  const f = BL.matForslag(), inn = f.mm >= f.ml ? 'mm' : f.mm > 0 ? 'mix' : 'mme'; return { k: 'mat', mate: f.mate, ml: f.ml, inn, ...(inn === 'mix' ? { mm: f.mm } : {}) }; };
const likSist = o => { const s = BL.maltider(1)[0]; return o.mate === 'bryst' || !!s && s.ml === o.ml && s.mm === BL.mmAv(o); };
let nskMat = null;
const somSist = l => l.mate === 'bryst' ? 'Bryst' : l.ml ? `${BL.n1(l.ml)} ml${l.inn === 'mix' ? `, ${BL.pct(l)} % morsmelk` : INN[l.inn] ? ' ' + INN[l.inn] : ''}` : '';
function lagNsk() {
  nsk = document.createElement('div'); nsk.className = 'sv-nsk'; nsk.hidden = true; nsk.setAttribute('role', 'dialog'); nsk.setAttribute('aria-modal', 'true'); nsk.setAttribute('aria-labelledby', 'sv-nsk-h');
  nsk.innerHTML = `<div class="sv-nsk-in"><header><h2 id="sv-nsk-h" tabindex="-1">Nattskjerm</h2><time id="sv-nsk-kl"></time><button type="button" class="rbtn" data-ns="lukk" aria-label="Lukk nattskjermen">${ikon('close')}</button></header>
    <div class="sv-nsk-neste" id="sv-nsk-neste"></div><div class="sv-nsk-kn" id="sv-nsk-kn"></div><div class="sv-nsk-siste" id="sv-nsk-siste"></div><div class="sv-nsk-lyd" id="sv-nsk-lyd"></div>
    <p class="sv-nsk-fot">På ryggen, i egen seng. Kjenn i nakken om babyen er passe varm.</p><button type="button" class="sv-nsk-ring" data-ring>Når dere skal ringe</button><p class="sv-nsk-fot" id="sv-nsk-wl"></p></div>`;
  $('status').before(nsk);
  nsk.addEventListener('click', e => { const b = e.target.closest('[data-ns]'); if (b && !b.disabled) nskGjor(b.dataset.ns, b); });
  document.addEventListener('keydown', e => { if (nskApen && e.key === 'Escape' && !document.querySelector('dialog[open]')) { e.preventDefault(); nskLukk(); } });
}
function nskAapne(b) {
  if (!nsk || nskApen) return; nskApen = true; aapner = b || document.activeElement; nsk.hidden = false; nsk.scrollTop = 0; document.documentElement.classList.add('sv-nsk-apen');
  stille = [...document.body.children].filter(e => e !== nsk && !e.inert && !/^(SCRIPT|STYLE|DIALOG|svg)$/i.test(e.tagName) && !['toast', 'status'].includes(e.id)); stille.forEach(e => { e.inert = true; });
  nskTegn(); $('sv-nsk-h').focus(); dempe(); holdVaken(); nskMinutt();
}
function nskLukk() {
  if (!nskApen) return; nskApen = false; nsk.hidden = true; document.documentElement.classList.remove('sv-nsk-apen'); stille.forEach(e => { e.inert = false; }); stille = []; clearTimeout(nskT);
  try { vaken?.release(); } catch {} vaken = null; dempe(); topp(); if (aapner?.isConnected) aapner.focus({ preventScroll: true });
}
function nskMinutt() { clearTimeout(nskT); if (nskApen) nskT = setTimeout(() => { nskTegn(); nskMinutt(); }, M - Date.now() % M + 40); }
async function holdVaken() {
  if (!nskApen) return;
  try { if (!navigator.wakeLock) throw 0; if (!vaken) { vaken = await navigator.wakeLock.request('screen'); vaken.addEventListener('release', () => { vaken = null; }); } if (!nskApen) { vaken?.release(); vaken = null; return; } vakenTekst = 'Skjermen holdes på mens nattskjermen er åpen.'; }
  catch { vaken = null; vakenTekst = 'Skjermen kan slukke av seg selv her. Da kan også lyden stoppe.'; }
  $('sv-nsk-wl').textContent = vakenTekst;
}
/* linjen nederst finnes ikke her, så barnet velges øverst, og navnet står på knappene */
function nskHvem() {
  let d = $('sv-nsk-hvem'); if (!d) { d = document.createElement('div'); d.id = d.className = 'sv-nsk-hvem'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Hvilket barn knappene gjelder'); $('sv-nsk-neste').before(d); }
  d.hidden = !BL.tvil; if (BL.tvil) tegn(d, BL.barna().map(b => `<button type="button" data-barn="${b.n}" aria-pressed="${b.n === BL.barn}"><b>${esc(b.navn)}</b><span>${BL.som(b.n, () => BL.tv.matOrd(Date.now())[0])}</span></button>`).join(''));
}
function nskTegn() {
  if (!nskApen) return; const now = Date.now(), x = tilstand(now), { a, n } = x, l = sisteMat(), glemt = x.s === 'glemt', som = (nskMat = nesteMat()) && somSist(nskMat),
    gap = n.late && !!n.lt && Math.floor((now - n.t) / M) * M > 2 * BL.step(), sover = a && !glemt;
  $('sv-nsk-kl').textContent = hm(now); if (BL.tvil || $('sv-nsk-hvem')) nskHvem();
  const andel = klem((now - n.fra) / (n.t - n.fra || 1), 0, 1);
  tegn($('sv-nsk-neste'), n.late
    ? `<p class="sv-nsk-ord" role="status">Mat nå</p>${sover || a && !gap ? '<p class="sv-nsk-om"></p>' : ''}${gap ? `${sover ? '' : '<p class="sv-nsk-om">Når spiste babyen sist?</p>'}<p class="sv-nsk-sist">Sist ført ${esc(UI.kortTid(n.lt))}.</p>` : `<p class="sv-nsk-sist">Planlagt kl. ${hm(n.t)}, ikke ført ennå.</p><p class="sv-nsk-sist">${l ? `Sist kl. ${hm(BL.ms(l.t))}, for ${BL.dur(gatt(BL.ms(l.t), now))} siden` : ''}</p>`}<p class="sv-nsk-trott">${T.trott}</p>`
    : `<p class="sv-nsk-lab">Neste mat</p><p class="sv-nsk-tid num">${BL.live || l ? hm(n.t).replace(':', '<i>:</i>') : VENT}</p><p class="sv-nsk-om">${BL.live || l ? 'om ' + BL.dur(n.t - Math.floor(now / M) * M) : henter() ? 'Henter loggen' : 'Loggen er ikke hentet'}</p><div class="sv-nsk-vei" aria-hidden="true"><i style="width:${(andel * 100).toFixed(1)}%"></i></div><p class="sv-nsk-sist">${l ? `Sist ${hm(BL.ms(l.t))}, for ${BL.dur(gatt(BL.ms(l.t), now))} siden` : BL.live ? 'Ingen måltider er ført ennå.' : VENT}</p>`);
  const hvis = t => BL.tvil ? esc(BL.barnNavn(BL.barn)) + (t ? ', ' + t : '') : t;
  const f = a && !glemt && matUnderSovn(a, now), kn = (k, t, u = '', c = '') => `<button type="button" class="${c}" data-k="${k}" data-ns="${k}"><b>${t}</b>${u ? `<span>${u}</span>` : ''}</button>`;
  tegn($('sv-nsk-kn'), (som && !(gap && !sover) ? kn('mat', likSist(nskMat) ? 'Mat som sist' : 'Før mat', hvis(esc(som)), 'sv-nsk-mat') : kn('skjema', 'Før mat i skjemaet', gap ? 'velg når babyen spiste' : '', 'sv-nsk-mat')) + kn('v', 'Våt') + kn('a', 'Bæsj') + kn('va', BL.tvil ? 'Våt og bæsj' : 'Begge') +
    (glemt ? kn('rett', 'Glemte dere å trykke «Våknet»?', hvis('over 12 timer'), 'sv-nsk-hel') : a ? kn('sovn', 'Våknet', hvis('sover siden ' + hm(a.s)), f && now - f > 5 * M ? 'sv-nsk-halv' : 'sv-nsk-hel') + (f && now - f > 5 * M ? kn('da', 'Våknet ' + hm(f), 'da babyen fikk mat', 'sv-nsk-halv') : '') : kn('sovn', 'Sovnet', hvis(x.le != null && now - x.le < S.MAX ? 'våken i ' + BL.dur(gatt(x.le, now)) : ''), 'sv-nsk-hel')));
  const r = BL.L.filter(e => { const t = BL.ms(e.t); return t > now - 3 * H && t <= now + M; }).slice(0, 15);
  tegn($('sv-nsk-siste'), `<h3>Siste 3 timer</h3>${r.length ? `<ul>${r.map(e => `<li data-k="${esc(e.id)}"><time>${esc(String(e.t).slice(11, 16))}</time><span>${esc(BL.line(e))}</span></li>`).join('')}</ul>` : BL.live ? '<p>Ingenting er ført de siste tre timene.</p>' : `<p>${VENT}</p>`}`);
  nskLyd();
}
function nskLyd() { if (!nskApen) return; const x = LYD.naa(), on = LYD.spiller(); tegn($('sv-nsk-lyd'), `<button type="button" data-ns="lyd"><b>${on ? 'Stopp lyden' : 'Spill ' + x.navn.toLowerCase()}</b><span>${on ? x.navn + ', ' + (x.toner ? 'toner ut' : 'stopper ' + hm(x.slutt)) : x.tid === 60 ? '1 time' : x.tid + ' min'}</span></button><p class="sv-nsk-fot">${T.lyd}</p>`); }
async function nskGjor(k, b) {
  if (k === 'lukk') return nskLukk(); if (k === 'skjema') return UI.logg('mat'); if (k === 'rett') return TOPP.rett(); if (k === 'lyd') { LYD.spiller() ? LYD.stopp() : LYD.start(); return; }
  if (!BL.klar()) return; const now = Date.now(), n = BL.barn; if (now - (nskTrykk[n + k] || 0) < 1500) return; nskTrykk[n + k] = now;
  b.disabled = true;
  try {
    if (k === 'sovn' || k === 'da') { if (now - (trykk[n] || 0) < 1500) return; trykk[n] = now; if (S.aktiv()) await vakne(k === 'da' ? matUnderSovn(S.aktiv(), now) : undefined); else if (await S.start()) vaknet = null; return; }
    const o = { t: BL.loc(now) };
    if (k === 'mat') {
      const f = BL.nettopp('mat'), m = nskMat; if (!m) return;
      if (f && !await UI.ask('Mat er alt ført', `${BL.line(f)}, kl. ${hm(BL.ms(f.t))}${f.av ? ', av ' + f.av : ''}. Vil dere føre et måltid til?`, 'Før likevel')) return;
      Object.assign(o, m);
    } else Object.assign(o, { k: 'bleie', v: k.includes('v'), a: k.includes('a') });
    await BL.som(n, () => BL.add(o));
  } catch (e) { console.error(e); BL.say('Ikke lagret. Prøv igjen.'); } finally { b.disabled = false; nskTegn(); }
}
TOPP.natt = b => nskAapne(b);
const kilde = k => k ? `<p class="sv-kilde">Kilde: <a href="${k[1]}" target="_blank" rel="noopener">${k[0]}</a></p>` : '';
const rader = (tittel, art, l, k) => l ? `<section class="card sv-raad"><header>${bilde(art)}<h2>${tittel}</h2></header><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>${kilde(k)}</section>` : '';
function side() {
  $('v-sovn').innerHTML = `<div class="sv-topp" id="sv-topp">${SCENE}<header class="view-top"><h1>Søvn</h1><button type="button" class="rbtn" data-sv="tillyd" aria-label="Søvnlyder">${ikon('vol')}</button><button type="button" class="rbtn" data-sv="natt" aria-label="Nattskjerm">${ikon('moon')}</button></header><div class="sv-tekst" id="sv-tekst"></div></div>
    <div class="pad sv-gjor" id="sv-gjor"></div><div class="pad sv-varsler" id="sv-varsel"></div>
    <div class="sec sk-hode"><h2>Søvnkalender</h2><button type="button" class="chip" data-sv="ny" aria-label="Før inn søvn"><span>${ikon('plus')}Før inn<i> søvn</i></span></button></div><section class="card sk" aria-label="Søvnkalender"><div id="sv-kal"></div><div class="sv-dogn" id="sv-dogn"></div></section><p class="pad sv-under">${T.maltid} Tallene gjelder bare søvn dere har ført.</p>
    <ol class="log" id="sv-liste"></ol><div class="pad sv-to" id="sv-listeknapper"></div>
    ${LYD.HTML()}${NATT()}
    <div class="sv-raader">${rader('Trygg søvn', 'crib', T.sovn, T.sovnKilde)}${rader('Dag og natt', 'sun', T.dogn, T.dognKilde)}</div>`;
}
const tegnAlt = () => { if (UI.fane !== 'sovn') return; trygt('topp', topp); trygt('kalender', kalender); trygt('døgn', dogn); trygt('liste', liste); };
trygt('siden', side);
trygt('lyd', () => { LYD.lagMini(); LYD.koble(); LYD.tegnLyd(); });
trygt('nattskjerm', lagNsk);
trygt('dempet skjerm', () => { kobleDemp(); dempe(); });
$('v-sovn').addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (b && !b.disabled) TOPP[b.dataset.sv]?.(b); });
BL.on('render', () => { tegnAlt(); nskTegn(); });
BL.on('tick', () => { tegnAlt(); dempe(); nskTegn(); LYD.tegnTid(); });
BL.on('tab', n => { if (n === 'sovn') { frisk(); tegnAlt(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { frisk(); tegnAlt(); dempe(); holdVaken(); nskMinutt(); } });
BL.hot('sovn', () => ({ vaknet, alle, dag, vist, mnd, rort }), d => { vaknet = d?.vaknet || null; alle = !!d?.alle; dag = +d?.dag || 0; vist = +d?.vist || 0; mnd = !!d?.mnd; rort = +d?.rort || 0; });
tegnAlt();
})();
