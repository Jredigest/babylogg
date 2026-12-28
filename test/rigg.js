/* Åpner nettappen med en oppdiktet logg og fast klokke. Bare oppdiktede navn og tall.
   const { aapne, tvilling, alene, ett } = require('./rigg');
   const r = await aapne({ logg: tvilling(), bredde: 390 }); await r.ev(() => BL.ui.tab('rapport')); await r.p.screenshot({ path }); console.log(r.feil); await r.slutt(); */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { chromium } = require('playwright');
const APP = path.resolve(process.env.ROT || path.join(__dirname, '..'));
/* bilder og andre filer testene lager, legges her, aldri i test/ */
const UT = path.join(os.tmpdir(), 'babylogg-test'); fs.mkdirSync(UT, { recursive: true });
const MT = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const NAA = '2027-02-10T18:40', naaMs = Date.parse(NAA + ':00+01:00'), T = m => new Date(naaMs + 36e5 - m * 6e4).toISOString().slice(0, 16);
const B = { 1: { navn: 'Ella', kjonn: 'j', fvekt: 2610, sist: 185, ml: 55, v: [2480, 2560, 2690, 2860], fodt: '2027-01-25T10:04', start: '00:15', mlm: 60 }, 2: { navn: 'Jonas', kjonn: 'g', fvekt: 2840, sist: 105, ml: 60, v: [2690, 2790, 2940, 3120], fodt: '2027-01-25T10:11', start: '01:30', mlm: 65 } };
/* radene til ett barn, uten merke */
function rader(n) {
  const b = B[n], o = {}; let i = 0; const ny = (r, c = 'log') => { o[`${c}/r${n}x${i++}`] = { av: i % 2 ? 'Mamma' : 'Pappa', ...r }; };
  for (let k = 0; k < 128; k++) { const t = b.sist + k * 180 + [0, 12, -9, 6, -14][k % 5]; if (t > 16 * 1440 + 400) break;
    if (k % 6 === 4) ny({ k: 'mat', mate: 'bryst', min: 18 + n, mv: 10 + n, mh: 8, t: T(t) }); else if (k % 5 === 3) ny({ k: 'mat', mate: 'flaske', ml: b.ml, inn: 'mix', mm: 20 + n, pl: b.mlm, t: T(t) }); else ny({ k: 'mat', mate: 'flaske', ml: b.ml - (k % 3 ? 5 : 0), inn: k % 2 ? 'mm' : 'mme', pl: b.mlm, t: T(t) });
    ny({ k: 'bleie', v: true, a: k % 3 === n % 3, ...(k % 3 === n % 3 ? { farge: 'gul' } : {}), t: T(Math.max(8, t - 95)) }); if (k) ny({ k: 'sovn', t: T(t - 40), slutt: T(Math.max(t - 150 - (k % 3) * 9, 40 * n)) }); }
  [14, 10, 6, 1].forEach((d, j) => ny({ g: b.v[j], t: T(d * 1440 - 300) }, 'vekt')); [3, 2, 1].forEach(d => ny({ k: 'temp', c: 36.7 + n / 10 + d / 10, t: T(d * 1440 + 70 * n) }));
  ny({ k: 'notat', txt: n === 1 ? 'Gulpet litt etter maten' : 'Sov godt i vognen', t: T(700 + n * 30) }); ny({ k: 'prove', hva: 'bili', v: 140 + 20 * n, maate: 'hud', t: T(9 * 1440 + n) }); ny({ k: 'dr', hva: 'dvit', t: T(1440 + 300 + n) });
  ny({ k: 'an', navn: n === 1 ? 'Kontroll av hoften' : 'Hørselstest', t: T(-3 * 1440 - n * 60) }, 'avtaler'); ny({ txt: n === 1 ? 'Er det vanlig å hikke så mye?' : 'Når kan han bade?', ok: false, t: T(2 * 1440 + n) }, 'sporsmal'); return o;
}
const felt = (n, navn) => { const { fodt, fvekt, kjonn, start, mlm } = B[n]; return { navn, fodt, fvekt, kjonn, hver: 3, start, mlm, ern: n === 1 ? 'mm' : 'mme' }; }, FELLES = { termin: '2027-02-14' };
/* begge barna i én logg: rader fra Jonas har barn:'2' */
const tvilling = ({ navn = ['Ella', 'Jonas'], barn } = {}) => ({ ...rader(1), ...Object.fromEntries(Object.entries(rader(2)).map(([k, r]) => [k, { ...r, barn: '2' }])), 'innstillinger/barn': { ...FELLES, antall: 2, ...felt(1, navn[0]), ...Object.fromEntries(Object.entries(felt(2, navn[1])).map(([k, v]) => [k + '2', v])), ...barn } });
/* det samme barnet alene i en vanlig logg med ett barn */
const alene = (n, navn = B[n].navn) => ({ ...rader(n), 'innstillinger/barn': { ...FELLES, ...felt(n, navn) } });
const ett = () => alene(1);
async function aapne({ rot = APP, logg = tvilling(), bredde = 390, hoyde = 844, skala = 1, naa = NAA, hvem = 'Mamma', lokal = {}, topp = 47, bunn = 34, hash = '' } = {}) {
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split(/[?#]/)[0]); if (!p.startsWith('/babylogg/')) { r.writeHead(404); return r.end(); } p = path.join(rot, p.slice(9)); if (p.endsWith('/')) p += 'index.html'; if (!path.extname(p)) p += '.html'; if (!p.startsWith(rot) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise(f => s.listen(0, f));
  const url = `http://localhost:${s.address().port}/babylogg/`, b = await chromium.launch(), feil = [], c = await b.newContext({ viewport: { width: bredde, height: hoyde }, deviceScaleFactor: skala, isMobile: true, hasTouch: true, locale: 'nb-NO', timezoneId: 'Europe/Oslo', reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage();
  p.on('pageerror', e => feil.push('feil: ' + e.message)); p.on('console', m => m.type() === 'error' && feil.push('konsoll: ' + m.text())); p.on('requestfailed', q => feil.push('mangler: ' + q.url()));
  if (naa) await p.clock.setFixedTime(new Date(naa + ':00+01:00')); const cd = await c.newCDPSession(p); await cd.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: topp, topMax: topp, bottom: bunn, bottomMax: bunn, left: 0, leftMax: 0, right: 0, rightMax: 0 } }).catch(() => {});
  await p.goto(url + 'font/OFL.txt'); await p.evaluate(([l, h, x]) => new Promise((ok, nei) => { if (h) localStorage.setItem('bl-hvem', h); for (const k in x) localStorage.setItem(k, x[k]); const q = indexedDB.open('babylogg-local', 1); q.onupgradeneeded = () => q.result.createObjectStore('records', { keyPath: 'path' }); q.onerror = () => nei(q.error); q.onsuccess = () => { const t = q.result.transaction('records', 'readwrite'), st = t.objectStore('records'); for (const [path, data] of Object.entries(l)) st.put({ path, data }); t.oncomplete = () => { q.result.close(); ok(); }; }; }), [logg, hvem, lokal]);
  await p.goto(url + hash); await p.waitForFunction(() => window.BL?.live && (BL.L.length || BL.I.navn || true), null, { timeout: 15000 }).catch(() => feil.push('ikke live')); await p.waitForTimeout(450); feil.splice(0, feil.length, ...feil.filter(f => !/OFL|favicon/.test(f)));
  const ev = (f, a) => p.evaluate(f, a);
  /* hele loggen slik den ligger i lageret, og klokken frem i tid */
  const lager = () => ev(() => new Promise(ok => { const q = indexedDB.open('babylogg-local', 1); q.onsuccess = () => { const r = q.result.transaction('records').objectStore('records').getAll(); r.onsuccess = () => { q.result.close(); ok(Object.fromEntries(r.result.map(x => [x.path, x.data]))); }; }; }));
  const klokke = m => p.clock.setFixedTime(new Date(Date.parse((naa || NAA) + ':00+01:00') + m * 6e4));
  /* det som stikker utenfor skjermen, for små knapper og tekst under 13 px */
  const trangt = (rot = 'body') => ev(rot => { const W = innerWidth, ut = [], syn = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > .05 && r; }, h = e => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).replace(/ /g, '.')} «${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}»`;
    if (document.documentElement.scrollWidth > W + 1) ut.push(`siden er ${document.documentElement.scrollWidth} px bred på ${W}`);
    for (const e of document.querySelectorAll(`${rot} button, ${rot} a, ${rot} .seg label`)) { const r = syn(e); if (!r || e.closest('.vh,[inert],.sky')) continue; if (r.right > W + 1 || r.left < -1) if (!e.closest('.chips,.hj-sugs,.hj-sg-rad,.uk-rad,.hj-kbytt')) ut.push('utenfor: ' + h(e)); if (r.height < 43.5 && !e.closest('p,li>span,.toast') && !/tab\b/.test(e.className)) ut.push(`lav (${r.height.toFixed(0)}): ` + h(e)); }
    for (const e of document.querySelectorAll(`${rot} .tv-linje *, ${rot} .tv-velg *, ${rot} [class*=tv-]`)) { const r = syn(e); if (!r) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && f < 13 && !e.matches('.tv-i,.tv-i *')) ut.push(`liten tekst (${f}): ` + h(e)); }
    return ut; }, rot);
  return { p, c, b, ev, feil, url, lager, klokke, trangt, slutt: async () => { await b.close(); s.closeAllConnections?.(); s.close(); } };
}
/* hvor to stykker HTML er ulike: en liste med «ventet → kom», ett sted av gangen */
function ulikheter(a, b) {
  const x = String(a).split(/(?=<)/), y = String(b).split(/(?=<)/); let i = 0, j = x.length, k = y.length; while (i < j && i < k && x[i] === y[i]) i++; while (j > i && k > i && x[j - 1] === y[k - 1]) { j--; k--; }
  const A = x.slice(i, j), B = y.slice(i, k), kort = s => s.replace(/\s+/g, ' ').trim().slice(0, 220), ett = () => [`ventet «${kort(A.join(''))}», kom «${kort(B.join(''))}»`];
  if (!A.length && !B.length) return []; if (A.length * B.length > 4e6) return ett();
  const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1)); for (let p = A.length - 1; p >= 0; p--) for (let q = B.length - 1; q >= 0; q--) L[p][q] = A[p] === B[q] ? L[p + 1][q + 1] + 1 : Math.max(L[p + 1][q], L[p][q + 1]);
  const ut = []; let p = 0, q = 0, v = [], n = []; const toem = () => { if (v.length || n.length) ut.push(`ventet «${kort(v.join(''))}», kom «${kort(n.join(''))}»`); v = []; n = []; };
  while (p < A.length || q < B.length) if (p < A.length && q < B.length && A[p] === B[q]) { toem(); p++; q++; } else if (q >= B.length || p < A.length && L[p + 1][q] >= L[p][q + 1]) v.push(A[p++]); else n.push(B[q++]);
  toem(); return ut;
}
/* samler like avvik fra mange skjermbilder, så hvert avvik står ett sted */
function avviksliste() {
  const alle = new Map();
  return { legg: (skjerm, a, b) => ulikheter(a, b).map(u => { let x = alle.get(u); if (!x) alle.set(u, x = { nr: alle.size + 1, hvor: new Set() }); x.hvor.add(skjerm); return x.nr; }),
    skriv: () => { for (const [u, x] of alle) console.log(`avvik ${x.nr} (${x.hvor.size} steder, først i ${[...x.hvor].slice(0, 3).join(', ')}): ${u}`); }, antall: () => alle.size };
}
module.exports = { ulikheter, avviksliste, aapne, tvilling, alene, ett, rader, felt, B, T, NAA, APP, UT };
