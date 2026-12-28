(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { esc, DAY, M } = BL, ikon = ui.ikon, NB = '\u00a0', OPPF = ['oppføring', 'oppføringer'];
const sov = t => new Promise(f => setTimeout(f, t)), tall = n => Number(n).toLocaleString('nb-NO'), fl = (n, [en, to]) => tall(n) + NB + (n === 1 ? en : to), ramse = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' og ' + l.at(-1), tom = v => v == null || v === '';
const har = (o, k) => Object.hasOwn(o || {}, k), erObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const hentL = k => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } }, huskL = (k, v) => { try { localStorage.setItem(k, String(v)); } catch {} };
const dag = t => BL.dato(t, new Date(t).getFullYear() === new Date().getFullYear() ? undefined : { day: 'numeric', month: 'long', year: 'numeric' });
const naar = t => (BL.sod(t) === BL.dag0() ? 'i dag ' + BL.nar(t) : BL.sod(t) === BL.dag0(-1) ? BL.nar(t) : dag(t)).replace(/kl\. /, 'kl.' + NB);
const sist = () => { const a = BL.ms(BL.raa.kopi), t = Math.max(isFinite(a) ? a : 0, hentL('bl-kp-sist')); return t && t < Date.now() + DAY ? t : 0; };
const eldste = () => Math.min(Infinity, ...[BL.alt.L.at(-1), BL.alt.W.at(-1)].map(r => r ? +BL.D(r.t) : NaN).filter(isFinite));
const ikkeNaa = () => { const t = hentL('bl-kp-nei'); return t > Date.now() - 7 * DAY && t < Date.now() + DAY; };
const GAAR = 'bl-kp-gaar', avbrutt = () => hentL(GAAR) > 0 && !S?.gaar, glemL = k => { try { localStorage.removeItem(k); } catch {} };
const kortet = (t, p, k) => `<section class="card kp-kort" aria-labelledby="kp-kort-t"><h2 id="kp-kort-t">${t}</h2><p>${p}</p><div class="kp-par"><button type="button" class="btn btn--line" data-logg="kopi">${k}</button><button type="button" class="btn btn--quiet" data-kp-nei>Ikke nå</button></div></section>`;
const HALVT = 'Det stoppet før alt var lagt tilbake fra kopien. Velg den samme kopien en gang til, så tas bare resten.';
function kort() {
  if (BL.live && avbrutt()) return kortet('Kopien er ikke lagt helt tilbake', HALVT, 'Fortsett');
  if (!BL.live || ikkeNaa()) return ''; const s = sist(), naa = Date.now(); if (s ? naa - s <= 30 * DAY : !(naa - eldste() > 7 * DAY)) return '';
  return kortet('Ta en kopi av loggen', `${s ? `Sist lagret ${esc(dag(s))}. ` : ''}Ta jevnlig en sikkerhetskopi av loggen, så kan dere flytte den til en annen telefon.`, 'Lagre en kopi');
}
document.addEventListener('click', e => { if (!e.target.closest?.('[data-kp-nei]')) return; if (avbrutt()) glemL(GAAR); else huskL('bl-kp-nei', Date.now()); BL.fire('render'); });
const K = { vis: 'start', st: 'lager', fil: null, si: '', feil: '', lagret: null, lagrer: 0, leser: false, lim: '', limApen: false, sperret: null, utenFil: false, byttet: -1e9 };
let S = null, el = null, lager = null, ventT, dl, dlT = 0;
const hentDl = () => { dl = window.BabyloggFil || null; dlT = Date.now() - 9000; };
const filMulig = () => K.utenFil ? false : dl ? true : dl === null || Date.now() - dlT > 8000 ? false : undefined;
const merke = () => { const { kopi, ...i } = BL.raa, s = JSON.stringify([BL.alt.L, BL.alt.W, BL.alt.A, BL.alt.Q, BL.T, i]); let h = s.length; for (let n = 0; n < s.length; n++) h = (h * 31 + s.charCodeAt(n)) | 0; return h; };
const fersk = () => K.st === 'klar' && !!K.fil && Date.now() - K.fil.laget < 5 * M && K.fil.merke === merke();
const hel = alt => [['log', BL.alt.L], ['vekt', BL.alt.W], ['avtaler', BL.alt.A], ['sporsmal', BL.alt.Q], ['tips', BL.T], ['papirer', BL.P]].every(([c, l]) => l.every(r => har(alt[c], r.id)));
async function lagKopi() {
  const m = merke(), laget = Date.now(); let alt = await BL.hentAlt();
  if (!hel(alt)) { await sov(1500); alt = await BL.hentAlt(); if (!hel(alt)) throw { code: 'ulik' }; }
  if (BL.SAMLINGER.some(c => !erObj(alt[c]))) throw { code: 'ulik' };
  const data = { babyloggen: { versjon: BL.VERSJON, laget: BL.loc(laget) } }; for (const c of BL.SAMLINGER) data[c] = alt[c];
  const tekst = JSON.stringify(data, null, 2), les = JSON.parse(tekst); if (BL.SAMLINGER.some(c => Object.keys(les[c]).length !== Object.keys(alt[c]).length)) throw { code: 'ulik' };
  return { tekst, navn: `babyloggen-${BL.loc(laget).slice(0, 10)}.json`, n: BL.SAMLINGER.reduce((n, c) => n + (c === 'innstillinger' ? 0 : Object.keys(alt[c]).length), 0), venter: BL.venter, laget, merke: m };
}
function lag() {
  clearTimeout(ventT); K.fil = null; K.st = 'lager'; if (lager) return; if (!BL.db || !BL.live) return tegn();
  tegn(); lager = lagKopi().then(f => { K.fil = f; K.st = 'klar'; }, () => { K.fil = null; K.st = 'feil'; K.feilet = merke(); }).then(() => { lager = null; tegn(); holdFersk(); });
}
function holdFersk() {
  if (!el || K.vis !== 'start' || K.lagrer || K.lagret || lager) return;
  if (K.st === 'lager' || K.st === 'feil' && K.feilet !== merke()) { if (BL.db && BL.live) { clearTimeout(ventT); ventT = setTimeout(lag, 300); } }
  else if (K.st === 'klar' && !fersk()) { K.fil = null; K.st = 'lager'; tegn(); clearTimeout(ventT); ventT = setTimeout(lag, 500); }
  else if (K.st === 'klar' && Date.now() - K.fil.laget > 3 * M) lager = lagKopi().then(f => { if (K.st === 'klar') K.fil = f; }, () => {}).then(() => { lager = null; tegn(); holdFersk(); });
}
const HVORFOR = {
  declined: 'Filen ble ikke lagret. Kopien ligger fortsatt klar her.',
  rate_limited: 'Filen ble ikke lagret, for det er prøvd mange ganger på kort tid. Vent et minutt og prøv igjen, eller kopier som tekst.',
  host_unavailable: 'Filen ble ikke lagret. Denne appen kan ikke lagre filer. Åpne siden i en nettleser eller på en datamaskin, eller kopier loggen som tekst her.',
  ukjent: 'Filen ble ikke lagret. Prøv igjen, eller kopier som tekst.' };
