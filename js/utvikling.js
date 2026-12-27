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
const spenn = (a, z) => { const x = new Date(a), y = new Date(z); return a === z ? BL.dato(a) : x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear() ? `${x.getDate()}.–${BL.dato(z)}` : `${dm(a)}–${dm(z)}`; };
const n1 = v => { const x = Math.round(v * 10) / 10; return no(x, Number.isInteger(x) ? 0 : 1); };
const diff = (n, d = 0) => (n > 0 ? '+' : n < 0 ? '−' : '') + no(Math.abs(n), d);
const tid = ms => nb(BL.dur(ms));
const time = (t, d) => t <= d.a ? 0 : t >= d.b ? 24 : (x => x.getHours() + x.getMinutes() / 60)(new Date(t));
const sett = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
const plass = el => { const W = Math.floor(el.clientWidth); return W < 100 ? 0 : W; };
const lerret = document.createElement('canvas').getContext('2d');
const bredde = (t, vekt = 500) => { lerret.font = `${vekt} 13px GSF, system-ui`; return lerret.measureText(t).width; };
const draape = (x, y, w, h) => { const r = w / 2, t = y - h / 2, b = y + h / 2; return `<path class="uv-vaat" d="M${f2(x)} ${f2(t)}C${f2(x + r * .35)} ${f2(t + h * .22)} ${f2(x + r)} ${f2(b - r * 1.75)} ${f2(x + r)} ${f2(b - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x - r)} ${f2(b - r)}C${f2(x - r)} ${f2(b - r * 1.75)} ${f2(x - r * .35)} ${f2(t + h * .22)} ${f2(x)} ${f2(t)}z"/>`; };
const merke = k => `<i class="uv-m uv-m--${k}"></i>`;
const S = { n: 7, bak: 0, hele: false, fra: 0, til: 0, anker: 0, valg: null, pkt: {}, D: [], uke: [], alle: [], prover: [], L: null };
const PER = ['7', '14', '30', 'alt'], MINST = 3; let B = null;
try { const n = localStorage.getItem('bl-uv-dager'); if (n === 'alt') S.hele = true; else if (PER.includes(n)) S.n = +n; S.provd = !!localStorage.getItem('bl-uv-skjov'); } catch {}
const minne = new Map();
const fodt = () => { const d = BL.I.fodt ? +BL.D(BL.I.fodt) : NaN; return isFinite(d) && d <= Date.now() ? d : null; };
function forste() {
  const l = BL.L, f = fodt(); let e = 1 / 0;
  for (let i = l.length - 1; i >= 0 && !isFinite(e); i--) e = BL.ms(l[i].t) || 1 / 0;
  return BL.sod(Math.min(e, f ?? Date.now(), Date.now()));
}
const liv = () => Math.round((BL.dag0() - forste()) / DAY) + 1;
function klem() { const l = liv(); S.n = S.hele ? Math.max(MINST, l) : Math.round(S.n); S.bak = S.n >= l ? l - S.n : Math.max(0, Math.min(l - S.n, Math.round(S.bak))); }
function dager(n, bak) {
  if (BL.L !== S.L) { S.L = BL.L; minne.clear(); }
  const naa = Date.now(), f = fodt(), fd = f == null ? 0 : BL.sod(f), f0 = forste(), v = 1 - n - bak, j0 = Math.floor(v + 1e-6), j1 = Math.ceil(-bak - 1e-6), ut = [];
  for (let j = j0; j <= j1; j++) {
    const a = BL.dag0(j), b = BL.dag0(j + 1), d = { i: j - j0, j, a, b, k: BL.loc(a).slice(0, 10), idag: !j, frem: j > 0 };
    if (!d.frem) {
      let m = d.idag ? null : minne.get(a);
      if (!m) { m = { r: BL.sum(a - 1, Math.min(b - 1, naa + M)), s: BL.sovn.total(a, Math.min(b, naa)) }; if (!d.idag) minne.set(a, m); }
      Object.assign(d, m); const r = d.r; d.tom = !(r.m || r.v || r.a || r.p || d.s); d.ukjent = BL.live && a < BL.fraDag && a >= f0;
      if (f != null) {
        d.for = b <= fd; d.fodsel = a === fd; d.alder = (a + DAY / 2 - f) / DAY;
        d.hel = !d.idag && !d.for && !d.fodsel;
        d.want = d.hel && !d.tom ? BL.want(d.alder) : null; d.stor = d.alder >= 7;
      } else { d.for = a < f0; d.hel = !d.idag; }
    }
    ut.push(d);
  }
  ut.x0 = v - j0; return ut;
}
function vindu() {
  S.D = dager(S.n, S.bak);
  const l = liv(), z = 1 - S.bak - Math.max(0, S.n - l), t = j => { const h = Math.floor(j + 1e-6), a = BL.dag0(h), r = j - h; return r < 1e-5 ? a : a + r * (BL.dag0(h + 1) - a); };
  S.til = t(z); S.fra = t(z - Math.min(S.n, Math.max(2, l)));
}
const stokk = {};
function jevn(k, v, r = v) { const f = stokk[k]; if (!B || f == null || Math.abs(v - f) < r * .004) return stokk[k] = v; B.uro = true; return stokk[k] = f + (v - f) * .22; }
const iDag = () => S.D.find(d => d.idag), finnes = d => !d.frem && !(d.for && d.tom);
const forsteDag = () => S.D.find(d => finnes(d) && d.i >= S.D.x0 - .5) || S.D[0];
const sisteDag = () => { const l = S.D.filter(finnes), z = S.D.x0 + S.n - .5; return l.filter(d => d.i <= z).at(-1) || l[0] || S.D[0]; };
const valgt = () => S.D.find(d => d.k === S.valg) || sisteDag();
const dagsnavn = d => d.idag ? 'I dag så langt' : d.a === BL.dag0(-1) ? 'I går' : stor(BL.dato(d.a, { weekday: 'long', day: 'numeric', month: 'long' }));
const avtalt = () => { const m = BL.I.mlm; return m > 0 ? Math.round(m * BL.perDogn()) : 0; };
const DELER = [['vekt', 'Vekt', 'scale', 'health'], ['temp', 'Temperatur', 'thermo', 'health'], ['prove', 'Prøver', 'prove', 'health'], ['melk', 'Melk per døgn', 'bottle', 'milk'], ['pump', 'Pumping', 'pump', 'pump'], ['bleie', 'Bleier', 'diaper', 'diaper'], ['sovn', 'Søvn', 'sleep', 'sleep'], ['rytme', 'Døgnrytme', 'clock', 'sleep'], ['hs', 'Til helsestasjonen', 'stetho', 'health']];
const VANLIG = DELER.map(d => d[0]), DAGLIG = ['melk', 'pump', 'bleie', 'sovn', 'rytme'];
const bit = (k, html) => `<div class="uv-bit" data-bit="${k}">${html}</div>`;
function ordne() {
  const forst = S.rekke.find(k => DAGLIG.includes(k)); let etter = q('.uv-bla');
  for (const e of S.rekke.flatMap(k => [k === forst && q('.uv-tom'), q(`[data-bit=${k}]`)])) if (e) { if (etter.nextElementSibling !== e) etter.after(e); etter = e; }
}
const boksHTML = (fot = '') => `<div class="uv-info">${ui.ikon('info')}<div><p class="uv-i"></p><p class="uv-fot${fot}"></p></div></div>`;
const kort = (k, tittel) => bit(k, `<div class="sec"><h2 id="uv-h-${k}">${tittel}</h2></div>
  <section class="card uv-kort uv-flate" data-g="${k}" aria-labelledby="uv-h-${k}"><div class="uv-hode"></div>
  <div class="uv-plott" role="slider" tabindex="0" aria-label="${tittel}, velg dag"></div><p class="vh uv-alt"></p>${boksHTML()}</section>`);
