/* En logg med ett barn skal være helt lik i ny og forrige utgave: samme HTML på alle faner og skjemaer, og samme rader i lageret.
   GML=<mappe med forrige utgave> node ett-barn.js [faner skjema lagre tom]     (ROT= overstyrer den nye utgaven) */
const { aapne, ett, APP, avviksliste } = require('./rigg');
const avvik = avviksliste();
/* Ønskede forskjeller. Alt annet er feil. */
const KJENT = {
  versjon: 'versjonsnummeret nederst under Informasjon er nytt i hver utgave',
  innst: 'arket «Om babyen» har fått valg for tvillinger. Feltene fra før skal fortsatt være der, i samme rekkefølge',
  velkomst: 'velkomstkortet i en tom logg spør nå også om tvillinger. Resten av siden skal være lik',
  privat: 'fotnoten ved sikkerhetskopien under Informasjon har fått id="hj-privat", så teksten kan si «barna»',
  ferdig: 'arket «Endre avtale» har fått knappen «Ferdig» ved siden av «Slett»',
};
const GML = process.env.GML; if (!GML) { console.error('Sett GML=<mappe med forrige utgave>'); process.exit(2); }
const DEL = process.argv.slice(2), med = d => !DEL.length || DEL.includes(d);
/* ettloggen med én rad også av slagene den ikke har fra før */
const logg = () => ({ ...ett(), 'log/e1': { k: 'hud', t: '2027-02-09T20:00', min: 40, av: 'Mamma' }, 'log/e2': { k: 'pump', ml: 70, t: '2027-02-09T21:00', av: 'Pappa' } });
let feil = 0; const si = (ok, n, x = '') => { feil += !ok; console.log((ok ? 'ok    ' : 'FEIL  ') + n + (x ? '  ' + x : '')); };
const bildet = () => {
  const ark = document.getElementById('sheet');
  return { app: document.querySelector('.app').innerHTML, ark: ark.open ? ark.outerHTML : '', faner: document.querySelector('nav.tabs').outerHTML,
    verdier: [...document.querySelectorAll('.app input, .app textarea, .app select, #sheet input, #sheet textarea, #sheet select')].map(i => i.type === 'radio' || i.type === 'checkbox' ? +i.checked : i.value).join('|'),
    rot: [...document.documentElement.attributes].map(a => `${a.name}=${a.value}`).sort().join(' '), tvilling: [...document.querySelectorAll('[class*="tv-"]')].filter(e => !e.matches('.tv-linje[hidden]:empty')).length };
};
/* tilfeldige id-er og versjonsnummeret tas bort før sammenligningen */
const rens = (s, naa, versjon) => String(s).replace(new RegExp(naa + '[a-z0-9]{1,5}', 'g'), 'ID').split(versjon).join('VERSJON');
const rader = o => Object.entries(o).map(([p, d]) => `${p.split('/')[0]} ${JSON.stringify(Object.keys(d).sort().map(k => [k, d[k]]))}`).sort();