const PAANYTT = 'Loggen er endret siden kopien ble laget, så den lages på nytt. Trykk en gang til når den er klar.', omigjen = () => { if (K.st === 'klar') K.si = merk(PAANYTT); lag(); };
function lagreFil() {
  if (!fersk() || !dl) return omigjen();
  const f = K.fil; let p; try { p = dl.save({ filename: f.navn, data: f.tekst }); } catch (e) { p = Promise.reject(e); }
  const nr = K.lagrer = Date.now(); K.si = ''; tegn();
  const ikke = e => {
    const k = har(HVORFOR, e?.code) ? e.code : 'ukjent'; if (k === 'host_unavailable') K.utenFil = true; else if (k === 'ukjent') { dl = null; hentDl(); }
    if (K.lagrer === nr) K.lagrer = 0; K.si = k === 'declined' ? merk(HVORFOR[k]) : raad(HVORFOR[k]); tegn(); holdFersk(); };
  Promise.resolve(p).then(s => { if (s?.status === 'saved') lagretNaa(f, 'fil'); else ikke({ code: s?.status }); }, ikke);
}
function kopierTekst() {
  if (!fersk()) return omigjen();
  const f = K.fil; K.si = ''; let p; try { p = navigator.clipboard.writeText(f.tekst); } catch (e) { p = Promise.reject(e); }
  Promise.resolve(p).then(() => lagretNaa(f, 'tekst'), () => {
    K.sperret = f; tegn(); const a = el?.querySelector('#kp-alt'); if (!a) return; let ok = false; a.focus({ preventScroll: true }); a.setSelectionRange(0, a.value.length);
    a.dataset.prover = 1; try { ok = document.execCommand('copy'); } catch {} delete a.dataset.prover; if (ok) lagretNaa(f, 'tekst'); else a.scrollIntoView({ block: 'center' }); });
}
async function lagretNaa(f, maate) {
  const t = Date.now(); K.lagret = { n: f.n, venter: f.venter, maate }; K.lagrer = 0; K.si = ''; K.sperret = null; K.byttet = performance.now(); tegn(); if (!el) BL.say(maate === 'fil' ? `Kopien er lagret, med ${fl(f.n, OPPF)}.` : `Loggen er kopiert som tekst, med ${fl(f.n, OPPF)}.`);
  if (BL.kanLagre === false || !BL.live) huskL('bl-kp-sist', t);
  else if (!await BL.innstill({ kopi: BL.loc(t) }, 1)) { huskL('bl-kp-sist', t); BL.say((maate === 'fil' ? 'Kopien er lagret' : 'Loggen er kopiert') + '. Datoen kom ikke med i loggen, så påminnelsen kan komme igjen på den andre telefonen.'); }
  tegn();
}
const MAKS = 20 * 1024 * 1024, ID = /^[A-Za-z0-9_-]{1,64}$/, FELT = /^[\p{L}\p{N}_-]{1,64}$/u, TID = /^20[2-9]\d-\d\d-\d\d(T\d\d:\d\d[\d:.Z+-]{0,12})?$/;
const sperret = k => k in {} || /^__/.test(k);
const TYPER = Object.fromEntries([['string', 'k t slutt svt txt svar inn mate farge sted hva maate enhet av navn start tlf fodt termin kjonn navn2 start2 fodt2 kjonn2'], ['number', 'ml mm min mv mh pl n c g fvekt tidlig hver mlm antall fvekt2 hver2 mlm2'], ['boolean', 'v a ok']].flatMap(([t, f]) => f.split(' ').map(k => [k, t])));
const TIDER = ['t', 'slutt', 'svt', 'fodt', 'fodt2', 'termin'], tidOk = v => TID.test(v) && !isNaN(BL.D(v.slice(0, 16)));
const verdiOk = (k, v) => FELT.test(k) && !sperret(k) && k !== 'venter' && (v === null || (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' ? v.length <= 20000 : typeof v === 'boolean') && (!TYPER[k] || typeof v === TYPER[k]) && (!TIDER.includes(k) || v === '' || tidOk(v)));
const radOk = (r, c) => { const l = Object.entries(r), foer = t => BL.ms(t) <= Date.now() + DAY; return l.length > 0 && l.length <= 60 && (!har(r, 'barn') || r.barn === '2' || r.barn === 'b') && l.every(([k, v]) => k === 'v' && r.k === 'prove' ? Number.isFinite(v) && v >= 0 : verdiOk(k, v)) && (r.k !== 'prove' || typeof r.v === 'number') && (!/^(log|vekt)$/.test(c) || r.t === undefined || foer(r.t)) && (c !== 'log' || !!r.k && (!r.slutt || foer(r.slutt))); };
const GRENSE = { fvekt: v => v >= 500 && v <= 7000, hver: v => v >= 1 && v <= 6, mlm: v => v > 0 && v <= 200, tidlig: v => v >= 0 && v <= 17, start: v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v), fodt: v => +BL.D(v) <= Date.now(), termin: v => String(v).length === 10, kjonn: v => v === 'j' || v === 'g', ern: v => v === 'mm' || v === 'mme', antall: v => v === 2 };
for (const k of ['navn', 'fodt', 'fvekt', 'kjonn', 'ern', 'hver', 'start', 'mlm']) if (GRENSE[k]) GRENSE[k + '2'] = GRENSE[k];
const IKKE = 'Dette er ikke en kopi fra Babyloggen. Ingenting er endret.';
function les(tekst) {
  if (tekst.length > MAKS) return { feil: STOR }; const s = tekst.trim(); if (!s) return { feil: 'Det er ingenting her å lese. Velg filen på nytt, eller lim inn hele teksten.' };
  let o; try { o = JSON.parse(s); } catch { return { feil: s[0] === '{' ? 'Kopien er ikke hel, eller den er endret. Den kan ikke leses, og ingenting er endret i loggen. Prøv med hele filen.' : IKKE }; }
  const kjent = erObj(o) ? BL.SAMLINGER.filter(c => har(o, c)) : []; if (!kjent.length || har(o, 'babyloggen') && !erObj(o.babyloggen)) return { feil: IKKE };
  if (kjent.some(c => !erObj(o[c]))) return { feil: 'Kopien har feil form, og kan ikke brukes. Ingenting er endret.' };
  const rader = [], barn = {}; let skadet = 0;
  for (const c of kjent) for (const [id, r] of Object.entries(o[c])) {
    if (!ID.test(id) || sperret(id) || !erObj(r)) { skadet++; continue; }
    if (c === 'innstillinger') { if (id !== 'barn') skadet++; else for (const [k, v] of Object.entries(r)) if (k === 'kopi') continue; else if (!verdiOk(k, v) || !tom(v) && har(GRENSE, k) && !GRENSE[k](v)) skadet++; else if (!tom(v)) barn[k] = v; }
    else if (radOk(r, c)) rader.push([c + '/' + id, r]); else skadet++;
  }
  if (!rader.length && !Object.keys(barn).length) return { feil: skadet ? IKKE : 'Kopien er tom. Det er ingenting å legge tilbake.' };
  const l = o.babyloggen?.laget; return { rader, barn, skadet, deler: Object.keys(o).filter(k => k !== 'babyloggen' && !BL.SAMLINGER.includes(k)), laget: typeof l === 'string' && tidOk(l) ? +BL.D(l.slice(0, 16)) : 0 };
}
const STOR = 'Filen er for stor til å være en kopi av loggen. Ingenting er endret.';
function sammenlign(fil, alt, lagt = new Map(), feltLagt = {}) {
  const r = { fil, nye: [], felt: {}, finnes: 0, endret: 0, lagt, feltLagt, gaar: '', slutt: 0 }, naa = alt.innstillinger?.barn || {};
  for (const x of fil.rader) { const [c, id] = x[0].split('/'); if (!har(alt[c], id)) r.nye.push(x); else if (BL.lik(alt[c][id], x[1])) r.finnes++; else r.endret++; }
  for (const k in fil.barn) if (tom(naa[k])) r.felt[k] = fil.barn[k];
  r.annen = ['fodt', 'fodt2'].some(k => { const f = String(naa[k] || '').slice(0, 10), g = String(fil.barn[k] || '').slice(0, 10); return !!f && !!g && f !== g; });
  r.nye.sort((a, b) => String(a[1].t || '') < String(b[1].t || '') ? 1 : -1); return r;
}
const feilen = t => { K.leser = false; K.feil = t; tegn(); el?.querySelector('#kp-feil')?.scrollIntoView({ block: 'nearest' }); };
async function undersok(fil, gml) {
  K.feil = ''; K.leser = true; tegn(); let alt; if (BL.live && BL.db) try { alt = await BL.hentAlt(); } catch {}
  if (!alt) { const t = 'Fikk ikke hentet loggen, så kopien kan ikke sammenlignes med den. Ingenting er endret. Prøv igjen når dere har nett.'; if (gml) { K.leser = false; gml.si = t; return tegn(); } return feilen(t); }
  S = sammenlign(fil, alt, gml?.lagt, gml?.feltLagt); S.gml = gml; if (!S.nye.length) glemL(GAAR); K.leser = false; vis('forslag');
}
const lesTekst = t => { if (K.leser) return; const f = les(t); f.feil ? feilen(f.feil) : undersok(f); };
async function lesFil(f) {
  if (!f || K.leser) return; if (f.size > MAKS) return feilen(STOR); K.feil = ''; K.leser = true; tegn();
  let t = null; try { t = await f.text(); } catch {} K.leser = false; t == null ? feilen('Filen kunne ikke åpnes. Prøv igjen, eller lim inn teksten fra den.') : lesTekst(t);
}
async function slaaOpp(p, J) {
  for (let i = 1, t0 = Date.now(); ; i++) {
    try { const s = await Promise.race([BL.db.doc(p).get(), sov(12000).then(() => { throw 0; })]); if (!s.metadata?.fromCache || s.metadata?.hasPendingWrites) return s.exists ? s.data() : null; } catch {}
    if (J.stopp || Date.now() - t0 > 15000) return undefined; await sov(Math.min(6000, 900 * i * i)); if (J.stopp) return undefined;
  }
}
const grunnen = () => { const t = document.querySelector('#toast span')?.textContent || ''; return /^Ikke lagret/.test(t) ? t : ''; };
const igjen = J => J.alle - J.nyLagt.size - J.fantes;
const venterPaa = J => !BL.venter ? 0 : [...J.lagt.keys()].filter(p => BL.finn(p)?.venter).length;
async function skrivRad(J, p, r) {
  let u = await BL.put(p, r && { ...r }, { taus: true }); if (u) { J.paaRad = 0; return u; } if (J.stopp) return false;
  await sov(800); const siste = ++J.paaRad >= 4 || BL.kanLagre === false; u = await BL.put(p, r && { ...r }, { taus: !siste }); if (u) J.paaRad = 0; else if (siste) { J.hvorfor = grunnen(); J.stopp ||= 'nei'; } return u;
}
async function kjor(J, liste, en) { const rest = [...liste]; await Promise.all([0, 1, 2, 3].map(async () => { while (!J.stopp && rest.length) { const x = rest.shift(); if (!await en(x)) { J.stopp ||= 'nett'; break; } J.gjort++; tegn(); } })); }
async function leggTil() {
  const J = S; if (!J || J.gaar || BL.kanLagre === false) return; huskL(GAAR, Date.now());
  Object.assign(J, { gaar: 'legger', stopp: '', hvorfor: '', si: '', angret: false, gjort: 0, alle: J.nye.length, nyLagt: new Set(), fantes: 0, paaRad: 0, sjekket: false, feltIkke: false }); vis('gaar');
  const f = Object.fromEntries(Object.entries(J.felt).filter(([k]) => tom(BL.raa[k])));
  if (Object.keys(f).length) { if (await BL.innstill(f, 1)) Object.assign(J.feltLagt, f); else { J.stopp = 'nei'; J.hvorfor = grunnen(); J.feltIkke = true; } }
  await kjor(J, J.nye, async ([p, r]) => {
    const er = await slaaOpp(p, J); if (er === undefined || J.stopp) return false; if (er || BL.finn(p)) { J.fantes++; return true; }
    const u = await skrivRad(J, p, r); if (!u) return !J.stopp; J.lagt.set(p, r); J.nyLagt.add(p);
    if (u === 'ko') { for (let i = 0; i < 40 && BL.finn(p)?.venter && !J.stopp; i++) await sov(750); if (BL.finn(p)?.venter) J.stopp ||= 'nett'; }
    return true;
  });
  if (!venterPaa(J)) { J.gaar = 'sjekker'; tegn(); try { const n = await BL.hentAlt(); for (const p of J.nyLagt) { const [c, id] = p.split('/'); if (!har(n[c], id)) { J.nyLagt.delete(p); J.lagt.delete(p); } } for (const k in f) if (tom(n.innstillinger.barn?.[k])) { delete J.feltLagt[k]; J.feltIkke = true; } J.sjekket = true; } catch {} }
  J.gaar = ''; J.slutt = Date.now(); if (!igjen(J) || J.stopp === 'bruker') glemL(GAAR); if (!igjen(J) && !J.stopp && !J.feltIkke) { K.lim = ''; K.limApen = false; } vis('ferdig'); if (!el) BL.say(resultat(J)[0], J.lagt.size || Object.keys(J.feltLagt).length ? () => angre(J) : undefined);
}
async function angre(J) {
  if (!J || J.gaar) return; if (S?.gaar || K.leser) return BL.say('Vent til det som pågår, er ferdig.', () => angre(J)); S = J; Object.assign(J, { gaar: 'angrer', stopp: '', hvorfor: '', si: '', angret: true, gjort: 0, alle: J.lagt.size, fjernet: 0, rort: 0, senere: 0, paaRad: 0, feltBort: 0 }); vis('gaar');
  await kjor(J, J.lagt, async ([p, r]) => {
    const f = BL.finn(p), er = f?.venter ? BL.strip(f) : await slaaOpp(p, J); if (er === undefined || J.stopp) return false;
    if (er && !BL.lik(er, r)) J.rort++; else if (er) { const u = await skrivRad(J, p, null); if (!u) return !J.stopp; J.fjernet++; if (u === 'ko' && !f?.venter) J.senere++; }
    J.lagt.delete(p); return true;
  });
  if (!J.stopp) { const f = Object.fromEntries(Object.entries(J.feltLagt).filter(([k, v]) => BL.lik(BL.raa[k], v)).map(([k]) => [k, null])); if (!Object.keys(f).length || await BL.innstill(f, 1)) { J.feltBort = Object.keys(f).length; J.feltLagt = {}; } else { J.stopp = 'nei'; J.hvorfor = grunnen(); } }
  J.gaar = ''; J.slutt = Date.now(); if (!J.lagt.size) glemL(GAAR); vis('ferdig'); if (!el) BL.say(resultat(J)[0]);
}
const ORD = { mat: ['måltid', 'måltider'], bleie: ['bleieskift', 'bleieskift'], sovn: ['søvnperiode', 'søvnperioder'], pump: ['pumping', 'pumpinger'], temp: ['temperatur', 'temperaturer'], hud: ['økt hud mot hud', 'økter hud mot hud'], dr: ['dose dråper', 'doser dråper'], notat: ['notat', 'notater'], prove: ['prøve', 'prøver'] }, ANNET = ['annen oppføring', 'andre oppføringer'];
const SAML = { vekt: ['vektmåling', 'vektmålinger'], avtaler: ['avtale', 'avtaler'], sporsmal: ['spørsmål', 'spørsmål'], tips: ['tips', 'tips'], papirer: ['papir', 'papirer'] };
const hva = rader => { const n = new Map(); for (const [p, r] of rader) { const c = p.split('/')[0], o = c !== 'log' ? SAML[c] : har(ORD, r.k) ? ORD[r.k] : ANNET; n.set(o, (n.get(o) || 0) + 1); } return ramse([...n].sort((a, b) => b[1] - a[1]).map(([o, x]) => fl(x, o))); };
const OM = { navn: v => `navn ${v}`, fodt: v => `født ${dag(+BL.D(v))}`, termin: v => `termin ${dag(+BL.D(v))}`, kjonn: v => v === 'g' ? 'gutt' : 'jente', fvekt: v => `fødselsvekt ${tall(v)}${NB}g`, tidlig: v => `${fl(v, ['uke', 'uker'])} for tidlig`, hver: v => `${fl(v, ['time', 'timer'])} mellom måltidene`, antall: () => 'tvillinger', start: v => `fast måltid kl.${NB}${v}`, mlm: v => `avtalt mengde per måltid ${tall(v)}${NB}ml`, tlf: v => `telefon til barsel ${v}`, ern: v => `babyen får mest ${v === 'mm' ? 'morsmelk' : 'erstatning'}` };
const tvil = (J = S) => BL.tvil || J?.fil.barn.antall === 2, arket = J => tvil(J) ? 'Om barna' : BL.omArket();
const ordene = l => l.map(([k, v]) => esc((har(OM, k) ? OM[k](v) : `${k} ${v}`).slice(0, 70)));
function omHenne(f) {
  const l = Object.entries(f), to = k => /2$/.test(k); if (!tvil() && !l.some(([k]) => to(k))) return ramse(ordene(l));
  const egen = k => BL.EGNE.includes(k.replace(/2$/, '')), barn = n => { const x = l.filter(([k]) => egen(k) && to(k) === (n === 2)).map(([k, v]) => [k.replace(/2$/, ''), v]), s = n === 2 ? '2' : '', navn = String(BL.raa['navn' + s] || S.fil.barn['navn' + s] || `Baby ${n}`).slice(0, 40); return x.length ? `${esc(navn)}: ${ramse(ordene(x).map(t => t.replace('babyen får', 'får')))}` : ''; };
  return [ramse(ordene(l.filter(([k]) => !egen(k)).sort((a, b) => (b[0] === 'antall') - (a[0] === 'antall')))), barn(1), barn(2)].filter(Boolean).join('. ');
}
const merk = t => `<p class="merk">${ikon('info')}<span>${t}</span></p>`, raad = t => `<div class="raad raad--mild" role="alert">${ikon('warn')}<p>${t}</p></div>`, godt = (b, t) => `<div class="kp-ok">${ikon('check')}<p><b>${b}</b>${t ? ' ' + t : ''}</p></div>`;
const liste = l => l.some(Boolean) ? `<ul class="kp-liste">${l.filter(Boolean).map(t => `<li>${t}</li>`).join('')}</ul>` : '';
function resultat(J) {
  const v = venterPaa(J), n = J.angret ? 0 : J.nyLagt.size - (BL.venter ? [...J.nyLagt].filter(p => BL.finn(p)?.venter).length : 0), f = Object.keys(J.feltLagt).length, m = J.angret ? J.lagt.size : igjen(J), hvorfor = !J.stopp || J.stopp === 'bruker' ? '' : J.stopp === 'nett' ? 'Loggen svarte ikke. Sjekk nettet.' : J.hvorfor || 'Loggen tok ikke imot mer.';
  if (J.angret) return [J.stopp ? `Det stoppet. ${fl(J.fjernet, OPPF)} er fjernet, og ${tall(m)} står igjen.` : J.fjernet ? `${fl(J.fjernet, OPPF)} er fjernet igjen.` : J.feltBort ? `Det som ble fylt inn i «${arket(J)}», er fjernet igjen.` : 'Ingenting ble fjernet.',
    [m && !J.stopp && `${fl(m, OPPF)} ble ikke fjernet. Prøv igjen.`, hvorfor, J.rort && `${fl(J.rort, OPPF)} er endret etter at ${J.rort === 1 ? 'den' : 'de'} ble lagt til, og står fortsatt i loggen.`, J.senere && `${fl(J.senere, OPPF)} fjernes når nettet er tilbake.`]];
  return [J.stopp && J.alle ? `Det stoppet. ${tall(n)} av ${fl(J.alle, OPPF)} er lagt til.` : m ? `${tall(n)} av ${fl(J.alle, OPPF)} er lagt til.` : n ? `${fl(n, OPPF)} er lagt til.` : v ? 'Ikke lagt til i loggen ennå.' : f ? `Lagt inn i «${arket(J)}».` : 'Ingenting ble lagt til.',
    [hvorfor, v && `${fl(v, OPPF)} ligger på telefonen, og sendes av seg selv når nettet er tilbake.`, m && (J.stopp ? `${fl(m, OPPF)} er ikke lagt til. Prøv igjen, så tas bare resten.` : `Loggen tok ikke imot ${fl(m, OPPF)}. Prøv igjen, så tas bare resten.`), J.fantes && `${fl(J.fantes, OPPF)} var kommet inn i loggen i mellomtiden, og er ikke rørt.`, (n || v) && f && `Det som var tomt i «${arket(J)}», er fylt inn.`, J.feltIkke && `Det som er tomt i «${arket(J)}», ble ikke fylt inn. Prøv igjen.`, !m && !v && n && J.sjekket && 'Loggen er lest på nytt, og alt står der.']];
}
const knapp = (k, t, kl = 'btn--main', a = '') => `<button type="button" class="btn ${kl}" data-kp="${k}"${a}><span>${t}</span></button>`, fot = (...b) => `<div class="fot">${b.join('')}</div>`, sett = (e, h) => { if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
const SIDER = {
  start: () => `<div class="sheet-body kp"><p class="kp-inn" id="kp-sist"></p><div class="kp-st" id="kp-st" role="status"></div>
    <div id="kp-sperret" hidden><label class="navn" for="kp-alt">Hele kopien</label><textarea class="felt kp-alt" id="kp-alt" readonly></textarea></div>
    <p class="kp-privat">Filen inneholder opplysninger om ${BL.tvil ? 'barna' : 'barnet'}. Ikke del den med andre.</p>
    <section class="kp-del"><h3>Legg tilbake fra en kopi</h3><p>Bare det som mangler i loggen, legges til. Ingenting blir endret eller slettet, og dere ser hva som skjer først.</p><div id="kp-feil"></div>
      <label class="btn btn--line kp-fil"><span>Velg en fil</span><input type="file" id="kp-fil" accept=".json,.txt,application/json,text/plain" aria-label="Velg en fil med en kopi"></label>
      <button type="button" class="btn btn--quiet" data-kp="lim" aria-expanded="false" aria-controls="kp-lim"><span>Lim inn teksten</span></button>
      <div id="kp-lim" hidden><label class="navn" for="kp-inn">Teksten fra kopien</label><textarea class="felt" id="kp-inn" rows="4" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>${knapp('les', 'Les teksten', 'btn--line')}</div></section></div>
    ${fot(knapp('', '', 'btn--main', ' id="kp-hoved"'), knapp('tekst', 'Kopier som tekst', 'btn--quiet', ' id="kp-ekstra"'))}`,
  forslag() {
    const { fil, nye, felt, finnes, endret } = S, n = nye.length, f = Object.keys(felt).length, t = nye.map(x => x[1].t).filter(Boolean).sort(), a = t.length ? dag(+BL.D(t[0].slice(0, 16))) : '', b = t.length ? dag(+BL.D(t.at(-1).slice(0, 16))) : '', lese = BL.kanLagre === false;
    return `<div class="sheet-body kp"><h3 class="kp-h" tabindex="-1">${n ? `${fl(n, OPPF)} mangler i loggen` : f ? 'Ingen oppføringer mangler' : 'Ingenting mangler'}</h3>
      <p class="kp-inn">${n ? `${hva(nye)}${a ? a === b ? `, fra ${esc(a)}` : `, fra ${esc(a)} til ${esc(b)}` : ''}.` : f ? `Bare noe i «${arket()}» er tomt.` : `Alt i kopien finnes i loggen.`}${fil.laget ? ` Kopien ble laget ${esc(naar(fil.laget))}.` : ''}</p>
      ${liste([n && 'Har dere slettet noe siden kopien, kommer det tilbake.', f && `I «${arket()}» fylles det inn som er tomt nå: ${omHenne(felt)}.${har(felt, 'mlm') || har(felt, 'mlm2') ? ' Sjekk at den avtalte mengden fortsatt gjelder.' : ''}`,
        (finnes || endret) && `${finnes ? `${fl(finnes, OPPF)} finnes alt.` : ''}${endret ? ` ${finnes ? tall(endret) : fl(endret, OPPF)} er endret siden kopien, og røres ikke.` : ''}`.trim(),
        fil.skadet && `${fl(fil.skadet, OPPF)} i filen har en form loggen ikke kjenner, og blir ikke med.`, fil.deler.length && `Filen har også noe som ikke hører til loggen, og som ikke blir med: ${ramse(fil.deler.slice(0, 3).map(d => `«${esc(d.slice(0, 30))}»`))}${fil.deler.length > 3 ? ' og mer' : ''}.`])}
      ${n && S.annen ? raad('Fødselsdatoen i kopien er en annen enn i loggen. Sjekk at kopien gjelder ' + (tvil() ? 'barna' : 'babyen') + ' før dere legger til noe.') : ''}${(n || f) && lese ? raad('Denne telefonen har bare lesetilgang, og kan ikke legge til noe. Den som delte siden, kan gi redigeringstilgang.') : ''}</div>
      ${(n || f) && !lese ? fot(knapp('ja', n ? `Legg til ${fl(n, OPPF)}` : `Fyll inn i «${arket()}»`), knapp('tilbake', 'Avbryt', 'btn--quiet')) : fot(knapp('ferdig', 'Ferdig'), S.gml ? knapp('angre', 'Angre', 'btn--quiet') : knapp('tilbake', 'Velg en annen kopi', 'btn--quiet'))}`;
  },
  gaar: () => `<div class="sheet-body kp"><h3 class="kp-h" tabindex="-1" id="kp-gaar-t"></h3><div class="bar" id="kp-bar" role="progressbar" aria-labelledby="kp-gaar-t" aria-valuemin="0"><i></i></div><p class="kp-antall num" id="kp-antall"></p><p class="kp-privat">La siden stå åpen til det er ferdig.</p></div>${fot(knapp('stopp', 'Stopp', 'btn--quiet'))}`,
  ferdig() {
    const [t, l] = resultat(S), galt = S.stopp || (S.angret ? S.lagt.size : igjen(S) || S.feltIkke), kan = !S.angret && (S.lagt.size || Object.keys(S.feltLagt).length);
    return `<div class="sheet-body kp"><h3 class="kp-h" tabindex="-1">${galt ? ikon('warn') : ikon('check')}<span>${t}</span></h3>${liste(l.map(x => x && esc(x)))}<div id="kp-si">${S.si ? raad(esc(S.si)) : ''}</div></div>
      ${fot(galt ? knapp(S.angret ? 'angre' : 'resten', 'Prøv igjen') : knapp('ferdig', 'Ferdig'), kan ? knapp('angre', 'Angre', 'btn--quiet') : galt ? knapp('ferdig', 'Lukk', 'btn--quiet') : '')}`;
  } };
let vist = '';
function vis(v) { K.vis = v; K.byttet = performance.now(); vist = ''; tegn(); if (el && document.activeElement?.closest?.('#sheet,body')) el.querySelector('.kp-h')?.focus({ preventScroll: true }); }
function tegn() {
  if (!el) return; const rot = el.querySelector('#kp-rot'), q = s => rot.querySelector(s); if (vist !== K.vis) { rot.innerHTML = SIDER[K.vis](); vist = K.vis; if (el.parentNode) el.parentNode.scrollTop = 0; const i = q('#kp-inn'); if (i) i.value = K.lim; }
  if (K.vis === 'gaar') {
    const J = S; q('#kp-gaar-t').textContent = J.gaar === 'sjekker' ? 'Ser etter at alt er på plass …' : J.gaar === 'angrer' ? 'Fjerner det som ble lagt til …' : 'Legger til …';
    const b = q('#kp-bar'); b.setAttribute('aria-valuemax', J.alle || 1); b.setAttribute('aria-valuenow', J.gjort); b.firstElementChild.style.setProperty('--v', J.alle ? J.gjort / J.alle : 0);
    q('#kp-antall').textContent = J.stopp ? 'Stopper …' : `${tall(J.gjort)} av ${tall(J.alle)}`; return;
  }
  if (K.vis === 'ferdig') { sett(q('#kp-si'), S.si ? raad(esc(S.si)) : ''); const r = q('[data-kp=resten]'); if (r) { r.setAttribute('aria-disabled', K.leser); r.firstElementChild.textContent = K.leser ? 'Henter loggen …' : 'Prøv igjen'; } return; }
  if (K.vis !== 'start') return;
  const L = K.lagret, kan = filMulig(), s = sist(), henger = K.lagrer && Date.now() - K.lagrer > 60000, lagrer = K.lagrer && !henger, vent = K.st === 'lager' || K.st === 'klar' && kan === undefined, antall = K.fil ? (K.fil.n ? `Kopien er klar, med ${fl(K.fil.n, OPPF)}.` : 'Kopien er klar. Loggen har ingen oppføringer ennå.') + (K.fil.venter ? ` ${fl(K.fil.venter, OPPF)} ligger bare på denne telefonen ennå, og er med.` : '') : '';
  q('#kp-sist').textContent = s ? `Sist lagret ${naar(s)}. Nye oppføringer er lagret lokalt på denne telefonen.` : `Ta jevnlig en sikkerhetskopi av loggen, så kan dere flytte den til en annen telefon.${!BL.live || L ? '' : ' Ingen kopi er lagret ennå.'}`;
  sett(q('#kp-st'), L ? godt(L.maate === 'fil' ? 'Kopien er lagret.' : 'Loggen er kopiert som tekst.', `${L.n ? `${fl(L.n, OPPF)} er med.` : 'Loggen har ingen oppføringer ennå.'}${L.venter ? ` ${fl(L.venter, OPPF)} er ikke lagret i loggen ennå, men er med i kopien.` : ''}${L.maate === 'tekst' ? ' Lim den inn i et notat med en gang. Den er borte når dere kopierer noe annet.' : ''}`)
    : henger ? raad('Telefonen har ikke svart på om filen ble lagret. Se etter den, eller prøv igjen.') : lagrer ? '<p>Velg hvor filen skal ligge.</p>' : K.sperret ? merk('Kopiering er sperret her. Hele teksten under er merket. Hold på den og velg «Kopier».') : K.si ? K.si
    : K.st === 'feil' ? raad('Fikk ikke hentet hele loggen, så det er ikke laget noen kopi. Prøv igjen når dere har nett.') : vent ? `<p>${BL.live ? 'Henter hele loggen …' : esc(BL.mangler)}</p>`
    : kan ? `<p>${antall}</p>` : `<p>${antall}</p>${merk('Filer kan ikke lagres herfra. Kopier loggen som tekst.')}`);
  const sett2 = (b, k, t, av) => { b.dataset.kp = k; b.firstElementChild.textContent = t; b.setAttribute('aria-disabled', !!av); }, x = q('#kp-ekstra');
  sett2(q('#kp-hoved'), ...(L ? ['ferdig', 'Ferdig'] : lagrer ? ['', 'Lagrer …', 1] : vent ? ['', 'Lager kopien …', 1] : K.st === 'feil' ? ['igjen', 'Prøv igjen'] : kan ? ['fil', 'Lagre filen'] : ['tekst', 'Kopier som tekst']));
  x.hidden = !!L || kan === false; sett2(x, 'tekst', 'Kopier som tekst', K.st !== 'klar' || lagrer);
  const a = q('#kp-alt'), sp = K.sperret; q('#kp-sperret').hidden = !sp; if (sp ? a.value !== sp.tekst : a.value) a.value = sp ? sp.tekst : '';
  sett(q('#kp-feil'), K.feil ? raad(esc(K.feil)) : avbrutt() ? merk(HALVT) : ''); q('#kp-lim').hidden = !K.limApen; q('[data-kp=lim]').setAttribute('aria-expanded', K.limApen); q('[data-kp=lim]').hidden = K.limApen;
  const les = q('.kp-fil'); les.setAttribute('aria-disabled', K.leser); les.firstElementChild.textContent = K.leser ? 'Sammenligner med loggen …' : 'Velg en fil'; q('#kp-fil').disabled = K.leser; q('[data-kp=les]').setAttribute('aria-disabled', K.leser);
}
const GJOR = { fil: lagreFil, tekst: kopierTekst, igjen: () => { K.si = ''; lag(); }, ja: leggTil, angre: () => angre(S), stopp: () => { if (S) S.stopp ||= 'bruker'; tegn(); }, resten: () => { if (!K.leser) undersok(S.fil, S); },
  lim: () => { K.limApen = true; tegn(); el.querySelector('#kp-inn').focus(); }, les: () => lesTekst(K.lim), tilbake: () => { S = S?.gml || null; vis(S ? 'ferdig' : 'start'); if (!S) lag(); }, ferdig: () => { K.vis = 'start'; ui.lukk(); } };
ui.form('kopi', () => {
  if (K.vis === 'forslag' || K.vis === 'ferdig' && (Date.now() - S.slutt > 10 * M || S.angret && !S.lagt.size)) K.vis = 'start';
  Object.assign(K, { lagret: null, si: '', feil: '', sperret: null }); if (Date.now() - K.lagrer > 60000) K.lagrer = 0; hentDl();
  el = null; const e = ui.sheet({ id: 'kopi', title: 'Sikkerhetskopi', body: '<div id="kp-rot"></div>', onClose: () => { if (el === e) el = null; } }); el = e; vist = '';
  e.addEventListener('click', x => { const b = x.target.closest('[data-kp]'); if (!b || b.getAttribute('aria-disabled') === 'true' || x.detail && performance.now() - K.byttet < 350) return; GJOR[b.dataset.kp]?.(); });
  e.addEventListener('change', x => { if (x.target.id !== 'kp-fil') return; const f = x.target.files?.[0]; lesFil(f); x.target.value = ''; });
  e.addEventListener('input', x => { if (x.target.id === 'kp-inn') { const foer = K.lim.length; K.lim = x.target.value; if (K.feil) { K.feil = ''; tegn(); } if (K.lim.length > foer + 20) e.querySelector('[data-kp=les]').scrollIntoView({ block: 'center' }); } });
  e.addEventListener('copy', x => { const a = x.target; if (a.id === 'kp-alt' && !a.dataset.prover && K.sperret && a.selectionStart === 0 && a.selectionEnd >= a.value.length) lagretNaa(K.sperret, 'tekst'); });
  tegn(); if (K.vis === 'start' && !fersk()) lag();
});
BL.on('render', () => { if (!el) return; holdFersk(); if (K.vis === 'start') tegn(); }); BL.on('tick', () => { if (!el) return; holdFersk(); if (K.vis === 'start') tegn(); });
BL.hot('kopi', () => K.lim && K.lim.length < 2e5 ? { lim: K.lim } : undefined, d => { if (typeof d?.lim === 'string') { K.lim = d.lim; K.limApen = !!d.lim; } });
BL.kopi = { kort, sist };
})();
