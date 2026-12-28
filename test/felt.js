/* normalkurven, valget jente eller gutt og Hjerteslag i nettappen */
let feil = 0; const si = (ok, n, x = '') => (feil += !ok, console.log((ok ? 'ok    ' : 'FEIL  ') + n, ok ? '' : JSON.stringify(x)));
(async () => {
  const t = await require('./felles')(), { p, ev } = await t.ny(), vent = ms => p.waitForTimeout(ms);
  await ev(async () => {
    await BL.innstill({ navn: 'Prøvebarn', fodt: BL.loc(Date.now() - 12 * 864e5), fvekt: 3520, hver: 3 });
    for (const [d, g] of [[10, 3380], [6, 3450], [2, 3640]]) await BL.add({ g, t: BL.loc(Date.now() - d * 864e5) }, 'x', 'vekt');
  });
  await vent(400); await ev(() => BL.ui.tab('utvikling')); await vent(700);
  const se = () => ev(() => { const v = document.querySelector('.uv-flate[data-k=vekt]'); return { felt: !!v.querySelector('.uv-felt'), k: v.querySelector('[data-normal]')?.textContent || '', fot: v.querySelector('.uv-vfot').textContent, bredt: document.documentElement.scrollWidth - innerWidth }; });
  let s = await se(); si(s.felt && /for barn/.test(s.k) && /Velg jente eller gutt/.test(s.fot) && s.bredt <= 0, 'feltet er der, med hint', s);
  await ev(() => BL.ui.logg('innst')); await vent(600); await p.selectOption('#hj-s-kjonn', 'j'); await ev(() => document.querySelector('#hj-skjema').requestSubmit()); await vent(600);
  await p.reload(); await vent(1500); await ev(() => BL.ui.tab('utvikling')); await vent(700);
  s = await se(); si(/for jenter/.test(s.k) && !/Velg jente/.test(s.fot), 'Jente er husket etter ny start', s);
  await ev(() => BL.ui.tab('sovn')); await vent(500);
  const l = await ev(() => [...document.querySelectorAll('.sv-lydk')].map(b => b.textContent.trim())); si(l.length === 5 && l.includes('Hjerteslag') && !l.includes('Sjjj'), 'fem lyder, Hjerteslag i stedet for Sjjj', l);
  await p.click('.sv-lydk[data-lyd=hjerte]'); await vent(300);
  si(await ev(() => document.querySelector('.sv-lydk[data-lyd=hjerte]').matches('[aria-checked=true], [aria-pressed=true], .is-on, :has(:checked)')), 'Hjerteslag kan velges');
  si(!t.feil.length, 'ingen feil', t.feil); await t.slutt(); process.exit(feil ? 1 : 0);
})().catch(e => { console.error('STOPPET', e.message.slice(0, 400)); process.exit(1); });
