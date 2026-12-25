(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { H, M, DAY, esc, no } = BL, NB = '\u00a0';
const rot = document.getElementById('v-utvikling');
const UKE = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
const stor = s => s.charAt(0).toUpperCase() + s.slice(1);
const nb = s => String(s).replace(/ /g, NB);
const fl = (n, en, fler) => no(n) + NB + (n === 1 ? en : fler);
const f2 = v => Math.round(v * 100) / 100;
const dm = t => nb(BL.dato(t, { day: 'numeric', month: 'short' }).replace(/\.$/, ''));
const diff = (n, d = 0) => (n > 0 ? '+' : n < 0 ? '−' : '') + no(Math.abs(n), d);
const tid = ms => nb(BL.dur(ms));
const time = (t, d) => t <= d.a ? 0 : t >= d.b ? 24 : (x => x.getHours() + x.getMinutes() / 60)(new Date(t));
const sett = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
const plass = el => { const W = Math.floor(el.clientWidth); return W < 100 ? 0 : W; };
const lerret = document.createElement('canvas').getContext('2d');
const bredde = (t, vekt = 500) => { lerret.font = `${vekt} 13px GSF, system-ui`; return lerret.measureText(t).width; };
const draape = (x, y, w, h) => { const r = w / 2, t = y - h / 2, b = y + h / 2; return `<path class="uv-vaat" d="M${f2(x)} ${f2(t)}C${f2(x + r * .35)} ${f2(t + h * .22)} ${f2(x + r)} ${f2(b - r * 1.75)} ${f2(x + r)} ${f2(b - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x - r)} ${f2(b - r)}C${f2(x - r)} ${f2(b - r * 1.75)} ${f2(x - r * .35)} ${f2(t + h * .22)} ${f2(x)} ${f2(t)}z"/>`; };
const merke = k => `<i class="uv-m uv-m--${k}"></i>`;
const S = { n: 7, valg: null, pkt: { vekt: null, temp: null }, D: [], uke: [], L: null };
try { const n = +localStorage.getItem('bl-uv-dager'); if ([7, 14, 30].includes(n)) S.n = n; } catch {}
const minne = new Map();
const fodt = () => { const d = BL.I.fodt ? +BL.D(BL.I.fodt) : NaN; return isFinite(d) && d <= Date.now() ? d : null; };
function forste() {
  const l = BL.L, f = fodt(); let e = 1 / 0;
  for (let i = l.length - 1; i >= 0 && !isFinite(e); i--) e = BL.ms(l[i].t) || 1 / 0;
  return BL.sod(Math.min(e, f ?? Date.now(), Date.now()));
}
function dager(n) {
  if (BL.L !== S.L) { S.L = BL.L; minne.clear(); }
  const naa = Date.now(), i0 = BL.dag0(), f = fodt(), a0 = Math.max(BL.dag0(1 - n), forste()), ut = [];
  for (let i = 0; i < n; i++) {
    const a = BL.dag0(i, a0), b = BL.dag0(i + 1, a0), d = { i, a, b, k: BL.loc(a).slice(0, 10), idag: a === i0, frem: a > i0 };
    if (!d.frem) {
      let m = d.idag ? null : minne.get(a);
      if (!m) { m = { r: BL.sum(a - 1, Math.min(b - 1, naa + M)), s: BL.sovn.total(a, Math.min(b, naa)) }; if (!d.idag) minne.set(a, m); }
      Object.assign(d, m); const r = d.r; d.tom = !(r.m || r.v || r.a || r.p || d.s);
      if (f != null) {
        const fd = BL.sod(f); d.for = b <= fd; d.fodsel = a === fd; d.alder = (a + DAY / 2 - f) / DAY;
        d.hel = !d.idag && !d.for && !d.fodsel;
        d.want = d.hel && !d.tom ? BL.want(d.alder) : null; d.stor = d.alder >= 7;
      } else d.hel = !d.idag;
    }
    ut.push(d);
  }
  return ut;
}
const iDag = () => S.D.find(d => d.idag);
const valgt = () => S.D.find(d => d.k === S.valg) || iDag();
const dagsnavn = d => d.idag ? 'I dag så langt' : d.a === BL.dag0(-1) ? 'I går' : stor(BL.dato(d.a, { weekday: 'long', day: 'numeric', month: 'long' }));
const avtalt = () => { const m = BL.I.mlm; return m > 0 ? Math.round(m * BL.perDogn()) : 0; };
const DELER = [['vekt', 'Vekt', 'scale', 'health'], ['temp', 'Temperatur', 'thermo', 'health'], ['melk', 'Melk per døgn', 'bottle', 'milk'], ['pump', 'Pumping', 'pump', 'pump'], ['bleie', 'Bleier', 'diaper', 'diaper'], ['sovn', 'Søvn', 'sleep', 'sleep'], ['rytme', 'Døgnrytme', 'clock', 'sleep'], ['hs', 'Til helsestasjonen', 'stetho', 'health']];
const VANLIG = DELER.map(d => d[0]), DAGLIG = ['melk', 'pump', 'bleie', 'sovn', 'rytme'];
const bit = (k, html) => `<div class="uv-bit" data-bit="${k}">${html}</div>`;
function ordne() {
  const forst = S.rekke.find(k => DAGLIG.includes(k)); let etter = q('.uv-periode');
  for (const e of S.rekke.flatMap(k => [k === forst && q('.uv-tom'), q(`[data-bit=${k}]`)])) if (e) { if (etter.nextElementSibling !== e) etter.after(e); etter = e; }
}
const kort = (k, tittel) => bit(k, `<div class="sec"><h2 id="uv-h-${k}">${tittel}</h2></div>
  <section class="card uv-kort" data-g="${k}" aria-labelledby="uv-h-${k}"><div class="uv-hode"></div>
  <div class="uv-plott" role="slider" tabindex="0" aria-label="${tittel}, velg dag"></div><p class="vh uv-alt"></p><p class="uv-fot"></p></section>`);
const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${[['mm', '#fff4e0', 'var(--milk)', '#f0d2ab'], ['er', '#ffb494', 'var(--formula)', '#f28a66'], ['sl', '#d2c9ff', 'var(--sleep)', '#9d8ff2']].map(([k, a, b, c]) => `<linearGradient id="uv-${k}"><stop stop-color="${a}"/><stop offset=".45" style="stop-color:${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}
  <linearGradient id="uv-ligg" x2="0" y2="1"><stop stop-color="#d6ceff"/><stop offset=".5" style="stop-color:var(--sleep)"/><stop offset="1" stop-color="#9789ee"/></linearGradient>
  <linearGradient id="uv-flate" x2="0" y2="1">${[[0, .4], [.45, .24], [.78, .1], [1, 0]].map(([a, b]) => `<stop offset="${a}" style="stop-color:var(--health)" stop-opacity="${b}"/>`).join('')}</linearGradient>
  <radialGradient id="uv-glo"><stop stop-color="#9df0d8" stop-opacity=".55"/><stop offset=".22" stop-color="#7fe0c3" stop-opacity=".3"/><stop offset=".46" stop-color="#7fe0c3" stop-opacity=".11"/><stop offset=".72" stop-color="#7fe0c3" stop-opacity=".03"/><stop offset="1" stop-color="#7fe0c3" stop-opacity="0"/></radialGradient>
  <radialGradient id="uv-mat" cx=".36" cy=".3" r=".8"><stop stop-color="#ffd9c4"/><stop offset=".55" style="stop-color:var(--feed)"/><stop offset="1" stop-color="#f58e66"/></radialGradient>
</defs></svg>`;
function bygg() {
  document.body.insertAdjacentHTML('beforeend', defs);
  rot.innerHTML = `<header class="view-top"><h1>Rapport</h1><button type="button" class="chip kal-ny uv-flytt" data-uv="rekke" aria-label="Endre rekkefølgen på kurvene"><span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 19V5M4.500 8.500 8 5l3.500 3.500M16 5v14M12.500 15.500 16 19l3.500-3.500"/></svg>Rekkefølge</span></button></header><div class="pad rp-velger"></div>
  <p class="pad soft uv-uten">Loggen er ikke hentet. Kurvene vises her når den er på plass.</p>
  <div class="pad uv-periode"><div class="seg" role="radiogroup" aria-label="Periode" style="--n:3">${[7, 14, 30].map(n => `<label><input type="radio" name="uv-n" value="${n}"><span>${n} dager</span></label>`).join('')}<i class="seg-thumb"></i></div></div>
  ${bit('vekt', `<div class="sec uv-sec"><h2 id="uv-h-vekt">Vekt</h2><button type="button" class="uv-ny" data-logg="vekt">${ui.ikon('plus')}Ny vekt</button></div>
  <section class="uv-vekt" aria-labelledby="uv-h-vekt"><div class="pad uv-vhode"></div><div class="pad uv-vraad"></div><div class="uv-vplott" role="slider" tabindex="0" aria-label="Vekt, velg veiing"></div><p class="vh uv-valt"></p><p class="pad uv-fot uv-vfot"></p></section>`)}
  ${bit('temp', `<div class="sec uv-sec"><h2 id="uv-h-temp">Temperatur</h2><button type="button" class="uv-ny" data-logg="temp" aria-label="Ny måling av temperatur">${ui.ikon('plus')}Ny måling</button></div>
  <section class="uv-temp" aria-labelledby="uv-h-temp"><div class="pad uv-vhode"></div><div class="pad uv-vraad"></div><div class="uv-vplott" role="slider" tabindex="0" aria-label="Temperatur, velg måling"></div><p class="vh uv-valt"></p><p class="pad uv-fot uv-vfot"></p></section>`)}
  <div class="uv-tom" hidden></div>
  ${kort('melk', 'Melk per døgn')}${kort('pump', 'Pumping')}${kort('bleie', 'Bleier')}${kort('sovn', 'Søvn')}
  ${bit('rytme', `<div class="sec"><h2 id="uv-h-rytme">Døgnrytme</h2><p class="soft uv-rnavn">siste 7 dager</p></div>
  <section class="card uv-rytme" aria-labelledby="uv-h-rytme"><div class="uv-himmel"></div><div class="uv-lys">${ui.bilde('moon', 'uv-maane')}${ui.bilde('sun', 'uv-sol')}</div><svg class="uv-timer" height="24" aria-hidden="true"></svg><ol class="uv-rader"></ol>
    <p class="uv-nokkel"><span>${merke('sovn')}søvn</span><span>${merke('mat')}mat</span><span><svg width="9" height="12" viewBox="0 0 9 12" aria-hidden="true">${draape(4.5, 6, 7.4, 10)}</svg>våt</span><span>${merke('baesj')}bæsj</span></p></section>`)}
  ${bit('hs', `<div class="sec"><h2 id="uv-h-hs">Til helsestasjonen</h2></div>
  <section class="card uv-hs" aria-labelledby="uv-h-hs"><div class="uv-hs-t" style="--hue:var(--health)"><span class="ring">${ui.bilde('stetho')}</span><p>De siste sju dagene, vektene og spørsmålene deres, samlet i én tekst.</p></div>
  <button type="button" class="btn btn--line" data-uv="kopier">${ui.ikon('copy')}<span>Kopier oppsummering</span></button></section>`)}`;
  S.rekke = ui.lestRekke('bl-uv-rekke', VANLIG); ordne(); periode();
}
const q = s => rot.querySelector(s);
function periode() { const i = [7, 14, 30].indexOf(S.n); q('.uv-periode .seg').style.setProperty('--i', i); q(`[name=uv-n][value="${S.n}"]`).checked = true; }
function rute(W, n) {
  const marg = W < 280 ? 48 : 52;
  const px = window.devicePixelRatio || 1, ned = v => Math.floor(v * px) / px, P = W - marg;
  const b = n > 14 ? ned(P * .023) : n > 7 ? ned(P * .05) : ned(Math.min(28, P * .1)), s = ned((P - b) / (n - 1));
  return { W, n, b, s, x: i => i * s, m: i => i * s + b / 2, x1: (n - 1) * s + b };
}
function form(x, y, w, h, o, u = o) {
  if (!(h > .2)) return ''; const k = Math.min(1, h / (o + u || 1)); o = Math.min(o, w / 2) * k; u = Math.min(u, w / 2) * k;
  return `M${f2(x)} ${f2(y + o)}a${f2(o)} ${f2(o)} 0 0 1 ${f2(o)} ${f2(-o)}h${f2(w - 2 * o)}a${f2(o)} ${f2(o)} 0 0 1 ${f2(o)} ${f2(o)}v${f2(h - o - u)}a${f2(u)} ${f2(u)} 0 0 1 ${f2(-u)} ${f2(u)}h${f2(2 * u - w)}a${f2(u)} ${f2(u)} 0 0 1 ${f2(-u)} ${f2(-u)}z`;
}
const tekst = (x, y, t, k = '', a = 'middle') => `<text class="uv-t ${k}" x="${f2(x)}" y="${f2(y)}" text-anchor="${a}">${esc(t)}</text>`;
function glass(d, g, y, h, hue) {
  const x = g.x(d.i), r = g.b / 2; if (d.for && d.tom) return '';
  const kant = d.idag && g.b > 9 ? `<rect class="uv-kant" x="${f2(x + .75)}" y="${f2(y + .75)}" width="${f2(g.b - 1.5)}" height="${f2(h - 1.5)}" rx="${f2(r - .75)}" style="stroke:${hue}"/>` : '';
  return `<rect class="uv-glass${d.frem ? ' er-frem' : ''}" x="${f2(x)}" y="${f2(y)}" width="${f2(g.b)}" height="${f2(h)}" rx="${f2(r)}"/>` + kant;
}
function akse(g, y) {
  const v = S.valg && valgt(), n = g.n, ut = [], tatt = [];
  const sett = (d, t, k, p = 0) => { const w = bredde(t, k ? 600 : 500) + p * 2, x = Math.max(w / 2 - (p ? 6 : 0), Math.min(g.W - w / 2 + (p ? 6 : 0), g.m(d.i))); if (tatt.some(q => Math.abs(q[0] - x) < (q[1] + w) / 2 + (n === 7 ? 3 : 7))) return; tatt.push([x, w]);
    ut.push((p ? `<rect class="uv-lapp" x="${f2(x - w / 2)}" y="${y - 17.5}" width="${f2(w)}" height="25" rx="12.5"/>` : '') + tekst(x, y, t, k)); };
  const navn = d => d.idag ? 'i dag' : n === 7 ? UKE[new Date(d.a).getDay()] : dm(d.a);
  if (v) sett(v, navn(v), 'er-paa', 10);
  const td = iDag(); if (!S.valg) sett(td, 'i dag', 'er-idag'); else if (v !== td) sett(td, 'i dag', '');
  if (n === 7) S.D.forEach(d => { if (!d.frem && !(d.for && d.tom) && d !== v && !d.idag) sett(d, navn(d), ''); });
  else { for (let i = td.i - 7; i >= 0; i -= 7) sett(S.D[i], navn(S.D[i]), ''); if (!(S.D[0].for && S.D[0].tom)) sett(S.D[0], navn(S.D[0]), ''); }
  return ut.join('');
}
function linjer(g, y, maks, enhet, tatt = []) {
  const st = [10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => Math.floor(maks * .98 / s) <= 3) || 2000; let o = '';
  for (let v = st; v <= maks * .98; v += st) { const Y = Math.round(y(v)) + .5; if (tatt.some(t => Math.abs(t - Y) < 17)) continue; o += `<path class="uv-linje" d="M0 ${Y}H${f2(g.x1)}"/>` + tekst(g.W, Y + 4.5, no(v) + enhet, '', 'end'); }
  return o;
}
const svg = (W, h, inni) => `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true">${inni}</svg>`;
const topp = (d, side, tall, del) => `<p class="uv-dag${S.valg ? ' er-valgt' : ''}">${esc(dagsnavn(d))}</p><p class="uv-side">${side || ''}</p><p class="uv-tall">${tall}</p>${del == null ? '' : `<p class="uv-del">${del || NB}</p>`}`;
const intet = d => `<span class="uv-intet">${d.idag ? 'Ingenting ennå' : 'Ingenting ført'}</span>`;
const stort = (n, u) => `<b class="num">${n}</b>${NB}${u}`;
const G = {
  melk: {
    hode(d) {
      const r = d.r, p = BL.pct(r), br = r.br ? ` <span class="uv-pluss">+ ${r.br} ammet</span>` : '';
      if (!r.m) return topp(d, '', intet(d), '');
      return topp(d, fl(r.m, 'måltid', 'måltider'), r.ml ? stort(no(r.ml), 'ml') + br : `<span class="uv-intet">Ammet ${fl(r.br, 'gang', 'ganger')}</span>`,
        r.ml ? (r.mm ? `<span>${merke('mm')}${p}${NB}% morsmelk</span>` : '') + (r.me ? `<span>${merke('er')}${100 - p}${NB}% erstatning</span>` : '') : '');
    },
    tale(d) { const r = d.r; return r.m ? [r.ml ? `${no(r.ml)} ml, ${BL.pct(r)} % morsmelk` : '', fl(r.m, 'måltid', 'måltider'), r.br ? `${r.br} ammet` : ''].filter(Boolean).join(', ') : 'ingen mat ført'; },
    tegn(W) {
      const D = S.D, av = avtalt(), nd = BL.need(), band = nd && D.some(d => d.stor && !d.frem), am = D.some(d => d.r && d.r.br);
      const g = rute(W, D.length), t = band ? 26 : 4, h = 152, b = t + h, p = g.b > 18 ? 3 : g.b > 9 ? 2 : 0;
      const maks = Math.max(60, av * 1.04, band ? nd.b * 1.1 : 0, Math.max(...D.map(d => d.r ? d.r.ml : 0)) * 1.04), y = v => b - p - v / maks * (h - 2 * p), Y = av ? Math.round(y(av)) + .5 : 0;
      let u = av ? '' : linjer(g, y, maks, ''), o = '', gl = '', sone = '';
      if (band) { const l = '120–150 ml per kilo', a = D.find(d => d.stor), i = iDag().i, k = Math.min(5, (g.s - g.b) / 2), xa = g.x(a.i) - (a.i ? k : 0), xb = g.x(i) + g.b + (i === D.length - 1 ? 0 : k), ya = Math.round(y(nd.b)) + .5, yb = Math.round(y(nd.a)) + .5;
        sone = `<rect class="uv-sone" x="${f2(xa)}" y="${ya}" width="${f2(xb - xa)}" height="${yb - ya}"/><path class="uv-sonekant" d="M${f2(xa)} ${ya}H${f2(xb)}M${f2(xa)} ${yb}H${f2(xb)}"/>`; u += `<rect class="uv-sone er-prove" x="${f2(xb - bredde(l) - 19)}" y="2.5" width="12" height="12" rx="4"/>` + tekst(xb, 13, l, '', 'end'); }
      if (av) u += `<path class="uv-avtalt" d="M0 ${Y}H${f2(g.x1 + 6)}"/>` + tekst(W, Y - 3, 'avtalt', 'er-navn', 'end') + tekst(W, Y + 12, no(av) + NB + 'ml', '', 'end');
      for (const d of D) {
        const r = d.r, x = g.x(d.i) + p, w = g.b - 2 * p; let s = ''; gl += glass(d, g, t, h, 'var(--feed)');
        if (r && r.ml) {
          const top = y(r.ml), skille = y(r.mm), begge = r.mm && r.me, mel = begge ? Math.min(1, (skille - top) / 3) : 0;
          if (r.me) s += `<path fill="url(#uv-er)" d="${form(x, top, w, skille - mel - top, w / 2, r.mm ? 1.5 : w / 2)}"/>`;
          if (r.mm) s += `<path fill="url(#uv-mm)" d="${form(x, skille + mel, w, b - p - skille - mel, r.me ? 1.5 : w / 2, w / 2)}"/>`;
          if (av && top < Y - 2) s += `<path class="uv-risp" d="M${f2(x)} ${Y}h${f2(w)}"/>`;
        }
        if (r && r.br) s += `<circle class="uv-ammet" cx="${f2(g.m(d.i))}" cy="${b + 10}" r="${g.b > 9 ? 3 : 2.2}"/>`;
        o += `<g class="uv-d" data-i="${d.i}">${s}</g>`;
      }
      const ned = am ? 14 : 0; if (am) u += tekst(W, b + 14.5, 'ammet', '', 'end');
      return { g, h: b + ned + 34, y: b + ned + 24, inni: gl + sone + u + o };
    },
    fot() { const nd = BL.need(); return nd && S.D.some(d => d.stor && !d.frem) ? `120–150 ml per kilo er ${no(nd.a)}–${no(nd.b)} ml i døgnet nå. Helsestasjonens tall gjelder.` : ''; },
  },
  pump: {
    hode(d) { const r = d.r; return topp(d, '', r.p ? stort(no(r.p), 'ml pumpet') : intet(d), r.p || r.mm ? `<span>${merke('pumpet')}pumpet</span><span>${merke('mm')}${no(r.mm)}${NB}ml brukt</span>` : ''); },
    tale(d) { const r = d.r; return r.p || r.mm ? `pumpet ${no(r.p)} ml, brukt ${no(r.mm)} ml` : 'ingen pumping ført'; },
    tegn(W) {
      const D = S.D, g = rute(W, D.length), t = 4, h = 124, b = t + h, luft = g.b > 12 ? 2 : 1, sb = (g.b - luft) / 2;
      const maks = Math.max(60, ...D.map(d => d.r ? Math.max(d.r.p, d.r.mm) : 0)) * 1.04, y = v => b - v / maks * h; let u = linjer(g, y, maks, ''), o = '';
      for (const d of D) {
        const r = d.r, x = g.x(d.i); let s = d.frem || (d.for && d.tom) ? '' : `<rect class="uv-fot0" x="${f2(x)}" y="${b - 3}" width="${f2(g.b)}" height="3" rx="1.5"/>`;
        if (r && (r.p || r.mm)) {
          const yp = y(r.p), ym = y(r.mm); s = '';
          if (r.p) s += `<path class="uv-pumpet" d="${form(x, yp, sb, b - yp, sb / 2)}"/>`;
          if (r.mm) s += `<path class="uv-brukt" d="${form(x + sb + luft, ym, sb, b - ym, sb / 2)}"/>`;
        }
        o += `<g class="uv-d" data-i="${d.i}">${s}</g>`;
      }
      return { g, h: b + 34, y: b + 24, inni: u + o };
    },
    fot(d) { const r = d.r; if (!r.p || !r.ml) return ''; const p = Math.round(r.p / r.ml * 100); return p >= 100 ? (d.idag ? 'Pumpingen dekker all melken babyen har fått i dag.' : 'Pumpingen dekket all melken babyen fikk.') : d.idag ? `Pumpingen dekker ${p} % av melken babyen har fått i dag.` : `Pumpingen dekket ${p} % av melken babyen fikk.`; },
  },
  bleie: {
    hode(d) { const r = d.r; return topp(d, d.want ? `ventet minst ${d.want} våte` : '', r.v + r.a ? `${stort(r.v, r.v === 1 ? 'våt' : 'våte')}<span class="uv-luft"></span> ${stort(r.a, 'bæsj')}` : intet(d)); },
    tale(d) { const r = d.r; return (r.v + r.a ? `${fl(r.v, 'våt', 'våte')}, ${r.a} med bæsj` : 'ingen bleier ført') + (d.want ? `, ventet minst ${d.want} våte` : ''); },
    tegn(W) {
      const D = S.D, g = rute(W, D.length), mv = Math.max(4, ...D.map(d => d.r ? Math.max(d.r.v, d.want || 0) : 0)), ma = Math.max(2, ...D.map(d => d.r ? d.r.a : 0));
      const st = Math.max(8, Math.min(15, 186 / (mv + ma))), hh = st - 2.5, n30 = g.b < 8, w = Math.min(g.b, hh * .78), t = 6, y0 = t + mv * st + 5, h = y0 + 5 + ma * st;
      let o = `<path class="uv-linje" d="M0 ${f2(y0)}H${f2(g.x1)}"/>`, siste = null;
      for (const d of D) {
        const r = d.r, m = g.m(d.i); let s = '';
        if (r) { for (let j = 0; j < r.v; j++) s += draape(m, y0 - 5 - (j + .5) * st + 1, w, hh); for (let j = 0; j < r.a; j++) s += `<rect class="uv-baesj" x="${f2(m - w / 2)}" y="${f2(y0 + 5 + j * st + 1)}" width="${f2(w)}" height="${f2(Math.max(w, n30 ? hh : 0))}" rx="${f2(w / 2)}"/>`;
          if (d.want) { const Y = f2(y0 - 5 - d.want * st + 1), l = Math.min(g.s - 2, w + 12) / 2; s += `<path class="uv-ventet" d="M${f2(m - l)} ${Y}h${f2(2 * l)}"/>`; siste = d; } }
        o += `<g class="uv-d" data-i="${d.i}">${s}</g>`;
      }
      o += tekst(W, y0 - 9, 'våte', '', 'end') + tekst(W, y0 + 19, 'bæsj', '', 'end');
      if (siste && siste.want > 2) o += tekst(W, y0 - 5 - siste.want * st + 1, 'ventet', '', 'end') + tekst(W, y0 - 5 - siste.want * st + 16, 'minst', '', 'end');
      return { g, h: h + 32, y: h + 22, inni: o };
    },
    fot() {
      const J = S.D.filter(d => d.want), l = J.at(-1); if (!l) return '';
      return l.r.v < l.want ? `${stor(l.a === BL.dag0(-1) ? 'i går' : BL.dato(l.a, { weekday: 'long' }))}: ${fl(l.r.v, 'våt', 'våte')}, ventet minst ${l.want}. Er alle skift ført? <button type="button" class="uv-lenke" data-ring>Når dere skal ringe</button>` : 'Streken viser det minste antallet våte bleier som er ventet i babyens alder.';
    },
  },
  sovn: {
    hode(d) { const m = Math.round(d.s / M), t = Math.floor(m / 60); return topp(d, d.idag && BL.sovn.aktiv() ? `${merke('sl')}sover nå` : '', d.s ? (t ? stort(t, 't') + (m % 60 ? ' ' + stort(m % 60, 'min') : '') : stort(m, 'min')) : intet(d)); },
    tale: d => d.s ? BL.dur(d.s) : 'ingen søvn ført',
    tegn(W) {
      const D = S.D, g = rute(W, D.length), t = 4, h = 124, b = t + h, p = g.b > 18 ? 3 : g.b > 9 ? 2 : 0, y = v => b - p - v / 24 * (h - 2 * p); let o = '';
      const Y = Math.round(y(12)) + .5; o += `<path class="uv-linje" d="M0 ${Y}H${f2(g.x1 + 6)}"/>` + tekst(W, Y + 4.5, '12' + NB + 't', '', 'end') + tekst(W, t + 12, '24' + NB + 't', '', 'end');
      for (const d of D) { const w = g.b - 2 * p, v = (d.s || 0) / H; o += `<g class="uv-d" data-i="${d.i}">${glass(d, g, t, h, 'var(--sleep)')}${v ? `<path fill="url(#uv-sl)" d="${form(g.x(d.i) + p, y(v), w, b - p - y(v), w / 2)}"/>` : ''}</g>`; }
      return { g, h: b + 34, y: b + 24, inni: o };
    },
    fot: () => 'Tallene gjelder bare søvn dere har ført.',
  },
};
const boks = k => q(`[data-g="${k}"]`);
function vis(k) {
  const el = boks(k), p = el.querySelector('.uv-plott'), d = valgt(), G0 = G[k]; if (!el._g) return;
  sett(el.querySelector('.uv-hode'), G0.hode(d)); const f = el.querySelector('.uv-fot'), ft = G0.fot(d); sett(f, ft || NB); f.hidden = !ft && k !== 'pump';
  p.classList.toggle('har-valg', !!S.valg); p.querySelectorAll('.uv-d').forEach(e => e.classList.toggle('er-paa', +e.dataset.i === d.i));
  const a = p.querySelector('.uv-akse'); if (a) a.innerHTML = akse(el._g.g, el._g.y);
  const siste = iDag().i, f0 = S.D.findIndex(x => !(x.for && x.tom)); p.setAttribute('aria-valuemin', f0 + 1); p.setAttribute('aria-valuemax', siste + 1); p.setAttribute('aria-valuenow', d.i + 1); p.setAttribute('aria-valuetext', `${dagsnavn(d)}: ${G0.tale(d)}`);
}
function tegn(k) {
  const el = boks(k), p = el.querySelector('.uv-plott'), W = plass(p); if (!W) return;
  const x = el._g = G[k].tegn(W); p.innerHTML = svg(W, x.h, x.inni + '<g class="uv-akse"></g>');
  sett(el.querySelector('.uv-alt'), S.D.filter(d => !d.frem && !d.tom).map(d => esc(`${dagsnavn(d)}: ${G[k].tale(d)}.`)).join(' '));
  vis(k);
}
function kurve(p) {
  const n = p.length, h = [], s = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = p[i + 1][0] - p[i][0]; s[i] = (p[i + 1][1] - p[i][1]) / h[i]; }
  for (let i = 0; i < n; i++) m[i] = !i ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / s[i - 1] + (h[i] + 2 * h[i - 1]) / s[i]);
  let d = `M${f2(p[0][0])} ${f2(p[0][1])}`; for (let i = 0; i < n - 1; i++) d += `C${f2(p[i][0] + h[i] / 3)} ${f2(p[i][1] + m[i] * h[i] / 3)} ${f2(p[i + 1][0] - h[i] / 3)} ${f2(p[i + 1][1] - m[i + 1] * h[i] / 3)} ${f2(p[i + 1][0])} ${f2(p[i + 1][1])}`;
  const ved = x => { let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++; const t = Math.max(0, Math.min(1, (x - p[i][0]) / h[i])), u = t * t, v = u * t; return (2 * v - 3 * u + 1) * p[i][1] + (v - 2 * u + t) * h[i] * m[i] + (3 * u - 2 * v) * p[i + 1][1] + (v - u) * h[i] * m[i + 1]; };
  return { d, ved };
}
const V = {}, delen = k => q('.uv-' + k), slag = p => p.closest('.uv-temp') ? 'temp' : 'vekt', nk = e => e.id || e.d;
const temper = () => { const n = Date.now() + M, l = []; for (const e of BL.L) { const d = BL.ms(e.t); if (e.k === 'temp' && e.c != null && e.c !== '' && isFinite(+e.c) && d <= n && l.at(-1)?.d !== d) l.push({ ...e, d }); } return l.reverse(); };
const TG = { kald: 36, lav: 36.5, hoy: 37.5, feber: 38 };
const MK = { vekt: { liste: () => BL.wts(), vis: vekt }, temp: { liste: temper, vis: temp } };
const naarOrd = (d, kl) => BL.sod(d) === BL.dag0() ? 'i dag kl. ' + BL.hm(d) : BL.sod(d) === BL.dag0(-1) ? 'i går kl. ' + BL.hm(d) : kl ? BL.dato(d, { weekday: 'short', day: 'numeric', month: 'short' }) + ' kl. ' + BL.hm(d) : BL.dato(d, { weekday: 'long', day: 'numeric', month: 'long' });
const valgtI = (k, w) => (S.pkt[k] != null && w.find(e => nk(e) === S.pkt[k])) || w.at(-1);
const raadHTML = (t, over = '', klasse = '', rolle = 'alert') => `<div class="raad${klasse}" role="${rolle}">${ui.ikon('warn')}<div>${over}<p>${esc(t)}</p><button type="button" class="btn btn--line" data-ring>${ui.ikon('phone')}<span>Når dere skal ringe</span></button></div></div>`;
function vekt() {
  const w = BL.wts(), veid = w.filter(x => !x.birth), f = BL.I.fvekt || 0, siste = w.at(-1), x = valgtI('vekt', w), el = delen('vekt'), del = s => el.querySelector(s);
  let h = '';
  if (x) {
    h = `<p class="uv-dag${x !== siste ? ' er-valgt' : ''}">${x.birth ? `Fødselsvekt, ${BL.dato(x.d)}` : stor('veid ' + naarOrd(x.d))}</p><p class="uv-gram"><b class="num">${no(x.g)}</b>${NB}g</p>`;
    const dl = [];
    if (f && !x.birth) dl.push(`<p><b class="num">${diff(x.g - f)}${NB}g</b>siden fødsel, ${diff((x.g - f) / f * 100, 1)}${NB}%</p>`);
    const e = !x.birth && w.filter(y => x.d - y.d >= 3 * DAY).at(-1); if (e && !(e.birth && x.g < e.g)) dl.push(`<p><b class="num">${diff(Math.round((x.g - e.g) / ((x.d - e.d) / DAY) * 7))}${NB}g</b>per uke siden ${dm(e.d)}</p>`);
    if (dl.length) h += `<div class="uv-vdiff">${dl.join('')}</div>`;
  } else h = `<p class="uv-dag">Ingen vekt ennå</p>`;
  sett(del('.uv-vhode'), h);
  const rd = siste && !siste.birth ? BL.vektRad(siste.g) : ''; sett(del('.uv-vraad'), rd ? raadHTML(rd) : '');
  sett(del('.uv-vfot'), 'Litt nedgang de første dagene er vanlig. Etter hjemkomst er 100–200 g i uken typisk, og retningen over tid betyr mer enn én enkelt veiing.');
  sett(del('.uv-valt'), w.map(e => `${BL.dato(e.d)}: ${no(e.g)} gram${e.birth ? ', fødselsvekt' : ''}.`).join(' '));
  const start = Math.min(S.D[0].a, w.length > 1 ? BL.sod(w.at(-2).d) : 1 / 0), inne = w.filter(e => e.d >= start), naer = f && inne.some(e => e.g < f * .95);
  tegnKurve('vekt', w, x, {
    start, v: e => e.g, tall: v => no(v), med: [...(f ? [f] : []), ...(naer ? [f * .9] : [])], luft: 30, steg: s => [50, 100, 200, 250, 500, 1000, 2000].find(n => s / n <= 3.6) || 5000,
    streker: [...(f ? [{ v: f, klasse: 'uv-fvekt', navn: `fødselsvekt ${no(f)}${NB}g` }] : []), ...(naer ? [{ v: f * .9, klasse: 'uv-grense', navn: '10 % under fødselsvekten' }] : [])],
    navn: 'Vekt, velg veiing', si: x && `${no(x.g)} gram, ${x.birth ? 'fødselsvekt' : BL.dato(x.d, { weekday: 'long', day: 'numeric', month: 'long' })}`,
    tom: !veid.length && ['Ingen veiing er ført ennå', (W, gap) => tomKurve(W, gap, f, 'scale', 'Kurven starter ved første veiing', 'Vei babyen naken, på samme vekt og til omtrent samme tid.')]
  });
}
function temp() {
  const w = temper(), siste = w.at(-1), x = valgtI('temp', w), i = w.indexOf(x), foer = w[i - 1], el = delen('temp'), del = s => el.querySelector(s), gr = c => no(+c, 1) + NB + '°C';
  const mer = BL.fraDag > (fodt() ?? BL.fraDag); let h = `<p class="uv-dag">Ingen temperatur ${mer ? 'siste 30 dager' : 'ennå'}</p>`;
  if (x) {
    const e = foer ? (Math.round(x.c * 10) - Math.round(foer.c * 10)) / 10 : 0, dogn = w.filter(y => y.d > Date.now() - DAY).map(y => +y.c), lo = Math.min(...dogn), hi = Math.max(...dogn);
    const dl = [foer ? `<p><b class="num">${e ? diff(e, 1) + NB + '°C' : 'Uendret'}</b>siden ${nb(BL.nar(foer.d))}</p>` : `<p><b>Første</b>måling ${mer ? 'siste 30 dager' : 'i loggen'}</p>`];
    if (x === siste && dogn.length > 1) dl.push(`<p><b class="num">${lo === hi ? gr(lo) : no(lo, 1) + '–' + gr(hi)}</b>målt siste 24 timer</p>`);
    h = `<p class="uv-dag${x !== siste ? ' er-valgt' : ''}">${stor('målt ' + naarOrd(x.d, true))}</p><p class="uv-gram"><b class="num">${no(+x.c, 1)}</b>${NB}°C</p><div class="uv-vdiff">${dl.join('')}</div>`;
  }
  sett(del('.uv-vhode'), h);
  const o = BL.live ? BL.tempOppf() : null, rd = o && (o.alvor || !o.gammel); sett(del('.uv-vraad'), rd ? raadHTML(o.raad, o.fortsatt && !o.alvor ? `<p><b>Fortsatt under ${gr(TG.lav)}</b></p>` : '', o.alvor || o.fortsatt ? '' : ' raad--mild', 'note') : '');
  const T = k => BLI.TIPS.find(t => t[0] === k) || [], fot = [T('varme')[4]?.find(t => t.startsWith('Under 36,5')), T('helse')[2] && `${T('helse')[2]} ${T('helse')[3]}.`].filter(Boolean).join(' '); sett(del('.uv-vfot'), rd ? '' : esc(fot)); del('.uv-vfot').hidden = rd || !x;
  const i0 = w.findIndex(e => e.d >= S.D[0].a), fra = w[i0 < 0 ? w.length - 2 : Math.min(i0, w.length - 2)] || siste, start = Math.min(BL.dag0(-1), fra ? BL.sod(fra.d) : 1 / 0), inne = w.filter(e => e.d >= start), kald = inne.some(e => +e.c < TG.kald), feber = inne.some(e => +e.c >= 37.95);
  sett(del('.uv-valt'), inne.slice(-60).map(e => `${stor(naarOrd(e.d, true))}: ${gr(e.c)}.`).join(' '));
  tegnKurve('temp', w, x, {
    start, v: e => +e.c, tall: v => no(v, 1), med: [kald ? TG.kald : TG.lav, feber ? TG.feber : TG.hoy], luft: .15, steg: s => s <= 2.25 ? .5 : s <= 4.5 ? 1 : 2, ofte: true,
    streker: [{ v: TG.lav, navn: 'litt lavt', side: 0 }, { v: TG.hoy, navn: 'litt høyt', side: 1 }, kald && { v: TG.kald, navn: 'for kaldt', side: 0, alvor: true }, feber && { v: TG.feber, navn: 'feber', side: 1, alvor: true }].filter(Boolean).map(l => ({ ...l, klasse: 'uv-grense' + (l.alvor ? ' er-alvor' : ''), tall: true })),
    navn: 'Temperatur, velg måling', si: x && `${gr(x.c)}, ${naarOrd(x.d, true)}`,
    tom: !w.length && ['Ingen temperatur er ført ennå', (W, gap) => tomKurve(W, gap, 0, 'thermo', mer ? 'Kurven starter ved neste måling' : 'Kurven starter ved første måling', 'Mål i rumpa.')]
  });
}
function tegnKurve(slags, w, x, o) {
  const p = delen(slags).querySelector('.uv-vplott'), W = plass(p), gap = parseFloat(getComputedStyle(rot).getPropertyValue('--gap')) || 20; if (!W) return; const P = V[slags] = [], id = slags === 'vekt' ? '' : '-' + slags;
  if (o.tom) { p.setAttribute('role', 'img'); p.removeAttribute('tabindex'); p.setAttribute('aria-label', o.tom[0]); p.innerHTML = o.tom[1](W, gap); return; }
  p.setAttribute('role', 'slider'); p.tabIndex = 0; p.setAttribute('aria-label', o.navn);
  const start = o.start, slutt = BL.dag0(1), nd = Math.round((slutt - start) / DAY);
  const hoy = 42, x0 = gap, x1 = W - gap - hoy, t = 26, h = 168, b = t + h, X = d => x0 + (d - start) / (slutt - start) * (x1 - x0);
  const inne = w.filter(e => e.d >= start), i0 = w.indexOf(inne[0]), linje = w.slice(Math.max(0, i0 - 1)).filter((e, i, l) => !i || e.d > l[i - 1].d);
  const alle = inne.map(o.v).concat(o.med); let lo = Math.min(...alle), hi = Math.max(...alle); const luft = Math.max(o.luft, (hi - lo) * .14); lo -= luft; hi += luft;
  const Y = g => b - (g - lo) / (hi - lo) * h, pk = linje.map(e => [X(e.d), Y(o.v(e)), e]);
  let s = '';
  const st = o.steg(hi - lo), str = o.streker.map(l => ({ ...l, y: Math.round(Y(l.v)) + .5 }));
  if (o.ofte && nd <= 8) for (let i = 0; BL.dag0(i) > start; i--) { const m = Math.round(X(BL.dag0(i))) + .5; s += `<path class="uv-linje" d="M${m} ${t}V${b + 14}"/>`; }
  for (let v = Math.ceil(lo / st) * st; v < hi; v += st) { const y = Math.round(Y(v)) + .5; if (str.some(l => Math.abs(y - l.y) < 18)) continue; s += `<path class="uv-linje" d="M${x0} ${y}H${x1}"/>` + tekst(W - gap, y + 4.5, o.tall(v), '', 'end'); }
  const av = pk.slice(1).map((q, i) => q[0] - pk[i][0]).sort((a, b) => a - b), tett = o.ofte && av.length > 5 ? av[av.length >> 1] : 99, r = tett < 5 ? 0 : tett < 10 ? 3 : 4.5;
  const k = pk.length > 1 ? kurve(pk) : null;
  if (k) { const a = pk[0][0], e = pk.at(-1)[0], inn = o.ofte && a > x0 + 2, d = e - a;
    s += `<defs><linearGradient id="uv-ton${id}" gradientUnits="userSpaceOnUse" x1="${f2(inn ? a : Math.max(a, e - 64))}" x2="${f2(e)}">${inn ? `<stop stop-color="#fff" stop-opacity="0"/><stop offset="${f2(Math.min(.3, 26 / d))}" stop-color="#fff"/><stop offset="${f2(Math.max(.4, 1 - 64 / d))}" stop-color="#fff"/>` : '<stop stop-color="#fff"/>'}<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="uv-tonm${id}" maskUnits="userSpaceOnUse" x="${f2(Math.min(0, a))}" y="0" width="${f2(e - Math.min(0, a))}" height="${b + 20}"><rect x="${f2(Math.min(0, a))}" width="${f2(e - Math.min(0, a))}" height="${b + 20}" fill="url(#uv-ton${id})"/></mask></defs><path mask="url(#uv-tonm${id})" fill="url(#uv-flate)" d="${k.d}L${f2(e)} ${b + 14}L${f2(a)} ${b + 14}z"/>`; }
  const navn = (y, t, tatt = []) => { const l = bredde(t) + 4; let best = null; for (const hogre of [1, 0]) for (const over of [1, 0]) { const a = hogre ? x1 - l : x0, m = over ? y - 9 : y + 11; let fri = 60; if (k) for (let s = a - 6; s <= a + l + 6; s += 4) if (s >= pk[0][0] && s <= pk.at(-1)[0] + 8) fri = Math.min(fri, Math.abs(k.ved(s) - m)); for (const q of tatt) fri = Math.min(fri, Math.abs(q - m)); if (!best || fri > best.fri + 6) best = { fri, a: hogre ? x1 : x0, m, e: hogre ? 'end' : 'start' }; } return tekst(best.a, best.m + 4.5, t, '', best.e); };
  const sone = (y, t, side) => { const l = bredde(t), m = side ? y - 9 : y + 11, fri = a => { if (pk.some(([px, py]) => px > a - 14 && px < a + l + 14 && Math.abs(py - m) < 16)) return false; for (let s = a - 8; k && s <= a + l + 8; s += 3) if (s >= pk[0][0] - 8 && s <= pk.at(-1)[0] + 8 && Math.abs(k.ved(s) - m) < 13) return false; return true; }; const a = [x1 - l, x0, ...Array.from({ length: Math.floor((x1 - x0 - l) / 12) }, (_, i) => x1 - l - 12 * (i + 1))].find(fri); return a == null ? '' : tekst(a, m + 4.5, t, '', 'start'); };
  str.forEach((l, i) => { s += `<path class="${l.klasse}" d="M${x0} ${l.y}H${x1}"/>`; if (l.tall && str.some((m, j) => j > i && Math.abs(m.y - l.y) < 16)) return; s += (l.tall ? tekst(W - gap, l.y + 4.5, o.tall(l.v), '', 'end') : '') + (l.side == null ? navn(l.y, l.navn, str.slice(0, i).map(m => m.y)) : sone(l.y, l.navn, l.side)); });
  if (k) s += `<path class="uv-kurve${tett < 5 ? ' er-tett' : ''}" d="${k.d}"/>`;
  const sp = pk.at(-1); s += `<circle cx="${f2(sp[0])}" cy="${f2(sp[1])}" r="46" fill="url(#uv-glo)"/>`;
  for (const [cx, cy, e] of pk) { if (cx < x0 - 1) continue; P.push([cx, cy, e]); const sist = e === sp[2]; if (sist || r) s += `<circle class="uv-pkt${sist ? ' er-sist' : ''}${e.birth ? ' er-fodt' : ''}" cx="${f2(cx)}" cy="${f2(cy)}" r="${sist ? 7 : r}"/>`; if (e === x && !sist) s += `<circle class="uv-ringpaa" cx="${f2(cx)}" cy="${f2(cy)}" r="10"/>`; }
  const tatt = [], ax = (d, t, kl) => { const l = bredde(t, kl ? 600 : 500), xx = Math.max(x0 + l / 2, Math.min(x1 + 20 - l / 2, d)); if (tatt.some(q => Math.abs(q[0] - xx) < (q[1] + l) / 2 + 9)) return; tatt.push([xx, l]); s += tekst(xx, b + 32, t, kl); };
  const steg = nd <= 8 ? 1 : nd <= 16 ? 7 : 7; ax(X(BL.dag0() + DAY / 2), 'i dag', 'er-idag'); for (let i = -steg; BL.dag0(i) >= start; i -= steg) { const a = BL.dag0(i); ax(X(a + DAY / 2), nd <= 8 ? UKE[new Date(a).getDay()] : dm(a), ''); } ax(X(start + DAY / 2), dm(start), '');
  p.innerHTML = svg(W, b + 40, s);
  p.setAttribute('aria-valuemin', 1); p.setAttribute('aria-valuemax', w.length); p.setAttribute('aria-valuenow', w.indexOf(x) + 1); p.setAttribute('aria-valuetext', o.si);
}
function tomKurve(W, gap, f, bilde, tittel, t) {
  const y = 34.5; return (f || bilde === 'scale' ? svg(W, 60, f ? `<path class="uv-fvekt" d="M${gap + 8} ${y}H${W - gap}"/><circle cx="${gap + 8}" cy="${y}" r="34" fill="url(#uv-glo)"/><circle class="uv-pkt er-sist" cx="${gap + 8}" cy="${y}" r="7"/>` + tekst(W - gap, y - 10, 'fødselsvekt', '', 'end') : '') : '') +
    `<div class="pad uv-vtom" style="--hue:var(--health)"><span class="ring">${ui.bilde(bilde)}</span><p><b>${tittel}</b>${t}</p></div>`;
}
const R = { venstre: 64, hoyre: 18, rad: 48 };
const timeX = (W, h) => R.venstre + h / 24 * (W - R.venstre - R.hoyre);
const STJ = [[1.2, 16, 1], [2.6, 34, .6], [4.2, 12, .7], [5.3, 30, .5], [21.6, 14, .8], [22.5, 32, .55], [23.4, 11, 1], [3.4, 46, .5], [23, 44, .5]];
const SKY = [[0, '#131037'], [4.5, '#15123c'], [6.6, '#211d55'], [8.6, '#2d2c6c'], [13, '#313a7d'], [17, '#2f3171'], [19.4, '#2a2460'], [21.4, '#1a1546'], [24, '#131037']];
const himmel = (W, hh, x, n) => `<svg width="${W}" height="${hh}" viewBox="0 0 ${W} ${hh}" aria-hidden="true"><defs><linearGradient id="${n}-sky" gradientUnits="userSpaceOnUse" x1="${x(0)}" x2="${x(24)}">${SKY.map(([h, c]) => `<stop offset="${f2(h / 24)}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="${n}-ned" x2="0" y2="1"><stop offset=".55" stop-color="#1d1945" stop-opacity="0"/><stop offset="1" stop-color="#1d1945"/></linearGradient></defs><rect width="${W}" height="${hh}" fill="url(#${n}-sky)"/><rect width="${W}" height="${hh}" fill="url(#${n}-ned)"/>
    <g fill="#fff">${STJ.map(([h, y, s]) => `<circle cx="${x(h)}" cy="${y}" r="${s}" opacity="${.35 + s * .4}"/>`).join('')}</g>
    ${[6, 12, 18].map(h => `<path class="uv-linje" d="M${x(h)} 74V${hh - 8}"/>`).join('')}</svg>`;
function rytme() {
  const el = q('.uv-rytme'), W = plass(el); if (!W) return; R.W = W;
  const D = S.uke, hx = h => f2(timeX(W, h)), hh = 74 + D.length * R.rad;
  sett(el.querySelector('.uv-himmel'), himmel(W, hh, hx, 'uv'));
  const t = el.querySelector('.uv-timer'); t.setAttribute('width', W); t.setAttribute('viewBox', `0 0 ${W} 24`); q('.uv-rnavn').textContent = D.length < 7 ? 'fra fødselen' : 'siste 7 dager';
  sett(el.querySelector('.uv-rader'), D.map(d => `<li><button type="button" class="uv-rad" data-uv="dag" data-dag="${d.k}"><span class="uv-rnavn1${d.idag ? ' er-idag' : ''}">${d.idag ? 'i dag' : UKE[new Date(d.a).getDay()]}</span><svg width="${W}" height="${R.rad}" viewBox="0 0 ${W} ${R.rad}" aria-hidden="true"></svg></button></li>`).join(''));
  el.querySelector('.uv-maane').style.left = hx(2.6) + 'px'; el.querySelector('.uv-sol').style.left = hx(13) + 'px';
  D.forEach(rad); naa();
}
function stripe(d, W, hx, n, uten) {
  const t0 = Date.now(), y = 10, h = 18, fra = d.fodsel ? time(fodt(), d) : 0, til = d.idag ? time(t0, d) : 24;
  let o = `<path class="uv-ligger" d="${form2(hx(fra), y, hx(til) - hx(fra), h, 9, d.idag ? 2 : 9)}"/>`;
  for (const z of BL.sovn.biter(d.a, Math.min(d.b, t0))) { if (uten?.has(z.id)) continue; const a = time(z.a, d), e = time(z.b, d), x = hx(a), w = Math.max(3, hx(e) - x); o += `<path fill="url(#uv-ligg)" data-id="${esc(z.id)}" d="${form2(x, y, w, h, z.a <= d.a ? 2 : 7, z.b >= d.b || (z.on && d.idag) ? 2 : 7)}"/>`; }
  const mat = [], bl = [];
  for (const e of BL.L) { if (e.k !== 'mat' && e.k !== 'bleie') continue; const t = BL.ms(e.t); if (!(t >= d.a && t < d.b && t <= t0 + M)) continue; const x = hx(time(t, d)); if (e.k === 'mat') mat.push(x); else if (e.v || e.a) bl.push([x, e.v, e.a, BL.antall(e)]); }
  o = `<mask id="${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${R.rad}"><rect width="${W}" height="${R.rad}" fill="#fff"/>${mat.map(x => `<circle cx="${f2(x)}" cy="${y + h / 2}" r="8"/>`).join('')}</mask><g mask="url(#${n})">${o}</g>`;
  for (const x of mat) o += `<circle class="uv-perle" cx="${f2(x)}" cy="${y + h / 2}" r="5.5"/>`;
  for (const [x, v, a, ant] of bl) { const tegn = Array(ant).fill([v && 'v', a && 'a']).flat().filter(Boolean), m = (tegn.length - 1) / 2, s = Math.min(7.2, 14 / (m || 1)); tegn.forEach((t, i) => { const cx = x + (i - m) * s; o += t === 'v' ? draape(cx, y + h + 9.5, 6.4, 8.4) : `<circle class="uv-baesj" cx="${f2(cx)}" cy="${y + h + 10.5}" r="3"/>`; }); }
  if (d.idag) o += `<path class="uv-naa" d="M${f2(hx(til))} 0V${y + h + 16}"/>`;
  return o;
}
function rad(d, i) {
  const b = q('.uv-rytme').querySelectorAll('.uv-rad')[i]; b.querySelector('svg').innerHTML = stripe(d, R.W, t => timeX(R.W, t), 'uv-m' + i);
  const r = d.r; b.setAttribute('aria-label', `${dagsnavn(d)}: ${d.tom ? 'ingenting ført' : [G.melk.tale(d), G.bleie.tale(d), d.s ? 'søvn ' + BL.dur(d.s) : '', r.p ? `pumpet ${no(r.p)} ml` : ''].filter(Boolean).join(', ')}. Vis dagen`);
}
function form2(x, y, w, h, v, u) { const k = Math.min(1, w / (v + u)); v *= k; u *= k; return `M${f2(x + v)} ${y}h${f2(w - v - u)}a${f2(u)} ${f2(u)} 0 0 1 ${f2(u)} ${f2(u)}v${f2(h - 2 * u)}a${f2(u)} ${f2(u)} 0 0 1 ${f2(-u)} ${f2(u)}h${f2(v + u - w)}a${f2(v)} ${f2(v)} 0 0 1 ${f2(-v)} ${f2(-v)}v${f2(2 * v - h)}a${f2(v)} ${f2(v)} 0 0 1 ${f2(v)} ${f2(-v)}z`; }
function naa() {
  const W = R.W, d = S.uke.find(e => e.idag), n = time(Date.now(), d), xn = Math.max(timeX(W, 0) + 6, Math.min(timeX(W, 24) - 4, timeX(W, n)));
  q('.uv-timer').innerHTML = [0, 6, 12, 18, 24].map(h => { const x = timeX(W, h); return Math.abs(x - xn) < 24 ? '' : tekst(x, 17, String(h).padStart(2, '0')); }).join('') + tekst(xn, 17, 'nå', 'er-idag');
}
function loggrad(e, d) {
  const k = BL.kort(e), [type, ...rest] = k.u.split(' · '), mm = BL.mmAv(e), me = (e.ml || 0) - mm; let navn = type, verdi = k.b, u = rest.map(esc);
  if (e.k === 'mat' && e.mate !== 'bryst') u = [(mm ? `<i class="mm"></i>${BL.n1(mm)}<span class="vh"> ml morsmelk</span>` : '') + (me ? `<i class="er"></i>${BL.n1(me)}<span class="vh"> ml erstatning</span>` : ''), esc(e.txt || '')];
  else if (e.k === 'mat') { navn = 'Bryst'; u = [e.mv ? `venstre ${BL.n1(e.mv)}` : '', e.mh ? `høyre ${BL.n1(e.mh)}` : '', esc(e.txt || '')]; if (!e.min) verdi = ''; }
  else if (e.k === 'bleie') { navn = BL.bleieNavn(e); verdi = ''; }
  else if (e.k === 'dr' || e.k === 'notat') { navn = k.b; verdi = ''; }
  if (BL.ms(e.t) < d.a) u.push('startet dagen før');
  return `<li><button type="button" class="row" data-rad="${esc(e.key)}" style="--hue:var(${BL.farge(e)})"><time class="row-time">${esc(String(e.t).slice(11, 16))}</time><span class="ring ring--s">${ui.bilde(BL.bilde(e))}</span><span class="row-main"><b>${esc(navn)}</b><span>${u.filter(Boolean).join(', ')}</span></span><span class="row-end">${verdi ? `<b>${esc(nb(verdi))}</b>` : ''}<span>${esc(e.av || '')}</span></span></button></li>`;
}
BL.loggrad = loggrad;
BL.dogn1 = { himmel, stripe, draape, kurve, tekst, time, RAD: R.rad };
function dagsark(k) {
  const d = S.uke.find(x => x.k === k); if (!d) return;
  const inni = () => {
    const r = d.r, c = (b, t, u) => `<div>${ui.bilde(b)}<b class="num">${t}</b><span>${u}</span></div>`, s = Math.round(d.s / M), st = d.s ? (s >= 60 ? `${Math.floor(s / 60)}<small>t</small>${s % 60 ? `${s % 60}<small>min</small>` : ''}` : `${s}<small>min</small>`) : '0';
    const rader = BL.alle().filter(e => { const t = BL.ms(e.t); return (t >= d.a && t < d.b) || (e.k === 'sovn' && t < d.a && BL.ms(e.slutt) > d.a); });
    return `<div class="card trio uv-sum">${c('bottle', `${no(r.ml)}<small>ml</small>`, fl(r.m, 'måltid', 'måltider'))}${c('wet', r.v, r.v === 1 ? 'våt' : 'våte')}${c('poo', r.a, 'bæsj')}${c('milk', r.ml ? `${BL.pct(r)}<small>%</small>` : '–', 'morsmelk')}${c('pump', `${no(r.p)}<small>ml</small>`, 'pumpet')}${c('sleep', st, 'søvn')}</div>
    ${rader.length ? `<ol class="log">${rader.map(e => loggrad(e, d)).join('')}</ol>` : `<div class="empty">${ui.bilde('star')}<p><b>Ingenting ført</b>Det dere fører denne dagen, havner her.</p></div>`}`;
  };
  const el = ui.sheet({ id: 'uv-dag', title: d.idag || d.a === BL.dag0(-1) ? BL.dagnavn(d.a) : stor(BL.dato(d.a, { weekday: 'long', day: 'numeric', month: 'long' })), klasse: 'uv-ark', body: `<div class="uv-dagsark"></div>`, onClose: () => { S.ark = null; } });
  const b = el.querySelector('.uv-dagsark'); S.ark = () => { const n = S.uke.find(x => x.k === k); if (n && b.isConnected) { Object.assign(d, n); sett(b, inni()); } }; S.ark();
}
function oppsummering() {
  const t = BL.oppsummering(), el = ui.sheet({ id: 'uv-oppsummering', title: 'Oppsummering', body: `<div class="sheet-body"><textarea class="felt uv-tekst" readonly aria-label="Oppsummering"></textarea></div>`, foot: `<button type="button" class="btn btn--main" data-uv="kopier">${ui.ikon('copy')}<span>Kopier</span></button>` });
  const a = el.querySelector('textarea'); a.value = t; a.style.height = 'auto'; a.style.height = Math.min(a.scrollHeight + 2, innerHeight * .56) + 'px'; el.querySelector('[data-uv]').onclick = kopier; return a;
}
async function kopier() {
  const t = BL.oppsummering();
  try { await navigator.clipboard.writeText(t); BL.say('Kopiert. Lim inn i en melding.'); }
  catch { const a = ui.ark === 'uv-oppsummering' ? ui.el().querySelector('textarea') : oppsummering(); BL.say('Kopiering er sperret i denne visningen.'); a.focus({ preventScroll: true }); a.select(); }
}
const lagreRekke = l => { S.rekke = l; ui.husRekke('bl-uv-rekke', l, VANLIG); ordne(); };
const rekkeark = () => ui.rekke({ id: 'uv-rekke', title: 'Rekkefølge', hint: 'Dra en rad dit du vil ha den. Rekkefølgen gjelder bare på denne telefonen.', rader: DELER, rekke: S.rekke, vanlig: VANLIG, lagre: lagreRekke });
const aapen = () => ui.fane === 'utvikling';
function alt() {
  if (!aapen()) return;
  S.D = dager(S.n); S.uke = dager(7).filter(d => !d.frem && !(d.for && d.tom)).reverse(); if (S.valg && !S.D.some(d => d.k === S.valg && !d.frem)) S.valg = null;
  const venter = !BL.live && !BL.L.length, tom = !venter && !BL.L.some(e => ['mat', 'bleie', 'pump', 'sovn'].includes(e.k));
  const henter = /^Henter/.test(BL.mangler); rot.classList.toggle('er-venter', venter && henter); rot.classList.toggle('er-uten', venter && !henter); S.uten = tom || venter; for (const k of DAGLIG) q(`[data-bit=${k}]`).hidden = S.uten; q('.uv-flytt').hidden = venter; const t = q('.uv-tom'); t.hidden = !tom;
  sett(t, `<div class="empty">${ui.bilde('star')}<p><b>Her kommer dagene til babyen</b>Når dere fører mat, bleier, pumping og søvn, vokser det frem en søyle for hver dag.</p></div>`);
  if (!venter) { trygt(vekt)(); trygt(temp)(); } if (!tom && !venter) { for (const k in G) tegn(k); rytme(); } S.ark?.();
}
function velg(k) { const d = k && S.D.find(x => x.k === k); S.valg = d && !d.idag ? k : null; for (const g in G) vis(g); }
function dagVed(p, x) { const g = p.closest('[data-g]')._g, r = p.getBoundingClientRect(), i = Math.max(0, Math.min(iDag().i, Math.round((x - r.left - g.g.b / 2) / g.g.s))), d = S.D[i]; return d && !(d.for && d.tom) ? d : null; }
function merk(k, id) { if (S.pkt[k] === id) return; S.pkt[k] = id; MK[k].vis(); }
const slipp = (uten) => { for (const k in MK) if (k !== uten) merk(k, null); };
function punktVed(p, x) { const r = p.getBoundingClientRect(); return V[slag(p)]?.reduce((a, b) => !a || Math.abs(b[0] - x + r.left) <= Math.abs(a[0] - x + r.left) ? b : a, null)?.[2]; }
function trykk(p, x, dra) {
  if (p.matches('.uv-vplott')) { const k = slag(p), e = punktVed(p, x), s = MK[k].liste().at(-1); if (e) merk(k, nk(e) === nk(s) || (!dra && S.pkt[k] === nk(e)) ? null : nk(e)); return; }
  const d = dagVed(p, x); if (d) velg(!dra && (d.k === S.valg || d.idag) ? null : d.k);
}
const trygt = f => (...a) => { try { return f(...a); } catch (e) { console.error(e); } };
function koble() {
  rot.addEventListener('change', trygt(e => { if (e.target.name !== 'uv-n') return; S.n = +e.target.value; try { localStorage.setItem('bl-uv-dager', S.n); } catch {} S.valg = null; periode(); alt(); }));
  let dr = null, dratt = 0;
  rot.addEventListener('pointerdown', e => { const p = e.target.closest('.uv-plott,.uv-vplott'); dr = p && e.isPrimary && p.getAttribute('role') === 'slider' ? { p, x: e.clientX } : null; });
  rot.addEventListener('pointermove', trygt(e => { if (!dr) return; if (!dr.i) { if (Math.abs(e.clientX - dr.x) < 7) return; dr.i = true; try { dr.p.setPointerCapture(e.pointerId); } catch {} } trykk(dr.p, e.clientX, true); }));
  for (const n of ['pointerup', 'pointercancel']) rot.addEventListener(n, () => { if (dr?.i) dratt = Date.now(); dr = null; });
  rot.addEventListener('click', () => {});
  document.addEventListener('click', trygt(e => {
    if (!aapen()) return; const b = e.target.closest('[data-uv]'), p = e.target.closest('.uv-plott,.uv-vplott[role=slider]');
    if (p) { if (Date.now() - dratt > 350) trykk(p, e.clientX); if (p.matches('.uv-vplott')) { velg(null); slipp(slag(p)); } else slipp(); return; }
    if (S.valg) velg(null); slipp();
    if (b && rot.contains(b)) ({ kopier: () => BL.rapport ? BL.rapport.vistekst('sju') : oppsummering(), dag: () => dagsark(b.dataset.dag), rekke: rekkeark })[b.dataset.uv]?.();
  }));
  rot.addEventListener('keydown', trygt(e => {
    const p = e.target.closest('.uv-plott,.uv-vplott[role=slider]'), s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -1e3, End: 1e3, Escape: 0 }[e.key]; if (!p || s == null) return; e.preventDefault();
    if (p.matches('.uv-vplott')) { const k = slag(p), w = MK[k].liste(), i = S.pkt[k] == null ? w.length - 1 : w.findIndex(x => nk(x) === S.pkt[k]), j = s ? Math.max(0, Math.min(w.length - 1, i + s)) : w.length - 1; merk(k, j === w.length - 1 ? null : nk(w[j])); return; }
    const f = S.D.findIndex(d => !(d.for && d.tom)), j = s ? Math.max(f, Math.min(iDag().i, valgt().i + s)) : iDag().i; velg(S.D[j].k);
  }));
  BL.on('render', alt);
  BL.on('tab', n => { if (n === 'utvikling') alt(); else { S.valg = null; S.pkt = { vekt: null, temp: null }; } });
  BL.on('tick', () => { if (!aapen() || !S.uke.length || !R.W || S.uten) return; const d = iDag(), i = S.uke.findIndex(x => x.idag); if (BL.sovn.aktiv()) { const s = BL.sovn.total(d.a, Date.now()); d.s = S.uke[i].s = s; d.tom = S.uke[i].tom = false; tegn('sovn'); S.ark?.(); } rad(S.uke[i], i); naa(); });
  BL.on('tick', trygt(() => { if (aapen() && S.D.length && (BL.live || BL.L.length)) temp(); }));
  let b = 0; new ResizeObserver(trygt(() => { const w = rot.clientWidth; if (w && w !== b) { b = w; alt(); } })).observe(rot);
  document.fonts?.ready.then(trygt(alt));
}
try { bygg(); koble(); alt(); } catch (e) { console.error(e); }
})();