const nyKnapp = (k, t, si = t) => `<button type="button" class="uv-ny" data-logg="${k}" aria-label="${si}">${ui.ikon('plus')}${t}</button>`;
const kurvedel = (h, k, tittel, klasse, ord, knapp) => `<div class="sec uv-sec"><h2 id="uv-h-${h}">${tittel}</h2>${knapp}</div>
  <section class="${klasse} uv-flate" data-k="${k}" aria-labelledby="uv-h-${h}"><div class="pad uv-vhode"></div><div class="pad uv-vraad"></div><div class="uv-vplott" role="slider" tabindex="0" aria-label="${tittel}, velg ${ord}"></div><p class="vh uv-valt"></p><p class="pad uv-nokkel uv-pnokkel" hidden></p><div class="pad">${boksHTML(' uv-vfot')}</div></section>`;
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
  <div class="pad uv-periode"><div class="seg" role="radiogroup" aria-label="Periode" style="--n:4">${PER.map(n => `<label><input type="radio" name="uv-n" value="${n}"${n === 'alt' ? ' aria-label="Alt, fra fødselen"' : ''}><span>${n === 'alt' ? 'Alt' : n + ' dager'}</span></label>`).join('')}<i class="seg-thumb"></i></div></div>
  <div class="uv-bla"><button type="button" class="rbtn" data-uv="bla" data-v="-1" aria-label="Dagene før">${ui.ikon('back')}</button><h2 aria-live="polite"></h2><button type="button" class="rbtn" data-uv="bla" data-v="1" aria-label="Dagene etter">${ui.ikon('next')}</button><div class="uv-under"></div></div>
  ${bit('vekt', kurvedel('vekt', 'vekt', 'Vekt', 'uv-vekt', 'veiing', nyKnapp('vekt', 'Ny vekt')))}
  ${bit('temp', kurvedel('temp', 'temp', 'Temperatur', 'uv-temp', 'måling', nyKnapp('temp', 'Ny måling', 'Ny måling av temperatur')))}
  ${bit('prove', '')}
  <div class="uv-tom" hidden></div>
  ${kort('melk', 'Melk per døgn')}${kort('pump', 'Pumping')}${kort('bleie', 'Bleier')}${kort('sovn', 'Søvn')}
  ${bit('rytme', `<div class="sec"><h2 id="uv-h-rytme">Døgnrytme</h2><p class="soft uv-rnavn">siste 7 dager</p></div>
  <section class="card uv-rytme" aria-labelledby="uv-h-rytme"><div class="uv-himmel"></div><div class="uv-lys">${ui.bilde('moon', 'uv-maane')}${ui.bilde('sun', 'uv-sol')}</div><svg class="uv-timer" height="24" aria-hidden="true"></svg><ol class="uv-rader"></ol>
    <p class="uv-nokkel"><span>${merke('sovn')}søvn</span><span>${merke('mat')}mat</span><span><svg width="9" height="12" viewBox="0 0 9 12" aria-hidden="true">${draape(4.5, 6, 7.4, 10)}</svg>våt</span><span>${merke('baesj')}bæsj</span></p></section>`)}
  ${bit('hs', `<div class="sec"><h2 id="uv-h-hs">Til helsestasjonen</h2></div>
  <section class="card uv-hs" aria-labelledby="uv-h-hs"><div class="uv-hs-t" style="--hue:var(--health)"><span class="ring">${ui.bilde('stetho')}</span><p>De siste sju dagene, vektene og spørsmålene deres, samlet i én tekst.</p></div>
  <button type="button" class="btn btn--line" data-uv="kopier">${ui.ikon('copy')}<span>Kopier oppsummering</span></button></section>`)}`;
  S.rekke = ui.lestRekke('bl-uv-rekke', VANLIG); ordne();
}
const q = s => rot.querySelector(s);
function periode() {
  sett(q('.uv-bla h2'), spenn(forsteDag().a, sisteDag().a)); if (B) return;
  const v = S.hele ? 'alt' : String(S.n), i = PER.indexOf(v), l = liv(), seg = q('.uv-periode .seg'), [bak, frem] = rot.querySelectorAll('.uv-bla .rbtn');
  seg.style.setProperty('--i', Math.max(0, i)); seg.classList.toggle('er-fri', i < 0); for (const r of seg.querySelectorAll('input')) r.checked = r.value === v;
  bak.disabled = S.bak >= l - S.n; frem.disabled = S.bak <= 0;
  sett(q('.uv-under'), S.bak > 0 ? '<button type="button" class="kal-idag" data-uv="idag">Til i dag</button>' : `<p>${S.n >= l ? 'Fra fødselen' : S.provd ? `Siste ${S.n} dager` : 'Skyv for å gå tilbake, bruk to fingre for å zoome'}</p>`);
}
function rute(W, n, x0 = 0) {
  const marg = W < 280 ? 48 : 52, px = window.devicePixelRatio || 1, ned = Number.isInteger(n) && n < 32 ? v => Math.floor(v * px) / px : v => v, P = W - marg;
  const b = ned(Math.min(28, P * .68 / (n - .32))), s = ned((P - b) / (n - 1)), z = (n - 1) * s, u = Math.max(b, 10), x = i => (i - x0) * s;
  return { W, n, b, s, x0, x, m: i => x(i) + b / 2, x1: z + b, syn: i => Math.max(0, Math.min(1, 1 + x(i) / u, 1 + (z - x(i)) / u)) };
}
const svak = o => o < .995 ? ` opacity="${f2(o)}"` : '';
const dagen = (g, d, inni) => { const o = g.syn(d.i); return o ? `<g class="uv-d" data-i="${d.i}"${svak(o)}>${inni}</g>` : ''; };
function form(x, y, w, h, o, u = o) {
  if (!(h > .2)) return ''; const k = Math.min(1, h / (o + u || 1)); o = Math.min(o, w / 2) * k; u = Math.min(u, w / 2) * k;
  return `M${f2(x)} ${f2(y + o)}a${f2(o)} ${f2(o)} 0 0 1 ${f2(o)} ${f2(-o)}h${f2(w - 2 * o)}a${f2(o)} ${f2(o)} 0 0 1 ${f2(o)} ${f2(o)}v${f2(h - o - u)}a${f2(u)} ${f2(u)} 0 0 1 ${f2(-u)} ${f2(u)}h${f2(2 * u - w)}a${f2(u)} ${f2(u)} 0 0 1 ${f2(-u)} ${f2(-u)}z`;
}
const tekst = (x, y, t, k = '', a = 'middle') => `<text class="uv-t ${k}" x="${f2(x)}" y="${f2(y)}" text-anchor="${a}">${esc(t)}</text>`;
function glass(d, g, y, h, hue) {
  const x = g.x(d.i), r = g.b / 2, o = g.syn(d.i); if (d.for && d.tom || !o) return '';
  const kant = d.idag && g.b > 9 ? `<rect class="uv-kant" x="${f2(x + .75)}" y="${f2(y + .75)}" width="${f2(g.b - 1.5)}" height="${f2(h - 1.5)}" rx="${f2(r - .75)}" style="stroke:${hue}"/>` : '';
  return `<rect class="uv-glass${d.frem || d.ukjent ? ' er-frem' : ''}"${svak(o)} x="${f2(x)}" y="${f2(y)}" width="${f2(g.b)}" height="${f2(h)}" rx="${f2(r)}"/>` + kant;
}
const hopp = (n, px) => (n < 13.5 ? [2, 3, 7] : [7, 14, 28, 56, 112, 224]).find(s => s * px >= 56) || 448;
const dagord = (d, uke) => d.idag ? 'i dag' : uke ? UKE[new Date(d.a).getDay()] : dm(d.a);
const navngitte = hver => { const z = sisteDag(), l = S.D.filter(d => finnes(d) && !((S.anker - d.j) % hver)).reverse(); return [...new Set([...(!B || hver === 1 || z.idag ? [z] : []), ...l, ...(B ? [] : [S.D.find(finnes)])])].filter(Boolean); };
function akse(g, y) {
  const v = S.valg && S.D.find(d => d.k === S.valg), z = sisteDag(), uke = g.n <= 7.5, ut = [], tatt = [];
  const sett = (d, k, p = 0) => { const o = g.syn(d.i), t = dagord(d, uke), w = bredde(t, k ? 600 : 500) + p * 2, x = Math.max(w / 2 - (p ? 6 : 0), Math.min(g.W - w / 2 + (p ? 6 : 0), g.m(d.i))); if (o < .05 || tatt.some(q => Math.abs(q[0] - x) < (q[1] + w) / 2 + (uke ? 3 : 7))) return; tatt.push([x, w]);
    ut.push(`<g${svak(o)}>${p ? `<rect class="uv-lapp" x="${f2(x - w / 2)}" y="${y - 17.5}" width="${f2(w)}" height="25" rx="12.5"/>` : ''}${tekst(x, y, t, k)}</g>`); };
  if (v) sett(v, 'er-paa', 10);
  for (const d of navngitte(uke ? 1 : hopp(g.n, g.s))) if (d !== v) sett(d, d === z && !v ? 'er-idag' : '');
  return ut.join('');
}
function linjer(g, y, maks, enhet, tatt = []) {
  const st = [10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => Math.floor(maks * .98 / s) <= 3) || 2000; let o = '';
  for (let v = st; v <= maks * .98; v += st) { const Y = Math.round(y(v)) + .5; if (tatt.some(t => Math.abs(t - Y) < 17)) continue; o += `<path class="uv-linje" d="M0 ${Y}H${f2(g.x1)}"/>` + tekst(g.W, Y + 4.5, no(v) + enhet, '', 'end'); }
  return o;
}
const svg = (W, h, inni) => `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true">${inni}</svg>`;
const topp = (d, side, tall, del) => `<p class="uv-dag${S.valg ? ' er-valgt' : ''}">${esc(dagsnavn(d))}</p><p class="uv-side">${side || ''}</p><p class="uv-tall">${tall}</p>${del == null ? '' : `<p class="uv-del">${del || NB}</p>`}`;
const intet = d => `<span class="uv-intet">${d.ukjent ? (svikt ? 'Ikke hentet' : 'Henter …') : d.idag ? 'Ingenting ennå' : 'Ingenting ført'}</span>`;
const stort = (n, u) => `<b class="num">${n}</b>${NB}${u}`;
function snitt(f, med = f) {
  const l = S.D.filter(d => d.hel && !d.ukjent && med(d) > 0), n = l.length; if (n < 2) return null;
  const ytterst = s => l.reduce((a, d) => (f(d) - f(a)) * s >= 0 ? d : a), lav = ytterst(-1), hoy = ytterst(1), av = g => l.reduce((s, d) => s + g(d), 0) / n;
  return { n, av, slutt: ` i døgnet, av ${n} hele døgn.`, ytre: (a, b, skriv) => f(lav) === f(hoy) ? '' : ` ${a} ${skriv(f(lav))} (${dm(lav.a)}), ${b} ${skriv(f(hoy))} (${dm(hoy.a)}).` };
}
const uten = f => S.D.some(d => d.r && f(d) > 0) ? (S.bak > 0 ? 'For få hele døgn til et snitt.' : 'Snittet kommer når to hele døgn er ført.') : S.D.some(d => d.ukjent) ? '' : 'Ingenting er ført i disse dagene.';
const hull = () => S.D.some(d => d.ukjent) ? (svikt ? `Fikk ikke hentet dagene før ${dm(BL.fraDag)}.` : 'Henter eldre dager …') : '';
const boksen = (el, t) => { const b = el.querySelector('.uv-info'), f = b.querySelector('.uv-fot'); sett(b.querySelector('.uv-i'), t); b.hidden = !t && f.hidden; };
const iMl = v => no(Math.round(v)) + NB + 'ml';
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
      const D = S.D, naer = S.bak < 14, av = naer ? avtalt() : 0, nd = naer && BL.need(), fd = fodt(), over = nd && fd != null && (BL.dag0() + DAY / 2 - fd) / DAY >= 7, store = D.filter(d => d.stor), band = over && store.length > 0, am = BL.L.some(e => e.mate === 'bryst');
      const g = rute(W, S.n, D.x0), t = over ? 26 : 4, h = 152, b = t + h, p = g.b > 18 ? 3 : g.b > 9 ? 2 : 0;
      const maks = jevn('melk', Math.max(60, av * 1.04, band ? nd.b * 1.1 : 0, Math.max(...D.map(d => d.r ? d.r.ml : 0)) * 1.04)), y = v => b - p - Math.min(1, v / maks) * (h - 2 * p), Y = av ? Math.round(y(av)) + .5 : 0;
      let u = av ? '' : linjer(g, y, maks, ''), o = '', gl = '', sone = '';
      if (band) { const l = '120–150 ml per kilo', k = Math.min(5, (g.s - g.b) / 2), xa = Math.max(0, g.x(store[0].i) - k), xb = Math.min(g.x1, g.x(store.at(-1).i) + g.b + k), xl = Math.max(xb, bredde(l) + 20), ya = Math.round(y(nd.b)) + .5, yb = Math.round(y(nd.a)) + .5;
        sone = `<rect class="uv-sone" x="${f2(xa)}" y="${ya}" width="${f2(xb - xa)}" height="${yb - ya}"/><path class="uv-sonekant" d="M${f2(xa)} ${ya}H${f2(xb)}M${f2(xa)} ${yb}H${f2(xb)}"/>`; u += `<rect class="uv-sone er-prove" x="${f2(xl - bredde(l) - 19)}" y="2.5" width="12" height="12" rx="4"/>` + tekst(xl, 13, l, '', 'end'); }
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
        o += dagen(g, d, s);
      }
      const ned = am ? 14 : 0; if (am) u += tekst(W, b + 14.5, 'ammet', '', 'end');
      return { g, h: b + ned + 34, y: b + ned + 24, inni: gl + sone + u + o };
    },
    info() {
      const s = snitt(d => d.r.ml), ml = S.D.some(d => d.r && d.r.ml), br = S.D.reduce((n, d) => n + (d.r ? d.r.br : 0), 0);
      return [s ? `Snitt <b>${iMl(s.av(d => d.r.ml))}</b>${s.slutt}${s.ytre('Minst', 'mest', iMl)}` : ml || !br ? uten(d => d.r.ml) : '', br ? `Ammet ${fl(br, 'gang', 'ganger')}${ml ? ' i tillegg' : ''}, mengden er ikke målt.` : ''].filter(Boolean).join(' ');
    },
    fot() { const nd = S.bak < 14 && BL.need(); return nd && S.D.some(d => d.stor) ? `120–150 ml per kilo er ${no(nd.a)}–${no(nd.b)} ml i døgnet nå. Helsestasjonens tall gjelder.` : ''; },
  },
  pump: {
    hode(d) { const r = d.r; return topp(d, '', r.p ? stort(no(r.p), 'ml pumpet') : intet(d), r.p || r.mm ? `<span>${merke('pumpet')}pumpet</span><span>${merke('mm')}${no(r.mm)}${NB}ml brukt</span>` : ''); },
    tale(d) { const r = d.r; return r.p || r.mm ? `pumpet ${no(r.p)} ml, brukt ${no(r.mm)} ml` : 'ingen pumping ført'; },
    tegn(W) {
      const D = S.D, g = rute(W, S.n, D.x0), t = 4, h = 124, b = t + h, luft = g.b > 12 ? 2 : 1, sb = (g.b - luft) / 2;
      const maks = jevn('pump', Math.max(60, ...D.map(d => d.r ? Math.max(d.r.p, d.r.mm) : 0)) * 1.04), y = v => b - Math.min(1, v / maks) * h; let u = linjer(g, y, maks, ''), o = '';
      for (const d of D) {
        const r = d.r, x = g.x(d.i); let s = d.frem || (d.for && d.tom) ? '' : `<rect class="uv-fot0" x="${f2(x)}" y="${b - 3}" width="${f2(g.b)}" height="3" rx="1.5"/>`;
        if (r && (r.p || r.mm)) {
          const yp = y(r.p), ym = y(r.mm); s = '';
          if (r.p) s += `<path class="uv-pumpet" d="${form(x, yp, sb, b - yp, sb / 2)}"/>`;
          if (r.mm) s += `<path class="uv-brukt" d="${form(x + sb + luft, ym, sb, b - ym, sb / 2)}"/>`;
        }
        o += dagen(g, d, s);
      }
      return { g, h: b + 34, y: b + 24, inni: u + o };
    },
    info() { const s = snitt(d => d.r.p); return s ? `Snitt <b>${iMl(s.av(d => d.r.p))}</b> pumpet${s.slutt}${s.ytre('Minst', 'mest', iMl)}` : uten(d => d.r.p); },
    fot(d) { const r = d.r; if (!r.p || !r.ml) return ''; const p = Math.round(r.p / r.ml * 100); return p >= 100 ? (d.idag ? 'Pumpingen dekker all melken babyen har fått i dag.' : 'Pumpingen dekket all melken babyen fikk.') : d.idag ? `Pumpingen dekker ${p} % av melken babyen har fått i dag.` : `Pumpingen dekket ${p} % av melken babyen fikk.`; },
  },
  bleie: {
    hode(d) { const r = d.r; return topp(d, d.want ? `ventet minst ${d.want} våte` : '', r.v + r.a ? `${stort(r.v, r.v === 1 ? 'våt' : 'våte')}<span class="uv-luft"></span> ${stort(r.a, 'bæsj')}` : intet(d)); },
    tale(d) { const r = d.r; return (r.v + r.a ? `${fl(r.v, 'våt', 'våte')}, ${r.a} med bæsj` : 'ingen bleier ført') + (d.want ? `, ventet minst ${d.want} våte` : ''); },
    tegn(W) {
      const D = S.D, g = rute(W, S.n, D.x0), mv = Math.max(4, ...S.alle.map(d => Math.max(d.r.v, d.want || 0))), ma = Math.max(2, ...S.alle.map(d => d.r.a));
      const st = Math.max(8, Math.min(15, 186 / (mv + ma))), hh = st - 2.5, n30 = g.b < 8, w = Math.min(g.b, hh * .78), t = 6, y0 = t + mv * st + 5, h = y0 + 5 + ma * st;
      let o = `<path class="uv-linje" d="M0 ${f2(y0)}H${f2(g.x1)}"/>`, siste = null;
      for (const d of D) {
        const r = d.r, m = g.m(d.i); let s = '';
        if (r) { for (let j = 0; j < r.v; j++) s += draape(m, y0 - 5 - (j + .5) * st + 1, w, hh); for (let j = 0; j < r.a; j++) s += `<rect class="uv-baesj" x="${f2(m - w / 2)}" y="${f2(y0 + 5 + j * st + 1)}" width="${f2(w)}" height="${f2(Math.max(w, n30 ? hh : 0))}" rx="${f2(w / 2)}"/>`;
          if (d.want) { const Y = f2(y0 - 5 - d.want * st + 1), l = Math.min(g.s - 2, w + 12) / 2; s += `<path class="uv-ventet" d="M${f2(m - l)} ${Y}h${f2(2 * l)}"/>`; siste = d; } }
        o += dagen(g, d, s);
      }
      o += tekst(W, y0 - 9, 'våte', '', 'end') + tekst(W, y0 + 19, 'bæsj', '', 'end');
      if (siste && siste.want > 2 && siste.want * st > 35) o += tekst(W, y0 - 5 - siste.want * st + 1, 'ventet', '', 'end') + tekst(W, y0 - 5 - siste.want * st + 16, 'minst', '', 'end');
      return { g, h: h + 32, y: h + 22, inni: o };
    },
    info() {
      const s = snitt(d => d.r.v, d => d.r.v + d.r.a);
      return s ? `Snitt <b>${n1(s.av(d => d.r.v))}${NB}våte</b> og <b>${n1(s.av(d => d.r.a))}${NB}bæsj</b>${s.slutt}${s.ytre('Færrest våte', 'flest', String)}` : uten(d => d.r.v + d.r.a);
    },
    fot() {
      const J = S.D.filter(d => d.want), l = J.at(-1); if (!l) return '';
      return l.r.v < l.want && S.bak <= 0 ? `${stor(l.a === BL.dag0(-1) ? 'i går' : BL.dato(l.a, { weekday: 'long' }))}: ${fl(l.r.v, 'våt', 'våte')}, ventet minst ${l.want}. Er alle skift ført? <button type="button" class="uv-lenke" data-ring>Når dere skal ringe</button>` : 'Streken viser det minste antallet våte bleier som er ventet i babyens alder.';
    },
  },
  sovn: {
    hode(d) { const m = Math.round(d.s / M), t = Math.floor(m / 60); return topp(d, d.idag && BL.sovn.aktiv() ? `${merke('sl')}sover nå` : '', d.s ? (t ? stort(t, 't') + (m % 60 ? ' ' + stort(m % 60, 'min') : '') : stort(m, 'min')) : intet(d)); },
    tale: d => d.s ? BL.dur(d.s) : 'ingen søvn ført',
    tegn(W) {
      const D = S.D, g = rute(W, S.n, D.x0), t = 4, h = 124, b = t + h, p = g.b > 18 ? 3 : g.b > 9 ? 2 : 0, y = v => b - p - v / 24 * (h - 2 * p); let o = '';
      const Y = Math.round(y(12)) + .5; o += `<path class="uv-linje" d="M0 ${Y}H${f2(g.x1 + 6)}"/>` + tekst(W, Y + 4.5, '12' + NB + 't', '', 'end') + tekst(W, t + 12, '24' + NB + 't', '', 'end');
      for (const d of D) { const w = g.b - 2 * p, v = (d.s || 0) / H; o += glass(d, g, t, h, 'var(--sleep)') + dagen(g, d, v ? `<path fill="url(#uv-sl)" d="${form(g.x(d.i) + p, y(v), w, b - p - y(v), w / 2)}"/>` : ''); }
      return { g, h: b + 34, y: b + 24, inni: o };
    },
    info() { const t = v => tid(Math.round(v / M) * M), s = snitt(d => d.s); return s ? `Snitt <b>${t(s.av(d => d.s))}</b>${s.slutt}${s.ytre('Minst', 'mest', t)}` : uten(d => d.s); },
    fot: () => 'Tallene gjelder bare søvn dere har ført.',
  },
};
const boks = k => q(`[data-g="${k}"]`);
function vis(k) {
  const el = boks(k), p = el.querySelector('.uv-plott'), d = valgt(), G0 = G[k]; if (!el._g) return;
  sett(el.querySelector('.uv-hode'), G0.hode(d)); p.classList.toggle('har-valg', !!S.valg); p.querySelectorAll('.uv-d').forEach(e => e.classList.toggle('er-paa', +e.dataset.i === d.i));
  const a = p.querySelector('.uv-akse'); if (a) a.innerHTML = akse(el._g.g, el._g.y); if (B) return;
  const f = el.querySelector('.uv-fot'), ft = G0.fot(d); sett(f, ft || NB); f.hidden = !ft && k !== 'pump';
  p.setAttribute('aria-valuemin', S.D.findIndex(finnes) + 1); p.setAttribute('aria-valuemax', sisteDag().i + 1); p.setAttribute('aria-valuenow', d.i + 1); p.setAttribute('aria-valuetext', `${dagsnavn(d)}: ${G0.tale(d)}`);
}
function tegn(k) {
  const el = boks(k), p = el.querySelector('.uv-plott'), W = B ? el._W : el._W = plass(p); if (!W) return;
  const x = el._g = G[k].tegn(W); p.innerHTML = svg(W, x.h, x.inni + '<g class="uv-akse"></g>'); vis(k); if (B) return;
  sett(el.querySelector('.uv-alt'), S.D.filter(d => !d.frem && !d.tom).map(d => esc(`${dagsnavn(d)}: ${G[k].tale(d)}.`)).join(' ')); boksen(el, [hull(), G[k].info()].filter(Boolean).join(' '));
}
function kurve(p) {
  const n = p.length, h = [], s = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = p[i + 1][0] - p[i][0]; s[i] = (p[i + 1][1] - p[i][1]) / h[i]; }
  for (let i = 0; i < n; i++) m[i] = !i ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / s[i - 1] + (h[i] + 2 * h[i - 1]) / s[i]);
  let d = `M${f2(p[0][0])} ${f2(p[0][1])}`; for (let i = 0; i < n - 1; i++) d += `C${f2(p[i][0] + h[i] / 3)} ${f2(p[i][1] + m[i] * h[i] / 3)} ${f2(p[i + 1][0] - h[i] / 3)} ${f2(p[i + 1][1] - m[i + 1] * h[i] / 3)} ${f2(p[i + 1][0])} ${f2(p[i + 1][1])}`;
  const ved = x => { let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++; const t = Math.max(0, Math.min(1, (x - p[i][0]) / h[i])), u = t * t, v = u * t; return (2 * v - 3 * u + 1) * p[i][1] + (v - 2 * u + t) * h[i] * m[i] + (3 * u - 2 * v) * p[i + 1][1] + (v - u) * h[i] * m[i + 1]; };
  return { d, ved };
}
const V = {}, HOYRE = 42, delen = k => q(`section[data-k="${CSS.escape(k)}"]`), slag = p => p.closest('[data-k]').dataset.k, nk = e => e.id || e.d, inni = e => e.d >= S.fra && e.d < S.til;
let malt = []; const temper = () => { if (B) return malt; const n = Date.now() + M, l = []; for (const e of BL.L) { const d = BL.ms(e.t); if (e.k === 'temp' && e.c != null && e.c !== '' && isFinite(+e.c) && d <= n && l.at(-1)?.d !== d) l.push({ ...e, d }); } return malt = l.reverse(); };
function proverne() {
  return (BL.proveserier?.() || []).map(p => p.slag === 'bili' ? { ...p, rader: p.rader.map(r => ({ ...r, maate: r.maate || 'blod' })) } : p);
}
const TG = { kald: 36, lav: 36.5, hoy: 37.5, feber: 38 };
const MK = { vekt: { liste: () => BL.wts(), vis: vekt }, temp: { liste: temper, vis: temp } }, mk = k => MK[k] || { liste: () => S.prover.find(r => r.slag === k)?.rader || [], vis: () => prove(k) };
const naarOrd = (d, kl) => BL.sod(d) === BL.dag0() ? 'i dag kl. ' + BL.hm(d) : BL.sod(d) === BL.dag0(-1) ? 'i går kl. ' + BL.hm(d) : kl ? BL.dato(d, { weekday: 'short', day: 'numeric', month: 'short' }) + ' kl. ' + BL.hm(d) : BL.dato(d, { weekday: 'long', day: 'numeric', month: 'long' });
const valgtI = (k, w) => (S.pkt[k] != null && w.find(e => nk(e) === S.pkt[k])) || w.filter(e => e.d < S.til).at(-1);
const erValgt = (k, x) => S.pkt[k] != null && nk(x) === S.pkt[k] ? ' er-valgt' : '';
const raadHTML = (t, over = '', klasse = '', rolle = 'alert') => `<div class="raad${klasse}" role="${rolle}">${ui.ikon('warn')}<div>${over}<p>${esc(t)}</p><button type="button" class="btn btn--line" data-ring>${ui.ikon('phone')}<span>Når dere skal ringe</span></button></div></div>`;
const hodet = (dag, tall, enhet, dl, klasse = '') => `<p class="uv-dag${klasse}">${dag}</p><p class="uv-gram"><b class="num">${tall}</b>${enhet ? NB + enhet : ''}</p>${dl ? `<div class="uv-vdiff">${dl.length ? dl.join('') : `<p aria-hidden="true"><b>${NB}</b>${NB}</p>`}</div>` : ''}`;
function vekt() {
  const w = BL.wts(), veid = w.filter(x => !x.birth), f = BL.I.fvekt || 0, siste = w.at(-1), x = valgtI('vekt', w), el = delen('vekt'), del = s => el.querySelector(s), inne = w.filter(inni);
  let h = `<p class="uv-dag">Ingen vekt ennå</p>`;
  if (x) {
    const dl = [];
    if (f && !x.birth) dl.push(`<p><b class="num">${diff(x.g - f)}${NB}g</b>siden fødsel, ${diff((x.g - f) / f * 100, 1)}${NB}%</p>`);
    const e = !x.birth && w.filter(y => x.d - y.d >= 3 * DAY).at(-1); if (e && !(e.birth && x.g < e.g)) dl.push(`<p><b class="num">${diff(Math.round((x.g - e.g) / ((x.d - e.d) / DAY) * 7))}${NB}g</b>per uke siden ${dm(e.d)}</p>`);
    h = hodet(x.birth ? `Fødselsvekt, ${BL.dato(x.d)}` : stor('veid ' + naarOrd(x.d)), no(x.g), 'g', dl.length || w.length > 1 ? dl : null, erValgt('vekt', x));
  } else if (w.length) h = hodet('Ingen vekt i disse dagene', '–', '', []);
  sett(del('.uv-vhode'), h);
  const naer = f && inne.some(e => e.g < f * .95) && (S.til - S.fra < 11 * DAY || inne.at(-1).g < f);
  tegnKurve('vekt', w, x, {
    v: e => e.g, tall: v => no(v), med: [...(f ? [f] : []), ...(naer ? [f * .9] : [])], luft: 30, steg: s => [50, 100, 200, 250, 500, 1000, 2000].find(n => s / n <= 4.4) || 5000, felt: BL.normal.vekt, trang: true,
    streker: [...(f ? [{ v: f, klasse: 'uv-fvekt', navn: `fødselsvekt ${no(f)}${NB}g` }] : []), ...(naer ? [{ v: f * .9, klasse: 'uv-grense', navn: '10 % under fødselsvekten' }] : [])],
    navn: 'Vekt, velg veiing', ingen: 'ingen veiing i disse dagene', si: x && `${no(x.g)} gram, ${x.birth ? 'fødselsvekt' : BL.dato(x.d, { weekday: 'long', day: 'numeric', month: 'long' })}`,
    tom: !veid.length && ['Ingen veiing er ført ennå', (W, gap) => tomKurve(W, gap, f, 'scale', 'Kurven starter ved første veiing', 'Vei babyen naken, på samme vekt og til omtrent samme tid.')]
  });
  if (B) return;
  const harFelt = veid.length > 0 && BL.normal.vekt(S.fra, S.til, 4, true).length > 0, nk_ = del('.uv-pnokkel'); sett(nk_, harFelt ? BL.normal.knapp() : ''); nk_.hidden = !harFelt;
  const rd = siste && !siste.birth ? BL.vektRad(siste.g) : ''; sett(del('.uv-vraad'), rd ? raadHTML(rd) : '');
  sett(del('.uv-vfot'), 'Litt nedgang de første dagene er vanlig. Etter hjemkomst er 100–200 g i uken typisk, og retningen over tid betyr mer enn én enkelt veiing.' + (harFelt && BL.normal.paa() ? ' ' + BL.normal.fot() : ''));
  sett(del('.uv-valt'), w.map(e => `${BL.dato(e.d)}: ${no(e.g)} gram${e.birth ? ', fødselsvekt' : ''}.`).join(' '));
  boksen(el, veid.length ? vektOrd(inne, f) : '');
}
function vektOrd(l, f) {
  if (!l.length) return 'Ingen veiing i disse dagene.';
  const g = v => no(v) + NB + 'g', naar = e => `(${e.birth ? 'fødsel' : dm(e.d)})`, a = l[0], z = l.at(-1), lav = l.reduce((m, e) => e.g <= m.g ? e : m), pst = f && !lav.birth ? `, ${diff((lav.g - f) / f * 100, 1)}${NB}% siden fødsel` : '';
  if (a === z) return `Én veiing, <b>${g(a.g)}</b> ${naar(a)}${pst}.`;
  return `Fra <b>${g(a.g)}</b> ${naar(a)} til <b>${g(z.g)}</b> ${naar(z)}. ` + (lav === z ? `Den siste er den laveste${pst}.` : `Laveste var ${lav === a ? 'den første' : `${g(lav.g)} ${naar(lav)}`}${pst}. Endring siden den: <b>${diff(z.g - lav.g)}${NB}g</b>.`);
}
function temp() {
  const w = temper(), siste = w.at(-1), x = valgtI('temp', w), foer = w[w.indexOf(x) - 1], el = delen('temp'), del = s => el.querySelector(s), gr = c => no(+c, 1) + NB + '°C', inne = w.filter(inni);
  const mer = BL.fraDag > (fodt() ?? BL.fraDag); let h = w.length ? hodet('Ingen temperatur i disse dagene', '–', '', []) : `<p class="uv-dag">Ingen temperatur ${mer ? 'siste 30 dager' : 'ennå'}</p>`;
  if (x) {
    const e = foer ? (Math.round(x.c * 10) - Math.round(foer.c * 10)) / 10 : 0, dogn = w.filter(y => y.d > Date.now() - DAY).map(y => +y.c), lo = Math.min(...dogn), hi = Math.max(...dogn);
    const dl = [foer ? `<p><b class="num">${e ? diff(e, 1) + NB + '°C' : 'Uendret'}</b>siden ${nb(BL.nar(foer.d))}</p>` : `<p><b>Første</b>måling ${!mer ? 'i loggen' : x.d > Date.now() - 30 * DAY ? 'siste 30 dager' : 'siden ' + dm(BL.fraDag)}</p>`];
    if (x === siste && dogn.length > 1) dl.push(`<p><b class="num">${lo === hi ? gr(lo) : no(lo, 1) + '–' + gr(hi)}</b>målt siste 24 timer</p>`);
    h = hodet(stor('målt ' + naarOrd(x.d, true)), no(+x.c, 1), '°C', dl, erValgt('temp', x));
  }
  sett(del('.uv-vhode'), h);
  const kald = inne.some(e => +e.c < TG.kald), feber = inne.some(e => +e.c >= 37.95);
  tegnKurve('temp', w, x, {
    v: e => +e.c, tall: v => no(v, 1), med: [kald ? TG.kald : TG.lav, feber ? TG.feber : TG.hoy], luft: .15, felt: () => [[S.fra, TG.lav, TG.hoy], [S.til, TG.lav, TG.hoy]], steg: s => s <= 2.25 ? .5 : s <= 4.5 ? 1 : 2, ofte: true,
    streker: [{ v: TG.lav, navn: 'litt lavt', side: 0 }, { v: TG.hoy, navn: 'litt høyt', side: 1 }, kald && { v: TG.kald, navn: 'for kaldt', side: 0, alvor: true }, feber && { v: TG.feber, navn: 'feber', side: 1, alvor: true }].filter(Boolean).map(l => ({ ...l, klasse: 'uv-grense' + (l.alvor ? ' er-alvor' : ''), tall: true })),
    navn: 'Temperatur, velg måling', ingen: 'ingen målinger i disse dagene', si: x && `${gr(x.c)}, ${naarOrd(x.d, true)}`,
    tom: !w.length && ['Ingen temperatur er ført ennå', (W, gap) => tomKurve(W, gap, 0, 'thermo', mer ? 'Kurven starter ved neste måling' : 'Kurven starter ved første måling', 'Mål i rumpa.')]
  });
  if (B) return;
  const nk_ = del('.uv-pnokkel'); sett(nk_, `<span><i class="uv-m uv-m--felt"></i>normalt, ${no(TG.lav, 1)}–${gr(TG.hoy)}</span>`); nk_.hidden = !w.length;
  const o = BL.live ? BL.tempOppf() : null, rd = o && (o.alvor || !o.gammel); sett(del('.uv-vraad'), rd ? raadHTML(o.raad, o.fortsatt && !o.alvor ? `<p><b>Fortsatt under ${gr(TG.lav)}</b></p>` : '', o.alvor || o.fortsatt ? '' : ' raad--mild', 'note') : '');
  const T = k => BLI.TIPS.find(t => t[0] === k) || [], fot = [T('varme')[4]?.find(t => t.startsWith('Under 36,5')), T('helse')[2] && `${T('helse')[2]} ${T('helse')[3]}.`].filter(Boolean).join(' '); sett(del('.uv-vfot'), rd ? '' : esc(fot)); del('.uv-vfot').hidden = rd || !w.length;
  sett(del('.uv-valt'), inne.slice(-60).map(e => `${stor(naarOrd(e.d, true))}: ${gr(e.c)}.`).join(' '));
  const c = e => +e.c, lav = inne.reduce((m, e) => !m || c(e) <= c(m) ? e : m, null), hoy = inne.reduce((m, e) => !m || c(e) >= c(m) ? e : m, null), under = inne.filter(e => Math.round(c(e) * 10) / 10 < TG.lav).length;
  boksen(el, !w.length ? '' : [hull(), !inne.length ? 'Ingen målinger i disse dagene.' : inne.length === 1 ? `Én måling, <b>${gr(lav.c)}</b> (${dm(lav.d)}).` : `<b>${inne.length} målinger.</b> Laveste var ${gr(lav.c)} (${dm(lav.d)}), høyeste ${gr(hoy.c)} (${dm(hoy.d)}). ${under ? `<b>${under}</b> av dem var` : 'Ingen var'} under ${gr(TG.lav)}.`].filter(Boolean).join(' '));
}
function prove(k) {
  const R = S.prover.find(r => r.slag === k), el = R && delen(k); if (!el) return;
  const w = R.rader, x = valgtI(k, w), del = s => el.querySelector(s), tall = v => no(v, R.des), med = v => tall(v) + (R.enhet ? NB + esc(R.enhet) : ''), hud = e => e.maate === 'hud', slik = e => BL.MAATE[e.maate] || '', inne = w.filter(inni), ca = e => e.skjema ? 'ca.' + NB : '';
  let h = hodet('Ingen målinger i disse dagene', '–', '', []);
  if (x) {
    const foer = w.slice(0, w.indexOf(x)).filter(e => e.maate === x.maate).at(-1), hva = hud(x) ? 'måling på huden' : x.maate ? 'blodprøve' : 'måling';
    h = hodet(`${stor(hud(x) ? 'målt på huden' : x.maate ? 'blodprøve' : 'målt')} ${naarOrd(x.d, true)}`, ca(x) + tall(x.v), esc(R.enhet), [foer ? `<p><b class="num">${ca(foer)}${tall(foer.v)}</b>forrige ${hva}, ${nb(BL.nar(foer.d))}</p>` : `<p><b>Første</b>${hva}</p>`], erValgt(k, x));
  }
  sett(del('.uv-vhode'), h);
  const storst = Math.max(...w.map(e => Math.abs(e.v))), minst = 10 ** -R.des;
  tegnKurve(k, w, x, {
    v: e => e.v, tall, med: [], luft: Math.max(minst, storst * .06), steg: s => [.1, .2, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find(n => n >= minst && s / n <= 3.6) || 1000, streker: [], aapen: hud,
    linje: R.linje && { f: R.linje, fra: R.linje.fra, til: R.linje.til }, lys: R.lys, navn: `${R.navn}, velg måling`, ingen: 'ingen målinger i disse dagene', si: x && `${ca(x)}${med(x.v)}, ${[slik(x), naarOrd(x.d, true)].filter(Boolean).join(', ')}`
  });
  if (B) return;
  const nokkel = [w.some(e => e.maate === 'blod') && ['blod', 'blodprøve'], w.some(hud) && ['hud', 'målt på huden'], el.querySelector('.uv-skjema') && ['skjema', 'linjen på skjemaet']].filter(Boolean), n = del('.uv-pnokkel'); sett(n, nokkel.map(([m, t]) => `<span>${merke(m)}${t}</span>`).join('')); n.hidden = !nokkel.length;
  sett(del('.uv-valt'), w.slice(-60).map(e => `${stor(naarOrd(e.d, true))}: ${ca(e)}${med(e.v)}${slik(e) ? ', ' + slik(e) : ''}.`).join(' ')); del('.uv-vfot').hidden = true;
  const hoy = inne.reduce((m, e) => !m || e.v >= m.v ? e : m, null), z = inne.at(-1), naar = e => `(${[dm(e.d), slik(e)].filter(Boolean).join(', ')})`;
  boksen(el, [hull(), !z ? 'Ingen målinger i disse dagene.' : inne.length === 1 ? `Én måling, <b>${ca(z)}${med(z.v)}</b> ${naar(z)}.` : `<b>${inne.length} målinger.</b> ${hoy === z ? `Høyeste og siste er <b>${ca(z)}${med(z.v)}</b> ${naar(z)}.` : `Høyeste var ${ca(hoy)}${med(hoy.v)} ${naar(hoy)}. Siste er <b>${ca(z)}${med(z.v)}</b> ${naar(z)}.`}`].filter(Boolean).join(' '));
}
function tegnKurve(slags, w, x, o) {
  const p = delen(slags).querySelector('.uv-vplott'); if (!B || !p._m) p._m = { W: plass(p), gap: parseFloat(getComputedStyle(rot).getPropertyValue('--gap')) || 20 };
  const { W, gap } = p._m; if (!W) return; const P = V[slags] = [], id = 'k' + Object.keys(V).indexOf(slags);
  if (o.tom) { p.setAttribute('role', 'img'); p.removeAttribute('tabindex'); p.setAttribute('aria-label', o.tom[0]); p.innerHTML = o.tom[1](W, gap); return; }
  p.setAttribute('role', 'slider'); p.tabIndex = 0; p.setAttribute('aria-label', o.navn);
  const { fra, til } = S, nd = (til - fra) / DAY, x0 = gap, x1 = W - gap - HOYRE, t = 26, h = 168, b = t + h, X = d => x0 + (d - fra) / (til - fra) * (x1 - x0), inne = w.filter(inni), N = B ? p._navn : p._navn = {};
  const S2 = [false, true].map(a => w.filter(e => !!o.aapen?.(e) === a)).map((l, i) => { l = l.filter((e, j) => !j || e.d > l[j - 1].d); const a = l.filter(e => e.d < fra).length, z = l.filter(e => e.d < til).length; return { aapen: !!i, l: l.slice(Math.max(0, a - 2), z + 2), vis: z > a || a > 0 && z < l.length }; }).filter(q => q.vis);
  const kant = (l, d) => { const i = l.findIndex(e => e.d > d), a = l[i - 1], c = l[i]; return i > 0 ? [o.v(a) + (o.v(c) - o.v(a)) * (d - a.d) / (c.d - a.d)] : []; }, L0 = o.linje ? Math.max(fra, o.linje.fra) : 0, L1 = o.linje ? Math.min(til, o.linje.til) : 0, linje = L1 > L0 ? Array.from({ length: 49 }, (_, i) => { const d = L0 + (L1 - L0) * i / 48; return [d, o.linje.f(d)]; }) : [];
  const F = o.felt ? o.felt(fra - (til - fra) * x0 / (x1 - x0), til) : []; let alle = inne.map(o.v).concat(o.med, F.flatMap(q => [q[1], q[2]]), S2.flatMap(q => [...kant(q.l, fra), ...kant(q.l, til)]), linje.map(q => q[1])); if (!alle.length) alle = w.map(o.v);
  let lo = Math.min(...alle), hi = Math.max(...alle); const luft = Math.max(o.luft, (hi - lo) * (F.length && o.trang ? .05 : .14)), vidde = hi - lo + 2 * luft; lo = jevn(id + 'lo', Math.max(lo - luft, Math.min(lo, 0)), vidde); hi = jevn(id + 'hi', hi + luft, vidde);
  const Y = g => b - (g - lo) / (hi - lo) * h; for (const q of S2) { q.pk = q.l.map(e => [X(e.d), Y(o.v(e)), e]); q.k = q.pk.length > 1 ? kurve(q.pk) : null; }
  const pk = S2.flatMap(q => q.pk), naer = (s, m) => Math.min(60, ...S2.map(q => { if (!q.k || s < q.pk[0][0] - 8 || s > q.pk.at(-1)[0] + 8) return 60; const a = q.k.ved(s - 2) - m, c = q.k.ved(s + 2) - m; return a * c < 0 ? 0 : Math.min(Math.abs(a), Math.abs(c)); }));
  let s = F.length ? `<path class="uv-felt" d="${BL.normal.bane(F, X, Y)}"/>` : '';
  if (o.lys) { const a = Math.max(x0, X(o.lys[0])), z = Math.min(x1, X(o.lys[1])), l = 'lysbehandling'; if (z - a > 2) s += `<rect class="uv-lysfelt" x="${f2(a)}" y="${t - 8}" width="${f2(z - a)}" height="${h + 22}" rx="6"/>` + (z - a > bredde(l) + 10 ? tekst((a + z) / 2, b + 8, l) : ''); }
  let st = o.steg(hi - lo); if ((hi - lo) / st > 8) st = 10 ** Math.floor(Math.log10(hi - lo));
  const str = o.streker.map(l => ({ ...l, y: Math.round(Y(l.v)) + .5 }));
  if (o.ofte && nd <= 8.5) for (const d of S.D) if (d.a > fra + H && d.a < til - H) { const m = Math.round(X(d.a)) + .5; s += `<path class="uv-linje" d="M${m} ${t}V${b + 14}"/>`; }
  for (let v = Math.ceil(lo / st) * st; v < hi; v += st) { const y = Math.round(Y(v)) + .5; if (str.some(l => Math.abs(y - l.y) < 18)) { if (F.length && !str.some(l => l.tall)) s += tekst(W - gap, y + 4.5, o.tall(v), '', 'end'); continue; } s += `<path class="uv-linje" d="M${x0} ${y}H${x1}"/>` + tekst(W - gap, y + 4.5, o.tall(v), '', 'end'); }
  const av = inne.slice(1).map((e, i) => X(e.d) - X(inne[i].d)).sort((a, b) => a - b), tett = o.ofte && av.length > 5 ? av[av.length >> 1] : 99, r = tett < 5 ? 0 : Math.min(4.5, tett * .5);
  const K = S2.find(q => q.k), videre = pk.some(q => q[0] > x1 + 1); let kurver = '';
  s += `<defs><linearGradient id="uv-kant${id}" gradientUnits="userSpaceOnUse" x1="${x1}" x2="${x1 + 16}"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${videre ? 0 : 1}"/></linearGradient><mask id="uv-kantm${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${b + 40}"><rect width="${W}" height="${b + 40}" fill="url(#uv-kant${id})"/></mask>`;
  if (K && !F.length) { const a = K.pk[0][0], e = K.pk.at(-1)[0], inn = o.ofte && a > x0 + 2, d = e - a, v = Math.min(0, a);
    s += `<linearGradient id="uv-ton${id}" gradientUnits="userSpaceOnUse" x1="${f2(inn ? a : Math.max(a, e - 64))}" x2="${f2(e)}">${inn ? `<stop stop-color="#fff" stop-opacity="0"/><stop offset="${f2(Math.min(.3, 26 / d))}" stop-color="#fff"/><stop offset="${f2(Math.max(.4, 1 - 64 / d))}" stop-color="#fff"/>` : '<stop stop-color="#fff"/>'}<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="uv-tonm${id}" maskUnits="userSpaceOnUse" x="${f2(v)}" y="0" width="${f2(e - v)}" height="${b + 20}"><rect x="${f2(v)}" width="${f2(e - v)}" height="${b + 20}" fill="url(#uv-ton${id})"/></mask>`;
    kurver = `<path mask="url(#uv-tonm${id})" fill="url(#uv-flate)" d="${K.k.d}L${f2(e)} ${b + 14}L${f2(a)} ${b + 14}z"/>`; }
  s += '</defs>';
  const navn = (y, t, tatt = []) => { if (!N[t]) { const l = bredde(t) + 4; let best = null; for (const hogre of [1, 0]) for (const over of [1, 0]) { const a = hogre ? x1 - l : x0, m = over ? y - 9 : y + 11; let fri = 60; for (let s = a - 6; s <= a + l + 6; s += 4) fri = Math.min(fri, naer(s, m)); for (const q of tatt) fri = Math.min(fri, Math.abs(q - m)); if (!best || fri > best.fri + 6) best = { fri, a: hogre ? x1 : x0, dy: m - y, e: hogre ? 'end' : 'start' }; } N[t] = best; } return tekst(N[t].a, y + N[t].dy + 4.5, t, '', N[t].e); };
  const sone = (y, t, side) => { const m = side ? y - 9 : y + 11; if (!N[t]) { const l = bredde(t), fri = a => { if (pk.some(([px, py]) => px > a - 14 && px < a + l + 14 && Math.abs(py - m) < 16)) return false; for (let s = a - 8; s <= a + l + 8; s += 3) if (naer(s, m) < 13) return false; return true; }; N[t] = { a: [x1 - l, x0, ...Array.from({ length: Math.floor((x1 - x0 - l) / 12) }, (_, i) => x1 - l - 12 * (i + 1))].find(fri) }; } return N[t].a == null ? '' : tekst(N[t].a, m + 4.5, t, '', 'start'); };
  str.forEach((l, i) => { s += `<path class="${l.klasse}" d="M${x0} ${l.y}H${x1}"/>`; if (l.tall && str.some((m, j) => j > i && Math.abs(m.y - l.y) < 16)) return; s += (l.tall ? tekst(W - gap, l.y + 4.5, o.tall(l.v), '', 'end') : '') + (l.side == null ? navn(l.y, l.navn, str.filter(m => m !== l).map(m => m.y)) : sone(l.y, l.navn, l.side)); });
  if (linje.length) s += `<path class="uv-skjema" d="M${linje.map(q => `${f2(X(q[0]))} ${f2(Y(q[1]))}`).join('L')}"/>`;
  for (const q of S2) if (q.k) kurver += `<path class="uv-kurve${tett < 5 ? ' er-tett' : ''}${q.aapen && S2.length > 1 ? ' er-aapen' : ''}" d="${q.k.d}"/>`;
  if (kurver) s += `<g mask="url(#uv-kantm${id})">${kurver}</g>`;
  if (!inne.length && !S2.length) s += tekst((x0 + x1) / 2, t + h / 2, o.ingen);
  const siste = inne.at(-1), syn = B ? c => Math.max(0, Math.min(1, 1 + (c - x0) / gap, 1 + (x1 - c) / 14)) : () => 1; if (siste) s += `<circle cx="${f2(X(siste.d))}" cy="${f2(Y(o.v(siste)))}" r="46" fill="url(#uv-glo)"/>`;
  for (const e of B ? w : inne) { const cx = X(e.d), cy = Y(o.v(e)), sist = e === siste, v = syn(cx); if (!v) continue; if (inni(e)) P.push([cx, cy, e]); if (sist || r) s += `<circle class="uv-pkt${sist ? ' er-sist' : ''}${e.birth ? ' er-fodt' : ''}${o.aapen?.(e) ? ' er-aapen' : ''}"${svak(v)} cx="${f2(cx)}" cy="${f2(cy)}" r="${sist ? 7 : f2(r)}"/>`; if (e === x && !sist && inni(e)) s += `<circle class="uv-ringpaa" cx="${f2(cx)}" cy="${f2(cy)}" r="10"/>`; }
  const tatt = [], uke = nd <= 7.5, z = sisteDag();
  for (const d of navngitte(uke ? 1 : hopp(nd, (x1 - x0) / nd))) { const c = X(d.a + DAY / 2), t = dagord(d, uke), k = d === z ? 'er-idag' : '', l = bredde(t, k ? 600 : 500), xx = Math.max(x0 + l / 2, Math.min(x1 + 20 - l / 2, c)); if (c < x0 || c > x1 || tatt.some(q => Math.abs(q[0] - xx) < (q[1] + l) / 2 + (uke ? 5 : 9))) continue; tatt.push([xx, l]); s += tekst(xx, b + 32, t, k); }
  p.innerHTML = svg(W, b + 40, s); if (B) return;
  p.setAttribute('aria-valuemin', 1); p.setAttribute('aria-valuemax', w.length); p.setAttribute('aria-valuenow', Math.max(1, w.indexOf(x) + 1)); p.setAttribute('aria-valuetext', o.si || o.ingen);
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
  const t = el.querySelector('.uv-timer'); t.setAttribute('width', W); t.setAttribute('viewBox', `0 0 ${W} 24`); q('.uv-rnavn').textContent = S.bak > 0 ? spenn(D.at(-1).a, D[0].a) : D.length < 7 ? 'fra fødselen' : 'siste 7 dager';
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
  const W = R.W, d = S.uke.find(e => e.idag), xn = d ? Math.max(timeX(W, 0) + 6, Math.min(timeX(W, 24) - 4, timeX(W, time(Date.now(), d)))) : -99;
  q('.uv-timer').innerHTML = [0, 6, 12, 18, 24].map(h => { const x = timeX(W, h); return Math.abs(x - xn) < 24 ? '' : tekst(x, 17, String(h).padStart(2, '0')); }).join('') + (d ? tekst(xn, 17, 'nå', 'er-idag') : '');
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
const lagreRekke = l => { const i = l.indexOf('temp') + 1; ui.husRekke('bl-uv-rekke', l, VANLIG.filter(k => l.includes(k))); S.rekke = l.includes('prove') ? l : [...l.slice(0, i), 'prove', ...l.slice(i)]; ordne(); };
const rekkeark = () => { const med = k => k !== 'prove' || S.prover.length; ui.rekke({ id: 'uv-rekke', title: 'Rekkefølge', hint: 'Dra en rad dit du vil ha den. Rekkefølgen gjelder bare på denne telefonen.', rader: DELER, rekke: S.rekke.filter(med), vanlig: VANLIG.filter(med), lagre: lagreRekke }); };
const FLATE = '.uv-flate', nede = new Map(); let ramme = 0, dratt = 0, hjul = 0;
const flaten = t => { const f = t.closest?.(FLATE); return f && !t.closest('button,a') ? f.querySelector('.uv-plott,.uv-vplott') : null; };
const skala = (p, n) => { if (p.matches('.uv-plott')) { const g = rute(p.closest('[data-g]')._W, n); return { s: g.s, o: (g.b - g.s) / 2 }; } const { W, gap } = p._m; return { s: (W - 2 * gap - HOYRE) / Math.min(n, Math.max(2, liv())), o: gap }; };
const synlige = () => [...rot.querySelectorAll('.uv-plott,.uv-vplott')].filter(p => { const r = p.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; }).map(p => { const k = p.matches('.uv-plott') ? p.closest('[data-g]').dataset.g : slag(p); return p.matches('.uv-plott') ? () => tegn(k) : mk(k).vis; });
function begynn(p) { if (B?.maal) ferdig(); if (B) return; B = { p, n0: S.n, syn: synlige() }; rot.classList.add('er-flytt'); }
const be = () => { ramme ||= requestAnimationFrame(trygt(tegnRamme)); };
function tegnRamme() {
  ramme = 0; if (!B) return; B.uro = false;
  if (B.maal) { const u = Math.min(1, (performance.now() - B.t0) / B.T), e = 1 - (1 - u) ** 3; if (u >= 1) return ferdig(); for (const k of ['n', 'bak']) S[k] = B.fra[k] + (B.maal[k] - B.fra[k]) * e; B.uro = true; }
  const uro = B.uro; vindu(); for (const f of B.syn) f(); periode(); if (uro || B.uro) be();
}
function draFra(f) { Object.assign(B, { type: 'dra', x: f.x, bak: S.bak, s: skala(B.p, S.n).s, spor: [] }); }
function dra(x) {
  const l = liv(), hi = l - S.n, lo = Math.min(0, hi), v = B.bak + (x - B.x) / B.s, tungt = u => u / (1 + u / (S.n * .25));
  S.bak = v < lo ? lo - tungt(lo - v) : v > Math.max(lo, hi) ? Math.max(lo, hi) + tungt(v - Math.max(lo, hi)) : v; B.spor.push([performance.now(), S.bak]); if (B.spor.length > 8) B.spor.shift(); be();
}
function zoomTil(n, c, x) { const l = liv(), { s, o } = skala(B.p, n = Math.max(MINST, Math.min(Math.max(MINST, l, B.n0), n))); S.n = n; S.bak = n >= l ? l - n : Math.max(0, Math.min(l - n, 1 - n - c + (x - o) / s)); B.zoomet = true; be(); }
function dagPaa(x) { const l = Math.max(MINST, liv()); if (B.p.matches('.uv-vplott') && S.n > l) { S.n = l; S.bak = liv() - l; } const { s, o } = skala(B.p, S.n); return 1 - S.n - S.bak + (x - o) / s; }
const mellomrom = () => { const [a, b] = nede.values(), v = B.p.getBoundingClientRect().left; return [Math.max(40, Math.hypot(a.x - b.x, a.y - b.y)), (a.x + b.x) / 2 - v]; };
function zoomFra() { const [d, x] = mellomrom(), c = dagPaa(x); Object.assign(B, { type: 'zoom', d, c, n: S.n }); }
function iRo(bak = S.bak) {
  const l = liv(), n = Math.round(S.n); if (B?.zoomet && n !== B.n0) S.hele = n >= l;
  const fra = { n: S.n, bak: S.bak }, n1 = S.hele ? Math.max(MINST, l) : Math.max(MINST, n), maal = { n: n1, bak: n1 >= l ? l - n1 : Math.max(0, Math.min(l - n1, Math.round(bak))) }, langt = Math.abs(maal.bak - fra.bak);
  if (!B) begynn(null); Object.assign(B, { type: '', maal, fra, t0: performance.now(), T: Math.min(440, 200 + 60 * langt) });
  if (ui.rolig() || langt > 2 * n1 || langt < .01 && Math.abs(n1 - fra.n) < .01) ferdig(); else be();
}
function ferdig() {
  cancelAnimationFrame(ramme); ramme = 0; const p = B?.p, y = p?.getBoundingClientRect().top; if (B?.maal) Object.assign(S, B.maal); B = null; svikt = false; rot.classList.remove('er-flytt'); alt();
  if (p?.isConnected) { const d = p.getBoundingClientRect().top - y; if (Math.abs(d) > .5) scrollBy({ top: d, behavior: 'instant' }); }
}
function slippTak(f) {
  if (!B || B.maal) return; if (nede.size > 1) return zoomFra(); if (nede.size) return draFra([...nede.values()][0]);
  let bak = S.bak; dratt = Date.now(); if (!S.provd) { S.provd = true; try { localStorage.setItem('bl-uv-skjov', '1'); } catch {} }
  if (B.type === 'dra' && f && !ui.rolig()) { const t = performance.now(), l = B.spor.filter(q => t - q[0] < 90), [a, z] = [l[0], l.at(-1)]; if (l.length > 1 && z[0] > a[0]) bak += (z[1] - a[1]) / (z[0] - a[0]) * 170; }
  iRo(bak);
}
const bla = v => { if (B) ferdig(); iRo(S.bak - v * S.n); };
const tilIdag = () => { if (B) ferdig(); iRo(0); };
function bevegelser() {
  rot.addEventListener('pointerdown', trygt(e => {
    if (e.isPrimary) { nede.clear(); dratt = B ? Date.now() : 0; if (B) ferdig(); } if (e.button) return;
    const p = flaten(e.target); if (!p && !nede.size) return; nede.set(e.pointerId, { p, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (nede.size === 2 && !B?.maal) { begynn([...nede.values()].find(f => f.p).p); zoomFra(); }
  }));
  rot.addEventListener('pointermove', trygt(e => {
    const f = nede.get(e.pointerId); if (!f) return; if (e.pointerType === 'mouse' && !e.buttons) { nede.delete(e.pointerId); slippTak(); return; } f.x = e.clientX; f.y = e.clientY;
    if (B?.type === 'zoom') { const [d, x] = mellomrom(); zoomTil(B.n * B.d / d, B.c, x); return; }
    if (!B) { const dx = Math.abs(f.x - f.x0), dy = Math.abs(f.y - f.y0); if (f.loddrett || Math.max(dx, dy) < 7) return; if (dy > dx) { f.loddrett = true; return; } begynn(f.p); try { f.p.setPointerCapture(e.pointerId); } catch {} draFra(f); }
    if (B.type === 'dra') dra(f.x);
  }));
  for (const n of ['pointerup', 'pointercancel']) rot.addEventListener(n, trygt(e => { if (nede.delete(e.pointerId)) slippTak(n === 'pointerup'); }));
  for (const n of ['touchstart', 'touchmove']) rot.addEventListener(n, e => { if (B && B.type && e.cancelable) e.preventDefault(); }, { passive: false });
  rot.addEventListener('gesturestart', e => { if (e.target.closest?.(FLATE)) e.preventDefault(); });
  rot.addEventListener('wheel', trygt(e => {
    const p = e.ctrlKey && flaten(e.target); if (!p) return; e.preventDefault(); begynn(p); if (B.type && B.type !== 'hjul') return; B.type = 'hjul'; const x = e.clientX - B.p.getBoundingClientRect().left, c = dagPaa(x);
    zoomTil(S.n * Math.exp(Math.max(-30, Math.min(30, e.deltaY)) * .01), c, x); clearTimeout(hjul); hjul = setTimeout(trygt(() => { if (B?.type === 'hjul') slippTak(); }), 180);
  }), { passive: false });
  document.addEventListener('visibilitychange', trygt(() => { if (document.hidden && B) { nede.clear(); if (B.maal) ferdig(); else iRo(); } }));
}
const aapen = () => ui.fane === 'utvikling';
let jobb = false, svikt = false; const mangler = t => BL.live && BL.fraDag > forste() && t <= BL.fraDag;
async function hent(t) {
  if (jobb) return; jobb = true; let fra;
  try { do { fra = BL.fraDag; await BL.eldre(); } while (mangler(t) && BL.fraDag < fra); } catch (e) { console.error(e); }
  jobb = false; svikt = mangler(t); alt();
}
function alt() {
  if (!aapen() || B) return;
  klem(); vindu(); S.anker = sisteDag().j; S.uke = dager(7, Math.max(0, S.bak)).filter(finnes).reverse(); S.alle = dager(BL.fraDag > forste() ? Math.round((BL.dag0() - BL.fraDag) / DAY) + 1 : liv(), 0).filter(d => d.r);
  if (S.valg && !S.D.some(d => d.k === S.valg && !d.frem)) S.valg = null;
  const venter = !BL.live && !BL.L.length, tom = !venter && !BL.L.some(e => ['mat', 'bleie', 'pump', 'sovn'].includes(e.k));
  S.prover = venter ? [] : trygt(proverne)() || []; const pr = q('[data-bit=prove]'); pr.hidden = !S.prover.length; sett(pr, S.prover.map((r, i) => kurvedel('p' + i, esc(r.slag), esc(r.navn), 'uv-prove', 'måling', i ? '' : nyKnapp('prove', 'Ny prøve'))).join(''));
  for (const k in S.pkt) if (S.pkt[k] != null && !mk(k).liste().some(e => nk(e) === S.pkt[k] && inni(e))) S.pkt[k] = null;
  const henter = /^Henter/.test(BL.mangler); rot.classList.toggle('er-venter', venter && henter); rot.classList.toggle('er-uten', venter && !henter); S.uten = tom || venter; for (const k of DAGLIG) q(`[data-bit=${k}]`).hidden = S.uten; q('.uv-flytt').hidden = venter; const t = q('.uv-tom'); t.hidden = !tom;
  sett(t, `<div class="empty">${ui.bilde('star')}<p><b>Her kommer dagene til babyen</b>Når dere fører mat, bleier, pumping og søvn, vokser det frem en søyle for hver dag.</p></div>`);
  periode(); if (!venter) { trygt(vekt)(); trygt(temp)(); for (const r of S.prover) trygt(prove)(r.slag); } if (!tom && !venter) { for (const k in G) tegn(k); rytme(); } S.ark?.();
  const eldst = S.bak > 0 ? BL.dag0(-S.n, S.D[0].a) : S.D[0].a; if (!venter && mangler(eldst) && !svikt) hent(eldst);
}
function velg(k) { const d = k && S.D.find(x => x.k === k); S.valg = d && d !== sisteDag() ? k : null; for (const g in G) vis(g); }
function dagVed(p, x) { const { g } = p.closest('[data-g]')._g, r = p.getBoundingClientRect(), d = S.D[Math.max(0, Math.min(sisteDag().i, Math.round((x - r.left - g.b / 2) / g.s + g.x0)))]; return d && !(d.for && d.tom) ? d : null; }
function merk(k, id) { if ((S.pkt[k] ?? null) === id) return; S.pkt[k] = id; mk(k).vis(); }
const slipp = uten => { for (const k in S.pkt) if (k !== uten) merk(k, null); };
function punktVed(p, x, y) { const r = p.getBoundingClientRect(), a = q => Math.abs(q[0] - x + r.left) + Math.abs(q[1] - y + r.top) * .05; return V[slag(p)]?.reduce((m, q) => !m || a(q) <= a(m) ? q : m, null)?.[2]; }
function trykk(p, x, y) {
  if (p.matches('.uv-vplott')) { const k = slag(p), e = punktVed(p, x, y); if (e) merk(k, S.pkt[k] === nk(e) || e === V[k].at(-1)[2] ? null : nk(e)); return; }
  const d = dagVed(p, x); if (d) velg(d.k === S.valg ? null : d.k);
}
function visDag(t) { const j = Math.round((BL.sod(t) - BL.dag0()) / DAY), v = 1 - S.n - S.bak; if (j >= v && j <= -S.bak) return false; S.bak = j < v ? 1 - S.n - j : -j; alt(); return true; }
const trygt = f => (...a) => { try { return f(...a); } catch (e) { console.error(e); } };
function koble() {
  bevegelser();
  rot.addEventListener('change', trygt(e => { if (e.target.name !== 'uv-n') return; if (B) ferdig(); const v = e.target.value; S.hele = v === 'alt'; if (!S.hele) S.n = +v; try { localStorage.setItem('bl-uv-dager', v); } catch {} S.valg = null; svikt = false; alt(); }));
  rot.addEventListener('click', () => {});
  document.addEventListener('click', trygt(e => {
    if (!aapen()) return; const b = e.target.closest('[data-uv]'), p = e.target.closest('.uv-plott,.uv-vplott[role=slider]');
    if (Date.now() - dratt < 350 && e.target.closest(FLATE)) return;
    if (p) { trykk(p, e.clientX, e.clientY); if (p.matches('.uv-vplott')) { velg(null); slipp(slag(p)); } else slipp(); return; }
    if (S.valg) velg(null); slipp();
    if (b && rot.contains(b)) ({ kopier: () => BL.rapport ? BL.rapport.vistekst('sju') : oppsummering(), dag: () => dagsark(b.dataset.dag), rekke: rekkeark, bla: () => bla(+b.dataset.v), idag: () => { tilIdag(); if (!e.detail) q('.uv-bla .rbtn').focus({ preventScroll: true }); } })[b.dataset.uv]?.();
  }));
  rot.addEventListener('keydown', trygt(e => {
    const p = e.target.closest('.uv-plott,.uv-vplott[role=slider]'), s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -1e3, End: 1e3, Escape: 0 }[e.key]; if (!p || s == null) return; e.preventDefault(); if (B) ferdig();
    if (!s) { S.valg = null; S.pkt = {}; S.bak = 0; alt(); return; }
    if (p.matches('.uv-vplott')) { const k = slag(p), w = mk(k).liste(), x = w[Math.max(0, Math.min(w.length - 1, w.indexOf(valgtI(k, w)) + s))]; if (!x) return; S.pkt[k] = x === w.filter(inni).at(-1) ? null : nk(x); if (!visDag(x.d)) mk(k).vis(); return; }
    velg(S.D[Math.max(S.D.findIndex(finnes), Math.min(sisteDag().i, valgt().i + s))].k);
  }));
  BL.on('render', alt);
  BL.on('tab', n => { if (n === 'utvikling') alt(); else { nede.clear(); cancelAnimationFrame(ramme); ramme = 0; B = null; rot.classList.remove('er-flytt'); S.valg = null; S.pkt = {}; S.bak = 0; } });
  BL.on('tick', () => { if (!aapen() || B || !S.uke.length || !R.W || S.uten) return; const d = iDag(), i = S.uke.findIndex(x => x.idag); if (!d || i < 0) return; if (BL.sovn.aktiv()) { const s = BL.sovn.total(d.a, Date.now()); d.s = S.uke[i].s = s; d.tom = S.uke[i].tom = false; tegn('sovn'); S.ark?.(); } rad(S.uke[i], i); naa(); });
  BL.on('tick', trygt(() => { if (aapen() && !B && S.D.length && (BL.live || BL.L.length)) temp(); }));
  let b = 0; new ResizeObserver(trygt(() => { const w = rot.clientWidth; if (w && w !== b) { b = w; alt(); } })).observe(rot);
  document.fonts?.ready.then(trygt(alt));
}
try { bygg(); koble(); alt(); } catch (e) { console.error(e); }
})();