async function kjor(rot) {
  const ut = {}, lagret = {};
  const med1 = async (l, f) => { const r = await aapne({ rot, logg: l }); try { const { naa, versjon } = await r.ev(() => ({ naa: Date.now().toString(36), versjon: BL.VERSJON }));
    const vent = n => r.p.waitForTimeout(n || 260), ta = async navn => { const x = await r.ev(bildet); for (const k in x) x[k] = k === 'tvilling' ? x[k] : rens(x[k], naa, versjon); x.app = x.app.replace('<p class="hj-fotnote" id="hj-privat">', '<p class="hj-fotnote">'); x.ark = x.ark.replace(/<div class="avt-par"><button[^>]*data-kryss[^>]*>.*?<\/button>(<button[^>]*data-slett[^>]*>Slett<\/button>)<\/div>/, '$1'); ut[navn] = x; };
    const lukk = async () => { await r.ev(() => { for (let i = 0; i < 4 && BL.ui.ark; i++) BL.ui.lukk(); const a = document.getElementById('ask'); if (a.open) a.querySelector('[data-svar="0"]').click(); }); await vent(80); };
    await vent(300); await f({ r, vent, ta, lukk }); if (r.feil.length) ut['konsoll ' + Object.keys(ut).length] = { app: r.feil.join(' / ') }; } finally { await r.slutt(); } };

  if (med('faner')) await med1(logg(), async ({ r, vent, ta, lukk }) => {
    const fane = async f => { await r.ev(f => BL.ui.tab(f), f); await vent(); };
    await ta('fane idag');
    await fane('kalender'); await ta('fane kalender måned'); await r.ev(() => document.querySelector('[name=kal-del][value=uker]')?.click()); await vent(); await ta('fane kalender uke for uke'); await r.ev(() => document.querySelector('[name=kal-del][value=mnd]')?.click()); await vent();
    for (const d of ['dag', 'uke', 'mnd']) { await r.ev(d => BL.rapport.vis(d), d); await vent(); await ta('fane rapport ' + d); }
    await fane('utvikling'); await ta('fane rapport kurver'); await fane('sovn'); await ta('fane søvn'); await fane('hjelp'); await ta('fane informasjon');
    /* underfanene under Informasjon: hver knapp som åpner et ark */
    const under = await r.ev(() => [...new Set([...document.querySelectorAll('#v-hjelp [data-kat], #v-hjelp [data-sign], #v-hjelp [data-arket], #v-hjelp [data-ring], #v-hjelp [data-logg]:not([data-logg=innst])')].map(b => { const a = ['data-kat', 'data-sign', 'data-arket', 'data-ring', 'data-logg'].find(a => b.hasAttribute(a)); return `#v-hjelp [${a}="${b.getAttribute(a)}"]`; }))]);
    for (const s of under) { await r.ev(s => document.querySelector(s).click(), s); await vent(); await ta('informasjon ' + s.slice(9)); await lukk(); }
  });

  if (med('skjema')) await med1(logg(), async ({ r, vent, ta, lukk }) => {
    for (const k of ['mat', 'bleie', 'vekt', 'temp', 'sovn', 'notat', 'dr', 'prove', 'hud', 'pump', 'avtale', 'mer', 'kontroll', 'kopi', 'ring', 'vaks', 'kommer', 'ruter', 'innst']) { await r.ev(k => BL.ui.logg(k), k); await vent(350); await ta('skjema ' + k); await lukk(); }
    /* endring av en rad av hvert slag */
    const valg = await r.ev(() => { const alt = [...BL.L.map(e => ['log/' + e.id, e, e.k + (e.k === 'mat' ? ' ' + e.mate : '')]), ...BL.W.map(e => ['vekt/' + e.id, e, 'vekt']), ...BL.A.map(e => ['avtaler/' + e.id, e, 'avtale'])]; const o = {}; for (const [key, e, slag] of alt) o[slag] ??= [key, slag.split(' ')[0]]; return Object.entries(o).sort(); });
    for (const [slag, [key, type]] of valg) { await r.ev(([key, type]) => BL.ui.logg(type, { ...BL.finn(key), key }), [key, type]); await vent(350); await ta('endre ' + slag); await lukk(); }
  });

  if (med('tom')) await med1({}, async ({ r, vent, ta }) => {
    for (const f of ['idag', 'kalender', 'rapport', 'utvikling', 'sovn', 'hjelp']) { await r.ev(f => BL.ui.tab(f), f); await vent(); await ta('tom ' + f); }
  });

  if (med('lagre')) await med1(ett(), async ({ r, vent, lukk }) => {
    const trykk = async s => { if (!await r.ev(s => { const e = document.querySelector('#sheet ' + s); e?.click(); return !!e; }, s)) throw Error('fant ikke ' + s); await vent(150); };
    const skriv = async (s, v) => { if (!await r.ev(([s, v]) => { const e = document.querySelector('#sheet ' + s); if (!e) return false; e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.blur(); return true; }, [s, v])) throw Error('fant ikke ' + s); await vent(150); };
    const FOR = {
      flaske: ['mat', async () => { await trykk('[name=mate][value=flaske]'); await trykk('[data-lagre]'); }],
      bryst: ['mat', async () => { await trykk('[name=mate][value=bryst]'); await trykk('[data-step=v][data-d="5"]'); await trykk('[data-lagre]'); }],
      bleie: ['bleie', async () => { await trykk('[data-hva=va]'); await trykk('[data-farge=gul]'); await trykk('[data-lagre]'); }],
      vekt: ['vekt', async () => { await skriv('#lg-tall', '3010'); await trykk('[data-lagre]'); }],
      temp: ['temp', async () => { await skriv('#lg-tall', '37,0'); await trykk('[data-lagre]'); }],
      notat: ['notat', async () => { await skriv('textarea', 'Prøvenotat'); await trykk('[data-lagre]'); }],
      dråper: ['dr', async () => trykk('[data-gi=dvit]')],
      prøve: ['prove', async () => { await trykk('[data-slag=bili]'); await skriv('#lg-tall', '150'); await trykk('[data-maate=blod]'); await trykk('[data-lagre]'); }],
      hud: ['hud', async () => trykk('[data-lagre]')],
      pumping: ['pump', async () => { await skriv('#lg-tall', '60'); await trykk('[data-lagre]'); }],
      søvn: ['sovn', async () => trykk('#sv-ok')],
      avtale: ['avtale', async () => { await trykk('[name=avt-k][value=an]'); await trykk('[data-lagre]'); }],
    };
    for (const [navn, [type, f]] of Object.entries(FOR)) { 
      const foer = Object.keys(await r.lager()).length;
      await r.ev(k => BL.ui.logg(k), type); await vent(350); try { await f(); } catch (e) { lagret[navn] = 'gikk ikke: ' + e.message.split('\n')[0]; await lukk(); continue; }
      await vent(400); const l = await r.lager(); lagret[navn] = { nye: Object.keys(l).length - foer, melding: await r.ev(() => document.getElementById('toast').innerText) }; await lukk();
    }
    await r.ev(() => BL.ui.tab('hjelp')); await vent(); await r.p.fill('#hj-spor-t', 'Er dette et prøvespørsmål?'); await r.ev(() => document.querySelector('#hj-spor-ny').requestSubmit()); await vent(500);
    lagret.alt = rader(await r.lager());
  });
  return { ut, lagret };
}

