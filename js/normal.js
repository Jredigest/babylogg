(() => {
'use strict';
const BL = window.BL, DAY = 864e5, KJONN = '', LAGER = 'bl-normal';
const UKER = Array.from({ length: 38 }, (_, i) => 27 + i), DAGER = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,21,28,35,42,49,56,63,70,77,84,91,122,152,183,213,244,274,304,335,365,396,426,457,487,517,548,578,609,639,670,700,730];
const IG = { j: [[410,520,640,770,910,1060,1220,1380,1550,1720,1890,2060,2230,2410,2580,2750,2910,3080,3240,3400,3550,3700,3850,3990,4130,4260,4400,4520,4640,4760,4880,4990,5100,5200,5300,5400,5490,5580],[910,1100,1300,1520,1750,1990,2240,2500,2760,3020,3290,3550,3820,4080,4340,4600,4850,5110,5350,5600,5830,6060,6290,6510,6730,6940,7140,7340,7540,7730,7910,8090,8260,8430,8590,8750,8900,9050]],
  g: [[450,570,700,850,1000,1170,1340,1510,1700,1880,2070,2260,2450,2640,2820,3010,3190,3370,3550,3720,3890,4060,4220,4370,4520,4670,4810,4950,5090,5220,5340,5470,5580,5700,5810,5920,6020,6120],[990,1200,1430,1670,1920,2180,2460,2740,3020,3310,3600,3890,4180,4470,4760,5040,5320,5590,5860,6130,6390,6640,6890,7130,7370,7600,7830,8040,8260,8460,8660,8860,9050,9230,9410,9580,9750,9910]] };
const WHO = { j: [[2440,2398,2408,2424,2443,2464,2487,2510,2535,2561,2587,2615,2643,2672,2702,2923,3142,3350,3544,3724,3893,4051,4200,4341,4474,4600,5091,5481,5816,6094,6346,6565,6766,6960,7140,7321,7492,7668,7835,8002,8173,8337,8505,8668,8835,8997,9159],[4166,4155,4181,4212,4245,4279,4315,4352,4389,4428,4467,4508,4550,4593,4637,4962,5283,5585,5866,6127,6370,6598,6814,7018,7211,7395,8118,8697,9204,9635,10036,10389,10717,11036,11331,11625,11903,12184,12453,12719,12993,13257,13530,13795,14070,14337,14607]],
  g: [[2507,2485,2501,2523,2547,2573,2600,2628,2656,2686,2717,2748,2781,2814,2849,3105,3362,3608,3838,4053,4254,4442,4618,4784,4939,5086,5644,6076,6443,6742,7009,7240,7452,7656,7844,8029,8203,8378,8543,8706,8871,9028,9189,9343,9501,9652,9802],[4350,4324,4350,4382,4418,4456,4495,4535,4577,4619,4663,4708,4755,4804,4854,5223,5589,5934,6252,6545,6816,7066,7298,7515,7718,7909,8639,9220,9730,10160,10556,10903,11225,11539,11830,12121,12396,12675,12942,13206,13478,13739,14009,14270,14541,14803,15065]] };
const mellom = (xs, v, x) => { let i = 1; while (xs[i] < x) i++; return v[i - 1] + (v[i] - v[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); };
const barnet = () => { const f = BL.I.fodt ? +BL.D(BL.I.fodt) : NaN, s = BL.svang(); return isNaN(f) ? null : { f, uke: s && s.dager < 259 ? s.dager : 0, k: BL.I.kjonn || KJONN }; };
function ved(d, b) {
  const a = (d - b.f) / DAY, u = (b.uke + a) / 7, ig = b.uke && u <= 64, xs = ig ? UKER : DAGER, x = ig ? u : b.uke ? b.uke + a - 280 : a; if (a < 0 || x < xs[0] || x > xs.at(-1)) return null;
  const T = ig ? IG : WHO, l = T[b.k] ? [T[b.k]] : [T.j, T.g]; return [Math.min(...l.map(t => mellom(xs, t[0], x))), Math.max(...l.map(t => mellom(xs, t[1], x)))];
}
function vekt(a, b, n = 40, alltid) { const x = barnet(), l = []; if (!x || !(b > (a = Math.max(a, x.f))) || !(alltid || paa())) return l; for (let i = 0; i <= n; i++) { const d = a + (b - a) * i / n, v = ved(d, x); if (v) l.push([d, ...v]); } return l.length > 1 ? l : []; }
const r1 = v => Math.round(v * 10) / 10, bane = (l, X, Y) => l.length ? `M${l.map(q => `${r1(X(q[0]))} ${r1(Y(q[2]))}`).join('L')}L${l.toReversed().map(q => `${r1(X(q[0]))} ${r1(Y(q[1]))}`).join('L')}z` : '';
let av = false; try { av = localStorage.getItem(LAGER) === '0'; } catch {}
const paa = () => !av;
const hvem = () => { const b = barnet(), k = { j: 'jenter', g: 'gutter' }[b?.k] || 'barn'; return b?.uke ? `${k} født for tidlig` : k; };
const navn = () => barnet()?.uke ? 'Normalkurve, født for tidlig' : `Normalkurve for ${hvem()}`, fot = () => { const b = barnet(); return `Det lyse feltet er normalkurven: ${b?.k ? '' : 'minst '}94 av 100 friske ${hvem()} ligger der (${b?.uke ? (b.uke + (Date.now() - b.f) / DAY) / 7 <= 64 ? 'INTERGROWTH-21st' : 'WHO, korrigert alder' : 'WHO'}).${b?.k ? '' : ` Velg jente eller gutt under «${BL.omArket()}», så blir feltet mer nøyaktig.`}${BL.tvil ? ' Kurven bygger på barn født alene, ikke på tvillinger.' : ''}`; };
const knapp = () => `<button type="button" class="nk" data-normal aria-pressed="${paa()}"><i></i><span>${navn()}</span><b>${paa() ? 'Skjul' : 'Vis'}</b></button>`;
document.addEventListener('click', e => { const k = e.target.closest?.('[data-normal]'); if (!k) return; const i = k.closest('#sheet') ? '#sheet ' : ''; av = !av; try { if (av) localStorage.setItem(LAGER, '0'); else localStorage.removeItem(LAGER); } catch {} BL.fire('render'); document.querySelector(i + '[data-normal]')?.focus({ preventScroll: true }); });
BL.normal = { vekt, bane, paa, navn, fot, knapp };
})();
