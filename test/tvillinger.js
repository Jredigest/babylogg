/* Hvert barns tall er riktige. Barn 1 og 2 i en tvillinglogg sammenlignes med det samme barnet alene i en vanlig logg,
   og det som føres for ett barn, havner på det barnet.   node tvillinger.js tall|skjermer1|skjermer2|lagre1|lagre2|lagre3|lagre4   (delene kan kjøres samtidig; uten valg kjøres alt) */
const { aapne, tvilling, alene, avviksliste } = require('./rigg');
/* Forskjellene som hører til tvillinger. Alt annet er feil. */
const BORT = {
  'tv-': 'elementer med klasse tv-… (runde bokstaver, valget [Ella][Jonas], linjen nederst) er tegnet bare for tvillinger',
  'data-barn og data-hvem': 'sier hvilket barn et trykk gjelder',
  'Om barna': 'arket og lenkene heter «Om babyen» med ett barn',
  'opplysninger om barna': 'teksten under sikkerhetskopien sier «barnet» med ett barn',
  'Kontroll, <navn>': 'arket Kontroll har barnets navn i overskriften',
  'antall i kopien': 'sikkerhetskopien har alltid med begge barna. Tallet sjekkes for seg',
  'kurven for tvillinger': 'fotnoten under kurvene slutter med «Kurven bygger på barn født alene, ikke på tvillinger.»',
  'ko-s<nr>': 'løpenummer på svarfeltene i Kontroll, ulikt fordi arket er åpnet flere ganger på samme side',
};
const DEL = process.argv.slice(2), med = d => !DEL.length || DEL.some(x => d.startsWith(x) || x.startsWith(d)), del = d => !DEL.length || DEL.some(x => d === x || d.startsWith(x)), NAVN = { 1: 'Ella', 2: 'Jonas' };
let feil = 0; const si = (ok, n, x = '') => { feil += !ok; console.log((ok ? 'ok    ' : 'FEIL  ') + n + (ok || x === '' ? '' : '  → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700))); };
const avvik = avviksliste();
const bildet = sel => {
  const e = document.querySelector(sel); if (!e) return null; const k = e.cloneNode(true);
  for (const x of k.querySelectorAll('*')) if ([...x.classList].some(c => c.startsWith('tv-'))) x.remove();
  for (const x of k.querySelectorAll('[data-barn],[data-hvem]')) { x.removeAttribute('data-barn'); x.removeAttribute('data-hvem'); }
  const verdier = [...e.querySelectorAll('input,textarea,select')].filter(i => !i.closest('.tv-velg')).map(i => i.type === 'radio' || i.type === 'checkbox' ? +i.checked : i.value).join('|');
  const naa = Date.now().toString(36); return k.innerHTML.replace(new RegExp(naa + '[a-z0-9]{1,5}', 'g'), 'ID').replace(/Om barna/g, 'Om babyen').replace(/opplysninger om barna/g, 'opplysninger om barnet').replace(/(>Kontroll), (Ella|Jonas)</g, '$1<').replace(/(med )\d+((&nbsp;|\s)oppføringer)/g, '$1N$2').replace(/ko-s\d+/g, 'ko-sN').replace(/ Kurven bygger på barn født alene, ikke på tvillinger\.(?=<\/)/g, '') + '\n<verdier>' + verdier;
};
const tall = () => {
  const n = Date.now(), I = {}; for (const k of ['navn', 'fodt', 'fvekt', 'kjonn', 'ern', 'hver', 'start', 'mlm', 'termin', 'tidlig', 'tlf', 'kopi']) I[k] = BL.I[k] ?? null;
  const ut = { next: BL.next(n), dogn: BL.dogn(), I, 'antall rader': [BL.L.length, BL.W.length, BL.A.length, BL.Q.length], iDag: BL.iDag(), planDag: BL.planDag(), planDogn: BL.planDogn(n), siste24: BL.siste24(n), vaate: BL.vaate(), alder: BL.alderTekst(), sovn: BL.sovn.total(BL.dag0(), n) };
  return Object.fromEntries(Object.entries(ut).map(([k, v]) => [k, JSON.stringify(v ?? null, (k, x) => k === 'barn' ? undefined : x)]));
};

async function skjermer(r) {
  const ut = {}, vent = () => r.p.waitForTimeout(220), ta = async (navn, sel) => { ut[navn] = await r.ev(bildet, sel); };
  const fane = async f => { await r.ev(f => BL.ui.tab(f), f); await vent(); };
  await fane('idag');
  await fane('kalender'); for (const [v, navn] of [['uker', 'uke for uke'], ['mnd', 'måned']]) { await r.ev(v => document.querySelector(`[name=kal-del][value=${v}]`).click(), v); await vent(); await ta('kalender ' + navn, '#v-kalender'); } await r.ev(() => document.querySelector('[name=kal-del][value=mnd]').click());
  for (const d of ['dag', 'uke', 'mnd']) { await r.ev(d => BL.rapport.vis(d), d); await vent(); await ta('rapport ' + d, '#v-rapport'); }
  await fane('utvikling'); await ta('rapport kurver', '#v-utvikling'); await fane('sovn'); await ta('søvn', '#v-sovn'); await fane('hjelp'); await ta('informasjon', '#v-hjelp');
  const under = await r.ev(() => [...new Set([...document.querySelectorAll('#v-hjelp [data-kat], #v-hjelp [data-sign], #v-hjelp [data-arket], #v-hjelp [data-logg]:not([data-logg=innst])')].map(b => { const a = ['data-kat', 'data-sign', 'data-arket', 'data-logg'].find(a => b.hasAttribute(a)); return `#v-hjelp [${a}="${b.getAttribute(a)}"]`; }))]);
  for (const s of under) { await r.ev(s => document.querySelector(s).click(), s); await vent(); await ta('informasjon ' + s.slice(9), '#sheet'); await r.ev(() => { for (let i = 0; i < 4 && BL.ui.ark; i++) BL.ui.lukk(); }); await r.p.waitForTimeout(60); }
  return ut;
}

async function deler() {
  const fasit = {}, fasitTall = {};
  const hvilke = [1, 2].filter(n => del('skjermer' + n) || med('tall'));
  for (const n of hvilke) { const r = await aapne({ logg: alene(n) }); if (del('skjermer' + n)) fasit[n] = await skjermer(r); fasitTall[n] = await r.ev(tall); si(!r.feil.length, `${NAVN[n]} alene: ingen feil i konsollen`, r.feil); await r.slutt(); }
  const r = await aapne({ logg: tvilling() });
  if (med('tall')) {
    /* BL.som regner for det andre barnet uten å bytte, og velgBarn bytter */
    for (const valgt of [1, 2]) for (const n of [1, 2]) {
      await r.ev(v => BL.velgBarn(v), valgt);
      const [a, etter] = await r.ev(([n, f]) => [BL.som(n, eval(f)), [BL.barn, BL.I.navn]], [n, '(' + tall + ')']);
      const ulik = Object.keys(fasitTall[n]).filter(k => a[k] !== fasitTall[n][k]);
      si(!ulik.length, `BL.som(${n}) med ${NAVN[valgt]} valgt: next, dogn, I, antall rader og dagstall er som alene`, ulik.map(k => `${k}: ventet ${fasitTall[n][k].slice(0, 120)}, kom ${a[k].slice(0, 120)}`).join(' · '));
      si(etter[0] === valgt && etter[1] === NAVN[valgt], `BL.som(${n}) lar ${NAVN[valgt]} stå valgt`, etter);
    }
    for (const n of [2, 1]) { await r.ev(n => BL.velgBarn(n), n); const a = await r.ev(tall), ulik = Object.keys(fasitTall[n]).filter(k => a[k] !== fasitTall[n][k]); si(!ulik.length, `velgBarn(${n}): samme tall som ${NAVN[n]} alene`, ulik.join()); }
  }
  if (med('skjermer')) {
    await r.ev(() => { BL.velgBarn(1); BL.ui.logg('kopi'); }); await r.p.waitForTimeout(600); const antall = await r.ev(() => +/med (\d+)\s+oppføringer/.exec(document.querySelector('#sheet').innerText)?.[1]), rader = Object.keys(await r.lager()).filter(k => !k.startsWith('innstillinger/')).length; si(antall === rader, `sikkerhetskopien har begge barna med (${rader} oppføringer)`, `arket sier ${antall}`); await r.ev(() => BL.ui.lukk());
    console.log('Forskjeller som er tatt bort før sammenligningen:'); for (const [k, v] of Object.entries(BORT)) console.log(`      ${k}: ${v}`);
    for (const n of [1, 2].filter(n => del('skjermer' + n))) {
      /* Ellas ukevisning tegnes først, så det syns om noe av den blir hengende igjen ved byttet (klassen er-ny på ukekortene) */
      if (n === 2) { await r.ev(() => { BL.velgBarn(1); BL.ui.tab('kalender'); document.querySelector('[name=kal-del][value=uker]').click(); }); await r.p.waitForTimeout(300); await r.ev(() => BL.velgBarn(2)); await r.p.waitForTimeout(300); si(!await r.ev(() => document.querySelector('#v-kalender .er-ny')), 'bytte til Jonas i Uke for uke merker ingen uke som ny'); await r.ev(() => document.querySelector('[name=kal-del][value=mnd]').click()); await r.p.waitForTimeout(300); }
      await r.ev(n => BL.velgBarn(n), n); const a = await skjermer(r);
      for (const navn of new Set([...Object.keys(fasit[n]), ...Object.keys(a)])) {
        if (fasit[n][navn] == null || a[navn] == null) { si(false, `${NAVN[n]}: ${navn}`, fasit[n][navn] == null ? 'finnes bare med tvillinger' : 'mangler med tvillinger'); continue; }
        const nr = avvik.legg(`${NAVN[n]}: ${navn}`, fasit[n][navn], a[navn]); si(!nr.length, `${NAVN[n]}: ${navn} er som alene`, 'avvik ' + nr.join(', '));
      }
    }
    avvik.skriv();
  }
  si(!r.feil.length, 'tvillinger: ingen feil i konsollen', r.feil); await r.slutt();
}

/* ett av hvert slag, ført gjennom skjemaene slik en forelder gjør det */
function skjema(r) {
  const vent = n => r.p.waitForTimeout(n || 130);
  const trykk = async s => { if (!await r.ev(s => { const e = document.querySelector('#sheet ' + s); e?.click(); return !!e; }, s)) throw Error('fant ikke ' + s); await vent(); };
  const skriv = async (s, v) => { if (!await r.ev(([s, v]) => { const e = document.querySelector('#sheet ' + s); if (!e) return false; e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.blur(); return true; }, [s, v])) throw Error('fant ikke ' + s); await vent(); };
  const aapne = async (k, rad) => { await r.ev(([k, rad]) => BL.ui.logg(k, rad), [k, rad]); await vent(330); };
  const lukk = async () => { await r.ev(() => { for (let i = 0; i < 4 && BL.ui.ark; i++) BL.ui.lukk(); }); await vent(60); };
  const angre = async () => { if (!await r.ev(() => { const b = document.querySelector('#toast.is-on button'); b?.click(); return !!b; })) throw Error('ingen Angre-knapp'); await vent(400); };
  const velg = async v => trykk(`.tv-velg input[value="${v}"]`);
  return { vent, trykk, skriv, aapne, lukk, angre, velg };
}
const FOR = {
  flaske: ['mat', async s => { await s.trykk('[name=mate][value=flaske]'); await s.trykk('[data-lagre]'); }],
  bryst: ['mat', async s => { await s.trykk('[name=mate][value=bryst]'); await s.trykk('[data-step=v][data-d="5"]'); await s.trykk('[data-lagre]'); }],
  bleie: ['bleie', async s => { await s.trykk('[data-hva=va]'); await s.trykk('[data-farge=gul]'); await s.trykk('[data-lagre]'); }],
  vekt: ['vekt', async s => { await s.skriv('#lg-tall', '3010'); await s.trykk('[data-lagre]'); }],
  temp: ['temp', async s => { await s.skriv('#lg-tall', '37,0'); await s.trykk('[data-lagre]'); }],
  notat: ['notat', async s => { await s.skriv('textarea', 'Prøvenotat'); await s.trykk('[data-lagre]'); }],
  dråper: ['dr', async s => s.trykk('[data-gi=dvit]')],
  prøve: ['prove', async s => { await s.trykk('[data-slag=bili]'); await s.skriv('#lg-tall', '150'); await s.trykk('[data-maate=blod]'); await s.trykk('[data-lagre]'); }],
  hud: ['hud', async s => s.trykk('[data-lagre]')],
  søvn: ['sovn', async s => s.trykk('#sv-ok')],
  avtale: ['avtale', async s => { await s.trykk('[name=avt-k][value=an]'); await s.trykk('[data-lagre]'); }],
  pumping: ['pump', async s => { await s.skriv('#lg-tall', '60'); await s.trykk('[data-lagre]'); }],
};

async function lagre(del, barn) {
  const r = await aapne({ logg: tvilling() }), s = skjema(r);
  let foer = await r.lager();
  const nye = async () => { await s.vent(350); const l = await r.lager(), n = Object.entries(l).filter(([k]) => !(k in foer)), borte = Object.keys(foer).filter(k => !(k in l)), endret = Object.keys(l).filter(k => k in foer && JSON.stringify(l[k]) !== JSON.stringify(foer[k])); foer = l; return { n, borte, endret }; };
  const merket = d => d.barn === undefined ? 1 : d.barn === '2' ? 2 : d.barn;
  const prov = async (navn, f) => { try { await f(); } catch (e) { si(false, navn, e.message.split('\n')[0]); } await s.lukk(); };
  const velgere = {};
  if (del === 1) {
  /* 1. ett av hvert slag for hvert barn, med barnet som er valgt */
  for (const n of barn) for (const [navn, [type, f]] of Object.entries(FOR)) await prov(`${navn} for ${NAVN[n]}`, async () => {
    await r.ev(n => BL.velgBarn(n), n); await s.aapne(type);
    velgere[navn] = await r.ev(() => { const v = document.querySelector('#sheet .tv-velg'); return v ? [...v.querySelectorAll('input')].map(i => i.value + (i.checked ? '*' : '')).join(' ') : ''; });
    /* notat og avtale foreslår begge; her føres de for det ene */
    if (/(^| )b/.test(velgere[navn]) && /notat|avtale/.test(navn)) await s.velg(n);
    await f(s); const d = await nye(); if (!d.n.length) throw Error('ingen ny rad: ' + await r.ev(() => document.getElementById('toast').innerText + ' / ' + (document.querySelector('#sheet [role=alert]')?.innerText || '')));
    if (navn === 'pumping') return si(d.n.every(([, x]) => !('barn' in x)), `pumping ført med ${NAVN[n]} valgt har aldri barn`, d.n.map(x => x[1]));
    si(d.n.length === 1 && merket(d.n[0][1]) === n && !d.borte.length, `${navn} for ${NAVN[n]}: raden har ${n === 2 ? "barn '2'" : 'ikke noe barn-felt'}`, d.n.map(x => x[1]));
  });
  await prov('spørsmål', async () => { for (const n of barn) { await r.ev(n => { BL.velgBarn(n); BL.ui.tab('hjelp'); }, n); await s.vent(250); await r.p.fill('#hj-spor-t', `Prøvespørsmål ${n}?`); await r.ev(() => document.querySelector('#hj-spor-ny').requestSubmit()); const d = await nye(); si(d.n.length === 1 && [n, 'b'].includes(merket(d.n[0][1])), `spørsmål skrevet med ${NAVN[n]} valgt gjelder ${NAVN[n]} eller begge`, d.n.map(x => x[1])); } await r.ev(() => BL.ui.tab('idag')); });
  console.log(`      valget øverst i skjemaene (* = forvalgt, mens ${NAVN[barn[0]]} er valgt): ` + Object.entries(velgere).map(([k, v]) => `${k}: ${v || 'ikke noe valg'}`).join(' · '));
  } else if (del === 2) {
  /* 2. det andre barnet velges i skjemaet, i en ny logg så ingenting er ført fra før */
  for (const [navn, [type, f]] of Object.entries(FOR)) if (navn !== 'pumping') await prov(`${navn}: velge ${NAVN[2]} i skjemaet`, async () => {
    await r.ev(() => BL.velgBarn(1)); await s.vent(1600); await s.aapne(type); await s.velg(2); await f(s); const d = await nye();
    /* søvn: valget i «nå»-arket åpner arket for det barnet, og en åpen søvn blir da avsluttet */
    if (!d.n.length && d.endret.length) return si(d.endret.length === 1 && merket(foer[d.endret[0]]) === 2, `${navn}: valgt ${NAVN[2]} i skjemaet, hennes eller hans rad endres`, d.endret.map(k => foer[k]));
    si(d.n.length === 1 && merket(d.n[0][1]) === 2, `${navn}: valgt ${NAVN[2]} i skjemaet, raden får barn '2'`, d.n.map(x => x[1]));
  });
  } else {
  /* 3. endring av en rad åpner på radens barn, og barnet beholdes eller byttes */
  await prov('endre', async () => {
    await r.ev(() => BL.velgBarn(1)); const key = Object.entries(foer).find(([k, d]) => k.startsWith('log/r2') && d.k === 'bleie')[0], rad = { ...foer[key], key };
    await s.aapne('bleie', rad); si(await r.ev(() => BL.barn) === 2, `endre ${NAVN[2]}s rad bytter til ${NAVN[2]}`); await s.trykk('[data-lagre]'); let d = await nye(); si(merket(foer[key]) === 2 && !d.n.length, 'lagret uten endring: raden er fortsatt barn 2', foer[key]);
    await s.lukk(); await s.aapne('bleie', { ...foer[key], key }); await s.velg(1); await s.trykk('[data-lagre]'); d = await nye(); si(!('barn' in foer[key]) && !d.n.length, `flyttet til ${NAVN[1]}: barn-feltet er borte`, foer[key]);
    await s.angre(); await nye(); si(foer[key].barn === '2', 'Angre flytter raden tilbake til barn 2', foer[key]);
  });
  /* 4. Angre tar bort riktig rad */
  const bleie = async n => { await r.ev(n => BL.velgBarn(n), n); await s.aapne('bleie'); await FOR.bleie[1](s); const d = await nye(); if (d.n.length !== 1) throw Error('bleien ble ikke lagret'); await s.vent(200); return d.n[0][0]; };
  await prov('angre', async () => {
    const a = await bleie(1), b = await bleie(2); await s.angre(); let d = await nye(); si(d.borte.join() === b && a in foer, `Angre etter to bleier tar bort ${NAVN[2]}s, den siste`, d.borte);
    const c = await bleie(2); await r.ev(() => BL.velgBarn(1)); await s.angre(); d = await nye(); si(d.borte.join() === c && !d.n.length, `Angre etter bytte til ${NAVN[1]} tar fortsatt bort ${NAVN[2]}s rad`, d.borte);
    const e = await bleie(2), x = foer[e]; await r.ev(k => BL.slett(k), e); await nye(); await r.ev(() => BL.velgBarn(1)); await s.angre(); d = await nye(); si(JSON.stringify(foer[e]) === JSON.stringify(x), 'Angre etter sletting gir raden tilbake, med samme barn', foer[e]);
  });
  /* 5. søvn for begge i ett ark */
  await prov('søvn for begge', async () => {
    await r.klokke(10); await r.ev(() => BL.velgBarn(1)); await r.ev(async () => { for (const n of [1, 2]) await BL.som(n, () => BL.sovn.aktiv() ? BL.sovn.stopp() : null); }); await nye(); await s.vent(1600); await r.klokke(20);
    await s.aapne('sovnto'); if (!await r.ev(() => document.querySelector('#sheet [data-sov=b]'))) throw Error('ikke noe valg for begge: ' + await r.ev(() => document.querySelector('#sheet').innerText.replace(/\s+/g, ' '))); await s.trykk('[data-sov=b]'); await s.vent(400); let d = await nye(); si(d.n.length === 2 && d.n.map(x => merket(x[1])).sort().join() === '1,2' && d.n.every(x => x[1].k === 'sovn' && !x[1].slutt), 'Begge sovnet nå: én åpen søvn til hver', d.n.map(x => x[1]));
    await s.vent(1600); await r.klokke(30); await s.trykk('[data-sov=b]'); await s.vent(400); d = await nye(); si(d.endret.length === 2 && d.endret.every(k => foer[k].slutt) && !d.n.length, 'Begge våknet nå: begge avsluttet', d.endret.map(k => foer[k]));
  });
  /* 6. «Begge» i skjemaet */
  await prov('begge', async () => {
    await r.klokke(60); await r.ev(() => BL.velgBarn(1)); await s.aapne('notat'); await s.velg('b'); await s.skriv('textarea', 'Gjelder begge to'); await s.trykk('[data-lagre]'); let d = await nye(); si(d.n.length === 1 && d.n[0][1].barn === 'b', "notat til begge: én rad med barn 'b'", d.n.map(x => x[1]));
    await s.lukk(); await s.aapne('bleie'); await s.velg('b'); await s.trykk('[data-b="1"][data-bv=v]'); await s.trykk('[data-b="2"][data-bv=v]'); await s.trykk('[data-lagre]'); d = await nye(); si(d.n.length === 2 && d.n.map(x => merket(x[1])).sort().join() === '1,2', 'bleie til begge: én rad til hver', d.n.map(x => x[1]));
    const to = d.n.map(x => x[0]).sort().join(); await s.angre(); d = await nye(); si(d.borte.sort().join() === to, 'Angre tar bort begge to', d.borte);
  });
  }
  si(Object.values(foer).every(d => d.k !== 'pump' || !('barn' in d)), 'ingen pumperad har barn');
  si(Object.values(foer).every(d => d.barn === undefined || d.barn === '2' || d.barn === 'b'), "barn-feltet er bare '2' eller 'b'");
  si(!r.feil.length, 'lagring: ingen feil i konsollen', r.feil); await r.slutt();
}

/* 6b. nattskjermen har sitt eget valg av barn */
async function natt() {
  const aapneNatt = async r => { await r.ev(() => BL.ui.tab('sovn')); await r.p.waitForTimeout(300); await r.ev(() => document.querySelector('[data-sv=natt]').click()); await r.p.waitForTimeout(400); };
  const e = await aapne({ logg: alene(1) }); await aapneNatt(e); si(await e.ev(() => !!document.querySelector('[data-ns=va]') && !document.querySelector('#sv-nsk-hvem')), 'nattskjermen med ett barn har ikke noe valg av barn'); si(!e.feil.length, 'nattskjermen, ett barn: ingen feil i konsollen', e.feil); await e.slutt();
  const r = await aapne({ logg: tvilling() }); await aapneNatt(r);
  for (const [n, k] of [[2, 'va'], [1, 'v']]) {
    const foer = Object.keys(await r.lager()); await r.ev(n => document.querySelector(`#sv-nsk-hvem [data-barn="${n}"]`).click(), n); await r.p.waitForTimeout(300); await r.ev(k => document.querySelector(`[data-ns="${k}"]`).click(), k); await r.p.waitForTimeout(500);
    const l = await r.lager(), nye = Object.keys(l).filter(x => !foer.includes(x)).map(x => l[x]);
    si(nye.length === 1 && nye[0].k === 'bleie' && (n === 2 ? nye[0].barn === '2' : !('barn' in nye[0])), `nattskjermen: valgt ${NAVN[n]}, raden har ${n === 2 ? "barn '2'" : 'ikke noe barn-felt'}`, nye);
  }
  si(!r.feil.length, 'nattskjermen: ingen feil i konsollen', r.feil); await r.slutt();
}

(async () => {
  if (med('tall') || med('skjermer')) await deler();
  /* lagre1 er Jonas, lagre2 er Ella, lagre3 velger barn i skjemaet, lagre4 er endring, Angre, søvn og «Begge» */
  for (const [navn, d, barn] of [['lagre1', 1, [2]], ['lagre2', 1, [1]], ['lagre3', 2], ['lagre4', 3]]) if (del(navn)) await lagre(d, barn);
  if (del('lagre4')) await natt();
  console.log(feil ? feil + ' FEIL' : 'alt i orden'); process.exit(feil ? 1 : 0);
})().catch(e => { console.error('STOPPET', e.message.slice(0, 600)); process.exit(1); });