(async () => {
  const gml = await kjor(GML), ny = await kjor(APP);
  console.log('Kjente, ønskede forskjeller:'); for (const [k, v] of Object.entries(KJENT)) console.log(`      ${k}: ${v}`);
  for (const navn of new Set([...Object.keys(gml.ut), ...Object.keys(ny.ut)])) {
    const a = gml.ut[navn], b = ny.ut[navn]; if (!a || !b) { si(false, navn, !a ? 'finnes bare i den nye: ' + b.app.slice(0, 300) : 'mangler i den nye'); continue; }
    if (navn.startsWith('konsoll')) { si(false, navn, `gammel: ${a.app} · ny: ${b.app}`); continue; }
    si(!b.tvilling, navn + ': ingenting for tvillinger er tegnet', b.tvilling ? b.tvilling + ' elementer' : '');
    if (navn === 'skjema innst') { const felt = s => [...s.matchAll(/data-k="(\w+)"/g)].map(m => m[1]), f = felt(a.ark), g = felt(b.ark).filter(k => f.includes(k)); si(f.join() === g.join(), navn + ' (kjent forskjell): feltene fra før er der, i samme rekkefølge', f.join() === g.join() ? '' : `ventet ${f}, kom ${g}`); continue; }
    if (navn.startsWith('tom ')) { const uten = s => s.replace(/<section class="card hj-kort hj-kort--start"[\s\S]*?<\/section>/g, '[velkomst]'); a.app = uten(a.app); b.app = uten(b.app); }
    const ulik = ['app', 'ark', 'faner', 'verdier', 'rot'].filter(k => a[k] !== b[k]);
    const nr = ulik.flatMap(k => avvik.legg(navn, a[k], b[k])); si(!ulik.length, navn, ulik.length ? `${ulik.join(', ')}: avvik ${[...new Set(nr)].join(', ')}` : '');
  }
  if (med('lagre')) {
    for (const k of Object.keys(gml.lagret)) if (k !== 'alt') { const a = gml.lagret[k], b = ny.lagret[k]; si(a.nye > 0 && JSON.stringify(a) === JSON.stringify(b), `lagre ${k}: samme melding og antall rader`, JSON.stringify(a) === JSON.stringify(b) && a.nye > 0 ? '' : `gammel ${JSON.stringify(a)} · ny ${JSON.stringify(b)}`); }
    const a = gml.lagret.alt, b = ny.lagret.alt, bare = (x, y) => x.filter(r => !y.includes(r));
    si(a.length === b.length && !bare(a, b).length && !bare(b, a).length, `lageret er likt (${a.length} og ${b.length} rader)`, bare(a, b).length || bare(b, a).length ? `bare gammel: ${bare(a, b).join(' ; ')} · bare ny: ${bare(b, a).join(' ; ')}` : '');
    si(!b.some(r => /\["barn"|\["antall"|"(navn|fodt)2"/.test(r)), 'ingen rad har fått noe for tvillinger');
  }
  avvik.skriv(); console.log(feil ? feil + ' FEIL' : 'alt i orden'); process.exit(feil ? 1 : 0);
})().catch(e => { console.error('STOPPET', e.message.slice(0, 600)); process.exit(1); });
